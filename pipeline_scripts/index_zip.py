import zipfile,json,os,sys,time
Z='/mnt/user-data/uploads/all_json.zip'; OUT='/mnt/user-data/outputs/pipeline/index.jsonl'
z=zipfile.ZipFile(Z); names=[i.filename for i in z.infolist() if i.filename.endswith('.json')]
done=set()
if os.path.exists(OUT):
    for l in open(OUT): 
        try: done.add(json.loads(l)['f'])
        except: pass
t0=time.time(); n=0
with open(OUT,'a') as out:
    for f in names:
        if f in done: continue
        if time.time()-t0>250: break
        d=json.loads(z.read(f)); i=d['info']; ev=i.get('event',{}) or {}
        balls=0;wk=0;rev=0;rep=0;pp=0;ov_ok=True
        for inn in d['innings']:
            pp+=1 if inn.get('powerplays') else 0
            for o in inn.get('overs',[]):
                for dl in o.get('deliveries',[]):
                    balls+=1
                    if 'wickets' in dl: wk+=len(dl['wickets'])
                    if 'review' in dl: rev+=1
                    if 'replacements' in dl: rep+=1
        out.write(json.dumps(dict(f=f,mt=i.get('match_type'),g=i.get('gender'),tt=i.get('team_type'),ev=ev.get('name'),st=ev.get('stage'),mn=ev.get('match_number'),season=i.get('season'),d0=(i.get('dates') or [''])[0],teams=i.get('teams'),venue=i.get('venue'),city=i.get('city'),ovs=i.get('overs'),bpo=i.get('balls_per_over'),nin=len(d['innings']),balls=balls,wk=wk,rev=rev,repl=bool(i.get('replacements')) or rep>0,
          off=bool(i.get('officials')),pom=bool(i.get('player_of_match')),out=i.get('outcome'),toss=bool(i.get('toss')),reg=bool(i.get('registry')),miss=i.get('missing'),pp=pp,keys=sorted(i.keys())))+'\n'); n+=1
print('processed',n,'total done',len(done)+n,'of',len(names),round(time.time()-t0),'s')
