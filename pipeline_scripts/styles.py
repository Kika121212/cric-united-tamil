import pickle,pandas as pd,re,csv,gzip,base64,json,datetime
pl=pd.read_pickle('players.pkl');R=pickle.load(open('match.pkl','rb'))
GRP=['Right-arm pace','Left-arm pace','Offspin','Legspin','Left-arm orthodox','Left-arm wrist-spin']
def label(st,arm):
    if not isinstance(st,str) or st.strip().upper()=='NONE':return ''
    out=[]
    for part in [x.strip() for x in st.split(',')][:2]:
        t=part.lower().replace('-',' ');a='Left-arm' if t.startswith('left') else 'Right-arm' if t.startswith('right') else ('Left-arm' if arm=='left' else 'Right-arm' if arm=='right' else '')
        t=re.sub(r'^(right|left) arm ?','',t).strip()
        if 'orthodox' in t:k='orthodox'
        elif 'wrist' in t:k='wrist-spin'
        elif 'offbreak' in t:k='offbreak'
        elif 'googly' in t:k='legbreak googly'
        elif 'legbreak' in t:k='legbreak'
        elif 'fast medium' in t:k='fast-medium'
        elif 'medium fast' in t:k='medium-fast'
        elif 'slow medium' in t:k='slow-medium'
        elif t=='fast':k='fast'
        elif 'medium' in t:k='medium'
        elif t=='slow':k='slow'
        else:k=t or 'bowler'
        if k=='orthodox':out.append('Left-arm orthodox')
        elif k=='wrist-spin':out.append((a or 'Left-arm')+' wrist-spin')
        else:out.append((a+' '+k).strip())
    return ' / '.join(dict.fromkeys(out))
def group(lab,bt,arm):
    l=lab.split(' / ')[0].lower() if lab else ''
    if 'orthodox' in l:return 4
    if 'wrist' in l:return 5 if l.startswith('left') else 3
    if 'offbreak' in l:return 2
    if 'legbreak' in l:return 3
    if bt=='pace' or any(x in l for x in('fast','medium','slow-medium')):return 1 if (l.startswith('left') or arm=='left') else 0
    return -1
old={}
try:
    for r in csv.DictReader(open('/mnt/user-data/outputs/bowling_types.csv')):old[r['bowler']]=r['type']
except Exception:pass
def dy(x):return None if x!=x else (datetime.date(1970,1,1)+datetime.timedelta(days=int(x))).year
for g,B,PF in(('m','/mnt/user-data/outputs/pipeline/','t20_'),('w','/mnt/user-data/outputs/wpipe/','w20_')):
    mp=pickle.load(open(B+PF+'maps.pkl','rb'))['players'];nm=pickle.load(open(B+PF+'names.pkl','rb'))
    S={};cnt=dict(m=0,old=0,none=0)
    for p,i in R[g][0].items():
        hx=mp[p];name=nm.get(hx,hx);rec=dict(h='',bt='',arm='',lab='',g=-1,role='',br='',ao='',cn='',fn='',by=None,pos=None)
        if i is not None:
            r=pl.loc[i];cnt['m']+=1
            rec['h']={'left':'L','right':'R'}.get(r.batting_hand,'')
            bt=r.bowling_type if r.bowling_type in('fast','spin') else '';bt={'fast':'pace','spin':'spin'}.get(bt,'')
            arm=r.bowling_arm if r.bowling_arm in('left','right') else ''
            lab=label(r.bowling_style,arm);rec.update(bt=bt,arm=arm,lab=lab,g=group(lab,bt,arm))
            if not bt and lab:rec['bt']='spin' if rec['g'] in(2,3,4,5) else 'pace' if rec['g'] in(0,1) else ''
            rec.update(role=r.primary_role if isinstance(r.primary_role,str) else '',br=r.batting_role if isinstance(r.batting_role,str) else '',ao=r.allrounder_type if isinstance(r.allrounder_type,str) else '',cn=r.country if isinstance(r.country,str) and r.country!='unknown' else '',fn=r.full_name if isinstance(r.full_name,str) else '',by=dy(r.dob),dob=(None if r.dob!=r.dob else int((r.dob.date() if hasattr(r.dob,'date') else r.dob)-datetime.date(1970,1,1)).days) if r.dob==r.dob and not isinstance(r.dob,(int,float)) else (None if r.dob!=r.dob else int(r.dob)),pos=None if r.avg_batting_position!=r.avg_batting_position else round(float(r.avg_batting_position),1))
        elif g=='m' and name in old:rec['bt']=old[name];cnt['old']+=1
        else:cnt['none']+=1
        S[p]=rec
    pickle.dump(S,open(f'styles_{g}.pkl','wb'));print(g,cnt,'pace',sum(1 for v in S.values() if v['bt']=='pace'),'spin',sum(1 for v in S.values() if v['bt']=='spin'),'hand',sum(1 for v in S.values() if v['h']))
