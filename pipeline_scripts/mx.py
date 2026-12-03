import pickle,json,gzip,base64,sys,os,numpy as np,collections
G=sys.argv[1];PF='t20_' if G=='m' else 'w20_';BASE='/mnt/user-data/outputs/pipeline/' if G=='m' else '/mnt/user-data/outputs/wpipe/'
packs=pickle.load(open(BASE+PF+'packs_raw.pkl','rb'));mp=pickle.load(open(BASE+PF+'maps.pkl','rb'));names=pickle.load(open(BASE+PF+'names.pkl','rb'))
P=mp['players'];TM=mp['teams']
def enc(o):return base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':'),allow_nan=False).encode(),9)).decode()
def pn(i):
    k=P[i];return names.get(k,k)
B36='0123456789abcdefghijklmnopqrstuvwxyz'
def dec(p):
    return np.array([int(p[i:i+2],36)/1000 for i in range(0,len(p),2)])
comps=sorted(packs);venues={};vl=[]
def vid(v):
    v=v or '';
    if v not in venues:venues[v]=len(vl);vl.append(v)
    return venues[v]
SH=['Wire to wire','Comeback','Roller-coaster','Edge of the seat','Early knockout','Even contest']
rows=[]
def shape(q,w,t1,th,lc):
    o=q if w!=2 else 1-q
    n=len(o);minw=o[max(3,int(n*.1)):].min()
    win=np.abs(o[int(n*.65):int(n*.92)]-.5).max()
    if win<.3 and th>=40:return 3
    if minw<=.22 and o[-1]>.9:return 1
    if lc>=3:return 2
    dec_i=np.argmax(o>.85) if (o>.85).any() else n
    if (o[dec_i:]>.8).all() and dec_i<n*.5:return 4
    if minw>=.4:return 0
    return 5
for ci,c in enumerate(comps):
    for m in packs[c]:
        if not m.get('p'):continue
        q=dec(m['p'])
        if len(q)<8:continue
        idx=np.linspace(0,len(q)-1,24).round().astype(int);cv=''.join(B36[min(35,int(round(q[i]*35)))] for i in idx)
        w=1 if m['w']==m['t1'] else 2 if m['w']==m['t2'] else 0
        res=m['r'];mg=m['mg']
        if m['dl']:rt='DLS '+str(res)
        t=m['t']
        pom=m.get('pom') or '';star=pom;stat=''
        pf=m['pf'];best=None
        for inn in pf:
            for e in inn:
                nm=pn(e[0])
                if pom and nm==pom:
                    stat=f'{e[1]}' if False else ''
        # star stat: pom's batting or bowling line, else top performer
        cand=[]
        for k,inn in enumerate(pf):
            for e in inn[:2]:cand.append((e[1],'bat',pn(e[0]),f'{e[1]} ({e[2]})'))
            for e in inn[2:3]:cand.append((e[1]*14-e[2]*.05,'bowl',pn(e[0]),f'{e[1]}/{e[2]}'))
        st=''
        if pom:
            for x in cand:
                if x[2]==pom:st=x[3];break
        else:
            if cand:
                x=max(cand,key=lambda y:y[0]);star=x[2];st=x[3]
        lc=m['lc'];th=m['th']
        sp=shape(q,w,m['t1'],th,lc)
        y=int(m['d'].replace('-',''))
        rows.append([int(m['id']),ci,y,int(m['t1']),int(m['t2']),w,t[0],t[1],t[2],t[3],0 if res=='tie' else 1 if res=='no result' else 2 if res=='runs' else 3 if res=='wickets' else 4,(int(mg) if mg is not None and mg==mg else 0),int(m['dl']),int(th),int(lc),star,st,cv,sp,vid(m['v']),int(m['n1']),int(m['tb'])])
rows.sort(key=lambda r:(r[2],r[0]))
used=sorted({r[3] for r in rows}|{r[4] for r in rows});tmap={t:i for i,t in enumerate(used)}
for r in rows:r[3]=tmap[r[3]];r[4]=tmap[r[4]]
res={'mx':{'comps':comps,'teams':[TM[t] for t in used],'venues':vl,'shapes':SH,'rows':rows}}
os.makedirs('/mnt/user-data/outputs/prof/'+G,exist_ok=True)
open(f'/mnt/user-data/outputs/prof/{G}/mx_b64.txt','w').write(enc(res))
print(G,len(rows),os.path.getsize(f'/mnt/user-data/outputs/prof/{G}/mx_b64.txt'),collections.Counter(SH[r[18]] for r in rows))
