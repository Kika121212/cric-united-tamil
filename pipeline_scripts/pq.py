import sys
src=open('/mnt/user-data/outputs/prof/profile.py').read();exec(src[:src.index("# global tables")])
import json,gzip,base64,numpy as np
pids=sorted(set(d.bat.unique())|set(d.bowl.unique())|set(d.ns.unique()));gid={p:i for i,p in enumerate(pids)};pname=[names.get(P[p],P[p]) for p in pids]
def enc(o):return base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':'),allow_nan=False).encode(),9)).decode()
x=d[d.okw].copy()
x['wb']=np.minimum((x.wp*10).astype(int),9);x['asw']=x.sw.abs()
li=x.groupby(['inn','over','wb']).asw.transform('mean');x['ps']=li/x.asw.mean()
# five levels with 20% of legal-ball positions each (ties split by a tiny stable jitter)
rk=x.ps.rank(method='first');x['lv']=np.minimum(((rk-1)/len(x)*5).astype(int),4)
cuts=[float(x.ps[x.lv==k].min()) for k in range(5)]+[float(x.ps.max())]
print('level shares',x.lv.value_counts(normalize=True).sort_index().round(3).tolist(),'cuts',[round(c,2) for c in cuts])
BC=dict(b=('face','sum'),r=('rb','sum'),o=('bout','sum'),dt=('dotb','sum'),f=('four','sum'),s=('six','sum'),sw=('sw','sum'))
WC=dict(b=('legal','sum'),r=('conc','sum'),w=('bwk','sum'),dt=('dotw','sum'),f=('four','sum'),s=('six','sum'),sw=('sw','sum'))
lvinfo=[]
for k in range(5):
    s=x[x.lv==k];b=s.face.sum()
    lvinfo.append([int(len(s)),round(float(s.rb.sum()/max(b,1)*100),1),round(float(s.bout.sum()/max(b,1)*100),2),round(float(s.bnd.sum()/max(b,1)*100),1),round(float(s.dotb.sum()/max(b,1)*100),1),round(float(s.over.mean()+1),1),round(float(abs(s.wp-.5).mean()*200),0),round(float((s.inn==2).mean()*100),0),round(cuts[k],2),round(cuts[k+1],2)])
LM=[]
for k in range(5):
    s_=x[x.lv==k];LM.append([round(float(s_.sw.sum()/s_.face.sum()*1000),3),round(float(s_.sw.sum()/s_.legal.sum()*1000),3),round(float(s_.asw.mean()*1000),3)])
print('LM',LM)
def agg(key,cols,sign):
    out={}
    for k in range(5):
        t=x[x.lv==k].groupby(key).agg(**cols)
        for p,r in t.iterrows():out.setdefault(p,{})[k]=[int(r.b),int(r.r),int(r.o if 'o' in r else r.w),int(r['dt']),int(r.f),int(r.s),int(round(sign*r.sw*1000))]
    return out
B=agg('bat',BC,1);W=agg('bowl',WC,-1)
def rows(D,mn):
    out=[]
    for p,L in D.items():
        tb=sum(L[k][0] for k in L)
        if tb<mn:continue
        out.append([gid[p]]+[v for k in range(5) for v in (L[k] if k in L else [0]*7)])
    return out
bat=rows(B,120);bow=rows(W,120)
# teams: batting and bowling
TEAMS=mp['teams'] if 'mp' in dir() else None
tsum=x.groupby('mid').team.transform(lambda s:s.unique().sum());x['opp']=tsum-x.team
def tagg(col,cols,sign):
    out={}
    for k in range(5):
        t=x[x.lv==k].groupby(col).agg(**cols)
        for p,r in t.iterrows():out.setdefault(int(p),{})[k]=[int(r.b),int(r.r),int(r.o if 'o' in r else r.w),int(r['dt']),int(r.f),int(r.s),int(round(sign*r.sw*1000))]
    return out
TB=tagg('team',BC,1);TW=tagg('opp',WC,-1)
def trows(D):
    return [[t]+[v for k in range(5) for v in (L[k] if k in L else [0]*7)] for t,L in D.items() if sum(L[k][0] for k in L)>=3000]
tn=[TEAMS[t] if 0<=t<len(TEAMS) else '' for t in range(max(list(TB)+list(TW))+1)] if TEAMS else []
res={'pq':{'names':pname,'lv':lvinfo,'lm':LM,'bat':bat,'bow':bow,'tn':tn,'tb':trows(TB),'tw':trows(TW)}}
raw=enc(res);open(OUT+'/pq_b64.txt','w').write(raw);print(len(bat),len(bow),len(res['pq']['tb']),len(res['pq']['tw']),len(raw)//1024,'KB');print(lvinfo)
