// v6 pilot test (owner assignment 12-13 Dec 2026): onboarding, returning golfer, persistence, several golfers on one phone,
// personalised advice, editing, sign-out/switch, profile code (Home Screen / new phone), guest, Falmouth + alpha.3 import,
// no owner data in public files, analytics names only. PLAY_DIR=<folder> node tests/test_v6_pilot.js (default prototype/play)
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=path.resolve(process.env.PLAY_DIR||path.join(ROOT,'prototype','play')),PORT=8897,BASE='http://localhost:'+PORT+'/pocasset-caddie-v3/pilot/';
const MIME={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.mjs':'application/javascript'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).replace(/^\/pocasset-caddie-v3\/pilot\//,'/');if(p.endsWith('/'))p+='index.html';const f=path.join(PLAY,p);
  if(!f.startsWith(PLAY)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d).slice(0,600)))};
const store=pg=>pg.evaluate(()=>JSON.parse(localStorage.getItem('aic_golfers_v1')||'null'));
const chip=(pg,sec,label)=>pg.locator('#'+sec+' .chip',{hasText:new RegExp('^'+label.replace(/[°]/g,'.')+'$')}).first().click();
const seg=(pg,id,v)=>pg.click('#'+id+' button[data-v="'+v+'"]');
async function onboard(pg,o){await pg.goto(BASE+'welcome.html');await pg.waitForTimeout(300);await pg.click('#goSetup');
  await pg.fill('#name',o.name);if(o.abil)await pg.click('#abil .chip[data-v="'+o.abil+'"]');if(o.hcp)await pg.fill('#hcp',o.hcp);await pg.click('#meNext');
  for(const c of o.bag)await pg.click('#bag .chip[data-c="'+c+'"]');await pg.click('#bagNext');
  for(let i=0;i<o.drvSteps;i++)await pg.click('#dist button[data-c="Driver"][data-d="5"]');
  for(const [c,k] of o.adjust||[])for(let i=0;i<Math.abs(k);i++)await pg.click('#dist button[data-c="'+c+'"][data-d="'+(k>0?5:-5)+'"]');
  await pg.click('#distNext');for(const c of o.fav||[])await pg.click('#fav .chip[data-c="'+c+'"]');for(const c of o.avoid||[])await pg.click('#avoid .chip[data-c="'+c+'"]');
  await seg(pg,'tdir',o.tdir);await seg(pg,'tdist',o.tdist);await seg(pg,'strat',o.strat);await pg.click('#prefNext');await pg.waitForTimeout(200)}
async function advice(pg){await pg.goto(BASE);await pg.waitForTimeout(700);if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');await pg.evaluate(()=>__play.goHole(2,true));await pg.waitForTimeout(500);
  await pg.evaluate(()=>{if(document.getElementById('simBox').hidden)document.getElementById('simBtn').click()});await pg.locator('#presets button',{hasText:'Green tee'}).first().click();await pg.waitForTimeout(300);
  const holes=[];for(let h=1;h<=18;h++){await pg.evaluate(n=>__play.goHole(n,true),h);await pg.waitForTimeout(150);await pg.locator('#presets button',{hasText:'Green tee'}).first().click().catch(()=>{});await pg.waitForTimeout(120);
    holes.push(await pg.evaluate(()=>{const A=__play.S.adv;return A&&A.attack?A.attack.club+'/'+A.attack.swing+' '+(A.smart?A.smart.club:''):''}))}
  return pg.evaluate(h=>{const A=__play.S.adv;return {holes:h,cfg:!!window.ADVISOR_CONFIG,clubs:window.ADVISOR_CONFIG?ADVISOR_CONFIG.clubs.map(c=>c.name+':'+c.full):[],attack:A&&A.attack?A.attack.club+'/'+A.attack.swing:null,smart:A&&A.smart?A.smart.club+'/'+A.smart.swing:null,rules:window.ADVISOR_CONFIG&&ADVISOR_CONFIG.rules}},holes)}
const ALEX={name:'Alex',abil:'beginner',bag:['Driver','5-Hybrid','7-Iron','9-Iron','PW','56° Wedge'],drvSteps:3,fav:['7-Iron'],avoid:['5-Hybrid'],tdir:'right',tdist:'short',strat:'safe'};
const SAM={name:'Sam',abil:'low',hcp:'4',bag:['Driver','3-Wood','4-Iron','5-Iron','6-Iron','7-Iron','8-Iron','9-Iron','PW','52° Wedge','58° Wedge'],drvSteps:4,adjust:[['7-Iron',2]],fav:['8-Iron'],tdir:'straight',tdist:'ontarget',strat:'aggressive'};
(async()=>{const b=await chromium.launch(),errs=[];
  const mk=async init=>{const c=await b.newContext({...devices['iPhone 13']});if(init)await c.addInitScript(init);const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e)));return [c,p]};
  // public files: rules only
  const cfgTxt=fs.readFileSync(path.join(PLAY,'advisor_config.js'),'utf8');
  ok('0 public advisor_config.js has no golfer clubs, preferences or hole strategy',/clubs:\s*\[\]/.test(cfgTxt)&&/preferences:\s*\{\}/.test(cfgTxt)&&/hole_strategy:\s*\{\}/.test(cfgTxt));
  const used=[...fs.readFileSync(path.join(PLAY,'welcome.html'),'utf8').matchAll(/AN\('([a-z0-9-]+)'/g),...fs.readFileSync(path.join(PLAY,'v6ui.js'),'utf8').matchAll(/AN\('([a-z0-9-]+)'/g)].map(m=>m[1]);
  const [c0,g]=await mk();await g.goto(BASE);await g.waitForTimeout(600);
  const cat=await g.evaluate(()=>AICaddieAnalytics.EVENTS);
  ok('1 every analytics name used by the app is in the fixed catalogue (names only, no values)',used.length>10&&used.every(u=>cat.includes(u)||/^(onboard-skip-|view-|adv-o|error-)/.test(u)),used.filter(u=>!cat.includes(u)));
  const ga=await g.evaluate(()=>({cfg:window.ADVISOR_CONFIG,prompt:(document.getElementById('v6Setup')||{}).textContent||''}));
  ok('2 guest: course works, no club advice, set-up prompt shown (never the owner\'s distances)',ga.cfg===null&&/set up my caddie/.test(ga.prompt),ga);
  // first-time golfer
  const [c1,p]=await mk();await onboard(p,ALEX);
  let s=await store(p);const a=s&&s.golfers[s.active];
  ok('3 onboarding saves one golfer: name, ability, bag, tendencies, strategy; untouched distances marked estimated',a&&a.golfer==='Alex'&&a.ability==='beginner'&&a.clubs.length===6&&a.tendencies.direction==='right'&&a.tendencies.distance==='short'&&a.strategy==='safe'&&!a.clubs[0].estimated&&a.clubs.filter(c=>c.estimated).length===5&&a.clubs[0].full===195,a);
  ok('4 done screen names the estimates',/5 estimated/.test(await p.textContent('#doneTxt')),await p.textContent('#doneTxt'));
  const ad1=await advice(p);
  ok('5 returning golfer recognised automatically: advice uses Alex\'s own bag, safe/short-miss margins applied',ad1.cfg&&ad1.clubs.length===6&&ad1.clubs.includes('Driver:195')&&ad1.rules.water_carry_margin_yd===25&&ad1.rules.side_tolerance_pct===10&&!!ad1.attack,ad1);
  await p.click('#holesBtn');ok('6 Menu shows "My caddie · Alex" and "Send feedback"',/My caddie · Alex/.test(await p.locator('#holesMenu').innerText())&&/Send feedback/.test(await p.locator('#holesMenu').innerText()));
  const p2=await c1.newPage();await p.close();await p2.goto(BASE);await p2.waitForTimeout(600);
  ok('7 closed and reopened (new page, same app storage): still recognised, no onboarding',await p2.evaluate(()=>!!window.ADVISOR_CONFIG&&AIC_GOLFERS.get().golfer==='Alex'));
  // second golfer on the same phone
  await p2.goto(BASE+'welcome.html#profile');await p2.waitForTimeout(300);await p2.click('#addGolfer');await p2.click('#name');
  const alexBefore=JSON.stringify((await store(p2)).golfers[a.id]);
  await p2.goBack();await onboard(p2,SAM);s=await store(p2);const sam=s.golfers[s.active];
  ok('8 second golfer added; first golfer byte-identical',Object.keys(s.golfers).length===2&&sam.golfer==='Sam'&&sam.id!==a.id&&JSON.stringify(s.golfers[a.id])===alexBefore,Object.keys(s.golfers));
  const ad2=await advice(p2);
  const diff=ad1.holes.filter((x,i)=>x&&ad2.holes[i]&&x!==ad2.holes[i]).length;
  ok('9 different golfers get different advice from the same tees (holes with a different club)',diff>=6&&ad2.rules.alt_max_shorter_yd===15,{diff,alex:ad1.holes,sam:ad2.holes});
  // editing
  await p2.goto(BASE+'welcome.html#profile');await p2.waitForTimeout(300);await p2.click('.hub button[data-go="s-dist"]');await p2.click('#dist button[data-c="9-Iron"][data-d="5"]');await p2.click('#distNext');
  s=await store(p2);const sam2=s.golfers[sam.id];
  ok('10 edit from My caddie: one distance changed, same golfer id, other golfer unchanged, no onboarding repeated',sam2.clubs.find(c=>c.name==='9-Iron').full===sam.clubs.find(c=>c.name==='9-Iron').full+5&&s.active===sam.id&&JSON.stringify(s.golfers[a.id])===alexBefore&&await p2.isVisible('#s-profile'));
  // sign out / switch
  await p2.click('#signOut');await p2.waitForTimeout(500);const so=await p2.evaluate(()=>({cfg:window.ADVISOR_CONFIG,prompt:(document.getElementById('v6Setup')||{}).textContent||''}));
  ok('11 sign out: profiles stay on the phone, no advice until a golfer is chosen',so.cfg===null&&/choose my caddie profile/.test(so.prompt)&&Object.keys((await store(p2)).golfers).length===2,so);
  await p2.goto(BASE+'welcome.html');await p2.waitForTimeout(300);await p2.click('#who button[data-id="'+a.id+'"]');await p2.waitForTimeout(500);
  ok('12 welcome lists both golfers; choosing Alex restores Alex\'s advice',await p2.evaluate(()=>AIC_GOLFERS.get().golfer==='Alex'&&ADVISOR_CONFIG.clubs.length===6));
  // profile code: Home Screen app / new phone (separate storage)
  const link=await p2.evaluate(()=>AIC_GOLFERS.exportLink());
  const [c3,q]=await mk();await q.goto(BASE+'welcome.html#import');await q.waitForTimeout(300);await q.fill('#code',link);await q.click('#doImport');await q.waitForTimeout(800);
  let s3=await store(q);
  ok('13 profile code moves Alex to a separate app storage (same id, active, advice on)',s3.active===a.id&&s3.golfers[a.id].golfer==='Alex'&&await q.evaluate(()=>/Alex/.test(document.getElementById('profName').textContent)));
  const [c4,w]=await mk();await onboard(w,{...SAM,name:'Pat',drvSteps:1});const patId=(await store(w)).active;
  await w.goto(BASE+'#aicp='+link.split('#aicp=')[1]);await w.waitForTimeout(600);const s4=await store(w);
  ok('14 importing onto a phone with another golfer adds, never overwrites (Pat unchanged)',Object.keys(s4.golfers).length===2&&s4.golfers[patId].golfer==='Pat'&&s4.golfers[a.id].golfer==='Alex'&&!/aicp=/.test(w.url()));
  await w.goto(BASE+'welcome.html');await w.waitForTimeout(200);const bad=await w.evaluate(()=>AIC_GOLFERS.importCode('garbage-text'));
  ok('15 unreadable code rejected without changes',bad.status==='bad'&&Object.keys((await store(w)).golfers).length===2);
  // delete
  await w.goto(BASE+'welcome.html#profile');await w.waitForTimeout(300);await w.click('#delProf');await w.click('#delProf');await w.waitForTimeout(500);
  ok('16 delete removes only the active golfer from this phone',Object.keys((await store(w)).golfers).length===1);
  // Falmouth profile offered read-only; alpha.3 profile migrated
  const fal={schema:'ai-caddie-platform/golfer-profile@1',golfer:'me',clubs:[{name:'Driver',full:230,tee_only:true},{name:'7-Iron',full:150},{name:'52°',full:100}],preferences:{}};
  const [c5,f]=await mk('localStorage.setItem("aic_profile_v1",'+JSON.stringify(JSON.stringify(fal))+')');await f.goto(BASE+'welcome.html');await f.waitForTimeout(300);
  const offered=await f.isVisible('#useFal');await f.click('#useFal');await f.waitForTimeout(300);const s5=await store(f);const fv=await f.evaluate(()=>localStorage.getItem('aic_profile_v1'));
  ok('17 Falmouth profile offered once and copied; Falmouth\'s key unchanged',offered&&Object.keys(s5.golfers).length===1&&fv===JSON.stringify(fal));
  const [c6,m]=await mk('if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem("aic_profile_v6a",'+JSON.stringify(JSON.stringify(fal))+')}');await m.goto(BASE);await m.waitForTimeout(600);
  ok('18 alpha.3 profile migrated into the store and active; old key kept',await m.evaluate(()=>!!ADVISOR_CONFIG&&ADVISOR_CONFIG.clubs.some(c=>c.name==='52° Wedge')&&!!localStorage.getItem('aic_profile_v6a')&&AIC_GOLFERS.list().length===1));
  // feedback screen
  await m.goto(BASE+'welcome.html#feedback');await m.waitForTimeout(200);ok('19 feedback screen opens from the Menu link',await m.isVisible('#s-feedback'));
  const [c7,h]=await mk('Object.defineProperty(navigator,"webdriver",{get:()=>false})');await h.goto(BASE);await h.waitForTimeout(800);const firstUrl=h.url();
  await h.click('#guest');await h.waitForTimeout(800);
  ok('19b first visit to the pilot URL opens the welcome screen once; guest then stays on the course',/welcome\.html$/.test(firstUrl)&&/\/pilot\/(index\.html)?$/.test(h.url()),[firstUrl,h.url()]);
  ok('20 no page errors',errs.length===0,errs);
  console.log(fails?'FAILED '+(n-fails)+'/'+n:'ALL PASS '+n+'/'+n);await b.close();srv.close();process.exit(fails?1:0)})();
