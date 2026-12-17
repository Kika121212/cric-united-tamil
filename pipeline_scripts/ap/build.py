import sys
sys.argv=['x','m']
src=open('/mnt/user-data/outputs/prof/profile.py').read();exec(src[:src.index("# global tables")])
import json,gzip,base64,numpy as np,pandas as pd,re,collections
sys.path.insert(0,'/mnt/user-data/outputs/ap')
from mt import cands,st as STY,names as PN,bl
from squads import SQ
try:
    from squads import PIN
except ImportError:
    PIN={}
def enc(o):return base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':'),allow_nan=False).encode(),9)).decode()
pids=sorted(set(d.bat.unique())|set(d.bowl.unique())|set(d.ns.unique()));gid={p:i for i,p in enumerate(pids)}
OV={'Rohit Sharma':397,'Mohammad Siraj':1488,'Abdul Samad':2057}
ALIAS={'Auqib Dar':'Auqib Nabi','Varun Chakaravarthy':'Varun Chakravarthy','Aman Rao Perala':'Aman Rao'}
NOMATCH={'Harnoor Singh','Mangesh Yadav','Naman Tiwari','Raj Bawa','Vihaan Malhotra','Daksh Kamra','Mohd Izhar','Pyla Avinash','Vishal Nishad','Kanishk Chouhan','Satvik Deswal','Vicky Ostwal','Krains Fuletra','Onkar Tarmale','Harnoor Pannu'}
squads={};used={}
for k,t in SQ.items():
    L=[]
    for c in('bat','ar','bowl'):
        for n in t[c]:
            if n in PIN:g=PIN[n]
            elif n in NOMATCH:g=-1
            elif n in OV:g=OV[n]
            else:
                r=cands(ALIAS.get(n,n));g=r[0][2] if r else -1
            L.append([n,g,c,1 if n in t['wk'] else 0,1 if n in t['os'] else 0])
            if g>=0:used.setdefault(g,[]).append(k)
    squads[k]={'name':t['name'],'p':L}
dup=[(g,v) for g,v in used.items() if len(v)>1];print('dups',dup)
# venues
m=pd.read_pickle(BASE+PF+'matches2.pkl');vmap=dict(zip(m.mid,m.venue.fillna('')))
W2=json.loads(gzip.decompress(base64.b64decode(json.load(open('/mnt/user-data/outputs/pipeline/hub/chunks.json'))['w2'])))['w2']['V']
VN={v['v']:v for v in W2}
HOME={'CSK':['MA Chidambaram Stadium'],'DC':['Arun Jaitley Stadium','Feroz Shah Kotla'],'KKR':['Eden Gardens'],'MI':['Wankhede Stadium'],'PBKS':['Maharaja Yadavindra Singh International Cricket Stadium','Punjab Cricket Association Stadium','Punjab Cricket Association IS Bindra Stadium'],'RR':['Sawai Mansingh Stadium'],'RCB':['M Chinnaswamy Stadium'],'SRH':['Rajiv Gandhi International Stadium'],'GT':['Narendra Modi Stadium'],'LSG':['Bharat Ratna Shri Atal Bihari Vajpayee Ekana Cricket Stadium']}
for k,vs in HOME.items():
    for v in vs:assert v in VN,(k,v)
d['venue']=d.mid.map(vmap)
d['gb']=d.bat.map(gid);d['gw']=d.bowl.map(gid)
means={x:float(np.mean([v[x] for v in W2 if v['n']>=15])) for x in['f','pp','mid','dth','bd','dt','wk','ch']}
def pool(vs):
    ws=[VN[v]['n'] for v in vs];tot=sum(ws);o={'n':tot,'venues':vs}
    for x in['f','pp','mid','dth','bd','dt','wk','ch']:o[x]=round(sum(VN[v][x]*w for v,w in zip(vs,ws))/tot,2)
    for x in['pace','spin']:
        bs=[VN[v][x] for v in vs];b=sum(q[0] for q in bs)
        o[x]=[b]+[round(sum((q[i] or 0)*q[0] for q in bs)/b,2) if b else None for i in(1,2)]
    return o
def eff(v):
    p,q=v['pace'],v['spin']
    if p[0]<500 or q[0]<500 or not p[1] or not q[1] or not p[2] or not q[2]:return None
    return ((p[1]-q[1])/p[1],(q[2]-p[2])/p[2],q[0]/(p[0]+q[0]))
E_=[eff(v) for v in W2 if v['n']>=15];E_=[e for e in E_ if e]
means['effE']=float(np.mean([e[0] for e in E_]));means['effW']=float(np.mean([e[1] for e in E_]));means['spinObs']=float(np.mean([e[2] for e in E_]))

# ---- last-3-years home ground profile (2024+), same keys as the all-time pool ----
import zipfile,hashlib
dm=d.merge(m[['mid','year']].rename(columns={'year':'yr'}),on='mid',how='left') if 'yr' not in d.columns else d
dm['bt']=dm.gw.map(lambda g:(STY.get(int(g),{}).get('bt') if g==g and g>=0 else '') if True else '')
def g3(vs,y0=2024):
    x=dm[(dm.yr>=y0)&dm.venue.map(lambda q:any(q==v or q.startswith(v+',') for v in vs))]
    if x.mid.nunique()<8:return None
    nm=x.mid.nunique();i1=x[x.inn==1];ni=i1.mid.nunique()
    def rr(a):return round(float(a.rt.sum()/max(a.legal.sum(),1)*6),2)
    o={'n':int(nm),'f':round(float(i1.rt.sum()/max(ni,1)),1),'pp':rr(x[x.over<6]),'mid':rr(x[(x.over>=6)&(x.over<15)]),'dth':rr(x[x.over>=15]),
       'bd':round(float(x.bnd.sum()/max(x.face.sum(),1)*100),1) if 'bnd' in x else 0,'dt':round(float(x.dotb.sum()/max(x.face.sum(),1)*100),1),
       'wk':round(float(x.wkt.sum()/max(x.mid.nunique()*2,1)),2)}
    ch=x.drop_duplicates('mid');i2=x[x.inn==2].drop_duplicates('mid').set_index('mid');w=ch.set_index('mid').winc
    o['ch']=int(round(float((i2.team==w.reindex(i2.index)).mean()*100)))
    for k,t in(('pace','pace'),('spin','spin')):
        z=x[x.bt==t];b=int(z.legal.sum());o[k]=[b,round(float(z.conc.sum()/max(b,1)*6),2),round(float(z.bwk.sum()/max(b,1)*100),2)]
    o['venues']=vs;o['yrs']='2024-26'
    return o
# ---- IPL 2026 appearances and batting order, from the team sheets ----
zf=zipfile.ZipFile('/mnt/user-data/uploads/all_json.zip')
Pl=mp['players'];pidx={p:i for i,p in enumerate(Pl)};ym=m.set_index('mid')
ip=m[(m.comp=='IPL')&(m.year==2026)];L26={};tgm=collections.Counter()
for r in ip.itertuples():
    o=json.loads(zf.read(r.f));inf=o['info'];reg=inf.get('registry',{}).get('people',{});pl=inf['players'];order={}
    for inn in o['innings']:
        sq_=[]
        for ov in inn.get('overs',[]):
            for dl in ov['deliveries']:
                for k in('batter','non_striker'):
                    if dl[k] not in sq_:sq_.append(dl[k])
        order[inn['team']]=sq_
    for t in r.teams:
        tgm[t]+=1;Lt=pl.get(t,[])
        for j,n in enumerate(Lt):
            pc_=reg.get(n)
            if pc_ is None or pc_ not in pidx or pidx[pc_] not in gid:continue
            g=gid[pidx[pc_]];rec=L26.setdefault(g,{'a':0,'t':t,'pos':[],'imp':0});rec['a']+=1;rec['t']=t
            if len(Lt)>=12 and j==11:rec['imp']+=1
            if n in order.get(t,[]):rec['pos'].append(order[t].index(n)+1)
mids26=set(ip.mid);x26=d[d.mid.isin(mids26)];ov26=(x26.groupby('bowl').legal.sum()/6).to_dict()
JQ=pickle.load(open(BASE+PF+'jq.pkl','rb'));XQ=json.load(open(BASE+PF+'xiq.json'))
def wlist(g):
    p=pids[g] if 0<=g<len(pids) else None
    if p is None or p not in JQ.index:return None
    r=JQ.loc[p];return [round(float(r[k]),2) for k in('bw','ww','fw','bwr','wwr','fwr')]+[int(r.bb),int(r.wb)]
def info26(g):
    q=L26.get(g)
    if not q:return {'a':0}
    p=pids[g];return {'a':q['a'],'tg':tgm[q['t']],'tm':q['t'],'imp':q['imp'],'pos':round(sum(q['pos'])/len(q['pos']),1) if q['pos'] else 0,'ov':round(float(ov26.get(p,0)),1)}
for k,t in squads.items():
    for e in t['p']:
        g=e[1];e.append({**info26(g),'w':wlist(g),'vn':XQ['vnow'].get(str(pids[g]))} if g>=0 else {'a':0})

# ---- last-season players not in any 2027 squad ----
POOL=[];_b=x26.groupby('gb').face.sum().to_dict();_w=x26.groupby('gw').legal.sum().to_dict()
for g,q in L26.items():
    if g in used or q['a']<3:continue
    sty=STY.get(g,{});bf=float(_b.get(g,0));bw_=float(_w.get(g,0))
    cat='ar' if bw_>=48 and bf>=60 else('bowl' if bw_>=48 else 'bat')
    if cat=='bat' and bf<30:continue
    POOL.append([PN[g] if g<len(PN) else str(g),int(g),cat,1 if re.search('icket',sty.get('role','') or '') else 0,0 if (sty.get('cn') or 'India')=='India' else 1,{**info26(g),'w':wlist(g),'vn':XQ['vnow'].get(str(pids[g]))}])
print('pool',len(POOL),POOL[:2])

res={'pool':POOL,'xq':{'S':[round(x,2) for x in XQ['S']],'F':[round(x,2) for x in XQ['F']]},'squads':squads,'means':{k:round(v,3) for k,v in means.items()},'t':{}}
for k,hv in HOME.items():
    sim=[]
    for h in hv:
        for s,dd in VN[h]['sim']:
            if s not in hv and s not in sim and dd<=0.7 and VN[s]['n']>=15:sim.append(s)
    sim=sim[:4]
    if k=='PBKS':sim=[s for s in sim if s not in hv][:4]
    def agg(vs):
        x=d[d.venue.map(lambda q:any(q==v or q.startswith(v+',') for v in vs))]
        b=x.groupby('gb').agg(bb=('face','sum'),br=('rb','sum'),bo=('bout','sum'))
        w=x.groupby('gw').agg(wb=('legal','sum'),wc=('conc','sum'),ww=('bwk','sum'))
        j=b.join(w,how='outer').fillna(0)
        j=j[(j.bb>=12)|(j.wb>=12)]
        la=[round(float(x.rb.sum()/max(x.face.sum(),1)*100),1),round(float(x.conc.sum()/max(x.legal.sum(),1)*6),2),round(float(x.bwk.sum()/max(x.legal.sum(),1)*100),2)]
        return {'la':la,'r':[[int(i)]+[int(v) for v in r] for i,r in zip(j.index,j[['bb','br','bo','wb','wc','ww']].values)]}
    h3=g3(hv);res['t'][k]={'home':(lambda a,b:({**a,**b} if b else a))(pool(hv),h3),'home_all':pool(hv),'sim':sim,'h':agg(hv),'s':agg(sim)}
    print(k,res['t'][k]['home']['n'],sim,len(res['t'][k]['h']['r']),len(res['t'][k]['s']['r']),res['t'][k]['h']['la'],res['t'][k]['s']['la'])
raw=enc({'ap':res});open('/mnt/user-data/outputs/prof/m/ap_b64.txt','w').write(raw);print(len(raw)//1024,'KB')
