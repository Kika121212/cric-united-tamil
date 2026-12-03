import pandas as pd,numpy as np,pickle,json,collections,time,re
t0=time.time(); packs=pickle.load(open('t20_packs_raw.pkl','rb')); maps=pickle.load(open('t20_maps.pkl','rb')); P=maps['players']; TEAMS=maps['teams']; names=pickle.load(open('t20_names.pkl','rb'))
m=pd.read_pickle('t20_matches2.pkl'); W=pickle.load(open('t20_swings.pkl','rb'))
Z=np.load('t20_compact.npz'); d=pd.DataFrame({k:Z[k] for k in ['mid','inn','over','rb','rt','xt','wkt','legal']}); d=d[d.inn.isin([1,2])]
mcomp=m.set_index('mid').comp; d['comp']=d.mid.map(mcomp); d['year']=d.mid.map(m.set_index('mid').year)
B62='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
comps=[c for c,v in packs.items() if len(v)>=1]
# ---------- league-year dashboard ----------
ly=[]
for (c,y),g in d[d.comp.isin(comps)].groupby(['comp','year']):
    mt=m[(m.comp==c)&(m.year==y)]; ok=mt[(~mt.dl)&(mt.inn1>0)&(mt.ninn==2)]
    if len(ok)<4: continue
    leg=g[g.legal==1]; ninn=g.groupby(['mid','inn']).ngroups; mats=g.mid.nunique(); full=(mt.tb==120).mean()>.5
    ph=lambda a,b:(g[(g.over>=a)&(g.over<b)].rt.sum()/max(g[(g.over>=a)&(g.over<b)].legal.sum(),1)*6) if full else None
    dec=mt[mt.res.isin(['runs','wickets'])&(~mt.dl)]; chase=(dec.winc!=dec.team1c).mean() if 'team1c' in dec else None
    ly.append(dict(c=c,y=int(y),n=int(mats),a1=round(float(ok.inn1.mean()),1),a2=round(float(ok.r2.mean()),1),rpo=round(float(g.rt.sum()/max(leg.shape[0],1)*6),2),pp=None if ph(0,6) is None else round(float(ph(0,6)),2),mid=None if ph(6,15) is None else round(float(ph(6,15)),2),dt=None if ph(15,20) is None else round(float(ph(15,20)),2),
      s6=round(float((g.rb==6).sum()/mats),1),f4=round(float((g.rb==4).sum()/mats),1),dot=round(float((leg.rt==0).mean()*100),1),wk=round(float(g.wkt.sum()/max(ninn,1)),2),ex=round(float(g.xt.isin([1,2]).mean()*100),1),p200=round(float((ok.inn1>=200).mean()*100),1),
      fld=round(float((mt.toss_d=='field').mean()*100)),n200=int((ok.inn1>=200).sum())))
print('league-year rows',len(ly),round(time.time()-t0),'s')
# chase win% needs team1: from packs
chase_by={}
for c in comps:
    for x in packs[c]:
        if x['r'] in('runs','wickets') and not x['dl'] and x['w']>=0: chase_by.setdefault((c,int(x['d'][:4])),[]).append(1 if x['w']==x['t2'] else 0)
for r in ly:
    v=chase_by.get((r['c'],r['y'])); r['ch']=round(float(np.mean(v)*100)) if v else None
# ---------- per-comp extras ----------
def abbr(n):
    w=[x for x in re.split(r'[\s\-]+',n) if x and x[0].isalpha()]
    if len(w)>=2: return ''.join(x[0] for x in w)[:4].upper()
    return n[:3].upper()
out={}
comp_meta=[]
for c in comps:
    ms=sorted(packs[c],key=lambda x:(x['d'],x['id'])); tm=sorted({x['t1'] for x in ms}|{x['t2'] for x in ms})
    # venues
    vs=sorted({x['v'] or '' for x in ms}); vi={v:i for i,v in enumerate(vs)}
    # Elo
    R=collections.defaultdict(lambda:1500.0); ser=collections.defaultdict(list); seas=[]; prev=None; hit=[]
    for o,x in enumerate(ms):
        if x['s']!=prev:
            for t in list(R): R[t]=1500+0.75*(R[t]-1500)
            seas.append([o,x['s']]); prev=x['s']
        if x['r']=='no result' or x['w']<0: continue
        a,b=x['t1'],x['t2']; ea=1/(1+10**((R[b]-R[a])/400)); y=1.0 if x['w']==a else 0.0
        if o>100: hit.append((ea>.5)==(y==1))
        R[a]+=8*(y-ea); R[b]-=8*(y-ea); ser[a].append([o,round(R[a])]); ser[b].append([o,round(R[b])])
    cnt={t:len(v) for t,v in ser.items()}; keep=[t for t in ser if cnt[t]>=25]
    elo=dict(series={str(t):ser[t] for t in keep},seasons=seas,acc=round(float(np.mean(hit)),3) if hit else None,n=len(ms),final={str(t):round(R[t]) for t in keep})
    # luck
    lk=collections.defaultdict(lambda:[0,0.0,0,0])
    for x in ms:
        if x['lu'] is None or x['dl'] or x['r'] not in('runs','wickets') or x['w']<0: continue
        e=x['lu']; cw=1.0 if x['w']==x['t2'] else 0.0
        for team,exp,act in ((x['t2'],e,cw),(x['t1'],1-e,1-cw)):
            a=lk[team]; a[0]+=1; a[1]+=act-exp
            if act==1 and exp<.15: a[2]+=1
            if act==0 and exp>.85: a[3]+=1
    luck=sorted([[t,v[0],round(v[1],2),v[2],v[3]] for t,v in lk.items() if v[0]>=20],key=lambda r:-r[2])
    # comebacks / collapses
    cb=[];col=[]
    for x in ms:
        if x['dl'] or x['r'] not in('runs','wickets') or x['w']<0: continue
        q=np.array([int(x['p'][i:i+2],36)/1000 for i in range(0,len(x['p']),2)]); n1=x['n1']; w1=x['w']==x['t1']; qw=q if w1 else 1-q
        i=int(np.argmin(qw[1:]))+1; cb.append([x['id'],x['w'],round(float(qw[i])*1000),i])
        best=None
        for team,qt in ((x['t1'],q),(x['t2'],1-q)):
            for base,end in ((0,n1),(n1,len(q)-1)):
                for a in range(base,end-1,2):
                    b=min(end,a+24); j=a+1+int(np.argmin(qt[a+1:b+1])); dr=qt[a]-qt[j]
                    if best is None or dr>best[0]: best=(dr,team,a,j,qt[a],qt[j])
        if best and best[0]>=.30: col.append([x['id'],best[1],round(float(best[0])*1000),best[2],best[3],round(float(best[4])*1000),round(float(best[5])*1000)])
    cb.sort(key=lambda r:r[2]); col.sort(key=lambda r:-r[2])
    # leaders
    Wc=W[W.comp==c]; minb=500 if len(ms)>600 else 250 if len(ms)>200 else 120
    bt=Wc.groupby('bat').agg(w=('sw','sum'),b=('lg','sum'),n=('mid','nunique')); bt=bt[bt.b>=minb].sort_values('w',ascending=False)
    bo=Wc.assign(x=-Wc.sw).groupby('bowl').agg(w=('x','sum'),b=('lg','sum'),n=('mid','nunique')); bo=bo[bo.b>=minb].sort_values('w',ascending=False)
    lead=dict(bat=[[int(i),round(float(r.w),2),int(r.b),int(r.n)] for i,r in bt.head(20).iterrows()],bow=[[int(i),round(float(r.w),2),int(r.b),int(r.n)] for i,r in bo.head(20).iterrows()],batLow=[[int(i),round(float(r.w),2),int(r.b),int(r.n)] for i,r in bt.tail(10).iterrows()],bowLow=[[int(i),round(float(r.w),2),int(r.b),int(r.n)] for i,r in bo.tail(10).iterrows()])
    # compact matches for the pack
    for x in ms:
        x['v']=vi[x['v'] or '']; x['p']=''.join(B62[min(61,round(int(x['p'][i:i+2],36)/1000*61))] for i in range(0,len(x['p']),2)); del x['um']
        x['lu']=None if x['lu'] is None else round(x['lu'],3)
    ymin=int(ms[0]['d'][:4]); ymax=int(ms[-1]['d'][:4])
    comp_meta.append(dict(c=c,n=len(ms),y0=ymin,y1=ymax,tt='intl' if c=='T20I' else 'club',teams=len(tm),a1=round(float(np.mean([x['t'][0] for x in ms if not x['dl']])),1)))
    out[c]=dict(m=ms,venues=vs,elo=elo,luck=luck,cb=cb[:40],col=col[:40],lead=lead,teams=tm)
    print(c,len(ms),'elo acc',elo['acc'],round(time.time()-t0),'s')
Wg=W[W.comp.isin(comps)]
bt=Wg.groupby('bat').agg(w=('sw','sum'),b=('lg','sum'),n=('mid','nunique')); bt=bt[bt.b>=1500].sort_values('w',ascending=False)
bo=Wg.assign(x=-Wg.sw).groupby('bowl').agg(w=('x','sum'),b=('lg','sum'),n=('mid','nunique')); bo=bo[bo.b>=1500].sort_values('w',ascending=False)
glob=dict(bat=[[int(i),round(float(r.w),2),int(r.b),int(r.n)] for i,r in bt.head(30).iterrows()],bow=[[int(i),round(float(r.w),2),int(r.b),int(r.n)] for i,r in bo.head(30).iterrows()])
pickle.dump(dict(out=out,ly=ly,comp_meta=comp_meta,glob=glob),open('hub/final.pkl','wb'))
print('saved')
