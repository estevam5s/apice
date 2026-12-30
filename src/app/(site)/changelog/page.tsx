import type { Metadata } from "next";
import { PageHead, Block } from "@/components/site/page-head";

export const metadata: Metadata = { title: "Mudanças" };

export default function Changelog() {
  return (
    <div className="vsite pb-24">
      <PageHead eyebrow="Mudanças" title="O que mudou no Ápice" />
      <Block title="29 de dezembro de 2026">
        <p><b>Versão 2.1.</b> Entrada nova, em duas colunas. O painel ocupa a largura toda da tela e ganhou quatro telas: Sites no ar, O que foi ao ar, Calendário e Versões e idade. O atalho ⌘K leva a qualquer tela ou time.</p>
        <p>No site, páginas de recursos, verificações, comandos e perguntas, e um simulador das regras do painel.</p>
      </Block>
      <Block title="25 de dezembro de 2026">
        <p><b>Versão 2.0.</b> Painel novo, claro ou escuro, com visão geral, atividade e relatórios em CSV e JSON. Entrada nova, com imagens que mudam sozinhas. Telas de pendências, desempenho dos builds e comparação entre projetos.</p>
      </Block>
      <Block title="21 de dezembro de 2026">
        <p><b>Primeira versão.</b> Times agrupados por login, leitura pela API com token e leitura pelo Mac com o Vercel CLI. Projetos com o último deploy de produção, deploys, domínios, aliases e nomes das variáveis. Verificação do site, alias atrasado, projeto sem Git, variável do HD fora da produção, busca, auditoria e sessões.</p>
      </Block>
    </div>
  );
}
