// AI Caddie 6.3.0-rc.5 expanded release checks (owner RC4 QA assignment, 22 Dec 2026). Mobile browser automation (Chromium with
// the iPhone 13 device profile: viewport, touch, user agent; NOT Safari/WebKit and NOT a physical device).
//   MC_DIR=<built folder> [REF_PROFILE=<private owner profile json>] [OUT_DIR=<dir for screenshots + audit json>] node tests/test_mc_rc5.js
// Covers: every course launches from the home screen on the same course page; all 45 holes load (picture, yardages, no errors);
// navigation is the same on every course; tee choice positions the simulated golfer (Talon Hole 8 provisional tees); three
// substantially different bags keep their distances; short game 5-100 yd on all three courses (no generic message, golfer's own
// clubs, tight lie vs rough, tight-lie club, avoided clubs); automatic views; CURRENT / INDEPENDENT greens (inventory of 45 greens);
// live GPS and simulation; scoring and history on 9 and 18 holes; rounds saved by the older Falmouth page still open; offline file
// lists; switching golfers and guest; analytics and feedback links; no development wording on playing screens; screenshots.
const AP=process.env.ANALYTICS_PREFIX||'aic-',IND=process.env.EXPECT_INDEP!=='0';   // pilot build (owner 23 Dec 2026): no INDEPENDENT maps
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const DIR=path.resolve(process.env.MC_DIR||'/tmp/mc/ai-caddie'),PORT=8895,ROOTP='/pocasset-caddie-v3/ai-caddie/',BASE='http://localhost:'+PORT+ROOTP;
const OUT=process.env.OUT_DIR||'/tmp/mc_rc5_out';fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(!p.startsWith(ROOTP.slice(0,-1))){r.writeHead(404);return r.end()}
  p=p.slice(ROOTP.length-1);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,900)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
const COURSES=[{id:'osprey',holes:18,prefix:'falmouth_beta_v1:',tees:['Blue','White','Red'],def:'White'},{id:'talon',holes:9,prefix:'talon_beta_v1:',tees:['Blue','White','Red'],def:'White'},
  {id:'pocasset',holes:18,prefix:'pocasset_v6a:',tees:['Green','Blue','Gold','White','Bronze','Silver'],def:'Green'}];
const G=(id,name,clubs,sg,extra)=>Object.assign({id,golfer:name,schema:'ai-caddie-platform/golfer-profile@1',migrations:['v6.2-repair'],updated:'2026-12-22T08:00:00.000Z',distances_are:'typical playing yards',clubs,preferences:sg?{short_game:sg}:{}},extra||{});
// three substantially different bags (synthetic; no real golfer's data in this public test)
const SHORT=G('g_short','Short hitter',[{name:'Driver',full:190,tee_only:true},{name:'5-Wood',full:160},{name:'6-Hybrid',full:140},{name:'7-Iron',full:120},{name:'9-Iron',full:100},{name:'PW',full:85},{name:'56° Wedge',full:70}],
  {below_yd:70,tight_lie_club:'PW',tight_lie_avoid:['56° Wedge'],prefer_partial_over_full:true});
const LONG=G('g_long','Long hitter',[{name:'Driver',full:[270,285],tee_only:true},{name:'3-Wood',full:245},{name:'4-Iron',full:215},{name:'5-Iron',full:200},{name:'6-Iron',full:188},{name:'7-Iron',full:175},{name:'8-Iron',full:162},{name:'9-Iron',full:150},{name:'PW',full:138},
  {name:'50° Wedge',full:125,three_quarter:105,half:80,quarter:50},{name:'54° Wedge',full:110,three_quarter:90,half:65,quarter:40},{name:'58° Wedge',full:95,three_quarter:[70,75],half:50,quarter:[20,25]}],
  {below_yd:100,tight_lie_club:'54° Wedge',tight_lie_avoid:['58° Wedge'],prefer_partial_over_full:true});
const NOSG=G('g_nosg','No chip club',SHORT.clubs.map(c=>Object.assign({},c)),null);
let OWNER=null;try{OWNER=JSON.parse(fs.readFileSync(process.env.REF_PROFILE||path.join(__dirname,'..','..','ai-caddie-platform','players','owner.profile.json'),'utf8'));delete OWNER.reference_profile;Object.assign(OWNER,{id:'g_ref',golfer:'Me',updated:'2026-12-19T00:00:00.000Z'})}catch(e){}
const store=(gs,active)=>JSON.stringify({schema:'ai-caddie-platform/golfer-store@1',active:active||gs[0].id,golfers:Object.fromEntries(gs.map(g=>[g.id,g])),migrations:['v6.2-repair']});
const cn=s=>/^\d{2}°$/.test(s)?s+' Wedge':s;
let b;
async function ctxFor(gs,active,extra){const c=await b.newContext(Object.assign({},devices['iPhone 13'],{geolocation:{latitude:41.6,longitude:-70.6},permissions:['geolocation']}));
  await c.addInitScript(([s,x])=>{if(!sessionStorage.getItem('seeded')){localStorage.clear();if(s)localStorage.setItem('aic_golfers_v1',s);localStorage.setItem('aic_welcomed_v1','1');localStorage.setItem('aic_maps_note_v1','1');for(const k in x||{})localStorage.setItem(k,x[k]);sessionStorage.setItem('seeded','1')}},[gs?store(gs,active):null,extra||{}]);return c}
async function open(c,course){const pg=await c.newPage();pg._errs=[];pg.on('pageerror',e=>pg._errs.push(e.message));await pg.goto(BASE+course+'/');await pg.waitForFunction(()=>window.__play&&window.__play.HD,null,{timeout:15000});
  if(!(await pg.evaluate(()=>!!__play.R()))){await pg.click('#teeGo');await pg.waitForFunction(()=>!!__play.R())}return pg}
async function hole(pg,n){await pg.evaluate(n=>__play.goHole(n,true),n);await pg.waitForFunction(n=>__play.HD[n]&&__play.HD[n].hole&&__play.S.hd&&__play.S.hd.data,n,{timeout:15000});await W(150)}
const shot=(pg,name)=>pg.screenshot({path:path.join(OUT,name+'.png')});
(async()=>{b=await chromium.launch();
// ---- 1. every course launches from the home screen on the same course page
{const c=await ctxFor([LONG]);const pg=await c.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  for(const C of COURSES){await pg.goto(BASE+'#pick');await W(400);const card=pg.locator('[data-course="'+C.id+'"], a[href*="'+C.id+'/"]').first();
    if(await card.count())await card.click();else await pg.goto(BASE+C.id+'/');await pg.waitForFunction(()=>window.__play&&window.__play.HD,null,{timeout:15000});
    const s=await pg.evaluate(()=>({id:(window.AIC_COURSE||{}).id,menu:(document.getElementById('holesBtn')||{}).textContent,score:!!document.getElementById('tScore')   /* rc.6: bottom SCORE tab */,gps:!!document.getElementById('srcTag'),roundBtn:!!document.getElementById('roundBtn'),
      scripts:[...document.scripts].map(s=>s.getAttribute('src')).filter(Boolean).map(s=>s.split('?')[0]),ver:document.documentElement.dataset.ver}));
    ok('1 '+C.id+': launches the unified course page (Menu, Score, GPS; no older Falmouth Start Round page), version '+s.ver,s.id===C.id&&s.menu==='Menu'&&s.score&&s.gps&&!s.roundBtn&&s.scripts.includes('v6ui.js')&&s.scripts.includes('advisor.js'),s)}
  ok('1 no page errors while launching courses',errs.length===0,errs);await c.close()}
// ---- 2. all 45 holes load; navigation identical; prev/next limits
const nav={};
for(const C of COURSES){const c=await ctxFor([LONG]);const pg=await open(c,C.id);const bad=[];
  for(let h=1;h<=C.holes;h++){await hole(pg,h);const r=await pg.evaluate(()=>{const i=document.getElementById('img');return {ok:i&&i.complete&&i.naturalWidth>0,c:document.getElementById('yC').textContent,par:document.getElementById('par').textContent,hn:document.getElementById('hn').textContent}});
    if(!r.ok){await W(800);r.ok=await pg.evaluate(()=>{const i=document.getElementById('img');return i.complete&&i.naturalWidth>0})}
    if(!r.ok||r.hn!==String(h)||!/PAR [345]/.test(r.par)||!/^\d+$/.test(r.c))bad.push([h,r])}
  ok('2 '+C.id+': all '+C.holes+' holes load (flyover picture, hole number, par, simulated centre yardage)',bad.length===0,bad);
  nav[C.id]=await pg.evaluate(n=>{__play.goHole(1,true);const H=()=>+document.getElementById('hn').textContent;document.getElementById('prev').click();const a=H()===n;__play.goHole(n,true);document.getElementById('next').click();const z=H()===1;
    return {ids:['holesBtn','tScore','srcTag','prev','nextView','next','cardBtn','advBar','simBtn'].filter(i=>document.getElementById(i)),firstPrev:a,lastNext:z,views:Object.keys(window.__play).includes('autoViewFor')}},C.holes);
  ok('2 '+C.id+': Prev on Hole 1 opens Hole '+C.holes+', Next on Hole '+C.holes+' opens Hole 1 (PILOT-006)',nav[C.id].firstPrev&&nav[C.id].lastNext,nav[C.id]);
  ok('2 '+C.id+': no page errors on any hole',pg._errs.length===0,pg._errs);await c.close()}
ok('2 navigation controls identical on all three courses',JSON.stringify(nav.osprey.ids)===JSON.stringify(nav.talon.ids)&&JSON.stringify(nav.talon.ids)===JSON.stringify(nav.pocasset.ids),nav);
// ---- 3. tee choice positions the simulated golfer; Talon Hole 8 provisional tees
{const c=await ctxFor([LONG]);const pg=await open(c,'talon');await hole(pg,8);const res={};
  for(const t of ['Blue','White','Red']){await pg.click('#cardBtn');await pg.click('#teeList button[data-t="'+t+'"]');await pg.click('#teeGo');await W(500);
    res[t]=await pg.evaluate(()=>({c:+document.getElementById('yC').textContent,tee:__play.R().tee,label:__play.S.meLabel,status:document.getElementById('gpsStatus').textContent}))}
  ok('3 Talon Hole 8: Blue/White/Red each place the simulated golfer on that tee (centre within 3 yd of 350/330/325)',Math.abs(res.Blue.c-350)<=3&&Math.abs(res.White.c-330)<=3&&Math.abs(res.Red.c-325)<=3,res);
  ok('3 Talon Hole 8: no "tee not mapped" warning, position not shown as surveyed',Object.values(res).every(r=>!/not mapped/.test(r.status)&&/approximate/.test(r.label)),res);
  const tp=await pg.evaluate(()=>__play.HD[8].D.hole.tee_positions.map(t=>[t.tee_set,t.measured_yards,t.provisional]));
  ok('3 Talon Hole 8 tee records: Blue 350, White 330, Red 325, marked provisional',JSON.stringify(tp)==='[["Blue",350,true],["White",330,true],["Red",325,true]]',tp);
  await pg.evaluate(()=>__play.goHole(1,true));await W(400);const adv=await pg.evaluate(()=>document.getElementById('advC1').textContent);
  ok('3 advice follows the tee position (Hole 1 from the tee: a club is shown)',/\S/.test(adv),adv);
  // every tee set on every hole of every course: start round with that tee -> golfer on a mapped tee, else the documented warning
  const tab={};
  for(const C of COURSES){const c2=await ctxFor([LONG]);const p2=await open(c2,C.id);tab[C.id]={};
    for(const t of C.tees){await p2.click('#cardBtn');await p2.click('#teeList button[data-t="'+t+'"]');await p2.click('#teeGo');let mapped=0,warn=0,bad=[];
      for(let h=1;h<=C.holes;h++){await hole(p2,h);await p2.evaluate(()=>{__play.S.me=null;__play.S.simTee=__play.R().hole;__play.render()});await W(120);
        const r=await p2.evaluate(()=>({lab:__play.S.meLabel,st:document.getElementById('gpsStatus').textContent,c:document.getElementById('yC').textContent}));
        if(/not a specific tee/.test(r.lab)){warn++;if(!/not mapped/.test(r.st))bad.push(h)}else mapped++}
      tab[C.id][t]={mapped,unmapped:warn,bad}}
    ok('3 '+C.id+': every tee set on every hole starts on its mapped tee or shows the not-mapped warning',Object.values(tab[C.id]).every(x=>x.bad.length===0),tab[C.id]);await c2.close()}
  ok('3 Talon: Hole 8 now has Blue/White/Red positions; the other 8 holes keep their single mapped tee line (no tee-set positions in the course data) and say so',['Blue','White','Red'].every(t=>tab.talon[t].mapped===1&&tab.talon[t].unmapped===8),tab.talon);
  fs.writeFileSync(path.join(OUT,'tee_coverage.json'),JSON.stringify(tab,null,1));await c.close()}
// ---- 4. profiles and distances (three bags + owner reference): engine config uses the golfer's distances exactly
const profs=[SHORT,LONG,NOSG].concat(OWNER?[OWNER]:[]);
for(const P of profs){const c=await ctxFor([P]);const pg=await open(c,'osprey');const cfg=await pg.evaluate(()=>JSON.parse(JSON.stringify(window.ADVISOR_CONFIG)));
  const want=P.clubs.map(x=>[cn(x.name),x.full,x.three_quarter,x.half,x.quarter]),got=cfg.clubs.map(x=>[x.name,x.full,x.three_quarter,x.half,x.quarter]);
  ok('4 '+P.golfer+': every club and swing distance exactly as entered (Osprey page)',JSON.stringify(want)===JSON.stringify(got),{want,got});await c.close()}
// ---- 5. short game 5-100 yd on all three courses, every bag
const audit=[];const DIST=[100,90,85,80,75,70,65,60,55,50,45,41,35,30,25,23,20,15,10,5];
for(const P of profs){const sg=(P.preferences||{}).short_game,TL=sg&&cn(sg.tight_lie_club),AV=sg?(sg.tight_lie_avoid||[]).map(cn):[],names=P.clubs.map(x=>cn(x.name));
  for(const C of COURSES){const c=await ctxFor([P]);const pg=await open(c,C.id);const bad=[];
    for(let h=1;h<=C.holes;h++){await hole(pg,h);
      const rs=await pg.evaluate(({n,D})=>{const P=window.__play,hd=P.HD[n],h=hd.hole,cfg=window.ADVISOR_CONFIG,out=[];const hs=(cfg.hole_strategy||{})[n]||null;
        D.forEach(d=>{const a=h.alongFromGreen(d);if(!a)return;const yd=Math.round(Math.hypot(a[0]-h.centerUV[0],a[1]-h.centerUV[1])/0.9144);
          const r=PAdvisor.recommend({hole:h,me:a,targetUV:h.centerUV,targetYd:yd,targetKind:'centre',centreYd:yd,par:P.card.par[n-1],teeUVs:hd.tees.map(t=>t.uv),cfg:cfg,posText:PFly.posText,strategy:hs});
          const k=e=>e?{club:e.club,swing:e.swing,range:e.range,lo:e.lo,hi:e.hi,note:e.note||''}:null;out.push({d,yd,mode:r.mode,msg:r.message||'',tight:k(r.tight),rough:k(r.rough),attack:k(r.attack),smart:k(r.smart),star:r.star||null})});return out},{n:h,D:DIST});
      rs.forEach(r=>{r.course=C.id;r.hole=h;r.golfer=P.golfer;audit.push(r);const why=[];
        if(r.mode==='green'&&!/putt/i.test(r.msg))why.push('generic message: '+r.msg);
        [r.tight,r.rough,r.attack,r.smart].forEach(e=>{if(e&&!names.includes(e.club))why.push('club not in bag '+e.club)});
        if(r.mode==='short'){if(AV.includes(r.tight.club)&&names.some(x=>!AV.includes(x)))why.push('tight lie uses an avoided club '+r.tight.club);
          const cl=P.clubs.find(x=>cn(x.name)===TL);if(TL&&cl&&r.tight.swing!=='partial'){const sw=['quarter','half','three_quarter','controlled','full'].map(s=>cl[s]).filter(v=>v!=null).map(v=>Array.isArray(v)?v:[v,v]);
            const near=sw.some(([lo,hi])=>r.yd>=lo-5&&r.yd<=hi+5);if(near&&r.tight.club!==TL)why.push('tight-lie club '+TL+' within 5 yd but not used')}}
        if(sg&&r.yd<sg.below_yd&&r.mode!=='short'&&r.mode!=='green')why.push('no short-game cards below '+sg.below_yd);
        if(why.length)bad.push({h,d:r.d,yd:r.yd,why,r})})}
    ok('5 '+P.golfer+' on '+C.id+': 5-100 yd, every hole: golfer\'s own clubs, no generic message, tight-lie rules',bad.length===0,bad.slice(0,3));
    if(C.id==='pocasset'&&P===SHORT){await hole(pg,1);
      for(const d of [65,23]){const r=await pg.evaluate(d=>{const P=window.__play,hd=P.HD[1],h=hd.hole,a=h.alongFromGreen(d);P.S.mode='sim';P.S.me=h.frame.toLonLat(a[0],a[1]);P.S.tab='fly';P.render();
          return {l1:document.getElementById('advL1').textContent,c1:document.getElementById('advC1').textContent,l2:document.getElementById('advL2').textContent,c2:document.getElementById('advC2').textContent,yC:document.getElementById('yC').textContent}},d);
        ok('5 PGC Hole 1 at ~'+d+' yd, bag whose shortest full is 70 yd: personalised cards (was "Inside 70 yd")',!/Inside/.test(r.c1)&&r.l1==='TIGHT LIE'&&/PW/.test(r.c1)&&/56/.test(r.c2),r);
        if(d===23){await pg.click('#advBar');await W(200);await shot(pg,'pocasset_h1_23yd_short_hitter');await pg.click('#advBar')}}}
    if(C.id==='pocasset'&&P===OWNER){await hole(pg,5);const r=await pg.evaluate(()=>{const P=window.__play,hd=P.HD[5],h=hd.hole;let a=null,best=1e9;for(let d=30;d<=55;d+=0.25){const q=h.alongFromGreen(d);const y=Math.hypot(q[0]-h.centerUV[0],q[1]-h.centerUV[1])/0.9144;if(Math.abs(y-41)<best){best=Math.abs(y-41);a=q}}
        P.S.mode='sim';P.S.me=h.frame.toLonLat(a[0],a[1]);P.S.tab='fly';P.render();return {yC:document.getElementById('yC').textContent,c1:document.getElementById('advC1').textContent,c2:document.getElementById('advC2').textContent}});
      ok('5 PGC Hole 5 at 41 yd, owner reference bag: TIGHT LIE = 52° ½ (the golfer\'s tight-lie club, 1 yd firmer), ROUGH = 48° ½',r.yC==='41'&&/52/.test(r.c1)&&/½/.test(r.c1)&&/48/.test(r.c2)&&/½/.test(r.c2),r);
      await pg.click('#advBar');await W(200);await shot(pg,'pocasset_h5_41yd_owner');await pg.click('#advBar')}
    await c.close()}}
fs.writeFileSync(path.join(OUT,'short_game_audit.json'),JSON.stringify(audit));
// ---- 6. automatic views (same thresholds on every course) and both green map sets
for(const C of COURSES){const c=await ctxFor([LONG]);const pg=await open(c,C.id);
  const v=await pg.evaluate(()=>{const f=window.__play.autoViewFor,p4=window.__play.card.par.indexOf(4)+1;return [f(p4,350,null),f(p4,250,null),f(p4,150,null)]});
  ok('6 '+C.id+': automatic view on a par 4: >300 Tee, 200-300 Fairway, <200 Approach',JSON.stringify(v)==='["tee","mid","approach"]',v);
  const inv=[];for(let h=1;h<=C.holes;h++){await hole(pg,h);await pg.evaluate(()=>__play.setTab('green'));await W(250);
    const g=async()=>pg.evaluate(()=>{const i=document.querySelector('#greenHost img');return {ok:!!(i&&i.complete&&i.naturalWidth>0),view:i&&i.dataset.view,src:i&&i.dataset.src,sel:!document.getElementById('gSrcRow').hidden,slopeBtn:!document.getElementById('gView').hidden}});
    let r=await g();if(!r.ok){await W(700);r=await g()}const row={hole:h,current:[]};if(r.ok)row.current.push(r.view);
    if(r.slopeBtn){await pg.click(r.view==='slope'?'#gvElev':'#gvSlope');await W(250);let r2=await g();if(!r2.ok){await W(700);r2=await g()}if(r2.ok)row.current.push(r2.view);await pg.click('#gvSlope')}
    if(r.sel){await pg.click('#gsInd');await W(300);let r3=await g();if(!r3.ok){await W(700);r3=await g()}row.independent=r3.ok?[r3.view]:[];await pg.click('#giConf');await W(250);let r4=await g();if(!r4.ok){await W(700);r4=await g()}if(r4.ok)row.independent.push(r4.view);await pg.click('#giMap');await pg.click('#gsCur');await W(150)}
    else row.independent=[];
    inv.push(row)}
  fs.writeFileSync(path.join(OUT,'greens_'+C.id+'.json'),JSON.stringify(inv));
  ok('6 '+C.id+': CURRENT green map loads on all '+C.holes+' holes',inv.every(x=>x.current.length>=1),inv.filter(x=>!x.current.length));
  if(C.id==='pocasset'&&!IND)ok('6 pocasset: pilot build without the INDEPENDENT maps: CURRENT slope + elevation on all 18 greens, no selector',inv.every(x=>x.current.length===2&&x.independent.length===0),inv);
  else if(C.id==='pocasset')ok('6 pocasset: CURRENT (slope + elevation) and INDEPENDENT (map + confidence) on all 18 greens',inv.every(x=>x.current.length===2&&x.independent.length===2),inv.filter(x=>x.current.length<2||x.independent.length<2));
  else ok('6 '+C.id+': no INDEPENDENT selector (no approved independent pictures for this course); slope switch only where a slope map exists',inv.every(x=>x.independent.length===0),inv);
  await pg.evaluate(()=>__play.setTab('fly'));ok('6 '+C.id+': no page errors (views, greens)',pg._errs.length===0,pg._errs);await c.close()}
// ---- 7. live GPS and simulation; away from the course
for(const C of COURSES){const c=await ctxFor([LONG]);const pg=await open(c,C.id);await hole(pg,2);
  const g=await pg.evaluate(()=>{const P=window.__play,h=P.HD[2].hole,ll=h.frame.toLonLat(h.centerUV[0],h.centerUV[1]-120);P.fix(ll[0],ll[1],4);return {src:document.getElementById('srcTag').textContent,c:+document.getElementById('yC').textContent,kind:document.getElementById('liveKind').textContent}});
  ok('7 '+C.id+': live GPS fix 120 m short of the Hole 2 green: GPS ON, LIVE, centre about 131 yd',/GPS ON/.test(g.src)&&g.kind==='LIVE GPS'&&Math.abs(g.c-131)<=4,g);
  const a=await pg.evaluate(()=>{window.__play.fix(-71.5,42.4,5);return {st:document.getElementById('gpsStatus').textContent,c:document.getElementById('yC').textContent}});
  ok('7 '+C.id+': away from the course: warning names the course, no yardage',/away from/.test(a.st)&&a.c==='—',a);
  await pg.evaluate(()=>window.__play.gps.stop());ok('7 '+C.id+': no page errors',pg._errs.length===0,pg._errs);await c.close()}
// ---- 8. scoring and history (9 and 18 holes); rounds saved by the older Falmouth page still open
for(const C of COURSES){const H=k=>Array.from({length:k},(_,i)=>({strokes:4,putts:2,fairway:'hit',notes:'',pin:''}));
  const old={};old[C.prefix+'history']=JSON.stringify([{id:'old',date:'2026-12-12',tee:C.def,hole:C.holes,golfer:'g_long',course:C.id,finished:'2026-12-12T18:00:00Z',holes:H(C.holes)}]);
  old[C.prefix+'round']=JSON.stringify({id:'cur',started:'2026-12-21T12:00:00Z',date:'2026-12-21',tee:C.def,hole:2,golfer:'g_long',course:C.id,holes:H(C.holes).map((h,i)=>i<1?h:{strokes:null,putts:null,fairway:'',notes:'',pin:''})});
  const c=await ctxFor([LONG],null,old);const pg=await open(c,C.id);
  const r0=await pg.evaluate(()=>({hole:__play.R().hole,id:__play.R().id}));ok('8 '+C.id+': round in progress from the older page continues (same round, hole kept)',r0.id==='cur',r0);
  await pg.evaluate(()=>__play.setTab('score'));await pg.click('#sPlus');await pg.click('#pPlus');await W(150);
  const s=await pg.evaluate(()=>({rows:[...document.querySelectorAll('#scTable tr.sum td:first-child')].map(x=>x.textContent),hist:document.getElementById('history').textContent,tot:document.getElementById('tStrokes').textContent}));
  ok('8 '+C.id+': scorecard '+(C.holes===9?'TOT only':'OUT / IN / TOT')+', score entered, history shows the older round',JSON.stringify(s.rows)===(C.holes===9?'["TOT"]':'["OUT","IN","TOT"]')&&s.tot===String(4+await pg.evaluate(()=>__play.card.par[1]))   /* first tap on the current hole (2) enters par */&&/2026-12-12/.test(s.hist),s);
  if(C.id!=='pocasset'||true)await shot(pg,C.id+'_score');
  await pg.evaluate(()=>__play.setTab('fly'));ok('8 '+C.id+': no page errors',pg._errs.length===0,pg._errs);await c.close()}
// ---- 9. offline lists, analytics, feedback, golfers, wording, screenshots
{const off=fs.readFileSync(path.join(DIR,'offline.js'),'utf8'),O=JSON.parse(off.slice(off.indexOf('{'),off.lastIndexOf('}')+1));
  if(!IND)ok('9 pilot build ships no independent map data or pictures',!O.courses.pocasset.files.some(f=>/indep/i.test(f)));
  else ok('9 offline: Pocasset download includes the independent maps (indep.js + 36 pictures)',O.courses.pocasset.files.includes('pocasset/indep.js')&&O.courses.pocasset.files.filter(f=>/_Indep/.test(f)).length===36);
  ok('9 offline: Osprey and Talon downloads include the course page scripts and every hole file',['osprey','talon'].every(id=>['v6ui.js','advisor_config.js','green.js','holes/hole01.js'].every(f=>O.courses[id].files.includes(id+'/'+f))));}
for(const C of COURSES){const c=await ctxFor([SHORT,LONG],'g_long');const pg=await open(c,C.id);
  const a=await pg.evaluate(()=>({an:(window.AICADDIE_ANALYTICS||{}).course,cc:window.AICADDIE_COURSE,fb:[...document.querySelectorAll('#holesMenu a')].map(x=>x.getAttribute('href'))}));
  ok('9 '+C.id+': analytics course '+AP+C.id+', golfer-profile course key set, Menu has feedback and profile links to the shared screens',a.an===AP+C.id&&!!a.cc&&a.fb.includes('../welcome.html#feedback')&&a.fb.includes('../welcome.html#profile'),a);
  const c1=await pg.evaluate(()=>window.ADVISOR_CONFIG.clubs.length);
  await pg.evaluate(()=>{const s=JSON.parse(localStorage.getItem('aic_golfers_v1'));s.active='g_short';localStorage.setItem('aic_golfers_v1',JSON.stringify(s))});await pg.reload();await pg.waitForFunction(()=>window.__play&&window.__play.HD);
  const c2=await pg.evaluate(()=>window.ADVISOR_CONFIG.clubs.length);ok('9 '+C.id+': switching golfer changes the clubs used (12 -> 7)',c1===12&&c2===7,[c1,c2]);
  const RX=/\b(beta|unverified|provisional|v\d+\.\d+|V2\.3\.1|V3\b|test site|Oct 21|experimental build|candidate|prototype|alpha|pilot)\b/i;
  const words=await pg.evaluate(rx=>{const R=new RegExp(rx,'i'),out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const e=n.parentElement;if(!e||!n.textContent.trim())continue;if(e.closest('details:not([open])')&&!e.closest('summary'))continue;if(e.closest('.brand small'))continue;   /* rc.6 (owner 22 Dec): a small version line under the title is requested */if(e.offsetParent===null&&getComputedStyle(e).position!=='fixed')continue;if(R.test(n.textContent))out.push(n.textContent.trim().slice(0,80))}return out},RX.source);
  ok('9 '+C.id+': no development wording on the playing screen (beta, unverified, provisional, versions, internal names)',words.length===0,words);
  await shot(pg,C.id+'_flyover');await c.close()}
{const c=await ctxFor(null);const pg=await open(c,'talon');const g=await pg.evaluate(()=>({cfg:window.ADVISOR_CONFIG,prompt:!!document.getElementById('v6Setup')}));
  ok('9 guest (no golfer profile): Talon page works, no club advice, set-up prompt shown',g.cfg===null&&g.prompt,g);ok('9 guest: no page errors',pg._errs.length===0,pg._errs);await c.close()}
// representative screenshots: each course flyover with advice open, green, Talon Hole 8
for(const C of COURSES){const c=await ctxFor([LONG]);const pg=await open(c,C.id);await hole(pg,C.id==='talon'?8:3);await pg.click('#advBar');await W(300);await shot(pg,C.id+'_advice');await pg.click('#advBar');
  await pg.evaluate(()=>__play.setTab('green'));await W(500);await shot(pg,C.id+'_green');if(C.id==='pocasset'&&IND){await pg.click('#gsInd');await W(500);await shot(pg,'pocasset_green_independent');await pg.click('#gsCur')}await c.close()}
await b.close();srv.close();console.log('\n'+(n-fails)+'/'+n+' passed');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
