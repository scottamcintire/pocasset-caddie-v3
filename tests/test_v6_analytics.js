// v6 analytics unit test (BL-146): only catalogue names reach GoatCounter; nothing personal can be passed in.
// node tests/test_v6_analytics.js   (no browser; loads app/analytics.js with a stub GoatCounter)
const fs=require('fs'),path=require('path'),vm=require('vm');
let fails=0,n=0;const ok=(name,pass,d)=>{n++;if(!pass)fails++;console.log((pass?'PASS ':'FAIL ')+name+(pass?'':' '+JSON.stringify(d)))};
const sent=[],store={};
const win={AICADDIE_ANALYTICS:{account:'testacct',course:'pocasset-v6a',label:'Pocasset v6 alpha',hosts:['h']},goatcounter:{count:o=>sent.push(o)},
  localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]},addEventListener(){}};
const ctx={window:win,document:{readyState:'loading',createElement:()=>({setAttribute(){}}),head:{appendChild(){}}},location:{hash:'',protocol:'https:',hostname:'h',pathname:'/',search:''},
  navigator:{onLine:true},history:{replaceState(){}},setTimeout};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','app','analytics.js'),'utf8'),ctx);
const A=win.AICaddieAnalytics;A.state='on';
ok('1 every catalogue event is sent as <course>-<name>, flagged as an event',A.EVENTS.every(e=>A.event(e))&&sent.length===A.EVENTS.length&&sent.every((o,i)=>o.path==='pocasset-v6a-'+A.EVENTS[i]&&o.event===true),sent.slice(0,3));
const before=sent.length;
const bad=['view-tee 41.68,-70.6','round-finish-score-84','jane@example.com','adv-open?club=7-Iron&yd=150','explore-hole-19','explore-hole-1','error-Something failed','gps-41.6868,-70.6075','custom',123,null,undefined,{path:'x'}];
ok('2 anything outside the catalogue is refused (positions, emails, scores, clubs, free text, objects)',bad.every(b=>A.event(b)===false)&&sent.length===before,sent.slice(before));
ok('3 explore-hole-01..18 and error-<listed code> accepted',A.event('explore-hole-01')&&A.event('explore-hole-18')&&A.event('error-gps-denied')&&!A.event('error-unknown'),null);
const body=o=>(o.path.replace('pocasset-v6a-','')+' '+o.title.replace('Pocasset v6 alpha ',''));   // the configured course/label are not event data
ok('4 no event part of a path or title contains "@", a decimal number, or digits other than a 2-digit hole',sent.every(o=>!/@/.test(body(o))&&!/\d\.\d/.test(body(o))&&!/\d/.test(body(o).replace(/hole-\d\d\b/g,''))),sent.filter(o=>/\d/.test(body(o).replace(/hole-\d\d\b/g,''))));
store.skipgc='t';const b2=sent.length;
ok('5 owner exclusion (skipgc) stops events',A.event('view-green')===false&&sent.length===b2,null);
delete store.skipgc;A.state='off';ok('6 analytics off (blocked/offline/localhost) sends nothing',A.event('view-green')===false&&sent.length===b2,null);
console.log((fails?'FAILED ':'ALL PASS ')+(n-fails)+'/'+n);process.exit(fails?1:0);
