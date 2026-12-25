// v6.3 pilot-readiness sprint, Phase B (20 Dec 2026): par-3 views, navigation exits, custom clubs and golfer-named clubs,
// round history management. Runs on a multi-course build: MC_DIR=<build> node tests/test_v63_phaseb.js
// Recommendations are not touched by Phase B; the platform release gate proves that separately.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const DIR=path.resolve(process.env.MC_DIR||'/tmp/pb/ai-caddie'),PORT=8897,BASE='http://localhost:'+PORT+'/pocasset-caddie-v3/ai-caddie/';
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).slice('/pocasset-caddie-v3/ai-caddie'.length);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d).slice(0,600)))};const W=ms=>new Promise(r=>setTimeout(r,ms));
const COURSES=(()=>{const s=fs.readFileSync(path.join(DIR,'courses.js'),'utf8');return JSON.parse(s.slice(s.indexOf('['),s.lastIndexOf(']')+1))})();
const J=JSON.stringify,SCHEMA='ai-caddie-platform/golfer-profile@1';
// a golfer whose pitching wedge is called "W", with preferences that name clubs (none of the owner's private data)
const DANA={schema:SCHEMA,id:'g_dana',golfer:'Dana',answers:2,updated:'2026-12-20T10:00:00Z',strategy:'balanced',tendencies:{miss:['notsure']},
  clubs:[{name:'Driver',full:[215,225],tee_only:true},{name:'5-Hybrid',full:185},{name:'7-Iron',full:145},{name:'8-Iron',full:135},{name:'9-Iron',full:125},
    {name:'W',full:110,three_quarter:85,half:55,quarter:30,estimated_swings:['three_quarter','half','quarter']},{name:'52°',full:90,quarter:[10,20]},{name:'56°',full:70}],
  preferences:{reliable_swaps:[{instead_of:'Driver',use:'5-Hybrid',when:'off the tee'}],favoured_clubs:['8-Iron'],
    approach_layup:{enabled:true,min_distance_yd:150,highly_preferred:['8-Iron'],preferred:['5-Hybrid'],avoid_unless_necessary:['7-Iron']},
    short_game:{below_yd:90,tight_lie_club:'52°',tight_lie_avoid:['56°'],prefer_partial_over_full:true}},
  course_strategy:{pocasset:{exclude_clubs:[],holes:{'2':{go_for_green_within_yd:130}}}}};
const store=g=>({schema:'ai-caddie-platform/golfer-store@1',active:g.id,golfers:{[g.id]:g}});
const seed=(p,g,extra)=>p.evaluate(([s,x])=>{localStorage.clear();localStorage.setItem('aic_golfers_v1',JSON.stringify(s));localStorage.setItem('aic_welcomed_v1','1');Object.keys(x||{}).forEach(k=>localStorage.setItem(k,JSON.stringify(x[k])))},[store(g),extra||{}]);
// v6.2 par-4/5 rule, copied verbatim, to prove the par 4/5 behaviour is unchanged
function oldAuto(par,c,cur){if(par===3)return 'tee';var v=c>300?'tee':c>=200?'mid':'approach',H=10;
  if(cur==='tee'&&v==='mid'&&c>300-H)v='tee';else if(cur==='mid'&&v==='tee'&&c<=300+H)v='mid';else if(cur==='mid'&&v==='approach'&&c>=200-H)v='mid';else if(cur==='approach'&&v==='mid'&&c<200+H)v='approach';return v}
(async()=>{const b=await chromium.launch(),errs=[];
 const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e)));p.on('dialog',d=>d.dismiss());
 await p.goto(BASE);await seed(p,DANA);
 // ---------- A. par 3 views
 for(const f of ['pocasset','osprey','talon']){await p.goto(BASE+f+'/?explore=1');await W(1400);
  const pars=COURSES.find(x=>x.id===f).par;
  const res=await p.evaluate(pars=>{const A=__play.autoViewFor,o={p45:[],p3:[]};pars.forEach((par,i)=>{const h=i+1;
      if(par===3){for(const c of [5,30,60,90])o.p3.push([h,c,A(h,c,null)]);o.p3.push([h,999,A(h,999,null)])}
      else for(const c of [20,150,190,195,205,250,295,305,320,450,600])for(const cur of [null,'tee','mid','approach'])o.p45.push([par,c,cur,A(h,c,cur)])});return o},pars);
  const bad=res.p45.filter(([par,c,cur,v])=>v!==oldAuto(par,c,cur));
  ok(f+' A1 par 4/5 automatic views identical to v6.2 ('+res.p45.length+' cases)',res.p45.length>100&&!bad.length,bad.slice(0,4));
  ok(f+' A2 par 3: Tee View from the tee, Approach once the golfer is close to the green',res.p3.length>=5&&res.p3.every(([h,c,v])=>c===999?v==='tee':c<=60?v==='approach':true),res.p3);
  const h3=pars.indexOf(3)+1;await p.evaluate(n=>__play.goHole(n,true),h3);await W(900);
  const tee=await p.evaluate(()=>({v:(__play.S.view||__play.S.vstate),btn:(document.getElementById('nextView')||document.getElementById('viewBtn')).textContent}));
  ok(f+' A3 par 3 (hole '+h3+') opens in Tee View and the view button offers Approach, never Fairway',/tee|fly/.test(tee.v)&&/Approach/.test(tee.btn)&&!/Fairway/.test(tee.btn),tee);
  const i60=await p.evaluate(()=>[...document.querySelectorAll('#presets button')].findIndex(x=>/60 yd out/.test(x.textContent)));
  if(i60>=0){await p.evaluate(i=>document.querySelectorAll('#presets button')[i].click(),i60);await W(800);
   const a=await p.evaluate(()=>({v:(__play.S.view||__play.S.vstate),z:__play.S.box?__play.S.box.z:1}));
   ok(f+' A4 par 3 at 60 yd: Approach view, zoomed in on the green',a.v==='approach'&&a.z>1.2,a)}}
 // ---------- D. golfer-defined names
 for(const f of ['pocasset','osprey']){await p.goto(BASE+f+'/?explore=1');await W(1300);
  const names=await p.evaluate(()=>ADVISOR_CONFIG.clubs.map(x=>x.name));
  ok(f+' D1 advisor clubs carry the golfer\'s names (W, not PW)',names.includes('W')&&!names.includes('PW'),names)}
 await p.goto(BASE+'pocasset/?explore=1');await W(1300);let seenW='';
 for(const h of [5,1,9,4]){await p.evaluate(n=>__play.goHole(n,true),h);await W(800);const box=await p.locator('#stage').boundingBox();
  for(const fy of [.3,.22,.38,.45]){await p.mouse.click(box.x+box.width*.5,box.y+box.height*fy);await W(300);const t=await p.evaluate(()=>[document.getElementById('advC1').textContent,document.getElementById('advC2').textContent].join('|'));if(/(^|\|)W( ·|$|\|)/.test(t)){seenW=t;break}}if(seenW)break}
 ok('D2 Shot Advisor bar shows "W" (never "PW") when the wedge is recommended',!!seenW&&!/PW/.test(seenW),seenW);
 await p.goto(BASE+'welcome.html#profile');await W(500);const hub=await p.textContent('#hBagList');
 ok('D3 My caddie lists W as W',/W110 yd/.test(hub)&&!/PW|wedge\)/.test(hub),hub);
 await p.click('.hub button[data-go="s-dist"]');await W(200);await p.click('#distNext');await W(300);
 await p.click('.hub button[data-go="s-adv"]');await W(200);await p.click('#advSave');await W(300);
 const g1=await p.evaluate(()=>AIC_GOLFERS.get());
 ok('D4 saving distances and advanced preferences keeps every club exactly (names, ranges, ¾ ½ ¼, estimate marks)',J(g1.clubs)===J(DANA.clubs),g1.clubs);
 const link=await p.evaluate(()=>AIC_GOLFERS.exportLink());
 const c2=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});const p2=await c2.newPage();await p2.goto(BASE+'welcome.html#import');await W(300);
 await p2.fill('#code',link);await p2.click('#doImport');await W(900);const g2=await p2.evaluate(()=>AIC_GOLFERS.get());
 ok('D5 export → import on another browser keeps the names and swings',g2&&J(g2.clubs)===J(DANA.clubs),g2&&g2.clubs);await c2.close();
 // rename W → "Pitch": every preference follows; distances and advice inputs otherwise identical
 await seed(p,DANA);await p.goto(BASE+'pocasset/?explore=1');await W(1200);const cfgA=await p.evaluate(()=>JSON.stringify(ADVISOR_CONFIG));
 await p.goto(BASE+'welcome.html#profile');await W(400);await p.click('.hub button[data-go="s-dist"]');await W(200);
 for(const [a,z] of [['W','Pitch'],['8-Iron','8i'],['52° Wedge','Fifty-two']]){await p.click('button.ed[data-ren="'+a+'"]');await p.fill('.nm input',z);await p.press('.nm input','Enter');await W(150)}
 await p.click('#distNext');await W(300);const g3=await p.evaluate(()=>AIC_GOLFERS.get());
 ok('D6 rename keeps distances/swings and updates every preference that named the club',J(g3.clubs.find(x=>x.name==='Pitch'))===J(Object.assign({},DANA.clubs[5],{name:'Pitch'}))&&
   J(g3.preferences.favoured_clubs)===J(['8i'])&&J(g3.preferences.approach_layup.highly_preferred)===J(['8i'])&&g3.preferences.short_game.tight_lie_club==='Fifty-two'&&g3.clubs.length===8,g3);
 await p.goto(BASE+'pocasset/?explore=1');await W(1200);const cfgB=await p.evaluate(()=>JSON.stringify(ADVISOR_CONFIG));
 const back=cfgB.replace(/"Pitch"/g,'"W"').replace(/"8i"/g,'"8-Iron"').replace(/"Fifty-two"/g,'"52° Wedge"');
 {let i=0;while(i<back.length&&back[i]===cfgA[i])i++;ok('D7 advisor configuration after renaming = before, except the names',back===cfgA,{a:cfgA.slice(i-80,i+200),b:back.slice(i-80,i+200)})}
 // ---------- C. custom clubs (onboarding + My caddie)
 await p.evaluate(()=>{localStorage.clear();localStorage.setItem('aic_welcomed_v1','1')});await p.goto(BASE+'welcome.html#setup');await W(400);
 await p.fill('#name','Kim');await p.click('#meNext');await W(200);
 for(const cl of ['Driver','7-Iron','PW'])await p.click('#bag .chip[data-c="'+cl+'"]');
 await p.fill('#cName','Gap');await p.selectOption('#cKind','wedge');await p.fill('#cLoft','50');await p.click('#cAdd');await W(150);
 await p.fill('#cName','pw');await p.click('#cAdd');const dup=await p.textContent('#cMsg');
 await p.fill('#cName','2-Iron');await p.selectOption('#cKind','iron');await p.click('#cAdd');await W(150);
 await p.click('#bagNext');await W(200);await p.click('#confAll');await p.click('#distNext');await W(200);await p.click('#prefNext');await W(400);
 const k=await p.evaluate(()=>AIC_GOLFERS.get());const gap=k&&k.clubs.find(x=>x.name==='Gap');
 ok('C1 onboarding: custom clubs saved with the golfer\'s name, type and loft; duplicates refused',gap&&gap.kind==='wedge'&&gap.loft===50&&gap.custom===true&&k.clubs.some(x=>x.name==='2-Iron'&&x.kind==='iron')&&/already/.test(dup)&&k.clubs.length===5,{k,dup});
 await p.goto(BASE+'welcome.html#profile');await W(300);await p.click('.hub button[data-go="s-adv"]');await W(200);
 const wl=await p.$$eval('#wedgeBox .wedge span',e=>e.map(x=>x.textContent));
 await p.fill('#wedgeBox input[data-c="Gap"][data-w="q"]','25');await p.dispatchEvent('#wedgeBox input[data-c="Gap"][data-w="q"]','change');
 await p.fill('#wedgeBox input[data-c="Gap"][data-w="half"]','42');await p.dispatchEvent('#wedgeBox input[data-c="Gap"][data-w="half"]','change');await p.click('#advSave');await W(300);
 const gap2=await p.evaluate(()=>AIC_GOLFERS.get().clubs.find(x=>x.name==='Gap'));
 ok('C2 partial swings (¾ ½ ¼; one number each from rc.8) can be set for a custom wedge',wl.includes('Gap')&&gap2.quarter===25&&gap2.half===42,{wl,gap2});
 await p.click('.hub button[data-go="s-bag"]');await W(200);await p.fill('#cName','Chipper');await p.click('#cAdd');await p.click('#bagNext');await W(300);
 const k2=await p.evaluate(()=>AIC_GOLFERS.get().clubs.map(x=>x.name));
 ok('C3 My caddie › Bag: add a custom club later without repeating onboarding',k2.includes('Chipper')&&k2.length===6,k2);
 await p.goto(BASE+'osprey/?explore=1');await W(1200);const kc=await p.evaluate(()=>ADVISOR_CONFIG.clubs.map(x=>x.name+':'+JSON.stringify(x.full)));
 ok('C4 custom clubs reach the Shot Advisor with their distances',kc.some(x=>/^Gap:\d+/.test(x))&&kc.some(x=>/^2-Iron:\d+/.test(x)),kc);
 // ---------- B. navigation: every welcome screen has a way out
 await seed(p,DANA);
 for(const h of ['#copy','#import','#feedback','#advanced','#profile']){await p.goto('about:blank');await p.goto(BASE+'welcome.html'+h);await W(400);
  const s=await p.evaluate(()=>{const sec=[...document.querySelectorAll('section')].find(x=>!x.hidden);const bk=document.getElementById('back');
    return {id:sec.id,back:getComputedStyle(bk).visibility,exit:!!sec.querySelector('[data-exit],a.btn')}});
  await p.click('#back');await W(500);const u=p.url();
  ok('B1 '+h+' opened directly: Back is visible'+(s.id==='s-profile'?'':' plus a Done/Cancel button')+' and leaves the screen ('+u.replace(BASE,'')+')',s.back==='visible'&&s.exit&&u!==BASE+'welcome.html'+h,{s,u})}
 await p.goto(BASE+'pocasset/?explore=1');await W(1200);await p.evaluate(()=>{location.href='../welcome.html#feedback'});await W(400);await p.click('#fbSend').catch(()=>{});await p.click('section:not([hidden]) [data-exit]');await W(800);
 ok('B2 Send feedback from a course: Done returns to that course page',/\/pocasset\//.test(p.url()),p.url());
 await p.goto(BASE);await W(300);await p.click('[data-menu]');await p.click('text=Backup my caddie');await W(500);await p.click('section:not([hidden]) [data-exit]');await W(700);
 ok('B3 Menu › Backup my caddie (the reported dead end): Done returns to AI Caddie home',/ai-caddie\/(#.*)?$/.test(p.url())&&!/welcome/.test(p.url()),p.url());
 // ---------- F. round history
 const mk=(date,tee,sc,g)=>({date,tee,started:date+'T13:00:00Z',finished:date+'T17:00:00Z',golfer:g,holes:sc.map(s=>({strokes:s,putts:2}))});
 const R1=mk('2026-11-02','Green',Array(18).fill(5),'g_dana'),R2=Object.assign(mk('2026-11-20','Green',Array(18).fill(4),'g_dana'),{course:'pocasset'}),R3=mk('2026-11-25','White',Array(18).fill(6),'g_dana');
 const SIX={'pocasset_v6a:history':[R1,R2],'falmouth_beta_v1:history':[R3]};
 await p.goto(BASE);await seed(p,DANA,SIX);const snap=()=>p.evaluate(()=>Object.keys(localStorage).filter(k=>/history|round$/.test(k)).sort().map(k=>k+'='+localStorage.getItem(k)).join('\n'));const s0=await snap();
 for(const u of ['','#history','#stats','welcome.html#profile','osprey/?explore=1','talon/?explore=1','pocasset/?explore=1','osprey/','pocasset/']){await p.goto(BASE+u);await W(u.includes('/')?1100:300)}
 await p.goto(BASE+'welcome.html#profile');await W(300);await p.click('.hub button[data-go="s-dist"]');await p.click('#distNext');await W(300);
 ok('R1 saved rounds and score history byte-identical after opening home, history, statistics, every course (explore and play pages) and saving the profile',(await snap())===s0&&s0.includes('pocasset_v6a:history'),s0.slice(0,200));
 await p.goto(BASE+'#history');await W(400);
 const chips=await p.$$eval('[data-f]',e=>e.map(x=>x.textContent));await p.click('[data-f="osprey"]');await W(300);const only=await p.$$eval('.rnd',e=>e.length);
 ok('F1 history: filter by course (All, Osprey, Pocasset)',J(chips)===J(['All courses','Osprey','Pocasset'])&&only===1,{chips,only});
 await p.click('[data-f=""]');await W(300);await p.click('.rnd >> nth=2');await W(300);await p.click('text=Edit round');await W(300);
 await p.fill('td input[data-h="0"][data-k="strokes"]','3');await p.fill('#eNote','birdie on 1');await p.click('.sheet .btn.pri');await W(400);
 let H=await p.evaluate(()=>JSON.parse(localStorage.getItem('pocasset_v6a:history')));
 ok('F2 edit: hole 1 score and a note saved; everything else in the round unchanged',H[0].holes[0].strokes===3&&H[0].note==='birdie on 1'&&!!H[0].edited&&J(H[0].holes.slice(1))===J(R1.holes.slice(1))&&H[0].date===R1.date&&H[0].started===R1.started&&J(H[1])===J(R2),H[0]);
 await p.fill('[data-f]','').catch(()=>{});await p.click('.rnd >> nth=2');await W(300);await p.click('.sheet >> text=Delete round');await W(300);
 const ask=await p.textContent('.sheet');await p.click('.sheet >> text=Keep it');await W(200);
 H=await p.evaluate(()=>JSON.parse(localStorage.getItem('pocasset_v6a:history')));
 ok('F3 delete asks for confirmation; "Keep it" changes nothing',/Delete this round\?/.test(ask)&&H.length===2,ask);
 await p.click('.rnd >> nth=2');await W(300);await p.click('.sheet >> text=Delete round');await W(300);await p.click('.sheet .btn.pri');await W(400);
 H=await p.evaluate(()=>JSON.parse(localStorage.getItem('pocasset_v6a:history')));const T=await p.evaluate(()=>JSON.parse(localStorage.getItem('aic_deleted_rounds_v1')));
 const txt=await p.textContent('#app');
 ok('F4 confirmed delete: round leaves history (others untouched) and is kept under Recently deleted',H.length===1&&J(H[0])===J(R2)&&T.length===1&&T[0].round.holes[0].strokes===3&&/Recently deleted \(1\)/.test(txt),{H:H.length,T});
 await p.click('[data-restore="0"]');await W(400);H=await p.evaluate(()=>JSON.parse(localStorage.getItem('pocasset_v6a:history')));
 ok('F5 restore brings the round back exactly; nothing else changed',H.length===2&&H.some(r=>r.note==='birdie on 1'&&r.holes[0].strokes===3)&&J(await p.evaluate(()=>JSON.parse(localStorage.getItem('falmouth_beta_v1:history'))))===J([R3])&&(await p.evaluate(()=>JSON.parse(localStorage.getItem('aic_deleted_rounds_v1')))).length===0,H);
 await p.goto(BASE+'#stats');await W(300);ok('F6 statistics still count the restored rounds',/Completed rounds/.test(await p.textContent('#app')));
 const real=errs.filter(e=>!/goatcounter/.test(e));ok('Z no page errors',!real.length,real.slice(0,4));
 console.log((n-fails)+'/'+n+' passed');await b.close();srv.close();process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
