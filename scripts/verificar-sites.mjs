// Abre a página inicial do domínio principal de cada projeto e guarda o código HTTP.
// Uso: docker exec -i -w /app/scripts apice node --input-type=module - < scripts/verificar-sites.mjs
import { pool } from "./_lib.mjs";
const rows = (await pool.query(
  `select v.id, v.name, coalesce((select d.name from vc_project_domains d where d.project_id=v.id and d.redirect is null and d.git_branch is null
                            order by (d.name like '%.vercel.app'), length(d.name) limit 1), v.prod_url) host from vc_projects v`)).rows;
for (const r of rows) {
  if (!r.host) continue;
  let st = 0;
  try { st = (await fetch(`https://${r.host}/`, { redirect: "manual", signal: AbortSignal.timeout(12000), headers: { "user-agent": "Apice/1.0 (verificacao de status)" } })).status; } catch { st = 0; }
  await pool.query("update vc_projects set live_status=$2, live_checked_at=now() where id=$1", [r.id, st]);
  if (st === 0 || st >= 400) console.log(r.name, r.host, st);
}
console.log("verificados:", rows.length);
await pool.end();
