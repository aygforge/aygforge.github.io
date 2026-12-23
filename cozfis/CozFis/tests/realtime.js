#!/usr/bin/env node
'use strict';
/* VC21 gerçek zaman testi: sahte tarayıcı saatiyle enerji, gece yarısı, ışık, haftalık şenlik, filo, eski kayıt geçişi ve
   yılbaşı etkinliğinin günlük hedeflerinin yeni enerji düzeniyle ulaşılabilirliği.  Önce: node tools/build/build.js */
const assert=require('node:assert/strict'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=require('../tools/serve-lib.js').start(path.join(root,'dist/web'),0);
 const port=await server.ready, browser=await chromium.launch(), errors=[];
 const check=(name,ok,info)=>{assert.ok(ok,name+(info!==undefined?' → '+JSON.stringify(info):''));console.log('PASS',name)};
 try{
  const ctx=await browser.newContext({viewport:{width:844,height:390},timezoneId:'Europe/Istanbul',locale:'tr-TR'});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
  const open=async()=>{await p.goto('http://localhost:'+port+'/index.html');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.sceneName==='MainMenu')};
  const at=async(t)=>{await p.clock.setFixedTime(new Date(t+'+03:00'));await p.evaluate(()=>RT.tick())};
  await p.clock.install({time:new Date('2026-12-16T12:00:00+03:00')});await open();
  await p.evaluate(()=>{beginNewGame({name:'RT'});go('Town',{});WinterFest.st().startedSeen=1;});
  check('new game: no "what is new" panel, full energy',await p.evaluate(()=>S.rt.intro===1&&S.energy===100&&S.rt.day==='2026-12-16'));
  // enerji: kapalıyken de dolar
  await p.evaluate(()=>{Energy.spend(100);Save.now()});await p.waitForTimeout(300);
  await p.clock.setFixedTime(new Date('2026-12-16T13:00:30+03:00'));await open();
  await p.evaluate(async()=>{const r=await Save.latest?.();document.querySelector('[data-a="continue"]')?.click()});await p.waitForTimeout(600);
  check('energy refills while the game is closed: 60 min = 30',await p.evaluate(()=>S&&S.energy===30),await p.evaluate(()=>S&&S.energy));
  await at('2026-12-16T13:01:00');check('top bar shows the countdown',/^\+1 · [01]:\d\d$/.test(await p.locator('#eClk').textContent()),await p.locator('#eClk').textContent());
  // ışık
  const lights=[];for(const h of ['05:59','06:00','16:59','17:00','19:59','20:00']){await at('2026-12-16T'+h+':00');lights.push(await p.evaluate(()=>RT.light()))}
  check('light follows the phone clock',lights.join()==='night,day,day,evening,evening,night',lights);
  // gece yarısı, atış ve sefer sırasında ertelenir
  await at('2026-12-16T23:59:50');const d0=await p.evaluate(()=>S.day);
  await p.evaluate(()=>{S.pendingCast={id:1,fish:null,spotId:'liman_iskele'}});await at('2026-12-17T00:00:10');
  check('midnight: day waits for the running cast',await p.evaluate(d=>S.day===d,d0));
  await p.evaluate(()=>{S.pendingCast=null});await at('2026-12-17T00:00:11');
  check('midnight: new game day with fresh orders',await p.evaluate(d=>S.day===d+1&&Orders.active().length>0,d0));
  await at('2026-12-27T10:00:00');check('10 days away: only one game day passes',await p.evaluate(d=>S.day===d+2,d0));
  await at('2026-12-26T10:00:00');check('clock rollback: no extra day',await p.evaluate(d=>S.day===d+2,d0));await at('2026-12-27T10:00:01');
  // haftalık şenlik
  check('Sunday: weekly festival is open',await p.evaluate(()=>!!World.festival()&&Comp.start().ok));
  await p.evaluate(()=>{S.comp=null});check('one contest per week',await p.evaluate(()=>!Comp.start().ok));
  await at('2026-12-28T10:00:00');check('Monday: festival is over',await p.evaluate(()=>!World.festival()&&World.nextFestival().inDays===4));
  await at('2027-01-01T10:00:00');check('Friday: a different contest, can join again',await p.evaluate(()=>{const r=World.festival();const ok=Comp.start().ok;S.comp=null;return !!r&&ok}));
  // panel metinlerinde boş parametre / anahtar kalmamalı
  const bad=[];for(const lang of ['tr','en','es','de','fr','pt-BR'])for(const pn of ['Festival','Boatyard','Help','Stats','Notebook','Methods','Fleet','Achievements','RealTimeNews','TownMap','Finance'])
   {const t=await p.evaluate(([l,n])=>{I18N.setLang(l,{noSave:true});if(!UI.P[n])return '';UI.openPanel(n);const h=document.getElementById('panel').innerHTML;UI.closePanel(true);return h.replace(/data:[^")]+/g,'')},[lang,pn]);if(/\{\d+[|}]|undefined|NaN/.test(t))bad.push(lang+':'+pn+':'+(t.match(/.{30}(\{\d+[|}]|undefined|NaN).{20}/)||[''])[0])}
  check('no empty parameters in panels (6 languages)',!bad.length,bad.slice(0,5));await p.evaluate(()=>I18N.setLang('tr',{noSave:true}));
  // eski kayıt (VC20): enerji dolar, panel bir kez açılır, filo saate çevrilir
  await p.evaluate(()=>{delete S.rt;S.energy=7;S.boats.owned=['coastal_skiff','motorboat'];for(const b of S.boats.owned)S.boats.byId[b]={ups:{},storage:[],color:'sea_green',name:''};S.boats.active='coastal_skiff';
   S.fleet.missions=[{id:'m1',boat:'motorboat',npc:'tuna',rid:'yesil_koy',start:S.day-1,ret:S.day+1,wage:10,fuel:5,status:'out',result:null,left:null,notified:false}];S.fleet.seq=1;S.ency.levrek={caught:1,maxLen:1,maxKg:1};const u=Save.unpack(Save.pack(S));if(!u.ok)throw Error(u.msg);startFromState(u.state);go('Town',{})});
  const mig=await p.evaluate(()=>({e:S.energy,ret:S.fleet.missions[0].retAt-RT.now(),opened:RT.intro(),panel:UI.panel,again:(UI.closePanel(true),RT.intro())}));
  check('VC20 save: full energy, fleet on the clock, news panel once',mig.e===100&&mig.ret>0&&mig.ret<=4*3600e3&&mig.opened&&mig.panel==='RealTimeNews'&&!mig.again,mig);
  await at('2027-01-01T14:00:01');check('fleet returns after real hours',await p.evaluate(()=>S.fleet.missions[0].status==='back'));
  // yılbaşı günlük hedefleri (300 puan, 6 hediye): en pahalı oltayla (8 enerji) kaç atış gerekir?
  const need=await p.evaluate(()=>{const W=WinterFest,out=[];const RND=Math.random;for(const spot of ['wf27_frozen_pier','wf27_lantern_shore']){let tot=0;const N=300,sp=SPOTS[spot];for(let k=0;k<N;k++){let pts=0,gifts=0,n=0;while((pts<300||gifts<6)&&n<500){n++;if(RND()>=sp.base_bite_chance*0.9)continue;if(gifts<6&&RND()<W.CFG.specialEvent.catchChance){gifts++;continue}
    let x=RND()*100;for(const f of W.CFG.eventFish){x-=sp.weights?sp.weights[f.id]:0;if(x<0){pts+=f.points;break}}}tot+=n}out.push(Math.round(tot/N))}return out});
  console.log('     günlük yılbaşı sınırlarını doldurmak için ortalama atış (kolay / orta nokta):',need.join(' / '),'→ en pahalı oltayla enerji:',need.map(n=>n*8).join(' / '));
  check('Winter Fest daily limits fit one day of energy (100 full + 12 h of refill, no ads)',Math.max(...need)*8<=460,need);
  check('no page errors',!errors.length,errors);console.log('OK realtime');
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close&&server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
