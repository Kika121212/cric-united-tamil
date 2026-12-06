# Copy rebuilt shards into the site (ps/, p/, wp/, xi/, wxi/ as base64 text; ch/*.bin as raw gzip)
import base64,os,shutil,sys,glob
O='D:/Claude/rb/out/';S='D:/Claude/handoff/site/'
def txt(src,dst):shutil.copyfile(src,dst)
def binf(src,dst):open(dst,'wb').write(base64.b64decode(open(src).read().strip()))
for G in 'mw':
    P=O+'prof/'+G+'/';D=O+('pipeline/' if G=='m' else 'wpipe/');w='w_' if G=='w' else ''
    for k,f in [('','ps'),('t','ts'),('d','dna'),('q','pq'),('r','rk'),('c','rc'),('e','pe'),('s','st'),('u','mu'),('v','vn')]:txt(P+f+'_b64.txt',S+f'ps/{G}{k}.txt')
    if G=='m':txt(P+'ap_b64.txt',S+'ps/ma.txt')
    pd_=S+('p' if G=='m' else 'wp');n=48 if G=='m' else 16
    for i in range(n):txt(P+f'{i}.txt',f'{pd_}/{i}.txt')
    xd=S+('xi' if G=='m' else 'wxi')
    for f in glob.glob(P+'xi/*.txt'):txt(f,xd+'/'+os.path.basename(f))
    for k,src in [('pmeta',P+'meta_b64.txt'),('pres',P+'pres_b64.txt'),('grid',P+'grid_b64.txt'),('scout',D+('scout_b64.txt' if G=='m' else 'wscout_b64.txt')),('lab',D+'lab_b64.txt'),('w2',D+'w2_b64.txt'),('ext',D+'ext_b64.txt'),('offall','D:/Claude/cs_work/'+('m' if G=='m' else 'w2')+'/off_all_b64.txt')]:
        binf(src,S+f'ch/{w}{k}.bin')
print('installed')
