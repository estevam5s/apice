import "server-only";
import { q } from "./db";

const lista = (x: (string | null)[]) => x.filter((v): v is string => !!v);

export async function catalogo() {
  const l = await q(`select p.id, p.name, s.slug as time, p.git_repo, h.repo_url, h.local_path, array_remove(array_agg(distinct d.name) || array_agg(distinct a.alias), null) as hosts
    from vc_projects p join vc_scopes s on s.id = p.scope_id left join projects h on h.id = p.project_id
    left join vc_project_domains d on d.project_id = p.id left join vc_aliases a on a.project_id = p.id
    group by p.id, s.slug, h.repo_url, h.local_path order by s.slug, p.name`);
  // o endereço de cada publicação antiga não interessa: ficam os domínios e os apelidos curtos
  return { itens: l.map((x) => ({ id: x.id, nome: x.name, tipo: x.time, hosts: (x.hosts as string[]).filter((h) => !/-[a-z0-9]{9}-/.test(h)).slice(0, 80), repos: lista([x.repo_url, x.git_repo]), pasta: x.local_path })) };
}

export async function ficha(ids: string[], _hosts: string[] = []) {
  const projetos = await q(`select p.id, p.scope_id, p.name, p.framework, p.node_version, p.git_type, p.git_repo, p.prod_branch, p.root_dir, p.prod_url, p.prod_state, p.prod_at, p.prod_commit, p.prod_branch_used,
      p.created_at_vc, p.updated_at_vc, p.live_status, p.live_checked_at, s.slug as time, s.name as time_nome, s.plan, s.role, s.login_email, s.last_sync_at, s.last_sync_status, s.captured_at, h.local_path, h.repo_url
    from vc_projects p join vc_scopes s on s.id = p.scope_id left join projects h on h.id = p.project_id where p.id = any($1) order by p.name`, [ids]);
  const pids = projetos.map((p) => p.id);
  const [vars, dominios, publicacoes, apelidos, compras] = await Promise.all([
    q("select project_id, key, targets, env_type, git_branch, updated_at_vc from vc_env where project_id = any($1) order by key", [pids]),
    q("select project_id, name, redirect, git_branch, verified from vc_project_domains where project_id = any($1) order by name", [pids]),
    q("select * from (select project_id, id, url, state, target, source, creator, branch, commit_msg, commit_sha, created_at, building_at, ready_at, row_number() over (partition by project_id order by created_at desc) n from vc_deployments where project_id = any($1)) x where n <= 25", [pids]),
    q("select project_id, alias, created_at_vc from vc_aliases where project_id = any($1) order by created_at_vc desc nulls last limit 60", [pids]),
    q("select scope_id, name, verified, misconfigured, configured_by, nameservers, expires_at, renew from vc_domains where scope_id = any($1) order by name", [[...new Set(projetos.map((p) => p.scope_id))]]),
  ]);
  const de = (l: Record<string, unknown>[], id: string) => l.filter((x) => x.project_id === id);
  return { projetos: projetos.map((p) => ({ ...p, variaveis: de(vars, p.id), dominios: de(dominios, p.id), publicacoes: de(publicacoes, p.id), apelidos: de(apelidos, p.id),
    dominios_do_time: compras.filter((c) => c.scope_id === p.scope_id && de(dominios, p.id).some((d) => d.name === c.name || String(d.name).endsWith(`.${c.name}`))) })) };
}

export async function revelar(_ref: string): Promise<{ valor: string }> {
  throw new Error("aviso: a Vercel não entrega o valor; o Ápice guarda só o nome da variável.");
}
