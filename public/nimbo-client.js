/* Nimbo Client: Supabase primeiro, GitHub quando encher.
   Uso:
   const db = NimboClient({
     supabaseUrl: 'https://SEU-REF.supabase.co',
     supabaseKey: 'SUA-ANON-OU-SERVICE-KEY',
     nimboUrl: 'https://nimbo-pi.vercel.app',
     cluster: 'teste',
     nimboKey: 'CHAVE-DO-CLUSTER'
   });
   await db.insert('clientes', { nome: 'Marina' });
   const linhas = await db.select('clientes');
   Regra: escreve no Supabase; se ele recusar por espaço/limite/erro,
   escreve no Nimbo (repo do GitHub). Leitura junta os dois, sem duplicar id.
*/
(function (global) {
  function NimboClient(cfg) {
    const sb = cfg.supabaseUrl.replace(/\/$/, '');
    const nb = cfg.nimboUrl.replace(/\/$/, '');
    async function sbReq(method, tabela, body) {
      const r = await fetch(sb + '/rest/v1/' + tabela, {
        method,
        headers: {
          apikey: cfg.supabaseKey,
          Authorization: 'Bearer ' + cfg.supabaseKey,
          'content-type': 'application/json',
          Prefer: 'return=representation'
        },
        body: body ? JSON.stringify(body) : undefined
      });
      const dados = await r.json().catch(() => null);
      if (!r.ok) {
        const e = new Error((dados && (dados.message || dados.hint)) || ('Supabase ' + r.status));
        e.status = r.status;
        throw e;
      }
      return dados;
    }
    async function nbReq(method, rota, body) {
      const r = await fetch(nb + '/api/clusters/' + cfg.cluster + rota, {
        method,
        headers: { apikey: cfg.nimboKey, 'content-type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined
      });
      const dados = await r.json().catch(() => null);
      if (!r.ok) throw new Error((dados && dados.mensagem) || ('Nimbo ' + r.status));
      return dados;
    }
    const cheio = (e) =>
      [402, 403, 413, 429, 507].includes(e.status) ||
      /quota|limit|space|storage|full|exceeded|too large/i.test(e.message || '');
    return {
      async insert(tabela, registro) {
        try {
          const [linha] = await sbReq('POST', tabela, registro);
          return { onde: 'supabase', registro: linha };
        } catch (e) {
          if (!cheio(e) && cfg.soOverflow) throw e;
          const salvo = await nbReq('POST', '/tabelas/' + tabela + '/registros', registro);
          return { onde: 'nimbo-github', registro: salvo, motivo: e.message };
        }
      },
      async select(tabela) {
        const [a, b] = await Promise.allSettled([
          sbReq('GET', tabela + '?select=*'),
          nbReq('GET', '/tabelas/' + tabela + '/registros?limit=500')
        ]);
        const vistos = new Set();
        const linhas = [];
        const junta = (lista, onde) => (lista || []).forEach((r) => {
          const id = String(r.id);
          if (!vistos.has(id)) { vistos.add(id); linhas.push({ ...r, _onde: onde }); }
        });
        if (a.status === 'fulfilled') junta(a.value, 'supabase');
        if (b.status === 'fulfilled') junta(b.value.registros, 'nimbo-github');
        return linhas;
      },
      async status() {
        const [a, b] = await Promise.allSettled([
          fetch(sb + '/rest/v1/', { headers: { apikey: cfg.supabaseKey } }),
          nbReq('GET', '/estatisticas')
        ]);
        return {
          supabase: a.status === 'fulfilled' ? 'online' : 'erro',
          nimbo: b.status === 'fulfilled' ? b.value : 'erro'
        };
      }
    };
  }
  global.NimboClient = NimboClient;
  if (typeof module !== 'undefined') module.exports = NimboClient;
})(typeof window !== 'undefined' ? window : globalThis);
