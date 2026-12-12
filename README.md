<div align="center">

<img src="assets/banner.svg" alt="Nimbo — teu banco de dados, dentro do teu GitHub" width="100%">

<br>

[![Licença MIT](https://img.shields.io/badge/licença-MIT-f59e0b?style=for-the-badge)](LICENSE)
[![Node](https://img.shields.io/badge/Node-18%2B-2fbf71?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![Vercel](https://img.shields.io/badge/deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)
[![GitHub](https://img.shields.io/badge/dados-GitHub-1f6feb?style=for-the-badge&logo=github&logoColor=white)](https://github.com)
[![PRs bem-vindos](https://img.shields.io/badge/PRs-bem--vindos-ff6b9d?style=for-the-badge)](#contribuindo)

**Clusters, tabelas, SQL, login de usuários, arquivos e tempo real —
com cada alteração virando um commit no teu repositório privado.**

[Começar](#passo-a-passo) · [API](API.md) · [Segurança](#segurança) · [Contribuir](#contribuindo)

</div>

---

## O que é

O Nimbo é um banco de dados pessoal no estilo Supabase, mas sem servidor de
banco pra cuidar: os dados moram num **repositório privado do GitHub**, o
painel e a API rodam como funções serverless na **Vercel**, e cada escrita
vira um **commit** — o histórico é o versionamento, o backup é o git.

| Recurso | O que faz |
| --- | --- |
| 🗂️ **Clusters e tabelas** | Grade editável estilo planilha, campos tipados, busca, filtros, importar/exportar |
| 🖥️ **SQL Editor** | `SELECT`, `INSERT`, `UPDATE` e `DELETE` com destaque de sintaxe e resultado em grade |
| 🔐 **Autenticação** | Cadastro e login por cluster, senha só como hash, token assinado de 7 dias |
| 📦 **Storage** | Buckets de arquivos de até ~1 MB junto dos dados |
| ⚡ **Realtime + Webhooks** | Feed ao vivo das mudanças e aviso https pra onde tu quiser |
| 🔑 **Chaves de API** | Por cluster, leitura ou escrita, revogáveis, com permissão por tabela |
| 🛡️ **Advisors** | Checagens automáticas do que tá aberto demais |
| 🌊 **Transbordo Supabase** | Escreve no Supabase e, se o espaço acabar, salva no GitHub sozinho |

---

## Passo a passo

### 1️⃣ Faça um fork deste repositório

Clique em **Fork** no topo desta página. É esse repo que vai virar o teu painel.

### 2️⃣ Crie o repositório de dados

Crie um repositório **privado e vazio** chamado, por exemplo, `nimbo-data`.
É nele que os clusters, tabelas e registros vão morar. Nunca deixe ele público.

### 3️⃣ Gere um token do GitHub

Em **GitHub → Settings → Developer settings → Fine-grained tokens**:

- Acesso somente ao repositório de dados que tu criou
- Permissão **Contents: Read and write**
- Validade a teu gosto — quando vencer, é só gerar outro e trocar na Vercel

> 🔒 Esse token nunca vai pro navegador. Ele fica só nas variáveis do servidor.

### 4️⃣ Suba na Vercel

Importe o teu fork em [vercel.com/new](https://vercel.com/new) e configure as
variáveis de ambiente:

| Variável | Valor | Tipo |
| --- | --- | --- |
| `GITHUB_TOKEN` | o token do passo 3 | 🔒 Sensitive |
| `NIMBO_API_KEY` | uma chave longa inventada por ti — é a senha do painel | 🔒 Sensitive |
| `GITHUB_OWNER` | teu usuário do GitHub | Plain |
| `GITHUB_REPO` | nome do repo de dados, ex. `nimbo-data` | Plain |
| `GITHUB_BRANCH` | `main` | Plain |

Clique em **Deploy** e espera ficar verde. ✅

### 5️⃣ Entre e crie o primeiro cluster

Abre o endereço que a Vercel te deu, clica em **Entrar**, cola a tua
`NIMBO_API_KEY` e cria o primeiro cluster com nome, senha e as tabelas
iniciais. Pronto: cada registro que tu salvar vira um commit no repo de dados.

### 6️⃣ Conecte teu app

```js
// Criar um registro com a chave do cluster
await fetch('https://SEU-NIMBO.vercel.app/api/clusters/meu-negocio/tabelas/clientes/registros', {
  method: 'POST',
  headers: { apikey: 'nmb_SUA-CHAVE', 'content-type': 'application/json' },
  body: JSON.stringify({ nome: 'Marina', email: 'marina@loja.com' })
});
```

A referência completa, com SQL, Auth, Storage e webhooks, tá em **[API.md](API.md)**.

> 🖥️ **Só quer uma telinha?** Copia [`examples/frontend.html`](examples/frontend.html),
> troca endereço, cluster, tabela e chave, e abre no navegador. Já vem com
> formulário salvando e lista lendo do Nimbo, sem instalar nada.

### 7️⃣ (Opcional) Transbordo com Supabase

Quer o Supabase como banco principal e o GitHub como reserva quando encher?

1. Cria a mesma tabela dos dois lados, com o mesmo nome.
2. Fecha o RLS do Supabase — zero políticas públicas.
3. Na Vercel, adiciona `SUPABASE_URL` e `SUPABASE_SECRET_KEY` (a chave secreta
   do projeto, marcada como Sensitive). Ela nunca vai pro navegador.
4. Teu app escreve em `POST /api/clusters/:c/supabase/:tabela` e lê em
   `GET` na mesma rota. A resposta diz onde caiu: `"supabase"` ou
   `"nimbo-github"`.

---

## Segurança

- 🔑 Chave mestra só no servidor, comparada em tempo constante
- 🧂 Senhas com scrypt e salt, nunca em texto puro
- 🎫 Chaves de API por cluster, com hash guardado e revogação imediata
- 🧱 Permissão criar, ler, editar e apagar por tabela
- 🌐 Senha do cluster só de IP autorizado
- 🚧 Trava contra tentativas repetidas de login
- 🪝 Webhooks só pra https público, sem rede interna
- 🛡️ `UPDATE` e `DELETE` no SQL exigem `WHERE`

## Estrutura

```
public/          painel, página inicial e cliente de transbordo
api/[...path].js API completa (clusters, SQL, Auth, Storage, webhooks)
lib/github.js    leitura e escrita no repositório de dados
API.md           referência completa da API
assets/          banner e imagens do README
```

## Contribuindo

Achou um bug ou teve uma ideia? Abre uma **issue**. Quer mandar código?
Faz um fork, cria uma branch e abre um **pull request** — simples assim.

## Licença

[MIT](LICENSE) — usa, modifica e distribui à vontade.

<div align="center">

**Nimbo** · teu banco de dados, dentro do teu GitHub ☁️

</div>
