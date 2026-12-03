import zipfile,json,pandas as pd,collections,gzip,base64,pickle
idx=pd.read_json('/mnt/user-data/outputs/pipeline/index.jsonl',lines=True)
ip=idx[(idx.ev=='Indian Premier League')&(idx.g=='male')]
z=zipfile.ZipFile('/mnt/user-data/uploads/all_json.zip')
NM={};
def nid(n):
    if n is None:return -1
    if n not in NM:NM[n]=len(NM)
    return NM[n]
TN={}
def tid(n):
    if n not in TN:TN[n]=len(TN)
    return TN[n]
canon={'Delhi Daredevils':'Delhi Capitals','Kings XP Punjab':'Punjab Kings','Kings XI Punjab':'Punjab Kings','Royal Challengers Bangalore':'Royal Challengers Bengaluru','Rising Pune Supergiants':'Rising Pune Supergiant'}
C=lambda t:canon.get(t,t)
M={};subs=[];U=collections.defaultdict(lambda:[0,0,0,0,'9999','0000']);TV=collections.Counter();RF=collections.Counter()
for f in ip.f:
    d=json.loads(z.read(f));i=d['info'];mid=int(f.split('.')[0]);off=i.get('officials') or {};o=i.get('outcome') or {};tos=i.get('toss') or {}
    teams=[C(t) for t in i['teams']];w=C(o['winner']) if o.get('winner') else None
    bat2=None
    if tos.get('winner'):
        tw=C(tos['winner']);oth=[t for t in teams if t!=tw][0];bat2=tw if tos['decision']=='field' else oth
    # first innings runs
    r1=sum(dl['runs']['total'] for ov in d['innings'][0]['overs'] for dl in ov['deliveries']) if d['innings'] else 0
    date=i['dates'][0];st=(i.get('event') or {}).get('stage')
    ko=1 if st else 0
    for u in off.get('umpires') or []:
        a=U[u];a[0]+=1
        if w and bat2: a[1]+=1 if w==bat2 else 0;a[2]+=1
        a[3]+=r1
        a[4]=min(a[4],date);a[5]=max(a[5],date)
    for t in off.get('tv_umpires') or []:TV[t]+=1
    for t in off.get('match_referees') or []:RF[t]+=1
    ms=[]
    for k,inn in enumerate(d['innings']):
        if inn.get('super_over'):continue
        for ov in inn['overs']:
            for dl in ov['deliveries']:
                for x in (dl.get('replacements') or {}).get('match',[]):
                    ms.append([C(x['team']),x['in'],x['out'],k+1,ov['over']])
    rows=[]
    for tm,pin,pout,k,ov in ms:
        rb=rr=bb=bw=bc=0
        # in-player contributions
        for inn in d['innings']:
            for o2 in inn['overs']:
                for dl in o2['deliveries']:
                    if dl['batter']==pin:rb+=1;rr+=dl['runs']['batter']
                    if dl['bowler']==pin:
                        bb+=1;bc+=dl['runs']['total']-(dl['extras'].get('byes',0)+dl['extras'].get('legbyes',0) if 'extras' in dl else 0)
                        bw+=sum(1 for x in dl.get('wickets',[]) if x['kind'] not in('run out','retired hurt','retired out','obstructing the field'))
        rows.append([nid(pin),nid(pout),tid(tm),k,ov,rr,rb,bb,bc,bw,1 if w==tm else 0,int(date[:4])])
        subs.append([mid]+rows[-1])
    M[mid]=[[nid(x) for x in (off.get('umpires') or [])],nid((off.get('tv_umpires') or [None])[0]),nid((off.get('match_referees') or [None])[0]),rows]
um=sorted([[nid(k),v[0],v[1],v[2],round(v[3]/v[0]),v[4][:4],v[5][:4]] for k,v in U.items()],key=lambda r:-r[1])
tvl=[[nid(k),v] for k,v in TV.most_common()];rfl=[[nid(k),v] for k,v in RF.most_common()]
names=[None]*len(NM)
for k,v in NM.items():names[v]=k
tn=[None]*len(TN)
for k,v in TN.items():tn[v]=k
# impact-era matches with/without sub, win rates
seasons=collections.Counter(r[-1] for r in subs)
out=dict(names=names,teams=tn,um=um,tv=tvl,rf=rfl,subs=[r[1:] for r in subs],mid=[r[0] for r in subs],M={str(k):v for k,v in M.items() if v[0] or v[3]},n=len(M))
raw=json.dumps(out,separators=(',',':'),allow_nan=False)
pickle.dump(out,open('/mnt/user-data/outputs/pipeline/ipl_off_chunk.pkl','wb'))
b=base64.b64encode(gzip.compress(raw.encode(),9)).decode();open('/mnt/user-data/outputs/pipeline/ipl_off_b64.txt','w').write(b)
print(len(raw)//1024,len(b)//1024,len(subs),seasons,um[:5],tn)
