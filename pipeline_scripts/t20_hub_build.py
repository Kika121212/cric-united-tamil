import pickle,json,gzip,base64,re,collections
f=pickle.load(open('hub/final.pkl','rb')); names=pickle.load(open('t20_names.pkl','rb')); maps=pickle.load(open('t20_maps.pkl','rb')); P=maps['players']; T=maps['teams']
out=f['out']; pm={}; tm={}
def pi(c):
    if c is None or c<0: return -1
    if c not in pm: pm[c]=len(pm)
    return pm[c]
def ti(c):
    if c is None or c<0: return -1
    if c not in tm: tm[c]=len(tm)
    return tm[c]
for c,o in out.items():
    for x in o['m']:
        x['t1']=ti(x['t1']); x['t2']=ti(x['t2']); x['w']=ti(x['w']); x['tw']=ti(x['tw'])
        x['pf']=[[ [pi(r[0]),r[1],r[2]] for r in inn] for inn in x['pf']]
        x['m']=[[q[0],pi(q[1]),pi(q[2]),q[3],q[4]] for q in x['m']]
    o['cb']=[[r[0],ti(r[1]),r[2],r[3]] for r in o['cb']]; o['col']=[[r[0],ti(r[1]),r[2],r[3],r[4],r[5],r[6]] for r in o['col']]
    o['luck']=[[ti(r[0])]+r[1:] for r in o['luck']]
    o['elo']['series']={str(ti(int(k))):v for k,v in o['elo']['series'].items()}; o['elo']['final']={str(ti(int(k))):v for k,v in o['elo']['final'].items()}
    for k in ('bat','bow','batLow','bowLow'): o['lead'][k]=[[pi(r[0])]+r[1:] for r in o['lead'][k]]
glob={k:[[pi(r[0])]+r[1:] for r in v] for k,v in f['glob'].items()}
AB={'United States of America':'USA','United Arab Emirates':'UAE','South Africa':'SA','New Zealand':'NZ','West Indies':'WI','Sri Lanka':'SL','Papua New Guinea':'PNG','Hong Kong':'HK','Saudi Arabia':'KSA','Isle of Man':'IOM'}
def ab(n):
    if n in AB: return AB[n]
    w=[x for x in re.split(r'[\s\-]+',n) if x and x[0].isalpha()]
    return (''.join(x[0] for x in w)[:4] if len(w)>=2 else n[:3]).upper()
inv_t={v:k for k,v in tm.items()}; inv_p={v:k for k,v in pm.items()}
teams=[T[inv_t[i]] for i in range(len(tm))]; players=[names.get(P[inv_p[i]],P[inv_p[i]]) for i in range(len(pm))]
LBL={'IPL':'Indian Premier League','BBL':'Big Bash League','SA20':'SA20','PSL':'Pakistan Super League','CPL':'Caribbean Premier League','ILT20':'International League T20','MLC':'Major League Cricket','LPL':'Lanka Premier League','BPL':'Bangladesh Premier League','Blast':'T20 Blast (England)','SMAT':'Syed Mushtaq Ali Trophy','SuperSmash':'Super Smash (NZ)','Hundred':'The Hundred (100 balls)','CSA T20':'CSA T20 Challenge','T20I':'T20 Internationals','Ireland IP':'Ireland Inter-Provincial','SL Major Clubs':'SL Major Clubs'}
cm=f['comp_meta']; 
for r in cm: r['name']=LBL.get(r['c'],r['c'])
cm.sort(key=lambda r:-r['n'])
core=dict(comps=cm,ly=f['ly'],teams=teams,ab=[ab(t) for t in teams],players=players,glob=glob,model=dict(chase=[0.401,0.897],first=[0.621,0.706]))
enc=lambda o:base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':'),ensure_ascii=False).encode(),9)).decode()
CH={'core':enc(core)}; sizes={'core':(len(json.dumps(core))//1024,len(CH['core'])//1024)}
for c,o in out.items():
    if c not in {r['c'] for r in cm}: continue
    raw=json.dumps(o,separators=(',',':'),ensure_ascii=False); CH['c_'+c]=base64.b64encode(gzip.compress(raw.encode(),9)).decode(); sizes[c]=(len(raw)//1024,len(CH['c_'+c])//1024)
json.dump(CH,open('hub/chunks.json','w')); print(sizes); print('total b64 KB',sum(len(v) for v in CH.values())//1024,'players',len(players),'teams',len(teams))
