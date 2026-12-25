import type { Metadata } from "next";
import { PageHead, Block } from "@/components/site/page-head";

export const metadata: Metadata = { title: "Segurança", description: "Como o Ápice guarda tokens e por que ele só lê." };

export default function Seguranca() {
  return (
    <div className="vsite pb-24">
      <PageHead eyebrow="Segurança" title="Um painel que só lê" />
      <Block id="leitura" title="Só consultas">
        <p>O Ápice faz apenas requisições <b>GET</b> na API da Vercel. Nenhuma rota do sistema cria deploy, muda domínio, altera variável ou apaga projeto, mesmo que o token permita.</p>
        <p>O token de leitura é validado no cadastro e guardado com <b>AES-256-GCM</b>; a chave fica só no servidor, fora do banco. A tela mostra o token mascarado.</p>
      </Block>
      <Block id="valores" title="Valores nunca lidos">
        <p>Das variáveis de ambiente, o Ápice pede à Vercel só o nome, os ambientes e a data de alteração. O valor não é pedido, não trafega e não é guardado.</p>
        <p>Do HD, a leitura feita no Mac envia só os nomes das variáveis de cada <code>.env</code>, para comparação.</p>
      </Block>
      <Block id="mac" title="Leitura no Mac">
        <p>Para times sem token, um script no Mac usa a sessão do Vercel CLI, monta o inventário e envia para o servidor por SSH com chave. O token do CLI não sai do Mac.</p>
      </Block>
      <Block id="acesso" title="Acesso ao painel">
        <p>Sem cadastro aberto: um administrador, criado direto no servidor. Senha com scrypt, sessão em cookie <code>httpOnly</code> de 12 horas, bloqueio depois de 5 erros por e-mail ou 20 por IP em 15 minutos, lista de sessões abertas e auditoria de cada ação.</p>
        <p>Cabeçalhos de segurança (CSP, HSTS, nosniff), painel e login fora dos buscadores e HTTPS em todos os endereços.</p>
      </Block>
    </div>
  );
}
