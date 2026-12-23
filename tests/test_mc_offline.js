// Offline readiness states and offline play (service worker). MC_DIR=<build> node tests/test_mc_offline.js
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const CP=process.env.CACHE_PREFIX||'aic-mc-',DIR=path.resolve(process.env.MC_DIR||'/tmp/mc2/ai-caddie'),PORT=8894,BASE='http://localhost:'+PORT+'/pocasset-caddie-v3/ai-caddie/';
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).slice('/pocasset-caddie-v3/ai-caddie'.length);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d).slice(0,500)))};const W=ms=>new Promise(r=>setTimeout(r,ms));
const G={schema:'ai-caddie-platform/golfer-profile@1',id:'g1',golfer:'Pat',answers:2,updated:'2026-12-13T10:00:00Z',strategy:'balanced',tendencies:{miss:['notsure']},clubs:[['Driver',230],['5-Wood',200],['6-Iron',160],['8-Iron',140],['PW',110],['56° Wedge',80]].map(([name,full])=>({name,full}))};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const st=id=>p.textContent('[data-off="'+id+'"] [data-st]');
  await p.goto(BASE+'#offline');await p.evaluate(g=>{   // 6.3.0-rc.4: downloads live in Menu › Offline courses (owner 21 Dec)
localStorage.setItem('aic_golfers_v1',JSON.stringify({schema:'ai-caddie-platform/golfer-store@1',active:g.id,golfers:{[g.id]:g}}))},G);
  await p.evaluate(()=>navigator.serviceWorker.register('sw.js'));await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await W(1200);
  const s0=await p.locator('[data-off]').allInnerTexts();
  ok('1 Offline courses lists every course as "Not downloaded" with a size before downloading',s0.length===3&&s0.every(x=>/Not downloaded[\s\S]*Download for offline play · \d+ MB/.test(x)),s0);
  await p.evaluate(async(CP)=>{const c=await caches.open(CP+'osprey-000000000000');await c.put('osprey/index.html',new Response('old'))},CP);await p.reload();await W(1200);
  ok('2 an older offline copy shows "Update available (the older offline copy still works)"',/Update available/.test(await st('osprey')),await st('osprey'));
  await ctx.route(/pocasset\/img\/hole0[1-3]_tee\.jpg/,r=>r.abort());
  await p.click('[data-off="pocasset"] [data-dl]');await W(300);const mid=await st('pocasset');
  await p.waitForFunction(()=>!/Downloading/.test(document.querySelector('[data-off="pocasset"] [data-st]').textContent),null,{timeout:180000});
  ok('3 Downloading… shows progress; a failed file gives "Download failed … Check Wi-Fi" and never "Ready"',/Downloading/.test(mid)&&/Download failed/.test(await st('pocasset'))&&!/Ready/.test(await st('pocasset')),[mid,await st('pocasset')]);
  await ctx.unroute(/pocasset\/img\/hole0[1-3]_tee\.jpg/);await p.reload();await W(1500);
  ok('4 after reload a partly downloaded course says "Download incomplete" with Finish download',/Download incomplete/.test(await st('pocasset'))&&/Finish download/.test(await p.textContent('[data-off="pocasset"] [data-dl]')),await st('pocasset'));
  for(const id of ['talon','osprey']){await p.click('[data-off="'+id+'"] [data-dl]');await p.waitForFunction(i=>/Ready|failed/.test(document.querySelector('[data-off="'+i+'"] [data-st]').textContent),id,{timeout:180000})}
  ok('5 Talon and Osprey: "✓ Ready for offline play" only after every file is cached',/Ready for offline play/.test(await st('talon'))&&/Ready for offline play/.test(await st('osprey')));
  ok('6 the older Osprey copy is removed once the update is complete',!(await p.evaluate(()=>caches.keys())).includes(CP+'osprey-000000000000'));
  await ctx.setOffline(true);
  await p.goto(BASE+'#pick/start');await W(800);await p.click('[data-c="talon"]');await W(1800);await p.click('#teeGo');await W(500);
  await p.evaluate(()=>{(()=>{const P=__play;if(P.enterSim)P.enterSim();else if(P.S.mode!=='sim'){P.S.mode='sim';P.render()}})()});   // rc.5: one course page
  await W(300);if(await p.locator('#presets button',{hasText:/tee/i}).first().isVisible())await p.locator('#presets button',{hasText:/tee/i}).first().click();await W(500);   // rc.5: simulation already starts on the tee
  const adv=await p.evaluate(()=>({cfg:ADVISOR_CONFIG.clubs.length,adv:!!(__play.S.adv&&__play.S.adv.attack),yC:document.getElementById('yC').textContent}));
  ok('7 offline: Talon round started, golfer profile loaded, distances and Shot Advisor work',adv.cfg===6&&adv.adv&&/\d/.test(adv.yC),adv);
  await p.evaluate(()=>{(()=>{const P=__play;if(P.exitSim)P.exitSim();else{P.S.mode='off';P.S.me=null;P.render()}})();__play.setTab('score')});await W(300);await p.click('#sPlus');await p.click('#sPlus');   // rc.5: score saved on each tap; the first tap enters par
  await W(200);
  const gs=[];for(const h of [2,5,8]){await p.evaluate(n=>{__play.goHole(n,true);__play.setTab('green')},h);await W(900);gs.push(await p.evaluate(()=>{const i=document.querySelector('#greenHost img');return !!(i&&i.complete&&i.naturalWidth>0)}))}
  ok('8 offline: green heat maps load',gs.every(Boolean),gs);
  await p.goto(BASE);await W(800);const home=await p.textContent('#app');
  ok('9 offline: home shows the golfer and Resume Round · Falmouth Talon',/Welcome back, Pat!/.test(home)&&/Resume Round · Falmouth Talon/.test(home),home.slice(0,200));
  await p.click('text=Round History');await W(400);ok('10 offline: Round History lists the Talon round in progress',/Falmouth Talon[\s\S]*in progress/i.test(await p.textContent('#app')));
  await p.goto(BASE);await W(500);await p.click('[data-resume="talon"]');await W(1800);
  ok('11 offline: resume reopens the round with the saved score',await p.evaluate(()=>{const R=__play.R();return !!R&&R.holes[0].strokes===6}));
  await ctx.setOffline(false);console.log((n-fails)+'/'+n+' passed');await b.close();srv.close();process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
