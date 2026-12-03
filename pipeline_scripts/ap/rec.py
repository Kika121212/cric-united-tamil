import sys,os,pickle,json,gzip,base64,numpy as np,pandas as pd,collections
pre,dr,out,sty=sys.argv[1:5];os.chdir(dr)
Z=np.load(f'{pre}_compact.npz');maps=pickle.load(open(f'{pre}_maps.pkl','rb'));P=maps['players'];TN=maps['teams'];K=maps['kinds'];names=pickle.load(open(f'{pre}_names.pkl','rb'))
m=pd.read_pickle(f'{pre}_matches2.pkl').sort_values(['date','mid']).reset_index(drop=True)
FULL={'Afghanistan','Australia','Bangladesh','England','India','Ireland','New Zealand','Pakistan','South Africa','Sri Lanka','West Indies','Zimbabwe'}
m['sc']=['T20I' if c=='T20I' else c for c in m.comp];m['di']=[int(d.replace('-','')) for d in m.date]
mo={int(a):i for i,a in enumerate(m.mid)}
df=pd.DataFrame({k:Z[k] for k in ['mid','inn','bat','bowl','rb','rt','xt','wkt','wkind','legal','team']})
df['face']=(df.xt!=1).astype(np.int32);df['six']=(df.rb==6).astype(np.int32);df['ord']=df.mid.map(mo)
BW=[K.index(k) for k in('caught','stumped','lbw','caught and bowled','bowled','hit wicket')]
df['bw']=((df.wkt==1)&df.wkind.isin(BW)).astype(np.int32);df['conc']=np.where(df.xt.isin([3,4,5]),0,df.rt)
key=['mid','inn','bat']
g=df.groupby(key)
df['cr']=g.rb.cumsum();df['cb']=g.face.cumsum()
bi=g.agg(runs=('rb','sum'),balls=('face','sum'),sixes=('six','sum')).reset_index()
for T,col in((50,'f50'),(100,'f100')):
    x=df[df.cr>=T].groupby(key).cb.first().rename(col);bi=bi.join(x,on=key)
bi['ord']=bi.mid.map(mo)
teamname=np.array(TN,dtype=object)
# opponent per innings
tms=dict(zip(m.mid,m.teams))
ti=df.groupby(['mid','inn']).agg(tot=('rt','sum'),w=('wkt','sum'),team=('team','first'),b=('legal','sum')).reset_index();ti['ord']=ti.mid.map(mo)
ti['tn']=[TN[t] for t in ti.team];ti['opp']=[(lambda tm,t:(tm[1] if tm[0]==t else tm[0]) if len(tm)==2 else '')(tms[a],b) for a,b in zip(ti.mid,ti.tn)]
bi=bi.merge(ti[['mid','inn','tn','opp']],on=['mid','inn'])
bo=df.groupby(['mid','inn','bowl']).agg(w=('bw','sum'),c=('conc','sum'),b=('legal','sum')).reset_index();bo['ord']=bo.mid.map(mo)
bo=bo.merge(ti[['mid','inn','tn','opp']],on=['mid','inn']);bo['bt']=bo.opp  # bowling team = the opponent of the batting team
bo['opp']=bo.tn
NM=[];NI={}
def ni(s):
    if s not in NI:NI[s]=len(NM);NM.append(s)
    return NI[s]
pname=lambda p:names.get(P[int(p)],P[int(p)])
SC=[];SI={}
def si(s):
    if s not in SI:SI[s]=len(SC);SC.append(s)
    return SI[s]
mc=dict(zip(m.mid,m.sc));md=dict(zip(m.mid,m.di));mi_ord=dict(zip(m.mid,range(len(m))))
EV=[]
# scope warm-up: skip the first 20 matches of each scope
first_ord={}
for sc,gm in m.groupby('sc'):first_ord[sc]=int(gm.ord.iloc[20]) if 'ord' in gm else 0
m['ord']=range(len(m));first_ord={sc:int(gm.ord.iloc[min(20,len(gm)-1)]) for sc,gm in m.groupby('sc')};first_ord['All T20']=int(m.ord.iloc[min(60,len(m)-1)])
def prog(rows,cat,better,floor=None,namefn=None):
    # rows: DataFrame with ord, mid, value col 'v', who col 'who', extras; sorted ascending by ord
    if not len(rows):return []
    v=rows.v.values.astype(float);best=-1e18;ev=[];prev=None
    for i in range(len(v)):
        x=v[i]
        if x>best+1e-9:
            if best>-1e17 or True:ev.append(i)
            best=x
    return ev
def emit(scope,cat,rows,ev,vfn,wfn,xfn,fo):
    prev=None
    for i in ev:
        r=rows.iloc[i];o=int(r.ord)
        cur=(wfn(r),vfn(r))
        if o>=fo:
            EV.append([md[int(r.mid)],si(scope),cat,ni(wfn(r)),vfn(r),xfn(r),ni(prev[0]) if prev else -1,prev[1] if prev else 0,int(r.mid),ni(r.opp) if 'opp' in r and r.opp else -1,ni(r.tn if 'tn' in r else '')])
        prev=cur
scopes=sorted(m.sc.unique())+['All T20']
def sub(df_,scope):return df_ if scope=='All T20' else df_[df_.mid.map(mc)==scope]
for sc in scopes:
    fo=first_ord[sc]
    B=sub(bi,sc).sort_values('ord',kind='stable');
    # highest score
    b=B.assign(v=B.runs.astype(float)+B.runs.rank(method='first').mul(0)+0);ev=prog(b,0,1);emit(sc,0,b,ev,lambda r:int(r.runs),lambda r:pname(r.bat),lambda r:int(r.balls),fo)
    # fastest 50 / 100 (balls, lower is better): use negative
    for col,cat in(('f50',1),('f100',2)):
        b=B[B[col].notna()];b=b.assign(v=-b[col]);ev=prog(b,cat,1);emit(sc,cat,b,ev,lambda r,c=col:int(r[c]),lambda r:pname(r.bat),lambda r:int(r.runs),fo)
    b=B.assign(v=B.sixes.astype(float));ev=prog(b,3,1);emit(sc,3,b,ev,lambda r:int(r.sixes),lambda r:pname(r.bat),lambda r:int(r.runs),fo)
    O=sub(bo,sc).sort_values('ord',kind='stable');O=O.assign(v=O.w*1000-O.c);ev=prog(O,4,1);emit(sc,4,O,ev,lambda r:int(r.w),lambda r:pname(r.bowl),lambda r:int(r.c),fo)
    T=sub(ti,sc).sort_values('ord',kind='stable');T=T.assign(opp=[(lambda tm,t:(tm[1] if tm[0]==t else tm[0]) if len(tm)==2 else '')(tms[a],b) for a,b in zip(T.mid,T.tn)])
    t1=T.assign(v=T.tot.astype(float));ev=prog(t1,5,1);emit(sc,5,t1,ev,lambda r:int(r.tot),lambda r:r.tn,lambda r:int(r.w),fo)
    t2=T[(T.w>=10)&(T.b>=60)];t2=t2.assign(v=-t2.tot.astype(float));ev=prog(t2,6,1);emit(sc,6,t2,ev,lambda r:int(r.tot),lambda r:r.tn,lambda r:int(r.b),fo)
    # biggest win by runs
    M_=m[(m.sc==sc if sc!='All T20' else True)&(m.res=='runs')&(~m.dl)].copy();M_['v']=M_.margin.astype(float);M_['tn']=M_.win;M_['opp']=[(lambda tm,t:(tm[1] if tm[0]==t else tm[0]) if len(tm)==2 else '')(tt,w) for tt,w in zip(M_.teams,M_.win)]
    ev=prog(M_,7,1);emit(sc,7,M_,ev,lambda r:int(r.margin),lambda r:r.win,lambda r:0,fo)
# career leaders / first-to milestones
def career(scope,col,df_,cat_l,cat_m,TH,minlead):
    D=sub(df_,scope)
    if not len(D):return
    A=D.groupby(['ord','mid',col.p]).agg(v=(col.v,'sum')).reset_index().sort_values('ord',kind='stable')
    A['cum']=A.groupby(col.p).v.cumsum();fo=first_ord[scope]
    lead=None;lv=0;last=None
    for r in A.itertuples():
        if r.cum>lv:
            p=getattr(r,col.p)
            if p!=lead:
                if lead is not None and r.cum>=minlead and r.ord>=fo:EV.append([md[int(r.mid)],si(scope),cat_l,ni(pname(p)),int(r.cum),0,ni(pname(lead)),int(lv),int(r.mid),-1,-1])
                lead=p
            lv=r.cum
    done=set()
    for r in A.itertuples():
        for T_ in TH:
            if T_ not in done and r.cum>=T_ and r.cum-r.v<T_:
                done.add(T_)
                if r.ord>=fo:EV.append([md[int(r.mid)],si(scope),cat_m,ni(pname(getattr(r,col.p))),T_,int(r.cum),-1,0,int(r.mid),-1,-1])
class C:
    def __init__(s,p,v):s.p=p;s.v=v
dr_=df.groupby(['ord','mid','bat']).rb.sum().reset_index().rename(columns={'rb':'v'});dr_['ord']=dr_.ord.astype(int)
dw_=df[df.bw==1].groupby(['ord','mid','bowl']).bw.sum().reset_index().rename(columns={'bw':'v'})
ds_=df[df.six==1].groupby(['ord','mid','bat']).six.sum().reset_index().rename(columns={'six':'v'})
for sc in scopes:
    career(sc,C('bat','v'),dr_.assign(),8,11,[1000,2000,3000,4000,5000,6000,8000,10000,12000,14000],600)
    career(sc,C('bowl','v'),dw_,9,12,[50,100,150,200,250,300,400,500,600],40)
    career(sc,C('bat','v'),ds_,10,13,[50,100,200,300,400,500,750,1000],60)
EV.sort(key=lambda e:(e[0],e[8]))
# ---- birthdays / player highlights ----
st=pickle.load(open(sty,'rb'));pids=sorted(set(Z['bat'])|set(Z['bowl'])|set(Z['ns']));gid={int(p):i for i,p in enumerate(pids)}
pm=df.groupby('bat').agg(runs=('rb','sum'),balls=('face','sum'),sixes=('six','sum'));wm=df.groupby('bowl').agg(w=('bw','sum'),b=('legal','sum'))
# matches played per player
mp=pd.concat([df[['mid','bat']].rename(columns={'bat':'p'}),df[['mid','bowl']].rename(columns={'bowl':'p'}),df[['mid','ns']].rename(columns={'ns':'p'}) if 'ns' in df else None]).drop_duplicates().groupby('p').size()
Bi=bi.assign(y=bi.mid.map(dict(zip(m.mid,m.year))),sc=bi.mid.map(mc))
h50=Bi[Bi.runs>=50].groupby('bat').size();h100=Bi[Bi.runs>=100].groupby('bat').size()
hs=Bi.sort_values(['runs','balls'],ascending=[False,True]).drop_duplicates('bat').set_index('bat')
f50b=Bi[Bi.f50.notna()].sort_values(['f50','runs'],ascending=[True,False]).drop_duplicates('bat').set_index('bat')
f100b=Bi[Bi.f100.notna()].sort_values(['f100'],ascending=[True]).drop_duplicates('bat').set_index('bat')
Bo=bo.assign(y=bo.mid.map(dict(zip(m.mid,m.year))),sc=bo.mid.map(mc));Bo['k']=Bo.w*1000-Bo.c
bb=Bo.sort_values('k',ascending=False).drop_duplicates('bowl').set_index('bowl')
w4=Bo[Bo.w>=4].groupby('bowl').size();w5=Bo[Bo.w>=5].groupby('bowl').size()
yr=Bi.groupby('bat').y.agg(['min','max']);ycomp=Bi.groupby('bat').sc.agg(lambda s:s.value_counts().index[0])
pom=collections.Counter();pn=dict()
rows=[];BN=[];
for p in pids:
    p=int(p);g=gid[p];s=st.get(g)
    if not s or not s.get('dob'):continue
    n=int(mp.get(p,0))
    if n<25:continue
    r=pm.loc[p] if p in pm.index else None;w=wm.loc[p] if p in wm.index else None
    row=[pname(p),s.get('fn') or pname(p),s.get('cn') or '',int(s['dob']),n,int(r.runs) if r is not None else 0,int(r.balls) if r is not None else 0,int(r.sixes) if r is not None else 0,int(h50.get(p,0)),int(h100.get(p,0)),
      int(w.w) if w is not None else 0,int(w.b) if w is not None else 0,int(w4.get(p,0)),int(w5.get(p,0)),
      [int(hs.loc[p].runs),int(hs.loc[p].balls),ni(hs.loc[p].opp),int(hs.loc[p].y),si(hs.loc[p].sc)] if p in hs.index else None,
      [int(f50b.loc[p].f50),ni(f50b.loc[p].opp),int(f50b.loc[p].y),si(f50b.loc[p].sc)] if p in f50b.index else None,
      [int(f100b.loc[p].f100),ni(f100b.loc[p].opp),int(f100b.loc[p].y),si(f100b.loc[p].sc)] if p in f100b.index else None,
      [int(bb.loc[p].w),int(bb.loc[p].c),ni(bb.loc[p].opp),int(bb.loc[p].y),si(bb.loc[p].sc)] if p in bb.index and bb.loc[p].w>=3 else None,
      [int(yr.loc[p]['min']),int(yr.loc[p]['max'])] if p in yr.index else None,si(ycomp.get(p,'')) if p in ycomp.index else -1]
    rows.append(row)
print('events',len(EV),'birthday rows',len(rows),'scopes',len(SC))
raw=json.dumps({'rc':{'sc':SC,'nm':NM,'ev':EV,'cats':['hs','f50','f100','6s','bb','tot','low','win','lr','lw','ls','mr','mw','ms'],'bd':rows}},separators=(',',':'),allow_nan=False)
open(out,'w').write(base64.b64encode(gzip.compress(raw.encode(),9)).decode());print(len(raw)//1024,'KB raw',os.path.getsize(out)//1024,'KB b64')
cnt=collections.Counter(e[2] for e in EV);print(dict(cnt))
for e in EV[-6:]:print(e[0],SC[e[1]],e[2],NM[e[3]],e[4],e[5],NM[e[6]] if e[6]>=0 else '',e[7])
# ---- fastest-fifty/hundred shard for player stats ----
if len(sys.argv)>5:
    cl=sorted(m.comp.unique());ci={c:i for i,c in enumerate(cl)}
    X=Bi.assign(ci=Bi.mid.map(lambda a:ci[mc[a]]),n50f=((Bi.f50<=25)).astype(int),n100f=((Bi.f100<=50)).astype(int))
    G=X.groupby(['bat','ci','y']).agg(f50=('f50','min'),f100=('f100','min'),n50f=('n50f','sum'),n100f=('n100f','sum')).reset_index()
    G=G[G.f50.notna()]
    rows_=[[int(r.bat),int(r.ci),int(r.y),int(r.f50),int(r.f100) if r.f100==r.f100 else 0,int(r.n50f),int(r.n100f)] for r in G.itertuples()]
    raw=json.dumps({'pe':{'cols':['g','ci','yr','f50','f100','n50f','n100f'],'rows':rows_}},separators=(',',':'))
    open(sys.argv[5],'w').write(base64.b64encode(gzip.compress(raw.encode(),9)).decode());print('pe rows',len(rows_),'comps',cl[:3],cl[19] if len(cl)>19 else '')
    # sanity vs ps shard
    ps=json.loads(gzip.decompress(base64.b64decode(open(out.replace('rc_b64','ps_b64')).read())))['ps']
    r0=ps['rows'][0];print(r0[:3],[x for x in rows_ if x[0]==r0[0] and x[1]==r0[1]][:2])
