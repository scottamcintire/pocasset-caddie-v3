// AI Caddie 6.3.0-rc.10 checks (owner 25 Dec 2026, BL-311): four-color INDEPENDENT greens on all 18 Pocasset holes; everything else as
// in rc.9. Emulated Chromium: not a physical phone, not Safari.
//   MC_DIR=<build> REF_DIR=<published ai-caddie-v6.3-rc9> [OUT_DIR=<screenshots>] node tests/test_mc_rc10.js
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const DIR=path.resolve(process.env.MC_DIR),REF=process.env.REF_DIR&&path.resolve(process.env.REF_DIR),OUT=process.env.OUT_DIR,PORT=+process.env.PORT||8893,ROOTP='/pocasset-caddie-v3/';
const MIME={'.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]).slice(ROOTP.length),[b,...s]=u.split('/'),D={new:DIR,ref:REF}[b];let p=s.join('/');if(!p||p.endsWith('/'))p+='index.html';const f=D&&path.join(D,p);
  if(!f||!f.startsWith(D)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let n=0,pass=0;const ok=(name,c,x)=>{n++;if(c)pass++;console.log((c?'PASS ':'FAIL ')+name+(c?'':' '+JSON.stringify(x===undefined?null:x).slice(0,900)))},W=ms=>new Promise(r=>setTimeout(r,ms));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const LS={aic_welcomed_v1:'1',aic_maps_note_v1:'1',aic_tour_v1:'{"guest":{"done":1}}'},COL=['#45b06a','#ecb84c','#dd7a2c','#c23f36'],LAB=['under 2%','2–4%','4–6%','6% and over'];
if(!REF){console.error('REF_DIR (published rc.9 folder) is required');process.exit(1)}
const ST=JSON.parse(fs.readFileSync(path.join(__dirname,'..','multicourse','green_styles','pocasset','style.json'),'utf8'));
(async()=>{
 // 1. files: only the 18 slope pictures, the page and version-dependent files differ from rc.9
 const rel=d=>new Map(walk(d).map(f=>[path.relative(d,f),f])),A=rel(REF),B=rel(DIR),diff=[...new Set([...A.keys(),...B.keys()])].filter(k=>!A.has(k)||!B.has(k)||sha(A.get(k))!==sha(B.get(k))).sort();
 const pics=diff.filter(f=>/^pocasset\/img\/Pocasset_Hole\d\d_Indep_\d+x\d+\.png$/.test(f)),gen=new Set(['GATE.json','index.html','welcome.html','courses.js','offline.js','sw.js','osprey/index.html','talon/index.html','pocasset/index.html','pocasset/green_style.js']);
 // STRAT-01 (owner 25 Dec 2026): rc.10 is now the approved baseline (REF_DIR, target.json). Against it no picture may change, and of the
 // app files only the shared engine, its settings, the hole number in geo.js and the profile reader may.
 const onRc10=ST.greens.every(g=>{const f=[...A.keys()].find(p=>/^pocasset\/img\/.*_Indep_\d/.test(p)&&p.includes('Hole'+String(g.hole).padStart(2,'0')));return f&&sha(A.get(f))===g.sha256}),pic=h=>[...B.keys()].find(p=>/^pocasset\/img\/.*_Indep_\d+x\d+\.png$/.test(p)&&p.includes('Hole'+String(h).padStart(2,'0')));
 if(onRc10)for(const f of ['v6profile.js',...['pocasset','osprey','talon'].flatMap(c=>['advisor.js','advisor_config.js','geo.js'].map(x=>c+'/'+x))])gen.add(f);
 ok(onRc10?'1 no INDEPENDENT slope picture changed against rc.10':'1 exactly the 18 Pocasset INDEPENDENT slope pictures changed',onRc10?pics.length===0:pics.length===18&&pics.every(f=>B.has(f)&&A.has(f)),pics);
 const other=diff.filter(f=>!pics.includes(f)&&!gen.has(f));ok('1 every other course file (CURRENT maps, confidence maps, outlines, holes, '+(onRc10?'':'engine, ')+'all of Falmouth) is byte-identical to the baseline',!other.length,other);
 ok('1 each picture is the checked four-color picture and replaces the published Refined C picture',ST.greens.every(g=>{const f=pic(g.hole);return f&&sha(B.get(f))===g.sha256&&sha(A.get(f))===(onRc10?g.sha256:g.replaces_sha256)&&Object.values(g.checks).every(x=>x)}));
 ok('1 style: approved limits 2, 4, 6 and colors',JSON.stringify(ST.style.breaks_pct)==='[2,4,6]'&&JSON.stringify(ST.style.classes.map(c=>c.color))===JSON.stringify(COL),ST.style);
 const vers=t=>t.replace(/6\.3\.0-(rc|strat01)\.\d+/g,'V').replace(/ai-caddie-v6\.3-(rc\d+|strat01)/g,'U').replace(/aic-mc(r\d+|s\d+)-/g,'P');
 for(const f of ['index.html','welcome.html','osprey/index.html','talon/index.html','courses.js']){if(/course/.test(f)||f==='index.html'||f==='welcome.html')ok('1 '+f+': only the version text differs from rc.9',vers(fs.readFileSync(A.get(f),'utf8'))===vers(fs.readFileSync(B.get(f),'utf8')))}
 ok('1 offline download includes the new style file and all 36 INDEPENDENT pictures',(()=>{const O=JSON.parse(fs.readFileSync(path.join(DIR,'offline.js'),'utf8').replace(/^[\s\S]*?AIC_OFFLINE=/,'').replace(/;\s*$/,'')).courses.pocasset.files;return O.includes('pocasset/green_style.js')&&O.filter(f=>/_Indep/.test(f)).length===36})());
 // 2. on the phone sizes: all 18 holes, both map versions, against rc.9 side by side
 const b=await chromium.launch(),mk=async(which,id,dev)=>{const c=await b.newContext({...devices[dev],serviceWorkers:'block'});await c.addInitScript(s=>{for(const k in s)localStorage.setItem(k,s[k])},LS);const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.goto(`http://localhost:${PORT}${ROOTP}${which}/${id}/?explore=1`);await p.waitForFunction(()=>window.__play&&__play.S.hd&&__play.S.hd.data);return [c,p]};
 const look=()=>{const i=document.querySelector('#greenHost img'),h=document.getElementById('greenHost').cloneNode(true),L=document.getElementById('gLegend'),R=i.getBoundingClientRect();h.querySelectorAll('img').forEach(x=>x.removeAttribute('src'));
   return {src:i.getAttribute('src'),view:i.dataset.view,ok:i.complete&&i.naturalWidth>0,nat:[i.naturalWidth,i.naturalHeight],box:[R.left,R.top,R.width,R.height].map(v=>Math.round(v*10)/10),overlay:h.innerHTML,lab:[...L.querySelectorAll('span')].map(s=>s.textContent),col:[...L.querySelectorAll('span i')].map(x=>x.style.backgroundColor),
     legendRows:new Set([...L.querySelectorAll('span')].map(s=>Math.round(s.getBoundingClientRect().top))).size,wide:document.documentElement.scrollWidth>innerWidth+1,banner:document.getElementById('xBanner').hidden?'':document.getElementById('xBanner').textContent,exp:/Experimental/.test(L.textContent),
     yards:['yF','yC','yB'].map(k=>(document.getElementById(k)||{}).textContent).join('/'),pin:document.getElementById('pinMsg').textContent}};
 const hex=c=>'#'+c.match(/\d+/g).slice(0,3).map(v=>(+v).toString(16).padStart(2,'0')).join('');
 await Promise.all(['iPhone SE','iPhone 13','iPhone 15 Pro Max'].map(async dev=>{const bad=[],s=['new','ref'],P=await Promise.all(s.map(w=>mk(w,'pocasset',dev))),E=async f=>Promise.all(P.map(x=>x[1].evaluate(f))),ready=()=>Promise.all(P.map(x=>x[1].waitForFunction(()=>{const i=document.querySelector('#greenHost img');return i&&i.complete&&i.naturalWidth>0})));
  for(let h=1;h<=18;h++){for(const x of P)await x[1].evaluate(h=>__play.goHole(h,true),h);await Promise.all(P.map(x=>x[1].waitForFunction(h=>__play.S.hd&&__play.S.hd.n===h&&__play.S.hd.data,h)));await E(()=>{__play.setTab('green');document.getElementById('gsCur').click()});await ready();
   const C=await E(look);if(JSON.stringify(C[0])!==JSON.stringify(C[1])||!C[0].ok)bad.push([h,'CURRENT differs from rc.9',C]);
   await E(()=>document.getElementById('gsInd').click());await ready();const [I,J]=await E(look),k=o=>JSON.stringify([o.src,o.nat,o.box.slice(0,3),o.overlay,o.yards,o.pin]);
   if(k(I)!==k(J))bad.push([h,'pin, size, distances or place differ from rc.9',I,J]);if(!I.ok||!I.banner||I.banner!==J.banner||!I.exp||I.wide)bad.push([h,'picture, EXPERIMENTAL label or width',I]);
   if(I.lab.join('|')!==LAB.join('|')||I.col.map(hex).join()!==COL.join())bad.push([h,'legend',I.lab,I.col]);if(I.legendRows>2)bad.push([h,'legend rows',I.legendRows]);
   if(OUT&&dev==='iPhone 13'&&[1,5,10,15].includes(h)){await P[0][1].evaluate(()=>document.getElementById('gSrcRow').scrollIntoView({block:'start'}));await P[0][1].screenshot({path:path.join(OUT,'rc10_h'+h+'.png')});await P[0][1].evaluate(()=>scrollTo(0,0))}
   await E(()=>document.getElementById('giConf').click());await ready();const K=await E(look);if(JSON.stringify(K[0])!==JSON.stringify(K[1]))bad.push([h,'confidence view differs from rc.9']);await E(()=>document.getElementById('giMap').click())}
  ok(`2 ${dev}: 18 holes: CURRENT and confidence views as rc.9; INDEPENDENT in four colors with the same pin, place and distances, legend, EXPERIMENTAL label`,!bad.length,bad.slice(0,3));
  const keep=await P[0][1].evaluate(()=>{document.getElementById('gsInd').click();return 1});await P[0][1].reload();await P[0][1].waitForFunction(()=>window.__play&&__play.S.hd&&__play.S.hd.data);await P[0][1].evaluate(()=>__play.setTab('green'));ok(`2 ${dev}: the CURRENT/INDEPENDENT choice is kept after a reload`,keep&&/independent/.test((await P[0][1].evaluate(look)).view));
  ok(`2 ${dev}: no page errors`,!P[0][1].errs.length,P[0][1].errs);for(const x of P)await x[0].close()}));
 for(const id of ['osprey','talon']){const [c,p]=await mk('new',id,'iPhone 13');await p.evaluate(()=>__play.setTab('green'));await W(500);ok(`3 ${id}: green tab as before, no selector and no four-color legend`,await p.evaluate(()=>document.getElementById('gSrcRow').hidden&&!window.COURSE.green_style&&!/4–6%/.test(document.getElementById('gLegend').textContent))&&!p.errs.length,p.errs);await c.close()}
 console.log(pass+'/'+n+' passed');await b.close();srv.close();process.exit(pass===n?0:1)})().catch(e=>{console.error(e);process.exit(1)});
