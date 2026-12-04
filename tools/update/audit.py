"""Check every scorecard on the site against the raw Cricsheet JSON: each batter's runs/balls must match the
ball-by-ball data, and each Cricsheet player id must always be shown under the same name.
Usage: python -I tools/update/audit.py <json dir> site"""
import base64, collections, glob, gzip, json, os, sys
SRC, SITE = sys.argv[1:3]
def card(d):
    out = []
    for inn in d['innings'][:2]:
        if inn.get('super_over'): continue
        reg = d['info'].get('registry', {}).get('people', {}); b = collections.OrderedDict()
        for ov in inn.get('overs', []):
            for dl in ov['deliveries']:
                for nm in (dl['batter'], dl['non_striker']): b.setdefault(nm, [0, 0])
                b[dl['batter']][0] += dl['runs']['batter']
                if 'wides' not in (dl.get('extras') or {}): b[dl['batter']][1] += 1
        out.append([(reg.get(n, n), n, r, f) for n, (r, f) in b.items()])
    return out
amb = []; votes = collections.defaultdict(collections.Counter); rows = []; stat_bad = []; nm = 0
for G, sd in (('m', 'sc'), ('w', 'wsc')):
    for f in sorted(glob.glob(os.path.join(SITE, sd, '*.txt'))):
        S = json.loads(gzip.decompress(base64.b64decode(open(f).read())))['sc']
        for mid, rec in S['M'].items():
            jp = os.path.join(SRC, mid + '.json')
            if not os.path.exists(jp): continue
            nm += 1; J = card(json.load(open(jp, encoding='utf-8')))
            for k, inn in enumerate(rec['i'][:len(J)]):
                if not inn: continue
                jb = J[k]
                for r in inn['b']:
                    name = S['names'][r[0]]
                    c = [x for x in jb if (x[2], x[3]) == (r[1], r[2])]
                    if len(c) > 1:
                        c2 = [x for x in c if x[1] == name]
                        if not c2: amb.append((sd, mid)); continue   # several batters with this exact line, renamed player
                        c = c2
                    if len(c) != 1:
                        stat_bad.append((sd, mid, k + 1, name, r[1], r[2])); continue
                    votes[c[0][0]][name] += 1; rows.append((sd, os.path.basename(f), mid, k + 1, c[0][0], c[0][1], name, r[1], r[2]))
best = {h: c.most_common(1)[0][0] for h, c in votes.items()}
bad = [r for r in rows if r[6] != best[r[4]]]
print('scorecards checked', nm, '| batter rows', len(rows) + len(stat_bad))
print('rows skipped as ambiguous (identical runs/balls and a renamed player):', len(amb))
print('rows whose runs/balls match no batter in the ball-by-ball data:', len(stat_bad))
for x in stat_bad[:10]: print('   ', x)
print('rows showing a different name than that player has elsewhere:', len(bad))
by = collections.Counter((r[1], r[2]) for r in bad)
for (f, mid), n in by.most_common(15): print('   ', f, mid, n, [(r[5], '->', r[6], r[7]) for r in bad if r[2] == mid][:3])
