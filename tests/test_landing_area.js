// Landing area and risk limit in the shared Shot Advisor (STRAT-01, owner 25 Dec 2026; PD-2026-12-25-STRAT01). Node only, no browser.
// SIMULATED golfers on mapped, unverified hole data: this is not field validation and says nothing about real shot spreads.
//   MC_DIR=<build> REF_DIR=<published ai-caddie-v6.3-rc10> [OUT_DIR=<folder for the before/after table>] node tests/test_landing_area.js
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),MC=path.resolve(process.env.MC_DIR||''),REF=process.env.REF_DIR&&path.resolve(process.env.REF_DIR),YD=.9144;
if(!REF||!fs.existsSync(path.join(REF,'pocasset','advisor.js'))){console.error('REF_DIR (published rc.10 folder) is required');process.exit(1)}
let n=0,pass=0;const ok=(name,c,x)=>{n++;if(c)pass++;console.log((c?'PASS ':'FAIL ')+name+(c?'':' '+JSON.stringify(x===undefined?null:x).slice(0,900)))};
// one app folder and course: its own engine, geometry, settings and profile code, exactly as shipped
function app(dir,course){const d=path.join(dir,course),E=require(path.join(d,'advisor.js')),G=require(path.join(d,'geo.js')),st={},w={AICADDIE_COURSE:course,addEventListener(){}};
  const c=vm.createContext({window:w,localStorage:{getItem:k=>st[k]||null,setItem:(k,v)=>{st[k]=v},removeItem:k=>{delete st[k]}},document:{addEventListener(){}},navigator:{},location:{hash:'',origin:'',pathname:'/'},history:{},console});
  vm.runInContext(fs.readFileSync(path.join(d,'advisor_config.js'),'utf8'),c);vm.runInContext(fs.readFileSync(path.join(dir,'v6profile.js'),'utf8'),c);
  const holes={};fs.readdirSync(path.join(d,'holes')).filter(f=>/^hole\d+\.js$/.test(f)).forEach(f=>{const t=fs.readFileSync(path.join(d,'holes',f),'utf8'),r=JSON.parse(t.slice(t.indexOf('=',t.indexOf('PLAYHOLES['))+1).trim().replace(/;$/,''));holes[r.hole.hole]={h:new G.Hole(r.hole,r.features),par:r.hole.par||4}});
  const cfg=p=>JSON.parse(JSON.stringify(w.AIC_GOLFERS.toConfig(p)));
  const rec=(no,me,C,flag)=>{const {h,par}=holes[no],hs=(C.hole_strategy||{})[no]||null,yd=q=>Math.round(G.dist(me,q)/YD),tees=h.feats.filter(f=>f.cls==='tee').map(f=>G.centroid(f.uv));   // same call as the course page
    const cc=hs&&C.preferences.approach_layup?Object.assign({},C,{preferences:Object.assign({},C.preferences,{approach_layup:null})}):C;
    return E.recommend({hole:h,me,targetUV:flag||h.centerUV,targetYd:yd(flag||h.centerUV),targetKind:flag?'flag':'centre',centreYd:yd(h.centerUV),par,teeUVs:tees,cfg:cc,strategy:hs})};
  return {G,E,holes,cfg,rec}}
// club distances = the app's own onboarding shares of the driver distance; simulated golfers, not measurements
const RT={Driver:1,'3-Wood':.87,'5-Wood':.82,'5-Hybrid':.72,'7-Hybrid':.65,'6-Iron':.64,'7-Iron':.6,'8-Iron':.56,'9-Iron':.52,PW:.48,'52° Wedge':.39,'56° Wedge':.33};
const bag=(d,x)=>({schema:'ai-caddie-platform/golfer-profile@1',golfer:'sim',answers:2,trusted_clubs:[],struggle_clubs:[],tendencies:{miss:['notsure']},strategy:'balanced',clubs:Object.keys(RT).map(k=>({name:k,full:Math.round(d*RT[k]/5)*5,tee_only:k==='Driver'})),...x});
const COURSES=['pocasset','osprey','talon'],N={},O={};COURSES.forEach(c=>{N[c]=app(MC,c);O[c]=app(REF,c)});
const star=r=>r.star==='smart'?r.smart:r.attack,noL=r=>{r=JSON.parse(JSON.stringify(r));delete r.landing;return JSON.stringify(r)},STY=['safe','balanced','aggressive'];
const pos=(A,no,step)=>{const {h}=A.holes[no],P=h.feats.filter(f=>f.cls==='tee').map(f=>['tee '+f.id,A.G.centroid(f.uv)]);for(let d=250;d>=30;d-=step){const q=h.alongFromGreen(d);if(q)[0,-12,12].forEach(o=>P.push([d+(o<0?'L':o>0?'R':''),[q[0]+o,q[1]]]))}return P};
// 1. switched off everywhere else: identical to the approved baseline rc.10
{let k=0;const bad=[];for(const c of COURSES)for(const no in N[c].holes){if(c==='pocasset'&&no==='2')continue;for(const [id,me] of pos(N[c],no,30))for(const [d,s] of [[170,'safe'],[215,'balanced'],[260,'aggressive'],[300,'balanced']]){const p=bag(d,{strategy:s}),a=N[c].rec(no,me,N[c].cfg(p)),b=O[c].rec(no,me,O[c].cfg(p));k++;if(a.landing||noL(a)!==JSON.stringify(b))bad.push([c,no,id,d,s])}}
 ok(`1 every other hole of the three courses: ${k} recommendations identical to rc.10`,k>3000&&!bad.length,[bad.length,bad.slice(0,4)])}
const P2=N.pocasset,O2=O.pocasset,H2=P2.holes[2].h,TEE=id=>P2.G.centroid(H2.feats.find(f=>f.id===id).uv);
// 2. Hole 2 from the tee, before and after
const rows=[];for(const [t,nm] of [['H02-TE-03','Green tee'],['H02-TE-04','Bronze tee']])for(const d of [170,215,260,270,280,300,330])for(const s of STY){const p=bag(d,{strategy:s}),b=O2.rec(2,TEE(t),O2.cfg(p)),a=P2.rec(2,TEE(t),P2.cfg(p));rows.push({tee:nm,t,driver:d,style:s,before:star(b).club+' '+star(b).range,after:star(a).club+' '+star(a).range,note:star(a).note,L:a.landing,a,b})}
const row=(nm,d,s)=>rows.find(r=>r.tee===nm&&r.driver===d&&r.style===s);
ok('2 Green tee: 170, 215 and 260 keep the Driver in every playing style, with unchanged advice',[170,215,260].every(d=>STY.every(s=>{const r=row('Green tee',d,s);return r.before===r.after&&/^Driver/.test(r.after)&&noL(r.a)===JSON.stringify(r.b)})),rows.slice(0,9));
ok('2 Green tee: 280 was Driver, is now the 3-Wood short of the pond',STY.every(s=>{const r=row('Green tee',280,s);return r.before==='Driver 280 yd'&&r.after==='3-Wood 245 yd'&&/^Lay up short of the pond/.test(r.note)}),STY.map(s=>row('Green tee',280,s).after));
ok('2 Green tee: 300 keeps the 3-Wood',STY.every(s=>row('Green tee',300,s).after===row('Green tee',300,s).before&&/^3-Wood/.test(row('Green tee',300,s).after)));
ok('2 playing style matters: 270 lays up when safe and keeps the Driver when aggressive',/^3-Wood/.test(row('Green tee',270,'safe').after)&&/^Driver/.test(row('Green tee',270,'aggressive').after));
ok('2 Bronze tee: 260 was Driver, is now the 3-Wood',STY.every(s=>/^Driver/.test(row('Bronze tee',260,s).before)&&/^3-Wood/.test(row('Bronze tee',260,s).after)));
// 3. the risk shares, checked with a separate random simulation and separate polygon code
{const inP=(q,r)=>{let w=0;for(let i=0;i<r.length-1;i++){const [x1,y1]=r[i],[x2,y2]=r[i+1],c=(x2-x1)*(q[1]-y1)-(q[0]-x1)*(y2-y1);if(y1<=q[1]){if(y2>q[1]&&c>0)w++}else if(y2<=q[1]&&c<0)w--}return w!==0};let sd=12345;const rnd=()=>{sd=(sd*1664525+1013904223)%4294967296;return sd/4294967296},g=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(6.283185307*rnd());
 const bad=[];for(const [nm,d] of [['Green tee',270],['Green tee',280],['Bronze tee',260]]){const r=row(nm,d,'balanced'),me=TEE(r.t),w=H2.feats.filter(f=>f.cls==='water'),L=H2.route(me);let q0;for(let i=0;i<L.length-1&&!q0;i++)for(let t=0;t<=1;t+=.0005){const q=[L[i][0]+(L[i+1][0]-L[i][0])*t,L[i][1]+(L[i+1][1]-L[i][1])*t];if(P2.G.dist(q,me)>=d*YD){q0=q;break}}
   const an=Math.atan2(q0[1]-me[1],q0[0]-me[0]);let hit=0;const M=40000;for(let i=0;i<M;i++){const T=d*(1+.06*g()),a=an+Math.atan(.055*g());for(let x=T*.92;;x=Math.min(T,x+1)){const q=[me[0]+Math.cos(a)*x*YD,me[1]+Math.sin(a)*x*YD];if(w.some(f=>inP(q,f.uv))){hit++;break}if(x>=T)break}}
   r.sim=100*hit/M;if(Math.abs(r.sim-r.L.before.water)>1.5)bad.push([nm,d,r.sim,r.L.before.water])}
 ok('3 pond share of the old advice agrees with a separate 40,000-shot simulation (within 1.5 points): '+rows.filter(r=>r.sim).map(r=>r.driver+' '+r.L.before.water+'/'+r.sim.toFixed(1)).join(', '),!bad.length,bad)}
// 4. rules that must hold wherever the step runs: on every mapped hole of the three courses (switched on here only, in this test)
{let k=0,ch=0;const bad={keep:[],lim:[],longer:[],sand:[],mono:[],dist:[],rule:[]},LIM={safe:[2,10],balanced:[5,15],aggressive:[10,25]};
 for(const c of COURSES)for(const no in N[c].holes)for(const [id,me] of pos(N[c],no,55))for(const d of [170,215,260,300]){for(const s of STY){const p=bag(d,{strategy:s}),C=N[c].cfg(p),b=O[c].rec(no,me,O[c].cfg(p));C.landing.on=[+no];const a=N[c].rec(no,me,C),x=star(b),y=star(a),L=a.landing;k++;if(!L)continue;const [lw,ls]=LIM[s],tag=[c,no,id,d,s,x.club,y.club];
   const moved=x.club!==y.club||x.swing!==y.swing||x.landOff!==y.landOff;if(moved)ch++;
   if(L.before.water<=lw&&L.before.sand<=ls&&moved)bad.keep.push(tag);if(moved&&!(L.after&&L.after.water<=lw&&L.after.sand<=ls))bad.lim.push(tag);
   if(a.mode==='advance'&&y.hi>x.hi)bad.longer.push(tag);if(L.before.water<=lw&&x.lo-y.lo>35)bad.sand.push(tag);
   const cl=C.clubs.find(q=>q.name===y.club);if(!cl||cl[y.swing]!==y.lo)bad.dist.push(tag)}}
 ok(`4 ${k} positions on all mapped holes of the three courses: good advice is kept (${ch} changes only)`,k>5000&&!bad.keep.length&&ch<k*.05,bad.keep.slice(0,3));
 ok('4 every changed shot is inside the golfer\'s own limit',!bad.lim.length,bad.lim.slice(0,3));ok('4 never a longer shot when the green is out of reach',!bad.longer.length,bad.longer.slice(0,3));
 ok('4 a bunker alone never costs a lot of length',!bad.sand.length,bad.sand.slice(0,3));ok('4 every suggestion is a club and distance the golfer entered',!bad.dist.length,bad.dist.slice(0,3))}
// 5. the golfer's own answers
{const me=TEE('H02-TE-03'),C=p=>P2.cfg(p),q=H2.alongFromGreen(170),R=bag(215,{answers:undefined,trusted_clubs:undefined,preferences:{},course_strategy:{pocasset:{holes:{2:{go_for_green_within_yd:130,note:'Your rule'}}}}});
 const y1=[];for(let d=250;d>=60;d-=10){const m=H2.alongFromGreen(d);if(!m)continue;const a=P2.rec(2,m,C(R)),b=O2.rec(2,m,O2.cfg(R));if(noL(a)!==JSON.stringify(b)||a.landing)y1.push(d)}
 ok('5 a golfer\'s own rule for a hole is never overruled',!y1.length,y1);
 const b1=star(P2.rec(2,me,C(bag(300,{approach_band:{lo:120,hi:140}})))),b2=star(P2.rec(2,me,C(bag(280,{approach_band:{lo:130,hi:145}}))));
 ok('5 good advice does not get shorter only to reach a favourite distance',b1.club==='3-Wood',b1);ok('5 when a lay-up is needed anyway, the favourite approach distance decides which one',b2.club==='5-Wood'&&b2.remaining>=130&&b2.remaining<=145&&/preferred distance/.test(b2.note),b2);
 const i1=C(bag(260,{tendencies:{miss:['inconsistent']}})),i0=C(bag(260));ok('5 an inconsistent miss widens the spread and never changes a distance',i1.landing.widen===1.25&&i0.landing.widen===1&&JSON.stringify(i1.clubs)===JSON.stringify(i0.clubs));
 ok('5 no golfer, no settings: nothing is invented',C(bag(260)).landing.band===null&&P2.cfg({...bag(260),strategy:undefined}).landing.level==='balanced')}
// 6. nothing about a particular hole, club or yardage in the engine; the switch is data
{const src=fs.readFileSync(path.join(MC,'pocasset','advisor.js'),'utf8'),a=src.indexOf('/* 7. Landing area'),z=src.indexOf('function geoNote'),code=src.slice(a,z).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,'');
 ok('6 the engine step names no hole, course or club',a>0&&z>a&&!/Driver|Wood|Hybrid|Iron|Wedge|pocasset|osprey|talon|H\d\d|hole\.n\s*===/i.test(code),code.match(/Driver|Wood|Hybrid|Iron|Wedge|pocasset|H\d\d/i));
 ok('6 switched on for Pocasset Hole 2 only',JSON.stringify(P2.cfg(bag(215)).landing.on)==='[2]'&&['osprey','talon'].every(c=>!N[c].cfg(bag(215)).landing.on.length));
 ok('6 the three courses ship the same engine',COURSES.every(c=>fs.readFileSync(path.join(MC,c,'advisor.js'),'utf8')===src))}
if(process.env.OUT_DIR){fs.mkdirSync(process.env.OUT_DIR,{recursive:true});fs.writeFileSync(path.join(process.env.OUT_DIR,'landing_hole2.json'),JSON.stringify(rows.map(({a,b,t,sim,L,...r})=>({...r,before_share:L.before&&[L.before.water,L.before.sand],after_share:L.after&&[L.after.water,L.after.sand]})),null,1))}
console.log(pass+'/'+n+' passed');process.exit(pass===n?0:1);
