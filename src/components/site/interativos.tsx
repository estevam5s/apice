"use client";
import { useMemo, useState } from "react";
import { Check, Copy, Search } from "lucide-react";
import type { Verificacao, Nivel } from "@/lib/site";

const COR: Record<Nivel, string> = { grave: "#ff6166", aviso: "#f5a524", nota: "#8f8f8f" };
export const Selo = ({ n }: { n: Nivel }) => <span className="inline-flex items-center gap-2 text-[13px] font-medium" style={{ color: n === "nota" ? "#a1a1a1" : COR[n] }}><span className="size-2 rounded-full" style={{ background: COR[n] }} />{{ grave: "Grave", aviso: "Aviso", nota: "Nota" }[n]}</span>;

export function Comando({ texto }: { texto: string }) {
  const [ok, setOk] = useState(false);
  const copiar = async () => { try { await navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 1600); } catch { /* sem permissão: o texto continua selecionável */ } };
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg border border-[#1f1f1f] bg-[#050505] pl-4">
      <pre className="min-w-0 flex-1 overflow-x-auto py-3 font-mono text-[13px] text-[#ededed] [scrollbar-width:none]"><span className="select-none text-[#6b6b6b]">$ </span>{texto}</pre>
      <button type="button" onClick={copiar} className="grid size-11 shrink-0 place-items-center text-[#8f8f8f] transition hover:text-white" aria-label={ok ? "Copiado" : "Copiar comando"}>{ok ? <Check className="size-4 text-[#3fbf6f]" /> : <Copy className="size-4" />}</button>
    </div>
  );
}

/** Um projeto de mentira com as mesmas regras do painel: ligue um problema e veja a pendência que ele gera. */
const CHAVES: { id: string; nome: string; regra: string }[] = [
  { id: "a", nome: "O build de produção falhou", regra: "producao-erro" },
  { id: "b", nome: "O www ainda abre a versão antiga", regra: "alias-atrasado" },
  { id: "c", nome: "A chave da Stripe ficou só no .env", regra: "variavel" },
  { id: "d", nome: "A página inicial responde 500", regra: "site-fora" },
  { id: "e", nome: "O repositório não está ligado", regra: "sem-git" },
];
export function Simulador({ regras }: { regras: Verificacao[] }) {
  const [on, setOn] = useState<string[]>(["b"]);
  const peso = { grave: 0, aviso: 1, nota: 2 };
  const achados = CHAVES.filter((c) => on.includes(c.id)).map((c) => regras.find((r) => r.id === c.regra)!).sort((x, y) => peso[x.nivel] - peso[y.nivel]);
  const pior = achados[0]?.nivel;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
      <fieldset className="panel-d p-2">
        <legend className="sr-only">O que aconteceu com o projeto</legend>
        {CHAVES.map((c) => { const v = on.includes(c.id); return (
          <label key={c.id} className="flex cursor-pointer items-center justify-between gap-4 rounded-lg px-4 py-3.5 text-[15.5px] text-[#ededed] transition hover:bg-[#141414] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#3291ff]">
            {c.nome}
            <input type="checkbox" role="switch" checked={v} onChange={() => setOn(v ? on.filter((x) => x !== c.id) : [...on, c.id])} className="sr-only" />
            <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${v ? "bg-[#ededed]" : "bg-[#2e2e2e]"}`}><span className={`absolute top-1 size-4 rounded-full transition-all ${v ? "left-5 bg-black" : "left-1 bg-[#8f8f8f]"}`} /></span>
          </label>); })}
      </fieldset>
      <div className="panel-d flex min-h-[340px] flex-col overflow-hidden" aria-live="polite">
        <p className="flex items-center gap-2.5 border-b border-[#1f1f1f] px-5 py-3.5 text-[14px] text-[#a1a1a1]"><span className="size-2 rounded-full transition-colors" style={{ background: pior ? COR[pior] : "#1a9a4f" }} /><span className="font-medium text-[#ededed]">exemplo-app</span><span className="ml-auto">{achados.length ? `${achados.length} ${achados.length === 1 ? "pendência" : "pendências"}` : "nada pendente"}</span></p>
        {achados.length ? <ul className="divide-y divide-[#1a1a1a]">{achados.map((r) => (
          <li key={r.id} className="reveal px-5 py-4 [animation-duration:.4s]"><div className="flex items-baseline justify-between gap-4"><h3 className="text-[16px] font-medium text-[#ededed]">{r.nome}</h3><Selo n={r.nivel} /></div><p className="mt-1 text-[14.5px] leading-6 text-[#a1a1a1]">{r.fazer}</p>{r.comando && <code className="mt-1.5 block break-words font-mono text-[12.5px] text-[#8f8f8f]">{r.comando}</code>}</li>))}</ul>
          : <p className="m-auto max-w-[260px] px-5 text-center text-[16px] leading-6 text-[#8f8f8f]">Tudo certo na última leitura. Ligue um problema ao lado.</p>}
      </div>
    </div>
  );
}

export function ListaVerificacoes({ itens }: { itens: Verificacao[] }) {
  const [n, setN] = useState<"" | Nivel>(""); const [q, setQ] = useState("");
  const limpo = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const vis = itens.filter((r) => (!n || r.nivel === n) && (!q || limpo(`${r.nome} ${r.quando} ${r.fazer} ${r.comando ?? ""}`).includes(limpo(q))));
  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        {([["", "Todas"], ["grave", "Graves"], ["aviso", "Avisos"], ["nota", "Notas"]] as const).map(([v, l]) => <button key={l} type="button" aria-pressed={n === v} onClick={() => setN(v)} className={`pill pill-sm ${n === v ? "pill-w" : "pill-d"}`}>{l}</button>)}
        <label className="relative w-full sm:ml-auto sm:w-[280px]"><span className="sr-only">Buscar verificação</span><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8f8f8f]" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="h-10 w-full rounded-md border border-[#2e2e2e] bg-[#0a0a0a] pl-9 pr-3 text-[15px] text-[#ededed] outline-none placeholder:text-[#8f8f8f] focus:border-[#8f8f8f]" /></label>
      </div>
      <ul className="mt-8 border-t border-[#1a1a1a]">{vis.map((r) => (
        <li key={r.id} id={r.id} className="grid scroll-mt-24 gap-x-10 gap-y-4 border-b border-[#1a1a1a] py-9 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div><h2 className="text-[23px] font-medium leading-tight tracking-[-0.02em] text-[#ededed]">{r.nome}</h2><p className="mt-2.5"><Selo n={r.nivel} /></p></div>
          <div className="min-w-0 space-y-3 text-[16px] leading-7 text-[#a1a1a1]"><p className="text-[#ededed]">{r.quando}</p><p>{r.porque} {r.fazer}</p>{r.comando && <Comando texto={r.comando} />}</div>
        </li>))}</ul>
      {!vis.length && <p className="py-14 text-center text-[16px] text-[#8f8f8f]">Nenhuma verificação com esse texto.</p>}
    </>
  );
}

/** Monta o comando da Vercel no navegador. Nada do que é digitado sai da página. */
type Campo = { id: string; nome: string; dica: string };
const TAREFAS: { id: string; nome: string; campos: Campo[]; montar: (v: Record<string, string>) => string[]; nota: string }[] = [
  { id: "alias", nome: "Apontar um domínio para a produção atual", campos: [{ id: "deploy", nome: "Endereço do deploy de produção", dica: "exemplo-app-abc123.vercel.app" }, { id: "dominio", nome: "Domínio", dica: "www.exemplo.com.br" }], montar: (v) => [`vercel alias set ${v.deploy} ${v.dominio}`], nota: "Vale na hora. O deploy precisa ser do mesmo time em que o domínio está." },
  { id: "teste", nome: "Publicar sem trocar o domínio, testar e só então promover", campos: [{ id: "deploy", nome: "Endereço que a Vercel devolver", dica: "exemplo-app-abc123.vercel.app" }], montar: (v) => ["vercel deploy --prod --skip-domain", `vercel curl / --deployment ${v.deploy}`, `vercel promote ${v.deploy}`], nota: "A versão nova é montada com as variáveis de produção, mas o endereço do cliente só muda no último comando." },
  { id: "env", nome: "Criar uma variável em produção", campos: [{ id: "nome", nome: "Nome da variável", dica: "STRIPE_WEBHOOK_SECRET" }], montar: (v) => [`vercel env add ${v.nome} production`, "vercel --prod"], nota: "O CLI pede o valor depois, sem mostrar. A variável só vale no próximo deploy." },
  { id: "volta", nome: "Voltar para a versão anterior", campos: [{ id: "deploy", nome: "Deploy que funcionava", dica: "exemplo-app-abc123.vercel.app" }], montar: (v) => [`vercel rollback ${v.deploy}`, "vercel rollback status"], nota: "Depois de voltar, os próximos deploys não assumem o domínio sozinhos: use vercel promote." },
  { id: "logs", nome: "Ver por que o build falhou", campos: [{ id: "deploy", nome: "Endereço do deploy", dica: "exemplo-app-abc123.vercel.app" }], montar: (v) => [`vercel inspect ${v.deploy} --logs`], nota: "Mostra a saída completa do build no terminal." },
];
export function Comandos() {
  const [qual, setQual] = useState(TAREFAS[0].id); const [time, setTime] = useState(""); const [v, setV] = useState<Record<string, string>>({});
  const t = TAREFAS.find((x) => x.id === qual)!;
  const linhas = useMemo(() => { const seguro = (s: string) => s.trim().replace(/^https?:\/\//, "").replace(/[^A-Za-z0-9._\-/]/g, ""); return t.montar(Object.fromEntries(t.campos.map((c) => [c.id, seguro(v[c.id] ?? "") || c.dica]))).map((l) => (seguro(time) ? `${l} --scope ${seguro(time)}` : l)); }, [t, v, time]);
  const campo = "mt-2 h-12 w-full rounded-lg border border-[#2e2e2e] bg-[#0a0a0a] px-4 font-mono text-[14px] text-[#ededed] outline-none placeholder:text-[#6b6b6b] focus:border-[#8f8f8f]";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
      <div role="radiogroup" aria-label="O que você quer fazer" className="panel-d h-fit min-w-0 p-2">{TAREFAS.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x.id === qual} onClick={() => setQual(x.id)} className={`block w-full rounded-lg px-4 py-3.5 text-left text-[15.5px] leading-snug transition ${x.id === qual ? "bg-[#1f1f1f] text-white" : "text-[#a1a1a1] hover:text-[#ededed]"}`}>{x.nome}</button>)}</div>
      <div className="panel-d min-w-0 p-5 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {t.campos.map((c) => <label key={c.id} className="min-w-0 text-[14px] text-[#a1a1a1]">{c.nome}<input value={v[c.id] ?? ""} onChange={(e) => setV({ ...v, [c.id]: e.target.value })} placeholder={c.dica} spellCheck={false} autoCapitalize="none" autoComplete="off" className={campo} /></label>)}
          <label className="text-[14px] text-[#a1a1a1]">Time (opcional)<input value={time} onChange={(e) => setTime(e.target.value)} placeholder="meu-time" spellCheck={false} autoCapitalize="none" autoComplete="off" className={campo} /></label>
        </div>
        <div className="mt-6 space-y-2.5">{linhas.map((l) => <Comando key={l} texto={l} />)}</div>
        <p className="mt-5 text-[15px] leading-6 text-[#a1a1a1]">{t.nota}</p>
      </div>
    </div>
  );
}
