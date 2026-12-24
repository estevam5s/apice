import Link from "next/link";
import { ApiceLogo } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="vsite grid min-h-screen place-items-center px-5">
      <div className="text-center">
        <ApiceLogo className="mx-auto h-7 w-auto text-[#ededed]" />
        <h1 className="mt-10 text-[40px] font-normal tracking-[-0.045em] text-[#ededed]">Essa página não existe.</h1>
        <p className="mt-2 text-[#8f8f8f]">O endereço pode ter mudado ou o projeto foi removido.</p>
        <Link href="/" className="pill pill-w mt-8">Voltar ao início</Link>
      </div>
    </main>
  );
}
