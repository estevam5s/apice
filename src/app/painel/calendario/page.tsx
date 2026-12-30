import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { num, stateOf, TARGETS } from "@/lib/format";
import { Empty, PageHeader } from "@/components/painel/ui";
import { Tile } from "@/components/painel/bento";
import { Filtros, ListaFatos } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Calendário" };
const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const nome = (d: string, longo = false) => new Intl.DateTimeFormat("pt-BR", { ...(longo ? { weekday: "long", day: "numeric", month: "long", year: "numeric" } : { day: "2-digit", month: "short" }), timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
const cor = (v: number, max: number) => (v ? `color-mix(in oklch, var(--acento) ${22 + Math.round((v / max) * 78)}%, var(--color-white))` : "var(--color-line-2)");

export default async function Calendario({ searchParams }: { searchParams: Promise<{ time?: string; dia?: string; semanas?: string }> }) {
  const sp = await searchParams;
  const time = sp.time ?? "", semanas = [13, 26, 52].includes(Number(sp.semanas)) ? Number(sp.semanas) : 26;
  const pedido = /^\d{4}-\d{2}-\d{2}$/.test(sp.dia ?? "") && !isNaN(Date.parse(sp.dia!)) ? sp.dia! : "";
  const fuso = "at time zone 'America/Sao_Paulo'";
  const [dias, matriz] = await Promise.all([
    q<{ d: string; dow: number; v: number; e: number; p: number }>(
      `with h as (select (now() ${fuso})::date hoje)
       select to_char(g.d,'YYYY-MM-DD') d, extract(dow from g.d)::int dow, count(x.id)::int v, count(x.id) filter (where x.state='ERROR')::int e, count(x.id) filter (where x.target='production')::int p
         from h, generate_series(h.hoje - extract(dow from h.hoje)::int - ($2::int - 1) * 7, h.hoje, interval '1 day') g(d)
         left join vc_deployments x on (x.created_at ${fuso})::date = g.d::date and ($1='' or x.scope_id=$1) group by g.d order by g.d`, [time, semanas]),
    q<{ dow: number; h: number; v: number }>(
      `select extract(dow from x.created_at ${fuso})::int dow, extract(hour from x.created_at ${fuso})::int h, count(*)::int v from vc_deployments x
        where ($1='' or x.scope_id=$1) and x.created_at > now() - make_interval(weeks => $2::int) group by 1,2`, [time, semanas]),
  ]);
  const comDeploy = dias.filter((d) => d.v), dia = pedido || comDeploy.at(-1)?.d || dias.at(-1)!.d;
  const doDia = await q<any>(`select x.*, v.name pname, v.id pid from vc_deployments x left join vc_projects v on v.id=x.project_id where (x.created_at ${fuso})::date = $2::date and ($1='' or x.scope_id=$1) order by x.created_at desc limit 80`, [time, dia]);
  const max = Math.max(1, ...dias.map((d) => d.v)), maxH = Math.max(1, ...matriz.map((m) => m.v)), total = dias.reduce((s, d) => s + d.v, 0);
  const em = new Map(matriz.map((m) => [`${m.dow}-${m.h}`, m.v]));
  let seguidos = 0, maior = 0; for (const d of dias) { seguidos = d.v ? seguidos + 1 : 0; maior = Math.max(maior, seguidos); }
  const cheio = dias.reduce((a, b) => (b.v > a.v ? b : a), dias[0]);
  const href = (d: string) => `/painel/calendario?${new URLSearchParams({ ...(time ? { time } : {}), semanas: String(semanas), dia: d })}`;
  return (
    <>
      <PageHeader title="Calendário" desc="Em que dias e em que horas saem os deploys. Clique num dia para ver o que saiu nele." actions={<Filtros base="/painel/calendario" params={{ time, semanas: String(semanas) }} chave="semanas" opcoes={[["13", "3 meses"], ["26", "6 meses"], ["52", "1 ano"]]} />} />
      {!total ? <Empty title="Nenhum deploy neste período">Leia os times de novo ou escolha um período maior.</Empty> : (
        <div className="bento grid gap-3 lg:grid-cols-4">
          <Tile titulo={`${num(total)} deploys em ${semanas} semanas`} className="lg:col-span-3">
            <div className="rolagem overflow-x-auto pb-1">
              <div className="grid w-full grid-flow-col grid-rows-7 gap-1" style={{ gridAutoColumns: "minmax(13px, 1fr)", minWidth: semanas * 17 }}>
                {dias.map((d) => <Link key={d.d} href={href(d.d)} scroll={false} aria-current={d.d === dia ? "date" : undefined} title={`${nome(d.d)}: ${d.v} deploys${d.e ? `, ${d.e} com erro` : ""}`} aria-label={`${nome(d.d, true)}, ${d.v} deploys`}
                  className={`h-[17px] rounded-[4px] transition-transform hover:scale-125 ${d.d === dia ? "ring-2 ring-ink ring-offset-1 ring-offset-white" : ""}`} style={{ background: cor(d.v, max) }} />)}
              </div>
              <div className="mt-2 flex justify-between font-mono text-[11px] text-muted" style={{ minWidth: semanas * 17 }}><span>{nome(dias[0].d)}</span><span>{nome(dias[Math.floor(dias.length / 2)].d)}</span><span>hoje</span></div>
            </div>
          </Tile>
          <Tile titulo="No período">
            <dl className="space-y-4">{[["Dia mais cheio", num(cheio.v), nome(cheio.d)], ["Dias seguidos publicando", num(maior), "a maior sequência"], ["Dias com deploy", `${Math.round((comDeploy.length / dias.length) * 100)}%`, `${num(comDeploy.length)} de ${num(dias.length)} dias`]].map(([l, v, s]) => (
              <div key={l}><dt className="text-[12.5px] text-muted">{l}</dt><dd className="font-mono text-[24px] font-semibold leading-tight tracking-[-0.03em]">{v} <span className="font-sans text-[12.5px] font-normal tracking-normal text-muted">{s}</span></dd></div>))}</dl>
          </Tile>
          <Tile titulo="Dia da semana e hora (São Paulo)" className="lg:col-span-2">
            <div className="rolagem overflow-x-auto"><div className="grid min-w-[520px] grid-cols-[34px_repeat(24,minmax(0,1fr))] items-center gap-1 text-[11px]">
              {SEMANA.map((s, dow) => [<span key={s} className="text-muted">{s}</span>, ...Array.from({ length: 24 }, (_, h) => { const v = em.get(`${dow}-${h}`) ?? 0; return <span key={`${s}${h}`} title={`${s}, ${h}h: ${v} deploys`} className="h-8 rounded-[4px]" style={{ background: cor(v, maxH) }} />; })])}
              <span />{Array.from({ length: 24 }, (_, h) => <span key={h} className="text-center font-mono text-[10.5px] text-muted">{h % 3 ? "" : h}</span>)}
            </div></div>
          </Tile>
          <Tile titulo={<span className="inline-block first-letter:uppercase">{nome(dia, true)}</span>} className="lg:col-span-2" acao={<span className="font-mono text-[12px] text-muted">{num(doDia.length)} deploys</span>}>
            <div className="rolagem max-h-[340px] overflow-y-auto pr-1">{doDia.length ? <ListaFatos itens={doDia.map((d) => ({ at: d.created_at, tipo: stateOf(d.state).label, tom: stateOf(d.state).tone, titulo: d.pname ?? d.name, detalhe: `${TARGETS[d.target] ?? "Prévia"}. ${d.commit_msg ?? "Pelo CLI, sem commit"}`, href: d.pid ? `/painel/projetos-vercel/${d.pid}` : undefined }))} /> : <p className="py-6 text-[13.5px] text-muted">Nenhum deploy neste dia.</p>}</div>
          </Tile>
        </div>
      )}
    </>
  );
}
