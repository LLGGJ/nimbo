'use strict';

class ApiError extends Error {
  constructor(status, erro, mensagem) {
    super(mensagem);
    this.status = status;
    this.erro = erro;
  }
}

function cfg() {
  const token = process.env.GITHUB_TOKEN;
  let owner = process.env.GITHUB_OWNER;
  let repo = process.env.GITHUB_REPO;
  if (repo && repo.includes('/')) [owner, repo] = repo.split('/');
  if (!token || !owner || !repo) {
    throw new ApiError(500, 'configuracao', 'Defina GITHUB_TOKEN, GITHUB_OWNER e GITHUB_REPO nas variáveis da Vercel.');
  }
  return { token, owner, repo, branch: process.env.GITHUB_BRANCH || 'main' };
}

async function gh(method, path, body) {
  const c = cfg();
  const r = await fetch('https://api.github.com' + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + c.token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'nimbo-api',
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });
  let data = null;
  const txt = await r.text();
  if (txt) { try { data = JSON.parse(txt); } catch { data = txt; } }
  if ((r.status === 403 || r.status === 429) && r.headers.get('x-ratelimit-remaining') === '0') {
    throw new ApiError(429, 'limite_github', 'Limite de requisições do GitHub atingido. Tente de novo mais tarde.');
  }
  return { status: r.status, data, headers: r.headers };
}

const repoPath = (p) => { const c = cfg(); return `/repos/${c.owner}/${c.repo}/${p}`; };
const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');

// cache de leitura curto (por instância)
const cache = new Map();
const TTL = 3000;
const cget = (k) => { const e = cache.get(k); if (e && Date.now() - e.t < TTL) return e.v; cache.delete(k); return undefined; };
const cset = (k, v) => cache.set(k, { t: Date.now(), v });

async function getFile(path) {
  const k = 'f:' + path;
  const hit = cget(k);
  if (hit !== undefined) return hit;
  const c = cfg();
  const r = await gh('GET', repoPath(`contents/${encPath(path)}?ref=${encodeURIComponent(c.branch)}`));
  if (r.status === 404) { cset(k, null); return null; }
  if (r.status !== 200) throw new ApiError(502, 'github', `GitHub respondeu ${r.status} ao ler ${path}`);
  let content = r.data.content;
  if (!content && r.data.sha && r.data.size > 0) {
    const b = await gh('GET', repoPath(`git/blobs/${r.data.sha}`));
    content = b.data.content;
  }
  const text = Buffer.from(content || '', 'base64').toString('utf8');
  const out = { sha: r.data.sha, json: text ? JSON.parse(text) : null };
  cset(k, out);
  return out;
}

async function putFile(path, obj, message, sha) {
  const c = cfg();
  const r = await gh('PUT', repoPath(`contents/${encPath(path)}`), {
    message,
    branch: c.branch,
    sha: sha || undefined,
    content: Buffer.from(JSON.stringify(obj, null, 2)).toString('base64')
  });
  cache.clear();
  if (r.status !== 200 && r.status !== 201) {
    if (r.status === 409 || r.status === 422) return r;
    throw new ApiError(502, 'github', `Falha ao gravar ${path} (${r.status})`);
  }
  return r;
}

// le, aplica fn e grava; refaz se houver conflito de SHA
async function updateJson(path, fn, message) {
  for (let i = 0; i < 5; i++) {
    cache.clear();
    const cur = await getFile(path);
    const next = await fn(cur ? cur.json : null);
    const r = await putFile(path, next, message, cur && cur.sha);
    if (r.status === 200 || r.status === 201) return next;
    await new Promise((s) => setTimeout(s, 150 * (i + 1)));
  }
  throw new ApiError(409, 'conflito', 'Conflito de commit persistente. Tente novamente.');
}

async function createJson(path, obj, message) {
  const r = await putFile(path, obj, message);
  if (r.status !== 200 && r.status !== 201) throw new ApiError(409, 'ja_existe', `${path} já existe.`);
  return obj;
}

async function deleteFile(path, message) {
  const f = await getFile(path);
  if (!f) return;
  const c = cfg();
  const r = await gh('DELETE', repoPath(`contents/${encPath(path)}`), { message, sha: f.sha, branch: c.branch });
  cache.clear();
  if (r.status !== 200) throw new ApiError(502, 'github', `Falha ao apagar ${path} (${r.status})`);
}

async function listDir(path) {
  const k = 'd:' + path;
  const hit = cget(k);
  if (hit) return hit;
  const c = cfg();
  const r = await gh('GET', repoPath(`contents/${encPath(path)}?ref=${encodeURIComponent(c.branch)}`));
  if (r.status === 404) return [];
  if (r.status !== 200 || !Array.isArray(r.data)) throw new ApiError(502, 'github', `GitHub respondeu ${r.status} ao listar ${path}`);
  const out = r.data.map((x) => ({ name: x.name, type: x.type, path: x.path, size: x.size || 0 }));
  cset(k, out);
  return out;
}

async function removeTree(path, message) {
  for (const e of await listDir(path)) {
    if (e.type === 'dir') await removeTree(e.path, message);
    else await deleteFile(e.path, message);
  }
}

async function history(path, n = 30) {
  const c = cfg();
  const r = await gh('GET', repoPath(`commits?sha=${encodeURIComponent(c.branch)}&path=${encodeURIComponent(path)}&per_page=${n}`));
  if (r.status !== 200) return [];
  return r.data.map((x) => ({
    sha: x.sha.slice(0, 7),
    mensagem: (x.commit.message || '').split('\n')[0],
    autor: x.commit.author && x.commit.author.name,
    data: x.commit.author && x.commit.author.date,
    url: x.html_url
  }));
}

async function rate() {
  const r = await gh('GET', '/rate_limit');
  return (r.data && r.data.resources && r.data.resources.core) || {};
}

async function repoInfo() {
  const c = cfg();
  const r = await gh('GET', repoPath(''));
  if (r.status === 200) return { ok: true, nome: r.data && r.data.full_name, privado: r.data && r.data.private };
  // token fino pode não ter permissão de metadados; confirma pelo conteúdo, que é o que a API usa
  const lista = await listDir('clusters');
  return { ok: Array.isArray(lista), nome: c.owner + '/' + c.repo, privado: true };
}

module.exports = { ApiError, getFile, putFile, createJson, updateJson, deleteFile, listDir, removeTree, history, rate, repoInfo };
