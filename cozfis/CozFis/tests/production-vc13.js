'use strict';
const assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=require('../tools/serve-lib.js').start(path.join(root,'dist/web'),0);
 const port=await server.ready;
 const browser=await chromium.launch();
 const failures=[],checks=[];
 const check=(name,ok)=>{assert.ok(ok,name);checks.push(name);console.log('PASS',name)};
 try{
  const url='http://localhost:'+port+'/index.html';
  const p=await browser.newPage({viewport:{width:1024,height:576}});
  p.on('pageerror',e=>failures.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-16T12:00:00+03:00'));
  await p.goto(url);await p.waitForFunction(()=>Game.sceneName==='MainMenu');
  check('event active at launch',await p.evaluate(()=>SeasonalEvents.status(WinterFest.ID)==='active'));
  check('no ad UI/function on browser',await p.evaluate(()=>!CozFisMonetization.state.enabled&&!UI.A.adsReward));
  await p.evaluate(()=>{beginNewGame({name:'Release QA'});go('Town',{})});
  check('old event entry remains (item 3 untouched)',await p.evaluate(()=>TOWN_DOORS.some(d=>d.id==='winter_gate')));
  await p.evaluate(()=>Game.scenes.Town.interact(TOWN_DOORS.find(d=>d.id==='winter_gate')));
  check('existing entry opens winter town',await p.evaluate(()=>Game.sceneName==='WinterTown'));
  // Create an event progress record and prove it persists through date change and JSON save.
  await p.evaluate(()=>{const s=WinterFest.st();s.gifts.delivered=35;s.gifts.held=4;WinterFest.Quests.refresh();Save.now()});
  await p.clock.setFixedTime(new Date('2026-12-17T12:00:00+03:00'));
  check('daily refresh preserves cumulative gifts',await p.evaluate(()=>{WinterFest.Quests.refresh();return WinterFest.st().gifts.delivered===35&&WinterFest.st().gifts.held===4}));
  check('event progress survives save unpack',await p.evaluate(()=>{const r=Save.unpack(Save.pack(S));return r.ok&&r.state.events.winter_fest_2027.gifts.delivered===35}));
  await p.clock.setFixedTime(new Date('2027-01-08T00:00:00+03:00'));
  check('event earning ends, shop remains',await p.evaluate(()=>SeasonalEvents.status(WinterFest.ID)==='ended'&&SeasonalEvents.shopOpen(WinterFest.ID)&&!WinterFest.earning()));
  await p.clock.setFixedTime(new Date('2027-01-15T00:00:00+03:00'));
  check('shop closes on configured date',await p.evaluate(()=>SeasonalEvents.status(WinterFest.ID)==='closed'&&!SeasonalEvents.shopOpen(WinterFest.ID)));
  await p.close();

  const q=await browser.newPage({viewport:{width:1024,height:576}});
  q.on('pageerror',e=>failures.push(e.message));
  await q.clock.setFixedTime(new Date('2026-12-16T12:00:00+03:00'));
  await q.addInitScript(()=>{
   window.__ads={rewardReady:true,interReady:true,privacyRequired:true,rewardRemaining:2,receipt:'',result:'success',shown:0,rewardShows:0,acks:0};
   const A=window.__ads;
   window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android',isPluginAvailable:n=>n==='CozFisAds',Plugins:{
     CozFisAds:{
      status:async()=>({enabled:true,test:true,rewardReady:A.rewardReady,interReady:A.interReady,privacyRequired:A.privacyRequired,rewardRemaining:A.rewardRemaining,receipt:A.receipt}),
      showRewarded:async()=>{A.rewardShows++;if(A.result==='success'){A.rewardRemaining--;A.receipt='receipt-'+A.rewardShows;return {earned:true,receipt:A.receipt}}return {earned:false}},
      ackReward:async x=>{if(x.receipt===A.receipt){A.acks++;A.receipt=''}return {ok:true}},
      showInterstitial:async()=>{A.shown++;return {shown:true}},
      privacyOptions:async()=>{A.privacyOpened=true;return {ok:true}}
     }
   }};
  });
  await q.goto(url);await q.waitForFunction(()=>Game.sceneName==='MainMenu');
  await q.evaluate(()=>{beginNewGame({name:'Ads QA'});go('Town',{});S.energy=50});
  await q.waitForFunction(()=>CozFisMonetization.state.enabled);
  await q.evaluate(()=>UI.openPanel('Menu'));
  check('monetization button in normal town menu',await q.locator('[data-p=Monetization]').count()===1);
  await q.locator('[data-p=Monetization]').click();
  check('rewarded button enabled at 50 energy',await q.locator('[data-a=adsReward]').isEnabled());
  await q.locator('[data-a=adsReward]').click();
  await q.waitForFunction(()=>!CozFisMonetization.busy&&S.energy===75&&__ads.acks===1);
  check('earned callback grants exactly 25 and saves',await q.evaluate(()=>S.energy===75&&JSON.parse(localStorage.getItem(Save.LS)).state.energy===75&&S.monetization.receipts.length===1));
  // Restored receipt must not duplicate a previous grant.
  await q.evaluate(async()=>{__ads.receipt='receipt-1';await CozFisMonetization.refresh()});
  await q.waitForFunction(()=>__ads.acks===2);
  check('duplicate receipt does not double grant',await q.evaluate(()=>S.energy===75));
  await q.evaluate(async()=>{S.energy=40;__ads.result='cancel';await CozFisMonetization.refresh();UI.renderPanel()});
  await q.locator('[data-a=adsReward]').click();
  await q.waitForFunction(()=>!CozFisMonetization.busy&&__ads.rewardShows===2);
  check('cancelled ad grants nothing',await q.evaluate(()=>S.energy===40));
  await q.evaluate(async()=>{__ads.rewardReady=false;await CozFisMonetization.refresh();UI.renderPanel()});
  await q.waitForFunction(()=>!CozFisMonetization.state.rewardReady);
  check('offline/unavailable reward is disabled',await q.locator('[data-a=adsReward]').isDisabled());
  await q.evaluate(()=>UI.openPanel('Settings'));
  check('required privacy choice appears',await q.locator('[data-a=adsPrivacy]').count()===1);
  await q.locator('[data-a=adsPrivacy]').click();await q.waitForFunction(()=>__ads.privacyOpened&&!CozFisMonetization.busy);
  check('privacy action reaches native bridge',true);
  // Natural transition eligibility: day 1/2 no ad; day 3 only on Wake action.
  for(let i=1;i<=3;i++){
    await q.evaluate(n=>{UI.closePanel(true);const rep=World.sleep();S.stats.daysCompleted=n;go('EndDay',{rep})},i);
    await q.evaluate(()=>UI.A.wake.call(UI));await q.waitForFunction(()=>Game.sceneName==='Home');
    check('day '+i+' wake -> Home; correct ad call count',await q.evaluate(n=>__ads.shown===(n===3?1:0),i));
  }
  check('six language keys available',await q.evaluate(()=>['tr','en','es','de','fr','pt-BR'].every(l=>Object.keys(window.LOCALE_DATA[l]).filter(k=>k.startsWith('ads.')).length===14)));
  check('no uncaught JS exceptions',failures.length===0);
 }finally{await browser.close();server.close();}
 fs.writeFileSync(path.join(root,'reports','production-vc13.json'),JSON.stringify({checks,failures},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
