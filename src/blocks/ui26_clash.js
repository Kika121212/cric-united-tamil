/* ---- ui26: Dream Clash (More tab): two XIs from any league, season and team (mix freely), 1,000-10,000 ball-by-ball simulations; win chance, score spread, batting and bowling tables, head-to-head duels, keys to victory, records, replay of the most dramatic match ---- */
const DC={A:null,B:null,n:2500,era:'raw',pitch:'bal',form:'car',tab:'bat',sort:{bat:'runs',bowl:'wk'},R:null,run:0,h2h:0};const DCX={};
const DCR=[0,1,2,3,4,6,0],DCPH=[[1.04,.93,.85,1,1.28,.85,.82],[.98,1.12,1.1,1,.82,.92,.92],[.9,.95,1.1,1,1.05,1.45,1.55]],DCPIT={flat:[.92,1,1.02,1,1.13,1.15,.9],bal:[1,1,1,1,1,1,1],tough:[1.08,1,.98,1,.88,.85,1.12]},DCTAIL=[1.15,.95,.9,1,.6,.5,1.7],DCPTV=[.9,1.05,1.05,1,1.25,1.3,.7];
const DCPLAN=[[1,3,17,19],[2,4,18,20],[5,8,11,15],[6,9,13,16],[7,10,12,14]];
function dcHash(t){let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function dcRng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const dcCi=ch=>ch==='W'?6:ch==='6'?5:ch==='5'?4:+ch,dcNorm=v=>{const s=v.reduce((a,b)=>a+b,0)||1;return v.map(x=>x/s)},dcER=v=>v.reduce((s,x,o)=>s+x*DCR[o],0),dcQ=v=>dcER(v)-18*v[6];
const dcF=(x,d=0)=>x==null||!isFinite(x)?'–':(+x).toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d});
/* one league: squads per season|team (from the scorecards) and the season's ball-outcome baseline */
async function dcIdx(lg){const key=GEN+lg;if(DCX[key])return DCX[key];
 const [P,S0]=await Promise.all([lg===LG&&PK?PK:ld('c_'+lg),ldSc(lg)]);const S=S0.sc||S0,ST=new Map(),BS=new Map(),SY=new Map(),ro=S.K.indexOf('run out'),nd=new Set(['retired not out','retired hurt'].map(k=>S.K.indexOf(k)));
 for(const m of P.m){const R=S.M[String(m.id)];if(!R||!R.i||!R.i[0])continue;
  let b=BS.get(m.s);if(!b){b={c:[0,0,0,0,0,0,0],ro:0,xw:0,xb:0,tot:0,n1:0};BS.set(m.s,b)}
  const y=(m.d||'').slice(0,4);if(y){let z=SY.get(m.s);if(!z)SY.set(m.s,z=new Set());z.add(y)}
  if(m.t&&m.t[0]&&R.i[1]){b.tot+=m.t[0];b.n1++}
  R.i.slice(0,2).forEach((I,k)=>{if(!I||!I.b)return;const bt=k?m.t2:m.t1,bwT=k?m.t1:m.t2;
   const gp=(t,i)=>{const kk=m.s+'|'+t;let M=ST.get(kk);if(!M)ST.set(kk,M=new Map());let a=M.get(i);if(!a)M.set(i,a={i,mt:new Set(),c:[0,0,0,0,0,0,0],inn:0,runs:0,f4:0,s6:0,out:0,pos:0,bb:0,br:0,bw:0,bd:0,bi:0});a.mt.add(m.id);return a};
   I.b.forEach((r,pos)=>{const a=gp(bt,r[0]);a.inn++;a.runs+=r[1];a.f4+=r[3]||0;a.s6+=r[4]||0;if(r[5]>=0&&!nd.has(r[5]))a.out++;if(r[5]===ro)b.ro++;a.pos+=pos;
    for(const ch of (r[9]||'')){const o=dcCi(ch);if(o>=0&&o<7){a.c[o]++;b.c[o]++}}});
   (I.w||[]).forEach(r=>{const a=gp(bwT,r[0]);a.bb+=r[1];a.br+=r[2];a.bw+=r[4];a.bd+=r[7]||0;a.bi++});
   const x=I.x||[];b.xb+=(x[0]||0)+(x[1]||0);b.xw+=(x[2]||0)+(x[3]||0)})}
 const B={};BS.forEach((b,s)=>{const n=b.c.reduce((x,y)=>x+y,0);if(n<600)return;B[s]={p:b.c.map(v=>v/n),n,ro:Math.min(.4,b.ro/(b.c[6]||1)),wd:b.xw/n,by:b.xb/n,f1:b.n1?b.tot/b.n1:0}});
 const lab=s=>{const z=SY.get(s);return z&&z.size===1?[...z][0]:s},yr=s=>{const z=SY.get(s);return z?Math.min(...[...z].map(Number)):0};
 const seasons=Object.keys(B).sort((a,b)=>yr(b)-yr(a)||b.localeCompare(a)),teams={};ST.forEach((M,k)=>{const j=k.lastIndexOf('|'),s=k.slice(0,j);if(B[s])(teams[s]=teams[s]||[]).push(+k.slice(j+1))});
 return DCX[key]={lg,ST,B,seasons,teams,lab,yr,names:S.names}}
const dcX=lg=>DCX[GEN+lg];
function dcPool(X,s,t){const M=X.ST.get(s+'|'+t);if(!M)return[];return [...M.values()].sort((a,b)=>b.mt.size-a.mt.size||b.runs+20*b.bw-(a.runs+20*a.bw))}
function dcSum(a){const nb=a.c.reduce((x,y)=>x+y,0),bt=a.inn?`${a.runs} r${nb>=20?' · SR '+Math.round(a.runs*100/nb):''}`:'',bw=a.bb>=12?`${a.bw} wk · ${(a.br*6/a.bb).toFixed(1)} econ`:'';return [bt,bw].filter(Boolean).join(' · ')||'did not bat or bowl'}
function dcPick(X,s,t,a){return{lg:X.lg,s,t,i:a.i,n:X.names[a.i],sm:dcSum(a),ok:a.bb>=12,ap:a.inn?a.pos/a.inn:9}}
function dcAuto(X,s,t){const pool=dcPool(X,s,t);let xi=pool.slice(0,11);const bw=x=>x.bb>=12;
 for(let g=0;g<4&&xi.filter(bw).length<5;g++){const add=pool.find(p=>!xi.includes(p)&&bw(p));const drop=xi.slice().reverse().find(p=>!bw(p));if(!add||!drop)break;xi[xi.indexOf(drop)]=add}
 return xi.map(a=>dcPick(X,s,t,a)).sort((a,b)=>a.ap-b.ap)}
function dcName(k){const Sd=DC[k];if(Sd.nm)return Sd.nm;const c=new Map();Sd.xi.forEach(p=>{const z=p.lg+'|'+p.s+'|'+p.t;c.set(z,(c.get(z)||0)+1)});let best=null,bn=0;c.forEach((n,z)=>{if(n>bn){bn=n;best=z}});
 const [lg,s,t]=best?best.split('|'):[Sd.lg,Sd.s,Sd.t],X=dcX(lg),nm=(D.ab[+t]||TN(+t)||'XI')+' '+(X?X.lab(s):s);return Sd.xi.length&&bn<Sd.xi.length?nm+' +':nm}
function dcTeamOf(k){const Sd=DC[k],c=new Map();Sd.xi.forEach(p=>c.set(p.t,(c.get(p.t)||0)+1));let t=Sd.t,bn=0;c.forEach((n,x)=>{if(n>bn){bn=n;t=x}});return t}
function dcCols(){return pairCols(bcol(dcTeamOf('A')),bcol(dcTeamOf('B')))}
/* simulation profiles */
/* bowler odds from aggregates: balls, runs (incl. wides/no-balls), wickets, dots (dots include wicket balls) */
function dcBowlV(bb,br,bw,bd,bp,wd,ro){const pW=Math.min(.25,bw/bb+ro*bp[6]),p0=Math.max(.12,Math.min(.75,bd/bb-bw/bb)),rem=Math.max(.15,1-p0-pW),e=Math.max(.6,Math.max(0,br-wd*bb)/bb/rem),q=[1,2,3,4,5].map(o=>bp[o]),Rr=[1,2,3,4,6];
 const tilt=l=>{const w=q.map((v,j)=>j>=3?v*l:v),s=w.reduce((x,y)=>x+y,0);return[w,s]},mean=l=>{const[w,s]=tilt(l);return w.reduce((x,v,j)=>x+v*Rr[j],0)/s};let lo=.1,hi=8;for(let k=0;k<32;k++){const md=(lo+hi)/2;if(mean(md)<e)lo=md;else hi=md}
 const[w,s]=tilt((lo+hi)/2);return[p0,...w.map(v=>v/s*rem),pW]}
/* batting odds from aggregates: runs, balls, 4s, 6s, dots (incl. dismissal balls), outs */
function dcVec(R,N,f4,s6,d,o){if(!(N>0))return null;const p4=f4/N,p6=s6/N,pW=Math.min(.5,o/N),p0=Math.max(0,(d-o)/N),rem=Math.max(.05,1-p0-p4-p6-pW),e=Math.min(2.9,Math.max(1,(R-4*f4-6*s6)/(rem*N))),q=[.8,.18,.02];
 let lo=.01,hi=50;const mean=l=>{const w=[q[0],q[1]*l,q[2]*l],s=w[0]+w[1]+w[2];return(w[0]+2*w[1]+3*w[2])/s};for(let k=0;k<40;k++){const md=Math.sqrt(lo*hi);if(mean(md)<e)lo=md;else hi=md}const l=Math.sqrt(lo*hi),w=[q[0],q[1]*l,q[2]*l],ws=w[0]+w[1]+w[2];
 return dcNorm([p0,rem*w[0]/ws,rem*w[1]/ws,rem*w[2]/ws,p4,p6,pW])}
/* career T20 numbers (all leagues) from ps/m.txt, and each league-year's scoring from the same rows */
let DCC=null;
async function dcCar(){if(DCC&&DCC.g===GEN)return DCC;const R=await anLoadRows(),pm=await ldPM(),c=R.cols,ix=k=>c.indexOf(k),I={g:ix('g'),ci:ix('ci'),yr:ix('yr'),mat:ix('mat'),inn:ix('inn'),no:ix('no'),runs:ix('runs'),balls:ix('balls'),f4:ix('f4'),s6:ix('s6'),dots:ix('dots'),binn:ix('binn'),bb:ix('bballs'),br:ix('bruns'),bw:ix('bw'),bd:ix('bdots')};
 const LY=new Map(),byG=new Map(),G=[0,0,0,0,0,0,0,0];
 for(const r of R.rows){const k=r[I.ci]*10000+r[I.yr];let a=LY.get(k);if(!a)LY.set(k,a=[0,0,0,0,0,0,0,0]);const v=[r[I.runs],r[I.balls],r[I.f4],r[I.s6],r[I.dots],r[I.inn]-r[I.no],r[I.bb],r[I.br]];for(let j=0;j<8;j++){a[j]+=v[j];G[j]+=v[j]}let l=byG.get(r[I.g]);if(!l)byG.set(r[I.g],l=[]);l.push(r)}
 const mk=a=>({p:dcVec(a[0],a[1],a[2],a[3],a[4],a[5]),wd:a[6]?Math.max(0,Math.min(.12,(a[7]-a[0])/a[6])):.05}),BV=new Map();LY.forEach((a,k)=>{if(a[1]>=600)BV.set(k,mk(a))});
 const nm=new Map();pm.names.forEach((n,i)=>{let l=nm.get(n);if(!l)nm.set(n,l=[]);l.push(i)});return DCC={g:GEN,I,BV,byG,nm,comps:pm.comps,glob:mk(G)}}
function dcCareer(pk){const C=DCC;if(!C||C.g!==GEN)return null;const L=C.nm.get(pk.n);if(!L)return null;const I=C.I,tot=i=>(C.byG.get(i)||[]).reduce((s,r)=>s+r[I.balls]+r[I.bb],0);let g=L[0];
 if(L.length>1){const ci=C.comps.indexOf(pk.lg),X=dcX(pk.lg),y=X?X.yr(pk.s):0,hit=L.filter(i=>(C.byG.get(i)||[]).some(r=>r[I.ci]===ci&&Math.abs(r[I.yr]-y)<=1));g=(hit.length?hit:L).slice().sort((a,b)=>tot(b)-tot(a))[0]}
 const rows=C.byG.get(g);if(!rows)return null;const S={mat:0,inn:0,no:0,runs:0,balls:0,f4:0,s6:0,dots:0,binn:0,bb:0,br:0,bw:0,bd:0},bp=[0,0,0,0,0,0,0],wp=[0,0,0,0,0,0,0];let wd=0,yrs=new Set(),lgs=new Set();
 for(const r of rows){for(const k in S)S[k]+=r[I[k]];const B=C.BV.get(r[I.ci]*10000+r[I.yr])||C.glob;for(let o=0;o<7;o++){bp[o]+=r[I.balls]*B.p[o];wp[o]+=r[I.bb]*B.p[o]}wd+=r[I.bb]*B.wd;yrs.add(r[I.yr]);lgs.add(r[I.ci])}
 const BP=S.balls?bp.map(x=>x/S.balls):C.glob.p,WP=S.bb?wp.map(x=>x/S.bb):BP,WD=S.bb?wd/S.bb:C.glob.wd;return{g,S,BP,WP,WD,yrs:[Math.min(...yrs),Math.max(...yrs)],nl:lgs.size}}
function dcCarTxt(c){if(!c)return'';const S=c.S,b=S.balls>=60?`${dcF(S.runs)} r · SR ${(S.runs*100/S.balls).toFixed(0)}`:'',w=S.bb>=120?`${dcF(S.bw)} wk · ${(S.br*6/S.bb).toFixed(1)} econ`:'';return`Career T20: ${S.mat} m${b?' · '+b:''}${w?' · '+w:''}`}
function dcProf(pk){const X=dcX(pk.lg),SB=X.B[pk.s],a=(X.ST.get(pk.s+'|'+pk.t)||new Map()).get(pk.i)||{c:[0,0,0,0,0,0,0],inn:0,runs:0,out:0,pos:0,bb:0,br:0,bw:0,bd:0,mt:new Set()},ap=a.inn?a.pos/a.inn:8,K=45,K2=60;
 const car=DC.form==='season'?null:dcCareer(pk);let bat,bowl=null,BP,WP,ok;
 if(car){const S=car.S;BP=car.BP;WP=car.WP;const low=S.inn?S.balls/S.inn<9:ap>=6.5,pr=low?dcNorm(BP.map((v,o)=>v*DCTAIL[o])):BP,raw=dcVec(S.runs,S.balls,S.f4,S.s6,S.dots,S.inn-S.no);
  bat=raw?dcNorm(raw.map((v,o)=>(v*S.balls+K*pr[o])/(S.balls+K))):pr;
  if(S.bb>0){const v=dcBowlV(S.bb,S.br,S.bw,S.bd,WP,car.WD,SB.ro);bowl=dcNorm(v.map((x,o)=>(x*S.bb+K2*WP[o])/(S.bb+K2)))}
  ok=a.bb>=12||S.binn>=15&&S.bb/S.binn>=12}
 else{BP=WP=SB.p;const nb=a.c.reduce((x,y)=>x+y,0),pr=ap>=6.5?dcNorm(SB.p.map((v,o)=>v*DCTAIL[o])):SB.p;bat=dcNorm(a.c.map((c,o)=>(c+K*pr[o])/(nb+K)));
  if(a.bb>0){const v=dcBowlV(a.bb,a.br,a.bw,a.bd,SB.p,SB.wd,SB.ro);bowl=dcNorm(v.map((x,o)=>(x*a.bb+K2*SB.p[o])/(a.bb+K2)))}ok=a.bb>=12}
 return{...pk,a,car,bat,bowl,BP,WP,sb:SB,yr:X.yr(pk.s),lab:X.lab(pk.s),ok}}
function dcPlan(Y){const gen=Y.map((p,i)=>({i,v:p.bowl,q:p.bowl?dcQ(p.bowl):9})).filter(x=>Y[x.i].ok).sort((a,b)=>a.q-b.q),pool=gen.slice(0,6);
 if(pool.length<5){const rest=Y.map((p,i)=>({i,v:p.bowl||dcNorm(p.WP.map((x,o)=>x*DCPTV[o])),pt:1})).filter(x=>!pool.some(y=>y.i===x.i));rest.forEach(x=>x.q=Y[x.i].bowl?dcQ(x.v):5-x.i*.01);rest.sort((a,b)=>a.q-b.q);while(pool.length<5&&rest.length)pool.push(rest.shift())}
 const plan=Array(20).fill(pool[0].i);pool.slice(0,5).forEach((b,r)=>DCPLAN[r].forEach(o=>plan[o-1]=b.i));if(pool[5]){plan[11]=pool[5].i;plan[13]=pool[5].i}
 return{plan,pool}}
async function dcSetup(){const P=[DC.A.xi.map(dcProf),DC.B.xi.map(dcProf)],all=P.flat();let T,eraL='';
 if(DC.era==='era'){const nw=all.reduce((x,p)=>p.yr>x.yr?p:x,all[0]);T=nw.sb.p;eraL=`scaled to ${cname(nw.lg)} ${nw.lab} scoring`}else T=[0,1,2,3,4,5,6].map(o=>all.reduce((s,p)=>s+p.BP[o],0)/all.length);
 const rel=(v,b)=>v.map((x,o)=>x/(DC.era==='era'?b[o]:T[o])),avg=f=>all.reduce((s,p)=>s+f(p.sb),0)/all.length,ex={wd:avg(b=>b.wd),by:avg(b=>b.by),ro:avg(b=>b.ro)},PIT=DCPIT[DC.pitch]||DCPIT.bal;
 let MU=null;try{const mu=(await ldPSF('u')).mu,bi=new Map(),wi=new Map();mu.bat.forEach((r,j)=>bi.set(mu.names[r[0]],j));mu.bowl.forEach((r,j)=>wi.set(mu.names[r[0]],j));
  const want=new Map();all.forEach(p=>{const n=p.n;if(bi.has(n))want.set('b'+bi.get(n),1);if(wi.has(n))want.set('w'+wi.get(n),1)});MU=new Map();
  for(let k=0;k<mu.B.length;k++)if(want.has('b'+mu.B[k])&&want.has('w'+mu.W[k]))MU.set(mu.B[k]+'|'+mu.W[k],[mu.N[k],mu.R[k],mu.O[k]]);MU.bi=bi;MU.wi=wi;MU.lg=mu.lg}catch(e){MU=null}
 const muF=(bn,wn)=>{if(!MU)return null;const b=MU.bi.get(bn),w=MU.wi.get(wn);if(b==null||w==null)return null;const r=MU.get(b+'|'+w);if(!r||r[0]<8)return null;const[n,R,O]=r,wt=n/(n+40),fW=Math.pow(Math.max(.4,Math.min(2.5,(O+.5)/(n*MU.lg[1]+.5))),wt),fR=Math.pow(Math.max(.5,Math.min(1.8,R/(n*MU.lg[0]))),wt);return{n,R,O,fW,fR}};
 const par=6*[0,1,2].reduce((s,ph)=>s+[.3,.45,.25][ph]*dcER(dcNorm(T.map((x,o)=>x*DCPH[ph][o]*PIT[o]))),0);
 const side=bi=>{const X=P[bi],Y=P[1-bi],{plan,pool}=dcPlan(Y),bv={};pool.forEach(b=>bv[b.i]=b.v);
  const V=X.map(bp=>{const rb=rel(bp.bat,bp.BP),o={};pool.forEach(b=>{const wp=Y[b.i],rw=rel(bv[b.i],wp.WP),m=muF(bp.n,wp.n);o[b.i]=[0,1,2].map(ph=>{const v=new Float64Array(7);let s=0;for(let k=0;k<7;k++){let x=T[k]*rb[k]*rw[k]*DCPH[ph][k]*PIT[k];if(m){if(k===6)x*=m.fW;else if(k>=4&&k<=5)x*=m.fR;else if(k>=1&&k<=2)x*=Math.sqrt(m.fR)}v[k]=x;s+=x}for(let k=0;k<7;k++)v[k]/=s;return v})});return o});
  return{V,plan,pool,pt:new Set(pool.filter(b=>b.pt).map(b=>b.i))}};
 const lbl=all.map(p=>p.n),dup=new Map();lbl.forEach(n=>dup.set(n,(dup.get(n)||0)+1));
 return{P,T,ex,par,eraL,side:[side(0),side(1)],lbl:all.map(p=>dup.get(p.n)>1&&DC.form==='season'?`${p.n} ’${String(p.lab).slice(-2)}`:p.n),nm:[dcName('A'),dcName('B')],seed:dcHash(JSON.stringify([DC.A.xi.map(p=>[p.lg,p.s,p.t,p.i]),DC.B.xi.map(p=>[p.lg,p.s,p.t,p.i]),DC.era,DC.form])),MUok:!!MU}}
/* one innings; so = super over (1 over, 2 wickets, top three batters, no stats) */
function dcInn(S,bi,tgt,rng,acc,rec,so){const X=S.side[bi],V=X.V,ov=so?1:20,maxW=so?2:10,ex=S.ex;
 const br=new Int16Array(11),bb=new Int16Array(11),b4=new Int16Array(11),b6=new Int16Array(11),ob=new Int8Array(11).fill(-1),bat=new Uint8Array(11),wr=new Int16Array(11),wb=new Int16Array(11),ww=new Int16Array(11),wd=new Int16Array(11),hs=new Int8Array(11),hat=[];
 let r=0,w=0,lb=0,st=0,ns=1,nx=2,done=false;bat[0]=bat[1]=1;const ev=rec?[]:null,pa=acc&&!so?acc.pr[bi]:null;
 for(let o=0;o<ov&&!done;o++){const k=so?X.plan[18]:X.plan[o],ph=so?2:o<6?0:o<15?1:2;
  for(let l=0;l<6;){
   if(rng()<ex.wd){r++;wr[k]++;if(ev)ev.push([o,l,st,k,-1,r,w]);if(tgt!=null&&r>tgt){done=true;break}continue}
   const v=V[st][k][ph],bl=ov*6-lb;let a=0;
   if(tgt!=null){const need=tgt+1-r,rrr=need*6/Math.max(1,bl);a=(rrr-S.par)/4.5;if(need<=bl/2&&bl>=12)a=Math.min(a,-.25)}else if(so)a=.8;else a=ph===2?.25:0;
   if(!so){if(w>=7&&bl>18)a-=.4;else if(w<=3&&o>=15)a+=.2}a=a<-.7?-.7:a>1.3?1.3:a;
   const m0=1-.12*a,m4=1+.3*a,m6=1+.45*a,mW=Math.max(.3,1+.38*a);
   const p0=v[0]*m0,p4=v[4]*m4,p6=v[5]*m6,pW=v[6]*mW,tot=p0+v[1]+v[2]+v[3]+p4+p6+pW;let u=rng()*tot,oc;
   if((u-=p0)<0)oc=0;else if((u-=v[1])<0)oc=1;else if((u-=v[2])<0)oc=2;else if((u-=v[3])<0)oc=3;else if((u-=p4)<0)oc=4;else if((u-=p6)<0)oc=5;else oc=6;
   l++;lb++;bb[st]++;wb[k]++;const pi=pa?(st*11+k)*5:-1;if(pa)pa[pi]++;
   if(oc===6){const runout=rng()<ex.ro;if(runout){ob[st]=-2;hs[k]=0}else{ob[st]=k;ww[k]++;if(pa)pa[pi+2]++;hs[k]++;if(hs[k]===3){hat.push(k);hs[k]=0}}wd[k]++;w++;if(ev)ev.push([o,l,st,k,runout?-3:-2,r,w]);
    if(w>=maxW||nx>10){done=true;break}st=nx++;bat[st]=1}
   else{const rn=DCR[oc];hs[k]=0;r+=rn;br[st]+=rn;wr[k]+=rn;if(pa)pa[pi+1]+=rn;if(oc===4){b4[st]++;if(pa)pa[pi+3]++}else if(oc===5){b6[st]++;if(pa)pa[pi+4]++}
    let by=0;if(rn===0){if(rng()<ex.by){by=1;r++}else wd[k]++}if(ev)ev.push([o,l,st,k,rn,r,w,by]);if((rn+by)&1){const t=st;st=ns;ns=t}}
   if(tgt!=null&&r>tgt){done=true;break}}
  const t=st;st=ns;ns=t}
 return{r,w,lb,br,bb,b4,b6,ob,bat,wr,wb,ww,wd,hat,ev}}
function dcMatch(S,i,acc,rec){const rng=dcRng(S.seed+i*7919),f=rng()<.5?0:1,I1=dcInn(S,f,null,rng,acc,rec),I2=dcInn(S,1-f,I1.r,rng,acc,rec);let win,mg,ty,so=null;
 if(I2.r>I1.r){win=1-f;mg=10-I2.w;ty='w'}else if(I2.r<I1.r){win=f;mg=I1.r-I2.r;ty='r'}else{ty='t';const s1=dcInn(S,1-f,null,rng,null,null,1),s2=dcInn(S,f,s1.r,rng,null,null,1);so=[s1.r,s2.r];win=s2.r>s1.r?f:s2.r<s1.r?1-f:(rng()<.5?0:1)}
 return{f,I:[I1,I2],win,mg,ty,so,bl:120-I2.lb}}
function dcAcc(N){const z=()=>new Float64Array(22);return{N:0,win:[0,0],tie:0,bf:0,sc:[new Int16Array(N),new Int16Array(N)],wk:[new Int8Array(N),new Int8Array(N)],conv:[],pr:[new Float64Array(605),new Float64Array(605)],
 inn:z(),runs:z(),balls:z(),f4:z(),s6:z(),outs:z(),n50:z(),n100:z(),duck:z(),hs:z(),hsno:new Uint8Array(22),wb:z(),wr:z(),ww:z(),wd:z(),w3:z(),w5:z(),hat:z(),bw:Array.from({length:22},()=>[0,999]),bwl:z(),
 k30:z(),k30w:z(),k2:z(),k2w:z(),potm:z(),p200:[0,0],ton:0,hatT:0,hiT:null,loT:null,bi:null,bf2:null,bigR:null,bigW:null,drama:null,dramaS:1e9}}
function dcFold(S,A,m,i){A.N++;A.win[m.win]++;if(m.ty==='t')A.tie++;if(m.win===m.f)A.bf++;const pts=new Float64Array(22);
 m.I.forEach((I,j)=>{const s=j?1-m.f:m.f,o=1-s;A.sc[s][i]=I.r;A.wk[s][i]=I.w;if(I.r>=200)A.p200[s]++;
  if(!A.hiT||I.r>A.hiT.r)A.hiT={r:I.r,w:I.w,s,i};if((I.w===10||j===0)&&(!A.loT||I.r<A.loT.r))A.loT={r:I.r,w:I.w,s,i};
  for(let p=0;p<11;p++){const g=s*11+p;if(I.bat[p]){A.inn[g]++;A.runs[g]+=I.br[p];A.balls[g]+=I.bb[p];A.f4[g]+=I.b4[p];A.s6[g]+=I.b6[p];const out=I.ob[p]!==-1;if(out)A.outs[g]++;
    if(I.br[p]>=100){A.n100[g]++;A.ton++}else if(I.br[p]>=50)A.n50[g]++;if(out&&I.br[p]===0)A.duck[g]++;if(I.br[p]>A.hs[g]||I.br[p]===A.hs[g]&&!out){A.hs[g]=I.br[p];A.hsno[g]=out?0:1}
    if(!A.bi||I.br[p]>A.bi.r||I.br[p]===A.bi.r&&I.bb[p]<A.bi.b)A.bi={r:I.br[p],b:I.bb[p],g,i,no:!out};pts[g]+=I.br[p]+(I.br[p]-I.bb[p]*1.3)*.5;
    if(I.br[p]>=30){A.k30[g]++;if(m.win===s)A.k30w[g]++}}
   const q=o*11+p;if(I.wb[p]){A.wb[q]+=I.wb[p];A.wr[q]+=I.wr[p];A.ww[q]+=I.ww[p];A.wd[q]+=I.wd[p];A.bwl[q]++;if(I.ww[p]>=3)A.w3[q]++;if(I.ww[p]>=5)A.w5[q]++;
    const bw=A.bw[q];if(I.ww[p]>bw[0]||I.ww[p]===bw[0]&&I.wr[p]<bw[1]){bw[0]=I.ww[p];bw[1]=I.wr[p]}
    if(!A.bf2||I.ww[p]>A.bf2.w||I.ww[p]===A.bf2.w&&I.wr[p]<A.bf2.r)A.bf2={w:I.ww[p],r:I.wr[p],g:q,i};pts[q]+=22*I.ww[p]+(I.wb[p]*1.35-I.wr[p])*.6;
    if(I.ww[p]>=2){A.k2[q]++;if(m.win===o)A.k2w[q]++}}}
  I.hat.forEach(k=>{A.hat[o*11+k]++;A.hatT++})});
 let pb=-1,pv=-1e9;for(let p=0;p<11;p++){const g=m.win*11+p;if(pts[g]>pv){pv=pts[g];pb=g}}if(pb>=0)A.potm[pb]++;
 if(m.ty==='r'&&(!A.bigR||m.mg>A.bigR.mg))A.bigR={mg:m.mg,s:m.win,i};if(m.ty==='w'&&(!A.bigW||m.mg>A.bigW.mg||m.mg===A.bigW.mg&&m.bl>A.bigW.bl))A.bigW={mg:m.mg,bl:m.bl,s:m.win,i};
 const d=m.ty==='t'?-1:m.ty==='w'?m.bl*2+m.mg*3:m.mg*2.2;if(d<A.dramaS){A.dramaS=d;A.drama=i}}
/* UI */
function dcSave(){try{localStorage.setItem('dc1|'+GEN,JSON.stringify({A:DC.A,B:DC.B,n:DC.n,era:DC.era,pitch:DC.pitch,form:DC.form}))}catch(e){}}
async function dcInit(){await dcCar();if(DC.A&&DC.gen===GEN)return;DC.gen=GEN;DC.R=null;let sv=null;try{sv=JSON.parse(localStorage.getItem('dc1|'+GEN)||'null')}catch(e){}
 if(sv&&sv.A&&sv.B&&D.comps.some(c=>c.c===sv.A.lg)&&D.comps.some(c=>c.c===sv.B.lg)){Object.assign(DC,{A:sv.A,B:sv.B,n:sv.n||2500,era:sv.era||'raw',pitch:sv.pitch||'bal',form:sv.form||'car'});await Promise.all([dcIdx(DC.A.lg),dcIdx(DC.B.lg),...DC.A.xi.concat(DC.B.xi).map(p=>dcIdx(p.lg))]);return}
 const lg=(GEN==='m'&&D.comps.some(c=>c.c==='IPL'))?'IPL':(GEN==='w'&&D.comps.some(c=>c.c==='WPL'))?'WPL':D.comps[0].c,X=await dcIdx(lg),pick=(re,s0)=>{for(const s of X.seasons){if(s0&&X.lab(s)!==s0)continue;const t=(X.teams[s]||[]).find(t=>re.test(TN(t)));if(t!=null)return[s,t]}return null};
 let a=GEN==='m'?pick(/Chennai/,'2011'):null,b=GEN==='m'?pick(/Mumbai/,'2020'):null;const s0=X.seasons[0],ts=(X.teams[s0]||[]).slice().sort((x,y)=>dcPool(X,s0,y).length-dcPool(X,s0,x).length);
 if(!a)a=[s0,ts[0]];if(!b)b=[s0,ts[1]!=null?ts[1]:ts[0]];
 DC.A={lg,s:a[0],t:a[1],xi:dcAuto(X,a[0],a[1]),nm:''};DC.B={lg,s:b[0],t:b[1],xi:dcAuto(X,b[0],b[1]),nm:''}}
async function rDC(body){if(!$('#dc26'))dcCSS();body.innerHTML='<p class="note">Loading the squads…</p>';try{await dcInit()}catch(e){body.innerHTML='<p class="note">The scorecard data could not be loaded.</p>';return}
 body.innerHTML=`<div id="dcroot"><div class="dc-hero"><div><small>Any XI · any season · any league</small><h3>Dream Clash</h3><p>Pick two XIs from any team and season (mix them if you like, even a player against his younger self), then play up to 10,000 ball-by-ball matches. Every ball is drawn from the real scorecards: each batter's and bowler's actual rates that season, their career head-to-heads, the phase of the innings and the match situation.</p></div></div>
 <div class="dc-sides" id="dcsides"></div><div class="dc-run" id="dcrun"></div><div id="dcres"></div></div>`;dcDraw();if(DC.R)dcRes()}
function dcDraw(){const r=$('#dcsides');if(!r)return;r.innerHTML=dcSideHTML('A')+'<div class="dc-vs">VS</div>'+dcSideHTML('B');dcRunHTML()}
function dcSideHTML(k){const Sd=DC[k],X=dcX(Sd.lg),[ca,cb]=dcCols(),col=k==='A'?ca:cb,ld=!X;
 const lgO=D.comps.map(c=>`<option value="${esc(c.c)}"${c.c===Sd.lg?' selected':''}>${esc(c.name)}</option>`).join(''),sO=X?X.seasons.map(s=>`<option value="${esc(s)}"${s===Sd.s?' selected':''}>${esc(X.lab(s))}</option>`).join(''):'';
 const tl=X&&X.teams[Sd.s]?X.teams[Sd.s].slice().sort((a,b)=>TN(a).localeCompare(TN(b))):[],tO=tl.map(t=>`<option value="${t}"${t===Sd.t?' selected':''}>${esc(TN(t))}</option>`).join(''),pool=X&&tl.includes(Sd.t)?dcPool(X,Sd.s,Sd.t):[],inXI=a=>Sd.xi.some(p=>p.lg===Sd.lg&&p.s===Sd.s&&p.t===Sd.t&&p.i===a.i);
 const nb=Sd.xi.filter(p=>p.ok).length;
 return `<div class="dc-side" data-side="${k}" style="--tc:${col}"><div class="dc-sh"><span class="dc-tag">${k==='A'?'Side A':'Side B'}</span><input class="dc-nm" data-dcnm="${k}" value="${esc(dcName(k))}" maxlength="30" aria-label="Side name"><b class="dc-cnt${Sd.xi.length===11?' ok':''}">${Sd.xi.length}/11</b></div>
 <div class="dc-src"><label><span>League</span><select data-dcs="lg">${lgO}</select></label><label><span>Season</span><select data-dcs="s"${ld?' disabled':''}>${sO}</select></label><label><span>Team</span><select data-dcs="t"${ld?' disabled':''}>${tO}</select></label><button class="dc-auto" data-dca="auto" title="Replace this side with the most-used XI of the chosen team and season">Use their XI</button></div>
 <ol class="dc-xi">${Sd.xi.map((p,j)=>`<li><span class="dc-no">${j+1}</span><div class="dc-pn"><b>${esc(p.n)}</b><small>${esc((D.ab[p.t]||TN(p.t))+' '+(dcX(p.lg)?dcX(p.lg).lab(p.s):p.s))} · ${esc(p.sm)}</small>${DC.form!=='season'?`<small class="dc-car">${esc(dcCarTxt(dcCareer(p))||'No career record: season numbers used')}</small>`:''}</div>${p.ok?'<span class="dc-bw" title="Front-line bowler that season">bowls</span>':''}<span class="dc-ord"><button data-dca="up" data-j="${j}" aria-label="Move up"${j?'':' disabled'}>↑</button><button data-dca="dn" data-j="${j}" aria-label="Move down"${j<Sd.xi.length-1?'':' disabled'}>↓</button><button data-dca="rm" data-j="${j}" aria-label="Remove">×</button></span></li>`).join('')||'<li class="dc-empty">Pick players from the squad below.</li>'}</ol>
 ${Sd.xi.length&&nb<5?`<p class="dc-warn">Only ${nb} front-line bowler${nb===1?'':'s'}: part-timers will bowl the rest.</p>`:''}
 <details class="dc-pool"${Sd.xi.length<11?' open':''}><summary>Squad: ${esc(TN(Sd.t))} ${esc(X?X.lab(Sd.s):'')} · ${pool.length} players <small>tap to add or remove; batting order follows the list above</small></summary><div class="dc-pl">${pool.map(a=>`<button data-dca="add" data-i="${a.i}" aria-pressed="${inXI(a)}"><b>${esc(X.names[a.i])}</b><small>${a.mt.size} m · ${esc(dcSum(a))}</small></button>`).join('')}</div></details></div>`}
function dcRunHTML(){const r=$('#dcrun');if(!r)return;const ok=DC.A.xi.length===11&&DC.B.xi.length===11;
 r.innerHTML=`<div class="dc-ctl"><div class="dc-seg" role="group" aria-label="Number of matches">${[1000,2500,5000,10000].map(n=>`<button data-dcn="${n}" aria-pressed="${DC.n===n}">${n.toLocaleString('en-IN')}</button>`).join('')}</div>
 <label><span>Player numbers</span><select data-dco="form"><option value="car"${DC.form!=='season'?' selected':''}>Career T20, all leagues</option><option value="season"${DC.form==='season'?' selected':''}>Chosen season only</option></select></label><label><span>Eras</span><select data-dco="era"><option value="raw"${DC.era==='raw'?' selected':''}>As they played</option><option value="era"${DC.era==='era'?' selected':''}>Time machine: level the eras</option></select></label>
 <label><span>Pitch</span><select data-dco="pitch"><option value="flat"${DC.pitch==='flat'?' selected':''}>Flat road</option><option value="bal"${DC.pitch==='bal'?' selected':''}>Balanced</option><option value="tough"${DC.pitch==='tough'?' selected':''}>Bowler-friendly</option></select></label>
 <button class="dc-go" data-dca="run"${ok?'':' disabled'}>▶ Play ${DC.n.toLocaleString('en-IN')} matches</button></div>${ok?'':'<p class="note">Both sides need 11 players.</p>'}${DC.era==='era'?'<p class="dc-sub" style="margin:8px 2px 0">Time machine: each player is measured against the leagues and seasons he played in, then everyone is scaled to the newest season in the two XIs, so eras (and leagues) are levelled.</p>':''}<div class="dc-prog" id="dcprog" hidden><i></i><span></span></div>`}
async function dcGo(){const tok=++DC.run,pr=$('#dcprog');$('#dcres').innerHTML='';pr.hidden=false;pr.querySelector('span').textContent='Setting up…';
 await Promise.all(DC.A.xi.concat(DC.B.xi).map(p=>dcIdx(p.lg)));const S=await dcSetup(),N=DC.n,A=dcAcc(N);let i=0;const t0=performance.now(),[ca]=dcCols();
 const step=()=>{if(tok!==DC.run)return;const ts=performance.now();while(i<N&&performance.now()-ts<40){dcFold(S,A,dcMatch(S,i,A,false),i);i++;if(i%Math.max(10,N/200|0)===0||i===N)A.conv.push([i,A.win[0]/i])}
  pr.querySelector('i').style.width=(i/N*100)+'%';pr.querySelector('span').textContent=`${i.toLocaleString('en-IN')} of ${N.toLocaleString('en-IN')} matches · ${S.nm[0]} ${(A.win[0]/i*100).toFixed(1)}%`;
  if(i<N)setTimeout(step,0);else{pr.hidden=true;DC.R={S,A,N,ms:performance.now()-t0};DC.tab=DC.tab||'bat';dcRes();$('#dcres').scrollIntoView({behavior:'smooth',block:'start'})}};step()}
/* results */
function dcSvgHist(A,N,cols){const lo=Math.min(...A.sc[0],...A.sc[1]),hi=Math.max(...A.sc[0],...A.sc[1]),bw=Math.max(5,Math.ceil((hi-lo)/36/5)*5),b0=Math.floor(lo/bw)*bw,nb=Math.floor((hi-b0)/bw)+1,h=[new Array(nb).fill(0),new Array(nb).fill(0)];
 [0,1].forEach(s=>A.sc[s].forEach(v=>h[s][Math.floor((v-b0)/bw)]++));const mx=Math.max(...h[0],...h[1]),W=560,H=170,pl=8,bwid=(W-pl*2)/nb;
 const bars=[0,1].map(s=>h[s].map((v,j)=>`<rect x="${(pl+j*bwid+(s?bwid*.5:0)).toFixed(1)}" y="${(H-22-v/mx*(H-34)).toFixed(1)}" width="${(bwid*.5-1).toFixed(1)}" height="${(v/mx*(H-34)).toFixed(1)}" fill="${cols[s]}" rx="1.5"><title>${b0+j*bw}–${b0+j*bw+bw-1}: ${v} innings</title></rect>`).join('')).join('');
 const ticks=Array.from({length:nb},(_,j)=>j).filter(j=>j%Math.ceil(nb/8)===0).map(j=>`<text x="${(pl+j*bwid).toFixed(1)}" y="${H-6}" font-size="11" fill="currentColor" opacity=".6">${b0+j*bw}</text>`).join('');
 return `<svg viewBox="0 0 ${W} ${H}" class="dc-svg" role="img" aria-label="Score distribution">${bars}${ticks}</svg>`}
function dcSvgConv(A,col){const c=A.conv,W=560,H=120,x=n=>8+(n/c[c.length-1][0])*(W-16),y=p=>H-14-(p-.0)*(H-28);let lo=Math.min(...c.map(z=>z[1])),hi=Math.max(...c.map(z=>z[1]));lo=Math.max(0,lo-.05);hi=Math.min(1,hi+.05);const yy=p=>H-14-(p-lo)/(hi-lo||1)*(H-28);
 const d=c.map((z,j)=>(j?'L':'M')+x(z[0]).toFixed(1)+' '+yy(z[1]).toFixed(1)).join(' '),fin=c[c.length-1][1];
 return `<svg viewBox="0 0 ${W} ${H}" class="dc-svg" role="img" aria-label="Win chance as matches were played"><line x1="8" x2="${W-8}" y1="${yy(.5)}" y2="${yy(.5)}" stroke="currentColor" opacity=".25" stroke-dasharray="4 4"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.5"/><text x="${W-10}" y="${Math.max(12,yy(fin)-6)}" text-anchor="end" font-size="12" font-weight="700" fill="${col}">${(fin*100).toFixed(1)}%</text><text x="10" y="12" font-size="11" fill="currentColor" opacity=".6">${(hi*100).toFixed(0)}%</text><text x="10" y="${H-2}" font-size="11" fill="currentColor" opacity=".6">${(lo*100).toFixed(0)}%</text></svg>`}
function dcRes(){const el=$('#dcres');if(!el||!DC.R)return;const{S,A,N}=DC.R,cols=dcCols(),nm=S.nm,pA=A.win[0]/N*100,avg=s=>A.sc[s].reduce((x,y)=>x+y,0)/N,pct=x=>(x/N*100).toFixed(1)+'%';
 const mvp=[...A.potm].map((v,g)=>[g,v]).sort((a,b)=>b[1]-a[1])[0],sideOf=g=>g<11?0:1;
 const tabs=[['bat','Batting'],['bowl','Bowling'],['h2h','Head to head'],['key','Keys to victory'],['rec','Records'],['rep','Match replay']];
 el.innerHTML=`<div class="dc-card dc-top" style="--ca:${cols[0]};--cb:${cols[1]}"><div class="dc-wl"><div><small>${esc(nm[0])}</small><b>${pA.toFixed(1)}%</b><span>${A.win[0].toLocaleString('en-IN')} wins</span></div><div class="dc-wm"><small>${N.toLocaleString('en-IN')} matches</small><i>${DC.form==='season'?'each player as he played that season':'career T20 numbers, all leagues'}${S.eraL?' · '+esc(S.eraL):''}</i></div><div class="dc-r"><small>${esc(nm[1])}</small><b>${(100-pA).toFixed(1)}%</b><span>${A.win[1].toLocaleString('en-IN')} wins</span></div></div>
 <div class="dc-wbar"><span style="width:${pA}%"></span></div>
 <div class="dc-kp"><div><b>${avg(0).toFixed(0)}</b><small>${esc(nm[0])} average score</small></div><div><b>${avg(1).toFixed(0)}</b><small>${esc(nm[1])} average score</small></div><div><b>${pct(A.p200[0])} · ${pct(A.p200[1])}</b><small>Chance of 200+ (A · B)</small></div><div><b>${pct(A.bf)}</b><small>Won by the side batting first</small></div><div><b>${A.tie.toLocaleString('en-IN')}</b><small>Ties settled by a super over</small></div>${mvp&&mvp[1]?`<div><b>${esc(S.lbl[mvp[0]])}</b><small>Player of the series: best on the winning side in ${pct(mvp[1])} of matches</small></div>`:''}</div>
 <div class="dc-ch"><div><h6>How the win chance settled</h6>${dcSvgConv(A,cols[0])}</div><div><h6>Score spread <i style="background:${cols[0]}"></i>${esc(nm[0])} <i style="background:${cols[1]}"></i>${esc(nm[1])}</h6>${dcSvgHist(A,N,cols)}</div></div></div>
 <div class="dc-tabs" role="tablist">${tabs.map(t=>`<button data-dct="${t[0]}" aria-pressed="${DC.tab===t[0]}">${t[1]}</button>`).join('')}</div><div class="dc-card" id="dctab"></div>`;dcTab()}
function dcTab(){const el=$('#dctab');if(!el)return;const t=DC.tab;el.innerHTML=t==='bat'?dcBatT():t==='bowl'?dcBowlT():t==='h2h'?dcH2H():t==='key'?dcKey():t==='rec'?dcRec():dcRep()}
function dcTable(kind,cols,rows){const sk=DC.sort[kind],c=cols.find(x=>x[0]===sk)||cols[2];rows.sort((a,b)=>{const x=a[c[0]],y=b[c[0]],na=x==null||!isFinite(x),nb=y==null||!isFinite(y);if(na||nb)return na-nb;return c[3]?x-y:y-x});const[ca,cb]=dcCols();
 return `<div class="dc-tw"><table class="dc-t"><thead><tr>${cols.map(x=>`<th${x[0]===c[0]?' class="on"':''}${x[2]!=null?` data-dcsort="${kind}:${x[0]}" title="Sort"`:''}>${x[1]}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><td><i class="dc-dot" style="background:${r.s?cb:ca}"></i>${esc(r.n)}</td>${cols.slice(1).map(x=>`<td>${x[4]?x[4](r):dcF(r[x[0]],x[2]||0)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function dcBatT(){const{S,A,N}=DC.R,rows=[];for(let g=0;g<22;g++){if(!A.inn[g])continue;const b=A.balls[g],bd=A.f4[g]+A.s6[g];rows.push({n:S.lbl[g],s:g<11?0:1,inn:A.inn[g],runs:A.runs[g],rpm:A.runs[g]/N,avg:A.outs[g]?A.runs[g]/A.outs[g]:null,sr:b?A.runs[g]*100/b:null,f4:A.f4[g],s6:A.s6[g],bpb:bd?b/bd:null,n50:A.n50[g],n100:A.n100[g],duck:A.duck[g],hs:A.hs[g]+(A.hsno[g]?.5:0),hsT:A.hs[g]+(A.hsno[g]?'*':'')})}
 return `<p class="dc-sub">Totals across all ${N.toLocaleString('en-IN')} matches. Tap a column to sort.</p>`+dcTable('bat',[['n','Batter'],['inn','Inns',0],['runs','Runs',0],['rpm','Runs per match',1],['avg','Average',1],['sr','Strike rate',1],['f4','4s',0],['s6','6s',0],['bpb','Balls per boundary',1,1],['n50','50s',0],['n100','100s',0],['duck','Ducks',0],['hs','Best',0,0,r=>r.hsT]],rows)}
function dcBowlT(){const{S,A,N}=DC.R,rows=[];for(let g=0;g<22;g++){if(!A.wb[g])continue;const b=A.wb[g];rows.push({n:S.lbl[g],s:g<11?0:1,ov:b/6,wk:A.ww[g],wpm:A.ww[g]/N,r:A.wr[g],ec:A.wr[g]*6/b,av:A.ww[g]?A.wr[g]/A.ww[g]:null,sr:A.ww[g]?b/A.ww[g]:null,dot:A.wd[g]*100/b,w3:A.w3[g],w5:A.w5[g],hat:A.hat[g],bb:A.bw[g][0]*1000-A.bw[g][1],bbT:A.bw[g][0]+'/'+A.bw[g][1]})}
 const pt=[0,1].map(s=>[...S.side[1-s].pt].map(i=>S.lbl[s*11+i])).flat();
 return `<p class="dc-sub">Totals across all ${N.toLocaleString('en-IN')} matches.${pt.length?` Part-time bowlers used: ${esc(pt.join(', '))}.`:''}</p>`+dcTable('bowl',[['n','Bowler'],['ov','Overs',0,0,r=>dcF(Math.floor(r.ov))+(Math.round(r.ov*6)%6?'.'+Math.round(r.ov*6)%6:'')],['wk','Wickets',0],['wpm','Wickets per match',2],['r','Runs',0],['ec','Economy',2,1],['av','Average',1,1],['sr','Strike rate',1,1],['dot','Dot %',1],['w3','3+ wkts',0],['w5','5+ wkts',0],['hat','Hat-tricks',0],['bb','Best',0,0,r=>r.bbT]],rows)}
function dcH2H(){const{S,A,N}=DC.R,d=DC.h2h,bs=d,ws=1-d,P=A.pr[bs],bow=S.side[bs].pool.map(b=>b.i),nm=S.nm,lg=[];let tb=0,tr=0,to=0;
 for(let j=0;j<11;j++)for(const k of bow){const q=(j*11+k)*5;tb+=P[q];tr+=P[q+1];to+=P[q+2]}const mSR=tb?tr*100/tb:130,mO=to?tb/to:20;
 const rowsH=[...Array(11).keys()].filter(j=>bow.some(k=>P[(j*11+k)*5])).map(j=>`<tr><th>${esc(S.lbl[bs*11+j])}</th>${bow.map(k=>{const q=(j*11+k)*5,b=P[q],r=P[q+1],o=P[q+2];if(!b)return'<td class="dc-na">–</td>';const sr=r*100/b,bpd=o?b/o:null,sc=Math.max(-1,Math.min(1,(sr/mSR-1)*1.6-((bpd?mO/bpd:0)-1)*.8));
  return `<td style="--h:${(sc*50+50).toFixed(0)}" title="${esc(S.lbl[bs*11+j])} v ${esc(S.lbl[ws*11+k])}: ${dcF(r)} runs off ${dcF(b)} balls, out ${dcF(o)} times"><b>${dcF(sr,0)}</b><small>${o?'out '+dcF(o)+'×':'never out'}</small></td>`}).join('')}</tr>`).join('');
 for(let j=0;j<11;j++)for(const k of bow){const q=(j*11+k)*5;if(P[q])lg.push({j,k,b:P[q],r:P[q+1],o:P[q+2],s6:P[q+4]})}
 const tO=lg.slice().sort((a,b)=>b.o-a.o).slice(0,6),tR=lg.slice().sort((a,b)=>b.r-a.r).slice(0,6),bn=x=>esc(S.lbl[bs*11+x.j]),wn=x=>esc(S.lbl[ws*11+x.k]);
 return `<div class="dc-seg dc-dir">${[0,1].map(x=>`<button data-dch="${x}" aria-pressed="${d===x}">${esc(nm[x])} batting</button>`).join('')}</div>
 <p class="dc-sub">Each cell: strike rate and dismissals across all ${N.toLocaleString('en-IN')} matches. Green means the batter won the duel, red the bowler.${S.MUok?' Career head-to-heads from real matches shape each duel.':''}</p>
 <div class="dc-tw"><table class="dc-t dc-mx"><thead><tr><th></th>${bow.map(k=>`<th>${esc(S.lbl[ws*11+k])}</th>`).join('')}</tr></thead><tbody>${rowsH}</tbody></table></div>
 <div class="dc-2"><div><h6>Who got whom</h6><ol class="dc-li">${tO.map(x=>`<li><b>${wn(x)}</b> dismissed <b>${bn(x)}</b> ${dcF(x.o)} times <small>once every ${dcF(x.b/x.o,0)} balls</small></li>`).join('')}</ol></div><div><h6>Who took the runs</h6><ol class="dc-li">${tR.map(x=>`<li><b>${bn(x)}</b> took ${dcF(x.r)} off <b>${wn(x)}</b> <small>SR ${dcF(x.r*100/x.b,0)}, ${dcF(x.s6)} sixes</small></li>`).join('')}</ol></div></div>`}
function dcKey(){const{S,A,N}=DC.R,nm=S.nm,base=[A.win[0]/N,A.win[1]/N],pc=x=>(x*100).toFixed(0)+'%';
 const blk=s=>{const it=[],iw=[];for(let p=0;p<11;p++){const g=s*11+p;if(A.k30[g]>=N*.08)it.push({u:A.k30w[g]/A.k30[g]-base[s],t:`When <b>${esc(S.lbl[g])}</b> scores 30+ <small>(${pc(A.k30[g]/N)} of matches)</small>`,w:A.k30w[g]/A.k30[g]});if(A.k2[g]>=N*.08)iw.push({u:A.k2w[g]/A.k2[g]-base[s],t:`When <b>${esc(S.lbl[g])}</b> takes 2+ wickets <small>(${pc(A.k2[g]/N)} of matches)</small>`,w:A.k2w[g]/A.k2[g]})}
  it.sort((a,b)=>b.u-a.u);iw.sort((a,b)=>b.u-a.u);const potm=[...Array(11).keys()].map(p=>[s*11+p,A.potm[s*11+p]]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,5);
  return `<div><h6>${esc(nm[s])} <small>win ${pc(base[s])} overall</small></h6><ol class="dc-li dc-key">${it.slice(0,4).concat(iw.slice(0,4)).map(x=>`<li>${x.t}<span class="dc-kw"><b>${pc(x.w)}</b><small>${x.u>=0?'+':''}${(x.u*100).toFixed(0)} pts</small></span></li>`).join('')||'<li>No single player swings it.</li>'}</ol>
  <h6 style="margin-top:14px">Player of the match awards</h6><ol class="dc-li">${potm.map(x=>`<li><b>${esc(S.lbl[x[0]])}</b> ${dcF(x[1])} <small>${pc(x[1]/N)} of matches</small></li>`).join('')}</ol></div>`};
 return `<p class="dc-sub">The players whose good day changes the result most: their side's win rate when they deliver, against its overall win rate.</p><div class="dc-2">${blk(0)}${blk(1)}</div>`}
function dcRec(){const{S,A,N}=DC.R,nm=S.nm,L=[],g=x=>esc(S.lbl[x]);
 if(A.hiT)L.push(['Highest total',`${esc(nm[A.hiT.s])} ${A.hiT.r}/${A.hiT.w}`]);if(A.loT)L.push(['Lowest total',`${esc(nm[A.loT.s])} ${A.loT.r}/${A.loT.w}`]);
 if(A.bi)L.push(['Best innings',`${g(A.bi.g)} ${A.bi.r}${A.bi.no?'*':''} off ${A.bi.b} balls`]);if(A.bf2)L.push(['Best bowling',`${g(A.bf2.g)} ${A.bf2.w}/${A.bf2.r}`]);
 if(A.bigR)L.push(['Biggest win by runs',`${esc(nm[A.bigR.s])} by ${A.bigR.mg} runs`]);if(A.bigW)L.push(['Biggest win by wickets',`${esc(nm[A.bigW.s])} by ${A.bigW.mg} wickets with ${A.bigW.bl} balls left`]);
 L.push(['Hundreds',`${dcF(A.ton)} in ${N.toLocaleString('en-IN')} matches (one every ${A.ton?dcF(N/A.ton,0):'–'} matches)`]);L.push(['Hat-tricks',dcF(A.hatT)]);
 [0,1].forEach(s=>{const sc=A.sc[s],mx=Math.max(...sc);let ao=0;A.wk[s].forEach(w=>{if(w===10)ao++});L.push([`${esc(nm[s])} bowled out`,`${(ao/N*100).toFixed(1)}% of innings`])});
 const sx=[0,1].map(s=>{let n=0;for(let p=0;p<11;p++)n+=A.s6[s*11+p];return n/N});L.push(['Sixes per match',`${esc(nm[0])} ${sx[0].toFixed(1)} · ${esc(nm[1])} ${sx[1].toFixed(1)}`]);
 return `<div class="dc-recs">${L.map(x=>`<div><small>${x[0]}</small><b>${x[1]}</b></div>`).join('')}</div>`}
function dcRep(){const{S,A}=DC.R;if(A.drama==null)return'<p class="note">No match to replay.</p>';const m=dcMatch(S,A.drama,null,true),nm=S.nm,ov=b=>Math.floor(b/6)+'.'+b%6;
 const how=(I,s,p)=>{const o=I.ob[p];if(o===-1)return I.bat[p]?'not out':'';if(o===-2)return'run out';return'b '+esc(S.lbl[(1-s)*11+o])};
 const card=(I,j)=>{const s=j?1-m.f:m.f,o=1-s,bats=[...Array(11).keys()].filter(p=>I.bat[p]),bwl=[...Array(11).keys()].filter(p=>I.wb[p]);
  return `<div class="dc-sc"><h6>${esc(nm[s])} <b>${I.r}/${I.w}</b> <small>(${ov(I.lb)} overs)</small></h6><table class="dc-t"><thead><tr><th>Batter</th><th></th><th>R</th><th>B</th><th>4s</th><th>6s</th></tr></thead><tbody>${bats.map(p=>`<tr><td>${esc(S.lbl[s*11+p])}</td><td class="dc-how">${how(I,s,p)}</td><td><b>${I.br[p]}</b></td><td>${I.bb[p]}</td><td>${I.b4[p]}</td><td>${I.b6[p]}</td></tr>`).join('')}</tbody></table>
  <table class="dc-t"><thead><tr><th>Bowler</th><th>O</th><th>R</th><th>W</th><th>Dots</th></tr></thead><tbody>${bwl.map(p=>`<tr><td>${esc(S.lbl[o*11+p])}</td><td>${ov(I.wb[p])}</td><td>${I.wr[p]}</td><td><b>${I.ww[p]}</b></td><td>${I.wd[p]}</td></tr>`).join('')}</tbody></table></div>`};
 const I2=m.I[1],s2=1-m.f,tgt=m.I[0].r+1,ev=I2.ev.filter(e=>e[0]>=Math.max(0,I2.ev[I2.ev.length-1][0]-1));
 const com=ev.map(e=>{const[o,l,st,k,rn,r,w,by]=e,need=tgt-r,bl=120-(o*6+l),bt=esc(S.lbl[s2*11+st]),bw=esc(S.lbl[m.f*11+k]),what=rn===-1?'wide':rn===-2?`<b class="dc-w">OUT</b> ${bt}`:rn===-3?`<b class="dc-w">RUN OUT</b> ${bt}`:rn===4?'<b class="dc-4">FOUR</b>':rn===6?'<b class="dc-6">SIX</b>':rn===0?(by?'1 bye':'no run'):rn+' run'+(rn>1?'s':'');
  return `<li><span>${o}.${l}</span><div>${bw} to ${bt}: ${what}<small>${r}/${w}${need>0?` · need ${need} off ${bl}`:''}</small></div></li>`}).join('');
 const res=m.ty==='t'?`Tied, ${esc(nm[m.win])} won the super over (${esc(nm[1-m.f])} ${m.so[0]}, ${esc(nm[m.f])} ${m.so[1]})`:m.ty==='w'?`${esc(nm[m.win])} won by ${m.mg} wicket${m.mg===1?'':'s'} with ${m.bl} ball${m.bl===1?'':'s'} left`:`${esc(nm[m.win])} won by ${m.mg} run${m.mg===1?'':'s'}`;
 return `<p class="dc-sub">The closest finish of all ${DC.R.N.toLocaleString('en-IN')} matches (match ${(A.drama+1).toLocaleString('en-IN')}), replayed ball by ball.</p><h5 class="dc-res">${res}</h5><div class="dc-2">${card(m.I[0],0)}${card(I2,1)}</div><h6 style="margin-top:14px">The last two overs</h6><ol class="dc-com">${com}</ol>`}
/* events */
document.addEventListener('click',async e=>{const r=e.target.closest('#dcroot');if(!r)return;const b=e.target.closest('button,[data-dcsort]');if(!b)return;const sd=b.closest('[data-side]'),k=sd&&sd.dataset.side,Sd=k&&DC[k];
 if(b.dataset.dcsort){const[kind,c]=b.dataset.dcsort.split(':');DC.sort[kind]=c;dcTab();return}
 if(b.dataset.dct){DC.tab=b.dataset.dct;r.querySelectorAll('[data-dct]').forEach(x=>x.setAttribute('aria-pressed',x===b));dcTab();return}
 if(b.dataset.dch!=null){DC.h2h=+b.dataset.dch;dcTab();return}
 if(b.dataset.dcn){DC.n=+b.dataset.dcn;dcSave();dcRunHTML();return}
 const a=b.dataset.dca;if(!a)return;
 if(a==='run'){dcSave();dcGo();return}
 if(!Sd)return;const X=dcX(Sd.lg);
 if(a==='auto'&&X){Sd.xi=dcAuto(X,Sd.s,Sd.t);Sd.nm=''}
 else if(a==='add'&&X){const i=+b.dataset.i,j=Sd.xi.findIndex(p=>p.lg===Sd.lg&&p.s===Sd.s&&p.t===Sd.t&&p.i===i);if(j>=0)Sd.xi.splice(j,1);else{if(Sd.xi.length>=11){toastDC('Eleven already picked. Remove someone first.');return}const ag=X.ST.get(Sd.s+'|'+Sd.t).get(i);Sd.xi.push(dcPick(X,Sd.s,Sd.t,ag))}}
 else if(a==='rm')Sd.xi.splice(+b.dataset.j,1);
 else if(a==='up'||a==='dn'){const j=+b.dataset.j,t=a==='up'?j-1:j+1;if(t<0||t>=Sd.xi.length)return;[Sd.xi[j],Sd.xi[t]]=[Sd.xi[t],Sd.xi[j]]}
 dcSave();const op=sd.querySelector('.dc-pool')?.open,sc=sd.querySelector('.dc-pl')?.scrollTop;dcDraw();const nd=$(`#dcsides [data-side="${k}"]`);if(nd&&op!=null){const p=nd.querySelector('.dc-pool');if(p){p.open=op||a==='add';const pl=p.querySelector('.dc-pl');if(pl&&sc)pl.scrollTop=sc}}});
document.addEventListener('change',async e=>{const r=e.target.closest('#dcroot');if(!r)return;const t=e.target;
 if(t.dataset.dco){DC[t.dataset.dco]=t.value;dcSave();if(t.dataset.dco==='form')dcDraw();else dcRunHTML();return}
 const sd=t.closest('[data-side]');if(!sd)return;const k=sd.dataset.side,Sd=DC[k];
 if(t.dataset.dcs==='lg'){Sd.lg=t.value;t.disabled=true;try{const X=await dcIdx(Sd.lg);Sd.s=X.seasons[0];Sd.t=(X.teams[Sd.s]||[])[0]}catch(err){toastDC('That league could not be loaded.')}}
 else if(t.dataset.dcs==='s'){Sd.s=t.value;const X=dcX(Sd.lg),tl=X.teams[Sd.s]||[];if(!tl.includes(Sd.t)){const nmT=TN(Sd.t);Sd.t=tl.find(x=>TN(x)===nmT)??tl[0]}}
 else if(t.dataset.dcs==='t')Sd.t=+t.value;
 dcSave();dcDraw();const nd=$(`#dcsides [data-side="${k}"] .dc-pool`);if(nd)nd.open=true});
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||!t.dataset.dcnm)return;DC[t.dataset.dcnm].nm=t.value.trim();dcSave()});
function toastDC(msg){let t=$('#dctoast');if(!t){t=document.createElement('div');t.id='dctoast';t.className='dc-toast';document.body.appendChild(t)}t.textContent=msg;t.classList.add('on');clearTimeout(toastDC.t);toastDC.t=setTimeout(()=>t.classList.remove('on'),2200)}
function dcCSS(){const s=document.createElement('style');s.id='dc26';s.textContent=`
#dcroot{font-family:var(--fb)}#dcroot h5,#dcroot h6{margin:0}#dcroot h6{font:700 12px var(--fb);letter-spacing:.1em;text-transform:uppercase;color:var(--mute);margin-bottom:8px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}#dcroot h6 i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-left:6px}
.dc-hero{padding:22px;border-radius:22px;color:#fff;background:radial-gradient(110% 140% at 100% 0,rgba(242,183,5,.28),transparent 55%),linear-gradient(125deg,var(--night1),var(--night2));margin-bottom:14px;position:relative;overflow:hidden}
.dc-hero:after{content:"";position:absolute;right:-50px;top:-50px;width:200px;height:200px;border-radius:50%;border:24px solid rgba(255,255,255,.06)}
.dc-hero small{font:700 12px var(--fb);letter-spacing:.14em;text-transform:uppercase;color:#F2B705}.dc-hero h3{font:400 56px/1 var(--fd);margin:4px 0 6px;letter-spacing:.02em}.dc-hero p{margin:0;max-width:760px;opacity:.85;font-size:14.5px}
.dc-sides{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}.dc-vs{justify-self:center;font:400 30px/1 var(--fd);color:var(--accent);letter-spacing:.06em}
@media(min-width:960px){.dc-sides{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:start}.dc-vs{align-self:center}}
.dc-side{background:var(--card);border:1px solid var(--line);border-top:5px solid var(--tc);border-radius:18px;padding:14px;min-width:0}
.dc-sh{display:flex;align-items:center;gap:8px;margin-bottom:10px}.dc-tag{font:700 11px var(--fb);letter-spacing:.1em;text-transform:uppercase;color:#fff;background:var(--tc);border-radius:999px;padding:4px 9px;white-space:nowrap}
.dc-nm{flex:1;min-width:0;font:400 26px/1.1 var(--fd);letter-spacing:.03em;border:0;border-bottom:2px dashed transparent;background:transparent;color:var(--ink);padding:2px 0}.dc-nm:hover,.dc-nm:focus{border-bottom-color:var(--line);outline:0}
.dc-cnt{font:400 22px var(--fd);color:var(--mute)}.dc-cnt.ok{color:var(--accent)}
.dc-src{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto;gap:6px;align-items:end;margin-bottom:10px}@media(max-width:560px){.dc-src{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
.dc-src label,.dc-ctl label{display:flex;flex-direction:column;gap:3px;min-width:0}.dc-src span,.dc-ctl label span{font:700 10.5px var(--fb);letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
#dcroot select{font:600 13.5px var(--fb);padding:8px 9px;border-radius:10px;border:1px solid var(--line);background:var(--card2);color:var(--ink);min-width:0;width:100%}
.dc-auto,.dc-go{border:0;border-radius:10px;padding:9px 12px;font:700 13px var(--fb);cursor:pointer;background:var(--brand);color:var(--brand-ink,#fff);white-space:nowrap}
.dc-xi{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:4px}.dc-xi li{min-width:0;display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;background:var(--card2)}.dc-xi li.dc-empty{color:var(--mute);font-size:13.5px}
.dc-no{font:400 18px var(--fd);width:22px;text-align:center;color:var(--tc)}.dc-pn{flex:1;min-width:0}.dc-pn b{display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dc-pn small{display:block;color:var(--mute);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-bw{font:700 10px var(--fb);font-style:normal;text-transform:uppercase;letter-spacing:.06em;color:#14142B;background:var(--accent);border-radius:6px;padding:2px 5px;flex:none}
.dc-ord{display:flex;gap:2px}.dc-ord button{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:7px;width:26px;height:26px;cursor:pointer;font-size:13px;padding:0}.dc-ord button:disabled{opacity:.3;cursor:default}
.dc-pn small.dc-car{color:var(--accent)}.dc-warn{margin:8px 0 0;font-size:12.5px;color:var(--brand)}
.dc-pool{margin-top:10px}.dc-pool summary{cursor:pointer;font:700 13px var(--fb);padding:6px 0}.dc-pool summary small{font-weight:400;color:var(--mute);margin-left:6px}
.dc-pl{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:5px;max-height:330px;overflow:auto;padding:2px}
.dc-pl button{text-align:left;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--card);color:var(--ink);cursor:pointer;min-width:0}.dc-pl button b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dc-pl button small{display:block;font-size:11.5px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-pl button[aria-pressed=true]{border-color:var(--tc);background:color-mix(in srgb,var(--tc) 16%,var(--card));box-shadow:inset 3px 0 0 var(--tc)}
.dc-run{margin:14px 0}.dc-ctl{display:flex;flex-wrap:wrap;gap:12px;align-items:end;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:12px 14px}
.dc-seg{display:inline-flex;background:var(--card2);border-radius:12px;padding:3px;gap:3px;flex-wrap:wrap}.dc-seg button{border:0;background:transparent;color:var(--ink);border-radius:9px;padding:8px 11px;font:700 13px var(--fb);cursor:pointer}.dc-seg button[aria-pressed=true]{background:var(--brand);color:var(--brand-ink,#fff)}
.dc-go{font-size:15px;padding:12px 18px;margin-left:auto}.dc-go:disabled{opacity:.45;cursor:default}
.dc-prog{position:relative;margin-top:10px;height:30px;border-radius:999px;background:var(--card2);overflow:hidden}.dc-prog i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,var(--brand),var(--accent));transition:width .15s}.dc-prog span{position:relative;display:block;text-align:center;font:700 13px/30px var(--fb);color:var(--ink);mix-blend-mode:normal}
.dc-card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;margin-bottom:12px;min-width:0}
.dc-wl{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:end}.dc-wl small{display:block;font:400 22px/1.1 var(--fd);letter-spacing:.03em}.dc-wl b{display:block;font:400 54px/1 var(--fd)}.dc-wl span{color:var(--mute);font-size:13px}.dc-wl>div:first-child b{color:var(--ca)}.dc-r{text-align:right}.dc-r b{color:var(--cb)}
.dc-wm{text-align:center;color:var(--mute)}@media(max-width:600px){.dc-wl{grid-template-columns:1fr 1fr}.dc-wm{grid-column:1/-1;order:3}.dc-wl b{font-size:44px}}.dc-wm small{font:700 12px var(--fb)!important;letter-spacing:.1em;text-transform:uppercase}.dc-wm i{font-size:12px}
.dc-wbar{height:14px;border-radius:999px;background:var(--cb);overflow:hidden;margin:10px 0 14px}.dc-wbar span{display:block;height:100%;background:var(--ca);border-right:3px solid var(--card)}
.dc-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:12px}.dc-kp div{background:var(--card2);border-radius:12px;padding:10px}.dc-kp b{display:block;font:400 24px/1.1 var(--fd);color:var(--accent);letter-spacing:.02em}.dc-kp small{color:var(--mute);font-size:12px}
.dc-ch{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}@media(min-width:900px){.dc-ch{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}.dc-svg{width:100%;height:auto;display:block;color:var(--ink)}
.dc-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px}.dc-tabs button{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 14px;font:700 13.5px var(--fb);cursor:pointer}.dc-tabs button[aria-pressed=true]{background:var(--brand);border-color:var(--brand);color:var(--brand-ink,#fff)}
.dc-sub{margin:0 0 10px;color:var(--mute);font-size:13px}.dc-tw{overflow:auto;max-width:100%}
.dc-t{border-collapse:collapse;width:100%;font-size:13.5px;font-variant-numeric:tabular-nums}.dc-t th{font:700 11px var(--fb);letter-spacing:.06em;text-transform:uppercase;color:var(--mute);text-align:right;padding:8px 7px;border-bottom:1px solid var(--line);white-space:nowrap;position:sticky;top:0;background:var(--card)}
.dc-t th[data-dcsort]{cursor:pointer}.dc-t th.on{color:var(--accent)}.dc-t td{text-align:right;padding:7px;border-bottom:1px solid color-mix(in srgb,var(--line) 60%,transparent);white-space:nowrap}.dc-t td:first-child,.dc-t th:first-child{text-align:left}
.dc-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px}
.dc-mx td{text-align:center;background:color-mix(in srgb,#1E9E5A calc(var(--h)*1%),#D6334A);color:#fff;border:2px solid var(--card);border-radius:8px;min-width:74px}.dc-mx td b{display:block;font-size:14px}.dc-mx td small{font-size:11px;opacity:.9}.dc-mx th{text-align:center}.dc-mx tbody th{text-align:left;color:var(--ink);font:600 13px var(--fb);text-transform:none;letter-spacing:0;position:static}.dc-mx td.dc-na{background:var(--card2);color:var(--mute)}
.dc-dir{margin-bottom:10px}
.dc-2{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);margin-top:14px}@media(min-width:900px){.dc-2{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
.dc-li{margin:0;padding-left:20px;display:grid;gap:6px;font-size:14px}.dc-li small{color:var(--mute);margin-left:4px}
.dc-key li{display:flex;justify-content:space-between;gap:10px;align-items:center}.dc-kw{text-align:right;white-space:nowrap}.dc-kw b{font:400 22px var(--fd);color:var(--accent)}.dc-kw small{display:block;margin:0}
.dc-recs{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}.dc-recs div{background:var(--card2);border-radius:12px;padding:12px}.dc-recs small{display:block;font:700 11px var(--fb);letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin-bottom:4px}.dc-recs b{font-size:15px}
.dc-res{font:400 28px/1.1 var(--fd);letter-spacing:.02em;margin:0 0 6px!important;color:var(--accent)}
.dc-sc h6 b{font:400 22px var(--fd);color:var(--ink);letter-spacing:.02em}.dc-sc .dc-t{margin-bottom:10px}.dc-how{color:var(--mute);text-align:left!important;font-size:12.5px}
.dc-com{list-style:none;margin:0;padding:0;display:grid;gap:4px}.dc-com li{display:flex;gap:10px;padding:7px 10px;border-radius:10px;background:var(--card2);font-size:14px}.dc-com li>span{font:400 18px var(--fd);color:var(--mute);min-width:34px}.dc-com small{display:block;color:var(--mute);font-size:12px}
.dc-w{color:#D6334A}.dc-4{color:#1E9E5A}.dc-6{color:#F2B705}
.dc-toast{position:fixed;left:50%;bottom:90px;transform:translate(-50%,20px);background:var(--night1);color:#fff;padding:10px 16px;border-radius:12px;font:600 14px var(--fb);opacity:0;transition:.2s;z-index:99;pointer-events:none}.dc-toast.on{opacity:1;transform:translate(-50%,0)}
`;document.head.appendChild(s)}

