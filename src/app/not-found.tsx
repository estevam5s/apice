import { Acesso } from "@/components/site/acesso";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/chrome";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="vsite bg-black">
        <div className="mx-auto max-w-[1200px] px-5 py-20 sm:py-28 lg:px-6">
          <p className="font-mono text-[12.5px] uppercase tracking-[0.14em] text-[#8f8f8f]">Erro 404</p>
          <h1 className="text-[40px] font-normal leading-[1.05] tracking-[-0.045em] text-[#ededed] sm:text-[64px] mt-5">Essa página não existe.</h1>
          <p className="mt-2 text-[15px] leading-6 text-[#8f8f8f] max-w-[560px] text-[17px]!">O endereço pode ter mudado, ter sido digitado errado ou apontar para algo que saiu do painel. Confira o endereço ou siga por um destes caminhos.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/" className="pill pill-w">Voltar ao início</Link><Acesso longo className="pill pill-d" /></div>
          <ul className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li><Link href="/produto" className="block rounded-lg border border-[#1f1f1f] p-6 transition hover:border-[#444] h-full"><span className="text-[18px] font-medium text-[#ededed] block">Produto</span><span className="mt-2 text-[15px] leading-6 text-[#8f8f8f] block">Tudo o que o painel mostra.</span></Link></li>
            <li><Link href="/seguranca" className="block rounded-lg border border-[#1f1f1f] p-6 transition hover:border-[#444] h-full"><span className="text-[18px] font-medium text-[#ededed] block">Segurança</span><span className="mt-2 text-[15px] leading-6 text-[#8f8f8f] block">Como as chaves e o acesso são protegidos.</span></Link></li>
            <li><Link href="/changelog" className="block rounded-lg border border-[#1f1f1f] p-6 transition hover:border-[#444] h-full"><span className="text-[18px] font-medium text-[#ededed] block">Mudanças</span><span className="mt-2 text-[15px] leading-6 text-[#8f8f8f] block">O que entrou em cada versão.</span></Link></li>
            <li><Link href="/legal" className="block rounded-lg border border-[#1f1f1f] p-6 transition hover:border-[#444] h-full"><span className="text-[18px] font-medium text-[#ededed] block">Documentos legais</span><span className="mt-2 text-[15px] leading-6 text-[#8f8f8f] block">Termos, privacidade, LGPD e SLA.</span></Link></li>
          </ul>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
