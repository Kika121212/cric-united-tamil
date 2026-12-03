// Local static server for site/ (no dependencies). Gzips text responses.
// Usage: node tools/serve.mjs [port]   (default 8765)
// Python's http.server on Windows drops the connection near the end of the 9 MB index.html; this does not.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const port = Number(process.argv[2] || process.env.PORT || 8765);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml',
};

http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(root, rel);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
    const type = types[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const gz = /gzip/.test(req.headers['accept-encoding'] || '') && /text|json|svg|xml/.test(type);
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache', ...(gz ? { 'content-encoding': 'gzip', vary: 'accept-encoding' } : { 'content-length': st.size }) });
    if (req.method === 'HEAD') { res.end(); return; }
    const s = fs.createReadStream(file);
    (gz ? s.pipe(zlib.createGzip({ level: 6 })) : s).pipe(res);
  });
}).listen(port, () => console.log(`Serving ${root} at http://localhost:${port}`));
