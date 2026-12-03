import pandas as pd,numpy as np,pickle,json,collections,time
t0=time.time(); Z=np.load('t20_compact.npz'); maps=pickle.load(open('t20_maps.pkl','rb')); P=maps['players']; TEAMS=maps['teams']; tidx={t:i for i,t in enumerate(TEAMS)}
d=pd.DataFrame({k:Z[k] for k in ['mid','inn','over','bi','bat','bowl','rb','rt','xt','wkt','legal','team']}); d=d[d.inn.isin([1,2])]
w=pd.read_pickle('t20_wp_rows.pkl'); d=d.merge(w,on=['mid','inn','bi'],how='left'); del w
m=pd.read_pickle('t20_matches2.pkl').set_index('mid'); names=pickle.load(open('t20_names.pkl','rb'))
d=d.sort_values(['mid','inn','bi']).reset_index(drop=True); d['wp']=d.wp.astype(np.float32)
print('merged',len(d),'missing wp',int(d.wp.isna().sum()),round(time.time()-t0),'s')
# t1 perspective
t1=d.groupby('mid').team.first(); m['t1c']=t1; m['t2c']=d[d.inn==2].groupby('mid').team.first(); 
d['t1wp']=np.where(d.inn==1,d.wp,1-d.wp)
# match boundaries
mids=d.mid.values; st=np.r_[0,np.flatnonzero(np.diff(mids))+1]; en=np.r_[st[1:],len(d)]
inn=d.inn.values; rt=d.rt.values; xt=d.xt.values; wk=d.wkt.values; rb=d.rb.values; bat=d.bat.values; bowl=d.bowl.values; ov=d.over.values; lg=d.legal.values; t1wp=d.t1wp.values
def code(i):
    r=min(int(rt[i]),9)
    if wk[i]: return chr(65+r)
    if xt[i]==1: return chr(97+r)
    if xt[i]==2: return chr(107+r)
    return str(r)
b36=lambda x:np.base_repr(int(x),36).zfill(2)
COMPS=m.comp.unique(); packs={c:[] for c in COMPS}; swing_rows=[]
MIN=12
for s,e in zip(st,en):
    mid=int(mids[s]); mr=m.loc[mid]
    if np.isnan(t1wp[s:e]).any() or mr.res=='no result' and False: pass
    seg=np.arange(s,e); n=e-s; n1=int((inn[s:e]==1).sum())
    if n1==0: continue
    if n1==n:                                          # single-innings match: abandoned / no result
        w=-1; t1c=int(mr.t1c); oth=[x for x in (mr.teams or []) if tidx.get(x,-9)!=t1c]; t2c=tidx.get(oth[0],-1) if oth else -1
        codes=''.join(code(i) for i in seg); r1=int(rt[s:e].sum()); w1=int(wk[s:e].sum())
        idx=seg; bb=pd.DataFrame({'b':bat[idx],'r':rb[idx],'f':lg[idx]}).groupby('b').agg(r=('r','sum'),f=('f','sum')).sort_values('r',ascending=False).head(2)
        wl=pd.DataFrame({'w':bowl[idx],'k':wk[idx],'r':rt[idx]}).groupby('w').agg(k=('k','sum'),r=('r','sum')).sort_values(['k','r'],ascending=[False,True]).head(1)
        perf=[[[int(i),int(r.r),int(r.f)] for i,r in bb.iterrows()]+[[int(i),int(r.k),int(r.r)] for i,r in wl.iterrows()],[]]
        tw=tidx.get(mr.toss_w,-1) if hasattr(mr,'toss_w') else -1
        packs[mr.comp].append(dict(id=mid,d=mr.date,s=str(mr.season),t1=t1c,t2=t2c,w=-1,r='no result',mg=None,mt=mr.stage or '',dl=int(mr.dl),t=[r1,w1,0,0],n1=n1,v=mr.venue,tw=tw,td=mr.toss_d or '',um=(mr.umpires or []),pom=(mr.pom or [''])[0] if isinstance(mr.pom,list) and mr.pom else '',tb=int(mr.tb),th=0,lc=0,lu=None,c=codes,p='',pf=perf,m=[]))
        continue
    q=np.nan_to_num(t1wp[s:e],nan=.5)
    w=mr.winc; t1c=int(mr.t1c); t2c=int(mr.t2c)
    fin=1.0 if w==t1c else 0.0 if w==t2c else .5
    nxt=np.r_[q[1:],fin]; sgn=np.where(inn[s:e]==1,1,-1); sw=(nxt-q)*sgn
    swing_rows.append((mid,s,e))
    codes=''.join(code(i) for i in seg); ps=''.join(b36(round(x*1000)) for x in q)+b36(round(fin*1000))
    # moments
    top=np.argsort(-np.abs(sw))[:6]; mom=[[int(k),int(bat[s+k]),int(bowl[s+k]),round(float(sw[k])*100,1),int(inn[s+k])] for k in top]
    # thrill
    q2=1-q[n1:]; lead=None; lc=0
    for v in q2[12:]:
        side=1 if v>.55 else (-1 if v<.45 else 0)
        if side!=0:
            if lead is not None and side!=lead: lc+=1
            lead=side
    lgc=np.cumsum(lg[s+n1:e]); 
    def at(L):
        k=np.searchsorted(lgc,L); return q2[k] if k<len(q2) else None
    U=np.mean([1-abs(2*at(L)-1) if at(L) is not None else 0 for L in (int(mr.tb*.75),int(mr.tb*.95))]); tv=float(np.abs(np.diff(q2)).sum())
    th=round(100*(0.4*U+0.35*min(lc,5)/5+0.25*min(tv/4,1)))
    # luck snapshot: chase win prob at 85% of balls
    k=at(int(mr.tb*.85)); e85=None if k is None else float(k)
    # performers
    perf=[]
    for ii in (1,2):
        sl=(inn[s:e]==ii); idx=seg[sl]
        if len(idx)==0: perf.append([]); continue
        bb=pd.DataFrame({'b':bat[idx],'r':rb[idx],'f':lg[idx]}).groupby('b').agg(r=('r','sum'),f=('f','sum')).sort_values('r',ascending=False).head(2)
        wl=pd.DataFrame({'w':bowl[idx],'k':wk[idx],'r':rt[idx]}).groupby('w').agg(k=('k','sum'),r=('r','sum')).sort_values(['k','r'],ascending=[False,True]).head(1)
        perf.append([[int(i),int(r.r),int(r.f)] for i,r in bb.iterrows()]+[[int(i),int(r.k),int(r.r)] for i,r in wl.iterrows()])
    r1=int(rt[s:s+n1].sum()); w1=int(wk[s:s+n1].sum()); r2=int(rt[s+n1:e].sum()); w2=int(wk[s+n1:e].sum())
    tw=tidx.get(mr.toss_w,-1) if hasattr(mr,'toss_w') else -1
    packs[mr.comp].append(dict(id=mid,d=mr.date,s=str(mr.season),t1=t1c,t2=t2c,w=int(w) if w>=0 else -1,r=mr.res,mg=None if pd.isna(mr.margin) else float(mr.margin),mt=mr.stage or '',dl=int(mr.dl),t=[r1,w1,r2,w2],n1=n1,v=mr.venue,tw=tw,td=mr.toss_d or '',um=(mr.umpires or []),pom=(mr.pom or [''])[0] if isinstance(mr.pom,list) and mr.pom else '',tb=int(mr.tb),th=th,lc=lc,lu=e85,c=codes,p=ps,pf=perf,m=mom))
    swing_rows[-1]=(mid,s,e,sw)
print('packs built',{c:len(v) for c,v in packs.items() if len(v)>=100},round(time.time()-t0),'s')
pickle.dump(packs,open('t20_packs_raw.pkl','wb'))
# ---------- WPA leaders (per comp and global) ----------
rows=[]
for mid,s,e,sw in swing_rows:
    comp=m.at[mid,'comp']; seg=np.arange(s,e)
    rows.append(pd.DataFrame({'comp':comp,'mid':mid,'bat':bat[seg],'bowl':bowl[seg],'sw':sw,'lg':lg[seg]}))
W=pd.concat(rows); 
pickle.dump(W,open('t20_swings.pkl','wb')); print('swings',len(W),round(time.time()-t0),'s')
