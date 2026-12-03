import numpy as np,pandas as pd,pickle,collections
def evidence(B,PF):
    Z=np.load(B+PF+'compact.npz');mp=pickle.load(open(B+PF+'maps.pkl','rb'));TEAMS=mp['teams']
    m=pd.read_pickle(B+PF+'matches2.pkl').set_index('mid')
    d=pd.DataFrame({k:Z[k] for k in ['mid','inn','bat','bowl','team','ns']});d=d[d.inn.isin([1,2])]
    d['tn']=d.team.map(lambda t:TEAMS[t] if 0<=t<len(TEAMS) else '')
    tm=m.teams.to_dict();d['opp']=[ (next((x for x in (tm.get(mi) or []) if x!=t),'') ) for mi,t in zip(d.mid.values,d.tn.values)]
    E=collections.defaultdict(lambda:dict(teams=collections.Counter(),mids=set()))
    for col,tcol in(('bat','tn'),('bowl','opp'),('ns','tn')):
        x=d[[col,'mid',tcol]].drop_duplicates();x=x[x[col]>=0]
        for p,mi,t in zip(x[col].values,x.mid.values,x[tcol].values):
            e=E[int(p)];e['mids'].add(int(mi))
            if t:e['teams'][t]+=1
    dt=m.date.to_dict();comp=m.comp.to_dict()
    for p,e in E.items():
        ds=sorted(dt[i] for i in e['mids']);e['d0']=ds[0];e['d1']=ds[-1];e['n']=len(ds);e['comps']=collections.Counter(comp[i] for i in e['mids'])
    return dict(E)
if __name__=='__main__':
    out={}
    for g,B,PF in(('m','/mnt/user-data/outputs/pipeline/','t20_'),('w','/mnt/user-data/outputs/wpipe/','w20_')):out[g]=evidence(B,PF)
    pickle.dump(out,open('/mnt/user-data/outputs/players/evid.pkl','wb'));print({g:len(v) for g,v in out.items()})
