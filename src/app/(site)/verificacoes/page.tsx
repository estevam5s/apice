import type { Metadata } from "next";
import { PageHead } from "@/components/site/page-head";
import { ListaVerificacoes } from "@/components/site/interativos";
import { VERIFICACOES } from "@/lib/site";

export const metadata: Metadata = { title: "Verificações", description: "As doze regras que o Ápice confere depois de cada leitura: quando cada uma dispara, por que importa e o comando que resolve." };
export default function Pagina() {
  return <div className="vsite pb-32"><PageHead eyebrow="Verificações" title="As doze regras conferidas a cada leitura" /><div className="mx-auto max-w-[1200px] px-5 lg:px-6"><ListaVerificacoes itens={VERIFICACOES} /></div></div>;
}
