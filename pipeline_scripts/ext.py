import pickle,json,gzip,base64,pandas as pd,numpy as np
names=pickle.load(open('t20_names.pkl','rb'));P=pickle.load(open('t20_maps.pkl','rb'))['players']
r=pickle.load(open('t20_ratings.pkl','rb'));y=pickle.load(open('t20_war.pkl','rb'));ps=y['ps'];tw=y['tw']
pm={}
def pi(p):
    p=int(p)
    if p not in pm:pm[p]=len(pm)
    return pm[p]
bat=[[pi(x[0])]+x[1:] for x in r['bat']['rows'][:400]];bow=[[pi(x[0])]+x[1:] for x in r['bowl']['rows'][:400]]
comps=sorted(ps.comp.unique());ci={c:i for i,c in enumerate(comps)}
g=ps.groupby(['p','comp']).apply(lambda x:pd.Series(dict(w=x.war.sum(),n=x.n.sum(),b=x.b.sum(),wr=x.war[x.year>=2024].sum(),nr=x.n[x.year>=2024].sum())),include_groups=False).reset_index()
g=g[(g.n>=8)|(g.nr>0)]
rows=[[pi(a.p),ci[a.comp],round(float(a.w)*100,2),int(a.n),int(a.b),round(float(a.wr)*100,2),int(a.nr)] for a in g.itertuples()]
nm=[None]*len(pm)
for p,i in pm.items():nm[i]=names.get(P[p],P[p])
ext=dict(names=nm,rate=dict(bat=bat,bow=bow,delta=dict(bat=r['bat']['delta'],bow=r['bowl']['delta']),rel=dict(bat=r['bat']['rel'],bow=r['bowl']['rel'])),war=dict(rows=rows,comps=comps,tw={k:float(v) for k,v in tw.items() if v is not None}))
raw=json.dumps(ext,separators=(',',':'),allow_nan=False);open('ext_b64.txt','w').write(base64.b64encode(gzip.compress(raw.encode(),9)).decode());print(len(raw)//1024,'KB',len(rows),comps)
