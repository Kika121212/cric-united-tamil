import pandas as pd,numpy as np,pickle,time,warnings;warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import log_loss,roc_auc_score
from scipy.stats import norm
t0=time.time(); Z=np.load('t20_compact.npz'); maps=pickle.load(open('t20_maps.pkl','rb')); tidx={t:i for i,t in enumerate(maps['teams'])}
d=pd.DataFrame({k:Z[k] for k in ['mid','inn','bi','rt','legal','wkt','runs_b','wk_b','lg_b','team']}); d=d[d.inn.isin([1,2])].reset_index(drop=True)
m=pd.read_pickle('t20_matches.pkl'); m['winc']=m.win.map(tidx).fillna(-1).astype(int)
ok=m[(~m.dl)&(m.inn1>0)&(m.ninn==2)].copy(); ok['key']=ok.comp+'|'+ok.year.astype(str)
gk=ok.groupby('key').inn1.agg(['sum','count']); gc=ok.groupby('comp').inn1.agg(['sum','count']); ok=ok.join(gk,on='key').join(gc,on='comp',rsuffix='_c'); k=6
prior=(ok['sum_c']-ok.inn1)/(ok['count_c']-1); ok['par']=((ok['sum']-ok.inn1)+k*prior)/((ok['count']-1)+k)
mm=m.set_index('mid'); mm['par']=ok.set_index('mid').par; mm['par']=mm.par.fillna(mm.comp.map(m.groupby('comp').inn1.mean())).fillna(150.0)
for c,col in [('par','par'),('tb','tb'),('inn1','inn1'),('winc','winc')]: d[c]=d.mid.map(mm[col]).astype(np.float32)
d['trainable']=d.mid.map(mm.res.isin(['runs','wickets'])&(~mm.dl)).fillna(False).values
d['bl']=(d.tb-d.lg_b).clip(lower=0); d['wl']=10-d.wk_b; d['won']=(d.winc==d.team).astype(np.int8); d['f']=d.mid%5
print('loaded',len(d),round(time.time()-t0),'s')
# ---------- chase model ----------
c=d[(d.inn==2)&d.inn1.notna()&(d.inn1>0)].copy(); c['target']=c.inn1+1; c['need']=c.target-c.runs_b; c['rrr_c']=(c.need/np.maximum(c.bl,1)*6).clip(upper=30); c['gap']=c.target-c.par
c['wb']=c.wl*c.bl/c.tb; c['nor']=c.need/(c.wl.clip(lower=1)*np.maximum(c.bl,1)/6+1); c['tbf']=c.tb/120
F2=['need','wl','bl','rrr_c','gap','wb','nor','tbf']; mk=lambda:make_pipeline(StandardScaler(),LogisticRegression(C=1,max_iter=3000))
c['wp']=np.nan
for f in range(5):
    tr=c[(c.f!=f)&c.trainable]; te=c.f==f; c.loc[te,'wp']=mk().fit(tr[F2],tr.won).predict_proba(c.loc[te,F2])[:,1]
t=c[c.trainable]; print('chase OOF ll',round(log_loss(t.won,t.wp),4),'auc',round(roc_auc_score(t.won,t.wp),4),round(time.time()-t0),'s')
chase=mk().fit(c[c.trainable][F2],c[c.trainable].won)
# ---------- first innings ----------
a=d[(d.inn==1)&d.inn1.notna()&(d.inn1>0)].copy(); a['rem']=a.inn1-a.runs_b; a['crr']=a.runs_b/np.maximum(a.lg_b,1)*6; a['tbf']=a.tb/120
F1=['runs_b','wk_b','bl','par','crr','tbf']; a['mu']=np.nan
for f in range(5):
    tr=a[(a.f!=f)&a.trainable]; tr=tr.iloc[::3]; te=a.f==f
    r=HistGradientBoostingRegressor(max_depth=3,learning_rate=0.06,max_iter=150,min_samples_leaf=800,l2_regularization=10,random_state=0).fit(tr[F1],tr.rem)
    a.loc[te,'mu']=r.predict(a.loc[te,F1]).clip(min=0)
tt=a[a.trainable]; res=np.abs(tt.rem-tt.mu); x=np.sqrt(tt.bl.values); A=np.vstack([x,np.ones_like(x)]).T; sdp=np.linalg.lstsq(A,res.values*1.2533,rcond=None)[0]; print('sd params',sdp.round(3),round(time.time()-t0),'s')
G=np.arange(40,451); pairs=a[['par','tb']].drop_duplicates(); pairs['key']=np.arange(len(pairs)); a=a.merge(pairs,on=['par','tb'],how='left')
C=np.zeros((len(pairs),len(G)))
for r in pairs.itertuples():
    g=pd.DataFrame({'need':G+1,'wl':10,'bl':r.tb,'target':G+1,'par':r.par,'tb':r.tb}); g['rrr_c']=(g.need/g.bl*6).clip(upper=30); g['gap']=g.target-g.par; g['wb']=10.0; g['nor']=g.need/(10*g.bl/6+1); g['tbf']=g.tb/120
    C[r.key]=1-chase.predict_proba(g[F2])[:,1]
sd=np.maximum(sdp[0]*np.sqrt(np.maximum(a.bl.values,0))+sdp[1],0.5); mean=(a.runs_b.values+a.mu.values); rb=a.runs_b.values; kk=a.key.values; out=np.zeros(len(a))
for i in range(0,len(a),30000):
    sl=slice(i,i+30000); W=np.exp(-0.5*((G[None,:]-mean[sl,None])/sd[sl,None])**2); W[G[None,:]<rb[sl,None]]=0; s=W.sum(1); s[s<1e-12]=1e-12
    out[sl]=(W*C[kk[sl]]).sum(1)/s
a['wp0']=out; tt=a[a.trainable]
lg=lambda p:np.log(np.clip(p,1e-4,1-1e-4)/(1-np.clip(p,1e-4,1-1e-4))); pl=LogisticRegression(C=1e6).fit(lg(tt.wp0.values).reshape(-1,1),tt.won.values); print('platt',pl.coef_,pl.intercept_)
a['wp']=pl.predict_proba(lg(a.wp0.values).reshape(-1,1))[:,1]; tt=a[a.trainable]
print('inn1 OOF ll',round(log_loss(tt.won,tt.wp),4),'auc',round(roc_auc_score(tt.won,tt.wp),4),round(time.time()-t0),'s')
res=pd.concat([a[['mid','inn','bi','wp']],c[['mid','inn','bi','wp']]]); res.to_pickle('t20_wp_rows.pkl'); mm.reset_index().to_pickle('t20_matches2.pkl')
print('saved',len(res))
