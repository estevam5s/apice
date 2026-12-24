import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { q, one } from "@/lib/db";
import { date, fw } from "@/lib/format";
import { logoUrl } from "@/lib/logo";
import { LogoImage } from "@/components/painel/logo-image";
import { PageHeader, Card, Badge, Empty } from "@/components/painel/ui";
import { ConfirmButton } from "@/components/painel/client";
import { ProjectForm } from "@/components/painel/project-form";
import { StateDot, LiveCode, Commit } from "@/components/painel/vc";
import { deleteProjectAction } from "../../actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await one<{ name: string }>("select name from projects where slug=$1", [slug]);
  return { title: p?.name ?? "Projeto" };
}

export default async function Projeto({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ editar?: string }> }) {
  const { slug } = await params;
  const { editar } = await searchParams;
  const p = await one<{ id: number; slug: string; name: string; description: string | null; site_url: string | null; repo_url: string | null; local_path: string | null; deploy: string | null; stack: string | null; status: string; notes: string | null; updated_at: string; has_logo: boolean }>(
    "select id, slug, name, description, site_url, repo_url, local_path, deploy, stack, status, notes, updated_at, logo is not null has_logo from projects where slug=$1", [slug]);
  if (!p) notFound();
  const [vcs, keys] = await Promise.all([
    q<any>("select v.*, s.name scope_name from vc_projects v join vc_scopes s on s.id=v.scope_id where v.project_id=$1", [p.id]),
    q<{ key: string; files: string[] }>("select key, array_agg(source_file) files from local_env where project_id=$1 group by key order by key", [p.id]),
  ]);
  return (
    <>
      <div className="mb-3 text-[13px] text-muted"><Link href="/painel/projetos" className="hover:text-ink">Projetos</Link> / {p.name}</div>
      <div className="mb-3"><LogoImage srcs={[p.has_logo ? logoUrl(p.slug) : null]} name={p.name} size={48} /></div>
      <PageHeader title={p.name}
        desc={<span className="flex flex-wrap items-center gap-x-3 gap-y-1"><Badge tone={p.status === "ativo" ? "ok" : "warn"}>{p.status}</Badge>{p.stack && <span>{p.stack}</span>}<span>atualizado {date(p.updated_at)}</span></span>}
        actions={<>
          {p.site_url && <a href={p.site_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm py-1.5">Site <ExternalLink className="size-3.5" /></a>}
          {p.repo_url && <a href={p.repo_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm py-1.5">Repositório <ExternalLink className="size-3.5" /></a>}
          <Link href={`/painel/projetos/${p.slug}${editar ? "" : "?editar=1"}`} className="btn btn-ghost btn-sm py-1.5">{editar ? "Fechar edição" : "Editar"}</Link>
        </>}
      />
      {editar && (
        <Card className="mb-5" title="Editar projeto" action={<ConfirmButton action={deleteProjectAction.bind(null, p.id)} label="Apagar projeto" />}>
          <ProjectForm p={p} />
        </Card>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Onde fica">
          <dl className="space-y-2.5 text-[13.5px]">
            {[["Pasta no HD", p.local_path], ["Deploy", p.deploy], ["Site", p.site_url], ["Repositório", p.repo_url]].map(([k, v]) => (
              <div key={k}><dt className="text-[12px] text-muted">{k}</dt><dd className="break-all font-mono text-[12.5px]">{v || "-"}</dd></div>
            ))}
          </dl>
          {p.description && <p className="mt-4 border-t border-line-2 pt-4 text-[13.5px] text-slate">{p.description}</p>}
          {p.notes && <p className="mt-3 whitespace-pre-wrap text-[13px] text-slate">{p.notes}</p>}
        </Card>
        <Card className="lg:col-span-2" title="Na Vercel" pad={false}>
          {vcs.length ? (
            <ul className="divide-y divide-line-2">{vcs.map((v) => (
              <li key={v.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <Link href={`/painel/projetos-vercel/${v.id}`} className="font-medium hover:underline">{v.name}</Link>
                  <span className="ml-2 text-[12.5px] text-muted">{v.scope_name} · {fw(v.framework)}{v.git_repo ? ` · ${v.git_repo}` : " · só CLI"}</span>
                  <div className="mt-2"><Commit msg={v.prod_commit} branch={v.prod_branch_used} at={v.prod_at} /></div>
                </div>
                <div className="flex items-center gap-4"><StateDot state={v.prod_state} /><LiveCode code={v.live_status} /></div>
              </li>
            ))}</ul>
          ) : <div className="p-5"><Empty title="Fora da Vercel">Nenhum projeto da Vercel aponta para esta pasta. Ligue pela tela do projeto na Vercel.</Empty></div>}
        </Card>
      </div>

      <Card className="mt-5" title={`Variáveis nos .env do HD (${keys.length})`}>
        <p className="mb-3 text-[13px] text-slate">Só os nomes, para comparar com a Vercel. Os valores ficam no HD.</p>
        {keys.length ? <div className="flex flex-wrap gap-1.5">{keys.map((k) => <span key={k.key} title={k.files.join("\n")} className="rounded bg-line-2 px-1.5 py-0.5 font-mono text-[12px] text-ink-2">{k.key}</span>)}</div> : <p className="text-[13px] text-muted">Nenhum .env nesta pasta.</p>}
      </Card>
    </>
  );
}
