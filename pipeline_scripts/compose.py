import json,pickle,os,shutil
M=json.load(open('pipeline/hub/chunks.json'));W=json.load(open('wpipe/whub/chunks.json'))
CH=dict(M)
import gzip,base64,math
def clean(o):
    if isinstance(o,float) and (math.isnan(o) or math.isinf(o)):return None
    if isinstance(o,dict):return {k:clean(v) for k,v in o.items()}
    if isinstance(o,list):return [clean(v) for v in o]
    return o
def fix(m):
    if m.get('mt') is None:m['mt']=''
    if m.get('mg') is None:m['mg']=0
for k,v in M.items():
    if k.startswith('c_'):
        o=json.loads(gzip.decompress(base64.b64decode(v)).decode().replace('NaN','null'))
        for m in o['m']:
            if m.get('mt') is None:m['mt']=''
            if m.get('mg') is None:m['mg']=0
        CH[k]=base64.b64encode(gzip.compress(json.dumps(clean(o),separators=(',',':'),ensure_ascii=False,allow_nan=False).encode(),9)).decode()
for k,v in W.items():
    o=json.loads(gzip.decompress(base64.b64decode(v)))
    if k.startswith('c_'):
        for m in o['m']:
            for kk in('mt','mg'):
                x=m.get(kk)
                if isinstance(x,float) and math.isnan(x):m[kk]='' if kk=='mt' else 0
    o=clean(o);CH['w_'+k]=base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode(),9)).decode()
CH['w_ext']=open('wpipe/wext_b64.txt').read();CH['w_lab']=open('wpipe/wlab_b64.txt').read();CH['w_scout']=open('wpipe/wscout_b64.txt').read();CH['w_w2']=open('wpipe/ww2_b64.txt').read();CH['w_offall']=open('wpipe/woff_all_b64.txt').read()
CH['pmeta']=open('prof/m/meta_b64.txt').read();CH['w_pmeta']=open('prof/w/meta_b64.txt').read();CH['pres']=open('prof/m/pres_b64.txt').read();CH['w_pres']=open('prof/w/pres_b64.txt').read();CH['grid']=open('prof/m/grid_b64.txt').read();CH['w_grid']=open('prof/w/grid_b64.txt').read()
h=open('cricket-time-machine-t20-world.html').read();s=h.index('<script type="text/plain" id="ch-core">');head=h[:s]
if 'id="gen"' not in head:
    head=head.replace('</div></header>','</div><span class="seg" id="gen" style="margin-left:auto" role="group" aria-label="Competition set"><button data-k="m" aria-pressed="true">Men</button><button data-k="w" aria-pressed="false">Women</button></span></header>',1)
a=open('pipeline/hub/app.js').read()
tags=''.join(f'<script type="text/plain" id="ch-{k.replace(" ","_")}">{v}</script>\n' for k,v in CH.items())
out=head+tags+'<script>\n'+a+'\n</script>\n</body></html>'
open('cricket-time-machine-t20-world.html','w').write(out)
os.makedirs('/home/claude/pub',exist_ok=True);open('/home/claude/pub/index.html','w').write(out)
for d,src in (('sc','pipeline/sc_chunks.pkl'),('wsc','wpipe/wsc_chunks.pkl')):
    shutil.rmtree('/home/claude/pub/'+d,ignore_errors=True);os.makedirs('/home/claude/pub/'+d)
    for c,b in pickle.load(open(src,'rb')).items():open(f'/home/claude/pub/{d}/'+c.replace(' ','_')+'.txt','w').write(b)
for g,d in (('m','p'),('w','wp')):
    shutil.rmtree('/home/claude/pub/'+d,ignore_errors=True);os.makedirs('/home/claude/pub/'+d)
    for f in os.listdir('prof/'+g):
        if f[0].isdigit():shutil.copy(f'prof/{g}/{f}',f'/home/claude/pub/{d}/{f}')
os.makedirs('/home/claude/pub/ps',exist_ok=True)
for g in 'mw':
    shutil.copy(f'prof/{g}/ps_b64.txt',f'/home/claude/pub/ps/{g}.txt');shutil.copy(f'prof/{g}/ts_b64.txt',f'/home/claude/pub/ps/{g}t.txt');shutil.copy(f'prof/{g}/dna_b64.txt',f'/home/claude/pub/ps/{g}d.txt');shutil.copy(f'prof/{g}/mx_b64.txt',f'/home/claude/pub/ps/{g}x.txt');shutil.copy(f'prof/{g}/vn_b64.txt',f'/home/claude/pub/ps/{g}v.txt');shutil.copy(f'prof/{g}/st_b64.txt',f'/home/claude/pub/ps/{g}s.txt');shutil.copy(f'prof/{g}/mu_b64.txt',f'/home/claude/pub/ps/{g}u.txt');shutil.copy(f'prof/{g}/pq_b64.txt',f'/home/claude/pub/ps/{g}q.txt');shutil.copy(f'prof/{g}/rk_b64.txt',f'/home/claude/pub/ps/{g}r.txt');shutil.copy(f'prof/{g}/rc_b64.txt',f'/home/claude/pub/ps/{g}c.txt');shutil.copy(f'prof/{g}/pe_b64.txt',f'/home/claude/pub/ps/{g}e.txt');(g=='m' and shutil.copy('prof/m/ap_b64.txt','/home/claude/pub/ps/ma.txt'))
print(len(out)//1024,'KB',len(CH),'chunks')
for g,d in(('m','xi'),('w','wxi')):
    shutil.rmtree('/home/claude/pub/'+d,ignore_errors=True);shutil.copytree(f'prof/{g}/xi','/home/claude/pub/'+d)
