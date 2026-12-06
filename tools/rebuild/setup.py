# Rebuild a work dir with the player index reordered so the site's existing g values stay fixed
import pandas as pd,numpy as np,pickle,json,gzip,sys,os,shutil
G=sys.argv[1];SRC=sys.argv[2] if len(sys.argv)>2 else f'D:/Claude/cs_work/{G}';DST=f'D:/Claude/rb/{G}';os.makedirs(DST,exist_ok=True)
pm=json.loads(gzip.decompress(open('D:/Claude/handoff/site/ch/'+('pmeta' if G=='m' else 'w_pmeta')+'.bin','rb').read()))['pmeta']['names']
d=pd.read_pickle(SRC+'/t20_balls.pkl')
new=set(json.load(open(SRC+'/new_ids.json')))
o=d[~d.mid.isin(new)]
pl_old=list(pd.unique(pd.concat([o.bat,o.bowl,o.ns,o.pout,o.fld]).dropna()))
nm=pickle.load(open(SRC+'/t20_names.pkl','rb'))
mis=[(i,pm[i],nm.get(pl_old[i])) for i in range(len(pm)) if nm.get(pl_old[i])!=pm[i]]
print('old order mismatches (renames):',mis)
assert len(mis)<10
keep=pl_old[:len(pm)]
for i,h in enumerate(keep):nm[h]=pm[i]   # site spellings
allp=list(pd.unique(pd.concat([d.bat,d.bowl,d.ns,d.pout,d.fld]).dropna()))
ks=set(keep);part=set(pd.unique(pd.concat([d.bat,d.bowl,d.ns]).dropna()))
rest=[p for p in allp if p not in ks];order=keep+[p for p in rest if p in part]+[p for p in rest if p not in part]
pl=pd.Index(order);teams=pd.Index(pd.unique(d.team.dropna()));kinds=pd.Index(pd.unique(d.wkind.dropna()))
out={}
for c in ['bat','bowl','ns','pout','fld']:out[c]=pl.get_indexer(d[c]).astype(np.int32)
out['team']=teams.get_indexer(d.team).astype(np.int16);out['wkind']=kinds.get_indexer(d.wkind).astype(np.int8)
for c,t in [('mid',np.int32),('inn',np.int8),('over',np.int8),('bi',np.int16),('rb',np.int8),('rx',np.int8),('rt',np.int16),('xt',np.int8),('wk',np.int8),('legal',np.int8),('wkt',np.int8),('runs_b',np.int16),('wk_b',np.int8),('lg_b',np.int16)]:
    out[c]=d[c].values.astype(t)
np.savez_compressed(DST+'/t20_compact.npz',**out);pickle.dump(dict(players=list(pl),teams=list(teams),kinds=list(kinds)),open(DST+'/t20_maps.pkl','wb'))
pickle.dump(nm,open(DST+'/t20_names.pkl','wb'))
# teams/kinds must equal the source maps (wp_rows/matches2 winc use team index)
sm=pickle.load(open(SRC+'/t20_maps.pkl','rb'));assert sm['teams']==list(teams) and sm['kinds']==list(kinds)
for f in ['t20_matches.pkl','t20_matches2.pkl','t20_wp_rows.pkl','new_ids.json']:shutil.copy(SRC+'/'+f,DST+'/'+f)
print(G,'players',len(pl),'kept',len(keep),'new participants',len([p for p in rest if p in part]))
