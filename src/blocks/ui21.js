/* ---- ui21: design system, app shell, theme, routing (website polish) ---- */
(()=>{
/* Tokens follow the ui-ux-pro-max "Data-Dense Dashboard" system: slate/navy base, amber accent, pitch green for brand banners.
   This sheet is kept last in <head> so it wins over the per-feature sheets injected earlier. */
const css=`
:root{--accent:#E0A200;--accent-ink:#7A5000;--onaccent:#111827;--bg:#F3F5FA;--card:#FFFFFF;--card2:#F6F8FC;--ink:#0F172A;--mute:#52607D;--line:#DEE4EF;
 --shadow:0 1px 2px rgba(15,23,42,.05),0 6px 20px rgba(15,23,42,.06);--pitch1:#0E3B23;--pitch2:#17633A;--ring:#E0A200;--side:236px;--hdr:64px;--ease:cubic-bezier(.2,.7,.2,1);--glass:rgba(243,245,250,.82)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0A101E;--card:#111A2D;--card2:#162139;--ink:#E9EEFB;--mute:#9DAACA;--line:#223150;--accent:#F5B70A;--accent-ink:#F5B70A;
 --shadow:0 1px 2px rgba(0,0,0,.35),0 10px 28px rgba(0,0,0,.35);--glass:rgba(10,16,30,.78)}}
:root[data-theme="dark"]{--bg:#0A101E;--card:#111A2D;--card2:#162139;--ink:#E9EEFB;--mute:#9DAACA;--line:#223150;--accent:#F5B70A;--accent-ink:#F5B70A;
 --shadow:0 1px 2px rgba(0,0,0,.35),0 10px 28px rgba(0,0,0,.35);--glass:rgba(10,16,30,.78)}
html{scroll-behavior:smooth;scroll-padding-top:calc(var(--hdr) + 8px)}
body{-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;padding-bottom:84px}
::selection{background:color-mix(in srgb,var(--accent) 35%,transparent)}
a{color:var(--accent-ink);text-underline-offset:2px}

/* skip link */
.skip{position:absolute;left:12px;top:-60px;z-index:100;background:var(--accent);color:var(--onaccent);font-weight:700;padding:10px 14px;border-radius:10px;text-decoration:none;transition:top .15s}
.skip:focus{top:12px}

/* header: sticky glass bar with a thin pitch-to-amber rule */
header.app{position:sticky;top:0;z-index:30;max-width:none;margin:0;gap:12px;padding:10px max(16px,calc((100% - 1240px)/2));
 background:var(--glass);-webkit-backdrop-filter:saturate(1.6) blur(14px);backdrop-filter:saturate(1.6) blur(14px);border-bottom:0;box-shadow:none}
header.app::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:linear-gradient(90deg,var(--pitch2),var(--accent) 55%,transparent)}
.logo{width:40px;height:40px;border-radius:12px;background:linear-gradient(140deg,var(--pitch1),var(--pitch2));box-shadow:inset 0 0 0 1px rgba(255,255,255,.08),0 4px 12px rgba(14,59,35,.35)}
.logo svg{width:26px;height:26px}
h1{font-size:20px;letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.brand>div{min-width:0}
.sub{font-size:12px;font-variant-numeric:tabular-nums}
.hctl{display:flex;align-items:center;gap:8px;margin-left:auto;flex:none}
#gen{margin-left:0!important}
.thm{width:40px;height:40px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);display:grid;place-items:center;cursor:pointer;transition:background .15s,border-color .15s}
.thm:hover{border-color:color-mix(in srgb,var(--accent) 60%,var(--line))}
.thm svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}

/* league chips */
.subnav{gap:6px;padding:10px 16px 6px}
.subnav button{min-height:36px;padding:6px 14px;font-size:13.5px;transition:background .15s,color .15s,border-color .15s}
.subnav button:hover{color:var(--ink);border-color:color-mix(in srgb,var(--accent) 50%,var(--line))}
.subnav button[aria-selected="true"]{box-shadow:0 2px 8px color-mix(in srgb,var(--accent) 35%,transparent)}

/* segmented controls: pill track, 40px touch height */
.seg{border-radius:13px;padding:3px;gap:2px;background:var(--card2);border:1px solid var(--line)}
.seg button{border-radius:10px;min-height:38px;padding:8px 14px;transition:background .15s var(--ease),color .15s}
.seg button:hover{color:var(--ink);background:color-mix(in srgb,var(--ink) 6%,transparent)}
.seg button[aria-pressed="true"],.seg button[aria-pressed="true"]:hover{background:var(--accent);color:var(--onaccent);box-shadow:0 1px 3px rgba(0,0,0,.18)}
.seg button:active{transform:scale(.97)}

/* inputs and buttons */
select,input[type=number],input[type=search],input[type=text]{min-height:40px;border-radius:11px;transition:border-color .15s,box-shadow .15s}
select:hover,input:hover{border-color:color-mix(in srgb,var(--accent) 45%,var(--line))}
select:focus,input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 25%,transparent)}
.btn{min-height:40px;border-radius:11px;transition:background .15s,border-color .15s,transform .1s}
.btn:hover{border-color:color-mix(in srgb,var(--accent) 55%,var(--line))}
.btn.pri:hover{filter:brightness(1.06)}
.btn:active{transform:scale(.98)}
:where(a,button,summary,[tabindex],select,input):focus-visible{outline:2px solid var(--ring);outline-offset:2px}
button,summary,[role=button]{cursor:pointer}

/* section titles */
h2{font-size:15.5px;color:var(--ink);opacity:.86;margin:28px 0 12px}
h2::before{width:4px;height:16px;background:linear-gradient(var(--accent),color-mix(in srgb,var(--accent) 40%,var(--pitch2)))}

/* cards, tables */
.grid>div,.res,.story,.vcard,.chart,.score .side{border-radius:16px}
table{border-radius:14px;box-shadow:var(--shadow)}
th{font-size:12px;letter-spacing:.05em;text-transform:uppercase;font-weight:700}
tbody tr{transition:background .12s}
tbody tr:hover td{background:color-mix(in srgb,var(--accent) 7%,var(--card))}
.tw{border-radius:14px}
.sc,.tpc{transition:transform .15s var(--ease),border-color .15s,box-shadow .15s}
.sc:hover,.tpc:hover{border-color:color-mix(in srgb,var(--accent) 55%,var(--line));box-shadow:var(--shadow)}
details.hp{border-radius:14px}

/* section banners: deep pitch gradient, soft mowing stripes, amber edge */
.hbn{position:relative;border-radius:20px;border:1px solid rgba(255,255,255,.06);border-bottom:0;
 background:radial-gradient(120% 160% at 100% 0%,rgba(245,183,10,.20),transparent 46%),linear-gradient(135deg,var(--pitch1),var(--pitch2) 62%,#1C7344);box-shadow:var(--shadow)}
.hbn::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 48px,transparent 48px 96px);pointer-events:none}
.hbn::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,#F5B70A,#FFD866 50%,#F5B70A)}
.hbn>*{position:relative}
.hbn .ht{padding:16px 18px 6px;gap:14px}
.hbn .ht i{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;background:rgba(255,255,255,.12);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);flex:none}
.hbn .ht i svg{width:24px;height:24px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hbn .ht b{font-size:24px}
.hbn .sb{background:rgba(3,22,12,.42);border:1px solid rgba(255,255,255,.12);border-radius:14px;margin:10px 14px 16px}

/* navigation: phone = bottom bar with pill indicator; desktop = left sidebar */
.bnav{background:var(--glass);-webkit-backdrop-filter:saturate(1.6) blur(14px);backdrop-filter:saturate(1.6) blur(14px);box-shadow:0 -1px 0 var(--line);border-top:0;padding-top:6px}
.bnav button{min-height:52px;gap:4px;font-size:11.5px;transition:color .15s}
.bnav button svg{width:56px;height:30px;padding:3px 16px;border-radius:999px;transition:background .2s var(--ease)}
.bnav button:hover{color:var(--ink)}
.bnav button[aria-selected="true"]{color:var(--accent-ink)}
.bnav button[aria-selected="true"] svg{background:color-mix(in srgb,var(--accent) 22%,transparent)}
.bnav .nlab{display:none}

@media (min-width:1024px){
 body{padding-bottom:0}
 .bnav{top:var(--hdr);bottom:0;right:auto;width:var(--side);flex-direction:column;justify-content:flex-start;gap:4px;padding:18px 14px;background:var(--bg);box-shadow:inset -1px 0 0 var(--line);overflow-y:auto}
 .bnav .nlab{display:block;font:700 11px Barlow,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);padding:4px 12px 8px}
 .bnav button{flex:none;max-width:none;min-height:44px;flex-direction:row;justify-content:flex-start;gap:12px;padding:8px 12px;border-radius:12px;font-size:15px}
 .bnav button svg{width:22px;height:22px;padding:0;border-radius:0;background:none!important}
 .bnav button:hover{background:var(--card2)}
 .bnav button[aria-selected="true"]{background:color-mix(in srgb,var(--accent) 15%,transparent);box-shadow:inset 3px 0 0 var(--accent)}
 main,.subnav,body footer.site-ft{max-width:1180px;margin-left:max(var(--side),calc(var(--side) + (100% - var(--side) - 1180px)/2))!important;margin-right:auto!important;padding-left:28px;padding-right:28px}
 header.app{padding-left:20px;padding-right:28px}
 .pfh{top:var(--hdr)}
 main svg[viewBox]{max-height:320px}
 main .tcx svg[viewBox]{max-height:220px}
 #prof svg[viewBox]{max-height:420px}
}

/* loading state */
#boot{display:flex;align-items:center;gap:12px;padding:40px 4px;font-size:15px}
#boot::before{content:"";width:22px;height:22px;border-radius:50%;border:3px solid var(--line);border-top-color:var(--accent);animation:spin .8s linear infinite;flex:none}
@keyframes spin{to{transform:rotate(360deg)}}

/* footer */
footer.site-ft{max-width:900px;margin:8px auto 0;padding:22px 16px 28px;color:var(--mute);font-size:13px;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:6px 18px;justify-content:space-between}
.site-ft p{margin:0;max-width:70ch}

@media (max-width:560px){
 h1{font-size:15.5px;letter-spacing:.04em;white-space:normal;line-height:1.02}
 .h1x{display:none}
 .sub{display:none}
 .logo{width:36px;height:36px}
 .thm{width:38px;height:38px}
 #gen button{padding:8px 11px;min-height:36px}
 .hbn .ht b{font-size:20px}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;
const st=document.createElement('style');st.id='ds21';st.textContent=css;document.head.appendChild(st);
// keep this sheet last even when later features inject their own <style>
new MutationObserver(()=>{if(document.head.lastElementChild!==st)document.head.appendChild(st)}).observe(document.head,{childList:true});

const h1=document.querySelector('header.app h1');if(h1)h1.innerHTML='Cricket Time Machine<span class="h1x"> · T20 World</span>';
/* brand mark: cricket ball instead of an emoji */
const lg=document.querySelector('.logo');if(lg)lg.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="#D23B3B"/><circle cx="16" cy="16" r="12" fill="url(#lgg)"/><defs><radialGradient id="lgg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity=".15"/></radialGradient></defs><path d="M9.5 6.8c3.6 4.6 3.6 13.8 0 18.4M22.5 6.8c-3.6 4.6-3.6 13.8 0 18.4" stroke="#FCE7C8" stroke-width="1.3" fill="none" stroke-dasharray="1.6 1.6"/></svg>';

/* section banner icons: SVG line icons instead of emoji */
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
function paintTheme(){const d=isDark();tb.innerHTML=d?SUN:MOON;tb.setAttribute('aria-label',d?'Switch to light mode':'Switch to dark mode');tb.title=tb.getAttribute('aria-label');
 document.querySelectorAll('meta[name=theme-color]').forEach(m=>m.content=d?'#0A101E':'#F3F5FA')}
const saved=store.get('ctm_theme');if(saved==='light'||saved==='dark')root.dataset.theme=saved;
tb.onclick=()=>{root.dataset.theme=isDark()?'light':'dark';store.set('ctm_theme',root.dataset.theme);paintTheme()};
mq.addEventListener&&mq.addEventListener('change',paintTheme);paintTheme();

/* sidebar label, skip link, main landmark, footer */
const bn=document.getElementById('bnav');bn.insertAdjacentHTML('afterbegin','<div class="nlab" aria-hidden="true">Explore</div>');
const mn=document.querySelector('main');mn.id='main';mn.tabIndex=-1;
document.body.insertAdjacentHTML('afterbegin','<a class="skip" href="#main">Skip to content</a>');
mn.insertAdjacentHTML('afterend','<footer class="site-ft"><p>Ball-by-ball data from <a href="https://cricsheet.org" rel="noopener" target="_blank">Cricsheet</a>, used under the Open Data Commons Attribution License. Ratings and win chances are model estimates.</p><p>Cricket Time Machine · independent fan project, not affiliated with any league or board.</p></footer>');
document.querySelector('.skip').onclick=e=>{e.preventDefault();mn.focus({preventScroll:true});mn.scrollIntoView()};

/* header height drives sidebar offset */
const hd=document.querySelector('header.app');const setH=()=>root.style.setProperty('--hdr',hd.offsetHeight+'px');
(window.ResizeObserver?new ResizeObserver(setH).observe(hd):addEventListener('resize',setH));setH();

/* deep links: #/players, #/women/stories. Back/forward move between sections. */
const VS=['matches','teams','players','venues','stories','more'];
const parse=()=>{const p=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);let g=null;if(p[0]==='women'||p[0]==='men'){g=p[0]==='women'?'w':'m';p.shift()}return {g,v:VS.includes(p[0])?p[0]:null}};
const hashFor=v=>'#/'+(GEN==='w'?'women/':'')+v;
const h0=parse();view=h0.v||'matches';if(h0.g&&h0.g!==GEN){GEN=h0.g}
let routing=false;
const _open=open;open=async function(v){const r=_open.apply(this,arguments);if(!routing&&VS.includes(v)){const h=hashFor(v);if(location.hash!==h){if(location.hash&&D)history.pushState(null,'',h);else history.replaceState(null,'',h)}
 document.title=(MENUS[v]?MENUS[v][1]:v[0].toUpperCase()+v.slice(1))+' · Cricket Time Machine';}return r};
addEventListener('popstate',()=>{const p=parse();routing=true;try{if(p.g&&p.g!==GEN){const b=document.querySelector('#gen button[data-k="'+p.g+'"]');if(p.v)view=p.v;b&&b.click()}else if(p.v&&p.v!==view)open(p.v)}finally{routing=false}});
document.addEventListener('click',e=>{if(e.target.closest('#gen button'))setTimeout(()=>history.replaceState(null,'',hashFor(view)),0)});
})();

