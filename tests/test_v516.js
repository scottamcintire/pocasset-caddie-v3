// v5.16.0 regression tests (owner, 10 Dec 2026): the view button names the NEXT view (Tee → Fairway → Approach → Green → Tee);
// "Mid-Hole" is "Fairway" on screen; Green never opens automatically. Built on the v5.15.0 checks (automatic Fairway (Mid-Hole), owner thresholds).
// v5.15.0 rules kept: Centre yardage over 300 = Tee View, 200–300 = Mid-Hole,
// under 200 = Approach; par 3s stay in Tee View; live GPS keeps the showing view until 10 yd past a boundary (no flipping on
// jitter); simulated taps apply exactly. Button = view on screen (v5.14.0 fix kept). Manual choice holds; new hole = Tee View.
// Par 3 (3, 6, 12, 15), par 4 and par 5 holes; all 18 holes forward and backward, simulated and live (geolocation stand-in).
// node tests/test_v516.js   (Playwright, iPhone 13). PLAY_DIR=<folder> optional.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const VLABEL=process.env.TEST_LABEL||'V3 test v5.16.0';   // v6: TEST_LABEL='v6.0.0-alpha.1' re-targets the version check
const ROOT=path.resolve(__dirname,'..'),PLAY=process.env.PLAY_DIR?path.resolve(process.env.PLAY_DIR):path.join(ROOT,'prototype','play'),PORT=8879;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const srv=http.createServer((q,res)=>{let f=path.join(PLAY,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  if(!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(PORT);
const GEO=`(()=>{const w={};let id=0;window.__geo={w,send(lon,lat,acc){for(const k in w)w[k].ok({coords:{longitude:lon,latitude:lat,accuracy:acc==null?5:acc}})}};
 Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok,err){const i=++id;w[i]={ok,err};return i},clearWatch(i){delete w[i]},getCurrentPosition(){}}});})()`;
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,700)))};
const NAMES={tee:'Fairway ↻',mid:'Approach ↻',approach:'Green ↻',green:'Tee ↻',score:'Tee ↻'};   // button = the NEXT view
const PAR=[5,4,3,4,4,3,4,4,5,4,4,3,4,4,3,5,5,4];
// the owner's rule, written independently of the page: plain bands; live GPS holds the current view within 10 yd past a boundary
const spec=(par,c,cur)=>{if(par===3)return 'tee';let v=c>300?'tee':c>=200?'mid':'approach';if(!cur)return v;
  if(cur==='tee'&&v==='mid'&&c>290)v='tee';else if(cur==='mid'&&v==='tee'&&c<=310)v='mid';else if(cur==='mid'&&v==='approach'&&c>=190)v='mid';else if(cur==='approach'&&v==='mid'&&c<210)v='approach';return v};
const st=pg=>pg.evaluate(()=>{const P=__play,S=P.S,g=id=>document.getElementById(id),k=P.R()?P.R().hole:1,hd=P.HD[k];
  const shown=S.tab==='green'?'green':S.tab!=='fly'?'score':S.view==='approach'?'approach':S.mid?'mid':'tee';
  const img=g('img').getAttribute('src')||'',picView=hd?(img===hd.views.approach.image?'approach':img===hd.views.tee.image?'tee':'?'):'?';
  return {hole:k,C:+g('yC').textContent,label:g('nextView').textContent,dv:g('nextView').dataset.view,shown,man:S.viewManual,picView,z:S.box?+S.box.z.toFixed(3):1,tab:S.tab,mode:S.mode}});
const synced=s=>s.label===NAMES[s.shown]&&s.dv===s.shown&&(s.tab!=='fly'||s.picView===(s.shown==='mid'?'tee':s.shown));
const settle=async pg=>{await pg.waitForFunction(()=>{const P=window.__play;if(!P)return false;const k=P.R()?P.R().hole:1;return P.HD[k]&&document.getElementById('img').getAttribute('src')},null,{timeout:8000}).catch(()=>{});await pg.waitForTimeout(150)};
(async()=>{const b=await chromium.launch(),errs=[];const ctx=await b.newContext({...devices['iPhone 13']});await ctx.addInitScript(GEO);
 const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:'+PORT+'/');await settle(pg);await pg.click('#teeGo').catch(()=>{});await settle(pg);
 let s=await st(pg);const html=fs.readFileSync(path.join(PLAY,'index.html'),'utf8');
 ok('0a version '+VLABEL+'; startup default kept: Simulation at the tee, Tee View, button "Fairway ↻"',(await pg.textContent('.brand small')).indexOf(VLABEL)>=0&&s.mode==='sim'&&s.shown==='tee'&&synced(s),s);
 ok('0b zoom curve, ZOOM_STEP and Mid-Hole framing constants unchanged; thresholds 300/200, live hold 10 yd',await pg.evaluate(()=>JSON.stringify([200,150,100,75,60,50,30,10,0].map(y=>+PFly.zoomFor(y).toFixed(4))))===JSON.stringify([1,1,1.4444,1.6,1.8268,1.95,2.3,2.8,2.8])
   &&/var MID_REACH_YD=215,MID_Z_MAX=2\.2,MID_SKIP_CARRY_YD=100;/.test(html)&&/ZOOM_STEP=0\.1;/.test(html)&&/var AUTO_TEE_YD=300,AUTO_APP_YD=200,AUTO_HYST_YD=10;/.test(html));
 const YDS=[420,330,310,305,300,295,280,250,220,205,200,198,190,150,100,60,20];
 const walk=async(how,hole,yds)=>{const out=[];for(const y of yds){
   const ll=await pg.evaluate(([k,y])=>__play.course.alongFromGreen(k,y),[hole,y]);if(!ll)continue;
   if(how==='sim')await pg.evaluate(ll=>{const S=__play.S;S.mode='sim';S.me=ll;S.meLabel='SIMULATED at the spot you tapped';S.target=null;__play.render()},ll);
   else{await pg.evaluate(ll=>__geo.send(ll[0],ll[1],5),ll);await pg.waitForTimeout(25)}
   out.push(Object.assign({y},await st(pg)))}return out};
 const atC=(k,c)=>pg.evaluate(([k,c])=>{const P=__play,S=P.S,saveMe=S.me,saveMode=S.mode;let lo=0,hi=600,best=null;   // ll on the playing line whose header centre yardage = c
   for(let i=0;i<30;i++){const m=(lo+hi)/2,ll=P.course.alongFromGreen(k,m);if(!ll){hi=m;continue}S.me=ll;S.mode='sim';P.render();const y=+document.getElementById('yC').textContent;best=ll;if(y===c)break;if(y<c)lo=m;else hi=m}
   S.me=saveMe;S.mode=saveMode;return best},[k,c]);
 const walkC=async(how,k,cs)=>{const out=[],lls=[];for(const c of cs)lls.push(await atC(k,c));   // positions found first (the search renders), then sent in order
   for(const ll of lls){
   if(how==='sim')await pg.evaluate(ll=>{const S=__play.S;S.mode='sim';S.me=ll;S.meLabel='SIMULATED at the spot you tapped';S.target=null;__play.render()},ll);
   else{await pg.evaluate(ll=>__geo.send(ll[0],ll[1],5),ll);await pg.waitForTimeout(25)}
   out.push(await st(pg))}return out};
 const check=(k,a,live,bad)=>{let cur=null;a.forEach((s,i)=>{const want=spec(PAR[k-1],s.C,live?cur:null);if(!synced(s)||s.shown!==want||(s.shown==='mid'&&!(s.z>1)))bad.push([k,s.y,want,s]);cur=s.shown})};
 // ---- 1 simulated: every hole, forward then backward; exact bands; Mid-Hole framed (z>1)
 let bad=[],seen={};for(let k=1;k<=18;k++){await pg.evaluate(k=>__play.goHole(k,true),k);await settle(pg);
   s=await st(pg);if(!(s.shown==='tee'&&synced(s)))bad.push(['open',k,s]);
   const a=[...await walk('sim',k,YDS),...await walk('sim',k,YDS.slice().reverse())];a.forEach(s=>seen[PAR[k-1]+s.shown]=1);check(k,a,false,bad)}
 ok('1 simulated, 18 holes, forward and backward: >300 Tee, 200–300 Fairway, <200 Approach, par 3 Tee; button = next view of the picture',bad.length===0&&seen['5tee']&&seen['5mid']&&seen['5approach']&&seen['4tee']&&seen['4mid']&&seen['4approach']&&seen['3tee']&&!seen['3mid']&&!seen['3approach'],{bad:bad.slice(0,3),seen});
 // ---- 2 explicit sequences: par 5 (Hole 1), par 4 (Hole 5), par 3 (Hole 3)
 const seqOf=a=>a.map(s=>s.shown[0]).join('');
 await pg.evaluate(()=>__play.goHole(1,true));await settle(pg);let a=await walk('sim',1,[420,320,280,220,150,80]),bk=await walk('sim',1,[80,150,220,280,320,420]);
 ok('2a par 5 Hole 1: 420→80 yd T,T,M,M,A,A and back A,A,M,M,T,T',seqOf(a)==='ttmmaa'&&seqOf(bk)==='aammtt'&&[...a,...bk].every(synced),{a:a.map(s=>[s.C,s.shown]),bk:bk.map(s=>[s.C,s.shown])});
 await pg.evaluate(()=>__play.goHole(5,true));await settle(pg);a=await walk('sim',5,[320,280,220,150,80]);bk=await walk('sim',5,[80,150,220,280,320]);
 ok('2b par 4 Hole 5: 320→80 yd T,M,M,A,A and back',seqOf(a)==='tmmaa'&&seqOf(bk)==='aammt'&&[...a,...bk].every(synced),{a:a.map(s=>[s.C,s.shown]),bk:bk.map(s=>[s.C,s.shown])});
 await pg.evaluate(()=>__play.goHole(3,true));await settle(pg);a=await walk('sim',3,[150,100,50,10,100]);
 ok('2c par 3 Hole 3: Tee View all the way (approach zoom by edge distance still applies)',a.length>=4&&a.every(s=>s.shown==='tee'&&synced(s))&&a.some(s=>s.z>1),a.map(s=>[s.C,s.shown,s.z]));
 // ---- 3 a real tap on the picture (Move Me), Hole 1: 320 → 280 → 180, then the "250 yd out" shortcut back
 await pg.evaluate(()=>__play.goHole(1,true));await settle(pg);
 const tapAt=async(k,y)=>{const xy=await pg.evaluate(([k,y])=>{const P=__play,S=P.S,hd=P.HD[k],v=hd.views[S.view],ll=P.course.alongFromGreen(k,y),uv=hd.hole.frame.toUV(ll[0],ll[1]),p=v.V.project(uv[0],uv[1]),
     bx=S.box||{x:0,y:0,w:v.width,h:v.height},r=document.getElementById('stage').getBoundingClientRect();if(!p)return null;return [r.left+(p[0]-bx.x)/bx.w*r.width,r.top+(p[1]-bx.y)/bx.h*r.height]},[k,y]);
   if(!xy)return {skip:y};await pg.mouse.click(xy[0],xy[1]);await pg.waitForTimeout(80);return Object.assign({y},await st(pg))};
 const taps=[await tapAt(1,320),await tapAt(1,270),await tapAt(1,215),await tapAt(1,180)];
 await pg.evaluate(()=>[...document.querySelectorAll('#presets button')].find(b=>b.textContent==='250 yd out').click());await pg.waitForTimeout(80);taps.push(Object.assign({y:'250 preset'},await st(pg)));
 ok('3 taps on the picture 320→270→215→180, then "250 yd out": Tee → Mid-Hole → Mid-Hole → Approach → Mid-Hole, button follows',taps.map(t=>t.shown).join()==='tee,mid,mid,approach,mid'&&taps.every(t=>synced(t)),taps);
 // ---- 4 manual choice holds while moving; Score; next hole resets
 await pg.evaluate(()=>__play.goHole(4,true));await settle(pg);await walk('sim',4,[320]);
 const cyc=[],labs=[];for(let i=0;i<5;i++){s=await st(pg);cyc.push(s.shown);labs.push(s.label);await pg.click('#nextView');await pg.waitForTimeout(100)}
 ok('4a manual cycle from Tee View: Tee → Fairway → Approach → Green → Tee; button read Fairway, Approach, Green, Tee, Fairway',cyc.join()==='tee,mid,approach,green,tee'&&labs.join()==='Fairway ↻,Approach ↻,Green ↻,Tee ↻,Fairway ↻',{cyc,labs});
 await pg.click('#nextView');await pg.waitForTimeout(80);   // the loop left Mid-Hole on screen: one tap → Approach (manual)
 const held=await walk('sim',4,[340,280,150,280,340]);
 ok('4b manual Approach holds while moving forward and back (no automatic switch); button stays Approach',held.every(s=>s.shown==='approach'&&s.man&&synced(s)),held.map(s=>[s.C,s.shown]));
 await pg.click('#next');await settle(pg);s=await st(pg);
 ok('4c next hole: Tee View, automatic again',s.hole===5&&s.shown==='tee'&&!s.man&&synced(s),s);
 // ---- 5 live GPS, all 18 holes, forward and backward, with the 10 yd hold
 await pg.click('#srcTag');await pg.waitForTimeout(100);bad=[];let liveN=0;
 for(let k=1;k<=18;k++){await pg.evaluate(k=>__play.goHole(k,true),k);await settle(pg);
   const a=[...await walk('live',k,YDS),...await walk('live',k,YDS.slice().reverse())].filter(s=>s.mode==='live');liveN+=a.length;check(k,a,true,bad)}
 ok('5 live GPS, 18 holes, forward and backward: same bands, 10 yd hold, button = picture ('+liveN+' fixes)',liveN>400&&bad.length===0,bad.slice(0,3));
 // ---- 6 GPS jitter around each boundary does not flip the view; a real move past it does
 await pg.evaluate(()=>__play.goHole(1,true));await settle(pg);
 const jit=async(centre,list)=>walkC('live',1,list);
 let j1=await jit(300,[330,303,297,304,296,302,298,285]),j1b=[j1.pop()];
 let j2=await jit(200,[240,203,197,204,196,202,198,185]),j2b=[j2.pop()],j3=await jit(200,[180,197,203,207,215]),j3b=[j3.pop()];
 ok('6a live jitter 303/297 yd around 300: stays Tee View; at 285 yd → Mid-Hole',j1.every(s=>s.shown==='tee')&&j1b[0].shown==='mid',j1.concat(j1b).map(s=>[s.C,s.shown]));
 ok('6b live jitter 203/197 yd around 200: stays Mid-Hole; at 185 yd → Approach',j2.every(s=>s.shown==='mid')&&j2b[0].shown==='approach',j2.concat(j2b).map(s=>[s.C,s.shown]));
 ok('6c live moving back: Approach held to 207 yd, Mid-Hole at 215 yd',j3.every(s=>s.shown==='approach')&&j3b[0].shown==='mid',j3.concat(j3b).map(s=>[s.C,s.shown]));
 // ---- 7 simulated taps apply the bands exactly (no hold): 297 → Mid-Hole, 303 → Tee
 await pg.click('#srcTag');await pg.waitForTimeout(80);const e=await walkC('sim',1,[303,297,303,199,201]);
 ok('7 simulated positions switch exactly at the thresholds (303 Tee, 297 Mid, 303 Tee, 199 Approach, 201 Mid)',e.map(s=>s.C).join()==='303,297,303,199,201'&&e.map(s=>s.shown[0]).join('')==='tmtam',e.map(s=>[s.C,s.shown]));
 // ---- 9 Green is never opened automatically: walk onto the green and past it (simulated and live) on par 3/4/5 holes
 bad=[];for(const k of [1,3,5]){await pg.evaluate(k=>__play.goHole(k,true),k);await settle(pg);
   for(const how of ['sim','live']){if(how==='live'){await pg.click('#srcTag');await pg.waitForTimeout(80)}
     const a=await walk(how,k,[60,20,5,0]);a.forEach(s=>{if(s.tab!=='fly'||!synced(s))bad.push([k,how,s])});if(how==='live'){await pg.click('#srcTag');await pg.waitForTimeout(80)}}}
 ok('9 walking onto the green (simulated and live; Holes 1, 3, 5): FLYOVER stays, Green only by tapping',bad.length===0,bad.slice(0,3));
 // ---- 10 no "Mid-Hole" anywhere on screen (all tabs, Course information, button labels and aria)
 const txt=await pg.evaluate(async()=>{const out=[];for(const t of ['fly','green','score']){__play.setTab(t);out.push(document.body.innerText)}__play.setTab('fly');
   out.push([...document.querySelectorAll('[aria-label],[title],[alt]')].map(e=>(e.getAttribute('aria-label')||'')+(e.getAttribute('title')||'')+(e.getAttribute('alt')||'')).join(' '));return out.join('\n')});
 ok('10 "Mid-Hole" no longer appears to the golfer (text, aria-labels, titles); "Fairway" is used',!/mid-?hole/i.test(txt)&&/Fairway/.test(txt));
 ok('8 no page errors',errs.length===0,errs);
 console.log((fails?'FAILED ':'ALL PASS ')+(n-fails)+'/'+n);await b.close();srv.close();process.exit(fails?1:0)})();
