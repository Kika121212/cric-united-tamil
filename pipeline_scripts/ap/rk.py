import sys,os,pickle,json,gzip,base64,numpy as np,pandas as pd
pre,dr,out=sys.argv[1],sys.argv[2],sys.argv[3]   # e.g. t20 /.../pipeline /.../prof/m/rk_b64.txt
os.chdir(dr)
Z=np.load(f'{pre}_compact.npz');maps=pickle.load(open(f'{pre}_maps.pkl','rb'));kinds=maps['kinds'];P=maps['players'];names=pickle.load(open(f'{pre}_names.pkl','rb'))
KI={k:kinds.index(k) for k in('caught','stumped','run out','caught and bowled') if k in kinds}
m=pd.read_pickle(f'{pre}_matches2.pkl').set_index('mid')
FULL={'Afghanistan','Australia','Bangladesh','England','India','Ireland','New Zealand','Pakistan','South Africa','Sri Lanka','West Indies','Zimbabwe'}
m['tier']=[('T20I-Full' if all(t in FULL for t in (tm or [])) else 'T20I-Assoc') if c=='T20I' else c for c,tm in zip(m.comp,m.teams)]
W=pickle.load(open(f'{pre}_swings.pkl','rb'))
mid=Z['mid'];u,st,ct=np.unique(mid,return_index=True,return_counts=True);pos={int(a):(int(b),int(c)) for a,b,c in zip(u,st,ct)}
# positional index of each W row in compact arrays
idx=np.empty(len(W),dtype=np.int64);k=0
for m_,g in W.groupby('mid',sort=False):
    s,c=pos[int(m_)];assert c==len(g),(m_,c,len(g));
W=W.reset_index(drop=True)
starts=W.groupby('mid',sort=False).size();off=0;parts=[]
for m_,n in starts.items():
    s,c=pos[int(m_)];parts.append(np.arange(s,s+n))
idx=np.concatenate(parts)
assert (Z['bat'][idx]==W.bat.values).all() and (Z['bowl'][idx]==W.bowl.values).all()
W['wkt']=Z['wkt'][idx];W['wk']=Z['wkind'][idx];W['fld']=Z['fld'][idx];W['pout']=Z['pout'][idx];W['ns']=Z['ns'][idx]
W['year']=W.mid.map(m.year);W['comp']=W.mid.map(m.tier)
SH={KI.get('caught'):.20,KI.get('stumped'):.35,KI.get('run out'):.60}
isf=(W.wkt==1)&(W.fld>=0)&W.wk.isin(list(SH.keys()))
sh=W.wk.map(SH).where(isf,0.0).fillna(0.0)
# fielder == bowler would double count (shouldn't happen for caught and bowled, which is excluded)
W['fc']=np.where(isf,-W.sw*sh,0.0)                 # credit to fielder (fielding side gain)
W['swb']=-W.sw-np.where(isf,-W.sw*sh,0.0)          # bowler credit after moving the fielder's share
print('rows',len(W),'fielding events',int(isf.sum()),'credit mean',float(W.fc[isf].mean()))
bat=W.groupby(['bat','comp','year']).agg(w=('sw','sum'),b=('lg','sum'),n=('mid','nunique')).reset_index().rename(columns={'bat':'p'})
bow=W.groupby(['bowl','comp','year']).agg(w=('swb','sum'),b=('lg','sum'),n=('mid','nunique')).reset_index().rename(columns={'bowl':'p'})
def repl(df):
    tot=df.groupby(['p','comp']).b.sum().rename('tb');df=df.join(tot,on=['p','comp']);r={}
    for c,g in df.groupby('comp'):
        s=g[g.tb<150];r[c]=float(s.w.sum()/max(s.b.sum(),1))
    return r
rb,rw=repl(bat),repl(bow)
bat['war']=bat.w-bat.comp.map(rb)*bat.b;bow['war']=bow.w-bow.comp.map(rw)*bow.b
# fielding: credit per player-comp-year, matches = mids where the player batted/bowled/was non-striker/fielded
f=W[isf].groupby(['fld','comp','year']).fc.sum().reset_index().rename(columns={'fld':'p'})
ap=pd.concat([W[['mid','comp','year','bat']].rename(columns={'bat':'p'}),W[['mid','comp','year','bowl']].rename(columns={'bowl':'p'}),W[['mid','comp','year','ns']].rename(columns={'ns':'p'}),W[isf][['mid','comp','year','fld']].rename(columns={'fld':'p'})]).dropna().drop_duplicates()
ap['p']=ap.p.astype(int);mt=ap.groupby(['p','comp','year']).mid.nunique().rename('mt').reset_index()
fd=mt.merge(f,on=['p','comp','year'],how='left').fillna({'fc':0})
tot=fd.groupby(['p','comp']).mt.sum().rename('tm');fd=fd.join(tot,on=['p','comp'])
stp=W[isf&(W.wk==KI['stumped'])].groupby('fld').size();KP=set(int(i) for i in stp[stp>=5].index)
fd['kp']=fd.p.isin(KP)
def rate(g,lim):
    x=g[g.tm<lim];return float(x.fc.sum()/max(x.mt.sum(),1)) if x.mt.sum()>=150 else float(g.fc.sum()/max(g.mt.sum(),1))*0.85
rf={};rk_={}
for c,g in fd.groupby('comp'):
    rf[c]=rate(g[~g.kp],30);rk_[c]=rate(g[g.kp],40)
fd['rr']=np.where(fd.kp,fd.comp.map(rk_),fd.comp.map(rf))
fd['war']=fd.fc-fd.rr*fd.mt
print('keepers',len(KP))
print('fielding repl per match (pts)',{k:round(v*100,2) for k,v in list(rf.items())[:5]})
Y=2024
def agg(df,col,prefix):
    g=df.groupby('p').apply(lambda x:pd.Series({prefix:x[col].sum(),prefix+'r':x[col][x.year>=Y].sum()}),include_groups=False);return g
b1=agg(bat,'war','bw');b1['bb']=bat.groupby('p').b.sum();b1['bbr']=bat[bat.year>=Y].groupby('p').b.sum()
w1=agg(bow,'war','ww');w1['wb']=bow.groupby('p').b.sum();w1['wbr']=bow[bow.year>=Y].groupby('p').b.sum()
f1=agg(fd,'war','fw');f1['fm']=fd.groupby('p').mt.sum();f1['fmr']=fd[fd.year>=Y].groupby('p').mt.sum()
J=b1.join(w1,how='outer').join(f1,how='outer').fillna(0)
# leagues label by absolute war contribution
A=pd.concat([bat[['p','comp','war']],bow[['p','comp','war']],fd[['p','comp','war']]]);A['a']=A.war.abs();lg=A.groupby(['p','comp']).a.sum().reset_index().sort_values(['p','a'],ascending=[True,False])
lab={p:', '.join(g.comp.head(2)) for p,g in lg.groupby('p')}
J=J[(J.fm>=10)|(J.bb>=60)|(J.wb>=60)]
nm=[];rows=[]
for p,r in J.iterrows():
    nm.append(names.get(P[int(p)],P[int(p)]))
    rows.append([len(nm)-1,round(r.bw*100,1),round(r.ww*100,1),round(r.fw*100,1),round(r.bwr*100,1),round(r.wwr*100,1),round(r.fwr*100,1),int(r.bb),int(r.wb),int(r.fm),int(r.bbr),int(r.wbr),int(r.fmr),lab.get(p,''),1 if int(p) in KP else 0])
raw=json.dumps({'rk':{'names':nm,'rows':rows,'sh':[.2,.35,.6]}},separators=(',',':'),allow_nan=False)
open(out,'w').write(base64.b64encode(gzip.compress(raw.encode(),9)).decode());print(len(nm),'players',len(raw)//1024,'KB')
x=pd.DataFrame(rows);x['n']=nm;print(x.sort_values(1,ascending=False).head(5)[['n',1,2,3]].to_string());print(x.sort_values(3,ascending=False).head(8)[['n',3,9]].to_string())
