// v5.11.0 acceptance tests (owner's iPhone feedback, 9 Dec 2026): 1 scorecard label, 2 Mid-Hole framing, 3 hazard panel, 4 Simulation messages.
// node tests/test_v511.js   (Playwright; iPhone SE / 13 / 15 Pro Max). Serves prototype/play/. Simulated geolocation only: not an on-course GPS check.
// Other suites stay authoritative for what they cover: test_v510 (Simulation across holes, Tee View reset, hazard limits), test_v59, test_advisor, test_zoom.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=path.join(ROOT,'prototype','play'),PORT=8875;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const srv=http.createServer((q,res)=>{let f=path.join(PLAY,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  if(!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(PORT);
const GEO=`(()=>{const w={};let id=0;window.__geo={w,opens:0,active:()=>Object.keys(w).length,send(lon,lat,acc){for(const k in w)w[k].ok({coords:{longitude:lon,latitude:lat,accuracy:acc==null?5:acc}})}};
 Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok,err){__geo.opens++;const i=++id;w[i]={ok,err};return i},clearWatch(i){delete w[i]},getCurrentPosition(){}}});})()`;
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,500)))};
const URL='http://localhost:'+PORT+'/';
const preset=async(pg,label)=>{await pg.evaluate(()=>{if(!document.getElementById('simBox').offsetParent&&!document.getElementById('simBtn').hidden)document.getElementById('simBtn').click()});
  const b=label?pg.locator('#presets button',{hasText:label}).first():pg.locator('#presets button').first();await b.click();await pg.waitForTimeout(250)};
(async()=>{const b=await chromium.launch();const errs=[];
 const open=async(dev)=>{const ctx=await b.newContext({...devices[dev||'iPhone 13']});await ctx.addInitScript(GEO);const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto(URL);await pg.waitForTimeout(500);
   if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');return {ctx,pg}};
 let {ctx,pg}=await open();
 // ---- 1 scorecard label
 await pg.evaluate(()=>__play.goHole(1,true));await pg.waitForTimeout(500);
 let h=await pg.evaluate(()=>({card:document.getElementById('cardBtn').textContent,meta:document.querySelector('.meta').innerText,info:document.getElementById('cardInfo').textContent,infoClosed:!document.getElementById('infoBox').open,ver:document.querySelector('.brand small').textContent}));
 ok('1a header shows "Green tee · 469 yd" (no SCORECARD / PROVISIONAL / PUBLISHED label)',/Green tee · 469 yd/.test(h.card)&&!/SCORECARD|PROVISIONAL|PUBLISHED/i.test(h.meta),h);
 ok('1b Course information (collapsed) keeps the provisional status and lists the holes that differ from the published card (8, 15)',h.infoClosed&&/provisional/i.test(h.info)&&/Hole 8 366 \(published 375\)/.test(h.info)&&/Hole 15 132 \(published 152\)/.test(h.info),h.info);
 ok('1c version v5.12.1 in the header (current build)',/v5\.12\.1/.test(h.ver),h.ver);
 const yd=await pg.evaluate(()=>{const c=__play.card;return ['Green','Blue','Gold','White','Bronze','Silver'].map(t=>c.yards(t).join(','))});
 ok('1d scorecard yardages unchanged for all six tees (same values as course.js / v5.10.0)',yd[0]==='469,368,147,326,337,167,345,366,469,344,380,112,308,361,132,477,489,389'&&yd[2]==='477,463,170,366,345,208,388,394,499,362,397,140,325,390,184,495,527,412',yd);
 // ---- 3 hazard panel (Hole 9 from the Green tee)
 await pg.evaluate(()=>__play.goHole(9,true));await pg.waitForTimeout(600);await preset(pg);
 h=await pg.evaluate(()=>{const P=__play,S=P.S,hd=P.HD[9],me=hd.hole.frame.toUV(S.me[0],S.me[1]),lim=P.hzLimitYd(9,hd),
   calc=P.labelHole(hd.hole,lim,false).hazards(me,{corridor_m:40*0.9144,max:4}).map(z=>[Math.round(z.reach/0.9144),Math.round(z.carry/0.9144)]),
   rows=[...document.querySelectorAll('#haz tr')].slice(1).map(tr=>[...tr.querySelectorAll('td.n')].map(td=>+td.textContent)).filter(x=>x.length);
   return {open:document.getElementById('hzBox').open,sum:document.getElementById('hzSum').innerText,rowTags:document.querySelectorAll('#haz .tag').length,sumTags:document.querySelectorAll('#hzSum .tag').length,
     note:!document.getElementById('hzNote').hidden,rows,calc,lim,labels:document.querySelectorAll('#ov text').length,haz:document.getElementById('haz').checkVisibility()}});
 ok('3a hazard table collapsed by default, one compact summary line',h.open===false&&/^Hazard yardages \(\d+\)/.test(h.sum)&&h.haz===false,h);
 ok('3b one consolidated UNVERIFIED notice (summary + accuracy note), no per-row badges',h.rowTags===0&&h.sumTags===1&&h.note,h);
 ok('3c table rows = existing filtered hazard calculation, front and carry both shown',JSON.stringify(h.rows)===JSON.stringify(h.calc)&&h.rows.every(r=>r.length===2),h);
 ok('3d tee box limit 250 yd and map annotations still drawn',h.lim===250&&h.labels>0,h);
 await pg.click('#hzSum');h=await pg.evaluate(()=>({open:document.getElementById('hzBox').open,haz:document.getElementById('haz').checkVisibility()}));
 ok('3e tap opens the table for reference',h.open&&h.haz===true,h);
 await pg.click('#hzSum');
 const lims=await pg.evaluate(()=>{const P=__play,S=P.S,hd=P.HD[9],o=[];for(const y of [150,60,5]){S.me=P.course.alongFromGreen(9,y);S.mode='sim';P.render();o.push(P.hzLimitYd(9,hd))}return o});
 ok('3f display thresholds unchanged: fairway 200, near green 125, on green 50',JSON.stringify(lims)==='[200,125,50]',lims);
 // ---- 4 Simulation messages
 await pg.evaluate(()=>__play.goHole(5,true));await pg.waitForTimeout(600);await preset(pg,'150 yd out');
 h=await pg.evaluate(()=>({st:document.getElementById('gpsStatus'),body:document.body.innerText,kind:document.getElementById('liveKind').textContent})).catch(()=>null);
 h=await pg.evaluate(()=>({hidden:document.getElementById('gpsStatus').hidden,txt:document.getElementById('gpsStatus').textContent,body:document.body.innerText,kind:document.getElementById('liveKind').textContent,mode:__play.S.mode,tap:__play.S.tapMode}));
 ok('4a shortcut: no status message below the map; header says SIMULATED; Move Me selected',h.hidden&&!h.txt&&h.kind==='SIMULATED'&&h.mode==='sim'&&h.tap==='me',h);
 ok('4b no "not your actual location" / "SIMULATED at" text anywhere',!/not your actual location|SIMULATED at|SIMULATED \d+ yd/i.test(h.body),h.body.slice(0,300));
 await pg.evaluate(()=>{const P=__play,hd=P.HD[5],uv=hd.hole.alongFromGreen(120),v=hd.views[P.S.view],q=v.V.project(uv[0],uv[1]),bx=P.S.box||{x:0,y:0,w:v.width,h:v.height},r=document.getElementById('stage').getBoundingClientRect();
   document.getElementById('stage').dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+(q[0]-bx.x)/bx.w*r.width,clientY:r.top+(q[1]-bx.y)/bx.h*r.height}))});await pg.waitForTimeout(200);
 h=await pg.evaluate(()=>({hidden:document.getElementById('gpsStatus').hidden,body:document.body.innerText,c:document.getElementById('yC').textContent}));
 ok('4c Move Me tap: position moves, no "SIMULATED at the spot you tapped" message',h.hidden&&!/spot you tapped/i.test(h.body)&&+h.c>100&&+h.c<140,h.c);
 await pg.evaluate(()=>__play.goHole(6,true));await pg.waitForTimeout(700);
 h=await pg.evaluate(()=>({hidden:document.getElementById('gpsStatus').hidden,txt:document.getElementById('gpsStatus').textContent,note:document.getElementById('teeNote').innerText,mode:__play.S.mode,view:__play.S.view,mid:__play.S.mid}));
 ok('4d missing tee coordinates still warned (Hole 6 Green tee not mapped), Simulation kept, Tee View',!h.hidden&&/Green tee not mapped on Hole 6/.test(h.txt)&&/isn’t mapped/.test(h.note)&&h.mode==='sim'&&h.view==='tee'&&!h.mid,h);
 await pg.evaluate(()=>__play.goHole(7,true));await pg.waitForTimeout(700);
 h=await pg.evaluate(()=>({hidden:document.getElementById('gpsStatus').hidden,mode:__play.S.mode,tap:__play.S.tapMode,gps:document.getElementById('srcTag').textContent}));
 ok('4e next hole with a mapped tee: Simulation on, Move Me, GPS OFF, warning cleared',h.hidden&&h.mode==='sim'&&h.tap==='me'&&h.gps==='GPS OFF',h);
 await ctx.close();
 // ---- 2 Mid-Hole framing, all 18 holes, three iPhones
 for(const dev of ['iPhone SE','iPhone 13','iPhone 15 Pro Max']){({ctx,pg}=await open(dev));const R=[];
  for(let k=1;k<=18;k++){await pg.evaluate(k=>__play.goHole(k,true),k);await pg.waitForTimeout(450);await preset(pg);
   await pg.evaluate(()=>{const S=__play.S;S.view='tee';S.mid=false;S.viewManual=false;__play.render()});await pg.click('#nextView');await pg.waitForTimeout(250);
   R.push(await pg.evaluate(k=>{const P=__play,S=P.S,hd=P.HD[k],v=hd.views.tee,me=hd.hole.frame.toUV(S.me[0],S.me[1]),bx=S.box,vb=document.getElementById('ov').getAttribute('viewBox').split(' ').map(Number);
     const st=document.getElementById('stage').getBoundingClientRect(),ab=document.getElementById('adv').getBoundingClientRect(),visH=Math.min(ab.top,innerHeight)-st.top;   // on-screen part of the picture
     const inBox=q=>{const p=v.V.project(q[0],q[1]);if(!p)return false;if(p[0]<0||p[0]>v.width||p[1]<0||p[1]>v.height)return true;   // beyond the rendered picture's edge (e.g. Hole 10 green top): nothing to frame
      const y=(p[1]-bx.y)/bx.h*st.height;return p[0]>=bx.x-1&&p[0]<=bx.x+bx.w+1&&p[1]>=bx.y-1&&y<=visH+1};
     const g=hd.hole.green.every(inBox),pts=P.midPoints(k,hd,me,{onCourse:true,center:+document.getElementById('yC').textContent});
     return {k,mid:S.mid,z:bx?+bx.z.toFixed(2):1,green:g,pts:pts.filter(inBox).length+'/'+pts.length,reg:!!bx&&Math.abs(vb[0]-bx.x)<0.5&&Math.abs(vb[2]-bx.w)<0.5,
       img:/tee/.test(document.getElementById('img').getAttribute('src')),labels:document.querySelectorAll('#ov text').length}},k))}
  const bad=R.filter(r=>!(r.mid&&r.z>1&&r.green&&r.reg&&r.img&&r.pts.split('/')[0]===r.pts.split('/')[1]));
  ok('2 '+dev+': Mid-Hole on all 18 holes = Tee picture zoomed (z>1), overlay registered to the same box, whole green and every framed point (line ahead, hazards ahead) on screen above the advisor bar',bad.length===0,bad);
  console.log('   '+dev+' Mid-Hole zoom from the tee: '+R.map(r=>r.k+':'+r.z).join(' '));
  const ov=await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.getElementById('cardBtn').getBoundingClientRect().height<40);
  ok('2/1 '+dev+': no horizontal overflow; tee line fits on one row',ov);
  await ctx.close()}
 ok('no page errors',errs.length===0,errs);
 await b.close();srv.close();console.log(fails?`FAILED ${fails}/${n}`:`ALL PASS ${n}/${n}`);process.exit(fails?1:0)})();
