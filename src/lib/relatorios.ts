import "server-only";
import { q } from "./db";
import { issues } from "./checks";

/** O que pode ser baixado. Só colunas escolhidas à mão: nenhum token ou valor de variável sai daqui. */
export const RELATORIOS: Record<string, { nome: string; texto: string; ler: () => Promise<Record<string, unknown>[]> }> = {
  projetos: { nome: "Projetos na Vercel", texto: "Time, framework, repositório, estado da produção e do site.", ler: () => q(`select v.name projeto, s.name time, v.framework, v.node_version node, v.git_repo repositorio, v.prod_state producao, v.prod_at producao_em, v.live_status site, v.live_checked_at verificado_em, p.local_path pasta from vc_projects v join vc_scopes s on s.id=v.scope_id left join projects p on p.id=v.project_id order by 2,1`) },
  deploys: { nome: "Deploys", texto: "Últimos 5.000, com ramo, commit e duração do build em segundos.", ler: () => q(`select d.created_at criado_em, coalesce(v.name,d.name) projeto, s.name time, d.state estado, d.target alvo, d.branch ramo, d.commit_msg commit, d.creator autor, round(extract(epoch from d.ready_at-d.building_at))::int build_segundos, d.url from vc_deployments d join vc_scopes s on s.id=d.scope_id left join vc_projects v on v.id=d.project_id order by d.created_at desc nulls last limit 5000`) },
  dominios: { nome: "Domínios", texto: "Vencimento, renovação, DNS e onde cada um está registrado.", ler: () => q(`select d.name dominio, s.name time, d.service_type servico, d.verified verificado, d.misconfigured dns_errado, d.expires_at vence_em, d.renew renova from vc_domains d join vc_scopes s on s.id=d.scope_id order by 1`) },
  enderecos: { nome: "Endereços dos projetos", texto: "Todo domínio ligado a um projeto, com os redirecionamentos.", ler: () => q(`select d.name endereco, v.name projeto, s.name time, d.redirect redireciona_para, d.git_branch ramo, d.verified verificado from vc_project_domains d join vc_projects v on v.id=d.project_id join vc_scopes s on s.id=v.scope_id order by 1`) },
  variaveis: { nome: "Nomes de variáveis", texto: "Quais existem e em que ambiente. Os valores nunca são lidos.", ler: () => q(`select v.name projeto, s.name time, e.key nome, e.targets ambientes, e.env_type tipo, e.updated_at_vc alterada_em from vc_env e join vc_projects v on v.id=e.project_id join vc_scopes s on s.id=v.scope_id order by 1,3`) },
  pendencias: { nome: "Pendências", texto: "A lista de hoje, com o nível e a explicação.", ler: async () => (await issues()).map((i) => ({ nivel: { bad: "grave", warn: "aviso", info: "nota" }[i.level], tipo: i.kind, titulo: i.title, detalhe: i.detail })) },
};
