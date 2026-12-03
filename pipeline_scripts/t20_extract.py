import zipfile,json,os,time,pickle,hashlib
import pandas as pd
Z='/mnt/user-data/uploads/all_json.zip'; P='/mnt/user-data/outputs/pipeline'; SH=P+'/shards'; os.makedirs(SH,exist_ok=True)
idx=pd.read_json(P+'/index.jsonl',lines=True)
sel=idx[(idx.mt.isin(['T20','IT20']))&(idx.g=='male')].sort_values('f').f.tolist()
COMP={'Indian Premier League':'IPL','Big Bash League':'BBL','SA20':'SA20','Pakistan Super League':'PSL','Caribbean Premier League':'CPL','International League T20':'ILT20','Major League Cricket':'MLC','Lanka Premier League':'LPL','Bangladesh Premier League':'BPL','Vitality Blast':'Blast','NatWest T20 Blast':'Blast','Vitality Blast Men':'Blast','Syed Mushtaq Ali Trophy':'SMAT','Super Smash':'SuperSmash',"The Hundred Men's Competition":'Hundred','CSA T20 Challenge':'CSA T20','Ram Slam T20 Challenge':'CSA T20','CSA Pro20':'CSA T20','MiWAY T20 Challenge':'CSA T20','Mzansi Super League':'MSL','Nepal Premier League':'NPL','Cricket Ireland Inter-Provincial Twenty20 Trophy':'Ireland IP','Major Clubs T20 Tournament':'SL Major Clubs'}
XT={'wides':1,'noballs':2,'byes':3,'legbyes':4,'penalty':5}
def pid(reg,name):
    if not name: return None
    return reg.get(name) or hashlib.md5(name.encode()).hexdigest()[:8]
z=zipfile.ZipFile(Z); t0=time.time(); CH=1000; chunks=[sel[i:i+CH] for i in range(0,len(sel),CH)]
for ci,files in enumerate(chunks):
    path=f'{SH}/s{ci:03d}.pkl'
    if os.path.exists(path): continue
    if time.time()-t0>230: print('stopping early at chunk',ci); break
    B=[];Mt=[]
    for f in files:
        d=json.loads(z.read(f)); i=d['info']; mid=int(f.split('.')[0]) if f.split('.')[0].isdigit() else abs(hash(f))%10**9
        ev=(i.get('event') or {}).get('name'); tt=i.get('team_type'); comp='T20I' if tt=='international' else COMP.get(ev,'Other club')
        reg=(i.get('registry') or {}).get('people',{}); o=i.get('outcome') or {}; tos=i.get('toss') or {}; off=i.get('officials') or {}
        teams=i.get('teams') or []; names={}
        inns=d.get('innings',[]); tot=[]
        for k,inn in enumerate(inns):
            so=1 if inn.get('super_over') else 0; team=inn.get('team'); bi=0; runs=0; w=0
            for ov in inn.get('overs',[]):
                for dl in ov.get('deliveries',[]):
                    r=dl.get('runs',{}); ex=dl.get('extras') or {}; xt=0
                    for kx,vx in XT.items():
                        if kx in ex: xt=vx if xt==0 or vx in(1,2) else xt
                    wk=dl.get('wickets') or []; w0=wk[0] if wk else None
                    b=dl['batter']; bo=dl['bowler']; ns=dl['non_striker']
                    for nm in (b,bo,ns):
                        if nm: names[pid(reg,nm)]=nm
                    fl=[x.get('name') for x in (w0.get('fielders') or [])] if w0 else []
                    B.append((mid,k+1,so,ov['over'],bi,pid(reg,b),pid(reg,bo),pid(reg,ns),r.get('batter',0),r.get('extras',0),r.get('total',0),xt,1 if w0 else 0,(w0 or {}).get('kind'),pid(reg,w0['player_out']) if w0 else None,pid(reg,fl[0]) if fl else None,team))
                    bi+=1
            tot.append(team)
        Mt.append(dict(mid=mid,f=f,comp=comp,ev=ev,tt=tt,date=(i.get('dates') or [''])[0],season=str(i.get('season')),teams=teams,venue=i.get('venue'),city=i.get('city'),ovs=i.get('overs'),bpo=i.get('balls_per_over'),toss_w=tos.get('winner'),toss_d=tos.get('decision'),
           winner=o.get('winner'),by=o.get('by'),result=o.get('result'),method=o.get('method'),elim=o.get('eliminator'),pom=i.get('player_of_match'),umpires=off.get('umpires'),tv=off.get('tv_umpires'),ref=off.get('match_referees'),stage=(i.get('event') or {}).get('stage'),mn=(i.get('event') or {}).get('match_number'),names=names,repl=bool(i.get('replacements'))))
    pickle.dump((B,Mt),open(path,'wb')); print('chunk',ci,'matches',len(files),'balls',len(B),round(time.time()-t0),'s')
print('shards',len(os.listdir(SH)),'of',len(chunks))
