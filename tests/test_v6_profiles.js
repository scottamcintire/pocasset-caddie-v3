// Onboarding answers -> Shot Advisor audit (owner request 13 Dec 2026). Six golfers with different answers play the same
// 108 positions (18 holes x Green tee and 25/40/55/70/85% along the mapped playing line) through the real page and engine.
// PLAY_DIR=<folder> node tests/test_v6_profiles.js   (prints a summary table; writes /tmp/v6_profiles.json)
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PLAY=path.resolve(process.env.PLAY_DIR||path.join(ROOT,'prototype','play')),PORT=8901,BASE='http://localhost:'+PORT+'/';
const MIME={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.mjs':'application/javascript'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(PLAY,p);
  if(!f.startsWith(PLAY)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(PORT);
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d).slice(0,700)))};
const S='ai-caddie-platform/golfer-profile@1';
const bag=(drv,list)=>list.map(([c,r])=>({name:c,full:Math.round(drv*r/5)*5,...(c==='Driver'?{tee_only:true}:{})}));
const MID=[['Driver',1],['5-Wood',.82],['5-Hybrid',.72],['6-Iron',.64],['7-Iron',.6],['8-Iron',.56],['9-Iron',.52],['PW',.48],['56° Wedge',.33]];
const FULL=[['Driver',1],['3-Wood',.87],['4-Iron',.72],['5-Iron',.68],['6-Iron',.64],['7-Iron',.6],['8-Iron',.56],['9-Iron',.52],['PW',.48],['52° Wedge',.39],['58° Wedge',.3]];
const P=(o)=>({schema:S,answers:2,tendencies:{miss:['notsure']},strategy:'balanced',trusted_clubs:[],struggle_clubs:[],preferences:{},...o});
const G={
  beginner:P({golfer:'Beginner',ability:'beginner',clubs:bag(180,[['Driver',1],['5-Hybrid',.72],['7-Iron',.6],['9-Iron',.52],['PW',.48],['56° Wedge',.33]])}),
  average:P({golfer:'Average',ability:'experienced',clubs:bag(225,MID)}),
  low:P({golfer:'Low',ability:'low',handicap:3,clubs:bag(265,FULL)}),
  safe:P({golfer:'Safe',clubs:bag(225,MID),strategy:'safe',trusted_clubs:['7-Iron','PW'],struggle_clubs:['5-Wood'],approach_band:{lo:100,hi:125}}),
  aggressive:P({golfer:'Aggressive',clubs:bag(225,MID),strategy:'aggressive'}),
  missRightShort:P({golfer:'MissRS',clubs:bag(225,MID),tendencies:{miss:['right','short']}}),
};
(async()=>{const b=await chromium.launch(),ctx=await b.newContext({...devices['iPhone 13']}),pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  const out={};
  for(const [k,prof] of Object.entries(G)){
    await pg.goto(BASE+'welcome.html');await pg.evaluate(p=>{localStorage.clear();localStorage.setItem('aic_welcomed_v1','1');AIC_GOLFERS.upsert(p)},prof);
    await pg.goto(BASE);await pg.waitForTimeout(700);if(await pg.isVisible('#teeGo'))await pg.click('#teeGo');
    out[k]=await pg.evaluate(async()=>{const P=__play,res=[],cfg=window.ADVISOR_CONFIG,wait=t=>new Promise(r=>setTimeout(r,t));
      const at=(L,f)=>{let tot=0,seg=[];for(let i=0;i<L.length-1;i++){const d=Math.hypot(L[i+1][0]-L[i][0],(L[i+1][1]-L[i][1])*1.35);seg.push(d);tot+=d}let m=f*tot;for(let i=0;i<seg.length;i++){if(m<=seg[i]){const t=m/seg[i];return [L[i][0]+t*(L[i+1][0]-L[i][0]),L[i][1]+t*(L[i+1][1]-L[i][1])]}m-=seg[i]}return L[L.length-1]};
      for(let h=1;h<=18;h++){P.goHole(h,true);await wait(150);const L=window.COURSE.hole_paths[h];
        for(const f of [0,.25,.4,.55,.7,.85]){if(f===0){const btn=[...document.querySelectorAll('#presets button')].find(x=>/Green tee/.test(x.textContent));if(btn)btn.click();else{P.S.mode='sim';P.S.me=L[0];P.render()}}
          else{P.S.mode='sim';P.S.me=at(L,f);P.S.target=null;P.render()}await wait(80);const A=P.S.adv;
          const c=e=>e?{club:e.club,swing:e.swing,rem:e.remaining,warn:!!e.warn,risks:e.risks||[],note:e.note||''}:null;
          res.push({h,f,attack:A&&c(A.attack),smart:A&&!A.single?c(A.smart):null,star:A&&A.star})}}
      return {clubs:cfg.clubs.map(x=>x.name+':'+x.full),rules:cfg.rules,swaps:cfg.preferences.more_reliable.map(x=>x.instead_of+'>'+x.use),layup:cfg.preferences.approach_layup,res}});
  }
  fs.writeFileSync('/tmp/v6_profiles.json',JSON.stringify(out,null,1));
  const key=(r)=>r.attack?r.attack.club+'/'+r.attack.swing:'';const sm=(r)=>r.smart?r.smart.club+'/'+r.smart.swing:'';
  const diffA=(a,b)=>out[a].res.filter((r,i)=>key(r)&&key(out[b].res[i])&&key(r)!==key(out[b].res[i])).length;
  const cnt=(k,fn)=>out[k].res.filter(fn).length;
  console.log('golfer        attack≠avg  smart-offered  lay-up-rule  trust/struggle-swap  hazard-flagged');
  for(const k of Object.keys(G))console.log(k.padEnd(14),String(k==='average'?'-':diffA(k,'average')).padEnd(11),String(cnt(k,r=>!!r.smart)).padEnd(14),String(cnt(k,r=>r.smart&&/lay-up rule/.test(r.smart.note))).padEnd(12),String(cnt(k,r=>r.smart&&/You (trust|struggle)/.test(r.smart.note))).padEnd(20),cnt(k,r=>r.attack&&r.attack.warn));
  ok('1 every golfer\'s advice uses only that golfer\'s own clubs and distances',Object.entries(G).every(([k,p])=>out[k].clubs.every((c,i)=>c.startsWith(p.clubs[i].name+':'))&&out[k].clubs.length===p.clubs.length));
  ok('2 beginner vs low handicap: different clubs at most positions',diffA('beginner','low')>=60,diffA('beginner','low'));
  ok('3 beginner and low handicap each differ from the average golfer',diffA('beginner','average')>=30&&diffA('low','average')>=30,[diffA('beginner','average'),diffA('low','average')]);
  ok('4 safe golfer gets more alternatives than the aggressive golfer (same distances)',cnt('safe',r=>!!r.smart)>cnt('aggressive',r=>!!r.smart),[cnt('safe',r=>!!r.smart),cnt('aggressive',r=>!!r.smart)]);
  ok('5 safe golfer\'s favourite approach band drives lay-ups beyond reach (no universal yardage: threshold = own reach)',cnt('safe',r=>r.smart&&/lay-up rule \(over 160 yd\)/.test(r.smart.note))>=3&&out.safe.layup.min_distance_yd===160&&out.safe.layup.highly_preferred.join()==='8-Iron,9-Iron,PW',out.safe.layup);
  ok('6 trusted and struggle clubs become swaps; a struggle club as the attack club always gets an alternative',out.safe.swaps.includes('5-Wood>5-Hybrid')&&out.safe.res.every(r=>!r.attack||r.attack.club!=='5-Wood'||(r.smart&&r.smart.club!=='5-Wood')),out.safe.swaps);
  ok('7b short miss keeps the golfer\'s own distances (v6.2, owner 19 Dec 2026: tendencies never change club distances)',out.missRightShort.clubs.join()===out.average.clubs.join(),[out.missRightShort.clubs,out.average.clubs]);
  ok('7c aggressive (goes for greens 10 yd past range, fewer alternatives) and safe differ from balanced (same distances)',diffA('aggressive','average')+out.aggressive.res.filter((r,i)=>sm(r)!==sm(out.average.res[i])).length>=1&&out.safe.res.filter((r,i)=>sm(r)!==sm(out.average.res[i])).length>=5,[diffA('aggressive','average'),out.aggressive.res.filter((r,i)=>sm(r)!==sm(out.average.res[i])).length]);
  ok('7 right/short miss: wider side tolerance and water margins than the same golfer without a miss',out.missRightShort.rules.side_tolerance_pct===10&&out.missRightShort.rules.water_carry_margin_yd===25&&out.average.rules.side_tolerance_pct===7);
  ok('8 a typical miss never reduces hazard warnings (flagged attack shots: miss ≥ none)',cnt('missRightShort',r=>r.attack&&(r.attack.warn||r.attack.risks.length))>=cnt('average',r=>r.attack&&(r.attack.warn||r.attack.risks.length)),[cnt('missRightShort',r=>r.attack&&r.attack.risks.length),cnt('average',r=>r.attack&&r.attack.risks.length)]);
  ok('9 no recommendation is called safe or guaranteed; hazards keep their wording',Object.values(out).every(o=>o.res.every(r=>[r.attack,r.smart].every(c=>!c||!/\bsafe\b|guarantee(?!\b)/i.test(c.note.replace('not a guarantee',''))))));
  ok('10 no page errors',errs.length===0,errs);
  console.log(fails?'FAILED '+(n-fails)+'/'+n:'ALL PASS '+n+'/'+n);await b.close();srv.close();process.exit(fails?1:0)})();
