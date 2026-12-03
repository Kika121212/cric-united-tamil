import pandas as pd,numpy as np,pickle,json,time
t0=time.time(); Z=np.load('t20_compact.npz'); maps=pickle.load(open('t20_maps.pkl','rb')); kinds=maps['kinds']; ro=kinds.index('run out') if 'run out' in kinds else -9
d=pd.DataFrame({k:Z[k] for k in ['mid','inn','over','bat','bowl','rb','rt','xt','wkt','legal','pout','wkind']}); d=d[d.inn.isin([1,2])]
m=pd.read_pickle('t20_matches2.pkl').set_index('mid')
FULL={'Afghanistan','Australia','Bangladesh','England','India','Ireland','New Zealand','Pakistan','South Africa','Sri Lanka','West Indies','Zimbabwe'}
m['tier']=[('T20I-Full' if all(t in FULL for t in (tm or [])) else 'T20I-Assoc') if c=='T20I' else c for c,tm in zip(m.comp,m.teams)]
d['comp']=d.mid.map(m.tier); d['year']=d.mid.map(m.year)
comps=[c for c in d.comp.unique() if (m.tier==c).sum()>=1]; d=d[d.comp.isin(comps)&d.xt.isin([0,3,4,5])].copy()   # legal deliveries only
d['bout']=((d.wkt==1)&(d.pout==d.bat)).astype(np.int8); d['bwk']=((d.wkt==1)&(d.wkind!=ro)).astype(np.int8)
d['ph']=np.where(d.over<6,0,np.where(d.over<15,1,2))
d['vb']=d.rb-25*d.bout; d['vw']=-(d.rt-25*d.bwk)
for c in ('vb','vw'): d[c+'a']=d[c]-d.groupby(['comp','year','inn','ph'])[c].transform('mean')
print('prep',len(d),round(time.time()-t0),'s')
res={}
def als(col,who,minn,K):
    g=d.groupby([who,'comp'])[col].agg(['mean','size']).reset_index(); g=g[g['size']>=minn]; g.columns=[who,'comp','m','n']
    delta=pd.Series(0.0,index=g.comp.unique()); a=None
    for _ in range(60):
        g['x']=g.m+g.comp.map(delta); a=(g.x*g.n).groupby(g[who]).sum()/g.n.groupby(g[who]).sum()
        g['y']=g[who].map(a)-g.m; delta=(g.y*g.n).groupby(g.comp).sum()/g.n.groupby(g.comp).sum(); delta-= (delta*g.n.groupby(g.comp).sum()).sum()/g.n.sum()
    ntot=g.n.groupby(g[who]).sum(); rating=(a*ntot/(ntot+K))*100
    return g,a,delta,ntot,rating
out={}
for key,col,who,K in (('bat','vba','bat',400),('bowl','vwa','bowl',300)):
    g,a,delta,ntot,rating=als(col,who,30,K)
    # reliability: split halves by match parity using fixed delta
    h=[]
    for par in (0,1):
        s=d[d.mid%2==par].groupby([who,'comp'])[col].agg(['mean','size']).reset_index(); s.columns=[who,'comp','m','n']; s['x']=s.m+s.comp.map(delta).fillna(0); h.append(((s.x*s.n).groupby(s[who]).sum()/s.n.groupby(s[who]).sum(),s.n.groupby(s[who]).sum()))
    j=h[0][0].index.intersection(h[1][0].index); j=[p for p in j if h[0][1][p]>=150 and h[1][1][p]>=150]; r=float(np.corrcoef(h[0][0][j],h[1][0][j])[0,1])
    nl=g.groupby(who).comp.nunique()
    print(key,'players',len(a),'bridge players (2+ leagues)',int((nl>=2).sum()),'split-half r',round(r,2),'| league strength (runs/100 balls, +=stronger pool):',(delta*100).round(1).sort_values(ascending=False).head(6).to_dict(),'weakest',(delta*100).round(1).sort_values().head(3).to_dict())
    top=pd.DataFrame({'rating':rating,'n':ntot,'nl':nl}).dropna(); top=top[top.n>=600]; mainc=g.sort_values('n',ascending=False).drop_duplicates(who).set_index(who).comp; top=top[mainc.reindex(top.index).ne('T20I-Assoc')].sort_values('rating',ascending=False)
    main=g.sort_values('n',ascending=False).drop_duplicates(who).set_index(who).comp
    out[key]=dict(rows=[[int(p),round(float(r.rating),1),int(r.n),int(r.nl),main.get(p,'')] for p,r in top.head(400).iterrows()],delta={c:round(float(v)*100,1) for c,v in delta.items()},rel=round(r,2))
    res[key]=(a,rating,ntot)
pickle.dump(out,open('t20_ratings.pkl','wb'))
# ---------------- multi-league WAR from win-probability swings ----------------
W=pickle.load(open('t20_swings.pkl','rb')); W['year']=W.mid.map(m.year); W['comp']=W.mid.map(m.tier); W=W[W.comp.isin(comps)]
bat=W.groupby(['bat','comp','year']).agg(w=('sw','sum'),b=('lg','sum'),n=('mid','nunique')).reset_index().rename(columns={'bat':'p'})
bow=W.assign(sw=-W.sw).groupby(['bowl','comp','year']).agg(w=('sw','sum'),b=('lg','sum'),n=('mid','nunique')).reset_index().rename(columns={'bowl':'p'})
def repl(df):
    tot=df.groupby(['p','comp']).b.sum().rename('tb'); df=df.join(tot,on=['p','comp']); r={}
    for c,g in df.groupby('comp'):
        s=g[g.tb<150]; r[c]=float(s.w.sum()/max(s.b.sum(),1))
    return r
rb_,rw_=repl(bat),repl(bow); print('replacement WPA per ball: bat',{k:round(v*100,3) for k,v in list(rb_.items())[:4]},'bowl',{k:round(v*100,3) for k,v in list(rw_.items())[:4]})
bat['war']=bat.w-bat.comp.map(rb_)*bat.b; bow['war']=bow.w-bow.comp.map(rw_)*bow.b
bat['role']='b'; bow['role']='w'; A=pd.concat([bat,bow]); 
ps=A.groupby(['p','comp','year']).agg(war=('war','sum'),n=('n','max'),b=('b','sum')).reset_index()
print('WAR total per player-season rows',len(ps),'sum WAR',round(ps.war.sum(),1))
# team WAR per 14 matches (recent, per comp): total WAR / (2 * matches)
rec=ps[ps.year>=2024]; tw={}
for c,g in rec.groupby('comp'):
    nm=((m.tier==c)&(m.year>=2024)).sum(); tw[c]=round(float(g.war.sum()/(2*nm)*14),2) if nm>=30 else None
print('team WAR per 14 matches (2024+):',tw)
pickle.dump(dict(ps=ps,tw=tw),open('t20_war.pkl','wb')); print('done',round(time.time()-t0),'s')
