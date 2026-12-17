"""Match the final IPL 2027 squads (ipl2027_final_squads.json) to the site's player ids.

python -I tools/auction/match_squads.py <repo>
Writes pipeline_scripts/ap/squads.py (SQ + PIN name->g) and tools/auction/squads_report.txt.
Order of evidence: the live planner squads (ps/ma.txt), the DOB-verified auction list (ps/mauc.txt),
then the players file (ps/ms.txt full names, first name + surname). Anything left is reported.
"""
import sys, json, gzip, base64, re, collections, os
R = sys.argv[1]
def ps(k): return json.loads(gzip.decompress(base64.b64decode(open(os.path.join(R, 'site/ps', k), encoding='utf-8').read().strip())))
FIN = json.load(open(os.path.join(R, 'tools/auction/ipl2027_final_squads.json'), encoding='utf-8'))
MA = ps('ma.txt')['ap']; AUC = ps('mauc.txt')['auc']['rows']; ST = ps('ms.txt')['st']
PM = json.loads(gzip.decompress(open(os.path.join(R, 'site/ch/pmeta.bin'), 'rb').read()))['pmeta']['names']
S, SR = ST['S'], ST['r']
def norm(n):
    n = n.lower().replace('mohammed', 'mohammad').replace('mohd.', 'mohammad').replace('mohd ', 'mohammad ')
    n = re.sub(r'\bmd\b', 'mohammad', n)
    return re.sub(r'[^a-z ]', '', n.replace('-', ' ')).split()
key = lambda n: ' '.join(norm(n))
# hand-checked aliases: NDTV spelling -> spelling used by the site's squads / auction list
ALIAS = {'Lungi Ngidi': 'Lungisani Ngidi', 'Auqib Nabi': 'Auqib Dar', 'Gurnoor Brar': 'Gurnoor Singh Brar', 'Sai Kishore': 'R. Sai Kishore',
         'Arshad Khan': 'Mohd. Arshad Khan', 'Shahbaz Ahamad': 'Shahbaz Ahmed', 'Digvesh Singh': 'Digvesh Rathi', 'T Natarajan': 'T. Natarajan',
         'Aman Perala': 'Aman Rao Perala', 'Sdnv Prasad': 'S.D.N.V. Prasad', 'Jj Basson': 'JJ Basson', 'Kl Rahul': 'KL Rahul'}
# hand-checked: final-squad name -> site id (new SMAT players carry scorecard short names with no full name)
MAN = {'Rasikh Salam': 2147, 'Manvanth Kumar': 8810, 'Pratyush Kumar': 9009, 'Badal Rawat': 8936, 'Vijaykumar Vyshak': 3927,
       'Tejasvi Singh': 6927, 'Kartik Chadha': 9067, 'Samant Jakhar': 8847, 'Sukhdeep Bajwa': 8930, 'Aryaman Singh': 8932,
       'Vivek Shelar': 9031, 'Nahid Rana': 4870, 'Vikalp Tiwari': 8899, 'Yash Punja': 8638, 'Kodimela Himateja': 8882,
       'Kartik Yadav': 9082, 'SDNV Prasad': 8862, 'Jhatavedh Subramanyan': 9084, 'Raj Bawa': 4255, 'Bailapudi Yeswanth': 8863,
       'Abhilash Shetty': 8813, 'Uday Saharan': 8849, 'Emanjot Chahal': 9073, 'Raj Limbani': 9022, 'Md Kounain Quraishi': 8920,
       'Kanishk Chouhan': 8997, 'Vicky Ostwal': 8937, 'Krains Fuletra': 8996}
title = lambda n: ' '.join(w if w in ('KL', 'JJ', 'SDNV') else w.capitalize() for w in n.split()).replace('Lhuan-dre', 'Lhuan-Dre')
old = {}
for t in MA['squads'].values():
    for e in t['p']: old[key(e[0])] = (e[1], e[4], e[0])
auc = {}
for r in AUC:
    auc[key(r[2])] = (r[1], r[8])
pmi = collections.defaultdict(list)
for i, n in enumerate(PM): pmi[n].append(i)
fn = collections.defaultdict(list)
for g, r in enumerate(SR):
    if r and len(r) > 10 and r[10] is not None and S[r[10]]:
        w = norm(S[r[10]])
        if w: fn[(w[0], w[-1])].append(g)
def cn(g):
    r = SR[g] if 0 <= g < len(SR) else None
    return S[r[7]] if r and r[7] is not None and S[r[7]] else ''
SQ = {}; PIN = {}; rep = []; used = collections.defaultdict(list)
for k, t in FIN.items():
    if k.startswith('_'): continue
    name = {'CSK': 'Chennai Super Kings', 'DC': 'Delhi Capitals', 'GT': 'Gujarat Titans', 'KKR': 'Kolkata Knight Riders', 'LSG': 'Lucknow Super Giants', 'MI': 'Mumbai Indians', 'PBKS': 'Punjab Kings', 'RR': 'Rajasthan Royals', 'RCB': 'Royal Challengers Bengaluru', 'SRH': 'Sunrisers Hyderabad'}[k]
    q = {'name': name, 'bat': [], 'ar': [], 'bowl': [], 'wk': [], 'os': []}; osn = 0
    for nm, role, price in t['p']:
        n = title(nm); a = ALIAS.get(n, n); kk = key(a); g = -1; how = ''; country = ''
        if kk in old: g, o, _ = old[kk]; how = 'squad'; country = 'overseas' if o else 'India'
        if n in MAN: g = MAN[n]; how = 'manual'
        if g < 0 and kk in auc and auc[kk][0] and len(pmi.get(auc[kk][0], [])) == 1:
            g = pmi[auc[kk][0]][0]; how = 'auction list'; country = auc[kk][1]
        if g < 0:
            w = norm(a); c = fn.get((w[0], w[-1]), []) if w else []
            if len(c) == 1: g = c[0]; how = 'players file'
            elif len(c) > 1: how = 'ambiguous ' + ','.join(f'{x}:{PM[x]}' for x in c[:6])
        if kk in auc and not country: country = auc[kk][1]
        if g >= 0 and cn(g): country = cn(g)
        ov = 1 if country and country != 'India' and country != 'overseas' or country == 'overseas' else 0
        cat = {'B': 'bat', 'K': 'bat', 'A': 'ar', 'W': 'bowl'}[role]
        q[cat].append(n)
        if role == 'K': q['wk'].append(n)
        if ov: q['os'].append(n); osn += 1
        PIN[n] = g
        if g >= 0: used[g].append(k + ' ' + n)
        rep.append(f"{k:5} {n:28} {role} {price:>6}  g={g:<6} {PM[g] if g >= 0 else '-':24} {country or '?':14} {how}")
    q['_check'] = (osn, t['os'], len(t['p']), t['n'])
    SQ[k] = q
bad = [f"{k}: overseas {q['_check'][0]} v NDTV {q['_check'][1]}" for k, q in SQ.items() if q['_check'][0] != q['_check'][1]]
dups = {g: v for g, v in used.items() if len(v) > 1}
for q in SQ.values(): q.pop('_check')
with open(os.path.join(R, 'pipeline_scripts/ap/squads.py'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('# Final IPL 2027 squads after the auction (tools/auction/ipl2027_final_squads.json), written by tools/auction/match_squads.py\n')
    f.write('SQ={\n' + ',\n'.join(f"'{k}':" + repr(v) for k, v in SQ.items()) + '}\n')
    f.write('# site player id for every squad name (-1 = no T20 data on the site)\nPIN=' + repr(PIN) + '\n')
with open(os.path.join(R, 'tools/auction/squads_report.txt'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('\n'.join(rep) + '\n\nOverseas mismatches: ' + ('; '.join(bad) or 'none') + '\nDuplicate ids: ' + repr(dups) + '\n')
print('players', len(rep), 'unmatched', sum(1 for v in PIN.values() if v < 0))
print('overseas mismatches', bad); print('dups', dups)
for l in rep:
    if 'g=-1' in l or 'ambiguous' in l or 'players file' in l: print(l)
