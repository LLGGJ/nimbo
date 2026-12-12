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
