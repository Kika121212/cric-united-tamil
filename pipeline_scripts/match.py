import pandas as pd,pickle,re,unicodedata,datetime,collections,sys
pl=pd.read_pickle('players.pkl');H=pickle.load(open('hex2names.pkl','rb'));EV=pickle.load(open('evid.pkl','rb'))
EP=datetime.date(1970,1,1)
def dd(x):
    return None if x is None or x!=x else (EP+datetime.timedelta(days=int(x))).isoformat()
pl['debut']=pl.debut_date.map(dd);pl['last']=pl.last_match_date.map(dd)
def norm(s):
    s=unicodedata.normalize('NFKD',s if isinstance(s,str) else '').encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9 ]','',s).strip()
def strip(n):return re.sub(r'\s*\(\d+\)$','',n)
def TN(t):
    t=norm(t).replace('st ','saint ');return t
def TK(t):
    t=TN(t).split();return ' '.join(t[:-1]) if len(t)>=2 else ' '.join(t)
pl['tset']=[{TN(t) for t in (x if isinstance(x,list) else [])} for x in pl.teams_played_for];pl['tkey']=[{TK(t) for t in (x if isinstance(x,list) else [])} for x in pl.teams_played_for]
pl['fm']=[set(x) if isinstance(x,list) else set() for x in pl.formats_played]
byname=collections.defaultdict(list)
for i,r in pl.iterrows():byname[(r.gender,norm(strip(r['name'])))].append(i)
bysur=collections.defaultdict(list)
for i,r in pl.iterrows():
    t=norm(strip(r['name'])).split();bysur[(r.gender,t[-1] if t else '')].append(i)
def dsh(a,b):return (datetime.date.fromisoformat(a)-datetime.date.fromisoformat(b)).days
def score(r,e,ours_names,primary):
    s=0;nm=norm(strip(r['name']))
    if nm==norm(primary):s+=3
    elif nm in {norm(x) for x in ours_names}:s+=2
    ot={TN(t) for t in e['teams']};ok={TK(t) for t in e['teams']}
    ov=len(r.tset&ot)+len(r.tkey&ok)
    s+=min(ov,2)*2
    dok=False
    if r.debut and r['last']:
        dok=not(dsh(e['d1'],r.debut)<-550 or dsh(e['d0'],r['last'])>550)
        s+=2 if dok else -2
    t20='T20' in r.fm or 'IT20' in r.fm
    s+=1 if t20 else -4
    return s,(ov>0,dok,t20)
def initials_ok(our,cand_name,cand_full):
    o=norm(our).split();c=norm(strip(cand_name)).split();f=norm(cand_full).split()
    if not o or not c or o[-1]!=c[-1]:return False
    oi=''.join(x[0] for x in o[:-1]) if all(len(x)>0 for x in o[:-1]) else ''
    # our given tokens: either an initials block (all caps) or full given names
    og=o[:-1]
    if not og:return True
    if len(og)==1 and len(og[0])<=4:   # initials block like 'rg' / 'dj'
        ini=og[0];fi=''.join(x[0] for x in f[:-1]);ci=''.join(x[0] for x in c[:-1])
        return fi.startswith(ini) or ci.startswith(ini) or ini.startswith(fi[:len(ini)]) and len(fi)>=1 and fi[:1]==ini[:1] and False
    # full given names: each token must prefix a full_name token in order
    ft=f[:-1];j=0
    for t in og:
        while j<len(ft) and not ft[j].startswith(t):j+=1
        if j==len(ft):return False
        j+=1
    return True
res={}
for g,key in(('m','male'),('w','female')):
    mp=pickle.load(open({'m':'/mnt/user-data/outputs/pipeline/t20_maps.pkl','w':'/mnt/user-data/outputs/wpipe/w20_maps.pkl'}[g],'rb'));P=mp['players']
    nm=pickle.load(open({'m':'/mnt/user-data/outputs/pipeline/t20_names.pkl','w':'/mnt/user-data/outputs/wpipe/w20_names.pkl'}[g],'rb'))
    ev=EV[g];out={};log=[]
    for p,e in ev.items():
        hx=P[p];primary=nm.get(hx,hx);alias=set(H.get(hx,{}).keys())|{primary}
        cand=set()
        for a in alias:
            for gg in (key,):cand|=set(byname.get((gg,norm(a)),[]))
        how='exact'
        if not cand:
            for a in alias:
                t=norm(a).split()
                if not t:continue
                for i in bysur.get((key,t[-1]),[]):
                    r=pl.loc[i]
                    if initials_ok(a,r['name'],r.full_name):cand.add(i)
            how='fuzzy'
        if not cand:
            other='female' if key=='male' else 'male'
            for a in alias:cand|=set(byname.get((other,norm(a)),[]))
            how='othergender'
        if not cand:out[p]=None;log.append((p,primary,'none',0,0,''));continue
        sc=sorted(((score(pl.loc[i],e,alias,primary),i) for i in cand),key=lambda x:-x[0][0])
        (s1,(ov1,dk1,t1)),i1=sc[0];s2=sc[1][0][0] if len(sc)>1 else -99
        if how=='exact':good=t1 and (ov1 or dk1) and s1>=4
        elif how=='fuzzy':good=t1 and ov1 and s1>=7
        else:good=t1 and ov1 and dk1 and s1>=9
        if good and s1-s2>=2:out[p]=(i1,s1);log.append((p,primary,how,s1,s2,pl.loc[i1,'name']))
        else:out[p]=None;log.append((p,primary,how+'-amb',s1,s2,pl.loc[i1,'name']))
    # one parquet row claimed by several of our players: keep the best-scoring one only
    claim=collections.defaultdict(list)
    for p,v in out.items():
        if v:claim[v[0]].append((v[1],p))
    for i,L in claim.items():
        if len(L)>1:
            L.sort(reverse=True)
            for sc_,p in L[1:] if L[0][0]-L[1][0]>=2 else L:
                out[p]=None;log.append((p,nm.get(P[p],P[p]),'dup-claim',sc_,0,pl.loc[i,'name']))
    out={p:(v[0] if v else None) for p,v in out.items()}
    res[g]=(out,log)
    c=collections.Counter(l[2] for l in log);print(g,len(ev),sum(1 for v in out.values() if v is not None),dict(c))
pickle.dump(res,open('match.pkl','wb'))
