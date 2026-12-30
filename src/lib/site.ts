/** Textos do site público. Tudo aqui descreve o que o painel faz de verdade: mudou a regra em lib/checks.ts, mude aqui também. */
export type Nivel = "grave" | "aviso" | "nota";
export type Verificacao = { id: string; nome: string; nivel: Nivel; quando: string; porque: string; fazer: string; comando?: string };

export const VERIFICACOES: Verificacao[] = [
  { id: "site-fora", nome: "Site fora do ar", nivel: "grave", quando: "A página inicial do domínio principal responde 404 ou 5xx, ou não responde em 12 segundos.", porque: "O deploy pode estar pronto e o site quebrado: falta de variável, banco fora ou rota inicial apagada.", fazer: "Veja os registros da função e, se for preciso, volte à versão anterior.", comando: "vercel rollback <deploy-anterior>" },
  { id: "producao-erro", nome: "Produção com erro", nivel: "grave", quando: "O último deploy de produção terminou como ERROR ou CANCELED.", porque: "O site continua na versão anterior, e quem publicou pode achar que a nova já está no ar.", fazer: "Leia a saída do build, corrija e publique de novo.", comando: "vercel inspect <endereço-do-deploy> --logs" },
  { id: "alias-atrasado", nome: "Alias atrasado", nivel: "grave", quando: "Um domínio de produção do projeto aponta para um deploy diferente do atual.", porque: "Domínio secundário nem sempre acompanha o --prod. Quem entra por ele continua vendo a versão velha.", fazer: "Aponte o domínio para o deploy de produção.", comando: "vercel alias set <deploy-de-produção> <domínio>" },
  { id: "dns", nome: "DNS mal configurado", nivel: "grave", quando: "A Vercel informa que o domínio do time não aponta para ela.", porque: "O certificado não renova e o endereço para de abrir.", fazer: "Confira os registros no lugar onde o domínio foi comprado.", comando: "vercel domains inspect <domínio>" },
  { id: "token", nome: "Leitura com falha", nivel: "grave", quando: "A última leitura de um time pela API terminou com erro.", porque: "Token vencido ou revogado: os números daquele time ficam parados.", fazer: "Cadastre um token novo ou leia o time pelo Mac." },
  { id: "variavel", nome: "Variável faltando", nivel: "aviso", quando: "Um nome público (NEXT_PUBLIC_, VITE_) ou essencial existe no .env do HD e não existe na produção.", porque: "Funciona no computador e falha para o cliente.", fazer: "Crie a variável em produção e publique de novo.", comando: "vercel env add <NOME> production" },
  { id: "sem-producao", nome: "Sem deploy de produção", nivel: "aviso", quando: "O projeto existe na Vercel e nunca foi publicado em produção.", porque: "Costuma ser projeto criado por engano ou publicado só como prévia.", fazer: "Publique ou apague o projeto.", comando: "vercel --prod" },
  { id: "dominio-verificar", nome: "Domínio não verificado", nivel: "aviso", quando: "Falta o registro TXT que prova a posse do domínio.", porque: "Sem a prova, a Vercel não serve o endereço.", fazer: "Crie o TXT _vercel com o valor que a Vercel mostra.", comando: "vercel domains inspect <domínio>" },
  { id: "dominio-vence", nome: "Domínio perto de vencer", nivel: "aviso", quando: "Faltam 45 dias ou menos. Com a renovação automática ligada, vira só nota.", porque: "Domínio vencido derruba o site e o e-mail juntos.", fazer: "Renove ou ligue a renovação automática." },
  { id: "sem-git", nome: "Projeto sem Git", nivel: "nota", quando: "Nenhum repositório está ligado ao projeto.", porque: "Push no GitHub não publica: o deploy é só pelo CLI.", fazer: "Ligue o repositório, ou publique sempre pelo CLI.", comando: "vercel git connect" },
  { id: "sem-pasta", nome: "Sem pasta no HD", nivel: "nota", quando: "Nenhuma pasta conhecida aponta para o projeto.", porque: "Sem a pasta não há como comparar as variáveis.", fazer: "Ligue a pasta ao projeto.", comando: "vercel link" },
  { id: "leitura-velha", nome: "Leitura antiga", nivel: "nota", quando: "Um time sem token não é lido há mais de 14 dias.", porque: "O painel mostra um retrato velho.", fazer: "Leia de novo pelo Mac ou cadastre um token." },
];

export const RECURSOS: { grupo: string; itens: [string, string][] }[] = [
  { grupo: "Acompanhar", itens: [
    ["Visão geral", "Deploys dos últimos 30 dias, saúde dos sites, times, frameworks e o que precisa de atenção."],
    ["Pendências", "Todos os avisos, do mais grave ao mais leve, com o caminho para resolver."],
    ["Sites no ar", "A resposta de cada site, o endereço principal e o commit que está em produção."],
    ["O que foi ao ar", "As versões publicadas, dia a dia, com cópia em Markdown para usar em notas de versão."],
    ["Calendário", "Mapa dos deploys por dia, por dia da semana e por hora. Clicar num dia lista o que saiu."],
  ] },
  { grupo: "Investigar", itens: [
    ["Projetos na Vercel", "Framework, repositório, domínios, variáveis e deploys de cada projeto, com filtros."],
    ["Deploys", "Todos os deploys que a Vercel ainda guarda, com estado, ambiente, commit e tempo de build."],
    ["Desempenho", "Tempo do meio e dos builds mais lentos, espera na fila e taxa de acerto."],
    ["Comparar", "Projetos lado a lado, para achar a diferença entre o que funciona e o que não funciona."],
    ["Versões e idade", "A linha do Node de cada projeto, até quando recebe correção e há quanto tempo a produção não muda."],
  ] },
  { grupo: "Organizar", itens: [
    ["Times e logins", "Cada login da Vercel e os times que ele enxerga."],
    ["Domínios", "DNS, verificação, vencimento e o projeto que usa cada endereço."],
    ["Variáveis", "Os nomes por ambiente e o que falta em produção. Nunca os valores."],
    ["Projetos do HD", "A pasta de cada projeto, ligada ao que está publicado."],
  ] },
  { grupo: "Operar", itens: [
    ["Leituras", "Quando cada time foi lido, quanto veio e o que falhou."],
    ["Ler pelo Mac", "Para times sem token: o inventário sai do Mac, o token fica nele."],
    ["Relatórios", "Projetos, deploys, domínios, endereços, variáveis e pendências em CSV ou JSON."],
    ["Busca e atalhos", "Barra para buscar nos dados, ⌘K para ir a qualquer tela ou time."],
    ["Atividade e segurança", "Auditoria, sessões abertas, chave física, biometria e autenticador."],
  ] },
];

export const PERGUNTAS: [string, string][] = [
  ["O Ápice publica ou altera alguma coisa na Vercel?", "Não. Ele só faz consultas (GET). Quem publica, muda domínio ou cria variável continua sendo você, pelo CLI ou pelo painel da Vercel."],
  ["Posso criar uma conta?", "Não há cadastro aberto. É uma ferramenta de uso interno, com um administrador criado direto no servidor."],
  ["O painel vê o valor das minhas variáveis?", "Não. Ele pede só o nome, os ambientes e a data de alteração. O valor não é pedido, não trafega e não é guardado."],
  ["De quanto em quanto tempo os dados mudam?", "Times com token são lidos a cada 6 horas, ou na hora pelo botão Ler todos. Times sem token mudam quando a leitura é feita pelo Mac."],
  ["O que é um alias atrasado?", "É um domínio que ainda abre um deploy antigo depois que uma versão nova foi publicada. Acontece com domínios secundários. O painel mostra qual é e o comando para corrigir."],
  ["Por que comparar com o .env do HD?", "Porque é ali que a variável nasce. Se o nome existe no computador e falta em produção, o erro aparece para o cliente antes de aparecer para quem programou."],
  ["Um site com 401 ou 403 está fora do ar?", "Não. Ele respondeu e pediu acesso. O painel separa esses casos dos que não abriram."],
  ["O Ápice é da Vercel?", "Não. É uma ferramenta independente. Vercel é marca da Vercel Inc."],
];
