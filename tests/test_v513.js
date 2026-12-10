// v5.13.0 regression tests: Green tab Slope | Elevation toggle (owner request, 9 Dec 2026; BL-096 experimental slope maps)
// and the folder-scoped offline service worker. The page is served as
// https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test-v5.13/ through Playwright routing (files from
// prototype/play/, or PLAY_DIR=<published folder>); GoatCounter's count.v5.js from tests/fixtures/goatcounter, endpoint intercepted.
// node tests/test_v513.js   (Playwright, iPhone 13)
const {chromium,devices}=require('playwright'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=process.env.PLAY_DIR?path.resolve(process.env.PLAY_DIR):path.join(ROOT,'prototype','play');
const FIX=fs.readFileSync(path.join(__dirname,'fixtures','goatcounter','count.v5.js'));
// v5.14.0: TEST_VER=5.14.0 runs the same checks for a later folder (default 5.13.0, unchanged)
const VER=process.env.TEST_VER||'5.13.0',VS=VER.split('.').slice(0,2).join('.'),VT=VER.replace(/\./g,''),VRE=VER.replace(/\./g,'\\.');
// production folder: TEST_SCOPE=/pocasset-caddie-v3/play-advisor-test/ TEST_CACHE=prod-v5160
const CT=process.env.TEST_CACHE||('v'+VT);
const SCOPE=process.env.TEST_SCOPE||('/pocasset-caddie-v3/play-advisor-test-v'+VS+'/'),BASE='https://scottamcintire.github.io'+SCOPE;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const file=u=>{let f=path.join(PLAY,decodeURIComponent(u.split('?')[0].split('#')[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return fs.existsSync(f)?f:null};
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,700)))};
const LOW=[2,4,6,10,15];
const snap=pg=>pg.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});
const settle=async pg=>{await pg.waitForFunction(()=>{const P=window.__play;if(!P)return false;const k=P.R()?P.R().hole:1;return P.HD[k]&&P.S.me&&document.getElementById('yC').textContent.trim()!==''},null,{timeout:8000}).catch(()=>{});await pg.waitForTimeout(250)};
const startRound=async pg=>{if(await pg.evaluate(()=>document.getElementById('teeModal').classList.contains('open')))await pg.click('#teeGo');await settle(pg)};
async function open(b,opts){opts=opts||{};
  const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:opts.sw?'allow':'block'});const hits=[],errs=[];ctx.net=true;
  if(opts.webdriver===false)await ctx.addInitScript(()=>Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false}));
  await ctx.route('https://scottamcintire.github.io/**',r=>{if(!ctx.net)return r.abort('internetdisconnected');const u=new URL(r.request().url());const f=file(u.pathname.replace(SCOPE,'/'));
    if(!f)return r.fulfill({status:404,body:''});let body=fs.readFileSync(f);
    if(path.basename(f)==='index.html'&&opts.account!==undefined)body=Buffer.from(body.toString().replace(/account:'[a-z0-9-]*'/,"account:'"+opts.account+"'"));
    r.fulfill({status:200,headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'},body})});
  await ctx.route('https://gc.zgo.at/**',r=>{if(!ctx.net)return r.abort('internetdisconnected');r.fulfill({status:200,headers:{'content-type':'text/javascript','access-control-allow-origin':'*'},body:FIX})});
  await ctx.route(/goatcounter\.com\//,r=>{if(!ctx.net)return r.abort('internetdisconnected');hits.push(r.request().url());r.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'image/gif'},body:''})});
  const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
  return {ctx,pg,hits,errs};
}
// green tab state for the current hole
const G=pg=>pg.evaluate(async()=>{const P=__play,n=P.R().hole,g=id=>document.getElementById(id),img=g('greenHost').querySelector('img');
  if(img&&!img.complete)await new Promise(r=>{img.onload=img.onerror=r});
  const st=g('greenHost').querySelector('.gstage'),rot=st&&st.firstElementChild,fl=g('flag'),M=P.course.C?null:null;
  return {n,src:img&&img.getAttribute('src'),w:img&&img.naturalWidth,h:img&&img.naturalHeight,alt:img&&img.alt,
    slopeOn:g('gvSlope').classList.contains('on'),elevOn:g('gvElev').classList.contains('on'),legend:g('gLegend').textContent,lview:g('gLegend').dataset.view,
    stage:st&&st.getAttribute('style'),rot:rot&&rot.getAttribute('style'),flag:fl&&[fl.dataset.x,fl.dataset.y].join(','),flagT:fl&&fl.getAttribute('transform'),
    msg:g('pinMsg').textContent,front:g('inFront').value,edge:g('inEdge').value,depth:g('inDepth').value,pinHole:g('pinHole').textContent,
    rect:st&&JSON.stringify(st.getBoundingClientRect())}});
const COURSE=(()=>{const js=fs.readFileSync(path.join(PLAY,'course.js'),'utf8');return JSON.parse(js.slice('window.COURSE='.length).trim().replace(/;$/,''))})();
(async()=>{const b=await chromium.launch();
 // ---- 1 default view and legend (fresh device)
 let T=await open(b);await T.pg.goto(BASE);await startRound(T.pg);
 ok('1a version label v'+VER,new RegExp('V3 test v'+VRE+' · play the round').test(await T.pg.textContent('.brand small')),await T.pg.textContent('.brand small'));
 await T.pg.click('#tGreen');let g=await G(T.pg);
 ok('1b fresh device: Green tab opens in Slope view (slope image, Slope button on)',g.slopeOn&&!g.elevOn&&/_Slope_/.test(g.src)&&g.lview==='slope'&&g.w>0,g);
 ok('1c slope legend states the thresholds and the derived/not-surveyed note',['under 2%','2–3%','3–4%','4% and over','derived from contour and lidar data, not surveyed'].every(t=>g.legend.includes(t)),g.legend);
 const fine=await T.pg.textContent('#fine');
 ok('1d accuracy section keeps the limitations and names the lower-confidence greens',/not surveyed/.test(fine)&&/about 1 m/.test(fine)&&/Holes 2, 4, 6, 10 and 15/.test(fine)&&/unverified/.test(fine),fine);
 // ---- 2 all 18 holes: both views registered identically (same stage, rotation, flag), images load, legends right
 const R=[];
 for(let h=1;h<=18;h++){
  await T.pg.evaluate(h=>{__play.goHole(h,true)},h);await T.pg.waitForTimeout(60);
  await T.pg.evaluate(h=>__play.pins.set(h,10+h%5,3+h%4,h%2?'L':'R',''),h);   // a "today" pin on every hole
  await T.pg.click('#tGreen');
  await T.pg.click('#gvSlope');const s=await G(T.pg);await T.pg.click('#gvElev');const e=await G(T.pg);await T.pg.click('#gvSlope');const s2=await G(T.pg);
  const M=COURSE.greens[h-1],ratio=Math.abs(s.w/s.h-M.coord_W/M.coord_H);
  const good=s.n===h&&s.src==='img/'+M.image.replace('_Green_','_Slope_')&&e.src===COURSE.green_images[h-1]&&s.w>0&&e.w>0&&s.w===e.w&&s.h===e.h&&ratio<1e-9&&
    s.stage===e.stage&&s.rot===e.rot&&s.rect===e.rect&&!!s.flag&&s.flag===e.flag&&s.flagT===e.flagT&&s.msg===e.msg&&s.front===e.front&&s.edge===e.edge&&s.depth===e.depth&&s.pinHole===String(h)&&
    /Low.*High/.test(e.legend)&&!/under 2%/.test(e.legend)&&/relative within this green/.test(e.legend)&&e.lview==='elevation'&&
    (LOW.includes(h)===/Lower confidence on this green/.test(s.legend))&&JSON.stringify(s)===JSON.stringify(s2);
  R.push({h,good,s:good?undefined:s,e:good?undefined:e});
 }
 ok('2 all 18 holes: slope and elevation images load at the same pixel size as the master; stage, rotation, today\'s pin flag, pin fields and message identical in both views; legends match the view; "lower confidence" only on Holes 2, 4, 6, 10, 15',R.every(r=>r.good),R.filter(r=>!r.good));
 // ---- 3 persistence across holes, tabs and sessions; startup default untouched
 await T.pg.evaluate(()=>__play.goHole(3,true));await T.pg.click('#tGreen');await T.pg.click('#gvElev');
 const k=await T.pg.evaluate(()=>localStorage.getItem('pocasset_v3_advtest:green_view')||localStorage.getItem('pocasset_v3:green_view'));
 await T.pg.click('#next');await settle(T.pg);await T.pg.click('#tGreen');g=await G(T.pg);
 ok('3a choice stored in V3 storage (key green_view) and kept on the next hole',k==='"elevation"'&&g.n===4&&g.elevOn&&!/_Slope_/.test(g.src),{k,g});
 await T.pg.click('#tScore');await T.pg.click('#tFly');await T.pg.click('#tGreen');g=await G(T.pg);
 ok('3b kept across tab switches',g.elevOn&&g.lview==='elevation',g);
 const before=await snap(T.pg);await T.pg.click('#gvSlope');await T.pg.click('#gvElev');const after=await snap(T.pg);
 const chg=Object.keys(Object.assign({},before,after)).filter(x=>before[x]!==after[x]);
 ok('3c switching views changes no other saved data (round, scores, pins, prefs, history)',chg.length===0,chg);
 await T.pg.reload();await settle(T.pg);
 let st=await T.pg.evaluate(()=>({tab:__play.S.tab,mode:__play.S.mode,view:__play.S.view,gps:document.getElementById('srcTag').textContent,hole:__play.R().hole}));
 await T.pg.click('#tGreen');g=await G(T.pg);
 ok('3d reload (new session): Elevation remembered; v5.12.0 startup default still applies (Flyover tab, Tee View, Simulation, GPS OFF, hole kept)',g.elevOn&&!/_Slope_/.test(g.src)&&st.tab==='fly'&&st.view==='tee'&&st.mode==='sim'&&st.gps==='GPS OFF'&&st.hole===4,{g,st});
 await T.pg.click('#gvSlope');await T.pg.reload();await settle(T.pg);await T.pg.click('#tGreen');g=await G(T.pg);
 ok('3e back to Slope: remembered after reload',g.slopeOn&&/_Slope_/.test(g.src),g);
 await T.pg.evaluate(()=>localStorage.setItem('pocasset_v3_advtest:green_view','"bogus"'));await T.pg.reload();await settle(T.pg);await T.pg.click('#tGreen');g=await G(T.pg);
 ok('3f unknown stored value falls back to the Slope default',g.slopeOn,g);
 ok('3g no page errors',T.errs.length===0,T.errs);
 await T.ctx.close();
 // ---- 4 analytics: toggle sends nothing; one view per open at the v5.13 path; hole events unchanged; owner exclusion
 T=await open(b,{account:'testacct',webdriver:false});await T.pg.goto(BASE);await startRound(T.pg);await T.pg.waitForTimeout(300);
 const v0=T.hits.length;await T.pg.click('#tGreen');for(let i=0;i<3;i++){await T.pg.click('#gvElev');await T.pg.click('#gvSlope')}await T.pg.waitForTimeout(300);
 ok('4a one page view per open, path /pocasset-caddie-v3/play-advisor-test-v5.13/ (counted separately from v5.12); toggling views sends nothing',v0===1&&new URL(T.hits[0]).searchParams.get('p')===SCOPE&&T.hits.length===1,T.hits);
 await T.pg.click('#next');await settle(T.pg);
 const ev=T.hits.slice(1).map(u=>Object.fromEntries(new URL(u).searchParams));
 ok('4b manual hole change: one event pocasset-hole-02 (same event names as v5.12.1)',ev.length===1&&ev[0].p==='pocasset-hole-02'&&ev[0].e==='true',ev);
 await T.pg.goto(BASE+'#gc-exclude');await settle(T.pg);const h3=T.hits.length;await T.pg.reload();await settle(T.pg);await T.pg.click('#next');await settle(T.pg);
 ok('4c owner exclusion (#gc-exclude) still stops all counting',await T.pg.evaluate(()=>localStorage.getItem('skipgc'))==='t'&&T.hits.length===h3,T.hits.slice(h3));
 ok('4d no page errors',T.errs.length===0,T.errs);
 await T.ctx.close();
 // ---- 5 offline asset list (sw.js)
 const swp=path.join(PLAY,'sw.js'),sw=fs.existsSync(swp)?fs.readFileSync(swp,'utf8'):'';
 const A=sw?JSON.parse(sw.match(/ASSETS=(\[.*?\]);/)[1]):[],cache=sw?JSON.parse(sw.match(/CACHE=("[^"]+")/)[1]):'';
 const all=[];(function w(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);if(fs.statSync(p).isDirectory())w(p);else all.push(path.relative(PLAY,p).split(path.sep).join('/'))}})(PLAY);
 const need=all.filter(f=>f!=='sw.js'&&f!=='index.html');
 ok('5a sw.js lists every file of the folder for offline use, including all 18 elevation and all 18 slope greens',!!sw&&A.includes('./')&&need.every(f=>A.includes(f))&&COURSE.green_images.every(f=>A.includes(f))&&COURSE.green_images.every(f=>A.includes(f.replace('_Green_','_Slope_'))),{missing:need.filter(f=>!A.includes(f))});
 ok('5b cache name pcv3-v5130-*, deletes only its own prefix, never pocasset-caddie-*; ignores cross-origin (GoatCounter) requests',new RegExp('^pcv3-'+CT+'-[0-9a-f]{12}$').test(cache)&&new RegExp('PREFIX="pcv3-'+CT+'-"').test(sw.replace(/\s/g,''))&&!/pocasset-caddie/.test(sw)&&/u\.origin!==location\.origin/.test(sw),cache);
 const mb=all.reduce((s,f)=>s+fs.statSync(path.join(PLAY,f)).size,0)/1e6;
 console.log('   offline cache size: '+mb.toFixed(1)+' MB in '+A.length+' entries');
 // ---- 6 real offline: service worker installed, network cut, reload, both map sets on all 18 holes
 T=await open(b,{sw:true});await T.pg.goto(BASE);await startRound(T.pg);
 const ready=await T.pg.evaluate(async()=>{const r=await navigator.serviceWorker.ready;return {scope:r.scope,active:!!r.active}}).catch(e=>({err:String(e)}));
 await T.pg.waitForFunction(n=>caches.keys().then(ks=>Promise.all(ks.map(k=>caches.open(k).then(c=>c.keys())))).then(l=>l.flat().length>=n),A.length,{timeout:120000,polling:500}).catch(()=>{});
 const ck=await T.pg.evaluate(async()=>{const ks=await caches.keys(),o={};for(const k of ks)o[k]=(await (await caches.open(k)).keys()).length;return o});
 ok('6a service worker active with scope = the v5.13 folder only; precache complete',ready.scope===BASE&&ready.active&&ck[cache]>=A.length&&Object.keys(ck).length===1,{ready,ck});
 T.ctx.net=false;await T.ctx.setOffline(true);await T.pg.reload();await settle(T.pg);
 const off=await T.pg.evaluate(()=>({hole:__play.R()&&__play.R().hole,yc:document.getElementById('yC').textContent,img:document.getElementById('img').getAttribute('src'),ga:window.AICaddieAnalytics&&AICaddieAnalytics.state}));
 const O=[];
 for(let h=1;h<=18;h++){await T.pg.evaluate(h=>__play.goHole(h,true),h);await T.pg.click('#tGreen');await T.pg.click('#gvSlope');const s=await G(T.pg);await T.pg.click('#gvElev');const e=await G(T.pg);
  const fly=await T.pg.evaluate(async()=>{__play.setTab('fly');await new Promise(r=>setTimeout(r,150));const i=document.getElementById('img');if(!i.complete)await new Promise(r=>{i.onload=i.onerror=r});return i.naturalWidth});
  O.push({h,s:s.w,e:e.w,fly})}
 ok('6b offline after one visit: app reloads and runs (simulation yardages), analytics quietly off',!!off.hole&&/\d/.test(off.yc)&&off.ga!=='on',off);
 ok('6c offline: slope and elevation greens and the flyover picture load on all 18 holes',O.every(o=>o.s>0&&o.e>0&&o.fly>0),O.filter(o=>!(o.s>0&&o.e>0&&o.fly>0)));
 ok('6d no page errors',T.errs.length===0,T.errs);
 await T.ctx.close();
 await b.close();console.log(fails?`FAILED ${fails}/${n}`:`ALL PASS ${n}/${n}`);process.exit(fails?1:0)})();
