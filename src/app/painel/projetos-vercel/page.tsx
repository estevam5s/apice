import type { Metadata } from "next";
import Link from "next/link";
import { GitBranch, Search } from "lucide-react";
import { q } from "@/lib/db";
import { fw, num } from "@/lib/format";
import { PageHeader, TableWrap, Empty, Badge, Tabs } from "@/components/painel/ui";
import { StateDot, LiveCode, Commit } from "@/components/painel/vc";
import { LogoImage } from "@/components/painel/logo-image";
import { logoUrl } from "@/lib/logo";

export const metadata: Metadata = { title: "Projetos na Vercel" };

const FILTERS = [["", "Todos"], ["sem_git", "Sem Git"], ["fora", "Fora do ar"], ["erro", "Produção com erro"], ["sem_hd", "Sem pasta no HD"]] as const;

export default async function VcProjects({ searchParams }: { searchParams: Promise<{ time?: string; q?: string; filtro?: string }> }) {
  const { time = "", q: term = "", filtro = "" } = await searchParams;
  const where = [
    "($1::text is null or v.scope_id = $1)",
    "($2::text = '' or v.name ilike '%' || $2 || '%' or v.git_repo ilike '%' || $2 || '%' or exists (select 1 from vc_project_domains d where d.project_id=v.id and d.name ilike '%' || $2 || '%'))",
    filtro === "sem_git" ? "v.git_repo is null" : filtro === "fora" ? "(v.live_status = 0 or v.live_status >= 400)" : filtro === "erro" ? "v.prod_state in ('ERROR','CANCELED')" : filtro === "sem_hd" ? "v.project_id is null" : "true",
  ].join(" and ");
  const rows = await q<any>(
    `select v.*, s.name scope_name, p.slug local_slug, p.name local_name, (p.logo is not null) has_logo,
            (select d.name from vc_project_domains d where d.project_id=v.id and d.redirect is null and d.git_branch is null
              order by (d.name like '%.vercel.app'), length(d.name) limit 1) domain,
            (select count(*)::int from vc_env e where e.project_id=v.id) envs
       from vc_projects v join vc_scopes s on s.id=v.scope_id left join projects p on p.id=v.project_id
      where ${where} order by v.prod_at desc nulls last`, [time || null, term.trim()]);
  const qs = (k: string) => `/painel/projetos-vercel?${new URLSearchParams({ ...(time ? { time } : {}), ...(term ? { q: term } : {}), ...(k ? { filtro: k } : {}) })}`;
  return (
    <>
      <PageHeader title="Projetos na Vercel" desc={`${num(rows.length)} projeto(s). Último deploy de produção, domínio principal e se o site responde.`}
        tabs={<Tabs active={FILTERS.find(([k]) => k === filtro)?.[1] ?? "Todos"} items={FILTERS.map(([k, l]) => ({ href: qs(k), label: l }))} />} />
      <form className="relative mb-4 max-w-[380px]">
        {time && <input type="hidden" name="time" value={time} />}{filtro && <input type="hidden" name="filtro" value={filtro} />}
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
        <input name="q" defaultValue={term} placeholder="Nome, repositório ou domínio" className="input !pl-9" />
      </form>
      {rows.length ? (
        <TableWrap>
          <table className="tbl min-w-[920px]">
            <thead><tr><th>Projeto</th><th>Produção</th><th>Último deploy</th><th>Status</th><th>Git</th><th className="num">Variáveis</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link href={`/painel/projetos-vercel/${r.id}`} className="flex items-center gap-2.5">
                      <LogoImage srcs={r.has_logo ? [logoUrl(r.local_slug)] : []} name={r.name} size={28} />
                      <span className="min-w-0"><span className="block truncate font-medium hover:underline">{r.name}</span>
                        <span className="block truncate text-[12px] text-muted">{r.domain ?? "sem domínio"} · {fw(r.framework)}</span></span>
                    </Link>
                  </td>
                  <td><StateDot state={r.prod_state} /></td>
                  <td className="max-w-[280px] 2xl:max-w-[560px]"><Commit msg={r.prod_commit} branch={r.prod_branch_used} at={r.prod_at} /></td>
                  <td><LiveCode code={r.live_status} /></td>
                  <td>{r.git_repo ? <span className="inline-flex items-center gap-1 text-[12.5px] text-slate"><GitBranch className="size-3.5" />{r.git_repo}</span> : <Badge>só CLI</Badge>}</td>
                  <td className="num">{r.envs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      ) : <Empty title="Nenhum projeto aqui">Leia um time pelo Mac ou cadastre um token em Times e logins.</Empty>}
    </>
  );
}
