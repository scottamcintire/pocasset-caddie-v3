// AI Caddie 6.3.0-rc.8 checks (owner feedback, 25 Dec 2026): automatic views and framing, short-game setup, wedge distances.
// Mobile browser automation (Chromium, phone profiles; NOT Safari/WebKit and NOT a physical device).
//   MC_DIR=<built folder> [OUT_DIR=<screenshots>] node tests/test_mc_rc8.js
//   [WEDGE_FIXTURE=<private json {table, expected}>]: a real golfer's table, kept in the private platform repo; the numbers in this file are
// invented. A fixture is only a test input, never a default for golfers.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const DIR=path.resolve(process.env.MC_DIR||'/tmp/mc/ai-caddie'),PORT=8898,ROOTP='/pocasset-caddie-v3/ai-caddie/',BASE='http://localhost:'+PORT+ROOTP;
const OUT=process.env.OUT_DIR||'/tmp/mc_rc8_out';fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).slice(ROOTP.length-1);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+String(JSON.stringify(d)).slice(0,1200)))};
const W=ms=>new Promise(r=>setTimeout(r,ms)),J=JSON.stringify;
const SYN={'PW':[115,84,54,27],'48° Wedge':[104,73,47,21],'52° Wedge':[93,59,37,16],'56° Wedge':[74,38,19,9]},PRIV=process.env.WEDGE_FIXTURE?JSON.parse(fs.readFileSync(process.env.WEDGE_FIXTURE,'utf8')):null,FIX=PRIV?PRIV.table:SYN,MIN=Math.min(...Object.values(FIX).map(x=>x[3])),KEYS=['full','three_quarter','half','quarter'],UI=['full','tq','half','q'];
const LONG=[{name:'Driver',full:232,tee_only:true},{name:'5-Hybrid',full:196},{name:'7-Iron',full:148},{name:'8-Iron',full:137},{name:'9-Iron',full:126}];
const fixClubs=T=>Object.keys(T||FIX).map(c=>Object.assign({name:c},Object.fromEntries(KEYS.map((k,i)=>[k,(T||FIX)[c][i]]))));
const G=(id,clubs,x)=>Object.assign({id,golfer:id,schema:'ai-caddie-platform/golfer-profile@1',updated:'2026-12-22T08:00:00.000Z',answers:2,distances_are:'unknown',clubs,preferences:{}},x||{});
const store=(g,mig)=>J({schema:'ai-caddie-platform/golfer-store@1',active:g.id,golfers:{[g.id]:Object.assign(mig===false?{}:{migrations:['v6.2-repair']},g)}});
let b;
async function ctx(dev,g,extra){const c=await b.newContext(devices[dev||'iPhone 13']);await c.addInitScript(([s,x])=>{if(sessionStorage.getItem('seeded'))return;localStorage.clear();if(s)localStorage.setItem('aic_golfers_v1',s);localStorage.setItem('aic_welcomed_v1','1');localStorage.setItem('aic_maps_note_v1','1');for(const k in x||{})localStorage.setItem(k,x[k]);sessionStorage.setItem('seeded','1')},[g?(typeof g==='string'?g:store(g)):null,extra||{}]);return c}
async function page(c,u){const p=await c.newPage();p._errs=[];p.on('pageerror',e=>p._errs.push(e.message));await p.goto(BASE+u);return p}
async function course(c,id){const p=await page(c,id+'/');await p.waitForFunction(()=>window.__play&&__play.HD,null,{timeout:15000});if(!(await p.evaluate(()=>!!__play.R()))){await p.click('#teeGo');await p.waitForFunction(()=>!!__play.R())}await p.waitForFunction(()=>__play.S.hd&&__play.S.hd.data);return p}
async function hole(p,h){await p.evaluate(n=>__play.goHole(n,true),h);await p.waitForFunction(n=>__play.S.hd&&__play.S.hd.n===n&&__play.S.hd.data,h,{timeout:15000})}
const LIB=()=>{window.T8={
  at(D){const P=__play,h=P.S.hd.data.hole;let a=null,m=1e9;for(let d=0;d<=h.lineLen/0.9144;d+=0.5){const q=h.alongFromGreen(d),y=Math.hypot(q[0]-h.centerUV[0],q[1]-h.centerUV[1])/0.9144;if(Math.abs(y-D)<m){m=Math.abs(y-D);a=q}}return a},
  state(){const P=__play,S=P.S,hd=S.hd.data,v=hd.views[S.view],bx=S.box||{x:0,y:0,w:v.width,h:v.height},st=document.getElementById('stage').getBoundingClientRect(),ab=document.getElementById('adv'),tb=document.querySelector('.tabs');
    let lim=tb.getBoundingClientRect().top;if(!ab.hidden)lim=Math.min(lim,ab.getBoundingClientRect().top);const uv=hd.hole.frame.toUV(S.me[0],S.me[1]);
    const sc=q=>{const p=v.V.project(q[0],q[1]);return p&&[st.left+(p[0]-bx.x)/bx.w*st.width,st.top+(p[1]-bx.y)/bx.h*st.height]},vis=p=>!!p&&p[0]>=2&&p[0]<=innerWidth-2&&p[1]>=st.top&&p[1]<=lim;
    const e=document.querySelector('#ov .meEdge'),r=e&&e.getBoundingClientRect();
    return {C:+document.getElementById('yC').textContent,view:S.tab!=='fly'?S.tab:S.view==='approach'?'approach':S.mid?'fairway':'tee',z:S.box?+S.box.z.toFixed(2):1,man:S.viewManual,golfer:vis(sc(uv)),clear:vis((x=>x&&[x[0],x[1]+12])(sc(uv)))&&sc(uv)[0]>=14&&sc(uv)[0]<=innerWidth-14,green:vis(sc(hd.hole.centerUV)),edge:!!e&&r.left>=0&&r.right<=innerWidth&&r.top>=st.top-1&&r.bottom<=lim+1,edgeTxt:e?e.textContent:'',next:document.getElementById('nextView').textContent}},
  put(D,mode){const P=__play,S=P.S,h=S.hd.data.hole,a=this.at(D);S.mode=mode||'sim';S.acc=mode==='live'?4:null;S.me=h.frame.toLonLat(a[0],a[1]);P.render();return this.state()},
  auto(D){const S=__play.S;S.viewManual=false;S.tf=null;S.autoView=null;return this.put(D)},
  par(){return +document.getElementById('par').textContent.replace(/\D/g,'')},len(){return __play.S.hd.data.hole.lineLen/0.9144}}};
// rc.9 (BL-311): the picture moves to its new frame; aim once it stands still. Taps during a movement are checked in test_mc_rc9.
const tapAt=async(p,D)=>{await p.waitForFunction(()=>!__play.still||__play.still(),null,{timeout:5000});const q=await p.evaluate(D=>{const S=__play.S,v=S.hd.data.views[S.view],a=T8.at(D),x=v.V.project(a[0],a[1]),bx=S.box||{x:0,y:0,w:v.width,h:v.height},r=document.getElementById('stage').getBoundingClientRect();return [r.left+(x[0]-bx.x)/bx.w*r.width,r.top+(x[1]-bx.y)/bx.h*r.height]},D);await p.mouse.click(q[0],q[1]);await W(60);return p.evaluate(()=>T8.state())};
const btn=(p,c,k)=>`#wedgeBox input[data-c="${c}"][data-w="${k}"]`;
async function views(){
 const plain=G('g_v',LONG.concat(fixClubs()));
 await Promise.all(['iPhone SE','iPhone 13','iPhone 15 Pro Max'].map(async dev=>{const c=await ctx(dev,plain);
  for(const [id,NH] of [['pocasset',18],['osprey',18],['talon',9]]){const p=await course(c,id);await p.evaluate(LIB);const bad=[],lost=[],par3=[];let cnt=0,edge=0;
   const nh=Math.min(NH,await p.evaluate(()=>document.querySelectorAll('.sc tr td').length?COURSE.scorecard.par.length:COURSE.scorecard.par.length));
   for(let h=1;h<=nh;h++){await hole(p,h);const R=await p.evaluate(()=>{const o=[],L=T8.len();for(const D of [340,305,296,250,205,195,190,183,170,155,140,120,95,70,50,30,15]){if(D>L-25)continue;o.push(Object.assign({D},T8.auto(D)))}return {par:T8.par(),L,o}});
    for(const r of R.o){cnt++;if(r.edge)edge++;if(R.par>3){const want=r.C>300?'tee':r.C>=200?'fairway':'approach';if(r.view!==want)bad.push([h,r.C,r.view,want])}else if(r.C<R.L-80&&r.view!=='approach')par3.push([h,r.C,r.view]);
     if(r.view==='approach'&&(!r.green&&r.C>25||(!r.golfer&&!r.edge)||(r.clear&&r.edge)||(r.edge&&!r.edgeTxt.includes(r.C+' yd'))))lost.push([h,r.C,r])}}
   ok(`1 ${dev} ${id}: Tee over 300, Fairway 200-300, Approach under 200 on every par 4/5 (${cnt} positions, ${nh} holes)`,!bad.length,bad.slice(0,6));
   ok(`1 ${dev} ${id}: par 3s show Approach once off the tee`,!par3.length,par3.slice(0,6));
   ok(`1 ${dev} ${id}: on Approach the green is visible and the golfer is on the picture or marked at its edge (${edge} edge markers)`,!lost.length,lost.slice(0,3));
   ok(`1 ${dev} ${id}: no page errors`,!p._errs.length,p._errs);await p.close()}
  // the owner's report, with real taps and buttons only
  const p=await course(c,'pocasset');await p.evaluate(LIB);await hole(p,1);await W(120);let s=await tapAt(p,155);
  ok(`2 ${dev}: Hole 1, GPS off, tap at 155 yd from the tee picture: Approach View`,s.view==='approach'&&Math.abs(s.C-155)<=6&&s.green&&(s.golfer||s.edge),s);await p.screenshot({path:path.join(OUT,'h1_155_'+dev.replace(/ /g,'_')+'.png')});
  await hole(p,1);await W(120);s=await tapAt(p,250);ok(`2 ${dev}: Hole 1 at 250 yd: Fairway View`,s.view==='fairway',s);
  if(dev!=='iPhone 13')return c.close();
  await hole(p,1);await W(80);await p.evaluate(()=>T8.put(60));for(let i=0;i<2;i++){await p.click('#nextView');await W(40)}s=await p.evaluate(()=>T8.state());
  ok('3 view button at 60 yd: Approach, Green, then Tee View by hand',s.view==='tee'&&s.man,s);
  s=await p.evaluate(()=>T8.put(85));ok('3 the hand-picked Tee View stays for a move under 40 yd',s.view==='tee'&&s.man,s);
  s=await tapAt(p,155);ok('3 moving on to 155 yd returns to automatic views: Approach (was: Tee View for the rest of the hole)',s.view==='approach'&&!s.man,s);
  await p.evaluate(()=>T8.put(250));await p.click('#nextView');s=await p.evaluate(()=>T8.put(235));ok('3 hand-picked Approach at 250 yd stays at 235 yd',s.view==='approach'&&s.man,s);
  s=await p.evaluate(()=>T8.put(330));ok('3 then at 330 yd: Tee View again',s.view==='tee'&&!s.man,s);
  // live GPS: 10 yd hold at 300 and 200 yd (v5.15.0/v5.16.0 rule), and GPS drift never cancels a hand-picked view
  const L=await p.evaluate(()=>{const S=__play.S;S.viewManual=false;S.tf=null;S.autoView=null;return [320,295,288,305,312,205,195,188,195,205,212].map(D=>[D,T8.put(D,'live').view])});
  ok('4 live GPS keeps a view until 10 yd past the boundary',J(L.map(x=>x[1]))===J(['tee','tee','fairway','fairway','tee','fairway','fairway','approach','approach','approach','fairway']),L);
  await p.evaluate(()=>{__play.S.autoView=null;T8.put(180,'live')});await p.click('#nextView');await p.click('#nextView');const dr=await p.evaluate(()=>[183,176,185,179].map(D=>{const s=T8.put(D,'live');return s.view+s.man}));
  ok('4 live GPS drift keeps a hand-picked view',dr.every(x=>x==='teetrue'),dr);
  await c.close()}))}
async function setup(){
 for(const dev of ['iPhone SE','iPhone 13','Pixel 7']){const c=await ctx(dev,null),p=await page(c,'welcome.html#setup');await p.fill('#name','Pat');await p.click('#meNext');for(const k of ['Driver','5-Hybrid','7-Iron','8-Iron','9-Iron'].concat(Object.keys(FIX)))await p.click(`#bag .chip[data-c="${k}"]`);
  await p.click('#bagNext');await p.click('#distNext');await p.click('#fav .chip[data-c="8-Iron"]');await p.click('#avoid .chip[data-c="7-Iron"]');await p.click('#prefNext');await W(200);
  const d=await p.evaluate(()=>{const s=document.getElementById('doneSaved'),x=document.getElementById('doneNext'),b=document.getElementById('doneFine'),r=b.getBoundingClientRect();return {next:s.nextElementSibling.id==='doneFail'&&s.nextElementSibling.nextElementSibling===x&&document.getElementById('doneFail').hidden,txt:x.textContent.replace(/\s+/g,' '),btn:b.textContent,bottom:r.bottom,h:r.height,vh:innerHeight,over:document.documentElement.scrollWidth-innerWidth,play:!!document.querySelector('#s-done a[href="index.html"]').offsetParent}});
  ok(`5 ${dev}: right under "Saved": "Make your caddie even smarter" with "Customize my short game"`,d.next&&/Make your caddie even smarter Personalize your scoring shots\. Tell us how you play inside 100 yards so your caddie can recommend the right club and swing for your game\./.test(d.txt)&&/partial wedge distances, preferred chipping clubs and layup preferences/.test(d.txt)&&d.btn==='Customize my short game'&&/Optional/.test(d.txt)&&/My caddie/.test(d.txt),d);
  ok(`5 ${dev}: large button, no sideways scroll, playing without it still offered`+(dev==='iPhone SE'?'':', on the first screen'),d.h>=44&&d.over<=0&&d.play&&(dev==='iPhone SE'||d.bottom<=d.vh),d);await p.screenshot({path:path.join(OUT,'done_'+dev.replace(/ /g,'_')+'.png'),fullPage:true});
  const cf=await p.evaluate(()=>AIC_GOLFERS.toConfig(AIC_GOLFERS.get()).preferences);ok(`6 ${dev}: a new golfer's trusted and struggle clubs reach the advice (BL-305)`,cf.favoured.includes('8-Iron')&&cf.more_reliable.some(x=>x.instead_of==='7-Iron'),cf);
  await p.click('#doneFine');await W(150);for(const k in FIX)for(let i=0;i<4;i++)await p.fill(btn(p,k,UI[i]),String(FIX[k][i]));
  const g=await p.evaluate(()=>{const h=[...document.querySelectorAll('.wedge.hd span')].map(x=>x.textContent),i=document.querySelector('#wedgeBox input'),r=i.getBoundingClientRect();return {h,mode:i.inputMode,fs:parseFloat(getComputedStyle(i).fontSize),ht:r.height,over:document.documentElement.scrollWidth-innerWidth}});
  ok(`7 ${dev}: columns Full, ¾, ½, ¼; number pad, no zoom on tap, finger-size boxes`,J(g.h)===J(['Club','Full','¾','½','¼'])&&g.mode==='numeric'&&g.fs>=16&&g.ht>=44&&g.over<=0,g);
  await p.click('#chip .chip:text-is("52°")');await p.click('#rchip .chip:text-is("56°")');await p.fill('#layOver','150');await p.screenshot({path:path.join(OUT,'wedges_'+dev.replace(/ /g,'_')+'.png'),fullPage:true});await p.click('#advSave');await W(150);
  const sv=await p.evaluate(()=>{const g=AIC_GOLFERS.get();return {c:g.clubs,cfg:AIC_GOLFERS.toConfig(g)}}),wrong=[];for(const k in FIX)for(let i=0;i<4;i++){for(const L of [sv.c,sv.cfg.clubs]){const v=(L.find(x=>x.name===k)||{})[KEYS[i]];if(v!==FIX[k][i])wrong.push([k,KEYS[i],v])}}
  ok(`7 ${dev}: all 16 distances stored under the right swing and passed on unchanged`,!wrong.length,wrong);ok(`7 ${dev}: lay-up over 150 yd, 52° tight lie and 56° rough reach the advice`,sv.cfg.preferences.approach_layup.enabled&&sv.cfg.preferences.approach_layup.min_distance_yd===150&&sv.cfg.preferences.short_game.tight_lie_club==='52° Wedge'&&sv.cfg.preferences.short_game.rough_club==='56° Wedge',sv.cfg.preferences);
  if(dev==='iPhone 13'){   // back up, restore in another browser
   const code=await p.evaluate(()=>AIC_GOLFERS.exportLink()),c2=await ctx(dev,null),q=await page(c2,'welcome.html#import');await q.fill('#code',code);await q.click('#doImport');await W(900);const r=await q.evaluate(()=>AIC_GOLFERS.get());
   ok('8 backup code restored in another browser: same clubs, swings and preferences',J(r.clubs)===J(sv.c)&&J(r.preferences)===J(await p.evaluate(()=>AIC_GOLFERS.get().preferences)),r);
   await q.click('.hub button[data-go="s-adv"]');await W(100);ok('8 ... and shown in the right columns',J(await q.$$eval('#wedgeBox input',e=>e.map(x=>+x.value)))===J([].concat(...Object.values(FIX))));await c2.close()}
  ok(`7 ${dev}: no page errors`,!p._errs.length,p._errs);await c.close()}}
async function entry(){
 const c=await ctx('iPhone 13',G('g_e',LONG.concat(fixClubs(SYN)))),p=await page(c,'welcome.html#profile');await p.click('.hub button[data-go="s-adv"]');const B=btn(p,'48° Wedge','half'),same=()=>p.evaluate(()=>AIC_GOLFERS.get().clubs.find(x=>x.name==='48° Wedge').half);
 const res=[];for(const t of ['40-50','40–50','40—50','40 to 50','50-40','40/50','45.5','45,5','-45','0','abc','999','4e1']){await p.fill(B,t);await p.click('#advSave');await W(30);const saved=await p.isVisible('#s-profile'),st=await same(),msg=await p.evaluate(()=>[...document.querySelectorAll('.msg.bad')].map(x=>x.textContent).join('|')),kept=saved?null:await p.inputValue(B);if(saved||st!==47||!msg||kept!==t)res.push([t,saved,st,msg,kept]);if(saved)await p.click('.hub button[data-go="s-adv"]')}
 ok('9 a range, decimal, text or impossible number is refused with a message; nothing is cut or saved',!res.length,res);
 await p.fill(B,'40-50');await p.dispatchEvent(B,'change');ok('9 the message suggests one number',/for example 45/.test(await p.textContent('.msg.bad')));
 for(const [k,v,re] of [['half','75',/¾ \(73\) should be longer than ½ \(75\)/],['half','20',/½ \(20\) should be longer than ¼ \(21\)/]]){await p.fill(btn(p,'48° Wedge',k),v);await p.click('#advSave');ok('9 order checked: '+v+' as '+k+' is refused',re.test(await p.textContent('.msg.bad'))&&await p.isVisible('#advErr')&&await same()===47,await p.textContent('.msg.bad'))}
 await p.fill(B,'44');await p.fill(btn(p,'48° Wedge','q'),'');await p.click('#advSave');await W(80);ok('9 corrected and saved; an emptied swing is removed',await same()===44&&await p.evaluate(()=>AIC_GOLFERS.get().clubs.find(x=>x.name==='48° Wedge').quarter===undefined));
 await p.click('.hub button[data-go="s-adv"]');await p.fill('#layOver','20');await p.click('#advSave');ok('9 lay-up distance outside 50 to 300 is refused',await p.isVisible('#advErr')&&!(await p.isVisible('#s-profile')));await c.close();
 // an earlier profile with ranges, a controlled swing, and an own-name wedge
 const old=G('g_o',LONG.slice(0,4).concat([{name:'5-Iron',full:[158,166]},{name:'W',full:113,three_quarter:86,half:57,quarter:31,estimated_swings:['three_quarter','half','quarter']},{name:'48°',full:104,three_quarter:[66,74],half:[41,49],quarter:[16,24]},{name:'52°',full:93,controlled:82,three_quarter:[52,64],half:[31,39],quarter:[11,19]},{name:'56°',full:74,three_quarter:36,half:[16,21],quarter:[6,11]}]),{preferences:{short_game:{below_yd:90,tight_lie_club:'52°',tight_lie_avoid:['56°'],prefer_partial_over_full:true}}});
 const c2=await ctx('iPhone 13',old),q=await page(c2,'welcome.html#profile');const cfg0=await q.evaluate(()=>J=JSON.stringify(AIC_GOLFERS.toConfig(AIC_GOLFERS.get()).clubs));ok('10 earlier profile: no false warning on My caddie',await q.isHidden('#hCheck'),await q.textContent('#hCheck'));
 await q.click('.hub button[data-go="s-adv"]');ok('10 saved ranges are shown whole, with the controlled swing and estimates named',await q.inputValue(btn(q,'48° Wedge','half'))==='41–49'&&/Saved range kept/.test(await q.textContent('.wedge[data-row="48° Wedge"] .msg'))&&/controlled swing 82/.test(await q.textContent('.wedge[data-row="52° Wedge"] .msg'))&&/Still an estimate: ¼, ½, ¾/.test(await q.textContent('.wedge[data-row="W"] .msg')),await q.$$eval('.msg',e=>e.map(x=>x.textContent)));
 await q.click('#advSave');await W(80);ok('10 saving without a change keeps every range and the advice exactly',await q.evaluate(()=>JSON.stringify(AIC_GOLFERS.toConfig(AIC_GOLFERS.get()).clubs))===cfg0);
 await q.click('.hub button[data-go="s-adv"]');await q.fill(btn(q,'48° Wedge','half'),'45');await q.fill(btn(q,'W','q'),'25');ok('10 a wedge with the golfer\'s own name can be a chipping club',await q.isVisible('#chip .chip:text-is("W")'));await q.click('#chip .chip:text-is("56°")');await q.click('#advSave');await W(80);
 const o=await q.evaluate(()=>{const g=AIC_GOLFERS.get(),x=n=>g.clubs.find(c=>c.name===n);return {h:x('48°').half,t:x('48°').three_quarter,w:x('W'),c:x('52°').controlled,av:g.preferences.short_game.tight_lie_avoid,sg:g.preferences.short_game.tight_lie_club}});
 ok('10 typing one number replaces only that range; an edited estimate is no longer an estimate; choosing 56° for tight lies ends "avoid"',o.h===45&&J(o.t)==='[66,74]'&&o.w.quarter===25&&J(o.w.estimated_swings)===J(['three_quarter','half'])&&o.c===82&&!o.av.length&&/^56°/.test(o.sg),o);await c2.close();
 // the old-profile repair must not rewrite a number the golfer typed (41 would have become 41-49 again)
 const ref=G('g_r',old.clubs,{status:'legacy'});delete ref.answers;const c3=await ctx('iPhone 13',store(Object.assign({},ref,{id:'g_r'}),false),{aic_profile_v1:J(ref)}),z=await page(c3,'welcome.html#profile');await z.click('.hub button[data-go="s-adv"]');await z.fill(btn(z,'48° Wedge','half'),'41');await z.fill(btn(z,'52° Wedge','q'),'');await z.click('#advSave');await W(80);await z.reload();await W(150);
 const r3=await z.evaluate(()=>AIC_GOLFERS.get().clubs.filter(c=>/48|52/.test(c.name)));ok('10 after a reload the typed 41 and the emptied ¼ are still there',r3[0].half===41&&r3[1].quarter===undefined,r3);await c3.close();
 const bad=G('g_b',LONG.concat([{name:'PW',full:110,three_quarter:50,half:80}])),c4=await ctx('iPhone 13',bad),y=await page(c4,'welcome.html#profile');ok('10 a saved profile with swings in the wrong order is pointed out on My caddie',await y.isVisible('#hCheck')&&/PW: ¾ \(50\) should be longer than ½ \(80\)/.test(await y.textContent('#hCheck')));
 const sw=await y.evaluate(()=>{const C=q=>AIC_GOLFERS.toConfig({schema:AIC_GOLFERS.schema,clubs:[{name:'PW',full:110,half:q}]}).clubs[0].half;return ['45','40-50','40–50',[50,40],'x',[40],null,-5].map(C)});ok('10 text or damaged distances in a restored profile never become a wrong yardage',J(sw)===J([45,[40,50],[40,50],[40,50],null,null,null,null]),sw);await c4.close();
 const v63=G('g_n',LONG,{trusted_clubs:['8-Iron'],struggle_clubs:['7-Iron'],tendencies:{miss:['notsure']},layup_over_yd:150});delete v63.answers;const c5=await ctx('iPhone 13',v63),x=await page(c5,'welcome.html#profile');const cf=await x.evaluate(()=>AIC_GOLFERS.toConfig(AIC_GOLFERS.get()).preferences);
 ok('10 profiles made from 20 to 25 Dec (without the answers mark) use their trusted clubs and lay-up distance again',cf.favoured.includes('8-Iron')&&cf.approach_layup.min_distance_yd===150,cf);await c5.close()}
async function advice(){
 // every yard from 5 to 118 against an independent calculation from the table; then with chipping clubs
 const near=D=>{let m=1e9,o=[];for(const c of LONG.concat(fixClubs())){if(c.tee_only)continue;for(const k of KEYS)if(c[k]!=null){const d=Math.abs(c[k]-D);if(d<m-1e-9){m=d;o=[]}if(d<=m+1e-9)o.push(c.name+'|'+k)}}return o};
 for(const [id,hn] of [['pocasset',4],['osprey',1],['talon',1]]){const c=await ctx('iPhone 13',G('g_a',LONG.concat(fixClubs()))),p=await course(c,id);await p.evaluate(LIB);await hole(p,hn);
  const run=()=>p.evaluate(()=>{const o=[];for(let D=5;D<=118;D++){const P=__play,h=P.S.hd.data.hole,a=PAdvisor.recommend({hole:Object.assign(Object.create(Object.getPrototypeOf(h)),h,{green:[[900,900],[901,900],[901,901]]}),me:T8.at(D),targetUV:h.centerUV,targetYd:D,targetKind:'centre',centreYd:D,par:4,teeUVs:[],cfg:ADVISOR_CONFIG,posText:x=>x});o.push([D,a.mode,a.attack&&a.attack.club+'|'+a.attack.swing,a.tight&&a.tight.club+'|'+a.tight.swing,a.rough&&a.rough.club+'|'+a.rough.swing])}return o});
  const A=await run(),bad=A.filter(r=>r[0]<MIN?!(r[1]==='short'&&/partial/.test(r[3])):!near(r[0]).includes(r[2])),q=A.filter(r=>/quarter$/.test(r[2]||'')&&!/three/.test(r[2])).map(r=>r[0]+':'+r[2]);
  ok(`11 ${id}: from ${MIN} to 118 yd the club and swing are the closest in the table; ¼ swings recommended at ${q.length} distances`,!bad.length&&q.length>=12&&['PW','48°','52°','56°'].every(k=>q.some(x=>x.includes(':'+k))),{bad:bad.slice(0,6),q});
  await p.evaluate(()=>{const s=JSON.parse(localStorage.aic_golfers_v1),g=s.golfers[s.active];g.preferences.short_game={below_yd:90,tight_lie_club:'52° Wedge',rough_club:'56° Wedge',tight_lie_avoid:[],prefer_partial_over_full:true};g.updated='2026-12-23T08:00:00.000Z';localStorage.aic_golfers_v1=JSON.stringify(s)});await p.reload();await p.waitForFunction(()=>window.__play&&__play.S.hd&&__play.S.hd.data);await p.evaluate(LIB);await hole(p,hn);
  if(PRIV){const Bx=await run(),w=[];for(const [D,tl,ro] of PRIV.expected){const x=Bx.find(r=>r[0]===D);if((tl&&x[3]!==tl)||(ro&&x[4]!==ro))w.push([D,x[3],x[4]])}ok(`11 ${id}: private table: tight-lie and rough clubs as expected at ${PRIV.expected.length} distances`,!w.length,w)}
  else console.log('INFO private wedge fixture not given: its expected advice was not checked');
  await p.evaluate(()=>T8.auto(20));const bar=[await p.textContent('#advC1'),await p.textContent('#advC2')];ok(`11 ${id}: at 20 yd the advice bar shows ${bar.join(' / ')}`,bar[0]==='52 · ¼'.replace('52','52°')&&/^56° · ½$/.test(bar[1]),bar);if(id==='pocasset')await p.screenshot({path:path.join(OUT,'advice_20yd.png')});
  ok(`11 ${id}: no page errors`,!p._errs.length,p._errs);await c.close()}}
(async()=>{b=await chromium.launch();const run=async f=>{try{await f()}catch(e){ok(f.name+' finished',false,e.message)}};await Promise.all([run(views),run(async function setupEntryAdvice(){await setup();await entry();await advice()})]);
 await b.close();console.log((n-fails)+'/'+n+' passed');process.exit(fails?1:0)})();
