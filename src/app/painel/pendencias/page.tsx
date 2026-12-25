import type { Metadata } from "next";
import { issues } from "@/lib/checks";
import { Card, PageHeader } from "@/components/painel/ui";
import { Filtros, ListaPendencias, Pesquisa } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Pendências" };
const TIPO: Record<string, string> = {
  deploy_falhou: "Produção com erro", sem_producao: "Sem deploy de produção", raiz_404: "Página inicial 404", site_fora: "Site fora do ar", sem_git: "Sem Git ligado", sem_pasta: "Sem pasta no HD",
  alias_atrasado: "Endereço preso em deploy antigo", env_faltando: "Variáveis faltando", dominio_dns: "DNS errado", dominio_verificar: "Domínio sem verificação", dominio_vence: "Domínio vencendo", leitura_velha: "Leitura antiga", token_erro: "Token com erro",
};

export default async function Pendencias({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = await searchParams; const p = { time: s.time ?? "", nivel: s.nivel ?? "", tipo: s.tipo ?? "", q: s.q ?? "" };
  const todas = (await issues()).filter((i) => !p.time || !i.scope_id || i.scope_id === p.time);
  const base = todas.filter((i) => (!p.nivel || i.level === p.nivel) && (!p.q || `${i.title} ${i.detail}`.toLowerCase().includes(p.q.toLowerCase())));
  const vis = base.filter((i) => !p.tipo || i.kind === p.tipo);
  const n = (l: string) => todas.filter((i) => i.level === l).length;
  const grupos = [...new Set(vis.map((i) => i.kind))];
  return (
    <>
      <PageHeader title="Pendências" desc={`${todas.length} no total: ${n("bad")} graves, ${n("warn")} avisos e ${n("info")} notas. Cada linha abre o lugar de resolver.`} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Filtros base="/painel/pendencias" params={{ ...p, tipo: "" }} chave="nivel" opcoes={[["", "Tudo"], ["bad", "Graves"], ["warn", "Avisos"], ["info", "Notas"]]} />
        <Pesquisa params={p} valor={p.q} dica="Filtrar por texto" />
      </div>
      <div className="mb-5"><Filtros base="/painel/pendencias" params={p} chave="tipo" opcoes={[["", "Todos os tipos"], ...[...new Set(base.map((i) => i.kind))].map((k): [string, string] => [k, `${TIPO[k] ?? k} ${base.filter((i) => i.kind === k).length}`])]} /></div>
      {grupos.length ? <div className="gap-3 xl:columns-2">{grupos.map((k) => { const l = vis.filter((i) => i.kind === k); return <Card key={k} title={`${TIPO[k] ?? k}, ${l.length}`} className="mb-3 break-inside-avoid"><div className="rolagem max-h-[460px] overflow-y-auto"><ListaPendencias itens={l} /></div></Card>; })}</div> : <ListaPendencias itens={[]} vazio="Nenhuma pendência com esse filtro." />}
    </>
  );
}
