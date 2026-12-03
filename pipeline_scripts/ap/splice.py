import sys,re
name=sys.argv[1];f='/mnt/user-data/outputs/pipeline/hub/'
a=open(f+'app.js').read();s=open(f+name+'.js').read()
i=a.index('/* ---- '+name)
m=re.compile(r'/\* ---- ui\d+|/\* -+ boot -+ \*/').search(a,i+10);j=m.start()
open(f+'app.js','w').write(a[:i]+s+'\n'+a[j:]);print('spliced',name,i,j)
