import pickle,re,json,gzip,base64,unicodedata,sys
from squads import SQ
st=pickle.load(open('/mnt/user-data/outputs/players/styles_m.pkl','rb'))
d=json.loads(gzip.decompress(base64.b64decode(open('/mnt/user-data/outputs/prof/m/pq_b64.txt').read().strip())))['pq']
names=d['names']
bl={}
for r in d['bat']:bl[r[0]]=bl.get(r[0],0)+sum(r[1+7*k] for k in range(5))
for r in d['bow']:bl[r[0]]=bl.get(r[0],0)+sum(r[1+7*k] for k in range(5))
def norm(s):return re.sub(r'[^a-z ]','',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower().replace('-',' ')).split()
idx={g:(norm(o.get('fn','') or ''),norm(names[g])) for g,o in st.items()}
def cands(n):
    t=norm(n);out=[]
    for g,(fn,sh) in idx.items():
        s=0
        if fn==t or sh==t:s=3
        elif fn and fn[-1]==t[-1] and len(t[0])>=3 and (fn[0].startswith(t[0]) or t[0].startswith(fn[0])):s=2
        elif fn and t[-1] in fn and t[0] in fn:s=2
        elif sh and sh[-1]==t[-1] and sh[0][:1]==t[0][:1] and len(sh[0])<=3:s=1
        if s:out.append((s,bl.get(g,0),g))
    out.sort(reverse=True);return out
if __name__=='__main__':
    for k,t in SQ.items():
        for c in('bat','ar','bowl'):
            for n in t[c]:
                r=cands(n)
                if not r:print('NONE',k,n,[(g,names[g],st[g]['fn'],bl.get(g,0)) for g in [g for g,(fn,sh) in idx.items() if norm(n)[-1] in fn][:6]])
                elif len(r)>1 and r[0][0]==r[1][0] and r[1][1]>0.3*r[0][1]+50:print('AMB',k,n,[(g,names[g],st[g]['fn'],b) for s,b,g in r[:4]])
