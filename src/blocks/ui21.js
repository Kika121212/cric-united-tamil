/* ---- ui21: "Stadium Night" design system, app shell, theme, routing ---- */
(()=>{
/* Cric United Tamil · T20 Universe.
   Palette: floodlight indigo night, cricket-ball crimson for actions (--brand), trophy gold for data highlights (--accent).
   Type: Bebas Neue (display, --fd) + Source Sans 3 (body, --fb). Team colours (BRAND table) are untouched.
   This sheet is kept last in <head> so it wins over the per-feature sheets. */
const css=`
:root{--fd:'Bebas Neue','Oswald','Arial Narrow',sans-serif;--fb:'Source Sans 3','Segoe UI',system-ui,-apple-system,sans-serif;
 --bg:#F4F5FB;--card:#FFFFFF;--card2:#F0F2FA;--ink:#0D1030;--mute:#525A85;--line:#DCE0F0;
 --brand:#D21F3C;--brand-ink:#B0122E;--onbrand:#FFFFFF;--accent:#F2B000;--accent-ink:#875A00;--onaccent:#1A1300;--gold:#FFC531;
 --night1:#0C0F33;--night2:#2A1466;--night3:#B3123A;--pos:#0E8A5F;--neg:#C62848;--ring:#D21F3C;
 --shadow:0 1px 2px rgba(13,16,48,.06),0 8px 24px rgba(13,16,48,.07);--glass:rgba(244,245,251,.86);--hdr:64px;--ease:cubic-bezier(.2,.7,.2,1);
 --glow:radial-gradient(1100px 480px at 100% -8%,rgba(210,31,60,.06),transparent 60%),radial-gradient(900px 480px at -5% -5%,rgba(64,56,200,.06),transparent 60%)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#080A1E;--card:#11153A;--card2:#171C47;--ink:#EEF0FF;--mute:#A2A8D4;--line:#262C5C;
 --brand:#E8344C;--brand-ink:#FF7A8A;--accent:#FFC531;--accent-ink:#FFC531;--pos:#34D399;--neg:#FF6B81;--ring:#FFC531;
 --shadow:0 1px 2px rgba(0,0,0,.4),0 12px 30px rgba(0,0,0,.4);--glass:rgba(8,10,30,.84);
 --glow:radial-gradient(1100px 520px at 100% -10%,rgba(232,52,76,.13),transparent 60%),radial-gradient(900px 520px at -5% -5%,rgba(90,80,255,.16),transparent 60%)}}
:root[data-theme="dark"]{--bg:#080A1E;--card:#11153A;--card2:#171C47;--ink:#EEF0FF;--mute:#A2A8D4;--line:#262C5C;
 --brand:#E8344C;--brand-ink:#FF7A8A;--accent:#FFC531;--accent-ink:#FFC531;--pos:#34D399;--neg:#FF6B81;--ring:#FFC531;
 --shadow:0 1px 2px rgba(0,0,0,.4),0 12px 30px rgba(0,0,0,.4);--glass:rgba(8,10,30,.84);
 --glow:radial-gradient(1100px 520px at 100% -10%,rgba(232,52,76,.13),transparent 60%),radial-gradient(900px 520px at -5% -5%,rgba(90,80,255,.16),transparent 60%)}
*{font-synthesis-weight:none}
html{scroll-behavior:smooth;scroll-padding-top:calc(var(--hdr) + 10px)}
body{font-family:var(--fb);font-size:15.5px;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;padding-bottom:86px;background:var(--glow),var(--bg);background-attachment:fixed}
::selection{background:color-mix(in srgb,var(--brand) 30%,transparent)}
a{color:var(--brand-ink);text-underline-offset:2px}
.skip{position:absolute;left:12px;top:-60px;z-index:100;background:var(--brand);color:#fff;font-weight:700;padding:10px 14px;border-radius:10px;text-decoration:none;transition:top .15s}
.skip:focus{top:12px}
:where(a,button,summary,[tabindex],select,input):focus-visible{outline:2px solid var(--ring);outline-offset:2px}
button,summary,[role=button]{cursor:pointer}

/* ===== broadcast top bar (dark in both themes) ===== */
header.app{position:sticky;top:0;z-index:30;max-width:none;margin:0;gap:14px;min-height:64px;padding:8px max(16px,calc((100% - 1240px)/2));color:#fff;
 background:linear-gradient(100deg,#0C0F33 0%,#17124A 55%,#33103F 100%);border-bottom:0;box-shadow:0 6px 24px rgba(8,10,30,.28)}
header.app::after{content:"";position:absolute;left:0;right:0;bottom:-3px;height:3px;background:linear-gradient(90deg,var(--night3),#E8344C 35%,var(--gold) 70%,transparent)}
.logo{width:44px;height:44px;border-radius:50%;background:none;box-shadow:none;flex:none}
.logo svg{width:44px;height:44px}
header.app h1{font:400 26px/0.9 var(--fd);letter-spacing:.05em;text-transform:uppercase;color:#fff;white-space:nowrap}
header.app h1 .h1x{display:block;font:700 10.5px/1.4 var(--fb);letter-spacing:.32em;color:var(--gold);margin-top:3px}
header.app .sub{display:none}
.brand{gap:12px;flex:none}
.brand>div{min-width:0}
.hctl{display:flex;align-items:center;gap:8px;margin-left:auto;flex:none}
#gen{margin-left:0!important;background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16)}
#gen button{color:rgba(255,255,255,.75)}
#gen button:hover{color:#fff;background:rgba(255,255,255,.08)}
#gen button[aria-pressed="true"]{background:var(--gold);color:#1A1300}
.thm{width:40px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;display:grid;place-items:center;transition:background .15s}
.thm:hover{background:rgba(255,255,255,.16)}
.thm svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}

/* ===== league ticker strip ===== */
.subnav{max-width:none;margin:3px 0 0;gap:6px;padding:10px max(16px,calc((100% - 1240px)/2));background:var(--card);border-bottom:1px solid var(--line);align-items:center}
.subnav::before{content:"Leagues";flex:none;font:400 17px var(--fd);letter-spacing:.08em;color:var(--brand-ink);padding-right:6px;border-right:2px solid var(--line);margin-right:4px}
.subnav button{min-height:34px;padding:5px 13px;border-radius:8px;font:600 13.5px var(--fb);background:var(--card2);border-color:transparent;transition:background .15s,color .15s}
.subnav button:hover{color:var(--ink);background:color-mix(in srgb,var(--brand) 10%,var(--card2))}
.subnav button[aria-selected="true"]{background:var(--brand);color:#fff;box-shadow:0 4px 12px color-mix(in srgb,var(--brand) 35%,transparent)}

main{max-width:1240px!important;padding:8px 16px 28px}

/* ===== controls ===== */
.seg{border-radius:12px;padding:3px;gap:2px;background:var(--card2);border:1px solid var(--line)}
.seg button{border-radius:9px;min-height:38px;padding:8px 14px;font-family:var(--fb);font-weight:600;transition:background .15s var(--ease),color .15s}
.seg button:hover{color:var(--ink);background:color-mix(in srgb,var(--ink) 6%,transparent)}
.seg button[aria-pressed="true"],.seg button[aria-pressed="true"]:hover{background:var(--brand);color:#fff;box-shadow:0 2px 8px color-mix(in srgb,var(--brand) 35%,transparent)}
.seg button:active{transform:scale(.97)}
#stk button[aria-pressed=true],#tk button[aria-pressed=true],#pk button[aria-pressed=true],#mrk button[aria-pressed=true],#vk button[aria-pressed=true],#mvk button[aria-pressed=true]{background:var(--brand);color:#fff;box-shadow:0 4px 14px color-mix(in srgb,var(--brand) 38%,transparent)}
#stk button::before,#tk button::before,#pk button::before,#mrk button::before,#vk button::before,#mvk button::before{content:none!important}
select,input[type=number],input[type=search],input[type=text]{min-height:40px;border-radius:10px;font-family:var(--fb);transition:border-color .15s,box-shadow .15s}
select:hover,input:hover{border-color:color-mix(in srgb,var(--brand) 40%,var(--line))}
select:focus,input:focus{outline:none;border-color:var(--brand);box-shadow:0 0 0 3px color-mix(in srgb,var(--brand) 22%,transparent)}
.btn{min-height:40px;border-radius:10px;font-family:var(--fb);transition:background .15s,border-color .15s,transform .1s}
.btn:hover{border-color:color-mix(in srgb,var(--brand) 50%,var(--line))}
.btn.pri{background:var(--brand);color:#fff}
.btn.pri:hover{filter:brightness(1.08)}
.btn:active{transform:scale(.98)}
.chip.tg.on,.badge{background:var(--brand);color:#fff}

/* ===== type ===== */
h2{font:400 22px/1.1 var(--fd);letter-spacing:.06em;color:var(--ink);margin:30px 0 12px}
h2::before{width:5px;height:20px;border-radius:2px;background:linear-gradient(var(--brand),var(--gold))}
.cap,.big,.score b{font-family:var(--fd);font-weight:400}

/* ===== cards & tables ===== */
.grid>div,.res,.story,.vcard,.chart{border-radius:14px}
.score .side{border-radius:14px}
table{border-radius:12px;box-shadow:var(--shadow)}
th{font:700 11.5px var(--fb);letter-spacing:.07em;text-transform:uppercase;background:var(--card2)}
tbody tr{transition:background .12s}
tbody tr:hover td{background:color-mix(in srgb,var(--brand) 6%,var(--card))}
.tw{border-radius:12px}
.sc,.tpc{transition:transform .15s var(--ease),border-color .15s,box-shadow .15s}
.sc:hover,.tpc:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--brand) 50%,var(--line));box-shadow:var(--shadow)}
details.hp{border-radius:12px}

/* ===== broadcast banners (section heroes, profile header, scoreboards) ===== */
.hbn,.pfh{background:radial-gradient(60% 140% at 100% 0%,rgba(255,197,49,.22),transparent 55%),linear-gradient(115deg,var(--night1) 0%,var(--night2) 52%,var(--night3) 100%)!important}
.hbn{position:relative;border-radius:18px;border:0;box-shadow:0 12px 30px rgba(12,15,51,.28);overflow:hidden}
.hbn::before,.pfh::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(115deg,rgba(255,255,255,.07) 0 2px,transparent 2px 22px);
 -webkit-mask-image:linear-gradient(90deg,transparent 30%,#000 85%);mask-image:linear-gradient(90deg,transparent 30%,#000 85%)}
.hbn::after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:linear-gradient(90deg,var(--brand),var(--gold))}
.pfh{border-bottom:4px solid var(--gold)!important}
.pfh>*,.hbn>*{position:relative}
.hbn .ht{padding:18px 20px 6px;gap:14px}
.hbn .ht i{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);flex:none}
.hbn .ht i svg{width:24px;height:24px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hbn .ht b{font:400 38px/0.95 var(--fd);letter-spacing:.05em}
.hbn .ht span{font-size:14px;opacity:.85}
.sb{background:linear-gradient(180deg,#151A52,#0C0F33)!important;border:2px solid var(--gold)!important;border-radius:14px}
.sb i{color:#BAC0F2!important}
.sb b{font-family:var(--fd)!important;font-weight:400!important;color:var(--gold);letter-spacing:.03em}
.hbn .sb{background:rgba(8,10,30,.42)!important;border:1px solid rgba(255,255,255,.14)!important;margin:10px 16px 18px}
.hbn .sb b{font-size:34px}

/* ===== navigation ===== */
.bnav{background:var(--glass);-webkit-backdrop-filter:saturate(1.6) blur(14px);backdrop-filter:saturate(1.6) blur(14px);box-shadow:0 -1px 0 var(--line);border-top:0;padding-top:4px}
.bnav button{position:relative;min-height:54px;gap:3px;font:600 11.5px var(--fb);transition:color .15s}
.bnav button svg{width:24px;height:24px}
.bnav button::before{content:"";position:absolute;top:-4px;left:28%;right:28%;height:3px;border-radius:0 0 3px 3px;background:var(--brand);transform:scaleX(0);transition:transform .2s var(--ease)}
.bnav button:hover{color:var(--ink)}
.bnav button[aria-selected="true"]{color:var(--brand-ink)}
.bnav button[aria-selected="true"]::before{transform:scaleX(1)}
.bnav .nlab{display:none}
@media (min-width:1024px){
 body{padding-bottom:0}
 header.app{padding-top:0;padding-bottom:0}
 header.app .bnav{position:static;display:flex;flex-direction:row;justify-content:center;flex:1;gap:2px;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;padding:0;width:auto}
 header.app .bnav button{flex:none;max-width:none;min-height:64px;flex-direction:row;gap:8px;padding:0 14px;color:rgba(255,255,255,.72);font:600 15px var(--fb);border-radius:0}
 header.app .bnav button svg{width:19px;height:19px}
 header.app .bnav button::before{top:auto;bottom:0;left:12px;right:12px;height:4px;border-radius:4px 4px 0 0;background:linear-gradient(90deg,var(--brand),var(--gold))}
 header.app .bnav button:hover{color:#fff;background:rgba(255,255,255,.05)}
 header.app .bnav button[aria-selected="true"]{color:#fff}
 main{padding:10px 28px 32px}
 .pfh{top:var(--hdr)}
 main svg[viewBox]{max-height:320px}
 main .tcx svg[viewBox]{max-height:220px}
 #prof svg[viewBox]{max-height:420px}
}

/* ===== loading, footer ===== */
#boot{display:flex;align-items:center;gap:12px;padding:44px 4px;font-size:15px}
#boot::before{content:"";width:22px;height:22px;border-radius:50%;border:3px solid var(--line);border-top-color:var(--brand);animation:spin .8s linear infinite;flex:none}
@keyframes spin{to{transform:rotate(360deg)}}
footer.site-ft{max-width:none;margin:12px 0 0;padding:26px max(16px,calc((100% - 1240px)/2)) 30px;color:#C3C7EE;font-size:13.5px;background:linear-gradient(100deg,#0C0F33,#17124A 60%,#33103F);display:flex;flex-wrap:wrap;gap:8px 28px;justify-content:space-between;align-items:center;border-top:3px solid var(--brand)}
footer.site-ft p{margin:0;max-width:70ch}
footer.site-ft a{color:var(--gold)}
footer.site-ft .fbrand{font:400 24px var(--fd);letter-spacing:.06em;color:#fff}
footer.site-ft .fbrand span{color:var(--gold)}

@media (max-width:560px){
 header.app{gap:8px;padding:8px 12px}
 header.app h1{font-size:21px}
 header.app h1 .h1x{font-size:9.5px;letter-spacing:.26em}
 .logo,.logo svg{width:38px;height:38px}
 .thm{width:38px;height:38px}
 #gen button{padding:8px 10px;min-height:36px}
 .subnav::before{display:none}
 .hbn .ht b{font-size:30px}
 h2{font-size:20px}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;
const st=document.createElement('style');st.id='ds21';st.textContent=css;document.head.appendChild(st);
new MutationObserver(()=>{if(document.head.lastElementChild!==st)document.head.appendChild(st)}).observe(document.head,{childList:true});

/* brand: name + badge (night disc, gold ring, cricket ball) */
const h1=document.querySelector('header.app h1');if(h1)h1.innerHTML='Cric United Tamil<span class="h1x">T20 Universe</span>';
const lg=document.querySelector('.logo');if(lg)lg.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lgn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A1466"/><stop offset="1" stop-color="#0C0F33"/></linearGradient><radialGradient id="lgb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FF5A6E"/><stop offset="1" stop-color="#B3123A"/></radialGradient></defs><circle cx="24" cy="24" r="22" fill="url(#lgn)" stroke="#FFC531" stroke-width="2.5"/><circle cx="24" cy="24" r="12.5" fill="url(#lgb)"/><path d="M16.5 15.5c3.6 4.7 3.6 12.3 0 17M31.5 15.5c-3.6 4.7-3.6 12.3 0 17" stroke="#FFE3B0" stroke-width="1.3" fill="none" stroke-dasharray="1.7 1.7"/><path d="M9 31l-3 4M39 31l3 4" stroke="#FFC531" stroke-width="2" stroke-linecap="round"/></svg>';

/* section banner icons: SVG line icons */
const SI={stories:'<svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM8 8h8M8 12h8M8 16h5"/></svg>',
 teams:'<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
 players:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
 venues:'<svg viewBox="0 0 24 24"><ellipse cx="12" cy="9" rx="8" ry="4"/><path d="M4 9v6c0 2.2 3.6 4 8 4s8-1.8 8-4V9M12 7v4"/></svg>',
 more:'<svg viewBox="0 0 24 24"><path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.6L12 15.7 7.1 18.3l.9-5.6-4-3.9L9.6 8z"/></svg>'};
Object.keys(SI).forEach(k=>{if(MENUS[k])MENUS[k][0]=SI[k]});

/* header controls: theme toggle beside Men/Women */
const gen=document.getElementById('gen'),hc=document.createElement('div');hc.className='hctl';gen.parentNode.insertBefore(hc,gen);
const tb=document.createElement('button');tb.className='thm';tb.type='button';hc.append(tb,gen);
const SUN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
 MOON='<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
const mq=matchMedia('(prefers-color-scheme: dark)'),isDark=()=>root.dataset.theme?root.dataset.theme==='dark':mq.matches;
function paintTheme(){const d=isDark();tb.innerHTML=d?SUN:MOON;tb.setAttribute('aria-label',d?'Switch to light mode':'Switch to dark mode');tb.title=tb.getAttribute('aria-label')}
const saved=store.get('ctm_theme');if(saved==='light'||saved==='dark')root.dataset.theme=saved;
tb.onclick=()=>{root.dataset.theme=isDark()?'light':'dark';store.set('ctm_theme',root.dataset.theme);paintTheme()};
mq.addEventListener&&mq.addEventListener('change',paintTheme);paintTheme();

/* nav placement: in the top bar on desktop, bottom bar on phones */
const bn=document.getElementById('bnav'),hd=document.querySelector('header.app'),dq=matchMedia('(min-width:1024px)');
function placeNav(){if(dq.matches){if(bn.parentNode!==hd)hd.insertBefore(bn,hc)}else if(bn.parentNode!==document.body)document.body.appendChild(bn)}
dq.addEventListener&&dq.addEventListener('change',placeNav);placeNav();

/* skip link, main landmark, footer */
const mn=document.querySelector('main');mn.id='main';mn.tabIndex=-1;
document.body.insertAdjacentHTML('afterbegin','<a class="skip" href="#main">Skip to content</a>');
mn.insertAdjacentHTML('afterend','<footer class="site-ft"><div><div class="fbrand">Cric United Tamil <span>· T20 Universe</span></div><p>Independent fan project, not affiliated with any league or board.</p></div><p>Ball-by-ball data from <a href="https://cricsheet.org" rel="noopener" target="_blank">Cricsheet</a>, used under the Open Data Commons Attribution License. Ratings and win chances are model estimates.</p></footer>');
document.querySelector('.skip').onclick=e=>{e.preventDefault();mn.focus({preventScroll:true});mn.scrollIntoView()};

/* header height for sticky offsets */
const setH=()=>root.style.setProperty('--hdr',hd.offsetHeight+'px');
(window.ResizeObserver?new ResizeObserver(setH).observe(hd):addEventListener('resize',setH));setH();

/* deep links: #/players, #/women/stories. Back/forward move between sections. */
const VS=['matches','teams','players','venues','stories','more'];
const parse=()=>{const p=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);let g=null;if(p[0]==='women'||p[0]==='men'){g=p[0]==='women'?'w':'m';p.shift()}return {g,v:VS.includes(p[0])?p[0]:null}};
const hashFor=v=>'#/'+(GEN==='w'?'women/':'')+v;
const h0=parse();view=h0.v||'matches';if(h0.g&&h0.g!==GEN){GEN=h0.g}
let routing=false;
const _open=open;open=async function(v){const r=_open.apply(this,arguments);if(!routing&&VS.includes(v)){const h=hashFor(v);if(location.hash!==h){if(location.hash&&D)history.pushState(null,'',h);else history.replaceState(null,'',h)}
 document.title=(MENUS[v]?MENUS[v][1]:v[0].toUpperCase()+v.slice(1))+' · Cric United Tamil';}return r};
addEventListener('popstate',()=>{const p=parse();routing=true;try{if(p.g&&p.g!==GEN){const b=document.querySelector('#gen button[data-k="'+p.g+'"]');if(p.v)view=p.v;b&&b.click()}else if(p.v&&p.v!==view)open(p.v)}finally{routing=false}});
document.addEventListener('click',e=>{if(e.target.closest('#gen button'))setTimeout(()=>history.replaceState(null,'',hashFor(view)),0)});
})();
