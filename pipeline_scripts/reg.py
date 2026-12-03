import zipfile,json,collections,pickle
z=zipfile.ZipFile('/mnt/user-data/uploads/all_json.zip')
H=collections.defaultdict(collections.Counter)
for n in z.namelist():
    if not n.endswith('.json'):continue
    d=json.loads(z.read(n));i=d['info']
    if i.get('match_type') not in('T20','IT20'):continue
    for nm,h in (i.get('registry',{}).get('people',{}) or {}).items():H[h][nm]+=1
pickle.dump({k:dict(v) for k,v in H.items()},open('hex2names.pkl','wb'));print(len(H))
