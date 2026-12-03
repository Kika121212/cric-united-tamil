import sys
src=open('/mnt/user-data/outputs/prof/profile.py').read();exec(src[:src.index("# global tables")])
import json,gzip,base64
pids=sorted(set(d.bat.unique())|set(d.bowl.unique())|set(d.ns.unique()));gid={p:i for i,p in enumerate(pids)};pname=[names.get(P[p],P[p]) for p in pids]
d['tight']=(d.wp>=.35)&(d.wp<=.65)&d.okw;d['dth']=d.over>=16;d['eit']=d.tight|d.dth
def enc(o):return base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':'),allow_nan=False).encode(),9)).decode()
def aggs(key,cols,mask):
    x=d[mask];return x.groupby(key).agg(**cols)
BC=dict(b=('face','sum'),r=('rb','sum'),o=('bout','sum'),dt=('dotb','sum'),bd=('bnd','sum'),sw=('sw','sum'))
WC=dict(b=('legal','sum'),r=('conc','sum'),w=('bwk','sum'),dt=('dotw','sum'),bd=('bnd','sum'),sw=('sw','sum'))
allb=d.groupby('bat').agg(b=('face','sum'),r=('rb','sum'),o=('bout','sum'));allw=d.groupby('bowl').agg(b=('legal','sum'),r=('conc','sum'),w=('bwk','sum'))
sets=[d.tight,d.dth,d.eit];SB=[aggs('bat',BC,s) for s in sets];SW=[aggs('bowl',WC,s) for s in sets]
bat=[];bow=[]
for p in SB[2].index:
    if SB[2].loc[p,'b']<60 or p not in allb.index:continue
    row=[gid[p],int(allb.loc[p,'b']),int(allb.loc[p,'r']),int(allb.loc[p,'o'])]
    for S in SB:
        if p in S.index:t=S.loc[p];row+=[int(t.b),int(t.r),int(t.o),int(t['dt']),int(t.bd),int(round(t.sw*1000))]
        else:row+=[0]*6
    bat.append(row)
for p in SW[2].index:
    if SW[2].loc[p,'b']<60 or p not in allw.index:continue
    row=[gid[p],int(allw.loc[p,'b']),int(allw.loc[p,'r']),int(allw.loc[p,'w'])]
    for S in SW:
        if p in S.index:t=S.loc[p];row+=[int(t.b),int(t.r),int(t.w),int(t['dt']),int(t.bd),int(round(-t.sw*1000))]
        else:row+=[0]*6
    bow.append(row)
print('pressure rows',len(bat),len(bow),flush=True)
open(OUT+'/pres_b64.txt','w').write(enc({'pres':{'names':pname,'bat':bat,'bow':bow}}))
# squads for matchup grid
mm=mi[['comp','date']].copy();d['comp']=d.mid.map(mm.comp);d['date']=d.mid.map(mm.date)
t1=d[d.inn==1].groupby('mid').team.first();t2=d[d.inn==2].groupby('mid').team.first()
d['wt']=np.where(d.inn==1,d.mid.map(t2),d.mid.map(t1));d=d[d.wt.notna()];d['wt']=d.wt.astype(int)
last=d.groupby('comp').date.max();cut={c:(pd.Timestamp(v)-pd.Timedelta(days=730)).strftime('%Y-%m-%d') for c,v in last.items()}
d=d[d.date>=d.comp.map(cut)]
nm={};NL=[]
def ni(p):
    n=pname[gid[p]]
    if n not in nm:nm[n]=len(NL);NL.append(n)
    return nm[n]
G2={}
bb=d.groupby(['comp','team','bat']).face.sum().reset_index();bb=bb[bb.face>=24]
for (c,t),x in bb.groupby(['comp','team']):
    x=x.sort_values('face',ascending=False).head(14);G2.setdefault(c,{}).setdefault(TEAMS[t],{})['b']=[[ni(int(r.bat)),int(r.face)] for r in x.itertuples()]
wb=d.groupby(['comp','wt','bowl']).legal.sum().reset_index();wb=wb[wb.legal>=12]
for (c,t),x in wb.groupby(['comp','wt']):
    x=x.sort_values('legal',ascending=False).head(10);G2.setdefault(c,{}).setdefault(TEAMS[t],{})['w']=[[ni(int(r.bowl)),int(r.legal)] for r in x.itertuples()]
open(OUT+'/grid_b64.txt','w').write(enc({'grid':{'names':NL,'t':G2}}))
print('grid comps',len(G2),'players',len(NL),'bytes',os.path.getsize(OUT+'/grid_b64.txt'),os.path.getsize(OUT+'/pres_b64.txt'))
