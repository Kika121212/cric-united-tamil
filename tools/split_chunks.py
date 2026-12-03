"""Move inline data chunks out of site/index.html into site/ch/<name>.bin (raw gzip).
ld() in app.js uses the inline <script id="ch-..."> when present and fetches ch/<name>.bin otherwise.
Chunks listed in KEEP stay inline because the first screen needs them.
Re-run after adding a new inline chunk:  python tools/split_chunks.py"""
import base64, os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(root, 'site', 'index.html')
out = os.path.join(root, 'site', 'ch')
KEEP = {'core', 'w_core'}
os.makedirs(out, exist_ok=True)
with open(p, encoding='utf-8') as f:
    h = f.read()
pat = re.compile(r'<script type="text/plain" id="ch-([^"]+)">(.*?)</script>\n?', re.S)
moved = 0
def repl(m):
    global moved
    name, body = m.group(1), m.group(2).strip()
    if name in KEEP:
        return m.group(0)
    data = base64.b64decode(body)
    assert data[:2] == b'\x1f\x8b', name + ' is not gzip'
    with open(os.path.join(out, name + '.bin'), 'wb') as f:
        f.write(data)
    moved += 1
    return ''
h2 = pat.sub(repl, h)
with open(p, 'w', encoding='utf-8', newline='\n') as f:
    f.write(h2)
print(f'moved {moved} chunks; index.html {len(h.encode())//1024} KB -> {len(h2.encode())//1024} KB')
