/* ---- ui23: Analysis tab: Scatter Lab, Match analysis, Era explorer, Team strength; one shared filter bar, PNG/CSV export, shareable links ---- */
const AN={mod:'scatter',y0:0,y1:0,team:'',venue:'',ph:'all',x:'avg',y:'sr',minb:0,all:0,q:'',mid:0,lgs:[],em:'rpo',rh:0,plg:null,cm:'bat',cp:[],ca:'',mm:'type',mc:'sr',mb:[],mw:[],vs:[]};
const AN_MODS=[['scatter','Scatter Lab','Any two stats, every player'],['match','Match analysis','Worm, Manhattan, phases, partnerships'],['era','Era explorer','How the game changed, season by season'],['elo','Team strength','Elo rating of every side over time'],['compare','Compare studio','Radar and career arcs for 2–4 players'],['mu','Matchup heatmap','Batters v bowlers and bowling types'],['venue','Venue analyser','Par scores, toss, pace v spin by ground'],['h2h','Head-to-head','Every team against every team']];
const AN_PAL=['#3B6FE0','#D64545','#2E9E6B','#8A5CD0','#E07A3B','#17A2B8'];
const AN_PH=[['all','All overs'],['pp','Powerplay'],['mid','Middle overs'],['dt','Death overs']];
const AN_CSV={},AN_PTS={},AN_EC=new Map();let anTok=0,anLgP=null,anRows=null,anRowsG='';
const anYr=m=>parseInt(m.d)||parseInt(m.s);
const anN=(v,d)=>v==null||!isFinite(v)?'–':(+v).toFixed(d||0);
function anReadHash(){const h=location.hash,qi=h.indexOf('?'),p=h.replace(/^#\/?/,'').split('?')[0].split('/').filter(Boolean);if(p[0]==='women'||p[0]==='men')p.shift();if(p[0]!=='analysis')return false;
 AN.mod=AN_MODS.some(m=>m[0]===p[1])?p[1]:'scatter';const q=new URLSearchParams(qi<0?'':h.slice(qi+1)),n=k=>q.has(k)?(parseInt(q.get(k))||0):0;
 AN.y0=n('y0');AN.y1=n('y1');AN.team=q.has('team')?q.get('team'):'';AN.venue=q.has('venue')?q.get('venue'):'';AN.ph=AN_PH.some(x=>x[0]===q.get('ph'))?q.get('ph'):'all';
 if(q.get('x'))AN.x=q.get('x');if(q.get('y'))AN.y=q.get('y');AN.minb=n('min');AN.all=n('all');AN.mid=n('m');AN.lgs=q.get('lgs')?q.get('lgs').split(','):[];if(q.get('em'))AN.em=q.get('em');AN.rh=n('rh');if(q.get('lg'))AN.plg=q.get('lg');const ns=k=>q.get(k)?q.get(k).split(',').map(Number).filter(x=>isFinite(x)):[];AN.cp=ns('cp');AN.mb=ns('mb');AN.mw=ns('mw');AN.vs=ns('vs');AN.cm=q.get('cm')==='bowl'?'bowl':'bat';AN.ca=q.get('ca')||'';AN.mm=q.get('mm')==='bowler'?'bowler':'type';AN.mc=q.get('mc')==='out'?'out':'sr';return true}
anReadHash();
function anQS(){const q=new URLSearchParams();q.set('lg',AN.plg||LG);if(AN.y0)q.set('y0',AN.y0);if(AN.y1)q.set('y1',AN.y1);const md=AN.mod;
 const U=AN_USE[md]||{};if(U.team&&AN.team!=='')q.set('team',AN.team);if(U.venue&&AN.venue!=='')q.set('venue',AN.venue);if(U.ph&&AN.ph!=='all')q.set('ph',AN.ph);
 if(md==='scatter'){q.set('x',AN.x);q.set('y',AN.y);if(AN.minb)q.set('min',AN.minb);if(AN.all)q.set('all',1);if(AN.rh)q.set('rh',AN.rh)}
 if(md==='compare'||md==='mu'){if(AN.all)q.set('all',1)}if(md==='compare'){q.set('cm',AN.cm);if(AN.cp.length)q.set('cp',AN.cp.join(','));if(AN.ca)q.set('ca',AN.ca)}if(md==='mu'){q.set('mm',AN.mm);q.set('mc',AN.mc);if(AN.mb.length)q.set('mb',AN.mb.join(','));if(AN.mw.length&&AN.mm==='bowler')q.set('mw',AN.mw.join(','))}if(md==='venue'&&AN.vs.length)q.set('vs',AN.vs.join(','));
 if(md==='match'&&AN.mid)q.set('m',AN.mid);if(md==='era'){q.set('em',AN.em);if(AN.lgs.length)q.set('lgs',AN.lgs.join(','))}
 return '/'+md+'?'+q.toString().replace(/%2C/g,',')}
function anSync(){if(view!=='analysis')return;const h='#/'+(GEN==='w'?'women/':'men/')+'analysis'+anQS();if(location.hash!==h)history.replaceState(null,'',h)}
addEventListener('popstate',()=>{if(view==='analysis'&&anReadHash())rAnalysis()});

/* ---------- drawing helpers ---------- */
function anTicks(a,b,n){n=n||5;if(!(b>a)){a-=1;b+=1}const s=(b-a)/n,p=Math.pow(10,Math.floor(Math.log10(s))),f=s/p,st=(f<1.5?1:f<3?2:f<7?5:10)*p,t=[];for(let v=Math.ceil(a/st-1e-9)*st;v<=b+st*1e-9;v+=st)t.push(+v.toFixed(10));return t}
function anFrame(o){const W=o.W||720,H=o.H||300,L=o.L||46,R=o.R||14,Tp=o.T||14,B=o.B||34,x0=o.x0,x1=o.x1===o.x0?o.x0+1:o.x1,y0=o.y0,y1=o.y1===o.y0?o.y0+1:o.y1;
 const X=v=>L+(v-x0)/(x1-x0)*(W-L-R),Y=v=>Tp+(1-(v-y0)/(y1-y0))*(H-Tp-B);let g='';
 const yt=o.yt||anTicks(y0,y1,o.yn||5),xt=o.xt||anTicks(x0,x1,o.xn||8);
 yt.filter(v=>v>=y0-1e-9&&v<=y1+1e-9).forEach(v=>{g+=`<line class="gr" x1="${L}" x2="${W-R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${L-6}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end">${o.yf?o.yf(v):v}</text>`});
 xt.filter(v=>v>=x0-1e-9&&v<=x1+1e-9).forEach(v=>{g+=`<text x="${X(v).toFixed(1)}" y="${H-B+16}" text-anchor="middle">${o.xf?o.xf(v):v}</text>`});
 g+=`<line class="axl" x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}"/>`;
 if(o.xl)g+=`<text class="axt" x="${W-R}" y="${H-4}" text-anchor="end">${esc(o.xl)}</text>`;if(o.yl)g+=`<text class="axt" x="${L}" y="${Tp-4>8?Tp-4:9}" text-anchor="start">${esc(o.yl)}</text>`;
 return {W,H,L,R,T:Tp,B,X,Y,g}}
const anSvg=(id,F,inner,lab)=>`<svg viewBox="0 0 ${F.W} ${F.H}" data-id="${id}" role="img" aria-label="${esc(lab||'')}" xmlns="http://www.w3.org/2000/svg">${F.g}${inner}<circle class="an-hot" r="7" cx="-99" cy="-99"/></svg>`;
function anCard(id,title,sub,svg,extra,name,rows){if(rows)AN_CSV[id]={name:name||id,rows};return `<div class="an-card" data-ch="${id}"><div class="an-ch"><div><h3>${title}</h3>${sub?`<p class="note">${sub}</p>`:''}</div><div class="an-ex">${svg?`<button type="button" data-anx="png" data-id="${id}" title="Download this chart as an image">PNG</button>`:''}${rows?`<button type="button" data-anx="csv" data-id="${id}" title="Download the numbers behind this chart">CSV</button>`:''}</div></div>${svg?`<div class="an-sv">${svg}</div>`:''}${extra||''}</div>`}
const anPt=(id,x,y,tip,go)=>{(AN_PTS[id]=AN_PTS[id]||[]).push({x,y,tip,go})};
function anLegend(items,attr){return `<div class="an-leg">${items.map(i=>`<button type="button" ${attr}="${esc(i.k)}" aria-pressed="${!!i.on}"${i.off?' class="off"':''}><i style="background:${i.c}"></i>${esc(i.n)}${i.s?` <small>${esc(i.s)}</small>`:''}</button>`).join('')}</div>`}

/* tooltip + click-through for every chart */
const anTip=document.createElement('div');anTip.id='an-tip';anTip.hidden=true;document.body.appendChild(anTip);
function anNear(sv,e){const id=sv.dataset.id,P=AN_PTS[id];if(!P||!P.length)return null;const ct=sv.getScreenCTM();if(!ct)return null;const pt=sv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(ct.inverse());let best=null,bd=1e9;for(const p of P){const d=(p.x-q.x)**2+(p.y-q.y)**2;if(d<bd){bd=d;best=p}}const lim=(sv.viewBox.baseVal.width/sv.getBoundingClientRect().width)*26;return bd<=lim*lim?best:null}
function anShow(sv,p,e){const hot=sv.querySelector('.an-hot');document.querySelectorAll('#analysis .an-hot').forEach(c=>c!==hot&&c.setAttribute('cx',-99));hot&&(hot.setAttribute('cx',p.x),hot.setAttribute('cy',p.y));sv.style.cursor=p.go?'pointer':'';
 anTip.innerHTML=p.tip+(p.go?'<em>'+(p.go[0]==='g'?'Tap to open the profile':p.go[0]==='v'?'Tap to add or remove from the comparison':'Tap to analyse this match')+'</em>':'');anTip.hidden=false;anTip._p=p;
 const r=anTip.getBoundingClientRect();let x=e.clientX+14,y=e.clientY+14;if(x+r.width>innerWidth-6)x=e.clientX-r.width-14;if(y+r.height>innerHeight-6)y=e.clientY-r.height-14;anTip.style.left=Math.max(4,x)+'px';anTip.style.top=Math.max(4,y)+'px'}
function anHide(){if(anTip.hidden)return;anTip.hidden=true;anTip._p=null;document.querySelectorAll('#analysis .an-hot').forEach(c=>c.setAttribute('cx',-99))}
document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const sv=e.target.closest&&e.target.closest('#analysis .an-sv svg');if(!sv){anHide();return}const p=anNear(sv,e);if(!p){anHide();sv.style.cursor='';return}anShow(sv,p,e)});
document.addEventListener('pointerdown',e=>{if(!(e.target.closest&&e.target.closest('#analysis .an-sv svg')))anHide()});
addEventListener('scroll',anHide,{passive:true});
document.addEventListener('click',e=>{const sv=e.target.closest&&e.target.closest('#analysis .an-sv svg');if(!sv)return;const p=anNear(sv,e);if(!p){anHide();return}if(anTip._p!==p||!p.go){anShow(sv,p,e);return}anHide();const [k,v]=p.go.split(':');
 if(k==='g')openProf(+v);else if(k==='m'){AN.mod='match';AN.mid=+v;AN.mseason='';rAnalysis();window.scrollTo(0,0)}else if(k==='v'){const i=AN.vs.indexOf(+v);if(i>=0)AN.vs.splice(i,1);else{AN.vs.push(+v);AN.vs=AN.vs.slice(-4)}if(AN.venue!==''&&+AN.venue===+v&&i>=0)AN.venue='';anRedraw()}});

/* export: PNG (SVG painted on a canvas with resolved theme colours) and CSV */
function anDl(name,blob){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
const anFile=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'chart';
function anCSV(id){const c=AN_CSV[id];if(!c)return;const q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};anDl(anFile(c.name)+'.csv',new Blob(['﻿'+c.rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))}
async function anPNG(id){const card=document.querySelector(`#analysis .an-card[data-ch="${id}"]`),sv=card&&card.querySelector('.an-sv svg');if(!sv)return;
 const cl=sv.cloneNode(true),src=[sv,...sv.querySelectorAll('*')],dst=[cl,...cl.querySelectorAll('*')],P=['fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','opacity','fill-opacity','stroke-opacity','font-family','font-size','font-weight','letter-spacing','text-anchor','dominant-baseline','paint-order'];
 src.forEach((el,i)=>{const cs=getComputedStyle(el);dst[i].setAttribute('style',P.map(p=>p+':'+cs.getPropertyValue(p)).join(';'))});cl.querySelectorAll('.an-hot').forEach(x=>x.remove());
 const vb=sv.viewBox.baseVal,W=vb.width,H=vb.height,S=2,top=46,bot=26;cl.setAttribute('width',W*S);cl.setAttribute('height',H*S);cl.setAttribute('xmlns','http://www.w3.org/2000/svg');
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(cl)],{type:'image/svg+xml;charset=utf-8'})),img=new Image();
 await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});const cv=document.createElement('canvas');cv.width=W*S;cv.height=(H+top+bot)*S;const x=cv.getContext('2d'),cs=getComputedStyle(card),rs=getComputedStyle(document.documentElement);
 x.fillStyle=cs.backgroundColor||'#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(img,0,top*S);URL.revokeObjectURL(url);
 const h3=card.querySelector('h3'),ink=rs.getPropertyValue('--ink').trim()||'#111',mute=rs.getPropertyValue('--mute').trim()||'#666',fb=rs.getPropertyValue('--fb').trim()||'sans-serif';
 x.fillStyle=ink;x.font=`700 ${19*S}px ${fb}`;x.fillText(h3?h3.textContent:'',14*S,28*S);x.fillStyle=mute;x.font=`${11*S}px ${fb}`;x.fillText((AN_CSV[id]&&AN_CSV[id].name||'')+'',14*S,42*S);
 x.textAlign='right';x.fillText('Cric United Tamil · data: Cricsheet (ODC-BY)',(W-10)*S,(H+top+bot-8)*S);
 cv.toBlob(b=>b&&anDl(anFile(h3?h3.textContent+' '+(AN_CSV[id]?AN_CSV[id].name:''):id)+'.png',b),'image/png')}

/* ---------- shell: module tabs + shared filter bar ---------- */
function anYears(){const s=new Set();(PK&&PK.m||[]).forEach(m=>s.add(anYr(m)));if(AN.mod==='scatter'&&AN.all&&anRows)anRows.yrs.forEach(y=>s.add(y));return [...s].filter(Boolean).sort((a,b)=>a-b)}
function anTeams(){const s=new Set();PK.m.forEach(m=>{const y=anYr(m);if(AN.y0&&y<AN.y0||AN.y1&&y>AN.y1)return;s.add(m.t1);s.add(m.t2)});if(AN.team!=='')s.add(+AN.team);return [...s].filter(t=>t>=0).sort((a,b)=>D.teams[a].localeCompare(D.teams[b]))}
function anVenues(){const c=new Map();PK.m.forEach(m=>{if(m.v>=0)c.set(m.v,(c.get(m.v)||0)+1)});return [...c.entries()].sort((a,b)=>b[1]-a[1]).map(e=>e[0])}
const AN_USE={scatter:{team:0,venue:0,ph:0},match:{team:1,venue:1,ph:1},era:{team:1,venue:1,ph:1},elo:{team:1,venue:0,ph:0},compare:{team:0,venue:0,ph:0},mu:{team:1,venue:0,ph:0},venue:{team:1,venue:1,ph:1},h2h:{team:1,venue:1,ph:0}};
const AN_FN=()=>({scatter:anScatter,match:anMatch,era:anEra,elo:anElo,compare:anCmp,mu:anMu,venue:anVen,h2h:anH2H});
function anFB(){const u=AN_USE[AN.mod],ys=anYears(),why='Not used by this view';
 const sel=(k,lab,opts,cur,on)=>`<label class="${on?'':'off'}"${on?'':` title="${why}"`}>${lab}<select data-anf="${k}"${on?'':' disabled'}>${opts.map(o=>`<option value="${esc(o[0])}"${String(o[0])===String(cur)?' selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`;
 const lgOpts=(AN_ALLOK[AN.mod]?[['*','All T20 (every competition)']]:[]).concat(D.comps.map(c=>[c.c,c.name||c.c]));
 return sel('lg','League',lgOpts,AN_ALLOK[AN.mod]&&AN.all?'*':LG,1)
  +sel('y0','From',[[0,'Earliest']].concat(ys.map(y=>[y,y])),AN.y0,1)+sel('y1','To',[[0,'Latest']].concat(ys.slice().reverse().map(y=>[y,y])),AN.y1,1)
  +sel('team','Team',[['','All teams']].concat(anTeams().map(t=>[t,D.teams[t]])),AN.team,u.team)
  +sel('venue','Venue',[['','All venues']].concat(anVenues().map(v=>[v,PK.venues[v]])),AN.venue,u.venue)
  +sel('ph','Phase',AN_PH,AN.ph,u.ph)
  +`<div class="an-acts"><button type="button" data-ana="link" title="Copy a link that opens this exact view">Copy link</button><button type="button" data-ana="reset">Reset</button></div>`}
async function rAnalysis(){const sec=$('#analysis'),body=sec&&sec.querySelector('.body');if(!body)return;const tk=++anTok;
 if(AN.plg){const p=AN.plg;AN.plg=null;if(p!==LG&&D.comps.some(c=>c.c===p)){LG=p;store.set('t20_lg_'+GEN,LG);anLgP=openLeague()}}
 {const lp=anLgP;if(lp){await lp;if(anLgP===lp)anLgP=null;if(tk!==anTok)return}}
 if(!PK)return;if(AN_ALLOK[AN.mod]&&AN.all&&!anRows)try{await anLoadRows()}catch(e){}
 for(const k in AN_PTS)delete AN_PTS[k];for(const k in AN_CSV)delete AN_CSV[k];
 const md=AN_MODS.find(m=>m[0]===AN.mod)||AN_MODS[0];
 body.innerHTML=`<div class="an-mods" role="tablist">${AN_MODS.map(m=>`<button type="button" role="tab" data-anm="${m[0]}" aria-selected="${m[0]===AN.mod}"><b>${m[1]}</b><small>${m[2]}</small></button>`).join('')}</div>
 <div class="an-fb">${anFB()}</div><div id="an-main"><p class="note">Loading ${esc(md[1])}…</p></div>`;
 const main=$('#an-main');try{await AN_FN()[AN.mod](main,tk)}catch(e){if(tk===anTok)main.innerHTML='<p class="note">Could not load this view: '+esc(e.message)+'</p>'}
 if(tk===anTok)anSync()}
async function anRedraw(){const main=$('#an-main');if(!main)return;const tk=++anTok,fq0=document.activeElement&&document.activeElement.id,fq=fq0&&/^an-/.test(fq0)?fq0:'';for(const k in AN_PTS)delete AN_PTS[k];try{await AN_FN()[AN.mod](main,tk)}catch(e){main.innerHTML='<p class="note">'+esc(e.message)+'</p>'}
 if(fq){const q=document.getElementById(fq);if(q){q.focus();const n=q.value.length;try{q.setSelectionRange(n,n)}catch(_){}}}anSync()}
document.addEventListener('click',async e=>{const t=e.target.closest('#analysis [data-anm],#analysis [data-ana],#analysis [data-anx],#analysis [data-anc]');if(!t)return;
 if(t.dataset.anm){if(AN.mod===t.dataset.anm)return;AN.mod=t.dataset.anm;rAnalysis();return}
 if(t.dataset.anx){t.dataset.anx==='png'?anPNG(t.dataset.id).catch(()=>{}):anCSV(t.dataset.id);return}
 if(t.dataset.ana==='link'){const u=location.href;try{await navigator.clipboard.writeText(u);t.textContent='Link copied'}catch(_){prompt('Copy this link',u)}setTimeout(()=>{t.textContent='Copy link'},1600);return}
 if(t.dataset.ana==='reset'){Object.assign(AN,{y0:0,y1:0,team:'',venue:'',ph:'all',x:'avg',y:'sr',minb:0,all:0,q:'',mid:0,lgs:[],em:'rpo',rh:0,cm:'bat',cp:[],ca:'',mm:'type',mc:'sr',mb:[],mw:[],vs:[]});rAnalysis();return}
 const [k,v]=t.dataset.anc.split(':');
 if(k==='rh'){AN.rh^=1<<+v;anRedraw()}else if(k==='team'){AN.team=AN.team===v?'':v;rAnalysis()}else if(k==='lgs'){const L=AN.lgs.length?AN.lgs:[LG],i=L.indexOf(v);AN.lgs=i>=0?L.filter(x=>x!==v):L.concat(v).slice(-6);if(!AN.lgs.length)AN.lgs=[LG];anRedraw()}
 else if(k==='cm'){AN.cm=v;AN.ca='';if(AN.cpAuto)AN.cp=[];anRedraw()}else if(k==='ca'||k==='mm'||k==='mc'){AN[k]=v;anRedraw()}
 else if(k==='cp'||k==='mb'||k==='mw'||k==='vs'){if(k==='cp')AN.cpAuto=0;const L=AN[k];if(!L.includes(+v))L.push(+v);if(k==='cp'||k==='vs')AN[k]=L.slice(-4);anRedraw()}
 else if(k==='cpx'||k==='mbx'||k==='mwx'||k==='vsx'){const kk=k.slice(0,2);if(kk==='cp')AN.cpAuto=0;AN[kk]=AN[kk].filter(x=>x!==+v);anRedraw()}
 else if(k==='em'){AN.em=v;anRedraw()}else if(k==='pre'){const [x,y]=v.split(',');AN.x=x;AN.y=y;anRedraw()}else if(k==='m'){AN.mid=+v;anRedraw()}});
document.addEventListener('change',async e=>{const t=e.target;if(!t.closest||!t.closest('#analysis'))return;
 if(t.dataset.anf){const k=t.dataset.anf,v=t.value;
  if(k==='lg'){if(v==='*'){AN.all=1}else{AN.all=0;if(v!==LG){if(AN.lgs.length)AN.lgs=[v].concat(AN.lgs.filter(x=>x!==v)).slice(0,6);LG=v;store.set('t20_lg_'+GEN,LG);AN.team='';AN.venue='';AN.mid=0;AN.vs=[];AN.y0=0;AN.y1=0;await openLeague()}}}
  else if(k==='y0'||k==='y1'){AN[k]=+v;if(AN.y0&&AN.y1&&AN.y0>AN.y1){if(k==='y0')AN.y1=AN.y0;else AN.y0=AN.y1}AN.mid=0}
  else{AN[k]=v;if(k!=='ph')AN.mid=0}
  rAnalysis();return}
 if(t.dataset.ans){const k=t.dataset.ans;AN[k]=k==='minb'||k==='mid'?+t.value:t.value;if(k==='mseason'){AN.mid=0}anRedraw()}});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='an-q'){AN.q=t.value;clearTimeout(anRows&&anRows.qt);anRows&&(anRows.qt=setTimeout(anRedraw,220))}});

/* ---------- Scatter Lab ---------- */
const SX=[
 ['runs','Runs','bat',a=>a.runs,0],['avg','Batting average','bat',a=>a.inn-a.no>0?a.runs/(a.inn-a.no):null,1],['sr','Strike rate','bat',a=>a.balls?a.runs/a.balls*100:null,1],['rpi','Runs per innings','bat',a=>a.inn?a.runs/a.inn:null,1],
 ['bpb','Balls per boundary','bat',a=>a.f4+a.s6?a.balls/(a.f4+a.s6):null,1,1],['bndp','Boundary ball %','bat',a=>a.balls?(a.f4+a.s6)/a.balls*100:null,1],['dotp','Dot ball % (batting)','bat',a=>a.balls?a.dots/a.balls*100:null,1,1],['s6r','Sixes per 100 balls','bat',a=>a.balls?a.s6/a.balls*100:null,1],['bsw','Win chance added, batting','bat',a=>a.sw/10,1],
 ['wk','Wickets','bowl',a=>a.bw,0],['econ','Economy','bowl',a=>a.bballs?a.bruns/a.bballs*6:null,2,1],['bavg','Bowling average','bowl',a=>a.bw?a.bruns/a.bw:null,1,1],['bsr','Bowling strike rate','bowl',a=>a.bw?a.bballs/a.bw:null,1,1],
 ['bdotp','Dot ball % (bowling)','bowl',a=>a.bballs?a.bdots/a.bballs*100:null,1],['bbpb','Balls per boundary conceded','bowl',a=>a.bbd?a.bballs/a.bbd:null,1],['wpi','Wickets per innings','bowl',a=>a.binn?a.bw/a.binn:null,2],['bwsw','Win chance added, bowling','bowl',a=>a.bsw/10,1],
 ['mat','Matches','all',a=>a.mat,0],['winp','Win %','all',a=>a.mat?a.won/a.mat*100:null,1],['pom','Player of the match awards','all',a=>a.pom,0],['tsw','Total win chance added','all',a=>(a.sw+a.bsw)/10,1]];
const SX_PRE=[['avg,sr','Average v strike rate'],['bsr,econ','Bowling strike rate v economy'],['dotp,bndp','Dot % v boundary % (batting)'],['bdotp,econ','Dot % v economy (bowling)'],['bsw,bwsw','Batting v bowling impact'],['rpi,s6r','Runs per innings v six hitting']];
const AN_ROLES=[['Batter','#3B6FE0'],['Wicketkeeper','#17A2B8'],['All-rounder','#8A5CD0'],['Pace bowler','#D64545'],['Spin bowler','#2E9E6B'],['Role not known','#9AA3B2']];
function anRole(g){const s=stOf(g);if(!s||!s.role)return 5;if(/keeper/i.test(s.role))return 1;if(s.role==='All-rounder')return 2;if(s.role==='Bowler')return s.type==='Spin'?4:3;return 0}
async function anLoadRows(){if(anRows&&anRowsG===GEN)return anRows;await ldPM();try{await ldST()}catch(e){}const P=(await ldPSF('')).ps,c=P.cols,ys=new Set();P.rows.forEach(r=>ys.add(r[2]));anRows={cols:c,rows:P.rows,yrs:[...ys]};anRowsG=GEN;return anRows}
async function anScatter(main,tk){const R=await anLoadRows();if(tk!==anTok)return;const cols=R.cols,n=cols.length,ci=PM.comps.indexOf(LG),A=new Map();
 const dx=SX.find(s=>s[0]===AN.x)||SX[1],dy=SX.find(s=>s[0]===AN.y)||SX[2];AN.x=dx[0];AN.y=dy[0];
 for(const r of R.rows){if(!AN.all&&r[1]!==ci)continue;if(AN.y0&&r[2]<AN.y0||AN.y1&&r[2]>AN.y1)continue;let a=A.get(r[0]);if(!a){a=new Array(n).fill(0);a[0]=r[0];A.set(r[0],a)}for(let i=3;i<n;i++)a[i]+=r[i]}
 const obj=a=>{const o={};cols.forEach((c,i)=>o[c]=a[i]);return o},all=[...A.values()].map(obj),grp=new Set([dx[2],dy[2]]);
 const YY=AN.all?R.yrs:anYears(),yA=Math.min(...YY),yB=Math.max(...YY),span=Math.max(1,(AN.y1||yB)-(AN.y0||yA)+1),auto=AN.all&&span>3?500:Math.max(60,Math.min(250,Math.round(span*30))),minb=AN.minb||auto;
 const vol=a=>grp.has('bat')&&!grp.has('bowl')?a.balls:grp.has('bowl')&&!grp.has('bat')?a.bballs:a.balls+a.bballs;
 const okA=a=>(!grp.has('bat')||a.balls>=minb)&&(!grp.has('bowl')||a.bballs>=minb)&&(grp.has('bat')||grp.has('bowl')||a.mat>=Math.max(5,Math.round(minb/24)));
 let pts=all.filter(okA).map(a=>({a,g:a.g,x:dx[3](a),y:dy[3](a),r:anRole(a.g)})).filter(p=>p.x!=null&&p.y!=null&&isFinite(p.x)&&isFinite(p.y));
 const pool={};cols.forEach(c=>pool[c]=0);pts.forEach(p=>cols.forEach(c=>pool[c]+=p.a[c]));const mx_=pts.length?dx[3](pool):null,my_=pts.length?dy[3](pool):null;
 const shown=pts.filter(p=>!(AN.rh>>p.r&1)),q=AN.q.trim().toLowerCase(),nm=g=>PM.names[g]||'';
 const opt=(k,cur)=>['bat','bowl','all'].map(gp=>`<optgroup label="${gp==='bat'?'Batting':gp==='bowl'?'Bowling':'Overall'}">${SX.filter(s=>s[2]===gp).map(s=>`<option value="${s[0]}"${s[0]===cur?' selected':''}>${esc(s[1])}${s[5]?' (lower is better)':''}</option>`).join('')}</optgroup>`).join('');
 const ctl=`<div class="an-ctl"><label>X axis<select data-ans="x">${opt('x',AN.x)}</select></label><label>Y axis<select data-ans="y">${opt('y',AN.y)}</select></label>
  <label>Minimum balls<select data-ans="minb">${[[0,'Auto ('+auto+')'],[30,30],[60,60],[120,120],[250,250],[500,500],[1000,1000],[2000,2000]].map(o=>`<option value="${o[0]}"${o[0]===AN.minb?' selected':''}>${o[1]}</option>`).join('')}</select></label>
  <label class="an-qw">Find a player<input id="an-q" type="search" placeholder="Name…" value="${esc(AN.q)}" autocomplete="off"></label></div>
  <div class="an-pre">${SX_PRE.map(p=>`<button type="button" data-anc="pre:${p[0]}" aria-pressed="${p[0]===AN.x+','+AN.y}">${esc(p[1])}</button>`).join('')}</div>`;
 if(shown.length<3){main.innerHTML=ctl+anCard('sc','Scatter Lab','',null,'<p class="note">Too few players pass these filters. Lower the minimum balls or widen the seasons.</p>');return}
 const xs=shown.map(p=>p.x),ys=shown.map(p=>p.y),pad=(a,b)=>(b-a)*.05||1,qs=(arr,f)=>{const s=arr.slice().sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.max(0,Math.round(f*(s.length-1))))]};
 const clip=shown.length>60,xa=clip?qs(xs,.003):Math.min(...xs),xb=clip?qs(xs,.997):Math.max(...xs),ya=clip?qs(ys,.003):Math.min(...ys),yb=clip?qs(ys,.997):Math.max(...ys);
 const F=anFrame({W:760,H:440,L:52,B:36,T:22,x0:xa-pad(xa,xb),x1:xb+pad(xa,xb),y0:ya-pad(ya,yb),y1:yb+pad(ya,yb),xl:dx[1]+' →',yl:'↑ '+dy[1]}),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 const vmax=Math.max(...shown.map(p=>vol(p.a)),1),rad=p=>2.4+Math.sqrt(vol(p.a)/vmax)*9;
 let g='';if(mx_!=null&&isFinite(mx_)){g+=`<line class="qd" x1="${F.X(mx_).toFixed(1)}" x2="${F.X(mx_).toFixed(1)}" y1="${F.T}" y2="${F.H-F.B}"/><text class="qt" x="${(F.X(mx_)+4).toFixed(1)}" y="${F.T+10}">avg ${anN(mx_,dx[4])}</text>`}
 if(my_!=null&&isFinite(my_))g+=`<line class="qd" x1="${F.L}" x2="${F.W-F.R}" y1="${F.Y(my_).toFixed(1)}" y2="${F.Y(my_).toFixed(1)}"/><text class="qt" x="${F.W-F.R-2}" y="${(F.Y(my_)-4).toFixed(1)}" text-anchor="end">avg ${anN(my_,dy[4])}</text>`;
 const X0=F.L,X1=F.W-F.R,Y0=F.T,Y1=F.H-F.B,sx=(xb-xa)||1,sy=(yb-ya)||1;
 const ord=shown.slice().sort((a,b)=>vol(b.a)-vol(a.a)),hit=new Set();
 if(q)shown.forEach(p=>{if(nm(p.g).toLowerCase().includes(q))hit.add(p)});
 const sc=p=>Math.abs((p.x-mx_)/sx)+Math.abs((p.y-my_)/sy),lab=new Set(shown.slice().sort((a,b)=>sc(b)*Math.sqrt(vol(b.a))-sc(a)*Math.sqrt(vol(a.a))).slice(0,q?0:10));hit.forEach(p=>lab.add(p));
 ord.forEach(p=>{const cx=cl(F.X(p.x),X0,X1),cy=cl(F.Y(p.y),Y0,Y1),h=hit.has(p);g+=`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(h?rad(p)+2:rad(p)).toFixed(1)}" fill="${AN_ROLES[p.r][1]}" class="dot${h?' hit':q?' dim':''}"/>`;
  const s=stOf(p.g);anPt('sc',+cx.toFixed(1),+cy.toFixed(1),`<b>${esc(nm(p.g))}</b><br>${esc(AN_ROLES[p.r][0])}${s&&s.cn?' · '+esc(s.cn):''}<br>${esc(dx[1])}: <b>${anN(p.x,dx[4])}</b><br>${esc(dy[1])}: <b>${anN(p.y,dy[4])}</b><br>${p.a.mat} matches · ${p.a.balls} balls faced · ${p.a.bballs} bowled`,'g:'+p.g)});
 const box=[];[...hit].concat([...lab].filter(p=>!hit.has(p))).forEach(p=>{const cx=cl(F.X(p.x),X0,X1),cy=cl(F.Y(p.y),Y0,Y1),right=cx<F.W-120,w=nm(p.g).length*5.6+4,bx=right?cx+rad(p)+3:cx-rad(p)-3-w;if(!hit.has(p)&&box.some(b=>bx<b[0]+b[2]&&bx+w>b[0]&&Math.abs(cy-b[1])<12))return;box.push([bx,cy,w]);g+=`<text class="pl" x="${(cx+(right?rad(p)+3:-rad(p)-3)).toFixed(1)}" y="${(cy+4).toFixed(1)}" text-anchor="${right?'start':'end'}">${esc(nm(p.g))}</text>`});
 const scope=AN.all?'all T20 cricket':cname(LG),yl=AN.y0||AN.y1?' · '+(AN.y0||'first')+'–'+(AN.y1||'latest'):'',name=dy[1]+' v '+dx[1]+' · '+scope+yl;
 const rows=[['Player','Role','Country',dx[1],dy[1],'Matches','Balls faced','Balls bowled']].concat(shown.slice().sort((a,b)=>b.y-a.y).map(p=>{const s=stOf(p.g);return [nm(p.g),AN_ROLES[p.r][0],s&&s.cn||'',anN(p.x,dx[4]),anN(p.y,dy[4]),p.a.mat,p.a.balls,p.a.bballs]}));
 const cnt=AN_ROLES.map((r,i)=>pts.filter(p=>p.r===i).length);
 const leg=anLegend(AN_ROLES.map((r,i)=>({k:'rh:'+i,n:r[0],c:r[1],s:String(cnt[i]),on:!(AN.rh>>i&1),off:!!(AN.rh>>i&1)})).filter((x,i)=>cnt[i]),'data-anc');
 const sub=`${shown.length.toLocaleString()} players in ${esc(scope)}${esc(yl)} with at least ${minb} ${grp.has('bat')&&!grp.has('bowl')?'balls faced':grp.has('bowl')&&!grp.has('bat')?'balls bowled':grp.has('bat')?'balls faced and bowled':'balls ('+Math.max(5,Math.round(minb/24))+' matches)'}. Bubble size = ${grp.has('bat')&&!grp.has('bowl')?'balls faced':grp.has('bowl')&&!grp.has('bat')?'balls bowled':'balls faced + bowled'}; dashed lines = average of everyone plotted. Tap a dot to open the player.`;
 main.innerHTML=ctl+anCard('sc',esc(dy[1])+' v '+esc(dx[1]),sub,anSvg('sc',F,g,name),leg+(q&&!hit.size?'<p class="note">No plotted player matches “'+esc(AN.q)+'”.</p>':''),name,rows);}

/* ---------- Match analysis ---------- */
function anMParse(m){const tb=m.tb||120,pp=tb===100?25:36,dt=tb-24,S=[0,1].map(()=>({cum:[[0,0]],ov:[],wk:[],ph:[0,1,2].map(()=>({r:0,b:0,w:0,d:0,f:0,s:0})),r:0,w:0,l:0}));let l=0,inn=0;
 for(let i=0;i<m.c.length;i++){if(i===m.n1){inn=1;l=0}const c=m.c[i],s=S[inn],o=Math.floor(l/6),run=runsOf(c),leg=isLeg(c),pi=l<pp?0:l>=dt?2:1,P=s.ph[pi];
  s.r+=run;P.r+=run;const O=s.ov[o]||(s.ov[o]={r:0,w:0,o});O.r+=run;if(leg){l++;P.b++;if(run===0)P.d++}if(isW(c)){s.w++;P.w++;O.w++;s.wk.push([l,s.r,s.w,i])}if(c==='4')P.f++;if(c==='6')P.s++;s.cum.push([l,s.r]);s.l=l}
 return {S,tb,pp,dt}}
const AN_CIRC=['①','②','③','④','⑤'];
async function anMatch(main,tk){const ms=PK.m.filter(m=>{const y=anYr(m);return m.c&&!(AN.y0&&y<AN.y0)&&!(AN.y1&&y>AN.y1)&&(AN.team===''||m.t1==AN.team||m.t2==AN.team)&&(AN.venue===''||m.v==AN.venue)}).sort((a,b)=>b.d.localeCompare(a.d)||b.id-a.id);
 if(!ms.length){main.innerHTML='<p class="note">No matches with ball-by-ball data for these filters.</p>';return}
 let m=AN.mid&&ms.find(x=>x.id===AN.mid);if(!m)m=(AN.mseason&&ms.find(x=>x.s===AN.mseason))||ms[0];AN.mid=m.id;AN.mseason=m.s;
 const seasons=[...new Set(ms.map(x=>x.s))],sea=m.s;
 const list=ms.filter(x=>x.s===sea),sc=await ldSc(LG).catch(()=>null);if(tk!==anTok)return;const SC=sc&&(sc.sc||sc),card=SC&&SC.M[m.id],nmS=i=>SC&&SC.names[i]||'';
 const ctl=`<div class="an-ctl"><label>Season<select data-ans="mseason">${seasons.map(s=>`<option${s===sea?' selected':''}>${esc(s)}</option>`).join('')}</select></label>
  <label class="an-mw">Match<select data-ans="mid">${list.map(x=>`<option value="${x.id}"${x.id===m.id?' selected':''}>${x.d} · ${esc(T(x.t1))} v ${esc(T(x.t2))}${x.mt?' · '+esc(x.mt):''} · ${esc(resText(x))}</option>`).join('')}</select></label>
  <button type="button" class="an-go" data-mgo="${m.id}">Open in match centre</button></div>`;
 const {S,tb,pp,dt}=anMParse(m),[c1,c2]=pairCols(bcol(m.t1),bcol(m.t2)),C=[c1,c2],TM=[m.t1,m.t2],ov=tb/6,phSel=AN.ph,phI={pp:0,mid:1,dt:2}[phSel];
 const band=(F,y0,y1)=>{let b=`<rect class="ph0" x="${F.X(0)}" y="${y0}" width="${(F.X(pp/6)-F.X(0)).toFixed(1)}" height="${y1-y0}"/><rect class="ph2" x="${F.X(dt/6).toFixed(1)}" y="${y0}" width="${(F.X(ov)-F.X(dt/6)).toFixed(1)}" height="${y1-y0}"/>`;
  if(phI!=null){const a=[0,pp/6,dt/6,ov];b+=`<rect class="phs" x="${F.X(a[phI]).toFixed(1)}" y="${y0}" width="${(F.X(a[phI+1])-F.X(a[phI])).toFixed(1)}" height="${y1-y0}"/>`}
  b+=`<text class="phl" x="${F.X(pp/12).toFixed(1)}" y="${y0+11}" text-anchor="middle">PP</text><text class="phl" x="${F.X((dt/6+ov)/2).toFixed(1)}" y="${y0+11}" text-anchor="middle">Death</text>`;return b};
 const title=`${esc(TN(m.t1))} v ${esc(TN(m.t2))}`,nameM=`${T(m.t1)} v ${T(m.t2)} · ${m.d}`,head=`<div class="an-mh"><div><b>${title}</b><span>${esc(m.d)} · ${esc(PK.venues[m.v]||'')}${m.mt?' · '+esc(m.mt):''}</span></div><div class="an-ms">${[0,1].map(k=>`<span style="--c:${C[k]}"><i></i>${esc(T(TM[k]))} <b>${m.t[k*2]}/${m.t[k*2+1]}</b></span>`).join('')}<em>${esc(resText(m))}</em></div></div>`;
 /* worm */
 const ymax=Math.max(m.t[0],m.t[2],S[0].r,S[1].r,20);let F=anFrame({W:760,H:320,x0:0,x1:ov,y0:0,y1:ymax*1.05,xt:Array.from({length:ov/2+1},(_,i)=>i*2).filter(v=>v<=ov),xl:'Overs →',yl:'↑ Runs'}),g=band(F,F.T,F.H-F.B);
 if(m.t[0]>0)g+=`<line class="tg" x1="${F.L}" x2="${F.W-F.R}" y1="${F.Y(m.t[0]+1).toFixed(1)}" y2="${F.Y(m.t[0]+1).toFixed(1)}"/><text class="qt" x="${F.L+4}" y="${(F.Y(m.t[0]+1)-4).toFixed(1)}">Target ${m.t[0]+1}</text>`;
 const wrows=[['Innings','Team','Ball','Over','Runs','Wickets']];
 [0,1].forEach(k=>{const s=S[k];g+=`<path d="${s.cum.map((p,i)=>(i?'L':'M')+F.X(p[0]/6).toFixed(1)+' '+F.Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${C[k]}" stroke-width="2.6" stroke-linejoin="round"/>`;
  let lw=-1;s.cum.forEach((p,i)=>{if(i&&p[0]!==lw){lw=p[0];if(p[0]%6===0)wrows.push([k+1,T(TM[k]),p[0],p[0]/6,p[1],(s.wk.filter(w=>w[0]<=p[0]).length)])}});
  const fw=card&&card.i&&card.i[k]&&card.i[k].f||[];s.wk.forEach((w,j)=>{const x=F.X(w[0]/6),y=F.Y(w[1]),f=fw[j];g+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="var(--card)" stroke="${C[k]}" stroke-width="2"/>`;anPt('worm',+x.toFixed(1),+y.toFixed(1),`<b>${esc(T(TM[k]))} ${w[1]}/${w[2]}</b><br>${f?esc(nmS(f[2]))+' out at '+esc(f[3]):'Wicket in over '+(Math.floor(Math.max(0,w[0]-1)/6)+1)}`)});
  for(let o=1;o<=Math.ceil(s.l/6);o++){const p=s.cum.filter(c=>c[0]<=o*6).pop();if(p)anPt('worm',+F.X(o*6>s.l?s.l/6:o).toFixed(1),+F.Y(p[1]).toFixed(1),`<b>${esc(T(TM[k]))}</b> after ${o*6>s.l?anN(Math.floor(s.l/6)+s.l%6/10,1):o} overs: <b>${p[1]}/${s.wk.filter(w=>w[0]<=Math.min(o*6,s.l)).length}</b>`)}});
 const fowH=card&&card.i?`<div class="an-fow">${[0,1].map(k=>card.i[k]&&card.i[k].f&&card.i[k].f.length?`<div><b><i class="an-d" style="background:${C[k]}"></i>${esc(T(TM[k]))} fall of wickets</b> ${card.i[k].f.map(f=>`<span>${f[1]}-${f[0]} <small>${esc(nmS(f[2]))}, ${esc(f[3])}</small></span>`).join('')}</div>`:'').join('')}</div>`:'';
 let out=head+anCard('worm','Worm','Cumulative runs by over. Circles are wickets; the shaded bands are the powerplay and the death overs.',anSvg('worm',F,g,'Worm chart'),fowH,'Worm · '+nameM,wrows);
 /* manhattan */
 const mo=Math.max(...[0,1].flatMap(k=>S[k].ov.map(o=>o?o.r:0)),12);F=anFrame({W:760,H:280,x0:0,x1:ov,y0:0,y1:mo+4,xt:Array.from({length:ov/2+1},(_,i)=>i*2).filter(v=>v<=ov),xl:'Over →',yl:'↑ Runs in the over',xf:v=>v});g=band(F,F.T,F.H-F.B);
 const bw=(F.X(1)-F.X(0))*.4,mrows=[['Over'].concat([0,1].flatMap(k=>[T(TM[k])+' runs',T(TM[k])+' wickets']))];
 for(let o=0;o<ov;o++){const r=[o+1];[0,1].forEach(k=>{const O=S[k].ov[o];r.push(O?O.r:'',O?O.w:'');if(!O)return;const x=F.X(o)+(F.X(1)-F.X(0))*.1+k*bw,y=F.Y(O.r),dim=phI!=null&&((o*6<pp?0:o*6>=dt?2:1)!==phI);
  g+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw-1).toFixed(1)}" height="${(F.Y(0)-y).toFixed(1)}" rx="2" fill="${C[k]}" opacity="${dim?.3:.92}"/>`;for(let w=0;w<O.w;w++)g+=`<circle cx="${(x+bw/2).toFixed(1)}" cy="${(y-6-w*8).toFixed(1)}" r="3.2" class="wd"/>`;
  anPt('man',+(x+bw/2).toFixed(1),+y.toFixed(1),`<b>${esc(T(TM[k]))}, over ${o+1}</b><br>${O.r} runs${O.w?' · '+O.w+' wicket'+(O.w>1?'s':''):''}`)});mrows.push(r)}
 out+=anCard('man','Manhattan',`Runs in each over, ${esc(T(m.t1))} left bar, ${esc(T(m.t2))} right bar; dots above a bar are wickets.${phI!=null?' Overs outside the chosen phase are faded.':''}`,anSvg('man',F,g,'Manhattan chart'),'','Manhattan · '+nameM,mrows);
 /* phase scorecard */
 const PN=['Powerplay','Middle overs','Death overs'],prow=[['Team','Phase','Runs','Wickets','Balls','Run rate','Dot %','Boundary %','4s','6s']];
 const ptab=`<div class="tw"><table class="an-pt"><tr><th>Phase</th>${[0,1].map(k=>`<th colspan="2"><i class="an-d" style="background:${C[k]}"></i>${esc(T(TM[k]))}</th>`).join('')}</tr>${[0,1,2].map(p=>{const cell=k=>{const P=S[k].ph[p];prow.push([T(TM[k]),PN[p],P.r,P.w,P.b,P.b?anN(P.r/P.b*6,2):'',P.b?anN(P.d/P.b*100,1):'',P.b?anN((P.f+P.s)/P.b*100,1):'',P.f,P.s]);return P.b?`<td><b>${P.r}/${P.w}</b><small>${anN(P.r/P.b*6,2)} an over</small></td><td><small>dots ${anN(P.d/P.b*100,0)}% · boundaries ${anN((P.f+P.s)/P.b*100,0)}%<br>${P.f} four${P.f===1?'':'s'} · ${P.s} six${P.s===1?'':'es'}</small></td>`:'<td colspan="2"><small>–</small></td>'};
  const win=S[0].ph[p].b&&S[1].ph[p].b?(S[0].ph[p].r/S[0].ph[p].b-S[1].ph[p].r/S[1].ph[p].b):0;return `<tr class="${p===phI?'on':''}"><th>${PN[p]}<small>${tb%6?(p===0?'balls 1–'+pp:p===1?'balls '+(pp+1)+'–'+dt:'balls '+(dt+1)+'–'+tb):(p===0?'overs 1–'+pp/6:p===1?'overs '+(pp/6+1)+'–'+dt/6:'overs '+(dt/6+1)+'–'+ov)}</small>${Math.abs(win)>.05?`<em><i class="an-d" style="background:${C[win>0?0:1]}"></i>${esc(T(TM[win>0?0:1]))} ahead</em>`:''}</th>${cell(0)}${cell(1)}</tr>`}).join('')}</table></div>`;
 out+=anCard('ph','Phase by phase','Runs, run rate, dot-ball and boundary percentage in each phase of each innings.',null,ptab,'Phases · '+nameM,prow);
 /* win chance with swings */
 if(m.p&&m.p.length>2){const n=m.c.length,wp=i=>B62.indexOf(m.p[i])/61;F=anFrame({W:760,H:250,L:40,x0:0,x1:n,y0:0,y1:1,yt:[0,.25,.5,.75,1],yf:v=>Math.round(v*100)+'%',xt:[0,m.n1,n],xf:v=>v===0?'Start':v===m.n1?'Innings break':'End',yl:'↑ '+T(m.t1)+' win chance'});
  let pth='';for(let i=0;i<=n;i++)pth+=(i?'L':'M')+F.X(i).toFixed(1)+' '+F.Y(wp(i)).toFixed(1);g=`<line class="qd" x1="${F.X(m.n1).toFixed(1)}" x2="${F.X(m.n1).toFixed(1)}" y1="${F.T}" y2="${F.H-F.B}"/><line class="gr5" x1="${F.L}" x2="${F.W-F.R}" y1="${F.Y(.5)}" y2="${F.Y(.5)}"/><path d="${pth}L${F.X(n).toFixed(1)} ${F.Y(0)}L${F.X(0)} ${F.Y(0)}Z" fill="${c1}" opacity=".13"/><path d="${pth}" fill="none" stroke="${c1}" stroke-width="2.2"/>`;
  const lab=i=>{let l=0,b=0;const st=i<m.n1?0:m.n1;for(let j=st;j<=i&&j<m.c.length;j++){b=l;if(isLeg(m.c[j]))l++}return Math.floor(b/6)+'.'+(b%6+1)};
  const sw=(m.m||[]).slice().sort((a,b)=>Math.abs(b[3])-Math.abs(a[3])).slice(0,5),srows=[['Rank','Innings','Ball','Batter','Bowler','Event','Win chance change (pts)']];
  sw.forEach((q,j)=>{const i=q[0],c=m.c[i],x=F.X(i+1),y=F.Y(wp(i+1)),ev=isW(c)?'wicket':c==='6'?'six':c==='4'?'four':runsOf(c)+' run'+(runsOf(c)===1?'':'s'),bt=q[4]===1?m.t1:m.t2;
   g+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" class="swc"/><text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="middle" class="swt">${j+1}</text>`;
   anPt('wp',+x.toFixed(1),+y.toFixed(1),`<b>Swing ${j+1}: ${lab(i)} · ${esc(ev)}</b><br>${esc(N(q[1]))} v ${esc(N(q[2]))}<br>${esc(T(bt))} batting · win chance ${q[3]>0?'+':'−'}${Math.abs(q[3]).toFixed(1)} pts<br>${esc(T(m.t1))} now ${Math.round(wp(i+1)*100)}%`);srows.push([j+1,q[4],lab(i),N(q[1]),N(q[2]),ev,q[3]])});
  for(let i=0;i<=n;i+=6)anPt('wp',+F.X(i).toFixed(1),+F.Y(wp(i)).toFixed(1),`${i<=m.n1?'1st':'2nd'} innings · ${esc(T(m.t1))} ${Math.round(wp(i)*100)}%`);
  const lst=`<ol class="an-sw">${sw.map((q,j)=>{const c=m.c[q[0]],ev=isW(c)?'wicket':c==='6'?'six':c==='4'?'four':runsOf(c)+' run'+(runsOf(c)===1?'':'s');return `<li><span class="an-n">${j+1}</span><b>${lab(q[0])}</b> ${esc(N(q[1]))} v ${esc(N(q[2]))}, ${ev} <em class="${q[3]>0?'pos':'neg'}">${q[3]>0?'+':'−'}${Math.abs(q[3]).toFixed(1)} pts</em> <small>for ${esc(T(q[4]===1?m.t1:m.t2))}</small></li>`}).join('')}</ol>`;
  out+=anCard('wp','Momentum swings',`${esc(T(m.t1))}’s win chance ball by ball. The five biggest swings are numbered.`,anSvg('wp',F,g,'Win chance'),lst,'Momentum · '+nameM,srows)}
 /* partnerships */
 if(card&&card.i){const P=[0,1].map(k=>card.i[k]&&card.i[k].p||[]),rowsN=Math.max(P[0].length,P[1].length,1),W=760,colW=360,rh=34,H=28+rowsN*rh,mxr=Math.max(10,...P.flat().map(p=>p[0]));let g2='';const prow2=[['Team','Wicket','Runs','Balls','Batter A','A runs','A balls','Batter B','B runs','B balls']];
  [0,1].forEach(k=>{const x0=k*(colW+40)+6,bwm=colW-70;g2+=`<circle cx="${x0+5}" cy="10" r="5" fill="${C[k]}"/><text class="lb" x="${x0+14}" y="14">${esc(T(TM[k]))}</text>`;
   P[k].forEach((p,j)=>{const y=26+j*rh,wa=p[3]/mxr*bwm,wb=p[6]/mxr*bwm,ex=Math.max(0,p[0]-p[3]-p[6])/mxr*bwm;
    g2+=`<text x="${x0}" y="${y+9}" class="pn">${j+1}. ${esc(nmS(p[2]))} ${p[3]} · ${esc(nmS(p[5]))} ${p[6]}</text><rect x="${x0}" y="${y+13}" width="${Math.max(1,wa).toFixed(1)}" height="11" rx="2" fill="${C[k]}"/><rect x="${(x0+wa).toFixed(1)}" y="${y+13}" width="${Math.max(0,wb).toFixed(1)}" height="11" rx="2" fill="${C[k]}" opacity=".55"/>${ex>0?`<rect x="${(x0+wa+wb).toFixed(1)}" y="${y+13}" width="${ex.toFixed(1)}" height="11" fill="${C[k]}" opacity=".22"/>`:''}<text x="${(x0+wa+wb+ex+5).toFixed(1)}" y="${y+22}" class="lb">${p[0]} <tspan class="pb">(${p[1]})</tspan></text>`;
    anPt('pt',+(x0+(wa+wb)/2).toFixed(1),y+18,`<b>${j+1}${['st','nd','rd'][j]||'th'} wicket: ${p[0]} off ${p[1]} balls</b><br>${esc(nmS(p[2]))} ${p[3]} (${p[4]})<br>${esc(nmS(p[5]))} ${p[6]} (${p[7]})${p[0]-p[3]-p[6]>0?'<br>Extras '+(p[0]-p[3]-p[6]):''}`);prow2.push([T(TM[k]),j+1,p[0],p[1],nmS(p[2]),p[3],p[4],nmS(p[5]),p[6],p[7]])})});
  out+=anCard('pt','Partnerships','Each bar is one partnership: dark part = first batter’s runs, light part = second batter’s, faint = extras. Balls in brackets.',`<svg viewBox="0 0 ${W} ${H}" data-id="pt" role="img" aria-label="Partnerships" xmlns="http://www.w3.org/2000/svg">${g2}<circle class="an-hot" r="7" cx="-99" cy="-99"/></svg>`,'','Partnerships · '+nameM,prow2)}
 else out+=anCard('pt','Partnerships','',null,'<p class="note">No scorecard for this match.</p>');
 main.innerHTML=ctl+out}
document.addEventListener('click',e=>{const b=e.target.closest('#analysis [data-mgo]');if(b)goMatch(LG,+b.dataset.mgo)});

/* ---------- Era explorer ---------- */
const EM=[['rpo','Run rate','runs per over',a=>a.b?a.r/a.b*6:null,2,1],['ppr','Powerplay run rate','runs per over',a=>a.ppB?a.ppR/a.ppB*6:null,2],['dtr','Death overs run rate','runs per over',a=>a.dtB?a.dtR/a.dtB*6:null,2],
 ['s6','Sixes per match','',a=>a.m?a.s6/a.m:null,1,1],['f4','Fours per match','',a=>a.m?a.f4/a.m:null,1,1],['dot','Dot-ball %','%',a=>a.b?a.d/a.b*100:null,1,1],['bnd','Boundary-ball %','%',a=>a.b?(a.f4+a.s6)/a.b*100:null,1,1],
 ['wk','Wickets per innings','',a=>a.inn?a.w/a.inn:null,2,1],['a1','Average first-innings total','runs',a=>a.a1n?a.a1/a.a1n:null,1],['p200','Totals of 200+','% of innings',a=>a.tot?a.p200/a.tot*100:null,1],['ch','Chasing side wins','% of results',a=>a.chN?a.chW/a.chN*100:null,1],['m','Matches','',a=>a.m,0]];
function anEraCalc(P,lg,team,vname,ph){const key=GEN+lg+'|'+team+'|'+vname+'|'+ph;if(AN_EC.has(key))return AN_EC.get(key);const out=new Map(),tm=team===''?-1:+team;
 for(const m of P.m){if(!m.c)continue;if(vname&&P.venues[m.v]!==vname)continue;if(tm>=0&&m.t1!==tm&&m.t2!==tm)continue;const y=anYr(m);let a=out.get(y);if(!a){a={m:0,inn:0,r:0,b:0,w:0,d:0,f4:0,s6:0,ppR:0,ppB:0,dtR:0,dtB:0,a1:0,a1n:0,p200:0,tot:0,chN:0,chW:0};out.set(y,a)}
  a.m++;const tb=m.tb||120,pp=tb===100?25:36,dt=tb-24;let l=0,inn=0;
  for(let i=0;i<m.c.length;i++){if(i===m.n1){inn=1;l=0}const bat=inn?m.t2:m.t1;if(tm>=0&&bat!==tm){if(isLeg(m.c[i]))l++;continue}const c=m.c[i],run=runsOf(c),leg=isLeg(c),pi=l<pp?'pp':l>=dt?'dt':'mid';
   if(pi==='pp'){a.ppR+=run;if(leg)a.ppB++}else if(pi==='dt'){a.dtR+=run;if(leg)a.dtB++}
   if(ph==='all'||ph===pi){a.r+=run;if(leg){a.b++;if(run===0)a.d++}if(isW(c))a.w++;if(c==='4')a.f4++;if(c==='6')a.s6++}if(leg)l++}
  [0,1].forEach(k=>{const bat=k?m.t2:m.t1;if(tm>=0&&bat!==tm)return;if(k===1&&m.n1>=m.c.length)return;a.inn++;a.tot++;if(m.t[k*2]>=200)a.p200++;if(k===0){a.a1+=m.t[0];a.a1n++}});
  if(!m.dl&&(m.r==='runs'||m.r==='wickets')&&m.w>=0&&(tm<0||m.t2===tm)){a.chN++;if(m.w===m.t2)a.chW++}}
 AN_EC.set(key,out);return out}
async function anEra(main,tk){const L=(AN.lgs.length?AN.lgs:[LG]).filter(c=>D.comps.some(x=>x.c===c));if(!L.length)L.push(LG);const em=EM.find(e=>e[0]===AN.em)||EM[0];AN.em=em[0];
 const vname=AN.venue!==''?PK.venues[AN.venue]:'',Ps=await Promise.all(L.map(c=>c===LG?PK:ld('c_'+c)));if(tk!==anTok)return;
 const ser=L.map((c,i)=>{const M=anEraCalc(Ps[i],c,AN.team,vname,AN.ph);const pts=[...M.entries()].filter(([y,a])=>!(AN.y0&&y<AN.y0)&&!(AN.y1&&y>AN.y1)&&a.m>=(L.length>1?4:2)).map(([y,a])=>[y,em[3](a),a]).filter(p=>p[1]!=null&&isFinite(p[1])).sort((a,b)=>a[0]-b[0]);return {c,col:AN_PAL[i%AN_PAL.length],pts}});
 const phTxt=AN.ph!=='all'&&em[5]?' · '+AN_PH.find(x=>x[0]===AN.ph)[1].toLowerCase():'',flt=[AN.team!==''?D.teams[AN.team]+' batting':'',vname?'at '+vname:''].filter(Boolean).join(' · ');
 const lgc=`<div class="an-ctl an-lgc"><span>Leagues to overlay (up to 6):</span>${D.comps.map(c=>`<button type="button" data-anc="lgs:${esc(c.c)}" aria-pressed="${L.includes(c.c)}">${esc(c.c)}</button>`).join('')}</div>
  <div class="an-pre">${EM.map(e=>`<button type="button" data-anc="em:${e[0]}" aria-pressed="${e[0]===em[0]}">${esc(e[1])}</button>`).join('')}</div>`;
 const all=ser.flatMap(s=>s.pts);if(all.length<2){main.innerHTML=lgc+'<p class="note">Not enough data for these filters.</p>';return}
 const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),yl=Math.min(...ys),yh=Math.max(...ys),pd=(yh-yl)*.12||1;
 const F=anFrame({W:760,H:340,R:48,x0:x0-.3,x1:x1+.3,y0:Math.max(0,yl-pd),y1:yh+pd,xt:anTicks(x0,x1,Math.min(12,x1-x0||1)).filter(v=>Number.isInteger(v)),xl:'Year →',yl:'↑ '+em[1]+(em[2]?' ('+em[2]+')':'')+phTxt});let g='';
 ser.forEach(s=>{if(!s.pts.length)return;g+=`<path d="${s.pts.map((p,i)=>(i?'L':'M')+F.X(p[0]).toFixed(1)+' '+F.Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${s.col}" stroke-width="2.4" stroke-linejoin="round"/>`;
  s.pts.forEach(p=>{const x=F.X(p[0]),y=F.Y(p[1]);g+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="${s.col}" stroke="var(--card)" stroke-width="1.2"/>`;anPt('era',+x.toFixed(1),+y.toFixed(1),`<b>${esc(s.c)} ${p[0]}</b><br>${esc(em[1])}${phTxt}: <b>${anN(p[1],em[4])}${em[2]&&em[2][0]==='%'?'%':''}</b><br>${p[2].m} matches`)});
  const lp=s.pts[s.pts.length-1];g+=`<text class="lb" x="${(F.X(lp[0])+6).toFixed(1)}" y="${(F.Y(lp[1])+4).toFixed(1)}" fill="${s.col}">${esc(s.c)}</text>`});
 const yrs=[...new Set(xs)].sort((a,b)=>a-b),rows=[['Year'].concat(L.map(c=>c+' '+em[1]+phTxt))].concat(yrs.map(y=>[y].concat(ser.map(s=>{const p=s.pts.find(q=>q[0]===y);return p?anN(p[1],em[4]):''}))));
 const first=s=>s.pts[0],last=s=>s.pts[s.pts.length-1],sum=ser.filter(s=>s.pts.length>1).map(s=>{const a=first(s),b=last(s),d=b[1]-a[1];return `<li><i style="background:${s.col}"></i><b>${esc(s.c)}</b> ${anN(a[1],em[4])} in ${a[0]} → <b>${anN(b[1],em[4])}</b> in ${b[0]} <em class="${d>=0?'pos':'neg'}">${d>=0?'+':'−'}${anN(Math.abs(d),em[4])}</em></li>`}).join('');
 const name=em[1]+phTxt+' by year · '+L.join(', ')+(flt?' · '+flt:'');
 main.innerHTML=lgc+anCard('era',esc(em[1])+esc(phTxt)+' by year',`${flt?esc(flt)+'. ':''}${AN.team!==''?'Team filter shows that team’s batting (and its chases for chase wins). ':''}${vname?'Venue filter applies to every league that played there. ':''}Years go by match date (a season that runs over New Year is split). Years with fewer than ${L.length>1?4:2} matches are left out.`,anSvg('era',F,g,name),sum?`<ul class="an-sum">${sum}</ul>`:'',name,rows)}

/* ---------- Team strength timeline ---------- */
async function anElo(main,tk){const E=PK.elo;if(!E||!E.series){main.innerHTML='<p class="note">No ratings for this league.</p>';return}
 const ms=PK.m,inR=i=>{const y=anYr(ms[i]||{s:'0'});return !(AN.y0&&y<AN.y0)&&!(AN.y1&&y>AN.y1)};let i0=1e9,i1=-1;ms.forEach((m,i)=>{if(inR(i)){i0=Math.min(i0,i);i1=Math.max(i1,i)}});if(i1<0){main.innerHTML='<p class="note">No matches in these seasons.</p>';return}
 const tms=Object.keys(E.series).map(Number),S=tms.map(t=>({t,pts:E.series[t].filter(p=>p[0]>=i0&&p[0]<=i1)})).filter(s=>s.pts.length);
 const sz0=(E.seasons||[]).filter(s=>s[0]<=i1),lastS=sz0.length?Math.max(i0,sz0[sz0.length-1][0]):i0,gapN=Math.max(30,Math.round((i1-i0+1)/Math.max(1,(E.seasons||[]).filter(s=>s[0]>=i0&&s[0]<=i1).length)*1.6)),act=s=>s.pts[s.pts.length-1][0]>=lastS,pathOf=s=>s.pts.map((p,i)=>(i&&p[0]-s.pts[i-1][0]<=gapN?'L':'M')+F.X(p[0]).toFixed(1)+' '+F.Y(p[1]).toFixed(1)).join('');
 const rat=s=>s.pts[s.pts.length-1][1],sel=AN.team===''?null:+AN.team,many=S.length>12,top=new Set(S.slice().sort((a,b)=>act(b)-act(a)||rat(b)-rat(a)).slice(0,12).map(s=>s.t));if(sel!=null)top.add(sel);const SS=S.filter(s=>top.has(s.t));
 const fin=ms.map((m,i)=>[m,i]).filter(([m,i])=>m.mt==='Final'&&i>=i0&&i<=i1&&m.w>=0);
 const ys=SS.flatMap(s=>s.pts.map(p=>p[1])),lo=Math.min(...ys),hi=Math.max(...ys),F=anFrame({W:760,H:380,L:46,R:96,x0:i0,x1:i1,y0:Math.floor((lo-10)/25)*25,y1:Math.ceil((hi+10)/25)*25,xt:[],yl:'↑ Elo rating (1500 = average)'});
 let g='';const sz=(E.seasons||[]).filter(s=>s[0]>=i0&&s[0]<=i1),step=Math.ceil(sz.length/12);sz.forEach((s,j)=>{const x=F.X(s[0]);g+=`<line class="gr" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${F.T}" y2="${F.H-F.B}"/>`;if(j%step===0)g+=`<text x="${(x+2).toFixed(1)}" y="${F.H-F.B+16}">${esc(String(s[1]).replace(/^20(\d\d)\/(\d\d)$/,'$1/$2'))}</text>`});
 g+=`<line class="gr5" x1="${F.L}" x2="${F.W-F.R}" y1="${F.Y(1500).toFixed(1)}" y2="${F.Y(1500).toFixed(1)}"/>`;
 const at=(s,i)=>{let r=null;for(const p of s.pts){if(p[0]>i)break;r=p}return r},seaOf=i=>{let l='';for(const s of E.seasons||[]){if(s[0]>i)break;l=s[1]}return l};
 SS.slice().sort((a,b)=>(a.t===sel)-(b.t===sel)).forEach(s=>{const c=bcol(s.t),on=sel==null||s.t===sel;g+=`<path d="${pathOf(s)}" fill="none" stroke="${c}" stroke-width="${s.t===sel?3.2:1.7}" opacity="${on?(sel==null?(act(s)?.9:.3):1):.14}" stroke-linejoin="round"/>`;
  if(on){const st=Math.max(1,Math.floor(s.pts.length/120));s.pts.forEach((p,k)=>{if(k%st&&k!==s.pts.length-1)return;const m=ms[p[0]];anPt('elo',+F.X(p[0]).toFixed(1),+F.Y(p[1]).toFixed(1),`<b>${esc(D.teams[s.t])}</b> ${Math.round(p[1])}<br>${m?esc(m.d)+' · '+esc(T(m.t1))+' v '+esc(T(m.t2))+(m.mt?' · '+esc(m.mt):''):''}<br>Season ${esc(seaOf(p[0]))}`,m?'m:'+m.id:null)})}});
 const lab=SS.filter(s=>sel==null?act(s):s.t===sel).map(s=>({s,y:F.Y(rat(s))})).sort((a,b)=>a.y-b.y);for(let j=1;j<lab.length;j++)if(lab[j].y-lab[j-1].y<12)lab[j].y=lab[j-1].y+12;
 lab.forEach(o=>{const lp=o.s.pts[o.s.pts.length-1],ex=act(o.s)?F.W-F.R+6:F.X(lp[0])+6;g+=`<text class="lb" x="${ex.toFixed?ex.toFixed(1):ex}" y="${(o.y+4).toFixed(1)}" fill="${bcol(o.s.t)}">${esc(T(o.s.t))} ${Math.round(rat(o.s))}</text>`});
 fin.forEach(([m,i])=>{const s=S.find(x=>x.t===m.w),p=s&&at(s,i);if(!p)return;const x=F.X(p[0]),y=F.Y(p[1]),on=sel==null||m.w===sel;g+=`<path d="M${x} ${y-8}l2.4 5 5.4.6-4 3.7 1.1 5.4-4.9-2.7-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" class="star" opacity="${on?1:.3}"/>`;
  anPt('elo',+x.toFixed(1),+(y-1).toFixed(1),`<b>🏆 ${esc(D.teams[m.w])} won the final</b><br>${esc(m.s)} · ${esc(T(m.t1))} v ${esc(T(m.t2))}<br>${esc(resText(m))}<br>Rating after: ${Math.round(p[1])}`,'m:'+m.id)});
 const titles=t=>fin.filter(([m])=>m.w===t).map(([m])=>m.s),finals=t=>fin.filter(([m])=>m.t1===t||m.t2===t).length;
 const tbl=S.slice().sort((a,b)=>rat(b)-rat(a)).map(s=>{const pk=s.pts.reduce((a,p)=>p[1]>a[1]?p:a),lw=s.pts.reduce((a,p)=>p[1]<a[1]?p:a);return {t:s.t,r:rat(s),pk,lw,ti:titles(s.t),fi:finals(s.t),act:act(s),last:s.pts[s.pts.length-1][0]}}).sort((a,b)=>b.act-a.act||b.r-a.r);
 const rows=[['Team','Match index','Date','Season','Rating']];SS.forEach(s=>s.pts.forEach(p=>rows.push([D.teams[s.t],p[0],ms[p[0]]?ms[p[0]].d:'',seaOf(p[0]),Math.round(p[1])])));
 const leg=anLegend(tbl.filter(r=>top.has(r.t)).map(r=>({k:'team:'+r.t,n:T(r.t),c:bcol(r.t),s:String(Math.round(r.r)),on:sel===r.t})),'data-anc');
 const tab=`<div class="tw"><table class="an-et"><tr><th>Team</th><th>Latest rating</th><th>Peak</th><th>Lowest</th><th>Titles</th><th>Finals</th></tr>${tbl.map(r=>`<tr class="${sel===r.t?'on':''}"><td><i style="background:${bcol(r.t)}"></i>${esc(D.teams[r.t])}</td><td><b>${Math.round(r.r)}</b>${r.act?'':` <small>last played ${esc(seaOf(r.last))}</small>`}</td><td>${Math.round(r.pk[1])} <small>${esc(seaOf(r.pk[0]))}</small></td><td>${Math.round(r.lw[1])} <small>${esc(seaOf(r.lw[0]))}</small></td><td>${r.ti.length}${r.ti.length?` <small>${esc(r.ti.join(', '))}</small>`:''}</td><td>${r.fi}</td></tr>`).join('')}</table></div>`;
 const name='Elo ratings · '+cname(LG)+(AN.y0||AN.y1?' · '+(AN.y0||'first')+'–'+(AN.y1||'latest'):'');
 main.innerHTML=anCard('elo','Team strength over time',`Elo rating after every match: a win over a strong side lifts a team more than a win over a weak one. Stars mark title wins; faded lines are teams that no longer play. ${many?'Showing 12 teams, current sides first'+(sel!=null?' plus your pick':'')+'. ':''}Tap a team to pick it out; tap a point to analyse that match.`,anSvg('elo',F,g,name),leg+tab,name,rows)}
(function(){const s=document.createElement('style');s.id='an23';s.textContent=`
.an-mods{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:2px 0 12px}@media(min-width:760px){.an-mods{grid-template-columns:repeat(4,1fr)}}
.an-mods button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1.5px solid var(--line);background:var(--card);color:var(--ink);border-radius:14px;padding:9px 12px;cursor:pointer;font:inherit;min-width:0}
.an-mods button b{font:400 20px/1 var(--fd);letter-spacing:.03em}.an-mods button small{font:500 11.5px/1.25 var(--fb);color:var(--mute)}
.an-mods button[aria-selected="true"]{background:var(--brand);border-color:transparent;color:#fff}.an-mods button[aria-selected="true"] small{color:inherit;opacity:.85}
.an-fb{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 12px;margin:0 0 12px;box-shadow:var(--shadow)}
@media(min-width:900px){.an-fb{grid-template-columns:1.5fr .8fr .8fr 1.2fr 1.4fr 1fr auto;position:sticky;top:calc(var(--hdr,0px) + 4px);z-index:6}}
.an-fb label,.an-ctl label{display:flex;flex-direction:column;gap:3px;font:700 10px var(--fb),sans-serif;letter-spacing:.11em;text-transform:uppercase;color:var(--mute);min-width:0}
.an-fb select,.an-ctl select,.an-ctl input{width:100%;min-width:0;border-radius:10px;padding:7px 9px;font:600 13px var(--fb),sans-serif;letter-spacing:0;text-transform:none}
.an-fb label.off{opacity:.42}.an-acts{display:flex;gap:6px;align-items:flex-end;grid-column:1/-1}@media(min-width:900px){.an-acts{grid-column:auto}}
.an-acts button,.an-ex button,.an-go{font:700 12px var(--fb),sans-serif;border:1px solid var(--line);background:var(--card2);color:var(--ink);border-radius:999px;padding:7px 12px;cursor:pointer;white-space:nowrap}
.an-acts button:hover,.an-ex button:hover,.an-go:hover{border-color:var(--brand);color:var(--brand)}
.an-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:0 0 8px}.an-ctl>label{flex:1 1 150px}.an-ctl .an-mw{flex:3 1 280px}.an-ctl .an-qw{flex:1 1 170px}
.an-lgc{gap:5px}.an-lgc>span{width:100%;font:700 10px var(--fb);letter-spacing:.11em;text-transform:uppercase;color:var(--mute)}
.an-pre,.an-lgc{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 10px}.an-pre button,.an-lgc button,.an-leg button{font:600 12px var(--fb),sans-serif;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:5px 11px;cursor:pointer}
.an-pre button[aria-pressed="true"],.an-lgc button[aria-pressed="true"]{background:var(--ink);color:var(--bg);border-color:transparent}
.an-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px 10px;margin:0 0 14px;box-shadow:var(--shadow);min-width:0}
.an-ch{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;margin:0 0 6px}.an-ch h3{margin:0;font:400 24px/1.05 var(--fd);letter-spacing:.03em}.an-ch .note{margin:3px 0 0;font-size:12.5px}.an-ex{display:flex;gap:5px;flex:none}
.an-sv{overflow-x:auto;margin:0 -4px}.an-sv svg{display:block;width:100%;min-width:560px;height:auto!important;max-height:none!important;touch-action:manipulation}
.an-sv text{font:500 11px var(--fb),sans-serif;fill:var(--mute)}.an-sv .lb{font-weight:700;fill:var(--ink);font-size:11.5px}.an-sv .axt{font-weight:700;fill:var(--mute);font-size:11px;letter-spacing:.02em}
.an-sv .gr{stroke:var(--line);stroke-width:1}.an-sv .gr5{stroke:var(--mute);stroke-width:1;stroke-dasharray:3 4;opacity:.6}.an-sv .axl{stroke:var(--mute);stroke-width:1;opacity:.6}
.an-sv .qd{stroke:var(--accent);stroke-width:1.3;stroke-dasharray:5 4}.an-sv .qt{fill:var(--accent);font-weight:700;font-size:10.5px}.an-sv .tg{stroke:var(--ink);stroke-width:1;stroke-dasharray:2 4;opacity:.55}
.an-sv .dot{stroke:var(--card);stroke-width:.8;fill-opacity:.72}.an-sv .dot.dim{fill-opacity:.16}.an-sv .dot.hit{fill-opacity:1;stroke:var(--ink);stroke-width:2}
.an-sv .pl{fill:var(--ink);font-weight:700;font-size:10.5px;paint-order:stroke;stroke:var(--card);stroke-width:3px;stroke-linejoin:round}
.an-sv .ph0,.an-sv .ph2{fill:var(--ink);opacity:.045}.an-sv .phs{fill:var(--accent);opacity:.13}.an-sv .phl{font-weight:700;font-size:10px;letter-spacing:.1em;fill:var(--mute)}
.an-sv .wd{fill:var(--ink);stroke:var(--card);stroke-width:1}.an-d{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:baseline}.an-n{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:var(--ink);color:var(--bg);font-weight:800;font-size:11px;margin-right:6px}.an-sw b{margin-right:6px}.an-sv .swc{fill:var(--ink);stroke:var(--card);stroke-width:2}.an-sv .swt{fill:var(--bg);font-weight:800;font-size:11px}
.an-sv .star{fill:#F2B705;stroke:#7a5a00;stroke-width:.8}.an-sv .pn{font-size:11px;fill:var(--ink)}.an-sv .pb{font-weight:500;fill:var(--mute)}
.an-sv .an-hot{fill:none;stroke:var(--ink);stroke-width:2;pointer-events:none}
#an-tip{position:fixed;z-index:60;pointer-events:none;background:var(--ink);color:var(--bg);font:500 12.5px/1.4 var(--fb),sans-serif;padding:7px 10px;border-radius:9px;max-width:270px;box-shadow:0 8px 22px rgba(0,0,0,.28)}#an-tip em{display:block;font-style:normal;opacity:.7;font-size:11px;margin-top:3px}
.an-leg{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0 2px}.an-leg button{display:inline-flex;align-items:center;gap:6px}.an-leg button i{width:10px;height:10px;border-radius:50%;flex:none}.an-leg button small{color:var(--mute);font-weight:500}
.an-leg button.off{opacity:.4;text-decoration:line-through}.an-leg button[aria-pressed="true"]:not(.off){border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.an-mh{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 16px;align-items:center;background:linear-gradient(120deg,var(--night1),var(--night2));color:#fff;border-radius:16px;padding:12px 16px;margin:0 0 12px}
.an-mh b{display:block;font:400 26px/1 var(--fd);letter-spacing:.03em}.an-mh span{font-size:12.5px;opacity:.8}.an-ms{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}.an-ms span{display:inline-flex;align-items:center;gap:6px;font-size:14px;opacity:1}.an-ms span i{width:10px;height:10px;border-radius:50%;background:var(--c)}.an-ms b{display:inline;font:400 22px var(--fd)}.an-ms em{font-style:normal;color:var(--accent);font-weight:700;font-size:13px;width:100%}
.an-fow{display:grid;gap:6px;margin:8px 0 0;font-size:12.5px}.an-fow span{display:inline-block;margin:0 10px 0 0;font-weight:700}.an-fow small{font-weight:500;color:var(--mute)}
.an-pt th small,.an-pt td small{display:block;color:var(--mute);font-weight:500;font-size:11.5px}.an-pt th em{display:block;font-style:normal;font-size:11px;font-weight:700}.an-pt td b{font:400 20px var(--fd)}.an-pt tr.on{background:color-mix(in srgb,var(--accent) 14%,transparent)}
.an-sw{margin:8px 0 0;padding:0;list-style:none;display:grid;gap:4px;font-size:13px}.an-sw em{font-style:normal;font-weight:700}.an-sw small{color:var(--mute)}
.an-sum{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:4px;font-size:13px}.an-sum i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}.an-sum em{font-style:normal;font-weight:700;margin-left:4px}
.an-et td i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:7px;vertical-align:middle}.an-et small{color:var(--mute)}.an-et tr.on{background:color-mix(in srgb,var(--accent) 14%,transparent)}
.pos{color:#2E9E6B}.neg{color:#D64545}
`;document.head.appendChild(s)})();

