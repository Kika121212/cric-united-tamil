import pickle,glob,collections,json,gzip,base64
R=collections.defaultdict(lambda:dict(um=collections.defaultdict(lambda:[0,0,0,0,'9999','0000']),tv=collections.Counter(),rf=collections.Counter()))
for f in sorted(glob.glob('shards/s*.pkl')):
    B,Mt=pickle.load(open(f,'rb'))
    r1=collections.Counter()
    for b in B:
        if b[1]==1 and b[2]==0:r1[b[0]]+=b[10]
    for m in Mt:
        c=m['comp'];t=m['teams'] or []
        if not m.get('umpires') and not m.get('ref'):continue
        w=m.get('winner');tw=m.get('toss_w');td=m.get('toss_d');bat2=None
        if tw and td and len(t)==2:
            oth=[x for x in t if x!=tw]
            if oth:bat2=tw if td=='field' else oth[0]
        for u in m.get('umpires') or []:
            a=R[c]['um'][u];a[0]+=1
            if w and bat2:a[2]+=1;a[1]+=1 if w==bat2 else 0
            a[3]+=r1.get(m['mid'],0);a[4]=min(a[4],m['date']);a[5]=max(a[5],m['date'])
        for x in m.get('tv') or []:R[c]['tv'][x]+=1
        for x in m.get('ref') or []:R[c]['rf'][x]+=1
out={}
for c,v in R.items():
    um=sorted([[k,a[0],a[1],a[2],round(a[3]/a[0]),a[4][:4],a[5][:4]] for k,a in v['um'].items() if a[0]>=5],key=lambda r:-r[1])[:40]
    out[c]=dict(um=um,tv=v['tv'].most_common(10),rf=v['rf'].most_common(10),n=sum(a[0] for a in v['um'].values())//2)
raw=json.dumps({'offall':out},separators=(',',':'),allow_nan=False);b=base64.b64encode(gzip.compress(raw.encode(),9)).decode()
open('off_all_b64.txt','w').write(b);print(len(b)//1024,{c:(len(v['um']),len(v['tv'])) for c,v in out.items()})
