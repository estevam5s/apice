import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ETAPA, currentAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { estado, lerEtapa, metodosAceitos, type Tipo } from "@/lib/seguranca";
import { EntrarSemSenha, SegundaEtapa } from "@/components/seguranca/entrar";
import { ApiceLogo, ApiceSymbol } from "@/components/brand";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentAdmin()) redirect("/painel");
  const { next } = await searchParams;
  const destino = /^\/painel(\/|$)/.test(next ?? "") ? next! : "/painel";
  const etapa = await lerEtapa((await cookies()).get(COOKIE_ETAPA)?.value);
  const formas = etapa ? metodosAceitos(await estado(etapa.admin_id)) : [];
  const tipos = etapa ? [] : (await q<{ kind: Tipo }>("select distinct k.kind from webauthn_keys k left join admin_security s on s.admin_id=k.admin_id where k.kind='yubikey' or not coalesce(s.require_key,false) order by k.kind desc")).map((x) => x.kind);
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
            <h1 className="text-[28px] font-medium tracking-[-0.02em]">{etapa ? "Falta uma etapa" : <>Entre no Ápice</>}</h1>
            <p className="mt-1.5 text-[14.5px] text-[#8f8f8f]">{etapa ? "A senha está certa. Agora prove que é você." : "Acesso restrito ao administrador do portfólio."}</p>
            <div className="mt-7">{etapa ? <SegundaEtapa formas={formas} destino={destino} /> : <><LoginForm next={next} /><EntrarSemSenha tipos={tipos} destino={destino} /></>}</div>
          </div>
        </div>
        <p className="relative text-[13px] text-[#8f8f8f]">Não há cadastro aberto. Perdeu o acesso? A senha é redefinida direto no servidor.</p>
      </div>
    </main>
  );
}
