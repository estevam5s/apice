import type { Metadata } from "next";
import { PageHead } from "@/components/site/page-head";
import { Perguntas } from "@/components/site/perguntas";
import { PERGUNTAS } from "@/lib/site";

export const metadata: Metadata = { title: "Perguntas", description: "O que o Ápice lê, o que ele nunca lê e como os dados se atualizam." };
const ficha = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: PERGUNTAS.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) };
export default function Pagina() {
  return <div className="vsite pb-32"><PageHead eyebrow="Perguntas" title="Dúvidas comuns" /><div className="mx-auto max-w-[1200px] px-5 lg:px-6"><Perguntas itens={PERGUNTAS} /></div><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ficha) }} /></div>;
}
