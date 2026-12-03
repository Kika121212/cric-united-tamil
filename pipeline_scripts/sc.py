import pandas as pd,numpy as np,pickle,json,gzip,base64,time,collections
t0=time.time();Z=np.load('t20_compact.npz');mp=pickle.load(open('t20_maps.pkl','rb'));P=mp['players'];names=pickle.load(open('t20_names.pkl','rb'));K=mp['kinds']
cols=['mid','inn','over','bi','bat','bowl','ns','pout','fld','rb','rx','rt','xt','wkt','wkind','legal','team']
d=pd.DataFrame({k:Z[k] for k in cols});d=d[d.inn.isin([1,2])]
w=pd.read_pickle('t20_wp_rows.pkl');d=d.merge(w,on=['mid','inn','bi'],how='left');del w
m=pd.read_pickle('t20_matches2.pkl')[['mid','comp','winc']];d=d.merge(m,on='mid',how='left')
d=d.sort_values(['mid','inn','bi']).reset_index(drop=True)
two=d.groupby('mid').inn.transform('nunique')==2;haswp=d.groupby('mid').wp.transform(lambda s:s.notna().all())
d['okw']=(two&haswp);d['fin']=np.where(d.winc==d.team,1.0,np.where(d.winc>=0,0.0,.5))
d['nxt']=d.groupby(['mid','inn'],sort=False).wp.shift(-1);f2=d[d.inn==2].groupby('mid').wp.first();m1=d.nxt.isna()&(d.inn==1);d.loc[m1,'nxt']=1-d.loc[m1,'mid'].map(f2);d['nxt']=d.nxt.fillna(d.fin);d['sw']=np.where(d.okw,(d.nxt-d.wp),0.0)
d=d.reset_index(drop=True);print('prep',len(d),round(time.time()-t0),flush=True)
KI={k:i for i,k in enumerate(K)};RET={KI['retired hurt'],KI['retired not out']}
d['face']=(d.xt!=1).astype(np.int8);d['four']=(d.rb==4);d['six']=(d.rb==6)
d['cum']=d.groupby(['mid','inn'],sort=False).rt.cumsum()
d['lcum']=d.groupby(['mid','inn'],sort=False).legal.cumsum()
out_self=(d.wkt==1)
d['rc']=np.where(d.xt==1,'',np.where(d.rb>6,'7',d.rb.astype(str)));d.loc[out_self&(d.pout==d.bat)&(d.xt!=1),'rc']='W'
# batters
G=d.groupby(['mid','inn','bat'],sort=False)
bt=G.agg(runs=('rb','sum'),balls=('face','sum'),f=('four','sum'),s=('six','sum'),sw=('sw','sum'),first=('bi','min'),rc=('rc',''.join)).reset_index()
nsf=d.groupby(['mid','inn','ns']).bi.min().reset_index().rename(columns={'ns':'bat','bi':'first2'})
bt=bt.merge(nsf,on=['mid','inn','bat'],how='outer');bt['first']=bt[['first','first2']].min(axis=1)
for c in('runs','balls','f','s','sw'):bt[c]=bt[c].fillna(0)
bt['rc']=bt.rc.fillna('')
wk=d[(d.wkt==1)&(~d.wkind.isin(RET))][['mid','inn','pout','wkind','bowl','fld','cum','lcum','over','bi']]
wk['n']=wk.groupby(['mid','inn']).cumcount()+1
outinfo={(r.mid,r.inn,r.pout):r for r in wk.itertuples()}
# bowlers
bo=d.groupby(['mid','inn','bowl'],sort=False)
ex=d.assign(conc=np.where(d.xt.isin([3,4,5]),0,d.rt),bwk=((d.wkt==1)&(~d.wkind.isin(RET|{KI['run out'],KI['obstructing the field'],KI['handled the ball'],KI['hit the ball twice']}))).astype(int))
ex['dot']=((ex.legal>0)&(ex.conc==0)).astype(int)
bw=ex.groupby(['mid','inn','bowl'],sort=False).agg(dt=('dot','sum'),b=('legal','sum'),r=('conc','sum'),w=('bwk','sum'),sw=('sw','sum'),first=('bi','min')).reset_index()
ov=ex.groupby(['mid','inn','bowl','over']).agg(r=('conc','sum'),b=('legal','sum')).reset_index()
ovd=collections.defaultdict(list)
for r in ov.itertuples():ovd[(r.mid,r.inn,r.bowl)].append((r.over,r.r,r.b))
exs=d.groupby(['mid','inn']).apply(lambda x:[int(x.rx[x.xt==1].sum()),int(x.rx[x.xt==2].sum()),int(x.rx[x.xt==3].sum()),int(x.rx[x.xt==4].sum()),int(x.rx[x.xt==5].sum())],include_groups=False)
po=d.groupby(['mid','inn','over']).agg(r=('rt','sum'),w=('wkt','sum')).reset_index();pod=collections.defaultdict(list)
for r in po.itertuples():pod[(r.mid,r.inn)].append([int(r.r),int(r.w)])
mi=pd.read_pickle('t20_matches2.pkl').set_index('mid').comp.to_dict();okm=d.groupby('mid').okw.first().to_dict()
print('aggs',round(time.time()-t0),flush=True)
chunks=collections.defaultdict(lambda:dict(names=[],M={},_n={}))
def nid(c,p):
    if p is None or p<0:return -1
    t=chunks[c]['_n']
    if p not in t:t[p]=len(t);chunks[c]['names'].append(names.get(P[p],P[p]))
    return t[p]
for (mid,inn),g in bt.groupby(['mid','inn']):
    c=mi[mid];C=chunks[c];rec=C['M'].setdefault(str(mid),{'i':[None,None],'nw':0 if okm.get(mid,False) else 1})
    rows=[]
    for r in g.sort_values('first').itertuples():
        o=outinfo.get((mid,inn,r.bat));k=int(o.wkind) if o is not None else -1
        credit=k in(KI['caught'],KI['bowled'],KI['lbw'],KI['stumped'],KI['caught and bowled'],KI['hit wicket'])
        rows.append([nid(c,r.bat),int(r.runs),int(r.balls),int(r.f),int(r.s),k,nid(c,o.bowl) if (o is not None and credit) else -1,nid(c,o.fld) if (o is not None and o.fld>=0 and k in(KI['caught'],KI['stumped'],KI['run out'])) else -1,int(round(r.sw*1000)),r.rc])
    bws=bw[(bw.mid==mid)&(bw.inn==inn)] if False else None
    rec['i'][inn-1]={'b':rows}
bwg={k:g for k,g in bw.groupby(['mid','inn'])}
for (mid,inn),g in bwg.items():
    c=mi[mid];rec=chunks[c]['M'][str(mid)]['i'][inn-1]
    rows=[]
    for r in g.sort_values('first').itertuples():
        oo=ovd[(mid,inn,r.bowl)];mai=sum(1 for _,rr,bb in oo if bb>=6 and rr==0)
        rows.append([nid(c,r.bowl),int(r.b),int(r.r),mai,int(r.w),int(round(-r.sw*1000)),[int(rr) for _,rr,_ in oo],int(r.dt)])
    rec['w']=rows
for (mid,inn),g in wk.groupby(['mid','inn']):
    c=mi[mid];rec=chunks[c]['M'][str(mid)]['i'][inn-1];rec['f']=[[int(r.cum),int(r.n),nid(c,r.pout),f"{int(r.lcum)//6}.{int(r.lcum)%6+1 if r.lcum%6 or True else 1}"] for r in g.itertuples()]
for (mid,inn),v in exs.items():
    c=mi[mid];rec=chunks[c]['M'][str(mid)]['i'][inn-1];rec['x']=v;rec['o']=pod[(mid,inn)]

d['segf']=((d.wkt==1)&(~d.wkind.isin(RET))).astype(int)
d['seg']=d.groupby(['mid','inn'],sort=False).segf.cumsum()-d.segf
sgg=d.groupby(['mid','inn','seg'],sort=False).agg(r=('rt','sum'),b=('legal','sum')).reset_index()
sbb=d.groupby(['mid','inn','seg','bat'],sort=False).agg(r=('rb','sum'),b=('face','sum')).reset_index()
snn=d.groupby(['mid','inn','seg'],sort=False).ns.agg(lambda s:list(dict.fromkeys(s))).reset_index()
bd=collections.defaultdict(dict)
for r in sbb.itertuples():bd[(r.mid,r.inn,r.seg)][r.bat]=(int(r.r),int(r.b))
nsd={(r.mid,r.inn,r.seg):r.ns for r in snn.itertuples()}
pd_=collections.defaultdict(list)
for r in sgg.itertuples():
    k=(r.mid,r.inn,r.seg);bm=dict(bd.get(k,{}))
    for x in nsd.get(k,[]):
        if x>=0 and x not in bm:bm[x]=(0,0)
    top=sorted(bm.items(),key=lambda kv:(-kv[1][1],-kv[1][0]))[:2]
    c=mi[r.mid];row=[int(r.r),int(r.b)]
    for pid,(rr,bb) in top:row+=[nid(c,pid),rr,bb]
    pd_[(r.mid,r.inn)].append(row)
for (mid,inn),v in pd_.items():
    c=mi[mid];ch=chunks[c]['M'].get(str(mid))
    if ch and ch['i'][inn-1]:ch['i'][inn-1]['p']=v
tot=0;res={}
for c,C in chunks.items():
    raw=json.dumps({'sc':{'names':C['names'],'M':C['M'],'K':K}},separators=(',',':'),allow_nan=False)
    b=base64.b64encode(gzip.compress(raw.encode(),9)).decode();res[c]=b;tot+=len(b)
    print(c,len(C['M']),len(b)//1024,'KB')
pickle.dump(res,open('sc_chunks.pkl','wb'));print('total KB',tot//1024,round(time.time()-t0))
