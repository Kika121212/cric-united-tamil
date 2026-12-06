"""Step 1 of the match update: read an unzipped Cricsheet all_json folder and write ball/match shards
in the same layout as pipeline_scripts/t20_extract.py (so t20_build/compact/wp/packs run unchanged).
League keys are taken from the site itself: each event name maps to the league its existing matches sit in.
Usage: python -I tools/update/extract.py <json folder> <work dir> <m|w> <site dir>"""
import json, os, sys, pickle, hashlib, gzip, glob, collections
SRC, WD, G, SITE = sys.argv[1:5]
SH = os.path.join(WD, 'shards'); os.makedirs(SH, exist_ok=True)
for f in glob.glob(SH + '/*.pkl'): os.remove(f)
# event name -> league key, learned from matches already on the site
site_comp = {}
site_dt = collections.defaultdict(list)   # (date, team pair) -> site ids, used for files without a numeric id
import re, base64
_h = open(os.path.join(SITE, 'index.html'), encoding='utf-8').read()
_c = re.search(r'<script type="text/plain" id="ch-%score">(.*?)</script>' % ('w_' if G == 'w' else ''), _h, re.S)
CT = json.loads(gzip.decompress(base64.b64decode(_c.group(1))))['teams']
for f in glob.glob(os.path.join(SITE, 'ch', ('w_' if G == 'w' else '') + 'c_*.bin')):
    if G == 'm' and os.path.basename(f).startswith('w_'): continue
    d = json.loads(gzip.decompress(open(f, 'rb').read()))
    k = os.path.basename(f)[len('w_c_' if G == 'w' else 'c_'):-4].replace('_', ' ')
    for x in d['m']:
        site_comp[x['id']] = k
        site_dt[(x['d'], frozenset((CT[x['t1']], CT[x['t2']])))].append(x['id'])
gender = 'female' if G == 'w' else 'male'
files = []
for fn in sorted(os.listdir(SRC)):
    if fn.endswith('.json'): files.append(fn)
# Files without a numeric id (wi_*.json) sit on the site under ids the original pipeline derived from the
# file name; they are matched back to those ids by date and teams, and skipped if no site match exists.
FID = {}
def fid(fn):
    s = fn[:-5]
    return int(s) if s.isdigit() else FID.get(fn)
infos = {}
ev2c = collections.defaultdict(collections.Counter)
for fn in files:
    i = json.load(open(os.path.join(SRC, fn), encoding='utf-8'))['info']
    if i.get('match_type') not in ('T20', 'IT20') or i.get('gender') != gender: continue
    if not fn[:-5].isdigit():
        c = site_dt.get(((i.get('dates') or [''])[0], frozenset(i.get('teams') or [])), [])
        c = [x for x in c if x not in FID.values()]
        if not c: print('  skipped (no site match)', fn); continue
        FID[fn] = c[0]
    infos[fn] = i; mid = fid(fn)
    if mid in site_comp: ev2c[((i.get('event') or {}).get('name'), i.get('team_type'))][site_comp[mid]] += 1
EV = {k: c.most_common(1)[0][0] for k, c in ev2c.items()}
XT = {'wides': 1, 'noballs': 2, 'byes': 3, 'legbyes': 4, 'penalty': 5}
def pid(reg, name):
    if not name: return None
    return reg.get(name) or hashlib.md5(name.encode()).hexdigest()[:8]
sel = sorted(infos); CH = 1000; unk = collections.Counter()
for ci in range(0, len(sel), CH):
    B = []; Mt = []
    for f in sel[ci:ci + CH]:
        d = json.load(open(os.path.join(SRC, f), encoding='utf-8')); i = d['info']; mid = fid(f)
        ev = (i.get('event') or {}).get('name'); tt = i.get('team_type')
        comp = site_comp.get(mid) or EV.get((ev, tt)) or ('T20I' if tt == 'international' else 'Other club')
        if mid not in site_comp and (ev, tt) not in EV: unk[(ev, tt, comp)] += 1
        reg = (i.get('registry') or {}).get('people', {}); o = i.get('outcome') or {}; tos = i.get('toss') or {}; off = i.get('officials') or {}
        teams = i.get('teams') or []; names = {}
        for k, inn in enumerate(d.get('innings', [])):
            so = 1 if inn.get('super_over') else 0; team = inn.get('team'); bi = 0
            for ov in inn.get('overs', []):
                for dl in ov.get('deliveries', []):
                    r = dl.get('runs', {}); ex = dl.get('extras') or {}; xt = 0
                    for kx, vx in XT.items():
                        if kx in ex: xt = vx if xt == 0 or vx in (1, 2) else xt
                    wk = dl.get('wickets') or []; w0 = wk[0] if wk else None
                    b = dl['batter']; bo = dl['bowler']; ns = dl['non_striker']
                    for nm in (b, bo, ns):
                        if nm: names[pid(reg, nm)] = nm
                    fl = [x.get('name') for x in (w0.get('fielders') or [])] if w0 else []
                    for nm in fl + ([w0['player_out']] if w0 else []):
                        if nm: names.setdefault(pid(reg, nm), nm)
                    B.append((mid, k + 1, so, ov['over'], bi, pid(reg, b), pid(reg, bo), pid(reg, ns), r.get('batter', 0), r.get('extras', 0), r.get('total', 0), xt, 1 if w0 else 0, (w0 or {}).get('kind'), pid(reg, w0['player_out']) if w0 else None, pid(reg, fl[0]) if fl else None, team))
                    bi += 1
        Mt.append(dict(mid=mid, f=f, comp=comp, ev=ev, tt=tt, date=(i.get('dates') or [''])[0], season=str(i.get('season')), teams=teams, venue=i.get('venue'), city=i.get('city'), ovs=i.get('overs'), bpo=i.get('balls_per_over'), toss_w=tos.get('winner'), toss_d=tos.get('decision'),
                       winner=o.get('winner'), by=o.get('by'), result=o.get('result'), method=o.get('method'), elim=o.get('eliminator'), pom=i.get('player_of_match'), umpires=off.get('umpires'), tv=off.get('tv_umpires'), ref=off.get('match_referees'), stage=(i.get('event') or {}).get('stage'), mn=(i.get('event') or {}).get('match_number'), names=names, repl=bool(i.get('replacements'))))
    pickle.dump((B, Mt), open(f'{SH}/s{ci // CH:03d}.pkl', 'wb'))
new = [fid(f) for f in sel if fid(f) not in site_comp]
json.dump(new, open(os.path.join(WD, 'new_ids.json'), 'w'))
print(G, 'matches', len(sel), 'on site', len(site_comp), 'new', len(new))
for k, n in unk.items(): print('  unseen event', k, n)
