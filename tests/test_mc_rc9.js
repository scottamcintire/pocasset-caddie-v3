// AI Caddie 6.3.0-rc.9 checks (owner 25 Dec 2026, BL-311: "zooming in briefly flashed" the whole-hole picture): every painted frame
// of a view change, also with the next picture arriving late, on all three courses. Emulated Chromium: not a physical phone, not Safari.
//   MC_DIR=<build> [OUT_DIR=<screenshots>] node tests/test_mc_rc9.js
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const DIR=path.resolve(process.env.MC_DIR),OUT=process.env.OUT_DIR,PORT=+process.env.PORT||8891,ROOTP='/pocasset-caddie-v3/ai-caddie/',BASE='http://localhost:'+PORT+ROOTP;
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).slice(ROOTP.length-1);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let n=0,pass=0;const ok=(name,c,x)=>{n++;if(c)pass++;console.log((c?'PASS ':'FAIL ')+name+(c?'':' '+JSON.stringify(x===undefined?null:x).slice(0,900)))},W=ms=>new Promise(r=>setTimeout(r,ms));
const LS={aic_welcomed_v1:'1',aic_maps_note_v1:'1',aic_tour_v1:'{"guest":{"done":1}}'};
/* in the page. A phone keeps painting an <img>'s previous picture until the new one has arrived, so 'painted' follows that.
   g = width of the green on the screen (share of the picture area) in the picture that is mostly visible: the zoom the golfer sees. */
const LIB=()=>{const last=new WeakMap(),$=i=>document.getElementById(i);window.T9={
  at(D){const h=__play.S.hd.data.hole;let a=null,m=1e9;for(let d=0;d<=h.lineLen/0.9144;d+=0.5){const q=h.alongFromGreen(d),y=Math.hypot(q[0]-h.centerUV[0],q[1]-h.centerUV[1])/0.9144;if(Math.abs(y-D)<m){m=Math.abs(y-D);a=q}}return a},
  put(D,mode){const S=__play.S,h=S.hd.data.hole,a=this.at(D);S.viewManual=false;S.tf=null;S.autoView=null;S.mode=mode||'sim';S.acc=mode==='live'?4:null;S.me=h.frame.toLonLat(a[0],a[1]);__play.render()},
  look(){const st=$('stage'),r=st.getBoundingClientRect(),vs=Object.values(__play.S.hd.data.views),L=[...st.querySelectorAll(':scope > img')].map(i=>{if(i.complete&&i.naturalWidth)last.set(i,i.getAttribute('src'));const c=getComputedStyle(i),v=vs.find(v=>v.image===last.get(i));
      return {i,v,src:last.get(i),o:c.visibility==='hidden'||!last.get(i)?0:+c.opacity,z:+c.zIndex||0,b:i.getBoundingClientRect()}}).sort((a,b)=>a.z-b.z);
    let left=1,best=null,cover=0;for(const x of L.slice().reverse()){x.s=x.o*left;left-=x.s;if(x.b.left<=r.left+1&&x.b.top<=r.top+1&&x.b.right>=r.right-1&&x.b.bottom>=r.bottom-1)cover+=x.s;if(!best||x.s>best.s)best=x}
    if(!best||!best.v)return {none:1,wait:st.classList.contains('wait'),src:best&&best.src};const xs=__play.S.hd.data.hole.green.map(p=>best.v.V.project(p[0],p[1])).filter(Boolean).map(p=>p[0]);
    return {g:(Math.max(...xs)-Math.min(...xs))/best.v.width*best.b.width/r.width,cover,pic:best.src,share:best.s,ov:getComputedStyle($('ov')).visibility==='hidden'?0:+getComputedStyle($('ov')).opacity*($('ov').innerHTML?1:0)}},
  async film(f,ms){const o=[this.look()];f();const t0=performance.now();while(performance.now()-t0<ms){await new Promise(requestAnimationFrame);o.push(Object.assign({t:Math.round(performance.now()-t0)},this.look()))}return o}}};
/* one view change must be one movement: never wider or closer than where it starts and ends, several steps, no gap, markings back */
function judge(F){const a=F[0].g,b=F[F.length-1].g,lo=Math.min(a,b)*.94,hi=Math.max(a,b)*1.06,mid=new Set(F.filter(x=>x.g>Math.min(a,b)*1.03&&x.g<Math.max(a,b)*.97).map(x=>x.g.toFixed(3))).size,big=Math.max(a,b)/Math.min(a,b)>1.15;
  const out=F.filter(x=>x.none||x.g<lo||x.g>hi),gap=F.filter(x=>x.cover<.98);
  return {ok:!out.length&&!gap.length&&(!big||mid>=4)&&F[F.length-1].ov===1,from:+a.toFixed(3),to:+b.toFixed(3),steps:mid,out:out.slice(0,2),gap:gap.slice(0,2),end:F[F.length-1]}}
(async()=>{const b=await chromium.launch();
 const mk=async(id,o={})=>{const c=await b.newContext({...devices[o.dev||'iPhone 13'],serviceWorkers:'block',reducedMotion:o.rm?'reduce':'no-preference'});await c.addInitScript(s=>{for(const k in s)localStorage.setItem(k,s[k])},LS);const p=await c.newPage();p.errs=[];p.held=new Promise(r=>p.release=r);p.on('pageerror',e=>p.errs.push(e.message));
  if(o.late)await p.route(/\/img\/hole.*approach/i,async t=>{if(!p.ready)return t.abort();await p.held;await t.continue().catch(()=>{})});   // not fetched ahead, then on its way until p.release()
  await p.goto(BASE+id+'/?explore=1');await p.waitForFunction(()=>window.__play&&__play.S.hd&&__play.S.hd.data&&!document.getElementById('stage').classList.contains('wait'));await W(500);p.ready=1;await p.evaluate(LIB);return [c,p]};
 const go=async(p,h)=>{await p.evaluate(h=>__play.goHole(h,true),h);await p.waitForFunction(h=>__play.S.hd&&__play.S.hd.n===h&&__play.S.hd.data&&!document.getElementById('stage').classList.contains('wait'),h);await W(150)};
 const shot=async(p,s)=>{if(OUT)await p.screenshot({path:path.join(OUT,s+'.png')})};
 // 1. the owner's report: Hole 1, zoom in to about 179 yd while the Approach picture is still on its way
 {const [c,p]=await mk('pocasset',{late:1});let s=0;for(const [k,D] of [['whole hole',null],['Fairway View',250]]){if(D){await p.close();const m=await mk('pocasset',{late:1});var q=m[1];await q.evaluate(()=>T9.put(250));await W(600)}
   const z=D?q:p;setTimeout(z.release,900);const F=await z.evaluate(()=>T9.film(()=>T9.put(179),2500)),j=judge(F);ok(`1 Hole 1, ${k} to 179 yd, next picture late: the view only closes in, no flash of the whole hole`,j.ok&&/approach/i.test(F[F.length-1].pic),j);
   ok(`1 ${k}: no old markings with the new distances while waiting`,F.slice(1).every(x=>/approach/i.test(x.pic)||x.ov<=.3),F.find(x=>!/approach/i.test(x.pic)&&x.ov>.3))}await c.close()}
 // 2. all courses, all holes: every change between Tee, Fairway and Approach, in and out, and closer zooms on Approach
 for(const [id,N] of [['pocasset',18],['osprey',18],['talon',9]]){const [c,p]=await mk(id),bad=[];let cnt=0;
  for(let h=1;h<=N;h++){await go(p,h);const L=await p.evaluate(()=>__play.S.hd.data.hole.lineLen/0.9144);for(const D of [330,250,150,40,150,330,80].filter(D=>D<L-20)){const F=await p.evaluate(D=>T9.film(()=>T9.put(D),900),D),j=judge(F);cnt++;if(!j.ok)bad.push([h,D,j])}}
  ok(`2 ${id}: ${cnt} view changes on ${N} holes, each one steady movement, picture area always filled, markings back at the end`,!bad.length,bad.slice(0,3).concat(bad.length));ok(`2 ${id}: no page errors`,!p.errs.length,p.errs);await c.close()}
 // 3. taps, interruptions, live GPS, view button, hole change, Reduce Motion
 {const [c,p]=await mk('pocasset');
  await p.evaluate(()=>T9.put(300));await W(700);
  const R=await p.evaluate(async()=>{const S=__play.S,st=document.getElementById('stage'),o=[];for(const [a,z,w] of [[150,60,200],[250,150,150],[250,150,620],[150,250,300]]){T9.put(a);await new Promise(r=>setTimeout(r,900));T9.put(z);await new Promise(r=>setTimeout(r,w));
     const k=T9.look(),i=[...st.querySelectorAll(':scope > img')].find(i=>i.getAttribute('src')===k.pic),v=Object.values(S.hd.data.views).find(v=>v.image===k.pic),b=i.getBoundingClientRect(),r=st.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.4,want=v.V.unproject((x-b.left)/b.width*v.width,(y-b.top)/b.height*v.height);
     S.tapMode='target';S.target=null;st.dispatchEvent(new MouseEvent('click',{clientX:x,clientY:y,bubbles:true}));o.push([a,z,w,S.target&&want?+Math.hypot(S.target[0]-want[0],S.target[1]-want[1]).toFixed(2):null]);S.target=null}return o});
  ok('3 a tap during a movement measures to the spot under the finger',R.every(x=>x[3]!==null&&x[3]<8),R);
  const E=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));for(const D of [330,150,250,60,330,120,240,150,330,170]){T9.put(D);await w(90)}T9.put(170);await w(1000);const i=document.querySelectorAll('#stage > img');return {n:i.length,op:i[0].style.opacity,ovt:document.getElementById('ov').style.transform,view:__play.S.view,still:__play.still?__play.still():null,look:T9.look()}});
  ok('3 many quick changes end clean: one picture, the right view, markings in place',E.n===1&&!E.op&&!E.ovt&&E.view==='approach'&&E.still&&/approach/i.test(E.look.pic)&&E.look.ov===1,E);
  const G=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));T9.put(140,'live');await w(900);const o=[];for(let D=136;D>=100;D-=4){__play.S.me=__play.S.hd.data.hole.frame.toLonLat(...T9.at(D));const F=await T9.film(()=>__play.render(),300);o.push(...F)}return {ov:Math.min(...o.map(x=>x.ov)),back:o.slice(1).filter((x,i)=>x.g<o[i].g*.97).length,cover:Math.min(...o.map(x=>x.cover))}});
  ok('3 walking in with live GPS: markings never blink, the zoom never jumps back',G.ov===1&&!G.back&&G.cover>.98,G);
  await go(p,2);const B=[];for(let i=0;i<2;i++){const F=await p.evaluate(()=>T9.film(()=>document.getElementById('nextView').click(),900));B.push(judge(F))}ok('3 view button (Fairway, then Approach): the same steady movement',B.every(x=>x.ok),B);
  await go(p,1);const H=await p.evaluate(()=>T9.film(()=>document.getElementById('next').click(),500));const h1=H.filter(x=>x.t>150&&(x.none||!/hole02/i.test(x.pic||x.src||'')));ok('3 next hole: the new hole\'s picture, never the previous hole\'s after a moment',!h1.length,h1.slice(0,3));
  ok('3 no page errors',!p.errs.length,p.errs);await c.close();
  const [c2,q]=await mk('pocasset',{rm:true});await q.evaluate(()=>T9.put(250));await W(100);const F=await q.evaluate(()=>T9.film(()=>T9.put(150),400)),s=new Set(F.map(x=>x.g.toFixed(3)));ok('3 Reduce Motion: a direct change without movement',s.size===2&&F[F.length-1].ov===1,[...s]);await c2.close()}
 // 4. a picture that fails: the mark and "tap to try again", then a clean picture
 {const [c,p]=await mk('pocasset');await c.close();const [c3,q]=await mk('pocasset');let stop=true;await q.route(/hole05.*approach/i,t=>stop?t.abort():t.continue());await go(q,5);await q.evaluate(()=>T9.put(150));await W(500);const e=await q.evaluate(()=>document.getElementById('stage').className);stop=false;await q.tap('#stage');await W(1500);const l=await q.evaluate(()=>[T9.look(),document.getElementById('stage').className,document.querySelectorAll('#stage > img').length]);
  ok('4 a failed Approach picture says so and loads on a tap',/err/.test(e)&&/approach/i.test(l[0].pic)&&l[0].ov===1&&!/err|wait/.test(l[1])&&l[2]===1,{e,l});await c3.close()}
 console.log(pass+'/'+n+' passed');await b.close();srv.close();process.exit(pass===n?0:1)})().catch(e=>{console.error(e);process.exit(1)});
