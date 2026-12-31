import { Acesso } from "@/components/site/acesso";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ApiceSymbol } from "@/components/brand";
import { Simulador } from "@/components/site/interativos";
import { Perguntas } from "@/components/site/perguntas";
import { PERGUNTAS, RECURSOS, VERIFICACOES } from "@/lib/site";
import { ProjectsMock, DomainsMock, EnvMock } from "@/components/site/mocks";

function Split({ title, quote, rest, features, children, flip = false, id }: {
  title: string; quote: string; rest: string; features: string[]; children: React.ReactNode; flip?: boolean; id?: string;
}) {
  return (
    <section id={id} className="mx-auto mt-40 max-w-[1200px] px-5 md:mt-52 lg:px-6">
      <h2 className={`max-w-[820px] text-[38px] font-medium leading-[1.06] tracking-[-0.04em] text-[#ededed] sm:text-[52px] ${flip ? "lg:ml-auto lg:max-w-[700px]" : ""}`}>{title}</h2>
      <div className={`mt-12 grid items-center gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] [&>*]:min-w-0 ${flip ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]" : ""}`}>
        <div className={flip ? "lg:order-2" : ""}>{children}</div>
        <div className={flip ? "lg:order-1" : ""}>
          <p className="text-[22px] leading-[1.35] tracking-[-0.01em] text-[#ededed] sm:text-[26px]">{quote} <span className="text-[#8f8f8f]">{rest}</span></p>
          <p className="mt-9 text-[14.5px] text-[#8f8f8f]">Recursos</p>
          <ul className="mt-2 space-y-2 text-[15px] text-[#ededed]">{features.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}

const CHECKS = [
  { t: "Site fora do ar", d: "A página inicial do domínio principal de cada projeto é aberta depois de cada leitura. 404, 500 ou silêncio viram pendência grave.", big: true, blue: true },
  { t: "Alias atrasado", d: "Domínio que ainda serve um deploy antigo, aquele que não seguiu o --prod." },
  { t: "Projeto sem Git", d: "Push no GitHub não publica. O painel mostra quais só sobem pelo CLI." },
  { t: "Variável faltando", d: "Nome que existe no .env do HD e não existe na produção da Vercel." },
  { t: "Produção com erro", d: "Último deploy de produção como ERROR ou CANCELED, com o commit e o tempo de build." },
];

export default function Home() {
  return (
    <div className="vsite overflow-x-clip">
      <section className="relative mx-auto flex min-h-[min(calc(100svh-64px),980px)] max-w-[1200px] flex-col justify-center px-5 py-20 lg:px-6">
        <div className="pointer-events-none absolute left-1/2 top-[46%] size-[620px] -translate-x-1/2 -translate-y-1/2 sm:size-[760px]" aria-hidden>
          <div className="glow size-full" />
          <ApiceSymbol className="absolute left-1/2 top-1/2 size-[150px] -translate-x-1/2 -translate-y-1/2 text-black sm:size-[200px]" />
        </div>
        <div className="relative grid items-center gap-12 lg:grid-cols-[1fr_auto]">
          <div className="reveal">
            <h1 className="max-w-[560px] text-[52px] font-normal leading-[1.02] tracking-[-0.05em] text-[#ededed] sm:text-[72px]">Todos os times da Vercel</h1>
            <div className="mt-9 flex flex-wrap gap-3">
              <Acesso longo className="pill pill-w" />
              <Link href="/produto" className="pill pill-d">Ver o produto</Link>
            </div>
          </div>
          <ul className="reveal space-y-3 text-[16.5px] text-[#ededed] [animation-delay:.12s] lg:text-right">
            <li>Para dezenas de projetos</li><li>Em vários times e logins</li><li>Lido sem escrever nada</li>
          </ul>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] border-y border-[#1a1a1a] px-5 lg:px-6">
        <ul className="flex flex-wrap justify-between gap-x-8 gap-y-3 py-7 font-mono text-[13px] uppercase tracking-[0.12em] text-[#6b6b6b]">
          {["Projetos", "Deploys", "Domínios", "Aliases", "Variáveis", "Times"].map((x) => <li key={x}>{x}</li>)}
        </ul>
      </div>

      <Split id="projetos" title="Veja a produção de cada projeto de uma vez"
        quote="Um só lugar para o último deploy," rest="o domínio que responde e o commit que está no ar, em todos os times."
        features={["Estado do deploy de produção", "Código HTTP do site", "Commit, ramo e tempo de build", "Framework e versão do Node"]}>
        <ProjectsMock />
      </Split>

      <Split flip title="Ache o domínio que ficou no deploy antigo"
        quote="Domínio secundário nem sempre acompanha o --prod." rest="O Ápice compara cada alias com a produção atual e mostra o comando para corrigir."
        features={["Domínios por projeto", "Aliases e redirecionamentos", "DNS e verificação", "Vencimento de domínio"]}>
        <DomainsMock />
      </Split>

      <Split title="Compare o .env do HD com a Vercel"
        quote="A variável que funciona no seu Mac" rest="e falta em produção aparece antes do primeiro erro do cliente."
        features={["Nomes por ambiente", "Faltando em produção", "Só em prévia", "Sem ler nenhum valor"]}>
        <EnvMock />
      </Split>

      <section id="verificacoes" className="mx-auto mt-40 max-w-[1200px] px-5 md:mt-52 lg:px-6">
        <h2 className="text-[38px] font-medium tracking-[-0.04em] text-[#ededed] sm:text-[52px]">O que o painel vigia</h2>
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {CHECKS.map((c) => (
            <div key={c.t} className={`relative overflow-hidden rounded-xl border p-6 ${c.blue ? "min-h-[300px] border-[#1d4ed8] bg-[#1e56d9] md:row-span-2" : "min-h-[140px] border-[#1f1f1f] bg-[#0a0a0a]"}`}>
              {c.blue && <div className="grid-lines absolute inset-0 opacity-60" aria-hidden />}
              {c.blue && (
                <div className="absolute right-6 top-6 space-y-3 font-mono text-[13px]" aria-hidden>
                  {[["agenda-app", "200"], ["loja-site", "200"], ["blog", "404"]].map(([n, s]) => (
                    <div key={n} className="flex items-center gap-3 rounded-md border border-white/30 bg-white/10 px-3 py-2 text-white backdrop-blur-sm">{n}<span className={s === "200" ? "text-white/80" : "font-semibold text-[#ffd0d0]"}>{s}</span></div>
                  ))}
                </div>
              )}
              <div className={c.blue ? "absolute bottom-6 left-6 right-6" : "relative"}>
                <h3 className="text-[24px] font-medium tracking-[-0.02em] text-white">{c.t}</h3>
                <p className={`mt-2 max-w-[420px] text-[15px] leading-6 ${c.blue ? "text-white/85" : "text-[#a1a1a1]"}`}>{c.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="simular" className="mx-auto mt-40 max-w-[1200px] px-5 md:mt-52 lg:px-6">
        <h2 className="max-w-[820px] text-[38px] font-medium leading-[1.06] tracking-[-0.04em] text-[#ededed] sm:text-[52px]">Quebre um projeto e veja o que o painel diz</h2>
        <p className="mb-12 mt-5 max-w-[600px] text-[17px] leading-7 text-[#8f8f8f]">As regras abaixo são as mesmas do painel. O projeto é de exemplo.</p>
        <Simulador regras={VERIFICACOES} />
        <p className="mt-6"><Link href="/verificacoes" className="pill pill-d">As {VERIFICACOES.length} verificações <ChevronRight className="size-4" /></Link></p>
      </section>

      <section id="caminho" className="mx-auto mt-40 max-w-[1200px] px-5 md:mt-52 lg:px-6">
        <h2 className="text-[38px] font-medium tracking-[-0.04em] text-[#ededed] sm:text-[52px]">Da Vercel até o aviso</h2>
        <ol className="mt-12 grid border-t border-[#2e2e2e] md:grid-cols-4">
          {[["Ler", "Cada time é consultado pela API, a cada 6 horas, ou pelo CLI no Mac quando não há token."], ["Abrir", "A página inicial de cada projeto é aberta e o código da resposta fica guardado."], ["Cruzar", "Aliases contra a produção atual, e os nomes do .env do HD contra os da Vercel."], ["Avisar", "O que saiu do lugar entra na lista de pendências, do mais grave ao mais leve."]].map(([t, d], i) => (
            <li key={t} className="passo-v relative pb-10 pr-8 pt-7 max-md:border-b max-md:border-[#1a1a1a]" style={{ "--i": i } as React.CSSProperties}><h3 className="text-[24px] font-medium tracking-[-0.02em] text-[#ededed]">{t}</h3><p className="mt-2 text-[15.5px] leading-6 text-[#a1a1a1]">{d}</p></li>))}
        </ol>
      </section>

      <section id="telas" className="mx-auto mt-40 max-w-[1200px] px-5 md:mt-52 lg:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6"><h2 className="text-[38px] font-medium tracking-[-0.04em] text-[#ededed] sm:text-[52px]">Uma tela para cada pergunta</h2><Link href="/recursos" className="pill pill-d">Ver todas <ChevronRight className="size-4" /></Link></div>
        <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {RECURSOS.map((g) => <div key={g.grupo}><h3 className="border-b border-[#2e2e2e] pb-3 text-[17px] font-medium text-[#ededed]">{g.grupo}</h3><ul className="mt-3 text-[15.5px] text-[#a1a1a1]">{g.itens.map(([t]) => <li key={t} className="py-1.5">{t}</li>)}</ul></div>)}
        </div>
      </section>

      <section id="perguntas" className="mx-auto mt-40 grid max-w-[1200px] gap-10 px-5 md:mt-52 lg:grid-cols-[340px_minmax(0,1fr)] lg:px-6">
        <div><h2 className="text-[38px] font-medium leading-[1.06] tracking-[-0.04em] text-[#ededed] sm:text-[52px]">Dúvidas comuns</h2><p className="mt-5"><Link href="/perguntas" className="pill pill-d">Todas as perguntas</Link></p></div>
        <Perguntas itens={PERGUNTAS.slice(0, 5)} />
      </section>

      <section className="mx-auto mt-40 max-w-[1200px] px-5 pb-40 text-center md:mt-52 lg:px-6">
        <h2 className="text-[40px] font-medium tracking-[-0.045em] text-[#ededed] sm:text-[60px]">Publique tranquilo</h2>
        <p className="mx-auto mt-5 max-w-[560px] text-[17px] text-[#8f8f8f]">Uso interno, sem cadastro aberto. Entre com a conta de administrador.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Acesso longo className="pill pill-w" />
          <Link href="/seguranca" className="pill pill-d">Como protegemos <ChevronRight className="size-4" /></Link>
        </div>
      </section>
    </div>
  );
}
