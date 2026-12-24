import type { Metadata } from "next";
import { PageHead, Block } from "@/components/site/page-head";

export const metadata: Metadata = { title: "Mudanças" };

export default function Changelog() {
  return (
    <div className="vsite pb-24">
      <PageHead eyebrow="Mudanças" title="O que mudou no Ápice" />
      <Block title="21 de dezembro de 2026">
        <p><b>Primeira versão.</b> Times agrupados por login, leitura pela API com token e leitura pelo Mac com o Vercel CLI. Projetos com o último deploy de produção, deploys, domínios, aliases e nomes das variáveis. Verificação do site, alias atrasado, projeto sem Git, variável do HD fora da produção, busca, auditoria e sessões.</p>
      </Block>
    </div>
  );
}
