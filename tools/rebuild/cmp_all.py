import json,gzip,base64,sys,os
G=sys.argv[1];O='D:/Claude/rb/out/';S='D:/Claude/handoff/site/'
D=O+('pipeline/' if G=='m' else 'wpipe/');P=O+'prof/'+G+'/';w='w_' if G=='w' else ''
pairs=[(S+f'ps/{G}.txt',P+'ps_b64.txt'),(S+f'ps/{G}t.txt',P+'ts_b64.txt'),(S+f'ps/{G}d.txt',P+'dna_b64.txt'),(S+f'ps/{G}q.txt',P+'pq_b64.txt'),(S+f'ps/{G}r.txt',P+'rk_b64.txt'),(S+f'ps/{G}c.txt',P+'rc_b64.txt'),(S+f'ps/{G}e.txt',P+'pe_b64.txt'),(S+f'ps/{G}s.txt',P+'st_b64.txt'),(S+f'ps/{G}u.txt',P+'mu_b64.txt'),(S+f'ps/{G}v.txt',P+'vn_b64.txt'),(S+f'ps/{G}x.txt',P+'mx_b64.txt'),
 (S+f'ch/{w}pmeta.bin',P+'meta_b64.txt'),(S+f'ch/{w}pres.bin',P+'pres_b64.txt'),(S+f'ch/{w}grid.bin',P+'grid_b64.txt'),(S+f'ch/{w}scout.bin',D+('scout_b64.txt' if G=='m' else 'wscout_b64.txt')),(S+f'ch/{w}lab.bin',D+'lab_b64.txt'),(S+f'ch/{w}w2.bin',D+'w2_b64.txt'),(S+f'ch/{w}ext.bin',D+'ext_b64.txt')]
def L(p):
    b=open(p,'rb').read()
    try:return json.loads(gzip.decompress(b))
    except Exception:return json.loads(gzip.decompress(base64.b64decode(b)))
def sh(v,d=0):
    if isinstance(v,dict):
        if d>=2:return 'D%d'%len(v)
        return {k:sh(x,d+1) for k,x in v.items()}
    if isinstance(v,list):return 'L%d'%len(v)
    return '.'
def flat(a,b,pre=''):
    out=[]
    if isinstance(a,dict) and isinstance(b,dict):
        for k in sorted(set(a)|set(b),key=str):
            if k not in b:out.append(pre+str(k)+': MISSING in new')
            elif k not in a:out.append(pre+str(k)+': NEW key')
            else:out+=flat(a[k],b[k],pre+str(k)+'.')
    elif a!=b:out.append(f'{pre} {a} -> {b}')
    return out
for o,n in pairs:
    if not os.path.exists(n):print('##',os.path.basename(o),'NO NEW FILE');continue
    A=sh(L(o));B=sh(L(n));f=flat(A,B)
    print('##',os.path.basename(o),'|',('same shape' if not f else '; '.join(f[:12])))
