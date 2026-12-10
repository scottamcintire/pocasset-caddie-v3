// v5.12.1 regression tests: GoatCounter visitor analytics (owner request, 9 Dec 2026).
// The page is served as https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test-v5.12/ through Playwright routing
// (files from prototype/play/), GoatCounter's count.v5.js from tests/fixtures/goatcounter (unmodified, SRI checked by the
// browser) and the count endpoint is intercepted: nothing reaches GoatCounter. Playwright sets navigator.webdriver, which
// the integration treats as automation; the "real visitor" contexts override it to false on purpose.
// node tests/test_v5121.js   (Playwright, iPhone 13)
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=process.env.PLAY_DIR?path.resolve(process.env.PLAY_DIR):path.join(ROOT,'prototype','play'),PORT=8877;
const FIX=fs.readFileSync(path.join(__dirname,'fixtures','goatcounter','count.v5.js'));
const SCOPE=process.env.TEST_SCOPE||'/pocasset-caddie-v3/play-advisor-test-v5.12/',BASE='https://scottamcintire.github.io'+SCOPE;   // PLAY_DIR/TEST_SCOPE: run against another folder
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const file=u=>{let f=path.join(PLAY,decodeURIComponent(u.split('?')[0].split('#')[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return fs.existsSync(f)?f:null};
const srv=http.createServer((q,res)=>{const f=file(q.url);if(!f){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,600)))};
const num=t=>/^\d+$/.test(String(t).trim());
const snap=pg=>pg.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});
const settle=async pg=>{await pg.waitForFunction(()=>{const P=window.__play;if(!P)return false;const k=P.R()?P.R().hole:1;return P.HD[k]&&P.S.me&&document.getElementById('yC').textContent.trim()!==''},null,{timeout:8000}).catch(()=>{});await pg.waitForTimeout(400)};
const appState=pg=>pg.evaluate(()=>{const P=__play,S=P.S,g=id=>document.getElementById(id);return {hole:P.R()?P.R().hole:null,mode:S.mode,gps:g('srcTag').textContent,F:g('yF').textContent,C:g('yC').textContent,B:g('yB').textContent,adv:!g('adv').hidden&&!!S.adv,img:g('img').getAttribute('src'),ga:window.AICaddieAnalytics&&{state:AICaddieAnalytics.state,reason:AICaddieAnalytics.reason}}});
const appOK=s=>s.mode==='sim'&&s.gps==='GPS OFF'&&num(s.F)&&num(s.C)&&num(s.B)&&s.adv&&!!s.img;
// opts: account (string injected into the page config; empty/null = no account), webdriver (bool), gc: 'ok' | 'abort' | 'tamper'
async function open(b,opts){
  const ctx=await b.newContext({...devices['iPhone 13']});const hits=[],scriptReq=[],errs=[];
  if(opts.webdriver===false)await ctx.addInitScript(()=>Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false}));
  await ctx.route('https://scottamcintire.github.io/**',r=>{const u=new URL(r.request().url());const f=file(u.pathname.replace(SCOPE,'/'));
    if(!f)return r.fulfill({status:404,body:''});let body=fs.readFileSync(f);
    if(path.basename(f)==='index.html')body=Buffer.from(body.toString().replace(/account:'[a-z0-9-]*'/,"account:'"+(opts.account||'')+"'"));
    r.fulfill({status:200,headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'},body})});
  await ctx.route('https://gc.zgo.at/**',r=>{scriptReq.push(r.request().url());if(opts.gc==='abort')return r.abort('blockedbyclient');
    r.fulfill({status:200,headers:{'content-type':'text/javascript','access-control-allow-origin':'*'},body:opts.gc==='tamper'?Buffer.concat([FIX,Buffer.from('\n//x')]):FIX})});
  await ctx.route(/goatcounter\.com\//,r=>{hits.push(r.request().url());r.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'image/gif'},body:''})});
  const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
  return {ctx,pg,hits,scriptReq,errs};
}
const q=u=>Object.fromEntries(new URL(u).searchParams);
const views=h=>h.map(q).filter(x=>x.e!=='true'),events=h=>h.map(q).filter(x=>x.e==='true');
const startRound=async pg=>{if(await pg.evaluate(()=>document.getElementById('teeModal').classList.contains('open')))await pg.click('#teeGo');await settle(pg)};
(async()=>{const b=await chromium.launch();
 // ---- 1 as published until the owner supplies the account: analytics off, nothing loaded
 let T=await open(b,{account:null,webdriver:false,gc:'ok'});
 await T.pg.goto(BASE);await startRound(T.pg);let s=await appState(T.pg);
 ok('0 shipped page is configured for the owner\'s GoatCounter account ai-caddie',/AICADDIE_ANALYTICS=\{account:'ai-caddie',course:'pocasset'/.test(fs.readFileSync(path.join(PLAY,'index.html'),'utf8')),null);
 ok('1 no account configured: GoatCounter script never requested, no hits, app starts normally',T.scriptReq.length===0&&T.hits.length===0&&s.ga.state==='off'&&/no account/.test(s.ga.reason)&&appOK(s),{s,r:T.scriptReq,h:T.hits});
 ok('1b version label (current build v5.16.0) and privacy disclosure in Course information',await T.pg.evaluate(()=>/V3 test v5\.16\.0 · play the round/.test(document.querySelector('.brand small').textContent)&&/GoatCounter/.test(document.getElementById('privacy').textContent)&&/never sends GPS positions, scores, profiles, names, emails or device identifiers/.test(document.getElementById('privacy').textContent)&&!!document.getElementById('gcSkip')),null);
 await T.ctx.close();
 // ---- 2 real visitor on the published host
 T=await open(b,{account:'testacct',webdriver:false,gc:'ok'});
 await T.pg.goto(BASE);await startRound(T.pg);
 await T.pg.evaluate(()=>{const P=__play;P.pins.set(3,10,4,'R',20);document.getElementById('tScore').click();document.getElementById('sPlus').click();document.getElementById('tFly').click()});
 await T.pg.waitForTimeout(300);s=await appState(T.pg);
 ok('2a script loaded with SRI (count.v5.js), analytics on, app state normal',T.scriptReq.length===1&&/count\.v5\.js$/.test(T.scriptReq[0])&&s.ga.state==='on'&&appOK(s),{s,r:T.scriptReq});
 let v=views(T.hits);
 ok('2b exactly one page view per open, sent to https://testacct.goatcounter.com/count with the course path and title',v.length===1&&T.hits.every(u=>u.startsWith('https://testacct.goatcounter.com/count?'))&&v[0].p===SCOPE&&/Pocasset/.test(v[0].t),T.hits);
 ok('2c only GoatCounter\'s standard fields are sent (path, title, referrer, screen width, bot flag, query, nonce): no GPS, scores, profile or identifiers',T.hits.map(q).every(x=>Object.keys(x).every(k=>['p','t','r','s','b','q','e','rnd'].includes(k)))&&!T.hits.some(u=>/lat|lon|score|strokes|tee=|name|mail|uid|\d{2}\.\d{4}/i.test(decodeURIComponent(new URL(u).search))),T.hits);
 const before=T.hits.length;
 await T.pg.click('#next');await settle(T.pg);await T.pg.click('#next');await settle(T.pg);await T.pg.click('#prev');await settle(T.pg);
 await T.pg.click('#tScore');await T.pg.click('#scTable tr[data-n="9"]');await settle(T.pg);
 await T.pg.click('#tScore');await T.pg.click('#scTable tr[data-n="9"]');await settle(T.pg);   // same hole again: not a change
 let ev=events(T.hits.slice(before));
 ok('2d one event per manual hole change (Next, Next, Prev, hole selector), hole number only; re-selecting the current hole is not counted',JSON.stringify(ev.map(x=>x.p))==='["pocasset-hole-02","pocasset-hole-03","pocasset-hole-02","pocasset-hole-09"]'&&ev.every(x=>/^Pocasset hole \d+$/.test(x.t)),ev);
 const mid=T.hits.length;
 await T.pg.evaluate(async()=>{const P=__play;const a=P.course.alongFromGreen(9,150),c=P.course.alongFromGreen(9,120);P.fix(a[0],a[1],4);await new Promise(r=>setTimeout(r,150));P.fix(c[0],c[1],4);
   const S=P.S;S.view='approach';S.viewManual=true;P.render();S.mid=true;P.render();P.render();P.setTab('green');P.setTab('fly')});
 await T.pg.click('#img').catch(()=>{});await T.pg.waitForTimeout(400);
 ok('2e GPS updates, view and zoom changes, tab switches, taps and redraws send nothing',T.hits.length===mid,T.hits.slice(mid));
 const kept=await snap(T.pg);
 await T.pg.reload();await settle(T.pg);s=await appState(T.pg);
 ok('2f reload = one new page view, no hole event',views(T.hits).length===2&&events(T.hits).length===4,T.hits.map(q));
 const after=await snap(T.pg),chg=Object.keys(Object.assign({},kept,after)).filter(k=>!/:(round|prefs|gps)$/.test(k)&&kept[k]!==after[k]);
 ok('2g saved data intact across reload with analytics on (pins, history, other keys byte-identical; round keeps hole 9 and scores; analytics adds no storage key)',chg.length===0&&JSON.parse(after[Object.keys(after).find(k=>/:round$/.test(k))]).hole===9&&/"strokes":[1-9]/.test(after[Object.keys(after).find(k=>/:round$/.test(k))])&&!Object.keys(after).some(k=>/goat|skipgc|gc_/i.test(k)),{chg});
 ok('2h no page errors',T.errs.length===0,T.errs);
 // ---- 3 owner exclusion (persistent, per storage context)
 await T.pg.goto(BASE+'#gc-exclude');await settle(T.pg);const h3=T.hits.length;
 let ex=await T.pg.evaluate(()=>({flag:localStorage.getItem('skipgc'),hash:location.hash,box:document.getElementById('gcSkip').checked,toast:document.getElementById('toast').textContent,ga:AICaddieAnalytics.state}));
 ok('3a #gc-exclude: GoatCounter flag skipgc=t set, hash removed, switch shows checked, confirmation shown, nothing counted',ex.flag==='t'&&ex.hash===''&&ex.box&&/no longer counted/.test(ex.toast)&&ex.ga==='off'&&views(T.hits).length===2,ex);
 await T.pg.reload();await settle(T.pg);await T.pg.click('#next');await settle(T.pg);
 ok('3b excluded device: reload and hole changes send nothing; script not even loaded',T.hits.length===h3,T.hits.slice(h3));
 await T.pg.goto(BASE+'#toggle-goatcounter');await settle(T.pg);
 ex=await T.pg.evaluate(()=>({flag:localStorage.getItem('skipgc'),hash:location.hash,ga:AICaddieAnalytics.state}));
 ok('3c GoatCounter\'s standard #toggle-goatcounter toggles back on (no popup), counts this open once',ex.flag===null&&ex.hash===''&&ex.ga==='on'&&T.hits.length===h3+1,{ex,h:T.hits.slice(h3)});
 await T.pg.click('#infoBox summary');await T.pg.check('#gcSkip');await T.pg.waitForTimeout(100);const h4=T.hits.length;
 await T.pg.click('#next');await settle(T.pg);await T.pg.reload();await settle(T.pg);
 ex=await T.pg.evaluate(()=>({flag:localStorage.getItem('skipgc'),box:document.getElementById('gcSkip').checked}));
 ok('3d in-app switch "Don\'t count visits from this device" (for the Home Screen app): sets the same flag, persists across reload, stops counting at once',ex.flag==='t'&&ex.box&&T.hits.length===h4,{ex,h:T.hits.slice(h4)});
 await T.pg.click('#infoBox summary');await T.pg.uncheck('#gcSkip');await T.pg.waitForTimeout(400);
 ex=await T.pg.evaluate(()=>({flag:localStorage.getItem('skipgc'),ga:AICaddieAnalytics.state}));
 ok('3e unticking the switch re-enables counting on this device',ex.flag===null&&ex.ga==='on',ex);
 ok('3f no page errors',T.errs.length===0,T.errs);
 const p2=await T.ctx.newPage();const h5=T.hits.length;await p2.goto(BASE+'#gc-exclude');await settle(p2);
 ex=await p2.evaluate(()=>({flag:localStorage.getItem('skipgc'),hash:location.hash,toast:document.getElementById('toast').textContent}));
 ok('3g fresh open with #gc-exclude (link or bookmark): excluded before anything is sent; confirmation shown',ex.flag==='t'&&ex.hash===''&&/no longer counted/.test(ex.toast)&&T.hits.length===h5,{ex,h:T.hits.slice(h5)});
 await p2.close();
 await T.ctx.close();
 // ---- 4 automation and development hosts are never counted
 T=await open(b,{account:'testacct',gc:'ok'});await T.pg.goto(BASE);await startRound(T.pg);await T.pg.click('#next');await settle(T.pg);s=await appState(T.pg);
 ok('4a automated browser (navigator.webdriver): script not loaded, nothing counted, app normal',T.scriptReq.length===0&&T.hits.length===0&&s.ga.reason==='automated browser'&&s.hole===2,{s,r:T.scriptReq});
 await T.ctx.close();
 T=await open(b,{account:'testacct',webdriver:false,gc:'ok'});
 await T.pg.route('http://localhost:'+PORT+'/index.html',async r=>{const body=fs.readFileSync(path.join(PLAY,'index.html'),'utf8').replace(/account:'[a-z0-9-]*'/,"account:'testacct'");r.fulfill({status:200,headers:{'content-type':'text/html'},body})});
 await T.pg.goto('http://localhost:'+PORT+'/index.html');await startRound(T.pg);s=await appState(T.pg);
 ok('4b localhost / development host: not counted',T.scriptReq.length===0&&T.hits.length===0&&s.ga.state==='off'&&appOK(s),s);
 await T.ctx.close();
 // ---- 5 failure modes: blocked script, tampered script, endpoint unreachable, offline
 for(const mode of ['abort','tamper']){
  T=await open(b,{account:'testacct',webdriver:false,gc:mode});await T.pg.goto(BASE);await startRound(T.pg);
  await T.pg.click('#next');await settle(T.pg);await T.pg.click('#prev');await settle(T.pg);s=await appState(T.pg);
  ok('5 '+(mode==='abort'?'script blocked (content blocker)':'script altered (SRI mismatch, not executed)')+': analytics off, no hits, no page errors; GPS-off start, simulation, yardages, advisor and hole navigation normal',s.ga.state==='off'&&T.hits.length===0&&T.errs.length===0&&appOK(s)&&s.hole===1,{s,e:T.errs});
  await T.ctx.close()}
 T=await open(b,{account:'testacct',webdriver:false,gc:'ok'});await T.ctx.unroute(/goatcounter\.com\//);await T.ctx.route(/goatcounter\.com\//,r=>{T.hits.push(r.request().url());r.abort('failed')});
 await T.pg.goto(BASE);await startRound(T.pg);await T.pg.click('#next');await settle(T.pg);s=await appState(T.pg);
 ok('5c count endpoint unreachable: app unaffected, no page errors',appOK(s)&&s.hole===2&&T.errs.length===0,{s,e:T.errs});
 await T.ctx.close();
 T=await open(b,{account:'testacct',webdriver:false,gc:'ok'});await T.ctx.addInitScript(()=>Object.defineProperty(Navigator.prototype,'onLine',{get:()=>false}));
 await T.pg.goto(BASE);await startRound(T.pg);await T.pg.click('#next');await settle(T.pg);s=await appState(T.pg);
 ok('5d offline at start: script not requested, app normal',T.scriptReq.length===0&&s.ga.reason==='offline'&&appOK(s)&&s.hole===2&&T.errs.length===0,s);
 await T.ctx.close();
 // ---- 6 analytics script missing entirely (e.g. a blocker matching analytics.js): app and owner switch still work
 T=await open(b,{account:'testacct',webdriver:false,gc:'ok'});await T.ctx.route('**/analytics.js',r=>r.abort('blockedbyclient'));
 await T.pg.goto(BASE);await startRound(T.pg);await T.pg.click('#next');await settle(T.pg);s=await appState(T.pg);
 await T.pg.click('#infoBox summary');await T.pg.check('#gcSkip');const fl=await T.pg.evaluate(()=>localStorage.getItem('skipgc'));
 ok('6 analytics.js blocked: no analytics object, app normal, hole navigation works, owner switch still sets the flag',!s.ga&&appOK(s)&&s.hole===2&&fl==='t'&&T.errs.length===0,{s,fl,e:T.errs});
 await T.ctx.close();
 await b.close();srv.close();console.log(fails?`FAILED ${fails}/${n}`:`ALL PASS ${n}/${n}`);process.exit(fails?1:0)})();
