// Owner iPhone corrections (13 Dec): legacy profile recovery, same profile on every course, BETA banner never over the
// advisor, one club's details at a time, offline on the home screen, simulation prompts. MC_DIR=<build> node tests/test_mc_corrections.js
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const DIR=path.resolve(process.env.MC_DIR||'/tmp/mc2/ai-caddie'),PORT=8896,BASE='http://localhost:'+PORT+'/pocasset-caddie-v3/ai-caddie/';
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).slice('/pocasset-caddie-v3/ai-caddie'.length);if(p.endsWith('/'))p+='index.html';const f=path.join(DIR,p);
  if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d).slice(0,600)))};const W=ms=>new Promise(r=>setTimeout(r,ms));
const LEG={schema:'ai-caddie-platform/golfer-profile@1',golfer:'me',distances_are:'typical playing yards',clubs:[['Driver',[220,230]],['5-Hybrid',[190,200]],['7-Hybrid',[160,170]],['6-Iron',150],['7-Iron',140],['8-Iron',130],['9-Iron',120],['W',110],['48°',100],['52°',90],['56°',70]].map(([name,full])=>({name,full})),preferences:{}};
(async()=>{const b=await chromium.launch(),errs=[];
 for(const dev of ['iPhone SE','iPhone 13']){
  const c=await b.newContext({...devices[dev],serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e)));p.on('dialog',d=>d.dismiss());
  await p.goto(BASE);await p.evaluate(l=>localStorage.setItem('aic_profile_v1',JSON.stringify(l)),LEG);await p.reload();await W(400);
  const t=await p.textContent('#app');
  ok(dev+' 1 first screen offers "Use my earlier caddie" (11 clubs) and explains other apps/browsers',/Use my earlier caddie[\s\S]*11 clubs/.test(t)&&/Open in Safari/.test(t),t.slice(0,300));
  await p.click('#have summary');await W(200);await p.click('#useOld');await W(400);   // rc.6: inside "Already have a caddie?" (owner 22 Dec)
  const wb=/Welcome back, Me!/.test(await p.textContent('#app'));await p.goto(BASE+'#offline');await W(500);   // 6.3.0-rc.4: downloads moved from home to Menu › Offline courses (owner 21 Dec)
  ok(dev+' 2 one tap: home says Welcome back, Me!; Offline courses lists downloads per course with size',wb&&(await p.locator('[data-off] [data-dl]').allInnerTexts()).filter(x=>/Download for offline play · \d+ MB/.test(x)).length===3);await p.goto(BASE);await W(400);
  ok(dev+' 3 legacy profile kept unchanged (never overwritten)',JSON.stringify(JSON.parse(await p.evaluate(()=>localStorage.getItem('aic_profile_v1'))))===JSON.stringify(LEG));
  const cfgs={};
  for(const f of ['osprey','talon','pocasset']){for(const mode of ['?explore=1','?start=1']){await p.goto(BASE+f+'/'+mode);await W(1100);if(mode==='?start=1'&&await p.isVisible('#teeGo'))await p.click('#teeGo');await W(300);
    cfgs[f+mode]=await p.evaluate(()=>window.ADVISOR_CONFIG&&JSON.stringify({c:ADVISOR_CONFIG.clubs,p:ADVISOR_CONFIG.preferences}))}}
  const vals=Object.values(cfgs);
  ok(dev+' 4 same 11 clubs and preferences on Osprey, Talon, Pocasset, in Explore and Play',vals.every(v=>v&&v===vals[0])&&JSON.parse(vals[0]).c.length===11&&JSON.parse(vals[0]).c.some(x=>x.name==='W'&&x.full===110),Object.keys(cfgs).filter(k=>cfgs[k]!==vals[0]));
  for(const f of ['osprey','talon','pocasset']){
    await p.goto(BASE+f+'/?explore=1');await W(1300);
    const s=await p.evaluate(()=>({mode:__play.S.mode,me:!!__play.S.me,chip:document.getElementById('aicSim').textContent,banner:document.getElementById('provBanner')?getComputedStyle(document.getElementById('provBanner')).display:'none',warn:(document.getElementById('aicWarn')||{textContent:'n/a'}).textContent}));
    ok(dev+' 5 '+f+': explore opens in simulation with the ball on the tee; no label or Reset to tee over the map (rc.6, owner 22 Dec: the header says SIMULATED, the tee button under the map resets)',s.mode==='sim'&&s.me&&!/Reset to tee/.test(s.chip),s);
    ok(dev+' 6 '+f+': no BETA banner and no Beta / Unverified chip on the playing screen (owner 22 Dec 2026 consumer cleanup; map notes are in Course information)',s.banner==='none'&&s.warn==='n/a',s);
    let shown=0,cover=[],one=[];
    for(const h of (f==='talon'?[1,3,5,9]:[1,4,9,16])){await p.evaluate(n=>__play.goHole(n,true),h);await W(900);
      const box=await p.locator('#stage').boundingBox();await p.mouse.click(box.x+box.width*0.5,box.y+box.height*0.55);await W(500);
      const a=await p.evaluate(()=>{const el=document.getElementById('adv');if(el.hidden)return null;const r=el.getBoundingClientRect(),bad=[];
        for(let x=r.left+6;x<r.right;x+=(r.width-12)/6)for(let y=r.top+4;y<Math.min(r.bottom,innerHeight);y+=12){const e=document.elementFromPoint(x,y);if(e&&!el.contains(e))bad.push(e.id||e.className||e.tagName)}
        return {bad,club:__play.S.adv&&__play.S.adv.attack&&__play.S.adv.attack.club,two:!document.getElementById('advCell2').hidden}});
      if(!a)continue;shown++;if(a.bad.length)cover.push([h,a.bad.slice(0,3)]);
      if(a.two){await p.click('#advBar .advc:not(#advCell2)');await W(250);const v1=await p.evaluate(()=>[...document.querySelectorAll('#advBody > .ac')].filter(e=>!e.hidden).map(e=>e.querySelector('.k').textContent));
        await p.click('#advCell2');await W(250);const v2=await p.evaluate(()=>[...document.querySelectorAll('#advBody > .ac')].filter(e=>!e.hidden).map(e=>e.querySelector('.k').textContent));
        one.push([h,v1,v2]);await p.click('#advCell2');await W(200)}}
    ok(dev+' 7 '+f+': personalised advice shown after tapping the map (simulated ball)',shown>=3,shown);
    ok(dev+' 8 '+f+': nothing covers the Shot Advisor bar (sampled points)',!cover.length,cover);
    ok(dev+' 9 '+f+': one club\'s details at a time; tapping the other club replaces them',one.length>0&&one.every(([h,a1,a2])=>a1.length===1&&a2.length===1&&a1[0]!==a2[0]),one)}
  // name the legacy W club without losing its distance
  await p.goto(BASE+'welcome.html#profile');await W(400);const hub=await p.textContent('#hBagList');
  ok(dev+' 10 My caddie bag list: each club with its distance; W shown exactly as the golfer named it, "W" (v6.3: owner sprint 20 Dec 2026 item D, golfer-defined names; replaces the v6.2 "W (wedge)" label)',/W110 yd/.test(hub)&&!/PW|W \(wedge\)/.test(hub)&&/Driver220–230 yd/.test(hub),hub);
  await p.click('.hub button[data-go="s-dist"]');await p.click('button.ed[data-ren="W"]');await p.fill('.nm input','50° Wedge');await p.press('.nm input','Enter');await W(200);   // v6.3: rename button (the v6.2 "What is this club?" select is gone)
await p.click('#distNext');await W(300);
  const cl=await p.evaluate(()=>AIC_GOLFERS.get().clubs.map(c=>c.name+':'+JSON.stringify(c.full)));
  ok(dev+' 11 renaming W to 50° Wedge keeps 110 yd and the other 10 clubs',cl.includes('50° Wedge:110')&&!cl.some(x=>/^W:/.test(x))&&cl.length===11,cl);
  if(dev==='iPhone SE'){await p.goto(BASE+'talon/?explore=1');await W(1500);await p.click('#advBar').catch(()=>{});await W(300);await p.screenshot({path:'/tmp/mc_talon_se.png'})}
  await c.close()}
 const real=errs.filter(e=>!/goatcounter/.test(e));ok('12 no page errors',!real.length,real.slice(0,4));
 console.log((n-fails)+'/'+n+' passed');await b.close();srv.close();process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
