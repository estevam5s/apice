import { Acesso } from "@/components/site/acesso";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, Block } from "@/components/site/page-head";
import { ProjectsMock, DomainsMock, EnvMock } from "@/components/site/mocks";

export const metadata: Metadata = { title: "Produto", description: "O que o Ápice lê de cada time da Vercel e como cruza com os projetos do HD." };

export default function Produto() {
  return (
    <div className="vsite pb-24">
      <PageHead eyebrow="Produto" title="O que o Ápice lê e o que faz com isso" />
      <Block id="times" title="Times e logins">
        <p>Cada login da Vercel enxerga um ou mais times. O Ápice agrupa os times pelo login e lê cada um de dois jeitos: com um <b>token de leitura</b>, guardado cifrado e usado a cada 6 horas, ou pela <b>leitura no Mac</b>, com o login do Vercel CLI, quando não há token.</p>
      </Block>
      <Block id="projetos" title="Projetos e deploys">
        <p>Para cada projeto: framework, versão do Node, repositório ligado e ramo de produção, o <b>último deploy de produção</b> (estado, commit, ramo e tempo de build) e os deploys que a Vercel ainda guarda.</p>
        <p>Depois de cada leitura, o Ápice abre a página inicial do domínio principal e guarda o código HTTP.</p>
        <div className="pt-3"><ProjectsMock /></div>
      </Block>
      <Block id="dominios" title="Domínios e aliases">
        <p>Domínios de cada projeto, redirecionamentos e domínios por ramo. Para cada alias, o deploy para onde ele aponta. Quando um domínio de produção aponta para um deploy diferente do atual, vira <b>pendência grave</b>, com o comando <code>vercel alias set</code> para corrigir.</p>
        <p>Domínios comprados ou adicionados no time mostram DNS, servidores de nome e vencimento.</p>
        <div className="pt-3"><DomainsMock /></div>
      </Block>
      <Block id="variaveis" title="Variáveis">
        <p>Só os <b>nomes</b> e os ambientes (produção, prévia, desenvolvimento). Os nomes dos arquivos <code>.env</code> do HD entram para comparação: o painel mostra o que falta em produção e o que existe só em prévia.</p>
        <div className="pt-3"><EnvMock /></div>
      </Block>
      <Block id="verificacoes" title="Verificações">
        <ul className="list-disc space-y-2 pl-5">
          <li><b>Site fora do ar</b>: a página inicial respondeu 404, 5xx ou não respondeu.</li>
          <li><b>Produção com erro</b>: o último deploy de produção terminou com erro ou foi cancelado.</li>
          <li><b>Alias atrasado</b>: domínio de produção servindo um deploy antigo.</li>
          <li><b>Variável faltando</b>: nome do .env do HD fora da produção.</li>
          <li><b>Sem Git</b> e <b>sem pasta no HD</b>: o projeto só publica pelo CLI ou não tem pasta conhecida.</li>
          <li><b>Domínio</b> mal configurado, sem verificação ou perto de vencer.</li>
        </ul>
        <p className="pt-3"><Acesso longo className="pill pill-w" /></p>
      </Block>
    </div>
  );
}
