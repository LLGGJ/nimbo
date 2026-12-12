'use strict';
const crypto = require('crypto');
const G = require('../lib/github');
const { ApiError } = G;
const VERSAO = '2.2.0';

/* ---------- utilidades ---------- */
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const isMaster = (req) => {
  const k = req.headers['x-api-key'];
  const m = process.env.NIMBO_API_KEY || '';
  if (!k || !m) return false;
  return crypto.timingSafeEqual(sha(k), sha(m));
};
const clientIp = (req) =>
  String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || '').split(',')[0].trim().replace(/^::ffff:/, '');

const fails = new Map();
const tooMany = (ip) => { const e = fails.get(ip); return !!e && Date.now() - e.t < 60000 && e.n >= 15; };
const addFail = (ip) => { const e = fails.get(ip); if (!e || Date.now() - e.t >= 60000) fails.set(ip, { n: 1, t: Date.now() }); else e.n++; };

const bad = (m) => new ApiError(400, 'requisicao_invalida', m);
const notFound = (m = 'Rota não encontrada.') => new ApiError(404, 'nao_encontrado', m);
const ok = (d, s = 200) => ({ s, d });
const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
const checkId = (v, what) => { if (!/^[a-z0-9-]{1,48}$/.test(v)) throw bad('Identificador de ' + what + ' inválido.'); return v; };
const checkRid = (v) => { if (!/^[A-Za-z0-9_-]{1,64}$/.test(v)) throw bad('Identificador de registro inválido.'); return v; };
const icon = (v) => { v = String(v || ''); return /^[a-z0-9-]{2,40}$/.test(v) ? v : 'package'; };
const now = () => new Date().toISOString();

function body(req) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { throw bad('Corpo JSON inválido.'); } }
  return b && typeof b === 'object' && !Array.isArray(b) ? b : {};
}
function rawBody(req) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { throw bad('Corpo JSON inválido.'); } }
  return b;
}
function parseQuery(url) {
  const q = {};
  for (const [k, v] of url.searchParams) {
    if (k === 'path') continue;
    if (k in q) q[k] = [].concat(q[k], v); else q[k] = v;
  }
  return q;
}

/* ---------- senha, chaves e IP ---------- */
function hashPw(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return { salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') };
}
function checkPw(pw, s) {
  if (!s) return false;
  const h = crypto.scryptSync(String(pw), s.salt, 64);
  const ref = Buffer.from(s.hash, 'hex');
  return h.length === ref.length && crypto.timingSafeEqual(h, ref);
}
function ip2int(ip) {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !(n >= 0 && n <= 255))) return null;
  return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3];
}
function ipAllowed(ip, list) {
  for (const e of list) {
    if (e === ip) return true;
    if (e.includes('/')) {
      const [b, bits] = e.split('/');
      const n = ip2int(ip), m = ip2int(b), k = Number(bits);
      if (n !== null && m !== null && k >= 0 && k <= 32) {
        const mask = k === 0 ? 0 : (0xffffffff << (32 - k)) >>> 0;
        if (((n & mask) >>> 0) === ((m & mask) >>> 0)) return true;
      }
    }
  }
  return false;
}
function cleanIps(arr) {
  if (arr === undefined) return [];
  if (!Array.isArray(arr)) throw bad('"ips" deve ser uma lista.');
  const out = [];
  for (let v of arr) {
    v = String(v).trim();
    if (!v) continue;
    const v4 = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(v) && ip2int(v.split('/')[0]) !== null && (!v.includes('/') || Number(v.split('/')[1]) <= 32);
    const v6 = /^[0-9a-fA-F:]+$/.test(v) && v.includes(':');
    if (!v4 && !v6) throw bad('IP inválido: ' + v);
    if (!out.includes(v)) out.push(v);
  }
  return out;
}

function adminOnly(req) {
  if (!isMaster(req)) {
    addFail(clientIp(req));
    throw new ApiError(401, 'chave_invalida', 'x-api-key ausente ou inválida (confira NIMBO_API_KEY na Vercel).');
  }
}
async function authCluster(req, c, t, op) {
  if (isMaster(req)) return { admin: true };
  const ip = clientIp(req);
  if (tooMany(ip)) throw new ApiError(429, 'muitas_tentativas', 'Muitas tentativas. Aguarde um minuto.');
  const bearer = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const key = req.headers.apikey || bearer;
  const pw = req.headers['x-cluster-password'];
  if (!key && !pw) { addFail(ip); throw new ApiError(401, 'nao_autenticado', 'Envie o header apikey (chave do cluster), x-cluster-password ou x-api-key.'); }
  const cl = await loadCluster(c);
  let perfil = 'escrita';
  const tok = bearer && bearer.includes('.') ? verifyToken(bearer) : null;
  if (tok && tok.c === c) {
    if (op && t) { const p = (cl.permissoes || {})[t]; if (!p || !p[op]) throw new ApiError(403, 'sem_permissao', 'Sem permissão ' + op.toUpperCase() + ' na tabela ' + t + '.'); }
    return { admin: false, cluster: cl, usuario: tok };
  }
  if (key) {
    const h = sha(key).toString('hex');
    const k = (cl.chaves || []).find((x) => x.hash === h);
    if (!k) { addFail(ip); throw new ApiError(401, 'chave_invalida', 'Chave do cluster inválida.'); }
    if ((cl.ips || []).length && !ipAllowed(ip, cl.ips)) { addFail(ip); throw new ApiError(403, 'ip_nao_autorizado', 'Seu IP não está autorizado neste cluster.'); }
    perfil = k.permissao;
  } else {
    if (!ipAllowed(ip, cl.ips || [])) { addFail(ip); throw new ApiError(403, 'ip_nao_autorizado', 'Seu IP não está autorizado neste cluster.'); }
    if (!checkPw(pw, cl.senha)) { addFail(ip); throw new ApiError(401, 'senha_invalida', 'Senha do cluster incorreta.'); }
  }
  if (op && perfil === 'leitura' && op !== 'r') throw new ApiError(403, 'chave_somente_leitura', 'Esta chave só pode ler.');
  if (op && t) {
    const p = (cl.permissoes || {})[t];
    if (!p || !p[op]) throw new ApiError(403, 'sem_permissao', 'Sem permissão ' + op.toUpperCase() + ' na tabela ' + t + '.');
  }
  return { admin: false, cluster: cl };
}

/* ---------- modelo ---------- */
const CP = (c) => 'clusters/' + c + '/_cluster.json';
const MP = (c, t) => 'clusters/' + c + '/' + t + '/_meta.json';
const RP = (c, t) => 'clusters/' + c + '/' + t + '/registros.json';
const FULL = () => ({ c: true, r: true, u: true, d: true });
const TIPOS = ['texto', 'numero', 'booleano', 'data'];

async function loadCluster(c) {
  const f = await G.getFile(CP(c));
  if (!f) throw new ApiError(404, 'cluster_nao_encontrado', 'Cluster ' + c + ' não existe.');
  return f.json;
}
async function loadMeta(c, t) {
  const f = await G.getFile(MP(c, t));
  if (!f) throw new ApiError(404, 'tabela_nao_encontrada', 'Tabela ' + t + ' não existe no cluster ' + c + '.');
  return f.json;
}
async function loadRecs(c, t) {
  const f = await G.getFile(RP(c, t));
  if (!f) throw new ApiError(404, 'tabela_nao_encontrada', 'Tabela ' + t + ' não existe no cluster ' + c + '.');
  return f.json || {};
}
const pub = (id, cl) => ({ id, nome: cl.nome, icone: cl.icone, criado: cl.criado, ips: cl.ips || [], permissoes: cl.permissoes || {}, chaves: (cl.chaves || []).length });

function cleanCampos(arr) {
  if (arr === undefined) return [];
  if (!Array.isArray(arr)) throw bad('"campos" deve ser uma lista.');
  const seen = new Set();
  const out = [];
  for (const x of arr) {
    let nome, tipo = 'texto';
    if (typeof x === 'string') { const [n, t] = x.split(':'); nome = n; if (t) tipo = t.trim(); }
    else if (x && typeof x === 'object') { nome = x.nome; if (x.tipo) tipo = x.tipo; }
    nome = String(nome || '').trim();
    if (!nome) continue;
    if (!TIPOS.includes(tipo)) throw bad('Tipo de campo inválido: ' + tipo + '. Use ' + TIPOS.join(', ') + '.');
    if (['id', 'criado', 'atualizado'].includes(nome)) throw bad(nome + ' é um nome reservado.');
    if (seen.has(nome)) continue;
    seen.add(nome);
    out.push({ nome, tipo });
  }
  return out;
}
async function createTable(c, t, tb, recs) {
  const nome = String(tb.nome || t).trim();
  await G.createJson(MP(c, t), { nome, icone: icon(tb.icone), campos: cleanCampos(tb.campos), criado: now() }, 'tabela: criar ' + c + '/' + t);
  await G.createJson(RP(c, t), recs || {}, 'tabela: iniciar registros de ' + c + '/' + t);
}
async function tablesOf(c) {
  const dirs = (await G.listDir('clusters/' + c)).filter((x) => x.type === 'dir');
  const list = await Promise.all(dirs.map(async (d) => {
    const f = await G.getFile(MP(c, d.name));
    if (!f) return null;
    const r = await G.getFile(RP(c, d.name));
    return { id: d.name, ...f.json, registros: r && r.json ? Object.keys(r.json).length : 0 };
  }));
  return list.filter(Boolean);
}
async function listClusters() {
  const dirs = (await G.listDir('clusters')).filter((x) => x.type === 'dir');
  const list = await Promise.all(dirs.map(async (d) => {
    const f = await G.getFile(CP(d.name));
    if (!f) return null;
    const t = (await G.listDir('clusters/' + d.name)).filter((x) => x.type === 'dir');
    return { ...pub(d.name, f.json), tabelas: t.length };
  }));
  return { clusters: list.filter(Boolean) };
}
async function createCluster(b) {
  const nome = String(b.nome || '').trim();
  if (!nome) throw bad('"nome" é obrigatório.');
  const id = slug(b.id || nome);
  if (!id) throw bad('Nome inválido.');
  if (await G.getFile(CP(id))) throw new ApiError(409, 'cluster_existe', 'Cluster ' + id + ' já existe.');
  const senha = String(b.senha || '');
  if (senha.length < 8) throw bad('A senha precisa ter ao menos 8 caracteres.');
  const tabelas = (Array.isArray(b.tabelas) ? b.tabelas : []).map((x) => (typeof x === 'string' ? { nome: x } : x || {}));
  const cl = { nome, icone: icon(b.icone), criado: now(), senha: hashPw(senha), ips: cleanIps(b.ips), permissoes: {}, chaves: [] };
  const ids = [];
  for (const tb of tabelas) {
    const tid = slug(tb.nome);
    if (!tid) throw bad('Nome de tabela inválido.');
    if (!ids.includes(tid)) { ids.push(tid); cl.permissoes[tid] = FULL(); }
  }
  await G.createJson(CP(id), cl, 'cluster: criar ' + id);
  for (const tid of ids) await createTable(id, tid, tabelas.find((x) => slug(x.nome) === tid));
  return { ...pub(id, cl), tabelas: ids.length };
}
async function duplicarCluster(c, b) {
  const src = await loadCluster(c);
  const nome = String(b.nome || '').trim();
  const id = slug(nome);
  if (!id) throw bad('"nome" é obrigatório.');
  if (await G.getFile(CP(id))) throw new ApiError(409, 'cluster_existe', 'Cluster ' + id + ' já existe.');
  const senha = String(b.senha || '');
  if (senha.length < 8) throw bad('A senha precisa ter ao menos 8 caracteres.');
  const cl = { ...src, nome, criado: now(), senha: hashPw(senha), chaves: [], ips: b.copiarIps ? src.ips || [] : [] };
  await G.createJson(CP(id), cl, 'cluster: duplicar ' + c + ' em ' + id);
  const tabs = await tablesOf(c);
  for (const t of tabs) {
    const recs = b.semDados ? {} : await loadRecs(c, t.id);
    await createTable(id, t.id, t, recs);
  }
  return { ...pub(id, cl), tabelas: tabs.length };
}

/* ---------- filtros, ordem, seleção ---------- */
const RESERVED = new Set(['limit', 'offset', 'ordem', 'q', 'select', 'upsert', 'todos', 'funcao', 'campo', 'agrupar', 'formato', 'dados']);
const OPS = /^(eq|neq|gt|gte|lt|lte|like|ilike|in|is)\.(.*)$/;
function parseFilters(q) {
  const out = [];
  for (const [k, vs] of Object.entries(q)) {
    if (RESERVED.has(k)) continue;
    for (const v of [].concat(vs)) {
      const m = String(v).match(OPS);
      out.push(m ? { k, op: m[1], v: m[2] } : { k, op: 'eq', v: String(v) });
    }
  }
  return out;
}
const isNum = (x) => x !== '' && x !== null && x !== undefined && !isNaN(Number(x));
const cmp = (a, b) => (isNum(a) && isNum(b) ? Number(a) - Number(b) : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0);
function likeRe(pat, ci) {
  const s = String(pat).split('').map((ch) => (ch === '%' ? '.*' : ch === '_' ? '.' : /[A-Za-z0-9 ]/.test(ch) ? ch : '\\' + ch)).join('');
  return new RegExp('^' + s + '$', ci ? 'i' : '');
}
function matchF(r, f) {
  const val = r[f.k], v = f.v;
  switch (f.op) {
    case 'eq': return String(val) === v;
    case 'neq': return String(val) !== v;
    case 'gt': return val != null && cmp(val, v) > 0;
    case 'gte': return val != null && cmp(val, v) >= 0;
    case 'lt': return val != null && cmp(val, v) < 0;
    case 'lte': return val != null && cmp(val, v) <= 0;
    case 'like': return val != null && likeRe(v, false).test(String(val));
    case 'ilike': return val != null && likeRe(v, true).test(String(val));
    case 'in': return v.replace(/^\(|\)$/g, '').split(',').map((s) => s.trim()).includes(String(val));
    case 'is': return v === 'null' ? val == null : String(val) === v;
    default: return true;
  }
}
function filtered(recs, q) {
  let arr = Object.values(recs);
  if (q.q) {
    const s = String(q.q).toLowerCase();
    arr = arr.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(s)));
  }
  const fl = parseFilters(q);
  if (fl.length) arr = arr.filter((r) => fl.every((f) => matchF(r, f)));
  return arr;
}
function sortRecs(arr, ordem) {
  const keys = String(ordem || '-criado').split(',').filter(Boolean).map((s) => ({ k: s.replace(/^-/, ''), d: s.startsWith('-') ? -1 : 1 }));
  arr.sort((a, b) => {
    for (const { k, d } of keys) {
      const x = a[k], y = b[k];
      if (x === y) continue;
      if (x === undefined || x === null) return 1;
      if (y === undefined || y === null) return -1;
      return (x > y ? 1 : -1) * d;
    }
    return 0;
  });
}
function pick(r, sel) {
  if (!sel) return r;
  const keys = String(sel).split(',').map((s) => s.trim()).filter(Boolean);
  if (!keys.length || keys.includes('*')) return r;
  const o = { id: r.id };
  for (const k of keys) if (k in r) o[k] = r[k];
  return o;
}
function listRecs(recs, q) {
  const arr = filtered(recs, q);
  sortRecs(arr, q.ordem);
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 50, 1), 1000);
  const offset = Math.max(parseInt(q.offset, 10) || 0, 0);
  return { total: arr.length, limit, offset, registros: arr.slice(offset, offset + limit).map((r) => pick(r, q.select)) };
}
function aggregate(recs, q) {
  const fn = q.funcao || 'count', campo = q.campo, ag = q.agrupar;
  if (!['count', 'sum', 'avg', 'min', 'max'].includes(fn)) throw bad('funcao deve ser count, sum, avg, min ou max.');
  if (fn !== 'count' && !campo) throw bad('Informe ?campo= para ' + fn + '.');
  const arr = filtered(recs, q);
  const calc = (rows) => {
    if (fn === 'count') return rows.length;
    const nums = rows.map((r) => Number(r[campo])).filter((n) => !isNaN(n));
    if (!nums.length) return null;
    if (fn === 'sum') return nums.reduce((a, b) => a + b, 0);
    if (fn === 'avg') return nums.reduce((a, b) => a + b, 0) / nums.length;
    return fn === 'min' ? Math.min(...nums) : Math.max(...nums);
  };
  if (!ag) return { funcao: fn, campo: campo || null, valor: calc(arr) };
  const groups = {};
  for (const r of arr) { const k = String(r[ag] == null ? 'null' : r[ag]); (groups[k] = groups[k] || []).push(r); }
  return { funcao: fn, campo: campo || null, agrupar: ag, grupos: Object.entries(groups).map(([k, rows]) => ({ [ag]: k, valor: calc(rows) })) };
}
const newId = () => 'r_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function cleanRec(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw bad('O registro deve ser um objeto JSON.');
  const r = { ...o };
  delete r.id; delete r.criado; delete r.atualizado;
  if (JSON.stringify(r).length > 100000) throw bad('Registro grande demais (máx. 100 KB).');
  return r;
}
function coerce(meta, data) {
  const out = { ...data };
  for (const c of meta.campos || []) {
    if (!(c.nome in out) || out[c.nome] === null || out[c.nome] === '') continue;
    const v = out[c.nome];
    if (c.tipo === 'numero') { const n = Number(v); if (isNaN(n)) throw bad('O campo ' + c.nome + ' deve ser numero.'); out[c.nome] = n; }
    else if (c.tipo === 'booleano') { if (v === true || v === 'true') out[c.nome] = true; else if (v === false || v === 'false') out[c.nome] = false; else throw bad('O campo ' + c.nome + ' deve ser booleano.'); }
    else if (c.tipo === 'data') { if (isNaN(Date.parse(v))) throw bad('O campo ' + c.nome + ' deve ser uma data válida.'); }
    else out[c.nome] = typeof v === 'object' ? JSON.stringify(v) : String(v);
  }
  return out;
}
function toCsv(rows, campos) {
  const cols = [...new Set(['id', ...campos.map((c) => c.nome), ...rows.flatMap((r) => Object.keys(r))])];
  const esc = (v) => { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return '\ufeff' + [cols.join(',')].concat(rows.map((r) => cols.map((k) => esc(r[k])).join(','))).join('\n');
}

/* ---------- openapi e status ---------- */
function openapi(c, cl, tabs, base) {
  const paths = {};
  const tp = (t) => ({ type: 'string', enum: [t] });
  for (const t of tabs) {
    const props = { id: { type: 'string' }, criado: { type: 'string', format: 'date-time' }, atualizado: { type: 'string', format: 'date-time' } };
    for (const f of t.campos || []) props[f.nome] = f.tipo === 'numero' ? { type: 'number' } : f.tipo === 'booleano' ? { type: 'boolean' } : f.tipo === 'data' ? { type: 'string', format: 'date' } : { type: 'string' };
    const sch = { type: 'object', properties: props };
    const body = { required: true, content: { 'application/json': { schema: sch } } };
    const base1 = '/clusters/' + c + '/tabelas/' + t.id + '/registros';
    const qp = ['limit', 'offset', 'ordem', 'q', 'select'].map((n) => ({ name: n, in: 'query', schema: { type: 'string' } }));
    paths[base1] = {
      get: { summary: 'Listar ' + t.nome, tags: [t.id], parameters: qp, responses: { 200: { description: 'ok' } } },
      post: { summary: 'Criar em ' + t.nome, tags: [t.id], requestBody: body, responses: { 201: { description: 'criado' } } },
      patch: { summary: 'Atualizar em lote por filtro', tags: [t.id], requestBody: body, responses: { 200: { description: 'ok' } } },
      delete: { summary: 'Apagar em lote por filtro', tags: [t.id], responses: { 200: { description: 'ok' } } }
    };
    const idp = [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }];
    paths[base1 + '/{id}'] = {
      get: { summary: 'Ler um', tags: [t.id], parameters: idp, responses: { 200: { description: 'ok' } } },
      put: { summary: 'Substituir', tags: [t.id], parameters: idp, requestBody: body, responses: { 200: { description: 'ok' } } },
      patch: { summary: 'Atualizar', tags: [t.id], parameters: idp, requestBody: body, responses: { 200: { description: 'ok' } } },
      delete: { summary: 'Apagar', tags: [t.id], parameters: idp, responses: { 200: { description: 'ok' } } }
    };
    void tp;
  }
  return { openapi: '3.0.3', info: { title: 'Nimbo - ' + cl.nome, version: VERSAO }, servers: [{ url: base }], components: { securitySchemes: { apikey: { type: 'apiKey', in: 'header', name: 'apikey' } } }, security: [{ apikey: [] }], paths };
}
async function status(req) {
  const out = { api: 'ok', versao: VERSAO, seuIp: clientIp(req) };
  try {
    const [rate, repo] = await Promise.all([G.rate(), G.repoInfo()]);
    out.github = { ok: repo.ok, repo: repo.nome, privado: repo.privado, limite: rate.limit, restantes: rate.remaining, reinicia: rate.reset ? new Date(rate.reset * 1000).toISOString() : null };
  } catch (e) {
    out.github = { ok: false, erro: e.message };
  }
  return out;
}


/* ---------- v2.1: SQL, Auth, Storage, Webhooks, Advisors ---------- */
const AP = (c) => 'clusters/' + c + '/_auth.json';
const STP = (c, b) => 'clusters/' + c + '/_storage/' + b;
async function loadAuth(c) { const f = await G.getFile(AP(c)); return f && f.json ? f.json : { usuarios: [] }; }
const pubUser = (u) => ({ id: u.id, email: u.email, nome: u.nome || '', criado: u.criado, ultimoLogin: u.ultimoLogin || null, confirmado: u.confirmado !== false });
function signToken(c, u) {
  const seg = process.env.NIMBO_API_KEY || '';
  if (!seg) throw new ApiError(500, 'configuracao', 'Defina NIMBO_API_KEY na Vercel para usar Auth.');
  const payload = Buffer.from(JSON.stringify({ c, sub: u.id, email: u.email, exp: Math.floor(Date.now() / 1000) + 7 * 86400 })).toString('base64url');
  const sig = crypto.createHmac('sha256', seg).update(payload).digest('base64url');
  return payload + '.' + sig;
}
function verifyToken(tok) {
  const seg = process.env.NIMBO_API_KEY || '';
  if (!seg || !tok || !tok.includes('.')) return null;
  const [payload, sig] = tok.split('.');
  const exp = crypto.createHmac('sha256', seg).update(payload).digest('base64url');
  if (!crypto.timingSafeEqual(sha(sig), sha(exp))) return null;
  try { const d = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); return d.exp > Date.now() / 1000 ? d : null; } catch { return null; }
}
async function fireWebhooks(c, evento, dados) {
  try {
    const cl = await loadCluster(c);
    for (const w of cl.webhooks || []) {
      if (w.eventos && !w.eventos.includes(evento) && !w.eventos.includes('*')) continue;
      fetch(w.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ evento, cluster: c, dados, hora: now() }) }).catch(() => {});
    }
  } catch { /* webhook nunca derruba a operação */ }
}
function advisors(c, cl, tabs) {
  const out = [];
  const add = (nivel, titulo, detalhe, aba) => out.push({ nivel, titulo, detalhe, aba });
  if (!(cl.ips || []).length) add('aviso', 'Nenhum IP autorizado', 'A senha do cluster só funciona de IPs autorizados. Sem IP cadastrado, só a chave de API e a chave mestra entram.', 'ips');
  if (!(cl.chaves || []).length) add('info', 'Sem chave de API', 'Crie uma chave de leitura ou escrita para conectar apps sem usar a senha do cluster.', 'chaves');
  if ((cl.chaves || []).some((k) => k.permissao === 'escrita')) add('info', 'Chave com escrita ativa', 'Quem tiver essa chave pode criar, editar e apagar registros nas tabelas permitidas. Revogue se vazou.', 'chaves');
  for (const t of tabs) {
    const p = (cl.permissoes || {})[t.id] || {};
    if (p.d) add('aviso', 'Apagar liberado em ' + t.nome, 'A permissão D está ligada: chave/senha do cluster pode apagar registros de ' + t.nome + '.', 'crud');
    if (!p.r && !p.c && !p.u && !p.d) add('info', t.nome + ' fechada para a API', 'Nenhuma operação liberada: só a chave mestra acessa ' + t.nome + '.', 'crud');
    if (!(t.campos || []).length) add('info', t.nome + ' sem campos', 'Tabela sem campos definidos aceita qualquer JSON. Defina campos para validar os dados.', 'tabelas');
    if (t.registros > 5000) add('aviso', t.nome + ' com muitos registros', t.registros + ' registros num arquivo só deixam leitura e escrita mais lentas. Pense em arquivar os antigos.', 'tabelas');
  }
  if (!tabs.length) add('info', 'Cluster vazio', 'Crie a primeira tabela para começar a guardar dados.', 'tabelas');
  return out;
}
/* mini SQL: SELECT/INSERT/UPDATE/DELETE sobre as tabelas JSON */
function sqlTokens(sql) {
  const out = []; let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === "'") { let s = ''; i++; while (i < sql.length) { if (sql[i] === "'") { if (sql[i + 1] === "'") { s += "'"; i += 2; } else { i++; break; } } else s += sql[i++]; } out.push({ t: 'str', v: s }); continue; }
    if (/[0-9]/.test(ch) || (ch === '-' && /[0-9]/.test(sql[i + 1] || ''))) { let s = ''; while (i < sql.length && /[0-9.\-]/.test(sql[i])) s += sql[i++]; out.push({ t: 'num', v: Number(s) }); continue; }
    if (/[A-Za-z_]/.test(ch)) { let s = ''; while (i < sql.length && /[A-Za-z0-9_]/.test(sql[i])) s += sql[i++]; out.push({ t: 'id', v: s }); continue; }
    const two = sql.slice(i, i + 2);
    if (['!=', '<>', '>=', '<='].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; }
    if ('=<>(),*;'.includes(ch)) { out.push({ t: 'op', v: ch }); i++; continue; }
    throw bad('Caractere inesperado no SQL: ' + ch);
  }
  return out;
}
function parseSql(sql) {
  const tk = sqlTokens(String(sql || '').trim().replace(/;+\s*$/, ''));
  let i = 0;
  const peek = () => tk[i], next = () => tk[i++];
  const kw = (w) => peek() && peek().t === 'id' && peek().v.toUpperCase() === w;
  const eatKw = (w) => { if (!kw(w)) throw bad('Esperava ' + w + ' no SQL.'); i++; };
  const eatOp = (o) => { const x = next(); if (!x || x.v !== o) throw bad('Esperava "' + o + '" no SQL.'); };
  const ident = () => { const x = next(); if (!x || x.t !== 'id') throw bad('Esperava um nome no SQL.'); return x.v; };
  const valor = () => {
    const x = next(); if (!x) throw bad('Faltou um valor no SQL.');
    if (x.t === 'str' || x.t === 'num') return x.v;
    if (x.t === 'id') { const u = x.v.toUpperCase(); if (u === 'TRUE') return true; if (u === 'FALSE') return false; if (u === 'NULL') return null; }
    throw bad('Valor inválido no SQL (use texto entre aspas simples, número, true, false ou null).');
  };
  const conds = () => {
    const out = [];
    for (;;) {
      const campo = ident();
      if (kw('IS')) { i++; const nao = kw('NOT'); if (nao) i++; eatKw('NULL'); out.push({ k: campo, op: nao ? 'neq' : 'is', v: 'null' }); }
      else if (kw('LIKE') || kw('ILIKE')) { const op = next().v.toLowerCase(); out.push({ k: campo, op, v: String(valor()) }); }
      else {
        const o = next(); if (!o || o.t !== 'op') throw bad('Esperava um operador (=, !=, >, <, >=, <=).');
        const mapa = { '=': 'eq', '!=': 'neq', '<>': 'neq', '>': 'gt', '>=': 'gte', '<': 'lt', '<=': 'lte' };
        if (!mapa[o.v]) throw bad('Operador não suportado: ' + o.v);
        out.push({ k: campo, op: mapa[o.v], v: String(valor()) });
      }
      if (kw('AND')) { i++; continue; }
      return out;
    }
  };
  const cmd = (next() || {}).v;
  const up = String(cmd || '').toUpperCase();
  if (up === 'SELECT') {
    let cols = null, count = false;
    if (peek() && peek().v === '*') { i++; }
    else if (kw('COUNT')) { i++; eatOp('('); eatOp('*'); eatOp(')'); count = true; if (kw('AS')) { i++; ident(); } }
    else { cols = [ident()]; while (peek() && peek().v === ',') { i++; cols.push(ident()); } }
    eatKw('FROM');
    const tabela = ident();
    let where = [], ordem = null, limite = 100, offset = 0;
    if (kw('WHERE')) { i++; where = conds(); }
    if (kw('ORDER')) { i++; eatKw('BY'); const c = ident(); let d = ''; if (kw('DESC')) { i++; d = '-'; } else if (kw('ASC')) i++; ordem = d + c; }
    if (kw('LIMIT')) { i++; limite = Math.min(Math.max(parseInt(valor(), 10) || 100, 1), 1000); }
    if (kw('OFFSET')) { i++; offset = Math.max(parseInt(valor(), 10) || 0, 0); }
    return { tipo: 'select', tabela, cols, count, where, ordem, limite, offset };
  }
  if (up === 'INSERT') {
    eatKw('INTO'); const tabela = ident(); eatOp('(');
    const cols = [ident()]; while (peek() && peek().v === ',') { i++; cols.push(ident()); }
    eatOp(')'); eatKw('VALUES');
    const linhas = [];
    for (;;) {
      eatOp('('); const vals = [valor()]; while (peek() && peek().v === ',') { i++; vals.push(valor()); } eatOp(')');
      if (vals.length !== cols.length) throw bad('VALUES com ' + vals.length + ' valores para ' + cols.length + ' colunas.');
      const o = {}; cols.forEach((c, j) => { o[c] = vals[j]; }); linhas.push(o);
      if (peek() && peek().v === ',') { i++; continue; }
      return { tipo: 'insert', tabela, linhas };
    }
  }
  if (up === 'UPDATE') {
    const tabela = ident(); eatKw('SET');
    const sets = {};
    for (;;) { const c = ident(); eatOp('='); sets[c] = valor(); if (peek() && peek().v === ',') { i++; continue; } break; }
    if (!kw('WHERE')) throw bad('UPDATE sem WHERE é perigoso demais. Adicione um WHERE.');
    i++; return { tipo: 'update', tabela, sets, where: conds() };
  }
  if (up === 'DELETE') {
    eatKw('FROM'); const tabela = ident();
    if (!kw('WHERE')) throw bad('DELETE sem WHERE é perigoso demais. Adicione um WHERE.');
    i++; return { tipo: 'delete', tabela, where: conds() };
  }
  throw bad('SQL suportado: SELECT, INSERT, UPDATE e DELETE (com WHERE no UPDATE/DELETE).');
}
async function runSql(req, c, sql) {
  const q = parseSql(sql);
  const t = checkId(q.tabela, 'tabela');
  const op = q.tipo === 'select' ? 'r' : q.tipo === 'insert' ? 'c' : q.tipo === 'update' ? 'u' : 'd';
  await authCluster(req, c, t, op);
  const meta = await loadMeta(c, t);
  const match = (r) => (q.where || []).every((f) => matchF(r, f));
  if (q.tipo === 'select') {
    let arr = Object.values(await loadRecs(c, t)).filter(match);
    if (q.count) return { comando: 'SELECT', tabela: t, colunas: ['total'], linhas: [{ total: arr.length }], total: arr.length };
    sortRecs(arr, q.ordem || '-criado');
    const total = arr.length;
    arr = arr.slice(q.offset, q.offset + q.limite);
    const cols = q.cols || ['id', ...(meta.campos || []).map((f) => f.nome), 'criado', 'atualizado'];
    return { comando: 'SELECT', tabela: t, colunas: cols, linhas: arr.map((r) => pick(r, cols.join(','))), total };
  }
  if (q.tipo === 'insert') {
    const datas = q.linhas.map((d) => coerce(meta, cleanRec(d)));
    let created;
    await G.updateJson(RP(c, t), (recs) => {
      recs = recs || {}; const ts = now();
      created = datas.map((d) => { const id = newId(); recs[id] = { ...d, id, criado: ts, atualizado: ts }; return recs[id]; });
      return recs;
    }, 'sql: insert em ' + c + '/' + t);
    fireWebhooks(c, 'registro.criado', { tabela: t, registros: created });
    return { comando: 'INSERT', tabela: t, afetados: created.length, linhas: created };
  }
  let n = 0;
  await G.updateJson(RP(c, t), (recs) => {
    recs = recs || {}; n = 0;
    for (const r of Object.values(recs)) if (match(r)) { n++; if (q.tipo === 'update') recs[r.id] = { ...r, ...coerce(meta, cleanRec(q.sets)), atualizado: now() }; else delete recs[r.id]; }
    return recs;
  }, 'sql: ' + q.tipo + ' em ' + c + '/' + t);
  fireWebhooks(c, q.tipo === 'update' ? 'registro.atualizado' : 'registro.apagado', { tabela: t, afetados: n });
  return { comando: q.tipo.toUpperCase(), tabela: t, afetados: n };
}

/* ---------- roteador ---------- */
async function route(req, m, p, q) {
  if (p.length === 0) return ok({ nome: 'Nimbo API', versao: VERSAO, documentacao: '/API.md', saude: '/api/saude' });
  if (p[0] === 'saude' && m === 'GET') return ok({ ok: true, versao: VERSAO, hora: now() });
  if (p[0] === 'status' && m === 'GET') { adminOnly(req); return ok(await status(req)); }
  if (p[0] !== 'clusters') throw notFound();

  if (p.length === 1) {
    if (m === 'GET') { adminOnly(req); return ok(await listClusters()); }
    if (m === 'POST') { adminOnly(req); return ok(await createCluster(body(req)), 201); }
    throw notFound();
  }
  const c = checkId(p[1], 'cluster');

  if (p.length === 2) {
    if (m === 'GET') {
      const a = await authCluster(req, c);
      const cl = a.cluster || (await loadCluster(c));
      const full = pub(c, cl);
      if (!a.admin) delete full.ips;
      return ok({ ...full, tabelas: await tablesOf(c) });
    }
    if (m === 'PATCH') {
      adminOnly(req);
      const b = body(req);
      const cl = await G.updateJson(CP(c), (x) => {
        if (!x) throw new ApiError(404, 'cluster_nao_encontrado', 'Cluster ' + c + ' não existe.');
        if (b.nome !== undefined) x.nome = String(b.nome).trim() || x.nome;
        if (b.icone !== undefined) x.icone = icon(b.icone);
        return x;
      }, 'cluster: atualizar ' + c);
      return ok(pub(c, cl));
    }
    if (m === 'DELETE') {
      adminOnly(req);
      await loadCluster(c);
      await G.removeTree('clusters/' + c, 'cluster: apagar ' + c);
      return ok({ apagado: c });
    }
    throw notFound();
  }

  const sub = p[2];

  if (p.length === 3 && sub !== 'tabelas') {
    if (sub === 'senha' && m === 'PATCH') {
      adminOnly(req);
      const s = String(body(req).senha || '');
      if (s.length < 8) throw bad('A senha precisa ter ao menos 8 caracteres.');
      await loadCluster(c);
      await G.updateJson(CP(c), (x) => { x.senha = hashPw(s); return x; }, 'cluster: trocar senha de ' + c);
      return ok({ ok: true });
    }
    if (sub === 'ips' && m === 'PUT') {
      adminOnly(req);
      const ips = cleanIps(body(req).ips);
      await loadCluster(c);
      await G.updateJson(CP(c), (x) => { x.ips = ips; return x; }, 'cluster: IPs de ' + c);
      return ok({ ips });
    }
    if (sub === 'permissoes' && m === 'PUT') {
      adminOnly(req);
      const inp = body(req).permissoes;
      if (!inp || typeof inp !== 'object') throw bad('"permissoes" deve ser um objeto.');
      await loadCluster(c);
      const cl = await G.updateJson(CP(c), (x) => {
        const out = {};
        for (const t of Object.keys(x.permissoes || {})) { const v = inp[t] || {}; out[t] = { c: !!v.c, r: !!v.r, u: !!v.u, d: !!v.d }; }
        x.permissoes = out;
        return x;
      }, 'cluster: permissões de ' + c);
      return ok({ permissoes: cl.permissoes });
    }
    if (sub === 'chaves') {
      adminOnly(req);
      if (m === 'GET') { const cl = await loadCluster(c); return ok({ chaves: (cl.chaves || []).map((k) => ({ id: k.id, nome: k.nome, prefixo: k.prefixo, permissao: k.permissao, criado: k.criado })) }); }
      if (m === 'POST') {
        const b = body(req);
        const nome = String(b.nome || '').trim();
        if (!nome) throw bad('"nome" é obrigatório.');
        const permissao = b.permissao === 'leitura' ? 'leitura' : 'escrita';
        const plain = 'nmb_' + crypto.randomBytes(24).toString('hex');
        const k = { id: 'k_' + crypto.randomBytes(4).toString('hex'), nome, prefixo: plain.slice(0, 10), hash: sha(plain).toString('hex'), permissao, criado: now() };
        await loadCluster(c);
        await G.updateJson(CP(c), (x) => { x.chaves = x.chaves || []; x.chaves.push(k); return x; }, 'cluster: nova chave em ' + c);
        return ok({ id: k.id, nome, permissao, prefixo: k.prefixo, chave: plain, aviso: 'Guarde esta chave agora. Ela não será mostrada de novo.' }, 201);
      }
    }
    if (sub === 'duplicar' && m === 'POST') { adminOnly(req); return ok(await duplicarCluster(c, body(req)), 201); }
    if (sub === 'estatisticas' && m === 'GET') {
      await authCluster(req, c);
      const tabs = await tablesOf(c);
      const cl = await loadCluster(c);
      return ok({ tabelas: tabs.length, registros: tabs.reduce((a, t) => a + t.registros, 0), chaves: (cl.chaves || []).length, ips: (cl.ips || []).length, porTabela: tabs.map((t) => ({ id: t.id, nome: t.nome, registros: t.registros })) });
    }
    if (sub === 'atividade' && m === 'GET') { adminOnly(req); await loadCluster(c); return ok({ commits: await G.history('clusters/' + c, 60) }); }
    if (sub === 'exportar' && m === 'GET') {
      adminOnly(req);
      const cl = await loadCluster(c);
      const tabs = await tablesOf(c);
      const dump = { nimbo: VERSAO, cluster: { id: c, nome: cl.nome, icone: cl.icone }, tabelas: {} };
      for (const t of tabs) dump.tabelas[t.id] = { nome: t.nome, icone: t.icone, campos: t.campos, registros: Object.values(await loadRecs(c, t.id)) };
      return { raw: true, type: 'application/json; charset=utf-8', disposition: 'attachment; filename="' + c + '.json"', body: JSON.stringify(dump, null, 2) };
    }
    if (sub === 'importar' && m === 'POST') {
      adminOnly(req);
      await loadCluster(c);
      const tabs = body(req).tabelas;
      if (!tabs || typeof tabs !== 'object') throw bad('Envie { "tabelas": { nome: { campos, registros } } }.');
      let total = 0;
      for (const [nome, def] of Object.entries(tabs)) {
        const t = slug(nome);
        if (!t) continue;
        const meta = (await G.getFile(MP(c, t))) ? await loadMeta(c, t) : null;
        const regs = {};
        for (const r of Array.isArray(def.registros) ? def.registros : []) { const id = newId(); regs[id] = { ...cleanRec(r), id, criado: now(), atualizado: now() }; total++; }
        if (!meta) {
          await createTable(c, t, { nome, icone: def.icone, campos: def.campos }, regs);
          await G.updateJson(CP(c), (x) => { x.permissoes = x.permissoes || {}; x.permissoes[t] = FULL(); return x; }, 'cluster: permissões de ' + c + '/' + t);
        } else {
          await G.updateJson(RP(c, t), (x) => Object.assign(x || {}, regs), 'importar: registros em ' + c + '/' + t);
        }
      }
      return ok({ importados: total }, 201);
    }
    if (sub === 'openapi' && m === 'GET') {
      await authCluster(req, c);
      const cl = await loadCluster(c);
      return ok(openapi(c, cl, await tablesOf(c), 'https://' + (req.headers.host || 'SEU-DOMINIO') + '/api'));
    }
    if (sub === 'consulta' && m === 'POST') {
      const b = body(req);
      const t = checkId(String(b.tabela || ''), 'tabela');
      await authCluster(req, c, t, 'r');
      await loadMeta(c, t);
      const qq = { limit: b.limite, offset: b.offset, ordem: b.ordem, select: Array.isArray(b.selecionar) ? b.selecionar.join(',') : b.selecionar, q: b.busca };
      for (const [k, v] of Object.entries(b.filtros || {})) qq[k] = typeof v === 'string' && OPS.test(v) ? v : 'eq.' + v;
      return ok(listRecs(await loadRecs(c, t), qq));
    }
    if (sub === 'sql' && m === 'POST') { await loadCluster(c); return ok(await runSql(req, c, body(req).sql)); }
    if (sub === 'advisors' && m === 'GET') { adminOnly(req); const cl = await loadCluster(c); return ok({ advisors: advisors(c, cl, await tablesOf(c)) }); }
    if (sub === 'webhooks') {
      adminOnly(req);
      if (m === 'GET') { const cl = await loadCluster(c); return ok({ webhooks: cl.webhooks || [] }); }
      if (m === 'POST') {
        const b = body(req);
        const url = String(b.url || '');
        let host = '';
        try { host = new URL(url).hostname.toLowerCase(); } catch { throw bad('"url" inválida.'); }
        if (!/^https:\/\//.test(url)) throw bad('"url" precisa começar com https://');
        if (host === 'localhost' || host.endsWith('.local') || /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) throw bad('Webhook não pode apontar para rede interna.');
        const w = { id: 'w_' + crypto.randomBytes(4).toString('hex'), nome: String(b.nome || 'webhook').slice(0, 60), url, eventos: Array.isArray(b.eventos) && b.eventos.length ? b.eventos.map(String) : ['*'], criado: now() };
        await loadCluster(c);
        await G.updateJson(CP(c), (x) => { x.webhooks = x.webhooks || []; x.webhooks.push(w); return x; }, 'cluster: novo webhook em ' + c);
        return ok(w, 201);
      }
    }
    if (sub === 'storage') {
      adminOnly(req);
      if (m === 'GET') {
        await loadCluster(c);
        const dirs = await G.listDir('clusters/' + c + '/_storage');
        const buckets = [];
        for (const d of dirs.filter((x) => x.type === 'dir')) {
          const files = await G.listDir(d.path);
          buckets.push({ nome: d.name, arquivos: files.filter((f) => f.type === 'file' && f.name !== '_bucket.json').length });
        }
        return ok({ buckets });
      }
      if (m === 'POST') {
        const nome = slug(body(req).nome);
        if (!nome) throw bad('"nome" do bucket é obrigatório.');
        await loadCluster(c);
        if (await G.getFile(STP(c, nome) + '/_bucket.json')) throw new ApiError(409, 'bucket_existe', 'Bucket ' + nome + ' já existe.');
        await G.createJson(STP(c, nome) + '/_bucket.json', { nome, criado: now() }, 'storage: criar bucket ' + c + '/' + nome);
        return ok({ nome, arquivos: 0 }, 201);
      }
    }
    throw notFound();
  }

  if (sub === 'chaves' && p.length === 4 && m === 'DELETE') {
    adminOnly(req);
    await loadCluster(c);
    const kid = p[3];
    await G.updateJson(CP(c), (x) => {
      const n = (x.chaves || []).length;
      x.chaves = (x.chaves || []).filter((k) => k.id !== kid);
      if (x.chaves.length === n) throw notFound('Chave não encontrada.');
      return x;
    }, 'cluster: revogar chave em ' + c);
    return ok({ revogada: kid });
  }
  if (sub === 'webhooks' && p.length === 4 && m === 'DELETE') {
    adminOnly(req);
    await loadCluster(c);
    await G.updateJson(CP(c), (x) => {
      const n = (x.webhooks || []).length;
      x.webhooks = (x.webhooks || []).filter((w) => w.id !== p[3]);
      if (x.webhooks.length === n) throw notFound('Webhook não encontrado.');
      return x;
    }, 'cluster: remover webhook em ' + c);
    return ok({ removido: p[3] });
  }
  if (sub === 'auth') {
    const acao = p[3];
    if (p.length === 4 && acao === 'usuarios' && m === 'GET') { adminOnly(req); await loadCluster(c); const a = await loadAuth(c); return ok({ usuarios: a.usuarios.map(pubUser) }); }
    if (p.length === 4 && (acao === 'cadastro' || acao === 'usuarios') && m === 'POST') {
      if (acao === 'usuarios') adminOnly(req);
      const b = body(req);
      const email = String(b.email || '').trim().toLowerCase();
      const senha = String(b.senha || '');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad('E-mail inválido.');
      if (senha.length < 8) throw bad('A senha precisa ter ao menos 8 caracteres.');
      await loadCluster(c);
      const u = { id: 'u_' + crypto.randomBytes(6).toString('hex'), email, nome: String(b.nome || '').slice(0, 80), senha: hashPw(senha), criado: now(), ultimoLogin: null, confirmado: true };
      await G.updateJson(AP(c), (x) => {
        x = x && x.usuarios ? x : { usuarios: [] };
        if (x.usuarios.some((y) => y.email === email)) throw new ApiError(409, 'email_existe', 'Já existe usuário com esse e-mail.');
        x.usuarios.push(u);
        return x;
      }, 'auth: novo usuário em ' + c);
      return ok({ usuario: pubUser(u), token: signToken(c, u) }, 201);
    }
    if (p.length === 4 && acao === 'login' && m === 'POST') {
      const b = body(req);
      const email = String(b.email || '').trim().toLowerCase();
      await loadCluster(c);
      const a = await loadAuth(c);
      const u = a.usuarios.find((y) => y.email === email);
      if (!u || !checkPw(String(b.senha || ''), u.senha)) { addFail(clientIp(req)); throw new ApiError(401, 'login_invalido', 'E-mail ou senha incorretos.'); }
      u.ultimoLogin = now();
      await G.updateJson(AP(c), (x) => { const y = (x.usuarios || []).find((z) => z.id === u.id); if (y) y.ultimoLogin = u.ultimoLogin; return x; }, 'auth: login em ' + c);
      return ok({ usuario: pubUser(u), token: signToken(c, u) });
    }
    if (p.length === 4 && acao === 'eu' && m === 'GET') {
      const tok = verifyToken(String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
      if (!tok || tok.c !== c) throw new ApiError(401, 'token_invalido', 'Token ausente, inválido ou expirado.');
      const a = await loadAuth(c);
      const u = a.usuarios.find((y) => y.id === tok.sub);
      if (!u) throw notFound('Usuário não encontrado.');
      return ok({ usuario: pubUser(u) });
    }
    if (p.length === 5 && acao === 'usuarios' && m === 'DELETE') {
      adminOnly(req);
      await loadCluster(c);
      await G.updateJson(AP(c), (x) => {
        x = x && x.usuarios ? x : { usuarios: [] };
        const n = x.usuarios.length;
        x.usuarios = x.usuarios.filter((y) => y.id !== p[4]);
        if (x.usuarios.length === n) throw notFound('Usuário não encontrado.');
        return x;
      }, 'auth: remover usuário em ' + c);
      return ok({ removido: p[4] });
    }
    throw notFound();
  }
  if (sub === 'storage') {
    adminOnly(req);
    const bucket = checkId(p[3], 'bucket');
    await loadCluster(c);
    if (!(await G.getFile(STP(c, bucket) + '/_bucket.json'))) throw notFound('Bucket ' + bucket + ' não existe.');
    if (p.length === 4) {
      if (m === 'GET') {
        const files = (await G.listDir(STP(c, bucket))).filter((f) => f.type === 'file' && f.name !== '_bucket.json');
        const arquivos = [];
        for (const f of files) { const d = await G.getFile(f.path); if (d && d.json) arquivos.push({ nome: d.json.nome, tipo: d.json.tipo, tamanho: d.json.tamanho, criado: d.json.criado }); }
        return ok({ bucket, arquivos });
      }
      if (m === 'POST') {
        const b = body(req);
        const nome = String(b.nome || '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^\.+/, '').slice(0, 120);
        if (!nome) throw bad('"nome" do arquivo é obrigatório.');
        const base64 = String(b.base64 || '');
        if (!base64 || base64.length > 1400000) throw bad('Arquivo ausente ou grande demais (máx. ~1 MB).');
        const meta = { nome, tipo: String(b.tipo || 'application/octet-stream').slice(0, 100), tamanho: Math.floor(base64.length * 3 / 4), base64, criado: now() };
        const path = STP(c, bucket) + '/' + nome + '.json';
        const cur = await G.getFile(path);
        await G.putFile(path, meta, 'storage: enviar ' + c + '/' + bucket + '/' + nome, cur && cur.sha);
        return ok({ nome, tipo: meta.tipo, tamanho: meta.tamanho, criado: meta.criado }, 201);
      }
      if (m === 'DELETE') { await G.removeTree(STP(c, bucket), 'storage: apagar bucket ' + c + '/' + bucket); return ok({ apagado: bucket }); }
    }
    if (p.length === 5) {
      const nome = p[4].replace(/[^A-Za-z0-9._-]+/g, '-');
      const path = STP(c, bucket) + '/' + nome + '.json';
      const f = await G.getFile(path);
      if (!f || !f.json) throw notFound('Arquivo não encontrado.');
      if (m === 'GET') return { raw: true, type: f.json.tipo || 'application/octet-stream', disposition: 'attachment; filename="' + f.json.nome + '"', body: Buffer.from(f.json.base64, 'base64') };
      if (m === 'DELETE') { await G.deleteFile(path, 'storage: apagar ' + c + '/' + bucket + '/' + nome); return ok({ apagado: nome }); }
    }
    throw notFound();
  }
  if (sub === 'supabase') {
    // Transbordo seguro: o servidor escreve no Supabase com a chave secreta
    // (env SUPABASE_SECRET_KEY, nunca no navegador). Se o Supabase recusar
    // por espaço/limite, o registro cai no repo do GitHub.
    const t = checkId(p[3], 'tabela');
    const sbUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
    const sbKey = process.env.SUPABASE_SECRET_KEY || '';
    if (m === 'GET') {
      await authCluster(req, c, t, 'r');
      const locais = Object.values(await loadRecs(c, t));
      let remotos = [];
      if (sbUrl && sbKey) {
        const r = await fetch(sbUrl + '/rest/v1/' + t + '?select=*', { headers: { apikey: sbKey, Authorization: 'Bearer ' + sbKey } });
        if (r.ok) remotos = await r.json();
      }
      const vistos = new Set();
      const linhas = [];
      for (const [lista, onde] of [[remotos, 'supabase'], [locais, 'nimbo-github']])
        for (const r of lista) { const id = String(r.id); if (!vistos.has(id)) { vistos.add(id); linhas.push({ ...r, _onde: onde }); } }
      return ok({ tabela: t, total: linhas.length, registros: linhas, supabaseConfigurado: !!(sbUrl && sbKey) });
    }
    if (m === 'POST') {
      await authCluster(req, c, t, 'c');
      const meta = await loadMeta(c, t);
      const dados = coerce(meta, cleanRec(body(req)));
      if (sbUrl && sbKey) {
        try {
          const r = await fetch(sbUrl + '/rest/v1/' + t, {
            method: 'POST',
            headers: { apikey: sbKey, Authorization: 'Bearer ' + sbKey, 'content-type': 'application/json', Prefer: 'return=representation' },
            body: JSON.stringify(dados)
          });
          const resp = await r.json().catch(() => null);
          if (r.ok) return ok({ onde: 'supabase', registro: Array.isArray(resp) ? resp[0] : resp }, 201);
          const msg = (resp && (resp.message || resp.hint)) || ('Supabase ' + r.status);
          if (![402, 403, 413, 429, 507].includes(r.status) && !/quota|limit|space|storage|full|exceeded|too large/i.test(msg))
            throw new ApiError(502, 'supabase_erro', msg);
        } catch (e) {
          if (e instanceof ApiError) throw e;
          // rede caiu: transborda pro GitHub abaixo
        }
      }
      let criado;
      await G.updateJson(RP(c, t), (recs) => {
        recs = recs || {}; const id = newId(); const ts = now();
        criado = { ...dados, id, criado: ts, atualizado: ts }; recs[id] = criado; return recs;
      }, 'transbordo: registro em ' + c + '/' + t);
      fireWebhooks(c, 'registro.criado', { tabela: t, registros: [criado] });
      return ok({ onde: 'nimbo-github', registro: criado, supabaseConfigurado: !!(sbUrl && sbKey) }, 201);
    }
    throw notFound();
  }
  if (sub !== 'tabelas') throw notFound();

  if (p.length === 3) {
    if (m === 'GET') { await authCluster(req, c); return ok({ tabelas: await tablesOf(c) }); }
    if (m === 'POST') {
      adminOnly(req);
      const b = body(req);
      const t = slug(b.id || b.nome);
      if (!t) throw bad('"nome" é obrigatório.');
      await loadCluster(c);
      if (await G.getFile(MP(c, t))) throw new ApiError(409, 'tabela_existe', 'Tabela ' + t + ' já existe.');
      await createTable(c, t, b);
      await G.updateJson(CP(c), (x) => { x.permissoes = x.permissoes || {}; x.permissoes[t] = FULL(); return x; }, 'cluster: permissões de ' + c + '/' + t);
      return ok({ id: t, ...(await loadMeta(c, t)), registros: 0 }, 201);
    }
    throw notFound();
  }

  const t = checkId(p[3], 'tabela');

  if (p.length === 4) {
    if (m === 'GET') { await authCluster(req, c, t, 'r'); const meta = await loadMeta(c, t); const r = await loadRecs(c, t); return ok({ id: t, ...meta, registros: Object.keys(r).length }); }
    if (m === 'PATCH') {
      adminOnly(req);
      const b = body(req);
      const meta = await G.updateJson(MP(c, t), (x) => {
        if (!x) throw new ApiError(404, 'tabela_nao_encontrada', 'Tabela ' + t + ' não existe.');
        if (b.nome !== undefined) x.nome = String(b.nome).trim() || x.nome;
        if (b.icone !== undefined) x.icone = icon(b.icone);
        if (b.campos !== undefined) x.campos = cleanCampos(b.campos);
        return x;
      }, 'tabela: atualizar ' + c + '/' + t);
      return ok({ id: t, ...meta });
    }
    if (m === 'DELETE') {
      adminOnly(req);
      await loadMeta(c, t);
      await G.deleteFile(MP(c, t), 'tabela: apagar ' + c + '/' + t);
      await G.deleteFile(RP(c, t), 'tabela: apagar registros de ' + c + '/' + t);
      await G.updateJson(CP(c), (x) => { delete (x.permissoes || {})[t]; return x; }, 'cluster: remover permissões de ' + c + '/' + t);
      return ok({ apagado: t });
    }
    throw notFound();
  }

  const what = p[4];

  if (what === 'duplicar' && m === 'POST' && p.length === 5) {
    adminOnly(req);
    const b = body(req);
    const nt = slug(b.nome);
    if (!nt) throw bad('"nome" é obrigatório.');
    const meta = await loadMeta(c, t);
    if (await G.getFile(MP(c, nt))) throw new ApiError(409, 'tabela_existe', 'Tabela ' + nt + ' já existe.');
    await createTable(c, nt, { ...meta, nome: b.nome }, b.semDados ? {} : await loadRecs(c, t));
    await G.updateJson(CP(c), (x) => { x.permissoes = x.permissoes || {}; x.permissoes[nt] = FULL(); return x; }, 'cluster: permissões de ' + c + '/' + nt);
    return ok({ id: nt }, 201);
  }
  if (what === 'esquema' && m === 'GET' && p.length === 5) {
    await authCluster(req, c, t, 'r');
    const meta = await loadMeta(c, t);
    return ok({ id: t, nome: meta.nome, campos: [{ nome: 'id', tipo: 'texto', fixo: true }, ...(meta.campos || []), { nome: 'criado', tipo: 'data', fixo: true }, { nome: 'atualizado', tipo: 'data', fixo: true }] });
  }
  if (what === 'estatisticas' && m === 'GET' && p.length === 5) {
    await authCluster(req, c, t, 'r');
    const meta = await loadMeta(c, t);
    const arr = Object.values(await loadRecs(c, t));
    const campos = (meta.campos || []).map((f) => {
      const vals = arr.map((r) => r[f.nome]).filter((v) => v !== undefined && v !== null && v !== '');
      const o = { nome: f.nome, tipo: f.tipo, preenchidos: vals.length, vazios: arr.length - vals.length, distintos: new Set(vals.map(String)).size };
      if (f.tipo === 'numero' && vals.length) { const n = vals.map(Number); o.min = Math.min(...n); o.max = Math.max(...n); o.media = n.reduce((a, b) => a + b, 0) / n.length; }
      return o;
    });
    return ok({ registros: arr.length, campos });
  }
  if (what === 'campos') {
    adminOnly(req);
    if (p.length === 5 && m === 'POST') {
      const b = body(req);
      const novo = cleanCampos([{ nome: b.nome, tipo: b.tipo || 'texto' }])[0];
      if (!novo) throw bad('"nome" é obrigatório.');
      const meta = await G.updateJson(MP(c, t), (x) => {
        if (!x) throw new ApiError(404, 'tabela_nao_encontrada', 'Tabela ' + t + ' não existe.');
        if ((x.campos || []).some((f) => f.nome === novo.nome)) throw new ApiError(409, 'campo_existe', 'Campo ' + novo.nome + ' já existe.');
        x.campos = [...(x.campos || []), novo];
        return x;
      }, 'tabela: novo campo em ' + c + '/' + t);
      return ok({ id: t, ...meta }, 201);
    }
    if (p.length === 6 && (m === 'PATCH' || m === 'DELETE')) {
      const nome = p[5];
      let renomeado = null;
      const b = m === 'PATCH' ? body(req) : {};
      const meta = await G.updateJson(MP(c, t), (x) => {
        if (!x) throw new ApiError(404, 'tabela_nao_encontrada', 'Tabela ' + t + ' não existe.');
        const i = (x.campos || []).findIndex((f) => f.nome === nome);
        if (i < 0) throw notFound('Campo não encontrado.');
        if (m === 'DELETE') { x.campos.splice(i, 1); return x; }
        const ch = cleanCampos([{ nome: b.nome || nome, tipo: b.tipo || x.campos[i].tipo }])[0];
        if (ch.nome !== nome && x.campos.some((f) => f.nome === ch.nome)) throw new ApiError(409, 'campo_existe', 'Campo ' + ch.nome + ' já existe.');
        if (ch.nome !== nome) renomeado = ch.nome;
        x.campos[i] = ch;
        return x;
      }, 'tabela: ' + (m === 'DELETE' ? 'remover' : 'alterar') + ' campo em ' + c + '/' + t);
      if (renomeado || (m === 'DELETE' && q.dados === 'true')) {
        await G.updateJson(RP(c, t), (recs) => {
          recs = recs || {};
          for (const r of Object.values(recs)) {
            if (renomeado && nome in r) { r[renomeado] = r[nome]; delete r[nome]; }
            if (m === 'DELETE') delete r[nome];
          }
          return recs;
        }, 'tabela: migrar dados do campo em ' + c + '/' + t);
      }
      return ok({ id: t, ...meta });
    }
    throw notFound();
  }
  if (what === 'busca' && m === 'GET' && p.length === 5) {
    await authCluster(req, c, t, 'r');
    if (!q.q) throw bad('Informe ?q= para buscar.');
    return ok(listRecs(await loadRecs(c, t), q));
  }
  if (what === 'exportar' && m === 'GET' && p.length === 5) {
    await authCluster(req, c, t, 'r');
    const meta = await loadMeta(c, t);
    const rows = filtered(await loadRecs(c, t), q);
    if (q.formato === 'csv') return { raw: true, type: 'text/csv; charset=utf-8', disposition: 'attachment; filename="' + t + '.csv"', body: toCsv(rows, meta.campos || []) };
    return { raw: true, type: 'application/json; charset=utf-8', disposition: 'attachment; filename="' + t + '.json"', body: JSON.stringify(rows, null, 2) };
  }
  if (what === 'historico' && m === 'GET' && p.length === 5) {
    await authCluster(req, c, t, 'r');
    await loadMeta(c, t);
    return ok({ commits: await G.history(RP(c, t)) });
  }
  if (what !== 'registros') throw notFound();

  if (p.length === 5) {
    if (m === 'GET') { await authCluster(req, c, t, 'r'); await loadMeta(c, t); return ok(listRecs(await loadRecs(c, t), q)); }
    if (m === 'POST') {
      await authCluster(req, c, t, 'c');
      const meta = await loadMeta(c, t);
      const raw = rawBody(req);
      const many = Array.isArray(raw);
      const datas = (many ? raw : [raw]).map((d) => coerce(meta, cleanRec(d)));
      if (!datas.length || datas.length > 500) throw bad('Envie de 1 a 500 registros.');
      let created;
      await G.updateJson(RP(c, t), (recs) => {
        recs = recs || {};
        const ts = now();
        created = datas.map((d) => {
          const ex = q.upsert ? Object.values(recs).find((r) => String(r[q.upsert]) === String(d[q.upsert])) : null;
          if (ex) { recs[ex.id] = { ...ex, ...d, atualizado: ts }; return recs[ex.id]; }
          const id = newId();
          recs[id] = { ...d, id, criado: ts, atualizado: ts };
          return recs[id];
        });
        return recs;
      }, 'registro: ' + datas.length + ' em ' + c + '/' + t);
      fireWebhooks(c, 'registro.criado', { tabela: t, registros: created });
      return many ? ok({ criados: created.length, registros: created }, 201) : ok(created[0], 201);
    }
    if (m === 'PATCH' || m === 'DELETE') {
      await authCluster(req, c, t, m === 'PATCH' ? 'u' : 'd');
      const meta = await loadMeta(c, t);
      if (!parseFilters(q).length && !q.q && q.todos !== 'true') throw bad('Informe filtros (ex.: ?status=eq.novo) ou ?todos=true.');
      const data = m === 'PATCH' ? coerce(meta, cleanRec(body(req))) : null;
      let n = 0;
      await G.updateJson(RP(c, t), (recs) => {
        recs = recs || {};
        n = 0;
        for (const r of filtered(recs, q)) { n++; if (m === 'PATCH') recs[r.id] = { ...r, ...data, atualizado: now() }; else delete recs[r.id]; }
        return recs;
      }, 'registro: ' + (m === 'PATCH' ? 'atualizar' : 'apagar') + ' em lote em ' + c + '/' + t);
      return ok(m === 'PATCH' ? { atualizados: n } : { apagados: n });
    }
    throw notFound();
  }

  if (p[5] === 'lote' && p.length === 6 && m === 'POST') {
    await authCluster(req, c, t, 'c');
    const meta = await loadMeta(c, t);
    const arr = body(req).registros;
    if (!Array.isArray(arr) || !arr.length) throw bad('Envie { "registros": [ ... ] }.');
    if (arr.length > 500) throw bad('Máximo de 500 registros por lote.');
    const datas = arr.map((d) => coerce(meta, cleanRec(d)));
    let created;
    await G.updateJson(RP(c, t), (recs) => {
      recs = recs || {};
      const ts = now();
      created = datas.map((d) => { const id = newId(); const r = { ...d, id, criado: ts, atualizado: ts }; recs[id] = r; return r; });
      return recs;
    }, 'registro: lote de ' + datas.length + ' em ' + c + '/' + t);
    return ok({ criados: created.length, registros: created }, 201);
  }
  if (p[5] === 'contagem' && p.length === 6 && m === 'GET') { await authCluster(req, c, t, 'r'); return ok({ total: filtered(await loadRecs(c, t), q).length }); }
  if (p[5] === 'agregar' && p.length === 6 && m === 'GET') { await authCluster(req, c, t, 'r'); return ok(aggregate(await loadRecs(c, t), q)); }

  if (p.length === 6) {
    const rid = checkRid(p[5]);
    if (m === 'GET') {
      await authCluster(req, c, t, 'r');
      const r = (await loadRecs(c, t))[rid];
      if (!r) throw notFound('Registro não encontrado.');
      return ok(pick(r, q.select));
    }
    if (m === 'PATCH' || m === 'PUT') {
      await authCluster(req, c, t, 'u');
      const meta = await loadMeta(c, t);
      const data = coerce(meta, cleanRec(body(req)));
      let rec;
      await G.updateJson(RP(c, t), (recs) => {
        if (!recs || !recs[rid]) throw notFound('Registro não encontrado.');
        const o = recs[rid];
        rec = m === 'PUT' ? { ...data, id: rid, criado: o.criado, atualizado: now() } : { ...o, ...data, atualizado: now() };
        recs[rid] = rec;
        return recs;
      }, 'registro: editar ' + rid + ' em ' + c + '/' + t);
      fireWebhooks(c, 'registro.atualizado', { tabela: t, registro: rec });
      return ok(rec);
    }
    if (m === 'DELETE') {
      await authCluster(req, c, t, 'd');
      await G.updateJson(RP(c, t), (recs) => {
        if (!recs || !recs[rid]) throw notFound('Registro não encontrado.');
        delete recs[rid];
        return recs;
      }, 'registro: apagar ' + rid + ' em ' + c + '/' + t);
      fireWebhooks(c, 'registro.apagado', { tabela: t, id: rid });
      return ok({ apagado: rid });
    }
  }
  throw notFound();
}

module.exports = async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type,x-api-key,x-cluster-password,apikey,authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  try {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    const out = await route(req, req.method, p, parseQuery(url));
    if (out.raw) {
      res.statusCode = 200;
      res.setHeader('Content-Type', out.type);
      res.setHeader('Content-Disposition', out.disposition);
      return res.end(out.body);
    }
    res.statusCode = out.s;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.end(JSON.stringify(out.d));
  } catch (e) {
    const known = e instanceof ApiError;
    if (!known) console.error(e);
    res.statusCode = known ? e.status : 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.end(JSON.stringify({ erro: known ? e.erro : 'erro_interno', mensagem: known ? e.message : 'Erro interno.' }));
  }
};
