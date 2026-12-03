import re,base64,gzip,json,os,sys
G=sys.argv[1];b64=open('/mnt/user-data/outputs/'+('pipeline/scout_b64.txt' if G=='m' else 'wpipe/wscout_b64.txt')).read()
X=json.loads(gzip.decompress(base64.b64decode(b64)))['scout'];nm=X['names'];M=X['MU'];nm=X['names']
used=sorted({p[0] for p in M['bat']}|{p[0] for p in M['bowl']}|{p[0] for p in M['pairs']}|{p[1] for p in M['pairs']});mp={o:i for i,o in enumerate(used)}
pairs=sorted(M['pairs'],key=lambda p:(mp[p[0]],mp[p[1]]))
o={'mu':{'names':[nm[i] for i in used],'bat':[[mp[p[0]]]+p[1:] for p in M['bat']],'bowl':[[mp[p[0]]]+p[1:] for p in M['bowl']],'B':[mp[p[0]] for p in pairs],'W':[mp[p[1]] for p in pairs],'N':[p[2] for p in pairs],'R':[p[3] for p in pairs],'O':[p[4] for p in pairs],'lg':M['lg']}}
enc=base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':')).encode(),9)).decode()
os.makedirs(f'/mnt/user-data/outputs/prof/{G}',exist_ok=True);open(f'/mnt/user-data/outputs/prof/{G}/mu_b64.txt','w').write(enc)
print(G,len(pairs),len(used),len(enc)//1024,'KB',M['bat'][0],M['bowl'][0],M['pairs'][0],M['lg'])
