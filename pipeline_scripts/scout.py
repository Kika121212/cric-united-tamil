import pandas as pd,numpy as np,pickle,json,gzip,base64,time
from sklearn.cluster import KMeans
t0=time.time();Z=np.load('t20_compact.npz');maps=pickle.load(open('t20_maps.pkl','rb'));kinds=maps['kinds'];P=maps['players'];names=pickle.load(open('t20_names.pkl','rb'))
ro=kinds.index('run out')
d=pd.DataFrame({k:Z[k] for k in ['mid','inn','over','bat','bowl','rb','rt','xt','wkt','legal','pout','wkind']});d=d[d.inn.isin([1,2])]
m=pd.read_pickle('t20_matches2.pkl').set_index('mid')
FULL={'Afghanistan','Australia','Bangladesh','England','India','Ireland','New Zealand','Pakistan','South Africa','Sri Lanka','West Indies','Zimbabwe'}
m['tier']=[('T20I-Full' if all(t in FULL for t in (tm or [])) else 'T20I-Assoc') if c=='T20I' else c for c,tm in zip(m.comp,m.teams)]
d['comp']=d.mid.map(m.tier);d['year']=d.mid.map(m.year)
comps=[c for c in d.comp.unique() if (m.tier==c).sum()>=1];d=d[d.comp.isin(comps)&d.xt.isin([0,3,4,5])].copy()
d['bout']=((d.wkt==1)&(d.pout==d.bat)).astype(np.int8);d['bwk']=((d.wkt==1)&(d.wkind!=ro)).astype(np.int8)
d['ph']=np.where(d.over<6,0,np.where(d.over<15,1,2));d['vb']=d.rb-25*d.bout;d['vw']=-(d.rt-25*d.bwk)
for c in('vb','vw'):d[c+'a']=d[c]-d.groupby(['comp','year','inn','ph'])[c].transform('mean')
print('prep',len(d),round(time.time()-t0),flush=True)
NM={}
def nid(p):
    p=int(p)
    if p not in NM:NM[p]=len(NM)
    return NM[p]
def pname(p):return names.get(P[p],P[p])
def als(col,who,minn,K):
    g=d.groupby([who,'comp'])[col].agg(['mean','size']).reset_index();g=g[g['size']>=minn];g.columns=[who,'comp','m','n']
    delta=pd.Series(0.0,index=g.comp.unique())
    for _ in range(60):
        g['x']=g.m+g.comp.map(delta);a=(g.x*g.n).groupby(g[who]).sum()/g.n.groupby(g[who]).sum()
        g['y']=g[who].map(a)-g.m;delta=(g.y*g.n).groupby(g.comp).sum()/g.n.groupby(g.comp).sum();delta-=(delta*g.n.groupby(g.comp).sum()).sum()/g.n.sum()
    ntot=g.n.groupby(g[who]).sum();return g,a,delta,ntot,(a*ntot/(ntot+K))*100
OUT={'names':None};TOPL=['IPL','T20I-Full','SA20','BBL','Hundred','MLC']
S={};ARC={};
for key,col,who,K,KA,minb in(('bat','vba','bat',400,200,1200),('bowl','vwa','bowl',300,150,800)):
    g,a,delta,ntot,rating=als(col,who,30,K)
    lastyr=d.groupby(who).year.max();recent=d[d.year>=2025].groupby([who,'comp']).size().rename('n').reset_index()
    rmain=recent.sort_values('n',ascending=False).drop_duplicates(who).set_index(who);rn=recent.groupby(who).n.sum()
    dl=(delta*100).round(1).to_dict()
    pr=g.groupby('comp').apply(lambda x:None) if False else None
    df=pd.DataFrame({'r':rating,'n':ntot,'last':lastyr.reindex(rating.index),'rn':rn.reindex(rating.index),'pool':rmain.comp.reindex(rating.index)}).dropna()
    df=df[(df['last']>=2025)&(df.n>=500)&(df.rn>=150)]
    df['pool_rank']=0
    for c,x in df.groupby('pool'):df.loc[x.index,'pool_rank']=x.r.rank(ascending=False).astype(int)
    df['g_rank']=df.r.rank(ascending=False).astype(int)
    byp={p:x for p,x in g.groupby(who)}
    rows=[]
    for p,r in df.sort_values('r',ascending=False).head(700).iterrows():
        ev=[[c,int(nn),round(float(mm+dl.get(c,0)/100)*100,1)] for c,mm,nn in zip(byp[p].comp,byp[p].m,byp[p].n)]
        rows.append([nid(p),round(float(r.r),1),int(r.n),r.pool,int(r.pool_rank),int(r.g_rank),int(r['last']),ev])
    S[key]=dict(rows=rows,delta=dl,n=len(df))
    # arcs
    tot=d.groupby(who).size();pl=tot[tot>=minb].index
    y=d[d[who].isin(pl)].groupby([who,'comp','year'])[col].agg(['mean','size']).reset_index();y['x']=(y['mean']+y.comp.map(delta))
    y['w']=y['x']*y['size'];yy=y.groupby([who,'year']).agg(w=('w','sum'),n=('size','sum'));yy['r']=yy.w/yy.n*yy.n/(yy.n+KA)*100
    first=yy.reset_index().groupby(who).year.min()
    arc={};
    for p,x in yy.reset_index().groupby(who):arc[p]=[[int(r.year),round(float(r.r),1),int(r.n)] for r in x.itertuples() if r.n>=40]
    # experience curve: players with >=5 seasons, first season >=2008
    rows2=[]
    for p,x in yy.reset_index().groupby(who):
        x=x[x.n>=100]
        if len(x)>=5 and first[p]>=2008:
            mu=x.r.mean()
            for r in x.itertuples():rows2.append((int(r.year-first[p]),r.r-mu,r.n))
    cv=pd.DataFrame(rows2,columns=['k','dv','n']);cc=cv.groupby('k').apply(lambda x:pd.Series({'v':(x.dv*x.n).sum()/x.n.sum(),'c':len(x)}),include_groups=False)
    cc=cc[cc.c>=25]
    ARC[key]=dict(arc={nid(p):v for p,v in arc.items()},curve=[[int(k),round(float(r.v),1),int(r.c)] for k,r in cc.iterrows()])
    print(key,'scout',len(df),'arcs',len(arc),'curve',ARC[key]['curve'][:3],round(time.time()-t0),flush=True)
# roles
def feats_bat():
    x=d.groupby('bat').agg(b=('legal','size'),r=('rb','sum'),o=('bout','sum'),dots=('rt',lambda s:(s==0).mean()),bd=('rb',lambda s:s.isin([4,6]).mean()),ov=('over','mean'))
    ph=d.groupby(['bat','ph']).size().unstack(fill_value=0);ph=ph.div(ph.sum(1),axis=0);ph.columns=['pp','mid','dth']
    x=x.join(ph);x=x[x.b>=600];x['sr']=x.r/x.b*100;x['bpd']=x.b/x.o.clip(lower=1)
    return x[['pp','dth','ov','sr','bd','dots','bpd']]
def feats_bowl():
    x=d.groupby('bowl').agg(b=('legal','size'),r=('rt','sum'),w=('bwk','sum'),dots=('rt',lambda s:(s==0).mean()),bd=('rb',lambda s:s.isin([4,6]).mean()))
    ph=d.groupby(['bowl','ph']).size().unstack(fill_value=0);ph=ph.div(ph.sum(1),axis=0);ph.columns=['pp','mid','dth']
    x=x.join(ph);x=x[x.b>=400];x['econ']=x.r/x.b*6;x['wr']=x.w/x.b*100
    return x[['pp','dth','econ','wr','dots','bd']]
ROLES={}
for key,f,k in(('bat',feats_bat(),5),('bowl',feats_bowl(),4)):
    zs=(f-f.mean())/f.std();km=KMeans(k,n_init=10,random_state=1).fit(zs);cen=pd.DataFrame(km.cluster_centers_,columns=f.columns)
    lab={}
    if key=='bat':
        order=[('Finisher',cen.dth+cen.sr*.3),('Powerplay hitter',cen.pp+cen.bd*.3),('Anchor',cen.bpd+cen.dots-cen.bd),('Top-order batter',cen.bpd+cen.sr*.2)]
    else:
        order=[('Death bowler',cen.dth),('Powerplay bowler',cen.pp),('Strike bowler',cen.wr-cen.econ*.3),('Middle-overs controller',cen.dots-cen.econ)]
    used=set()
    for nmn,sc in order:
        for c in sc.sort_values(ascending=False).index:
            if c not in used:lab[c]=nmn;used.add(c);break
    for c in range(k):
        if c not in lab:lab[c]='Middle-overs builder' if key=='bat' else 'All-phase bowler'
    cnt=pd.Series(km.labels_).value_counts().to_dict()
    ROLES[key]=dict(cols=list(f.columns),roles=[lab[c] for c in range(k)],cen=[[round(float(v),2) for v in cen.loc[c]] for c in range(k)],
       rows=[[nid(p),int(l),[round(float(v),2) for v in zs.loc[p]]] for p,l in zip(f.index,km.labels_)],cnt={lab[c]:int(v) for c,v in cnt.items()},mean=[round(float(v),3) for v in f.mean()],sd=[round(float(v),3) for v in f.std()])
    print(key,len(f),ROLES[key]['cnt'],round(time.time()-t0),flush=True)
# matchups
bt=d.groupby('bat').agg(b=('legal','size'),r=('rb','sum'),o=('bout','sum'));bw=d.groupby('bowl').agg(b=('legal','size'),r=('rb','sum'),w=('bout','sum'))
pb=bt[bt.b>=400].index;pw=bw[bw.b>=300].index
pr=d[d.bat.isin(pb)&d.bowl.isin(pw)].groupby(['bat','bowl']).agg(b=('legal','size'),r=('rb','sum'),o=('bout','sum')).reset_index();pr=pr[pr.b>=8]
print('pairs',len(pr),round(time.time()-t0),flush=True)
MU=dict(bat=[[nid(p),int(r.b),int(r.r),int(r.o)] for p,r in bt.loc[pb].iterrows()],bowl=[[nid(p),int(r.b),int(r.r),int(r.w)] for p,r in bw.loc[pw].iterrows()],
  pairs=[[nid(r.bat),nid(r.bowl),int(r.b),int(r.r),int(r.o)] for r in pr.itertuples()],lg=[round(float(d.rb.sum()/len(d)),4),round(float(d.bout.sum()/len(d)),5)])
nm=[None]*len(NM)
for p,i in NM.items():nm[i]=pname(p)
for key in S:
    pass
raw=json.dumps({'scout':{'names':nm,'S':S,'ARC':ARC,'ROLES':ROLES,'MU':MU}},separators=(',',':'),allow_nan=False)
open('scout_b64.txt','w').write(base64.b64encode(gzip.compress(raw.encode(),9)).decode());print('done',len(raw)//1024,'KB raw',len(base64.b64encode(gzip.compress(raw.encode(),9)))//1024,'KB b64',len(NM))
print([ (nm[r[0]],r[1],r[3],r[4],r[5]) for r in S['bat']['rows'][:5]],[ (nm[r[0]],r[1],r[3]) for r in S['bowl']['rows'][:5]])
