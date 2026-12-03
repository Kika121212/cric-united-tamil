import sys
src=open('/mnt/user-data/outputs/prof/profile.py').read();exec(src[:src.index("# global tables")])
import json,gzip,base64,collections
exec(src[src.index("# global tables"):src.index("R={}")])
exec(src[src.index("R={}"):src.index("# phase cubes")])
def enc(o):return base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':'),allow_nan=False).encode(),9)).decode()
Y=lambda ymdv:ymdv//10000
P_rev={pname[i]:i for i in range(len(pname))}
agg=collections.defaultdict(lambda:[set(),set()]+[0]*30)
# idx: 0 mids,1 winmids, 2 inn,3 no,4 runs,5 balls,6 f,7 s,8 dots,9 hs2,10 n50,11 n100,12 duck,13 sw,14 binn,15 bballs,16 bruns,17 bw,18 bdots,19 bmaid,20 bbd,21 b3,22 b4,23 b5,24 bbest,25 bsw,26 ct,27 st,28 ro,29 pom,30 b30?,31 spare
for g,r in R.items():
    for x in r['b']:
        mid,ymdv,c,_,inn,runs,balls,f,s,dots,k,bg,fg,sw,pos,won,own,b50,b100=x;a=agg[(g,c,Y(ymdv))];a[0].add(mid)
        if won==1:a[1].add(mid)
        a[2]+=1;
        if k<0 or k in RET:a[3]+=1
        a[4]+=runs;a[5]+=balls;a[6]+=f;a[7]+=s;a[8]+=dots;a[9]=max(a[9],runs*2+(1 if k<0 else 0))
        if runs>=50:a[10]+=1
        if runs>=100:a[11]+=1
        if runs==0 and k>=0 and k not in RET:a[12]+=1
        a[13]+=sw
        if bg>=0 and k==KI['caught and bowled']:agg[(bg,c,Y(ymdv))][26]+=1
        if fg>=0:
            b=agg[(fg,c,Y(ymdv))]
            if k==KI['caught']:b[26]+=1
            elif k==KI['stumped']:b[27]+=1
            elif k==KI['run out']:b[28]+=1
    for x in r['w']:
        mid,ymdv,c,_,inn,balls,runs,wk,dots,maid,bd,sw,won,_o=x;a=agg[(g,c,Y(ymdv))];a[0].add(mid)
        if won==1:a[1].add(mid)
        a[14]+=1;a[15]+=balls;a[16]+=runs;a[17]+=wk;a[18]+=dots;a[19]+=maid;a[20]+=bd
        if wk>=3:a[21]+=1
        if wk>=4:a[22]+=1
        if wk>=5:a[23]+=1
        a[24]=max(a[24],wk*1000-runs+500);a[25]+=sw
print('player keys',len(agg),flush=True)
# player of the match
pm_=0
for mid,row in mi.pom.items():
    if not isinstance(row,list):continue
    for nme in row:
        p=[q for q in [nme]];g=None
        if nme in P_rev:g=P_rev[nme]
        if g is not None:agg[(g,cmp_[mid],Y(ymd[mid]))][29]+=1;pm_+=1
print('pom',pm_)
rows=[]
for (g,c,y),a in agg.items():
    rows.append([g,c,y,len(a[0]),len(a[1])]+[int(v) for v in a[2:30]])
print('player rows',len(rows),flush=True)
d['wk2']=((d.wkt==1)&(~d.wkind.isin(RET))).astype(int)
ig=d.groupby(['mid','inn']).agg(runs=('rt','sum'),wk=('wk2','sum'),balls=('legal','sum'),f=('four','sum'),s=('six','sum'),dots=('dotb','sum'),team=('team','first')).reset_index()
ta=collections.defaultdict(lambda:[0]*22)
for mid,x in ig.groupby('mid'):
    if len(x)==1:                                    # single-innings match: abandoned, counts as no result for both sides
        me=x.iloc[0];c=cmp_[mid];y=Y(ymd[mid]);tw=mi.toss_w[mid];nm1=tn(int(me.team));oth=[q for q in (mi.teams[mid] or []) if q!=nm1]
        for nmx,bat in ((nm1,True),(oth[0] if oth else None,False)):
            t=ti.get(nmx,-1)
            if t<0:continue
            a=ta[(t,c,y)];a[0]+=1;a[3]+=1
            if tw==nmx:a[8]+=1
            if bat:
                a[4]+=1;a[9]+=int(me.runs);a[10]+=int(me.balls);a[11]+=int(me.wk);a[15]+=int(me.f);a[16]+=int(me.s);a[17]+=int(me.dots);a[18]=max(a[18],int(me.runs))
                if me.wk>=10 and (a[19]==0 or me.runs<a[19]):a[19]=int(me.runs)
                if me.runs>=180:a[20]+=1
                if me.runs>=200:a[21]+=1
        continue
    if len(x)!=2:continue
    r1,r2=x.iloc[0],x.iloc[1];win=mi.winc[mid];tw=mi.toss_w[mid];c=cmp_[mid];y=Y(ymd[mid])
    for me,ot,first in((r1,r2,True),(r2,r1,False)):
        t=ti.get(tn(int(me.team)),-1)
        if t<0:continue
        a=ta[(t,c,y)];a[0]+=1
        if win==me.team:a[1]+=1
        elif win>=0:a[2]+=1
        else:a[3]+=1
        if first:
            a[4]+=1;a[5]+=int(win==me.team)
        else:
            a[6]+=1;a[7]+=int(win==me.team)
        if tw==tn(int(me.team)):a[8]+=1
        a[9]+=int(me.runs);a[10]+=int(me.balls);a[11]+=int(me.wk);a[12]+=int(ot.runs);a[13]+=int(ot.balls);a[14]+=int(ot.wk)
        a[15]+=int(me.f);a[16]+=int(me.s);a[17]+=int(me.dots);a[18]=max(a[18],int(me.runs))
        if me.wk>=10 and (a[19]==0 or me.runs<a[19]):a[19]=int(me.runs)
        if me.runs>=180:a[20]+=1
        if me.runs>=200:a[21]+=1
trow=[[t,c,y]+v for (t,c,y),v in ta.items()]
print('team rows',len(trow))
cols=['g','ci','yr','mat','won','inn','no','runs','balls','f4','s6','dots','hs2','n50','n100','duck','sw','binn','bballs','bruns','bw','bdots','bmaid','bbd','b3','b4','b5','bbest','bsw','ct','st','ro','pom']
open(OUT+'/ps_b64.txt','w').write(enc({'ps':{'cols':cols,'rows':rows}}))
open(OUT+'/ts_b64.txt','w').write(enc({'ts':{'cols':['t','ci','yr','mat','won','lost','nr','bfM','bfW','chM','chW','toss','rf','bf','wl','ra','ba','wt','f4','s6','dots','hi','lo','n180','n200'],'rows':trow}}))
print('sizes',os.path.getsize(OUT+'/ps_b64.txt'),os.path.getsize(OUT+'/ts_b64.txt'))
