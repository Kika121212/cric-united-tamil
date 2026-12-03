import pandas as pd,numpy as np,pickle,json,gzip,base64,sys,os,collections
G=sys.argv[1];PF='t20_' if G=='m' else 'w20_';BASE='/mnt/user-data/outputs/pipeline/' if G=='m' else '/mnt/user-data/outputs/wpipe/'
Z=np.load(BASE+PF+'compact.npz');mp=pickle.load(open(BASE+PF+'maps.pkl','rb'));TEAMS=mp['teams']
d=pd.DataFrame({k:Z[k] for k in['mid','inn','over','rt','legal','wkt','team']});d=d[d.inn.isin([1,2])]
d['ph']=np.where(d.over<6,0,np.where(d.over<15,1,2))
g=d.groupby(['mid','inn']).agg(r=('rt','sum'),w=('wkt','sum'),b=('legal','sum'),team=('team','first'))
pr=d.groupby(['mid','inn','ph']).agg(r=('rt','sum'),b=('legal','sum')).unstack('ph').fillna(0)
m=pd.read_pickle(BASE+PF+'matches2.pkl');m=m[(m.ninn==2)&(m.res!='no result')&m.tb.isin([100,120])].copy()
comps=sorted(m.comp.unique());ci={c:i for i,c in enumerate(comps)}
ven=sorted(m.venue.fillna('').unique());vi={v:i for i,v in enumerate(ven)}
rows=[]
for r in m.itertuples():
    k1=(r.mid,1);k2=(r.mid,2)
    if k1 not in g.index or k2 not in g.index:continue
    a=g.loc[k1];b=g.loc[k2];t1=TEAMS[int(a.team)]
    ymd=int(r.date.replace('-',''))
    ph=[]
    if r.tb==120:
        for inn in(1,2):
            x=pr.loc[(r.mid,inn)] if (r.mid,inn) in pr.index else None
            for p in range(3):
                ph+=[int(x[('r',p)]),int(x[('b',p)])] if x is not None else [0,0]
    else:ph=[-1]*12
    w=r.winner if isinstance(r.winner,str) else ''
    bf=-1 if not w else 1 if w==t1 else 0
    tb=-1 if r.toss_d not in('bat','field') else 1 if r.toss_d=='bat' else 0
    tw=-1 if (not w or not isinstance(r.toss_w,str)) else int(r.toss_w==w)
    rows.append([vi[r.venue or ''],ci[r.comp],ymd,int(a.r),int(a.w),int(a.b),int(b.r),int(b.w),int(b.b)]+ph+[bf,tb,tw,int(bool(r.dl)),int(r.tb),0 if r.res!='tie' else 1])
res={'vn':{'comps':comps,'venues':ven,'rows':rows}}
enc=lambda o:base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':'),allow_nan=False).encode(),9)).decode()
os.makedirs('/mnt/user-data/outputs/prof/'+G,exist_ok=True)
open(f'/mnt/user-data/outputs/prof/{G}/vn_b64.txt','w').write(enc(res));print(G,len(rows),len(ven),os.path.getsize(f'/mnt/user-data/outputs/prof/{G}/vn_b64.txt'))
print(rows[0])
