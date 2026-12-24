import "server-only";
import { q, one, pool } from "./db";
import { decrypt } from "./crypto";
// @ts-expect-error módulo JavaScript compartilhado com os scripts
import { inventoryScope, storeScope, tokenScopes, VcError } from "./vercel-core.js";

export { tokenScopes, VcError };

/** Grava o inventário de um escopo numa transação. Usado pela API e pela importação do Mac. */
export async function storeInventory(inv: any, source: "api" | "mac", login?: string | null) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const counts = await storeScope(c, inv, source, login ?? null);
    await c.query("commit");
    return counts as Record<string, number>;
  } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}

export async function syncScope(scopeId: string, trigger = "manual") {
  const s = await one<{ id: string; slug: string; name: string; kind: string; token_enc: string | null; login_email: string | null }>(
    "select id, slug, name, kind, token_enc, login_email from vc_scopes where id=$1", [scopeId]);
  if (!s) throw new Error("time não encontrado");
  if (!s.token_enc) return { ok: false, error: "Time sem token: os dados vêm da leitura feita no Mac." };
  const run = await one<{ id: number }>("insert into sync_runs (scope_id, trigger) values ($1,$2) returning id", [scopeId, trigger]);
  const soft: string[] = [];
  try {
    const inv = await inventoryScope(decrypt(s.token_enc), { id: s.id, slug: s.slug, name: s.name, kind: s.kind }, soft);
    const counts = await storeInventory(inv, "api", s.login_email);
    const status = soft.length ? "parcial" : "ok";
    await q("update vc_scopes set source='api', last_sync_at=now(), last_sync_status=$2, last_sync_error=$3 where id=$1", [scopeId, status, soft.join(" | ") || null]);
    await q("update sync_runs set finished_at=now(), status=$2, counts=$3, error=$4 where id=$1", [run!.id, status, JSON.stringify(counts), soft.join(" | ") || null]);
    await checkLive(scopeId).catch(() => undefined);
    return { ok: true, counts };
  } catch (e) {
    const msg = e instanceof VcError ? `Vercel ${(e as any).status}: ${(e as Error).message}` : (e as Error).message;
    await q("update vc_scopes set last_sync_at=now(), last_sync_status='erro', last_sync_error=$2 where id=$1", [scopeId, msg]);
    await q("update sync_runs set finished_at=now(), status='erro', error=$2 where id=$1", [run!.id, msg]);
    return { ok: false, error: msg };
  }
}

/** Abre o endereço principal de cada projeto (HEAD/GET) e guarda o código HTTP. */
export async function checkLive(scopeId?: string) {
  const rows = await q<{ id: string; host: string | null }>(
    `select v.id, coalesce((select d.name from vc_project_domains d where d.project_id=v.id and d.redirect is null and d.git_branch is null
                              order by (d.name like '%.vercel.app'), length(d.name) limit 1), v.prod_url) host
       from vc_projects v where ($1::text is null or v.scope_id=$1)`, [scopeId ?? null]);
  for (const r of rows) {
    if (!r.host) continue;
    let st = 0;
    try {
      const res = await fetch(`https://${r.host}/`, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(12_000), headers: { "user-agent": "Apice/1.0 (verificacao de status)" } });
      st = res.status;
    } catch { st = 0; }
    await q("update vc_projects set live_status=$2, live_checked_at=now() where id=$1", [r.id, st]);
  }
}

const g = globalThis as unknown as { __apiceSyncAll?: Promise<unknown> | null };

/** Lê todos os times com token, um de cada vez (a VPS tem pouca memória). */
export function syncAll(trigger = "manual") {
  if (g.__apiceSyncAll) return g.__apiceSyncAll;
  g.__apiceSyncAll = (async () => {
    const rows = await q<{ id: string }>("select id from vc_scopes where token_enc is not null order by name");
    for (const r of rows) await syncScope(r.id, trigger).catch(() => undefined);
    await checkLive().catch(() => undefined);
  })().finally(() => { g.__apiceSyncAll = null; });
  return g.__apiceSyncAll;
}
export const syncRunning = () => !!g.__apiceSyncAll;
