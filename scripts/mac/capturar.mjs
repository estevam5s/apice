// Lê, pela sessão do Vercel CLI deste Mac, a conta pessoal e todos os times do login atual e imprime o inventário.
// Só consultas. Valores de variáveis nunca são lidos. O token do CLI não sai do Mac.
// Uso: vercel whoami && node scripts/mac/capturar.mjs > /tmp/vc.json
//      ssh ... 'docker exec -i apice node scripts/importar.mjs /dev/stdin' < /tmp/vc.json && rm /tmp/vc.json
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { tokenScopes, inventoryScope } from "../../src/lib/vercel-core.js";

// Outro login guardado neste Mac: VERCEL_LOGIN=~/.vercel-pmf node scripts/mac/capturar.mjs
const paths = process.env.VERCEL_LOGIN ? [`${process.env.VERCEL_LOGIN}/auth.json`] : [`${homedir()}/Library/Application Support/com.vercel.cli/auth.json`, `${homedir()}/.local/share/com.vercel.cli/auth.json`];
let token = null;
for (const p of paths) { try { token = JSON.parse(readFileSync(p, "utf8")).token; break; } catch {} }
if (!token) { console.error("Sem sessão do Vercel CLI. Rode: vercel login"); process.exit(1); }

const only = process.argv.slice(2);
const { user, scopes } = await tokenScopes(token);
const out = { login: { email: user.email, username: user.username, name: user.name }, scopes: [] };
for (const s of scopes) {
  if (only.length && !only.includes(s.slug)) continue;
  const soft = [];
  const inv = await inventoryScope(token, s, soft);
  inv.soft = soft;
  out.scopes.push(inv);
  console.error(`${s.slug}: ${inv.projects.length} projetos, ${inv.deployments?.length ?? 0} deploys, ${inv.domains?.length ?? 0} domínios, ${inv.aliases?.length ?? 0} aliases${soft.length ? " (" + soft.length + " avisos)" : ""}`);
}
process.stdout.write(JSON.stringify(out));
