import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { ago, num } from "@/lib/format";
import { PageHeader, Card, Badge, Empty, AccountDot } from "@/components/painel/ui";
import { ActionForm } from "@/components/painel/client";
import { addTokenAction } from "../actions";

export const metadata: Metadata = { title: "Times e logins" };

export default async function Times() {
  const rows = await q<any>(
    `select s.*, coalesce(l.label, 'Outro login') login_label, l.email,
            (select count(*)::int from vc_projects v where v.scope_id=s.id) projetos,
            (select count(*)::int from vc_project_domains d join vc_projects v on v.id=d.project_id where v.scope_id=s.id and d.name not like '%.vercel.app') dominios
       from vc_scopes s left join vc_logins l on l.email=s.login_email order by l.email nulls last, lower(s.name)`);
  const groups = new Map<string, any[]>();
  for (const r of rows) groups.set(r.login_label, [...(groups.get(r.login_label) ?? []), r]);
  return (
    <>
      <PageHeader title="Times e logins" desc={`${num(rows.length)} time(s) da Vercel, agrupados pelo login que os enxerga.`} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px] [&>*]:min-w-0">
        <div className="space-y-5">
          {rows.length ? [...groups].map(([login, list]) => (
            <Card key={login} title={<span>{login} <span className="ml-1 font-normal text-muted">{list[0].email}</span></span>} pad={false}>
              <ul className="divide-y divide-line-2">
                {list.map((s) => (
                  <li key={s.id}>
                    <Link href={`/painel/times/${s.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-soft">
                      <AccountDot name={s.name} />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium">{s.name}</span>
                        <span className="block font-mono text-[12px] text-muted">{s.slug}</span></span>
                      <span className="text-[13px] text-slate">{s.projetos} projetos · {s.dominios} domínios</span>
                      {s.token_enc ? <Badge tone="ok">token {s.token_mask}</Badge> : <Badge>leitura pelo Mac</Badge>}
                      <span className="w-[110px] text-right text-[12.5px] text-muted">{ago(s.last_sync_at ?? s.captured_at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )) : <Empty title="Nenhum time ainda">Cadastre um token ao lado ou leia pelo Mac.</Empty>}
        </div>
        <div className="space-y-5">
          <Card title="Cadastrar token de leitura">
            <ActionForm action={addTokenAction} submit="Validar e cadastrar" reset>
              <p className="text-[13.5px] text-slate">Na Vercel: Account Settings, Tokens, Create. Dê um nome como "Ápice leitura" e escolha o escopo do time. O token entra cifrado e o Ápice só faz consultas com ele, a cada 6 horas.</p>
              <div><label className="label" htmlFor="token">Token</label><input id="token" name="token" type="password" autoComplete="off" className="input font-mono" required /></div>
            </ActionForm>
          </Card>
          <Card title="Sem token?">
            <p className="text-[13.5px] text-slate">Um time também entra pela leitura no Mac, com o login do Vercel CLI. Nada é guardado do login do CLI.</p>
            <Link href="/painel/importar" className="mt-3 inline-flex text-[13px] font-medium text-brand hover:underline">Como ler pelo Mac</Link>
          </Card>
        </div>
      </div>
    </>
  );
}
