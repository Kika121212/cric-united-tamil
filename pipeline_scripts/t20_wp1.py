import pandas as pd,numpy as np,time,warnings;warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import GroupKFold
from sklearn.metrics import log_loss,roc_auc_score
d=pd.read_pickle('t20_balls.pkl'); m=pd.read_pickle('t20_matches.pkl')
d=d[d.inn.isin([1,2])].copy()
# league-year par (leave-one-out) from complete non-DL first innings
ok=m[(~m.dl)&(m.inn1>0)&(m.ninn==2)].copy(); ok['key']=ok.comp+'|'+ok.year.astype(str)
gk=ok.groupby('key').inn1.agg(['sum','count']); gc=ok.groupby('comp').inn1.agg(['sum','count'])
ok=ok.join(gk,on='key').join(gc,on='comp',rsuffix='_c'); k=6
prior=(ok['sum_c']-ok.inn1)/(ok['count_c']-1)
ok['par']=((ok['sum']-ok.inn1)+k*prior)/((ok['count']-1)+k)
mm=m.set_index('mid'); mm['par']=ok.set_index('mid').par
allpar=m.groupby('comp').inn1.mean()
mm['par']=mm.par.fillna(mm.comp.map(allpar)).fillna(150.0)
d=d.join(mm[['par','tb','comp','year','win','res','dl','inn1','team1']] if 'team1' in mm else mm[['par','tb','comp','year','win','res','dl','inn1']],on='mid')
d['bl']=(d.tb-d.lg_b).clip(lower=0); d['wl']=10-d.wk_b
d['won']=(d.win==d.team).astype(int); d['trainable']=d.res.isin(['runs','wickets'])&(~d.dl)
s2=d[d.inn==2].copy(); s2['target']=s2.inn1+1; s2['need']=s2.target-s2.runs_b
s2['rrr']=s2.need/np.maximum(s2.bl,1)*6; s2['rrr_c']=s2.rrr.clip(upper=30); s2['gap']=s2.target-s2.par
s2['wb']=s2.wl*s2.bl/s2.tb; s2['nor']=s2.need/(s2.wl.clip(lower=1)*np.maximum(s2.bl,1)/6+1); s2['tbf']=s2.tb/120
F2=['need','wl','bl','rrr_c','gap','wb','nor','tbf']
s2=s2[s2.inn1.notna()&(s2.inn1>0)].copy()
t0=time.time(); s2['wp']=np.nan
mk=lambda:make_pipeline(StandardScaler(),LogisticRegression(C=1,max_iter=3000))
mids=s2.mid.unique(); rng=np.random.RandomState(0); fold=dict(zip(mids,rng.randint(0,5,len(mids)))); s2['f']=s2.mid.map(fold)
for f in range(5):
    tr=s2[(s2.f!=f)&s2.trainable]; te=s2.f==f
    mdl=mk().fit(tr[F2],tr.won); s2.loc[te,'wp']=mdl.predict_proba(s2.loc[te,F2])[:,1]
t=s2[s2.trainable]
print('inn2 OOF: ll',round(log_loss(t.won,t.wp),4),'auc',round(roc_auc_score(t.won,t.wp),4),'rows',len(t),round(time.time()-t0),'s')
for c in ['IPL','BBL','SA20','T20I','PSL','CPL','Blast']:
    x=t[t.comp==c]; print(c,round(log_loss(x.won,x.wp),3),round(roc_auc_score(x.won,x.wp),3),len(x))
final=mk().fit(s2[s2.trainable][F2],s2[s2.trainable].won)
import pickle; pickle.dump(final,open('wp_chase_model.pkl','wb'))
s2[['mid','inn','bi','wp']].to_pickle('wp_inn2.pkl'); d.to_pickle('t20_states.pkl'); mm.reset_index().to_pickle('t20_matches2.pkl')
