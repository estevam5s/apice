import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { ago, dur, fw, num } from "@/lib/format";
import { Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { LiveCode, StateDot } from "@/components/painel/vc";

export const metadata: Metadata = { title: "Comparar" };

export default async function Comparar({ searchParams }: { searchParams: Promise<{ a?: string; b?: string; c?: string }> }) {
  const s = await searchParams; const ids = [...new Set([s.a, s.b, s.c].filter((x): x is string => !!x))];
  const [todos, dados, envs] = await Promise.all([
    q<{ id: string; name: string; escopo: string }>("select v.id, v.name, s.name escopo from vc_projects v join vc_scopes s on s.id=v.scope_id order by lower(s.name), lower(v.name)"),
    ids.length ? q<any>(`select v.*, s.name escopo, (select count(*)::int from vc_deployments d where d.project_id=v.id and d.created_at > now() - interval '90 days') dep,
        (select count(*)::int from vc_deployments d where d.project_id=v.id and d.state='ERROR' and d.created_at > now() - interval '90 days') err,
        (select percentile_cont(.5) within group (order by extract(epoch from d.ready_at-d.building_at)) from vc_deployments d where d.project_id=v.id and d.state='READY' and d.ready_at > d.building_at) med,
        (select array_agg(d.name order by d.name) from vc_project_domains d where d.project_id=v.id and d.name not like '%.vercel.app') doms from vc_projects v join vc_scopes s on s.id=v.scope_id where v.id = any($1)`, [ids]) : [],
    ids.length ? q<{ project_id: string; key: string }>("select distinct project_id, key from vc_env where project_id = any($1) and 'production' = any(targets)", [ids]) : [],
  ]);
  const l = ids.map((i) => dados.find((x) => x.id === i)).filter(Boolean);
  const nomes = [...new Set(envs.map((e) => e.key))].sort(); const tem = (p: string, k: string) => envs.some((e) => e.project_id === p && e.key === k);
  const difs = nomes.filter((k) => l.some((p) => !tem(p.id, k)));
  const linhas: [string, (p: any) => React.ReactNode][] = [
    ["Time", (p) => p.escopo], ["Produção", (p) => <StateDot state={p.prod_state} />], ["Página inicial", (p) => <LiveCode code={p.live_status} />], ["Framework", (p) => fw(p.framework)], ["Node", (p) => p.node_version ?? "-"],
    ["Repositório", (p) => p.git_repo ?? "sem Git ligado"], ["Último deploy", (p) => ago(p.prod_at)], ["Deploys em 90 dias", (p) => `${num(p.dep)}, ${num(p.err)} com erro`],
    ["Build, tempo do meio", (p) => p.med ? dur(new Date(0), new Date(Number(p.med) * 1000)) : "-"], ["Domínios próprios", (p) => p.doms?.join(", ") || "nenhum"], ["Variáveis em produção", (p) => num(envs.filter((e) => e.project_id === p.id).length)],
  ];
  return (
    <>
      <PageHeader title="Comparar" desc="Dois ou três projetos lado a lado, inclusive quais variáveis um tem e o outro não." />
      <form className="mb-5 grid grid-cols-1 gap-2 rounded-[26px] border border-line bg-white p-4 md:grid-cols-[1fr_1fr_1fr_auto]">
        {(["a", "b", "c"] as const).map((k, i) => <select key={k} name={k} defaultValue={s[k] ?? ""} aria-label={`Projeto ${i + 1}`} className="input"><option value="">{i === 2 ? "Terceiro projeto (opcional)" : `Projeto ${i + 1}`}</option>{todos.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.escopo})</option>)}</select>)}
        <button className="btn btn-primary btn-sm justify-center px-5">Comparar</button>
      </form>
      {l.length < 2 ? <Empty title="Escolha pelo menos dois projetos" /> : <>
        <TableWrap><table className="tbl"><thead><tr><th></th>{l.map((p) => <th key={p.id}><Link href={`/painel/projetos-vercel/${p.id}`} className="text-[14px] text-ink hover:underline">{p.name}</Link></th>)}</tr></thead>
          <tbody>{linhas.map(([t, v]) => <tr key={t}><td className="whitespace-nowrap text-muted">{t}</td>{l.map((p) => <td key={p.id} className="[overflow-wrap:anywhere]">{v(p)}</td>)}</tr>)}</tbody></table></TableWrap>
        <h2 className="mb-2 mt-6 text-[15px] font-semibold">Variáveis diferentes, {difs.length}</h2>
        {difs.length ? <TableWrap><table className="tbl"><thead><tr><th>Nome</th>{l.map((p) => <th key={p.id}>{p.name}</th>)}</tr></thead><tbody>{difs.map((k) => <tr key={k}><td className="font-mono text-[12.5px]">{k}</td>{l.map((p) => <td key={p.id} className={tem(p.id, k) ? "text-ok" : "text-muted"}>{tem(p.id, k) ? "tem" : "não tem"}</td>)}</tr>)}</tbody></table></TableWrap> : <p className="text-[14px] text-slate">Os projetos têm os mesmos nomes de variáveis em produção.</p>}
      </>}
    </>
  );
}
