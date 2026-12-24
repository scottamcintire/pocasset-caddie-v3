// Complete first-time golfer journey from the shared link, at home (owner 23 Dec 2026): fresh browser on each device, four different
// golfers; welcome -> set up -> explore -> move the ball -> advice -> tee change and reset -> green -> practice score -> every hole ->
// other courses -> return visit -> transfer -> feedback and analytics names. Emulated Chromium: not a physical phone, not Safari.
//   MC_DIR=<build> [OUT_DIR=<screenshots>] node tests/test_mc_journey.js
const {chromium,devices}=require('playwright'),fs=require('fs'),path=require('path');
const DIR=process.env.MC_DIR,OUT=process.env.OUT_DIR,BASE='https://scottamcintire.github.io/pocasset-caddie-v3/ai-caddie-pilot/';let pass=0,n=0;
const ok=(name,c,x)=>{n++;if(c)pass++;console.log((c?'PASS ':'FAIL ')+name+(c?'':' '+JSON.stringify(x===undefined?null:x).slice(0,500)))};
const MIME={html:'text/html',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2',js:'text/javascript',png:'image/png',jpg:'image/jpeg',webp:'image/webp',webmanifest:'application/json'};
// the pages are served under the real pilot address (nothing goes to the network) so the analytics module runs as it does live
const net=async c=>{await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('https://gc.zgo.at/'))return r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:'window.goatcounter.count=function(o){var k="__gc",a=JSON.parse(sessionStorage.getItem(k)||"[]");a.push(o);sessionStorage.setItem(k,JSON.stringify(a))};'});
  if(!u.startsWith(BASE))return r.abort();let f=path.join(DIR,decodeURIComponent(u.slice(BASE.length).split(/[?#]/)[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({contentType:MIME[f.split('.').pop()]||'application/octet-stream',body:fs.readFileSync(f)})});
  await c.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});Object.defineProperty(HTMLScriptElement.prototype,'integrity',{set(){},get(){return ''}})})};
const G=[ // device, golfer, ability, bag, driver change (5-yd taps), style, course order
 {dev:'iPhone 13',name:'Ann',abil:'Beginner',bag:['Driver','5-Wood','5-Hybrid','7-Iron','9-Iron','PW','56°'],taps:-4,style:'Play safe'},
 {dev:'iPhone SE',name:'Bea',abil:'Improving',bag:['Driver','3-Wood','5-Hybrid','6-Iron','7-Iron','8-Iron','9-Iron','PW','52°','56°'],taps:0,style:'Balanced'},
 {dev:'Pixel 7',name:'Cal',abil:'Low handicap',bag:['Driver','3-Wood','4-Iron','5-Iron','6-Iron','7-Iron','8-Iron','9-Iron','PW','50°','54°','58°'],taps:5,style:'Aggressive'},
 {dev:'Desktop Chrome',name:'Dee',abil:'Regular golfer',bag:['Driver','3-Wood','5-Hybrid','6-Iron','7-Iron','8-Iron','9-Iron','PW','52°','56°'],taps:1,style:'Balanced'}];
(async()=>{const b=await chromium.launch(),advice={};
 async function run(g){const c=await b.newContext({...devices[g.dev],...(g.dev==='Desktop Chrome'?{viewport:{width:1280,height:800}}:{}),serviceWorkers:'block'}),p=await c.newPage(),errs=[],W=t=>p.waitForTimeout(t),T=g.dev+' ';p.on('pageerror',e=>errs.push(e.message));await net(c);
  const shot=async s=>{if(OUT)await p.screenshot({path:path.join(OUT,g.dev.replace(/ /g,'_')+'_'+s+'.png')})},wide=()=>p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  await p.goto(BASE);await W(300);const w=await p.textContent('#app');await shot('1_welcome');
  ok(T+'1 fresh link: headline, no account, choices',/Your game\. Your clubs\. Your caddie\./.test(w)&&/No account required/.test(w)&&await p.isVisible('text=Personalize My Caddie')&&await p.isVisible('#guest'),w.slice(0,300));
  ok(T+'1b Set up is on the first screen without scrolling',await p.evaluate(()=>[...document.querySelectorAll('a')].find(a=>/Personalize My/i.test(a.textContent)).getBoundingClientRect().bottom<=innerHeight)&&!await wide());
  await p.click('text=Personalize My Caddie');await W(300);await p.fill('#name',g.name);await p.click(`#abil .chip:text-is("${g.abil}")`);await p.click('#meNext');
  for(const x of g.bag)await p.click(`#bag .chip:text-is("${x}")`);await p.click('#bagNext');
  const d0=+await p.locator('#dist output').first().innerText();ok(T+'2 estimates are marked and can be confirmed',(await p.locator('#dist .est').count())===g.bag.length&&await p.isVisible('#confAll'));
  for(let i=0;i<Math.abs(g.taps);i++)await p.click(`[data-c="Driver"][data-d="${g.taps<0?-5:5}"]`);const d1=+await p.locator('#dist output').first().innerText();
  ok(T+'3 adjusting a distance works',d1===d0+5*g.taps,[d0,d1]);await shot('2_distances');await p.click('#confAll');await p.click('#distNext');
  await p.click(`#strat .opt:has-text("${g.style}")`);await p.click('#prefNext');await W(300);await shot('3_done');
  const prof=await p.evaluate(()=>AIC_GOLFERS.get());ok(T+'4 bag, distances and style saved',prof.golfer===g.name&&prof.clubs.length===g.bag.length&&prof.clubs[0].full===d1&&!prof.clubs.some(x=>x.estimated),prof);
  ok(T+'5 after setup: explore from home first, fine-tune offered',await p.isVisible('#doneExplore')&&await p.isVisible('#doneFine'));
  await p.click('#doneExplore');await W(400);await p.goBack();await W(400);ok(T+'6 browser Back after setup shows My Caddie or the done screen, not a blank setup',!await p.isVisible('#s-me')&&await p.evaluate(()=>AIC_GOLFERS.list().length)===1);
  await p.goto(BASE+'#pick/explore');await p.reload();await W(300);const cards=await p.locator('[data-c]').allInnerTexts();ok(T+'7 three courses, Pocasset first',cards.length===3&&/^Pocasset/.test(cards[0]),cards);
  await p.click('[data-c="pocasset"]');await W(1800);await shot('4_explore');
  const S=()=>p.evaluate(()=>({mode:__play.S.mode,me:__play.S.me,lab:__play.S.meLabel,yc:+document.getElementById('yC').textContent,c1:document.getElementById('advC1').textContent,adv:!document.getElementById('adv').hidden,sim:document.getElementById('aicSim').textContent,tour:(document.getElementById('aicTour')||{}).textContent||'',tee:document.getElementById('cardTxt').textContent}));
  const s0=await S();ok(T+'8 opens in simulation on the tee with advice; guided tour starts with "Tap the fairway"',s0.mode==='sim'&&s0.me&&s0.adv&&s0.c1.length>1&&/Tap the fairway to move your ball/.test(s0.tour),s0);
  ok(T+'8b no Current/Independent green selector, no sideways scroll',!await p.isVisible('#gSrcRow')&&!await wide());
  const bx=await p.locator('#stage').boundingBox(),vh=p.viewportSize().height;await p.mouse.click(bx.x+bx.width*.5,Math.min(bx.y+bx.height*.45,vh-160));await W(1200);const s1=await S();await shot('5_moved');
  ok(T+'9 tapping the hole moves the ball and the yardage follows; the tour moves on to the distances',Math.abs(s1.yc-s0.yc)>20&&/See your distances update/.test(s1.tour),[s0,s1]);
  await p.click('#advBar');await W(300);ok(T+'10 Shot Advisor opens with this golfer\'s club',await p.isVisible('#advBody')&&g.bag.some(x=>s1.c1.includes(x)),s1.c1);await shot('6_advice');await p.click('#advBar');await W(200);
  await p.locator('#presets button').first().click();await W(400);const s2=await S();ok(T+'11 tee button resets the ball',Math.abs(s2.yc-s0.yc)<2,[s0.yc,s2.yc]);
  await p.evaluate(()=>scrollTo(0,0));await p.click('#cardBtn');await p.click('[data-t="Bronze"]');await p.click('#teeGo');await W(500);const s3=await S();ok(T+'12 tee choice moves the ball to that tee',/Bronze/.test(s3.tee)&&s3.yc<s2.yc,[s2,s3]);
  await p.click('#tGreen');await W(500);ok(T+'13 Green tab shows the green map, slope and elevation',await p.isVisible('#greenHost img')&&await p.isVisible('#gvElev'));await shot('7_green');
  const keys=()=>p.evaluate(()=>Object.keys(localStorage).filter(k=>/(round|history)$/.test(k)).map(k=>k+localStorage[k]).join());const k0=await keys();
  await p.click('#tScore');await W(300);await p.click('#sPlus');await W(200);const sc=await p.textContent('#strokes');ok(T+'14 Score tab: practice card works, says not saved, saves nothing; fits the screen',!await wide()&&/\d/.test(sc)&&await p.isVisible('#aicPractice')&&await keys()===k0&&!await p.isVisible('#finish')&&!await p.isVisible('#history'),{sc});await shot('8_score');
  await p.click('#tFly');await W(200);const adv=[];for(let h=1;h<=18;h++){const r=await p.evaluate(()=>[+document.getElementById('hn').textContent,!!document.getElementById('img').naturalWidth,document.getElementById('advC1').textContent]);adv.push(r[2]);if(r[0]!==h||!r[1]||!r[2]||r[2]==='—')errs.push('hole '+h+' '+r);if(h<18){await p.click('#next');await W(650)}}
  advice[g.name]=adv;ok(T+'15 Next reaches all 18 holes; picture and advice on each',!errs.length,errs);
  for(const f of ['osprey','talon']){await p.goto(BASE+'#pick/explore');await p.reload();await W(200);await p.click(`[data-c="${f}"]`);await W(1500);const r=await S();ok(T+'16 '+f+': same golfer, no onboarding, advice shown',r.adv&&r.mode==='sim'&&g.bag.some(x=>r.c1.includes(x)),r)}
  const gc=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('__gc')||'[]').map(o=>o.path||'visit')),need=['onboard-start','onboard-done','explore-start','explore-hole-05','visit-first','adv-open','view-green','score-open','pick-explore-talon'];
  const raw=await p.evaluate(()=>sessionStorage.getItem('__gc'));ok(T+'17 analytics counts setup, exploring, advisor, green, score; no name, distance or position',need.every(x=>gc.some(y=>y.endsWith(x)))&&!raw.includes(g.name)&&!/\d{2}\.\d{3}/.test(raw)&&!raw.includes('"'+d1),{miss:need.filter(x=>!gc.some(y=>y.endsWith(x))),gc:[...new Set(gc)]});
  const st=await c.storageState(),code=await p.evaluate(()=>AIC_GOLFERS.exportLink());await c.close();
  const c2=await b.newContext({...devices[g.dev],storageState:st,serviceWorkers:'block'}),q=(await net(c2),await c2.newPage());await q.goto(BASE);await q.waitForTimeout(400);ok(T+'18 later visit to the same link: recognised automatically',new RegExp('Welcome back, '+g.name).test(await q.textContent('#app')));await c2.close();
  const c3=await b.newContext({...devices[g.dev],serviceWorkers:'block'}),r=(await net(c3),await c3.newPage());await r.goto(BASE);await r.waitForTimeout(200);await r.click('#have summary');await r.click('text=Paste my caddie code');await r.waitForTimeout(300);await r.fill('#code',code);await r.click('#doImport');await r.waitForTimeout(900);
  const pr=await r.evaluate(()=>AIC_GOLFERS.get());ok(T+'19 caddie code restores the golfer in another browser',pr&&pr.golfer===g.name&&JSON.stringify(pr.clubs)===JSON.stringify(prof.clubs));await c3.close();
  // guest: the prompt for club advice is visible above the tab bar and goes straight to setup
  const c4=await b.newContext({...devices[g.dev],serviceWorkers:'block'}),v=(await net(c4),await c4.newPage());await v.goto(BASE);await v.waitForTimeout(200);await v.click('#guest');await v.waitForTimeout(200);await v.click('[data-c="pocasset"]');await v.waitForTimeout(1500);
  const top=await v.evaluate(()=>{const e=document.getElementById('v6Setup'),q=e&&e.getBoundingClientRect(),t=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return {in:q.bottom<=innerHeight,top:t===e}});if(OUT)await v.screenshot({path:path.join(OUT,g.dev.replace(/ /g,'_')+'_9_guest.png')});
  await v.click('#v6Setup');await v.waitForTimeout(400);ok(T+'20 guest sees "set up my caddie" where the advice would be; one tap opens setup',top.in&&top.top&&await v.isVisible('#s-me'),top);await c4.close();
  if(errs.length)ok(T+'no page errors',false,errs)}
 // two at a time: 4 cores
 await Promise.all([run(G[0]),run(G[1])]);await Promise.all([run(G[2]),run(G[3])]);
 const u=new Set(Object.values(advice).map(a=>a.join()));ok('21 four different golfers get four different sets of tee advice on the 18 holes',u.size===4,advice);console.log(JSON.stringify(advice));
 const og=fs.readFileSync(path.join(DIR,'index.html'),'utf8');ok('22 link preview: title, description and picture present',/og:title/.test(og)&&/og:image" content="https:\/\/[^"]+\/share\.jpg"/.test(og)&&fs.existsSync(path.join(DIR,'share.jpg')));
 console.log(pass+'/'+n+' passed');await b.close();process.exit(pass===n?0:1)})().catch(e=>{console.error(e);process.exit(1)});
