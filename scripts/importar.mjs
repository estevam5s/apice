// Importa no Ápice: projetos do HD (com os nomes das variáveis dos .env) e inventários da Vercel lidos no Mac.
// Uso: docker exec -i apice node scripts/importar.mjs /dev/stdin < carga.json
// Formato: { login: {email,username,name}, scopes: [inventário...], projects: [{slug,name,site_url,repo_url,local_path,stack,logo_b64,logo_type,vercel_ids,env_keys:[{key,source_file}]}] }
import { readFileSync } from "node:fs";
import { pool, migrate } from "./_lib.mjs";
import { storeScope } from "../src/lib/vercel-core.js";

const seed = JSON.parse(readFileSync(process.argv[2], "utf8"));
await migrate();
for (const p of seed.projects ?? []) {
  const r = await pool.query(
    `insert into projects (slug, name, site_url, repo_url, local_path, stack, logo, logo_type, vercel_ids) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     on conflict (slug) do update set name=excluded.name, site_url=coalesce(excluded.site_url, projects.site_url), repo_url=coalesce(excluded.repo_url, projects.repo_url),
       local_path=excluded.local_path, stack=coalesce(excluded.stack, projects.stack), logo=coalesce(excluded.logo, projects.logo),
       logo_type=coalesce(excluded.logo_type, projects.logo_type), vercel_ids=excluded.vercel_ids, updated_at=now() returning id`,
    [p.slug, p.name, p.site_url ?? null, p.repo_url ?? null, p.local_path ?? null, p.stack ?? null,
     p.logo_b64 ? Buffer.from(p.logo_b64, "base64") : null, p.logo_type ?? null, p.vercel_ids ?? []]);
  const id = r.rows[0].id;
  if (p.env_keys) {
    await pool.query("delete from local_env where project_id=$1", [id]);
    for (const e of p.env_keys) await pool.query("insert into local_env (project_id, key, source_file) values ($1,$2,$3) on conflict do nothing", [id, e.key, e.source_file]);
  }
}
if (seed.login?.email)
  await pool.query("insert into vc_logins (email, label, username) values ($1,$2,$3) on conflict (email) do update set username=excluded.username",
    [seed.login.email, seed.login.label ?? `Login ${seed.login.username ?? seed.login.email}`, seed.login.username ?? null]);
for (const inv of seed.scopes ?? []) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const counts = await storeScope(c, inv, "mac", seed.login?.email ?? null);
    await c.query("update vc_scopes set last_sync_status=$2, last_sync_error=$3 where id=$1", [inv.scope.id, inv.soft?.length ? "parcial" : "ok", inv.soft?.join(" | ") || null]);
    await c.query("insert into sync_runs (scope_id, trigger, finished_at, status, counts) values ($1,'mac',now(),'ok',$2)", [inv.scope.id, JSON.stringify(counts)]);
    await c.query("commit");
    console.log(`${inv.scope.slug}: ${JSON.stringify(counts)}`);
  } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}
// liga de novo por id (projetos novos do HD podem ter chegado depois dos times)
await pool.query("update vc_projects v set project_id = p.id from projects p where p.vercel_ids @> array[v.id]");
console.log(`importado: ${seed.projects?.length ?? 0} projetos do HD, ${seed.scopes?.length ?? 0} time(s)`);
await pool.end();
