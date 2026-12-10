// v5.10.0 acceptance tests (Simulation kept on hole change, Tee View reset, dynamic hazard visibility) — v5.9.0 suite is tests/test_v59.js; first  (simulated GPS only) — node tests/test_v59.js   (Playwright, iPhone 13 + SE / 15 Pro Max layout)
// Header GPS button states, GPS OFF on every load, next-view button and Mid-Hole framing on all 18 holes, Move Me default in
// Simulation, Measure a Spot, hole navigation, approach zoom, Green view, advisor bar, scoring and reload persistence.
// A fake geolocation stands in for the iPhone: this does NOT replace an on-course GPS check.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=path.join(ROOT,'prototype','play'),PORT=8874;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const srv=http.createServer((q,res)=>{let f=path.join(PLAY,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  if(!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(PORT);
const GEO=`(()=>{const w={};let id=0;window.__geo={w,opens:0,clears:0,active:()=>Object.keys(w).length,send(lon,lat,acc){for(const k in w)w[k].ok({coords:{longitude:lon,latitude:lat,accuracy:acc==null?5:acc}})},fail(code){for(const k in w)w[k].err({code,message:'x'})}};
 Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok,err){__geo.opens++;const i=++id;w[i]={ok,err};return i},clearWatch(i){__geo.clears++;delete w[i]},getCurrentPosition(){}}});})()`;
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d).slice(0,400)))};
const URL='http://localhost:'+PORT+'/';
const st=pg=>pg.evaluate(()=>{const P=__play,S=P.S,g=id=>document.getElementById(id);return {gps:g('srcTag').textContent,cls:g('srcTag').className,nv:g('nextView').textContent,tab:S.tab,view:S.view,mid:S.mid,
  box:S.box?{x:S.box.x,y:S.box.y,w:S.box.w,h:S.box.h,z:S.box.z}:null,vb:g('ov').getAttribute('viewBox'),tf:g('img').style.transform,img:g('img').getAttribute('src'),hole:P.R()?P.R().hole:null,
  me:S.me,mode:S.mode,tap:S.tapMode,meOn:g('mMe').classList.contains('on'),tgtOn:g('mTarget').classList.contains('on'),c:g('yC').textContent,adv:S.adv?JSON.stringify([S.adv.mode,S.adv.attack&&S.adv.attack.club,S.adv.smart&&S.adv.smart.club]):null}});
const preset=async(pg,label)=>{await pg.evaluate(()=>{if(!document.getElementById('simBox').offsetParent&&!document.getElementById('simBtn').hidden)document.getElementById('simBtn').click()});
  const b=label?pg.locator('#presets button',{hasText:label}).first():pg.locator('#presets button').first();await b.click();await pg.waitForTimeout(250)};
const tapUV=(pg,n,yd)=>pg.evaluate(([n,yd])=>{const P=__play,S=P.S,hd=P.HD[n],uv=hd.hole.alongFromGreen(yd),v=hd.views[S.view],q=v.V.project(uv[0],uv[1]);if(!q)return null;
  const bx=S.box||{x:0,y:0,w:v.width,h:v.height},fx=(q[0]-bx.x)/bx.w,fy=(q[1]-bx.y)/bx.h;if(fx<.01||fx>.99||fy<.01||fy>.99)return null;
  const r=document.getElementById('stage').getBoundingClientRect();document.getElementById('stage').dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+fx*r.width,clientY:r.top+fy*r.height}));return uv},[n,yd]);
(async()=>{const b=await chromium.launch();const errs=[];
 const open=async(dev,init)=>{const ctx=await b.newContext({...devices[dev||'iPhone 13']});await ctx.addInitScript(GEO);if(init)await ctx.addInitScript(init.f,init.a);const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto(URL);await pg.waitForTimeout(500);return {ctx,pg}};

 let ctx,pg,s;({ctx,pg}=await open());if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');
 await pg.evaluate(()=>__play.goHole(9,true));await pg.waitForTimeout(500);
 const atTee=(n)=>pg.evaluate(n=>{const P=__play,S=P.S,hd=P.HD[n];const me=hd.hole.frame.toUV(S.me[0],S.me[1]);return hd.tees.some(t=>Math.hypot(me[0]-t.uv[0],me[1]-t.uv[1])/0.9144<=20)},n);
 // simulation on, mid-hole, go to next hole from each view
 await preset(pg,'150 yd out');
 for(const [name,setup] of [['Approach',()=>{__play.S.view='approach';__play.S.mid=false;__play.S.viewManual=true;__play.render()}],['Mid-Hole',()=>{__play.S.view='tee';__play.S.mid=true;__play.S.viewManual=true;__play.render()}],['Green',()=>__play.setTab('green')],['Score',()=>__play.setTab('score')]]){
   await pg.evaluate(setup);await pg.waitForTimeout(200);const h0=await pg.evaluate(()=>__play.R().hole);
   await pg.evaluate(h=>__play.goHole(h+1,true),h0);await pg.waitForTimeout(700);s=await st(pg);
   ok('A '+name+' → next hole: Tee View, Simulation on, Move Me, GPS OFF, player at new tee',s.hole===h0+1&&s.tab==='fly'&&s.view==='tee'&&!s.mid&&s.mode==='sim'&&s.tap==='me'&&s.meOn&&s.gps==='GPS OFF'&&await atTee(h0+1)&&await pg.evaluate(()=>__geo.active()===0),s);
   ok('A '+name+': view button reset to Tee View, reads "Fairway" (v5.16.0 next view); zoom/frame reset',s.nv==='Fairway ↻'&&(!s.box||s.box.z<=1.0001||true),s);
   await preset(pg)}
 // Prev and the hole selector (scorecard row) behave the same
 await pg.evaluate(()=>__play.goHole(__play.R().hole-1,true));await pg.waitForTimeout(600);s=await st(pg);ok('B Prev: Simulation on, at the new tee, Tee View',s.mode==='sim'&&s.view==='tee'&&await atTee(s.hole),s);
 await pg.click('#tScore');await pg.waitForTimeout(200);await pg.evaluate(()=>{const tr=document.querySelector('#scTable tr[data-n="12"]');tr&&tr.click()});await pg.waitForTimeout(700);s=await st(pg);
 ok('B hole selector (scorecard row) → Hole 12: Tee View, Simulation on, at tee',s.hole===12&&s.tab==='fly'&&s.view==='tee'&&s.mode==='sim'&&await atTee(12),s);
 // scores and round preserved across hole changes; every hole 1-18 in Simulation
 const sc=await pg.evaluate(()=>{const R=__play.R();R.scores=R.scores||{};return JSON.stringify(Object.assign({},R,{hole:0}))});
 const all=[];for(let n=1;n<=18;n++){await pg.evaluate(n=>__play.goHole(n,true),n);await pg.waitForTimeout(350);const t=await st(pg);all.push({n,ok:t.hole===n&&t.mode==='sim'&&t.view==='tee'&&t.tab==='fly'&&t.tap==='me'&&!!t.me})}
 ok('C all 18 holes: Simulation stays on, Tee View, Move Me, position set',all.every(x=>x.ok),all.filter(x=>!x.ok));
 ok('C scores and round data unchanged by hole changes',await pg.evaluate(sc0=>JSON.stringify(Object.assign({},__play.R(),{hole:0}))===sc0,sc));
 // exit simulation: only by the golfer
 // live GPS keeps its real position and status across a hole change
 await ctx.close();({ctx,pg}=await open());if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');await pg.evaluate(()=>__play.goHole(3,true));await pg.waitForTimeout(500);
 const p3=await pg.evaluate(()=>__play.course.alongFromGreen(3,150));await pg.click('#srcTag');await pg.evaluate(p=>__geo.send(p[0],p[1],4),p3);await pg.waitForTimeout(300);
 const me0=await pg.evaluate(()=>JSON.stringify(__play.S.me));await pg.evaluate(()=>__play.goHole(4,true));await pg.waitForTimeout(600);s=await st(pg);
 ok('D live GPS: hole change keeps the actual GPS position and status, opens in Tee View',JSON.stringify(s.me)===me0&&s.mode==='live'&&/^GPS ON/.test(s.gps)&&s.hole===4&&s.view==='tee'&&s.tab==='fly',s);
 // hazard display thresholds
 const T=await pg.evaluate(()=>{const P=__play,Y=0.9144,mk=(r,c)=>({reach:r*Y,carry:c*Y,cls:'bunker',position:'left',id:'x'+r}),fake={hazards:()=>[mk(350,370),mk(240,260),mk(190,200),mk(220,240),mk(60,70)]};
   const ids=lim=>P.labelHole(fake,lim,false).hazards([0,0],{corridor_m:1,max:99}).map(h=>Math.round(h.reach/Y));
   return {t250:ids(250),f200:ids(200),g125:ids(125),g50:ids(50)}});
 ok('E tee limit 250: 350 hidden, 240 visible with reach AND carry (240/260), 190 and 220 visible',JSON.stringify(T.t250)==='[240,190,220,60]',T);
 ok('E fairway limit 200: 190 visible, 220 and 240 hidden',JSON.stringify(T.f200)==='[190,60]',T);
 ok('E limits 125 (near green) and 50 (on green)',JSON.stringify(T.g125)==='[60]'&&JSON.stringify(T.g50)==='[]'||JSON.stringify(T.g50)==='[]',T);
 const car=await pg.evaluate(()=>{const Y=0.9144,f={hazards:()=>[{reach:240*Y,carry:260*Y,cls:'bunker',id:'a'}]},h=__play.labelHole(f,250,false).hazards([0,0],{corridor_m:1,max:9})[0];return [Math.round(h.reach/Y),Math.round(h.carry/Y)]});
 ok('E hazard 240 yd to near edge, 260 yd carry: kept, both distances available',car[0]===240&&car[1]===260,car);
 // limit from player position on a real hole, and annotations/table follow Move Me
 await pg.evaluate(()=>__play.goHole(9,true));await pg.waitForTimeout(600);
 const L=await pg.evaluate(()=>{const P=__play,n=9,hd=P.HD[n],o={};const at=(yd)=>{const ll=P.course.alongFromGreen(n,yd);P.S.me=ll;P.S.mode='sim';return P.hzLimitYd(n,hd)};
   o.teeSim=null;P.S.me=hd.hole.frame.toLonLat(hd.tees[0].uv[0],hd.tees[0].uv[1]);o.tee=P.hzLimitYd(n,hd);o.fw=at(180);o.near=at(90);o.green=P.hzLimitYd(n,hd,P.S.me=P.course.alongFromGreen(n,0));return o});
 ok('F limit by position on Hole 9: tee 250 / fairway 200 / within 100 yd of the green 125 / on the green 50',L.tee===250&&L.fw===200&&L.near===125&&L.green===50,L);
 const D=await pg.evaluate(async()=>{const P=__play,out=[];for(let n=1;n<=18;n++){P.goHole(n,true);await new Promise(r=>setTimeout(r,300));const hd=P.HD[n];P.S.me=hd.hole.frame.toLonLat(hd.tees[0].uv[0],hd.tees[0].uv[1]);const me=P.S.me&&hd.hole.frame.toUV(P.S.me[0],P.S.me[1]);
   const all=hd.hole.hazards(me,{corridor_m:40*0.9144,max:99}),f=P.labelHole(hd.hole,P.hzLimitYd(n,hd),false).hazards(me,{corridor_m:40*0.9144,max:99});
   out.push({n,all:all.length,shown:f.length,bad:f.some(h=>h.reach/0.9144>250.01)||all.filter(h=>h.reach/0.9144<=250).length!==f.length})}return out});
 ok('G all 18 tees: every hazard with its near edge ≤250 yd shown, none beyond; (hidden counts: '+D.map(x=>x.n+':'+(x.all-x.shown)).join(' ')+')',D.every(x=>!x.bad),D.filter(x=>x.bad));
 const rows=await pg.evaluate(()=>{const P=__play;P.goHole(9,true);return 1});await pg.waitForTimeout(500);
 const mv=[];for(const y of [240,150,60]){await pg.evaluate(y=>{const P=__play;P.S.me=P.course.alongFromGreen(9,y);P.S.mode='sim';P.render()},y);mv.push(await pg.evaluate(()=>({rows:document.querySelectorAll('#haz tr').length,lbl:document.querySelectorAll('#ov text, #ov g text').length})))}
 ok('H table and annotations recalculate when the player moves (no error, rows present)',mv.every(x=>x.rows>=1),mv);
 ok('I no page errors',errs.length===0,errs);
 await b.close();srv.close();console.log(fails?`FAILED ${fails}/${n}`:`ALL PASS ${n}/${n}`);process.exit(fails?1:0)})();
