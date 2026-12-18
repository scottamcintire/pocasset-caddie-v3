// v5.18.0 (18 Dec 2026): same checks as test_v517 on the Refined C set (greens/independent_refined_c), 3-class legend.
// v5.17.0 TEST (owner, 17 Dec 2026): CURRENT GREEN | INDEPENDENT GREEN switch with the 18 EXPERIMENTAL independent LiDAR maps.
// All 18 holes: correct image, size, orientation (approach at the bottom), EXPERIMENTAL label, legend, confidence layer and info;
// pin placed inside the green on both maps and, where both maps use the same outline, at the same ground spot; switch kept
// across holes and reloads; GPS distances, round, scores, advice untouched by the switch; CURRENT view = v5.16.0 behaviour.
// Storage: only the folder's own prefix. Devices: iPhone 13 and iPhone SE (no horizontal overflow, screenshots).
// node tests/test_v517.js   PLAY_DIR=<published folder> (default prototype/play, built with --independent). SHOTS=<dir> optional.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=process.env.PLAY_DIR?path.resolve(process.env.PLAY_DIR):path.join(ROOT,'prototype','play'),PORT=8881;
const SHOTS=process.env.SHOTS||path.join(ROOT,'prototype','screenshots_v518');fs.mkdirSync(SHOTS,{recursive:true});
const MAN=JSON.parse(fs.readFileSync(path.join(ROOT,'greens',process.env.INDEP_SET||'independent_refined_c','independent_manifest.json'),'utf8'));
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,res)=>{let f=path.join(PLAY,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  if(!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(PORT);
const GEO=`(()=>{const w={};let id=0;window.__geo={w,send(lon,lat,acc){for(const k in w)w[k].ok({coords:{longitude:lon,latitude:lat,accuracy:acc==null?5:acc}})}};
 Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok,err){const i=++id;w[i]={ok,err};return i},clearWatch(i){delete w[i]},getCurrentPosition(){}}});})()`;
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,700)))};
const inPoly=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const settle=async pg=>{await pg.waitForFunction(()=>{const P=window.__play;if(!P)return false;const k=P.R()?P.R().hole:1;return P.HD[k]&&document.getElementById('img').getAttribute('src')},null,{timeout:8000}).catch(()=>{});await pg.waitForTimeout(120)};
const G=pg=>pg.evaluate(async()=>{const g=id=>document.getElementById(id),im=g('greenHost').querySelector('img'),fl=document.querySelector('#greenHost #flag');
  if(im&&!im.complete)await new Promise(r=>{im.onload=im.onerror=r});
  let alpha=null;if(im&&fl){const c=document.createElement('canvas'),W=+fl.ownerSVGElement.viewBox.baseVal.width,s=im.naturalWidth/W;c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);
    alpha=x.getImageData(Math.round(+fl.dataset.x*s),Math.round(+fl.dataset.y*s),1,1).data[3]}
  const rot=im?im.parentElement.style.transform:'',st=im?im.closest('.gstage').getBoundingClientRect():null;
  return {n:__play.R()?__play.R().hole:null,src:im&&im.getAttribute('src'),nw:im&&im.naturalWidth,nh:im&&im.naturalHeight,alt:im&&im.alt,dsrc:im&&im.dataset.src,rot,
    flag:fl?[+fl.dataset.x,+fl.dataset.y]:null,alpha,banner:!g('xBanner').hidden&&g('xBanner').textContent,legend:g('gLegend').textContent,lview:g('gLegend').dataset.view,
    info:!g('gConf').hidden&&g('gConf').textContent,curOn:g('gsCur').classList.contains('on'),indOn:g('gsInd').classList.contains('on'),srcRow:!g('gSrcRow').hidden,
    gView:!g('gView').hidden,gViewInd:!g('gViewInd').hidden,stageW:st&&st.width,vw:innerWidth,docW:document.documentElement.scrollWidth,msg:g('pinMsg').textContent,
    hdr:[g('yF').textContent,g('yC').textContent,g('yB').textContent].join('/'),tag:!g('xTag').hidden}});
(async()=>{const b=await chromium.launch(),errs=[];
 for(const dev of ['iPhone 13','iPhone SE']){
  const ctx=await b.newContext({...devices[dev]});await ctx.addInitScript(GEO);const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(dev+': '+e.message));
  await pg.goto('http://localhost:'+PORT+'/');await settle(pg);await pg.click('#teeGo').catch(()=>{});await settle(pg);
  const D=dev==='iPhone 13'?'':' ['+dev+']';
  if(dev==='iPhone 13'){
   ok('0a version label v5.18.0 · green comparison, EXPERIMENTAL tag',/V3 test v5\.18\.0 · green comparison/.test(await pg.textContent('.brand small'))&&/EXPERIMENTAL/.test(await pg.textContent('.brand small')),await pg.textContent('.brand small'));
   ok('0b build carries 18 independent greens, each matching the manifest (file, 1x frame, outline)',await pg.evaluate(()=>COURSE.indep.length)===18&&
     JSON.stringify(await pg.evaluate(()=>COURSE.indep.map(I=>[I.hole,I.img,I.coord_W,I.coord_H,I.points.length,I.t.rotation_deg])))===JSON.stringify(MAN.holes.map(h=>[h.hole,'img/'+h.files.map.file,h.frame.width_1x,h.frame.height_1x,h.outline_uv_m.length,0])));
  }
  // start on Hole 1 green tab: default CURRENT (v5.16.0 view)
  await pg.evaluate(()=>{__play.goHole(1);__play.setTab('green')});await pg.waitForTimeout(100);let g=await G(pg);
  ok('1 default source is CURRENT GREEN; v5.16.0 Slope view, switch visible'+D,g.curOn&&!g.indOn&&g.srcRow&&g.gView&&!g.gViewInd&&!g.banner&&/_Slope_/.test(g.src)&&g.dsrc==='current',g);
  const rows=[];
  for(let h=1;h<=18;h++){
   await pg.evaluate(k=>{__play.goHole(k);__play.setTab('green')},h);await pg.waitForTimeout(60);
   await pg.click('#gsCur');const c=await G(pg);
   await pg.click('#gsInd');const i=await G(pg);const M=MAN.holes[h-1],I=await pg.evaluate(k=>COURSE.indep[k-1],h);
   await pg.click('#giConf');const cf=await G(pg);await pg.click('#giMap');
   const fx=i.flag,inside=fx&&inPoly(I.points.map(p=>[(p[0]-M.frame.origin_uv_m[0])*M.frame.px_per_m_1x,(M.frame.origin_uv_m[1]-p[1])*M.frame.px_per_m_1x]),fx[0],fx[1]);
   // same ground spot: current pin (approved pin model hole-frame metres) mapped into the independent frame by the registration affine
   const cu=await pg.evaluate(k=>{const pl=__play.pins.placed(k);return pl.res&&pl.res.uv},h),A=M.registration_check.pinmodel_uv_to_px1x;
   const exp=cu?[A[0][0]*cu[0]+A[0][1]*cu[1]+A[0][2],A[1][0]*cu[0]+A[1][1]*cu[1]+A[1][2]]:null,dpx=exp&&fx?Math.hypot(exp[0]-fx[0],exp[1]-fx[1])/M.frame.px_per_m_1x:null;
   const same=M.registration_check.iou_current_outline_vs_osm>0.99;
   rows.push({h,c,i,cf,inside,dpx,same});
   ok(`2.${h} Hole ${h}${D}: CURRENT = approved set (slope image of this hole, rotated as v5.16.0); INDEPENDENT = this hole's LiDAR map, full size, approach at the bottom (no rotation)`,
     c.n===h&&c.dsrc==='current'&&new RegExp('Hole'+String(h).padStart(2,'0')+'_(Slope|Green)_').test(c.src)&&
     i.n===h&&i.dsrc==='independent'&&i.src==='img/'+M.files.map.file&&i.nw===M.files.map.width_px&&i.nh===M.files.map.height_px&&/rotate\(0(\.0+)?deg\)|rotate\(-0(\.0+)?deg\)/.test(i.rot),{c:[c.src,c.rot],i:[i.src,i.nw,i.nh,i.rot]});
   ok(`3.${h} Hole ${h}${D}: EXPERIMENTAL banner, 3-class Refined C legend (no-arrow-under-1% note), confidence grade ${M.stats.confidence_grade} and desk-check verdict shown; Confidence layer swaps the picture and legend`,
     /EXPERIMENTAL/.test(i.banner)&&/under 2%.*2–4%.*4% and over/.test(i.legend)&&/No arrow where the slope is under 1%/.test(i.legend)&&!/2–3%/.test(i.legend)&&i.lview==='independent-map'&&new RegExp('Hole '+h+' · confidence grade '+M.stats.confidence_grade).test(i.info)&&/Desk check against a printed green book/.test(i.info)&&
     cf.src==='img/'+M.files.confidence.file&&cf.lview==='independent-confidence'&&/high.*medium.*low confidence/.test(cf.legend)&&i.gViewInd&&!i.gView,{b:i.banner,l:i.legend,info:i.info,cf:[cf.src,cf.lview]});
   ok(`4.${h} Hole ${h}${D}: pin flag on the independent map lies inside its green (outline and painted pixel)`+(same?' and within 1 m of the current map’s pin on the ground':' (outlines differ: same yardages on each map)'),
     inside&&i.alpha>0&&c.flag&&(!same||dpx<1),{inside,alpha:i.alpha,dpx,flag:i.flag,iou:M.registration_check.iou_current_outline_vs_osm});
   ok(`5.${h} Hole ${h}${D}: header GPS yardages identical on CURRENT and INDEPENDENT`,c.hdr===i.hdr&&c.hdr===cf.hdr,{c:c.hdr,i:i.hdr});
   ok(`6.${h} Hole ${h}${D}: picture fits the screen width (no sideways scrolling)`,i.docW<=i.vw&&i.stageW<=i.vw+0.5&&c.docW<=c.vw,{docW:i.docW,vw:i.vw,stageW:i.stageW});
   if([1,2,10,15].includes(h)||dev==='iPhone 13'){await pg.evaluate(()=>window.scrollTo(0,0));await pg.screenshot({path:path.join(SHOTS,`${dev.replace(/ /g,'')}_h${String(h).padStart(2,'0')}_independent.png`)})}
   if(dev==='iPhone 13'&&[1,15].includes(h)){await pg.click('#gsCur');await pg.screenshot({path:path.join(SHOTS,`${dev.replace(/ /g,'')}_h${String(h).padStart(2,'0')}_current.png`)});await pg.click('#gsInd')}
  }
  // persistence: INDEPENDENT stays when changing hole and after a reload; switching back restores CURRENT
  await pg.click('#gsInd');await pg.evaluate(()=>{__play.goHole(5);__play.setTab('green')});g=await G(pg);
  const R0=await pg.evaluate(()=>JSON.stringify(__play.R()));
  ok('7a choice kept on the next hole'+D,g.indOn&&g.dsrc==='independent'&&g.n===5,g);
  await pg.reload();await settle(pg);await pg.evaluate(()=>__play.setTab('green'));await pg.waitForTimeout(80);g=await G(pg);
  ok('7b choice kept after a reload (key green_source); round unchanged'+D,g.indOn&&g.dsrc==='independent'&&await pg.evaluate(()=>JSON.stringify(__play.R()))===R0,{g,R0});
  // switching never touches the round, scores, pins or prefs
  const sc0=await pg.evaluate(()=>JSON.stringify(__play.R()));await pg.evaluate(()=>{__play.setTab('score')});await pg.click('#sPlus');await pg.click('#pPlus');await pg.evaluate(()=>__play.setTab('green'));
  ok('7c0 a score entered on Hole 5 is saved'+D,await pg.evaluate(()=>JSON.stringify(__play.R()))!==sc0);
  const before=await pg.evaluate(()=>JSON.stringify([__play.R(),__play.pins.P,__play.prefs]));for(let k=0;k<3;k++){await pg.click('#gsCur');await pg.click('#gsInd');await pg.click('#giConf');await pg.click('#giMap')}
  ok('7c toggling sources and layers leaves round, scores, pins and preferences unchanged'+D,await pg.evaluate(()=>JSON.stringify([__play.R(),__play.pins.P,__play.prefs]))===before);
  await pg.click('#gsCur');g=await G(pg);ok('7d back to CURRENT: v5.16.0 Slope | Elevation view, no EXPERIMENTAL banner'+D,g.curOn&&g.gView&&!g.gViewInd&&!g.banner&&g.dsrc==='current',g);
  // today's pin entered on the GREEN tab moves the flag on both maps
  await pg.fill('#inFront','10');await pg.fill('#inEdge','4');await pg.fill('#inDepth',String(await pg.evaluate(()=>__play.pins.depthFor(5))));const c5=await G(pg);await pg.click('#gsInd');const i5=await G(pg);
  ok('8 today’s pin (10 yd from front, 4 from left) shown as the solid flag on both maps'+D,/today’s pin/.test(c5.msg)&&/today’s pin/.test(i5.msg)&&/independent-map outline/.test(i5.msg)&&i5.alpha>0,{c:c5.msg,i:i5.msg,a:i5.alpha});
  const keys=await pg.evaluate(()=>Object.keys(localStorage));
  const pre=await pg.evaluate(()=>PCaddie.PREFIX);
  ok('9 storage: only this build’s prefix ('+pre+') and no production / other-test keys written'+D,keys.every(k=>k.indexOf(pre)===0||!/^pocasset_v3/.test(k))&&(pre==='pocasset_v3:'||!keys.some(k=>/^pocasset_v3(_advtest)?:/.test(k))),keys);
  await ctx.close();
 }
 ok('10 no page errors',errs.length===0,errs);
 await b.close();srv.close();console.log(fails?`FAILED ${fails}/${n}`:`ALL PASS ${n}/${n}`);process.exit(fails?1:0)})();
