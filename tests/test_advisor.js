// AI Caddie Shot Advisor (v5.8.0 test: Osprey engine + compact green bar) — node tests/test_advisor.js   (Playwright, iPhone 13)
// Moves the golfer with the SIMULATE presets and with Move Me taps, then checks the recommendations against the expected Hole 2 picks
// (owner rules kept), that they update between positions, the flag/centre target rule, the compact bar (shown automatically, expands on
// tap, sits above the tab bar), the on/off switch, and that the advisor never appears on the GREEN / SCORE tabs.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=path.join(ROOT,'prototype','play'),SHOTS=path.join(ROOT,'prototype','screenshots_advisor');fs.mkdirSync(SHOTS,{recursive:true});
const R={checks:{},errors:[]};let fails=0;function ok(n,p,d){R.checks[n]={pass:!!p,detail:d};if(!p)fails++;console.error((p?'PASS ':'FAIL ')+n+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));return !!p}
const srv=http.createServer((q,res)=>{let f=path.join(PLAY,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(8831);
const readAdv=pg=>pg.evaluate(()=>{const el=document.getElementById('adv'),A=__play.S.adv,T=t=>t?t.textContent:'';
  const card=(e,k)=>e?{star:e===A[A.star]&&!A.single&&(k==='attack'||k==='smart'),club:(e.club+' · '+({quarter:'¼',half:'½',three_quarter:'¾',controlled:'CTRL',full:'FULL'}[e.swing]||e.swing)).toUpperCase(),note:e.note||'',remaining:e.remaining,range:e.range}:null;
  const tgt=(document.querySelector('#advBody .k')||{}).textContent||'';
  return {shown:!el.hidden,single:!!(A&&A.single),attack:A&&A.attack?card(A.attack,'attack'):null,smart:A&&A.smart&&!A.single?card(A.smart,'smart'):null,singleNote:A&&A.single&&A.smart?A.smart.note:'',
    tight:A&&A.tight?card(A.tight,'tight'):null,rough:A&&A.rough?card(A.rough,'rough'):null,starKey:A&&A.star,basis:A&&A.basis,
    bar:{l1:T(document.getElementById('advL1')),c1:T(document.getElementById('advC1')),l2:T(document.getElementById('advL2')),c2:T(document.getElementById('advC2')),cell2:!document.getElementById('advCell2').hidden},
    tgt:tgt,body:T(document.getElementById('advBody')),center:document.getElementById('yC').textContent,mode:__play.S.mode,adv:A}});
async function open(b,init){const ctx=await b.newContext({...devices['iPhone 13']});if(init)await ctx.addInitScript(init);const pg=await ctx.newPage();pg.on('pageerror',e=>R.errors.push(e.message));pg.on('console',m=>{if(m.type()==='error')R.errors.push(m.text())});
  await pg.goto('http://localhost:8831/');await pg.waitForTimeout(400);await pg.click('#teeGo');await pg.evaluate(()=>__play.goHole(2,true));await pg.waitForTimeout(700);return pg}
const preset=async(pg,label)=>{await pg.evaluate(()=>{if(document.getElementById('simBox').hidden)document.getElementById('simBtn').click()});const b=pg.locator('#presets button',{hasText:label}).first();await b.click();await pg.waitForTimeout(250)};
// Move Me: select "move me" and tap the picture at a hole-frame point (Tee view if the point is off the current view)
const moveMe=(pg,uv)=>pg.evaluate(p=>{const P=__play,S=P.S,hd=P.HD[2];document.getElementById('mMe').click();
  const tap=()=>{const v=hd.views[S.view],q=v.V.project(p[0],p[1]);if(!q)return false;const bx=S.box||{x:0,y:0,w:v.width,h:v.height},fx=(q[0]-bx.x)/bx.w,fy=(q[1]-bx.y)/bx.h;if(fx<.01||fx>.99||fy<.01||fy>.99)return false;
    const st=document.getElementById('stage').getBoundingClientRect();document.getElementById('stage').dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:st.left+fx*st.width,clientY:st.top+fy*st.height}));return true};
  if(!tap()){__play.S.view='approach';__play.S.mid=false;__play.S.viewManual=true;__play.render();if(!tap()){__play.S.view='tee';__play.S.mid=false;__play.S.viewManual=true;__play.render();if(!tap())return null}}   // v5.9.0: no Tee/Approach selector
  document.getElementById('mTarget').click();const m=hd.hole.frame.toUV(S.me[0],S.me[1]);return {errYd:+(Math.hypot(m[0]-p[0],m[1]-p[1])/0.9144).toFixed(1),mode:S.mode}},uv);
(async()=>{
 const b=await chromium.launch();
 const pg=await open(b);
 const g0=await readAdv(pg);ok('v5.12.0 startup: bar shown on load for the simulated Green tee start (Simulation ON, GPS OFF)',g0.shown&&g0.mode==='sim'&&g0.bar.c1!=='—',g0.bar);
 await pg.evaluate(()=>{const S=__play.S;S.mode='off';S.me=null;S.meLabel='';__play.render()});   // the state after GPS OFF is tapped and before the first fix
 const g=await readAdv(pg);ok('no bar before a position is known (no GPS / no simulated position)',!g.shown);
 await preset(pg,'Green tee');let g2=await readAdv(pg);ok('bar shown automatically with both clubs, details collapsed',g2.shown&&await pg.locator('#advBody').isHidden()&&/ATTACK/.test(g2.bar.l1)&&/PLAY SMART/.test(g2.bar.l2)&&g2.bar.c1!=='—'&&g2.bar.c2!=='—'&&(await pg.textContent('#advChev'))==='▴',g2.bar);
 await pg.evaluate(()=>window.scrollTo(0,0));await pg.waitForTimeout(150);
 const geo=await pg.evaluate(()=>{const a=document.getElementById('adv').getBoundingClientRect(),t=document.querySelector('.tabs').getBoundingClientRect(),s=document.getElementById('stage');return {advBottom:a.bottom,advTop:a.top,tabsTop:t.top,vh:innerHeight,inFly:document.getElementById('flyWrap').contains(document.getElementById('adv')),inStage:s.contains(document.getElementById('adv'))}});
 ok('top of page: bar anchored directly above the tab bar, outside the zoomed stage',geo.inFly&&!geo.inStage&&Math.abs(geo.advBottom-geo.tabsTop)<=1.5,geo);
 await pg.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await pg.waitForTimeout(150);
 const geo2=await pg.evaluate(()=>{const a=document.getElementById('adv').getBoundingClientRect(),s=document.getElementById('stage').getBoundingClientRect();return {advTop:a.top,stageBottom:s.bottom}});
 ok('scrolled down: bar sits directly under the image',Math.abs(geo2.advTop-geo2.stageBottom)<=1.5,geo2);await pg.evaluate(()=>window.scrollTo(0,0));
 await pg.click('#advBar');ok('tap expands the details upward (▾)',await pg.locator('#advBody').isVisible()&&(await pg.textContent('#advChev'))==='▾'&&/ATTACK|RECOMMENDED/.test(await pg.locator('#advBody').innerText()));
 await pg.click('#advBody .advx');ok('× closes the details; the bar stays',await pg.locator('#advBody').isHidden()&&await pg.locator('#advBar').isVisible());
 await pg.reload();await pg.waitForTimeout(600);await pg.evaluate(()=>__play.goHole(2,true));await pg.waitForTimeout(400);await preset(pg,'Green tee');ok('after reload: bar shown automatically, details collapsed',(await readAdv(pg)).shown&&await pg.locator('#advBody').isHidden());
 const U=await pg.evaluate(()=>{const h=__play.HD[2].hole,c=h.centerUV,a=h.alongFromGreen(45);return {w35:h.alongFromGreen(35),w70:h.alongFromGreen(70),w140:h.alongFromGreen(140),w124:h.alongFromGreen(124),w45:a,beyond:[c[0]+(c[0]-h.alongFromGreen(30)[0]),c[1]+(c[1]-h.alongFromGreen(30)[1])]}});
 const RULE=[];const CASES=[
  ['Tee box (Green tee preset)',()=>preset(pg,'Green tee'),{a:'DRIVER · FULL',s:'5-HYBRID · FULL',star:'smart',sNote:/in range for shot 2/}],
  ['Long fairway shot (250 yd preset)',()=>preset(pg,'250 yd out'),{a:'7-HYBRID · FULL',s:'8-IRON · FULL',star:'smart',aWarn:/pond/,sNote:/Your rule: lay up beyond 130/}],
  ['150-yard approach (preset)',()=>preset(pg,'150 yd out'),{a:'6-IRON · FULL',s:/WEDGE · (½|¾)$/,star:'smart',sNote:/Your rule: lay up beyond 130.*short of pond/}],
  ['100-yard approach (preset)',()=>preset(pg,'100 yd out'),{a:'48° WEDGE · FULL',s:'48° WEDGE · FULL',star:'attack',same:true,aNote:/Your rule: go for it from 130/}],
  ['Owner rule boundary (Move Me ~140 yd: lay up)',()=>moveMe(pg,U.w140),{a:/IRON · FULL/,s:/WEDGE/,star:'smart',sNote:/Your rule: lay up beyond 130/}],
  ['Owner rule boundary (Move Me ~124 yd: go for it)',()=>moveMe(pg,U.w124),{a:/IRON · FULL/,star:'attack',same:true,aNote:/Your rule: go for it from 130/}],
  ['Short game 35 yd (Move Me)',()=>moveMe(pg,U.w35),{short:true,t:/^52° WEDGE · ½$/,tn:/Your 52° from tight lies/}],
  ['Short game 70 yd (Move Me): ¾ over full',()=>moveMe(pg,U.w70),{short:true,t:/^48° WEDGE · ¾$/,r:/^48° WEDGE · ¾$/}],
  ['Partial wedge (Move Me ~45 yd)',()=>moveMe(pg,U.w45),{short:true,t:/WEDGE · (½|¾|¼)$/,r:/WEDGE/}],
  ['Beyond the green (Move Me ~30 yd past centre)',()=>moveMe(pg,U.beyond),{short:true,t:/WEDGE · (½|¼)$/,r:/WEDGE/}]];
 let prev=null;
 for(const [name,go,exp] of CASES){const mv=await go();await pg.waitForTimeout(300);const r=await readAdv(pg);
  await pg.evaluate(()=>window.scrollTo(0,0));await pg.waitForTimeout(100);await pg.screenshot({path:path.join(SHOTS,name.replace(/[^a-z0-9]+/gi,'_').toLowerCase()+'.png')});
  const m=(x,e)=>e instanceof RegExp?e.test(x):x===e;
  if(exp.short){ok(name+': TIGHT LIE + ROUGH cards, no ⭐',r.shown&&r.tight&&r.rough&&!/★/.test(r.bar.l1+r.bar.l2)&&!r.attack,{t:r.tight,r:r.rough,center:r.center});
   if(exp.t)ok(name+': tight lie '+exp.t,r.tight&&exp.t.test(r.tight.club),r.tight);if(exp.r)ok(name+': rough '+exp.r,r.rough&&exp.r.test(r.rough.club),r.rough);
   if(exp.tn)ok(name+': tight-lie note',exp.tn.test(r.tight.note),r.tight.note);ok(name+': bar shows TIGHT LIE / ROUGH, centre target',r.bar.l1==='TIGHT LIE'&&r.bar.l2==='ROUGH'&&new RegExp('TO GREEN CENTRE '+r.center+' YD').test(r.tgt),{bar:r.bar,tgt:r.tgt});
   const sig=JSON.stringify([r.tight,r.rough,r.center]);if(prev)ok(name+': updated from previous position',sig!==prev);prev=sig;continue}
  RULE.push({name,c:+r.center,star:r.single?'attack':r.starKey});
  if(exp.same){ok(name+': one RECOMMENDED card (no meaningfully different option)',r.shown&&r.single&&r.attack&&/RECOMMENDED/.test(r.bar.l1)&&!r.bar.cell2,{bar:r.bar,note:r.singleNote});}
  else ok(name+': two cards shown, bar shows both clubs',r.shown&&r.attack&&r.smart&&r.bar.cell2,{mv,center:r.center,bar:r.bar});
  ok(name+': Attack '+exp.a,r.attack&&m(r.attack.club,exp.a),r.attack);
  if(exp.s&&!exp.same)ok(name+': Play Smart '+exp.s,r.smart&&m(r.smart.club,exp.s),r.smart);
  ok(name+': ⭐ on '+exp.star,r.attack&&(r.single?exp.star==='attack':r.starKey===exp.star)&&(exp.same||(exp.star==='attack'?/★/.test(r.bar.l1)&&!/★/.test(r.bar.l2):/★/.test(r.bar.l2)&&!/★/.test(r.bar.l1))),{star:r.starKey,bar:r.bar});
  if(exp.aWarn)ok(name+': Attack risk names the pond',exp.aWarn.test(r.attack.note),r.attack.note);
  if(exp.sNote)ok(name+': Play Smart cites your stated preference',exp.sNote.test(r.smart.note),r.smart.note);
  if(exp.aNote)ok(name+': Attack cites your rule',exp.aNote.test(r.attack.note),r.attack.note);
  if(exp.same)ok(name+': same club not forced into a second card',/No meaningfully different option/.test(r.singleNote),r.singleNote);
  ok(name+': labelled not-confirmed carry, estimates, hazards unverified',/not confirmed carry/.test(r.body)&&/estimate/.test(r.body)&&(/not verified/.test(r.body)||/No mapped hazard/.test(r.body)),r.body.slice(-300));
  ok(name+': target = centre (no pin today), matches header',new RegExp('TO GREEN CENTRE '+r.center+' YD \\(NO PIN TODAY\\)').test(r.tgt),r.tgt);
  ok(name+': no "carry"/"safe" claims',!/carries|(?<!un)safe\b|will clear/i.test(JSON.stringify([r.attack.note,r.smart&&r.smart.note,r.singleNote])));
  if(prev)ok(name+': recommendation updated from previous position',JSON.stringify([r.attack,r.smart,r.center])!==prev);prev=JSON.stringify([r.attack,r.smart,r.center]);
 }
 // dogleg-free sanity: remaining after a full shot = header centre − expected distance (±6 yd) at 250 yd out
 await preset(pg,'250 yd out');let r=await readAdv(pg);ok('rule follows the header centre: ⭐ Play Smart beyond 130, Attack at 130 or closer (all positions)',RULE.every(x=>x.c>130?x.star==='smart':x.star==='attack'),RULE);const rem=r.attack.remaining;ok('remaining ≈ centre − mid distance',Math.abs((+r.center-165)-rem)<=6,{center:r.center,rem});
 // collapse / expand
 await pg.click('#advBar');ok('tap on the bar expands',await pg.locator('#advBody').isVisible());
 await pg.click('#advBar');ok('tap again collapses; clubs stay on the bar',await pg.locator('#advBody').isHidden()&&(await readAdv(pg)).bar.c1!=='—');
 // tabs and other holes
 await pg.evaluate(()=>__play.setTab('green'));ok('hidden on GREEN tab',(await readAdv(pg)).shown===false);
 await pg.evaluate(()=>__play.setTab('score'));ok('hidden on SCORE tab',(await readAdv(pg)).shown===false);
 await pg.evaluate(()=>__play.setTab('fly'));
 // all 18 holes: the bar stays on from hole to hole; a recommendation (two cards or one RECOMMENDED) from a simulated position
 for(let n=1;n<=18;n++){await pg.evaluate(n=>__play.goHole(n,true),n);await pg.waitForTimeout(450);
  const L=await pg.evaluate(()=>{const b=[...document.querySelectorAll('#presets button')];return b.map(x=>x.textContent)});
  const pick=L.find(t=>/150 yd out/.test(t))||L.find(t=>/100 yd out/.test(t))||L[0];await preset(pg,pick);const q=await readAdv(pg);
  ok('Hole '+n+' ('+pick+'): bar shown without a tap, Attack + Play Smart with one ⭐ or one RECOMMENDED',q.shown&&q.attack&&(q.single?/RECOMMENDED|ATTACK ★/.test(q.bar.l1):!!q.smart&&!!q.starKey)&&q.bar.c1!=='—',{a:q.attack&&q.attack.club,s:q.smart&&q.smart.club,single:q.single,bar:q.bar,center:q.center});
  const tee=L.find(t=>/ tee/.test(t)&&!/sim/.test(t));if(tee){await preset(pg,tee);const t=await readAdv(pg);ok('Hole '+n+' ('+tee+'): tee recommendation',t.shown&&((t.attack&&(t.smart||t.single))||(t.tight&&t.rough)),{a:t.attack&&t.attack.club,s:t.smart&&t.smart.club,star:t.starKey,bar:t.bar})}}
 await pg.evaluate(()=>__play.goHole(2,true));await pg.waitForTimeout(400);
 // on / off from the Holes menu (persisted)
 await preset(pg,'150 yd out');await pg.click('#holesBtn');await pg.click('#advOnOff');await pg.click('#menuClose');ok('switched off',(await readAdv(pg)).shown===false);
 await pg.reload();await pg.waitForTimeout(600);await pg.evaluate(()=>__play.goHole(2,true));await pg.waitForTimeout(500);await preset(pg,'150 yd out');ok('stays off after reload (with a position)',(await readAdv(pg)).shown===false);
 await pg.click('#holesBtn');await pg.click('#advOnOff');await pg.click('#menuClose');ok('switched on again',(await readAdv(pg)).shown===true);
 ok('advisor setting stored under pocasset_v3: only',await pg.evaluate(()=>Object.keys(localStorage).every(k=>k.indexOf('pocasset_v3:')===0)&&!!localStorage.getItem('pocasset_v3:advisor')));
 // target rule: a pin typed today → flag; a CURRENT sheet → flag; an EXPIRED sheet → centre
 await preset(pg,'150 yd out');await pg.evaluate(()=>{__play.pins.set(2,'8','6','L','30');__play.render()});r=await readAdv(pg);
 const flag=await pg.textContent('#flagTxt');ok('typed pin → target is the flag (header FLAG yardage)',new RegExp('TO FLAG '+flag.match(/FLAG (\d+)/)[1]+' YD').test(r.tgt),{tgt:r.tgt,flag});
 ok('typed pin → a recommendation is given (two cards or one)',!!r.attack&&r.adv.mode==='reach',{a:r.attack,s:r.smart});
 await pg.screenshot({path:path.join(SHOTS,'flag_target_150.png')});
 const sheetInit=d=>`(()=>{const t=new Date();t.setDate(t.getDate()+(${d}));const s=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
   localStorage.setItem('pocasset_v3:pinsheet',JSON.stringify({date:s,dateText:s,pins:{"2":{front:8,edge:6,side:'L',depth:30}},file:'test.pdf',loaded:t.toISOString()}))})()`;
 for(const [lbl,d,want] of [['CURRENT sheet',0,'flag'],['EXPIRED sheet',-3,'centre'],['FUTURE-dated sheet',2,'centre']]){
  const p2=await open(b,sheetInit(d));await preset(p2,'150 yd out');const q=await readAdv(p2);
  ok(lbl+' → target '+want,want==='flag'?/TO FLAG \d+ YD/.test(q.tgt):/TO GREEN CENTRE \d+ YD \(PIN SHEET (EXPIRED|FUTURE-DATED)\)/.test(q.tgt),q.tgt);await p2.context().close()}
 ok('no page errors',R.errors.length===0,R.errors);
 fs.writeFileSync(path.join(SHOTS,'test_advisor_result.json'),JSON.stringify(R,null,1));
 console.error(fails?'\nFAILED '+fails:'\nALL PASS '+Object.keys(R.checks).length+'/'+Object.keys(R.checks).length);
 await b.close();srv.close();process.exit(fails?1:0);
})();
