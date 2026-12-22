// Shot Advisor receives the ACTIVE golfer's profile on every course, and its numbers follow that golfer's saved distances.
// Two very different golfers x three courses x simulated ball positions. MC_DIR=<build> node tests/test_mc_advice.js
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const DIR=path.resolve(process.env.MC_DIR||'/tmp/mc2/ai-caddie'),PORT=8895,BASE='http://localhost:'+PORT+'/pocasset-caddie-v3/ai-caddie/';
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).slice('/pocasset-caddie-v3/ai-caddie'.length);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':/\.js$/.test(f)?'application/javascript':/\.html$/.test(f)?'text/html':'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d).slice(0,700)))};const W=ms=>new Promise(r=>setTimeout(r,ms));
const mk=(id,name,clubs)=>({schema:'ai-caddie-platform/golfer-profile@1',id,golfer:name,answers:2,updated:'2026-12-13T10:00:00Z',strategy:'balanced',tendencies:{miss:['notsure']},clubs:clubs.map(([n,f])=>({name:n,full:f,tee_only:n==='Driver'||undefined}))});
const SHORT=mk('g1','Short',[['Driver',180],['5-Hybrid',150],['7-Iron',120],['9-Iron',95],['PW',80],['56° Wedge',55]]);
const LONG=mk('g2','Long',[['Driver',285],['3-Wood',250],['4-Iron',215],['6-Iron',190],['8-Iron',165],['PW',135],['52° Wedge',115],['58° Wedge',90]]);
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});const p=await c.newPage();
  await p.goto(BASE);const res={};
  for(const g of [SHORT,LONG]){await p.evaluate(g=>localStorage.setItem('aic_golfers_v1',JSON.stringify({schema:'ai-caddie-platform/golfer-store@1',active:g.id,golfers:{[g.id]:g}})),g);
    for(const f of ['osprey','talon','pocasset']){await p.goto(BASE+f+'/?explore=1');await W(1300);const L=[];
      for(const h of [1,2,4,7]){await p.evaluate(n=>__play.goHole(n,true),h);await W(900);const box=await p.locator('#stage').boundingBox();
        for(const fr of [.8,.6,.4,.2]){   // rc.6: positions along the playing line (taps on the map depended on the bars now restored over its bottom)
          await p.evaluate(fr=>{const P=__play,hh=P.S.hd.data.hole,a=hh.alongFromGreen(fr*hh.lineLen/0.9144);P.S.mode='sim';P.S.me=hh.frame.toLonLat(a[0],a[1]);P.render()},fr);await W(350);
          const a=await p.evaluate(()=>{const A=__play.S.adv;if(!A||!A.attack)return null;const cl=ADVISOR_CONFIG.clubs.find(c=>c.name===A.attack.club);
            const yC=+(document.getElementById('yC').textContent||'').replace(/\D/g,'');return {club:A.attack.club,swing:A.attack.swing,full:cl&&cl.full,rem:A.attack.remaining,past:A.attack.past,d:yC,mode:A.mode,clubs:ADVISOR_CONFIG.clubs.map(c=>c.name)}});
          if(a)L.push(a)}}
      res[g.golfer+'/'+f]=L;
      const bag=g.clubs.map(x=>x.name),own=L.every(a=>bag.includes(a.club)&&JSON.stringify(a.clubs)===JSON.stringify(bag));
      ok(g.golfer+' on '+f+': every recommendation is a club from this golfer\'s bag; advisor config = this golfer only ('+L.length+' positions)',L.length>=8&&own,L.slice(0,3));
      const full=L.filter(a=>a.swing==='full'&&typeof a.full==='number'&&a.d>0);
      const bad=full.filter(a=>{const r=a.past?-a.rem:a.rem,s=a.d-a.full;return r<s-25||r>s+90});   // remaining is measured along the (dogleg) playing line, so it can be longer than the straight-line difference
      ok(g.golfer+' on '+f+': remaining yards follow the saved full distance (≈ distance to green − club distance; dogleg playing line may add up to 90 yd)',full.length>=4&&!bad.length,{n:full.length,bad:bad.slice(0,3)});
      const reach=Math.max(...g.clubs.filter(x=>x.name!=='Driver').map(x=>x.full));const tooLong=L.filter(a=>a.d&&a.d<reach-20&&a.swing==='full'&&typeof a.full==='number'&&a.full>a.d+30);
      ok(g.golfer+' on '+f+': within reach, never a full club that flies more than 30 yd past the green',!tooLong.length,tooLong.slice(0,3))}}
  for(const f of ['osprey','talon','pocasset']){const A=res['Short/'+f],B=res['Long/'+f];const diff=A.filter((a,i)=>B[i]&&a.club!==B[i].club).length;
    ok(f+': the two golfers get different clubs at most positions ('+diff+'/'+Math.min(A.length,B.length)+')',diff>=Math.min(A.length,B.length)/2,{A:A.map(a=>a.club+'@'+a.d),B:B.map(a=>a.club+'@'+a.d)})}
  console.log((n-fails)+'/'+n+' passed');await b.close();srv.close();process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
