'use strict';
const crypto = require('crypto');
const G = require('../lib/github');
const { ApiError } = G;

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

const slug = (s) =>
  String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
const checkId = (v, what) => { if (!/^[a-z0-9-]{1,48}$/.test(v)) throw bad(`Identificador de ${what} inválido.`); return v; };
const checkRid = (v) => { if (!/^[A-Za-z0-9_-]{1,64}$/.test(v)) throw bad('Identificador de registro inválido.'); return v; };
const icon = (v) => (/^[0-9a-f]{4,6}(-[0-9a-f]{4,6})*$/i.test(String(v || '')) ? String(v).toLowerCase() : '1f4e6');

function body(req) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { throw bad('Corpo JSON inválido.'); } }
  return b && typeof b === 'object' ? b : {};
}

/* ---------- senha e IP ---------- */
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
    if (!v4 && !v6) throw bad(`IP inválido: ${v}`);
    if (!out.includes(v)) out.push(v);
  }
  return out;
}

/* ---------- autorização ---------- */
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
  const pw = req.headers['x-cluster-password'];
  if (!pw) { addFail(ip); throw new ApiError(401, 'nao_autenticado', 'Envie x-api-key ou x-cluster-password.'); }
  const cl = await loadCluster(c);
  if (!ipAllowed(ip, cl.ips || [])) { addFail(ip); throw new ApiError(403, 'ip_nao_autorizado', 'Seu IP não está autorizado neste cluster.'); }
  if (!checkPw(pw, cl.senha)) { addFail(ip); throw new ApiError(401, 'senha_invalida', 'Senha do cluster incorreta.'); }
  if (op && t) {
    const p = (cl.permissoes || {})[t];
    if (!p || !p[op]) throw new ApiError(403, 'sem_permissao', `Sem permissão ${op.toUpperCase()} na tabela "${t}".`);
  }
  return { admin: false, cluster: cl };
}

/* ---------- modelo ---------- */
const CP = (c) => `clusters/${c}/_cluster.json`;
const MP = (c, t) => `clusters/${c}/${t}/_meta.json`;
const RP = (c, t) => `clusters/${c}/${t}/registros.json`;
const FULL = () => ({ c: true, r: true, u: true, d: true });
const TIPOS = ['texto', 'numero', 'booleano', 'data'];

async function loadCluster(c) {
  const f = await G.getFile(CP(c));
  if (!f) throw new ApiError(404, 'cluster_nao_encontrado', `Cluster "${c}" não existe.`);
  return f.json;
}
async function loadMeta(c, t) {
  const f = await G.getFile(MP(c, t));
  if (!f) throw new ApiError(404, 'tabela_nao_encontrada', `Tabela "${t}" não existe no cluster "${c}".`);
  return f.json;
}
async function loadRecs(c, t) {
  const f = await G.getFile(RP(c, t));
  if (!f) throw new ApiError(404, 'tabela_nao_encontrada', `Tabela "${t}" não existe no cluster "${c}".`);
  return f.json || {};
}
const pub = (id, cl) => ({ id, nome: cl.nome, icone: cl.icone, criado: cl.criado, ips: cl.ips || [], permissoes: cl.permissoes || {} });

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
    if (!TIPOS.includes(tipo)) throw bad(`Tipo de campo inválido: ${tipo}. Use ${TIPOS.join(', ')}.`);
    if (['id', 'criado', 'atualizado'].includes(nome)) throw bad(`"${nome}" é um nome reservado.`);
    if (seen.has(nome)) continue;
    seen.add(nome);
    out.push({ nome, tipo });
  }
  return out;
}

async function createTable(c, t, tb) {
  const nome = String(tb.nome || t).trim();
  await G.createJson(MP(c, t), { nome, icone: icon(tb.icone), campos: cleanCampos(tb.campos), criado: new Date().toISOString() }, `tabela: criar ${c}/${t}`);
  await G.createJson(RP(c, t), {}, `tabela: iniciar registros de ${c}/${t}`);
}

async function tablesOf(c) {
  const dirs = (await G.listDir(`clusters/${c}`)).filter((x) => x.type === 'dir');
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
    const t = (await G.listDir(`clusters/${d.name}`)).filter((x) => x.type === 'dir');
    return { ...pub(d.name, f.json), tabelas: t.length };
  }));
  return { clusters: list.filter(Boolean) };
}

async function createCluster(b) {
  const nome = String(b.nome || '').trim();
  if (!nome) throw bad('"nome" é obrigatório.');
  const id = slug(b.id || nome);
  if (!id) throw bad('Nome inválido.');
  if (await G.getFile(CP(id))) throw new ApiError(409, 'cluster_existe', `Cluster "${id}" já existe.`);
  const senha = String(b.senha || '');
  if (senha.length < 8) throw bad('A senha precisa ter ao menos 8 caracteres.');
  const tabelas = (Array.isArray(b.tabelas) ? b.tabelas : []).map((x) => (typeof x === 'string' ? { nome: x } : x || {}));
  const cl = { nome, icone: icon(b.icone), criado: new Date().toISOString(), senha: hashPw(senha), ips: cleanIps(b.ips), permissoes: {} };
  const ids = [];
  for (const tb of tabelas) {
    const tid = slug(tb.nome);
    if (!tid) throw bad('Nome de tabela inválido.');
    if (!ids.includes(tid)) { ids.push(tid); cl.permissoes[tid] = FULL(); }
  }
  await G.createJson(CP(id), cl, `cluster: criar ${id}`);
  for (const tid of ids) await createTable(id, tid, tabelas.find((x) => slug(x.nome) === tid));
  return { ...pub(id, cl), tabelas: ids.length };
}

/* ---------- registros ---------- */
const newId = () => 'r_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function cleanRec(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw bad('O registro deve ser um objeto JSON.');
  const r = { ...o };
  delete r.id; delete r.criado; delete r.atualizado;
  if (JSON.stringify(r).length > 100000) throw bad('Registro grande demais (máx. 100 KB).');
  return r;
}
function listRecs(recs, q) {
  let arr = Object.values(recs);
  if (q.q) {
    const s = String(q.q).toLowerCase();
    arr = arr.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(s)));
  }
  const ord = q.ordem || '-criado';
  const desc = ord.startsWith('-');
  const k = ord.replace(/^-/, '');
  arr.sort((a, b) => {
    const x = a[k], y = b[k];
    if (x === y) return 0;
    if (x === undefined) return 1;
    if (y === undefined) return -1;
    return (x > y ? 1 : -1) * (desc ? -1 : 1);
  });
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 50, 1), 500);
  const offset = Math.max(parseInt(q.offset, 10) || 0, 0);
  return { total: arr.length, limit, offset, registros: arr.slice(offset, offset + limit) };
}
function toCsv(rows, campos) {
  const cols = [...new Set(['id', ...campos.map((c) => c.nome), ...rows.flatMap((r) => Object.keys(r))])];
  const esc = (v) => { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return '\ufeff' + [cols.join(',')].concat(rows.map((r) => cols.map((k) => esc(r[k])).join(','))).join('\n');
}

/* ---------- status ---------- */
async function status(req) {
  const out = { api: 'ok', versao: '1.0.0', seuIp: clientIp(req) };
  try {
    const [rate, repo] = await Promise.all([G.rate(), G.repoInfo()]);
    out.github = { ok: repo.ok, repo: repo.nome, privado: repo.privado, limite: rate.limit, restantes: rate.remaining, reinicia: rate.reset ? new Date(rate.reset * 1000).toISOString() : null };
  } catch (e) {
    out.github = { ok: false, erro: e.message };
  }
  return out;
}

/* ---------- roteador ---------- */
async function route(req, m, p, q) {
  if (p.length === 0) return ok({ nome: 'Nimbo API', versao: '1.0.0', documentacao: '/API.md' });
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
        if (!x) throw new ApiError(404, 'cluster_nao_encontrado', `Cluster "${c}" não existe.`);
        if (b.nome !== undefined) x.nome = String(b.nome).trim() || x.nome;
        if (b.icone !== undefined) x.icone = icon(b.icone);
        return x;
      }, `cluster: atualizar ${c}`);
      return ok(pub(c, cl));
    }
    if (m === 'DELETE') {
      adminOnly(req);
      await loadCluster(c);
      await G.removeTree(`clusters/${c}`, `cluster: apagar ${c}`);
      return ok({ apagado: c });
    }
    throw notFound();
  }

  const sub = p[2];

  if (sub === 'senha' && m === 'PATCH' && p.length === 3) {
    adminOnly(req);
    const s = String(body(req).senha || '');
    if (s.length < 8) throw bad('A senha precisa ter ao menos 8 caracteres.');
    await loadCluster(c);
    await G.updateJson(CP(c), (x) => { x.senha = hashPw(s); return x; }, `cluster: trocar senha de ${c}`);
    return ok({ ok: true });
  }
  if (sub === 'ips' && m === 'PUT' && p.length === 3) {
    adminOnly(req);
    const ips = cleanIps(body(req).ips);
    await loadCluster(c);
    await G.updateJson(CP(c), (x) => { x.ips = ips; return x; }, `cluster: IPs de ${c}`);
    return ok({ ips });
  }
  if (sub === 'permissoes' && m === 'PUT' && p.length === 3) {
    adminOnly(req);
    const inp = body(req).permissoes;
    if (!inp || typeof inp !== 'object') throw bad('"permissoes" deve ser um objeto.');
    await loadCluster(c);
    const cl = await G.updateJson(CP(c), (x) => {
      const out = {};
      for (const t of Object.keys(x.permissoes || {})) {
        const v = inp[t] || {};
        out[t] = { c: !!v.c, r: !!v.r, u: !!v.u, d: !!v.d };
      }
      x.permissoes = out;
      return x;
    }, `cluster: permissões de ${c}`);
    return ok({ permissoes: cl.permissoes });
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
      if (await G.getFile(MP(c, t))) throw new ApiError(409, 'tabela_existe', `Tabela "${t}" já existe.`);
      await createTable(c, t, b);
      await G.updateJson(CP(c), (x) => { x.permissoes = x.permissoes || {}; x.permissoes[t] = FULL(); return x; }, `cluster: permissões de ${c}/${t}`);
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
        if (!x) throw new ApiError(404, 'tabela_nao_encontrada', `Tabela "${t}" não existe.`);
        if (b.nome !== undefined) x.nome = String(b.nome).trim() || x.nome;
        if (b.icone !== undefined) x.icone = icon(b.icone);
        if (b.campos !== undefined) x.campos = cleanCampos(b.campos);
        return x;
      }, `tabela: atualizar ${c}/${t}`);
      return ok({ id: t, ...meta });
    }
    if (m === 'DELETE') {
      adminOnly(req);
      await loadMeta(c, t);
      await G.deleteFile(MP(c, t), `tabela: apagar ${c}/${t}`);
      await G.deleteFile(RP(c, t), `tabela: apagar registros de ${c}/${t}`);
      await G.updateJson(CP(c), (x) => { delete (x.permissoes || {})[t]; return x; }, `cluster: remover permissões de ${c}/${t}`);
      return ok({ apagado: t });
    }
    throw notFound();
  }

  const what = p[4];

  if (what === 'busca' && m === 'GET' && p.length === 5) {
    await authCluster(req, c, t, 'r');
    if (!q.q) throw bad('Informe ?q= para buscar.');
    return ok(listRecs(await loadRecs(c, t), q));
  }
  if (what === 'exportar' && m === 'GET' && p.length === 5) {
    await authCluster(req, c, t, 'r');
    const meta = await loadMeta(c, t);
    const rows = Object.values(await loadRecs(c, t));
    if (q.formato === 'csv') return { raw: true, type: 'text/csv; charset=utf-8', disposition: `attachment; filename="${t}.csv"`, body: toCsv(rows, meta.campos || []) };
    return { raw: true, type: 'application/json; charset=utf-8', disposition: `attachment; filename="${t}.json"`, body: JSON.stringify(rows, null, 2) };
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
      await loadMeta(c, t);
      const data = cleanRec(body(req));
      let rec;
      await G.updateJson(RP(c, t), (recs) => {
        recs = recs || {};
        const id = newId(), now = new Date().toISOString();
        rec = { ...data, id, criado: now, atualizado: now };
        recs[id] = rec;
        return recs;
      }, `registro: criar em ${c}/${t}`);
      return ok(rec, 201);
    }
    throw notFound();
  }

  if (p[5] === 'lote' && p.length === 6 && m === 'POST') {
    await authCluster(req, c, t, 'c');
    await loadMeta(c, t);
    const arr = body(req).registros;
    if (!Array.isArray(arr) || !arr.length) throw bad('Envie { "registros": [ ... ] }.');
    if (arr.length > 500) throw bad('Máximo de 500 registros por lote.');
    const datas = arr.map(cleanRec);
    let created;
    await G.updateJson(RP(c, t), (recs) => {
      recs = recs || {};
      const now = new Date().toISOString();
      created = datas.map((d) => { const id = newId(); const r = { ...d, id, criado: now, atualizado: now }; recs[id] = r; return r; });
      return recs;
    }, `registro: lote de ${datas.length} em ${c}/${t}`);
    return ok({ criados: created.length, registros: created }, 201);
  }

  if (p.length === 6) {
    const rid = checkRid(p[5]);
    if (m === 'GET') {
      await authCluster(req, c, t, 'r');
      const r = (await loadRecs(c, t))[rid];
      if (!r) throw notFound('Registro não encontrado.');
      return ok(r);
    }
    if (m === 'PATCH') {
      await authCluster(req, c, t, 'u');
      const data = cleanRec(body(req));
      let rec;
      await G.updateJson(RP(c, t), (recs) => {
        if (!recs || !recs[rid]) throw notFound('Registro não encontrado.');
        rec = { ...recs[rid], ...data, atualizado: new Date().toISOString() };
        recs[rid] = rec;
        return recs;
      }, `registro: editar ${rid} em ${c}/${t}`);
      return ok(rec);
    }
    if (m === 'DELETE') {
      await authCluster(req, c, t, 'd');
      await G.updateJson(RP(c, t), (recs) => {
        if (!recs || !recs[rid]) throw notFound('Registro não encontrado.');
        delete recs[rid];
        return recs;
      }, `registro: apagar ${rid} em ${c}/${t}`);
      return ok({ apagado: rid });
    }
  }
  throw notFound();
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type,x-api-key,x-cluster-password');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  try {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    const q = Object.fromEntries(url.searchParams);
    const out = await route(req, req.method, p, q);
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
