// Benchmarks for the profile "Strengths & weaknesses" tab. Runs the page's own swBat/swBowl (taken from src/app.js)
// over every profile shard and writes 41 quantiles per metric to site/ps/msw.txt and wsw.txt.
// Run after every profile rebuild or when a metric changes: node tools/profile/build_bench.mjs
import fs from 'fs';import zlib from 'zlib';
const app=fs.readFileSync('src/app.js','utf8'),code=app.slice(app.indexOf('/*SW-START'),app.indexOf('/*SW-END*/'));
const {swBat,swBowl}=new Function(code+';return{swBat,swBowl}')();
const rd=f=>JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(f,'utf8').trim(),'base64')));
for(const g of ['m','w']){
  const pm=JSON.parse(zlib.gunzipSync(fs.readFileSync(`site/ch/${g==='w'?'w_':''}pmeta.bin`))).pmeta,st=rd(`site/ps/${g}s.txt`).st,dir=g==='w'?'site/wp':'site/p';
  const grp=x=>{const r=st.r[x];return r&&r[3]!=null?r[3]:-1},ok=()=>true,nm=()=>'',V={bat:{},bowl:{}},n={bat:0,bowl:0};
  const put=(k,L)=>{n[k]++;for(const m of L)if(m.fx==null)(V[k][m.k]=V[k][m.k]||[]).push(m.v)};
  for(const f of fs.readdirSync(dir)){const S=rd(`${dir}/${f}`);for(const id in S){const R=S[id],a=swBat(R,ok,grp,pm.kinds,nm,false),b=swBowl(R,ok,grp,pm.kinds,nm,false);
    if(a.b>=500&&a.b/a.n>=12)put('bat',a.L);if(b.b>=600&&b.b/b.n>=12)put('bowl',b.L)}}
  const sw={n};for(const k of ['bat','bowl']){sw[k]={};for(const m in V[k]){const v=V[k][m].sort((x,y)=>x-y);if(v.length<20){console.log('too few',g,k,m,v.length);continue}sw[k][m]=Array.from({length:41},(_,i)=>+v[Math.round(i*(v.length-1)/40)].toFixed(3))}}
  fs.writeFileSync(`site/ps/${g}sw.txt`,zlib.gzipSync(JSON.stringify({sw}),{level:9}).toString('base64'));
  console.log(g,n,Object.entries(sw.bat).map(([k,q])=>k+':'+q[20]).join(' '),'|',Object.entries(sw.bowl).map(([k,q])=>k+':'+q[20]).join(' '))}
