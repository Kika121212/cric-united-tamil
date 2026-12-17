/* ---- ui25: IPL 2027 XI Lab (More tab, men): drag-and-drop playing XI builder with live scoring, and the War Room squad analysis (SWOT by venue, venue fit, key numbers) ----
   Data: ps/ma.txt squads (final 2027 squads), APX.t ground tables, scout roles, players file styles, auction list styles for new players. */
const XL={t:'MI',v:'MI',m:'xi',f:'all',sel:null,S:{}};let XLD=null,xlDrag=null,xlToastT=0;
const XLK=s=>String(s||'').toLowerCase().replace(/[^a-z]/g,'');
const XLG=k=>APT[k]?APT[k][2]:k,XLC=k=>APT[k]?APT[k][0]:'#3A56C8';
const XLSLOT=['Opener','Opener','No. 3','No. 4','No. 5','No. 6','No. 7','No. 8','No. 9','No. 10','No. 11'];
const XLEP={'Powerplay hitter':1.5,'Top-order batter':2.4,'Anchor':3,'Middle-overs builder':4.4,'Finisher':6};
async function xlLoad(){if(XLD)return XLD;if(!APX)APX=(await ldPSF('a')).ap;await ldST();await ldPM();
 let SC=null,AU=null;try{SC=(await ld('scout')).scout}catch(e){}try{AU=(await ldPSF('auc')).auc}catch(e){}
 const BR={},WR={};if(SC)['bat','bowl'].forEach(q=>SC.ROLES[q].rows.forEach(r=>{(q==='bat'?BR:WR)[SC.names[r[0]]]=SC.ROLES[q].roles[r[1]]}));
 const AM=new Map();if(AU)AU.rows.forEach(r=>AM.set(XLK(r[2]),r));
 const T={},all=[];
 Object.entries(APX.squads).forEach(([k,t])=>{T[k]=t.p.map((p,i)=>{const[n,g,cat,wk,os,inf]=p,I=inf||{},s=g>=0?stOf(g):null,cs=g>=0&&PM?PM.names[g]:'',au=AM.get(XLK(n)),vn=I.vn,w=I.w;
  let ty=s&&s.type||'';if(!ty&&au&&au[4])ty=au[4];if(!ty&&cat!=='bat')ty='Pace';
  let hand=s&&s.hand||'';if(!hand&&au&&au[5])hand=au[5]==='LHB'?'Left':'Right';
  const v=vn?14*vn[1]/(vn[0]+12):0,vr=vn?14*vn[2]/(Math.min(vn[0],10)+8):0,bw=w?Math.max(0,w[0]):0,ww=w?Math.max(0,w[1]):0,
   sb=bw+ww>.05?bw/(bw+ww):cat==='bat'?1:cat==='bowl'?0:.5,br=BR[cs]||'',wr=WR[cs]||'',
   bowls=cat==='bowl'||(cat==='ar'&&((I.ov||0)>=6||!!wr||ww>.3||!w)),cons=I.tg?Math.min(1,(I.a||0)/I.tg):0;
  const P={cs,k,i,n,g,cat,wk:!!wk,os:!!os,I,ty,hand,age:s?stAge(s):0,cn:(s&&s.cn)||(au&&au[8])||(os?'Overseas':'India'),v,vr,sb,br,wr,bowls,cons,m:vn?vn[0]:0,has:!!vn,u:.5*v+.4*vr+.9*cons};
  P.ep=I.a>=4&&I.pos?I.pos:cat==='bowl'?9.5:cat==='ar'?6.5:(XLEP[br]||(wk?4.5:3.5));all.push(P);return P})});
 const rx=p=>(.55*p.v+.45*p.vr)*Math.min(1,(p.m+10)/40),xs=all.filter(p=>p.has).map(rx).sort((a,b)=>a-b);
 all.forEach(p=>{if(!p.has){p.r=0;return}const x=rx(p);let lo=0;while(lo<xs.length&&xs[lo]<x)lo++;p.r=Math.round(55+43*lo/Math.max(1,xs.length-1))});
 try{const RW=await anLoadRows(),C=RW.cols,ci=PM.comps.indexOf('IPL'),need=new Set(all.map(p=>p.g).filter(g=>g>=0)),A=new Map(),n=C.length,sum=(t,r)=>{for(let i=3;i<n;i++)t[i]+=r[i]},ob=a=>{const o={};C.forEach((c,i)=>o[c]=a[i]);return o};
  for(const r of RW.rows){if(!need.has(r[0]))continue;let o=A.get(r[0]);if(!o){o={ipl:new Array(n).fill(0),rec:new Array(n).fill(0),all:new Array(n).fill(0)};A.set(r[0],o)}if(r[1]===ci)sum(o.ipl,r);if(r[2]>=2025)sum(o.rec,r);sum(o.all,r)}
  all.forEach(p=>{const o=A.get(p.g);if(o)p.st={ipl:ob(o.ipl),rec:ob(o.rec),all:ob(o.all)}})}catch(e){}
 try{const DN=await dnaLoad();all.forEach(p=>{if(!p.cs)return;const b=DN.bat.idx.get(p.cs),w=DN.bowl.idx.get(p.cs);p.dB=b!=null?DN.bat.rows[b]:null;p.dW=w!=null?DN.bowl.rows[w]:null})}catch(e){}
 return XLD={T,all}}
const xlTag=p=>p.cat==='bowl'?(p.wr||(p.ty==='Spin'?'Spin bowler':'Pace bowler')):p.cat==='ar'?'All-rounder':p.wk?'Keeper-batter':(p.br||'Batter');
const xlSub=p=>p.cat==='bowl'?(p.ty||'Pace')+(p.hand==='Left'?' · LHB':''):p.cat==='ar'?[p.br,p.ty&&p.bowls?p.ty:''].filter(Boolean).join(' · ')||'Bats and bowls':[p.hand?p.hand+'-hand':'',p.wk&&p.br?p.br:''].filter(Boolean).join(' · ');
const xlCatL={bat:'BAT',ar:'AR',bowl:'BOWL'};
/* venue fit of a player at ground vk (same model as the auction planner's ground fit) */
const XLFC={};function xlFitF(vk){if(XLFC[vk])return XLFC[vk];const f=apFitFor(vk),c=new Map();return XLFC[vk]=p=>{if(c.has(p))return c.get(p);let x=0;if(p.g>=0){const a=f(p,'Top-order batter')[0],b=f(p,'Powerplay bowler')[0];x=p.cat==='bat'?a:p.cat==='bowl'?b:p.sb*a+(1-p.sb)*b}c.set(p,x);return x}}
function xlVenueLine(p,vk){const r=APX.t[vk].h.r.find(x=>x[0]===p.g);if(!r)return '';const[,bb,br,bo,wb,wc,ww]=r,o=[];if(bb>=30&&p.cat!=='bowl')o.push(`${br} runs at SR ${Math.round(br/bb*100)}`);if(wb>=30&&p.bowls)o.push(`${ww} wkts, econ ${(wc/wb*6).toFixed(1)}`);return o.join(' · ')}
/* best XI for a team at a ground: keeper, 6 more batters/all-rounders (one bowling all-rounder), 4 main bowlers with the ground's pace/spin mix, max 4 overseas */
function xlAuto(k,vk){const P=XLD.T[k],fit=xlFitF(vk),U=p=>p.u+.3*fit(p),xi=[],can=p=>!xi.includes(p)&&!(p.os&&xi.filter(q=>q.os).length>=4),srt=a=>a.slice().sort((a,b)=>U(b)-U(a));
 const kp=srt(P.filter(p=>p.wk&&p.cat!=='bowl'))[0];if(kp)xi.push(kp);
 const sp=apSpinOf(vk),bats=srt(P.filter(p=>p.cat!=='bowl')),batN=()=>xi.filter(p=>p.cat!=='bowl').length;
 const arB=bats.find(p=>p.cat==='ar'&&p.bowls&&can(p));
 bats.slice(0,5).forEach(p=>{if(batN()<6&&can(p))xi.push(p)});if(arB&&!xi.some(p=>p.cat==='ar'&&p.bowls)&&batN()<7)xi.push(arB);bats.forEach(p=>{if(batN()<7&&can(p))xi.push(p)});
 const sA=xi.filter(p=>p.cat==='ar'&&p.bowls&&p.ty==='Spin').length,pure=srt(P.filter(p=>p.cat==='bowl'));let nS=apCl(Math.round(5*sp)-sA,1,2);
 const pick=(isS,n)=>pure.filter(p=>(p.ty==='Spin')===isS&&can(p)).slice(0,n).forEach(p=>xi.push(p));pick(true,nS);pick(false,4-xi.filter(p=>p.cat==='bowl').length);
 pure.forEach(p=>{if(xi.filter(q=>q.cat==='bowl').length<4&&can(p))xi.push(p)});srt(P).forEach(p=>{if(xi.length<11&&can(p))xi.push(p)});
 xi.sort((a,b)=>a.ep-b.ep);const bo=xi.filter(p=>p.bowls).length,osn=xi.filter(p=>p.os).length,rest=srt(P.filter(p=>!xi.includes(p)&&!(p.os&&osn>=4)));
 const imp=(bo<=5?rest.find(p=>p.bowls):rest.find(p=>p.cat!=='bowl'))||rest[0]||null;return{xi,imp}}
/* averages of the ten best XIs at a ground: the yardstick for 50/100 */
const XLBC={};function xlBase(vk){if(XLBC[vk])return XLBC[vk];const fit=xlFitF(vk),rows=Object.keys(XLD.T).map(k=>{const{xi,imp}=xlAuto(k,vk);return xlRaw(xi,imp,fit)});
 const ms=f=>{const v=rows.map(r=>r[f]),m=v.reduce((a,b)=>a+b,0)/v.length;return[m,Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length)||1]};return XLBC[vk]={St:ms('St'),Fm:ms('Fm'),Ft:ms('Ft'),Ex:ms('Ex')}}
function xlRaw(X,imp,fit){const ip=imp?.5:0;return{St:X.reduce((a,p)=>a+p.v,0)+(imp?ip*imp.v:0),Fm:X.reduce((a,p)=>a+p.vr,0)+(imp?ip*imp.vr:0),Ft:X.length?X.reduce((a,p)=>a+fit(p),0)/X.length:0,Ex:X.reduce((a,p)=>a+Math.min(p.m,200)+3*Math.min(p.I.a||0,14),0)}}
function xlScore(k,vk,xi,imp){const X=xi.filter(Boolean),fit=xlFitF(vk),B=xlBase(vk),R=xlRaw(X,imp,fit),z=(x,b)=>apCl(Math.round(50+18*(x-b[0])/b[1]),1,99),sp=apSpinOf(vk);
 const bo=X.filter(p=>p.bowls),pace=bo.filter(p=>p.ty!=='Spin').length,spin=bo.filter(p=>p.ty==='Spin').length,mainB=X.filter(p=>p.cat==='bowl').length,batD=X.filter(p=>p.cat!=='bowl').length,kp=X.filter(p=>p.wk&&p.cat!=='bowl').length,
  top6=xi.slice(0,6).filter(Boolean),lh=top6.filter(p=>p.hand==='Left').length,os=X.filter(p=>p.os).length+(imp&&imp.os?1:0),tS=sp>=.45?2:1,ar=X.filter(p=>p.cat==='ar'&&p.bowls).length;
 const C=[];const ck=(id,ok,pts,txt,fix,part)=>C.push({id,ok:ok>=1,v:apCl(ok,0,1)*pts,pts,txt,fix,part});
 ck('kp',kp?1:0,20,kp?`Wicketkeeper: ${X.find(p=>p.wk&&p.cat!=='bowl').n}`:'No wicketkeeper','A wicketkeeper is a must. Drag one in.','b');
 ck('bo',bo.length>=6?1:bo.length>=5?.75:bo.length/6,20,`${bo.length} bowling options`,'Aim for six bowling options, so one bad day is covered.','b');
 ck('mb',mainB>=3&&mainB<=5?1:mainB===2||mainB===6?.5:0,10,`${mainB} specialist bowlers`,'Pick four specialist bowlers.','b');
 ck('pc',pace>=2?1:pace/2,10,`${pace} pace option${pace===1?'':'s'}`,'Two seamers are needed for the new ball and the death.','b');
 ck('sp',spin>=tS?1:spin/tS,10,`${spin} spin option${spin===1?'':'s'} (${XLG(vk)} wants ${tS})`,`${XLG(vk)} rewards ${tS} spinner${tS>1?'s':''}.`,'b');
 ck('lh',lh?1:0,10,lh?`${lh} left-hander${lh>1?'s':''} in the top six`:'No left-hander in the top six','A left-hander in the top six upsets the bowlers’ lines.','b');
 ck('bd',batD>=7?1:batD===6?.55:batD/9,15,`${batD} batters and all-rounders`,'Seven batters and all-rounders give batting depth.','b');
 ck('os',os>=4?1:os/4,5,`${os} of 4 overseas places`,'Use all four overseas places.','b');
 const O=(i,f)=>{const p=xi[i];return p&&f(p)},top=p=>p.cat!=='bowl'&&(['Powerplay hitter','Top-order batter','Anchor'].includes(p.br)||(p.I.a>=4&&p.I.pos&&p.I.pos<=3.2)),
  dev=X.length?X.reduce((a,p)=>a+Math.abs(xi.indexOf(p)+1-p.ep),0)/X.length:3,pp=Math.round((bo.filter(p=>p.wr==='Powerplay bowler'||p.wr==='Strike bowler').length+.5*bo.filter(p=>p.ty!=='Spin'&&p.wr!=='Powerplay bowler'&&p.wr!=='Strike bowler').length)*2)/2,dth=bo.filter(p=>p.wr==='Death bowler').length,mid=bo.filter(p=>p.wr==='Middle-overs controller'||p.ty==='Spin').length,
  fin=[3,4,5,6].some(i=>O(i,p=>p.br==='Finisher'||(p.I.a>=4&&p.I.pos>=5&&p.I.pos<=7&&p.cat!=='bowl'))),lowB=xi.slice(0,7).filter(p=>p&&p.cat==='bowl').length;
 ck('op',(O(0,top)?.5:0)+(O(1,top)?.5:0),10,'Openers are top-order batters','Open with two top-order batters or powerplay hitters.','c');
 ck('n3',O(2,top)?1:0,10,'No. 3 is a top-order batter','No. 3 should be a top-order batter.','c');
 ck('fn',fin?1:0,10,'A finisher at 5 to 7','Put a finisher between No. 5 and No. 7.','c');
 ck('lo',lowB?Math.max(0,1-lowB/2):1,10,lowB?`${lowB} specialist bowler${lowB>1?'s':''} batting in the top seven`:'Bowlers bat at 8 to 11','Move specialist bowlers down to 8 to 11.','c');
 ck('or',X.length?apCl(1-(dev-.6)/2.4,0,1):0,10,'Batting order matches where they usually bat',`Players are on average ${dev.toFixed(1)} places from where they batted in IPL 2026.`,'c');
 ck('nb',pp>=2?1:pp/2,10,`${pp} new-ball option${pp===1?'':'s'}`,'Two new-ball bowlers for the powerplay.','c');
 ck('dt',dth>=2?1:dth/2,15,`${dth} death bowler${dth===1?'':'s'}`,'Two death bowlers for overs 17 to 20.','c');
 ck('md',mid>=2?1:mid/2,10,`${mid} middle-overs option${mid===1?'':'s'}`,'Two middle-overs options (spin or cutters).','c');
 const impOk=imp?(bo.length<=5?(imp.bowls?1:.5):(imp.cat!=='bowl'?1:.6)):0;
 ck('im',impOk,15,imp?`Impact player ${imp.n} ${impOk>=1?'fills the gap':'is not the ideal type'}`:'No impact player',imp?(bo.length<=5?'With five or fewer bowling options, a bowler is the better impact pick.':'With six bowling options, a batter is the better impact pick.'):'Add a 12th player as the impact sub.','c');
 const sum=p=>Math.round(C.filter(c=>c.part===p).reduce((a,c)=>a+c.v,0)/C.filter(c=>c.part===p).reduce((a,c)=>a+c.pts,0)*100);
 const s={perf:z(R.St,B.St),form:z(R.Fm,B.Fm),bal:sum('b'),combo:sum('c'),venue:z(R.Ft,B.Ft),exp:z(R.Ex,B.Ex)};
 let tot=Math.round(.28*s.perf+.14*s.form+.2*s.bal+.16*s.combo+.12*s.venue+.1*s.exp);const full=X.length===11;if(!kp)tot=Math.min(tot,59);if(!full)tot=Math.round(tot*X.length/11);
 const win=apCl(50+100*((R.St-B.St[0])/14+.04*(R.Ft-B.Ft[0])),22,80);
 return{s,tot,win:Math.round(win),C,R,full,kp,os,bo:bo.length,pace,spin,n:X.length}}
const xlGrade=t=>t>=85?['S','#F2B705','Title-winning XI']:t>=75?['A','#1F9D6B','Play-off XI']:t>=62?['B','#2F6BEB','Competitive']:t>=48?['C','#E0A800','Needs work']:['D','#E5383B','Not ready'];
/* state per team */
function xlSt(k){if(XL.S[k])return XL.S[k];let o=null;try{o=JSON.parse(localStorage.getItem('xl1|'+k)||'null')}catch(e){}const P=XLD.T[k];
 if(!o||!Array.isArray(o.x)||o.x.length!==11){const A=xlAuto(k,XL.v||k);o={x:Array.from({length:11},(_,i)=>A.xi[i]?A.xi[i].i:-1),m:A.imp?A.imp.i:-1}}
 o.x=o.x.map(i=>i>=0&&i<P.length?i:-1);if(!(o.m>=0&&o.m<P.length))o.m=-1;return XL.S[k]=o}
const xlSave=k=>{try{localStorage.setItem('xl1|'+k,JSON.stringify(XL.S[k]))}catch(e){}};
const xlXI=k=>{const P=XLD.T[k],o=xlSt(k);return{xi:o.x.map(i=>i>=0?P[i]:null),imp:o.m>=0?P[o.m]:null}};
function xlQS(){const o=XLD&&XL.S[XL.t];let q='?t='+XL.t+(XL.v!==XL.t?'&v='+XL.v:'')+(XL.m!=='xi'?'&m='+XL.m:'');if(o&&XL.m==='xi')q+='&s='+o.x.join('.')+'_'+o.m;return q}
function xlReadHash(){const q=new URLSearchParams((location.hash.split('?')[1]||''));const t=q.get('t');if(t&&APT[t])XL.t=t;const v=q.get('v');XL.v=v&&APT[v]?v:XL.t;const m=q.get('m');if(m==='war'||m==='xi')XL.m=m;const s=q.get('s');if(s){const[a,b]=s.split('_'),x=a.split('.').map(Number);if(x.length===11&&x.every(n=>Number.isInteger(n)))XL.pend={k:XL.t,x,m:+b}}}
if(/^#\/(men\/)?more\/xi/.test(location.hash)){mk='xi';xlReadHash()}
const xlSync=()=>{if(view==='more'&&mk==='xi'){const h='#/men/more/xi'+xlQS();if(location.hash!==h)history.replaceState(null,'',h)}};
function xlToast(t){let e=$('#xl-toast');if(!e){e=document.createElement('div');e.id='xl-toast';document.body.appendChild(e)}e.textContent=t;e.className='show';clearTimeout(xlToastT);xlToastT=setTimeout(()=>e.className='',2200)}
/* placing players: slot 0..10, 'm' = impact, 'b' = bench */
function xlPlace(k,pi,to){const o=xlSt(k),P=XLD.T[k],p=P[pi],from=o.x.indexOf(pi)>=0?o.x.indexOf(pi):o.m===pi?'m':'b';if(from===to)return true;
 const at=to==='m'?o.m:to==='b'?-1:o.x[to],nx=o.x.slice();let nm=o.m;
 const setAt=(s,v)=>{if(s==='m')nm=v;else if(s!=='b')nx[s]=v};setAt(to,pi);setAt(from,from==='b'?-1:at);if(from==='b'&&at>=0){}
 const osn=nx.filter(i=>i>=0&&P[i].os).length+(nm>=0&&P[nm].os?1:0);if(osn>4){xlToast('Only four overseas players: '+p.n+' would make it '+osn+'.');return false}
 o.x=nx;o.m=nm;xlSave(k);return true}
function xlRemove(k,pi){const o=xlSt(k);o.x=o.x.map(i=>i===pi?-1:i);if(o.m===pi)o.m=-1;xlSave(k)}
function xlAddFirst(k,pi){const o=xlSt(k),p=XLD.T[k][pi];if(o.x.includes(pi)||o.m===pi){xlRemove(k,pi);return true}
 let s=-1;const want=p.cat==='bowl'?[7,8,9,10,6,5,4,3,2,1,0]:p.cat==='ar'?[5,6,4,3,7,2,1,0,8,9,10]:[0,1,2,3,4,5,6,7,8,9,10];for(const i of want)if(o.x[i]<0){s=i;break}
 if(s<0){if(o.m<0)s='m';else{xlToast('The XI and impact place are full. Drag onto a player to swap.');return false}}return xlPlace(k,pi,s)}
/* ---------- rendering ---------- */
function xlMini(p,n,isImp){if(!p)return `<div class="xl-empty"><b>${isImp?'⚡':n+1}</b><span>${isImp?'Impact player':XLSLOT[n]}</span><small>Drop a player</small></div>`;
 return `<div class="xl-card xl-in xl-tile" data-xp="${p.i}" style="--tc:${XLC(p.k)}"><div class="xl-tt"><span class="xl-no">${isImp?'⚡':n+1}</span><span class="xl-fl">${p.wk?'<i title="Wicketkeeper">🧤</i>':''}${p.os?'<i title="Overseas">✈︎</i>':''}</span>${xlRt(p)}</div><b class="xl-tn">${esc(p.n)}</b><small class="xl-tr">${esc(xlTag(p))}</small></div>`}
const xlRt=p=>p.has?`<span class="xl-rt ${p.r>=88?'g':p.r>=74?'s':'b'}">${p.r}</span>`:`<span class="xl-rt n">NEW</span>`;
function xlPitch(k,vk){const{xi,imp}=xlXI(k),sl=i=>`<div class="xl-slot${xi[i]?' on':''}" data-xs="${i}">${xlMini(xi[i],i)}</div>`,os=xi.filter(p=>p&&p.os).length+(imp&&imp.os?1:0),kp=xi.some(p=>p&&p.wk&&p.cat!=='bowl');
 return `<div class="xl-pitch" style="--tc:${XLC(k)}"><div class="xl-ph"><span><b>${esc(APT[k][1])}</b><small>Playing XI at ${esc(XLG(vk))}</small></span><span class="xl-pills"><em class="${os>4?'bad':''}">✈︎ ${os}/4</em><em class="${kp?'ok':'bad'}">🧤 ${kp?'Keeper in':'Need keeper'}</em></span></div>
 <div class="xl-grp"><h6>Top order</h6><div class="xl-row r3">${[0,1,2].map(sl).join('')}</div></div>
 <div class="xl-grp"><h6>Middle order and all-rounders</h6><div class="xl-row r4">${[3,4,5,6].map(sl).join('')}</div></div>
 <div class="xl-grp"><h6>Tail and bowlers</h6><div class="xl-row r4">${[7,8,9,10].map(sl).join('')}</div></div>
 <div class="xl-grp imp"><h6>⚡ Impact player · 12th</h6><div class="xl-slot imp${imp?' on':''}" data-xs="m">${xlMini(imp,0,true)}</div></div></div>`}
function xlBench(k,vk){const P=XLD.T[k],o=xlSt(k),fit=xlFitF(vk),F=XL.f,ls=P.filter(p=>F==='all'||(F==='wk'?p.wk:F==='os'?p.os:p.cat===F));
 const grp=[['bat','Batters'],['ar','All-rounders'],['bowl','Bowlers']],card=p=>{const at=o.x.indexOf(p.i),im=o.m===p.i,f=fit(p),vl=xlVenueLine(p,vk);
  return `<div class="xl-card xl-b${at>=0||im?' used':''}${XL.sel===p.i?' sel':''}" data-xp="${p.i}" tabindex="0" style="--tc:${XLC(k)}">${xlRt(p)}<div class="xl-nm"><b>${esc(p.n)}</b><small>${esc(xlTag(p))}${xlSub(p)?' · '+esc(xlSub(p)):''}</small>${vl?`<small class="vl">At ${esc(XLG(vk))}: ${esc(vl)}</small>`:''}</div><span class="xl-fl">${p.wk?'<i>🧤</i>':''}${p.os?'<i>✈︎</i>':''}${Math.abs(f)>=.5&&p.g>=0?`<i class="${f>0?'up':'dn'}" title="Venue fit">${f>0?'▲':'▼'}</i>`:''}${at>=0?`<u>#${at+1}</u>`:im?'<u>⚡</u>':''}</span></div>`};
 return `<div class="xl-bench" data-xs="b"><div class="xl-bh"><b>Squad · ${P.length}</b><small>Drag to the field, or tap a player then tap a place. Tap a player in the XI to send them back.</small></div>
 <div class="xl-seg">${[['all','All'],['bat','Bat'],['wk','Keepers'],['ar','All-rounders'],['bowl','Bowl'],['os','Overseas']].map(([v,l])=>`<button data-xlf="${v}" aria-pressed="${F===v}">${l}</button>`).join('')}</div>
 ${grp.map(([c,l])=>{const a=ls.filter(p=>p.cat===c).sort((a,b)=>b.r-a.r||a.n.localeCompare(b.n));return a.length?`<h6>${l}</h6>${a.map(card).join('')}`:''}).join('')}</div>`}
const xlBar=(l,v,c,h)=>`<div class="xl-bar" title="${esc(h||'')}"><span>${l}</span><i><u style="width:${v}%;background:${c}"></u></i><b>${v}</b></div>`;
function xlRing(v,c,sz){return `<div class="xl-ring" style="--p:${v};--c:${c};--sz:${sz||118}px"><b>${v}</b><small>/100</small></div>`}
function xlScoreHTML(k,vk){const{xi,imp}=xlXI(k),S=xlScore(k,vk,xi,imp),G=xlGrade(S.tot),A=xlAuto(k,vk),SA=xlScore(k,vk,A.xi,A.imp),d=S.win-50;
 const miss=S.C.filter(c=>!c.ok).sort((a,b)=>(b.pts-b.v)-(a.pts-a.v)).slice(0,3);
 return `<div class="xl-score" style="--tc:${XLC(k)}"><div class="xl-s1"><div class="xl-sh">${xlRing(S.tot,G[1])}<div><span class="xl-gr" style="--g:${G[1]}">${G[0]}</span><b>${G[2]}</b><small>${S.n<11?`${S.n} of 11 picked · `:''}${S.kp?'':'No keeper yet · '}Best XI by our model scores ${SA.tot}.</small></div></div>
 <div class="xl-win"><div><small>Win chance v an average IPL XI at ${esc(XLG(vk))}</small><b>${S.win}%</b><em class="${d>=0?'up':'dn'}">${d>=0?'+':'−'}${Math.abs(d)} pts</em></div><i><u style="width:${S.win}%"></u><s></s></i></div>
 ${xlBar('Performance',S.s.perf,'#2F6BEB','Wins above replacement of the XI over its T20 career, adjusted for opposition and sample size. 50 = an average IPL 2027 best XI.')}
 ${xlBar('Recent form',S.s.form,'#1F9D6B','The same, over each player’s last ten matches.')}
 ${xlBar('Squad balance',S.s.bal,'#7048E8','Keeper, bowling options, pace and spin for this ground, left-handers, batting depth, overseas places.')}
 ${xlBar('Combinations',S.s.combo,'#D9480F','Batting order, finisher, new-ball, middle and death bowling, and the impact pick.')}
 ${xlBar('Venue fit',S.s.venue,'#C2255C','How the XI has batted and bowled at this ground and at grounds that play like it.')}
 ${xlBar('Experience',S.s.exp,'#E0A800','T20 matches played and IPL 2026 appearances.')}</div>
 <div class="xl-s2"><div class="xl-ck">${S.C.map(c=>`<span class="${c.ok?'ok':'no'}">${c.ok?'✓':'✕'} ${esc(c.txt)}</span>`).join('')}</div>
 ${miss.length?`<div class="xl-tips"><b>To score higher</b>${miss.map(c=>`<p>${esc(c.fix)}</p>`).join('')}</div>`:`<div class="xl-tips"><b>Every box ticked.</b></div>`}
 <div class="xl-act"><button data-xla="auto">✨ Best XI for ${esc(XLG(vk))}</button><button data-xla="clear">Clear</button><button data-xla="png">⬇ Share image</button><button data-xla="link">🔗 Copy link</button></div>
 <details class="xl-how"><summary>How the points work</summary><p>Overall = performance 28% + form 14% + balance 20% + combinations 16% + venue fit 12% + experience 10%. Performance, form, venue fit and experience are measured against the best XI of all ten squads at the same ground, so 50 is an average IPL 2027 XI. Win chance turns the XI’s extra wins above replacement per 14 matches into a per-match edge. Without a wicketkeeper the score stops at 59. Player ratings (55 to 98) rank every squad player on career and recent value, discounted for players with fewer than 30 T20s; NEW means no T20 data yet.</p></details></div></div>`}
function xlTeams(){return `<div class="xl-teams">${Object.keys(APT).map(k=>`<button data-xlt="${k}" aria-pressed="${k===XL.t}" style="--tc:${APT[k][0]}" title="${esc(APT[k][1])}">${k}</button>`).join('')}</div>`}
function xlVenues(){return `<label class="xl-ven"><span>Venue</span><select data-xlv>${Object.keys(APT).map(k=>`<option value="${k}"${k===XL.v?' selected':''}>${esc(XLG(k))}${k===XL.t?' (home)':''}</option>`).join('')}</select></label>`}
async function rXL(body){if(!$('#xl25'))xlCSS();body.innerHTML='<p class="note">Loading the IPL 2027 squads…</p>';try{await xlLoad()}catch(e){body.innerHTML='<p class="note">The squad data could not be loaded.</p>';return}
 if(XL.pend&&XLD.T[XL.pend.k]){const P=XLD.T[XL.pend.k];XL.S[XL.pend.k]={x:XL.pend.x.map(i=>i>=0&&i<P.length?i:-1),m:XL.pend.m>=0&&XL.pend.m<P.length?XL.pend.m:-1};XL.pend=null}
 const k=XL.t;body.innerHTML=`<div id="xlroot" style="--tc:${XLC(k)}"><div class="xl-hero"><div><small>IPL 2027 · final squads</small><h3>XI Lab</h3><p>Pick your playing XI and impact player, see it scored live, then open the War Room for a deep look at every squad.</p></div><div class="xl-mode"><button data-xlm="xi" aria-pressed="${XL.m==='xi'}">🏏 Build XI</button><button data-xlm="war" aria-pressed="${XL.m==='war'}">🛡 War Room</button></div></div>
 <div class="xl-bar0">${xlTeams()}${xlVenues()}</div><div id="xl-main"></div></div>`;xlMain();xlSync()}
function xlMain(){const m=$('#xl-main');if(!m)return;const k=XL.t,vk=XL.v;if(XL.m==='war'){m.innerHTML=xlWar(k,vk);return}
 m.innerHTML=`<div class="xl-grid"><div class="xl-c1">${xlPitch(k,vk)}</div><div class="xl-c2">${xlScoreHTML(k,vk)}</div><div class="xl-c3">${xlBench(k,vk)}</div></div>`}
function xlRedraw(){const k=XL.t,vk=XL.v,a=document.querySelector('#xl-main .xl-c1'),b=document.querySelector('#xl-main .xl-c2'),c=document.querySelector('#xl-main .xl-c3');if(!a){xlMain();return}
 a.innerHTML=xlPitch(k,vk);b.innerHTML=xlScoreHTML(k,vk);const st=c.querySelector('.xl-bench')?c.querySelector('.xl-bench').scrollTop:0;c.innerHTML=xlBench(k,vk);const nb=c.querySelector('.xl-bench');if(nb)nb.scrollTop=st;xlSync()}
/* ---------- War Room ---------- */
function xlMetrics(vk){const fit=xlFitF(vk),out={};Object.keys(XLD.T).forEach(k=>{const P=XLD.T[k],{xi,imp}=xlAuto(k,vk),S=xlScore(k,vk,xi,imp),bench=P.filter(p=>!xi.includes(p)&&p!==imp).sort((a,b)=>b.u-a.u),
  sum=(a,f)=>a.reduce((s,p)=>s+f(p),0),bo=xi.filter(p=>p.bowls),tm=APT[k][1].split(' ')[0],
  M={k,xi,imp,S,str:sum(xi,p=>p.v),form:sum(xi,p=>p.vr),bat:sum(xi,p=>p.v*p.sb),bowl:sum(bo,p=>p.v*(1-p.sb)),
   pace:sum(bo.filter(p=>p.ty!=='Spin'),p=>p.v*(1-p.sb)),spin:sum(bo.filter(p=>p.ty==='Spin'),p=>p.v*(1-p.sb)),
   death:sum(bo.filter(p=>p.wr==='Death bowler'),p=>Math.max(.15,p.v*(1-p.sb))),ppb:sum(xi.filter(p=>p.br==='Powerplay hitter'||(p.cat!=='bowl'&&p.I.a>=4&&p.I.pos&&p.I.pos<=2.5)),p=>Math.max(.1,p.v*p.sb)),
   depth:sum(bench.slice(0,5),p=>p.v),fit:sum(xi,fit)/Math.max(1,xi.length),lh:xi.slice(0,7).filter(p=>p.hand==='Left').length,
   osd:(()=>{const t=sum(xi,p=>Math.max(0,p.v));return t?sum(xi.filter(p=>p.os),p=>Math.max(0,p.v))/t:0})(),
   age:(()=>{const a=xi.filter(p=>p.age);return a.length?a.reduce((s,p)=>s+p.age,0)/a.length:0})(),
   exp:sum(xi,p=>Math.min(p.m,250)),cont:xi.filter(p=>p.I.tm&&p.I.tm.split(' ')[0]===tm&&p.cons>=.5).length,
   kp:P.filter(p=>p.wk&&p.has).length,nod:P.filter(p=>!p.has).length,bench};out[k]=M});
 const keys=Object.keys(out),rk=(f,asc)=>{const s=keys.slice().sort((a,b)=>asc?out[a][f]-out[b][f]:out[b][f]-out[a][f]);s.forEach((k,i)=>{out[k]['r_'+f]=i+1})};
 ['str','form','bat','bowl','pace','spin','death','ppb','depth','fit','exp','cont','lh'].forEach(f=>rk(f));rk('osd',true);rk('age',true);
 keys.forEach(k=>out[k].tot=out[k].S.tot);rk('tot');return out}
const xlNames=(a,n)=>a.slice(0,n||3).map(p=>p.n).join(', ').replace(/, ([^,]*)$/,' and $1');
const xlOrd=n=>n+(n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][n%10]||'th');
const xlF=n=>Math.round(n).toLocaleString('en-IN'),xlD=(n,d)=>n==null||!isFinite(n)?'—':(+n).toFixed(d==null?1:d);
function xlBat(p,sc){const s=p.st&&p.st[sc];if(!s||s.balls<30)return null;const o=s.inn-s.no,b=s.f4+s.s6;return{runs:s.runs,avg:o>0?s.runs/o:null,sr:s.runs/s.balls*100,bpb:b?s.balls/b:null,s6:s.s6,balls:s.balls,inn:s.inn}}
function xlBowl(p,sc){const s=p.st&&p.st[sc];if(!s||s.bballs<36)return null;return{w:s.bw,econ:s.bruns/s.bballs*6,bsr:s.bw?s.bballs/s.bw:null,dot:s.bdots/s.bballs*100,balls:s.bballs}}
const xlSc=p=>p.st&&p.st.ipl&&p.st.ipl.balls+p.st.ipl.bballs>=120?'ipl':'all',xlScL=sc=>sc==='ipl'?'IPL ':'T20 ';
function xlBatTxt(p){const sc=xlBat(p,'ipl')&&xlBat(p,'ipl').balls>=120?'ipl':'all',b=xlBat(p,sc);if(!b)return '';return `${p.n} ${xlF(b.runs)} ${xlScL(sc)}runs, avg ${xlD(b.avg)}, SR ${xlD(b.sr,0)}${b.bpb?`, a boundary every ${xlD(b.bpb)} balls`:''}`}
function xlBowlTxt(p){const sc=xlBowl(p,'ipl')&&xlBowl(p,'ipl').balls>=120?'ipl':'all',b=xlBowl(p,sc);if(!b)return '';return `${p.n} ${b.w} ${xlScL(sc)}wickets, economy ${xlD(b.econ,2)}${b.bsr?`, a wicket every ${xlD(b.bsr,0)} balls`:''}`}
function xlRecTxt(p){const bt=xlBat(p,'rec'),bw=xlBowl(p,'rec');if(p.sb>=.5&&bt)return `${p.n} ${xlF(bt.runs)} runs at SR ${xlD(bt.sr,0)} since 2025`;if(bw)return `${p.n} ${bw.w} wickets at economy ${xlD(bw.econ,2)} since 2025`;if(bt)return `${p.n} ${xlF(bt.runs)} runs at SR ${xlD(bt.sr,0)} since 2025`;return ''}
const xlJ=(a,f,n)=>a.map(f).filter(Boolean).slice(0,n||2).join('; ');
function xlKeyNums(M,vk){const t7=M.xi.slice(0,7),bo=M.xi.filter(p=>p.bowls),sm=(a,f)=>a.reduce((x,p)=>x+(f(p)||0),0),S=(p,sc,k)=>p.st&&p.st[sc]?p.st[sc][k]:0,
  rB=sm(t7,p=>S(p,'rec','balls')),rBd=sm(t7,p=>S(p,'rec','f4')+S(p,'rec','s6')),wB=sm(bo,p=>S(p,'rec','bballs')),wR=sm(bo,p=>S(p,'rec','bruns')),H=new Map(APX.t[vk].h.r.map(r=>[r[0],r]));
 return{runs:sm(t7,p=>S(p,'ipl','runs')),wk:sm(bo,p=>S(p,'ipl','bw')),bpb:rBd?rB/rBd:null,econ:wB?wR/wB*6:null,six:sm(M.xi,p=>S(p,'rec','s6')),vr:sm(M.xi,p=>H.get(p.g)?H.get(p.g)[2]:0),vw:sm(M.xi,p=>H.get(p.g)?H.get(p.g)[6]:0)}}
const xlLB=p=>{const b=xlBat(p,'ipl');if(b&&b.balls>=200)return ` (${xlF(b.runs)} IPL runs)`;const a=xlBat(p,'all');return a&&a.balls>=200?` (${xlF(a.runs)} T20 runs)`:''},
 xlLW=p=>{const b=xlBowl(p,'ipl');if(b&&b.w>=10)return ` (${b.w} IPL wickets)`;const a=xlBowl(p,'all');return a&&a.w>=10?` (${a.w} T20 wickets)`:''},
 xlLead=(a,f)=>a.length?a[0].n+f(a[0])+(a[1]?' and '+a[1].n:''):'';
/* phase skills from Player DNA percentiles: bowl [pp control, middle control, death control, dots, wicket threat, boundary denial, death use], share [pp, mid, death]; bat [pp SR, middle SR, death SR, boundary %, rotation, staying power, finishing] */
function xlForm(p){const r=p.st&&p.st.rec,a=p.st&&p.st.all;if(!r||!a)return 0;let s=0,n=0;if(p.sb>=.4&&r.balls>=60&&a.balls>=250){s+=(r.runs/r.balls-a.runs/a.balls)*100/14;n++}if(p.sb<.6&&r.bballs>=72&&a.bballs>=300){s+=(a.bruns/a.bballs-r.bruns/r.bballs)*6/.75;n++}return n?s/n:0}
window._xldbg=()=>({XL,XLD,xlAuto,xlSkills,xlMetrics});
/* proven record 0-100: IPL wickets + economy (other T20s if the IPL sample is small); lets a proven bowler's name outweigh one noisy DNA percentile */
function xlRep(p){const st=p.st||{},i=st.ipl,a=st.all,cl=x=>Math.max(0,Math.min(1,x));if(i&&i.bballs>=300)return cl(i.bw/120)*60+cl((9.4-i.bruns/i.bballs*6)/2)*40;if(a&&a.bballs>=300)return .7*(cl(a.bw/200)*60+cl((8.6-a.bruns/a.bballs*6)/2)*40);return 0}
function xlSkills(xi){const bo=xi.filter(p=>p&&p.bowls),sh=(p,i)=>p.dW?p.dW[7][i]:0,
  W=(p,i)=>{if(!p.dW)return 30;const w=Math.min(1,(p.dW[1]||0)/600);return 45+(p.dW[2][i]-45)*w},
  L=(p,d)=>{const r=xlRep(p);return Math.max(d,(d+2*r)/3)},
  srt=a=>a.filter(x=>x[1]!=null).sort((x,y)=>y[1]-x[1]),q=(a,n,fl)=>{const wt=n===3?[.45,.35,.2]:n===2?[.6,.4]:[1],v=a.slice(0,n).map(x=>x[1]);while(v.length<n)v.push(fl);return v.reduce((s,x,i)=>s+x*wt[i],0)};
 const death=srt(bo.filter(p=>p.dW?(p.ty==='Spin'?sh(p,2)>=18:(sh(p,2)>=20||p.dW[6]===2||p.dW[6]===3)):p.ty!=='Spin').map(p=>[p,L(p,W(p,2))])),nb=srt(bo.filter(p=>p.dW?sh(p,0)>=22:p.ty!=='Spin').map(p=>[p,L(p,(W(p,0)+W(p,4))/2)])),
  spin=srt(bo.filter(p=>p.ty==='Spin').map(p=>[p,L(p,(W(p,1)+W(p,4)+W(p,3))/3)])),pace=srt(bo.filter(p=>p.ty!=='Spin').map(p=>[p,L(p,(Math.max(W(p,0),W(p,2))+W(p,4))/2)])),
  opn=srt(xi.slice(0,3).filter(p=>p&&p.cat!=='bowl'&&p.dB&&p.dB[7][0]>=25).map(p=>[p,p.dB[2][0]])),fin=srt(xi.slice(3,8).filter(p=>p&&p.cat!=='bowl'&&p.dB).map(p=>[p,(p.dB[2][2]+p.dB[2][6])/2]));
 const P=a=>a.map(x=>x[0]);return{death:{q:q(death,2,20),p:P(death)},nb:{q:q(nb,2,25),p:P(nb)},spin:{q:spin.length?q(spin,Math.min(2,Math.max(1,spin.length)),25):15,p:P(spin)},pace:{q:q(pace,3,25),p:P(pace)},ppb:{q:q(opn,2,30),p:P(opn)},fin:{q:q(fin,2,30),p:P(fin)}}}
function xlSWOT(k,vk,MM){const M=MM[k],T=APX.t[vk],H=T.home,all=Object.values(APX.t).map(t=>t.home),mn=f=>all.reduce((a,h)=>a+h[f],0)/all.length,fit=xlFitF(vk),xi=M.xi,bo=xi.filter(p=>p.bowls),g=XLG(vk),hm=vk===k?'their home ground '+g:g,
  top=(a,f)=>a.slice().sort((x,y)=>f(y)-f(x)),R=f=>M['r_'+f],S=[],W=[],O=[],TH=[],add=(L,z,h,t)=>L.push({z,h,t}),K=xlKeyNums(M,vk);
 const best=top(xi,p=>p.v),bats=top(xi.slice(0,7).filter(p=>p.cat!=='bowl'),p=>p.v*p.sb),pace=top(bo.filter(p=>p.ty!=='Spin'),p=>p.v*(1-p.sb)),spin=top(bo.filter(p=>p.ty==='Spin'),p=>p.v*(1-p.sb)),
  SKL=xlSkills(xi),dB=SKL.death.p,pace2=SKL.pace.p,spin2=SKL.spin.p,nbL=SKL.nb.p,finL=SKL.fin.p,opn=xi.slice(0,3).filter(p=>p&&p.cat!=='bowl'),pph=SKL.ppb.p.length?SKL.ppb.p:opn,
  hot=xi.filter(p=>xlForm(p)>=1).sort((a,b)=>xlForm(b)-xlForm(a)),cold=xi.filter(p=>xlForm(p)<=-1).sort((a,b)=>xlForm(a)-xlForm(b)),fitU=top(xi.filter(p=>p.g>=0&&xlVenueLine(p,vk)),fit),fitD=fitU.slice().reverse(),
  sp=apSpinOf(vk),spinG=sp>=.43,paceG=sp<=.36,dthG=H.dth>=mn('dth')*1.02,ppG=H.pp>=mn('pp')*1.02,bigG=H.f>=mn('f')+5,expT=top(xi,p=>p.m)[0],N=xlNames;
 const D={
  str:['A star-studded XI','A well-rounded XI','Short on match-winners','Quality is middle of the pack',`${N(best,3)} give them more match-winners than most sides.`,`Fewer proven match-winners than the top sides; ${N(best,2)} have to carry a lot.`],
  bat:['Batting is a big strength','The batting is solid','Batting lacks punch','The batting is average',`${xlLead(bats,xlLB)} lead a top seven that scores quickly and bats deep${bigG?`, ideal for a high-scoring ground like ${g}`:''}.`,`Beyond ${xlLead(bats,xlLB)}, the top seven may not post big totals${bigG?` on a ground like ${g} where par scores are high`:''}.`],
  pace:['A strong pace attack','Decent seam options','The pace attack is weak','Pace bowling is average',`${xlLead(pace2,xlLW)} give them real quality with the ball in hand${paceG?` and ${g} helps the seamers`:''}.`,pace2.length?`Beyond ${xlLead(pace2,xlLW)}, the seamers are not proven at this level${paceG?`, a problem at a seam-friendly ground like ${g}`:''}.`:'No front-line seamer in the best XI.'],
  nb:['New-ball bowling is a strength','Decent new-ball options','New-ball bowling is a worry','New-ball bowling is average',`${N(nbL,2)} can take early wickets and keep the powerplay quiet${ppG?`, important at ${hm} where the powerplay scores fast`:''}.`,nbL.length?`${N(nbL,2)} ${nbL.length>1?'have':'has'} not been a big threat with the new ball${ppG?`, and the powerplay scores fast at ${hm}`:''}.`:'Nobody in the XI regularly bowls with the new ball.'],
  spin:['A strong spin attack','Spin is covered','Spin is a weakness','Spin is average',`${xlLead(spin2,xlLW)} can control the middle overs and take wickets${spinG?`, and ${hm} suits spin`:''}.`,spin2.length?`${xlLead(spin2,xlLW)} ${spin2.length>1?'are the only spin options':'is the only spin option'}${spinG?`, at a ground where spin does a lot of the work`:''}.`:'No front-line spinner in the best XI.'],
  death:['Death bowling is a strength','Death overs are covered','Death bowling is a worry','Death bowling is average',`${xlLead(dB,xlLW)} can close out the last four overs${dthG?`, which matters at ${hm} where the death overs are expensive`:''}.`,dB.length?`${N(dB,2)} ${dB.length>1?'have':'has'} leaked runs at the death${dthG?`, and the last overs go for plenty at ${hm}`:''}.`:`No regular death bowler, so overs 17 to 20 could leak runs${dthG?` at ${hm}`:''}.`],
  ppb:['Powerplay hitters are a strength','Openers start well','Powerplay hitting is a weakness','Starts are average',`${N(pph,2)} can take the attack to the new ball${ppG?` at ${hm}, where the powerplay scores fast`:''}.`,`The openers ${N(opn,2)} tend to start slowly${ppG?` at a ground where the powerplay goes big`:''}.`],
  fin:['Strong finishers','Finishing is covered','Finishing is a worry','Finishing is average',`${N(finL,2)} can clear the ropes in the last five overs.`,finL.length?`${N(finL,2)} have not been big hitters at the death, so late acceleration could be a problem.`:'No proven finisher in the middle order.'],
  form:['Key players are in form','Form is steady','Key players are out of form','Form is mixed',`${N(hot,2)} ${hot.length>1?'have':'has'} been better than ever over the last two seasons.`,`${N(cold,2)} ${cold.length>1?'have':'has'} been below their usual level over the last two seasons.`],
  depth:['Strong bench','Cover in most roles','Thin bench','The bench is average',`${N(M.bench,2)} on the bench could start for most sides.`,`Little quality cover: after the XI, ${N(M.bench,2)} are the best options.`],
  fit:[`Built for ${g}`,`Comfortable at ${g}`,`Poor fit for ${g}`,`Mixed record at ${g}`,fitU.length?`${N(fitU,2)} have done well at ${g} before.`:`The XI's style suits ${g}.`,fitD.length?`${N(fitD.filter(p=>fit(p)<0).slice(0,2).length?fitD.filter(p=>fit(p)<0):fitD,2)} have struggled at ${g} and similar grounds.`:`Few of the XI have played much at ${g}.`],
  exp:['Big-match experience','An experienced core','An inexperienced XI','Experience is average',`A seasoned XI${expT?`; ${expT.n} alone has played ${xlF(expT.m)} T20s`:''}.`,'A young XI with little big-match experience.']};
 const QS={pace:SKL.pace.q,nb:SKL.nb.q,spin:SKL.spin.q,death:SKL.death.q,ppb:SKL.ppb.q,fin:SKL.fin.q},GD=f=>f in QS?QS[f]:f==='form'?(hot.length>=2&&cold.length<=1?75:cold.length>=2&&hot.length<=1?35:55):(11-R(f))*10-5,
 LVL=f=>f in QS?(QS[f]>=68?2:QS[f]<=45?0:1):f==='form'?(GD(f)>=75?2:GD(f)<=35?0:1):R(f)<=4?2:R(f)>=7?0:1;
 const used=new Set();Object.entries(D).forEach(([f,d])=>{const l=LVL(f),z=Math.abs(GD(f)-55)/10+(f==='str'?1.2:f==='death'||f==='spin'||f==='pace'?.4:0);if(l===2){used.add(f);add(S,z,d[0],d[4])}else if(l===0){used.add(f);add(W,z,d[2],d[5])}});
 if(M.S.bo>=6)add(S,1.6,`${M.S.bo} bowling options`,'Plenty of overs to share if one bowler has an off day.');if(M.S.bo<=5)add(W,2.2,`Only ${M.S.bo} bowling options`,'One expensive bowler leaves the captain with no spare overs.');
 if(M.lh>=3)add(S,1.2,`${M.lh} left-handers in the top seven`,`${N(xi.slice(0,7).filter(p=>p.hand==='Left'),3)} keep the bowlers changing their lines.`);if(M.lh===0)add(W,2,'No left-hander in the top seven','Bowlers can settle on one line all innings.');if(M.lh===1)add(W,.6,'Only one left-hander in the top seven',`${N(xi.slice(0,7).filter(p=>p.hand==='Left'),1)} is the only left-hander, so bowlers rarely have to change their line.`);
 const osT=top(xi.filter(p=>p.os),p=>p.v);if(R('osd')>=8)add(W,1.4,'Leans on overseas stars',`Much of the XI's value comes from ${N(osT,3)}.`);if(R('osd')<=2)add(S,1,'A strong Indian core',`${N(top(xi.filter(p=>!p.os),p=>p.v),3)} lead the side, so overseas availability matters less.`);
 if(M.cont>=8)add(S,1.1,'A settled core','Most of this XI played together last season, so roles are already set.');if(M.cont<=3)add(W,1.1,'A new-look XI','Few of the XI were regulars together last season, so roles need time to settle.');
 const fill=(L,good)=>Object.keys(D).filter(f=>!used.has(f)&&(good?GD(f)>=55:GD(f)<55)).sort((a,b)=>good?GD(b)-GD(a):GD(a)-GD(b)).forEach(f=>{if(L.length>=5)return;used.add(f);const d=D[f];add(L,.1,good?d[1]:d[3],good?d[4]:d[5])});
 fill(S,true);fill(W,false);
 /* logical watch-outs for strong sides that have few real weaknesses */
 if(W.length<4){const sq=XLD.T[k]||[],bw=top(bo,xlRep),r0=bw[0]?xlRep(bw[0]):0,r1=bw[1]?xlRep(bw[1]):0;
  if(r0>=85&&r1<=65)add(W,.3,`A lot rests on ${bw[0].n}`,`If ${bw[0].n} is injured or rested, ${N(bw.slice(1,3),2)} have to carry the attack.`);
  const kp=xi.find(p=>p.wk),wk2=sq.filter(p=>p.wk&&p!==kp);if(W.length<4&&kp&&!wk2.length)add(W,.25,'No back-up keeper',`If ${kp.n} misses a game, someone has to keep wicket out of position.`);
  const im=p=>p.st&&p.st.ipl?p.st.ipl.mat:0,osOut=top(sq.filter(p=>p.os&&!xi.includes(p)&&p!==M.imp&&im(p)>=30&&p.r>=84),p=>p.r),osIn=top(xi.filter(p=>p.os),p=>-p.r);
  if(W.length<4&&osOut[0]&&osIn[0])add(W,.2,`Overseas selection headache`,`Only four overseas places, so ${osOut[0].n} and ${osIn[0].n} are competing for the last spot.`);}
 /* opportunities */
 if(spinG&&LVL('spin')>=1)add(O,3,`${g} suits their spinners`,`Spin does a lot of the work here, and ${N(spin2,2)} can exploit it.`);
 if(paceG&&LVL('pace')>=1)add(O,3,`${g} rewards their seamers`,`Pace takes wickets here, good news for ${N(pace2,2)}.`);
 if(bigG&&R('bat')<=5)add(O,2.5,'A batting-friendly ground for a batting side',`Big totals are normal at ${g}, which suits ${N(bats,2)}.`);
 if(dthG&&LVL('death')===2)add(O,2,'Death overs decide games here',`Their death bowlers ${N(dB,2)} can win the close finishes.`);
 if(M.imp)add(O,2.2,`Impact sub: ${M.imp.n}`,M.imp.bowls?'An extra bowler they can bring in when the pitch helps the bowlers.':'An extra batter they can bring in for a chase or a collapse.');
 const yng=top(XLD.T[k].filter(p=>p.age&&p.age<=23&&p.has&&p.vr>.25),p=>p.vr);if(yng.length)add(O,2,`Young talent: ${N(yng,2)}`,`Aged ${yng.slice(0,2).map(p=>p.age).join(' and ')}, and in good recent form.`);
 const hidden=top(M.bench.filter(p=>p.g>=0&&xlVenueLine(p,vk)),fit).filter(p=>fit(p)>.6);if(hidden.length)add(O,1.8,`Horses for courses: ${N(hidden,2)}`,`${hidden.length>1?'Bench players':'A bench player'} with a good record at ${g}, worth a look for this game.`);
 const vf=Object.keys(APT).map(v=>[v,xlScore(k,v,...Object.values(xlAuto(k,v))).tot]).sort((a,b)=>b[1]-a[1]);add(O,1.4,`Best suited to ${XLG(vf[0][0])}`,`Of the ten IPL grounds, this squad fits ${XLG(vf[0][0])} best.`);
 const ins=apInsights(H,mn,vk);ins.slice(0,1).forEach(x=>{const t=x.txt.split(':').slice(1).join(':').trim().replace(/\s*\([^)]*\)/g,'');add(O,1,`Ground note: ${x.txt.split(':')[0]}`,t.charAt(0).toUpperCase()+t.slice(1))});
 /* threats */
 const rv=Object.values(MM).filter(x=>x.k!==k).sort((a,b)=>b.tot-a.tot);add(TH,rv[0].tot>M.tot?2.6:1.2,`${APT[rv[0].k][1]} set the bar`,`${N(top(rv[0].xi,p=>p.v),2)} make them the side to beat at ${g}.`);
 const trap=fitD.filter(p=>fit(p)<-.4);if(trap.length)add(TH,2.2,`Venue trap: ${N(trap,2)}`,`${trap.length>1?'Both have':'Has'} struggled at ${g} and similar grounds.`);
 if(spinG&&LVL('spin')===0)add(TH,2.4,`${g} favours spin, their weaker suit`,spin.length?`Spin bowls a lot here and ${N(spin2,2)} will need support.`:'Spin bowls a lot here and they have no front-line spinner.');
 if(paceG&&LVL('pace')===0)add(TH,2.4,`${g} favours pace, their weaker suit`,'Seamers do the damage here and their pace attack is not the strongest.');
 if(dthG&&LVL('death')===0)add(TH,2,`Expensive death overs at ${g}`,'The last four overs go for plenty here and their death bowling is a worry.');
 const old=xi.filter(p=>p.age>=35);if(old.length)add(TH,1.6,'An ageing core',`${N(old,2)} ${old.length>1?'are':'is'} 35 or older; workload over a long season is a risk.`);
 if(cold.length&&xlForm(cold[0])<=-1.3)add(TH,1.8,`Form dip: ${N(cold,2)}`,'They need to rediscover their best quickly.');
 const star=best[0],like=star&&XLD.T[k].filter(p=>p!==star&&p.cat===star.cat&&(star.cat!=='bowl'||p.ty===star.ty)).sort((a,b)=>b.v-a.v)[0];if(star&&(!like||like.v<star.v*.35))add(TH,1.7,`Too much on ${star.n}`,'No like-for-like replacement if injured or out of form.');
 const wk=['pace','spin','death'].filter(f=>LVL(f)===0).sort((a,b)=>GD(a)-GD(b))[0];if(wk){const lb={pace:'pace bowling',spin:'spin bowling',death:'death bowling'}[wk],bT=Object.values(MM).map(x=>[x,xlSkills(x.xi)[wk].q]).sort((a,b)=>b[1]-a[1])[0][0];add(TH,1.9,`Out-gunned in ${lb}`,`${APT[bT.k][1]} are much stronger here.`)}
 if(M.kp<=1)add(TH,1.5,'Keeper cover','Only one proven wicketkeeper in the squad.');
 const unk=xi.filter(p=>!p.has);if(unk.length)add(TH,1.4,`Unproven picks: ${N(unk,2)}`,'In the best XI with little T20 cricket behind them.');
 if(R('osd')>=6)add(TH,1.2,'Overseas availability',`${N(osT,2)} are central to the plan; injuries or late arrivals would hurt.`);
 if(H.ch>=mn('ch')+4&&R('bowl')>=6)add(TH,1.3,'Hard to defend here',`Chasing sides usually win at ${g}, and their attack may struggle to defend totals.`);
 if(H.ch<=mn('ch')-4&&R('bat')>=6)add(TH,1.3,'Hard to chase here',`Teams batting first usually win at ${g}, which asks a lot of their batting.`);
 const fin=L=>{const seen=new Set();return L.filter(x=>x.t).sort((a,b)=>b.z-a.z).filter(x=>!seen.has(x.h)&&seen.add(x.h)).slice(0,6)};
 const o=fin(O),t=fin(TH);[['Squad depth',`${N(M.bench,2)} give options when form dips.`],['Impact flexibility','Twelve players can shape each game.']].forEach(x=>{if(o.length<5)o.push({h:x[0],t:x[1]})});[['Long season','Injuries to key players will test the depth.'],['Rivals adapt','Opponents will plan for their best players.']].forEach(x=>{if(t.length<5)t.push({h:x[0],t:x[1]})});
 return{S:fin(S),W:fin(W),O:o,T:t,vf,K}}
/* Squad DNA reading: one plain point per radar axis */
function xlDNA(k,vk,MM){const M=MM[k],R=f=>M['r_'+f],lv=r=>r<=3?2:r<=7?1:0,top=(a,f)=>a.slice().sort((x,y)=>f(y)-f(x)),xi=M.xi,N=xlNames,g=XLG(vk),
  bats=top(xi.slice(0,7).filter(p=>p.cat!=='bowl'),p=>p.v*p.sb),bo=top(xi.filter(p=>p.bowls),p=>p.v*(1-p.sb)),hot=xi.filter(p=>xlForm(p)>=1).sort((a,b)=>xlForm(b)-xlForm(a)),cold=xi.filter(p=>xlForm(p)<=-1).sort((a,b)=>xlForm(a)-xlForm(b)),fit=xlFitF(vk),fu=top(xi.filter(p=>p.g>=0&&xlVenueLine(p,vk)),fit),bal=M.S.s.bal;
 const L=[['Batting',lv(R('bat')),[`One of the best batting units, led by ${N(bats,2)}.`,`A solid batting group around ${N(bats,2)}, without being the best.`,`Batting is the weak link; a lot rests on ${N(bats,1)}.`]],
  ['Bowling',(q=>q>=66?2:q<=45?0:1)((xlSkills(xi).pace.q+xlSkills(xi).spin.q+xlSkills(xi).death.q)/3),[`A top-class attack: ${N(bo,3)}.`,`A decent attack led by ${N(bo,2)}.`,`The bowling is the weak link beyond ${N(bo,1)}.`]],
  ['Form',hot.length>=2&&cold.length<=1?2:cold.length>=2&&hot.length<=1?0:1,[`In-form squad: ${N(hot,2)} are flying.`,hot.length?`Form is mixed; ${N(hot,1)} is going well${cold.length?` but ${N(cold,1)} has dipped`:''}.`:'Form is steady, with nobody far above or below their usual level.',`Form is a concern, with ${N(cold,2)} below their best.`]],
  ['Depth',lv(R('depth')),[`A deep squad: ${N(M.bench,2)} wait on the bench.`,`Reasonable cover, with ${N(M.bench,1)} the best of the reserves.`,`A thin bench; injuries to key players would hurt.`]],
  ['Balance',bal>=90?2:bal>=75?1:0,[`Very well balanced: keeper, ${M.S.bo} bowling options and both pace and spin.`,`Fairly balanced, with ${M.S.bo} bowling options.`,`Unbalanced: the XI has gaps in its make-up.`]],
  ['Venue fit',lv(R('fit')),[`Made for ${g}: ${fu.length?N(fu,2)+' have strong records here':'the style suits the ground'}.`,`A fair fit for ${g}.`,`Not a natural fit for ${g}; the side will have to adapt.`]]];
 return L.map(([h,l,t])=>({h,l,t:t[2-l]}))}
function xlRadar(k,MM){const ax=[['Batting','bat'],['Bowling','bowl'],['Form','form'],['Depth','depth'],['Balance',null],['Venue fit','fit']],M=MM[k],N=ax.length,cx=150,cy=135,R=100,
 vals=ax.map(([,f])=>f?(11-M['r_'+f])/10:M.S.s.bal/100),avg=ax.map(()=>.55),pt=(i,r)=>[cx+R*r*Math.sin(2*Math.PI*i/N),cy-R*r*Math.cos(2*Math.PI*i/N)],poly=a=>a.map((r,i)=>pt(i,r).map(x=>x.toFixed(1)).join(',')).join(' ');
 return `<svg viewBox="0 0 300 270" class="xl-radar" role="img" aria-label="Squad DNA radar">${[.25,.5,.75,1].map(r=>`<polygon points="${poly(Array(N).fill(r))}" fill="none" stroke="var(--line)" stroke-width="1"/>`).join('')}
 ${ax.map((a,i)=>{const[x,y]=pt(i,1),[lx,ly]=pt(i,1.2);return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/><text x="${lx}" y="${ly+4}" text-anchor="middle" font-size="11" fill="var(--mute)" font-family="var(--fb)" font-weight="700">${a[0]}</text>`}).join('')}
 <polygon points="${poly(avg)}" fill="none" stroke="var(--mute)" stroke-dasharray="4 4" stroke-width="1.2"/><polygon points="${poly(vals)}" fill="${XLC(k)}" fill-opacity=".35" stroke="${XLC(k)}" stroke-width="2.5"/>
 ${vals.map((r,i)=>{const[x,y]=pt(i,r);return `<circle cx="${x}" cy="${y}" r="4" fill="${XLC(k)}" stroke="#fff" stroke-width="1.5"/>`}).join('')}</svg>`}
function xlWar(k,vk){const MM=xlMetrics(vk),M=MM[k],W=xlSWOT(k,vk,MM),G=xlGrade(M.tot),rank=M.r_tot,tier=rank<=2?'Title favourites':rank<=4?'Contenders':rank<=7?'Play-off hopefuls':'Outsiders',H=APX.t[vk].home,sp=apSpinOf(vk);
 const lc=t=>{t=t.replace(/\s*[:(].*$/,'');return /^[A-Z][a-z]/.test(t)&&!/^(Royal|Chennai|Mumbai|Delhi|Kolkata|Punjab|Rajasthan|Sunrisers|Gujarat|Lucknow)/.test(t)?t.charAt(0).toLowerCase()+t.slice(1):t},verdict=`${tier}${W.S[0]?': '+lc(W.S[0].h):''}${W.W[0]?', but '+lc(W.W[0].h):''}.`;
 const K=W.K,avgK=f=>{const v=Object.values(MM).map(x=>xlKeyNums(x,vk)[f]).filter(x=>x!=null);return v.reduce((a,b)=>a+b,0)/v.length},
 keys=[[xlF(K.runs),'','IPL runs, top seven',`League average ${xlF(avgK('runs'))}`],[xlF(K.wk),'','IPL wickets, attack',`Shared by ${M.S.bo} bowling options`],[xlD(K.bpb),' balls','Per boundary',`Top seven, all T20 since 2025 (league ${xlD(avgK('bpb'))})`],[xlD(K.econ,2),'','Attack economy',`All T20 since 2025 (league ${xlD(avgK('econ'),2)})`],[xlF(K.vr),' runs',`Made at ${XLG(vk)}`,`and ${xlF(K.vw)} wickets by this XI`]];
 const Q=[['S','Strengths','#1F9D6B',W.S],['W','Weaknesses','#E5383B',W.W],['O','Opportunities','#2F6BEB',W.O],['T','Threats','#E0A800',W.T]];
 const vmax=Math.max(...W.vf.map(x=>x[1])),vmin=Math.min(...W.vf.map(x=>x[1]));
 return `<div class="xl-war" id="xl-war" style="--tc:${XLC(k)}">
 <div class="xl-vd"><div class="xl-vt"><small>War Room · ${esc(APT[k][1])} at ${esc(XLG(vk))}</small><h4>${esc(verdict)}</h4><p>Best XI score ${M.tot}/100 and a ${M.S.win}% win chance against an average IPL XI. Ground: first innings ${H.f.toFixed(0)}, spin share about ${Math.round(sp*100)}%, chasing sides win ${H.ch}%.</p></div>${xlRing(M.tot,G[1],104)}</div>
 <div class="xl-keys">${keys.map(x=>`<div><b>${x[0]}<em>${x[1]}</em></b><span>${x[2]}</span><small>${esc(x[3])}</small></div>`).join('')}</div>
 <div class="xl-wg"><div class="xl-dna"><h5>Squad DNA <em>against the other nine squads; dashed = league middle</em></h5>${xlRadar(k,MM)}<ul class="xl-dr">${xlDNA(k,vk,MM).map(d=>`<li class="l${d.l}"><b>${esc(d.h)}</b><span>${esc(d.t)}</span></li>`).join('')}</ul></div>
 <div class="xl-bxi"><h5>Best XI for ${esc(XLG(vk))}</h5><ol>${M.xi.map(p=>`<li><b>${esc(p.n)}</b>${p.wk?' 🧤':''}${p.os?' ✈︎':''}<small>${esc(xlTag(p))}</small>${xlRt(p)}</li>`).join('')}</ol>${M.imp?`<p class="xl-ip">⚡ Impact: <b>${esc(M.imp.n)}</b> <small>${esc(xlTag(M.imp))}</small></p>`:''}<button class="xl-go" data-xla="use">Open this XI in the builder →</button></div></div>
 <div class="xl-swot">${Q.map(([L,t,c,a])=>`<div class="xl-q" style="--q:${c}"><span class="xl-ql">${L}</span><h5>${t}</h5><ol>${a.map(x=>`<li><b>${esc(x.h)}</b><small>${esc(x.t)}</small></li>`).join('')}</ol></div>`).join('')}</div>
 <div class="xl-vf"><h5>Will the squad suit the venues? <em>best XI score at each IPL ground</em></h5>${W.vf.map(([v,s])=>`<div class="xl-vr${v===vk?' me':''}${v===k?' home':''}"><span>${esc(XLG(v))}${v===k?' <i>home</i>':''}</span><i><u style="width:${Math.round(20+80*(s-vmin)/Math.max(1,vmax-vmin))}%"></u></i><b>${s}</b></div>`).join('')}</div>
 <div class="xl-lg"><h5>League table at ${esc(XLG(vk))} <em>best XI score of every squad</em></h5>${Object.values(MM).sort((a,b)=>b.tot-a.tot).map((x,i)=>`<button class="xl-lr${x.k===k?' me':''}" data-xlt="${x.k}" style="--tc:${XLC(x.k)}"><span>${i+1}</span><b>${x.k}</b><i><u style="width:${x.tot}%"></u></i><em>${x.tot}</em></button>`).join('')}</div>
 <div class="xl-act"><button data-xla="pngw">⬇ Download all 4 Instagram images (zip)</button><button data-xla="link">🔗 Copy link</button></div>
 <p class="note">Rankings compare the best XI each squad can field at the chosen ground, built the same way for all ten (keeper, six batters and all-rounders, four bowlers with the ground’s pace and spin mix, up to four overseas). Values are wins above replacement from Cricsheet ball-by-ball data; ground fit uses the planner’s venue model. Change the venue to see how the picture shifts.</p></div>`}
/* ---------- share images (1080 × 1350, Instagram portrait) ---------- */
function xlCanvas(){const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d'),cs=getComputedStyle(document.documentElement),fd=(cs.getPropertyValue('--fd')||'sans-serif').trim(),fb=(cs.getPropertyValue('--fb')||'sans-serif').trim();
 const g=x.createLinearGradient(0,0,1080,1350);g.addColorStop(0,'#0C0F33');g.addColorStop(.6,'#1B1150');g.addColorStop(1,'#2A1466');x.fillStyle=g;x.fillRect(0,0,1080,1350);return{c,x,fd,fb}}
function xlWrap(x,t,X,Y,w,lh,max){const ws=String(t).split(' ');let l='',n=0;for(const q of ws){const tt=l?l+' '+q:q;if(x.measureText(tt).width>w&&l){x.fillText(l,X,Y+n*lh);n++;l=q;if(max&&n>=max)return n}else l=tt}if(l){x.fillText(l,X,Y+n*lh);n++}return n}
function xlFoot(x,fb){x.fillStyle='rgba(255,255,255,.55)';x.font=`600 24px ${fb}`;x.textAlign='left';x.fillText('Cric United Tamil · T20 Universe',60,1310);x.textAlign='right';x.fillText('Data: Cricsheet',1020,1310);x.textAlign='left'}
function xlDL(c,name){c.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)},'image/png')}
async function xlPNG(k,vk){try{await document.fonts.ready}catch(e){}const{c,x,fd,fb}=xlCanvas(),{xi,imp}=xlXI(k),S=xlScore(k,vk,xi,imp),G=xlGrade(S.tot),tc=XLC(k);
 x.fillStyle=tc;x.fillRect(0,0,1080,14);x.fillStyle='#F2B705';x.font=`700 26px ${fb}`;x.fillText('IPL 2027 · MY PLAYING XI',60,80);x.fillStyle='#fff';let fz=88;do{x.font=`${fz}px ${fd}`;fz-=4}while(x.measureText(APT[k][1].toUpperCase()).width>760&&fz>40);x.fillText(APT[k][1].toUpperCase(),60,170);
 x.font=`600 28px ${fb}`;x.fillStyle='rgba(255,255,255,.75)';x.fillText('at '+XLG(vk),60,215);
 x.beginPath();x.arc(930,150,92,0,Math.PI*2);x.fillStyle='rgba(255,255,255,.08)';x.fill();x.lineWidth=16;x.strokeStyle='rgba(255,255,255,.15)';x.beginPath();x.arc(930,150,84,0,Math.PI*2);x.stroke();x.strokeStyle=G[1];x.beginPath();x.arc(930,150,84,-Math.PI/2,-Math.PI/2+Math.PI*2*S.tot/100);x.stroke();
 x.fillStyle='#fff';x.textAlign='center';x.font=`76px ${fd}`;x.fillText(S.tot,930,172);x.font=`700 20px ${fb}`;x.fillText('GRADE '+G[0],930,268);x.textAlign='left';
 xi.forEach((p,i)=>{const y=286+i*64;x.fillStyle=i%2?'rgba(255,255,255,.04)':'rgba(255,255,255,.08)';x.fillRect(60,y,960,58);x.fillStyle=tc;x.fillRect(60,y,8,58);x.fillStyle='#F2B705';x.font=`42px ${fd}`;x.fillText(String(i+1),88,y+44);
  x.fillStyle='#fff';x.font=`700 32px ${fb}`;x.fillText(p?p.n+(p.wk?'  (wk)':'')+(p.os?'  ✈':''):'—',150,y+40);if(p){x.fillStyle='rgba(255,255,255,.6)';x.font=`600 22px ${fb}`;x.textAlign='right';x.fillText(xlTag(p)+(p.has?'  ·  '+p.r:''),1000,y+38);x.textAlign='left'}});
 const y0=286+11*64+6;x.fillStyle='rgba(242,183,5,.16)';x.fillRect(60,y0,960,58);x.fillStyle='#F2B705';x.font=`700 30px ${fb}`;x.fillText('⚡ IMPACT:  '+(imp?imp.n:'—'),88,y0+40);
 const bars=[['Performance',S.s.perf],['Form',S.s.form],['Balance',S.s.bal],['Combos',S.s.combo],['Venue fit',S.s.venue],['Experience',S.s.exp]];bars.forEach((b,i)=>{const X=60+(i%3)*325,Y=y0+96+Math.floor(i/3)*66;x.fillStyle='rgba(255,255,255,.7)';x.font=`700 22px ${fb}`;x.fillText(b[0].toUpperCase(),X,Y);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(X,Y+14,250,14);x.fillStyle='#F2B705';x.fillRect(X,Y+14,250*b[1]/100,14);x.fillStyle='#fff';x.font=`32px ${fd}`;x.fillText(String(b[1]),X+262,Y+30)});
 x.fillStyle='#fff';x.font=`700 26px ${fb}`;x.fillText(`Win chance v an average IPL XI: ${S.win}%`,60,1268);xlFoot(x,fb);xlDL(c,`xi-${k}-${vk}.png`)}
function xlHead(x,fd,fb,k,vk,tag){const tc=XLC(k);x.fillStyle=tc;x.fillRect(0,0,1080,14);x.fillStyle='#F2B705';x.font=`700 26px ${fb}`;x.fillText('IPL 2027 · WAR ROOM · '+XLG(vk).toUpperCase(),60,78);
 x.fillStyle='#fff';let fz=84;do{x.font=`${fz}px ${fd}`;fz-=4}while(x.measureText(APT[k][1].toUpperCase()).width>960&&fz>40);x.fillText(APT[k][1].toUpperCase(),60,160);x.fillStyle='rgba(255,255,255,.75)';x.font=`700 28px ${fb}`;x.fillText(tag,60,205)}
function xlBox(x,fd,fb,X,Y,w,h,L,title,col,items){x.fillStyle='rgba(255,255,255,.06)';x.fillRect(X,Y,w,h);x.fillStyle=col;x.fillRect(X,Y,w,8);x.save();x.globalAlpha=.16;x.font=`170px ${fd}`;x.textAlign='right';x.fillText(L,X+w-20,Y+170);x.restore();
 x.fillStyle=col;x.font=`700 30px ${fb}`;x.fillText(title,X+28,Y+58);let y=Y+108;for(const it of items){if(y>Y+h-40)break;x.fillStyle=col;x.fillRect(X+28,y-16,10,10);x.fillStyle='#fff';x.font=`700 27px ${fb}`;const n=xlWrap(x,it.h,X+52,y,w-80,32,2);y+=n*32+2;
  x.fillStyle='rgba(255,255,255,.68)';x.font=`500 21px ${fb}`;const m=xlWrap(x,it.t,X+52,y,w-80,27,y+54>Y+h-20?1:2);y+=m*27+22}}
function xlRadarC(x,fb,k,MM,cx,cy,R){const ax=[['BATTING','bat'],['BOWLING','bowl'],['FORM','form'],['DEPTH','depth'],['BALANCE',null],['VENUE FIT','fit']],M=MM[k],N=6,v=ax.map(([,f])=>f?(11-M['r_'+f])/10:M.S.s.bal/100),pt=(i,r)=>[cx+R*r*Math.sin(2*Math.PI*i/N),cy-R*r*Math.cos(2*Math.PI*i/N)],path=a=>{x.beginPath();a.forEach((r,i)=>{const[p,q]=pt(i,r);i?x.lineTo(p,q):x.moveTo(p,q)});x.closePath()};
 x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=2;[.25,.5,.75,1].forEach(r=>{path(Array(N).fill(r));x.stroke()});ax.forEach((a,i)=>{const[p,q]=pt(i,1);x.beginPath();x.moveTo(cx,cy);x.lineTo(p,q);x.stroke();const[lx,ly]=pt(i,1.17);x.fillStyle='rgba(255,255,255,.85)';x.font=`700 24px ${fb}`;x.textAlign='center';x.fillText(a[0],lx,ly+8)});x.textAlign='left';
 x.setLineDash([8,8]);x.strokeStyle='rgba(255,255,255,.45)';path(Array(N).fill(.55));x.stroke();x.setLineDash([]);path(v);x.fillStyle=XLC(k)+'99';x.fill();x.strokeStyle='#F2B705';x.lineWidth=4;x.stroke();v.forEach((r,i)=>{const[p,q]=pt(i,r);x.beginPath();x.arc(p,q,8,0,Math.PI*2);x.fillStyle='#F2B705';x.fill()})}
const XLCRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function xlZip(files){const enc=new TextEncoder(),out=[],cen=[];let off=0;const u16=v=>[v&255,v>>8&255],u32=v=>[v&255,v>>8&255,v>>16&255,v>>>24&255];
 for(const f of files){const nm=enc.encode(f.n),d=f.d;let c=0xFFFFFFFF;for(let i=0;i<d.length;i++)c=XLCRC[(c^d[i])&255]^(c>>>8);c=(c^0xFFFFFFFF)>>>0;
  const h=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0)]);out.push(h,nm,d);
  cen.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);off+=h.length+nm.length+d.length}
 const cs=cen.reduce((a,b)=>a+b.length,0),end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cs),...u32(off),...u16(0)]);return new Blob([...out,...cen,end],{type:'application/zip'})}
async function xlPNGW(k,vk){try{await document.fonts.ready}catch(e){}const MM=xlMetrics(vk),M=MM[k],W=xlSWOT(k,vk,MM),files=[];
 {const{c,x,fd,fb}=xlCanvas();xlHead(x,fd,fb,k,vk,'SQUAD DNA');xlRadarC(x,fb,k,MM,540,505,230);const dn=xlDNA(k,vk,MM),col=['#E5383B','#F2B705','#1F9D6B'];let y=850;dn.forEach(d=>{x.fillStyle=col[d.l];x.fillRect(60,y-20,12,12);x.font=`700 25px ${fb}`;x.fillText(d.h.toUpperCase(),84,y-8);x.fillStyle='#fff';x.font=`500 23px ${fb}`;const n=xlWrap(x,d.t,270,y-8,750,28,2);y+=Math.max(1,n)*28+14});xlFoot(x,fb);files.push([c,`${k}-${vk}-0-squad-dna.png`])}
 {const{c,x,fd,fb}=xlCanvas();xlHead(x,fd,fb,k,vk,'STRENGTHS & WEAKNESSES');xlBox(x,fd,fb,60,240,960,500,'S','STRENGTHS','#1F9D6B',W.S.slice(0,5));xlBox(x,fd,fb,60,760,960,500,'W','WEAKNESSES','#E5383B',W.W.slice(0,5));xlFoot(x,fb);files.push([c,`${k}-${vk}-1-strengths-weaknesses.png`])}
 {const{c,x,fd,fb}=xlCanvas();xlHead(x,fd,fb,k,vk,'OPPORTUNITIES & THREATS');xlBox(x,fd,fb,60,240,960,500,'O','OPPORTUNITIES','#2F6BEB',W.O.slice(0,5));xlBox(x,fd,fb,60,760,960,500,'T','THREATS','#E0A800',W.T.slice(0,5));xlFoot(x,fb);files.push([c,`${k}-${vk}-2-opportunities-threats.png`])}
 {const{c,x,fd,fb}=xlCanvas();xlHead(x,fd,fb,k,vk,'WILL THE SQUAD SUIT THE VENUES?');const vf=W.vf,mx=Math.max(...vf.map(v=>v[1])),mi=Math.min(...vf.map(v=>v[1]));
  x.fillStyle='rgba(255,255,255,.7)';x.font=`500 23px ${fb}`;x.fillText('Best XI score out of 100 at each IPL ground',60,250);
  vf.forEach(([v,sc],i)=>{const y=290+i*78,hm=v===k,w=Math.round(140+520*(sc-mi)/Math.max(1,mx-mi));x.fillStyle=hm?'rgba(242,183,5,.14)':'rgba(255,255,255,.05)';x.fillRect(60,y,960,66);
   x.fillStyle='#fff';x.font=`700 27px ${fb}`;x.fillText(XLG(v)+(hm?'  (home)':''),84,y+42);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(390,y+24,540,20);x.fillStyle=i===0?'#1F9D6B':i===vf.length-1?'#E5383B':hm?'#F2B705':XLC(k);x.fillRect(390,y+24,Math.min(540,w*540/660),20);
   x.fillStyle='#fff';x.font=`44px ${fd}`;x.textAlign='right';x.fillText(String(sc),1000,y+50);x.textAlign='left'});
  const b=vf[0],wst=vf[vf.length-1];x.fillStyle='#fff';x.font=`700 25px ${fb}`;xlWrap(x,`Best fit: ${XLG(b[0])} (${b[1]}). Toughest: ${XLG(wst[0])} (${wst[1]}).`,60,1092,960,32,2);
  x.fillStyle='rgba(255,255,255,.7)';x.font=`500 21px ${fb}`;xlWrap(x,'The best XI is rebuilt for each ground (pace and spin mix, venue records), then scored on quality, form, balance, combinations, venue fit and experience.',60,1170,960,28,3);xlFoot(x,fb);files.push([c,`${k}-${vk}-3-venues.png`])}
 const parts=[];for(const[c,n]of files)parts.push({n,d:new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer())});const z=xlZip(parts),a=document.createElement('a');a.href=URL.createObjectURL(z);a.download=`${k}-${XLG(vk).replace(/\s+/g,'-')}-war-room.zip`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);xlToast(files.length+' images downloaded in one zip file.')}
/* ---------- events ---------- */
document.addEventListener('click',async e=>{const r=e.target.closest('#xlroot');if(!r)return;let b;
 if(b=e.target.closest('[data-xlm]')){XL.m=b.dataset.xlm;r.querySelectorAll('[data-xlm]').forEach(x=>x.setAttribute('aria-pressed',x===b));xlMain();xlSync();return}
 if(b=e.target.closest('[data-xlt]')){const k=b.dataset.xlt;if(XL.v===XL.t)XL.v=k;XL.t=k;XL.sel=null;const body=$('#more .body');rXL(body);if(XL.m==='war')r.scrollIntoView&&0;return}
 if(b=e.target.closest('[data-xlf]')){XL.f=b.dataset.xlf;xlRedraw();return}
 if(b=e.target.closest('[data-xla]')){const a=b.dataset.xla,k=XL.t;
  if(a==='auto'){const A=xlAuto(k,XL.v);XL.S[k]={x:A.xi.map(p=>p.i).concat(Array(11).fill(-1)).slice(0,11),m:A.imp?A.imp.i:-1};xlSave(k);xlRedraw();xlToast('Best XI for '+XLG(XL.v)+' loaded.')}
  else if(a==='clear'){XL.S[k]={x:Array(11).fill(-1),m:-1};xlSave(k);xlRedraw()}
  else if(a==='use'){const A=xlAuto(k,XL.v);XL.S[k]={x:A.xi.map(p=>p.i).concat(Array(11).fill(-1)).slice(0,11),m:A.imp?A.imp.i:-1};xlSave(k);XL.m='xi';r.querySelectorAll('[data-xlm]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.xlm==='xi'));xlMain();xlSync();r.scrollIntoView({behavior:'smooth'})}
  else if(a==='png')xlPNG(k,XL.v);else if(a==='pngw')xlPNGW(k,XL.v);
  else if(a==='link'){xlSync();const u=location.href;try{await navigator.clipboard.writeText(u);xlToast('Link copied.')}catch(er){prompt('Copy this link',u)}}return}
 if(xlDrag&&xlDrag.moved)return;
 const card=e.target.closest('.xl-card'),slot=e.target.closest('[data-xs]');
 if(card&&card.classList.contains('xl-b')){const pi=+card.dataset.xp;if(XL.sel===pi){XL.sel=null;xlRedraw();return}const o=xlSt(XL.t);if(o.x.includes(pi)||o.m===pi){xlRemove(XL.t,pi);XL.sel=null;xlRedraw();return}XL.sel=pi;if(innerWidth>=1024){xlAddFirst(XL.t,pi);XL.sel=null}xlRedraw();return}
 if(slot&&slot.dataset.xs!=='b'){const s=slot.dataset.xs==='m'?'m':+slot.dataset.xs;if(XL.sel!=null){xlPlace(XL.t,XL.sel,s);XL.sel=null;xlRedraw();return}if(card){const pi=+card.dataset.xp;xlRemove(XL.t,pi);xlRedraw()}}});
document.addEventListener('change',e=>{const s=e.target.closest('[data-xlv]');if(!s)return;XL.v=s.value;xlMain();xlSync()});
document.addEventListener('keydown',e=>{const c=e.target.closest&&e.target.closest('#xlroot .xl-card.xl-b');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();xlAddFirst(XL.t,+c.dataset.xp);xlRedraw()}});
/* drag and drop with pointer events: mouse drags at once, touch after a short press */
document.addEventListener('pointerdown',e=>{const card=e.target.closest('#xlroot .xl-card');if(!card||e.button>0)return;const pi=+card.dataset.xp,d={pi,card,x0:e.clientX,y0:e.clientY,moved:false,on:e.pointerType==='mouse',id:e.pointerId};xlDrag=d;
 if(!d.on)d.t=setTimeout(()=>{if(xlDrag===d&&!d.moved){d.on=true;xlStart(d,e.clientX,e.clientY);navigator.vibrate&&navigator.vibrate(15)}},230)});
function xlStart(d,x,y){const g=d.card.cloneNode(true);g.classList.add('xl-ghost');g.style.width=d.card.offsetWidth+'px';document.body.appendChild(g);d.g=g;d.moved=true;d.card.classList.add('drag');document.body.classList.add('xl-dragging');xlMove(d,x,y)}
function xlMove(d,x,y){d.g.style.transform=`translate(${x-d.g.offsetWidth/2}px,${y-24}px) rotate(-2deg)`;d.g.style.display='none';const el=document.elementFromPoint(x,y);d.g.style.display='';const s=el&&el.closest('#xlroot [data-xs]');document.querySelectorAll('.xl-over').forEach(q=>q!==s&&q.classList.remove('xl-over'));if(s)s.classList.add('xl-over');d.over=s}
document.addEventListener('pointermove',e=>{const d=xlDrag;if(!d)return;const dx=e.clientX-d.x0,dy=e.clientY-d.y0;if(!d.moved){if(Math.hypot(dx,dy)<6)return;if(!d.on){clearTimeout(d.t);xlDrag=null;return}xlStart(d,e.clientX,e.clientY)}else xlMove(d,e.clientX,e.clientY)});
document.addEventListener('touchmove',e=>{if(xlDrag&&xlDrag.moved)e.preventDefault()},{passive:false});
const xlEnd=e=>{const d=xlDrag;if(!d)return;clearTimeout(d.t);if(d.moved){const s=d.over;d.g&&d.g.remove();d.card.classList.remove('drag');document.body.classList.remove('xl-dragging');document.querySelectorAll('.xl-over').forEach(q=>q.classList.remove('xl-over'));
  if(s&&e.type==='pointerup'){const t=s.dataset.xs;if(t==='b')xlRemove(XL.t,d.pi);else xlPlace(XL.t,d.pi,t==='m'?'m':+t);XL.sel=null;xlRedraw()}setTimeout(()=>{xlDrag=null},0)}else xlDrag=null};
document.addEventListener('pointerup',xlEnd);document.addEventListener('contextmenu',e=>{if(e.target.closest('#xlroot .xl-card'))e.preventDefault()});document.addEventListener('pointercancel',xlEnd);
function xlCSS(){const s=document.createElement('style');s.id='xl25';s.textContent=`
#xlroot{--xg:#F2B705;font-family:var(--fb)}#xlroot h5,#xlroot h6{margin:0}
.xl-hero{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;padding:22px 22px 18px;border-radius:22px;color:#fff;background:radial-gradient(120% 140% at 100% 0,color-mix(in srgb,var(--tc) 70%,transparent),transparent 60%),linear-gradient(125deg,var(--night1),var(--night2));position:relative;overflow:hidden;margin-bottom:12px}
.xl-hero:after{content:"";position:absolute;right:-40px;bottom:-60px;width:220px;height:220px;border-radius:50%;border:26px solid rgba(255,255,255,.06)}
.xl-hero small{font:700 12px var(--fb);letter-spacing:.14em;text-transform:uppercase;color:var(--xg)}.xl-hero h3{font:400 56px/1 var(--fd);margin:4px 0 6px;letter-spacing:.02em}.xl-hero p{margin:0;max-width:520px;opacity:.82;font-size:14.5px}
.xl-mode{display:flex;background:rgba(255,255,255,.1);border-radius:999px;padding:4px;gap:4px;position:relative;z-index:1}.xl-mode button{border:0;border-radius:999px;padding:10px 18px;font:700 14px var(--fb);color:#fff;background:transparent;cursor:pointer}.xl-mode button[aria-pressed=true]{background:#fff;color:var(--night1)}
.xl-bar0{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:0 0 14px}.xl-teams{display:flex;gap:6px;flex-wrap:wrap;flex:1}
.xl-teams button{border:2px solid transparent;border-radius:12px;padding:8px 10px;min-width:52px;font:400 19px/1 var(--fd);letter-spacing:.04em;color:#fff;background:color-mix(in srgb,var(--tc) 78%,#000);cursor:pointer;opacity:.62;transition:.15s}.xl-teams button:hover{opacity:.9}.xl-teams button[aria-pressed=true]{opacity:1;border-color:var(--xg);transform:translateY(-2px);box-shadow:0 8px 18px -10px var(--tc)}
.xl-ven{display:flex;align-items:center;gap:8px;font:700 11px var(--fb);text-transform:uppercase;letter-spacing:.08em;color:var(--mute)}.xl-ven select{font:600 14px var(--fb);padding:9px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink)}
.xl-grid{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}.xl-grid>div,.xl-teams,.xl-wg>div,.xl-swot>div{min-width:0}.xl-c2{order:2}.xl-c1{order:1}.xl-c3{order:3}
@media(min-width:1024px){.xl-grid{grid-template-columns:290px minmax(0,1fr);align-items:start}.xl-c3{order:0;grid-column:1;grid-row:1/span 2}.xl-c1{grid-column:2;grid-row:1}.xl-c2{grid-column:2;grid-row:2}.xl-c3 .xl-bench{max-height:calc(100vh - 140px);overflow:auto;position:sticky;top:120px}.xl-score{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 22px;align-items:start}}
.xl-pitch{border-radius:26px;padding:16px;color:#fff;position:relative;overflow:hidden;background:repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 46px,transparent 46px 92px),radial-gradient(ellipse at 50% 45%,#2E9152 0,#1E6E3B 55%,#134A28 100%);box-shadow:inset 0 0 0 3px rgba(255,255,255,.12)}
.xl-pitch:before{content:"";position:absolute;left:50%;top:50%;width:64px;height:44%;transform:translate(-50%,-50%);background:linear-gradient(#d9c48f,#c8ad72);border-radius:6px;opacity:.28}
.xl-pitch:after{content:"";position:absolute;inset:10px;border:2px solid rgba(255,255,255,.18);border-radius:50%/40%;pointer-events:none}
.xl-ph{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:8px;position:relative;z-index:1;margin-bottom:8px}.xl-ph b{display:block;font:400 28px/1 var(--fd);letter-spacing:.03em}.xl-ph small{opacity:.8;font-size:12.5px}
.xl-pills{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.xl-pills em{font:700 12px var(--fb);font-style:normal;padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.35)}.xl-pills em.ok{background:#1F9D6B}.xl-pills em.bad{background:#E5383B}
.xl-grp{position:relative;z-index:1;margin-top:10px}.xl-grp h6{font:700 10.5px var(--fb);letter-spacing:.14em;text-transform:uppercase;opacity:.78;margin-bottom:6px}
.xl-row{display:grid;gap:8px}.xl-row.r3{grid-template-columns:repeat(3,minmax(0,1fr))}.xl-row.r4{grid-template-columns:repeat(4,minmax(0,1fr))}
@media(max-width:640px){.xl-row.r3,.xl-row.r4{grid-template-columns:repeat(2,minmax(0,1fr))}.xl-hero{padding:16px}.xl-hero h3{font-size:44px}.xl-hero p{font-size:13.5px}.xl-teams{flex:1 1 100%;flex-wrap:nowrap;overflow-x:auto;padding:2px 0 6px;scrollbar-width:none}.xl-teams button{flex:none}.xl-ven{width:100%}.xl-ven select{flex:1}.xl-vr{grid-template-columns:110px 1fr 30px}}
.xl-slot{border-radius:14px;min-height:96px;border:1.5px dashed rgba(255,255,255,.4);background:rgba(0,0,0,.18);display:flex;transition:.12s}.xl-slot.on{border:0;background:none}.xl-slot.imp{border-color:var(--xg);max-width:420px}
.xl-slot.xl-over{outline:3px solid var(--xg);outline-offset:2px;background:rgba(242,183,5,.18)}
.xl-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;padding:6px;text-align:center;cursor:pointer}.xl-empty b{font:400 22px/1 var(--fd);color:var(--xg)}.xl-empty span{font:700 11px var(--fb)}.xl-empty small{font-size:10.5px;opacity:.65}
.xl-card{-webkit-touch-callout:none;display:flex;align-items:center;gap:8px;border-radius:14px;padding:8px 9px;background:var(--card);border:1px solid var(--line);color:var(--ink);cursor:grab;user-select:none;-webkit-user-select:none;touch-action:pan-y;position:relative;width:100%;box-sizing:border-box}
.xl-card.xl-in{background:rgba(9,12,38,.86);border-color:rgba(255,255,255,.14);color:#fff;box-shadow:0 8px 18px -12px #000;border-left:5px solid var(--tc);backdrop-filter:blur(4px)}
#xlroot .xl-card.xl-tile{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:5px;padding:9px 10px 10px;min-height:96px}#xlroot .xl-tt{display:flex;align-items:center;gap:6px;width:100%}#xlroot .xl-tt .xl-rt{margin-left:auto;min-width:32px;height:30px;font-size:18px}#xlroot .xl-tn{display:block;font:700 15px/1.2 var(--fb);color:#fff;white-space:normal;overflow-wrap:anywhere;word-break:normal}#xlroot .xl-tr{display:block;font:600 12px/1.25 var(--fb);color:rgba(255,255,255,.72);white-space:normal}
.xl-no{font:400 22px/1 var(--fd);color:var(--xg);min-width:20px;text-align:center}.xl-nm{min-width:0;flex:1}.xl-nm b{display:block;font:700 13.5px/1.2 var(--fb);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xl-nm small{display:block;font-size:11.5px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xl-in .xl-nm small{color:rgba(255,255,255,.65)}.xl-nm small.vl{color:var(--accent);font-weight:600}
.xl-fl{display:flex;gap:3px;align-items:center;font-size:12px}.xl-fl i{font-style:normal}.xl-fl i.up{color:#1F9D6B}.xl-fl i.dn{color:#E5383B}.xl-fl u{text-decoration:none;font:700 11px var(--fb);background:var(--brand);color:#fff;border-radius:6px;padding:2px 5px}
.xl-rt{font:400 19px/1 var(--fd);min-width:34px;height:34px;display:grid;place-items:center;border-radius:10px;color:#1a1300;background:linear-gradient(145deg,#cd8f52,#9c5f2c)}.xl-rt.s{background:linear-gradient(145deg,#e9eef5,#a9b4c4)}.xl-rt.g{background:linear-gradient(145deg,#ffe27a,#d9a300)}.xl-rt.n{font:800 10px var(--fb);background:var(--line);color:var(--mute)}
.xl-bench{background:var(--card2);border:1px solid var(--line);border-radius:20px;padding:12px}.xl-bench h6{font:700 11px var(--fb);letter-spacing:.12em;text-transform:uppercase;color:var(--mute);margin:12px 2px 6px}.xl-bench .xl-card{margin-bottom:6px}
.xl-bh b{font:400 24px var(--fd);letter-spacing:.03em}.xl-bh small{display:block;color:var(--mute);font-size:12px;margin:2px 0 8px}
.xl-seg{display:flex;gap:5px;flex-wrap:wrap}.xl-seg button{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:5px 10px;font:700 12px var(--fb);cursor:pointer}.xl-seg button[aria-pressed=true]{background:var(--brand);border-color:var(--brand);color:#fff}
.xl-card.used{opacity:.5}.xl-card.sel{outline:3px solid var(--brand);outline-offset:1px}.xl-card.drag{opacity:.3}
.xl-ghost{position:fixed;left:0;top:0;z-index:9999;pointer-events:none;box-shadow:0 20px 40px -12px rgba(0,0,0,.6);opacity:.96;cursor:grabbing}body.xl-dragging{cursor:grabbing;user-select:none}
.xl-score{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:16px;border-top:5px solid var(--tc)}
.xl-sh{display:flex;gap:14px;align-items:center}.xl-sh b{display:block;font:400 26px/1.05 var(--fd);letter-spacing:.02em}.xl-sh small{color:var(--mute);font-size:12.5px}
.xl-gr{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--g);color:#111;font:400 24px/1 var(--fd);margin-bottom:4px}
.xl-ring{--sz:118px;width:var(--sz);height:var(--sz);flex:none;border-radius:50%;display:grid;place-content:center;text-align:center;background:radial-gradient(closest-side,var(--card) 79%,transparent 80% 100%),conic-gradient(var(--c) calc(var(--p)*1%),color-mix(in srgb,var(--line) 70%,transparent) 0)}.xl-ring b{font:400 calc(var(--sz)*.4)/1 var(--fd)}.xl-ring small{font-size:11px;color:var(--mute)}
.xl-win{margin:14px 0 10px;padding:12px;border-radius:14px;background:var(--card2)}.xl-win div{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.xl-win small{flex-basis:100%;color:var(--mute);font-size:12px}.xl-win b{font:400 36px/1 var(--fd)}.xl-win em{font:700 13px var(--fb);font-style:normal}.xl-win em.up{color:#1F9D6B}.xl-win em.dn{color:#E5383B}
.xl-win>i{display:block;height:8px;border-radius:9px;background:var(--line);position:relative;margin-top:8px}.xl-win>i u{position:absolute;inset:0 auto 0 0;border-radius:9px;background:linear-gradient(90deg,var(--brand),var(--xg))}.xl-win>i s{position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;background:var(--ink)}
.xl-bar{display:grid;grid-template-columns:104px 1fr 28px;gap:8px;align-items:center;margin:7px 0;font-size:12.5px}.xl-bar span{font-weight:700}.xl-bar i{height:9px;border-radius:9px;background:var(--line);overflow:hidden}.xl-bar u{display:block;height:100%;border-radius:9px}.xl-bar b{font:400 18px var(--fd);text-align:right}
.xl-ck{display:flex;flex-wrap:wrap;gap:5px;margin:12px 0 8px}.xl-ck span{font:600 11.5px var(--fb);padding:4px 8px;border-radius:8px}.xl-ck .ok{background:color-mix(in srgb,#1F9D6B 15%,transparent);color:color-mix(in srgb,#1F9D6B 85%,var(--ink))}.xl-ck .no{background:color-mix(in srgb,#E5383B 14%,transparent);color:color-mix(in srgb,#E5383B 85%,var(--ink))}
.xl-tips{border-left:3px solid var(--xg);padding:4px 0 4px 10px;margin:6px 0 10px}.xl-tips b{font-size:13px}.xl-tips p{margin:3px 0 0;font-size:12.5px;color:var(--mute)}
.xl-act{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.xl-act button,.xl-go{border:1px solid var(--line);background:var(--card2);color:var(--ink);border-radius:999px;padding:8px 13px;font:700 12.5px var(--fb);cursor:pointer}.xl-act button:first-child,.xl-go{background:var(--brand);border-color:var(--brand);color:#fff}
.xl-how{margin-top:10px;font-size:12.5px;color:var(--mute)}.xl-how summary{cursor:pointer;font-weight:700;color:var(--ink)}
#xl-toast{position:fixed;left:50%;bottom:96px;transform:translate(-50%,20px);background:#111;color:#fff;padding:10px 16px;border-radius:12px;font:600 13.5px var(--fb);opacity:0;pointer-events:none;transition:.2s;z-index:10000;max-width:90vw;text-align:center}#xl-toast.show{opacity:1;transform:translate(-50%,0)}
.xl-war h5{font:400 22px var(--fd);letter-spacing:.03em;margin-bottom:8px}.xl-war h5 em{font:500 12px var(--fb);font-style:normal;color:var(--mute);letter-spacing:0;margin-left:6px}
.xl-vd{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:18px 20px;border-radius:20px;background:linear-gradient(120deg,color-mix(in srgb,var(--tc) 22%,var(--card)),var(--card));border:1px solid color-mix(in srgb,var(--tc) 40%,var(--line))}
.xl-vt small{font:700 11px var(--fb);letter-spacing:.12em;text-transform:uppercase;color:var(--mute)}.xl-vt h4{font:400 34px/1.05 var(--fd);margin:6px 0;letter-spacing:.02em;text-transform:none}.xl-vt p{margin:0;font-size:13.5px;color:var(--mute)}
.xl-keys{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:12px 0}.xl-keys div{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;position:relative;overflow:hidden}.xl-keys div:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--tc)}
.xl-keys b{display:block;font:400 40px/1 var(--fd);color:var(--accent)}.xl-keys b em{font:600 13px var(--fb);font-style:normal;color:var(--mute)}.xl-keys span{display:block;font:800 12px var(--fb);text-transform:uppercase;letter-spacing:.06em;margin-top:4px}.xl-keys small{color:var(--mute);font-size:11.5px}
@media(max-width:800px){.xl-keys{grid-template-columns:repeat(2,minmax(0,1fr))}.xl-keys div:first-child{grid-column:span 2}.xl-vd{flex-direction:column-reverse;align-items:flex-start}}
.xl-wg{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}@media(min-width:900px){.xl-wg{grid-template-columns:1fr 1fr}}
.xl-dna,.xl-bxi,.xl-vf,.xl-lg{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px}.xl-radar{width:100%;max-width:380px;display:block;margin:0 auto;max-height:none!important}
.xl-dr{list-style:none;margin:10px 0 0;padding:0}.xl-dr li{display:grid;grid-template-columns:84px 1fr;gap:8px;padding:6px 0;border-top:1px dashed color-mix(in srgb,var(--line) 70%,transparent);font-size:13px}.xl-dr b{font-weight:800}.xl-dr li.l2 b{color:#1F9D6B}.xl-dr li.l1 b{color:var(--accent)}.xl-dr li.l0 b{color:#E5383B}.xl-dr span{color:var(--mute)}
.xl-bxi ol{margin:0;padding:0;list-style:none;counter-reset:b}.xl-bxi li{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 60%,transparent);counter-increment:b;font-size:13.5px}.xl-bxi li:before{content:counter(b);font:400 18px var(--fd);color:var(--accent);min-width:20px}.xl-bxi li small{color:var(--mute);margin-left:auto;font-size:11.5px}.xl-bxi .xl-rt{min-width:28px;height:26px;font-size:15px}
.xl-ip{margin:8px 0;font-size:13.5px}.xl-ip small{color:var(--mute)}
.xl-swot{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);margin:12px 0}@media(min-width:760px){.xl-swot{grid-template-columns:1fr 1fr}}
.xl-q{position:relative;overflow:hidden;background:var(--card);border:1px solid var(--line);border-top:5px solid var(--q);border-radius:18px;padding:14px 14px 10px}.xl-ql{position:absolute;right:10px;top:-14px;font:400 120px/1 var(--fd);color:var(--q);opacity:.13;pointer-events:none}
.xl-q h5{color:var(--q)}.xl-q ol{margin:0;padding:0;list-style:none}.xl-q li{padding:7px 0 7px 18px;position:relative;border-bottom:1px dashed color-mix(in srgb,var(--line) 70%,transparent)}.xl-q li:last-child{border:0}.xl-q li:before{content:"";position:absolute;left:2px;top:13px;width:8px;height:8px;border-radius:2px;background:var(--q);transform:rotate(45deg)}
.xl-q li b{display:block;font-size:14px}.xl-q li small{color:var(--mute);font-size:12.5px}
.xl-vf,.xl-lg{margin-bottom:12px}.xl-vr{display:grid;grid-template-columns:150px 1fr 34px;gap:8px;align-items:center;margin:5px 0;font-size:13px}.xl-vr i{height:10px;border-radius:9px;background:var(--line);overflow:hidden}.xl-vr u{display:block;height:100%;background:color-mix(in srgb,var(--tc) 75%,var(--accent))}.xl-vr b{font:400 18px var(--fd);text-align:right}.xl-vr.me span{font-weight:800}.xl-vr.me u{background:var(--accent)}.xl-vr span i{font:700 10px var(--fb);font-style:normal;background:var(--tc);color:#fff;border-radius:5px;padding:1px 5px;height:auto}
.xl-lr{display:grid;grid-template-columns:22px 52px 1fr 30px;gap:8px;align-items:center;width:100%;border:0;background:none;color:var(--ink);padding:4px 0;cursor:pointer;font:600 13px var(--fb);text-align:left}.xl-lr i{height:12px;border-radius:9px;background:var(--line);overflow:hidden}.xl-lr u{display:block;height:100%;background:var(--tc)}.xl-lr em{font:400 18px var(--fd);font-style:normal;text-align:right}.xl-lr b{font:400 18px var(--fd);letter-spacing:.04em}.xl-lr.me{background:color-mix(in srgb,var(--accent) 12%,transparent);border-radius:8px}
`;document.head.appendChild(s)}
