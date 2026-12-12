// Retirement test (owner request 12 Dec 2026): retiring superseded test folders removes only their own offline copies and
// workers; v6 storage, alpha.3 and production storage/caches/workers and offline use are unaffected.
// BEFORE_DIR=<site before> AFTER_DIR=<site after> node tests/test_retire_test_folders.js  (serves both at one origin, in turn)
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const BEFORE=path.resolve(process.env.BEFORE_DIR||'/tmp/site_before'),AFTER=path.resolve(process.env.AFTER_DIR||'/home/user/site');
let SITE=BEFORE;const PORT=8896,BASE='http://localhost:'+PORT+'/pocasset-caddie-v3/';
const PROD='play-advisor-test/',A3='play-advisor-v6-alpha3/',OLD=['play-advisor-v6-alpha/','play-advisor-v6-alpha2/'];
const MIME={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.mjs':'application/javascript'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).replace(/^\/pocasset-caddie-v3\//,'/');if(p.endsWith('/'))p+='index.html';const f=path.join(SITE,p);
  if(!f.startsWith(SITE)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d).slice(0,600)))};
const snap=pg=>pg.evaluate(async()=>{const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);ls[k]=localStorage.getItem(k)}
  const cs={};for(const k of await caches.keys())cs[k]=(await (await caches.open(k)).keys()).length;
  return {ls,caches:cs,regs:(await navigator.serviceWorker.getRegistrations()).map(r=>r.scope).sort()}});
async function visit(pg,dir){await pg.goto(BASE+dir);await pg.waitForTimeout(1200);
  await pg.evaluate(()=>navigator.serviceWorker.register('sw.js').then(()=>Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(r,20000))])));
  for(let i=0;i<60;i++){if(await pg.evaluate(async()=>{const ks=await caches.keys();if(!ks.length)return false;for(const k of ks)if((await (await caches.open(k)).keys()).length<100)return false;return true}))break;await pg.waitForTimeout(500)}}
(async()=>{const b=await chromium.launch(),ctx=await b.newContext({...devices['iPhone 13']}),pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  for(const d of [PROD,...OLD,A3])await visit(pg,d);
  await pg.goto(BASE+A3+'welcome.html');await pg.waitForTimeout(500);
  await pg.evaluate(()=>{const w=__welcome;w.st.bag.push('Driver','7-Iron');w.st.dist.Driver=200;w.st.dist['7-Iron']=130;w.save()});
  await pg.goto(BASE+A3);await pg.waitForTimeout(800);if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');await pg.click('#next');await pg.waitForTimeout(300);
  const s0=await snap(pg);
  ok('0 before: production, alpha, alpha2, alpha3 each have a worker and a cache; alpha.3 profile saved',s0.regs.length===4&&Object.keys(s0.caches).length===4&&!!s0.ls.aic_profile_v6a,s0);
  SITE=AFTER;
  for(const d of OLD){await pg.goto(BASE+d);await pg.waitForTimeout(500);
    for(let i=0;i<40;i++){if(!(await pg.evaluate(()=>navigator.serviceWorker.getRegistrations().then(rs=>rs.map(r=>r.scope)))).some(s=>s.endsWith(d)))break;await pg.waitForTimeout(500)}}
  await pg.goto(BASE+OLD[1]+'welcome.html');await pg.waitForTimeout(1500);
  const s1=await snap(pg),c0=Object.keys(s0.caches),c1=Object.keys(s1.caches);
  ok('1 retired folders: their workers are gone',!s1.regs.some(s=>OLD.some(d=>s.endsWith(d))),s1.regs);
  ok('2 retired folders: only their own caches (pcv6-alpha1-/alpha2-) were deleted',c1.length===2&&c0.filter(k=>!/^pcv6-alpha[12]-/.test(k)).every(k=>s1.caches[k]===s0.caches[k]),{c0:s0.caches,c1:s1.caches});
  ok('3 production and alpha.3 workers still registered',s1.regs.some(s=>s.endsWith(PROD))&&s1.regs.some(s=>s.endsWith(A3))&&s1.regs.length===2,s1.regs);
  ok('4 localStorage (v6 profile/settings/rounds and production keys) byte-identical',JSON.stringify(s1.ls)===JSON.stringify(s0.ls),Object.keys(s1.ls));
  ok('5 retired page points to alpha.3; old app files are gone from the server',(await pg.textContent('body')).includes('retired')&&(await pg.getAttribute('a','href')).endsWith('play-advisor-v6-alpha3/welcome.html')&&(await pg.evaluate(u=>fetch(u).then(r=>r.status),BASE+OLD[0]+'advisor_config.js'))===404);
  await ctx.setOffline(true);
  await pg.goto(BASE+A3);await pg.waitForTimeout(1500);
  ok('6 offline: alpha.3 opens from its own offline copy with the saved profile',await pg.isVisible('#next')&&(await pg.evaluate(()=>!!window.ADVISOR_CONFIG&&ADVISOR_CONFIG.clubs.length===2)),await pg.evaluate(()=>document.title));
  await pg.goto(BASE+PROD);await pg.waitForTimeout(1500);
  ok('7 offline: production opens from its own offline copy',await pg.isVisible('#next'));
  ok('8 no page errors',errs.length===0,errs);
  console.log(fails?'FAILED '+(n-fails)+'/'+n:'ALL PASS '+n+'/'+n);await b.close();srv.close();process.exit(fails?1:0)})();
