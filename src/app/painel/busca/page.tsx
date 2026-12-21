import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { PageHeader, Card, Empty } from "@/components/painel/ui";

export const metadata: Metadata = { title: "Busca" };

export default async function Busca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: term = "" } = await searchParams;
  const t = term.trim();
  if (!t) return <PageHeader title="Busca" desc="Digite algo na barra de busca." />;
  const [times, projs, deps, doms, envs, local] = await Promise.all([
    q<any>("select id, name, slug from vc_scopes where name ilike '%'||$1||'%' or slug ilike '%'||$1||'%' or login_email ilike '%'||$1||'%' limit 10", [t]),
    q<any>("select v.id, v.name, s.name scope from vc_projects v join vc_scopes s on s.id=v.scope_id where v.name ilike '%'||$1||'%' or v.git_repo ilike '%'||$1||'%' or v.id = $1 limit 15", [t]),
    q<any>("select d.id, d.url, d.project_id, d.commit_msg from vc_deployments d where d.url ilike '%'||$1||'%' or d.id = $1 or d.commit_msg ilike '%'||$1||'%' or d.commit_sha ilike $1||'%' order by d.created_at desc limit 15", [t]),
    q<any>("select d.name, d.project_id, v.name pname from vc_project_domains d join vc_projects v on v.id=d.project_id where d.name ilike '%'||$1||'%' limit 15", [t]),
    q<any>("select e.key, count(*)::int n from vc_env e where e.key ilike '%'||$1||'%' group by 1 order by 2 desc limit 15", [t]),
    q<any>("select slug, name from projects where name ilike '%'||$1||'%' or slug ilike '%'||$1||'%' or local_path ilike '%'||$1||'%' limit 10", [t]),
  ]);
  const total = times.length + projs.length + deps.length + doms.length + envs.length + local.length;
  const section = (title: string, items: { href: string; label: string; sub?: string }[]) => items.length > 0 && (
    <Card title={title} pad={false}>
      <ul className="divide-y divide-line-2">{items.map((i, k) => (
        <li key={k}><Link href={i.href} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[14px] hover:bg-soft"><span className="min-w-0 truncate font-medium">{i.label}</span>{i.sub && <span className="truncate text-[12.5px] text-muted">{i.sub}</span>}</Link></li>
      ))}</ul>
    </Card>
  );
  return (
    <>
      <PageHeader title={`Resultados para "${t}"`} desc={`${total} resultado(s).`} />
      {!total ? <Empty title="Nada encontrado" /> : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 [&>*]:min-w-0">
          {section("Projetos na Vercel", projs.map((p) => ({ href: `/painel/projetos-vercel/${p.id}`, label: p.name, sub: p.scope })))}
          {section("Domínios", doms.map((d) => ({ href: `/painel/projetos-vercel/${d.project_id}?aba=dominios`, label: d.name, sub: d.pname })))}
          {section("Deploys", deps.map((d) => ({ href: d.project_id ? `/painel/projetos-vercel/${d.project_id}?aba=deploys` : "/painel/deploys", label: d.url, sub: d.commit_msg ?? "" })))}
          {section("Variáveis", envs.map((e) => ({ href: `/painel/variaveis?q=${encodeURIComponent(e.key)}`, label: e.key, sub: `${e.n} projeto(s)` })))}
          {section("Times", times.map((s) => ({ href: `/painel/times/${s.id}`, label: s.name, sub: s.slug })))}
          {section("Projetos do HD", local.map((p) => ({ href: `/painel/projetos/${p.slug}`, label: p.name })))}
        </div>
      )}
    </>
  );
}
