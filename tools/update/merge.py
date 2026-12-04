"""Step 3 of the match update: append the new matches (work/new_ids.json) to the site's data files without
touching any match already there. Run after extract.py and pipeline_scripts t20_build/compact/wp/packs in <work dir>.
Updates: ch/[w_]c_<league>.bin (matches, venues, Elo, luck, comebacks, collapses, WPA leaders, teams),
the inline core chunk in index.html (leagues, league-year rows, teams, players, global WPA leaders),
ps/<g>x.txt (match index) and sc|wsc/<league>.txt (scorecards).
Names (players, teams, venues) are matched by text; new ones are appended so existing indices stay valid.
Usage: python -I tools/update/merge.py <work dir> <m|w> <site dir> [refresh_ids.json]
Optional refresh list: match ids already on the site to replace with the rerun version (used once to fix win chances
for first innings past 300 runs, see the grid fix in pipeline_scripts/t20_wp.py)."""
import base64, collections, gzip, json, os, pickle, re, sys
import numpy as np, pandas as pd
WD, G, SITE = [os.path.abspath(a) if i != 1 else a for i, a in enumerate(sys.argv[1:4])]
HERE = os.path.dirname(os.path.abspath(__file__)); PIPE = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'pipeline_scripts')
os.chdir(WD)
NEW = set(json.load(open('new_ids.json')))
REF = set(json.load(open(sys.argv[4]))) if len(sys.argv) > 4 else set()
ADD = NEW | REF
packs = pickle.load(open('t20_packs_raw.pkl', 'rb')); maps = pickle.load(open('t20_maps.pkl', 'rb')); names = pickle.load(open('t20_names.pkl', 'rb'))
P, TEAMS = maps['players'], maps['teams']
W = pickle.load(open('t20_swings.pkl', 'rb'))
B62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
pre = 'w_' if G == 'w' else ''
enc64 = lambda o: base64.b64encode(gzip.compress(json.dumps(o, separators=(',', ':'), ensure_ascii=False, allow_nan=False).encode(), 9)).decode()
dec64 = lambda s: json.loads(gzip.decompress(base64.b64decode(s.strip())))

# ---------- core (inline in index.html) ----------
HTML = os.path.join(SITE, 'index.html'); html = open(HTML, encoding='utf-8').read()
cid = 'ch-' + pre + 'core'
mm = re.search(r'(<script type="text/plain" id="%s">)(.*?)(</script>)' % cid, html, re.S)
core = dec64(mm.group(2))
tidx = {t: i for i, t in enumerate(core['teams'])}
pidx = {}
for i, n in enumerate(core['players']): pidx.setdefault(n, i)
AB = {'United States of America': 'USA', 'United Arab Emirates': 'UAE', 'South Africa': 'SA', 'New Zealand': 'NZ', 'West Indies': 'WI', 'Sri Lanka': 'SL', 'Papua New Guinea': 'PNG', 'Hong Kong': 'HK', 'Saudi Arabia': 'KSA', 'Isle of Man': 'IOM'}
def ab(n):
    if n in AB: return AB[n]
    w = [x for x in re.split(r'[\s\-]+', n) if x and x[0].isalpha()]
    return (''.join(x[0] for x in w)[:4] if len(w) >= 2 else n[:3]).upper()
# Cricsheet sometimes renames players between downloads (e.g. "Salil Arora" -> "S Arora"). Learn the name the
# site already uses for each registry id by lining up rerun matches with the same matches on the site.
# Only performer rows whose runs/balls (or wickets/runs) agree are used, and each id takes its most common name.
# (Key-moment lists are NOT used: they are ordered by model swing, which shifts when the model is refit.)
HV = collections.defaultdict(collections.Counter)
for c, lst in packs.items():
    path = os.path.join(SITE, 'ch', pre + 'c_' + c.replace(' ', '_') + '.bin')
    if not os.path.exists(path): continue
    S0 = {x['id']: x for x in json.loads(gzip.decompress(open(path, 'rb').read()))['m']}
    for x in lst:
        s = S0.get(x['id'])
        if not s or x['id'] in NEW: continue
        for a, b in zip(x['pf'], s['pf']):
            for ra, rb in zip(a, b):
                if ra[0] >= 0 and rb[0] >= 0 and ra[1:] == rb[1:]: HV[P[ra[0]]][core['players'][rb[0]]] += 1
H = {h: c.most_common(1)[0][0] for h, c in HV.items()}
pname = lambda r: H.get(P[r]) or names.get(P[r], P[r])
rev = {}
for h, n in names.items(): rev.setdefault(n, h)
fixname = lambda n: H.get(rev.get(n), n) if n else n   # player-of-the-match text -> site spelling
def ST(r):  # rerun team index -> site team index
    if r is None or r < 0: return -1
    n = TEAMS[int(r)]
    if n not in tidx: tidx[n] = len(core['teams']); core['teams'].append(n); core['ab'].append(ab(n))
    return tidx[n]
def SP(r):  # rerun player index -> site player index
    if r is None or r < 0: return -1
    n = pname(int(r))
    if n not in pidx: pidx[n] = len(core['players']); core['players'].append(n)
    return pidx[n]

# ---------- league chunks ----------
def chunk_path(c): return os.path.join(SITE, 'ch', pre + 'c_' + c.replace(' ', '_') + '.bin')
done = collections.Counter(); touched = set()
CHK = {}
for c, lst in packs.items():
    new = [x for x in lst if x['id'] in ADD]
    if not new: continue
    path = chunk_path(c)
    if not os.path.exists(path): print('  no chunk for league', c, '- skipped', len(new)); continue
    o = json.loads(gzip.decompress(open(path, 'rb').read()))
    o['m'] = [x for x in o['m'] if x['id'] not in REF]
    have = {x['id'] for x in o['m']}
    vi = {v: i for i, v in enumerate(o['venues'])}
    for x in new:
        if x['id'] in have: continue
        x = dict(x)
        raw_p = x['p']
        x['t1'], x['t2'], x['tw'] = ST(x['t1']), ST(x['t2']), ST(x['tw'])
        x['w'] = ST(x['w']) if x['w'] >= 0 else -1
        x['pf'] = [[[SP(r[0]), r[1], r[2]] for r in inn] for inn in x['pf']]
        x['m'] = [[q[0], SP(q[1]), SP(q[2]), q[3], q[4]] for q in x['m']]
        v = x['v'] or ''
        if v not in vi: vi[v] = len(o['venues']); o['venues'].append(v)
        x['v'] = vi[v]
        x['p'] = ''.join(B62[min(61, round(int(raw_p[i:i + 2], 36) / 1000 * 61))] for i in range(0, len(raw_p), 2))
        x['pom'] = fixname(x['pom'])
        x.pop('um', None); x['lu'] = None if x['lu'] is None else round(x['lu'], 3)
        x['_q'] = None if not raw_p else np.array([int(raw_p[i:i + 2], 36) / 1000 for i in range(0, len(raw_p), 2)])
        o['m'].append(x); done[c] += 1
    ms = o['m']; ms.sort(key=lambda x: (x['d'], x['id']))
    # Elo (same rules as t20_final.py)
    R = collections.defaultdict(lambda: 1500.0); ser = collections.defaultdict(list); seas = []; prev = None; hit = []
    for k, x in enumerate(ms):
        if x['s'] != prev:
            for t in list(R): R[t] = 1500 + 0.75 * (R[t] - 1500)
            seas.append([k, x['s']]); prev = x['s']
        if x['r'] == 'no result' or x['w'] < 0: continue
        a, b = x['t1'], x['t2']; ea = 1 / (1 + 10 ** ((R[b] - R[a]) / 400)); y = 1.0 if x['w'] == a else 0.0
        if k > 100: hit.append((ea > .5) == (y == 1))
        R[a] += 8 * (y - ea); R[b] -= 8 * (y - ea); ser[a].append([k, round(R[a])]); ser[b].append([k, round(R[b])])
    keep = [t for t in ser if len(ser[t]) >= 25]
    o['elo'] = dict(series={str(t): ser[t] for t in keep}, seasons=seas, acc=round(float(np.mean(hit)), 3) if hit else None, n=len(ms), final={str(t): round(R[t]) for t in keep})
    # luck
    lk = collections.defaultdict(lambda: [0, 0.0, 0, 0])
    for x in ms:
        if x['lu'] is None or x['dl'] or x['r'] not in ('runs', 'wickets') or x['w'] < 0: continue
        e = x['lu']; cw = 1.0 if x['w'] == x['t2'] else 0.0
        for team, exp, act in ((x['t2'], e, cw), (x['t1'], 1 - e, 1 - cw)):
            a = lk[team]; a[0] += 1; a[1] += act - exp
            if act == 1 and exp < .15: a[2] += 1
            if act == 0 and exp > .85: a[3] += 1
    o['luck'] = sorted([[t, v[0], round(v[1], 2), v[2], v[3]] for t, v in lk.items() if v[0] >= 20], key=lambda r: -r[2])
    # comebacks / collapses: old entries kept, new matches added, then re-ranked
    cb = [] if REF else list(o['cb']); col = [] if REF else list(o['col'])   # with replacements, rank every match again
    for x in ms:
        q = x.pop('_q', None)
        if q is None and REF and x['p']: q = np.array([B62.index(ch) / 61 for ch in x['p']])
        if q is None or x['dl'] or x['r'] not in ('runs', 'wickets') or x['w'] < 0: continue
        n1 = x['n1']; w1 = x['w'] == x['t1']; qw = q if w1 else 1 - q
        i = int(np.argmin(qw[1:])) + 1; cb.append([x['id'], x['w'], round(float(qw[i]) * 1000), i])
        best = None
        for team, qt in ((x['t1'], q), (x['t2'], 1 - q)):
            for base, end in ((0, n1), (n1, len(q) - 1)):
                for a in range(base, end - 1, 2):
                    b = min(end, a + 24); j = a + 1 + int(np.argmin(qt[a + 1:b + 1])); dr = qt[a] - qt[j]
                    if best is None or dr > best[0]: best = (dr, team, a, j, qt[a], qt[j])
        if best and best[0] >= .30: col.append([x['id'], best[1], round(float(best[0]) * 1000), best[2], best[3], round(float(best[4]) * 1000), round(float(best[5]) * 1000)])
    cb.sort(key=lambda r: r[2]); col.sort(key=lambda r: -r[2]); o['cb'] = cb[:40]; o['col'] = col[:40]
    # WPA leaders for this league
    Wc = W[W.comp == c]; minb = 500 if len(ms) > 600 else 250 if len(ms) > 200 else 120
    bt = Wc.groupby('bat').agg(w=('sw', 'sum'), b=('lg', 'sum'), n=('mid', 'nunique')); bt = bt[bt.b >= minb].sort_values('w', ascending=False)
    bo = Wc.assign(x=-Wc.sw).groupby('bowl').agg(w=('x', 'sum'), b=('lg', 'sum'), n=('mid', 'nunique')); bo = bo[bo.b >= minb].sort_values('w', ascending=False)
    L = lambda df: [[SP(i), round(float(r.w), 2), int(r.b), int(r.n)] for i, r in df.iterrows()]
    o['lead'] = dict(bat=L(bt.head(20)), bow=L(bo.head(20)), batLow=L(bt.tail(10)), bowLow=L(bo.tail(10)))
    o['teams'] = sorted({x['t1'] for x in ms} | {x['t2'] for x in ms})
    CHK[c] = o; touched.add(c)
    for r in core['comps']:
        if r['c'] == c:
            r.update(n=len(ms), y0=int(ms[0]['d'][:4]), y1=int(ms[-1]['d'][:4]), teams=len(o['teams']), a1=round(float(np.mean([x['t'][0] for x in ms if not x['dl']])), 1))
core['comps'].sort(key=lambda r: -r['n'])

# ---------- league-year rows (same code as t20_final.py), replaced only for league-years with new matches ----------
src = open(os.path.join(PIPE, 't20_final.py'), encoding='utf-8').read()
part = src[:src.index('# ---------- per-comp extras')]
ns = {}; exec(compile(part, 't20_final.py', 'exec'), ns)
newly = {(c, int(x['d'][:4])) for c, lst in packs.items() for x in lst if x['id'] in NEW}
rows = {(r['c'], r['y']): r for r in core['ly']}
for r in ns['ly']:
    if (r['c'], r['y']) in newly and r['c'] in touched: rows[(r['c'], r['y'])] = r
core['ly'] = sorted(rows.values(), key=lambda r: (r['c'], r['y']))
# global WPA leaders
comps = {r['c'] for r in core['comps']}
Wg = W[W.comp.isin(comps)]
bt = Wg.groupby('bat').agg(w=('sw', 'sum'), b=('lg', 'sum'), n=('mid', 'nunique')); bt = bt[bt.b >= 1500].sort_values('w', ascending=False)
bo = Wg.assign(x=-Wg.sw).groupby('bowl').agg(w=('x', 'sum'), b=('lg', 'sum'), n=('mid', 'nunique')); bo = bo[bo.b >= 1500].sort_values('w', ascending=False)
core['glob'] = dict(bat=[[SP(i), round(float(r.w), 2), int(r.b), int(r.n)] for i, r in bt.head(30).iterrows()], bow=[[SP(i), round(float(r.w), 2), int(r.b), int(r.n)] for i, r in bo.head(30).iterrows()])

# ---------- match index ps/<g>x.txt (same rules as mx.py) ----------
MXP = os.path.join(SITE, 'ps', G + 'x.txt'); MXD = dec64(open(MXP).read()); mx = MXD['mx']
mx['rows'] = [r for r in mx['rows'] if r[0] not in REF]
mhave = {r[0] for r in mx['rows']}
mteam = {t: i for i, t in enumerate(mx['teams'])}; mven = {v: i for i, v in enumerate(mx['venues'])}; mcomp = {c: i for i, c in enumerate(mx['comps'])}
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'
def shape(q, w, th, lc):
    o = q if w != 2 else 1 - q
    n = len(o); minw = o[max(3, int(n * .1)):].min(); win = np.abs(o[int(n * .65):int(n * .92)] - .5).max()
    if win < .3 and th >= 40: return 3
    if minw <= .22 and o[-1] > .9: return 1
    if lc >= 3: return 2
    dec_i = np.argmax(o > .85) if (o > .85).any() else n
    if (o[dec_i:] > .8).all() and dec_i < n * .5: return 4
    if minw >= .4: return 0
    return 5
def MT(r):
    n = TEAMS[int(r)]
    if n not in mteam: mteam[n] = len(mx['teams']); mx['teams'].append(n)
    return mteam[n]
nmx = 0
for c, lst in packs.items():
    if c not in touched: continue
    if c not in mcomp: mcomp[c] = len(mx['comps']); mx['comps'].append(c)
    for m in lst:
        if m['id'] not in ADD or m['id'] in mhave or not m.get('p'): continue
        q = np.array([int(m['p'][i:i + 2], 36) / 1000 for i in range(0, len(m['p']), 2)])
        if len(q) < 8: continue
        idx = np.linspace(0, len(q) - 1, 24).round().astype(int); cv = ''.join(B36[min(35, int(round(q[i] * 35)))] for i in idx)
        w = 1 if m['w'] == m['t1'] else 2 if m['w'] == m['t2'] else 0
        res = m['r']; mg = m['mg']; t = m['t']; pom = fixname(m.get('pom') or ''); star = pom; st = ''
        cand = []
        for inn in m['pf']:
            for e in inn[:2]: cand.append((e[1], 'bat', pname(e[0]), f'{e[1]} ({e[2]})'))
            for e in inn[2:3]: cand.append((e[1] * 14 - e[2] * .05, 'bowl', pname(e[0]), f'{e[1]}/{e[2]}'))
        if pom:
            for x in cand:
                if x[2] == pom: st = x[3]; break
        elif cand:
            x = max(cand, key=lambda y: y[0]); star = x[2]; st = x[3]
        v = m['v'] or ''
        if v not in mven: mven[v] = len(mx['venues']); mx['venues'].append(v)
        mx['rows'].append([int(m['id']), mcomp[c], int(m['d'].replace('-', '')), MT(m['t1']), MT(m['t2']), w, t[0], t[1], t[2], t[3],
                           0 if res == 'tie' else 1 if res == 'no result' else 2 if res == 'runs' else 3 if res == 'wickets' else 4,
                           (int(mg) if mg is not None and mg == mg else 0), int(m['dl']), int(m['th']), int(m['lc']), star, st, cv,
                           shape(q, w, m['th'], m['lc']), mven[v], int(m['n1']), int(m['tb'])])
        nmx += 1
mx['rows'].sort(key=lambda r: (r[2], r[0]))

# ---------- scorecards (sc.py restricted to the new matches) ----------
scs = open(os.path.join(PIPE, 'sc.py'), encoding='utf-8').read()
scs = scs.replace("d=d[d.inn.isin([1,2])]", "d=d[d.inn.isin([1,2])&d.mid.isin(NEW)]", 1)
scs = scs[:scs.index('tot=0;res={}')]
assert 'names.get(P[p],P[p])' in scs
scs = scs.replace('names.get(P[p],P[p])', 'PN(p)').replace('KI={k:i for i,k in enumerate(K)};', 'KI=collections.defaultdict(lambda:-99,{k:i for i,k in enumerate(K)});')  # women have no "handled the ball"
sns = {'NEW': list(ADD), 'PN': pname}; exec(compile(scs, 'sc.py', 'exec'), sns)
K = maps['kinds']; nsc = 0
for c, C in sns['chunks'].items():
    if c not in touched: continue
    sp = os.path.join(SITE, 'wsc' if G == 'w' else 'sc', c.replace(' ', '_') + '.txt')
    S = dec64(open(sp).read())['sc']
    sidx = {}
    for i, n in enumerate(S['names']): sidx.setdefault(n, i)
    kidx = {k: i for i, k in enumerate(S['K'])}
    def SN(i):
        if i is None or i < 0: return -1
        n = C['names'][i]
        if n not in sidx: sidx[n] = len(S['names']); S['names'].append(n)
        return sidx[n]
    def SK(k):
        if k < 0: return -1
        n = K[k]
        if n not in kidx: kidx[n] = len(S['K']); S['K'].append(n)
        return kidx[n]
    for mid, rec in C['M'].items():
        if mid in S['M'] and int(mid) not in REF: continue
        for inn in rec['i']:
            if not inn: continue
            inn['b'] = [[SN(r[0])] + r[1:5] + [SK(r[5]), SN(r[6]), SN(r[7])] + r[8:] for r in inn.get('b', [])]
            if 'w' in inn: inn['w'] = [[SN(r[0])] + r[1:] for r in inn['w']]
            if 'f' in inn: inn['f'] = [[r[0], r[1], SN(r[2]), r[3]] for r in inn['f']]
            if 'p' in inn: inn['p'] = [r[:2] + sum(([SN(r[k]), r[k + 1], r[k + 2]] for k in range(2, len(r), 3)), []) for r in inn['p']]
        S['M'][mid] = rec; nsc += 1
    open(sp, 'w').write(enc64({'sc': S}))

# ---------- write ----------
for c, o in CHK.items():
    open(chunk_path(c), 'wb').write(gzip.compress(json.dumps(o, separators=(',', ':'), ensure_ascii=False, allow_nan=False).encode(), 9))
open(MXP, 'w').write(enc64(MXD))
html = html[:mm.start(2)] + enc64(core) + html[mm.end(2):]
open(HTML, 'w', encoding='utf-8', newline='\n').write(html)
print(G, 'added matches', dict(done), 'total', sum(done.values()), '| match index +', nmx, '| scorecards +', nsc, '| players', len(core['players']), 'teams', len(core['teams']))
