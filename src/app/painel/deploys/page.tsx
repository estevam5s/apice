import type { Metadata } from "next";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { num, dur } from "@/lib/format";
import { PageHeader, TableWrap, Empty, Tabs, Stat } from "@/components/painel/ui";
import { Pager } from "@/components/painel/pager";
import { StateDot, Commit, Ext } from "@/components/painel/vc";

export const metadata: Metadata = { title: "Deploys" };
const PER = 50;
const F = [["", "Todos"], ["production", "Produção"], ["preview", "Prévia"], ["erro", "Com erro"]] as const;

export default async function Deploys({ searchParams }: { searchParams: Promise<{ time?: string; tipo?: string; pagina?: string }> }) {
  const { time = "", tipo = "", pagina = "1" } = await searchParams;
  const page = Math.max(1, Number(pagina) || 1);
  const where = `($1::text is null or d.scope_id=$1) and (${tipo === "production" ? "d.target='production'" : tipo === "preview" ? "coalesce(d.target,'preview')<>'production'" : tipo === "erro" ? "d.state in ('ERROR','CANCELED')" : "true"})`;
  const [rows, tot, st] = await Promise.all([
    q<any>(`select d.*, v.name pname, s.name scope_name from vc_deployments d left join vc_projects v on v.id=d.project_id join vc_scopes s on s.id=d.scope_id
             where ${where} order by d.created_at desc limit ${PER} offset ${(page - 1) * PER}`, [time || null]),
    one<{ n: number }>(`select count(*)::int n from vc_deployments d where ${where}`, [time || null]),
    one<any>(`select count(*) filter (where created_at > now() - interval '7 days')::int s7,
                     count(*) filter (where created_at > now() - interval '30 days')::int s30,
                     count(*) filter (where state='ERROR' and created_at > now() - interval '30 days')::int e30,
                     percentile_cont(0.5) within group (order by extract(epoch from ready_at - coalesce(building_at, created_at))) filter (where ready_at is not null) med
                from vc_deployments d where ($1::text is null or d.scope_id=$1)`, [time || null]),
  ]);
  const label = F.find(([k]) => k === tipo)?.[1] ?? "Todos";
  const href = (k: string) => `/painel/deploys?${new URLSearchParams({ ...(time ? { time } : {}), ...(k ? { tipo: k } : {}) })}`;
  return (
    <>
      <PageHeader title="Deploys" desc="Os deploys que a Vercel ainda guarda, de todos os times. A retenção de cada time decide quantos ficam."
        tabs={<Tabs active={label} items={F.map(([k, l]) => ({ href: href(k), label: l }))} />} />
      <section className="mb-5 grid grid-cols-2 gap-5 rounded-[22px] border border-line bg-white p-5 md:grid-cols-4">
        <Stat label="Últimos 7 dias" value={num(st?.s7)} />
        <Stat label="Últimos 30 dias" value={num(st?.s30)} />
        <Stat label="Com erro em 30 dias" value={num(st?.e30)} tone={st?.e30 ? "down" : undefined} />
        <Stat label="Tempo médio de build" value={st?.med ? dur(new Date(0), new Date(Number(st.med) * 1000)) : "-"} sub="mediana" />
      </section>
      {rows.length ? (
        <>
          <TableWrap>
            <table className="tbl min-w-[900px]">
              <thead><tr><th>Projeto</th><th>Estado</th><th>Ambiente</th><th>Commit</th><th>Tempo</th><th>Endereço</th></tr></thead>
              <tbody>{rows.map((d) => (
                <tr key={d.id}>
                  <td>{d.project_id ? <Link href={`/painel/projetos-vercel/${d.project_id}`} className="font-medium hover:underline">{d.pname ?? d.name}</Link> : d.name}
                    <span className="block text-[12px] text-muted">{d.scope_name}</span></td>
                  <td><StateDot state={d.state} /></td>
                  <td className="text-[13px]">{d.target === "production" ? "Produção" : "Prévia"}</td>
                  <td className="max-w-[300px] 2xl:max-w-[560px]"><Commit msg={d.commit_msg} branch={d.branch} at={d.created_at} /></td>
                  <td className="whitespace-nowrap text-[13px] text-slate tabular">{dur(d.building_at ?? d.created_at, d.ready_at)}</td>
                  <td className="max-w-[260px] 2xl:max-w-[560px]"><Ext href={`https://${d.url}`}>{d.url}</Ext></td>
                </tr>
              ))}</tbody>
            </table>
          </TableWrap>
          <Pager page={page} total={tot?.n ?? 0} per={PER} base="/painel/deploys" params={{ time: time || undefined, tipo: tipo || undefined }} />
        </>
      ) : <Empty title="Nenhum deploy" />}
    </>
  );
}
