import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { q } from "@/lib/db";
import { ago, fw, num, stateOf } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/painel/ui";
import { Filtros, Pesquisa } from "@/components/painel/listas";
import { LiveButton } from "@/components/painel/client";
import { Commit, LiveCode } from "@/components/painel/vc";

export const metadata: Metadata = { title: "Sites no ar" };
type Site = { id: string; name: string; escopo: string; framework: string | null; live_status: number | null; live_checked_at: string | null; prod_state: string | null; prod_at: string | null; prod_commit: string | null; prod_branch_used: string | null; endereco: string | null; outros: number };
/** `sem` = ainda não verificado. 0 é o código guardado quando o site não respondeu a tempo. */
const situacao = (s: Site) => (s.live_status == null ? "sem" : s.live_status >= 200 && s.live_status < 400 ? "ok" : s.live_status === 401 || s.live_status === 403 ? "fechado" : "fora");
const NOME = { fora: "Fora do ar", fechado: "Pede acesso", ok: "No ar", sem: "Sem verificação" } as const;
const TOM = { fora: "bad", fechado: "warn", ok: "ok", sem: "muted" } as const;
const ORDEM = ["fora", "fechado", "sem", "ok"] as const;

export default async function NoAr({ searchParams }: { searchParams: Promise<{ time?: string; estado?: string; q?: string }> }) {
  const { time = "", estado = "", q: termo = "" } = await searchParams;
  const todos = await q<Site>(
    `select v.id, v.name, s.name escopo, v.framework, v.live_status, v.live_checked_at, v.prod_state, v.prod_at, v.prod_commit, v.prod_branch_used,
            coalesce((select d.name from vc_project_domains d where d.project_id=v.id and d.redirect is null and d.git_branch is null order by (d.name like '%.vercel.app'), length(d.name) limit 1), v.prod_url) endereco,
            (select greatest(count(*)-1,0)::int from vc_project_domains d where d.project_id=v.id and d.redirect is null and d.git_branch is null) outros
       from vc_projects v join vc_scopes s on s.id=v.scope_id where ($1='' or v.scope_id=$1) order by lower(v.name)`, [time]);
  const conta = Object.fromEntries(ORDEM.map((k) => [k, todos.filter((s) => situacao(s) === k).length]));
  const t = termo.trim().toLowerCase();
  const lista = todos.filter((s) => (!estado || situacao(s) === estado) && (!t || `${s.name} ${s.endereco} ${s.escopo}`.toLowerCase().includes(t)))
    .sort((a, b) => ORDEM.indexOf(situacao(a)) - ORDEM.indexOf(situacao(b)));
  const ultima = todos.map((s) => s.live_checked_at).filter(Boolean).sort((a, b) => +new Date(b!) - +new Date(a!))[0];
  const params = { time, estado, q: termo };
  return (
    <>
      <PageHeader title="Sites no ar" desc={<>A resposta da página inicial de cada projeto. Última verificação {ago(ultima)}.</>} actions={<LiveButton />} />
      <div className="mb-4 flex h-3 gap-1 overflow-hidden rounded-full" role="img" aria-label={ORDEM.map((k) => `${NOME[k]}: ${conta[k]}`).join(", ")}>
        {ORDEM.filter((k) => conta[k]).map((k) => <span key={k} className="bento-traco rounded-full" style={{ flex: conta[k], background: { fora: "var(--color-bad)", fechado: "var(--color-warn)", sem: "var(--color-line)", ok: "var(--acento)" }[k] }} />)}
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Filtros base="/painel/no-ar" params={params} chave="estado" opcoes={[["", `Todos (${num(todos.length)})`], ...ORDEM.map((k) => [k, `${NOME[k]} (${num(conta[k])})`] as [string, string])]} />
        <Pesquisa params={params} valor={termo} dica="Projeto ou endereço" />
      </div>
      {!lista.length ? <Empty title="Nenhum site com esse filtro">Mude o filtro ou verifique os sites de novo.</Empty> : (
        <ul className="bento grid gap-3 sm:grid-cols-2 xl:grid-cols-3 min-[1800px]:grid-cols-4">
          {lista.map((s) => { const k = situacao(s); return (
            <li key={s.id} className="flex min-w-0 flex-col rounded-[22px] border border-line bg-white p-4 transition-colors hover:border-faint">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><Link href={`/painel/projetos-vercel/${s.id}`} className="block truncate text-[15px] font-semibold tracking-[-0.01em] hover:underline">{s.name}</Link><p className="truncate text-[12px] text-muted">{s.escopo}, {fw(s.framework)}</p></div>
                <Badge tone={TOM[k]}>{NOME[k]}</Badge>
              </div>
              {s.endereco && <a href={`https://${s.endereco}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-w-0 items-center gap-1 self-start text-[13px] text-slate hover:text-ink hover:underline"><span className="truncate">{s.endereco}</span><ArrowUpRight className="size-3.5 shrink-0" /></a>}
              {s.outros > 0 && <p className="text-[12px] text-muted">e mais {s.outros} {s.outros === 1 ? "endereço" : "endereços"}</p>}
              <div className="mt-3 border-t border-line-2 pt-3"><Commit msg={s.prod_commit} branch={s.prod_branch_used} at={s.prod_at} /></div>
              <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[12px] text-muted"><LiveCode code={s.live_status} /><span>Produção: {stateOf(s.prod_state).label.toLowerCase()}</span></div>
            </li>); })}
        </ul>
      )}
    </>
  );
}
