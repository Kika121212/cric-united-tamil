import pandas as pd,numpy as np,pickle,gc
d=pd.read_pickle('t20_balls.pkl'); 
pl=pd.Index(pd.unique(pd.concat([d.bat,d.bowl,d.ns,d.pout,d.fld]).dropna())); teams=pd.Index(pd.unique(d.team.dropna()))
kinds=pd.Index(pd.unique(d.wkind.dropna()))
out={}
for c in ['bat','bowl','ns','pout','fld']:
    out[c]=pl.get_indexer(d[c]).astype(np.int32)
out['team']=teams.get_indexer(d.team).astype(np.int16); out['wkind']=kinds.get_indexer(d.wkind).astype(np.int8)
for c,t in [('mid',np.int32),('inn',np.int8),('over',np.int8),('bi',np.int16),('rb',np.int8),('rx',np.int8),('rt',np.int16),('xt',np.int8),('wk',np.int8),('legal',np.int8),('wkt',np.int8),('runs_b',np.int16),('wk_b',np.int8),('lg_b',np.int16)]:
    out[c]=d[c].values.astype(t)
np.savez_compressed('t20_compact.npz',**out); pickle.dump(dict(players=list(pl),teams=list(teams),kinds=list(kinds)),open('t20_maps.pkl','wb'))
print('rows',len(d),'players',len(pl),'teams',len(teams))
