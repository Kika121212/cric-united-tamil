"""Rebuild site/index.html from src/app.js (the app code is the last <script> block).
Usage: python build.py   then serve site/ with: cd site; python -m http.server 8765
Reads and writes UTF-8 with LF line endings, so it behaves the same on Windows, macOS and Linux."""
import os
root=os.path.dirname(os.path.abspath(__file__))
p=os.path.join(root,'site','index.html');a=os.path.join(root,'src','app.js')
def rd(f):
    with open(f,encoding='utf-8') as fh: return fh.read()  # universal newlines: CRLF -> LF
h=rd(p)
i=h.rindex('<script>\n');j=h.rindex('\n</script>\n</body></html>')
out=h[:i]+'<script>\n'+rd(a)+h[j:]
with open(p,'w',encoding='utf-8',newline='\n') as fh: fh.write(out)
print('built',len(out.encode('utf-8'))//1024,'KB')
