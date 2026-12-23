// AI Caddie brand pictures (PILOT-001, 23 Dec 2026): app icons and the link-preview picture, from multicourse/brand/mark.svg,
// hero.jpg and the brand font. Run only when the mark changes:  NODE_PATH=<playwright> node tools/make_brand_assets.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),B=path.join(__dirname,'..','multicourse','brand');
const url=(f,m)=>`data:${m};base64,${fs.readFileSync(path.join(B,f)).toString('base64')}`;
(async()=>{const b=await chromium.launch();fs.mkdirSync(path.join(B,'icons'),{recursive:true});
 for(const s of [180,192,512]){const p=await b.newPage({viewport:{width:s,height:s}});   // full square: iPhone and Android round the corners themselves
  await p.setContent(`<body style="margin:0;background:radial-gradient(circle at 35% 25%,#17492d,#06140d 78%)"><img src="${url('mark.svg','image/svg+xml')}" style="position:absolute;left:14%;top:14%;width:72%;height:72%">`);await p.waitForTimeout(150);await p.screenshot({path:path.join(B,'icons',`aic-icon-${s}.png`)});await p.close()}
 const p=await b.newPage({viewport:{width:1200,height:630}});
 await p.setContent(`<style>@font-face{font-family:D;font-weight:800;src:url(${url('barlow-condensed-latin-800-normal.woff2','font/woff2')})}body{margin:0;background:#06140d;color:#fff;font-family:D;font-weight:800}i{font-style:normal;color:#c8f135}</style>
 <svg style="position:absolute;right:0;top:0" width="640" height="630" viewBox="0 0 900 886" preserveAspectRatio="xMidYMin slice"><image href="${url('hero.jpg','image/jpeg')}" width="900" height="1108"/><path d="M282 772C250 420 330 170 452 96" fill="none" stroke="#c8f135" stroke-width="8" stroke-linecap="round" stroke-dasharray="26 20"/><circle cx="452" cy="96" r="13" fill="#fff"/><circle cx="452" cy="96" r="25" fill="none" stroke="#fff" stroke-width="5"/></svg>
 <div style="position:absolute;inset:0;background:linear-gradient(90deg,#06140d 47%,rgba(6,20,13,0) 72%)"></div>
 <div style="position:absolute;left:64px;top:64px;display:flex;align-items:center;gap:18px;font-size:62px;text-transform:uppercase"><img src="${url('mark.svg','image/svg+xml')}" width="84">
 <span><i>AI</i> Caddie</span></div><div style="position:absolute;left:64px;bottom:62px;font-size:104px;line-height:.93;text-transform:uppercase">Know the course.<br>Plan your shot.<br>Play smarter.</div>`);
 await p.waitForTimeout(400);await p.screenshot({path:path.join(B,'..','shell','share.jpg'),type:'jpeg',quality:84});await b.close()})();
