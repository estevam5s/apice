import "server-only";
import { q } from "./db";

export type Issue = {
  level: "bad" | "warn" | "info";
  kind: string;
  title: string;
  detail: string;
  href: string;
  scope_id?: string | null;
};

const FAIL = ["ERROR", "CANCELED"];

/** Tudo o que merece atenção, do mais grave ao menos grave. */
export async function issues(): Promise<Issue[]> {
  const out: Issue[] = [];
  const P = await q<any>(
    `select v.*, s.name scope_name, s.slug scope_slug, p.name local_name, p.local_path, p.repo_url
       from vc_projects v join vc_scopes s on s.id=v.scope_id left join projects p on p.id=v.project_id`);

  for (const p of P) {
    const href = `/painel/projetos-vercel/${p.id}`;
    if (p.prod_state && FAIL.includes(p.prod_state))
      out.push({ level: "bad", kind: "deploy_falhou", title: `${p.name}: produção com erro`, detail: `O último deploy de produção terminou como ${p.prod_state}. O site continua no deploy anterior, se houver.`, href, scope_id: p.scope_id });
    if (!p.prod_deploy_id)
      out.push({ level: "warn", kind: "sem_producao", title: `${p.name}: sem deploy de produção`, detail: "O projeto existe na Vercel, mas nunca foi publicado em produção.", href, scope_id: p.scope_id });
    if (p.live_status === 404 && !p.framework)
      out.push({ level: "info", kind: "raiz_404", title: `${p.name}: página inicial 404`, detail: "Projeto sem framework, provavelmente só API. Confira se a rota de saúde responde.", href, scope_id: p.scope_id });
    else if (p.live_status && (p.live_status >= 500 || p.live_status === 404))
      out.push({ level: "bad", kind: "site_fora", title: `${p.name}: site responde ${p.live_status}`, detail: "A página inicial do domínio principal não abriu na última verificação.", href, scope_id: p.scope_id });
    if (p.live_status === 0 && p.live_checked_at)
      out.push({ level: "bad", kind: "site_fora", title: `${p.name}: site não respondeu`, detail: "Sem resposta em 12 segundos na última verificação.", href, scope_id: p.scope_id });
    if (!p.git_repo)
      out.push({ level: "info", kind: "sem_git", title: `${p.name}: sem Git ligado`, detail: "Push no GitHub não publica este projeto. O deploy é só pelo CLI (vercel --prod).", href, scope_id: p.scope_id });
    if (!p.project_id)
      out.push({ level: "info", kind: "sem_pasta", title: `${p.name}: sem pasta no HD`, detail: "Nenhum projeto do HD tem .vercel/project.json apontando para este projeto.", href, scope_id: p.scope_id });
  }

  // aliases que não seguiram o último deploy de produção (o "alias secundário que não segue o --prod")
  const stale = await q<any>(
    `select a.alias, a.deployment_id, v.id, v.name, v.prod_deploy_id, v.scope_id
       from vc_aliases a join vc_projects v on v.id=a.project_id
       join vc_project_domains d on d.project_id=v.id and d.name=a.alias and d.redirect is null and d.git_branch is null
      where v.prod_deploy_id is not null and a.deployment_id is not null and a.deployment_id <> v.prod_deploy_id`);
  for (const a of stale)
    out.push({ level: "bad", kind: "alias_atrasado", title: `${a.alias} não aponta para a produção atual`, detail: `O domínio de ${a.name} ainda serve um deploy antigo. Rode vercel alias set com o deploy de produção.`, href: `/painel/projetos-vercel/${a.id}`, scope_id: a.scope_id });

  // variáveis que existem no .env do HD e faltam na produção da Vercel
  const miss = await q<any>(
    `select v.id, v.name, v.scope_id, array_agg(distinct l.key order by l.key) keys
       from vc_projects v join local_env l on l.project_id = v.project_id
      where (l.key like 'NEXT\\_PUBLIC\\_%' or l.key like 'VITE\\_%' or l.key in ('DATABASE_URL','SUPABASE_SERVICE_ROLE_KEY','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','TURNSTILE_SECRET_KEY'))
        and exists (select 1 from vc_env e where e.project_id=v.id)
        and not exists (select 1 from vc_env e where e.project_id=v.id and e.key=l.key and 'production' = any(e.targets))
      group by 1,2,3`);
  for (const m of miss)
    out.push({ level: "warn", kind: "env_faltando", title: `${m.name}: ${m.keys.length} variável(is) do HD fora da produção`, detail: m.keys.slice(0, 6).join(", ") + (m.keys.length > 6 ? "…" : ""), href: `/painel/projetos-vercel/${m.id}?aba=variaveis`, scope_id: m.scope_id });

  const doms = await q<any>("select d.*, s.name scope_name from vc_domains d join vc_scopes s on s.id=d.scope_id");
  for (const d of doms) {
    const href = `/painel/dominios?q=${encodeURIComponent(d.name)}`;
    if (d.misconfigured) out.push({ level: "bad", kind: "dominio_dns", title: `${d.name}: DNS mal configurado`, detail: "A Vercel diz que o domínio não aponta para ela.", href, scope_id: d.scope_id });
    if (d.verified === false) out.push({ level: "warn", kind: "dominio_verificar", title: `${d.name}: domínio não verificado`, detail: "Falta o registro TXT de verificação.", href, scope_id: d.scope_id });
    if (d.expires_at && new Date(d.expires_at).getTime() - Date.now() < 45 * 864e5)
      out.push({ level: d.renew ? "info" : "warn", kind: "dominio_vence", title: `${d.name} vence em breve`, detail: d.renew ? "Renovação automática ligada." : "Renovação automática desligada.", href, scope_id: d.scope_id });
  }
  const scopes = await q<any>("select id, name, source, token_enc, captured_at, last_sync_status, last_sync_error from vc_scopes");
  for (const s of scopes) {
    if (!s.token_enc && s.captured_at && Date.now() - new Date(s.captured_at).getTime() > 14 * 864e5)
      out.push({ level: "info", kind: "leitura_velha", title: `${s.name}: leitura com mais de 14 dias`, detail: "Time sem token: leia de novo pelo Mac ou cadastre um token.", href: `/painel/times/${s.id}`, scope_id: s.id });
    if (s.last_sync_status === "erro")
      out.push({ level: "bad", kind: "token_erro", title: `${s.name}: leitura pela API falhou`, detail: s.last_sync_error ?? "", href: `/painel/times/${s.id}`, scope_id: s.id });
  }
  const rank = { bad: 0, warn: 1, info: 2 } as const;
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}
