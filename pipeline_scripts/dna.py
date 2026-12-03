import sys
src=open('/mnt/user-data/outputs/prof/profile.py').read();exec(src[:src.index("# global tables")])
import json,gzip,base64,csv,math
exec(src[src.index("# global tables"):src.index("R={}")])
def enc(o):return base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':'),allow_nan=False).encode(),9)).decode()
d['bnd']=(d.four+d.six)
ONE=lambda v:round(float(v),1)
# ---- batters
pb=d.groupby(['bat','ph']).agg(b=('face','sum'),r=('rb','sum'),o=('bout','sum'),dt=('dotb','sum'),bd=('bnd','sum')).reset_index()
inn=d[d.face==1].drop_duplicates(['mid','inn','bat']).groupby('bat').size()
mu={ph:pb[pb.ph==ph].r.sum()/max(1,pb[pb.ph==ph].b.sum()) for ph in range(3)}
tb=pb.b.sum();mu_bd=pb.bd.sum()/tb;mu_dot=pb.dt.sum()/tb;mu_bpd=tb/max(1,pb.o.sum())
MINB=300 if G=='m' else 200
rows=[]
for p,x in pb.groupby('bat'):
    B=int(x.b.sum())
    if B<MINB:continue
    ph={int(r.ph):r for r in x.itertuples()}
    def sr(k):
        r=ph.get(k);b=int(r.b) if r else 0;rr=int(r.r) if r else 0;return (rr+40*mu[k])/(b+40)*100
    bd=(x.bd.sum()+60*mu_bd)/(B+60)*100;dot=(x.dt.sum()+60*mu_dot)/(B+60)*100
    o=int(x.o.sum());bpd=(B+8*mu_bpd)/(o+8)
    n=int(inn.get(p,1));no=max(0,n-o)/max(1,n)*100;dsh=(int(ph[2].b) if 2 in ph else 0)/B*100
    shp=[(int(ph[k].b) if k in ph else 0)/B for k in range(3)]
    rows.append(dict(p=p,B=B,sr=[sr(0),sr(1),sr(2)],bd=bd,dot=dot,bpd=bpd,no=no,dsh=dsh,shp=shp,n=n))
def pct(vals,inv=False):
    a=np.array(vals,float);order=a.argsort().argsort();pc=order/(max(1,len(a)-1))*100
    return 100-pc if inv else pc
def block(rows,axes):
    # axes: list of (vals, inv)
    return np.array([pct(v,i) for v,i in axes]).T
bat_axes=[([r['sr'][0] for r in rows],False),([r['sr'][1] for r in rows],False),([r['sr'][2] for r in rows],False),([r['bd'] for r in rows],False),([r['dot'] for r in rows],True),([r['bpd'] for r in rows],False)]
Pm=block(rows,bat_axes)
fin=(pct([r['no'] for r in rows])+pct([r['dsh'] for r in rows]))/2
fin=pct(fin)
Pm=np.hstack([Pm,fin[:,None]])
def pca(M):
    C=M-M.mean(0);u,s,vt=np.linalg.svd(C,full_matrices=False);xy=C@vt[:2].T;
    for i in range(2):
        lo,hi=np.percentile(xy[:,i],[0.5,99.5]);xy[:,i]=np.clip((xy[:,i]-lo)/(hi-lo),0,1)
    return (xy*1000).round().astype(int)
XY=pca(Pm)
BA=['Powerplay Blaster','Steady Opener','Death Finisher','Late-order Hitter','Anchor','Middle-overs Accelerator','Power Hitter','Rotator','Balanced Batter']
def bat_arch(r,P):
    pp,mid,dth,bnd,dot,dur,fn=P;s=r['shp']
    if s[0]>=.4:return 0 if (pp>=60 or bnd>=70) else 1
    if s[2]>=.28:return 2 if dth>=55 else 3
    if dur>=65 and bnd<55:return 4
    if bnd>=85:return 6
    if mid>=65:return 5
    if dot>=70:return 7
    return 8
out_b=[]
for r,P,xy in zip(rows,Pm,XY):
    a=bat_arch(r,P)
    out_b.append([pname[gid[r['p']]],r['B'],[int(round(v)) for v in P],[ONE(r['sr'][0]),ONE(r['sr'][1]),ONE(r['sr'][2]),ONE(r['bd']),ONE(r['dot']),ONE(r['bpd']),ONE(r['no']),ONE(r['dsh'])],int(xy[0]),int(xy[1]),a,[int(round(v*100)) for v in r['shp']]])
# ---- bowlers
pw=d.groupby(['bowl','ph']).agg(b=('legal','sum'),r=('conc','sum'),w=('bwk','sum'),dt=('dotw','sum'),bd=('bnd','sum')).reset_index()
tb=pw.b.sum();mu_e={k:pw[pw.ph==k].r.sum()/max(1,pw[pw.ph==k].b.sum()) for k in range(3)};mu_dt=pw.dt.sum()/tb;mu_bd=pw.bd.sum()/tb;mu_w=pw.w.sum()/tb
MINW=240 if G=='m' else 150
brow=[]
for p,x in pw.groupby('bowl'):
    B=int(x.b.sum())
    if B<MINW:continue
    ph={int(r.ph):r for r in x.itertuples()}
    def ec(k):
        r=ph.get(k);b=int(r.b) if r else 0;rr=int(r.r) if r else 0;return (rr+30*mu_e[k])/(b+30)*6
    dot=(x.dt.sum()+60*mu_dt)/(B+60)*100;bd=(x.bd.sum()+60*mu_bd)/(B+60)*100
    bpw=(B+60)/(x.w.sum()+60*mu_w)
    shp=[(int(ph[k].b) if k in ph else 0)/B for k in range(3)]
    brow.append(dict(p=p,B=B,ec=[ec(0),ec(1),ec(2)],dot=dot,bd=bd,bpw=bpw,shp=shp))
Q=np.array([pct([r['ec'][0] for r in brow],True),pct([r['ec'][1] for r in brow],True),pct([r['ec'][2] for r in brow],True),pct([r['dot'] for r in brow]),pct([r['bpw'] for r in brow],True),pct([r['bd'] for r in brow],True),pct([r['shp'][2] for r in brow])]).T
XYb=pca(Q)
WA=['New-ball Wicket-taker','Powerplay Squeezer','Death Specialist','Death Workhorse','Middle-overs Wicket-taker','Middle-overs Squeezer','Stock Bowler']
def bowl_arch(r,P):
    pp,mid,dth,dot,wk,bd,use=P;s=r['shp']
    if s[0]>=.4:return 0 if wk>=60 else 1
    if s[2]>=.3:return 2 if dth>=55 else 3
    if wk>=65:return 4
    if (mid>=65 or dot>=70):return 5
    return 6
out_w=[]
for r,P,xy in zip(brow,Q,XYb):
    nm=pname[gid[r['p']]]
    out_w.append([nm,r['B'],[int(round(v)) for v in P],[ONE(r['ec'][0]),ONE(r['ec'][1]),ONE(r['ec'][2]),ONE(r['dot']),ONE(r['bpw']),ONE(r['bd']),ONE(r['shp'][2]*100)],int(xy[0]),int(xy[1]),bowl_arch(r,P),[int(round(v*100)) for v in r['shp']],STY.get(r['p'],{}).get('bt','')])
def dd(o):
    best={}
    for r in o:
        if r[0] not in best or r[1]>best[r[0]][1]:best[r[0]]=r
    return [r for r in o if best[r[0]] is r]
out_b=dd(out_b);out_w=dd(out_w)
res={'dna':{'bat':{'ax':['Powerplay SR','Middle-overs SR','Death SR','Boundary %','Rotation','Staying power','Finishing'],'rows':out_b,'arch':BA,'min':MINB},
 'bowl':{'ax':['Powerplay control','Middle control','Death control','Dot balls','Wicket threat','Boundary denial','Death use'],'rows':out_w,'arch':WA,'min':MINW}}}
os.makedirs('/mnt/user-data/outputs/prof/'+G,exist_ok=True)
open(f'/mnt/user-data/outputs/prof/{G}/dna_b64.txt','w').write(enc(res))
print('bat',len(out_b),'bowl',len(out_w),os.path.getsize(f'/mnt/user-data/outputs/prof/{G}/dna_b64.txt'))
import collections as C
print(C.Counter(BA[r[6]] for r in out_b));print(C.Counter(WA[r[6]] for r in out_w))
for nm in ['V Kohli','JC Buttler','AD Russell','JJ Bumrah','Rashid Khan','SP Narine','S Mandhana','Ellyse Perry']:
    for k,o,A in(('b',out_b,BA),('w',out_w,WA)):
        for r in o:
            if r[0]==nm:print(nm,k,r[1],r[2],A[r[6]])
