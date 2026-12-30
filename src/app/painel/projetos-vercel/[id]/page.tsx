import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GitBranch, ArrowUpRight } from "lucide-react";
import { q, one } from "@/lib/db";
import { fw, date, ago, dur, TARGETS } from "@/lib/format";
import { PageHeader, Card, Tabs, TableWrap, Badge, Empty } from "@/components/painel/ui";
import { ActionForm } from "@/components/painel/client";
import { StateDot, LiveCode, Commit, Ext } from "@/components/painel/vc";
import { LogoImage } from "@/components/painel/logo-image";
import { logoUrl } from "@/lib/logo";
import { linkProjectAction } from "../../actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = await one<{ name: string }>("select name from vc_projects where id=$1", [id]);
  return { title: p?.name ?? "Projeto" };
}

const TABS = [["", "Resumo"], ["deploys", "Deploys"], ["dominios", "Domínios"], ["variaveis", "Variáveis"]] as const;

export default async function VcProject({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aba?: string }> }) {
  const { id } = await params;
  const { aba = "" } = await searchParams;
  const p = await one<any>(
    `select v.*, s.name scope_name, s.slug scope_slug, s.id sid, pr.id local_id, pr.slug local_slug, pr.name local_name, pr.local_path, (pr.logo is not null) has_logo
       from vc_projects v join vc_scopes s on s.id=v.scope_id left join projects pr on pr.id=v.project_id where v.id=$1`, [id]);
  if (!p) notFound();
  const [deps, doms, aliases, env, local, all] = await Promise.all([
    q<any>("select * from vc_deployments where project_id=$1 order by created_at desc limit 60", [id]),
    q<any>("select * from vc_project_domains where project_id=$1 order by redirect nulls first, (name like '%.vercel.app'), name", [id]),
    q<any>("select alias, deployment_id from vc_aliases where project_id=$1", [id]),
    q<any>("select * from vc_env where project_id=$1 order by key", [id]),
    p.local_id ? q<{ key: string; files: string[] }>("select key, array_agg(source_file) files from local_env where project_id=$1 group by key order by key", [p.local_id]) : Promise.resolve([]),
    q<{ id: number; name: string }>("select id, name from projects order by lower(name)"),
  ]);
  const aliasOf = new Map(aliases.map((a) => [a.alias, a.deployment_id]));
  const vcKeys = new Map<string, string[]>();
  for (const e of env) vcKeys.set(e.key, [...(vcKeys.get(e.key) ?? []), ...e.targets]);
  const onlyLocal = local.filter((l) => !vcKeys.has(l.key));
  const notProd = local.filter((l) => vcKeys.has(l.key) && !vcKeys.get(l.key)!.includes("production"));
  const main = doms.find((d) => !d.redirect && !d.git_branch && !d.name.endsWith(".vercel.app")) ?? doms.find((d) => !d.redirect && !d.git_branch);
  const dash = `https://vercel.com/${p.scope_slug}/${p.name}`;
  const base = `/painel/projetos-vercel/${id}`;
  const label = TABS.find(([k]) => k === aba)?.[1] ?? "Resumo";

  return (
    <>
      <PageHeader
        title={p.name}
        desc={<span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <LogoImage srcs={p.has_logo ? [logoUrl(p.local_slug)] : []} name={p.name} size={20} />
          <Link href={`/painel/times/${p.sid}`} className="hover:underline">{p.scope_name}</Link><span>·</span><span>{fw(p.framework)}</span>
          {p.node_version && <><span>·</span><span>Node {p.node_version}</span></>}
          {p.git_repo ? <><span>·</span><span className="inline-flex items-center gap-1"><GitBranch className="size-3.5" />{p.git_repo}</span></> : <Badge>sem Git: deploy só pelo CLI</Badge>}
        </span>}
        actions={<a href={dash} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">Abrir na Vercel <ArrowUpRight className="size-3.5" /></a>}
        tabs={<Tabs active={label} items={TABS.map(([k, l]) => ({ href: k ? `${base}?aba=${k}` : base, label: l, count: k === "deploys" ? deps.length : k === "dominios" ? doms.length : k === "variaveis" ? env.length : undefined }))} />}
      />

      {aba === "" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] [&>*]:min-w-0">
          <Card title="Produção">
            <div className="grid gap-5 sm:grid-cols-2">
              <div><p className="text-[12.5px] text-muted">Estado</p><div className="mt-1"><StateDot state={p.prod_state} /></div></div>
              <div><p className="text-[12.5px] text-muted">Site</p><div className="mt-1 flex flex-wrap items-center gap-2">{main ? <Ext href={`https://${main.name}`}>{main.name}</Ext> : <span className="text-faint">sem domínio</span>}<LiveCode code={p.live_status} /></div></div>
              <div className="sm:col-span-2"><p className="text-[12.5px] text-muted">Último deploy de produção</p><div className="mt-1"><Commit msg={p.prod_commit} branch={p.prod_branch_used} at={p.prod_at} /></div>
                {p.prod_url && <div className="mt-1.5"><Ext href={`https://${p.prod_url}`}>{p.prod_url}</Ext></div>}</div>
              <div><p className="text-[12.5px] text-muted">Criado</p><p className="mt-1 text-[14px]">{date(p.created_at_vc)}</p></div>
              <div><p className="text-[12.5px] text-muted">Ramo de produção</p><p className="mt-1 font-mono text-[13px]">{p.prod_branch ?? "-"}</p></div>
            </div>
          </Card>
          <Card title="Projeto no HD">
            {p.local_id ? (
              <p className="text-[14px]"><Link href={`/painel/projetos/${p.local_slug}`} className="font-medium hover:underline">{p.local_name}</Link>
                <span className="mt-1 block break-all font-mono text-[12px] text-muted">{p.local_path}</span></p>
            ) : <p className="text-[13.5px] text-slate">Nenhuma pasta do HD aponta para este projeto.</p>}
            <div className="mt-4 border-t border-line-2 pt-4">
              <ActionForm action={linkProjectAction} submit="Ligar">
                <input type="hidden" name="vercel_id" value={p.id} />
                <label className="label" htmlFor="project_id">Ligar a um projeto do HD</label>
                <select id="project_id" name="project_id" defaultValue={p.local_id ?? ""} className="input">
                  <option value="">Nenhum</option>
                  {all.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </ActionForm>
            </div>
          </Card>
          {(onlyLocal.length > 0 || notProd.length > 0) && (
            <Card title="Variáveis do HD que faltam na Vercel" className="lg:col-span-2">
              <p className="mb-3 text-[13.5px] text-slate">Comparação só pelo nome. O valor das variáveis nunca é lido da Vercel.</p>
              <div className="flex flex-wrap gap-1.5">
                {onlyLocal.map((l) => <span key={l.key} className="rounded bg-bad-bg px-1.5 py-0.5 font-mono text-[12px] text-bad" title={l.files.join("\n")}>{l.key}</span>)}
                {notProd.map((l) => <span key={l.key} className="rounded bg-warn-bg px-1.5 py-0.5 font-mono text-[12px] text-warn" title="existe, mas não na produção">{l.key}</span>)}
              </div>
              <p className="mt-3 text-[12.5px] text-muted"><span className="text-bad">Vermelho</span>: não existe na Vercel. <span className="text-warn">Laranja</span>: existe, mas não na produção.</p>
            </Card>
          )}
        </div>
      )}

      {aba === "deploys" && (deps.length ? (
        <TableWrap>
          <table className="tbl min-w-[860px]">
            <thead><tr><th>Deploy</th><th>Ambiente</th><th>Estado</th><th>Commit</th><th>Tempo</th><th>Por</th></tr></thead>
            <tbody>{deps.map((d) => (
              <tr key={d.id}>
                <td><Ext href={`https://${d.url}`}>{d.url}</Ext>{d.id === p.prod_deploy_id && <span className="ml-2"><Badge tone="info">atual</Badge></span>}</td>
                <td className="text-[13px]">{d.target === "production" ? "Produção" : "Prévia"}</td>
                <td><StateDot state={d.state} /></td>
                <td className="max-w-[300px] 2xl:max-w-[560px]"><Commit msg={d.commit_msg} branch={d.branch} at={d.created_at} /></td>
                <td className="whitespace-nowrap text-[13px] text-slate tabular">{dur(d.building_at ?? d.created_at, d.ready_at)}</td>
                <td className="text-[13px] text-slate">{d.creator ?? "-"}{d.source ? <span className="text-faint"> · {d.source}</span> : null}</td>
              </tr>
            ))}</tbody>
          </table>
        </TableWrap>
      ) : <Empty title="Nenhum deploy guardado" />)}

      {aba === "dominios" && (doms.length ? (
        <TableWrap>
          <table className="tbl min-w-[720px]">
            <thead><tr><th>Domínio</th><th>Tipo</th><th>Verificado</th><th>Aponta para</th></tr></thead>
            <tbody>{doms.map((d) => {
              const dep = aliasOf.get(d.name);
              const behind = !d.redirect && !d.git_branch && dep && p.prod_deploy_id && dep !== p.prod_deploy_id;
              return (
                <tr key={d.name}>
                  <td><Ext href={`https://${d.name}`}>{d.name}</Ext></td>
                  <td className="text-[13px] text-slate">{d.redirect ? `redireciona para ${d.redirect}` : d.git_branch ? `ramo ${d.git_branch}` : "produção"}</td>
                  <td>{d.verified === false ? <Badge tone="warn">não</Badge> : <Badge tone="ok">sim</Badge>}</td>
                  <td className="text-[13px]">{behind ? <Badge tone="bad">deploy antigo</Badge> : dep ? <span className="text-ok">produção atual</span> : <span className="text-faint">-</span>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </TableWrap>
      ) : <Empty title="Sem domínios" />)}

      {aba === "variaveis" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 [&>*]:min-w-0">
          <Card title={`Na Vercel (${env.length})`} pad={false}>
            {env.length ? (
              <div className="overflow-x-auto"><table className="tbl">
                <thead><tr><th>Nome</th><th>Ambientes</th><th>Tipo</th><th>Alterada</th></tr></thead>
                <tbody>{env.map((e) => (
                  <tr key={e.id}>
                    <td className="font-mono text-[12.5px]">{e.key}{e.git_branch && <span className="text-faint"> ({e.git_branch})</span>}</td>
                    <td className="text-[12.5px] text-slate">{e.targets.map((t: string) => TARGETS[t] ?? t).join(", ")}</td>
                    <td className="text-[12.5px] text-muted">{e.env_type}</td>
                    <td className="whitespace-nowrap text-[12.5px] text-muted">{ago(e.updated_at_vc)}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            ) : <div className="p-5"><Empty title="Nenhuma variável" /></div>}
          </Card>
          <Card title={`No HD (${local.length})`} pad={false}>
            {local.length ? (
              <div className="overflow-x-auto"><table className="tbl">
                <thead><tr><th>Nome</th><th>Na Vercel</th></tr></thead>
                <tbody>{local.map((l) => {
                  const t = vcKeys.get(l.key);
                  return (
                    <tr key={l.key}>
                      <td className="font-mono text-[12.5px]" title={l.files.join("\n")}>{l.key}</td>
                      <td>{!t ? <Badge tone="bad">falta</Badge> : t.includes("production") ? <Badge tone="ok">produção</Badge> : <Badge tone="warn">só {t.map((x) => TARGETS[x] ?? x).join(", ").toLowerCase()}</Badge>}</td>
                    </tr>
                  );
                })}</tbody>
              </table></div>
            ) : <div className="p-5"><Empty title="Sem .env no HD">{p.local_id ? "A pasta não tem arquivos .env." : "Ligue este projeto a uma pasta do HD."}</Empty></div>}
          </Card>
        </div>
      )}
    </>
  );
}
