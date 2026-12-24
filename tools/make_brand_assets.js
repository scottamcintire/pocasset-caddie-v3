// AI Caddie brand pictures (PILOT-001, 23 Dec 2026): app icons and the link-preview picture, from multicourse/brand/mark.svg,
// welcome.jpg and the brand font. Run only when the mark changes:  NODE_PATH=<playwright> node tools/make_brand_assets.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),B=path.join(__dirname,'..','multicourse','brand');
const url=(f,m)=>`data:${m};base64,${fs.readFileSync(path.join(B,f)).toString('base64')}`;
(async()=>{const b=await chromium.launch();fs.mkdirSync(path.join(B,'icons'),{recursive:true});
 for(const s of [180,192,512]){const p=await b.newPage({viewport:{width:s,height:s}});   // full square: iPhone and Android round the corners themselves
  await p.setContent(`<body style="margin:0;background:radial-gradient(circle at 35% 25%,#1b4a8c,#0a1a30 78%)"><img src="${url('mark.svg','image/svg+xml')}" style="position:absolute;left:14%;top:14%;width:72%;height:72%">`);await p.waitForTimeout(150);await p.screenshot({path:path.join(B,'icons',`aic-icon-${s}.png`)});await p.close()}
 const p=await b.newPage({viewport:{width:1200,height:630}});
 await p.setContent(`<style>@font-face{font-family:D;font-weight:700;src:url(${url('barlow-condensed-latin-700-normal.woff2','font/woff2')})}body{margin:0;background:#0a1a30;color:#fff;font-family:D;font-weight:700}i{font-style:normal;color:#3d93ff}</style>
 <img src="${url('welcome.jpg','image/jpeg')}" style="position:absolute;left:0;top:-60px;width:1200px"><div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,22,41,.86),rgba(8,22,41,.45) 42%,rgba(8,22,41,0) 72%)"></div>
 <div style="position:absolute;left:64px;top:190px;display:flex;align-items:center;gap:26px;line-height:1"><img src="${url('mark.svg','image/svg+xml')}" width="130">
 <div><div style="font-size:78px;letter-spacing:1px;text-transform:uppercase"><i>AI</i> Caddie</div><div style="font-size:41px;letter-spacing:1px;color:#c5d6ee;margin-top:10px">Adaptive Intelligence</div></div></div><div style="position:absolute;left:64px;top:408px;font:600 34px/1.3 Inter,Arial,sans-serif">Your game. Your clubs. Your caddie.</div>`);
 await p.waitForTimeout(400);await p.screenshot({path:path.join(B,'..','shell','share.jpg'),type:'jpeg',quality:84});await b.close()})();
