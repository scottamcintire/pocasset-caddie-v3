// Surveyed Hole 8 bunker H08-BK-02 (owner field survey, 22 Dec 2026): the first feature captured with AI Caddie Survey.
// Mobile browser automation (Chromium, iPhone 13 profile; not Safari and not a physical device).
//   MC_DIR=<built folder> REF_DIR=<build without the bunker, e.g. published ai-caddie-v6.3-rc6> [OUT_DIR=<screenshots>] node tests/test_h8_bunker.js
// Checks on the page itself: the hazard table and map label from every mapped tee, no longer listed once passed, sand drawn in
// the Tee View picture inside the surveyed outline (and not in REF), Shot Advisor hazard detection, and on all 18 holes that the
// hazard tables and mapped features equal REF_DIR's everywhere except for this bunker.
'use strict';
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const DIRS={app:path.resolve(process.env.MC_DIR),ref:path.resolve(process.env.REF_DIR)},PORT=8896,OUT=process.env.OUT_DIR||'/tmp/h8_out',ID='H08-BK-02';fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);const m=/^\/(app|ref)(\/.*)$/.exec(p);if(!m){r.writeHead(404);return r.end()}
  let f=path.join(DIRS[m[1]],m[2]);if(f.endsWith('/'))f+='index.html';if(!f.startsWith(DIRS[m[1]])||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,900)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
// synthetic golfer (no real golfer's data in this public test); 200-yd club to land in the bunker from the Blue/Green box
const BAG={id:'g_t',golfer:'Test',schema:'ai-caddie-platform/golfer-profile@1',updated:'2026-12-22T08:00:00.000Z',answers:2,distances_are:'unknown',preferences:{},
  clubs:[{name:'Driver',full:205,tee_only:true},{name:'5-Hybrid',full:175},{name:'7-Iron',full:140},{name:'9-Iron',full:118},{name:'PW',full:100}]};
const STORE=JSON.stringify({schema:'ai-caddie-platform/golfer-store@1',active:'g_t',golfers:{g_t:BAG},migrations:['v6.2-repair']});
async function open(b,which){const c=await b.newContext(devices['iPhone 13']);
  await c.addInitScript(s=>{if(!sessionStorage.getItem('seeded')){localStorage.clear();localStorage.setItem('aic_golfers_v1',s);localStorage.setItem('aic_welcomed_v1','1');localStorage.setItem('aic_maps_note_v1','1');sessionStorage.setItem('seeded','1')}},STORE);
  const pg=await c.newPage();pg._errs=[];pg.on('pageerror',e=>pg._errs.push(e.message));await pg.goto('http://localhost:'+PORT+'/'+which+'/pocasset/');
  await pg.waitForFunction(()=>window.__play&&window.__play.HD,null,{timeout:15000});if(!(await pg.evaluate(()=>!!__play.R()))){await pg.click('#teeGo');await pg.waitForFunction(()=>!!__play.R())}return pg}
async function hole(pg,h){await pg.evaluate(n=>__play.goHole(n,true),h);await pg.waitForFunction(n=>__play.HD[n]&&__play.HD[n].hole&&__play.S.hd&&__play.S.hd.n===n&&__play.S.hd.data,h,{timeout:15000});await W(80)}
// put the simulated golfer at a hole-frame point; what the page shows
const at=(pg,h,uv)=>pg.evaluate(([n,uv])=>{const P=__play,hh=P.HD[n].hole;P.S.mode='sim';P.S.me=hh.frame.toLonLat(uv[0],uv[1]);P.S.viewManual=false;P.S.tf=null;if(P.S.tab!=='fly')P.setTab('fly');P.render();P.render();
  return {view:P.S.view,sum:document.getElementById('hzSum').textContent,rows:[...document.querySelectorAll('#haz tr')].slice(1).map(r=>[...r.children].map(c=>c.textContent).join('|')),labels:[...document.querySelectorAll('#ov text')].map(t=>t.textContent).join(' ')}},[h,uv]);
// mean colour of the Tee View picture inside the surveyed outline (its centre), hole-frame outline given
const sand=(pg,uv)=>pg.evaluate(async uv=>{const v=__play.HD[8].views.tee,im=new Image();im.src=v.image;await im.decode();const c=document.createElement('canvas');c.width=v.width;c.height=v.height;const g=c.getContext('2d');g.drawImage(im,0,0);
  const p=v.V.project(uv[0],uv[1]),d=g.getImageData(Math.round(p[0])-2,Math.round(p[1])-2,5,5).data;let s=[0,0,0];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)s[k]+=d[i+k]/25;return {px:p.map(Math.round),rgb:s.map(Math.round)}},uv);
const scan=(pg,h)=>pg.evaluate(n=>{const hh=__play.HD[n].hole,R={corridor_m:36.576,max:Infinity},pts=__play.HD[n].tees.map(t=>t.uv);for(let d=300;d>=25;d-=25){const q=hh.alongFromGreen(d);if(q)pts.push(q,[q[0]-12,q[1]],[q[0]+12,q[1]])}
  return {feats:hh.feats.map(f=>JSON.stringify(f)),hz:pts.map(p=>hh.hazards(p,R).map(z=>z.id+' '+z.reach.toFixed(3)+' '+z.carry.toFixed(3)))}},h);
(async()=>{const b=await chromium.launch(),A=await open(b,'app'),R=await open(b,'ref');await hole(A,8);await hole(R,8);
  const f=await A.evaluate(id=>{const x=__play.HD[8].hole.feats.find(f=>f.id===id);if(!x)return null;const u=x.uv.slice(0,-1);return {cls:x.cls,pos:x.position,status:x.status,n:u.length,c:[u.reduce((s,p)=>s+p[0],0)/u.length,u.reduce((s,p)=>s+p[1],0)/u.length]}},ID);
  ok('1 surveyed bunker is on Hole 8 (left, 22 points, marked surveyed)',f&&f.cls==='bunker'&&f.pos==='L'&&f.status==='surveyed'&&f.n===22,f);
  const tees=await A.evaluate(()=>__play.HD[8].tees.map(t=>({id:t.id,uv:t.uv})));
  const exp={'H08-TE-01':[209,232],'H08-TE-02':[195,219],'H08-TE-03':[183,207]};   // tools/pcv3.py check (independent Python calculation)
  for(const t of tees){const s=await at(A,8,t.uv),row=s.rows.find(r=>/^Bunker · left/i.test(r)),v=row?row.split('|').slice(1).map(x=>parseInt(x,10)):[],e=exp[t.id];
    ok('2 '+t.id+': hazard table lists the left bunker, front '+e[0]+' carry '+e[1]+' (±1 yd of the Python check)',v.length===2&&Math.abs(v[0]-e[0])<=1&&Math.abs(v[1]-e[1])<=1,s);
    if(t.id==='H08-TE-02'){await W(400);await A.screenshot({path:path.join(OUT,'h8_blue_tee.png')});await A.evaluate(()=>{const d=document.getElementById('hzBox');d.open=true;d.scrollIntoView({block:'center'})});await W(200);await A.screenshot({path:path.join(OUT,'h8_hazard_table.png')});await A.evaluate(()=>window.scrollTo(0,0));await at(R,8,t.uv);await W(400);await R.screenshot({path:path.join(OUT,'h8_blue_tee_before.png')})}}
  const past=await A.evaluate(()=>__play.HD[8].hole.alongFromGreen(120)),sp=await at(A,8,past);ok('3 past the bunker (120 yd out): no longer listed',!sp.rows.some(r=>/^Bunker · left/i.test(r)),sp);
  const near=await A.evaluate(()=>__play.HD[8].hole.alongFromGreen(200)),sn=await at(A,8,near);ok('3 short of the bunker (200 yd out): listed ahead',sn.rows.some(r=>/^Bunker · left/i.test(r)),sn);await W(400);await A.screenshot({path:path.join(OUT,'h8_200yd.png')});
  const s1=await sand(A,f.c),s0=await sand(R,f.c);ok('4 Tee View picture: sand inside the outline (was grass) '+JSON.stringify([s0.rgb,s1.rgb]),s1.rgb[0]>150&&s1.rgb[0]>s1.rgb[1]&&s0.rgb[1]>s0.rgb[0],[s0,s1]);
  // the owner's question of 22 Dec: each tee button puts the golfer on that tee's own box (Green = the forward box)
  for(const [t,box,e] of [['Green','H08-TE-03',[184,207]],['Blue','H08-TE-02',[196,219]],['Gold','H08-TE-01',[209,232]]]){
    const q=await A.evaluate(t=>{const x=[...document.querySelectorAll('#presets button')].find(b=>b.textContent.indexOf(t+' tee')===0);x.click();const r=[...document.querySelectorAll('#haz tr')].map(r=>[...r.children].map(c=>c.textContent)).find(r=>/^Bunker · left/.test(r[0]));return {box:(__play.mappedTee(__play.HD[8],t,8)||{}).id,row:r&&r.slice(1).map(Number),lab:__play.S.meLabel}},t);
    ok('8 '+t+' tee button: box '+box+', bunker '+e.join('/')+' yd',q.box===box&&JSON.stringify(q.row)===JSON.stringify(e),q)}
  for(const [pg,nm] of [[R,'before'],[A,'after']]){await pg.evaluate(()=>{[...document.querySelectorAll('#presets button')].find(b=>/^Green tee/.test(b.textContent)).click();window.scrollTo(0,0)});await W(400);await pg.screenshot({path:path.join(OUT,'h8_green_tee_'+nm+'.png')});
    await pg.evaluate(()=>{const h=__play.HD[8].hole,q=h.alongFromGreen(130);__play.S.me=h.frame.toLonLat(q[0],q[1]);__play.S.viewManual=false;__play.render();__play.render()});await W(400);await pg.screenshot({path:path.join(OUT,'h8_approach_'+nm+'.png')})}
  // Shot Advisor: a 205-yd tee shot from the Blue/Green box lands at the bunker's depth
  const adv=pg=>pg.evaluate(id=>{const P=__play,hd=P.HD[8],h=hd.hole,me=hd.tees.find(t=>t.id==='H08-TE-02').uv,yd=Math.round(Math.hypot(me[0]-h.centerUV[0],me[1]-h.centerUV[1])/0.9144),c=window.ADVISOR_CONFIG;
    const r=PAdvisor.recommend({hole:h,me,targetUV:h.centerUV,targetYd:yd,targetKind:'centre',centreYd:yd,par:4,teeUVs:hd.tees.map(t=>t.uv),cfg:c,posText:PFly.posText,strategy:null});return JSON.parse(JSON.stringify({attack:r.attack,smart:r.smart}))},ID);
  const a1=await adv(A),a0=await adv(R),txt=JSON.stringify(a1);ok('5 Shot Advisor detects it: a 205-yd drive reports the left bunker in range; without it no such risk',/bunker \(left\)[^"]*19\d.21\d/i.test(txt)&&!/bunker \(left\)/i.test(JSON.stringify(a0)),{a1,a0});
  console.log('INFO advisor with bunker: '+['attack','smart'].map(k=>a1[k]?k+' '+a1[k].club+' '+a1[k].range+' '+JSON.stringify(a1[k].risks):k+' -').join(' · ')+'\nINFO advisor before: '+['attack','smart'].map(k=>a0[k]?k+' '+a0[k].club+' '+a0[k].range+' '+JSON.stringify(a0[k].risks):k+' -').join(' · '));
  ok('9 no "unverified" wording in the advice; the bunker keeps its status in the data',!/unverified/i.test(txt)&&f.status==='surveyed',a1);
  const bad=[];for(let h=1;h<=18;h++){await hole(A,h);await hole(R,h);const x=await scan(A,h),y=await scan(R,h);
    if(h===8){x.feats=x.feats.filter(q=>JSON.parse(q).id!==ID);x.hz=x.hz.map(l=>l.filter(q=>!q.startsWith(ID)))}if(JSON.stringify(x)!==JSON.stringify(y))bad.push(h)}
  ok('6 all 18 holes: mapped features and hazard distances identical to the reference build, apart from this bunker',bad.length===0,bad);
  ok('7 no page errors',A._errs.length+R._errs.length===0,[A._errs,R._errs]);
  await b.close();srv.close();console.log((n-fails)+'/'+n+' passed');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
