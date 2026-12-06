import json,gzip,base64,pickle,os,collections,sys
G=sys.argv[1];W='D:/Claude/rb/out/'+('pipeline' if G=='m' else 'wpipe');SRC='D:/Claude/cs_new'
mp=pickle.load(open(W+'/t20_maps.pkl','rb'));P=mp['players'];import pandas as pd
m=pd.read_pickle(W+'/t20_matches2.pkl');files=dict(zip(m.f,m.mid));new=set(json.load(open(W+'/new_ids.json')))
pm=json.loads(gzip.decompress(open('D:/Claude/handoff/site/ch/'+('pmeta' if G=='m' else 'w_pmeta')+'.bin','rb').read()))['pmeta']
gi={h:i for i,h in enumerate(P)}
import hashlib
def pid(reg,n):return reg.get(n) or hashlib.md5(n.encode()).hexdigest()[:8]
BW={'caught','bowled','lbw','stumped','caught and bowled','hit wicket'}
A=collections.defaultdict(lambda:[0,0,0,0,0]);inns=collections.defaultdict(set);focus=set()
for f,mid in files.items():
    d=json.load(open(os.path.join(SRC,f),encoding='utf-8'));reg=d['info'].get('registry',{}).get('people',{})
    k=0
    for inn in d['innings']:
        if inn.get('super_over'):continue
        k+=1
        if k>2:break
        for ov in inn.get('overs',[]):
            for dl in ov['deliveries']:
                b=gi.get(pid(reg,dl['batter']));bo=gi.get(pid(reg,dl['bowler']));ex=dl.get('extras') or {}
                A[b][0]+=dl['runs']['batter']
                if 'wides' not in ex:A[b][1]+=1
                inns[b].add((mid,k));inns[gi.get(pid(reg,dl['non_striker']))].add((mid,k))
                for w in dl.get('wickets',[]):
                    if w['kind'] in BW:A[bo][2]+=1
                if mid in new:focus|={b,bo}
bad=0;n=0
for g in sorted(x for x in focus if x is not None and x<len(pm['names'])):
    sh=json.loads(gzip.decompress(base64.b64decode(open(f'D:/Claude/handoff/site/{"p" if G=="m" else "wp"}/{g%pm["nsh"]}.txt').read())))
    r=sh.get(str(g),{});b=r.get('b',[]);w=r.get('w',[])
    got=[sum(x[5] for x in b),sum(x[6] for x in b),sum(x[7] for x in w),len(b)];exp=[A[g][0],A[g][1],A[g][2],len(inns[g])]
    ps=pm['psum'][g];n+=1
    if got!=exp or ps[0]!=len(b) or ps[1]!=got[0] or ps[3]!=got[2]:
        bad+=1
        if bad<=8:print('MISMATCH',g,pm['names'][g],'profile',got,'raw',exp,'psum',ps)
print(G,'players checked',n,'mismatches',bad)
