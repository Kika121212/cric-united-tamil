/* ---- ui22: IPL 2027 auction scouting room + auction form guide (More tab) ----
   Data: ps/mfg.txt (tools/form/build_form.py): last-12-month T20 form for every player on the auction list. */
const NOLG=k=>k==='cmp'||k==='scout'||k==='form';
let fgOrig2='',fgT=0,FG=null,fgComp='ALL',fgRole='',fgNeed='',fgOrig='',fgCap='',fgMax=0,fgSort='score',fgSel=null,fgFSort='mom',fgFStat='',fgQ='';
const fgLoad=async()=>{if(FG)return FG;FG=(await ldPSF('fg')).fg;FG.P.forEach(p=>{p.k=p.sr});return FG};
const fgN=(v,d=1)=>v==null||!isFinite(v)?'—':(+v).toFixed(d),fgI=v=>v==null?'—':Math.round(v).toLocaleString('en-IN'),
 fgSR=(r,b)=>b?r/b*100:null,fgEc=(r,b)=>b?r/b*6:null,fgOv=b=>Math.floor(b/6)+(b%6?'.'+b%6:''),fgPc=(a,b)=>b?a/b*100:null,
 fgPr=l=>l>=100?'₹'+String(+(l/100).toFixed(2))+' cr':'₹'+l+' L',
 fgRN={bat:'Batter',wk:'Wicketkeeper',ar:'All-rounder',bowl:'Bowler'},fgGrp={ALL:'All T20',SMAT:'SMAT',LG:'Leagues',T20I:'T20Is'},
 fgDays=d=>{if(!d)return null;const a=new Date(d+'T00:00:00Z'),b=new Date(FG.w[1]+'T00:00:00Z');return Math.round((b-a)/864e5)},
 fgDate=n=>{const s=String(n);return s.slice(6,8)+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+s.slice(4,6)-1]+' '+s.slice(2,4)},
 fgCC=c=>({India:'IND','South Africa':'SA','New Zealand':'NZ',Australia:'AUS',England:'ENG','Sri Lanka':'SL','West Indies':'WI',Afghanistan:'AFG',USA:'USA',Zimbabwe:'ZIM'}[c]||c.slice(0,3).toUpperCase());
/* form: last 5 matches in the window vs the whole window */
function fgForm(p){const a=p.s&&p.s.ALL;if(!a)return{k:'none',t:'No recent data'};const L=(p.log||[]).filter(x=>x[13]===0);const dd=fgDays(p.last);if(dd!=null&&dd>120)return{k:'idle',t:'Not played lately',mom:null};if(a.m<4||L.length<4)return{k:'lim',t:'Limited',mom:null};
 const l5=L.slice(-5),f5=l5.reduce((s,x)=>s+x[11],0)/l5.length,base=a.fp||1,mom=f5/base;return{k:mom>=1.25&&f5>=30?'hot':mom<=.75?'cold':'ok',t:mom>=1.25&&f5>=30?'Hot':mom<=.75?'Cooling':'Steady',mom,f5}}
function fgYoY(p){const a=p.s&&p.s.ALL,b=p.prev;if(!a||!b||b.m<4||a.m<4)return null;return(a.fp-b.fp)/Math.max(b.fp,8)}
function fgStats(p,g){return p.s&&p.s[g]||null}
/* squad-need finder: each need = [label, test, sort value, short explanation] */
const FG_NEEDS={
 pp:['Powerplay hitter',(s,p)=>s.bat&&s.bat[0]&&s.bat[0][1]>=30,s=>fgSR(s.bat[0][0],s.bat[0][1]),'Strike rate in overs 1–6 (30+ balls)'],
 fin:['Finisher',(s,p)=>s.bat&&s.bat[2]&&s.bat[2][1]>=20,s=>fgSR(s.bat[2][0],s.bat[2][1]),'Strike rate in the death overs (20+ balls)'],
 anc:['Top-order anchor',(s,p)=>s.b>=80&&s.pos&&s.pos<=4,s=>s.r/Math.max(s.o,1)*Math.min(1,fgSR(s.r,s.b)/125),'Average, discounted below SR 125 (top 4)'],
 deathb:['Death bowler',(s,p)=>s.bowl&&s.bowl[2]&&s.bowl[2][0]>=30,s=>-fgEc(s.bowl[2][1],s.bowl[2][0])+s.bowl[2][2]*.15,'Economy in the death overs (5+ overs)'],
 newb:['New-ball bowler',(s,p)=>s.bowl&&s.bowl[0]&&s.bowl[0][0]>=36,s=>-fgEc(s.bowl[0][1],s.bowl[0][0])+s.bowl[0][2]*.25,'Powerplay economy and wickets (6+ overs)'],
 spin:['Middle-overs spinner',(s,p)=>p.bt==='Spin'&&s.bowl&&s.bowl[1]&&s.bowl[1][0]>=48,s=>-fgEc(s.bowl[1][1],s.bowl[1][0])+s.bowl[1][2]*.2,'Spinners: economy in overs 7–15 (8+ overs)'],
 wkb:['Keeper-batter',(s,p)=>p.role==='wk'&&s.b>=40,s=>s.r*fgSR(s.r,s.b)/100/Math.max(s.i,1),'Keepers: runs per innings × strike rate'],
 val:['Value pick',(s,p)=>p.score>=55,(s,p)=>p.score/Math.max(p.pr/100,.2),'Scout score per crore of reserve price']};
const FG_SORT={score:['Scout score',p=>p.score??-1],r:['Runs',(p,s)=>s.r],sr:['Strike rate (60+ balls)',(p,s)=>s.b>=60?fgSR(s.r,s.b):-1],w:['Wickets',(p,s)=>s.w],
 ec:['Economy (10+ overs)',(p,s)=>s.bb>=60?-fgEc(s.rc,s.bb):-99],fp:['Form points / match',(p,s)=>s.fp],wpa:['Win impact / match',(p,s)=>s.wpa/s.m],six:['Sixes',(p,s)=>s.s6],dot:['Dot-ball % bowled (10+ overs)',(p,s)=>s.bb>=60?s.bdot/s.bb:-1]};
function fgPass(p){if(fgRole&&p.role!==fgRole)return false;if(fgOrig==='in'&&p.c!=='India')return false;if(fgOrig==='os'&&p.c==='India')return false;
 if(fgCap&&p.cu!==fgCap)return false;if(fgMax&&p.pr>fgMax)return false;return true}
const fgChip=(attr,v,cur,t)=>`<button class="fg-chip" data-${attr}="${v}" aria-pressed="${v===cur}">${t}</button>`;
function fgFilters(){return `<div class="fg-row"><span class="fg-lb">Role</span>${[['','All'],['bat','Batters'],['wk','Keepers'],['ar','All-rounders'],['bowl','Bowlers']].map(x=>fgChip('fgr',x[0],fgRole,x[1])).join('')}</div>
 <div class="fg-row"><span class="fg-lb">Pool</span>${[['','Everyone'],['in','Indian'],['os','Overseas']].map(x=>fgChip('fgo',x[0],fgOrig,x[1])).join('')}${[['','Capped + uncapped'],['C','Capped'],['U','Uncapped']].map(x=>fgChip('fgc',x[0],fgCap,x[1])).join('')}
 <label class="fg-sel">Reserve up to <select data-fgmax>${[[0,'Any price'],[30,'₹30 L'],[50,'₹50 L'],[75,'₹75 L'],[100,'₹1 cr'],[150,'₹1.5 cr'],[200,'₹2 cr']].map(x=>`<option value="${x[0]}"${x[0]===fgMax?' selected':''}>${x[1]}</option>`).join('')}</select></label></div>`}
function fgHead(t,sub){return `<div class="fg-hero"><div><div class="fg-kick">IPL 2027 auction · ${FG.P.length} players on the list</div><h3>${t}</h3><p>${sub}</p></div>
 <div class="fg-hk"><b>${FG.nm}</b><span>found in Cricsheet</span></div><div class="fg-hk"><b>${FG.P.filter(p=>p.s&&p.s.ALL).length}</b><span>played in last 12 months</span></div></div>`}
function fgTags(p){const t=[],f=fgForm(p),y=fgYoY(p),a=p.s&&p.s.ALL;if(f.k==='hot')t.push(['hot','🔥 Hot form']);if(f.k==='cold')t.push(['cold','Cooling off']);
 if(y!=null&&y>=.25)t.push(['up','Rising '+Math.round(y*100)+'%']);if(y!=null&&y<=-.25)t.push(['down','Dipping '+Math.round(y*100)+'%']);
 if(p.score>=70&&p.pr<=50)t.push(['val','Value pick']);if(a&&a.comps&&a.comps.some(c=>c==='T20I'||c==='IPL'))t.push(['big','Big-stage exposure']);
 if(a&&a.m<6)t.push(['warn','Small sample']);const dd=fgDays(p.last);if(dd!=null&&dd>120)t.push(['warn','Inactive '+dd+' days']);
 if(p.arch_b)t.push(['dna',p.arch_b]);if(p.arch_w)t.push(['dna',p.arch_w]);return t.map(x=>`<span class="fg-tag ${x[0]}">${x[1]}</span>`).join('')}
/* ---------- section 1: scouting room ---------- */
async function rScout(body){body.innerHTML='<p class="note">Loading the auction scouting data…</p>';try{await fgLoad()}catch(e){body.innerHTML='<p class="note">The auction scouting data could not be loaded.</p>';return}
 if(fgSel!=null){const p=FG.P.find(x=>x.sr===fgSel);if(p){body.innerHTML='<div class="fg-wrap">'+fgDetail(p)+'</div>';fgDrawDNA(body,p);return}}
 const g=fgComp,need=fgNeed&&FG_NEEDS[fgNeed];let L=FG.P.filter(p=>fgPass(p)&&fgStats(p,g));
 if(need)L=L.filter(p=>need[1](fgStats(p,g),p)).sort((a,b)=>need[2](fgStats(b,g),b)-need[2](fgStats(a,g),a));
 else{const f=FG_SORT[fgSort][1];L.sort((a,b)=>f(b,fgStats(b,g))-f(a,fgStats(a,g)))}
 const row=(p,i)=>{const s=fgStats(p,g),bt=s.b>0,bw=s.bb>0,nv=need?need[2](s,p):null;
  return `<button class="fg-card" data-fgp="${p.sr}"><span class="fg-rk">${i+1}</span><span class="fg-who"><b>${esc(p.n)}</b><small>${fgRN[p.role]||''} · ${fgCC(p.c)}${p.st?' · '+esc(p.st):''} · ${fgPr(p.pr)} · ${p.cu==='C'?'Capped':p.cu==='U'?'Uncapped':'Associate'}</small><span class="fg-tags">${fgTags(p)}</span></span>
  <span class="fg-line">${bt?`<span><b>${fgI(s.r)}</b> runs · SR <b>${fgN(fgSR(s.r,s.b),0)}</b> · ${s.f4}×4 ${s.s6}×6</span>`:''}${bw?`<span><b>${s.w}</b> wkts · econ <b>${fgN(fgEc(s.rc,s.bb),2)}</b> · dots ${fgN(fgPc(s.bdot,s.bb),0)}%</span>`:''}${s.st||s.ct?`<span>${s.ct} ct${s.st?' · '+s.st+' st':''}</span>`:''}<small>${s.m} matches · ${s.comps.join(', ')}</small>${need?`<small class="fg-nv">${esc(need[0])}: <b>${fgN(nv,fgNeed==='val'?0:1)}</b></small>`:''}</span>
  <span class="fg-sc"><b>${p.score??'—'}</b><i style="--v:${p.score||0}%"></i><small>scout</small></span></button>`};
 body.innerHTML='<div class="fg-wrap">'+fgHead('Auction scouting room','Recent performers from the auction list over the last 12 months ('+fgDate(+FG.w[0].replace(/-/g,''))+' – '+fgDate(+FG.w[1].replace(/-/g,''))+'): SMAT, every league and T20Is. Tap a player for full stats, phase splits, player DNA and an auction lens.')+
  `<div class="fg-panel"><div class="fg-row"><span class="fg-lb">Played in</span>${Object.keys(fgGrp).map(k=>fgChip('fgg',k,g,fgGrp[k])).join('')}</div>${fgFilters()}
  <div class="fg-row"><span class="fg-lb">I need a…</span>${fgChip('fgn','',fgNeed,'Best overall')}${Object.keys(FG_NEEDS).map(k=>fgChip('fgn',k,fgNeed,FG_NEEDS[k][0])).join('')}</div>
  ${need?`<p class="fg-note">Ranked by ${esc(need[3])}, using ${fgGrp[g]} matches only.</p>`:`<div class="fg-row"><label class="fg-sel">Sort by <select data-fgsort>${Object.keys(FG_SORT).map(k=>`<option value="${k}"${k===fgSort?' selected':''}>${FG_SORT[k][0]}</option>`).join('')}</select></label><span class="fg-note">${L.length} players</span></div>`}</div>
  <div class="fg-list">${L.slice(0,60).map(row).join('')||'<p class="note">No listed player fits these filters.</p>'}</div>${L.length>60?`<p class="fg-note">Showing the top 60 of ${L.length}. Narrow the filters to see more.</p>`:''}
  <details class="fg-how"><summary>How the scout score and form points work</summary><p><b>Form points</b> per match: 1 per run, +1 per four, +2 per six, +8/+16/+32 for 30/50/100, strike-rate bonus up to ±6 (10+ balls); 25 per wicket, +1 per dot ball, +8/+16 for 3/4 wickets, economy bonus up to ±9 (2+ overs); 8 per catch, 12 per stumping, 10 per run out.</p>
  <p><b>Scout score</b> (0–100): 65% strength-weighted form points per match (IPL ×1.35, SA20 ×1.25, other big leagues ×1.15–1.2, T20Is between Full Members ×1.3, SMAT ×1.0) and 35% win-probability added per match, as percentiles among listed players, pulled toward 50 when a player has few matches.</p>
  <p>Players are matched to Cricsheet by date of birth where possible, otherwise by name and state team; ${FG.P.length-FG.nm} listed players have no ball-by-ball T20 data on Cricsheet (many play only in state leagues that Cricsheet does not cover, and Afghanistan internationals are withheld by Cricsheet).</p></details></div>`}
/* ---------- player detail ---------- */
function fgBatTable(s){if(!s.b&&!s.i)return '';const ph=s.bat||[],P=['Powerplay (1–6)','Middle (7–15)','Death (16–20)'];
 return `<h4>Batting</h4><div class="fg-kpis">${[['Runs',fgI(s.r)],['Innings',s.i],['Average',s.o?fgN(s.r/s.o,1):s.r?s.r+'*':'—'],['Strike rate',fgN(fgSR(s.r,s.b),1)],['Fours',s.f4],['Sixes',s.s6],['Boundary %',fgN(fgPc(s.f4+s.s6,s.b),1)],['Dot-ball %',fgN(fgPc(s.dot,s.b),1)],['Balls / boundary',s.f4+s.s6?fgN(s.b/(s.f4+s.s6),1):'—'],['30s · 50s · 100s',s.c30+' · '+s.c50+' · '+s.c100],['Highest',s.hs?s.hs[0]+(s.hs[1]?'*':''):'—'],['Not outs · ducks',(s.i-s.o)+' · '+s.d0],['Avg. position',s.pos??'—'],['Balls faced',fgI(s.b)]].map(k=>`<div><span>${k[0]}</span><b>${k[1]}</b></div>`).join('')}</div>
 <div class="tw"><table class="fg-t"><tr><th>Phase</th><th>Runs</th><th>Balls</th><th>SR</th><th>Outs</th><th>Avg</th><th>4s</th><th>6s</th><th>Dot %</th><th>Bdry %</th></tr>${P.map((n,i)=>{const x=ph[i];return x?`<tr><td>${n}</td><td>${x[0]}</td><td>${x[1]}</td><td><b>${fgN(fgSR(x[0],x[1]),1)}</b></td><td>${x[2]}</td><td>${x[2]?fgN(x[0]/x[2],1):'—'}</td><td>${x[3]}</td><td>${x[4]}</td><td>${fgN(fgPc(x[5],x[1]),0)}</td><td>${fgN(fgPc(x[3]+x[4],x[1]),0)}</td></tr>`:`<tr><td>${n}</td><td colspan="9" class="fg-mute">Did not bat in this phase</td></tr>`}).join('')}</table></div>`}
function fgBowlTable(s){if(!s.bb)return '';const ph=s.bowl||[],P=['Powerplay (1–6)','Middle (7–15)','Death (16–20)'];
 return `<h4>Bowling</h4><div class="fg-kpis">${[['Wickets',s.w],['Overs',fgOv(s.bb)],['Economy',fgN(fgEc(s.rc,s.bb),2)],['Average',s.w?fgN(s.rc/s.w,1):'—'],['Strike rate',s.w?fgN(s.bb/s.w,1):'—'],['Dot-ball %',fgN(fgPc(s.bdot,s.bb),1)],['Boundary % conceded',fgN(fgPc(s.b4+s.b6,s.bb),1)],['4s · 6s conceded',s.b4+' · '+s.b6],['Wides · no-balls',s.wd+' · '+s.nb],['3+ wicket hauls',s.w3],['Best',s.best?s.best[0]+'/'+s.best[1]:'—'],['Overs / match',fgN(s.bb/6/Math.max(s.bi_,1),1)]].map(k=>`<div><span>${k[0]}</span><b>${k[1]}</b></div>`).join('')}</div>
 <div class="tw"><table class="fg-t"><tr><th>Phase</th><th>Overs</th><th>Runs</th><th>Wkts</th><th>Econ</th><th>Avg</th><th>SR</th><th>Dot %</th><th>4s</th><th>6s</th></tr>${P.map((n,i)=>{const x=ph[i];return x?`<tr><td>${n}</td><td>${fgOv(x[0])}</td><td>${x[1]}</td><td>${x[2]}</td><td><b>${fgN(fgEc(x[1],x[0]),2)}</b></td><td>${x[2]?fgN(x[1]/x[2],1):'—'}</td><td>${x[2]?fgN(x[0]/x[2],1):'—'}</td><td>${fgN(fgPc(x[3],x[0]),0)}</td><td>${x[4]}</td><td>${x[5]}</td></tr>`:`<tr><td>${n}</td><td colspan="9" class="fg-mute">Did not bowl in this phase</td></tr>`}).join('')}</table></div>`}
function fgField(s,p){const dm=s.ct+s.st+s.ro;return `<h4>${p.role==='wk'?'Wicketkeeping & fielding':'Fielding'}</h4><div class="fg-kpis">${[['Catches',s.ct],['Stumpings',s.st],['Run outs',s.ro],['Dismissals / match',fgN(dm/Math.max(s.m,1),2)]].map(k=>`<div><span>${k[0]}</span><b>${k[1]}</b></div>`).join('')}</div>`}
function fgImpact(s){return `<h4>Impact</h4><div class="fg-kpis">${[['Matches',s.m],['Team won',s.dc?Math.round(s.wn/s.dc*100)+'%':'—'],['Form points / match',fgN(s.fp,1)],['Win prob. added',(s.wpa>=0?'+':'')+fgN(s.wpa*100,0)+'%'],['…with the bat',(s.wpb>=0?'+':'')+fgN(s.wpb*100,0)+'%'],['…with the ball',(s.wpw>=0?'+':'')+fgN(s.wpw*100,0)+'%']].map(k=>`<div><span>${k[0]}</span><b>${k[1]}</b></div>`).join('')}</div>`}
function fgLens(p){const a=p.s.ALL,o=[],b=a.bat||[],w=a.bowl||[],sr=(x)=>x&&x[1]>=15?fgSR(x[0],x[1]):null,ec=x=>x&&x[0]>=18?fgEc(x[1],x[0]):null;
 if(a.b>=40){const pos=a.pos||6,pp=sr(b[0]),de=sr(b[2]);o.push(pos<=2.5?`Bats at the top (avg. position ${pos}); powerplay SR ${fgN(pp,0)}.`:pos<=4.5?`Top/middle order (avg. position ${pos}); middle-overs SR ${fgN(sr(b[1]),0)}.`:`Lower middle order (avg. position ${pos}); death SR ${fgN(de,0)}.`);
  if(de&&de>=170)o.push('Finishing power: '+fgN(de,0)+' SR in overs 16–20.');if(pp&&pp>=150)o.push('Can take the powerplay on: '+fgN(pp,0)+' SR in overs 1–6.')}
 if(a.bb>=60){const e=[0,1,2].map(i=>ec(w[i])),nm=['the powerplay','the middle overs','the death'];let best=-1;e.forEach((x,i)=>{if(x!=null&&(best<0||x<e[best]))best=i});
  if(best>=0)o.push(`Best used in ${nm[best]}: economy ${fgN(e[best],2)} (${w[best][2]} wkts).`);if(a.w&&a.bb/a.w<=16)o.push('Wicket-taker: a wicket every '+fgN(a.bb/a.w,1)+' balls.');
  if((a.wd+a.nb)/a.bb*6>=1)o.push('Watch the extras: '+fgN((a.wd+a.nb)/a.bb*6,1)+' wides/no-balls per over.')}
 const ex=a.comps||[];if(ex.length===1&&ex[0]==='SMAT')o.push('Only SMAT data in the last 12 months: no league or international exposure yet.');
 if(p.m90===0)o.push('No match in the last 90 days.');else o.push(p.m90+' matches in the last 90 days.');
 const y=fgYoY(p);if(y!=null)o.push(`Form points per match ${y>=0?'up':'down'} ${Math.abs(Math.round(y*100))}% on the previous 12 months (${fgN(p.prev.fp,1)} → ${fgN(a.fp,1)}).`);
 if(p.score!=null)o.push(`Scout score ${p.score} at a ${fgPr(p.pr)} reserve: ${fgN(p.score/Math.max(p.pr/100,.2),0)} points per crore.`);
 return `<div class="fg-lens"><h4>Auction lens</h4><ul>${o.map(x=>'<li>'+x+'</li>').join('')}</ul></div>`}
function fgLog(p){const L=p.log||[];if(!L.length)return '';const mx=Math.max(40,...L.map(x=>x[11]));
 return `<h4>Last ${L.length} matches</h4><div class="fg-bars">${L.map(x=>{const h=Math.max(4,x[11]/mx*100),ln=[x[6]?x[3]+(x[5]?'':'*')+' ('+x[4]+')':'',x[7]?x[9]+'/'+x[8]+' ('+fgOv(x[7])+')':''].filter(Boolean).join(' · ')||'did not bat or bowl';
  return `<div class="fg-bar${x[13]?' old':''}" title="${fgDate(x[0])} · ${esc(x[1])} v ${esc(FG.teams[x[2]]||'?')}: ${esc(ln)} · ${x[11]} form pts${x[12]===1?' · won':x[12]===0?' · lost':''}"><i style="height:${h}%"></i><small>${x[6]?x[3]:''}${x[7]?'<em>'+x[9]+'w</em>':''}</small></div>`}).join('')}</div><p class="fg-note">Bar height = form points. Labels: runs, and wickets in gold. Faded bars are older than 12 months. Hover a bar for the full line.</p>`}
function fgDetail(p){const tabs=Object.keys(fgGrp).filter(k=>p.s&&p.s[k]),g=tabs.includes(fgComp)?fgComp:'ALL',s=p.s&&p.s[g];
 const head=`<button class="fg-back" data-fgback>← Back to the list</button><div class="fg-ph"><div><div class="fg-kick">${fgRN[p.role]||''} · ${esc(p.c)}${p.st?' · '+esc(p.st):''}${p.age?' · age '+p.age:''} · set ${esc(p.set)}</div><h3>${esc(p.n)}</h3>
  <p>${esc(p.bh||'')}${p.bs?' · '+esc(p.bs):''} · reserve <b>${fgPr(p.pr)}</b> · ${p.cu==='C'?'Capped':p.cu==='U'?'Uncapped':'Associate'}${p.t26?' · IPL 2026: '+esc(p.t26):''}</p>
  ${p.cs?`<p class="fg-mute">Cricsheet name: ${esc(p.cs)}${p.teams&&p.teams.length?' · played for '+p.teams.map(esc).join(', '):''}${p.last?' · last match '+fgDate(+p.last.replace(/-/g,''))+' ('+fgDays(p.last)+' days ago)':''}</p>`:''}<div class="fg-tags">${fgTags(p)}</div></div>
  ${p.score!=null?`<div class="fg-gauge" style="--v:${p.score}"><b>${p.score}</b><small>scout score</small></div>`:''}</div>`;
 if(!s)return head+`<p class="note">${p.cs?'No T20 match for this player in the last 12 months (last match '+(p.last||'unknown')+').':'This player has no ball-by-ball T20 data on Cricsheet, so there are no stats to show.'}</p>`;
 const dna=p.dna||{},sim=(L,t)=>L&&L.length?`<p class="fg-sim">${t}: ${L.map(x=>`<b>${esc(x[0])}</b> <small>${x[1]}% similar</small>`).join(' · ')}</p>`:'';
 return head+`<div class="fg-row">${tabs.map(k=>fgChip('fgg',k,g,fgGrp[k]+' ('+p.s[k].m+')')).join('')}</div>
  <div class="fg-grid"><div>${fgImpact(s)}${fgBatTable(s)}${fgBowlTable(s)}${fgField(s,p)}</div>
  <div>${dna.bat||dna.bowl?`<h4>Player DNA</h4><p class="fg-note">Percentiles against every player with 60+ balls in the last 12 months (all T20s).</p>`:''}
  ${dna.bat?`<div class="fg-dna"><div class="fg-dt">Batting · <b>${esc(p.arch_b||'')}</b></div><svg class="fg-radar" data-k="bat" viewBox="0 0 260 230"></svg>${sim(p.sim_b,'Bats like (IPL 2026)')}</div>`:''}
  ${dna.bowl?`<div class="fg-dna"><div class="fg-dt">Bowling · <b>${esc(p.arch_w||'')}</b></div><svg class="fg-radar" data-k="bowl" viewBox="0 0 260 230"></svg>${sim(p.sim_w,'Bowls like (IPL 2026)')}</div>`:''}
  ${fgLens(p)}${p.prev?fgPrev(p):''}</div></div>${fgLog(p)}`}
function fgPrev(p){const a=p.s.ALL,b=p.prev,row=(n,x,y,d,lo)=>{const c=x==null||y==null?'':(lo?y<x:y>x)?'up':(lo?y>x:y<x)?'down':'';return `<tr><td>${n}</td><td>${fgN(x,d)}</td><td class="${c}">${fgN(y,d)}</td></tr>`};
 return `<h4>Year on year</h4><div class="tw"><table class="fg-t fg-yoy"><tr><th></th><th>Previous 12 m</th><th>Last 12 m</th></tr>${row('Matches',b.m,a.m,0)}${row('Runs',b.r,a.r,0)}${row('Strike rate',fgSR(b.r,b.b),fgSR(a.r,a.b),1)}${row('Wickets',b.w,a.w,0)}${row('Economy',fgEc(b.rc,b.bb),fgEc(a.rc,a.bb),2,1)}${row('Form pts / match',b.fp,a.fp,1)}</table></div>`}
function fgDrawDNA(root,p){root.querySelectorAll('.fg-radar').forEach(svg=>{const k=svg.dataset.k,v=p.dna[k],ax=k==='bat'?FG.BATF:FG.BOWLF,n=ax.length,cx=130,cy=112,R=78,pt=(i,r)=>[cx+r*Math.sin(i/n*2*Math.PI),cy-r*Math.cos(i/n*2*Math.PI)];
 let h='';[25,50,75,100].forEach(q=>{h+=`<polygon points="${ax.map((_,i)=>pt(i,R*q/100).join(',')).join(' ')}" class="fg-rg"/>`});
 ax.forEach((a,i)=>{const[x,y]=pt(i,R),[lx,ly]=pt(i,R+18);h+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" class="fg-rg"/><text x="${lx}" y="${ly}" class="fg-rl" text-anchor="${lx<cx-5?'end':lx>cx+5?'start':'middle'}">${a}${v[i]==null?'':' '+v[i]}</text>`});
 h+=`<polygon points="${ax.map((_,i)=>pt(i,R*(v[i]??0)/100).join(',')).join(' ')}" class="fg-rp ${k}"/>`;svg.innerHTML=h})}
/* ---------- section 2: form guide for every listed player ---------- */
const FG_FSORT={mom:['Momentum (last 5 vs year)',p=>{const f=fgForm(p);return f.mom??-1}],fp:['Form points / match',p=>p.s&&p.s.ALL?p.s.ALL.fp:-1],yoy:['Year-on-year change',p=>fgYoY(p)??-9],
 m:['Matches (12 m)',p=>p.s&&p.s.ALL?p.s.ALL.m:-1],m90:['Matches (90 days)',p=>p.m90??-1],last:['Most recent match',p=>p.last?-fgDays(p.last):-9999],score:['Scout score',p=>p.score??-1],pr:['Reserve price',p=>p.pr],sr:['Auction list order',p=>-p.sr]};
async function rFormG(body){body.innerHTML='<p class="note">Loading the auction form guide…</p>';try{await fgLoad()}catch(e){body.innerHTML='<p class="note">The auction form guide could not be loaded.</p>';return}
 const all=FG.P.filter(fgPass),st=p=>fgForm(p).k,q=fgQ.trim().toLowerCase();
 let L=all.filter(p=>(!fgFStat||st(p)===fgFStat||(fgFStat==='up'&&(fgYoY(p)??0)>=.25))&&(!q||p.n.toLowerCase().includes(q)||(p.cs||'').toLowerCase().includes(q)));
 const f=FG_FSORT[fgFSort][1];L.sort((a,b)=>f(b)-f(a));
 const cnt=k=>all.filter(p=>st(p)===k).length,up=all.filter(p=>(fgYoY(p)??0)>=.25).length;
 const strip=p=>{const X=(p.log||[]).filter(x=>x[13]===0).slice(-10);if(!X.length)return '<span class="fg-mute">—</span>';const mx=Math.max(40,...X.map(x=>x[11]));
  return `<span class="fg-strip">${X.map(x=>`<i class="${x[11]>=50?'g':x[11]>=20?'m':'l'}" style="height:${Math.max(12,x[11]/mx*100)}%" title="${fgDate(x[0])} ${esc(x[1])}: ${x[6]?x[3]+'('+x[4]+')':''}${x[7]?' '+x[9]+'/'+x[8]:''} · ${x[11]} pts"></i>`).join('')}</span>`};
 const tr=p=>{const a=p.s&&p.s.ALL,fm=fgForm(p),y=fgYoY(p),dd=fgDays(p.last);
  return `<tr data-fgp="${p.sr}"><td class="fg-mute">${p.sr}</td><td><b>${esc(p.n)}</b><small>${fgRN[p.role]||''} · ${fgCC(p.c)} · ${fgPr(p.pr)}</small></td><td><span class="fg-badge ${fm.k}">${fm.t}</span></td><td>${strip(p)}</td>
  <td>${a?a.m:'—'}<small>${p.m90?p.m90+' in 90 d':''}</small></td><td>${dd!=null?(dd===0?'Today':dd+' d ago'):'—'}<small>${a?esc(a.comps.join(', ')):p.last?'older':'no data'}</small></td>
  <td>${a&&a.b?`${a.r} <small>SR ${fgN(fgSR(a.r,a.b),0)}</small>`:'—'}</td><td>${a&&a.bb?`${a.w} <small>econ ${fgN(fgEc(a.rc,a.bb),1)}</small>`:'—'}</td>
  <td>${fm.mom!=null?`<b class="${fm.mom>=1.1?'up':fm.mom<=.9?'down':''}">${fm.mom>=1?'▲':'▼'} ${Math.round(Math.abs(fm.mom-1)*100)}%</b>`:'—'}</td><td>${y!=null?`<b class="${y>=.1?'up':y<=-.1?'down':''}">${y>=0?'+':''}${Math.round(y*100)}%</b>`:'—'}</td><td>${p.score??'—'}</td></tr>`};
 body.innerHTML='<div class="fg-wrap">'+fgHead('Auction form guide','Recent form of every player on the IPL 2027 auction list: who is hot, who is cooling, who is rising year on year and who has not played lately. Tap a row for the full scouting card.')+
  `<div class="fg-tiles">${[['hot','🔥 Hot form',cnt('hot'),'last 5 matches 25%+ above their 12-month level'],['up','Rising',up,'form points per match up 25%+ on the year before'],['cold','Cooling off',cnt('cold'),'last 5 matches 25%+ below their level'],['idle','Not played lately',cnt('idle'),'no match in the last 120 days'],['none','No recent data',cnt('none'),'no T20 on Cricsheet in 12 months']].map(t=>`<button class="fg-tile ${t[0]}" data-fgst="${fgFStat===t[0]?'':t[0]}" aria-pressed="${fgFStat===t[0]}"><b>${t[2]}</b><span>${t[1]}</span><small>${t[3]}</small></button>`).join('')}</div>
  <div class="fg-panel">${fgFilters()}<div class="fg-row"><label class="fg-sel">Sort by <select data-fgfsort>${Object.keys(FG_FSORT).map(k=>`<option value="${k}"${k===fgFSort?' selected':''}>${FG_FSORT[k][0]}</option>`).join('')}</select></label>
  <input class="fg-q" type="search" placeholder="Find a player" value="${esc(fgQ)}" data-fgq aria-label="Find a player"><span class="fg-note">${L.length} of ${FG.P.length} players${fgFStat?' · filter: '+esc(fgFStat):''}</span></div></div>
  <div class="tw fg-tw"><table class="fg-t fg-form"><tr><th>#</th><th>Player</th><th>Form</th><th>Last 10 (form pts)</th><th>Matches 12 m</th><th>Last played</th><th>Batting</th><th>Bowling</th><th>Momentum</th><th>vs last year</th><th>Scout</th></tr>${L.map(tr).join('')}</table></div>
  <p class="fg-note">Momentum compares form points per match in the last 5 matches with the player's 12-month average (needs 4+ matches). "vs last year" compares form points per match with the previous 12 months.</p></div>`}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest||!t.closest('#more'))return;const b=t.closest('[data-fgg],[data-fgr],[data-fgo],[data-fgc],[data-fgn],[data-fgp],[data-fgback],[data-fgst]');if(!b)return;const d=b.dataset,body=$('#more .body');
 if('fgg' in d)fgComp=d.fgg;else if('fgr' in d)fgRole=d.fgr;else if('fgo' in d)fgOrig=d.fgo;else if('fgc' in d)fgCap=d.fgc;else if('fgn' in d)fgNeed=d.fgn;else if('fgst' in d)fgFStat=d.fgst;
 else if('fgback' in d){fgSel=null;if(fgOrig2){mk=fgOrig2;fgOrig2='';rMore();return}}else if('fgp' in d){fgSel=+d.fgp;if(mk==='form'){fgOrig2='form';mk='scout';rMore();window.scrollTo({top:0});return}}
 if(mk==='scout')rScout(body).then(()=>{if('fgp' in d||'fgback' in d)window.scrollTo({top:Math.max(0,body.getBoundingClientRect().top+scrollY-(parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hdr'))||70)-10)})});else if(mk==='form')rFormG(body)});
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#more'))return;const body=$('#more .body');
 if(t.matches('[data-fgmax]'))fgMax=+t.value;else if(t.matches('[data-fgsort]'))fgSort=t.value;else if(t.matches('[data-fgfsort]'))fgFSort=t.value;else return;mk==='scout'?rScout(body):rFormG(body)});
document.addEventListener('input',e=>{const t=e.target;if(!t.matches||!t.matches('[data-fgq]'))return;fgQ=t.value;clearTimeout(fgT);const pos=t.selectionStart;
 fgT=setTimeout(()=>{rFormG($('#more .body')).then(()=>{const i=$('[data-fgq]');if(i){i.focus();i.setSelectionRange(pos,pos)}})},250)});
(function(){const s=document.createElement('style');s.id='fg22';s.textContent=`
.fg-hero{display:flex;flex-wrap:wrap;gap:14px;align-items:stretch;background:linear-gradient(115deg,var(--night1),var(--night2) 60%,var(--night3));color:#fff;border-radius:16px;padding:18px 20px;margin:4px 0 14px}
.fg-hero>div:first-child{flex:1 1 320px}.fg-hero h3{font-family:var(--fd);font-weight:400;font-size:34px;letter-spacing:.03em;margin:2px 0 4px;line-height:1}.fg-hero p{margin:0;opacity:.85;font-size:14px;max-width:70ch}
.fg-kick{font:700 11px var(--fb);letter-spacing:.16em;text-transform:uppercase;color:var(--accent)}
.fg-hk{display:flex;flex-direction:column;justify-content:center;min-width:110px;padding:8px 14px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16)}.fg-hk b{font-family:var(--fd);font-weight:400;font-size:34px;color:var(--accent);line-height:1}.fg-hk span{font-size:12px;opacity:.8}
.fg-panel{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-bottom:12px}
.fg-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0}.fg-lb{font:700 11px var(--fb);letter-spacing:.12em;text-transform:uppercase;color:var(--mute);min-width:76px}
.fg-chip{font:600 13px var(--fb);padding:5px 11px;border-radius:999px;border:1px solid var(--line);background:var(--card2);color:var(--ink);cursor:pointer}.fg-chip[aria-pressed=true]{background:var(--brand);border-color:var(--brand);color:var(--brand-ink)}
.fg-sel{font-size:13px;color:var(--mute);display:inline-flex;gap:6px;align-items:center;margin-left:4px}.fg-sel select,.fg-q{font:600 13px var(--fb);padding:5px 8px;border-radius:8px;border:1px solid var(--line);background:var(--card2);color:var(--ink)}.fg-q{min-width:180px}
.fg-note{font-size:12.5px;color:var(--mute);margin:6px 2px}.fg-mute{color:var(--mute)}
.fg-list{display:grid;gap:8px}.fg-card{display:grid;grid-template-columns:34px minmax(0,1.3fr) minmax(0,1fr) 74px;gap:12px;align-items:center;text-align:left;width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;cursor:pointer;transition:border-color .15s,transform .15s}
.fg-card:hover{border-color:var(--brand);transform:translateY(-1px)}.fg-rk{font-family:var(--fd);font-size:24px;color:var(--mute);text-align:center}
.fg-who b{font-size:16px}.fg-who small,.fg-line small{display:block;color:var(--mute);font-size:12px}.fg-line span{display:block;font-size:13.5px}.fg-nv{color:var(--ink)!important}
.fg-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.fg-tag{font:700 10.5px var(--fb);letter-spacing:.04em;padding:2px 7px;border-radius:6px;background:var(--card2);border:1px solid var(--line);color:var(--ink)}
.fg-tag.hot{background:#E8344C22;border-color:#E8344C;color:var(--ink)}.fg-tag.up{border-color:#2E9E5B;color:#2E9E5B}.fg-tag.down,.fg-tag.cold{border-color:#C9772B;color:#C9772B}.fg-tag.val{border-color:var(--accent);color:#1b1200;background:var(--accent)}.fg-tag.warn{border-style:dashed;color:var(--mute)}.fg-tag.dna{border-color:var(--brand);color:var(--brand)}
.fg-sc{text-align:center}.fg-sc b{font-family:var(--fd);font-size:30px;line-height:1;display:block}.fg-sc i{display:block;height:5px;border-radius:3px;background:linear-gradient(90deg,var(--accent) var(--v),var(--line) var(--v));margin:3px 0}.fg-sc small{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute)}
.fg-how{margin:14px 0;font-size:13.5px;color:var(--mute)}.fg-how summary{cursor:pointer;font-weight:700;color:var(--ink)}
.fg-back{font:700 13px var(--fb);background:none;border:0;color:var(--brand);cursor:pointer;padding:4px 0;margin-bottom:6px}
.fg-ph{display:flex;gap:16px;align-items:center;justify-content:space-between;background:linear-gradient(115deg,var(--night1),var(--night2) 65%,var(--night3));color:#fff;border-radius:16px;padding:16px 20px;margin-bottom:12px}
.fg-ph h3{font-family:var(--fd);font-weight:400;font-size:40px;margin:2px 0;letter-spacing:.03em;line-height:1}.fg-ph p{margin:3px 0;font-size:14px}.fg-ph .fg-mute{color:#C9CCF2}.fg-ph .fg-tag{background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.3)}.fg-ph .fg-tag.val{background:var(--accent);color:#1b1200}
.fg-gauge{--v:50;flex:0 0 auto;width:104px;height:104px;border-radius:50%;display:grid;place-content:center;text-align:center;background:radial-gradient(closest-side,var(--night1) 78%,transparent 80%),conic-gradient(var(--accent) calc(var(--v)*1%),rgba(255,255,255,.15) 0)}.fg-gauge b{font-family:var(--fd);font-size:40px;font-weight:400;line-height:1}.fg-gauge small{font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.8}
.fg-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:16px}@media(max-width:900px){.fg-grid{grid-template-columns:1fr}.fg-card{grid-template-columns:28px 1fr 58px;grid-template-areas:'rk who sc' 'rk line line'}.fg-rk{grid-area:rk}.fg-who{grid-area:who}.fg-sc{grid-area:sc}.fg-line{grid-area:line}}
.fg-wrap h4{font-family:var(--fd);font-weight:400;font-size:22px;letter-spacing:.04em;margin:14px 0 6px}
.fg-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px}.fg-kpis div{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:7px 9px}.fg-kpis span{display:block;font-size:11px;color:var(--mute);text-transform:uppercase;letter-spacing:.05em}.fg-kpis b{font-size:18px}
.fg-t td,.fg-t th{padding:6px 8px;font-size:13px;text-align:right;white-space:nowrap}.fg-t td:first-child,.fg-t th:first-child{text-align:left}.fg-t th{color:var(--mute);font-weight:700;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em}
.fg-dna{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 10px;margin-bottom:10px}.fg-dt{font-size:13px;color:var(--mute)}.fg-dt b{color:var(--ink)}
.fg-radar{width:100%;max-width:380px;display:block;margin:0 auto}.fg-rg{fill:none;stroke:var(--line);stroke-width:1}.fg-rl{font:600 9.5px var(--fb);fill:var(--mute)}.fg-rp{stroke-width:2;fill-opacity:.25}.fg-rp.bat{fill:var(--brand);stroke:var(--brand)}.fg-rp.bowl{fill:var(--accent);stroke:var(--accent)}
.fg-sim{font-size:13px;margin:4px 0}.fg-sim small{color:var(--mute)}
.fg-lens{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:12px;padding:4px 12px 8px}.fg-lens ul{margin:4px 0;padding-left:18px;font-size:13.5px}.fg-lens li{margin:4px 0}
.fg-yoy .up,.fg-form b.up{color:#2E9E5B}.fg-yoy .down,.fg-form b.down{color:#C9772B}
.fg-bars{display:flex;gap:6px;align-items:flex-end;height:130px;padding:6px 4px 20px;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow-x:auto}
.fg-bar{flex:1 0 34px;height:100%;display:flex;flex-direction:column;justify-content:flex-end;position:relative}.fg-bar i{display:block;border-radius:5px 5px 2px 2px;background:linear-gradient(180deg,var(--brand),var(--night2))}.fg-bar.old{opacity:.4}
.fg-bar small{position:absolute;bottom:-18px;left:0;right:0;text-align:center;font-size:11px;font-weight:700}.fg-bar em{font-style:normal;color:var(--accent);margin-left:3px}
.fg-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:12px}.fg-tile{text-align:left;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;cursor:pointer}
.fg-tile b{font-family:var(--fd);font-weight:400;font-size:34px;line-height:1;display:block}.fg-tile span{font-weight:700}.fg-tile small{display:block;color:var(--mute);font-size:12px}.fg-tile[aria-pressed=true]{outline:2px solid var(--brand)}
.fg-tile.hot b{color:#E8344C}.fg-tile.up b{color:#2E9E5B}.fg-tile.cold b{color:#C9772B}.fg-tile.none b,.fg-tile.idle b{color:var(--mute)}
.fg-form td small{display:block;color:var(--mute);font-size:11.5px}.fg-form tr[data-fgp]{cursor:pointer}.fg-form tr[data-fgp]:hover td{background:var(--card2)}.fg-form td:nth-child(2){text-align:left;white-space:normal;min-width:170px}
.fg-badge{font:700 11px var(--fb);padding:3px 8px;border-radius:999px;border:1px solid var(--line);color:var(--mute)}.fg-badge.hot{background:#E8344C;border-color:#E8344C;color:#fff}.fg-badge.ok{border-color:var(--accent);color:var(--ink)}.fg-badge.cold{border-color:#C9772B;color:#C9772B}
.fg-strip{display:inline-flex;gap:2px;align-items:flex-end;height:26px;width:84px}.fg-strip i{flex:1;border-radius:2px;background:var(--line)}.fg-strip i.g{background:#2E9E5B}.fg-strip i.m{background:var(--accent)}.fg-strip i.l{background:#C9772B}
.fg-tw table{min-width:980px}
.fg-wrap table.lb th{background:var(--card2);color:var(--mute)}.fg-wrap table.lb tr td{box-shadow:none!important}.fg-wrap table.lb tr:nth-child(2n) td{background:color-mix(in srgb,var(--card2) 45%,var(--card))}`;document.head.appendChild(s)})();
