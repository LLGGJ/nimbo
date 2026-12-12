# Nimbo API

Base: `https://SEU-DOMINIO/api`. Todas as respostas são JSON. Erros têm o formato `{ "erro": "codigo", "mensagem": "texto" }`.

## Autenticação

| Header | Quem usa | O que libera |
|---|---|---|
| `x-api-key` | painel e administração | tudo (chave mestra, variável `NIMBO_API_KEY`) |
| `x-cluster-password` | apps e serviços externos | dados do cluster, limitados pelo CRUD de cada tabela |

Acesso por senha de cluster exige que o IP de quem chama esteja em `ips` do cluster. Erros: `401` sem credencial ou senha errada, `403` IP não autorizado ou sem permissão C/R/U/D, `429` muitas tentativas.

## Estrutura no repositório de dados

```
clusters/<cluster>/_cluster.json        nome, icone, hash da senha, ips, permissoes
clusters/<cluster>/<tabela>/_meta.json  nome, icone, campos
clusters/<cluster>/<tabela>/registros.json  { "<id>": { ...registro } }
```

Cada alteração é um commit. Os registros de uma tabela ficam em um único arquivo, o que permite lote num commit só. O limite prático é de alguns MB por tabela (o GitHub aceita até 100 MB por arquivo).

## Clusters

### `GET /clusters` (mestra)
Lista clusters. Resposta: `{ "clusters": [{ "id", "nome", "icone", "criado", "ips", "permissoes", "tabelas": 3 }] }`

### `POST /clusters` (mestra)
```json
{ "nome": "Meu Negocio", "icone": "1f4e6", "senha": "minimo-8-caracteres", "ips": ["189.40.12.77", "203.0.113.0/24"], "tabelas": ["clientes", { "nome": "pedidos", "campos": ["valor:numero"] }] }
```
Resposta `201`. O `id` é o nome em minúsculas com hífens (`meu-negocio`). Erros: `409 cluster_existe`, `400` senha curta ou IP inválido.

### `GET /clusters/:c` (mestra, ou senha + IP)
Detalhe do cluster com a lista de tabelas, campos e contagem de registros.

### `PATCH /clusters/:c` (mestra)
Corpo: `{ "nome", "icone" }` (ambos opcionais).

### `DELETE /clusters/:c` (mestra)
Apaga o cluster e tudo dentro. O histórico de commits permanece no GitHub.

### `PATCH /clusters/:c/senha` (mestra)
Corpo: `{ "senha": "nova-senha" }`. A senha é guardada só como hash scrypt.

### `PUT /clusters/:c/ips` (mestra)
Corpo: `{ "ips": ["189.40.12.77", "203.0.113.0/24"] }`. Lista vazia bloqueia todo acesso externo.

### `PUT /clusters/:c/permissoes` (mestra)
Corpo: `{ "permissoes": { "clientes": { "c": true, "r": true, "u": true, "d": false } } }`

## Tabelas

Tipos de campo: `texto`, `numero`, `booleano`, `data`. Nomes reservados: `id`, `criado`, `atualizado`.

### `GET /clusters/:c/tabelas` (mestra, ou senha + IP)
### `POST /clusters/:c/tabelas` (mestra)
`{ "nome": "clientes", "icone": "1f465", "campos": ["nome", "email", "idade:numero"] }` → `201`
### `GET /clusters/:c/tabelas/:t` (R)
### `PATCH /clusters/:c/tabelas/:t` (mestra)
`{ "nome", "icone", "campos" }`
### `DELETE /clusters/:c/tabelas/:t` (mestra)

## Registros

Todo registro ganha `id`, `criado` e `atualizado`.

### `GET /clusters/:c/tabelas/:t/registros` (R)
Query: `limit` (1 a 500, padrão 50), `offset`, `ordem` (`campo` ou `-campo`, padrão `-criado`), `q` (busca em texto).
Resposta: `{ "total": 128, "limit": 50, "offset": 0, "registros": [ ... ] }`

### `POST /clusters/:c/tabelas/:t/registros` (C)
Corpo: objeto com os campos. Resposta `201` com o registro criado.

### `POST /clusters/:c/tabelas/:t/registros/lote` (C)
Corpo: `{ "registros": [ {...}, {...} ] }`, até 500, tudo em um commit. Resposta `201`: `{ "criados": 2, "registros": [...] }`

### `GET /clusters/:c/tabelas/:t/registros/:rid` (R)
### `PATCH /clusters/:c/tabelas/:t/registros/:rid` (U)
Mescla os campos enviados.
### `DELETE /clusters/:c/tabelas/:t/registros/:rid` (D)

## Extras

### `GET /clusters/:c/tabelas/:t/busca?q=termo` (R)
Mesmo formato da listagem.
### `GET /clusters/:c/tabelas/:t/exportar?formato=json|csv` (R)
Download do arquivo.
### `GET /clusters/:c/tabelas/:t/historico` (R)
`{ "commits": [{ "sha", "mensagem", "autor", "data", "url" }] }`
### `GET /status` (mestra)
`{ "api": "ok", "versao", "seuIp", "github": { "ok", "repo", "privado", "limite", "restantes", "reinicia" } }`

## Exemplo

```bash
curl -X POST https://SEU-DOMINIO/api/clusters/meu-negocio/tabelas/clientes/registros \
  -H 'x-cluster-password: sua-senha' -H 'content-type: application/json' \
  -d '{"nome":"Marina","email":"marina@estudio.com"}'
```


## API v2 (adições)

Autenticação extra: header `apikey` com uma chave do cluster (`nmb_...`), criada no painel em **Chaves de API**. Chave de leitura só faz operações `R`; chave de escrita segue o CRUD da tabela. Chaves são guardadas só como hash e a completa só aparece na criação.

| Rota | O que faz |
|---|---|
| `GET/POST /clusters/:c/chaves` · `DELETE /clusters/:c/chaves/:id` | Lista, cria e revoga chaves de API |
| `POST /clusters/:c/duplicar` | Duplica cluster, tabelas e registros (`nome`, `senha`, `copiarIps`) |
| `GET /clusters/:c/estatisticas` | Totais e registros por tabela |
| `GET /clusters/:c/atividade` | Commits recentes do cluster |
| `GET /clusters/:c/exportar` · `POST /clusters/:c/importar` | Baixa / importa o cluster em JSON |
| `GET /clusters/:c/openapi` | Esquema OpenAPI 3 do cluster |
| `POST /clusters/:c/consulta` | Consulta com `tabela`, `filtros`, `ordem`, `limite`, `selecionar` |
| `POST /clusters/:c/tabelas/:t/duplicar` | Duplica tabela (`nome`, `semDados`) |
| `GET /clusters/:c/tabelas/:t/esquema` · `/estatisticas` | Campos com fixos; preenchidos/distintos/min/média/max |
| `POST/PATCH/DELETE /clusters/:c/tabelas/:t/campos[/:nome]` | Adiciona, renomeia (migra dados) e remove campos |
| `GET .../registros/contagem` · `/agregar?funcao=count\|sum\|avg\|min\|max&campo=` | Contagem e agregação |
| `PATCH/DELETE .../registros?campo=eq.valor` | Atualiza/apaga em lote com filtro (ou `?todos=true`) |

Filtros na listagem: `?campo=operador.valor` com `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `like`, `ilike`, `in`, `is`. Criação aceita array de registros e `?upsert=campo`. Saúde pública: `GET /saude`.

## API v2.1 (produtos estilo Supabase)

| Rota | O que faz |
|---|---|
| `POST /clusters/:c/sql` | `{ "sql": "SELECT * FROM clientes WHERE idade >= 18 ORDER BY nome LIMIT 25" }`. Suporta SELECT (com `count(*)`), INSERT, UPDATE e DELETE; UPDATE/DELETE exigem WHERE. Respeita chave, senha+IP, token de usuário e o CRUD da tabela. |
| `POST /clusters/:c/auth/cadastro` | Cadastra usuário do app (`email`, `senha`, `nome`) e devolve `{ usuario, token }`. Público. |
| `POST /clusters/:c/auth/login` | Login do usuário; token assinado válido por 7 dias. |
| `GET /clusters/:c/auth/eu` | Usuário do `Authorization: Bearer TOKEN`. O token também lê/escreve nas tabelas conforme o CRUD. |
| `GET /clusters/:c/auth/usuarios` · `DELETE /clusters/:c/auth/usuarios/:id` | Lista e remove usuários (chave mestra). Senha guardada só como hash scrypt. |
| `GET/POST /clusters/:c/storage` | Lista e cria buckets. |
| `GET/POST/DELETE /clusters/:c/storage/:bucket` | Lista arquivos, envia arquivo (`nome`, `tipo`, `base64`, até ~1 MB) e apaga o bucket. |
| `GET/DELETE /clusters/:c/storage/:bucket/:arquivo` | Baixa e apaga um arquivo. |
| `GET/POST /clusters/:c/webhooks` · `DELETE /clusters/:c/webhooks/:id` | Webhooks de `registro.criado`, `registro.atualizado` e `registro.apagado` (POST na URL com evento e dados). |
| `GET /clusters/:c/advisors` | Checagens de segurança e organização do cluster. |

## Supabase primeiro, GitHub quando encher

O arquivo `public/nimbo-client.js` é o cliente de transbordo: escreve no Supabase
e, se ele recusar por espaço/limite (402, 403, 413, 429, 507 ou erro de quota),
salva no Nimbo, ou seja, no repo de dados do GitHub. A leitura junta os dois
lados sem duplicar `id`, marcando `_onde: "supabase"` ou `"nimbo-github"`.

```html
<script src="https://nimbo-pi.vercel.app/nimbo-client.js"></script>
<script>
  const db = NimboClient({
    supabaseUrl: 'https://SEU-REF.supabase.co',
    supabaseKey: 'SUA-CHAVE-DO-SUPABASE',
    nimboUrl: 'https://nimbo-pi.vercel.app',
    cluster: 'teste',
    nimboKey: 'CHAVE-DO-CLUSTER'
  });
  await db.insert('clientes', { nome: 'Marina' });
  const linhas = await db.select('clientes');
</script>
```

Pré-requisitos: a tabela precisa existir nos dois lados com o mesmo nome, e a
chave do cluster precisa ter permissão C/R na tabela (aba Permissões do painel).

## Transbordo seguro (RLS fechado)

Com o RLS do Supabase fechado, quem escreve lá é o servidor do Nimbo com a
chave secreta guardada na variável `SUPABASE_SECRET_KEY` da Vercel. O app só
fala com o Nimbo:

- `POST /clusters/:c/supabase/:tabela` com a chave do cluster: tenta o
  Supabase; se ele recusar por espaço/limite, salva no repo do GitHub.
  Resposta `{ onde: "supabase" | "nimbo-github", registro }`.
- `GET /clusters/:c/supabase/:tabela`: junta os dois lados sem duplicar id.
