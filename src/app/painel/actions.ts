"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { q, one } from "@/lib/db";
import { confirmada, audit, logout, requireAdmin } from "@/lib/auth";
import { encrypt, hashPassword, mask, verifyPassword } from "@/lib/crypto";
import { syncScope, syncAll, tokenScopes, checkLive } from "@/lib/sync";

export type Res = { ok?: boolean; error?: string; message?: string; confirmar?: boolean } | undefined;
const CONFIRME = { error: "Confirme que é você para continuar.", confirmar: true };

export async function logoutAction() {
  await logout();
  redirect("/login");
}

export async function syncOneAction(scopeId: string): Promise<Res> {
  const a = await requireAdmin();
  const r = await syncScope(scopeId, "manual");
  await audit(a.id, "sync_time", scopeId, r);
  revalidatePath("/painel", "layout");
  return r.ok ? { ok: true, message: "Time lido de novo." } : { error: r.error };
}

export async function syncAllAction(): Promise<Res> {
  const a = await requireAdmin();
  syncAll("manual");
  await audit(a.id, "sync_todos");
  return { ok: true, message: "Leitura de todos os times com token iniciada. Acompanhe em Leituras." };
}

export async function checkLiveAction(): Promise<Res> {
  const a = await requireAdmin();
  await checkLive();
  await audit(a.id, "status_verificado");
  revalidatePath("/painel", "layout");
  return { ok: true, message: "Sites verificados." };
}

const emailOk = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

/** Cadastra um token de leitura da Vercel e todos os times que ele enxerga. */
export async function addTokenAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  const token = String(fd.get("token") || "").trim();
  if (token.length < 20 || /\s/.test(token)) return { error: "Cole o token inteiro, sem espaços." };
  let info: any;
  try { info = await tokenScopes(token); } catch (e: any) {
    return { error: e?.status === 403 || e?.status === 401 ? "A Vercel recusou o token (vencido, revogado ou sem acesso)." : `Não deu para validar: ${e?.message ?? e}` };
  }
  const email = info.user.email?.toLowerCase() ?? null;
  if (email) await q("insert into vc_logins (email, label, username) values ($1,$2,$3) on conflict (email) do update set username=excluded.username", [email, `Login ${info.user.username}`, info.user.username]);
  for (const s of info.scopes) {
    await q(
      `insert into vc_scopes (id, slug, name, kind, plan, role, login_email, token_enc, token_mask, source)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'api')
       on conflict (id) do update set slug=excluded.slug, name=excluded.name, token_enc=excluded.token_enc, token_mask=excluded.token_mask,
         login_email=coalesce(vc_scopes.login_email, excluded.login_email), source='api', updated_at=now()`,
      [s.id, s.slug, s.name, s.kind, s.plan, s.role, email, encrypt(token), mask(token)]);
  }
  await audit(a.id, "token_cadastrado", info.user.username, { times: info.scopes.map((s: any) => s.slug) });
  for (const s of info.scopes) syncScope(s.id, "cadastro").catch(() => undefined);
  revalidatePath("/painel", "layout");
  return { ok: true, message: `Token aceito: ${info.scopes.length} time(s) de ${info.user.username}. A leitura começou.` };
}

export async function updateScopeAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const id = String(fd.get("id") || "");
  const notes = String(fd.get("notes") || "").trim() || null;
  const login = String(fd.get("login_email") || "").trim().toLowerCase() || null;
  if (login && !emailOk(login)) return { error: "E-mail do login inválido." };
  if (login) await q("insert into vc_logins (email, label) values ($1, $1) on conflict do nothing", [login]);
  await q("update vc_scopes set notes=$2, login_email=$3, updated_at=now() where id=$1", [id, notes, login]);
  await audit(a.id, "time_editado", id);
  revalidatePath("/painel", "layout");
  return { ok: true, message: "Salvo." };
}

export async function removeTokenAction(id: string) {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  await q("update vc_scopes set token_enc=null, token_mask=null, source='mac' where id=$1", [id]);
  await audit(a.id, "token_removido", id);
  revalidatePath("/painel", "layout");
}

export async function deleteScopeAction(id: string) {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  await q("delete from vc_scopes where id=$1", [id]);
  await audit(a.id, "time_removido", id);
  revalidatePath("/painel", "layout");
  redirect("/painel/times");
}

export async function linkProjectAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const vid = String(fd.get("vercel_id") || "");
  const pid = Number(fd.get("project_id")) || null;
  await q("update vc_projects set project_id=$2 where id=$1", [vid, pid]);
  if (pid) await q("update projects set vercel_ids = array(select distinct unnest(vercel_ids || array[$2::text])) where id=$1", [pid, vid]);
  await audit(a.id, "projeto_ligado", vid, { project_id: pid });
  revalidatePath("/painel", "layout");
  return { ok: true, message: pid ? "Projeto ligado." : "Ligação removida." };
}

export async function saveProjectAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const f = (k: string) => String(fd.get(k) || "").trim() || null;
  const name = f("name");
  if (!name) return { error: "Dê um nome ao projeto." };
  const slug = (f("slug") || name).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (id) {
    await q(`update projects set slug=$2, name=$3, description=$4, site_url=$5, repo_url=$6, local_path=$7, deploy=$8, stack=$9, status=$10, notes=$11, updated_at=now() where id=$1`,
      [id, slug, name, f("description"), f("site_url"), f("repo_url"), f("local_path"), f("deploy"), f("stack"), f("status") || "ativo", f("notes")]);
    await audit(a.id, "projeto_editado", slug);
  } else {
    const exists = await one("select 1 from projects where slug=$1", [slug]);
    if (exists) return { error: "Já existe um projeto com esse identificador." };
    await q(`insert into projects (slug, name, description, site_url, repo_url, local_path, deploy, stack, status, notes) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [slug, name, f("description"), f("site_url"), f("repo_url"), f("local_path"), f("deploy"), f("stack"), f("status") || "ativo", f("notes")]);
    await audit(a.id, "projeto_criado", slug);
  }
  revalidatePath("/painel", "layout");
  if (!id) redirect(`/painel/projetos/${slug}`);
  return { ok: true, message: "Projeto salvo." };
}

export async function deleteProjectAction(id: number) {
  const a = await requireAdmin();
  const p = await one<{ slug: string }>("delete from projects where id=$1 returning slug", [id]);
  await audit(a.id, "projeto_removido", p?.slug);
  revalidatePath("/painel", "layout");
  redirect("/painel/projetos");
}

export async function changePasswordAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  const cur = String(fd.get("current") || "");
  const nw = String(fd.get("new") || "");
  const rep = String(fd.get("repeat") || "");
  const row = await one<{ password_hash: string }>("select password_hash from admins where id=$1", [a.id]);
  if (!row || !(await verifyPassword(cur, row.password_hash))) return { error: "A senha atual não confere." };
  if (nw !== rep) return { error: "As duas senhas novas não são iguais." };
  if (nw.length < 12 || !/[a-z]/.test(nw) || !/[A-Z]/.test(nw) || !/[0-9]/.test(nw)) return { error: "Use 12 ou mais caracteres, com maiúscula, minúscula e número." };
  await q("update admins set password_hash=$2, password_changed_at=now() where id=$1", [a.id, await hashPassword(nw)]);
  await q("update sessions set revoked_at=now() where admin_id=$1 and id<>$2 and revoked_at is null", [a.id, a.session_id]);
  await audit(a.id, "senha_trocada");
  return { ok: true, message: "Senha trocada. As outras sessões foram encerradas." };
}

export async function revokeSessionAction(id: number) {
  const a = await requireAdmin();
  await q("update sessions set revoked_at=now() where id=$1 and admin_id=$2", [id, a.id]);
  await audit(a.id, "sessao_encerrada", String(id));
  revalidatePath("/painel/seguranca");
}

