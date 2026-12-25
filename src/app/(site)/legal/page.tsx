import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { LEGAL, LEGAL_DATA, enderecoLegal } from "@/lib/legal";

export const metadata: Metadata = { title: "Documentos legais", description: "Termos de uso, privacidade, cookies, LGPD, licença, tratamento de dados, retenção, SLA e segurança do Ápice." };

export default function Legal() {
  return (
    <div className="vsite pb-24">
      <PageHead eyebrow="Documentos legais" title="As regras do Ápice" />
      <div className="mx-auto max-w-[1200px] px-5 lg:px-6 py-14">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LEGAL.map((d) => <li key={d.slug}><Link href={enderecoLegal(d)} className="block rounded-lg border border-[#1f1f1f] p-6 transition hover:border-[#444] h-full"><h2 className="text-[18px] font-medium text-[#ededed]">{d.titulo}</h2><p className="mt-2 text-[15px] leading-6 text-[#8f8f8f]">{d.resumo}</p></Link></li>)}
        </ul>
        <p className="mt-2 text-[15px] leading-6 text-[#8f8f8f] mt-8!">Atualizados em {LEGAL_DATA}.</p>
      </div>
    </div>
  );
}
