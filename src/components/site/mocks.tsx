import { GitBranch } from "lucide-react";

/** Telas de exemplo do painel, em escuro. Dados ilustrativos, sem nomes reais. */
const dot = (c: string) => <span className="size-2 shrink-0 rounded-full" style={{ background: c }} />;

export function ProjectsMock() {
  const rows = [
    ["agenda-app", "Pronto", "#1a9a4f", "ajusta horário do lembrete", "main", "há 12 min", "200"],
    ["loja-site", "Montando", "#f5a524", "novo banner da home", "main", "agora", "200"],
    ["painel-financeiro", "Erro", "#e5484d", "atualiza dependências", "main", "há 2 h", "200"],
    ["blog", "Pronto", "#1a9a4f", "deploy pelo CLI, sem commit", "", "há 3 dias", "404"],
    ["api-relatorios", "Pronto", "#1a9a4f", "corrige filtro por data", "main", "há 5 dias", "200"],
  ];
  return (
    <div className="panel-d overflow-hidden text-left">
      <div className="flex items-center gap-2 border-b border-[#1f1f1f] px-4 py-3 text-[13px] text-[#a1a1a1]">
        <span className="font-medium text-[#ededed]">Projetos na Vercel</span><span>·</span><span>todos os times</span>
        <span className="ml-auto hidden rounded-md border border-[#2e2e2e] px-2 py-0.5 text-[12px] sm:inline">Fora do ar 1</span>
      </div>
      <ul className="divide-y divide-[#1a1a1a]">
        {rows.map(([n, s, c, m, b, t, code]) => (
          <li key={n} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[150px_100px_minmax(0,1fr)_60px]">
            <span className="truncate text-[13.5px] font-medium text-[#ededed]">{n}</span>
            <span className="flex items-center gap-1.5 text-[12.5px] text-[#a1a1a1]">{dot(c)}{s}</span>
            <span className="hidden min-w-0 sm:block">
              <span className="block truncate text-[12.5px] text-[#d4d4d4]">{m}</span>
              <span className="flex items-center gap-1 text-[11.5px] text-[#6b6b6b]">{b && <><GitBranch className="size-3" />{b} · </>}{t}</span>
            </span>
            <span className={`hidden text-right font-mono text-[12px] sm:block ${code === "200" ? "text-[#1a9a4f]" : "text-[#e5484d]"}`}>{code}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DomainsMock() {
  const rows = [
    ["app.exemplo.com.br", "produção atual", true],
    ["www.exemplo.com.br", "deploy antigo", false],
    ["exemplo.vercel.app", "produção atual", true],
  ] as const;
  return (
    <div className="panel-d overflow-hidden text-left">
      <div className="border-b border-[#1f1f1f] px-4 py-3 text-[13px] font-medium text-[#ededed]">Domínios de exemplo-app</div>
      {rows.map(([d, s, ok]) => (
        <div key={d} className="flex items-center justify-between gap-3 border-b border-[#1a1a1a] px-4 py-3 last:border-0">
          <span className="truncate font-mono text-[12.5px] text-[#d4d4d4]">{d}</span>
          <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11.5px] font-medium ${ok ? "bg-[#0f2a1a] text-[#3fbf6f]" : "bg-[#3a1214] text-[#ff6166]"}`}>{s}</span>
        </div>
      ))}
      <div className="border-t border-[#1f1f1f] bg-[#050505] px-4 py-3 font-mono text-[11.5px] text-[#8f8f8f]">
        <span className="text-[#6b6b6b]">$</span> vercel alias set &lt;deploy-de-produção&gt; www.exemplo.com.br
      </div>
    </div>
  );
}

export function EnvMock() {
  const rows = [["NEXT_PUBLIC_SUPABASE_URL", "produção", "ok"], ["SUPABASE_SERVICE_ROLE_KEY", "produção", "ok"], ["STRIPE_WEBHOOK_SECRET", "só prévia", "warn"], ["TURNSTILE_SECRET_KEY", "falta", "bad"]] as const;
  const tone = { ok: "text-[#3fbf6f]", warn: "text-[#f5a524]", bad: "text-[#ff6166]" };
  return (
    <div className="panel-d overflow-hidden text-left">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] border-b border-[#1f1f1f] px-4 py-3 text-[12px] text-[#8f8f8f]"><span>No .env do HD</span><span>Na Vercel</span></div>
      {rows.map(([k, v, t]) => (
        <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-[#1a1a1a] px-4 py-3 last:border-0">
          <span className="truncate font-mono text-[12.5px] text-[#d4d4d4]">{k}</span><span className={`text-[12.5px] ${tone[t]}`}>{v}</span>
        </div>
      ))}
      <p className="border-t border-[#1f1f1f] px-4 py-3 text-[12px] text-[#6b6b6b]">Comparação só pelo nome. Nenhum valor sai da Vercel.</p>
    </div>
  );
}
