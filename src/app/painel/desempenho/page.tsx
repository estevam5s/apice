import type { Metadata } from "next";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { num } from "@/lib/format";
import { Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento, Colunas, Partes, Tile } from "@/components/painel/bento";
import { Filtros } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Desempenho" };
const seg = (v: unknown) => { if (v === null || v === undefined) return "-"; const s = Math.round(Number(v)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`; };

export default async function Desempenho({ searchParams }: { searchParams: Promise<{ time?: string; dias?: string }> }) {
  const { time = "", dias = "" } = await searchParams;
  const d = [30, 90, 180].includes(Number(dias)) ? Number(dias) : 90;
  const w = `($1 = '' or x.scope_id = $1) and x.created_at > now() - make_interval(days => $2::int)`;
  const b = `extract(epoch from x.ready_at - x.building_at)`, ok = `x.state='READY' and x.ready_at > x.building_at`;
  const [g, projs, horas, faixas, lentos] = await Promise.all([
    one<Record<string, string>>(`select count(*) n, count(*) filter (where x.state='READY') prontos, count(*) filter (where x.state='ERROR') erros, count(*) filter (where x.target='production') prod,
        percentile_cont(.5) within group (order by ${b}) filter (where ${ok}) med, percentile_cont(.95) within group (order by ${b}) filter (where ${ok}) p95,
        percentile_cont(.5) within group (order by extract(epoch from x.building_at - x.created_at)) filter (where x.building_at >= x.created_at) fila from vc_deployments x where ${w}`, [time, d]),
    q<any>(`select v.id, v.name, s.name escopo, count(*)::int n, count(*) filter (where x.state='ERROR')::int erros, percentile_cont(.5) within group (order by ${b}) filter (where ${ok}) med, max(${b}) filter (where ${ok}) pior,
        max(x.created_at) ultimo from vc_deployments x join vc_projects v on v.id=x.project_id join vc_scopes s on s.id=v.scope_id where ${w} group by 1,2,3 order by 4 desc limit 60`, [time, d]),
    q<{ h: number; n: number; e: number }>(`select g.h, count(x.id)::int n, count(x.id) filter (where x.state='ERROR')::int e from generate_series(0,23) g(h) left join vc_deployments x on extract(hour from x.created_at at time zone 'America/Sao_Paulo') = g.h and ${w} group by 1 order by 1`, [time, d]),
    q<{ f: string; n: number }>(`select case when ${b} < 30 then 'Até 30 s' when ${b} < 60 then '30 s a 1 min' when ${b} < 120 then '1 a 2 min' when ${b} < 300 then '2 a 5 min' else 'Mais de 5 min' end f, count(*)::int n from vc_deployments x where ${w} and ${ok} group by 1`, [time, d]),
    q<any>(`select x.id, x.project_id, coalesce(v.name, x.name) name, x.commit_msg, ${b} s from vc_deployments x left join vc_projects v on v.id=x.project_id where ${w} and ${ok} order by ${b} desc limit 5`, [time, d]),
  ]);
  const n = Number(g?.n ?? 0), fim = Number(g?.prontos ?? 0) + Number(g?.erros ?? 0);
  const quadro = (l: string, v: string, s: string) => <Tile titulo={l}><p className="font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums">{v}</p><p className="mt-2 text-[12.5px] text-muted">{s}</p></Tile>;
  return (
    <>
      <PageHeader title="Desempenho" desc="Quanto tempo os builds levam, quantos falham e em que hora o trabalho acontece." actions={<Filtros base="/painel/desempenho" params={{ time, dias: String(d) }} chave="dias" opcoes={[["30", "30 dias"], ["90", "90 dias"], ["180", "180 dias"]]} />} />
      {!n ? <Empty title="Nenhum deploy neste período">Leia os times de novo ou escolha um período maior.</Empty> : <>
        <Bento>
          {quadro("Build, tempo do meio", seg(g?.med), "metade dos builds termina antes")}
          {quadro("Build, os mais lentos", seg(g?.p95), "95 em cada 100 terminam antes")}
          {quadro("Espera na fila", seg(g?.fila), "entre criar o deploy e começar o build")}
          {quadro("Deram certo", fim ? `${((Number(g?.prontos) / fim) * 100).toFixed(1).replace(".", ",")}%` : "-", `${num(g?.erros)} com erro em ${num(n)} deploys`)}
          <Colunas className="sm:col-span-2" titulo="Hora do dia" nota="deploys criados em cada hora, horário de São Paulo" itens={horas.map((h) => ({ nome: `${String(h.h).padStart(2, "0")}h`, valor: h.n, ruim: h.e }))} />
          <Partes titulo="Duração dos builds" itens={faixas.map((x) => ({ nome: x.f, valor: x.n }))} total={`${num(faixas.reduce((s, x) => s + x.n, 0))} builds`} />
          <Tile titulo="Builds mais demorados"><ul className="space-y-2.5">{lentos.map((x) => <li key={x.id} className="flex items-baseline justify-between gap-3 text-[13px]"><Link href={x.project_id ? `/painel/projetos-vercel/${x.project_id}` : "/painel/deploys"} className="min-w-0 truncate font-medium hover:underline" title={x.commit_msg ?? undefined}>{x.name}</Link><span className="shrink-0 font-mono text-[12.5px] text-muted">{seg(x.s)}</span></li>)}</ul></Tile>
        </Bento>
        <div className="mt-3"><TableWrap><table className="tbl"><thead><tr><th>Projeto</th><th>Time</th><th className="num">Deploys</th><th className="num">Com erro</th><th className="num">Tempo do meio</th><th className="num">Mais lento</th></tr></thead>
          <tbody>{projs.map((p) => <tr key={p.id}><td className="font-medium"><Link href={`/painel/projetos-vercel/${p.id}`} className="hover:underline">{p.name}</Link></td><td className="text-slate">{p.escopo}</td><td className="num">{num(p.n)}</td><td className={`num ${p.erros ? "text-bad" : "text-muted"}`}>{num(p.erros)}</td><td className="num">{seg(p.med)}</td><td className="num text-slate">{seg(p.pior)}</td></tr>)}</tbody></table></TableWrap></div>
      </>}
    </>
  );
}
