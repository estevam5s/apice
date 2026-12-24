#!/usr/bin/env python3
"""Converte as linhas P|E|D|A|M lidas no navegador (ver README, "Login aberto no Chrome") no JSON de inventário.
Uso: linhas-para-inv.py linhas.txt TEAM_ID SLUG "Nome" EMAIL USERNAME CRIADO_MS > inv.json"""
import json, sys
f, team, slug, name, email, user, created = sys.argv[1:8]
n = lambda v: v or None
P, D, A, M = {}, [], [], []
for l in open(f, encoding='utf-8'):
    x = l.rstrip('\n').split('|')
    if x[0] == 'P':
        x += [''] * (18 - len(x))
        _, id, nm, fw, node, gt, gr, pid, purl, pat, pc, pb, cr, up, doms, st, pbr, root = x[:18]
        ds = []
        for dd in filter(None, doms.split(',')):
            dn, _, br = dd.partition('@'); dn, _, rd = dn.partition('>')
            ds.append({'name': dn, 'redirect': n(rd), 'git_branch': n(br), 'verified': True})
        P[id] = {'id': id, 'name': nm, 'framework': n(fw), 'node_version': n(node), 'root_dir': n(root), 'git_type': n(gt), 'git_repo': n(gr),
                 'prod_branch': n(pbr), 'prod': {'id': pid, 'url': purl, 'state': st or 'READY', 'at': n(pat), 'commit': n(pc), 'branch': n(pb)} if pid else None,
                 'created': n(cr), 'updated': n(up), 'env': [], 'domains': ds}
    elif x[0] == 'E':
        _, pj, key, tg, ty, upd = x[:6]
        P[pj]['env'].append({'id': f'{key}:{tg}', 'key': key, 'targets': tg.split(',') if tg else [], 'type': ty, 'git_branch': None, 'updated': n(upd)})
    elif x[0] == 'D':
        x += [''] * (14 - len(x))
        _, id, pj, nm, url, st, tg, src, br, msg, sha, cr, rd, by = x[:14]
        D.append({'id': id, 'project_id': n(pj), 'name': nm, 'url': url, 'state': st, 'target': n(tg), 'source': n(src), 'creator': n(by), 'branch': n(br),
                  'commit_msg': n(msg), 'commit_sha': n(sha), 'created': n(cr), 'building': None, 'ready': n(rd)})
    elif x[0] == 'A':
        A.append({'alias': x[1], 'project_id': n(x[2]), 'deployment_id': n(x[3]), 'created': n(x[4])})
    elif x[0] == 'M':
        _, dn, ver, svc, ns, ins, mis, cb, exp, ren, cr = x[:11]
        M.append({'name': dn, 'verified': ver == 'true', 'service_type': n(svc), 'nameservers': ns.split(',') if ns else [], 'intended_ns': ins.split(',') if ins else [],
                  'misconfigured': mis == 'true' if mis else None, 'configured_by': n(cb), 'expires': n(exp), 'renew': ren == 'true', 'created': n(cr)})
json.dump({'login': {'email': email, 'username': user, 'name': None},
           'scopes': [{'scope': {'id': team, 'slug': slug, 'name': name, 'kind': 'team', 'plan': 'hobby', 'role': 'OWNER', 'created': int(created)},
                       'projects': list(P.values()), 'deployments': D, 'aliases': A, 'domains': M, 'soft': []}]}, sys.stdout, ensure_ascii=False)
print(f'{len(P)} projetos, {sum(len(p["env"]) for p in P.values())} variáveis, {len(D)} deploys, {len(A)} aliases, {len(M)} domínios', file=sys.stderr)
