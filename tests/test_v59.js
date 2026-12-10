// v5.9.0 acceptance tests (simulated GPS only) — node tests/test_v59.js   (Playwright, iPhone 13 + SE / 15 Pro Max layout)
// Header GPS button states, GPS OFF on every load, next-view button and Mid-Hole framing on all 18 holes, Move Me default in
// Simulation, Measure a Spot, hole navigation, approach zoom, Green view, advisor bar, scoring and reload persistence.
// A fake geolocation stands in for the iPhone: this does NOT replace an on-course GPS check.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=path.join(ROOT,'prototype','play'),PORT=8873;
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

 // 1-2. GPS OFF on load even when GPS was left on, and on reload during a round (scores and hole kept)
 const seed={f:s=>{if(!sessionStorage.getItem('s')){for(const k in s)localStorage.setItem(k,s[k]);sessionStorage.setItem('s','1')}},a:{'pocasset_v3:gps':JSON.stringify({on:true,onAt:Date.now(),fixAt:Date.now()})}};
 let {ctx,pg}=await open(null,seed);
 let s=await st(pg);ok('1 initial load: GPS OFF (gray) although GPS was left on; no location watch opened',s.gps==='GPS OFF'&&s.cls==='src'&&await pg.evaluate(()=>__geo.opens===0&&JSON.parse(localStorage.getItem('pocasset_v3:gps')).on===false),s);
 if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');await pg.evaluate(()=>__play.goHole(7,true));await pg.waitForTimeout(400);
 await pg.click('#tScore');await pg.click('#sPlus');await pg.click('#sPlus');await pg.click('#pPlus');
 const sc0=await pg.evaluate(()=>({st:strokes.textContent,pu:putts.textContent,h:__play.R().holes[6],R:JSON.stringify(__play.R())}));ok('17 record scores: strokes and putts shown and saved in the round',+sc0.st>0&&+sc0.pu>0&&sc0.h.strokes===+sc0.st&&sc0.h.putts===+sc0.pu,sc0);
 await pg.click('#tFly');await pg.click('#srcTag');await pg.waitForTimeout(50);s=await st(pg);
 ok('3 tap GPS OFF: acquisition begins (amber GPS ACQUIRING, one watch)',s.gps==='GPS ACQUIRING'&&/acq/.test(s.cls)&&await pg.evaluate(()=>__geo.opens===1&&__geo.active()===1),s);
 const p7=await pg.evaluate(()=>__play.course.alongFromGreen(7,150));await pg.evaluate(p=>__geo.send(p[0],p[1],4),p7);await pg.waitForTimeout(100);s=await st(pg);
 ok('4 valid fix: green GPS ON with accuracy, live yardage',/^GPS ON ±4/.test(s.gps)&&/live/.test(s.cls)&&s.mode==='live'&&+s.c>100,s);
 await pg.click('#srcTag');await pg.click('#srcTag');await pg.evaluate(()=>{__play.gps.start();__play.gps.start()});await pg.waitForTimeout(50);
 ok('6 no duplicate tracking: off → on plus repeated starts leave exactly one active watch',await pg.evaluate(()=>__geo.active()===1),await pg.evaluate(()=>({o:__geo.opens,c:__geo.clears,a:__geo.active()})));
 await pg.evaluate(p=>__geo.send(p[0],p[1],4),p7);await pg.reload();await pg.waitForTimeout(500);s=await st(pg);
 const sc1=await pg.evaluate(()=>JSON.stringify(__play.R()));
 ok('2 reload during a round: GPS OFF, no watch; current hole and scores preserved',s.gps==='GPS OFF'&&s.hole===7&&sc1===sc0.R&&await pg.evaluate(()=>__geo.opens===0),{s,same:sc1===sc0.R});
 await pg.click('#srcTag');await pg.evaluate(p=>__geo.send(p[0],p[1],4),p7);await pg.waitForTimeout(80);const prefs0=await pg.evaluate(()=>localStorage.getItem('pocasset_v3:prefs'));
 await pg.click('#srcTag');await pg.waitForTimeout(80);s=await st(pg);
 ok('5 tap GPS ON: tracking stops (watch cleared), GPS OFF; round, hole, scores and preferences unchanged',s.gps==='GPS OFF'&&s.mode==='off'&&await pg.evaluate(()=>__geo.active()===0&&!__play.gps.wanted())&&s.hole===7&&
   await pg.evaluate(()=>JSON.stringify(__play.R()))===sc0.R&&await pg.evaluate(()=>localStorage.getItem('pocasset_v3:prefs'))===prefs0,s);
 await pg.click('#srcTag');await pg.click('#srcTag');s=await st(pg);ok('5b tap while ACQUIRING cancels: GPS OFF, no watch',s.gps==='GPS OFF'&&await pg.evaluate(()=>__geo.active()===0),s);
 await pg.click('#srcTag');await pg.evaluate(()=>__geo.fail(1));s=await st(pg);ok('5c permission denied: red GPS ERROR with iPhone help',s.gps==='GPS ERROR'&&/err/.test(s.cls)&&/permission denied/i.test(await pg.textContent('#gpsStatus')),s);
 await pg.click('#srcTag');s=await st(pg);ok('5d tap GPS ERROR retries (ACQUIRING)',s.gps==='GPS ACQUIRING'&&await pg.evaluate(()=>__geo.active()===1),s);
 await pg.click('#srcTag');ok('5e Start Live GPS button and Auto hole removed; header button only',await pg.evaluate(()=>!document.getElementById('gpsBtn')&&!document.getElementById('autoBtn')&&!document.getElementById('vTee')&&!/Start live GPS/i.test(document.body.innerText)));
 ok('5f version shown in the header',/v5\.16\.0/.test(await pg.textContent('.brand small')));
 await ctx.close();

 // 7-11. Simulation: Move Me by default; tap moves the player; Measure a Spot doesn't; GPS stays off
 ({ctx,pg}=await open());if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');await pg.evaluate(()=>__play.goHole(2,true));await pg.waitForTimeout(500);
 await preset(pg,'150 yd out');s=await st(pg);ok('7 entering Simulation selects and highlights Move Me; GPS stays OFF',s.tap==='me'&&s.meOn&&!s.tgtOn&&s.gps==='GPS OFF'&&await pg.evaluate(()=>__geo.opens===0),s);
 const before=s;await tapUV(pg,2,100);await pg.waitForTimeout(200);s=await st(pg);
 ok('8 tap map in Simulation: position, yardage and recommendation update',s.mode==='sim'&&JSON.stringify(s.me)!==JSON.stringify(before.me)&&s.c!==before.c&&s.adv&&s.adv!==before.adv,{b:[before.c,before.adv],a:[s.c,s.adv]});
 await pg.click('#mTarget');const me0=s.me;await tapUV(pg,2,60);await pg.waitForTimeout(150);s=await st(pg);
 ok('9 Measure a Spot: target measured, player not moved',s.tap==='target'&&s.tgtOn&&JSON.stringify(s.me)===JSON.stringify(me0)&&await pg.evaluate(()=>!!__play.S.target),s);
 await pg.click('#mTarget');await preset(pg,'Green tee');s=await st(pg);ok('7b choosing another shortcut re-selects Move Me',s.tap==='me'&&s.meOn,s);
 await pg.click('#srcTag');s=await st(pg);ok('10 live GPS from Simulation: simulated position cleared, Measure a Spot restored (live tap behaviour unchanged)',s.gps==='GPS ACQUIRING'&&s.mode==='off'&&!s.me&&s.tap==='target',s);
 await pg.click('#srcTag');

 // 12-16. next-view cycle and Mid-Hole on all 18 holes
 const seq=[];for(let k=0;k<5;k++){s=await st(pg);seq.push([s.tab==='fly'?(s.view==='approach'?'approach':s.mid?'mid':'tee'):s.tab,s.nv]);await pg.click('#nextView');await pg.waitForTimeout(150)}
 ok('12 cycle Tee → Fairway → Approach → Green → Tee View; v5.16.0: button names the NEXT view (Fairway, Approach, Green, Tee)',JSON.stringify(seq)===JSON.stringify([['tee','Fairway ↻'],['mid','Approach ↻'],['approach','Green ↻'],['green','Tee ↻'],['tee','Fairway ↻']]),seq);
 await pg.click('#tScore');ok('12b next-view button reachable on the Score tab',await pg.isVisible('#nextView')&&(await pg.textContent('#nextView'))==='Tee ↻');   /* v5.16.0: names the next view */await pg.click('#nextView');ok('12c from Score it returns to Tee View',(await st(pg)).tab==='fly');
 const H=[];for(let h=1;h<=18;h++){await pg.evaluate(h=>__play.goHole(h,true),h);await pg.waitForTimeout(450);await preset(pg);
  const t=await st(pg);await pg.click('#nextView');await pg.waitForTimeout(150);const m=await st(pg);
  const reg=await pg.evaluate(()=>{const S=__play.S,b=S.box;if(!b)return false;const v=__play.HD[__play.R().hole].views[S.view],vb=document.getElementById('ov').getAttribute('viewBox').split(' ').map(Number);
    return !!b&&Math.abs(vb[0]-b.x)<.01&&Math.abs(vb[1]-b.y)<.01&&Math.abs(vb[2]-b.w)<.01&&Math.abs(vb[3]-b.h)<.01&&/scale\(/.test(document.getElementById('img').style.transform)&&Math.abs(v.width/b.w-b.z)<.01});
  const pin=await pg.evaluate(()=>{const P=__play,S=P.S,n=P.R().hole,hd=P.HD[n],v=hd.views[S.view],g=v.V.project(hd.hole.centerUV[0],hd.hole.centerUV[1]),b=S.box;return !!b&&g[0]>=b.x&&g[0]<=b.x+b.w&&(g[1]>=b.y||g[1]<0&&b.y===0)&&g[1]<=b.y+b.h});   // green centre inside the frame (or above the picture's top edge, then the frame touches that edge)
  await pg.click('#nextView');await pg.waitForTimeout(150);const a=await st(pg);await pg.click('#nextView');await pg.waitForTimeout(150);const g=await st(pg);
  const green=await pg.evaluate(()=>({svg:!!document.querySelector('#greenHost svg, #greenHost canvas, #greenHost img'),hole:+document.getElementById('pinHole').textContent}));
  await pg.click('#nextView');await pg.waitForTimeout(150);const back=await st(pg);
  H.push({h,ok:t.view==='tee'&&!t.mid&&m.mid&&m.view==='tee'&&m.box&&m.box.z>1&&reg&&pin&&/tee/.test(m.img)&&a.view==='approach'&&/approach/.test(a.img)&&g.tab==='green'&&green.svg&&green.hole===h&&back.tab==='fly'&&back.view==='tee'&&!back.mid&&m.adv&&m.c!=='—',
   z:m.box&&+m.box.z.toFixed(2),reg,pin,green})}
 ok('13 all 18 holes: Tee → Mid-Hole (Tee picture framed, z>1, overlay registered to the same box, green in frame) → Approach → Green (heat map, correct hole) → Tee; yardage and recommendation present',H.every(x=>x.ok),H.filter(x=>!x.ok));
 console.log('   Mid-Hole zoom by hole: '+H.map(x=>x.h+':'+x.z).join(' '));
 await pg.evaluate(()=>__play.goHole(4,true));await pg.waitForTimeout(400);await preset(pg);await pg.click('#nextView');await pg.waitForTimeout(100);await pg.click('#next');await pg.waitForTimeout(450);s=await st(pg);
 ok('14 Next hole from Mid-Hole (v5.10.0): new hole and picture, Tee View, Simulation stays on, Move Me, player at the new tee, GPS OFF',s.hole===5&&!s.mid&&s.view==='tee'&&/hole05_/.test(s.img)&&s.mode==='sim'&&!!s.me&&s.tap==='me'&&s.meOn&&s.gps==='GPS OFF'&&s.nv==='Fairway ↻',s);   // v5.16.0 label = next view

 // 15. approach zoom unchanged (edge-distance formula) at 100 / 50 / 25 yd, in Approach view
 await pg.evaluate(()=>__play.goHole(2,true));await pg.waitForTimeout(400);await preset(pg,'150 yd out');
 const Z=[];for(const y of [100,50,25]){const r=await pg.evaluate(y=>{const P=__play,S=P.S,hd=P.HD[2];S.view='approach';S.mid=false;S.viewManual=true;const uv=hd.hole.alongFromGreen(y);S.me=hd.hole.frame.toLonLat(uv[0],uv[1]);S.mode='sim';P.render();
   const v=hd.views.approach,ey=P.edgeYards(2,S.me),g=v.V.project(hd.hole.centerUV[0],hd.hole.centerUV[1]),m=v.V.project(uv[0],uv[1]),want=PFly.zoomBox(v.width,v.height,PFly.zoomFor(ey),g,m);
   return {y,ey:+ey.toFixed(1),z:S.box&&+S.box.z.toFixed(3),want:+want.z.toFixed(3),same:want.z<=1?!S.box:!!S.box&&Math.abs(S.box.x-want.x)<.01&&Math.abs(S.box.w-want.w)<.01}},y);Z.push(r)}
 ok('15 approach zoom by distance to the nearest green EDGE unchanged at 100/50/25 yd',Z.every(z=>z.same)&&(Z[0].z||1)<Z[1].z&&Z[1].z<Z[2].z,Z);

 // 16. advisor bar expands in Approach and Mid-Hole
 await pg.click('#advBar');ok('16 recommendation bar expands with details',await pg.isVisible('#advBody')&&/ATTACK|RECOMMENDED|TIGHT LIE/.test(await pg.innerText('#advBody')));await pg.click('#advBar');
 await ctx.close();

 // 19. iPhone layout: no overlap / overflow; tap targets; bar above the tab bar (with a 34 px home-indicator inset)
 for(const dev of ['iPhone SE','iPhone 13','iPhone 15 Pro Max']){({ctx,pg}=await open(dev));if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');await pg.evaluate(()=>__play.goHole(2,true));await pg.waitForTimeout(400);await preset(pg,'150 yd out');
  for(const view of ['tee','mid','approach']){for(let k=0;k<4;k++){const c=await st(pg);if(c.tab==='fly'&&(c.view==='approach'?'approach':c.mid?'mid':'tee')===view)break;await pg.click('#nextView');await pg.waitForTimeout(150)}
   await pg.evaluate(()=>window.scrollTo(0,0));await pg.waitForTimeout(80);
   const L=await pg.evaluate(()=>{const R=id=>{const e=typeof id==='string'?document.querySelector(id):id;const r=e.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}};
     const ov=(a,b)=>a.l<b.r-1&&b.l<a.r-1&&a.t<b.b-1&&b.t<a.b-1,hb=R('#holesBtn'),gb=R('#srcTag'),br=R('.brand > div'),pv=R('#prev'),nv=R('#nextView'),nx=R('#next'),adv=R('#adv'),tabs=R('.tabs');
     return {overflow:document.documentElement.scrollWidth>innerWidth+1,hdr:!ov(hb,gb)&&!ov(br,hb)&&!ov(br,gb),nav:!ov(pv,nv)&&!ov(nv,nx)&&nx.r<=innerWidth,nvFits:document.getElementById('nextView').scrollWidth<=document.getElementById('nextView').clientWidth+1,
       taps:[gb,pv,nv,nx].every(r=>r.h>=32),bar:Math.abs(adv.b-tabs.t)<=1.5,gbH:gb.h}});
   ok(dev+' '+view+': no overlap or overflow; header GPS, Prev, next-view and Next reachable; bar flush above the tab bar',!L.overflow&&L.hdr&&L.nav&&L.nvFits&&L.taps&&L.bar,L);
   if(view==='mid')await pg.screenshot({path:path.join(ROOT,'prototype','screenshots_v59_'+dev.replace(/ /g,'_')+'_mid.png')})}
  await pg.evaluate(()=>{const s=document.createElement('style');s.textContent='.tabs{padding-bottom:34px!important}';document.head.appendChild(s);__play.render()});await pg.waitForTimeout(100);
  ok(dev+': with a 34 px home-indicator inset the bar stays flush above the tab bar',await pg.evaluate(()=>Math.abs(document.getElementById('adv').getBoundingClientRect().bottom-document.querySelector('.tabs').getBoundingClientRect().top)<=1.5));
  await ctx.close()}
 ok('no page errors',!errs.length,errs.slice(0,5));
 await b.close();srv.close();console.log(fails?'FAILED '+fails+'/'+n:'ALL PASS '+n+'/'+n);process.exit(fails?1:0)})();
