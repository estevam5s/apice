import { Acesso } from "@/components/site/acesso";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { RECURSOS } from "@/lib/site";

export const metadata: Metadata = { title: "Recursos", description: "Cada tela do painel do Ápice e o que ela responde." };
export default function Pagina() {
  return (
    <div className="vsite pb-32"><PageHead eyebrow="Recursos" title="Cada tela, e a pergunta que ela responde" />
      <div className="mx-auto max-w-[1200px] px-5 lg:px-6">{RECURSOS.map((g) => (
        <section key={g.grupo} className="grid gap-x-10 gap-y-6 border-t border-[#1a1a1a] py-14 lg:grid-cols-[240px_minmax(0,1fr)]">
          <h2 className="h-fit text-[26px] font-medium tracking-[-0.025em] text-[#ededed] lg:sticky lg:top-24">{g.grupo}</h2>
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">{g.itens.map(([t, d]) => <div key={t}><dt className="text-[18px] font-medium text-[#ededed]">{t}</dt><dd className="mt-1.5 text-[15.5px] leading-6 text-[#a1a1a1]">{d}</dd></div>)}</dl>
        </section>))}
        <div className="flex flex-wrap gap-3 border-t border-[#1a1a1a] pt-10"><Acesso longo className="pill pill-w" /><Link href="/verificacoes" className="pill pill-d">Ver as verificações</Link></div>
      </div></div>
  );
}
