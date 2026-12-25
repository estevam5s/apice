import type { Metadata } from "next";
import { q, one } from "@/lib/db";
import { num, ago, fw, stateOf, TARGETS } from "@/lib/format";
import { issues } from "@/lib/checks";
import { requireAdmin } from "@/lib/auth";
import { SyncButton, LiveButton } from "@/components/painel/client";
import { Bento, Bloco, Colunas, Heroi, Leque, Linha, Mais, Medidor, Partes, Tile } from "@/components/painel/bento";
import { ListaFatos, ListaPendencias } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Visão geral" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ time?: string }> }) {
  const { time = "" } = await searchParams;
  const t = time || null;
  const f = (col = "scope_id") => `($1::text is null or ${col} = $1)`;
  const admin = await requireAdmin();
  const [c, dias, times, porFw, build, recentes, todas] = await Promise.all([
    one<Record<string, string>>(
      `select (select count(*) from vc_scopes where ${f("id")}) times,
              (select count(*) from vc_scopes where token_enc is not null and ${f("id")}) com_token,
              (select count(*) from vc_projects where ${f()}) projetos,
              (select count(*) from vc_projects where git_repo is null and ${f()}) sem_git,
              (select count(*) from vc_projects where prod_state = 'READY' and ${f()}) prontos,
              (select count(*) from vc_projects where live_status between 200 and 399 and ${f()}) no_ar,
              (select count(*) from vc_projects where live_status is not null and ${f()}) verificados,
              (select count(*) from vc_project_domains d join vc_projects v on v.id=d.project_id where d.name not like '%.vercel.app' and ${f("v.scope_id")}) dominios,
              (select max(coalesce(last_sync_at, captured_at)) from vc_scopes where ${f("id")}) ultima`, [t]),
    q<{ d: string; v: number; e: number }>(
      `select to_char(g.d,'YYYY-MM-DD') d, count(x.id)::int v, count(x.id) filter (where x.state='ERROR')::int e
         from generate_series((now() at time zone 'America/Sao_Paulo')::date - 179, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') g(d)
         left join vc_deployments x on (x.created_at at time zone 'America/Sao_Paulo')::date = g.d::date and ${f("x.scope_id")}
        group by 1 order by 1`, [t]),
    q<{ id: string; name: string; label: string; n: number; dep: number }>(
      `select s.id, s.name, coalesce(l.label,'Outro login') label, (select count(*)::int from vc_projects v where v.scope_id=s.id) n,
              (select count(*)::int from vc_deployments d where d.scope_id=s.id and d.created_at > now() - interval '30 days') dep
         from vc_scopes s left join vc_logins l on l.email=s.login_email where ${f("s.id")} order by 4 desc, 2`, [t]),
    q<{ framework: string | null; n: number }>(`select framework, count(*)::int n from vc_projects where ${f()} group by 1 order by 2 desc`, [t]),
    one<{ med: string | null; p90: string | null; n: number }>(
      `select percentile_cont(.5) within group (order by extract(epoch from ready_at-building_at)) med, percentile_cont(.9) within group (order by extract(epoch from ready_at-building_at)) p90, count(*)::int n
         from vc_deployments where state='READY' and ready_at > building_at and created_at > now() - interval '30 days' and ${f()}`, [t]),
    q<any>(`select d.*, v.name pname, v.id pid from vc_deployments d left join vc_projects v on v.id=d.project_id where ${f("d.scope_id")} order by d.created_at desc nulls last limit 7`, [t]),
    issues(),
  ]);
  const n = (k: string) => Number(c?.[k] ?? 0);
  const pend = todas.filter((i) => !t || i.scope_id === t || !i.scope_id);
  const graves = pend.filter((i) => i.level === "bad").length, avisos = pend.filter((i) => i.level === "warn").length;
  const d30 = dias.slice(-30), s30 = d30.reduce((s, x) => s + x.v, 0), e30 = d30.reduce((s, x) => s + x.e, 0), a30 = dias.slice(-60, -30).reduce((s, x) => s + x.v, 0);
  const semanas = Array.from({ length: 13 }, (_, i) => dias.slice(dias.length - (13 - i) * 7, dias.length - (12 - i) * 7)).map((g) => ({ nome: g[0].d.slice(8) + "/" + g[0].d.slice(5, 7), valor: g.reduce((s, x) => s + x.v, 0), ruim: g.reduce((s, x) => s + x.e, 0) }));
  const seg = (v: string | null | undefined) => { const s = Math.round(Number(v ?? 0)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`; };
  const sufixo = t ? `?time=${encodeURIComponent(t)}` : "";

  return (
    <Bento>
      <Heroi nome={admin.name} frase={<>Última leitura {ago(c?.ultima)}. {n("com_token")} de {n("times")} times se atualizam sozinhos.</>} rotulo="Deploys em 30 dias" valor={s30}
        nota={a30 ? `${s30 >= a30 ? "+" : ""}${s30 - a30} sobre os 30 dias anteriores` : e30 ? `${e30} com erro` : undefined}
        dias={d30.map((x) => ({ d: x.d, v: x.v, ruim: x.e > 0 }))} unidade="deploys por dia" acoes={<><SyncButton /><LiveButton /></>} />
      <Leque titulo="Times" acao={<Mais href="/painel/times">Todos</Mais>} itens={times.map((x) => ({ id: x.id, nome: x.name, final: `${x.n} proj.`, detalhe: `${x.label}, ${x.dep} deploys em 30 dias`, valor: num(x.n), href: `/painel/times/${x.id}` }))} />
      <Medidor titulo="Saúde" href={`/painel/projetos-vercel${sufixo}`} medidas={[
        { nome: "No ar", valor: n("no_ar"), total: n("verificados"), texto: `${n("no_ar")}/${n("verificados")}`, nota: n("verificados") ? "sites que abriram na última verificação" : "nenhum site verificado ainda" },
        { nome: "Produção", valor: n("prontos"), total: n("projetos"), texto: `${n("prontos")}/${n("projetos")}`, nota: "projetos com a produção pronta" },
        { nome: "Git", valor: n("projetos") - n("sem_git"), total: n("projetos"), texto: `${n("projetos") - n("sem_git")}/${n("projetos")}`, nota: "projetos ligados a um repositório" },
      ]} />
      <Linha titulo="Deploys" dias={dias.map((x) => ({ d: x.d, v: x.v }))} />
      <Partes titulo="Frameworks" itens={porFw.map((x) => ({ nome: fw(x.framework), valor: x.n }))} total={`${num(n("projetos"))} projetos`} acao={<Mais href={`/painel/projetos-vercel${sufixo}`} />} />
      <Bloco titulo="Pendências" valor={graves ? num(graves) : num(pend.length)} texto={graves ? <>graves para resolver, mais {avisos} avisos</> : <>nenhuma grave, {avisos} avisos</>} href={`/painel/pendencias${sufixo}`} chamada="Resolver agora" />
      <Tile titulo="Tempo de build, 30 dias" acao={<Mais href={`/painel/desempenho${sufixo}`}>Detalhar</Mais>}>
        {build?.n ? <><p className="font-mono text-[26px] font-semibold tabular-nums">{seg(build.med)}</p><p className="text-[12.5px] text-muted">é o tempo do meio, em {num(build.n)} builds prontos</p>
          <p className="mt-4 font-mono text-[18px] font-semibold tabular-nums text-slate">{seg(build.p90)}</p><p className="text-[12.5px] text-muted">nove em cada dez terminam antes disso</p></>
          : <p className="text-[13px] text-muted">Sem horário de início e fim dos builds neste período.</p>}
      </Tile>
      <Colunas titulo="Semanas" itens={semanas} nota={`${num(e30)} com erro em 30 dias`} />
      <Tile titulo="Precisa de atenção" className="sm:col-span-2" acao={<Mais href={`/painel/pendencias${sufixo}`}>{`Todas (${pend.length})`}</Mais>}><ListaPendencias itens={pend.slice(0, 6)} /></Tile>
      <Tile titulo="Deploys recentes" className="sm:col-span-2" acao={<Mais href={`/painel/deploys${sufixo}`} />}>
        <ListaFatos itens={recentes.map((d) => ({ at: d.created_at, tipo: stateOf(d.state).label, tom: stateOf(d.state).tone, titulo: d.pname ?? d.name, detalhe: `${TARGETS[d.target] ?? "Prévia"}. ${d.commit_msg ?? "Pelo CLI, sem commit"}`, href: d.pid ? `/painel/projetos-vercel/${d.pid}` : "/painel/deploys" }))} />
      </Tile>
    </Bento>
  );
}
