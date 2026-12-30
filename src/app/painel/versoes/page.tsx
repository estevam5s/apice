import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { ago, date, fw, num } from "@/lib/format";
import { Badge, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento, Colunas, Partes, Tile } from "@/components/painel/bento";
import { Filtros } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Versões e idade" };
/** Fim do suporte de cada linha do Node.js, pelo calendário oficial (github.com/nodejs/release). */
const FIM: Record<number, string> = { 14: "2023-04-30", 16: "2023-09-11", 18: "2025-04-30", 20: "2026-04-30", 22: "2027-04-30", 24: "2028-04-30" };
type P = { id: string; name: string; escopo: string; framework: string | null; node_version: string | null; prod_at: string | null; git_repo: string | null };
const linhaNode = (v: string | null) => { const n = parseInt(v ?? ""); return Number.isFinite(n) ? n : null; };
const suporte = (v: string | null) => { const n = linhaNode(v), fim = n ? FIM[n] : undefined; if (!fim) return { tom: "muted", texto: n ? "Sem data conhecida" : "Não informado", velho: false } as const;
  const falta = (Date.parse(fim) - Date.now()) / 864e5; return falta < 0 ? { tom: "bad", texto: `Sem suporte desde ${date(`${fim}T12:00:00Z`)}`, velho: true } as const : falta < 180 ? { tom: "warn", texto: `Até ${date(`${fim}T12:00:00Z`)}`, velho: false } as const : { tom: "ok", texto: `Até ${date(`${fim}T12:00:00Z`)}`, velho: false } as const; };
const FAIXAS: [string, number][] = [["7 d", 7], ["30 d", 30], ["90 d", 90], ["180 d", 180], ["mais", Infinity]];
const idade = (d: string | null) => (d ? (Date.now() - +new Date(d)) / 864e5 : null);

export default async function Versoes({ searchParams }: { searchParams: Promise<{ time?: string; ver?: string }> }) {
  const { time = "", ver = "" } = await searchParams;
  const ps = await q<P>(`select v.id, v.name, s.name escopo, v.framework, v.node_version, v.prod_at, v.git_repo from vc_projects v join vc_scopes s on s.id=v.scope_id where ($1='' or v.scope_id=$1) order by v.prod_at asc nulls first`, [time]);
  const velhos = ps.filter((p) => suporte(p.node_version).velho), parados = ps.filter((p) => (idade(p.prod_at) ?? 0) > 90), nunca = ps.filter((p) => !p.prod_at);
  const nodes = [...Map.groupBy(ps, (p) => linhaNode(p.node_version))].sort((a, b) => (b[0] ?? 0) - (a[0] ?? 0));
  const lista = ver === "node" ? velhos : ver === "parados" ? parados : ver === "nunca" ? nunca : ps;
  let antes = 0; const faixas = FAIXAS.map(([nome, ate]) => { const valor = ps.filter((p) => { const i = idade(p.prod_at); return i !== null && i >= antes && i < ate; }).length; antes = ate; return { nome, valor }; });
  return (
    <>
      <PageHeader title="Versões e idade" desc="A versão do Node de cada projeto, até quando ela recebe correção e há quanto tempo a produção não muda." />
      {!ps.length ? <Empty title="Nenhum projeto lido">Leia os times para ver as versões.</Empty> : <>
        <Bento>
          <Tile titulo="Linhas do Node.js" className="sm:col-span-2">
            <ul className="space-y-3">{nodes.map(([v, l]) => { const s = suporte(l[0].node_version); return (
              <li key={String(v)} className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3"><span className="font-mono text-[14px] font-semibold">{v ? `${v}.x` : "sem"}</span>
                <span className="h-3 overflow-hidden rounded-full bg-line-2"><span className="bento-traco block h-full rounded-full" style={{ width: `${Math.max(3, (l.length / ps.length) * 100)}%`, background: s.velho ? "var(--color-bad)" : "var(--acento)" }} /></span>
                <span className="flex items-center gap-2 text-[12.5px] text-muted"><span className="font-mono">{num(l.length)}</span><Badge tone={s.tom}>{s.texto}</Badge></span></li>); })}</ul>
          </Tile>
          <Partes titulo="Frameworks" itens={[...Map.groupBy(ps, (p) => fw(p.framework))].map(([nome, l]) => ({ nome, valor: l.length }))} total={`${num(ps.length)} projetos`} />
          <Colunas titulo="Idade da produção" nota="projetos por tempo desde a última versão" itens={faixas} />
        </Bento>
        <div className="mb-3 mt-6"><Filtros base="/painel/versoes" params={{ time, ver }} chave="ver" opcoes={[["", `Todos (${ps.length})`], ["node", `Node sem suporte (${velhos.length})`], ["parados", `Parados há mais de 90 dias (${parados.length})`], ["nunca", `Sem produção (${nunca.length})`]]} /></div>
        {!lista.length ? <Empty title="Nenhum projeto nesta situação" /> : <TableWrap><table className="tbl min-w-[720px]"><thead><tr><th>Projeto</th><th>Framework</th><th>Node</th><th>Suporte</th><th>Última produção</th><th>Repositório</th></tr></thead>
          <tbody>{lista.map((p) => { const s = suporte(p.node_version); return <tr key={p.id}><td><Link href={`/painel/projetos-vercel/${p.id}`} className="font-medium hover:underline">{p.name}</Link><span className="block text-[12px] text-muted">{p.escopo}</span></td><td>{fw(p.framework)}</td><td className="font-mono text-[13px]">{p.node_version ?? "-"}</td><td><Badge tone={s.tom}>{s.texto}</Badge></td><td className="whitespace-nowrap">{p.prod_at ? <span title={date(p.prod_at, true)}>{ago(p.prod_at)}</span> : <span className="text-muted">nunca publicado</span>}</td><td className="font-mono text-[12.5px] text-slate">{p.git_repo ?? <span className="text-muted">sem Git</span>}</td></tr>; })}</tbody></table></TableWrap>}
      </>}
    </>
  );
}
