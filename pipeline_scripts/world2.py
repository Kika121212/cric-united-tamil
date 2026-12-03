import pandas as pd,numpy as np,pickle,json,gzip,base64,time,collections,csv
t0=time.time();Z=np.load('t20_compact.npz');maps=pickle.load(open('t20_maps.pkl','rb'));kinds=maps['kinds'];P=maps['players'];TEAMS=maps['teams'];names=pickle.load(open('t20_names.pkl','rb'))
ro=kinds.index('run out')
d=pd.DataFrame({k:Z[k] for k in ['mid','inn','over','bat','bowl','rb','rt','xt','wkt','legal','pout','wkind','team']});d=d[d.inn.isin([1,2])]
m=pd.read_pickle('t20_matches2.pkl').set_index('mid')
FULL={'Afghanistan','Australia','Bangladesh','England','India','Ireland','New Zealand','Pakistan','South Africa','Sri Lanka','West Indies','Zimbabwe'}
m['tier']=[('T20I-Full' if all(t in FULL for t in (tm or [])) else 'T20I-Assoc') if c=='T20I' else c for c,tm in zip(m.comp,m.teams)]
d['comp']=d.mid.map(m.tier);d['year']=d.mid.map(m.year);d['icomp']=d.mid.map(m.comp)
d=d[d.xt.isin([0,3,4,5])].copy()
d['bout']=((d.wkt==1)&(d.pout==d.bat)).astype(np.int8);d['bwk']=((d.wkt==1)&(d.wkind!=ro)).astype(np.int8)
d['ph']=np.where(d.over<6,0,np.where(d.over<15,1,2));d['vb']=d.rb-25*d.bout;d['vw']=-(d.rt-25*d.bwk)
for c in('vb','vw'):d[c+'a']=d[c]-d.groupby(['comp','year','inn','ph'])[c].transform('mean')
print('prep',len(d),round(time.time()-t0),flush=True)
# ---------- venue DNA
STY=pickle.load(open('/mnt/user-data/outputs/players/styles_m.pkl','rb'))
d['bty']=d.bowl.map(lambda p:(STY.get(p,{}).get('bt') or None))
m['vkey']=m.venue.fillna('').str.split(',').str[0].str.strip()
d['vk']=d.mid.map(m.vkey);d=d[d.vk!='']
d['chase']=0
t2=d[d.inn==2].groupby('mid').team.first();m['t2c']=t2;wl=(m.winc==m.t2c)
cw=wl.groupby(m.vkey).agg(['sum','count'])
city=m.groupby('vkey').city.agg(lambda s:s.dropna().mode().iloc[0] if s.notna().any() else '');comp_mode=m.groupby('vkey').comp.agg(lambda s:s.mode().iloc[0])
nm=m.groupby('vkey').size();ven=nm[nm>=15].index
dv=d[d.vk.isin(ven)]
rows={}
g=dv.groupby('vk')
tot=g.agg(b=('legal','size'),r=('rt','sum'),w=('wkt','sum'),bd=('rb',lambda s:s.isin([4,6]).mean()),dt=('rt',lambda s:(s==0).mean()))
inns=dv.groupby(['vk','mid','inn']).size().groupby('vk').size()
ph=dv.groupby(['vk','ph']).agg(b=('legal','size'),r=('rt','sum'));ph['rpo']=ph.r/ph.b*6;phs=ph.rpo.unstack()
first=dv[dv.inn==1].groupby(['vk','mid']).rt.sum().groupby('vk').mean()
ps=dv[dv.bty.notna()].groupby(['vk','bty']).agg(b=('legal','size'),r=('rt','sum'),w=('bwk','sum')).reset_index()
V=[]
for v in ven:
    t=tot.loc[v];n=int(nm[v]);o=dict(v=v,city=city[v],c=comp_mode[v],n=int(n),f=round(float(first.get(v,0)),0),pp=round(phs.loc[v,0],2),mid=round(phs.loc[v,1],2),dth=round(phs.loc[v,2],2),bd=round(t['bd']*100,1),dt=round(t['dt']*100,1),wk=round(t['w']/inns[v]*1,2),ch=round(cw.loc[v,'sum']/cw.loc[v,'count']*100))
    for tp in('pace','spin'):
        x=ps[(ps.vk==v)&(ps.bty==tp)]
        o[tp]=[int(x.b.sum()),round(float(x.r.sum()/x.b.sum()*6),2) if len(x) and x.b.sum()>=300 else None,round(float(x.w.sum()/x.b.sum()*100),2) if len(x) and x.b.sum()>=300 else None]
    V.append(o)
F=pd.DataFrame(V).set_index('v');X=F[['pp','mid','dth','bd','dt','wk','f']];Zs=(X-X.mean())/X.std()
for o in V:
    dist=np.sqrt(((Zs-Zs.loc[o['v']])**2).sum(1)).drop(o['v']).sort_values().head(6);o['sim']=[[k,round(float(x),2)] for k,x in dist.items()]
print('venues',len(V),round(time.time()-t0),flush=True)
# ---------- overseas
TN={i:t for i,t in enumerate(TEAMS)}
it=d[d.icomp=='T20I'].copy();it['bt']=it.team.map(TN)
oth=m.teams.to_dict()
def other(mid,t):
    l=oth.get(mid) or [];o=[x for x in l if x!=t];return o[0] if o else None
bc=it.groupby(['mid','bt']).size().reset_index()[['mid','bt']];bc['ot']=[other(a,b) for a,b in zip(bc.mid,bc.bt)];ot=dict(zip(zip(bc.mid,bc.bt),bc.ot))
it['ot']=[ot.get(k) for k in zip(it.mid,it.bt)]
cb=it.groupby(['bat','bt']).size().reset_index(name='n');cw_=it.groupby(['bowl','ot']).size().reset_index(name='n').rename(columns={'bowl':'bat','ot':'bt'})
c=pd.concat([cb,cw_]).groupby(['bat','bt']).n.sum().reset_index().sort_values('n',ascending=False).drop_duplicates('bat').set_index('bat');c=c[c.n>=60].bt
print('country players',len(c),round(time.time()-t0),flush=True)
HOME={'Australia':['BBL'],'England':['Blast','Hundred'],'India':['IPL','SMAT'],'Pakistan':['PSL'],'South Africa':['SA20','CSA T20','MSL'],'West Indies':['CPL'],'New Zealand':['SuperSmash'],'Sri Lanka':['LPL','SL Major Clubs'],'Bangladesh':['BPL'],'Ireland':['Ireland IP'],'Afghanistan':[],'Zimbabwe':[]}
dl=d[d.icomp!='T20I'].copy();dl['ctry']=dl.bat.map(c);dl['bctry']=dl.bowl.map(c)
NMP={}
def nid(p):
    p=int(p)
    if p not in NMP:NMP[p]=len(NMP)
    return NMP[p]
OS={}
war=pickle.load(open('t20_war.pkl','rb'))['ps'];
for L in sorted(dl.comp.unique()):
    sub=dl[dl.comp==L]
    if sub.mid.nunique()<150:continue
    rows=[]
    for cty in c.unique():
        if L in HOME.get(cty,[]):continue
        b=sub[sub.ctry==cty];w=sub[sub.bctry==cty]
        if b.bat.nunique()<3 and w.bowl.nunique()<3:continue
        hb=dl[(dl.ctry==cty)&(dl.comp.isin(HOME.get(cty,[])))&(dl.bat.isin(b.bat.unique()))];hw=dl[(dl.bctry==cty)&(dl.comp.isin(HOME.get(cty,[])))&(dl.bowl.isin(w.bowl.unique()))]
        rows.append([cty,int(b.bat.nunique()),len(b),round(float(b.vba.mean()*100),1) if len(b)>=500 else None,round(float(hb.vba.mean()*100),1) if len(hb)>=500 else None,int(w.bowl.nunique()),len(w),round(float(w.vwa.mean()*100),1) if len(w)>=500 else None,round(float(hw.vwa.mean()*100),1) if len(hw)>=500 else None])
    rows=[r for r in rows if (r[3] is not None) or (r[7] is not None)]
    rows.sort(key=lambda r:-(r[2]+r[6]))
    # top overseas by WAR
    wl_=war[war.comp==L].groupby('p').agg(w=('war','sum'),n=('n','sum'),b=('b','sum')).reset_index();wl_['ctry']=wl_.p.map(c);wl_=wl_[wl_.ctry.notna()]
    wl_=wl_[[L not in HOME.get(x,[]) for x in wl_.ctry]].sort_values('w',ascending=False)
    top=[[nid(r.p),r.ctry,round(float(r.w),2),int(r.n)] for r in wl_.head(10).itertuples()]
    tot=sub.bat.map(c).notna().mean()
    OS[L]=dict(rows=rows,top=top,share=round(float(sub.ctry.notna().mean()*100)))
print('os',list(OS),round(time.time()-t0),flush=True)
nm_=[None]*len(NMP)
for p,i in NMP.items():nm_[i]=names.get(P[p],P[p])
raw=json.dumps({'w2':{'V':V,'OS':OS,'names':nm_}},separators=(',',':'),allow_nan=False)
open('w2_b64.txt','w').write(base64.b64encode(gzip.compress(raw.encode(),9)).decode());print('done',len(raw)//1024,'KB')
print(V[0]);print(OS['IPL']['rows'][:3],OS['IPL']['top'][:3],[nm_[t[0]] for t in OS['IPL']['top'][:3]])
