import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { q, one } from "@/lib/db";
import { ago, date, fw } from "@/lib/format";
import { PageHeader, Card, Badge, TableWrap, Stat } from "@/components/painel/ui";
import { ActionForm, ConfirmButton, SyncButton } from "@/components/painel/client";
import { StateDot, LiveCode } from "@/components/painel/vc";
import { updateScopeAction, removeTokenAction, deleteScopeAction } from "../../actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const s = await one<{ name: string }>("select name from vc_scopes where id=$1", [id]);
  return { title: s?.name ?? "Time" };
}

export default async function Time({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await one<any>("select s.*, l.label login_label from vc_scopes s left join vc_logins l on l.email=s.login_email where s.id=$1", [id]);
  if (!s) notFound();
  const [projects, runs] = await Promise.all([
    q<any>(`select v.*, (select d.name from vc_project_domains d where d.project_id=v.id and d.redirect is null and d.git_branch is null order by (d.name like '%.vercel.app'), length(d.name) limit 1) domain
              from vc_projects v where scope_id=$1 order by prod_at desc nulls last`, [id]),
    q<any>("select * from sync_runs where scope_id=$1 order by started_at desc limit 8", [id]),
  ]);
  const removeToken = removeTokenAction.bind(null, id);
  const del = deleteScopeAction.bind(null, id);
  return (
    <>
      <PageHeader title={s.name}
        desc={<span>{s.kind === "team" ? "Time" : "Conta pessoal"} <span className="font-mono">{s.slug}</span> · {s.login_label ?? "login não informado"} · {s.plan ?? "plano não informado"}{s.role ? ` · você é ${s.role.toLowerCase()}` : ""}</span>}
        actions={<span className="flex flex-wrap gap-2">{s.token_enc && <SyncButton accountId={id} />}<a className="btn btn-ghost btn-sm" href={`https://vercel.com/${s.slug}`} target="_blank" rel="noreferrer">Abrir na Vercel <ArrowUpRight className="size-3.5" /></a></span>} />
      <section className="mb-5 grid grid-cols-2 gap-5 rounded-[22px] border border-line bg-white p-5 md:grid-cols-4">
        <Stat label="Projetos" value={projects.length} />
        <Stat label="Sem Git" value={projects.filter((p) => !p.git_repo).length} />
        <Stat label="Produção com erro" value={projects.filter((p) => p.prod_state === "ERROR").length} />
        <Stat label="Lido" value={ago(s.last_sync_at ?? s.captured_at)} sub={s.token_enc ? "pela API" : "pelo Mac"} />
      </section>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px] [&>*]:min-w-0">
        <TableWrap>
          <table className="tbl min-w-[700px]">
            <thead><tr><th>Projeto</th><th>Produção</th><th>Domínio</th><th>Responde</th></tr></thead>
            <tbody>{projects.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/painel/projetos-vercel/${p.id}`} className="font-medium hover:underline">{p.name}</Link><span className="block text-[12px] text-muted">{fw(p.framework)}{p.git_repo ? ` · ${p.git_repo}` : " · só CLI"}</span></td>
                <td><StateDot state={p.prod_state} /><span className="block text-[12px] text-muted">{ago(p.prod_at)}</span></td>
                <td className="text-[13px]">{p.domain ?? "-"}</td>
                <td><LiveCode code={p.live_status} /></td>
              </tr>
            ))}</tbody>
          </table>
        </TableWrap>
        <div className="space-y-5">
          <Card title="Configurações">
            <ActionForm action={updateScopeAction}>
              <input type="hidden" name="id" value={id} />
              <div><label className="label" htmlFor="login_email">Login da Vercel que enxerga este time</label><input id="login_email" name="login_email" defaultValue={s.login_email ?? ""} className="input" /></div>
              <div><label className="label" htmlFor="notes">Notas</label><textarea id="notes" name="notes" defaultValue={s.notes ?? ""} rows={3} className="input" /></div>
            </ActionForm>
            <div className="mt-5 space-y-3 border-t border-line-2 pt-4 text-[13.5px]">
              <p>Token: {s.token_enc ? <span className="font-mono">{s.token_mask}</span> : <span className="text-muted">nenhum (cadastre em Times e logins)</span>}</p>
              {s.token_enc && <ConfirmButton action={removeToken} label="Remover token" confirmLabel="Confirmar" />}
              <div><ConfirmButton action={del} label="Remover time do Ápice" confirmLabel="Remover tudo deste time" /></div>
            </div>
          </Card>
          <Card title="Leituras" pad={false}>
            <ul className="divide-y divide-line-2 text-[13px]">
              {runs.map((r) => (
                <li key={r.id} className="px-5 py-2.5"><span className="font-medium">{r.trigger}</span> <span className="text-muted">· {date(r.started_at, true)}</span>
                  <span className="ml-2">{r.status === "ok" ? <Badge tone="ok">ok</Badge> : r.status === "parcial" ? <Badge tone="warn">parcial</Badge> : <Badge tone="bad">{r.status ?? "rodando"}</Badge>}</span>
                  {r.error && <span className="mt-0.5 block text-[12px] text-muted">{r.error}</span>}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
