# Ápice

Painel privado que reúne todos os times da Vercel do portfólio de SaaS: projetos, último deploy de produção, deploys,
domínios, aliases e os **nomes** das variáveis de ambiente, cruzados com as pastas do HD. Só lê a Vercel
(requisições GET); valores de variáveis nunca são pedidos.

- Produção: https://vercel.sysresearch.com.br (provisório https://apice.77-216-203-35.sslip.io)
- Stack: Next.js 16 (App Router, standalone), React 19, Tailwind v4, Postgres (`pg`), Geist.
- Banco: `apice` no Postgres do Supabase da VPS. Schema em `sql/schema.sql`, aplicado na subida do contêiner.
- Segredos: `/opt/apice/.env` na VPS (`DATABASE_URL`, `CRED_KEY`, `APP_URL`, `SYNC_INTERVAL_HOURS`). Nunca no Git.

## Telas

Site: `/`, `/produto`, `/seguranca`, `/changelog`, `/login`.
Painel: Visão geral (pendências), Times e logins (tokens de leitura), Projetos na Vercel (com abas Resumo, Deploys,
Domínios e Variáveis), Deploys, Domínios, Variáveis, Projetos do HD, Leituras, Ler pelo Mac, Segurança e Busca.

Pendências calculadas em `src/lib/checks.ts`: produção com erro, site fora do ar, alias atrasado (domínio de produção
em deploy antigo), projeto sem Git, sem pasta no HD, variável do HD fora da produção, domínio mal configurado ou
perto de vencer, leitura velha e token com erro.

## Como os dados chegam

1. **Token de leitura** (Times e logins): o token é validado, guardado com AES-256-GCM (`CRED_KEY`) e lido a cada
   `SYNC_INTERVAL_HOURS` horas (`src/instrumentation.ts`, `src/lib/sync.ts`).
2. **Leitura pelo Mac**, sem token no servidor: usa o login do Vercel CLI do Mac.
   ```bash
   vercel whoami                                   # renova a sessão do CLI
   node scripts/mac/capturar.mjs > inv.json        # todos os times do login (ou: ... sistemas-c993)
   # montar o seed com projetos do HD (ver scripts/importar.mjs) e enviar por stdin:
   ssh -i ~/.ssh/nexodesk-vps root@77.216.203.35 'docker exec -i apice node scripts/importar.mjs /dev/stdin' < seed.json
   rm seed.json inv.json
   ```
3. Status dos sites: `docker exec -i -w /app/scripts apice node --input-type=module - < scripts/verificar-sites.mjs`.

## Deploy

`./deploy/deploy.sh` a partir de uma cópia fora do HD (com `node_modules`): monta a imagem no Mac
(`docker buildx --platform linux/amd64`), envia com `docker save | ssh docker load`, sobe o contêiner `apice`
(somente leitura, 320 MB) e copia a rota `deploy/zz-apice.yaml` do Traefik.

Admin: `docker exec -e ADMIN_EMAIL=... -e ADMIN_PASSWORD=... apice node scripts/criar-admin.mjs`.

## Marca

Símbolo: um Λ grosso com um traço inclinado a 60° (o acento do "á" e o topo da curva). Arquivos em `public/brand/`
(símbolo, símbolo branco, ícone, logo, logo escuro, wordmark) e `src/components/brand.tsx`. Preto #000, tinta
#0a0a0a, cinzas #a1a1a1 e #8f8f8f, azul #0062d1. Fonte Geist. Gerador: `scripts/mac/logo-build.py`.

Ápice é uma ferramenta independente e não é um produto da Vercel. Vercel é marca da Vercel Inc.
