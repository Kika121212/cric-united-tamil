/* ---- ui19 : records on this day, birthdays, fingerprints moved */
let otdScope='',bdM=null,bdD=null,bdShow=12;
const otdBody=()=>document.querySelector('#stories .body'),fpBody=()=>document.querySelector('#more .body');
async function goFP(id){fpRef=id;fpShape=-1;fpShow=24;try{closeProf()}catch(e){}mk='fp';await open('more');if(!PK)await openLeague();rMore();window.scrollTo({top:0,behavior:'smooth'})}
async function rcLoad(){return (await ldPSF('c')).rc}
const h19=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h},pk19=(a,s,k=0)=>a[(h19(s)+k*7)%a.length];
const scLab=s=>s==='All T20'?'all T20 cricket':s==='T20I'?(GEN==='w'?'women’s T20 internationals':'T20 internationals'):s;
const scTag=s=>s==='All T20'?'World':s==='T20I'?'International':s;
const CATI=['🏏','⚡','💯','🚀','🎯','🧱','🪫','🔨','📈','🌀','💥','🏁','🎳','🎆'];
const CATN=['Highest score','Fastest 50','Fastest 100','Most sixes in an innings','Best bowling','Highest team total','Lowest all-out total','Biggest win by runs','New career runs leader','New career wickets leader','New career sixes leader','Runs milestone','Wickets milestone','Sixes milestone'];
function evText(e,R){const N=R.nm,S=R.sc[e[1]],L=scLab(S),n=N[e[3]],v=e[4],x=e[5],pv=e[7],pn=e[6]>=0?N[e[6]]:'',o=e[9]>=0?N[e[9]]:'',ob=o?` against ${o}`:'',k=e[8];
 const poss=q=>/s$/.test(q)?q+'’':q+'’s',prv=(u,w)=>pn?` ${w||'Beating'} ${poss(pn)} ${u}.`:'';
 switch(e[2]){
 case 0:return pk19([`${n} scored ${v}${x?' off '+x+' balls':''}${ob}, the highest individual score in ${L}.${prv(pv,'It passed')}`,`A new individual best for ${L}: ${n} made ${v}${ob}${x?', facing '+x+' balls':''}.${prv(pv,'The old mark was')}`],k);
 case 1:return pk19([`${n} raced to fifty in only ${v} balls${ob}, the fastest in ${L}.${prv(pv+' balls','The old mark was')}`,`${v} balls was all ${n} needed for a half-century${ob}, a new ${L} record.${prv(pv+' balls','It beat')}`],k);
 case 2:return pk19([`${n} reached a hundred in ${v} balls${ob}, the fastest in ${L}.${prv(pv+' balls','It beat')}`,`The quickest century in ${L} changed hands: ${n} took ${v} balls${ob}.${prv(pv+' balls','Previous best was')}`],k);
 case 3:return pk19([`${n} hit ${v} sixes in one innings${ob}, more than anyone before in ${L}.${prv(pv,'Previous best was')}`,`${v} sixes from ${n}${ob} set a new innings record for ${L}.`],k);
 case 4:return pk19([`${n} took ${v} for ${x}${ob}, the best bowling figures in ${L}.${pn?` ${pn} held it before.`:''}`,`Figures of ${v}/${x}${ob}: ${n} set a new bowling best for ${L}.`],k);
 case 5:return pk19([`${n} posted ${v}/${x}${ob}, the highest team total in ${L}.${prv(pv,'It beat')}`,`${v} runs: ${n} set a new highest total in ${L}${ob}.`],k);
 case 6:return pk19([`${n} were bowled out for just ${v}${ob}, the lowest all-out total in ${L}.${prv(pv,'The old low was')}`,`A new low in ${L}: ${n} all out for ${v}${ob}.`],k);
 case 7:return pk19([`${n} won by ${v} runs${ob}, the biggest margin in ${L}.${prv(pv,'It beat')}`,`${v} runs was the winning margin for ${n}${ob}, the largest in ${L}.`],k);
 case 8:return pk19([`${n} became ${L}’s leading run-scorer, overtaking ${pn} (${pv}) on ${v}.`,`${n} passed ${pn} at the top of the ${L} run charts with ${v}.`],k);
 case 9:return pk19([`${n} became the leading wicket-taker in ${L}, going past ${pn} (${pv}) with ${v}.`,`${v} wickets: ${n} took over ${pn}’s place at the top of the ${L} wicket charts.`],k);
 case 10:return pk19([`${n} hit more sixes than anyone in ${L}, passing ${pn} (${pv}) with ${v}.`,`${n} took the ${L} sixes crown from ${pn} with career six number ${v}.`],k);
 case 11:return pk19([`${n} became the first to ${v.toLocaleString()} runs in ${L}.`,`${v.toLocaleString()} career runs in ${L}: ${n} was the first to get there.`],k);
 case 12:return pk19([`${n} became the first to ${v} wickets in ${L}.`,`${v} wickets in ${L}: ${n} was the first bowler there.`],k);
 default:return pk19([`${n} became the first to ${v} sixes in ${L}.`,`${n} was the first to ${v} sixes in ${L}.`],k)}}
const isoY=e=>Math.floor(e[0]/10000);
const CG=[['bat','🏏 Batting',[0,1,2,3]],['bowl','🎳 Bowling',[4]],['team','🏟️ Team',[5,6,7]],['lead','👑 Career leaders',[8,9,10]],['mile','🏁 Milestones',[11,12,13]]];
let otdCat='',otdMore=8;
function recSection(R,m,d){const key=m*100+d;const L=R.ev.filter(e=>Math.floor(e[0]/100)%100*100+e[0]%100===key);
 let h=`<h2>Records &amp; achievements on this day</h2>`;
 if(!L.length)return h+`<p class="note">No record changed hands on ${d} ${MON[m-1]} in the tracked categories.</p>`;
 const cnt={};L.forEach(e=>{const s=R.sc[e[1]];cnt[s]=(cnt[s]||0)+1});const sc=Object.keys(cnt).sort((a,b)=>(b==='All T20')-(a==='All T20')||(b==='T20I')-(a==='T20I')||cnt[b]-cnt[a]);
 if(otdScope&&!cnt[otdScope])otdScope='';
 const S=L.filter(e=>!otdScope||R.sc[e[1]]===otdScope),gc=g=>S.filter(e=>g[2].includes(e[2])).length;
 if(otdCat&&!gc(CG.find(g=>g[0]===otdCat)))otdCat='';
 h+=`<div class="orc"><button data-ors="" aria-pressed="${otdScope===''}">All<small>${L.length}</small></button>${sc.map(s=>`<button data-ors="${esc(s)}" aria-pressed="${otdScope===s}">${esc(scTag(s))}<small>${cnt[s]}</small></button>`).join('')}</div>`;
 h+=`<div class="orc sub"><button data-orc="" aria-pressed="${otdCat===''}">Every type<small>${S.length}</small></button>${CG.filter(g=>gc(g)).map(g=>`<button data-orc="${g[0]}" aria-pressed="${otdCat===g[0]}">${g[1]}<small>${gc(g)}</small></button>`).join('')}</div>`;
 const F=S.filter(e=>!otdCat||CG.find(g=>g[0]===otdCat)[2].includes(e[2])).sort((a,b)=>(R.sc[a[1]]==='All T20'?0:1)-(R.sc[b[1]]==='All T20'?0:1)||a[2]-b[2]||b[0]-a[0]);
 h+=`<div class="oev">${F.slice(0,otdMore).map(e=>`<button class="or" ${e[8]?`data-evm="${e[8]}"`:''}><span class="oi">${CATI[e[2]]}</span><span class="otx">${esc(evText(e,R))}</span><span class="oy">${isoY(e)}<em class="${R.sc[e[1]]==='All T20'?'wd':''}">${esc(scTag(R.sc[e[1]]))}</em></span></button>`).join('')}</div>${F.length>otdMore?`<div class="row"><button class="btn" data-orm="1">Show more (${F.length-otdMore} left)</button></div>`:''}`;
 return h}
async function rOTD(body){await rOTD0(body);let R;try{R=await rcLoad()}catch(e){return}
 const x=body.querySelector('.mxd');if(!x||otdM==null)return;const old=body.querySelector('#orsec');if(old)old.remove();x.insertAdjacentHTML('afterend',`<div id="orsec">${recSection(R,otdM,otdD)}</div>`);
 const h2=[...body.querySelectorAll('h2')].find(e=>/matches on this date|Most thrilling/.test(e.textContent));if(h2&&!body.querySelector('#omh'))h2.insertAdjacentHTML('beforebegin','<div id="omh" class="omh">⚾ Matches played on this day</div>')}
/* birthdays */
const dobMD=d=>{const t=new Date(d*864e5);return[t.getUTCMonth()+1,t.getUTCDate(),t.getUTCFullYear()]};
function bdText(r,R,age){const[short,full,cn,dob,n,runs,balls,sixes,h50,h100,wk,bb_,w4,w5,hs,f50,f100,bb,yrs,sci]=r,N=R.nm,S=i=>scLab(R.sc[i]),sd=h19(full),first=short.split(' ').slice(-1)[0];
 const out=[];const sr=balls>=200?runs*100/balls:0,ec=bb_>=120?0:0;
 if(f100)out.push(pk19([`Fastest hundred: ${f100[0]} balls against ${N[f100[1]]} in ${f100[2]} (${S(f100[3])}).`,`${first} once reached a hundred in only ${f100[0]} balls, against ${N[f100[1]]} in ${f100[2]}.`,`A ${f100[0]}-ball century against ${N[f100[1]]} (${f100[2]}) is the quickest of this career.`,`Quickest ton on record: ${f100[0]} balls, ${N[f100[1]]}, ${f100[2]}.`],sd,1));
 else if(hs&&hs[0]>=90)out.push(pk19([`Highest score: ${hs[0]} against ${N[hs[2]]} in ${hs[3]}, off ${hs[1]} balls.`,`${hs[0]} from ${hs[1]} balls against ${N[hs[2]]} (${hs[3]}) is the best knock.`,`The career-best innings: ${hs[0]} versus ${N[hs[2]]}, ${hs[3]}.`],sd,2));
 else if(hs&&hs[0]>=50)out.push(pk19([`Best score: ${hs[0]} against ${N[hs[2]]} in ${hs[3]}.`,`Top score of ${hs[0]} came against ${N[hs[2]]} in ${hs[3]}.`,`${hs[0]} against ${N[hs[2]]} (${hs[3]}) stands as the personal best.`],sd,2));
 if(f50&&f50[0]<=20)out.push(pk19([`Reached fifty in ${f50[0]} balls against ${N[f50[1]]} in ${f50[2]}.`,`Quickest half-century: ${f50[0]} balls, ${N[f50[1]]}, ${f50[2]}.`,`A ${f50[0]}-ball fifty against ${N[f50[1]]} (${f50[2]}) was the fastest.`],sd,3));
 if(h100>=2)out.push(pk19([`${h100} T20 hundreds and ${h50-h100} fifties.`,`Scored ${h100} centuries along with ${h50-h100} half-centuries.`,`${h100} hundreds sit among ${h50} scores of fifty or more.`],sd,4));
 else if(h100===1)out.push(pk19([`One T20 hundred, plus ${h50-h100} fifties.`,`A single century and ${h50-h100} half-centuries.`],sd,4));
 else if(h50>=10)out.push(pk19([`${h50-h100} half-centuries in the book.`,`${h50} scores of fifty or more.`],sd,4));
 if(bb&&bb[0]>=4)out.push(pk19([`Best bowling: ${bb[0]}/${bb[1]} against ${N[bb[2]]} in ${bb[3]}.`,`${bb[0]} wickets for ${bb[1]} against ${N[bb[2]]} (${bb[3]}) is the top spell.`,`Career-best spell of ${bb[0]}/${bb[1]} versus ${N[bb[2]]}, ${bb[3]}.`],sd,5));
 if(w5>=1)out.push(pk19([`${w5===1?'One':w5} five-wicket haul${w5>1?'s':''}.`,`Took five or more wickets ${w5===1?'once':w5+' times'}.`],sd,6));
 else if(w4>=2)out.push(`Four wickets or more in ${w4} innings.`);
 if(wk>=100)out.push(pk19([`${wk} T20 wickets in all.`,`Has taken ${wk} wickets.`,`${wk} scalps across ${n} matches.`],sd,7));
 if(sixes>=100)out.push(pk19([`${sixes} career sixes.`,`Cleared the rope ${sixes} times.`,`${sixes} sixes over the years.`],sd,8));
 if(runs>=2000)out.push(pk19([`${runs.toLocaleString()} runs${sr?' at a strike rate of '+sr.toFixed(0):''}.`,`${runs.toLocaleString()} career runs${sr?', scoring at '+sr.toFixed(0)+' per 100 balls':''}.`,`Piled up ${runs.toLocaleString()} runs${sr?' with a strike rate of '+sr.toFixed(0):''}.`],sd,9));
 const evs=R.ev.filter(e=>N[e[3]]===short&&e[2]<=7&&e[1]!==R.sc.length-1||N[e[3]]===short&&e[2]<=7);
 const top=evs.filter(e=>R.sc[e[1]]==='All T20'||R.sc[e[1]]==='T20I').sort((a,b)=>b[0]-a[0])[0]||evs.sort((a,b)=>b[0]-a[0])[0];
 if(top)out.unshift(pk19([`Once held the ${CATN[top[2]].toLowerCase()} record in ${scLab(R.sc[top[1]])}.`,`Set the ${CATN[top[2]].toLowerCase()} mark for ${scLab(R.sc[top[1]])} in ${isoY(top)}.`,`Owned a ${scLab(R.sc[top[1]])} record: ${CATN[top[2]].toLowerCase()}, ${isoY(top)}.`],sd,0));
 if(!out.length)out.push(`Played ${n} T20 matches${yrs?` between ${yrs[0]} and ${yrs[1]}`:''}.`);
 return out.slice(0,3)}
async function rBday(body){body.innerHTML='<p class="note">Looking up birthdays…</p>';let R;try{R=await rcLoad()}catch(e){body.innerHTML='<p class="note">Birthday data could not be loaded.</p>';return}
 if(bdM==null){const t=new Date();bdM=t.getMonth()+1;bdD=t.getDate()}const dim=[31,29,31,30,31,30,31,31,30,31,30,31][bdM-1];if(bdD>dim)bdD=dim;
 const yr=new Date().getFullYear(),L=R.bd.filter(r=>{const q=dobMD(r[3]);return q[0]===bdM&&q[1]===bdD}).sort((a,b)=>b[4]-a[4]);
 const nm=GEN==='w'?'women’s':'men’s';
 let h=`<div class="mxh" style="--g:#E8590C"><b>Birthdays</b><span>${nm} T20 players born on ${bdD} ${MON[bdM-1]}, with the records and highlights of their careers.</span></div>
 <div class="mxd"><button class="btn" data-bdn="-1" aria-label="Previous day">‹</button><select id="bdm" aria-label="Month">${MON.map((m,i)=>`<option value="${i+1}"${i+1===bdM?' selected':''}>${m}</option>`).join('')}</select><select id="bdd" aria-label="Day">${Array.from({length:dim},(_,i)=>`<option${i+1===bdD?' selected':''}>${i+1}</option>`).join('')}</select><button class="btn" data-bdn="1" aria-label="Next day">›</button><button class="btn" data-bdn="0">Today</button></div>`;
 if(!L.length){h+=`<p class="note">No player with a known birth date and at least 25 matches was born on ${bdD} ${MON[bdM-1]}. Try the next day.</p>`;body.innerHTML=h;return}
 h+=`<div class="mxt"><div><b>${L.length}</b><span>player${L.length===1?'':'s'}</span></div><div><b>${new Set(L.map(r=>r[2])).size}</b><span>countries</span></div><div><b>${Math.max(...L.map(r=>yr-dobMD(r[3])[2]))}</b><span>oldest turns</span></div></div><div class="bdl">`;
 h+=L.slice(0,bdShow).map(r=>{const age=yr-dobMD(r[3])[2],tx=bdText(r,R,age);return `<div class="bd"><div class="bdh"><span class="bda">${age}</span><div><b data-pl="${esc(r[0])}" role="button" tabindex="0">${esc(r[1])}</b><small>${esc(r[2]||'')} · ${r[4]} T20s${r[18]?' · '+r[18][0]+'–'+r[18][1]:''}</small></div></div><ul>${tx.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><div class="bds"><span><b>${r[5].toLocaleString()}</b>runs</span><span><b>${r[10]}</b>wkts</span><span><b>${r[7]}</b>sixes</span><span><b>${r[9]}</b>100s</span></div></div>`}).join('')+'</div>';
 if(L.length>bdShow)h+=`<div class="row"><button class="btn" data-bdm="1">Show more (${L.length-bdShow} left)</button></div>`;
 h+=`<p class="note">Birth dates are those listed in public player registers, so some players are missing. Only players with 25 or more T20 matches are shown. Age is this year minus birth year.</p>`;body.innerHTML=h}
document.addEventListener('click',e=>{const t=e.target;let b;
 if(b=t.closest('[data-orc]')){otdCat=b.dataset.orc;otdMore=8;rOTD(otdBody());return}
 if(b=t.closest('[data-orm]')){otdMore+=12;rOTD(otdBody());return}
 if(b=t.closest('[data-ors]')){otdScope=b.dataset.ors;otdMore=8;rOTD(otdBody());return}
 if(b=t.closest('[data-evm]')){e.stopPropagation();mxOpen(+b.dataset.evm);return}
 if(b=t.closest('[data-bdn]')){const k=+b.dataset.bdn;if(k===0){const d=new Date();bdM=d.getMonth()+1;bdD=d.getDate()}else{const d=new Date(2024,bdM-1,bdD+k);bdM=d.getMonth()+1;bdD=d.getDate()}bdShow=12;rBday(otdBody());return}
 if(b=t.closest('[data-bdm]')){bdShow+=12;rBday(otdBody())}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='bdm'){bdM=+t.value;bdShow=12;rBday(otdBody())}else if(t.id==='bdd'){bdD=+t.value;bdShow=12;rBday(otdBody())}});
HELP['s:otd']=['On this day','Everything that happened on the date you pick: records set that day and every T20 match played on it.','<li><b>Records &amp; achievements</b> are moments when a record was broken or a milestone first reached: highest score, fastest 50 or 100, sixes, best bowling, team totals, biggest wins, career leaders and first-to-milestone. Use the chips to see World, International or one league.</li><li><b>Matches</b> lists every game on this date, year by year. Thrill is out of 100.</li><li>Records are tracked from the point each competition had a fair number of matches, so very early “records” are left out.</li>','Move one day at a time with the arrows, or tap Today.'];
HELP['s:bday']=['Birthdays','Players born on the date you pick, with a short summary of their records and best moments.','<li>Each card picks the most notable facts: records once held, fastest hundred or fifty, highest score, best bowling and career totals.</li><li>Only players with a known birth date and at least 25 T20 matches appear.</li>','Tap a name to open the player’s full profile.'];
HELP['m:fp']=HELP['x:fp'];
const css19=document.createElement('style');css19.textContent=`.orc.sub button{font-size:12px;padding:4px 10px}.oev{display:flex!important;flex-direction:column;gap:0!important;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--card)}.or{display:flex;gap:8px;align-items:flex-start;text-align:left;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--ink);padding:8px 10px;cursor:pointer;font:inherit}.or:last-child{border-bottom:0}.or .oi{font-size:16px;flex:none}.or .otx{flex:1;font-size:13px;line-height:1.35}.or .oy{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px;font:700 12px 'Barlow Condensed',sans-serif;opacity:.85}.or .oy em{font-style:normal;font-size:10px;background:var(--bg2,#eee);border-radius:5px;padding:0 5px}.or .oy em.wd{background:#C98F00;color:#fff}.orc{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.orc button{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:6px 12px;font-weight:600;font-size:13px;cursor:pointer}.orc button small{margin-left:6px;opacity:.6}.orc button[aria-pressed=true]{background:#C98F00;border-color:#C98F00;color:#fff}.orc button[aria-pressed=true] small{opacity:.85}
.oev{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}.oe{display:flex;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;border-left:4px solid #C98F00}.oe.cx{border-left-color:#7048E8}.oi{font-size:24px;line-height:1.1}.ob{min-width:0;flex:1}.ot{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ot b{font-size:13px}.ot em{font-style:normal;font-size:11px;font-weight:700;background:var(--bg2,#eee);border-radius:6px;padding:1px 7px}.ot em.wd{background:#C98F00;color:#fff}.ot span{margin-left:auto;font:700 13px 'Barlow Condensed',sans-serif;opacity:.7}.ob p{margin:4px 0 6px;font-size:13.5px;line-height:1.4}.oa{display:flex;gap:6px;flex-wrap:wrap}.oa button{border:1px solid var(--line);background:transparent;color:var(--ink);border-radius:8px;padding:3px 10px;font-size:12px;cursor:pointer}.oa button.hid,.oa button:empty{display:none}
.omh{font:700 18px 'Barlow Condensed',sans-serif;letter-spacing:.05em;text-transform:uppercase;margin:18px 0 6px}
.bdl{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(290px,1fr))}.bd{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px}.bdh{display:flex;gap:10px;align-items:center}.bda{flex:none;width:44px;height:44px;border-radius:50%;background:linear-gradient(135deg,#E8590C,#F2B705);color:#fff;display:grid;place-items:center;font:700 22px 'Barlow Condensed',sans-serif}.bdh b{cursor:pointer;font-size:15px}.bdh small{display:block;opacity:.65;font-size:12px}.bd ul{margin:8px 0;padding-left:18px;font-size:13.5px;line-height:1.45}.bd li{margin:3px 0}.bds{display:flex;gap:6px}.bds span{flex:1;background:var(--bg2,#f2f2f2);border-radius:10px;padding:5px 4px;text-align:center;font-size:11px;opacity:.9}.bds b{display:block;font:700 16px 'Barlow Condensed',sans-serif}`;document.head.appendChild(css19);

PDEFS.push(D1('f50','Fastest fifty','bat','⚡',a=>a.f50||null,{asc:1,fmt:v=>v+' balls',note:'Fewest balls to reach 50 in an innings'}),D1('f100','Fastest hundred','bat','🚀',a=>a.f100||null,{asc:1,fmt:v=>v+' balls',note:'Fewest balls to reach 100 in an innings'}),D1('n50f','Fifties in 25 balls or fewer','bat','🔥',a=>a.n50f,{note:'Innings where 50 came off 25 balls or fewer'}),D1('n100f','Hundreds in 50 balls or fewer','bat','💯',a=>a.n100f));
BOARDS.ps.minc=['f50','f100'];
BOARDS.ps.pre=async B=>{const D=B.data;if(D.cols.includes('f50'))return;let E;try{E=(await ldPSF('e')).pe}catch(e){D.cols.push('f50','f100','n50f','n100f');D.rows.forEach(r=>r.push(0,0,0,0));return}
 const M=new Map(E.rows.map(r=>[r[0]+'|'+r[1]+'|'+r[2],r]));D.cols.push('f50','f100','n50f','n100f');D.rows.forEach(r=>{const x=M.get(r[0]+'|'+r[1]+'|'+r[2]);r.push(x?x[3]:0,x?x[4]:0,x?x[5]:0,x?x[6]:0)})};
