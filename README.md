<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/apice-logo-escuro.svg" />
  <img src="public/brand/apice-logo.svg" alt="Ápice" height="72" />
</picture>

# Ápice

**Todos os times da Vercel numa tela só, com o que está quebrado em primeiro lugar.**

O Ápice junta projetos, deploys, domínios, aliases e os **nomes** das variáveis de ambiente de vários logins da Vercel e cruza tudo com as pastas do disco. Só lê a Vercel, com requisições GET. Valores de variáveis nunca são pedidos.

[Abrir](https://vercel.sysresearch.com.br) · [Painel](https://vercel.sysresearch.com.br/painel) · [Segurança](#segurança) · [Publicar](#publicar)

![Next.js 16](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind 4](https://img.shields.io/badge/Tailwind_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![YubiKey](https://img.shields.io/badge/YubiKey-84BD00?style=flat-square&logo=yubico&logoColor=white)
![Traefik](https://img.shields.io/badge/Traefik-24A1C1?style=flat-square&logo=traefikproxy&logoColor=white)

</div>

## Sumário

- [Em números](#em-números)
- [Como funciona em 30 segundos](#como-funciona-em-30-segundos)
- [Funcionalidades](#funcionalidades)
- [Telas e rotas](#telas-e-rotas)
- [Como os dados chegam](#como-os-dados-chegam)
- [Stack](#stack)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Banco de dados](#banco-de-dados)
- [Segurança](#segurança)
- [Configuração e segredos](#configuração-e-segredos)
- [Rodar localmente](#rodar-localmente)
- [Publicar](#publicar)
- [Operação](#operação)
- [Problemas comuns](#problemas-comuns)
- [Perguntas frequentes](#perguntas-frequentes)
- [Backup](#backup)
- [Marca](#marca)
- [Licença](#licença)

## Em números

| O quê | Quanto |
|---|---|
| Versão | 2.0.0 |
| Páginas | 25 |
| Rotas de API e arquivos | 4 |
| Tabelas no banco | 20 |
| Linhas de código | cerca de 4.500 |
| Memória do contêiner | limite de 320 MB |

## Como funciona em 30 segundos

1. Cada login da Vercel entra com um token de leitura ou pela leitura feita no Mac.
2. O Ápice guarda projetos, deploys, domínios, aliases e nomes de variáveis.
3. Os projetos do disco são ligados aos da Vercel pelo `.vercel/project.json`.
4. As regras apontam o que precisa de atenção, com o comando que resolve quando existe.

```mermaid
flowchart LR
  T[Token de leitura] -- a cada 6 h --> S[Leitura]
  K[Vercel CLI no Mac] -- importação --> S
  H[Pastas do disco] --> S
  S --> B[(Postgres)]
  B --> C[Regras de pendência]
  C --> P[Painel]
  P -- abre a página inicial --> W[Sites publicados]
```

## Funcionalidades

### Pendências

- Site fora do ar: a página inicial respondeu 404, 5xx ou não respondeu em 12 segundos
- Produção com erro ou projeto que nunca foi publicado
- Alias atrasado: domínio de produção servindo um deploy antigo
- Variável que existe no `.env` do disco e falta em produção
- Projeto sem Git ligado ou sem pasta no disco
- Domínio mal configurado, sem verificação ou perto de vencer

### Vercel

- Times agrupados pelo login que os enxerga
- Projeto com resumo, deploys, domínios e variáveis em abas
- Framework, versão do Node, ramo de produção, commit e tempo de build

### Projetos do disco

- Pasta, repositório, site e time de cada projeto
- Comparação dos nomes do `.env` com os ambientes da Vercel
- Busca em todas as telas

## Telas e rotas

| Rota | O que tem |
|---|---|
| `/`, `/produto`, `/seguranca`, `/changelog` | site |
| `/painel` | visão geral e pendências |
| `/painel/times` | times, logins e tokens |
| `/painel/projetos-vercel` | projetos da Vercel |
| `/painel/deploys`, `/painel/dominios`, `/painel/variaveis` | listas de todos os times |
| `/painel/projetos` | projetos do disco |
| `/painel/sincronizacao`, `/painel/importar` | leituras e leitura pelo Mac |
| `/painel/pendencias` | tudo o que precisa de atenção, com filtros |
| `/painel/desempenho` | tempo de build, fila, erros e hora do dia |
| `/painel/comparar` | projetos lado a lado |
| `/painel/atividade` | quem fez o quê e as leituras |
| `/painel/relatorios` | downloads em CSV e JSON, sem chaves nem valores |
| `/painel/seguranca`, `/painel/busca` | camadas e busca |

## Como os dados chegam

**Token de leitura.** Em Times e logins, o token é validado, cifrado com AES-256-GCM e usado a cada `SYNC_INTERVAL_HOURS` horas (`src/instrumentation.ts`, `src/lib/sync.ts`).

**Leitura pelo Mac**, sem token no servidor, com o login do Vercel CLI:

```bash
vercel whoami                                   # renova a sessão do CLI
node scripts/mac/capturar.mjs > inv.json        # todos os times do login
# montar o seed com os projetos do disco (ver scripts/importar.mjs) e enviar pela entrada padrão:
ssh root@VPS 'docker exec -i apice node scripts/importar.mjs /dev/stdin' < seed.json
rm seed.json inv.json
```

**Situação dos sites**: `docker exec -i -w /app/scripts apice node --input-type=module - < scripts/verificar-sites.mjs`.

## Stack

| Camada | Tecnologia |
|---|---|
| Aplicação | Next.js 16 (App Router, saída standalone), React 19, TypeScript |
| Estilo | Tailwind CSS 4, lucide-react |
| Banco | PostgreSQL, com `pg` e SQL escrito à mão |
| Entrada | sessão própria, scrypt, WebAuthn (`@simplewebauthn`) e TOTP |
| Hospedagem | contêiner Docker numa VPS, com Traefik e certificado Let's Encrypt |

## Estrutura do repositório

```text
apice/
├── src/app/            páginas, rotas e ações do servidor
├── src/components/     peças do site e do painel
├── src/lib/            banco, cifra, leitura e regras
├── src/lib/seguranca/  camadas de entrada (YubiKey, biometria, autenticador)
├── sql/schema.sql      esquema, aplicado sozinho ao iniciar
├── scripts/            administração e importação
├── deploy/             publicação e rota do Traefik
└── public/brand/       logo e variações
```

## Banco de dados

Banco `apice` no Postgres do Supabase da VPS, com 20 tabelas. O `sql/schema.sql` pode rodar de novo sem estragar nada.

<details>
<summary>Ver todas as tabelas</summary>

| Tabela | O que guarda |
|---|---|
| `admins` | conta do administrador e hash da senha |
| `sessions` | sessões abertas, com aparelho e validade |
| `login_attempts` | tentativas de entrada, base do bloqueio |
| `audit_log` | quem fez o quê e quando |
| `projects` | projetos do disco, com pasta, site e repositório |
| `vc_logins` | logins da Vercel |
| `vc_scopes` | times e contas pessoais |
| `vc_projects` | projetos da Vercel |
| `vc_deployments` | deploys de cada projeto |
| `vc_domains` | domínios do time |
| `vc_project_domains` | domínios de cada projeto |
| `vc_aliases` | aliases e o deploy de destino |
| `vc_env` | nomes das variáveis na Vercel, sem valor |
| `local_env` | nomes das variáveis nos `.env` do disco |
| `sync_runs` | cada leitura, o que veio e o erro, se houve |
| `admin_security` | quais camadas estão ligadas |
| `webauthn_keys` | YubiKeys e aparelhos cadastrados |
| `webauthn_challenges` | desafios de uso único |
| `recovery_codes` | códigos de recuperação, só o hash |
| `login_steps` | entrada parada na segunda etapa |

</details>

## Segurança

- Só requisições GET à Vercel
- Valores de variáveis nunca são pedidos nem guardados
- Tokens de leitura cifrados com AES-256-GCM
- Senha com scrypt; 5 erros por e-mail ou 20 por IP em 15 minutos travam a entrada
- Sessão de 12 horas, revogável; revelar, copiar ou exportar fica na auditoria
- CSP, HSTS e `noindex` no painel. Não existe cadastro público
- Contêiner com sistema de arquivos só leitura e memória limitada

### Camadas de entrada

Em `/painel/seguranca`. Com uma delas ligada, a senha sozinha não abre o painel.

| Camada | Como funciona |
|---|---|
| YubiKey | só chave original da Yubico, sempre com PIN; também entra sem senha |
| Biometria | Touch ID, Face ID ou Windows Hello; também entra sem senha |
| Google Authenticator | código de 6 números que muda a cada 30 segundos |
| Códigos de recuperação | 8 códigos de uso único |

- O código é igual em Trilho, Nimbo, Ápice e Encaixe; só mudam `config.ts` e `tema.ts`. Corrigiu em um, copie para os outros.
- As chaves valem para o endereço de `APP_URL`. Em outro endereço, use o autenticador ou um código.
- Ação sensível pede uma confirmação feita há menos de 10 minutos.

## Configuração e segredos

Ficam só em `/opt/apice/.env`, na VPS. Nunca no Git.

| Variável | Para que serve |
|---|---|
| `DATABASE_URL` | conexão com o Postgres |
| `CRED_KEY` | chave de 32 bytes da cifra AES-256-GCM |
| `APP_URL` | endereço oficial; a YubiKey e a biometria valem só para ele |
| `SYNC_INTERVAL_HOURS` | intervalo da leitura automática (padrão 6) |

## Rodar localmente

Precisa de Node.js 22 e de um Postgres.

```bash
npm install
export DATABASE_URL=postgres://usuario:senha@localhost:5432/apice
export CRED_KEY=$(openssl rand -hex 32)
export APP_URL=http://localhost:3010
npm run dev
npm run typecheck      # antes de publicar
```

Depois crie o administrador com `scripts/criar-admin.mjs` (ver [Operação](#operação)).

## Publicar

O disco do projeto é exFAT: compile numa cópia fora dele.

```bash
rsync -a --exclude node_modules --exclude .next --exclude '._*' ./ /tmp/apice/
cd /tmp/apice && npm install && ./deploy/deploy.sh
```

O script monta a imagem `linux/amd64`, envia, guarda a anterior como `apice:anterior` e recria o contêiner. Com internet lenta, `deploy/deploy-leve.sh` envia só o que mudou. A rota HTTPS está em `deploy/zz-apice.yaml`.

Para voltar: `docker tag apice:anterior apice:1` e repetir o `docker run` do script. Publique um painel por vez.

## Operação

- **Administrador novo ou senha esquecida**: `docker exec -e ADMIN_EMAIL=... -e ADMIN_NAME=... -e ADMIN_PASSWORD=... apice node scripts/criar-admin.mjs`.
- **Perdeu todas as camadas**: `docker exec -e ADMIN_EMAIL=... apice node scripts/tirar-camadas.mjs`.
- **Saúde**: `https://vercel.sysresearch.com.br/healthz`.

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| Um time parou de atualizar | O token venceu ou foi revogado. Veja o erro em Leituras e cadastre outro em Times e logins. |
| O domínio mostra versão antiga | Alias secundário não acompanha o `--prod`. A pendência traz o comando `vercel alias set`. |
| Push no GitHub não publica | O projeto está sem Git ligado: o deploy é pelo CLI. |
| A YubiKey não é aceita | Só chaves originais da Yubico, no endereço de `APP_URL`, com PIN definido. |
| O autenticador parou de valer | A `CRED_KEY` mudou. Tire as camadas pelo script e cadastre de novo. |

## Perguntas frequentes

**Dá para criar mais contas?** Só pelo script, na VPS. Não há tela de cadastro.

**O painel muda alguma coisa lá fora?** Não. Ele só lê.

**Posso trocar a `CRED_KEY`?** Trocar invalida o autenticador, os códigos de recuperação e tudo o que está cifrado no banco.

## Backup

Guarde o banco `apice` (`pg_dump`) e o `/opt/apice/.env`. Sem a `CRED_KEY`, o que está cifrado não abre.

## Marca

Um "Λ" grosso com um traço a 60 graus: o acento do "á" e o topo da curva. Fonte Geist. Arquivos em `public/brand/`, gerados por `scripts/mac/logo-build.py`.

| Cor | Hex |
|---|---|
| Preto | `#000000` |
| Tinta | `#0A0A0A` |
| Azul | `#0062D1` |

O Ápice é uma ferramenta independente. Vercel é marca da Vercel Inc.

## Documentos legais, SEO e audiência

- Nove documentos em `/legal` (termos, privacidade, cookies, LGPD, licença, tratamento de dados, retenção, SLA e segurança da informação). Os textos ficam em `src/lib/legal.ts`, e os nomes do rodapé em `src/lib/legal-links.ts`. Descrevem só o que o sistema faz: mudou o sistema, mude o texto. Não passaram por advogado.
- Página 404 completa, `/sitemap.xml`, `/robots.txt`, endereço canônico, cartão de compartilhamento e ficha para buscadores. O site público aparece nos buscadores; painel, login e API não.
- Audiência pelo medidor do portal (`https://sistemas.estevamsouza.com.br/m.js`), sem cookie e só nas páginas públicas.

## Licença

Projeto privado de Estevam Souza. Todos os direitos reservados.

## MCP interno

`POST /api/mcp` (JSON-RPC, `src/lib/mcp.ts`) entrega `catalogo`, `ficha` e, só com `MCP_TOKEN_REVELAR`, `revelar`. Quem usa é o portal sistemas.estevamsouza.com.br, pela rede interna da VPS (`http://apice:3000/api/mcp`). Pelo endereço público a resposta é sempre 401. `mcp.ts` é igual em Trilho, Nimbo e Ápice; mudou em um, copiar para os outros.
