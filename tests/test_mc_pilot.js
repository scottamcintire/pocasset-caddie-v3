// AI Caddie pilot readiness, Phase C (sprint 20 Dec 2026): first-time golfer and pilot experience on the integrated
// multi-course build. MC_DIR=<built folder> CACHE_PREFIX=<prefix> node tests/test_mc_pilot.js
// Covers what test_multicourse.js does not: shared links with tracking parameters, purpose and setup time on first
// open, tap count to the first round, new golfer never gets the owner's profile, returning golfer in a new browser
// session, editing without repeating onboarding, live GPS (Playwright geolocation) and simulation on all three courses,
// GPS denied / away from the course, rounds kept on the right course across switches, in-app browser / Home Screen /
// storage-blocked scenarios, profile code transfer, feedback (context, no network), analytics (no personal data), and
// existing-data preservation (every pre-existing key byte-identical after visiting every screen without saving).
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const DIR=path.resolve(process.env.MC_DIR||'/tmp/mc/ai-caddie'),PORT=8897,ROOTP='/pocasset-caddie-v3/ai-caddie/',BASE='http://localhost:'+PORT+ROOTP;
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp'};
const reqs=[];
const srv=http.createServer((q,r)=>{reqs.push(q.url);let p=decodeURIComponent(q.url.split('?')[0]);if(!p.startsWith(ROOTP.slice(0,-1))){r.writeHead(404);return r.end()}
  p=p.slice(ROOTP.length-1);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,700)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
const LS=(pg,k)=>pg.evaluate(k=>localStorage.getItem(k),k);
const ALL=pg=>pg.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});
let taps=0;const tap=async(pg,sel)=>{taps++;await pg.click(sel)};
async function onboard(pg,o){await pg.fill('#name',o.name);taps++;if(o.abil)await tap(pg,'#abil .chip[data-v="'+o.abil+'"]');await tap(pg,'#meNext');
  for(const c of o.bag)await tap(pg,'#bag .chip[data-c="'+c+'"]');await tap(pg,'#bagNext');
  for(let i=0;i<o.drvSteps;i++)await tap(pg,'#dist button[data-c="Driver"][data-d="5"]');
  await tap(pg,'#distNext');for(const c of o.fav||[])await tap(pg,'#fav .chip[data-c="'+c+'"]');for(const c of o.avoid||[])await tap(pg,'#avoid .chip[data-c="'+c+'"]');
  for(const m of o.miss||[])await tap(pg,'#miss .chip[data-v="'+m+'"]');await tap(pg,'#strat .opt[data-v="'+o.strat+'"]');await tap(pg,'#prefNext');await W(200)}
const JO={name:'Jo',abil:'experienced',bag:['Driver','3-Wood','6-Iron','7-Iron','8-Iron','9-Iron','PW','56° Wedge'],drvSteps:2,fav:['9-Iron'],miss:['left'],strat:'balanced'};
const COURSES=[['osprey','falmouth_beta_v1:'],['talon','talon_beta_v1:'],['pocasset','pocasset_v6a:']];
// a v6.2-era phone: golfer store, rounds and history on every course, an unlinked older round, the earlier Falmouth
// profile, production Pocasset keys and analytics opt-out. Nothing here may change unless the golfer saves something.
function seed(){const H=n=>Array.from({length:n},(_,i)=>({strokes:4+(i%3),putts:2,fairway:i%2?'hit':'left',notes:'',pin:''}));
  const g={id:'g_kim',golfer:'Kim',schema:'ai-caddie-platform/golfer-profile@1',migrations:['v6.2-repair'],updated:'2026-12-14T10:00:00.000Z',clubs:[{name:'Driver',full:230},{name:'5-Hybrid',full:180},{name:'7-Iron',full:150},{name:'9-Iron',full:125},{name:'PW',full:110},{name:'56° Wedge',full:80}],
    preferences:{strategy:'balanced'},answers:2};
  return {'aic_golfers_v1':JSON.stringify({schema:'ai-caddie-platform/golfer-store@1',active:'g_kim',golfers:{g_kim:g}}),
    'falmouth_beta_v1:history':JSON.stringify([{id:'oA',date:'2026-12-13',tee:'White',hole:18,golfer:'g_kim',course:'osprey',finished:'2026-12-13T19:00:00Z',holes:H(18)}]),
    'falmouth_beta_v1:round':JSON.stringify({id:'oB',date:'2026-12-19',tee:'White',hole:3,golfer:'g_kim',course:'osprey',holes:H(18).map((h,i)=>i<2?h:{strokes:null,putts:null,fairway:'',notes:'',pin:''})}),
    'talon_beta_v1:history':JSON.stringify([{id:'tA',date:'2026-12-12',tee:'White',hole:9,golfer:'g_kim',course:'talon',finished:'2026-12-12T18:00:00Z',holes:H(9)}]),
    'pocasset_v6a:history':JSON.stringify([{id:'old1',date:'2026-12-10',tee:'Green',hole:18,finished:'2026-12-10T20:00:00Z',holes:H(18)}]),
    'aic_profile_v1':JSON.stringify({golfer:'Me',clubs:[{name:'Driver',full:240},{name:'7-Iron',full:155}],preferences:{}}),
    'pocasset_v3_advtest:history':JSON.stringify([{date:'2026-11-30',holes:H(18)}]),
    'skipgc':'t'}}
(async()=>{const b=await chromium.launch(),errs=[];
  const mk=async(o={})=>{const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block',...(o.ctx||{})});if(o.init)await c.addInitScript(o.init);const p=await c.newPage();
    p.on('pageerror',e=>errs.push(String(e)));p.on('dialog',d=>d.dismiss());return [c,p]};

  // ---------- 1. shared link, first open, onboarding, first round
  let [c1,p]=await mk();
  await p.goto(BASE+'?fbclid=IwAR0abc&utm_source=messages');await W(500);
  const first=await p.textContent('#app');
  ok('1 shared link with tracking parameters (Messages/Facebook/email) opens the first-visit screen',/Personalize My Caddie/.test(first)&&/Explore a Course/.test(first),first.slice(0,200));
  ok('2 first screen: the approved headline, supporting copy and setup time (owner 24 Dec)',/Your game\. Your clubs\. Your caddie\./.test(first)&&/Personalized club recommendations and smarter course strategy, wherever you play\./.test(first)&&/2–3 minutes\. No account required\./.test(first));
  const t0=Date.now();taps=0;await tap(p,'text=Personalize My Caddie');await W(400);
  await onboard(p,JO);
  await tap(p,'#s-done a.btn[href="index.html"]');await W(400);
  await tap(p,'text=Start a Round');await W(200);await tap(p,'[data-c="pocasset"]');await p.waitForURL(/pocasset\/\?start=1/);await W(1200);await tap(p,'#teeGo');await W(500);
  const jo=await p.evaluate(()=>AIC_GOLFERS.activeId());const RP=JSON.parse(await LS(p,'pocasset_v6a:round')||'null');
  ok('3 link to first Pocasset round with the minimum answers in '+taps+' taps (budget 30; ~3 minutes for a person)',RP&&RP.golfer===jo&&taps<=30,{taps,secs:(Date.now()-t0)/1000});
  const cfg=await p.evaluate(()=>window.ADVISOR_CONFIG&&ADVISOR_CONFIG.clubs.map(c=>c.name+':'+c.full));
  ok('4 recommendations use the new golfer\'s own bag exactly, none of the owner\'s clubs (W, 5-Hybrid, 7-Hybrid)',cfg&&JSON.stringify(cfg.map(c=>c.split(':')[0]))===JSON.stringify(JO.bag)&&!cfg.some(c=>/^(W|5-Hybrid|7-Hybrid):/.test(c)),cfg);
  await p.evaluate(()=>{document.getElementById('srcTag')})
  const st1=await c1.storageState();

  // ---------- 2. returning golfer in a new browser session (tab closed, Safari reopened)
  let [c2,q]=await mk({ctx:{storageState:st1}});
  await q.goto(BASE);await W(400);let h=await q.textContent('#app');
  ok('5 returning golfer recognised in a new session: "Welcome back, Jo!" and Resume Round · Pocasset',/Welcome back, Jo!/.test(h)&&/Resume Round · Pocasset/.test(h),h.slice(0,300));
  await q.goto(BASE+'osprey/?explore=1');await W(900);
  ok('6 opening a course page directly (bookmark) uses the stored profile',await q.evaluate(()=>window.ADVISOR_CONFIG&&ADVISOR_CONFIG.clubs.length===8));
  // ---------- 3. edit without repeating onboarding
  await q.goto(BASE);await W(300);await q.click('text=My Caddie');await W(500);
  const vis=await q.evaluate(()=>['s-profile','s-welcome','s-me'].filter(id=>{const e=document.getElementById(id);return e&&!e.hidden&&e.offsetParent!==null}));
  ok('7 My Caddie opens the profile editor directly (no onboarding questions)',vis.includes('s-profile')&&!vis.includes('s-me'),vis);
  await q.click('.hub button[data-go="s-dist"]');await q.click('#dist button[data-c="9-Iron"][data-d="5"]');await q.click('#distNext');await W(300);
  const nine=JSON.parse(await LS(q,'aic_golfers_v1')).golfers[jo].clubs.find(c=>c.name==='9-Iron').full;
  await q.goto(BASE);await W(300);h=await q.textContent('#app');
  ok('8 edit saved (9-Iron +5), golfer still recognised, round untouched',/Welcome back, Jo!/.test(h)&&nine>0&&JSON.parse(await LS(q,'pocasset_v6a:round')).id===RP.id,{nine});
  await c2.close();

  // ---------- 4. live GPS and simulation on every course
  for(const [cid,pre] of COURSES){
    const [cg,g]=await mk({ctx:{storageState:st1,permissions:['geolocation'],geolocation:{latitude:41.6,longitude:-70.6,accuracy:5}}});
    await g.goto(BASE+cid+'/?explore=1');await W(1000);
    const ll=await g.evaluate(()=>new PCaddie.Course(window.COURSE).alongFromGreen(1,150));
    await cg.setGeolocation({longitude:ll[0],latitude:ll[1],accuracy:4});
    await g.evaluate(()=>{(()=>{const P=__play;if(P.exitSim)P.exitSim();else{P.S.mode='off';P.S.me=null;P.render()}})()});
    if(await g.isVisible('#srcTag'))await g.click('#srcTag');else await g.evaluate(()=>__play.gps&&__play.gps.start&&__play.gps.start());
    await W(1500);await g.evaluate(()=>__play.goHole&&__play.goHole(1,true));await W(800);
    const live=await g.evaluate(()=>({mode:__play.S.mode,c:document.getElementById('yC').textContent}));
    ok('9 '+cid+': live GPS (simulated phone position 150 yd from hole 1 green) gives centre ≈150 yd',live.mode==='live'&&Math.abs(+live.c-150)<=6,live);
    // simulation
    await g.evaluate(()=>{(()=>{const P=__play;if(P.enterSim)P.enterSim();else if(P.S.mode!=='sim'){P.S.mode='sim';P.render()}})()});await W(300);
    await g.locator('#presets button').first().click().catch(()=>{});await W(500);
    const sim=await g.evaluate(()=>({mode:__play.S.mode,c:document.getElementById('yC').textContent}));
    ok('10 '+cid+': simulated position works (sim mode, yardage shown)',sim.mode==='sim'&&+sim.c>0,sim);
    await cg.close()}
  { // GPS denied, and a phone far from the course
    const [cd,d]=await mk({ctx:{storageState:st1,permissions:[]}});await d.goto(BASE+'talon/?explore=1');await W(900);
    await d.evaluate(()=>{(()=>{const P=__play;if(P.exitSim)P.exitSim();else{P.S.mode='off';P.S.me=null;P.render()}})()});await d.evaluate(()=>__play.gps&&__play.gps.start&&__play.gps.start());await W(1200);
    const s=await d.textContent('#gpsStatus');ok('11 GPS permission denied: plain message, no yardages invented, page keeps working',/GPS|location|permission|denied|off/i.test(s)&&await d.evaluate(()=>__play.S.mode!=='live'),s);
    await cd.close();
    const [cf,f]=await mk({ctx:{storageState:st1,permissions:['geolocation'],geolocation:{latitude:42.36,longitude:-71.06,accuracy:5}}});
    await f.goto(BASE+'osprey/?explore=1');await W(900);await f.evaluate(()=>{(()=>{const P=__play;if(P.exitSim)P.exitSim();else{P.S.mode='off';P.S.me=null;P.render()}})()});await f.evaluate(()=>__play.gps.start());await W(1500);
    const fs2=await f.evaluate(()=>({s:document.getElementById('gpsStatus').textContent,c:document.getElementById('yC').textContent}));
    ok('12 phone away from the course (Boston): "away from the mapped holes", no on-course yardage',/away from the mapped holes/.test(fs2.s)&&!/^\d+$/.test(fs2.c.trim())||/^—$/.test(fs2.c.trim()),fs2);
    await cf.close()}

  // ---------- 5. course switching keeps rounds on the right course
  [c2,q]=await mk({ctx:{storageState:st1}});
  await q.goto(BASE+'talon/?start=1');await W(900);
  if(await q.isVisible('.sheet'))await q.click('.sheet >> text=keep the other round').catch(()=>{});
  if(!/talon/.test(q.url()))await q.goto(BASE+'talon/?start=1');await W(900);
  await q.click('#teeGo');await W(400);
  await q.evaluate(()=>{const R=__play.R();R.holes.forEach((h,i)=>{h.strokes=__play.card.par[i];h.putts=2})});await q.evaluate(()=>{const c=window.confirm;window.confirm=()=>true;document.getElementById('finish').click();window.confirm=c});   // rc.5: unified page finish button
  await W(600);
  await q.goto(BASE+'osprey/?start=1');await W(900);await q.click('#teeGo').catch(()=>{});await W(400);
  await q.goto(BASE+'pocasset/');await W(1200);
  const keys=await ALL(q);
  const byCourse=COURSES.map(([cid,pre])=>{const H=JSON.parse(keys[pre+'history']||'[]'),R=JSON.parse(keys[pre+'round']||'null');return [cid,H.concat(R?[R]:[]).filter(r=>r.golfer===jo).map(r=>r.course+':'+r.holes.length)]});
  ok('13 after Pocasset → Talon → Osprey → Pocasset, each round is stored under its own course with the right hole count',
    JSON.stringify(byCourse)===JSON.stringify([['osprey',['osprey:18']],['talon',['talon:9']],['pocasset',['pocasset:18']]]),byCourse);
  await q.goto(BASE+'#history');await W(400);const hist=await q.locator('.rnd').allInnerTexts();
  ok('14 Round History names the right course for every round (Talon completed par 37, Osprey and Pocasset in progress)',hist.length===3&&hist.some(t=>/Falmouth Talon[\s\S]*completed/i.test(t))&&hist.filter(t=>/in progress/i.test(t)).length===2,hist);
  await c2.close();

  // ---------- 6. opened inside another app / Home Screen / storage blocked
  [c2,q]=await mk({ctx:{storageState:st1}});await q.goto(BASE);await W(300);const code=await q.evaluate(()=>AIC_GOLFERS.exportLink()),nine0=await q.evaluate(()=>AIC_GOLFERS.get().clubs.find(c=>c.name==='9-Iron').full);await c2.close();
  let [c3,r]=await mk({ctx:{userAgent:devices['iPhone 13'].userAgent+' GSA/300.0'}});   // in-app browser: its own empty storage
  await r.goto(BASE);await W(400);h=await r.textContent('#app');
  ok('15 in-app browser (separate storage): explains why the caddie is missing, offers Open in Safari / caddie code',/Each browser keeps its own copy/.test(h)&&/Open in Safari/.test(h)&&/caddie code/.test(h),h.slice(0,400));
  ok('15b detectable in-app browser (Google app): warning at the top to open in Safari before setting up',await r.isVisible('#inApp'));
  await r.goto('about:blank');await r.goto(code);await W(600);await r.goto(BASE);await W(400);
  const imp={home:(await r.textContent('#app')).slice(0,120),nine:await r.evaluate(()=>{const g=AIC_GOLFERS.get();return g&&g.clubs.find(c=>c.name==='9-Iron').full})};
  ok('16 caddie code link brings the same golfer into the other browser (same clubs and distances)',/Welcome back, Jo!/.test(imp.home)&&imp.nine===nine0,{imp,nine0});
  await c3.close();
  [c3,r]=await mk({init:()=>{Object.defineProperty(navigator,'standalone',{get:()=>true})}});
  await r.goto(BASE);await W(400);h=await r.textContent('#app');
  ok('17 Home Screen app (own storage, first open): first-visit screen with caddie code option',/Personalize My Caddie/.test(h)&&/caddie code/.test(h));
  await r.goto(BASE+'welcome.html#import');await W(300);await r.fill('#code',code);await r.click('#doImport');await W(900);
  await r.goto(BASE);await W(300);ok('18 Home Screen app: pasting the caddie code restores the golfer',/Welcome back, Jo!/.test(await r.textContent('#app')));
  await c3.close();
  [c3,r]=await mk({init:()=>{const s=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('blocked','QuotaExceededError')}}});
  await r.goto(BASE);await W(400);
  ok('19 storage blocked (Private Browsing / strict settings): says so, still lets the golfer explore',await r.isVisible('#noStore')&&await r.isVisible('#guest'));
  await r.click('#guest').catch(()=>{});await W(300);await r.goto(BASE+'talon/?explore=1');await W(900);
  ok('20 storage blocked: exploring a course still works',await r.evaluate(()=>!!window.__play&&document.getElementById('img')!=null));
  await c3.close();

  // ---------- 7. feedback and analytics
  [c2,q]=await mk({ctx:{storageState:st1},init:()=>{window.__shared=[];navigator.share=d=>{window.__shared.push(d);return Promise.resolve()}}});
  const before=reqs.length;
  await q.goto(BASE+'talon/?explore=1');await W(900);await q.evaluate(()=>__play.goHole(4,true));await W(300);
  await q.click('#holesBtn');await W(200);await q.click('#holesMenu >> text=Send feedback');await W(700);
  ok('21 Send feedback from a course opens the feedback screen',await q.isVisible('#fb'));
  await q.fill('#fb','The green on 4 looked odd');await q.click('#fbSend');await W(400);
  const sh=await q.evaluate(()=>window.__shared);const txt=sh[0]&&sh[0].text||'';
  ok('22 feedback is shared through Messages/Mail with app version, course and hole (no server, no cost)',/green on 4/.test(txt)&&/\d+\.\d+\.\d+/.test(txt)&&/Talon/.test(txt)&&/[Hh]ole 4/.test(txt),txt);
  const ext=reqs.slice(before).filter(u=>!u.startsWith(ROOTP));
  ok('23 sending feedback makes no request to any server',ext.length===0,ext);
  const an=await q.evaluate(()=>{const A=window.AICaddieAnalytics;window.goatcounter={count:()=>{}};const s=A.state;A.state='on';
    const r={personal:['Jo','Jo-9-Iron-135','hole 4 145 yd','pick-start-boston'].map(x=>A.event(x)),catalogue:A.event('feedback-sent'),state:s,excl:typeof A.setExcluded};A.state=s;return r});
  ok('24 analytics: only fixed catalogue names can be sent (name, club distance, yardage, unknown course refused); off on non-GitHub hosts; owner opt-out present',
    an.personal.every(x=>x===false)&&an.catalogue===true&&an.state==='off'&&an.excl==='function'&&!reqs.some(u=>/goatcounter|zgo/.test(u)),an);
  await c2.close();

  // ---------- 8. existing data preserved (v6.2-era phone)
  const S0=seed();
  [c3,r]=await mk();
  await r.addInitScript(`(${(s=>{if(!localStorage.getItem('aic_golfers_v1'))for(const k in s)localStorage.setItem(k,s[k])}).toString()})(${JSON.stringify(S0)})`);
  for(const u of ['', '#history','#stats','#pick/start','#pick/explore','welcome.html#profile','welcome.html#feedback','osprey/?explore=1','talon/?explore=1','pocasset/?explore=1','osprey/'])
    {await r.goto(BASE+u);await W(u.includes('/')?1000:350)}
  const A=await ALL(r);
  const changed=Object.keys(S0).filter(k=>A[k]!==S0[k]);
  ok('25 existing golfer, rounds, history, unlinked round, earlier Falmouth profile, production keys: byte-identical after visiting every screen',changed.length===0,changed);
  await r.goto(BASE+'#history');await W(400);const hk=await r.textContent('#app');
  ok('26 existing rounds still listed for Kim (Osprey completed, Osprey in progress, Talon) and the unlinked round offered to claim',(await r.locator('.rnd').count())===4&&/Kim's rounds[\s\S]*Osprey[\s\S]*in progress[\s\S]*Osprey[\s\S]*completed[\s\S]*Talon[\s\S]*completed/.test(hk)&&/not linked to a golfer \(1\)/.test(hk),hk.slice(0,500));
  await c3.close();

  // a pilot.4-era golfer (before the v6.2 one-time repair): the only change on first open is the documented migration flag;
  // clubs, distances, preferences, name and every round stay as they were (no other profile on this phone to repair from)
  { const S1=seed(),g1=JSON.parse(S1.aic_golfers_v1);delete g1.golfers.g_kim.migrations;S1.aic_golfers_v1=JSON.stringify(g1);delete S1.aic_profile_v1;
    const [cm,m]=await mk();await m.addInitScript(`(${(s=>{if(!localStorage.getItem('aic_golfers_v1'))for(const k in s)localStorage.setItem(k,s[k])}).toString()})(${JSON.stringify(S1)})`);
    await m.goto(BASE);await W(400);await m.goto(BASE+'pocasset/?explore=1');await W(1000);const A1=await ALL(m);
    const g2=JSON.parse(A1.aic_golfers_v1).golfers.g_kim,o=g1.golfers.g_kim,diff=Object.keys(Object.assign({},o,g2)).filter(k=>JSON.stringify(o[k])!==JSON.stringify(g2[k]));
    ok('25b profile migration of a pilot.4-era golfer: only the v6.2 migration flag is added; clubs, distances, preferences and rounds unchanged',
      JSON.stringify(diff)==='["migrations"]'&&JSON.stringify(g2.migrations)==='["v6.2-repair"]'&&Object.keys(S1).filter(k=>k!=='aic_golfers_v1'&&A1[k]!==S1[k]).length===0,{diff,g2:g2.migrations});
    await cm.close()}
  // #36 (21 Dec 2026, owner iPhone, Safari): onboarding restarted from the first question after club selection and
  // customisation. Cause: any reload or back-forward restore of welcome.html#setup ran route() -> st=fresh(). Phone already
  // has a golfer and rounds (must stay byte-identical).
  { const S2=seed();const [co,o]=await mk();await o.addInitScript(`(${(s=>{if(!localStorage.getItem('aic_golfers_v1'))for(const k in s)localStorage.setItem(k,s[k])}).toString()})(${JSON.stringify(S2)})`);
    await o.goto(BASE+'welcome.html#setup');await W(400);await o.fill('#name','Lee');await o.click('#meNext');
    for(const c of ['Driver','7-Iron','9-Iron','PW'])await o.click('#bag .chip[data-c="'+c+'"]');
    await o.fill('#cName','Chipper');await o.click('#cAdd');await W(100);
    const vis=async()=>o.evaluate(()=>[...document.querySelectorAll('section')].filter(s=>!s.hidden).map(s=>s.id).join());
    await o.reload();await W(500);
    ok('28 #36 reload on the bag screen (iOS tab reload) keeps the screen, the chosen clubs and the custom club',await vis()==='s-bag'&&await o.evaluate(()=>__welcome.st().bag.join())==='Driver,7-Iron,9-Iron,PW,Chipper',[await vis(),await o.evaluate(()=>__welcome.st().bag)]);
    await o.click('#bagNext');await W(200);await o.click('#dist button[data-c="Driver"][data-d="5"]');
    const drv=await o.evaluate(()=>__welcome.st().dist.Driver);
    await o.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await W(200);
    ok('29 #36 back-forward cache restore on the distances screen keeps it (no restart)',await vis()==='s-dist'&&await o.evaluate(()=>__welcome.st().dist.Driver)===drv,await vis());
    await o.goto(BASE);await W(300);await o.goBack();await W(600);
    ok('30 #36 leaving to home and coming back with Back continues on the distances screen with the same answers',await vis()==='s-dist'&&await o.evaluate(()=>__welcome.st().bag.length)===5&&await o.evaluate(()=>__welcome.st().dist.Driver)===drv,await vis());
    await o.click('#distNext');await W(200);await o.click('#strat .opt[data-v="balanced"]');await o.click('#prefNext');await W(400);
    const A2=await ALL(o),gs=JSON.parse(A2.aic_golfers_v1).golfers,lee=Object.values(gs).find(g=>g.golfer==='Lee');
    ok('31 #36 onboarding completes after the interruptions: Lee saved with Chipper; Kim\'s profile and every round byte-identical',
      !!lee&&lee.clubs.some(c=>c.name==='Chipper')&&JSON.stringify(gs.g_kim)===JSON.stringify(JSON.parse(S2.aic_golfers_v1).golfers.g_kim)&&Object.keys(S2).filter(k=>k!=='aic_golfers_v1'&&A2[k]!==S2[k]).length===0,lee&&lee.clubs.map(c=>c.name));
    await o.goto(BASE);await W(300);await o.goto(BASE+'welcome.html#setup');await W(400);
    {const v32=[await vis(),await o.evaluate(()=>__welcome.st().bag.length)];ok('32 #36 "Personalize My Caddie" after finishing starts a new, empty setup (no stale draft)',v32[0]==='s-me'&&v32[1]===0,v32)}
    await co.close()}
  // 6.3.0-rc.4 (owner 21 Dec): consumer course choice, offline in the menu, one-time accuracy sentence, course information
  { const S3=seed();const [cr,r4]=await mk();await r4.addInitScript(`(${(s=>{if(!localStorage.getItem('aic_golfers_v1'))for(const k in s)localStorage.setItem(k,s[k])}).toString()})(${JSON.stringify(S3)})`);
    const NOTE='Course maps and yardages are approximate and may not reflect recent course changes.';
    await r4.goto(BASE);await W(400);const h1=await r4.textContent('#app');await r4.reload();await W(400);const h2=await r4.textContent('#app');
    ok('33 accuracy sentence shown once on home to a golfer who has not seen it, then never again',h1.includes(NOTE)&&!h2.includes(NOTE));
    ok('34 home has no offline downloads, sizes or storage messages',!/Offline play|MB|Not downloaded|Checking offline/.test(h2)&&(await r4.locator('[data-off]').count())===0,h2.slice(0,400));
    await r4.click('text=Start a Round');await W(300);const pk=await r4.textContent('#app'),cards=await r4.locator('[data-c]').allInnerTexts();
    ok('35 course choice: "Choose your course." and three cards with name and holes only (no beta, warnings, provisional, downloads)',/Choose your course\./.test(pk)&&cards.length===3&&/Pocasset Golf Club[\s\S]*18 holes/.test(cards[0])&&/Falmouth Osprey[\s\S]*18 holes/.test(cards[1])&&/Falmouth Talon[\s\S]*9 holes/.test(cards[2])   /* Pocasset featured first (pilot 23 Dec 2026) */&&!/beta|⚠|provisional|unverified|not mapped|MB|offline/i.test(pk),[pk.slice(0,300)]);
    await r4.goto(BASE);await W(300);await r4.click('[data-menu]');await W(200);await r4.click('text=Offline courses');await W(500);const off=await r4.textContent('#app');
    ok('36 Menu › Offline courses: owner wording, each course with size and status',/Playing somewhere with limited cell service\?/.test(off)&&(await r4.locator('[data-off]').count())===3,off.slice(0,300));
    await r4.goto(BASE);await W(300);await r4.click('[data-menu]');await W(200);await r4.click('text=Course information');await W(300);const inf=await r4.textContent('#app');
    ok('37 Menu › Course information: the accuracy sentence, per-course limitations (e.g. Talon hole 8 tee) and attribution',inf.includes(NOTE)&&/Hole 8/.test(inf)&&/OpenStreetMap/.test(inf),inf.slice(0,300));
    await cr.close();
    const [cn2,n2]=await mk();await n2.goto(BASE+'welcome.html#setup');await W(300);await n2.fill('#name','Ann');await n2.click('#meNext');for(const c of ['Driver','7-Iron','PW'])await n2.click('#bag .chip[data-c="'+c+'"]');
    await n2.click('#bagNext');await n2.click('#distNext');await n2.click('#strat .opt[data-v="balanced"]');await n2.click('#prefNext');await W(300);
    const dn=await n2.textContent('#s-done');await n2.goto(BASE);await W(400);
    ok('38 new golfer sees the sentence once at the end of setup, not again on home',dn.includes(NOTE)&&!(await n2.textContent('#app')).includes(NOTE));
    await cn2.close()}
  ok('27 no page errors',errs.length===0,errs.slice(0,5));
  console.log(`\n${n-fails}/${n} passed`);await b.close();srv.close();process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(2)});
