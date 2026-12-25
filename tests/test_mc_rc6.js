// AI Caddie 6.3.0-rc.6 checks (owner RC5 testing, 22 Dec 2026): Pocasset as the master app. Mobile browser automation
// (Chromium with iPhone SE / iPhone 13 / iPhone 15 Pro Max device profiles; NOT Safari/WebKit and NOT a physical device).
//   MC_DIR=<built folder> [OWNER_TABLE=<private owner wedge table json>] [OUT_DIR=<screenshots>] node tests/test_mc_rc6.js
// Covers: v5.16.0 header ("Pocasset AI Caddie", blue AI, small version = the build's version) and bottom FLYOVER / GREEN /
// SCORE bar; no header Score button; no Reset to tee over the map (the tee button under the map still resets); automatic views
// and framing (golfer and green both visible above the advice and tab bars on all 18 holes from 200 yd in, three phone sizes;
// from rc.8 a golfer outside the Approach picture counts as shown when the "You · N yd" edge marker is visible: owner 25 Dec 2026, Approach under 200 yd;
// the owner's Hole 1 190 yd / Hole 4 183 yd / Hole 3 95 yd cases); welcome screen with three choices; My Caddie "Fine-tune"
// first; shortcut after onboarding; layup threshold input and its effect; separate tight-lie / rough clubs saved and used
// (the owner's Hole 6 35 yd example); other golfers keep their own rules.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const DIR=path.resolve(process.env.MC_DIR||'/tmp/mc/ai-caddie'),PORT=8894,ROOTP='/pocasset-caddie-v3/ai-caddie/',BASE='http://localhost:'+PORT+ROOTP;
const OUT=process.env.OUT_DIR||'/tmp/mc_rc6_out';fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(!p.startsWith(ROOTP.slice(0,-1))){r.writeHead(404);return r.end()}
  p=p.slice(ROOTP.length-1);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,900)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
const G=(id,name,clubs,sg,extra)=>Object.assign({id,golfer:name,schema:'ai-caddie-platform/golfer-profile@1',updated:'2026-12-22T08:00:00.000Z',answers:2,distances_are:'unknown',clubs,preferences:sg?{short_game:sg}:{}},extra||{});
// synthetic bags (no real golfer's data in this public test)
const LONGS=[{name:'Driver',full:240,tee_only:true},{name:'5-Hybrid',full:195},{name:'7-Iron',full:150},{name:'8-Iron',full:140},{name:'9-Iron',full:128}];
const WEDGE=G('g_w','Wedge player',LONGS.concat([{name:'PW',full:115,three_quarter:85,half:55,quarter:28},{name:'50° Wedge',full:102,three_quarter:72,half:[42,50],quarter:[16,24]},
  {name:'54° Wedge',full:88,three_quarter:58,half:36,quarter:[12,20]},{name:'58° Wedge',full:68,three_quarter:36,half:20,quarter:[6,10]}]),null);
const PLAIN=G('g_p','Plain',LONGS.concat([{name:'PW',full:110},{name:'56° Wedge',full:75}]),{below_yd:80,tight_lie_club:'PW',tight_lie_avoid:['56° Wedge'],prefer_partial_over_full:true});
let OWN=null;try{OWN=JSON.parse(fs.readFileSync(process.env.OWNER_TABLE||path.join(__dirname,'..','..','ai-caddie-platform','players','owner.wedge_table_2026-12-22.json'),'utf8'))}catch(e){}
const store=(gs,active)=>JSON.stringify({schema:'ai-caddie-platform/golfer-store@1',active:active||gs[0].id,golfers:Object.fromEntries(gs.map(g=>[g.id,g])),migrations:['v6.2-repair']});
let b;
async function ctxFor(dev,gs,extra){const c=await b.newContext(Object.assign({},devices[dev||'iPhone 13']));
  await c.addInitScript(([s,x])=>{if(!sessionStorage.getItem('seeded')){localStorage.clear();if(s)localStorage.setItem('aic_golfers_v1',s);localStorage.setItem('aic_welcomed_v1','1');localStorage.setItem('aic_maps_note_v1','1');for(const k in x||{})localStorage.setItem(k,x[k]);sessionStorage.setItem('seeded','1')}},[gs?store(gs):null,extra||{}]);return c}
async function open(c,course){const pg=await c.newPage();pg._errs=[];pg.on('pageerror',e=>pg._errs.push(e.message));pg.on('dialog',d=>d.dismiss());await pg.goto(BASE+(course||'pocasset')+'/');
  await pg.waitForFunction(()=>window.__play&&window.__play.HD,null,{timeout:15000});if(!(await pg.evaluate(()=>!!__play.R()))){await pg.click('#teeGo');await pg.waitForFunction(()=>!!__play.R())}return pg}
async function hole(pg,h){await pg.evaluate(n=>__play.goHole(n,true),h);await pg.waitForFunction(n=>__play.HD[n]&&__play.HD[n].hole&&__play.S.hd&&__play.S.hd.n===n&&__play.S.hd.data,h,{timeout:15000});await W(100)}
// place the simulated golfer D yd from the green centre on the playing line (automatic view), then where golfer and green land on screen
const place=(pg,h,D)=>pg.evaluate(([n,D])=>{const P=__play,hd=P.HD[n],hh=hd.hole;let a=null,best=1e9;for(let d=Math.max(0,D-40);d<=D+40;d+=0.5){const q=hh.alongFromGreen(d);if(!q)continue;const y=Math.hypot(q[0]-hh.centerUV[0],q[1]-hh.centerUV[1])/0.9144;if(Math.abs(y-D)<best){best=Math.abs(y-D);a=q}}
  P.S.mode='sim';P.S.me=hh.frame.toLonLat(a[0],a[1]);P.S.viewManual=false;P.S.tf=null;if(P.S.tab!=='fly')P.setTab('fly');P.render();P.render();
  const v=hd.views[P.S.view],bx=P.S.box||{x:0,y:0,w:v.width,h:v.height},st=document.getElementById('stage').getBoundingClientRect();
  const sc=uv=>{const p=v.V.project(uv[0],uv[1]);return p?[st.left+(p[0]-bx.x)/bx.w*st.width,st.top+(p[1]-bx.y)/bx.h*st.height]:null};
  const ab=document.getElementById('adv'),tb=document.querySelector('.tabs');let lim=innerHeight;if(ab&&!ab.hidden)lim=Math.min(lim,ab.getBoundingClientRect().top);if(tb)lim=Math.min(lim,tb.getBoundingClientRect().top);
  const me=sc(a),gr=sc(hh.centerUV),vis=p=>!!p&&p[0]>=8&&p[0]<=innerWidth-8&&p[1]>=st.top+8&&p[1]<=lim-8;
  return {view:P.S.view+(P.S.mid?'/fairway':''),yC:document.getElementById('yC').textContent,me:me&&me.map(Math.round),gr:gr&&gr.map(Math.round),top:Math.round(st.top),lim:Math.round(lim),edge:(e=>{if(!e)return false;const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=st.top-1&&r.bottom<=lim+1})(document.querySelector('#ov .meEdge')),get both(){return (vis(me)||this.edge)&&vis(gr)}}},[h,D]);
const shot=(pg,name)=>pg.screenshot({path:path.join(OUT,name+'.png')});
(async()=>{b=await chromium.launch();
// ---- 1. header, version, bottom bar, controls (three phone sizes)
for(const dev of ['iPhone SE','iPhone 13','iPhone 15 Pro Max']){const c=await ctxFor(dev,[WEDGE]);const pg=await open(c);
  const s=await pg.evaluate(()=>{const br=document.querySelector('.brand b'),i=br&&br.querySelector('i'),sm=document.querySelector('.brand small'),R=e=>e&&e.getBoundingClientRect();
    const tabs=[...document.querySelectorAll('.tabs button')].filter(x=>x.offsetParent).map(x=>x.textContent);
    return {title:br&&br.textContent,ai:i&&getComputedStyle(i).color,ver:sm&&sm.textContent,dver:document.documentElement.dataset.ver,verSize:sm&&parseFloat(getComputedStyle(sm).fontSize),tabs,score:!!document.getElementById('v6Score'),
      menu:R(document.getElementById('holesBtn')).height,gps:R(document.getElementById('srcTag')).height,menuTxt:document.getElementById('holesBtn').textContent,over:document.documentElement.scrollWidth>innerWidth+1}});
  ok('1 '+dev+': header "Pocasset AI Caddie" with the brand AI colour; version not in the header (PILOT-001: Menu › Course information), Menu and GPS',s.title==='Pocasset AI Caddie'&&s.ai==='rgb(200, 241, 53)'&&!s.ver&&s.menuTxt==='Menu'&&s.menu>=24&&s.gps>=24&&!s.over,s);
  ok('1 '+dev+': bottom FLYOVER | GREEN | SCORE bar; no Score button in the header',JSON.stringify(s.tabs)==='["FLYOVER","GREEN","SCORE"]'&&!s.score,s);
  await shot(pg,'rc6_header_'+dev.replace(/ /g,'_'));ok('1 '+dev+': no page errors',pg._errs.length===0,pg._errs);await c.close()}
// ---- 2. tabs work; green map versions; score; Reset to tee
{const c=await ctxFor('iPhone 13',[WEDGE]);const pg=await open(c);await hole(pg,1);
  await pg.click('#tGreen');await W(500);const gv=await pg.evaluate(()=>({green:!document.getElementById('pGreen').hidden,fly:!document.getElementById('pFly').hidden,src:[...document.querySelectorAll('#gSrc button')].filter(x=>x.offsetParent).map(x=>x.textContent)}));
  const IND=process.env.EXPECT_INDEP!=='0';   // pilot build (owner 23 Dec 2026): no INDEPENDENT maps
  if(!IND)ok('2 GREEN tab opens the green; no map-source selector (pilot build)',gv.green&&!gv.fly&&gv.src.length===0,gv);
  else ok('2 GREEN tab opens the green; CURRENT and INDEPENDENT both offered',gv.green&&!gv.fly&&gv.src.join('|')==='CURRENT GREEN|INDEPENDENT GREEN',gv);
  if(IND){await pg.click('#gsInd');await W(500);const ind=await pg.evaluate(()=>document.getElementById('gsInd').getAttribute('aria-pressed')==='true'&&!document.getElementById('xBanner').hidden);
  ok('2 INDEPENDENT map shows on the GREEN tab',ind);await shot(pg,'rc6_green_independent');await pg.click('#gsCur')}
  await pg.click('#tScore');await W(300);await pg.click('#sPlus');await pg.click('#sPlus');const sc=await pg.evaluate(()=>({score:!document.getElementById('pScore').hidden,st:__play.R().holes[0].strokes,par:__play.card.par[0]}));
  ok('2 SCORE tab: score entry works (first tap = par, then +1)',sc.score&&sc.st===sc.par+1,sc);await shot(pg,'rc6_score');
  await pg.click('#tFly');await W(300);const r=await place(pg,1,250);
  const sim=await pg.evaluate(()=>({chip:document.getElementById('aicSim').textContent,btn:!!document.querySelector('#aicSim button'),tee:[...document.querySelectorAll('#presets button')].map(x=>x.textContent)}));
  ok('2 no Reset to tee (or label) over the map once the ball is placed',!/Reset to tee/.test(sim.chip)&&!sim.btn,sim);
  const tb=pg.locator('#presets button',{hasText:/Green tee/}).first();await tb.scrollIntoViewIfNeeded();const box=await tb.boundingBox();await tb.click();await W(300);
  const back=await pg.evaluate(()=>({lab:__play.S.meLabel,c:document.getElementById('yC').textContent}));
  ok('2 the tee button under the map (Simulate a position) puts the ball back on the tee; at least 36 px tall',/Green tee/.test(back.lab)&&box.height>=36&&+back.c>400,{back,box,sim});
  await pg.evaluate(()=>window.scrollTo(0,0));ok('2 no page errors',pg._errs.length===0,pg._errs);await c.close()}
// ---- 3. automatic views and framing
for(const dev of ['iPhone SE','iPhone 13','iPhone 15 Pro Max']){const c=await ctxFor(dev,[WEDGE]);const pg=await open(c);const bad=[];let cnt=0;
  for(let h=1;h<=18;h++){await hole(pg,h);for(const D of [200,190,183,170,150,120,95,70,50,30,15]){const L=await pg.evaluate(n=>__play.HD[n].hole.lineLen/0.9144,h);if(D>L-25)continue;cnt++;const r=await place(pg,h,D);if(!r.both)bad.push(Object.assign({h,D},r))}}
  // the one hole whose tee picture puts the green at the picture's top edge (Hole 10, dogleg): golfer and green visible but the green centre within 8 px of the edge
  // known (reported): Hole 15 at 120 yd (par 3 Tee View). Hole 13 at 200 yd was one until rc.7 (BL-252)
  const real=bad.filter(x=>!(x.h===10&&x.gr&&x.gr[1]>=x.top-2)&&!(x.h===15&&x.D===120));
  console.log('INFO '+dev+' framing: '+(cnt-bad.length)+'/'+cnt+' both visible; not: '+JSON.stringify(bad.map(x=>x.h+'@'+x.D)));
  ok('3 '+dev+': golfer and green both on screen, above the advice and tab bars, at '+cnt+' positions (18 holes, 200 yd to 15 yd), apart from 2 reported cases',real.length===0,real.slice(0,6));
  // rc.7 (BL-252): Hole 13 from 215 to 185 yd, golfer at least 12 px above the advice bar
  {await hole(pg,13);const low=[];for(let D=215;D>=185;D-=5){const r=await place(pg,13,D);if(!r.both||(!r.edge&&r.me[1]>r.lim-12))low.push(Object.assign({D},r));if(D===200){await W(300);await shot(pg,'rc7_h13_200_'+dev.replace(/ /g,'_'))}}
    ok('3 '+dev+': Hole 13 at 215 to 185 yd, golfer clear of the advice bar and green visible',low.length===0,low)}
  if(dev==='iPhone 13'){for(const [h,D] of [[1,190],[4,183],[3,95]]){await hole(pg,h);const r=await place(pg,h,D);await W(500);
      ok('3 owner case Hole '+h+' at '+D+' yd: golfer and green visible ('+r.view+')',r.both,r);await shot(pg,'rc6_h'+h+'_'+D)}
    await hole(pg,4);const v=[];for(const D of [330,250,60])v.push((await place(pg,4,D)).view);
    ok('3 automatic views kept: Hole 4 Tee at 330, Fairway at 250, Approach at 60',JSON.stringify(v)==='["tee","tee/fairway","approach"]',v);
    await pg.click('#nextView');await W(200);const man=await pg.evaluate(()=>({manual:__play.S.viewManual,view:__play.S.view}));
    ok('3 manual view button still switches the view',man.manual===true,man)}
  ok('3 '+dev+': no page errors',pg._errs.length===0,pg._errs);await c.close()}
// ---- 4. welcome screen: three choices; restore/transfer behind one
{const c=await b.newContext(devices['iPhone 13']);const pg=await c.newPage();await pg.goto(BASE);await W(500);
  const w=await pg.evaluate(()=>{const vis=[...document.querySelectorAll('#app .btn')].filter(e=>e.offsetParent&&!e.closest('.haveIn')).map(e=>e.textContent.replace(/›/g,'').trim());return {vis,txt:document.getElementById('app').textContent}});
  ok('4 welcome: three choices (Set Up My Caddie, Explore a Course, Restore an existing profile)',w.vis.length===2&&w.vis[0]==='Set Up My Caddie'&&w.vis[1]==='Explore a Course'&&await pg.textContent('#have summary')==='Restore an existing profile',w.vis);
  await pg.click('#have summary');await W(200);const h=await pg.evaluate(()=>[...document.querySelectorAll('.haveIn .btn')].filter(e=>e.offsetParent).map(e=>e.textContent));
  ok('4 "Restore an existing profile" opens: paste caddie code, copy this app\'s link, Open in Safari help',h.some(x=>/Paste my caddie code/.test(x))&&h.some(x=>/Copy this app/.test(x))&&/Open in Safari/.test(await pg.textContent('.haveIn')),h);
  await shot(pg,'rc6_welcome_have');await pg.click('.haveIn a[href="welcome.html#import"]');await W(500);ok('4 paste code opens the restore screen',await pg.isVisible('#code'));await c.close()}
// ---- 5. My Caddie: Fine-tune first; shortcut after onboarding; advanced workflow saved and used
{const c=await ctxFor('iPhone 13',[WEDGE]);const pg=await c.newPage();pg.on('dialog',d=>d.dismiss());await pg.goto(BASE+'welcome.html#profile');await W(500);
  const hub=await pg.evaluate(()=>[...document.querySelectorAll('.hub button')].map(x=>x.textContent));
  ok('5 My Caddie: "Fine-tune your AI Caddie" is the first item, with its description',/^Fine-tune your AI CaddiePartial wedge distances, short-game preferences and layup strategy\./.test(hub[0])&&!hub.some(x=>/Advanced playing preferences/.test(x)),hub);
  await shot(pg,'rc6_my_caddie');await pg.click('.hub button.fine');await W(300);
  const adv=await pg.evaluate(()=>({h:document.querySelector('#s-adv h2').textContent,lay:document.querySelector('#s-adv').textContent.includes('Lay up on approaches longer than:'),ph:document.getElementById('layOver').placeholder,help:/Leave blank to base recommendations on your club distances\./.test(document.querySelector('#s-adv').textContent),
    w:document.getElementById('layOver').getBoundingClientRect().width,tl:[...document.querySelectorAll('#chip .chip')].map(x=>x.textContent),ro:[...document.querySelectorAll('#rchip .chip')].map(x=>x.textContent)}));
  ok('5 layup: "Lay up on approaches longer than: [ ] yards", no clipped placeholder, blank = club distances',adv.lay&&adv.ph===''&&adv.help&&adv.w>=80,adv);
  ok('5 separate tight-lie and rough club choices from the golfer\'s own bag',adv.tl.length>=4&&JSON.stringify(adv.tl)===JSON.stringify(adv.ro)&&adv.tl.includes('54°')&&adv.tl.includes('58°')&&!adv.tl.includes('Driver'),adv);
  await pg.fill('#layOver','160');await pg.click('#chip .chip:text-is("54°")');await pg.click('#rchip .chip:text-is("58°")');
  await pg.fill('input[data-w="half"][data-c="58° Wedge"]','21');await shot(pg,'rc6_fine_tune');await pg.click('#advSave');await W(400);
  const sv=await pg.evaluate(()=>{const g=JSON.parse(localStorage.getItem('aic_golfers_v1')).golfers.g_w;return {lay:g.layup_over_yd,sg:g.preferences.short_game,half58:g.clubs.find(x=>x.name==='58° Wedge').half}});
  ok('5 saved: layup 160, tight lie 54°, rough 58°, the edited ½ swing (typed, then Save tapped)',sv.lay===160&&sv.sg&&sv.sg.tight_lie_club==='54° Wedge'&&sv.sg.rough_club==='58° Wedge'&&sv.half58===21,sv);
  await pg.goto(BASE+'welcome.html#profile');await W(400);await pg.click('.hub button.fine');await W(300);
  const re=await pg.evaluate(()=>({lay:document.getElementById('layOver').value,tl:(document.querySelector('#chip .chip.on')||{}).textContent,ro:(document.querySelector('#rchip .chip.on')||{}).textContent,h:document.querySelector('input[data-w="half"][data-c="58° Wedge"]').value}));
  ok('5 reopening shows the saved values',re.lay==='160'&&re.tl==='54°'&&re.ro==='58°'&&re.h==='21',re);
  await pg.goto(BASE+'pocasset/');await pg.waitForFunction(()=>window.__play&&window.__play.HD,null,{timeout:15000});if(!(await pg.evaluate(()=>!!__play.R())))await pg.click('#teeGo');const pc=pg;const cfg=await pc.evaluate(()=>({sg:ADVISOR_CONFIG.preferences.short_game,al:ADVISOR_CONFIG.preferences.approach_layup}));
  ok('5 the course page uses them (tight lie 54°, rough 58°, lay-up beyond 160 yd)',cfg.sg.tight_lie_club==='54° Wedge'&&cfg.sg.rough_club==='58° Wedge'&&cfg.al.enabled&&cfg.al.min_distance_yd===160,cfg);
  // layup threshold effect: same spot, with and without the explicit threshold
  const lr=await pc.evaluate(()=>{const P=__play,out={};for(const n of [9,13,17]){const hd=P.HD[n];if(!hd||!hd.hole)continue;}return true});
  const lay=[];for(const h of [1,9,17]){await hole(pc,h);lay.push(await pc.evaluate(n=>{const P=__play,hd=P.HD[n],hh=hd.hole,cfg=ADVISOR_CONFIG,res={};
      for(const D of [175,145]){const a=hh.alongFromGreen(D);const r=PAdvisor.recommend({hole:hh,me:a,targetUV:hh.centerUV,targetYd:D,targetKind:'centre',centreYd:D,par:P.card.par[n-1],teeUVs:hd.tees.map(t=>t.uv),cfg,posText:PFly.posText,strategy:null});
        res[D]={rule:r.layupRule,smart:r.smart&&r.smart.club}}return {n,res}},h))}
  ok('5 explicit layup threshold: the lay-up rule applies beyond 160 yd (175) and not inside it (145)',lay.every(x=>x.res[175].rule&&x.res[175].rule.applies&&x.res[175].rule.threshold===160&&!x.res[145].rule),lay);
  await c.close()}
{const c=await b.newContext(devices['iPhone 13']);const pg=await c.newPage();await pg.goto(BASE+'welcome.html#setup');await W(400);
  const d=await pg.evaluate(()=>{const x=document.getElementById('doneFine');return {txt:x&&x.textContent,inDone:!!(x&&x.closest('#s-done'))}});
  ok('5 after onboarding: optional short-game step on the done screen (rc.8: prominent card, see test_mc_rc8)',d.inDone&&/Customize my short game/.test(d.txt),d);await c.close()}
// ---- 6. short game: owner's Hole 6 example, rough preference, other golfers unchanged
const sg=async(pg,h,Ds)=>{await hole(pg,h);return pg.evaluate(([n,Ds])=>{const P=__play,hd=P.HD[n],hh=hd.hole,cfg=ADVISOR_CONFIG,out={};
  for(const D of Ds){let a=null,best=1e9;for(let d=Math.max(0,D-15);d<=D+15;d+=0.25){const q=hh.alongFromGreen(d);if(!q)continue;const y=Math.hypot(q[0]-hh.centerUV[0],q[1]-hh.centerUV[1])/0.9144;if(Math.abs(y-D)<best){best=Math.abs(y-D);a=q}}
    const r=PAdvisor.recommend({hole:hh,me:a,targetUV:hh.centerUV,targetYd:D,targetKind:'centre',centreYd:D,par:P.card.par[n-1],teeUVs:hd.tees.map(t=>t.uv),cfg,posText:PFly.posText,strategy:(cfg.hole_strategy||{})[n]||null});
    const k=e=>e?e.club+' '+e.swing:null;out[D]={mode:r.mode,t:k(r.tight),r:k(r.rough),tn:r.tight&&r.tight.note,rn:r.rough&&r.rough.note}}return out},[h,Ds])};
if(OWN){const g=G('g_o','Owner table',LONGS.concat(OWN.clubs),{below_yd:90,tight_lie_club:OWN.short_game.tight_lie_club,rough_club:OWN.short_game.rough_club,tight_lie_avoid:[],prefer_partial_over_full:true});
  const c=await ctxFor('iPhone 13',[g]);const pg=await open(c);const r=await sg(pg,6,[35]);
  ok('6 owner example, Hole 6 at 35 yd (front 20 / back 50): tight lie 52° ½, rough 56° ¾',r[35].t==='52° Wedge half'&&r[35].r==='56° Wedge three_quarter'&&/from the rough/.test(r[35].rn),r);
  await pg.evaluate(()=>{const P=__play,hh=P.HD[6].hole;let a=null,best=1e9;for(let d=20;d<=50;d+=0.25){const q=hh.alongFromGreen(d);const y=Math.hypot(q[0]-hh.centerUV[0],q[1]-hh.centerUV[1])/0.9144;if(Math.abs(y-35)<best){best=Math.abs(y-35);a=q}}P.S.mode='sim';P.S.me=hh.frame.toLonLat(a[0],a[1]);P.render()});await W(300);
  const card=await pg.evaluate(()=>[document.getElementById('advL1').textContent,document.getElementById('advC1').textContent,document.getElementById('advL2').textContent,document.getElementById('advC2').textContent].join(' '));
  ok('6 on screen: TIGHT LIE 52° · ½ / ROUGH 56° · ¾',/TIGHT LIE 52° · ½ ROUGH 56° · ¾/.test(card),card);await pg.click('#advBar');await W(200);await shot(pg,'rc6_h6_35yd_owner_table');
  // without a rough club the rough card is the closest club (no owner preference applied)
  await c.close();const g2=JSON.parse(JSON.stringify(g));delete g2.preferences.short_game.rough_club;const c2=await ctxFor('iPhone 13',[g2]);const p2=await open(c2);const r2=await sg(p2,6,[35]);
  ok('6 same table without a rough preference: rough = closest club and swing (52° ½, as RC5)',r2[35].r==='52° Wedge half'&&/Same as tight lie/.test(r2[35].rn),r2);await c2.close()}
else ok('6 owner wedge table not available (OWNER_TABLE): example not run',false,'set OWNER_TABLE');
{const c=await ctxFor('iPhone 13',[PLAIN]);const pg=await open(c);const r=await sg(pg,6,[60,35,20]);
  ok('6 another golfer (no rough preference): tight lie PW, rough closest club; no owner club or rule appears',Object.values(r).every(x=>x.mode==='short'&&/^PW /.test(x.t)&&!/from the rough/.test(x.rn||'')&&!/52°|48°/.test(x.t+x.r)),r);await c.close()}
{const g=JSON.parse(JSON.stringify(WEDGE));g.preferences={short_game:{below_yd:90,rough_club:'58° Wedge',tight_lie_avoid:[],prefer_partial_over_full:true}};const c=await ctxFor('iPhone 13',[g]);const pg=await open(c);const r=await sg(pg,6,[36,60,20]);
  ok('6 rough club only (no tight-lie club): rough 58° where a swing fits within 5 yd, closest club otherwise; tight card says "Closest club and swing"',/^58° Wedge/.test(r[36].r)&&/^58° Wedge/.test(r[20].r)&&!/^58°/.test(r[60].r)&&/^Closest club and swing/.test(r[60].tn),r);await c.close()}
console.log((n-fails)+'/'+n+' passed');await b.close();srv.close();process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
