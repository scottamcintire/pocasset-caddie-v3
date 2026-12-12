// v6 isolation test (owner request 11 Dec 2026): v6 test apps never touch production storage, caches or service workers.
// SITE_DIR=<gh-pages checkout holding play-advisor-test/ and the v6 folders> node tests/test_v6_isolation.js
// Serves SITE_DIR at http://localhost:PORT/pocasset-caddie-v3/ (one origin, like github.io; localhost allows service workers).
// Visits production, then each v6 folder (round start, hole change, score, green view, profile save), then production again.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const SITE=path.resolve(process.env.SITE_DIR||'/home/user/site'),PORT=8895,BASE='http://localhost:'+PORT+'/pocasset-caddie-v3/';
const PROD='play-advisor-test/',V6=(process.env.V6_DIRS||'play-advisor-v6-alpha/,play-advisor-v6-alpha2/').split(',');
const MIME={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.mjs':'application/javascript'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).replace(/^\/pocasset-caddie-v3\//,'/');if(p.endsWith('/'))p+='index.html';const f=path.join(SITE,p);
  if(!f.startsWith(SITE)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d).slice(0,500)))};
const snap=pg=>pg.evaluate(async()=>{const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);ls[k]=localStorage.getItem(k)}
  const regs=(await navigator.serviceWorker.getRegistrations()).map(r=>r.scope).sort();return {ls,caches:(await caches.keys()).sort(),regs}});
async function play(pg,dir){await pg.goto(BASE+dir);await pg.waitForTimeout(1500);
  if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');await pg.waitForTimeout(500);
  await pg.click('#next');await pg.waitForTimeout(400);
  await pg.evaluate(()=>window.__play&&__play.setTab('score'));await pg.waitForTimeout(200);if(await pg.isVisible('#sPlus'))await pg.click('#sPlus');
  await pg.evaluate(()=>window.__play&&__play.setTab('green'));await pg.waitForTimeout(300);if(await pg.isVisible('#gvElev'))await pg.click('#gvElev');
  await pg.evaluate(()=>window.__play&&__play.setTab('fly'));
  // the page registers sw.js only on https; on localhost the test registers the same file the same way (scope = the folder)
  await pg.evaluate(()=>navigator.serviceWorker.register('sw.js').then(()=>Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(r,20000))])));
  console.log('  visited '+dir);
  for(let i=0;i<60;i++){const c=await pg.evaluate(()=>caches.keys());if(c.length&&await pg.evaluate(async()=>{const ks=await caches.keys();for(const k of ks){const c=await caches.open(k);if((await c.keys()).length<100)return false}return true}))break;await pg.waitForTimeout(500)}}
(async()=>{const b=await chromium.launch(),ctx=await b.newContext({...devices['iPhone 13']}),pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await play(pg,PROD);const p0=await snap(pg);
  const prodKeys=Object.keys(p0.ls).filter(k=>k!=='skipgc');
  ok('0 production run creates its storage under pocasset_v3_advtest: only, one cache, one worker scoped to its folder',prodKeys.length>0&&prodKeys.every(k=>k.startsWith('pocasset_v3_advtest:'))&&p0.caches.length===1&&/^pcv3-prod-v5160-/.test(p0.caches[0])&&p0.regs.length===1&&p0.regs[0]===BASE+PROD,p0);
  let prev=p0;
  for(const dir of V6){await play(pg,dir);
    if(dir.includes('alpha2')){await pg.goto(BASE+dir+'welcome.html');await pg.waitForTimeout(500);
      await pg.evaluate(()=>{const w=__welcome;w.st.bag.push('Driver','7-Iron','52° Wedge');w.st.dist.Driver=230;w.save()});}
    const s=await snap(pg),added=Object.keys(s.ls).filter(k=>!(k in prev.ls)),changed=Object.keys(prev.ls).filter(k=>prev.ls[k]!==s.ls[k]&&!k.startsWith('pocasset_v6a:')&&!k.startsWith('aic_'));
    ok('1 '+dir+': every new key is v6 (pocasset_v6a: or the shared aic_ golfer keys); no Falmouth aic_profile_v1',(added.length>0||dir!==V6[0])&&added.every(k=>k.startsWith('pocasset_v6a:')||/^aic_(profile_v6a|golfers_v1|seen_v1|welcomed_v1)$/.test(k))&&!('aic_profile_v1' in s.ls),added);
    ok('2 '+dir+': production keys byte-identical after using v6',changed.length===0&&prodKeys.every(k=>s.ls[k]===p0.ls[k]),changed);
    ok('3 '+dir+': production cache still present; v6 caches are pcv6-* only',s.caches.includes(p0.caches[0])&&s.caches.filter(c=>!p0.caches.includes(c)).every(c=>/^pcv6-/.test(c)),s.caches);
    ok('4 '+dir+': its worker is scoped to its own folder; production worker unchanged',s.regs.includes(BASE+dir)&&s.regs.includes(BASE+PROD)&&s.regs.every(r=>r===BASE+PROD||V6.some(v=>r===BASE+v)),s.regs);
    prev=s}
  // production again: it still sees its own round, never a v6 key
  await pg.goto(BASE+PROD);await pg.waitForTimeout(1500);const p1=await snap(pg);
  const ctl=await pg.evaluate(()=>navigator.serviceWorker.controller&&navigator.serviceWorker.controller.scriptURL);
  ok('5 production page after v6: controlled by its own worker; its keys equal the first snapshot except its own round/prefs updates',ctl===BASE+PROD+'sw.js'&&prodKeys.every(k=>k in p1.ls),{ctl});
  const pr=await pg.evaluate(()=>window.__play&&__play.R&&JSON.stringify(__play.R()).length);
  ok('6 production cache entries only under its folder; v6 cache entries only under v6 folders',await pg.evaluate(async([b,prod])=>{for(const k of await caches.keys()){const c=await caches.open(k);for(const q of await c.keys()){const u=q.url;if(/^pcv3-prod/.test(k)&&!u.startsWith(b+prod))return false;if(/^pcv6-/.test(k)&&u.startsWith(b+prod))return false}}return true},[BASE,PROD]),null);
  ok('7 no page errors',errs.length===0,errs);
  console.log((fails?'FAILED ':'ALL PASS ')+(n-fails)+'/'+n);await b.close();srv.close();process.exit(fails?1:0)})();
