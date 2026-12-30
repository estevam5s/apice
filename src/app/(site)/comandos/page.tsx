import type { Metadata } from "next";
import { PageHead } from "@/components/site/page-head";
import { Comandos } from "@/components/site/interativos";

export const metadata: Metadata = { title: "Comandos da Vercel", description: "Monte o comando do Vercel CLI para corrigir domínio, testar antes de promover, criar variável, voltar versão ou ler o build." };
export default function Pagina() {
  return (
    <div className="vsite pb-32"><PageHead eyebrow="Comandos" title="Monte o comando que resolve" />
      <div className="mx-auto max-w-[1200px] px-5 lg:px-6"><Comandos /><p className="mt-6 max-w-[620px] text-[15px] leading-6 text-[#8f8f8f]">O comando é montado no seu navegador. O que você digita não é enviado nem guardado.</p></div></div>
  );
}
