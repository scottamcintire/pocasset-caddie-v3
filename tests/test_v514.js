// v5.14.0 regression tests: the view button always names the view ON SCREEN (owner report 10 Dec 2026: the button kept
// saying "Mid" while the picture changed). Root cause fixed: the label was set before the automatic Tee/Approach choice.
// Checks, on all 18 holes, simulated (preset, tap) and live GPS (simulated geolocation stand-in), forward and backward:
// button = view on screen = picture = the unchanged v5.10.0 rule (par 3 or >200 yd to centre: Tee View, else Approach);
// manual Tee → Mid-Hole → Approach → Green → Tee cycle; a manual choice holds while moving; new hole = Tee View;
// zoom curve and Mid-Hole constants unchanged.   node tests/test_v514.js   (Playwright, iPhone 13). PLAY_DIR=<folder> optional.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=process.env.PLAY_DIR?path.resolve(process.env.PLAY_DIR):path.join(ROOT,'prototype','play'),PORT=8877;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const srv=http.createServer((q,res)=>{let f=path.join(PLAY,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  if(!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(PORT);
const GEO=`(()=>{const w={};let id=0;window.__geo={w,send(lon,lat,acc){for(const k in w)w[k].ok({coords:{longitude:lon,latitude:lat,accuracy:acc==null?5:acc}})}};
 Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok,err){const i=++id;w[i]={ok,err};return i},clearWatch(i){delete w[i]},getCurrentPosition(){}}});})()`;
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,600)))};
const NAMES={tee:'Tee View ↻',mid:'Mid-Hole ↻',approach:'Approach ↻',green:'Green ↻',score:'Score ↻'};
// what the golfer sees: button text, the view the picture belongs to, the frame
const st=pg=>pg.evaluate(()=>{const P=__play,S=P.S,g=id=>document.getElementById(id),k=P.R()?P.R().hole:1,hd=P.HD[k];
  const shown=S.tab==='green'?'green':S.tab!=='fly'?'score':S.view==='approach'?'approach':S.mid?'mid':'tee';
  const img=g('img').getAttribute('src')||'',picView=hd?(img===hd.views.approach.image?'approach':img===hd.views.tee.image?'tee':'?'):'?';
  return {hole:k,par:+g('par').textContent.replace(/\D/g,''),C:+g('yC').textContent,label:g('nextView').textContent,dv:g('nextView').dataset.view,shown,view:S.view,mid:S.mid,man:S.viewManual,picView,z:S.box?+S.box.z.toFixed(3):1,tab:S.tab,mode:S.mode}});
const synced=s=>s.label===NAMES[s.shown]&&s.dv===s.shown&&(s.tab!=='fly'||s.picView===(s.shown==='mid'?'tee':s.shown));
const rule=s=>(s.par===3||s.C>200)?'tee':'approach';
const settle=async pg=>{await pg.waitForFunction(()=>{const P=window.__play;if(!P)return false;const k=P.R()?P.R().hole:1;return P.HD[k]&&document.getElementById('img').getAttribute('src')},null,{timeout:8000}).catch(()=>{});await pg.waitForTimeout(150)};
(async()=>{const b=await chromium.launch(),errs=[];const ctx=await b.newContext({...devices['iPhone 13']});await ctx.addInitScript(GEO);
 const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:'+PORT+'/');await settle(pg);await pg.click('#teeGo').catch(()=>{});await settle(pg);
 let s=await st(pg);
 ok('0a version v5.14.0; startup Tee View, button "Tee View ↻" (names the view on screen)',/V3 test v5\.14\.0/.test(await pg.textContent('.brand small'))&&s.shown==='tee'&&s.label==='Tee View ↻'&&synced(s),s);
 ok('0b zoom curve and Mid-Hole constants unchanged',await pg.evaluate(()=>JSON.stringify([200,150,100,75,60,50,30,10,0].map(y=>+PFly.zoomFor(y).toFixed(4))))===JSON.stringify([1,1,1.4444,1.6,1.8268,1.95,2.3,2.8,2.8])
   &&/var MID_REACH_YD=215,MID_Z_MAX=2\.2,MID_SKIP_CARRY_YD=100;/.test(fs.readFileSync(path.join(PLAY,'index.html'),'utf8'))&&/ZOOM_STEP=0\.1;/.test(fs.readFileSync(path.join(PLAY,'index.html'),'utf8')));
 const YDS=[400,320,260,230,210,205,195,190,150,120,100,80,60,40,20,5];
 const walk=async(how,hole,yds)=>{const out=[];for(const y of yds){
   const ll=await pg.evaluate(([k,y])=>__play.course.alongFromGreen(k,y),[hole,y]);if(!ll)continue;
   if(how==='sim')await pg.evaluate(ll=>{const S=__play.S;S.mode='sim';S.me=ll;S.meLabel='SIMULATED at the spot you tapped';S.target=null;__play.render()},ll);
   else{await pg.evaluate(ll=>__geo.send(ll[0],ll[1],5),ll);await pg.waitForTimeout(30)}
   const s=await st(pg);out.push(Object.assign({y},s));}return out};
 // ---- 1 simulated, all 18 holes, forward then backward
 let bad=[],seen={tee:0,approach:0},trans=0,pos=0;
 for(let k=1;k<=18;k++){await pg.evaluate(k=>__play.goHole(k,true),k);await settle(pg);
   s=await st(pg);if(!(s.shown==='tee'&&synced(s)))bad.push(['open',k,s]);
   const fw=await walk('sim',k,YDS),bw=await walk('sim',k,YDS.slice().reverse());
   [...fw,...bw].forEach((s,i,a)=>{pos++;seen[s.shown]=(seen[s.shown]||0)+1;if(i&&a[i-1].shown!==s.shown)trans++;if(!synced(s)||s.shown!==rule(s)||s.mode!=='sim')bad.push([k,s])})}
 ok('1 simulated positions, 18 holes, forward and backward: button = picture = rule at every position',bad.length===0&&seen.tee>0&&seen.approach>0&&trans>=28&&pos>400,{pos,bad:bad.slice(0,4),seen,trans});
 // ---- 2 a real tap on the picture (Move Me) across the 200 yd switch, both ways (Hole 5)
 await pg.evaluate(()=>__play.goHole(5,true));await settle(pg);bad=[];
 const tapAt=async y=>{const xy=await pg.evaluate(y=>{const P=__play,S=P.S,hd=P.HD[5],v=hd.views[S.view],ll=P.course.alongFromGreen(5,y),uv=hd.hole.frame.toUV(ll[0],ll[1]),p=v.V.project(uv[0],uv[1]),
     bx=S.box||{x:0,y:0,w:v.width,h:v.height},r=document.getElementById('stage').getBoundingClientRect();return [r.left+(p[0]-bx.x)/bx.w*r.width,r.top+(p[1]-bx.y)/bx.h*r.height]},y);
   await pg.mouse.click(xy[0],xy[1]);await pg.waitForTimeout(80);return st(pg)};
 const taps=[];for(const y of [300,240,170,120])taps.push(Object.assign({y},await tapAt(y)));
 await pg.evaluate(()=>[...document.querySelectorAll('#presets button')].find(b=>b.textContent==='250 yd out').click());await pg.waitForTimeout(80);taps.push(Object.assign({y:'preset 250'},await st(pg)));
 taps.push(Object.assign({y:300},await tapAt(300)));
 ok('2 tapping the fairway (Move Me) 300→240→170→120, back with "250 yd out", tap 300: Tee View → Approach → Tee View, button follows every step',taps.map(t=>t.shown).join()==='tee,tee,approach,approach,tee,tee'&&taps.every(synced),taps);
 // ---- 3 manual cycle, from Tee View, label = view on screen at every step; Mid-Hole is framed (z>1)
 await pg.evaluate(()=>__play.goHole(4,true));await settle(pg);await walk('sim',4,[260]);
 const seq=[];for(let i=0;i<5;i++){s=await st(pg);seq.push([s.shown,s.label,s.z>1]);if(!synced(s))bad.push(['cycle',s]);await pg.click('#nextView');await pg.waitForTimeout(120)}
 ok('3 manual cycle: Tee View → Mid-Hole (framed) → Approach → Green → Tee View, label always the view on screen',JSON.stringify(seq.map(x=>x.slice(0,2)))===JSON.stringify([['tee','Tee View ↻'],['mid','Mid-Hole ↻'],['approach','Approach ↻'],['green','Green ↻'],['tee','Tee View ↻']])&&seq[1][2]&&bad.length===0,seq);
 // ---- 4 a manual choice holds while the player moves (unchanged v5.9.0 rule) and the button still matches
 await pg.evaluate(()=>{const S=__play.S;S.tab!=='fly'&&__play.setTab('fly');S.view='tee';S.mid=false;S.viewManual=false;__play.render()});await pg.click('#nextView');await pg.waitForTimeout(100);
 const held=await walk('sim',4,[230,150,90,150,230]);
 ok('4 manual Mid-Hole holds while moving forward and back; button says Mid-Hole every time',held.every(s=>s.shown==='mid'&&s.man&&synced(s)),held);
 await pg.click('#tScore');s=await st(pg);const sc=s;await pg.click('#nextView');await pg.waitForTimeout(100);s=await st(pg);
 ok('4b Score tab: button "Score ↻", tap returns to Tee View',sc.label==='Score ↻'&&s.tab==='fly'&&s.shown==='tee'&&synced(s),[sc,s]);
 await pg.click('#next');await settle(pg);s=await st(pg);
 ok('4c Next hole from a manual view: Tee View, automatic again, button "Tee View ↻"',s.hole===5&&s.shown==='tee'&&!s.man&&synced(s),s);
 // ---- 5 live GPS (simulated geolocation) uses the same rule and stays in sync, forward and backward, all 18 holes
 await pg.click('#srcTag');await pg.waitForTimeout(100);bad=[];let liveN=0;
 for(let k=1;k<=18;k++){await pg.evaluate(k=>__play.goHole(k,true),k);await settle(pg);
   const a=[...await walk('live',k,YDS),...await walk('live',k,YDS.slice().reverse())];
   a.forEach(s=>{if(s.mode!=='live')return;liveN++;if(!synced(s)||s.shown!==rule(s))bad.push([k,s])})}
 ok('5 live GPS, 18 holes, forward and backward: button = picture = same rule as simulation ('+liveN+' fixes)',liveN>200&&bad.length===0,bad.slice(0,4));
 // ---- 6 the same positions give the same view simulated and live (Hole 9)
 await pg.evaluate(()=>__play.goHole(9,true));await settle(pg);const L=await walk('live',9,YDS);
 await pg.click('#srcTag');await pg.waitForTimeout(80);const Sm=await walk('sim',9,YDS);
 ok('6 Hole 9: simulated and live give the same view and button at every distance',L.length===Sm.length&&L.every((s,i)=>s.shown===Sm[i].shown&&s.label===Sm[i].label),{L:L.map(s=>s.shown),S:Sm.map(s=>s.shown)});
 ok('7 no page errors',errs.length===0,errs);
 console.log((fails?'FAILED ':'ALL PASS ')+(n-fails)+'/'+n);await b.close();srv.close();process.exit(fails?1:0)})();
