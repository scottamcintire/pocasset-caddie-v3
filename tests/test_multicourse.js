// AI Caddie multi-course pilot test (13 Dec 2026). MC_DIR=<built ai-caddie folder> node tests/test_multicourse.js
// Home screen, onboarding once, one profile on every course, personalised Falmouth advice, round lifecycle on 9- and
// 18-hole courses, round history and statistics per golfer, exploration isolation, unfinished-round protection,
// unlinked (pre-pilot) rounds, offline after preparation, cache isolation, every hole loads, screen sizes, analytics names.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const CP=process.env.CACHE_PREFIX||'aic-mc-',DIR=path.resolve(process.env.MC_DIR||'/tmp/mc/ai-caddie'),PORT=8899,BASE='http://localhost:'+PORT+'/pocasset-caddie-v3/ai-caddie/';
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(!p.startsWith('/pocasset-caddie-v3/ai-caddie/')){r.writeHead(404);return r.end()}
  p=p.slice('/pocasset-caddie-v3/ai-caddie'.length);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d).slice(0,700)))};
let ACCEPT=false;const W=ms=>new Promise(r=>setTimeout(r,ms));
const LS=(pg,k)=>pg.evaluate(k=>localStorage.getItem(k),k);
async function onboard(pg,o){await pg.goto(BASE+'welcome.html#setup');await W(300);
  await pg.fill('#name',o.name);if(o.abil)await pg.click('#abil .chip[data-v="'+o.abil+'"]');await pg.click('#meNext');
  for(const c of o.bag)await pg.click('#bag .chip[data-c="'+c+'"]');await pg.click('#bagNext');
  for(let i=0;i<o.drvSteps;i++)await pg.click('#dist button[data-c="Driver"][data-d="5"]');
  await pg.click('#distNext');for(const c of o.fav||[])await pg.click('#fav .chip[data-c="'+c+'"]');for(const c of o.avoid||[])await pg.click('#avoid .chip[data-c="'+c+'"]');
  for(const m of o.miss||[])await pg.click('#miss .chip[data-v="'+m+'"]');await pg.click('#strat .opt[data-v="'+o.strat+'"]');await pg.click('#prefNext');await W(200)}
const SIM=pg=>pg.evaluate(()=>{const P=__play;if(P.enterSim)P.enterSim();else if(P.S.mode!=='sim'){P.S.mode='sim';P.render()}}),NOSIM=pg=>pg.evaluate(()=>{const P=__play;if(P.exitSim)P.exitSim();else{P.S.mode='off';P.S.me=null;P.render()}});   // rc.5: one course page; simulation is on at load
async function simAdvice(pg,holes){const out=[];await SIM(pg);await W(300);
  for(const h of holes){await pg.evaluate(n=>__play.goHole(n,true),h);await W(500);await pg.locator('#presets button',{hasText:/tee/i}).first().click().catch(()=>{});await W(300);
    out.push(await pg.evaluate(()=>{const A=__play.S.adv;return A&&A.attack?A.attack.club:''}))}return out}
const ALEX={name:'Alex',abil:'beginner',bag:['Driver','5-Hybrid','7-Iron','9-Iron','PW','56° Wedge'],drvSteps:3,fav:['7-Iron'],avoid:['5-Hybrid'],miss:['right','short'],strat:'safe'};
const SAM={name:'Sam',abil:'low',bag:['Driver','3-Wood','4-Iron','5-Iron','6-Iron','7-Iron','8-Iron','9-Iron','PW','52° Wedge','58° Wedge'],drvSteps:4,fav:['8-Iron'],miss:['notsure'],strat:'aggressive'};
(async()=>{const b=await chromium.launch(),errs=[];
  const mk=async(dev)=>{const c=await b.newContext({...devices[dev||'iPhone 13'],serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e)));p.on('dialog',d=>ACCEPT?d.accept():d.dismiss());return [c,p]};
  // ---------- 0. public files carry rules only; registry
  const reg=fs.readFileSync(path.join(DIR,'courses.js'),'utf8'),C=JSON.parse(reg.slice(reg.indexOf('['),reg.lastIndexOf(']')+1));
  ok('0a registry: Osprey, Talon, Pocasset in that order; 18/9/18 holes; existing storage prefixes kept',C.map(c=>c.id).join()==='osprey,talon,pocasset'&&C.map(c=>c.holes).join()==='18,9,18'&&C.map(c=>c.prefix).join()==='falmouth_beta_v1:,talon_beta_v1:,pocasset_v6a:',C.map(c=>[c.id,c.holes,c.prefix]));
  ok('0b provisional warnings preserved (Osprey hole 16, Talon hole 8 tee, Pocasset provisional yardages)',/16/.test(C[0].notes.join())&&/Hole 8: tee positions are approximate/.test(C[1].notes.join())   /* rc.5: Hole 8 tees added (owner 22 Dec 2026); the note stays, reworded */&&/Provisional yardages/.test(C[2].notes.join()),C.map(c=>c.notes));
  const pub=['osprey/advisor_config.js','talon/advisor_config.js','pocasset/advisor_config.js']   /* rc.5: every course uses the Pocasset page and its public rules file */.map(f=>fs.readFileSync(path.join(DIR,f),'utf8'));
  ok('0c no golfer clubs in public files (rules only on every course)',pub.every(x=>/clubs:\s*\[\]/.test(x)&&/preferences:\s*\{\}/.test(x))&&!/aic_profile_v1'\s*,\s*JSON/.test(fs.readFileSync(path.join(DIR,'osprey/index.html'),'utf8')));
  // ---------- 1. first visit
  const [c1,p]=await mk();await p.goto(BASE);await W(400);
  const first=await p.textContent('#app');
  ok('1 first visit: "Personalize My Caddie" and "Explore a Course", no Play/My Golf yet',/Personalize My Caddie/.test(first)&&/Explore a Course/.test(first)&&!/Round History/.test(first),first.slice(0,300));
  await onboard(p,ALEX);
  ok('2 onboarding done screen returns to the AI Caddie home',/AI Caddie home/.test(await p.locator('#s-done a.btn[href="index.html"]').innerText()));
  await p.click('#s-done a.btn[href="index.html"]');await W(400);
  const home=await p.textContent('#app');
  ok('3 home: "Welcome back, Alex!", Play Golf / My Golf / Explore, no Resume (no unfinished round)',/Welcome back, Alex!/.test(home)&&/Start a Round/.test(home)&&/Round History/.test(home)&&/My Statistics/.test(home)&&/My Caddie/.test(home)&&/Explore a Course/.test(home)&&!/Resume Round/.test(home),home.slice(0,400));
  const alexId=await p.evaluate(()=>AIC_GOLFERS.activeId());
  // ---------- 2. start a round at Osprey
  await p.click('text=Start a Round');await W(300);
  const pick=await p.locator('[data-c]').allInnerTexts();
  ok('4 course choice lists Pocasset (featured first, pilot 23 Dec 2026), Falmouth Osprey, Falmouth Talon with holes and par',pick.length===3&&/Pocasset[\s\S]*18 holes · par 72/.test(pick[0])&&/Falmouth Osprey[\s\S]*18 holes · par 72/.test(pick[1])&&/Talon[\s\S]*9 holes · par 37/.test(pick[2]),pick);
  await p.click('[data-c="osprey"]');await p.waitForURL(/osprey\/\?start=1/);await W(900);
  ok('5 Osprey opens its own tee choice (Start a round)',await p.evaluate(()=>document.getElementById('teeModal').classList.contains('open')&&/Start a round/.test(document.getElementById('teeTitle').textContent)));
  await p.click('#teeGo');await W(500);
  let R=JSON.parse(await LS(p,'falmouth_beta_v1:round'));
  ok('6 round started at Osprey, tagged with Alex and the course, query removed from the address',R&&R.golfer===alexId&&R.course==='osprey'&&R.tee==='White'&&!/start=1/.test(p.url()),R&&{g:R.golfer,c:R.course,t:R.tee,u:p.url()});
  const cfgO=await p.evaluate(()=>window.ADVISOR_CONFIG&&{clubs:ADVISOR_CONFIG.clubs.map(c=>c.name+':'+c.full),r:ADVISOR_CONFIG.rules,holes:ADVISOR_CONFIG.holes.length});
  ok('7 Osprey advice uses Alex\'s profile (own 6 clubs at her own distances: v6.2 owner decision 19 Dec 2026, no -5% for a short miss), Falmouth rules + safe/right-miss margins, all 18 holes',cfgO&&cfgO.clubs.length===6&&cfgO.clubs.includes('Driver:195')&&cfgO.r.corridor_half_yd===15&&cfgO.r.reach_tolerance_yd===0&&cfgO.r.side_tolerance_pct===10&&cfgO.holes===18,cfgO);
  const advO=await simAdvice(p,[1,2,3,4,5,9,10,14,18]);
  ok('8 Osprey Shot Advisor recommends clubs from Alex\'s bag on simulated tees',advO.filter(Boolean).length>=7&&advO.filter(Boolean).every(c=>ALEX.bag.includes(c)||c==='56° Wedge'),advO);
  await NOSIM(p);await W(300);
  await p.evaluate(()=>{__play.goHole(1,true)});await W(300);await p.evaluate(()=>__play.setTab('score'));await W(200);await p.click('#sPlus');await p.click('#sPlus');await W(200);   // rc.5: the score is saved on each tap (no separate Save)
  R=JSON.parse(await LS(p,'falmouth_beta_v1:round'));
  ok('9 score saved on hole 1 (survives in storage)',R.holes[0].strokes===5,R.holes[0]);
  await p.click('#holesBtn');const menu=await p.locator('#holesMenu').innerText();
  ok('10 Osprey menu: My caddie · Alex, Send feedback, AI Caddie home; old "Remove golfer profile" gone',/My caddie · Alex/.test(menu)&&/Send feedback/.test(menu)&&/AI Caddie home/.test(menu)&&!/Remove golfer profile/.test(menu),menu);
  ok('10b course named on screen during play',/Osprey/.test(await p.textContent('.aicCourse')));
  await p.click('#holesMenu a[href="../"]');await W(500);
  ok('11 home after leaving: Resume Round · Falmouth Osprey (hole, tee, 1 of 18 scored)',/Resume Round · Falmouth Osprey[\s\S]*1 of 18 holes scored/.test(await p.textContent('#app')));
  // ---------- 3. second course while Osprey unfinished
  await p.click('text=Start a Round');await W(200);await p.click('[data-c="pocasset"]');await W(300);
  ok('12 starting elsewhere warns about the unfinished Osprey round (resume / keep / end / cancel)',/unfinished round at Falmouth Osprey/.test(await p.textContent('.sheet')));
  await p.click('.sheet >> text=keep the other round');await p.waitForURL(/pocasset\/\?start=1/);await W(1200);
  ok('13 Pocasset opens its tee choice; course named in the header',await p.evaluate(()=>document.getElementById('teeModal').classList.contains('open'))&&/Pocasset/.test(await p.textContent('.aicCourse')));
  await p.click('#teeGo');await W(500);
  const RP=JSON.parse(await LS(p,'pocasset_v6a:round'));
  ok('14 Pocasset round tagged with Alex; Osprey round untouched',RP&&RP.golfer===alexId&&RP.course==='pocasset'&&JSON.parse(await LS(p,'falmouth_beta_v1:round')).holes[0].strokes===5);
  const cfgP=await p.evaluate(()=>window.ADVISOR_CONFIG&&ADVISOR_CONFIG.clubs.map(c=>c.name+':'+c.full));
  ok('15 same profile on Pocasset (same clubs and distances as Osprey)',cfgP&&JSON.stringify(cfgP)===JSON.stringify(cfgO.clubs),{cfgP});
  await p.click('#holesBtn');const pm=await p.locator('#holesMenu').innerText();
  ok('16 Pocasset menu: My caddie · Alex, Send feedback, AI Caddie home',/My caddie · Alex/.test(pm)&&/Send feedback/.test(pm)&&/AI Caddie home/.test(pm),pm);
  await p.click('#menuClose');
  // ---------- 4. profile edit reflected on every course
  await p.goto(BASE+'welcome.html#profile');await W(300);await p.click('.hub button[data-go="s-dist"]');await p.click('#dist button[data-c="7-Iron"][data-d="5"]');await p.click('#distNext');await W(200);
  const seven=JSON.parse(await LS(p,'aic_golfers_v1')).golfers[alexId].clubs.find(c=>c.name==='7-Iron').full;
  const c7=[];for(const f of ['osprey/','talon/','pocasset/']){await p.goto(BASE+f+'?explore=1');await W(700);c7.push(await p.evaluate(()=>(ADVISOR_CONFIG.clubs.find(c=>c.name==='7-Iron')||{}).full))}
  ok('17 one edit (7-Iron +5) appears on Osprey, Talon and Pocasset',c7.every(v=>v===seven)   /* v6.2: saved distance used as entered */,{seven,c7});
  // ---------- 5. exploration isolation
  const before={o:await LS(p,'falmouth_beta_v1:round'),oh:await LS(p,'falmouth_beta_v1:history'),p:await LS(p,'pocasset_v6a:round'),ph:await LS(p,'pocasset_v6a:history')};
  await p.goto(BASE+'osprey/?explore=1');await W(800);
  const ex=await p.evaluate(()=>({R:__play.R(),tee:document.getElementById('teeModal').classList.contains('open'),rb:getComputedStyle(document.getElementById('tScore')).display   /* rc.6: SCORE is the bottom tab again */,sub:document.querySelector('.aicCourse').textContent}));
  ok('18 explore Osprey: no round shown (the active round is not touched), no Start Round, "exploring" label, Score tab = practice card (pilot, owner 23 Dec 2026: Flyover, Green and Score from home; was hidden)',(ex.R===null||ex.R.explore===true)&&!ex.tee&&ex.rb!=='none'&&/exploring/.test(ex.sub),ex);   // rc.5: same in-memory explore round as Pocasset (never saved: check 21)
  const advE=await simAdvice(p,[3,7,12]);
  ok('19 explore: simulated positions and personalised advice work',advE.filter(Boolean).length>=2,advE);
  await p.goto(BASE+'pocasset/?explore=1');await W(1200);
  ok('20 explore Pocasset: tee choice closed, only an in-memory explore round (never saved), practice Score tab shown, Finish hidden (owner 23 Dec 2026)',await p.evaluate(()=>!document.getElementById('teeModal').classList.contains('open')&&__play.R()&&__play.R().explore===true&&getComputedStyle(document.getElementById('tScore')).display!=='none'&&getComputedStyle(document.getElementById('finish')).display==='none'&&!!document.getElementById('aicPractice')));
  await p.evaluate(()=>{__play.setTab('score');document.getElementById('sPlus').click();document.getElementById('pPlus').click()});await W(200);   // practice scores: check 21 proves nothing is saved
  await p.evaluate(()=>{__play.goHole(5,true)});await W(300);
  const after={o:await LS(p,'falmouth_beta_v1:round'),oh:await LS(p,'falmouth_beta_v1:history'),p:await LS(p,'pocasset_v6a:round'),ph:await LS(p,'pocasset_v6a:history')};
  ok('21 exploring changed no round or history on any course (byte-identical)',JSON.stringify(before)===JSON.stringify(after));
  // ---------- 6. finish rounds: Osprey 18 complete, Talon 9 complete, Pocasset partial
  await p.goto(BASE+'osprey/');await W(900);if(await p.isVisible('#resumeGo'))await p.click('#resumeGo');
  await p.evaluate(()=>{const R=__play.R();R.holes.forEach((h,i)=>{h.strokes=__play.card.par[i]+1;h.putts=2;h.fairway=i%2?'hit':'left'})});
  ACCEPT=true;await p.evaluate(()=>document.getElementById('finish').click());await W(700);ACCEPT=false;
  ok('22 finishing a round offers Round History / AI Caddie home',/Round saved/.test(await p.textContent('.aicSheet').catch(()=>'')));
  await p.click('.aicSheet >> text=See it in Round History');await W(500);
  let hist=await p.locator('.rnd').allInnerTexts();
  ok('23 Round History: Osprey completed 90 (+18), and the Pocasset round in progress, newest first',hist.length===2&&/Pocasset[\s\S]*in progress/i.test(hist[0])&&/Falmouth Osprey[\s\S]*completed[\s\S]*90[\s\S]*\+18 · 18\/18/i.test(hist[1]),hist);
  await p.click('.rnd >> nth=1');await W(200);const det=await p.textContent('.sheet');
  ok('24 round detail: holes, Out/In, putts 36, fairways 5/... recorded',/Out/.test(det)&&/In/.test(det)&&/36/.test(det)&&/Fairways/.test(det),det.slice(0,300));
  await p.click('.sheet >> text=Close');
  await p.goto(BASE+'talon/?start=1');await W(900);await p.click('#teeGo');await W(400);
  await p.evaluate(()=>{const R=__play.R();R.holes.forEach((h,i)=>{h.strokes=__play.card.par[i];h.putts=2})});ACCEPT=true;await p.evaluate(()=>document.getElementById('finish').click());await W(500);ACCEPT=false;
  const tal=JSON.parse(await LS(p,'talon_beta_v1:history'));
  ok('25 Talon 9-hole round saved with 9 holes, tagged Alex',tal.length===1&&tal[0].holes.length===9&&tal[0].golfer===alexId);
  await p.goto(BASE+'pocasset/');await W(1200);
  await p.evaluate(()=>{const R=__play.R();for(let i=0;i<3;i++)R.holes[i].strokes=5});ACCEPT=true;await p.evaluate(()=>{document.getElementById('finish').click()});await W(700);ACCEPT=false;
  const ph=JSON.parse(await LS(p,'pocasset_v6a:history')||'[]');
  ok('26 Pocasset round finished early is kept as a partial round',ph.length>=1&&ph[ph.length-1].holes.filter(h=>h.strokes!=null).length===3,ph.length);
  await p.goto(BASE+'#stats');await W(400);const st=await p.textContent('#app');
  ok('27 statistics: 18-hole block (1 round, +18, best 90, putts 36, fairways %) and a separate 9-hole block (+0 → E); partial not included',/18-hole rounds[\s\S]*1[\s\S]*\+18[\s\S]*90[\s\S]*36[\s\S]*%/.test(st)&&/9-hole rounds[\s\S]*E/.test(st)&&/1 partial round is not included/.test(st),st.slice(0,900));
  // ---------- 7. second golfer: nothing mixed
  await p.goto(BASE+'welcome.html#profile');await W(300);await p.click('#addGolfer');await p.goBack();await onboard(p,SAM);await p.goto(BASE);await W(400);
  const samHome=await p.textContent('#app');
  ok('28 Sam: "Welcome back, Sam!", no Resume of Alex\'s rounds',/Welcome back, Sam!/.test(samHome)&&!/Resume Round/.test(samHome),samHome.slice(0,300));
  await p.goto(BASE+'#history');await W(300);
  ok('29 Sam\'s Round History is empty (Alex\'s rounds not shown)',(await p.locator('.rnd').count())===0&&/No rounds yet/.test(await p.textContent('#app')));
  await p.goto(BASE+'#stats');await W(300);ok('30 Sam\'s statistics: empty state',/No completed rounds yet/.test(await p.textContent('#app')));
  // another golfer's unfinished round on the same course is never overwritten silently
  await p.evaluate(()=>{localStorage.setItem('falmouth_beta_v1:round',JSON.stringify({id:'rX',date:'2026-12-12',tee:'Blue',hole:4,holes:Array.from({length:18},(_,i)=>({strokes:i<3?4:null,putts:null,fairway:'',notes:'',pin:''})),golfer:AIC_GOLFERS.list().find(g=>g.golfer==='Alex').id,course:'osprey'}))});
  await p.goto(BASE+'#pick/start');await W(300);await p.click('[data-c="osprey"]');await W(300);
  ok('31 Sam starting Osprey sees "Alex has an unfinished round here" (no resume option for Sam)',/Alex has an unfinished round here/.test(await p.textContent('.sheet'))&&!/Resume that round/.test(await p.textContent('.sheet')));
  await p.click('.sheet >> text=End their round');await p.waitForURL(/osprey/);await W(600);
  const oh=JSON.parse(await LS(p,'falmouth_beta_v1:history'));
  ok('32 Alex\'s round moved to Alex\'s history as partial (scores kept), Sam\'s tee choice opens',oh.some(r=>r.id==='rX'&&r.golfer!==undefined&&r.holes[2].strokes===4&&/ended from AI Caddie home/.test(r.note))&&await p.evaluate(()=>document.getElementById('teeModal').classList.contains('open')));
  // ---------- 8. older rounds without a golfer (pilot.2 / earlier Falmouth beta)
  await p.evaluate(()=>{const H=JSON.parse(localStorage.getItem('pocasset_v6a:history')||'[]');H.push({id:'old1',date:'2026-12-10',tee:'Green',hole:18,finished:'2026-12-10T20:00:00Z',holes:Array.from({length:18},()=>({strokes:5,putts:2,fairway:'',notes:'',pin:''}))});localStorage.setItem('pocasset_v6a:history',JSON.stringify(H))});
  await p.goto(BASE+'#history');await W(300);
  ok('33 an older unlinked round is listed separately, not in Sam\'s rounds',/not linked to a golfer \(1\)/.test(await p.textContent('#app'))&&(await p.locator('.rnd').count())===1);
  await p.click('#claim');await p.click('#claim');await W(300);
  ok('34 "These are my rounds" (two taps) links it to Sam: now in Sam\'s history and statistics',(await p.locator('.rnd').count())===1&&!/not linked to a golfer \(/.test(await p.textContent('#app')));
  await p.goto(BASE+'#stats');await W(300);ok('35 Sam\'s statistics now count that 18-hole round (90, +18)',/18-hole rounds[\s\S]*90/.test(await p.textContent('#app')));
  // ---------- 9. back/forward, reload, storage failure
  await p.goto(BASE);await W(300);await p.click('text=Round History');await W(200);await p.goBack();await W(300);
  ok('36 browser Back returns from Round History to home',/Start a Round/.test(await p.textContent('#app')));
  await p.reload();await W(400);ok('37 reload keeps the golfer (Sam)',/Welcome back, Sam!/.test(await p.textContent('#app')));
  const sf=await p.evaluate(()=>{localStorage.setItem('talon_beta_v1:round',JSON.stringify({id:'t1',holes:Array.from({length:9},()=>({strokes:4})),tee:'White'}));const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(/history/.test(k))throw new Error('quota');return o.call(this,k,v)};
    const r=__home.endRound(AIC_COURSES[1],'x');Storage.prototype.setItem=o;return {r,still:!!localStorage.getItem('talon_beta_v1:round')}});
  ok('38 storage failure while ending a round: reported, round not deleted',sf.r===false&&sf.still,sf);
  await p.evaluate(()=>localStorage.removeItem('talon_beta_v1:round'));
  // ---------- 10. every hole loads on every course (explore)
  for(const c of C){await p.goto(BASE+c.folder+'/?explore=1');await W(900);const bad=[];
    for(let h=1;h<=c.holes;h++){await p.evaluate(n=>__play.goHole(n,true),h);let okH=false;for(let t=0;t<25&&!okH;t++){await W(120);okH=await p.evaluate(n=>!!(__play.S.hd&&__play.S.hd.n===n&&__play.S.hd.data)&&!!document.getElementById('img').getAttribute('src'),h)}if(!okH)bad.push(h)}
    ok('39 '+c.name+': all '+c.holes+' holes load (hole data + flyover picture)',!bad.length,bad)}
  // ---------- 11. analytics names
  await p.goto(BASE);await W(300);const cat=await p.evaluate(()=>AICaddieAnalytics.EVENTS),src=['index.html','aic-course.js','welcome.html'].map(f=>fs.readFileSync(path.join(DIR,f),'utf8')).join('\n');
  const used=[...src.matchAll(/AN\('([a-z0-9-]+)'/g)].map(m=>m[1]);
  ok('40 every analytics name used by home/course integration is in the fixed catalogue; pick-<course> only for registry ids',used.every(u=>cat.includes(u)||/^(onboard-skip-|view-|adv-o|error-|pick-|explore-hole-)/.test(u))&&await p.evaluate(()=>{AICaddieAnalytics.state='on';window.goatcounter={count:()=>{}};return AICaddieAnalytics.event('pick-start-osprey')&&!AICaddieAnalytics.event('pick-start-evil')&&!AICaddieAnalytics.event('name-alex')}),used.filter(u=>!cat.includes(u)));
  // ---------- 12. screen sizes
  for(const dev of ['iPhone SE','iPhone 13','Pixel 7','iPad Mini','Desktop Chrome']){const [cx,px]=await mk(dev);await px.goto(BASE);await W(300);await px.click('#guest');await W(300);await px.evaluate(()=>{location.hash='home'});await W(300);
    const m=await px.evaluate(()=>({over:document.documentElement.scrollWidth>innerWidth+1,small:[...document.querySelectorAll('.btn,.menu')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<44).length,txt:document.getElementById('app').textContent}));
    ok('41 '+dev+': guest home fits (no sideways scroll), touch targets ≥44 px',!m.over&&!m.small&&/Welcome!/.test(m.txt),m);
    await px.goto(BASE+'osprey/?explore=1');await W(800);const ov=await px.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);ok('41b '+dev+': Osprey page fits',!ov);await cx.close()}
  // ---------- 13. offline after preparation (service worker), cache isolation
  {const ctx=await b.newContext({...devices['iPhone 13']});const q=await ctx.newPage();q.on('pageerror',e=>errs.push(String(e)));
    await q.goto(BASE);await q.evaluate(async()=>{const c=await caches.open('pcv3-prod-v5160-keepme');await c.put('/x',new Response('prod'));localStorage.setItem('aic_welcomed_v1','1')});
    await q.evaluate(()=>navigator.serviceWorker.register('sw.js'));await q.evaluate(()=>navigator.serviceWorker.ready);await W(500);await q.reload();await W(500);
    await onboard(q,ALEX);await q.goto(BASE+'#offline');await W(500);
    await q.click('[data-off="talon"] [data-dl]');await q.waitForFunction(()=>/Ready for offline|failed/.test(document.querySelector('[data-off="talon"] [data-st]').textContent),null,{timeout:120000});
    ok('42 Prepare for offline: Talon downloaded (ready)',/Ready for offline/.test(await q.textContent('[data-off="talon"] [data-st]')));
    await ctx.setOffline(true);
    await q.goto(BASE);await W(500);const offHome=await q.textContent('#app').catch(()=>'');
    ok('43 offline: home opens with the golfer',/Welcome back, Alex!/.test(offHome),offHome.slice(0,200));
    await q.goto(BASE+'talon/?start=1');await W(1500);
    const t1=await q.evaluate(()=>({tee:document.getElementById('teeModal').classList.contains('open'),cfg:!!window.ADVISOR_CONFIG}));
    await q.click('#teeGo');await W(400);
    const holesOff=[];for(let h=1;h<=9;h++){await q.evaluate(n=>__play.goHole(n,true),h);let okH=false;for(let t=0;t<25&&!okH;t++){await W(120);okH=await q.evaluate(n=>!!(__play.S.hd&&__play.S.hd.n===n&&__play.S.hd.data)&&document.getElementById('img').complete&&document.getElementById('img').naturalWidth>0,h)}holesOff.push(okH)}
    ok('44 offline: Talon opens, starts a round with the golfer\'s advice, all 9 holes and pictures load',t1.tee&&t1.cfg&&holesOff.every(Boolean),{t1,holesOff});
    await q.evaluate(()=>{__play.setTab('score')});await W(200);await q.click('#sPlus');await q.reload();await W(1200);
    ok('45 offline: score survives a reload; round resumes',await q.evaluate(()=>{const R=JSON.parse(localStorage.getItem('talon_beta_v1:round'));return R&&R.holes.some(h=>h.strokes!=null)}));
    await ctx.setOffline(false);
    const cn=await q.evaluate(()=>caches.keys());
    ok('46 caches: only this build\'s cache prefix (aic-mc-*, test builds aic-mct-*) created by the app; a Pocasset production cache is left untouched',cn.includes('pcv3-prod-v5160-keepme')&&cn.filter(k=>k!=='pcv3-prod-v5160-keepme').every(k=>k.indexOf(CP)===0),cn);
    const scope=await q.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r.scope));
    ok('47 service worker scope is the AI Caddie folder only',/\/pocasset-caddie-v3\/ai-caddie\/$/.test(scope),scope);
    await ctx.close()}
  const real=errs.filter(e=>!/goatcounter|ResizeObserver/.test(e));
  ok('48 no page errors',!real.length,real.slice(0,5));
  console.log((n-fails)+'/'+n+' passed');await b.close();srv.close();process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
