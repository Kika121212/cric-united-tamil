import json,gzip,base64,sys,collections
G=sys.argv[1];old_d='D:/Claude/handoff/site/'+('p' if G=='m' else 'wp');new_d='D:/Claude/rb/out/prof/'+G;N=48 if G=='m' else 16
def L(p):return json.loads(gzip.decompress(base64.b64decode(open(p).read())))
keys=collections.Counter();lost=collections.Counter();gained=collections.Counter();ex=[];nold=nnew=0;kdiff=collections.Counter()
for i in range(N):
    o=L(f'{old_d}/{i}.txt');n=L(f'{new_d}/{i}.txt');nold+=len(o);nnew+=len(n)
    for g,r in o.items():
        if g not in n:lost['player']+=1;continue
        q=n[g]
        for k in set(r)|set(q):
            if k not in q:kdiff['-'+k]+=1;continue
            if k not in r:kdiff['+'+k]+=1;continue
            if k in('b','w'):
                J={13,3,16} if k=='b' else {11,3,13};so={tuple(str(v) for j,v in enumerate(x) if j not in J) for x in r[k]};sn={tuple(str(v) for j,v in enumerate(x) if j not in J) for x in q[k]}
                l=len(so-sn)
                if l:lost[k]+=l;len(ex)<6 and ex.append((g,k,sorted(so-sn)[:2],[x for x in q[k] if str(x[0])==sorted(so-sn)[0][0]][:1]))
                gained[k]+=len(sn-so)
            elif r[k]!=q[k]:kdiff['chg '+k]+=1
print('players old',nold,'new',nnew);print('lost',dict(lost));print('gained',dict(gained));print('key diffs',dict(kdiff.most_common(30)))
for e in ex:print(e)
