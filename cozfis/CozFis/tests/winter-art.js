'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url');
const pageURL=name=>pathToFileURL(path.resolve(__dirname,'../dist',name+'.html')).href;
(async()=>{
 const browser=await chromium.launch(),errors=[];
 try{
  const p=await browser.newPage({offline:true,hasTouch:true,viewport:{width:844,height:390}});
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.clock.install({time:new Date('2026-12-16T12:00:00+03:00')});
  await p.goto(pageURL('CozFis_Standalone'));
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.scene);
  assert.deepEqual(await p.evaluate(()=>[SeasonalEvents.status(WinterFest.ID),Game.sceneName,Object.keys(WF27_ASSETS.REG).length]),['active','MainMenu',57]);
  await p.goto(pageURL('CozFis_WinterArt_Preview'));
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.sceneName==='WinterTown');
  assert.deepEqual(await p.evaluate(()=>[WinterFest.earning(),Save.suspended,WinterFest.Tree.stage()]),[true,true,3]);
  const click=selector=>p.locator(selector).first().click();
  await click('#bottom [data-p="WinterFest"]');
  await click('.wf27tile[data-p="WF27Gifts"]');
  await click('[data-a="wf27Deliver"][data-v="all"]');
  assert.deepEqual(await p.evaluate(()=>[WinterFest.Tree.stage(),WinterFest.st().gifts.delivered,WinterFest.st().gifts.rewarded]),[4,100,true]);
  await click('.wf27back');
  await click('[data-a="wf27Go"][data-v="bay"]');
  await p.waitForTimeout(600);
  const r=await p.locator('#castBtn').boundingBox();
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.waitForTimeout(320);
  assert.equal(await p.evaluate(()=>Fishing.phase),'CHARGING');
  await p.mouse.up();
  await p.waitForFunction(()=>Fishing.phase==='WAITING');
  await p.reload();
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.sceneName==='WinterTown');
  assert.equal(await p.evaluate(()=>WinterFest.Tree.stage()),3);
  assert.deepEqual(errors,[]);
  console.log('OK: production, preview, gifts, stage, cast, reload');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
