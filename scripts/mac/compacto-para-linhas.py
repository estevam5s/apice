# Expande as linhas compactas lidas no navegador (#i = projeto, ~ = sufixo, G = grupo de variáveis, D/A com id sem "dpl_").
import re, sys
ids_f, c_f, suf, out_f = sys.argv[1:5]
ids = {l.split()[0]: 'prj_' + l.split()[1].replace('.', '') for l in open(ids_f) if l.strip()}
names = {}
rows = []
for l in open(c_f, encoding='utf-8'):
    l = l.rstrip('\n')
    if not l: continue
    l = re.sub(r'#(\d+)', lambda m: ids[m.group(1)], l).replace('~', suf)
    rows.append(l.split('|'))
for f in rows:
    if f[0] == 'P': names[f[1]] = f[2]
out = []
for f in rows:
    if f[0] == 'G':
        for k in f[4].split():
            for t in f[2].split(';'): out.append('|'.join(['E', f[1], k, t, f[3], '']))
    elif f[0] == 'D':
        _, id, pj, url, st, tg, src, br, msg, sha, cr, rd = f[:12]
        out.append('|'.join(['D', 'dpl_' + id, pj, names.get(pj, ''), url, st, '' if tg == '-' else tg, src, br, msg, sha, cr, rd, '']))
    elif f[0] == 'A':
        out.append('|'.join(['A', f[1], f[2], 'dpl_' + f[3] if f[3] else '', f[4]]))
    else: out.append('|'.join(f))
open(out_f, 'w').write('\n'.join(out) + '\n')
