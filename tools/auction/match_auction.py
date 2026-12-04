"""Match the IPL 2027 auction list (from the official PDF) to app player names and write site/ps/mauc.txt.
Input : tools/auction/ipl2027_auction_list.json  (rows extracted from the PDF)
Output: site/ps/mauc.txt  (base64 gzip JSON, loaded in the app with ldPSF('auc'))
        tools/auction/match_report.txt
Match order: exact date of birth + surname; name-only matches (full name, or surname + first initial, same country)
are used only when the app has no date of birth for that player, since a known different DOB means a different person.
Usage: python tools/auction/match_auction.py"""
import base64, datetime as dt, gzip, json, os, re, unicodedata
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
J = lambda *p: os.path.join(R, *p)

def norm(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z ]+', ' ', s).split()

rows = json.load(open(J('tools', 'auction', 'ipl2027_auction_list.json'), encoding='utf-8'))
names = json.loads(gzip.decompress(open(J('site', 'ch', 'pmeta.bin'), 'rb').read()))['pmeta']['names']
st = json.loads(gzip.decompress(base64.b64decode(open(J('site', 'ps', 'ms.txt')).read().strip())))['st']
S, ST = st['S'], st['r']
EPOCH = dt.date(1970, 1, 1)

people = []  # (g, app name, full name tokens, name tokens, country, dob days)
for g, nm in enumerate(names):
    r = ST[g] if g < len(ST) else None
    fn = S[r[10]] if r and r[10] is not None and r[10] < len(S) else ''
    cn = S[r[7]] if r and r[7] is not None and r[7] < len(S) else ''
    dob = r[11] if r and len(r) > 11 else 0
    people.append((g, nm, norm(fn), norm(nm), cn, dob))

by_dob = {}
for p in people:
    if p[5]:
        by_dob.setdefault(p[5], []).append(p)

COMMON = {'kumar','singh','sharma','patel','yadav','khan','verma','gupta','reddy','rao','ali','ahmed','shah','das','mishra','pandey','chaudhary','rawat','raj','jain','nair'}
ROLE = {'BATTER': 'bat', 'WICKETKEEPER': 'wk', 'ALL-ROUNDER': 'ar', 'BOWLER': 'bowl'}
def btype(s):
    s = (s or '').lower()
    return 'Spin' if re.search(r'spin|orthodox|unorthodox|chinaman|leg|off', s) else 'Pace' if s else ''

out, report, used = [], [], set()
for r in rows:
    first, last = norm(r['first']), norm(r['last'])
    full = first + last
    sur = last[-1] if last else (first[-1] if first else '')
    try:
        d, m, y = map(int, r.get('dob', '').split('/'))
        dd = (dt.date(y, m, d) - EPOCH).days
    except Exception:
        dd = None
    hit, how = None, ''
    # 1) same date of birth and the surname appears in the full or app name
    for p in by_dob.get(dd, []) if dd else []:
        toks = set(p[2]) | set(p[3])
        if sur in toks:
            hit, how = p, 'dob'
            break
    # 2) full name tokens all present in Cricsheet full name, same country
    if not hit:
        c = [p for p in people if not p[5] and p[2] and all(t in p[2] for t in full) and (not p[4] or p[4] == r['country'])]
        if len(c) == 1:
            hit, how = c[0], 'fullname'
    # 3) surname + first initial in app name, same country, unique
    if not hit and first:
        def ok3(p):
            if p[5] or not p[3] or sur not in p[3] or (p[4] and p[4] != r['country']):
                return False
            f0 = p[3][0]
            if len(f0) > 2 and f0 != sur:          # app shows a real first name: it must be the same name
                return f0 == first[0]
            return f0[0] == first[0][0] and sur not in COMMON   # initials only: trust rarer surnames alone
        c = [p for p in people if ok3(p)]
        if len(c) == 1:
            hit, how = c[0], 'initial'
    nm = hit[1] if hit else None
    if nm in used:
        report.append(f'DUPLICATE {r["sr"]} {r["first"]} {r["last"]} -> {nm}')
    if nm:
        used.add(nm)
    out.append([r['sr'], nm, (r['first'] + ' ' + r['last']).strip(), ROLE.get(r['role'], ''), btype(r['bowl']),
                r['bat'], int(r['price'] or 0), r['cua'][:1], r['country'], r['set'], r.get('team26', '')])
    report.append(f'{r["sr"]:>3} {how or "NO MATCH":8} {r["first"]} {r["last"]} ({r["country"]}, {r["role"]}) -> {nm}')

blob = base64.b64encode(gzip.compress(json.dumps({'auc': {'src': 'TATA IPL 2027 Auction List, 3 Dec 2026', 'rows': out}}, separators=(',', ':')).encode(), 9)).decode()
open(J('site', 'ps', 'mauc.txt'), 'w').write(blob)
open(J('tools', 'auction', 'match_report.txt'), 'w', encoding='utf-8').write('\n'.join(report))
n = sum(1 for o in out if o[1])
print(f'matched {n}/{len(out)}; wrote site/ps/mauc.txt ({len(blob)//1024} KB)')
