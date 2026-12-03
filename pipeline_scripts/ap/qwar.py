import sys,os,pickle,json,gzip,base64,shutil,numpy as np,pandas as pd,collections
pre,dr,out=sys.argv[1],sys.argv[2],sys.argv[3]
os.chdir(dr)
Z=np.load(f'{pre}_compact.npz');maps=pickle.load(open(f'{pre}_maps.pkl','rb'));kinds=maps['kinds'];P=maps['players'];TN=maps['teams'];names=pickle.load(open(f'{pre}_names.pkl','rb'))
KI={k:kinds.index(k) for k in('caught','stumped','run out','caught and bowled') if k in kinds}
m=pd.read_pickle(f'{pre}_matches2.pkl')
FULL={'Afghanistan','Australia','Bangladesh','England','India','Ireland','New Zealand','Pakistan','South Africa','Sri Lanka','West Indies','Zimbabwe'}
m['tier']=[('T20I-Full' if all(t in FULL for t in (tm or [])) else 'T20I-Assoc') if c=='T20I' else c for c,tm in zip(m.comp,m.teams)]
m=m.sort_values(['date','mid']).reset_index(drop=True)
# ---------------- 1. team toughness per (match, team) ----------------
TT={}   # (mid,team)->t in [-1,1]
GR={}   # (mid,team)->label
def rk2t(r):
    if r<=6:return 1.0-(r-1)*0.04
    if r<=12:return 0.5-(r-7)*0.06
    return -min(r-13,27)*0.036
elo=collections.defaultdict(lambda:1500.0);gp=collections.Counter()
it=m[m.comp=='T20I']
for r in it.itertuples():
    tm=list(r.teams)
    if len(tm)!=2:continue
    a,b=tm
    rf_=sorted([t for t in FULL if gp[t]>=5],key=lambda t:-elo[t]);ra_=sorted([t for t in gp if t not in FULL and gp[t]>=5],key=lambda t:-elo[t])
    for t in tm:
        if t in FULL:
            rk=rf_.index(t)+1 if t in rf_ else 12
            v=rk2t(rk);g_='A' if rk<=6 else 'B'
        else:
            ar=ra_.index(t)+1 if t in ra_ else 30
            v=0.15-min(ar-1,30)*0.034;g_='C' if ar<=12 else 'D'
        TT[(r.mid,t)]=v;GR[(r.mid,t)]=g_
    if r.winner in (a,b):
        ea=1/(1+10**((elo[b]-elo[a])/400));sa=1.0 if r.winner==a else 0.0
        k=24;elo[a]+=k*(sa-ea);elo[b]-=k*(sa-ea)
    gp[a]+=1;gp[b]+=1
lg=m[m.comp!='T20I']
PL={'Semi Final','Eliminator','Qualifier 1','Qualifier 2','Qualifier','Playoff','Knockout','Semi-final','3rd Place Play-Off','Elimination Final','Challenger','Qualifier 3'}
SEAS={}  # (comp,season,team)->S
for (c,s),g in lg.groupby(['comp','season']):
    w=collections.Counter();n=collections.Counter()
    for r in g.itertuples():
        for t in r.teams:n[t]+=1
        if r.winner in r.teams:w[r.winner]+=1
    fin=g[g.stage=='Final']
    if len(fin)==0 and len(g)>=12:fin=g.iloc[[-1]]
    champ=run=None
    if len(fin):
        f=fin.iloc[-1]
        if f.winner in f.teams:champ=f.winner;run=[t for t in f.teams if t!=f.winner][0]
    po=set()
    for r in g[g.stage.isin(PL)].itertuples():po|=set(r.teams)
    wp={t:w[t]/n[t] for t in n if n[t]>=5}
    top=[t for t in sorted(wp,key=lambda t:-wp[t])][:4]
    for t in n:
        if t==champ:S=1.0
        elif t==run:S=.8
        elif t in po or t in top:S=.5
        else:S=float(np.clip((wp.get(t,.4)-.5)*2,-.8,.3))
        SEAS[(c,s,t)]=S
first={}
for r in lg.itertuples():first.setdefault((r.comp,r.season),r.date)
tl={}
for c in lg.comp.unique():
    ss=sorted({s for (cc,s) in first if cc==c},key=lambda s:first[(c,s)])
    for i,s in enumerate(ss):
        tms=[t for (cc,s2,t) in SEAS if cc==c and s2==s]
        for t in tms:
            prev=[SEAS[(c,ss[j],t)] for j in range(max(0,i-3),i) if (c,ss[j],t) in SEAS]
            cur=SEAS[(c,s,t)];tl[(c,s,t)]=.6*cur+.4*(np.mean(prev) if prev else cur)
for c in lg.comp.unique():
    ks=[k for k in tl if k[0]==c];mu=np.mean([tl[k] for k in ks])
    for k in ks:tl[k]=float(np.clip(tl[k]-mu,-1,1))
for r in lg.itertuples():
    for t in r.teams:
        v=tl.get((r.comp,r.season,t),0.0);TT[(r.mid,t)]=v;GR[(r.mid,t)]='A' if v>=.55 else 'B' if v>=.2 else 'C' if v>=-.2 else 'D'
print('team toughness assigned',len(TT))
# ---------------- 2. ball table ----------------
W=pickle.load(open(f'{pre}_swings.pkl','rb'))
mid=Z['mid'];u,st,ct=np.unique(mid,return_index=True,return_counts=True);pos={int(a):(int(b),int(c)) for a,b,c in zip(u,st,ct)}
W=W.reset_index(drop=True);parts=[]
for m_,n in W.groupby('mid',sort=False).size().items():
    s,c=pos[int(m_)];assert c==n;parts.append(np.arange(s,s+n))
idx=np.concatenate(parts)
assert (Z['bat'][idx]==W.bat.values).all() and (Z['bowl'][idx]==W.bowl.values).all()
for k in('wkt','wkind','fld','pout','ns','over','team'):W[k]=Z[k][idx]
mi=m.set_index('mid')
W['year']=W.mid.map(mi.year);W['comp']=W.mid.map(mi.tier);W['stage']=W.mid.map(mi.stage)
teams2=mi.teams.to_dict()
bt=np.array([TN[t] for t in W.team.values],dtype=object)
bw=np.empty(len(W),dtype=object)
for mm,g in W.groupby('mid',sort=False).groups.items():
    tm=teams2[mm];
    for t in set(bt[g]):pass
mids=W.mid.values
tmp=pd.DataFrame({'mid':mids,'bt':bt});tmp['o']=[ (lambda tm,b:(tm[1] if tm[0]==b else tm[0]) if len(tm)==2 else '')(teams2[a],b) for a,b in zip(tmp.mid,tmp.bt)]
W['btn']=tmp.bt.values;W['bwn']=tmp.o.values
W['tb']=[TT.get((a,b),0.0) for a,b in zip(W.mid,W.btn)];W['tw']=[TT.get((a,b),0.0) for a,b in zip(W.mid,W.bwn)]
# stage weight
last=set();
for (c,s),g in lg.groupby(['comp','season']):
    if (g.stage=='Final').sum()==0 and len(g)>=12:last.add(int(g.iloc[-1].mid))
def stw(mid_,s):
    if s=='Final' or mid_ in last:return 1.5
    if s in PL or (isinstance(s,str) and ('Semi' in s or 'Qualif' in s or 'Elimin' in s)):return 1.25
    if s=='Quarter Final':return 1.15
    return 1.0
smap={int(a):stw(int(a),s) for a,s in zip(mi.index,mi.stage)};W['stg']=[smap.get(int(a),1.0) if a not in last else 1.5 for a in W.mid]
SH={KI.get('caught'):.20,KI.get('stumped'):.35,KI.get('run out'):.60}
isf=((W.wkt==1)&(W.fld>=0)&W.wkind.isin(list(SH.keys()))).values
W['wk']=W.wkind
sh=W.wk.map(SH).where(isf,0.0).fillna(0.0).values
fc=np.where(isf,-W.sw.values*sh,0.0);swb=-W.sw.values-fc
W['fc']=fc;W['swb']=swb
mid_=((W.over>=6)&(W.over<=14)).values
# ---------------- 3. first-pass player toughness ----------------
def repl_rate(p,comp,val,b):
    d=pd.DataFrame({'p':p,'c':comp,'v':val,'b':b});tot=d.groupby(['p','c']).b.transform('sum');s=d[tot<150];
    r=(s.groupby('c').v.sum()/s.groupby('c').b.sum()).to_dict();return r
def ztable(p,comp,val,b,minb=300):
    r=repl_rate(p,comp,val,b);d=pd.DataFrame({'p':p,'c':comp,'v':val,'b':b});d['v']=d.v-d.c.map(r)*d.b
    g=d.groupby('p').agg(v=('v','sum'),b=('b','sum'));rate=g.v/(g.b+400)
    sd=float(rate[g.b>=minb].std());return (rate/sd).clip(-2,2),g.b
lgb=W.lg.values
zb,_=ztable(W.bat.values,W.comp.values,W.sw.values,lgb);zw,_=ztable(W.bowl.values,W.comp.values,W.swb.values,lgb)
# phase specialists: powerplay, new ball (overs 1-2), middle, death -- for bowlers and batters
OV_=W.over.values
PH={'pp':(OV_<=5,.30,250),'nb':(OV_<=1,.20,120),'mid':((OV_>=6)&(OV_<=14),.35,250),'dth':(OV_>=15,.25,180)}
def spec(p,val,b,mask,share,minb):
    d=pd.DataFrame({'p':p,'v':val,'b':b,'m':mask});a=d.groupby('p').b.sum();mm=d[d.m].groupby('p').agg(v=('v','sum'),b=('b','sum'))
    mm=mm[(mm.b>=minb)&(mm.b/a.reindex(mm.index)>=share)];r=mm.v/mm.b;z=(r-r.mean())/r.std();return ((z-.3).clip(0,2.2)/2.2)
CB=np.zeros(len(W));CP=np.zeros(len(W))
for k,(mask,sharev,minb) in PH.items():
    sb=spec(W.bowl.values,W.swb.values,lgb,mask,sharev,minb);sp=spec(W.bat.values,W.sw.values,lgb,mask,sharev,minb)
    print(k,'bowler specialists',int((sb>0).sum()),'batter specialists',int((sp>0).sum()))
    CB=np.maximum(CB,np.where(mask,W.bowl.map(sb).fillna(0).values,0));CP=np.maximum(CP,np.where(mask,W.bat.map(sp).fillna(0).values,0))
ZB=W.bat.map(zb).fillna(0).values;ZW=W.bowl.map(zw).fillna(0).values
ft=lambda t:1+.30*t;fp=lambda z:1+.12*z;fm=lambda c:1+.25*c
# batter side
Gb=ft(W.tw.values)*fp(ZW)*fm(CB);Lb=(2-ft(W.tw.values))*(2-fp(ZW))*(2-fm(CB))
mb=np.clip(W.stg.values*np.where(W.sw.values>0,Gb,Lb),.4,2.8)
# bowler side
Gw=ft(W.tb.values)*fp(ZB)*fm(CP);Lw=(2-ft(W.tb.values))*(2-fp(ZB))*(2-fm(CP))
mw=np.clip(W.stg.values*np.where(W.swb.values>0,Gw,Lw),.4,2.8)
mf=np.clip(W.stg.values*ft(W.tb.values)*fp(ZB),.4,2.8)
def norm(raw,mult,comp):
    a=pd.DataFrame({'c':comp,'r':np.abs(raw),'q':np.abs(raw*mult)}).groupby('c').sum();s=(a.r/a.q).to_dict();return raw*mult*pd.Series(comp).map(s).values
W['sw_q']=norm(W.sw.values,mb,W.comp.values);W['swb_q']=norm(W.swb.values,mw,W.comp.values);W['fc_q']=norm(W.fc.values,np.where(isf,mf,1.0),W.comp.values)
print('mean multiplier bat gain',float(Gb.mean()),'bowl gain',float(Gw.mean()))
# ---------------- 4. WAR tables ----------------
def tables(cs,cb_,cf):
    bat=W.assign(w=W[cs]).groupby(['bat','comp','year']).agg(w=('w','sum'),b=('lg','sum'),n=('mid','nunique')).reset_index().rename(columns={'bat':'p'})
    bow=W.assign(w=W[cb_]).groupby(['bowl','comp','year']).agg(w=('w','sum'),b=('lg','sum'),n=('mid','nunique')).reset_index().rename(columns={'bowl':'p'})
    def repl(df):
        tot=df.groupby(['p','comp']).b.sum().rename('tb');df=df.join(tot,on=['p','comp']);r={}
        for c,g in df.groupby('comp'):
            s=g[g.tb<150];r[c]=float(s.w.sum()/max(s.b.sum(),1))
        return r
    RB=repl(bat);RW=repl(bow);bat['war']=bat.w-bat.comp.map(RB)*bat.b;bow['war']=bow.w-bow.comp.map(RW)*bow.b
    f=W[isf].assign(w=W[cf][isf]).groupby(['fld','comp','year']).w.sum().reset_index().rename(columns={'fld':'p','w':'fc'})
    S=W[['mid','comp','year']].copy()
    ap=pd.concat([W[['mid','comp','year','bat']].rename(columns={'bat':'p'}),W[['mid','comp','year','bowl']].rename(columns={'bowl':'p'}),W[['mid','comp','year','ns']].rename(columns={'ns':'p'}),W[isf][['mid','comp','year','fld']].rename(columns={'fld':'p'})])
    ap['p']=ap.p.astype(int);mt=ap.groupby(['p','comp','year']).mid.nunique().rename('mt').reset_index()
    fd=mt.merge(f,on=['p','comp','year'],how='left').fillna({'fc':0});tot=fd.groupby(['p','comp']).mt.sum().rename('tm');fd=fd.join(tot,on=['p','comp'])
    stp=W[isf&(W.wk==KI['stumped']).values].groupby('fld').size();KP=set(int(i) for i in stp[stp>=5].index);fd['kp']=fd.p.isin(KP)
    def rate(g,lim):
        x=g[g.tm<lim];return float(x.fc.sum()/max(x.mt.sum(),1)) if x.mt.sum()>=150 else float(g.fc.sum()/max(g.mt.sum(),1))*0.85
    rf={};rk_={}
    for c,g in fd.groupby('comp'):rf[c]=rate(g[~g.kp],30);rk_[c]=rate(g[g.kp],40)
    fd['rr']=np.where(fd.kp,fd.comp.map(rk_),fd.comp.map(rf));fd['war']=fd.fc-fd.rr*fd.mt
    tables.rates=(RB,RW,rf,rk_)
    return bat,bow,fd,KP
bp,wp_,fp_,_=tables('sw','swb','fc');bq,wq,fq,KP=tables('sw_q','swb_q','fc_q');RATES=tables.rates
Y=2024
def agg(df,col,pf):
    return df.groupby('p').apply(lambda x:pd.Series({pf:x[col].sum(),pf+'r':x[col][x.year>=Y].sum()}),include_groups=False)
def J_(b,w,f):
    b1=agg(b,'war','bw');b1['bb']=b.groupby('p').b.sum();b1['bbr']=b[b.year>=Y].groupby('p').b.sum()
    w1=agg(w,'war','ww');w1['wb']=w.groupby('p').b.sum();w1['wbr']=w[w.year>=Y].groupby('p').b.sum()
    f1=agg(f,'war','fw');f1['fm']=f.groupby('p').mt.sum();f1['fmr']=f[f.year>=Y].groupby('p').mt.sum()
    return b1.join(w1,how='outer').join(f1,how='outer').fillna(0)
JQ=J_(bq,wq,fq);JP=J_(bp,wp_,fp_)
A=pd.concat([bq[['p','comp','war']],wq[['p','comp','war']],fq[['p','comp','war']]]);A['a']=A.war.abs();lgp=A.groupby(['p','comp']).a.sum().reset_index().sort_values(['p','a'],ascending=[True,False])
lab={p:', '.join(g.comp.head(2)) for p,g in lgp.groupby('p')}
JQ=JQ[(JQ.fm>=10)|(JQ.bb>=60)|(JQ.wb>=60)]
nm=[];rows=[]
for p,r in JQ.iterrows():
    q=JP.loc[p];nm.append(names.get(P[int(p)],P[int(p)]))
    rows.append([len(nm)-1,round(r.bw*100,1),round(r.ww*100,1),round(r.fw*100,1),round(r.bwr*100,1),round(r.wwr*100,1),round(r.fwr*100,1),int(r.bb),int(r.wb),int(r.fm),int(r.bbr),int(r.wbr),int(r.fmr),lab.get(p,''),1 if int(p) in KP else 0,
        round(q.bw*100,1),round(q.ww*100,1),round(q.fw*100,1),round(q.bwr*100,1),round(q.wwr*100,1),round(q.fwr*100,1)])
# team grade table for the explainer (latest grades)
tg={}
it_last=it.iloc[-1];ranked=sorted([t for t in FULL if gp[t]>=5],key=lambda t:-elo[t]);rass=sorted([t for t in gp if t not in FULL and gp[t]>=5],key=lambda t:-elo[t])
tg['T20I']=[[t,'A' if i<6 else 'B',round(elo[t])] for i,t in enumerate(ranked)]+[[t,'C' if i<12 else 'D',round(elo[t])] for i,t in enumerate(rass[:14])]
for c in lg.comp.unique():
    ss=sorted({s for (cc,s) in first if cc==c},key=lambda s:first[(c,s)])
    if not ss:continue
    s=ss[-1]
    v=sorted([(t,tl[(c,s,t)]) for (cc,s2,t) in tl if cc==c and s2==s],key=lambda x:-x[1])
    tg[c]=[[t,'A' if x>=.55 else 'B' if x>=.2 else 'C' if x>=-.2 else 'D',round(x,2),s] for t,x in v]
raw=json.dumps({'rk':{'names':nm,'rows':rows,'sh':[.2,.35,.6],'q':1,'tg':tg}},separators=(',',':'),allow_nan=False)
open(out,'w').write(base64.b64encode(gzip.compress(raw.encode(),9)).decode());print(len(nm),'players',len(raw)//1024,'KB')
# ---------------- 5. replace war pkl (batting+bowling, adjusted) + profile ratings ----------------
if not os.path.exists(f'{pre}_war_plain.pkl'):shutil.copy(f'{pre}_war.pkl',f'{pre}_war_plain.pkl')
old=pickle.load(open(f'{pre}_war_plain.pkl','rb'))
bq['role']='b';wq['role']='w';psq=pd.concat([bq,wq]).groupby(['p','comp','year']).agg(war=('war','sum'),n=('n','max'),b=('b','sum')).reset_index()
rec=psq[psq.year>=2024];tw={}
for c,g in rec.groupby('comp'):
    nmm=((m.tier==c)&(m.year>=2024)).sum();tw[c]=round(float(g.war.sum()/(2*nmm)*14),2) if nmm>=30 else None
pickle.dump(dict(ps=psq,tw=tw),open(f'{pre}_war.pkl','wb'))
# profile gauges: career quality-adjusted batting / bowling WAR (wins), ranks among >=300 balls
qr={}
for key,col,bc in(('bat','bw','bb'),('bow','ww','wb')):
    d=JQ[JQ[bc]>=300].sort_values(col,ascending=False);n=len(d)
    for i,(p,r) in enumerate(d.iterrows()):qr[(key,int(p))]=[round(float(r[col]),2),i+1,n,int(r[bc])]
pickle.dump(qr,open(f'{pre}_qrt.pkl','wb'))
x=pd.DataFrame(rows);x['n']=nm
for c,t in((1,'bat'),(2,'bowl'),(3,'field')):print(t,'adjusted top');print(x.sort_values(c,ascending=False).head(10)[['n',c,c+14]].to_string())
print(tg['T20I'][:14])
for c in('IPL','BBL'):print(c,tg.get(c))

RB,RW,RF,RK=RATES
cm=W.comp.values
bwar=W.sw_q.values-pd.Series(cm).map(RB).values*W.lg.values
wwar=W.swb_q.values-pd.Series(cm).map(RW).values*W.lg.values
pickle.dump(dict(mid=W.mid.values,bat=W.bat.values,bowl=W.bowl.values,ns=W.ns.values,fld=np.where(isf,W.fld.values,-1),bwar=bwar,wwar=wwar,fc=W.fc_q.values,comp=cm,lg=W.lg.values,KP=KP,RF=RF,RK=RK),open(f'{pre}_pbw.pkl','wb'),protocol=4)
print('pbw saved')
pickle.dump(JQ,open(f'{pre}_jq.pkl','wb'))
