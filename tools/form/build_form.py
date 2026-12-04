"""Build site/ps/mfg.txt: last-12-month T20 form for every player on the IPL 2027 auction list.
Used by More > Auction scouting and More > Auction form guide (ui22 in src/app.js).

Inputs : <work dir> from tools/update (t20_compact.npz, t20_maps.pkl, t20_names.pkl, t20_matches2.pkl, t20_swings.pkl)
         tools/auction/ipl2027_auction_list.json, site/ps/mauc.txt (date-of-birth verified matches)
Output : site/ps/mfg.txt (base64 gzip JSON) and tools/form/match_report.txt
Usage  : python -I tools/form/build_form.py <work dir> <unzipped Cricsheet json dir>   (json dir: playing XIs)

Player matching (auction row -> Cricsheet registry id): first the DOB-verified name from mauc.txt, otherwise the
Cricsheet display name must fit the auction name (surname plus first name or initials), the player must have
played for an Indian side (Indian players; state team used to break ties) or for that country / not for another
country (overseas players). Ambiguous names are left unmatched rather than guessed."""
import base64, collections, datetime as dt, gzip, json, os, pickle, re, sys, unicodedata
import numpy as np, pandas as pd
WD, JS = sys.argv[1], sys.argv[2]
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
J = lambda *p: os.path.join(R, *p)
L = lambda f: os.path.join(WD, f)

# ---------------------------------------------------------------- data
Z = np.load(L('t20_compact.npz')); mp = pickle.load(open(L('t20_maps.pkl'), 'rb')); names = pickle.load(open(L('t20_names.pkl'), 'rb'))
P, TEAMS, KINDS = mp['players'], mp['teams'], mp['kinds']
m = pd.read_pickle(L('t20_matches2.pkl'))
cols = ['mid', 'inn', 'over', 'bi', 'bat', 'bowl', 'ns', 'pout', 'fld', 'rb', 'rx', 'rt', 'xt', 'wkt', 'wkind', 'legal', 'team', 'lg_b']
d = pd.DataFrame({k: Z[k] for k in cols})
END = m.date.max(); end = dt.date.fromisoformat(END)
W0 = (end - dt.timedelta(days=364)).isoformat()            # 12-month window, both ends included
PW0 = (end - dt.timedelta(days=729)).isoformat()           # previous 12 months
POOL0 = (end - dt.timedelta(days=365 * 3)).isoformat()     # players active in 3 years can be matched
m = m[m.date >= POOL0].copy()
m['grp'] = np.where(m.comp == 'SMAT', 'SMAT', np.where(m.comp == 'T20I', 'T20I', 'LG'))
m['win'] = np.where(m.date >= W0, 0, np.where(m.date >= PW0, 1, 2))     # 0 = last 12 months, 1 = year before
d = d[d.mid.isin(m.mid)].copy()
mi = m.set_index('mid')
for c in ('date', 'comp', 'grp', 'win', 'tb', 'winc'): d[c] = d.mid.map(mi[c])
d['ph'] = np.where(d.lg_b < d.tb * 0.3, 0, np.where(d.lg_b >= d.tb * 0.75, 2, 1))   # powerplay / middle / death
TID = {t: i for i, t in enumerate(TEAMS)}
oppo = {}
for r in m.itertuples():
    ts = [TID.get(t, -1) for t in (r.teams or [])]
    if len(ts) == 2: oppo[(r.mid, ts[0])] = ts[1]; oppo[(r.mid, ts[1])] = ts[0]
d['fteam'] = [oppo.get((a, b), -1) for a, b in zip(d.mid.values, d.team.values)]
KI = {k: i for i, k in enumerate(KINDS)}
NOTBOWL = {KI[k] for k in ('run out', 'retired hurt', 'retired out', 'retired not out', 'obstructing the field', 'handled the ball') if k in KI}

# ---------------------------------------------------------------- who played for whom
pl_teams = collections.defaultdict(set); pl_last = {}
for col, tc in (('bat', 'team'), ('ns', 'team'), ('bowl', 'fteam'), ('fld', 'fteam')):
    g = d[d[col] >= 0].groupby([col, tc]).date.max()
    for (p, t), dd in g.items():
        if t >= 0: pl_teams[p].add(TEAMS[t])
        if dd > pl_last.get(p, ''): pl_last[p] = dd
pool = set(pl_last)
NAT = set(m[m.comp == 'T20I'].teams.explode().dropna())
SMATT = set(m[m.comp == 'SMAT'].teams.explode().dropna())
INDIA = set(m[m.comp.isin(['SMAT', 'IPL'])].teams.explode().dropna()) | {'India', 'India A'}
STATE = {'DDCA': ['Delhi'], 'PCA': ['Punjab'], 'TNCA': ['Tamil Nadu'], 'MPCA': ['Madhya Pradesh'], 'MCA': ['Mumbai'], 'UPCA': ['Uttar Pradesh'],
         'KCA': ['Kerala', 'Keralam'], 'HCA': ['Haryana'], 'KSCA': ['Karnataka'], 'SCA': ['Saurashtra'], 'ACA': ['Andhra', 'Assam'], 'VCA': ['Vidarbha'],
         'JKCA': ['Jammu & Kashmir'], 'JSCA': ['Jharkhand'], 'CAP': ['Puducherry'], 'RCA': ['Rajasthan'], 'CAB': ['Bengal'], 'CAU': ['Uttarakhand'],
         'HPCA': ['Himachal', 'Himachal Pradesh'], 'MACA': ['Maharashtra'], 'BCA': ['Baroda'], 'UTCA': ['Chandigarh'], 'GUCA': ['Gujarat', 'Goa'],
         'GCA': ['Gujarat', 'Goa'], 'CSCSCA': ['Chhattisgarh'], 'BICA': ['Bihar'], 'HYCA': ['Hyderabad (India)'], 'RSPB': ['Railways'],
         'CAM': ['Manipur', 'Meghalaya', 'Mizoram'], 'OCA': ['Odisha']}
CTRY = {'USA': 'United States of America'}

def toks(s, keep_case=False):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode()
    t = re.sub(r"[^A-Za-z ]+", ' ', s).split()
    return t if keep_case else [x.lower() for x in t]

def score(disp, first, last):
    """3 = same words, 2 = surname + first name, 1 = surname + matching initials, 0 = no."""
    raw = toks(disp, True); full = toks(first) + toks(last)
    if not raw or not full: return 0
    ini = [x.lower() for x in raw if x.isupper() and len(x) <= 3]
    word = [x.lower() for x in raw if not (x.isupper() and len(x) <= 3)]
    if not word or not all(w in full for w in word): return 0
    sur = (toks(last) or toks(first))[-1]
    if sorted(word) == sorted(full) and not ini: return 3
    letters = ''.join(ini); fl = {x[0] for x in full}
    if sur in word:
        if full[0] in word: return 2
        if letters and letters[0] == full[0][0]: return 1          # "UP Saharan" = Uday Saharan (middle initials allowed)
        return 0
    if len(word) == 1 and word[0] == full[0] and letters and all(c in fl for c in letters): return 2   # "CV Varun" = Varun Chakaravarthy
    return 0

rows = json.load(open(J('tools', 'auction', 'ipl2027_auction_list.json'), encoding='utf-8'))
mauc = {r[0]: r[1] for r in json.loads(gzip.decompress(base64.b64decode(open(J('site', 'ps', 'mauc.txt')).read())))['auc']['rows']}
by_name = collections.defaultdict(list)
for i in pool: by_name[names.get(P[i], P[i])].append(i)
def country_ok(i, ctry):
    t = pl_teams[i]; nat = t & NAT
    if ctry == 'India': return bool(t & INDIA) and not (nat - {'India', 'India A'})
    c = CTRY.get(ctry, ctry)
    return c in t or (not nat and not (t & SMATT))
match = {}; report = []
for r in rows:
    ctry = r['country']; how = ''
    cand = by_name.get(mauc.get(r['sr']) or '\0', [])        # name already verified by date of birth
    if len(cand) > 1: cand = [i for i in cand if country_ok(i, ctry)]
    if len(cand) == 1: how = 'dob'
    else:
        sc = [(score(names.get(P[i], P[i]), r['first'], r['last']), i) for i in pool]
        sc = [(s, i) for s, i in sc if s and country_ok(i, ctry)]
        if ctry == 'India' and r['state'] in STATE:   # unverified Indian names must have played for their state side
            sc = [(s, i) for s, i in sc if pl_teams[i] & set(STATE[r['state']])]
        if sc:
            top = max(s for s, _ in sc); cand = [i for s, i in sc if s == top]; how = ['', 'initials', 'name', 'exact'][top]
    if len(cand) == 1:
        match[r['sr']] = cand[0]
        report.append(f"{r['sr']:>3} {how:8} {r['first']} {r['last']} ({ctry}, {r['state']}) -> {names.get(P[cand[0]])}  teams: {', '.join(sorted(pl_teams[cand[0]]))[:90]}")
    else:
        report.append(f"{r['sr']:>3} {'AMBIG' if cand else 'NONE':8} {r['first']} {r['last']} ({ctry}, {r['state']})" + (' -> ' + ' | '.join(names.get(P[i]) + ' [' + ','.join(sorted(pl_teams[i]))[:40] + ']' for i in cand[:4]) if cand else ''))
cnt = collections.Counter(match.values())
for sr, i in list(match.items()):
    if cnt[i] > 1: report.append(f'DUPLICATE id for sr {sr} -> {names.get(P[i])}; dropped'); del match[sr]

# ---------------------------------------------------------------- playing XIs (appearances, wins) from the match files
PID = {h: i for i, h in enumerate(P)}
xr = []
for r in m[m.win <= 1].itertuples():
    f = os.path.join(JS, f'{r.mid}.json')
    if not os.path.exists(f): continue
    info = json.load(open(f, encoding='utf-8'))['info']; reg = (info.get('registry') or {}).get('people', {})
    for t, pls in (info.get('players') or {}).items():
        for nm in pls:
            i = PID.get(reg.get(nm))
            if i is not None: xr.append((r.mid, i, 1 if r.winc == TID.get(t) else 0 if r.winc >= 0 else -1))
XI = pd.DataFrame(xr, columns=['mid', 'p', 'won'])
for c in ('date', 'grp', 'win'): XI[c] = XI.mid.map(mi[c])
XIg = {k: v for k, v in XI.groupby('p')}

# ---------------------------------------------------------------- per-match lines (all players in the pool, both windows)
ret = {KI[k] for k in ('retired hurt', 'retired not out') if k in KI}
face = (d.xt != 1).astype(int)
bat = d.assign(face=face, f4=(d.rb == 4).astype(int), s6=(d.rb == 6).astype(int), dot=((face == 1) & (d.rb == 0)).astype(int))
bl = bat.groupby(['mid', 'bat']).agg(r=('rb', 'sum'), b=('face', 'sum'), f4=('f4', 'sum'), s6=('s6', 'sum'), dot=('dot', 'sum'), team=('team', 'first')).reset_index().rename(columns={'bat': 'p'})
ns_only = d.groupby(['mid', 'ns']).team.first().reset_index().rename(columns={'ns': 'p'})
bl = bl.merge(ns_only, on=['mid', 'p'], how='outer', suffixes=('', '_n')); bl['team'] = bl.team.fillna(bl.team_n); bl = bl.drop(columns='team_n').fillna(0)
outs = d[(d.wkt == 1)].groupby(['mid', 'pout']).size().rename('out').reset_index().rename(columns={'pout': 'p'})
bl = bl.merge(outs, on=['mid', 'p'], how='left').fillna({'out': 0})
# batting position: order of first appearance in the innings
fa = pd.concat([d[['mid', 'inn', 'bi', 'bat']].rename(columns={'bat': 'p'}).assign(k=0), d[['mid', 'inn', 'bi', 'ns']].rename(columns={'ns': 'p'}).assign(k=1)])
fa = fa[fa.p >= 0].sort_values(['mid', 'inn', 'bi', 'k']).drop_duplicates(['mid', 'inn', 'p'])
fa['pos'] = fa.groupby(['mid', 'inn']).cumcount() + 1
bl = bl.merge(fa.groupby(['mid', 'p']).pos.min().reset_index(), on=['mid', 'p'], how='left')
conc = np.where(d.xt.isin([3, 4, 5]), 0, d.rt)
bw = d.assign(conc=conc, bwk=((d.wkt == 1) & ~d.wkind.isin(NOTBOWL)).astype(int), dot=((d.legal == 1) & (conc == 0)).astype(int),
              f4=(d.rb == 4).astype(int), s6=(d.rb == 6).astype(int), wd=(d.xt == 1).astype(int), nb=(d.xt == 2).astype(int))
wl = bw.groupby(['mid', 'bowl']).agg(bb=('legal', 'sum'), rc=('conc', 'sum'), w=('bwk', 'sum'), bdot=('dot', 'sum'), b4=('f4', 'sum'), b6=('s6', 'sum'), wd=('wd', 'sum'), nb=('nb', 'sum'), fteam=('team', 'first')).reset_index().rename(columns={'bowl': 'p'})
fk = d[(d.wkt == 1) & (d.fld >= 0)]
fl = pd.DataFrame({'mid': fk.mid, 'p': fk.fld, 'ct': fk.wkind.isin([KI.get('caught')]).astype(int), 'st': fk.wkind.isin([KI.get('stumped')]).astype(int), 'ro': fk.wkind.isin([KI.get('run out')]).astype(int)})
cb = d[(d.wkt == 1) & (d.wkind == KI.get('caught and bowled', -9))]
fl = pd.concat([fl, pd.DataFrame({'mid': cb.mid, 'p': cb.bowl, 'ct': 1, 'st': 0, 'ro': 0})]).groupby(['mid', 'p']).sum().reset_index()
SW = pickle.load(open(L('t20_swings.pkl'), 'rb')); SW = SW[SW.mid.isin(m.mid)]
wpa = pd.concat([SW.groupby(['mid', 'bat']).sw.sum().rename('wb').reset_index().rename(columns={'bat': 'p'}),
                 (-SW.groupby(['mid', 'bowl']).sw.sum()).rename('ww').reset_index().rename(columns={'bowl': 'p'})]).groupby(['mid', 'p']).sum().reset_index()
ML = bl.merge(wl, on=['mid', 'p'], how='outer').merge(fl, on=['mid', 'p'], how='left').merge(wpa, on=['mid', 'p'], how='left')
ML = ML.fillna({k: 0 for k in ['r', 'b', 'f4', 's6', 'dot', 'out', 'bb', 'rc', 'w', 'bdot', 'b4', 'b6', 'wd', 'nb', 'ct', 'st', 'ro', 'wb', 'ww']})
ML['batted'] = ML.team.notna(); ML['team'] = ML.team.fillna(-1)
ML['myteam'] = np.where(ML.team >= 0, ML.team, [oppo.get((a, int(b)), -1) if b == b else -1 for a, b in zip(ML.mid, ML.fteam)])
ML['opp'] = [oppo.get((a, int(t)), -1) for a, t in zip(ML.mid, ML.myteam)]
for c in ('date', 'comp', 'grp', 'win'): ML[c] = ML.mid.map(mi[c])
ML['won'] = [1 if w == t else 0 if w >= 0 else -1 for w, t in zip(ML.mid.map(mi.winc), ML.myteam)]
# form points (fantasy-style, shown in the app with the rules)
def pts(x):
    p = x.r + x.f4 + 2 * x.s6 + np.where(x.r >= 100, 32, np.where(x.r >= 50, 16, np.where(x.r >= 30, 8, 0)))
    sr = np.where(x.b >= 10, np.clip((x.r / np.maximum(x.b, 1) * 100 - 130) / 10 * 2, -6, 6), 0)
    eco = np.where(x.bb >= 12, np.clip((8 - x.rc / np.maximum(x.bb, 1) * 6) * 3, -9, 9), 0)
    return p + sr + 25 * x.w + x.bdot + np.where(x.w >= 4, 16, np.where(x.w >= 3, 8, 0)) + eco + 8 * x.ct + 12 * x.st + 10 * x.ro
ML['fp'] = pts(ML)
STR = {'SMAT': 1.0, 'LG': 1.15, 'T20I': 1.2}
STRC = {'IPL': 1.35, 'SA20': 1.25, 'BBL': 1.2, 'PSL': 1.2, 'ILT20': 1.2, 'MLC': 1.2, 'Hundred': 1.2, 'CPL': 1.15, 'Blast': 1.1}
FULL = {'Afghanistan', 'Australia', 'Bangladesh', 'England', 'India', 'Ireland', 'New Zealand', 'Pakistan', 'South Africa', 'Sri Lanka', 'West Indies', 'Zimbabwe'}
def strength(row):
    if row.comp == 'T20I':
        a = TEAMS[int(row.myteam)] in FULL if row.myteam >= 0 else False; b = TEAMS[int(row.opp)] in FULL if row.opp >= 0 else False
        return 1.3 if a and b else 1.0 if (a or b) else 0.75
    return STRC.get(row.comp, STR[row.grp])
ML['str'] = [strength(r) for r in ML.itertuples()]

# ---------------------------------------------------------------- phase splits (last 12 months)
dw = d[d.win == 0]
def phase_bat(df):
    f = (df.xt != 1).astype(int)
    g = df.assign(f=f, f4=(df.rb == 4).astype(int), s6=(df.rb == 6).astype(int), dot=((f == 1) & (df.rb == 0)).astype(int))
    a = g.groupby(['bat', 'grp', 'ph']).agg(r=('rb', 'sum'), b=('f', 'sum'), f4=('f4', 'sum'), s6=('s6', 'sum'), dot=('dot', 'sum'))
    o = df[df.wkt == 1].groupby(['pout', 'grp', 'ph']).size().rename('o'); o.index.names = ['bat', 'grp', 'ph']
    return a.join(o).fillna(0)
def phase_bowl(df):
    c = np.where(df.xt.isin([3, 4, 5]), 0, df.rt)
    g = df.assign(c=c, w=((df.wkt == 1) & ~df.wkind.isin(NOTBOWL)).astype(int), dot=((df.legal == 1) & (c == 0)).astype(int), f4=(df.rb == 4).astype(int), s6=(df.rb == 6).astype(int))
    return g.groupby(['bowl', 'grp', 'ph']).agg(b=('legal', 'sum'), r=('c', 'sum'), w=('w', 'sum'), dot=('dot', 'sum'), f4=('f4', 'sum'), s6=('s6', 'sum'))
PB = phase_bat(dw); PW = phase_bowl(dw)
PBa = phase_bat(dw.assign(grp='ALL')); PWa = phase_bowl(dw.assign(grp='ALL'))
PB = pd.concat([PB, PBa]); PW = pd.concat([PW, PWa])
PBd = {k: v for k, v in PB.groupby(level=0)}; PWd = {k: v for k, v in PW.groupby(level=0)}

def agg(x):
    """Summary of a set of match lines."""
    if not len(x): return None
    bi = x[x.batted]; bo = x[x.bb > 0]
    hs = bi.sort_values(['r', 'out'], ascending=[False, True]).head(1)
    best = bo.sort_values(['w', 'rc'], ascending=[False, True]).head(1)
    return dict(m=int(len(x)), wn=int((x.won == 1).sum()), dc=int((x.won >= 0).sum()),
                i=int(len(bi)), r=int(bi.r.sum()), b=int(bi.b.sum()), o=int(bi.out.sum()), f4=int(bi.f4.sum()), s6=int(bi.s6.sum()), dot=int(bi['dot'].sum()),
                hs=[int(hs.r.iloc[0]), int(hs.out.iloc[0] == 0)] if len(hs) else None, c30=int(((bi.r >= 30) & (bi.r < 50)).sum()), c50=int(((bi.r >= 50) & (bi.r < 100)).sum()), c100=int((bi.r >= 100).sum()),
                d0=int(((bi.r == 0) & (bi.out == 1)).sum()), pos=round(float(bi.pos.mean()), 1) if bi.pos.notna().any() else None,
                bi_=int(len(bo)), bb=int(bo.bb.sum()), rc=int(bo.rc.sum()), w=int(bo.w.sum()), bdot=int(bo.bdot.sum()), b4=int(bo.b4.sum()), b6=int(bo.b6.sum()), wd=int(bo.wd.sum()), nb=int(bo.nb.sum()),
                w3=int((bo.w >= 3).sum()), best=[int(best.w.iloc[0]), int(best.rc.iloc[0])] if len(best) else None,
                ct=int(x.ct.sum()), st=int(x.st.sum()), ro=int(x.ro.sum()),
                wpa=round(float((x.wb + x.ww).sum()), 2), wpb=round(float(x.wb.sum()), 2), wpw=round(float(x.ww.sum()), 2),
                fp=round(float(x.fp.mean()), 1), fpw=round(float((x.fp * x.str).mean()), 1))
def phases(p, g):
    out = {}
    if p in PBd:
        t = PBd[p]
        for ph in range(3):
            k = (p, g, ph)
            if k in t.index: v = t.loc[k]; out.setdefault('bat', [None] * 3)[ph] = [int(v.r), int(v.b), int(v.o), int(v.f4), int(v.s6), int(v['dot'])]
    if p in PWd:
        t = PWd[p]
        for ph in range(3):
            k = (p, g, ph)
            if k in t.index: v = t.loc[k]; out.setdefault('bowl', [None] * 3)[ph] = [int(v.b), int(v.r), int(v.w), int(v['dot']), int(v.f4), int(v.s6)]
    return out

# ---------------------------------------------------------------- DNA percentiles among everyone active in the last 12 months
cur = ML[ML.win == 0]
A = cur.groupby('p').agg(r=('r', 'sum'), b=('b', 'sum'), o=('out', 'sum'), f4=('f4', 'sum'), s6=('s6', 'sum'), dot=('dot', 'sum'), bb=('bb', 'sum'), rc=('rc', 'sum'), w=('w', 'sum'), bdot=('bdot', 'sum'), b4=('b4', 'sum'), b6=('b6', 'sum'), m=('mid', 'nunique'), wb=('wb', 'sum'), ww=('ww', 'sum'))
def ph_tot(T, p, kind):
    r = np.zeros((3, 6))
    if p in T:
        t = T[p]
        for ph in range(3):
            k = (p, 'ALL', ph)
            if k in t.index: r[ph] = t.loc[k].values[:6]
    return r
BATF = ['Power', 'Six hitting', 'Strike rotation', 'Reliability', 'Powerplay', 'Death', 'Impact']
BOWLF = ['Wicket taking', 'Economy', 'Dot balls', 'Boundary control', 'Powerplay', 'Death', 'Impact']
vb, vw = {}, {}
for p, x in A.iterrows():
    if x.b >= 60:
        ph = ph_tot(PBd, p, 'bat')
        ppsr = ph[0, 0] / ph[0, 1] * 100 if ph[0, 1] >= 18 else np.nan; dsr = ph[2, 0] / ph[2, 1] * 100 if ph[2, 1] >= 18 else np.nan
        vb[p] = [x.r / x.b * 100, x.s6 / x.b * 100, -(x['dot'] / x.b), x.r / max(x.o, 1), ppsr, dsr, x.wb / x.m]
    if x.bb >= 60:
        ph = ph_tot(PWd, p, 'bowl')
        ppe = -ph[0, 1] / ph[0, 0] * 6 if ph[0, 0] >= 24 else np.nan; de = -ph[2, 1] / ph[2, 0] * 6 if ph[2, 0] >= 24 else np.nan
        vw[p] = [-(x.bb / max(x.w, 1)), -(x.rc / x.bb * 6), x.bdot / x.bb, -((x.b4 + x.b6) / x.bb), ppe, de, x.ww / x.m]
def pct(V):
    if not V: return {}
    ks = list(V); M = np.array([V[k] for k in ks], dtype=float); Pm = np.full(M.shape, np.nan)
    for j in range(M.shape[1]):
        c = M[:, j]; ok = ~np.isnan(c); s = pd.Series(c[ok]).rank(pct=True).values * 100; Pm[ok, j] = s
    return {k: Pm[i] for i, k in enumerate(ks)}
DB, DW = pct(vb), pct(vw)
ipl_now = set(cur[cur.comp == 'IPL'].p)
def similar(p, D, n=3):
    if p not in D: return []
    v = D[p]; out = []
    for q, u in D.items():
        if q == p or q not in ipl_now: continue
        ok = ~np.isnan(v) & ~np.isnan(u)
        if ok.sum() < 5: continue
        out.append((float(np.sqrt(np.mean((v[ok] - u[ok]) ** 2))), q))
    return [[names.get(P[q], P[q]), round(100 - s)] for s, q in sorted(out)[:n]]
def arche_bat(v, pos):
    if v is None: return None
    pw, six, rot, rel, pp, de, imp = [None if np.isnan(a) else a for a in v]
    if pp and pp >= 70 and (pos or 9) <= 3: return 'Powerplay enforcer'
    if de and de >= 70 and (pos or 0) >= 5: return 'Death-overs finisher'
    if rel and rel >= 70 and pw and pw < 55: return 'Anchor'
    if six and six >= 75: return 'Six-hitter'
    if pw and pw >= 70: return 'Aggressor'
    if rot and rot >= 65: return 'Strike rotator'
    if rel and rel >= 60: return 'Accumulator'
    return 'Squad batter'
def arche_bowl(v, typ):
    if v is None: return None
    wt, ec, dotp, bc, pp, de, imp = [None if np.isnan(a) else a for a in v]
    if de and de >= 70: return 'Death specialist'
    if pp and pp >= 70: return 'New-ball weapon'
    if wt and wt >= 75: return 'Strike bowler'
    if ec and ec >= 70 and typ == 'Spin': return 'Middle-overs choker'
    if ec and ec >= 70: return 'Run stopper'
    if dotp and dotp >= 70: return 'Dot-ball merchant'
    return 'Squad bowler'

# ---------------------------------------------------------------- per auction player
def btype(s):
    s = (s or '').lower()
    return 'Spin' if re.search(r'spin|orthodox|unorthodox|chinaman|leg|off', s) else 'Pace' if s else ''
ROLE = {'BATTER': 'bat', 'WICKETKEEPER': 'wk', 'ALL-ROUNDER': 'ar', 'BOWLER': 'bowl'}
TS = {}; tl = []
def tix(t):
    if t < 0: return -1
    n = TEAMS[int(t)]
    if n not in TS: TS[n] = len(tl); tl.append(n)
    return TS[n]
out = []
for r in rows:
    p = match.get(r['sr'])
    o = dict(sr=r['sr'], n=(r['first'] + ' ' + r['last']).strip(), role=ROLE.get(r['role'], ''), bt=btype(r['bowl']), bh=r['bat'], bs=r['bowl'].title(),
             c=r['country'], st=r['state'], age=int(r['age'] or 0), cu=r['cua'][:1], pr=int(r['price'] or 0), set=r['set'], ipl=r['ipl'], t26=r.get('team26', ''))
    if p is None: out.append(o); continue
    o['cs'] = names.get(P[p], P[p]); o['last'] = pl_last.get(p)
    x = ML[ML.p == p]
    xc = x[x.win == 0]; xp = x[x.win == 1]
    o['teams'] = sorted(pl_teams[p] & set(TEAMS[int(t)] for t in xc.myteam if t >= 0)) if len(xc) else []
    o['s'] = {}
    for g in ('ALL', 'SMAT', 'LG', 'T20I'):
        y = xc if g == 'ALL' else xc[xc.grp == g]
        a = agg(y)
        if a:
            a.update(phases(p, g)); a['comps'] = sorted(set(y.comp)); o['s'][g] = a
            xi = XIg.get(p); xi = xi[(xi.win == 0) & ((xi.grp == g) if g != 'ALL' else True)] if xi is not None else None
            if xi is not None and len(xi) >= a['m']: a['m'] = int(len(xi)); a['wn'] = int((xi.won == 1).sum()); a['dc'] = int((xi.won >= 0).sum())
    o['prev'] = agg(xp)
    xi = XIg.get(p); c90 = (end - dt.timedelta(days=89)).isoformat()
    o['m90'] = int((xi[xi.date >= c90]).shape[0]) if xi is not None else int((xc.date >= c90).sum())
    if o['prev'] and xi is not None and (xi.win == 1).sum() >= o['prev']['m']: o['prev']['m'] = int((xi.win == 1).sum())
    last = x.sort_values(['date', 'mid']).tail(12)
    o['log'] = [[int(z.date.replace('-', '')), z.comp, tix(z.opp), int(z.r), int(z.b), int(z.out), int(z.batted), int(z.bb), int(z.rc), int(z.w), int(z.ct + z.st + z.ro), round(float(z.fp), 1), int(z.won), int(z.win)] for z in last.itertuples()]
    o['dna'] = {}
    if p in DB: o['dna']['bat'] = [None if np.isnan(a) else round(float(a)) for a in DB[p]]; o['arch_b'] = arche_bat(DB[p], o['s'].get('ALL', {}).get('pos')); o['sim_b'] = similar(p, DB)
    if p in DW: o['dna']['bowl'] = [None if np.isnan(a) else round(float(a)) for a in DW[p]]; o['arch_w'] = arche_bowl(DW[p], o['bt']); o['sim_w'] = similar(p, DW)
    out.append(o)

# scout score: strength-weighted form points and win-probability added per match, as percentiles among listed players
have = [o for o in out if o.get('s', {}).get('ALL', {}).get('m', 0) >= 3]
if have:
    fpw = pd.Series([o['s']['ALL']['fpw'] for o in have]).rank(pct=True).values
    wp = pd.Series([o['s']['ALL']['wpa'] / o['s']['ALL']['m'] for o in have]).rank(pct=True).values
    for o, a, b in zip(have, fpw, wp):
        n = o['s']['ALL']['m']; rel = n / (n + 4)
        o['score'] = round(float((0.65 * a + 0.35 * b) * 100 * rel + 50 * (1 - rel)))
res = {'fg': {'w': [W0, END], 'pw': [PW0, W0], 'teams': tl, 'BATF': BATF, 'BOWLF': BOWLF, 'P': out,
              'nm': len(match), 'src': 'TATA IPL 2027 Auction List, 3 Dec 2026'}}
blob = base64.b64encode(gzip.compress(json.dumps(res, separators=(',', ':'), ensure_ascii=False, allow_nan=False).encode(), 9)).decode()
open(J('site', 'ps', 'mfg.txt'), 'w').write(blob)
open(J('tools', 'form', 'match_report.txt'), 'w', encoding='utf-8').write('\n'.join(report))
act = sum(1 for o in out if o.get('s', {}).get('ALL'))
print(f'window {W0}..{END}; matched {len(match)}/{len(rows)}; with matches in last 12 months {act}; wrote ps/mfg.txt {len(blob)//1024} KB')
