import pickle,glob,pandas as pd,numpy as np
B=[];M=[]
for p in sorted(glob.glob('shards/s*.pkl')):
    b,m=pickle.load(open(p,'rb')); B+=b; M+=m
cols=['mid','inn','so','over','bi','bat','bowl','ns','rb','rx','rt','xt','wk','wkind','pout','fld','team']
d=pd.DataFrame(B,columns=cols); m=pd.DataFrame(M)
print('balls',len(d),'matches',len(m))
names={}
for x in m.names: names.update(x)
m=m.drop(columns=['names'])
# result
def res(r):
    if r.result=='no result': return 'no result'
    if r.result=='tie' or (r.result is None and r.winner is None): return 'tie' if r.winner or r.elim else 'no result'
    by=r.by or {}
    return 'runs' if 'runs' in by else 'wickets' if 'wickets' in by else ('tie' if r.result=='tie' else 'no result')
m['res']=m.apply(res,axis=1)
m['win']=m.winner.where(m.winner.notna(),m.elim)
m['margin']=m.by.map(lambda b:(list(b.values())[0] if isinstance(b,dict) and b else np.nan))
m['dl']=m.method.notna()
m['year']=m.date.str[:4].astype(int)
m['bpo']=m.bpo.fillna(6); m['ovs']=m.ovs.fillna(20)
m['tb']=(m.ovs*m.bpo).astype(int)
# ball features (regular innings only)
d['legal']=(~d.xt.isin([1,2])).astype(int)
d['wkt']=((d.wk==1)&(~d.wkind.isin(['retired hurt','retired out','retired not out']))).astype(int)
d=d[d.so==0].copy()
g=d.groupby(['mid','inn'])
d['runs_after']=g.rt.cumsum(); d['wk_after']=g.wkt.cumsum(); d['lg_after']=g.legal.cumsum()
d['runs_b']=d.runs_after-d.rt; d['wk_b']=d.wk_after-d.wkt; d['lg_b']=d.lg_after-d.legal
tot=d[d.inn==1].groupby('mid').runs_after.max().rename('inn1'); m=m.join(tot,on='mid')
inn2=d[d.inn==2].groupby('mid').agg(r2=('runs_after','max'),w2=('wk_after','max')); m=m.join(inn2,on='mid')
inn1w=d[d.inn==1].groupby('mid').wk_after.max().rename('w1'); m=m.join(inn1w,on='mid')
ninn=d.groupby('mid').inn.max().rename('ninn'); m=m.join(ninn,on='mid')
print(m.groupby('comp').agg(n=('mid','size'),y0=('year','min'),y1=('year','max'),avg1=('inn1','mean'),dl=('dl','mean'),nr=('res',lambda s:(s=='no result').mean())).round(2).sort_values('n',ascending=False).to_string())
print('ninn dist',m.ninn.value_counts().to_dict(),'| res',m.res.value_counts().to_dict())
d.to_pickle('t20_balls.pkl'); m.to_pickle('t20_matches.pkl'); pickle.dump(names,open('t20_names.pkl','wb'))
