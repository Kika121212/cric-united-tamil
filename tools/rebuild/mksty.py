import json,gzip,base64,pickle
for G in 'mw':
    st=json.loads(gzip.decompress(base64.b64decode(open(f'D:/Claude/handoff/site/ps/{G}s.txt').read())))['st'];S=st['S'];out={}
    for g,r in enumerate(st['r']):
        h={1:'L',2:'R'}.get(r[0]);d={}
        if h:d['h']=h
        if r[1]:d['lab']=S[r[1]]
        if r[2]:d['bt']={1:'pace',2:'spin'}[r[2]]
        d['g']=r[3]
        for k,i in(('role',4),('br',5),('ao',6),('cn',7),('fn',10)):
            if r[i]:d[k]=S[r[i]]
        if r[8]:d['by']=r[8]
        if r[9]:d['pos']=r[9]/10
        if len(r)>11 and r[11]:d['dob']=r[11]
        out[g]=d
    pickle.dump(out,open(f'out/players/styles_{G}.pkl','wb'));print(G,len(out),sum(1 for v in out.values() if v.get('dob')),sum(1 for v in out.values() if v.get('bt')))
