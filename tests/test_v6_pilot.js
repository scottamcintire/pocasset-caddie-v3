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
  for(const m of o.miss||[])await pg.click('#miss .chip[data-v="'+m+'"]');await pg.click('#strat .opt[data-v="'+o.strat+'"]');if(o.band)await pg.click('#band .chip[data-v="'+o.band+'"]');await pg.click('#prefNext');await pg.waitForTimeout(200)}
async function advice(pg){await pg.goto(BASE);await pg.waitForTimeout(700);if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');await pg.evaluate(()=>__play.goHole(2,true));await pg.waitForTimeout(500);
  await pg.evaluate(()=>{if(document.getElementById('simBox').hidden)document.getElementById('simBtn').click()});await pg.locator('#presets button',{hasText:'Green tee'}).first().click();await pg.waitForTimeout(300);
  const holes=[];for(let h=1;h<=18;h++){await pg.evaluate(n=>__play.goHole(n,true),h);await pg.waitForTimeout(150);await pg.locator('#presets button',{hasText:'Green tee'}).first().click().catch(()=>{});await pg.waitForTimeout(120);
    holes.push(await pg.evaluate(()=>{const A=__play.S.adv;return A&&A.attack?A.attack.club+'/'+A.attack.swing+' '+(A.smart?A.smart.club:''):''}))}
  return pg.evaluate(h=>{const A=__play.S.adv;return {holes:h,cfg:!!window.ADVISOR_CONFIG,clubs:window.ADVISOR_CONFIG?ADVISOR_CONFIG.clubs.map(c=>c.name+':'+c.full):[],attack:A&&A.attack?A.attack.club+'/'+A.attack.swing:null,smart:A&&A.smart?A.smart.club+'/'+A.smart.swing:null,rules:window.ADVISOR_CONFIG&&ADVISOR_CONFIG.rules}},holes)}
const ALEX={name:'Alex',abil:'beginner',bag:['Driver','5-Hybrid','7-Iron','9-Iron','PW','56° Wedge'],drvSteps:3,fav:['7-Iron'],avoid:['5-Hybrid'],miss:['right','short'],strat:'safe'};
const SAM={name:'Sam',abil:'low',hcp:'4',bag:['Driver','3-Wood','4-Iron','5-Iron','6-Iron','7-Iron','8-Iron','9-Iron','PW','52° Wedge','58° Wedge'],drvSteps:4,adjust:[['7-Iron',2]],fav:['8-Iron'],miss:['notsure'],strat:'aggressive',band:'100-125'};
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
  ok('3 onboarding saves one golfer: name, ability, bag, tendencies, strategy; untouched distances marked estimated',a&&a.golfer==='Alex'&&a.ability==='beginner'&&a.clubs.length===6&&a.tendencies.miss.join()==='right,short'&&a.trusted_clubs.join()==='7-Iron'&&a.struggle_clubs.join()==='5-Hybrid'&&a.answers===2&&!a.preferences.approach_layup&&a.strategy==='safe'&&!a.clubs[0].estimated&&a.clubs.filter(c=>c.estimated).length===5&&a.clubs[0].full===195,a);
  ok('4 done screen names the estimates',/5 estimated/.test(await p.textContent('#doneTxt')),await p.textContent('#doneTxt'));
  const ad1=await advice(p);
  ok('5 returning golfer recognised automatically: advice uses Alex\'s own bag, own distances kept for a short miss (v6.2, owner 19 Dec 2026: 195 stays 195), safe/short-miss margins applied',ad1.cfg&&ad1.clubs.length===6&&ad1.clubs.includes('Driver:195')&&ad1.rules.water_carry_margin_yd===25&&ad1.rules.side_tolerance_pct===10&&!!ad1.attack,ad1);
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
  // pilot.2: input safety, layout, zoom, drafts, save failure, stale page, advanced, contradictions
  const [c8,z]=await mk();await z.goto(BASE+'welcome.html');await z.waitForTimeout(200);await z.click('#goSetup');await z.fill('#name','Robin');await z.click('#meNext');
  for(const c of ['Driver','7-Iron','PW'])await z.click('#bag .chip[data-c="'+c+'"]');
  await z.click('#back');const nm=await z.inputValue('#name');await z.click('#meNext');const bagKept=await z.evaluate(()=>__welcome.st().bag.length);
  ok('21 Back keeps entered answers (name, bag)',nm==='Robin'&&bagKept===3,[nm,bagKept]);
  await z.reload();await z.waitForTimeout(300);await z.click('#resume');ok('22 accidental reload mid-setup: "Continue where you left off" restores the answers',await z.isVisible('#s-bag')&&await z.evaluate(()=>__welcome.st().bag.length===3&&__welcome.st().name==='Robin'));
  await z.click('#bagNext');const d0=await z.evaluate(()=>+document.querySelector('#dist output').textContent);
  for(let i=0;i<12;i++)await z.click('#dist button[data-c="Driver"][data-d="5"]',{delay:0});
  const d1=await z.evaluate(()=>({v:+document.querySelector('#dist output').textContent,scale:visualViewport.scale,ta:getComputedStyle(document.querySelector('#dist .step button')).touchAction,tc:getComputedStyle(document.querySelector('.chip')||document.body).touchAction}));
  ok('23 rapid taps: 12 taps = +60 yd, no zoom (scale 1), touch-action manipulation on controls',d1.v===d0+60&&d1.scale===1&&d1.ta==='manipulation',d1);
  await z.click('#dist .conf[data-k="7-Iron"]');const cf=await z.evaluate(()=>__welcome.st().conf['7-Iron']===1);await z.click('#confAll');
  ok('24 an estimate can be confirmed without changing the number; confirm all',cf&&await z.evaluate(()=>__welcome.st().bag.every(c=>__welcome.st().conf[c])));
  await z.click('#distNext');await z.click('#fav .chip[data-c="7-Iron"]');await z.click('#avoid .chip[data-c="7-Iron"]');
  ok('25 a club cannot be both trusted and a struggle',await z.evaluate(()=>__welcome.st().fav.length===0&&__welcome.st().avoid.join()==='7-Iron'));
  await z.click('#miss .chip[data-v="left"]');await z.click('#miss .chip[data-v="right"]');
  ok('26 left + right becomes "Inconsistent"; Balanced is the default strategy',await z.evaluate(()=>__welcome.st().miss.join()==='inconsistent'&&document.querySelector('#strat .opt.on').dataset.v==='balanced'));
  const over=[];for(const id of ['s-me','s-bag','s-dist','s-pref','s-adv','s-profile']){await z.evaluate(i=>{document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==i)},id);over.push([id,await z.evaluate(()=>document.documentElement.scrollWidth-innerWidth)])}
  await z.evaluate(()=>__welcome.show('s-pref',true));await z.click('#prefNext');await z.waitForTimeout(200);
  ok('27 no horizontal overflow on any onboarding screen (iPhone 13)',over.every(o=>o[1]<=0),over);
  ok('28 Save my caddie confirms the save',await z.isVisible('#doneSaved')&&!(await z.isVisible('#doneFail')));
  await z.goto(BASE+'welcome.html#profile');await z.waitForTimeout(200);await z.click('.hub button[data-go="s-adv"]');await z.fill('#layOver','160');await z.click('#chip .chip[data-c="PW"]');await z.click('#advSave');
  const adv=await z.evaluate(()=>{const c=AIC_GOLFERS.toConfig(AIC_GOLFERS.get());return {al:c.preferences.approach_layup,sg:c.preferences.short_game}});
  ok('29 Advanced: lay-up threshold and chip club reach the advisor settings',adv.al.enabled&&adv.al.min_distance_yd===160&&adv.sg&&adv.sg.tight_lie_club==='PW',adv);
  // stale page (Safari back/forward cache): emulate by changing the profile in another tab, then a persisted pageshow
  const [c9,x]=await mk();await onboard(x,{...ALEX,name:'Kim'});await x.goto(BASE);await x.waitForTimeout(600);
  const x2=await c9.newPage();await x2.goto(BASE+'welcome.html#profile');await x2.waitForTimeout(200);await x2.click('.hub button[data-go="s-me"]');await x2.fill('#name','Kim2');await x2.click('#meNext');await x2.close();
  const nav=x.waitForNavigation({timeout:5000}).then(()=>true,()=>false);await x.evaluate(()=>{const e=new PageTransitionEvent('pageshow',{persisted:true});window.dispatchEvent(e)});
  ok('30 a page restored from the back/forward cache reloads when the profile changed meanwhile (the reported symptom)',await nav&&await x.evaluate(()=>AIC_GOLFERS.get().golfer==='Kim2'));
  // storage blocked: warned before setup; answers kept and offered as a code
  const [c10,y]=await mk('Storage.prototype.setItem=function(){throw new DOMException("blocked","QuotaExceededError")}');await y.goto(BASE+'welcome.html');await y.waitForTimeout(300);
  const warned=await y.isVisible('#noStore');await onboard(y,{...ALEX,name:'Lee'});
  ok('31 storage blocked: warned on the first screen; after setup a clear failure and a code to copy (nothing discarded)',warned&&await y.isVisible('#doneFail')&&await y.evaluate(()=>__welcome.st().bag.length===6));
  for(const dev of ['iPhone SE','Pixel 7','iPad Mini']){const cx=await b.newContext({...devices[dev]});const pp=await cx.newPage();pp.on('pageerror',e=>errs.push(dev+': '+e));await onboard(pp,{...SAM,name:dev});
    const r=await pp.evaluate(()=>({saved:!!AIC_GOLFERS.get(),w:document.documentElement.scrollWidth-innerWidth}));const ad=await advice(pp);
    ok('32 '+dev+': onboarding, save and personalised advice; no horizontal overflow',r.saved&&r.w<=0&&ad.cfg&&!!ad.attack,{r,attack:ad.attack});await cx.close()}
  const cd=await b.newContext({viewport:{width:1280,height:800}});const pd=await cd.newPage();pd.on('pageerror',e=>errs.push('desktop: '+e));await onboard(pd,{...SAM,name:'Desk'});const add2=await advice(pd);
  ok('33 desktop (1280×800, Chromium = Chrome/Edge engine): onboarding and advice work',add2.cfg&&!!add2.attack);
  ok('20 no page errors',errs.length===0,errs);
  console.log(fails?'FAILED '+(n-fails)+'/'+n:'ALL PASS '+n+'/'+n);await b.close();srv.close();process.exit(fails?1:0)})();
