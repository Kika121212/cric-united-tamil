"""Build site/ps/mss.txt: SMAT 2026/27 stats for Indian players on the IPL 2027 auction list, and the latest
domestic season for overseas players. Used by More > Auction form guide > "Stats table" (ui22 in src/app.js).

Usage: python -I tools/form/build_stats.py <work dir> <unzipped Cricsheet json dir>
  work dir = a pipeline dir whose player index equals the site's g (tools/rebuild output, e.g. D:/Claude/rb/out/pipeline),
  so bowling type and batting hand come from the site's own style shard (ps/ms.txt); auction-list styles fill gaps.
Player matching is exactly the one in build_form.py (its code is reused up to the playing-XI section).

Per player the shard keeps cubes the app filters on the fly:
  B: batting by [phase, bowler type] -> runs, balls, outs, 4s, 6s, dots   (type 0-5 = CATS 8-13 in pmeta, 6 = unknown)
  W: bowling by [phase, batter hand] -> balls, runs, wkts, dots, 4s, 6s, wides, no-balls   (hand 0 = left, 1 = right, 2 = unknown)
plus innings-level numbers that only make sense unfiltered (30s/50s/100s, 3/4/5-fers, best, maidens, fielding)."""
import sys, os, re, json, gzip, base64, collections
import numpy as np, pandas as pd
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'build_form.py'), encoding='utf-8').read()
exec(src[:src.index('# ---------------------------------------------------------------- playing XIs')])

DOM = {'Australia': ['BBL'], 'England': ['Blast', 'Hundred'], 'South Africa': ['CSA T20', 'SA20'], 'New Zealand': ['SuperSmash'], 'West Indies': ['CPL'],
       'Sri Lanka': ['SL Major Clubs', 'LPL'], 'USA': ['MLC'], 'Pakistan': ['PSL'], 'Bangladesh': ['BPL'], 'Ireland': ['Ireland IP']}
mall = pd.read_pickle(L('t20_matches2.pkl'))
def latest(comp):
    """SMAT: the newest season. Overseas domestic competitions: every match in the form guide's 12-month window."""
    x = mall[mall.comp == comp]
    if comp != 'SMAT': x = x[(x.date >= W0) & (x.date <= END)]
    if not len(x): return None, set()
    if comp == 'SMAT':
        s = x.sort_values('date').season.iloc[-1]; x = x[x.season == s]
    ss = sorted(x.season.unique())
    return (ss[0] if len(ss) == 1 else ss[0] + ' – ' + ss[-1]), set(x.mid)
SEAS = {}
for c in {'SMAT', *[c for v in DOM.values() for c in v]}:
    s, ids = latest(c)
    if s: SEAS[c] = (s, ids)
print({c: (s, len(i)) for c, (s, i) in SEAS.items()})

# ---- styles by player index (= site g); auction list fills players the site has no style for
st = json.loads(gzip.decompress(base64.b64decode(open(J('site', 'ps', 'ms.txt')).read())))['st']
GRP = {}; HAND = {}
for g, r in enumerate(st['r']):
    if r[3] is not None and r[3] >= 0: GRP[g] = r[3]
    if r[0] in (1, 2): HAND[g] = 0 if r[0] == 1 else 1
def grp_from_text(s):
    s = (s or '').lower()
    if not s: return None
    if 'chinaman' in s or ('left' in s and ('wrist' in s or 'unorthodox' in s)): return 5
    if 'left' in s and ('orthodox' in s or 'slow' in s): return 4
    if 'leg' in s: return 3
    if 'off' in s: return 2
    if 'left' in s: return 1
    return 0
filled = 0
for r in rows:
    p = match.get(r['sr'])
    if p is None: continue
    if p not in GRP and grp_from_text(r['bowl']) is not None: GRP[p] = grp_from_text(r['bowl']); filled += 1
    if p not in HAND and r['bat'] in ('LHB', 'RHB'): HAND[p] = 0 if r['bat'] == 'LHB' else 1

ret = {KI[k] for k in ('retired hurt', 'retired not out') if k in KI}
out = {}
full = pd.DataFrame({k: Z[k] for k in cols})
for r in rows:
    p = match.get(r['sr'])
    if p is None: continue
    comps = ['SMAT'] if r['country'] == 'India' else DOM.get(r['country'], [])
    ids = set().union(*[SEAS[c][1] for c in comps if c in SEAS]) if comps else set()
    x = full[full.mid.isin(ids) & ((full.bat == p) | (full.ns == p) | (full.bowl == p) | (full.fld == p) | (full.pout == p))]
    if not len(x): continue
    mids = set(x.mid)
    y = full[full.mid.isin(mids)].copy()
    tb = y.mid.map(mall.set_index('mid').tb)
    y['ph'] = np.where(y.lg_b < tb * 0.3, 0, np.where(y.lg_b >= tb * 0.75, 2, 1))
    y['bg'] = y.bowl.map(lambda q: GRP.get(int(q), 6)); y['bh'] = y.bat.map(lambda q: HAND.get(int(q), 2))
    y['face'] = (y.xt != 1).astype(int); y['conc'] = np.where(y.xt.isin([3, 4, 5]), 0, y.rt)
    y['f4'] = (y.rb == 4).astype(int); y['s6'] = (y.rb == 6).astype(int)
    y['dotb'] = ((y.face == 1) & (y.rb == 0)).astype(int); y['dotw'] = ((y.legal == 1) & (y.conc == 0)).astype(int)
    y['bwk'] = ((y.wkt == 1) & ~y.wkind.isin(NOTBOWL)).astype(int)
    o = {}
    # batting
    bb = y[y.bat == p]; outs = y[(y.wkt == 1) & (y.pout == p) & ~y.wkind.isin(ret)]
    played = mids
    inns = set(zip(bb.mid, bb.inn)) | set(zip(y[y.ns == p].mid, y[y.ns == p].inn))
    if inns:
        cube = bb.groupby(['ph', 'bg']).agg(r=('rb', 'sum'), b=('face', 'sum'), f4=('f4', 'sum'), s6=('s6', 'sum'), dot=('dotb', 'sum'))
        oc = outs.groupby(['ph', 'bg']).size()
        B = [[int(a), int(g), int(v.r), int(v.b), int(oc.get((a, g), 0)), int(v.f4), int(v.s6), int(v['dot'])] for (a, g), v in cube.iterrows()]
        for (a, g), n in oc.items():
            if (a, g) not in cube.index: B.append([int(a), int(g), 0, 0, int(n), 0, 0, 0])
        per = bb.groupby(['mid', 'inn']).rb.sum().reindex(list(inns), fill_value=0)
        dis = set(zip(outs.mid, outs.inn))
        hs = max(per.items(), key=lambda kv: (kv[1], (kv[0] not in dis))) if len(per) else None
        o['B'] = B
        o['bat'] = dict(i=len(inns), no=len(inns - dis), hs=[int(hs[1]), int(hs[0] not in dis)] if hs else None,
                        c30=int(((per >= 30) & (per < 50)).sum()), c50=int(((per >= 50) & (per < 100)).sum()), c100=int((per >= 100).sum()),
                        d0=int(sum(1 for k, v in per.items() if v == 0 and k in dis)))
    # bowling
    ww = y[y.bowl == p]
    if len(ww):
        cube = ww.groupby(['ph', 'bh']).agg(b=('legal', 'sum'), r=('conc', 'sum'), w=('bwk', 'sum'), dot=('dotw', 'sum'), f4=('f4', 'sum'), s6=('s6', 'sum'),
                                             wd=('xt', lambda s: int((s == 1).sum())), nb=('xt', lambda s: int((s == 2).sum())))
        o['W'] = [[int(a), int(h)] + [int(v[k]) for k in ('b', 'r', 'w', 'dot', 'f4', 's6', 'wd', 'nb')] for (a, h), v in cube.iterrows()]
        pi = ww.groupby(['mid', 'inn']).agg(w=('bwk', 'sum'), r=('conc', 'sum'))
        ov = ww.groupby(['mid', 'inn', 'over']).agg(b=('legal', 'sum'), r=('conc', 'sum'))
        best = pi.sort_values(['w', 'r'], ascending=[False, True]).iloc[0]
        o['bowl'] = dict(i=len(pi), w3=int((pi.w == 3).sum()), w4=int((pi.w == 4).sum()), w5=int((pi.w >= 5).sum()),
                         best=[int(best.w), int(best.r)], md=int(((ov.b >= 6) & (ov.r == 0)).sum()))
    fk = y[(y.wkt == 1) & (y.fld == p)]
    o['f'] = [int((fk.wkind == KI.get('caught')).sum()) + int(((y.wkt == 1) & (y.bowl == p) & (y.wkind == KI.get('caught and bowled', -9))).sum()),
              int((fk.wkind == KI.get('stumped')).sum()), int((fk.wkind == KI.get('run out')).sum())]
    o['m'] = len(played)
    used = sorted({mall.set_index('mid').comp[i] for i in played})
    o['src'] = ' · '.join(f'{c} {SEAS[c][0]}' for c in used)
    out[str(r['sr'])] = o

TYPES = ['Right-arm pace', 'Left-arm pace', 'Off-spin', 'Leg-spin', 'Left-arm orthodox', 'Left-arm wrist-spin', 'Unknown type']
res = {'ss': {'P': out, 'types': TYPES, 'seasons': {c: s for c, (s, _) in SEAS.items()}, 'dom': DOM}}
blob = base64.b64encode(gzip.compress(json.dumps(res, separators=(',', ':'), ensure_ascii=False).encode(), 9)).decode()
open(J('site', 'ps', 'mss.txt'), 'w').write(blob)
unk = sum(v[3] for o in out.values() for v in o.get('B', []) if v[1] == 6); tot = sum(v[3] for o in out.values() for v in o.get('B', []))
print(f'players {len(out)} (India {sum(1 for r in rows if str(r["sr"]) in out and r["country"]=="India")}); styles filled from auction list {filled};'
      f' balls faced vs unknown bowler type {unk}/{tot}; wrote ps/mss.txt {len(blob)//1024} KB')
