# Nimbo

Banco de dados pessoal com site e API própria. Os dados ficam num repositório privado do GitHub (`nimbo-data`), organizados em clusters, tabelas e registros. Cada alteração vira um commit, então o histórico é o versionamento.

```
Site / app  →  API Nimbo (Vercel)  →  API do GitHub  →  repositório de dados
```

- `public/`: site (HTML, CSS e JS sem build)
- `api/[...path].js`: todas as rotas da API
- `lib/github.js`: acesso ao GitHub (leitura, escrita, retry de conflito, cache)
- `API.md`: documentação das rotas

## Variáveis de ambiente (Vercel)

| Nome | Valor |
|---|---|
| `GITHUB_TOKEN` | token fine-grained com **Contents: Read and write** só no repo `nimbo-data` |
| `GITHUB_OWNER` | `LLGGJ` |
| `GITHUB_REPO` | `nimbo-data` |
| `GITHUB_BRANCH` | `main` (opcional) |
| `NIMBO_API_KEY` | chave mestra longa e aleatória (`openssl rand -hex 32`) |

O token do GitHub nunca vai para o navegador. O painel pede a chave mestra no login e a envia no header `x-api-key`.

Depois de definir as variáveis, faça um novo deploy.
