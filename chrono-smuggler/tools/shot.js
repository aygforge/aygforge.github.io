// usage: node tools/shot.js <file-or-url> <out.png> [w] [h] [scale]
const { chromium } = require('playwright'); const path=require('path');
(async()=>{const [,,src,out,w,h,sc]=process.argv;const b=await chromium.launch();
const p=await b.newPage({viewport:{width:+(w||1300),height:+(h||900)},deviceScaleFactor:+(sc||1)});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(String(e)));
const url=src.startsWith('http')||src.startsWith('file')?src:'file://'+path.resolve(src);
await p.goto(url);await p.waitForTimeout(800);await p.screenshot({path:out,fullPage:true});
if(errs.length)console.log('ERRORS:\n'+errs.join('\n'));await b.close();})();
