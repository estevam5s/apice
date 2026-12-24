import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ChevronRight, Info, XCircle } from "lucide-react";
import { q, one } from "@/lib/db";
import { num, ago, fw } from "@/lib/format";
import { issues } from "@/lib/checks";
import { Card, PageHeader, Stat, BarList, Empty } from "@/components/painel/ui";
import { SyncButton, LiveButton } from "@/components/painel/client";
import { StateDot, Commit } from "@/components/painel/vc";

export const metadata: Metadata = { title: "Visão geral" };

const ICON = { bad: XCircle, warn: AlertTriangle, info: Info } as const;
const TONE = { bad: "text-bad", warn: "text-warn", info: "text-muted" } as const;

export default async function Overview({ searchParams }: { searchParams: Promise<{ time?: string; nivel?: string }> }) {
  const { time = "", nivel = "" } = await searchParams;
  const t = time || null;
  const f = (col = "scope_id") => `($1::text is null or ${col} = $1)`;
  const [counts, recent, byFw, logins, allIssues] = await Promise.all([
    one<Record<string, string>>(
      `select (select count(*) from vc_scopes where ${f("id")}) times,
              (select count(*) from vc_scopes where token_enc is not null and ${f("id")}) com_token,
              (select count(*) from vc_projects where ${f()}) projetos,
              (select count(*) from vc_projects where git_repo is null and ${f()}) sem_git,
              (select count(*) from vc_projects where prod_state = 'READY' and ${f()}) prontos,
              (select count(*) from vc_projects where live_status between 200 and 399 and ${f()}) no_ar,
              (select count(*) from vc_projects where live_status is not null and ${f()}) verificados,
              (select count(*) from vc_deployments where created_at > now() - interval '30 days' and ${f()}) deploys30,
              (select count(*) from vc_project_domains d join vc_projects v on v.id=d.project_id where d.name not like '%.vercel.app' and ${f("v.scope_id")}) dominios,
              (select count(distinct e.key) from vc_env e join vc_projects v on v.id=e.project_id where ${f("v.scope_id")}) chaves,
              (select max(coalesce(last_sync_at, captured_at)) from vc_scopes where ${f("id")}) ultima`, [t]),
    q<any>(`select d.*, v.name pname, v.id pid from vc_deployments d left join vc_projects v on v.id=d.project_id where ${f("d.scope_id")} order by d.created_at desc limit 8`, [t]),
    q<{ framework: string | null; n: number }>(`select framework, count(*)::int n from vc_projects where ${f()} group by 1 order by 2 desc`, [t]),
    q<{ label: string; email: string; times: number; com_token: number }>(
      `select coalesce(l.label, 'Outro login') label, coalesce(l.email, '') email, count(s.id)::int times, count(s.token_enc)::int com_token
         from vc_scopes s left join vc_logins l on l.email = s.login_email group by 1, 2 order by (coalesce(l.email, '') = ''), 1`),
    issues(),
  ]);
  const scoped = allIssues.filter((i) => !t || i.scope_id === t || !i.scope_id);
  const shown = nivel ? scoped.filter((i) => i.level === nivel) : scoped;
  const n = (k: string) => Number(counts?.[k] ?? 0);
  const lvl = (l: string) => scoped.filter((i) => i.level === l).length;

  return (
    <>
      <PageHeader title="Visão geral"
        desc={<>Última leitura {ago(counts?.ultima)}. {n("com_token") ? `${n("com_token")} de ${n("times")} time(s) se atualizam sozinhos pela API; os outros vêm da leitura feita no Mac.` : "Nenhum time tem token ainda: os dados vêm da leitura feita no Mac."}</>}
        actions={<span className="flex flex-wrap gap-2"><LiveButton /><SyncButton /></span>} />

      <section className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-lg border border-line bg-white p-5 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Times" value={num(n("times"))} sub={`${n("com_token")} com token`} />
        <Stat label="Projetos" value={num(n("projetos"))} sub={`${n("sem_git")} sem Git ligado`} />
        <Stat label="Produção pronta" value={`${num(n("prontos"))} de ${num(n("projetos"))}`} sub="último deploy de produção" />
        <Stat label="Sites no ar" value={n("verificados") ? `${num(n("no_ar"))} de ${num(n("verificados"))}` : "-"} sub="página inicial respondeu" tone={n("verificados") && n("no_ar") < n("verificados") ? "down" : undefined} />
        <Stat label="Domínios próprios" value={num(n("dominios"))} sub={`${num(n("chaves"))} nomes de variáveis`} />
        <Stat label="Pendências" value={num(scoped.length)} sub={`${lvl("bad")} graves · ${lvl("warn")} avisos`} tone={lvl("bad") ? "down" : undefined} />
      </section>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px] [&>*]:min-w-0">
        <Card title="Precisa de atenção" pad={false}
          action={<span className="flex flex-wrap gap-1">
            {[["", "Tudo"], ["bad", `Graves ${lvl("bad")}`], ["warn", `Avisos ${lvl("warn")}`], ["info", `Notas ${lvl("info")}`]].map(([k, l]) => (
              <Link key={k} href={`/painel?${new URLSearchParams({ ...(time ? { time } : {}), ...(k ? { nivel: k } : {}) })}`}
                className={`rounded px-2 py-0.5 text-[12.5px] font-medium ${nivel === k ? "bg-ink text-white" : "text-slate hover:bg-soft"}`}>{l}</Link>
            ))}
          </span>}>
          {shown.length ? (
            <ul className="max-h-[560px] divide-y divide-line-2 overflow-y-auto">
              {shown.map((i, k) => {
                const I = ICON[i.level];
                return (
                  <li key={k}>
                    <Link href={i.href} className="group flex gap-3 px-5 py-3 hover:bg-soft">
                      <I className={`mt-0.5 size-4 shrink-0 ${TONE[i.level]}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-medium [overflow-wrap:anywhere]">{i.title}</span>
                        <span className="block text-[13px] text-slate [overflow-wrap:anywhere]">{i.detail}</span>
                      </span>
                      <ChevronRight className="mt-0.5 size-4 shrink-0 text-faint group-hover:text-ink" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : <div className="p-5"><Empty title="Nada pendente">Produção pronta, sites no ar, domínios certos e variáveis completas.</Empty></div>}
        </Card>

        <div className="space-y-5">
          <Card title="Logins da Vercel">
            <ul className="space-y-3">
              {logins.map((l) => (
                <li key={l.label} className="flex items-start justify-between gap-3">
                  <span className="min-w-0"><span className="block truncate text-[14px] font-medium">{l.label}</span><span className="block truncate text-[12.5px] text-muted">{l.email}</span></span>
                  <span className="shrink-0 text-right text-[12.5px] text-slate">{l.times} time(s)<br />{l.com_token} com token</span>
                </li>
              ))}
            </ul>
            <Link href="/painel/times" className="mt-4 inline-flex text-[13px] font-medium text-brand hover:underline">Ver times e cadastrar token</Link>
          </Card>
          <Card title="Frameworks">
            <BarList rows={byFw.map((r) => ({ label: fw(r.framework), value: r.n }))} format={(v) => num(v)} />
          </Card>
        </div>
      </div>

      <Card className="mt-5" title="Deploys recentes" pad={false} action={<Link href="/painel/deploys" className="text-[13px] font-medium text-brand hover:underline">Todos</Link>}>
        {recent.length ? (
          <ul className="divide-y divide-line-2">
            {recent.map((d) => (
              <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3 sm:grid-cols-[200px_minmax(0,1fr)_120px_auto]">
                <Link href={d.pid ? `/painel/projetos-vercel/${d.pid}` : "/painel/deploys"} className="truncate text-[14px] font-medium hover:underline">{d.pname ?? d.name}</Link>
                <span className="hidden min-w-0 sm:block"><Commit msg={d.commit_msg} branch={d.branch} at={d.created_at} /></span>
                <span className="hidden text-[12.5px] text-muted sm:block">{d.target === "production" ? "Produção" : "Prévia"}</span>
                <StateDot state={d.state} />
              </li>
            ))}
          </ul>
        ) : <div className="p-5"><Empty title="Nenhum deploy lido ainda" /></div>}
      </Card>
    </>
  );
}
