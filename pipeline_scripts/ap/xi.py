import sys,os,pickle,json,gzip,base64,zipfile,numpy as np,pandas as pd,collections
pre,dr,out=sys.argv[1],sys.argv[2],sys.argv[3]
os.chdir(dr)
maps=pickle.load(open(f'{pre}_maps.pkl','rb'));P=maps['players'];names=pickle.load(open(f'{pre}_names.pkl','rb'))
gx={p:i for i,p in enumerate(P)}
m=pd.read_pickle(f'{pre}_matches2.pkl').sort_values(['date','mid']).reset_index(drop=True)
D=pickle.load(open(f'{pre}_pbw.pkl','rb'))
z=zipfile.ZipFile('/mnt/user-data/uploads/all_json.zip')
import hashlib
def pid(reg,name):return reg.get(name) or hashlib.md5(name.encode()).hexdigest()[:8]
rows=[];meta={}
for r in m.itertuples():
    o=json.loads(z.read(r.f));i=o['info'];reg=i.get('registry',{}).get('people',{});pl=i.get('players',{})
    order={}
    for inn in o['innings']:
        t=inn['team'];seq=[]
        for ov in inn.get('overs',[]):
            for d in ov['deliveries']:
                for k in('batter','non_striker'):
                    n=d[k]
                    if n not in seq:seq.append(n)
        order[t]=seq
    tl=[]
    for t in r.teams:
        L=pl.get(t,[]);seq=[n for n in order.get(t,[]) if n in L];rest=[n for n in L if n not in seq]
        imp=L[11] if len(L)>=12 else None
        ent=[]
        for n in seq+rest:
            g=gx.get(pid(reg,n))
            if g is None:continue
            ent.append((g,seq.index(n)+1 if n in seq else 0,1 if n==imp else 0,names.get(P[g],n)))
        tl.append((t,ent,len(L)))
        for g,pos,imf,nm in ent:rows.append((r.mid,g,pos,imf))
    meta[r.mid]=tl
print('matches',len(meta),'rows',len(rows))
R=pd.DataFrame(rows,columns=['mid','p','pos','imp']);mi=m.set_index('mid');R['ord']=R.mid.map(dict(zip(m.mid,range(len(m)))));R['comp']=R.mid.map(mi.comp)
bat=pd.DataFrame({'mid':D['mid'],'p':D['bat'],'v':D['bwar']}).groupby(['mid','p']).v.sum().rename('bw')
bow=pd.DataFrame({'mid':D['mid'],'p':D['bowl'],'v':D['wwar'],'b':D['lg']}).groupby(['mid','p']).agg(ww=('v','sum'),bb=('b','sum'))
isf=D['fld']>=0
fl=pd.DataFrame({'mid':D['mid'][isf],'p':D['fld'][isf],'v':D['fc'][isf]}).groupby(['mid','p']).v.sum().rename('fc')
R=R.join(bat,on=['mid','p']).join(bow,on=['mid','p']).join(fl,on=['mid','p']).fillna({'bw':0,'ww':0,'bb':0,'fc':0})
tcomp={mm:('T20I-Full' if all(t in {'Afghanistan','Australia','Bangladesh','England','India','Ireland','New Zealand','Pakistan','South Africa','Sri Lanka','West Indies','Zimbabwe'} for t in tm) else 'T20I-Assoc') if c=='T20I' else c for mm,c,tm in zip(m.mid,m.comp,m.teams)}
R['tc']=R.mid.map(tcomp);KP=D['KP']
R['rf']=[D['RK'].get(c,0) if p in KP else D['RF'].get(c,0) for c,p in zip(R.tc,R.p)]
R['fw']=R.fc-R.rf
R['tot']=R.bw+R.ww+R.fw
R=R.sort_values(['p','ord']).reset_index(drop=True)
g=R.groupby('p')
R['n']=g.cumcount();R['cb']=g.bw.cumsum()-R.bw;R['cw']=g.ww.cumsum()-R.ww;R['cf']=g.fw.cumsum()-R.fw;R['cball']=g.bb.cumsum()-R.bb
R['ct']=R.cb+R.cw+R.cf
R['cs']=g.tot.cumsum();gg=R.groupby('p').cs;R['c10']=gg.shift(1).fillna(0)-gg.shift(11).fillna(0)
R['v']=14*R.ct/(R.n+12);R['vr']=14*R.c10/(np.minimum(R.n,10)+8)
R['exp']=(R.n>=15).astype(float);R['bo']=(R.cball>=150).astype(float)
# team-side aggregates
R['side']=list(zip(R.mid,[0]*len(R)))
agg=R[R.imp==0].groupby('mid')  # placeholder
side={}
for mid,tl in meta.items():
    pass
cols=['n','cb','cw','cf','v','vr','bo','exp']
Rd={(a,b):(n,cb,cw,cf,v,vr,bo,ex) for a,b,n,cb,cw,cf,v,vr,bo,ex in zip(R.mid.values,R.p.values,R.n.values,R.cb.values,R.cw.values,R.cf.values,R.v.values,R.vr.values,R.bo.values,R.exp.values)}
class Q:
    __slots__=cols
    def __init__(s,t):
        for k,x in zip(cols,t):setattr(s,k,x)
recs={}
for mid,tl in meta.items():
    s_=[]
    for t,ent,nl in tl:
        pls=[(g_,pos,imf,nm,Q(Rd[(mid,g_)])) for g_,pos,imf,nm in ent if (mid,g_) in Rd]
        st=[x for x in pls if not x[2]][:11]
        S=sum(x[4].v for x in st)+0.5*sum(x[4].v for x in pls if x[2]);Fm=sum(x[4].vr for x in st)
        s_.append(dict(t=t,pls=pls,S=S,F=Fm,bo=sum(x[4].bo for x in st),ex=sum(x[4].exp for x in st),nl=nl))
    recs[mid]=s_
allS=np.array([x['S'] for v in recs.values() for x in v]);allF=np.array([x['F'] for v in recs.values() for x in v])
sS=np.sort(allS);sF=np.sort(allF)
pc=lambda a,x:float(np.searchsorted(a,x)/len(a)*100)
import re
cm_=dict(zip(m.mid,m.comp));outd=out;os.makedirs(outd,exist_ok=True)
byc=collections.defaultdict(dict)
for mid,sd in recs.items():
    c=cm_[mid];byc[c][mid]=sd
tot=0;rt=[]
for c,d in byc.items():
    nm_idx={};NM=[]
    def ni(n):
        if n not in nm_idx:nm_idx[n]=len(NM);NM.append(n)
        return nm_idx[n]
    M={}
    for mid,sd in d.items():
        L=[]
        for x in sd:
            pS=pc(sS,x['S']);pF=pc(sF,x['F']);bal=min(1,x['bo']/5)*60+min(1,x['ex']/8)*40
            rating=round(.60*pS+.15*pF+.25*bal);rt.append(rating)
            pr=[[ni(nm),pos,int(r.n),int(round(r.cb*100)),int(round(r.cw*100)),int(round(r.cf*100)),imf,int(round(r.v*100))] for g_,pos,imf,nm,r in x['pls']]
            L.append([x['t'],rating,round(pS),round(pF),round(bal),int(x['bo']),int(x['ex']),pr,x['nl']])
        M[int(mid)]=L
    raw=json.dumps({'xi':{'names':NM,'M':M}},separators=(',',':'),allow_nan=False)
    b=base64.b64encode(gzip.compress(raw.encode(),9)).decode();open(f"{outd}/{c.replace(' ','_')}.txt",'w').write(b);tot+=len(b)
last=R.groupby('p').tail(1)
vnow={int(r.p):[int(r.n)+1,round(float(r.ct+r.tot),3),round(float(r.c10+r.tot-(r.tot if r.n+1<=10 else 0)),3)] for r in last.itertuples()}
json.dump({'S':[float(x) for x in np.percentile(allS,range(0,101))],'F':[float(x) for x in np.percentile(allF,range(0,101))],'vnow':vnow},open(f'{pre}_xiq.json','w'))
print(len(byc),'comps',tot//1024,'KB total b64');print('rating',np.mean(rt),np.percentile(rt,[5,50,95]))
