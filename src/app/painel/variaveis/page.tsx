import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { num, TARGETS } from "@/lib/format";
import { PageHeader, TableWrap, Empty, Tabs } from "@/components/painel/ui";

export const metadata: Metadata = { title: "Variáveis" };

export default async function Variaveis({ searchParams }: { searchParams: Promise<{ time?: string; q?: string; ver?: string }> }) {
  const { time = "", q: term = "", ver = "" } = await searchParams;
  const rows = ver === "faltando"
    ? await q<any>(
      `select v.id, v.name, l.key, array_agg(distinct l.source_file) files,
              (select array_agg(distinct t) from vc_env e, unnest(e.targets) t where e.project_id=v.id and e.key=l.key) targets
         from vc_projects v join local_env l on l.project_id=v.project_id
        where ($1::text is null or v.scope_id=$1) and ($2='' or l.key ilike '%'||$2||'%')
          and not exists (select 1 from vc_env e where e.project_id=v.id and e.key=l.key and 'production'=any(e.targets))
        group by 1,2,3 order by 2,3`, [time || null, term])
    : await q<any>(
      `select e.key, count(distinct e.project_id)::int projetos, array_agg(distinct v.name order by v.name) nomes,
              array_agg(distinct t) targets, max(e.updated_at_vc) alterada
         from vc_env e join vc_projects v on v.id=e.project_id left join lateral unnest(e.targets) t on true
        where ($1::text is null or v.scope_id=$1) and ($2='' or e.key ilike '%'||$2||'%')
        group by e.key order by 2 desc, 1`, [time || null, term]);
  const href = (k: string) => `/painel/variaveis?${new URLSearchParams({ ...(time ? { time } : {}), ...(term ? { q: term } : {}), ...(k ? { ver: k } : {}) })}`;
  return (
    <>
      <PageHeader title="Variáveis" desc="Só os nomes. O Ápice não lê nem guarda o valor de nenhuma variável da Vercel."
        tabs={<Tabs active={ver === "faltando" ? "Do HD fora da produção" : "Na Vercel"} items={[{ href: href(""), label: "Na Vercel" }, { href: href("faltando"), label: "Do HD fora da produção" }]} />} />
      <form className="mb-4 max-w-[380px]">{time && <input type="hidden" name="time" value={time} />}{ver && <input type="hidden" name="ver" value={ver} />}
        <input name="q" defaultValue={term} placeholder="Nome da variável" className="input font-mono text-[13px]" /></form>
      {!rows.length ? <Empty title={ver ? "Nada faltando" : "Nenhuma variável"} /> : ver === "faltando" ? (
        <TableWrap>
          <table className="tbl min-w-[760px]">
            <thead><tr><th>Projeto</th><th>Variável</th><th>Na Vercel</th><th>Arquivo no HD</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id + r.key}>
                <td><Link href={`/painel/projetos-vercel/${r.id}?aba=variaveis`} className="font-medium hover:underline">{r.name}</Link></td>
                <td className="font-mono text-[12.5px]">{r.key}</td>
                <td className="text-[12.5px]">{r.targets ? <span className="text-warn">só {r.targets.map((t: string) => TARGETS[t] ?? t).join(", ").toLowerCase()}</span> : <span className="text-bad">não existe</span>}</td>
                <td className="max-w-[340px] 2xl:max-w-[560px] truncate font-mono text-[11.5px] text-muted" title={r.files.join("\n")}>{r.files[0].replace("/Volumes/Sistemas/", "")}</td>
              </tr>
            ))}</tbody>
          </table>
        </TableWrap>
      ) : (
        <TableWrap>
          <table className="tbl min-w-[760px]">
            <thead><tr><th>Variável</th><th className="num">Projetos</th><th>Ambientes</th><th>Onde</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.key}>
                <td className="font-mono text-[12.5px]">{r.key}</td>
                <td className="num">{num(r.projetos)}</td>
                <td className="text-[12.5px] text-slate">{(r.targets ?? []).filter(Boolean).map((t: string) => TARGETS[t] ?? t).join(", ")}</td>
                <td className="max-w-[420px] 2xl:max-w-[560px] truncate text-[12.5px] text-muted" title={r.nomes.join(", ")}>{r.nomes.join(", ")}</td>
              </tr>
            ))}</tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}
