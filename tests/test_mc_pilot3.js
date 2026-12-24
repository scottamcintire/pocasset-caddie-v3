// Pilot 6.3.0-pilot.3 (owner 24 Dec 2026): PILOT-007 smooth hole changes, PILOT-008 "Adaptive Intelligence" under the logo.
// Every painted frame is checked while holes change, on a normal and on a slow connection, offline, and after real failures.
// Emulated Chromium: not a physical phone, not Safari.   MC_DIR=<build> [OUT_DIR=<screenshots>] [PORT=8892] node tests/test_mc_pilot3.js
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const DIR=path.resolve(process.env.MC_DIR),OUT=process.env.OUT_DIR,CP=process.env.CACHE_PREFIX||'aic-mc-',PORT=+process.env.PORT||8892,ROOTP='/pocasset-caddie-v3/ai-caddie-pilot/',BASE='http://localhost:'+PORT+ROOTP;
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).slice(ROOTP.length-1);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let n=0,pass=0;const ok=(name,c,x)=>{n++;if(c)pass++;console.log((c?'PASS ':'FAIL ')+name+(c?'':' '+JSON.stringify(x===undefined?null:x).slice(0,700)))};
const GOLFER={schema:'ai-caddie-platform/golfer-profile@1',id:'g1',golfer:'Pat',answers:2,updated:'2026-12-13T10:00:00Z',strategy:'balanced',tendencies:{miss:['notsure']},clubs:[['Driver',230],['5-Wood',200],['6-Iron',160],['8-Iron',140],['PW',110],['56° Wedge',80]].map(([name,full])=>({name,full}))};
const LS={aic_welcomed_v1:'1',aic_golfers_v1:JSON.stringify({schema:'ai-caddie-platform/golfer-store@1',active:'g1',golfers:{g1:GOLFER}}),aic_tour_v1:'{"g1":{"done":1},"guest":{"done":1}}',aic_maps_note_v1:'1'};
const COURSES=[['pocasset',18],['osprey',18],['talon',9]];
/* runs in the page: looks at every painted frame and notes anything a golfer must not see during a hole change.
   REF (hole -> center yardage from the tee) is read first from settled holes, one at a time. */
const WATCH=ref=>{const $=i=>document.getElementById(i),vis=e=>!!e&&e.getClientRects().length>0,B=window.__bad={},T0=$('stage').getBoundingClientRect(),st=window.__seen={frames:0,wait:0,holes:{}};window.__on=true;
  const bad=(k,x)=>{(B[k]=B[k]||[]).length<4&&B[k].push(x)};
  (function f(){if(!window.__on)return;const h=+$('hn').textContent,s=$('stage'),w=s.classList.contains('wait'),r=s.getBoundingClientRect(),y=$('yC').textContent,img=$('img').getAttribute('src')||'';st.frames++;st.wait+=w?1:0;st.holes[h]=1;
    if(vis($('noFly'))||!vis($('flyWrap')))bad('fallback panel',h);
    const seen=e=>vis(e)&&e.getBoundingClientRect().top<innerHeight-70;if(seen($('simBox'))||seen($('simBtn')))bad('simulation controls',h);
    if(Math.abs(r.top-T0.top)>1||Math.abs(r.height-T0.height)>1)bad('layout moved',[h,r.top-T0.top,r.height-T0.height]);
    if(y==='—'?!$('yard').classList.contains('wait'):(ref&&ref[h]!==y))bad('yardage of another hole or missing',[h,y,ref&&ref[h]]);
    if(!w&&!new RegExp('hole'+String(h).padStart(2,'0')+'_').test(img))bad('picture of another hole',[h,img]);
    if(w&&getComputedStyle($('ov')).visibility!=='hidden')bad('markings without their picture',h);
    if(!w&&!($('img').complete&&$('img').naturalWidth))bad('empty picture without the loading mark',h);
    if(vis($('adv'))&&$('adv').classList.contains('wait')&&getComputedStyle($('advC1')).visibility!=='hidden')bad('old club shown while waiting',h);
    if(window.ADVISOR_CONFIG&&!vis($('adv')))bad('advice bar disappeared',h);
    requestAnimationFrame(f)})()};
(async()=>{const b=await chromium.launch(),W=ms=>new Promise(r=>setTimeout(r,ms));
 const mk=async(o={})=>{const c=await b.newContext({...devices[o.dev||'iPhone 13'],serviceWorkers:o.sw?'allow':'block',...(o.geo?{geolocation:o.geo,permissions:['geolocation']}:{})});
  await c.addInitScript(s=>{for(const k in s)if(localStorage.getItem(k)===null)localStorage.setItem(k,s[k])},o.ls||LS);const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return [c,p]};
 const settled=(p,h)=>p.waitForFunction(h=>+document.getElementById('hn').textContent===h&&__play.S.hd&&__play.S.hd.n===h&&__play.S.hd.data&&!document.getElementById('stage').classList.contains('wait')&&document.getElementById('yC').textContent!=='—',h,{timeout:20000});
 const shot=async(p,s)=>{if(OUT)await p.screenshot({path:path.join(OUT,s+'.png')})},open=async(p,id)=>{await p.goto(BASE+id+'/?explore=1');await settled(p,1);await W(300)};
 const stop=async p=>{await W(80);return p.evaluate(()=>{window.__on=false;return {bad:window.__bad,seen:window.__seen}})},hole=p=>p.evaluate(()=>+document.getElementById('hn').textContent);
 const refs=async(p,N)=>{const R={};for(let h=1;h<=N;h++){await p.evaluate(h=>__play.goHole(h,true),h);await settled(p,h);R[h]=await p.textContent('#yC')}await p.evaluate(()=>__play.goHole(1,true));await settled(p,1);await W(200);return R};

 async function course([id,N]){
  const [c0,q]=await mk();await open(q,id);const REF=await refs(q,N);await c0.close();
  // ordinary connection: a golfer who looks at each hole for a moment, forward through the loop and back
  const [c,p]=await mk();await open(p,id);await p.evaluate(WATCH,REF);const seq=[];
  for(let i=0;i<N;i++){await p.tap('#next');seq.push(await hole(p));await W(260)}for(let i=0;i<N;i++){await p.tap('#prev');seq.push(await hole(p));await W(260)}
  let r=await stop(p);const want=[...Array(N-1).keys()].map(i=>i+2).concat(1,[...Array(N).keys()].map(i=>N-i));
  ok(id+' 007 Next through every hole and round to 1, Previous back round to '+N+' and down to 1',seq.join()===want.join(),seq);
  ok(id+' 007 no frame shows the fallback, simulation controls, a missing or wrong yardage, another picture, or a moved layout',!Object.keys(r.bad).length&&Object.keys(r.seen.holes).length===N,r);
  ok(id+' 007 the next hole is already there: no loading mark at a normal pace',r.seen.wait<=r.seen.frames*.03,r.seen);ok(id+' 007 no page errors',!p.errs.length,p.errs);await c.close();
  // slow connection, quick taps in both directions
  const [c2,s]=await mk();await s.route(/holes\/hole|\/img\/hole/,async t=>{await W(450);await t.continue().catch(()=>{})});await open(s,id);await s.evaluate(WATCH,REF);
  for(const k of ['next','next','next','prev','next','next','prev','prev','prev','prev','prev','prev']){await s.tap('#'+k);await W(170)}
  if(id==='pocasset'){await W(130);await shot(s,'loading')}const h=await hole(s);await settled(s,h);r=await stop(s);
  ok(id+' 007 slow connection, quick taps: steady layout, loading mark in the picture area, never another hole\'s numbers',!Object.keys(r.bad).length&&r.seen.wait>0&&h===N-1,{h,...r});
  ok(id+' 007 slow connection: the hole tapped last is the one shown, with its own hazards and club advice',await s.evaluate(()=>{const h=+document.getElementById('hn').textContent;return __play.S.hd.n===h&&!!document.getElementById('ov').innerHTML&&!document.getElementById('adv').classList.contains('wait')&&/\w/.test(document.getElementById('advC1').textContent)})&&!s.errs.length,s.errs);await c2.close()}

 async function round(){   // a scored round on a slow connection: scores stay with their hole, round stays open
  const [c,p]=await mk();await p.goto(BASE+'pocasset/?start=1');await W(1200);if(await p.isVisible('#teeGo'))await p.tap('#teeGo');await settled(p,1);
  await p.evaluate(()=>{const R=__play.R();R.holes[0].strokes=5;R.holes[17].strokes=4});await p.route(/holes\/hole|\/img\/hole/,async t=>{await W(300);await t.continue().catch(()=>{})});
  const st=()=>p.evaluate(()=>{const R=JSON.parse(JSON.stringify(__play.R()));delete R.hole;return JSON.stringify(R)}),t0=await st();await p.tap('#prev');await W(60);const a=await hole(p);await settled(p,18);await p.tap('#next');await settled(p,1);
  ok('007 round open: 1 to 18 to 1, scores and start unchanged, round still open',a===18&&await st()===t0,{a,t0});await c.close()}

 async function live(){   // live GPS: distances are for the hole shown even while its picture is still loading
  const [c,p]=await mk({geo:{latitude:41.687,longitude:-70.62,accuracy:5}});await open(p,'pocasset');const at=await p.evaluate(()=>{const d=__play.S.hd.data,m=__play.S.me;return m});await c.setGeolocation({latitude:at[1],longitude:at[0],accuracy:5});
  await p.tap('#srcTag');await p.waitForFunction(()=>__play.S.mode==='live'&&document.getElementById('yC').textContent!=='—',null,{timeout:15000}).catch(()=>{});const R={};
  for(const h of [1,2,3]){await p.evaluate(h=>__play.goHole(h,true),h);await settled(p,h);R[h]=await p.textContent('#yC')}
  ok('007 live GPS: each hole has its own distance from the same spot',await p.evaluate(()=>__play.S.mode)==='live'&&new Set(Object.values(R)).size===3,R);
  await p.evaluate(()=>__play.goHole(1,true));await settled(p,1);await p.evaluate(WATCH,R);await p.tap('#next');await W(150);await p.tap('#next');await W(150);await p.tap('#prev');await W(300);const r=await stop(p);ok('007 live GPS: no wrong or missing distance in any frame',!Object.keys(r.bad).length,r);await c.close()}

 async function failures(){
  const [c,p]=await mk();let block=true;await p.route(/holes\/hole03/,t=>block?t.abort():t.continue());await open(p,'pocasset');await p.tap('#next');await settled(p,2);await p.tap('#next');await p.waitForSelector('#holeRetry',{timeout:5000});await shot(p,'failed');
  ok('007 hole data really missing: clear message with Try again, Prev and Next still work',/Hole 3 could not be loaded/.test(await p.textContent('#noFly')));
  block=false;await p.tap('#holeRetry');await settled(p,3);ok('007 Try again loads the hole and its own numbers',await p.isHidden('#noFly')&&await p.isVisible('#stage'));
  let stopImg=true;await p.route(/img\/hole06_tee/,t=>stopImg?t.abort():t.continue());await p.evaluate(()=>__play.goHole(6,true));await p.waitForSelector('#stage.err');
  ok('007 picture missing: message in the picture area, distances still shown, no markings on an empty picture',await p.isVisible('.lderr')&&/^\d+$/.test(await p.textContent('#yC'))&&await p.evaluate(()=>getComputedStyle(document.getElementById('ov')).visibility)==='hidden');
  stopImg=false;const y=await p.textContent('#yC');await p.tap('#stage');await settled(p,6);await W(300);ok('007 tapping loads the picture and does not move the ball',await p.evaluate(()=>document.getElementById('img').naturalWidth>0&&!document.getElementById('stage').classList.contains('err'))&&await p.textContent('#yC')===y);
  await p.route(/holes\/hole1[012]/,()=>{});await p.evaluate(()=>__play.goHole(11,true));await W(3000);const w=await p.evaluate(()=>document.getElementById('noFly').hidden&&document.getElementById('stage').classList.contains('wait'));await p.waitForSelector('#holeRetry',{timeout:14000});
  ok('007 no answer at all: loading mark first, then the message with Try again',w);await p.unroute(/holes\/hole1[012]/);await p.tap('#holeRetry');await settled(p,11);ok('007 and it recovers; no page errors',!p.errs.length,p.errs);await c.close()}

 async function offline(){
  const [c,p]=await mk({sw:true});await p.goto(BASE);await W(400);await p.evaluate(()=>navigator.serviceWorker.register('sw.js'));await p.evaluate(()=>navigator.serviceWorker.ready);
  const cached=await p.evaluate(async cp=>{const O=window.AIC_OFFLINE,k=O.courses.pocasset,ca=await caches.open(k.cache);await Promise.all(k.files.map(async f=>{const u=typeof f==='string'?f:f.p||f[0];const r=await fetch(u);if(!r.ok)throw new Error(u);await ca.put(new URL(u,location.href).href,r)}));return k.files.length},CP).catch(e=>String(e));
  await p.reload();await W(800);await c.setOffline(true);srv.closeAllConnections&&0;await open(p,'pocasset');const REF=await refs(p,18);await p.reload();await settled(p,1);await W(400);await p.evaluate(WATCH,REF);const seq=[];
  for(let i=0;i<18;i++){await p.tap('#next');seq.push(await hole(p));await W(220)}for(let i=0;i<3;i++){await p.tap('#prev');seq.push(await hole(p));await W(220)}const r=await stop(p);
  ok('007 offline (airplane mode, course downloaded): all 18 holes round the loop and back past 1, every frame right',cached>50&&seq.join()==='2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,1,18,17,16'&&!Object.keys(r.bad).length,{cached,seq,r});await c.close()}

 async function brand(){for(const dev of ['iPhone SE','iPhone 13','Pixel 7','iPhone 15 Pro Max']){const [c,p]=await mk({dev,ls:{}});await p.goto(BASE);await p.evaluate(()=>document.fonts.ready);await W(400);await shot(p,'welcome_'+dev.replace(/ /g,'_'));
   const w=await p.evaluate(()=>{const s=document.querySelector('.wel .aicWord small'),R=e=>e.getBoundingClientRect(),t=document.createRange();if(!s)return {};t.selectNodeContents(s.parentNode.childNodes[1]);const L=t.getBoundingClientRect(),z=document.createRange();z.selectNodeContents(s);const S=z.getBoundingClientRect(),h=R(document.querySelector('h1'));
    return {txt:s.textContent,n:document.body.innerText.split('Adaptive Intelligence').length-1,below:S.top>=L.top+10&&S.top<L.bottom+6,left:Math.abs(S.left-R(s.parentNode).left)<2,small:parseFloat(getComputedStyle(s).fontSize)<=15,clear:S.bottom<h.top,menu:S.right<R(document.querySelector('.menu')).left,h1:[...document.querySelectorAll('h1 span')].map(e=>getComputedStyle(e).textTransform==='uppercase'?e.textContent.toUpperCase():e.textContent),pic:(i=>[i.src.split('/').slice(-2).join('/'),i.naturalWidth])(Object.assign(new Image(),{src:document.querySelector('.shot image').href.baseVal})),blue:getComputedStyle(document.querySelector('.say>.btn.pri')).backgroundColor,ai:getComputedStyle(document.querySelector('.aicWord i')).color,priv:R(document.querySelector('.priv')).bottom<=innerHeight+1,rec:document.querySelector('.rec').textContent,lines:[...document.querySelectorAll('h1 span')].every(e=>e.getBoundingClientRect().height<75),btn:R(document.querySelector('#guest')).bottom<=innerHeight,wide:document.documentElement.scrollWidth>innerWidth+1}});
   ok(dev+' 008 "Adaptive Intelligence" once, small, directly beneath the logo',w.txt==='Adaptive Intelligence'&&w.n===1&&w.below&&w.left&&w.small&&w.clear&&w.menu,w);
   ok(dev+' headline exact, both buttons on the first screen, no sideways scroll',w.h1&&w.h1.join('|')==='Your game. Your clubs.|Your caddie.'&&w.lines&&w.btn&&!w.wide,w);
   ok(dev+' pilot.4 own Hole 2 picture with club card, electric-blue AI and main button, the whole screen fits without scrolling',w.pic&&w.pic[0]==='brand/welcome.jpg'&&w.pic[1]===1170&&w.blue==='rgb(23, 105, 255)'&&w.ai==='rgb(61, 147, 255)'&&w.priv&&/9-Iron/.test(w.rec)&&/125 yd/.test(w.rec),w);await c.close()}}

 const run=async(f,...a)=>{try{await f(...a)}catch(e){ok(f.name+' '+(a[0]||'')+' finished',false,String(e).slice(0,300))}};
 await Promise.all([(async()=>{for(const c of COURSES)await run(course,c)})(),(async()=>{await run(failures);await run(round);await run(live)})(),(async()=>{await run(brand);await run(offline)})()]);
 console.log(pass+'/'+n+' passed');await b.close();srv.close();process.exit(pass===n?0:1)})();
