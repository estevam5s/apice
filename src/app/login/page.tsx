import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/auth";
import { ApiceLogo, ApiceSymbol } from "@/components/brand";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentAdmin()) redirect("/painel");
  const { next } = await searchParams;
  return (
    <main className="vsite relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute right-[-8%] top-1/2 hidden size-[720px] -translate-y-1/2 lg:block" aria-hidden>
        <div className="glow size-full" />
        <ApiceSymbol className="absolute left-1/2 top-1/2 size-[180px] -translate-x-1/2 -translate-y-1/2 text-black" />
      </div>
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1100px] flex-col px-5 py-8">
        <Link href="/" aria-label="Voltar ao site"><ApiceLogo className="h-7 w-auto text-[#ededed]" /></Link>
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-[440px] rounded-xl border border-[#1f1f1f] bg-[#0a0a0a] p-8 text-[#ededed] sm:p-10">
            <h1 className="text-[28px] font-medium tracking-[-0.02em]">Entre no Ápice</h1>
            <p className="mt-1.5 text-[14.5px] text-[#8f8f8f]">Acesso restrito ao administrador do portfólio.</p>
            <div className="mt-7"><LoginForm next={next} /></div>
          </div>
        </div>
        <p className="relative text-[13px] text-[#8f8f8f]">Não há cadastro aberto. Perdeu o acesso? A senha é redefinida direto no servidor.</p>
      </div>
    </main>
  );
}
