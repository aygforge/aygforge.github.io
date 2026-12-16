'use strict';
// node tools/build/build.js && node tools/events/wf27-manifest.js
const path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  await page.goto(pathToFileURL(path.join(root,'dist/CozFis_Standalone.html')).href);
  await page.waitForFunction(()=>typeof Game!=='undefined' && Game.scene);
  const manifest=await page.evaluate(()=>Object.values(WF27_ASSETS.REG).map(r=>{
    const pb=r.draw(),other=r.draw();
    if(!pb.d.some(n=>n>>>24)||!pb.d.every((n,i)=>other.d[i]===n))throw Error(r.id);
    return {assetId:r.id,category:r.category,screens:r.screens,source:'src/events/winter_fest_2027.assets.js',
      draw:'WF27_ASSETS.REG.'+r.id+'.draw()',size:[pb.w,pb.h],status:r.status};
  }));
  const dir=path.join(root,'assets/events/winter_fest_2027');
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'asset_manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log(manifest.length);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
