import type { Metadata } from "next";
import Link from "next/link";
import { GitBranch } from "lucide-react";
import { q } from "@/lib/db";
import { dur, num } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/painel/ui";
import { Filtros, Pesquisa } from "@/components/painel/listas";
import { Copiar } from "@/components/painel/copiar";

export const metadata: Metadata = { title: "O que foi ao ar" };
type Subida = { id: string; pid: string | null; nome: string; escopo: string; msg: string | null; sha: string | null; branch: string | null; repo: string | null; dia: string; hora: string; building_at: string | null; ready_at: string | null; atual: boolean };
const titulo = (d: string) => new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

export default async function Novidades({ searchParams }: { searchParams: Promise<{ time?: string; dias?: string; q?: string }> }) {
  const { time = "", dias = "", q: termo = "" } = await searchParams;
  const n = [7, 30, 90].includes(Number(dias)) ? Number(dias) : 30;
  const LIMITE = 400;
  const r = await q<Subida>(
    `select x.id, x.project_id pid, coalesce(v.name, x.name) nome, s.name escopo, x.commit_msg msg, x.commit_sha sha, x.branch, v.git_repo repo, x.building_at, x.ready_at, coalesce(v.prod_deploy_id = x.id, false) atual,
            to_char(x.created_at at time zone 'America/Sao_Paulo','YYYY-MM-DD') dia, to_char(x.created_at at time zone 'America/Sao_Paulo','HH24:MI') hora
       from vc_deployments x left join vc_projects v on v.id=x.project_id join vc_scopes s on s.id=x.scope_id
      where x.target='production' and x.state='READY' and ($1='' or x.scope_id=$1) and x.created_at > now() - make_interval(days => $2::int)
        and ($3='' or coalesce(v.name, x.name) ilike '%'||$3||'%' or x.commit_msg ilike '%'||$3||'%') order by x.created_at desc limit ${LIMITE}`, [time, n, termo.trim().replace(/[\\%_]/g, "\\$&")]);
  const porDia = Map.groupBy(r, (x) => x.dia);
  const linha = (m: string | null) => (m ?? "Publicado pelo CLI, sem commit").split("\n")[0];
  const texto = [...porDia].map(([d, xs]) => `## ${titulo(d)}\n\n${[...Map.groupBy(xs, (x) => x.nome)].map(([p, l]) => `### ${p}\n${[...new Set(l.map((x) => linha(x.msg)))].map((m) => `- ${m}`).join("\n")}`).join("\n\n")}`).join("\n\n");
  const params = { time, dias: String(n), q: termo };
  return (
    <>
      <PageHeader title="O que foi ao ar" desc={`${num(r.length)}${r.length === LIMITE ? " ou mais" : ""} versões publicadas em produção, em ${num(new Set(r.map((x) => x.nome)).size)} projetos.`} actions={r.length ? <Copiar texto={texto} rotulo="Copiar em Markdown" /> : undefined} />
      <div className="mb-6 flex flex-wrap items-center gap-2"><Filtros base="/painel/novidades" params={params} chave="dias" opcoes={[["7", "7 dias"], ["30", "30 dias"], ["90", "90 dias"]]} /><Pesquisa params={params} valor={termo} dica="Projeto ou mensagem" /></div>
      {!r.length ? <Empty title="Nada publicado neste período">Escolha um período maior ou limpe a busca.</Empty> : (
        <div className="space-y-8">{[...porDia].map(([d, xs]) => (
          <section key={d} className="grid gap-3 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-6">
            <h2 className="h-fit text-[15px] font-semibold first-letter:uppercase lg:sticky lg:top-20">{titulo(d)}<span className="block text-[12.5px] font-normal text-muted">{num(xs.length)} {xs.length === 1 ? "versão" : "versões"}</span></h2>
            <ul className="divide-y divide-line-2 rounded-[22px] border border-line bg-white px-5">{xs.map((x) => (
              <li key={x.id} className="flex gap-4 py-3.5">
                <time className="w-11 shrink-0 pt-px font-mono text-[12.5px] text-muted">{x.hora}</time>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[14px] font-semibold">{x.pid ? <Link href={`/painel/projetos-vercel/${x.pid}`} className="hover:underline">{x.nome}</Link> : x.nome}{x.atual && <Badge tone="ok">No ar agora</Badge>}</p>
                  <p className="mt-0.5 text-[13.5px] text-slate [overflow-wrap:anywhere]">{linha(x.msg)}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted"><span>{x.escopo}</span>{x.branch && <span className="inline-flex items-center gap-1 font-mono"><GitBranch className="size-3" />{x.branch}</span>}{x.sha && (x.repo ? <a href={`https://github.com/${x.repo}/commit/${x.sha}`} target="_blank" rel="noreferrer" className="font-mono underline underline-offset-2 hover:text-ink">{x.sha.slice(0, 7)}</a> : <span className="font-mono">{x.sha.slice(0, 7)}</span>)}{x.ready_at && x.building_at && <span>build de {dur(x.building_at, x.ready_at)}</span>}</p>
                </div>
              </li>))}</ul>
          </section>))}</div>
      )}
    </>
  );
}
