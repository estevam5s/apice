import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { date, ago } from "@/lib/format";
import { PageHeader, Badge, TableWrap, Card } from "@/components/painel/ui";
import { SyncButton } from "@/components/painel/client";
import { syncRunning } from "@/lib/sync";

export const metadata: Metadata = { title: "Leituras" };
export const dynamic = "force-dynamic";

export default async function Sync() {
  const runs = await q<{ id: number; scope_id: string; display_name: string | null; trigger: string; started_at: string; finished_at: string | null; status: string; counts: Record<string, number>; error: string | null }>(
    `select r.*, s.name display_name from sync_runs r left join vc_scopes s on s.id=r.scope_id order by r.started_at desc limit 150`);
  const running = syncRunning() || runs.some((r) => r.status === "rodando");
  const hours = Number(process.env.SYNC_INTERVAL_HOURS ?? 6);
  return (
    <>
      <PageHeader title="Leituras" desc={`Os times com token são lidos pela API a cada ${hours} horas, um de cada vez, só com consultas. Os outros vêm da leitura feita no Mac.`} actions={<SyncButton />} />
      {running && <Card className="mb-5"><p className="flex items-center gap-2 text-[14px]"><span className="pulse-dot size-2 rounded-full bg-brand" /> Há uma leitura em andamento. Recarregue a página para acompanhar.</p></Card>}
      {!runs.length && <p className="mb-4 text-[13.5px] text-muted">Nenhuma leitura ainda.</p>}
      <TableWrap>
        <table className="tbl">
          <thead><tr><th>Time</th><th>Situação</th><th>O que veio</th><th>Origem</th><th>Início</th><th>Duração</th></tr></thead>
          <tbody>{runs.map((r) => (
            <tr key={r.id}>
              <td><Link href={`/painel/times/${r.scope_id}`} className="font-medium hover:underline">{r.display_name ?? r.scope_id}</Link></td>
              <td><Badge tone={r.status === "ok" ? "ok" : r.status === "parcial" ? "warn" : r.status === "rodando" ? "info" : "bad"}>{r.status}</Badge>
                {r.error && <span className="block max-w-[320px] truncate text-[11.5px] text-bad" title={r.error}>{r.error}</span>}</td>
              <td className="text-[12.5px] text-slate">{Object.entries(r.counts ?? {}).map(([k, v]) => `${v} ${k}`).join(", ") || "-"}</td>
              <td className="text-slate">{r.trigger}</td>
              <td className="whitespace-nowrap text-slate" title={date(r.started_at, true)}>{ago(r.started_at)}</td>
              <td className="tabular text-slate">{r.finished_at ? `${((new Date(r.finished_at).getTime() - new Date(r.started_at).getTime()) / 1000).toFixed(1)} s` : "…"}</td>
            </tr>
          ))}</tbody>
        </table>
      </TableWrap>
    </>
  );
}
