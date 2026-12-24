// Leitura da API da Vercel e gravação no banco. JavaScript puro: usado pelo servidor (sincronização com token)
// e pelo script do Mac (scripts/mac/capturar.mjs). Só faz GET: o Ápice nunca altera nada na Vercel.
// Os valores das variáveis de ambiente nunca são lidos: só o nome, os ambientes e a data.

const API = "https://api.vercel.com";

export class VcError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export async function vget(token, path, teamId) {
  const sep = path.includes("?") ? "&" : "?";
  const url = API + path + (teamId ? `${sep}teamId=${teamId}` : "");
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(25_000) });
    if (r.status === 429 && attempt < 4) { await new Promise((ok) => setTimeout(ok, 2000 * (attempt + 1))); continue; }
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new VcError(r.status, j?.error?.message || `HTTP ${r.status}`);
    return j;
  }
}

/** Percorre a paginação por "until"/"next" da Vercel. */
async function vlist(token, path, key, teamId, max = 2000) {
  const out = [];
  let next = null;
  for (let i = 0; i < 100 && out.length < max; i++) {
    const sep = path.includes("?") ? "&" : "?";
    const j = await vget(token, path + (next ? `${sep}until=${next}` : ""), teamId);
    out.push(...(j[key] ?? []));
    next = j.pagination?.next;
    if (!next) break;
  }
  return out.slice(0, max);
}

/** Escopos que um token enxerga: a conta pessoal e os times. */
export async function tokenScopes(token) {
  const u = (await vget(token, "/v2/user")).user;
  const teams = await vlist(token, "/v2/teams?limit=100", "teams");
  return {
    user: { id: u.id, username: u.username, email: u.email, name: u.name },
    // contas novas da Vercel ("northstar") vivem dentro de um time padrão: a parte pessoal só repetiria o time
    scopes: [
      ...(u.defaultTeamId && teams.some((t) => t.id === u.defaultTeamId) ? [] :
        [{ id: u.id, slug: u.username, name: u.name || u.username, kind: "pessoal", plan: u.billing?.plan ?? null, role: "OWNER", created: u.createdAt }]),
      ...teams.map((t) => ({ id: t.id, slug: t.slug, name: t.name || t.slug, kind: "team", plan: t.billing?.plan ?? null, role: t.membership?.role ?? null, created: t.createdAt })),
    ],
  };
}

const d = (v) => (v ? new Date(v).toISOString() : null);

/** Inventário de um escopo. `soft` recebe os erros que não impedem o resto. */
export async function inventoryScope(token, scope, soft = [], opts = {}) {
  const teamId = scope.kind === "team" ? scope.id : undefined;
  const safe = async (label, fn) => { try { return await fn(); } catch (e) { soft.push(`${label}: ${e.status === 403 ? "sem permissão" : e.message}`); return undefined; } };
  const projects = (await safe("projetos", () => vlist(token, "/v10/projects?limit=100", "projects", teamId))) ?? [];
  const P = [];
  for (const p of projects) {
    const prod = p.targets?.production;
    const env = await safe(`variáveis ${p.name}`, () => vget(token, `/v10/projects/${p.id}/env`, teamId).then((j) => j.envs ?? []));
    const doms = await safe(`domínios ${p.name}`, () => vlist(token, `/v9/projects/${p.id}/domains?limit=100`, "domains", teamId));
    P.push({
      id: p.id, name: p.name, framework: p.framework, node_version: p.nodeVersion, root_dir: p.rootDirectory,
      git_type: p.link?.type ?? null, git_repo: p.link ? `${p.link.org ?? p.link.owner ?? p.link.projectNamespace ?? ""}/${p.link.repo ?? p.link.projectName ?? ""}` : null,
      prod_branch: p.link?.productionBranch ?? null,
      prod: prod ? { id: prod.id, url: prod.url, state: prod.readyState, at: d(prod.createdAt), commit: prod.meta?.githubCommitMessage ?? prod.meta?.gitlabCommitMessage ?? null, branch: prod.meta?.githubCommitRef ?? null } : null,
      created: d(p.createdAt), updated: d(p.updatedAt),
      env: env?.map((e) => ({ id: e.id, key: e.key, targets: Array.isArray(e.target) ? e.target : e.target ? [e.target] : [], type: e.type, git_branch: e.gitBranch ?? null, updated: d(e.updatedAt) })),
      domains: doms?.map((x) => ({ name: x.name, redirect: x.redirect ?? null, git_branch: x.gitBranch ?? null, verified: x.verified ?? null })),
    });
  }
  const deployments = await safe("deploys", () => vlist(token, "/v6/deployments?limit=100", "deployments", teamId, opts.maxDeployments ?? 400));
  const aliases = await safe("aliases", () => vlist(token, "/v4/aliases?limit=100", "aliases", teamId, 2000));
  const domains = await safe("domínios", () => vlist(token, "/v5/domains?limit=100", "domains", teamId));
  const D = [];
  for (const x of domains ?? []) {
    const cfg = await safe(`config ${x.name}`, () => vget(token, `/v6/domains/${encodeURIComponent(x.name)}/config`, teamId));
    D.push({ name: x.name, verified: x.verified, service_type: x.serviceType, nameservers: x.nameservers ?? [], intended_ns: x.intendedNameservers ?? [],
      misconfigured: cfg?.misconfigured ?? null, configured_by: cfg?.configuredBy ?? null, expires: d(x.expiresAt), renew: x.renew ?? null, created: d(x.createdAt) });
  }
  return {
    scope,
    projects: P,
    deployments: deployments?.map((x) => ({
      id: x.uid, project_id: x.projectId ?? null, name: x.name, url: x.url, state: x.state ?? x.readyState, target: x.target ?? null, source: x.source ?? null,
      creator: x.creator?.username ?? null, branch: x.meta?.githubCommitRef ?? x.meta?.gitlabCommitRef ?? null,
      commit_msg: x.meta?.githubCommitMessage ?? x.meta?.gitlabCommitMessage ?? null, commit_sha: x.meta?.githubCommitSha ?? null,
      created: d(x.created ?? x.createdAt), building: d(x.buildingAt), ready: d(x.ready),
    })),
    aliases: aliases?.map((a) => ({ alias: a.alias, project_id: a.projectId ?? null, deployment_id: a.deploymentId ?? a.deployment?.id ?? null, created: d(a.createdAt) })),
    domains: domains ? D : undefined,
  };
}

/** Grava o inventário de um escopo (dentro de uma transação aberta em `c`). */
export async function storeScope(c, inv, source, login) {
  const s = inv.scope;
  await c.query(
    `insert into vc_scopes (id, slug, name, kind, plan, role, created_at_vc, login_email, source, captured_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9, case when $9='mac' then now() end)
     on conflict (id) do update set slug=excluded.slug, name=excluded.name, kind=excluded.kind, plan=coalesce(excluded.plan, vc_scopes.plan),
       role=coalesce(excluded.role, vc_scopes.role), created_at_vc=coalesce(excluded.created_at_vc, vc_scopes.created_at_vc),
       login_email=coalesce(vc_scopes.login_email, excluded.login_email),
       captured_at=case when $9='mac' then now() else vc_scopes.captured_at end, updated_at=now()`,
    [s.id, s.slug, s.name, s.kind, s.plan ?? null, s.role ?? null, d(s.created), login ?? null, source]);
  const counts = { projetos: 0, deploys: 0, dominios: 0, aliases: 0, variaveis: 0 };
  if (inv.projects) {
    const ids = inv.projects.map((p) => p.id);
    await c.query("delete from vc_projects where scope_id=$1 and not (id = any($2))", [s.id, ids]);
    for (const p of inv.projects) {
      await c.query(
        `insert into vc_projects (id, scope_id, name, framework, node_version, git_type, git_repo, prod_branch, root_dir, prod_deploy_id, prod_url, prod_state, prod_at, prod_commit, prod_branch_used, created_at_vc, updated_at_vc)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
         on conflict (id) do update set scope_id=excluded.scope_id, name=excluded.name, framework=excluded.framework, node_version=excluded.node_version,
           git_type=excluded.git_type, git_repo=excluded.git_repo, prod_branch=excluded.prod_branch, root_dir=excluded.root_dir,
           prod_deploy_id=excluded.prod_deploy_id, prod_url=excluded.prod_url, prod_state=excluded.prod_state, prod_at=excluded.prod_at,
           prod_commit=excluded.prod_commit, prod_branch_used=excluded.prod_branch_used, created_at_vc=excluded.created_at_vc, updated_at_vc=excluded.updated_at_vc`,
        [p.id, s.id, p.name, p.framework ?? null, p.node_version ?? null, p.git_type, p.git_repo, p.prod_branch, p.root_dir ?? null,
         p.prod?.id ?? null, p.prod?.url ?? null, p.prod?.state ?? null, p.prod?.at ?? null, p.prod?.commit ?? null, p.prod?.branch ?? null, p.created, p.updated]);
      if (p.env) {
        await c.query("delete from vc_env where project_id=$1", [p.id]);
        for (const e of p.env) {
          await c.query("insert into vc_env (project_id, id, key, targets, env_type, git_branch, updated_at_vc) values ($1,$2,$3,$4,$5,$6,$7) on conflict do nothing",
            [p.id, e.id, e.key, e.targets, e.type, e.git_branch, e.updated]);
          counts.variaveis++;
        }
      }
      if (p.domains) {
        await c.query("delete from vc_project_domains where project_id=$1", [p.id]);
        for (const x of p.domains)
          await c.query("insert into vc_project_domains (project_id, name, redirect, git_branch, verified) values ($1,$2,$3,$4,$5) on conflict do nothing",
            [p.id, x.name, x.redirect, x.git_branch, x.verified]);
      }
      counts.projetos++;
    }
  }
  if (inv.deployments) {
    for (const x of inv.deployments) {
      await c.query(
        `insert into vc_deployments (id, scope_id, project_id, name, url, state, target, source, creator, branch, commit_msg, commit_sha, created_at, building_at, ready_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         on conflict (id) do update set state=excluded.state, ready_at=excluded.ready_at, target=excluded.target`,
        [x.id, s.id, x.project_id, x.name, x.url, x.state, x.target, x.source, x.creator, x.branch, x.commit_msg, x.commit_sha, x.created, x.building, x.ready]);
      counts.deploys++;
    }
    // guarda no máximo 60 deploys por projeto
    await c.query(`delete from vc_deployments where id in (select id from (select id, row_number() over (partition by project_id order by created_at desc) n from vc_deployments where scope_id=$1) t where n > 60)`, [s.id]);
  }
  if (inv.aliases) {
    await c.query("delete from vc_aliases where scope_id=$1", [s.id]);
    for (const a of inv.aliases) {
      await c.query("insert into vc_aliases (scope_id, alias, project_id, deployment_id, created_at_vc) values ($1,$2,$3,$4,$5) on conflict do nothing",
        [s.id, a.alias, a.project_id, a.deployment_id, a.created]);
      counts.aliases++;
    }
  }
  if (inv.domains) {
    await c.query("delete from vc_domains where scope_id=$1", [s.id]);
    for (const x of inv.domains) {
      await c.query(
        `insert into vc_domains (scope_id, name, verified, service_type, nameservers, intended_ns, misconfigured, configured_by, expires_at, renew, created_at_vc)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict do nothing`,
        [s.id, x.name, x.verified, x.service_type, x.nameservers, x.intended_ns, x.misconfigured, x.configured_by, x.expires, x.renew, x.created]);
      counts.dominios++;
    }
  }
  // liga projetos da Vercel aos projetos do HD pelo id em .vercel/project.json (feito na importação) ou pelo nome
  await c.query(`update vc_projects v set project_id = p.id from projects p where v.project_id is null and v.scope_id=$1 and (p.vercel_ids @> array[v.id] or p.slug = v.name)`, [s.id]);
  return counts;
}
