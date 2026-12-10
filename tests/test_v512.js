// v5.12.0 acceptance tests: startup default configuration (owner requirement, 9 Dec 2026).
// Every initial load / reload: live GPS OFF, Simulation ON, Green tee selected, simulated player at the Green tee box of the
// current hole (documented start-of-line fallback when the Green tee is unmapped), Move Me, Tee View, yardages / hazards /
// advisor calculated at once. Tapping GPS OFF ends Simulation and starts live GPS. Round, hole, scores, pins, history kept.
// node tests/test_v512.js   (Playwright, iPhone 13). Serves prototype/play/. Simulated geolocation only: not an on-course GPS check.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=path.join(ROOT,'prototype','play'),PORT=8876;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const srv=http.createServer((q,res)=>{let f=path.join(PLAY,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  if(!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(PORT);
const GEO=`(()=>{const w={};let id=0;window.__geo={w,opens:0,active:()=>Object.keys(w).length,send(lon,lat,acc){for(const k in w)w[k].ok({coords:{longitude:lon,latitude:lat,accuracy:acc==null?5:acc}})}};
 Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok,err){__geo.opens++;const i=++id;w[i]={ok,err};return i},clearWatch(i){delete w[i]},getCurrentPosition(){}}});})()`;
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,500)))};
const URL='http://localhost:'+PORT+'/';
// startup state as the golfer sees it
const st=pg=>pg.evaluate(()=>{const P=__play,S=P.S,R=P.R(),g=id=>document.getElementById(id),k=R?R.hole:1,hd=P.HD[k],mt=hd?P.mappedTee(hd,'Green',k):null;
  return {hole:k,tee:R?R.tee:null,prefTee:P.prefs.tee,mode:S.mode,me:S.me,meLabel:S.meLabel,tap:S.tapMode,meOn:g('mMe').classList.contains('on'),view:S.view,mid:S.mid,tab:S.tab,
    gps:g('srcTag').textContent,gpsCls:g('srcTag').className,kind:g('liveKind').textContent,opens:__geo.opens,active:__geo.active(),wanted:P.gps.wanted(),
    greenLL:mt?mt.ll:null,mapped:!!mt,atGreen:!!mt&&!!S.me&&S.me[0]===mt.ll[0]&&S.me[1]===mt.ll[1],status:g('gpsStatus').hidden?'':g('gpsStatus').textContent,
    F:g('yF').textContent,C:g('yC').textContent,B:g('yB').textContent,lim:hd?P.hzLimitYd(k,hd):null,hz:(g('hzSum')||{}).innerText||'',
    adv:!g('adv').hidden&&!!S.adv,advC1:(g('advC1')||{}).textContent,nv:g('nextView').textContent,
    img:g('img').getAttribute('src'),R:R?JSON.stringify(R):null}});
const settle=async pg=>{await pg.waitForFunction(()=>{const P=window.__play;if(!P)return false;const k=P.R()?P.R().hole:1;return P.HD[k]&&P.S.me&&document.getElementById('yC').textContent.trim()!==''},null,{timeout:8000}).catch(()=>{});await pg.waitForTimeout(250)};
const num=t=>/^\d+$/.test(String(t).trim());
const startupOK=s=>s.mode==='sim'&&s.tee==='Green'&&s.prefTee==='Green'&&s.tap==='me'&&s.meOn&&s.view==='tee'&&!s.mid&&s.tab==='fly'&&s.gps==='GPS OFF'&&s.gpsCls==='src'&&s.kind==='SIMULATED'&&s.opens===0&&!s.wanted;
const snap=pg=>pg.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});
(async()=>{const b=await chromium.launch();const errs=[];
 const ctx=await b.newContext({...devices['iPhone 13']});await ctx.addInitScript(GEO);
 // a reload must keep what the golfer left (gps 'on' is seeded once to prove a left-on GPS still starts OFF)
 const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
 // ---- 1 first load, no round yet
 await pg.goto(URL);await settle(pg);
 let s=await st(pg),pick=await pg.evaluate(()=>({open:document.getElementById('teeModal').classList.contains('open'),on:(document.querySelector('#teeList .on')||{}).dataset}));
 ok('1a first load: Start-round dialog with Green preselected; GPS OFF, no location watch; Simulation ON (header SIMULATED), Move Me, Tee View',pick.open&&pick.on&&pick.on.t==='Green'&&s.mode==='sim'&&s.prefTee==='Green'&&s.tap==='me'&&s.view==='tee'&&s.gps==='GPS OFF'&&s.opens===0&&s.kind==='SIMULATED',{pick,s});
 await pg.click('#teeGo');await settle(pg);s=await st(pg);
 ok('1b round started: Hole 1, simulated player exactly at the mapped Green tee box',startupOK(s)&&s.hole===1&&s.atGreen,s);
 ok('1c yardages, hazards and club recommendation calculated at once (front/centre/back, tee-box hazard limit 250 yd, advisor bar shown)',num(s.F)&&num(s.C)&&num(s.B)&&s.lim===250&&/^Hazard yardages \(\d+\)/.test(s.hz)&&s.adv&&s.advC1&&s.advC1!=='—',s);
 ok('1d simulated position never presented as GPS: button GPS OFF (gray), header SIMULATED, no "GPS ON" text',s.gps==='GPS OFF'&&s.gpsCls==='src'&&s.kind==='SIMULATED'&&!/GPS ON/.test(await pg.evaluate(()=>document.body.innerText)),s);
 // ---- 2 mid-round reload: Blue tee, Hole 7, scores, today's pin, history, live GPS on, Approach view
 await pg.evaluate(()=>{document.getElementById('cardBtn').click()});await pg.click('#teeList button[data-t="Blue"]');await pg.click('#teeGo');
 await pg.evaluate(()=>__play.goHole(7,true));await settle(pg);
 await pg.click('#tScore');await pg.click('#sPlus');await pg.click('#sPlus');await pg.click('#pPlus');await pg.click('#tFly');
 await pg.evaluate(()=>{__play.pins.set(7,12,5,'L',30);const h=JSON.parse(localStorage.getItem('pocasset_v3:history')||'[]');h.push(Object.assign(JSON.parse(JSON.stringify(__play.R())),{date:'2026-12-01',finished:'2026-12-01T20:00:00Z'}));localStorage.setItem('pocasset_v3:history',JSON.stringify(h))});
 await pg.click('#srcTag');const p7=await pg.evaluate(()=>__play.course.alongFromGreen(7,150));await pg.evaluate(p=>__geo.send(p[0],p[1],4),p7);await pg.waitForTimeout(150);
 await pg.evaluate(()=>{const S=__play.S;S.view='approach';S.mid=false;S.viewManual=true;__play.render()});
 const before=await snap(pg),R0=JSON.parse(before['pocasset_v3:round']);s=await st(pg);
 ok('2 setup: Blue tee, Hole 7, scores entered, live GPS ON, Approach view',R0.tee==='Blue'&&R0.hole===7&&R0.holes[6].strokes>0&&s.mode==='live'&&/^GPS ON/.test(s.gps)&&s.view==='approach',{R0,s});
 await pg.reload();await settle(pg);s=await st(pg);const after=await snap(pg),R1=JSON.parse(after['pocasset_v3:round']);
 ok('2a reload: GPS OFF and no watch although GPS was on; Simulation ON, Move Me, Tee View',startupOK(s),s);
 ok('2b reload: current hole (7) and round kept; selected tee is Green; simulated player at the Hole 7 Green tee box',s.hole===7&&s.atGreen&&R1.tee==='Green',{s,R1});
 ok('2c reload: scores, putts, date and every other round field unchanged (only the tee is Green)',JSON.stringify(Object.assign({},R0,{tee:'Green'}))===JSON.stringify(R1),{R0,R1});
 const other=k=>!/pocasset_v3:(round|prefs|gps)$/.test(k),diff=Object.keys(Object.assign({},before,after)).filter(other).filter(k=>before[k]!==after[k]);
 ok('2d reload: pins, pin sheet, history, advisor settings and every other stored key byte-identical',diff.length===0&&/"7":\{"front":12/.test(after['pocasset_v3:pins'])&&JSON.parse(after['pocasset_v3:history']).length>=1,diff);
 const P0=JSON.parse(before['pocasset_v3:prefs']),P1=JSON.parse(after['pocasset_v3:prefs']);
 ok('2e golfer preferences unchanged except the selected tee (Green)',JSON.stringify(Object.assign({},P0,{tee:'Green'}))===JSON.stringify(P1),{P0,P1});
 ok('2f reload: yardages, hazards and club recommendation shown at once',num(s.C)&&s.lim===250&&s.adv,s);
 // ---- 3 reload from the Green and Score tabs and from Mid-Hole
 for(const how of ['green','score','mid']){
  await pg.evaluate(h=>{const S=__play.S;if(h==='mid'){S.view='tee';S.mid=true;S.viewManual=true;__play.render()}else __play.setTab(h)},how);
  await pg.reload();await settle(pg);s=await st(pg);
  ok('3 reload from '+how+': FLYOVER tab, Tee View (button "Fairway", v5.16.0 next view), Simulation at the Green tee',startupOK(s)&&s.atGreen&&s.hole===7&&/^Fairway/.test(s.nv)&&/tee/.test(s.img),s)}
 // ---- 4 GPS OFF tap: Simulation ends, live acquisition starts, simulated coordinates never become GPS
 const sim=(await st(pg)).me;await pg.click('#srcTag');await pg.waitForTimeout(60);s=await st(pg);
 ok('4a tap GPS OFF: Simulation exits (no position kept), Target mode, GPS ACQUIRING with one location watch',s.mode==='off'&&s.me===null&&s.tap==='target'&&s.gps==='GPS ACQUIRING'&&s.opens===1&&s.active===1&&s.kind!=='SIMULATED',s);
 ok('4b while acquiring, no yardage from the old simulated position',!num(s.C)&&!s.adv,s);
 const fix=await pg.evaluate(()=>__play.course.alongFromGreen(7,120));await pg.evaluate(p=>__geo.send(p[0],p[1],6),fix);await pg.waitForTimeout(120);s=await st(pg);
 ok('4c first fix: GPS ON with accuracy, position = the GPS fix (not the simulated tee), LIVE GPS',s.mode==='live'&&/^GPS ON ±7 yd/.test(s.gps)&&s.me[0]===fix[0]&&s.me[1]===fix[1]&&!(s.me[0]===sim[0]&&s.me[1]===sim[1])&&s.kind==='LIVE GPS',s);
 // ---- 5 all 18 holes: reload on each hole
 const bad=[];const fallback=[];
 for(let k=1;k<=18;k++){await pg.evaluate(k=>__play.goHole(k,true),k);await pg.reload();await settle(pg);s=await st(pg);
  const good=startupOK(s)&&s.hole===k&&!!s.me&&num(s.C)&&(s.mapped?s.atGreen&&s.lim===250&&!s.status:/not a specific tee/.test(s.meLabel)&&new RegExp('Green tee not mapped on Hole '+k).test(s.status));
  if(!s.mapped)fallback.push(k);if(!good)bad.push({k,s})}
 ok('5 all 18 holes: reload starts in Simulation at the Green tee box (or the documented start-of-line fallback with its warning where the Green tee is unmapped), GPS OFF, Move Me, Tee View, yardages shown',bad.length===0,bad);
 console.log('   Green tee unmapped (documented fallback used): '+(fallback.length?fallback.map(k=>'Hole '+k).join(', '):'none'));
 ok('no page errors',errs.length===0,errs);
 await ctx.close();await b.close();srv.close();console.log(fails?`FAILED ${fails}/${n}`:`ALL PASS ${n}/${n}`);process.exit(fails?1:0)})();
