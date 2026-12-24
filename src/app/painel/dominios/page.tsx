import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { date, num } from "@/lib/format";
import { PageHeader, TableWrap, Empty, Badge, Card } from "@/components/painel/ui";
import { Ext, LiveCode } from "@/components/painel/vc";

export const metadata: Metadata = { title: "Domínios" };

export default async function Dominios({ searchParams }: { searchParams: Promise<{ time?: string; q?: string }> }) {
  const { time = "", q: term = "" } = await searchParams;
  const [own, projDoms] = await Promise.all([
    q<any>(`select d.*, s.name scope_name from vc_domains d join vc_scopes s on s.id=d.scope_id where ($1::text is null or d.scope_id=$1) and ($2 = '' or d.name ilike '%'||$2||'%') order by d.name`, [time || null, term]),
    q<any>(`select d.*, v.id pid, v.name pname, v.prod_deploy_id, v.live_status, s.name scope_name, a.deployment_id,
                   (select 1 from vc_domains x where x.name = d.name or d.name like '%.' || x.name limit 1) is not null own
              from vc_project_domains d join vc_projects v on v.id=d.project_id join vc_scopes s on s.id=v.scope_id
              left join vc_aliases a on a.alias=d.name and a.scope_id=v.scope_id
             where ($1::text is null or v.scope_id=$1) and ($2 = '' or d.name ilike '%'||$2||'%')
             order by (d.name like '%.vercel.app'), d.name`, [time || null, term]),
  ]);
  const custom = projDoms.filter((d) => !d.name.endsWith(".vercel.app"));
  const vapp = projDoms.filter((d) => d.name.endsWith(".vercel.app"));
  const Row = ({ d }: { d: any }) => {
    const behind = !d.redirect && !d.git_branch && d.deployment_id && d.prod_deploy_id && d.deployment_id !== d.prod_deploy_id;
    return (
      <tr>
        <td><Ext href={`https://${d.name}`}>{d.name}</Ext></td>
        <td><Link href={`/painel/projetos-vercel/${d.pid}`} className="hover:underline">{d.pname}</Link><span className="block text-[12px] text-muted">{d.scope_name}</span></td>
        <td className="text-[13px] text-slate">{d.redirect ? `redireciona para ${d.redirect}` : d.git_branch ? `ramo ${d.git_branch}` : "produção"}</td>
        <td>{d.verified === false ? <Badge tone="warn">não verificado</Badge> : behind ? <Badge tone="bad">deploy antigo</Badge> : <Badge tone="ok">ok</Badge>}</td>
        <td>{!d.redirect && !d.git_branch ? <LiveCode code={d.live_status} /> : null}</td>
      </tr>
    );
  };
  return (
    <>
      <PageHeader title="Domínios" desc={`${num(custom.length)} domínio(s) próprio(s) e ${num(vapp.length)} endereço(s) .vercel.app ligados a projetos.`} />
      <form className="mb-4 max-w-[380px]">{time && <input type="hidden" name="time" value={time} />}<input name="q" defaultValue={term} placeholder="Filtrar por domínio" className="input" /></form>
      {own.length > 0 && (
        <Card className="mb-5" title="Domínios dos times" pad={false}>
          <div className="overflow-x-auto"><table className="tbl min-w-[760px]">
            <thead><tr><th>Domínio</th><th>Time</th><th>DNS</th><th>Servidores de nome</th><th>Vence</th></tr></thead>
            <tbody>{own.map((d) => (
              <tr key={d.scope_id + d.name}>
                <td className="font-medium">{d.name}</td><td className="text-[13px]">{d.scope_name}</td>
                <td>{d.misconfigured ? <Badge tone="bad">mal configurado</Badge> : d.verified === false ? <Badge tone="warn">não verificado</Badge> : <Badge tone="ok">ok</Badge>}<span className="ml-2 text-[12px] text-muted">{d.configured_by ?? ""}</span></td>
                <td className="font-mono text-[12px] text-slate">{(d.nameservers ?? []).join(", ") || "-"}</td>
                <td className="text-[13px]">{d.expires_at ? date(d.expires_at) : "-"}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </Card>
      )}
      {custom.length + vapp.length ? (
        <TableWrap>
          <table className="tbl min-w-[820px]">
            <thead><tr><th>Domínio</th><th>Projeto</th><th>Uso</th><th>Situação</th><th>Responde</th></tr></thead>
            <tbody>{[...custom, ...vapp].map((d) => <Row key={d.pid + d.name} d={d} />)}</tbody>
          </table>
        </TableWrap>
      ) : <Empty title="Nenhum domínio" />}
    </>
  );
}
