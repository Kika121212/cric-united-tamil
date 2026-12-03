import pandas as pd,numpy as np,pickle,json,gzip,base64,time,collections
t0=time.time();Z=np.load('t20_compact.npz');mp=pickle.load(open('t20_maps.pkl','rb'));P=mp['players'];names=pickle.load(open('t20_names.pkl','rb'));K=mp['kinds']
d=pd.DataFrame({k:Z[k] for k in ['mid','inn','over','bi','bat','bowl','rb','rt','xt','wkt','wkind','legal','team']});d=d[d.inn.isin([1,2])]
w=pd.read_pickle('t20_wp_rows.pkl');d=d.merge(w,on=['mid','inn','bi'],how='left');del w
m=pd.read_pickle('t20_matches2.pkl')[['mid','comp','winc']];d=d.merge(m,on='mid',how='left')
d=d.sort_values(['mid','inn','bi']).reset_index(drop=True)
ok=(d.groupby('mid').wp.transform(lambda s:s.notna().all()))&(d.groupby('mid').inn.transform('nunique')==2);d=d[ok].reset_index(drop=True)
d['fin']=np.where(d.winc==d.team,1.0,np.where(d.winc>=0,0.0,.5))
key=d.mid.values.astype(np.int64)*3+d.inn.values
d['nxt']=d.groupby(['mid','inn'],sort=False).wp.shift(-1);f2=d[d.inn==2].groupby('mid').wp.first();m1=d.nxt.isna()&(d.inn==1);d.loc[m1,'nxt']=1-d.loc[m1,'mid'].map(f2);d['nxt']=d.nxt.fillna(d.fin);d['sw']=d.nxt-d.wp
d['ph']=np.where(d.over<6,0,np.where(d.over<16,1,2));d['dt']=((d.rt==0)&(d.legal==1)).astype(np.int8)
st=np.flatnonzero(np.r_[True,key[1:]!=key[:-1]]);en=np.r_[st[1:],len(d)]
dd=d.dt.values;wk=d.wkt.values;rt=d.rt.values;pr=np.zeros(len(d),np.int16);stand=np.zeros(len(d),np.int32)
for s,e in zip(st,en):
    c=0;sr=0
    for i in range(s,e):
        pr[i]=c;stand[i]=sr;c=c+1 if dd[i] else 0;sr=0 if wk[i] else sr+rt[i]
d['pd']=pr;d['stand']=stand;print('prep',len(d),round(time.time()-t0),flush=True)
dismiss_kinds=[i for i,k in enumerate(K) if k in('bowled','caught','lbw','stumped','caught and bowled','hit wicket')]
d['bw']=(d.wkt==1)&d.wkind.isin(dismiss_kinds)
# batter-innings rescue
d['gk']=key
NM={};
def nid(p):
    if p not in NM:NM[p]=len(NM)
    return NM[p]
def thr(base,n,big):
    s=np.clip(n/1200,.25,1)*(1.6 if big else 1);return max(2,int(round(base*s)))
def lab(x,n,big):
    o={}
    # rescue batters
    first=x.groupby(['gk','bat']).wp.transform('first');xb=x[first<.30]
    r=xb.groupby('bat').agg(n=('gk','nunique'),tot=('sw','sum'))
    r['avg']=r.tot/r.n;r=r[r.n>=thr(8,n,big)].sort_values('tot',ascending=False)
    o['rb']=[[nid(p),int(a.n),round(a.avg*100,1),round(a.tot*100)] for p,a in r.head(15).iterrows()]
    # rescue bowl: overs with bat wp>0.7 at over start
    ov=x.groupby(['gk','over','bowl']).agg(w0=('wp','first'),sw=('sw','sum')).reset_index();ov=ov[ov.w0>.70]
    r=ov.groupby('bowl').agg(n=('sw','size'),tot=('sw','sum'));r['pp']=-r.tot/r.n*100;r=r[r.n>=thr(15,n,big)].sort_values('pp',ascending=False)
    o['rw']=[[nid(p),int(a.n),round(a.pp,1),round(-a.tot*100)] for p,a in r.head(15).iterrows()]
    # stand breaker
    s=x[(x.stand>=30)&(x.legal==1)];r=s.groupby('bowl').agg(n=('legal','size'),br=('bw','sum'));r['rate']=r.br/r.n*100;lg=s.bw.sum()/max(1,len(s))*100
    sw=s[s.bw].groupby('bowl').sw.apply(lambda v:-v.mean()*100) if s.bw.any() else pd.Series(dtype=float)
    r=r[r.n>=thr(150,n,big)].sort_values('rate',ascending=False)
    o['br']=[[nid(p),int(a.n),int(a.br),round(a.rate,1),round(float(sw.get(p,0)),0)] for p,a in r.head(15).iterrows()];o['brlg']=round(lg,2)
    # squeeze
    sq=x[(x.pd>=3)&(x.legal==1)].copy();sq['hit']=sq.rb.isin([4,6])
    allb=x[x.legal==1].copy();allb['hit']=allb.rb.isin([4,6]);ph=allb.groupby('ph').hit.mean();sq['exp']=sq.ph.map(ph)
    r=sq.groupby('bat').agg(n=('hit','size'),h=('hit','mean'),e=('exp','mean'));r['d']=(r.h-r.e)*100;r=r[r.n>=thr(60,n,big)].sort_values('d',ascending=False)
    o['sqb']=[[nid(p),int(a.n),round(a.h*100,1),round(a.d,1)] for p,a in r.head(15).iterrows()];o['sqlg']=round(sq.hit.mean()*100,1)
    dl=allb.groupby('ph').dt.mean();allb['edt']=allb.ph.map(dl)
    r=allb.groupby('bowl').agg(n=('dt','size'),dt=('dt','mean'),e=('edt','mean'));r['d']=(r.dt-r.e)*100;r=r[r.n>=thr(600,n,big)].sort_values('d',ascending=False)
    o['sqw']=[[nid(p),int(a.n),round(a.d,1)] for p,a in r.head(15).iterrows()]
    # nemesis
    bl=allb;pair=bl.groupby(['bat','bowl']).agg(b=('legal','size'),w=('bw','sum'),r=('rb','sum')).reset_index();pair=pair[pair.b>=max(18,thr(24,n,big))]
    bw=bl.groupby('bat').agg(b=('legal','size'),w=('bw','sum'));ww=bl.groupby('bowl').agg(b=('legal','size'),w=('bw','sum'));lgr=bl.bw.mean()
    pair['e']=pair.b*(pair.bat.map(bw.w/bw.b)*pair.bowl.map(ww.w/ww.b)/lgr);pair['z']=(pair.w-pair.e)/np.sqrt(pair.e.clip(lower=.2))
    ow=pair[pair.w>=3].sort_values('z',ascending=False).head(8)
    o['nem']=[[nid(r.bat),nid(r.bowl),int(r.b),int(r.w),round(r.e,1),round(r.z,1)] for r in ow.itertuples()]
    return o
LG={}
cnt=d.groupby('comp').mid.nunique();print(cnt.to_dict())
for c,n in cnt.items():
    if n<60:continue
    LG[c]=lab(d[d.comp==c],int(n),False);print(c,round(time.time()-t0),flush=True)
LG['ALL']=lab(d,int(d.mid.nunique()),True)
nm=[None]*len(NM)
for p,i in NM.items():nm[i]=names.get(P[p],P[p]) if p<len(P) else str(p)
raw=json.dumps({'lab':{'names':nm,'L':LG}},separators=(',',':'),allow_nan=False)
open('lab_b64.txt','w').write(base64.b64encode(gzip.compress(raw.encode(),9)).decode());print('done',len(raw)//1024,'KB',len(NM),round(time.time()-t0))
print(LG['IPL']['rb'][:3],[nm[i[0]] for i in LG['IPL']['rb'][:3]],LG['IPL']['brlg'],LG['IPL']['nem'][:2])
