#!/usr/bin/env node
'use strict';
/* VC21 reklam akışı: sahte Android köprüsüyle, düğmelere gerçekten dokunarak (kart, üst çubuk, mağaza, filo, kasabaya dönüş).
   Google reklam SDK'sı burada çalışmaz.  Kullanım: node tests/ads-flow.js [ekran görüntüsü klasörü] */
const assert=require('node:assert/strict'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),out=process.argv[2];
const check=(n,ok,i)=>{assert.ok(ok,n+(i!==undefined?' → '+JSON.stringify(i):''));console.log('PASS',n)};
const MOCK=l=>{const st={enabled:true,rewardReady:true,interReady:true,remaining:{energy:5,chest:1,rescue:3,lucky:2,fleet:2},receipt:''};
 const mk=()=>new Proxy({},{get(_,m){return m==='addListener'?()=>Promise.resolve({remove(){}}):()=>Promise.resolve({})}});let n=0;window.__inter=0;
 const Ads={status:async()=>({...st,remaining:{...st.remaining}}),showRewarded:async o=>{st.remaining[o.kind]--;st.receipt='r'+(++n);st.receiptKind=o.kind;st.receiptCtx=o.ctx;return{earned:true,receipt:st.receipt}},ackReward:async()=>{st.receipt='';return{ok:true}},showInterstitial:async()=>{window.__inter++;return{shown:true}},privacyOptions:async()=>({ok:true})};
 const snap={available:true,queried:true,products:{cozfis_remove_ads:{price:'₺89,99'},cozfis_noel_pack:{price:'₺149,99'}},owned:[],pending:[]};window.__snap=snap;
 window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',isPluginAvailable:()=>true,Plugins:{App:mk(),Filesystem:mk(),Share:mk(),Haptics:mk(),CozFisAds:Ads,CozFisBilling:{status:async()=>snap,restore:async()=>snap,buy:async o=>{snap.owned.push(o.productId);return{...snap,status:'purchased'}}}}};localStorage.setItem('cozyfishing_lang_v1',l)};
(async()=>{const sv=require('../tools/serve-lib.js').start(ROOT,0),port=await sv.ready,b=await chromium.launch();
 try{for(const [lang,w,h] of [['tr',844,390],['de',667,375],['fr',740,360]]){
  const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true}),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(MOCK,lang);
  const shot=async n=>{if(out)await p.screenshot({path:`${out}/ad_${lang}_${n}.png`})},wait=ms=>p.waitForTimeout(ms),ref=()=>p.evaluate(()=>CozFisMonetization.refresh());
  await p.goto(`http://localhost:${port}/index.html`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.scene&&document.getElementById('boot').style.display==='none');
  await p.evaluate(()=>{RT._now=new Date(2026,11,18,22).getTime();beginNewGame({name:'A',body:0,skin:1,hair:0,hairColor:1,outfit:'tisort',hat:'klasik'});S.tutorial.v5.skipped=true;WinterFest.st().startedSeen=1;S.stats.manualCasts=60;S.energy=6;S.rt.eAt=RT.now()-20000;S.cash=125000;go('PierFishing',{});document.getElementById('toasts').innerHTML=''});await ref();await p.evaluate(()=>UI.hud());
  const over=await p.evaluate(()=>{const r=[...document.querySelectorAll('#hud>*')].map(e=>e.getBoundingClientRect()).filter(r=>r.width).sort((a,b)=>a.left-b.left);return r.some((x,i)=>x.right>innerWidth+1||(i&&x.left<r[i-1].right-1))});
  check(lang+': top bar fits with countdown, energy ad and store',!over);
  const cb=await p.locator('.castbtn,#castBtn,[data-cast]').first().boundingBox().catch(()=>null);
  await p.mouse.move(cb?cb.x+cb.width/2:w-50,cb?cb.y+cb.height/2:h-50);await p.mouse.down();await wait(80);await p.mouse.up();await wait(200);
  check(lang+': casting without energy offers the energy ad',await p.locator('.adoffer').count()===1);await shot('energy');
  await p.click('[data-a="adsOffer"]');await wait(500);check(lang+': energy ad gives 50',await p.evaluate(()=>S.energy===56&&S.monetization.rewards.energy===1),await p.evaluate(()=>S.energy));
  await ref();await p.evaluate(()=>{document.getElementById('toasts').innerHTML='';Fishing.phase='WAITING';S.pendingCast={id:1,fish:'levrek',size:{cm:62,kg:3.2,t:.6,cls:'large'},spotId:'liman_iskele',mode:'pier',band:'mid',bait:'basic'};Fishing.finish('FISH_ESCAPED','')});await wait(150);await shot('rescue');
  await p.click('[data-a="adsOffer"]');await wait(600);check(lang+': escaped fish comes back after the ad',await p.evaluate(()=>Inv.count(['bag'],'levrek')===1&&S.ency.levrek.maxLen===62));
  await ref();await p.evaluate(()=>{Fishing.phase='READY';CozFisMonetization.activeFrame(999);go('Town',{})});await wait(200);check(lang+': interstitial on return to town',await p.evaluate(()=>window.__inter===1&&Game.sceneName==='Town'&&!Game.paused));
  await ref();await p.evaluate(()=>{S.boats.owned=['coastal_skiff','motorboat'];for(const x of S.boats.owned)S.boats.byId[x]={ups:{},storage:[],color:'sea_green',name:''};S.boats.active='coastal_skiff';if(!Fleet.start('motorboat',Fleet.candidates()[0],'yesil_koy').ok)throw Error('fleet');document.getElementById('toasts').innerHTML='';UI.A.flOpen.call(UI,{})});await wait(200);await shot('fleet');
  await p.click('[data-a="adsFleet"]');await wait(500);check(lang+': boat returns after the ad',await p.evaluate(()=>S.fleet.missions[0].status==='back'));
  await ref();await p.evaluate(()=>{UI.closePanel(true);if(UI.closeModal)UI.closeModal();document.getElementById('toasts').innerHTML='';UI.openPanel('Monetization')});
  check(lang+': store prices are loaded',await p.locator('[data-a="iapBuy"]:disabled').count()===0);await shot('store');
  await p.click('[data-a="adsLucky"]');await wait(400);check(lang+': lucky bait active and shown in the top bar',await p.evaluate(()=>CozFisMonetization.luckyMs()>0&&/10/.test(document.getElementById('hud').innerText)));
  await p.evaluate(()=>{document.getElementById('toasts').innerHTML='';});await shot('lucky');
  await p.click('[data-a="iapBuy"][data-v="cozfis_remove_ads"]');await wait(500);await p.evaluate(()=>{S.energy=20;UI.hud()});
  await p.evaluate(()=>UI.renderPanel(true));await p.click('#panel [data-a="adsReward"]');await wait(200);check(lang+': Premium takes 50 energy without an ad, cap 130',await p.evaluate(()=>S.energy===70&&Energy.cap()===130),await p.evaluate(()=>S.energy));
  await shot('premium');check(lang+': no page errors',!errs.length,errs);await p.close();
 }console.log('OK ads-flow')}finally{await b.close();sv.close&&sv.close()}
})().catch(e=>{console.error(e.message);process.exit(1)});
