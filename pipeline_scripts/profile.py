import pandas as pd,numpy as np,pickle,json,gzip,base64,time,collections,sys,os
G=sys.argv[1];PF='t20_' if G=='m' else 'w20_';BASE='/mnt/user-data/outputs/pipeline/' if G=='m' else '/mnt/user-data/outputs/wpipe/'
NSH=48 if G=='m' else 16;OUT=f'/mnt/user-data/outputs/prof/{G}';os.makedirs(OUT,exist_ok=True)
t0=time.time();Z=np.load(BASE+PF+'compact.npz');mp=pickle.load(open(BASE+PF+'maps.pkl','rb'));P=mp['players'];names=pickle.load(open(BASE+PF+'names.pkl','rb'));K=mp['kinds'];TEAMS=mp['teams']
cols=['mid','inn','over','bi','bat','bowl','ns','pout','fld','rb','rx','rt','xt','wkt','wkind','legal','team']
d=pd.DataFrame({k:Z[k] for k in cols});d=d[d.inn.isin([1,2])]
w=pd.read_pickle(BASE+PF+'wp_rows.pkl');d=d.merge(w,on=['mid','inn','bi'],how='left');del w
m=pd.read_pickle(BASE+PF+'matches2.pkl');mi=m.set_index('mid')
d=d.sort_values(['mid','inn','bi']).reset_index(drop=True)
two=d.groupby('mid').inn.transform('nunique')==2;haswp=d.groupby('mid').wp.transform(lambda s:s.notna().all());d['okw']=two&haswp
d=d.merge(m[['mid','winc']],on='mid',how='left');d['fin']=np.where(d.winc==d.team,1.0,np.where(d.winc>=0,0.0,.5))
d['nxt']=d.groupby(['mid','inn'],sort=False).wp.shift(-1);f2=d[d.inn==2].groupby('mid').wp.first();m1=d.nxt.isna()&(d.inn==1);d.loc[m1,'nxt']=1-d.loc[m1,'mid'].map(f2);d['nxt']=d.nxt.fillna(d.fin);d['sw']=np.where(d.okw,d.nxt-d.wp,0.0)
d=d.reset_index(drop=True)
import collections as _c;KI=_c.defaultdict(lambda:-99,{k:i for i,k in enumerate(K)});RET={KI['retired hurt'],KI['retired not out']}
NOBOWL={KI['run out'],KI['obstructing the field'],KI['handled the ball'],KI['hit the ball twice']}|RET
d['face']=(d.xt!=1).astype(np.int8);d['four']=(d.rb==4).astype(np.int8);d['six']=(d.rb==6).astype(np.int8);d['dotb']=((d.rb==0)&(d.xt!=1)).astype(np.int8)
d['conc']=np.where(d.xt.isin([3,4,5]),0,d.rt);d['dotw']=((d.conc==0)&(d.legal==1)).astype(np.int8)
d['bout']=((d.wkt==1)&(d.pout==d.bat)).astype(np.int8);d['bwk']=((d.wkt==1)&(~d.wkind.isin(NOBOWL))).astype(np.int8)
d['ph']=np.where(d.over<6,0,np.where(d.over<15,1,2));d['bnd']=(d.four+d.six)
gk=['mid','inn','bat'];d['cr']=d.groupby(gk).rb.cumsum();d['cb']=d.groupby(gk).face.cumsum();d['prr']=d.cr-d.rb
def _bm(th):
    x=d[(d.cr>=th)&(d.prr<th)&(d.face==1)].drop_duplicates(gk);return {(int(r.mid),int(r.inn),int(r.bat)):int(r.cb) for r in x.itertuples()}
B50=_bm(50);B100=_bm(100);print('b50',len(B50),'b100',len(B100))
print('prep',len(d),round(time.time()-t0),flush=True)
# global tables
comps=sorted(m.comp.unique());ci={c:i for i,c in enumerate(comps)}
teamnames=sorted({t for l in m.teams for t in (l or [])});ti={t:i for i,t in enumerate(teamnames)}
pids=sorted(set(d.bat.unique())|set(d.bowl.unique())|set(d.ns.unique()));gid={p:i for i,p in enumerate(pids)};pname=[names.get(P[p],P[p]) for p in pids]
dup=len(pname)-len(set(pname));print('players',len(pids),'duplicate names',dup)
mm=mi[['date','comp','teams','winc']].copy();mm['ymd']=mm.date.str.replace('-','').astype(int);mm['ci']=mm.comp.map(ci)
ymd=mm.ymd.to_dict();cmp_=mm.ci.to_dict();tms=mm.teams.to_dict()
tn=lambda t:TEAMS[t]
def opp(mid,team):
    l=tms[mid] or [];o=[x for x in l if x!=tn(team)];return ti.get(o[0],-1) if o else -1
# bowler categories
CATS=['Pace','Spin','Powerplay bowlers','Middle-overs controllers','Strike bowlers','Death bowlers','All-phase bowlers','Other bowlers','Right-arm pace','Left-arm pace','Offspin','Legspin','Left-arm orthodox','Left-arm wrist-spin']
sc=json.loads(gzip.decompress(base64.b64decode(open(BASE+('scout_b64.txt' if G=='m' else 'wscout_b64.txt')).read())))['scout']
broles={};
for r in sc['ROLES']['bowl']['rows']:broles[sc['names'][r[0]]]=sc['ROLES']['bowl']['roles'][r[1]]
aroles={}
for r in sc['ROLES']['bat']['rows']:aroles[sc['names'][r[0]]]=sc['ROLES']['bat']['roles'][r[1]]
STY=pickle.load(open('/mnt/user-data/outputs/players/styles_'+G+'.pkl','rb'))
def bcats(n,p):
    c=[];st=STY.get(p,{})
    t=st.get('bt')
    if t in('pace','spin'):c.append(0 if t=='pace' else 1)
    if st.get('g',-1)>=0:c.append(8+st['g'])
    r=broles.get(n)
    c.append({'Powerplay bowler':2,'Middle-overs controller':3,'Strike bowler':4,'Death bowler':5,'All-phase bowler':6}.get(r,7))
    return c
bcat={p:bcats(pname[gid[p]],p) for p in pids}
hcat={p:(0 if STY.get(p,{}).get('h')=='L' else 1 if STY.get(p,{}).get('h')=='R' else -1) for p in pids}
R={}
def rec(p):
    g=gid[p]
    if g not in R:R[g]={'b':[],'w':[],'ph':[],'pw':[],'vb':[],'vw':[],'cat':[],'catw':[],'fld':[0,0,0]}
    return R[g]
# batting innings
Gb=d.groupby(['mid','inn','bat'],sort=False)
bt=Gb.agg(runs=('rb','sum'),balls=('face','sum'),f=('four','sum'),s=('six','sum'),dots=('dotb','sum'),sw=('sw','sum'),first=('bi','min'),team=('team','first')).reset_index()
nsf=d.groupby(['mid','inn','ns']).bi.min().reset_index().rename(columns={'ns':'bat','bi':'first2'});bt=bt.merge(nsf,on=['mid','inn','bat'],how='outer')
bt['first']=bt[['first','first2']].min(axis=1)
tm_=d.groupby(['mid','inn']).team.first().rename('t2').reset_index();bt=bt.merge(tm_,on=['mid','inn'],how='left');bt['team']=bt.team.fillna(bt.t2).astype(int)
for c in('runs','balls','f','s','dots','sw'):bt[c]=bt[c].fillna(0)
bt=bt.sort_values(['mid','inn','first']);bt['pos']=bt.groupby(['mid','inn']).cumcount()+1
wk=d[(d.wkt==1)&(~d.wkind.isin(RET))][['mid','inn','pout','wkind','bowl','fld']];outinfo={(r.mid,r.inn,r.pout):r for r in wk.itertuples()}
CRED={KI[k] for k in('caught','bowled','lbw','stumped','caught and bowled','hit wicket')}
for r in bt.itertuples():
    o=outinfo.get((r.mid,r.inn,r.bat));k=int(o.wkind) if o is not None else -1
    bg=gid[o.bowl] if (o is not None and k in CRED) else -1
    fg=gid[o.fld] if (o is not None and o.fld>=0 and k in(KI['caught'],KI['stumped'],KI['run out']) and o.fld in gid) else -1
    won=2 if mi.winc[r.mid]<0 else int(mi.winc[r.mid]==r.team)
    rec(r.bat)['b'].append([r.mid,ymd[r.mid],cmp_[r.mid],opp(r.mid,r.team),r.inn,int(r.runs),int(r.balls),int(r.f),int(r.s),int(r.dots),k,bg,fg,int(round(r.sw*1000)),int(r.pos),won,ti.get(tn(r.team),-1),B50.get((int(r.mid),int(r.inn),int(r.bat)),0),B100.get((int(r.mid),int(r.inn),int(r.bat)),0)])
print('bat inns',len(bt),round(time.time()-t0),flush=True)
# bowling innings
bw=d.groupby(['mid','inn','bowl'],sort=False).agg(b=('legal','sum'),r=('conc','sum'),w=('bwk','sum'),dots=('dotw','sum'),bd=('bnd','sum'),sw=('sw','sum'),team=('team','first')).reset_index()
ov=d.groupby(['mid','inn','bowl','over']).agg(r=('conc','sum'),b=('legal','sum')).reset_index();ov=ov[(ov.b>=6)&(ov.r==0)].groupby(['mid','inn','bowl']).size().to_dict()
for r in bw.itertuples():
    won=2 if mi.winc[r.mid]<0 else int(mi.winc[r.mid]!=r.team)
    rec(r.bowl)['w'].append([r.mid,ymd[r.mid],cmp_[r.mid],ti.get(tn(r.team),-1),r.inn,int(r.b),int(r.r),int(r.w),int(r.dots),int(ov.get((r.mid,r.inn,r.bowl),0)),int(r.bd),int(round(-r.sw*1000)),won,opp(r.mid,r.team)])
print('bowl inns',len(bw),round(time.time()-t0),flush=True)
# phase cubes
d['ci']=d.mid.map(cmp_);d['yr']=(d.mid.map(ymd)//10000-2000).astype(int)
pb=d.groupby(['bat','ci','ph']).agg(b=('face','sum'),r=('rb','sum'),o=('bout','sum'),dt=('dotb','sum'),f=('four','sum'),s=('six','sum')).reset_index()
for r in pb.itertuples():rec(r.bat)['ph'].append([int(r.ci),int(r.ph),int(r.b),int(r.r),int(r.o),int(r.dt),int(r.f),int(r.s)])
pw=d.groupby(['bowl','ci','ph']).agg(b=('legal','sum'),r=('conc','sum'),w=('bwk','sum'),dt=('dotw','sum'),bd=('bnd','sum')).reset_index()
for r in pw.itertuples():rec(r.bowl)['pw'].append([int(r.ci),int(r.ph),int(r.b),int(r.r),int(r.w),int(r.dt),int(r.bd)])
print('phases',round(time.time()-t0),flush=True)
pr=d.groupby(['bat','bowl','ci','yr']).agg(b=('face','sum'),r=('rb','sum'),o=('bout','sum'),dt=('dotb','sum'),f=('four','sum'),s=('six','sum'),w=('bwk','sum'),legal=('legal','sum'),conc=('conc','sum'),dw=('dotw','sum'),bd=('bnd','sum')).reset_index()
tb=pr.groupby(['bat','bowl']).b.transform('sum');tl=pr.groupby(['bat','bowl']).legal.transform('sum')
print('pairs',len(pr),round(time.time()-t0),flush=True)
catagg=collections.defaultdict(lambda:[0]*6)
for r in pr.itertuples():
    for c in bcat[r.bowl]:
        a=catagg[(r.bat,c,r.ci,r.yr)];a[0]+=r.b;a[1]+=r.r;a[2]+=r.o;a[3]+=r.dt;a[4]+=r.f;a[5]+=r.s
vbm=pr[tb>=6]
for r in vbm.itertuples():rec(r.bat)['vb'].append([gid[r.bowl],int(r.ci),int(r.yr),int(r.b),int(r.r),int(r.o),int(r.dt),int(r.f),int(r.s)])
vwm=pr[(tl>=6)&(pr.legal>0)]
for r in vwm.itertuples():rec(r.bowl)['vw'].append([gid[r.bat],int(r.ci),int(r.yr),int(r.legal),int(r.conc),int(r.w),int(r.dw),int(r.bd)])
catw=collections.defaultdict(lambda:[0]*5)
for r in pr.itertuples():
    h=hcat[r.bat]
    if h<0 or r.legal<=0:continue
    a=catw[(r.bowl,h,r.ci,r.yr)];a[0]+=r.legal;a[1]+=r.conc;a[2]+=r.w;a[3]+=r.dw;a[4]+=r.bd
for (p,h,ci_,yr_),a in catw.items():rec(p)['catw'].append([h,int(ci_),int(yr_)]+[int(x) for x in a])
for (p,c,ci_,yr_),a in catagg.items():rec(p)['cat'].append([c,int(ci_),int(yr_)]+[int(x) for x in a])
gl=set(gid)
fl=d[(d.wkt==1)&(d.fld>=0)&(d.fld.isin(gl))]
for k,col in((KI['caught'],0),(KI['stumped'],1),(KI['run out'],2)):
    for p,n in fl[fl.wkind==k].groupby('fld').size().items():rec(p)['fld'][col]+=int(n)
for p,n in d[(d.wkt==1)&(d.wkind==KI['caught and bowled'])].groupby('bowl').size().items():rec(p)['fld'][0]+=int(n)
rt=pickle.load(open(BASE+PF+'ratings.pkl','rb'));rk={}
for key,short in(('bat','bat'),('bowl','bow')):
    rows=sorted(rt[key]['rows'],key=lambda x:-x[1])
    for i,x in enumerate(rows):rk[(short,int(x[0]))]=[round(float(x[1]),1),i+1,len(rows),int(x[2])]
qr=pickle.load(open(BASE+PF+'qrt.pkl','rb'))
for (sh_,p_),v_ in qr.items():rk[(sh_,p_)]=v_
ps=pickle.load(open(BASE+PF+'war.pkl','rb'))['ps']
wg=ps.groupby(['p','comp']).apply(lambda x:[round(float(x.war.sum())*100,1),int(x.n.sum()),round(float(x.war[x.year>=2024].sum())*100,1),int(x.n[x.year>=2024].sum())],include_groups=False)
war=collections.defaultdict(list)
for (p,c),v in wg.items():
    if c in ci:war[int(p)].append([ci[c]]+v)
it=d[d.ci==ci['T20I']] if 'T20I' in ci else d.iloc[:0]
cnt=collections.defaultdict(collections.Counter)
for (p,t),n in it.groupby(['bat','team']).size().items():cnt[int(p)][TEAMS[t]]+=int(n)
for p in pids:
    g=gid[p];r=rec(p);nm=pname[g];o={}
    for short in('bat','bow'):
        if (short,int(p)) in rk:o[short]=rk[(short,int(p))]
    r['rt']=o;r['rl']=[aroles.get(nm,''),broles.get(nm,'')];r['war']=war.get(int(p),[]);r['ct']=cnt[int(p)].most_common(1)[0][0] if cnt[int(p)] else ''
    for k in list(r):
        if r[k] in([],{},['',''],''):del r[k]

nat={ti[TEAMS[t]] for t in it.team.unique()} if len(it) else set()
ctry={g:r['ct'] for g,r in R.items() if r.get('ct')}
GR={};GL=[]
def gi(k,n):
    if (k,n) not in GR:GR[(k,n)]=len(GL);GL.append([n,k])
    return GR[(k,n)]
A=collections.defaultdict(lambda:{})
def upd(grp,g,key,val,better,mid):
    dct=A[(grp,key)];o=dct.get(g)
    if o is None or better(val,o[0]):dct[g]=(val,mid)
def addv(grp,g,key,x):
    dct=A[(grp,key)];o=dct.get(g);dct[g]=((o[0] if o else 0)+x,0)
for g,r in R.items():
    gs_c=gi('c',ctry[g]) if g in ctry else None
    for x in r.get('b',[]):
        grps=[]
        if gs_c is not None:grps.append(gs_c)
        if x[16]>=0 and x[16] not in nat:grps.append(gi('t',teamnames[x[16]]))
        for grp in grps:
            addv(grp,g,0,x[5]);addv(grp,g,2,x[8])
            upd(grp,g,3,(x[5],-x[6]),lambda a,b:a>b,x[0])
            if x[17]>0:upd(grp,g,4,x[17],lambda a,b:a<b,x[0])
            if x[18]>0:upd(grp,g,5,x[18],lambda a,b:a<b,x[0])
    for x in r.get('w',[]):
        grps=[]
        if gs_c is not None:grps.append(gs_c)
        if x[13]>=0 and x[13] not in nat:grps.append(gi('t',teamnames[x[13]]))
        for grp in grps:
            addv(grp,g,1,x[7])
            if x[7]>0:upd(grp,g,6,(x[7],-x[6]),lambda a,b:a>b,x[0])
ORD={0:(lambda v:-v),1:(lambda v:-v),2:(lambda v:-v),3:(lambda v:(-v[0],-v[1])),4:(lambda v:v),5:(lambda v:v),6:(lambda v:(-v[0],-v[1]))}
DISP={3:lambda v:v[0],6:lambda v:[v[0],-v[1]]}
ents=collections.defaultdict(list);lead={}
for (grp,key),dct in A.items():
    items=[(g,v,m) for g,(v,m) in dct.items() if (key not in(0,1,2) or v>0)]
    items.sort(key=lambda t:ORD[key](t[1]));f=DISP.get(key,lambda v:v)
    prevk=None;rank=0
    for i,(g,v,m) in enumerate(items[:25]):
        k=ORD[key](v)
        if k!=prevk:rank=i+1;prevk=k
        ents[g].append([grp,key,rank,f(v),m])
    if items:lead.setdefault(str(grp),{})[str(key)]=[[g,f(v),m] for g,v,m in items[:5]]
for g,l in ents.items():
    l.sort(key=lambda e:(e[2],e[1]));R[g]['rec']=l[:14]
usedg={e[0] for l in ents.values() for e in l[:14]}
recl={k:v for k,v in lead.items() if int(k) in usedg}
print('rec groups',len(GL),'used',len(usedg),'players with rec',len(ents))
print('records',len(R),round(time.time()-t0),flush=True)
sh=[{} for _ in range(NSH)]
for g,r in R.items():sh[g%NSH][str(g)]=r
tot=0
for i,x in enumerate(sh):
    raw=json.dumps(x,separators=(',',':'),allow_nan=False);b=base64.b64encode(gzip.compress(raw.encode(),9)).decode();open(f'{OUT}/{i}.txt','w').write(b);tot+=len(b)
act={g:sum(x[5] for x in r.get('b',[]))+sum(x[5] for x in r.get('w',[])) for g,r in R.items()}
best={}
for g,n in enumerate(pname):
    if n not in best or act.get(g,0)>act.get(best[n],0):best[n]=g
dupwin={n:g for n,g in best.items() if pname.count(n)>1} if False else {n:g for n,g in best.items() if sum(1 for x in pname if x==n)>1}
cts=sorted(set(ctry.values()));ctx={c:i for i,c in enumerate(cts)}
psum=[]
for g in range(len(pname)):
    r=R.get(g,{});b=r.get('b',[]);w=r.get('w',[])
    psum.append([len(b),sum(x[5] for x in b),len(w),sum(x[7] for x in w),max([x[1] for x in b+w])//10000 if (b or w) else 0,ctx.get(ctry.get(g),-1)])
meta=dict(psum=psum,cts=cts,recg=GL,recl=recl,dupwin=dupwin,names=pname,comps=comps,teams=teamnames,cats=CATS,kinds=K,nsh=NSH)
raw=json.dumps({'pmeta':meta},separators=(',',':'),allow_nan=False);open(f'{OUT}/meta_b64.txt','w').write(base64.b64encode(gzip.compress(raw.encode(),9)).decode())
print('shards',NSH,tot//1024,'KB; meta',len(raw)//1024,'KB raw',round(time.time()-t0))

# ---- style shard (aligned with gid order): [hand 0/1/2, bowl label idx, type 0/1/2, group, role, batting role, allrounder, country, birth year, avg position*10, full name idx]
ST=['']
def si(x):
    x=x or ''
    if x not in ST:ST.append(x)
    return ST.index(x)
rows_=[]
for p_ in pids:
    s_=STY.get(p_,{})
    rows_.append([{'L':1,'R':2}.get(s_.get('h'),0),si(s_.get('lab')),{'pace':1,'spin':2}.get(s_.get('bt'),0),s_.get('g',-1),si(s_.get('role')),si(s_.get('br')),si(s_.get('ao')),si(s_.get('cn')),s_.get('by') or 0,int(round((s_.get('pos') or 0)*10)),si(s_.get('fn') if s_.get('fn') and s_.get('fn')!=pname[gid[p_]] else ''),s_.get('dob') or 0])
raw=json.dumps({'st':{'S':ST,'r':rows_}},separators=(',',':'),allow_nan=False);open(f'{OUT}/st_b64.txt','w').write(base64.b64encode(gzip.compress(raw.encode(),9)).decode());print('style shard',len(raw)//1024,'KB')
