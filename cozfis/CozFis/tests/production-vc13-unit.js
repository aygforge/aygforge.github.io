'use strict';
// Pure JS VM tests; no browser/SDK/device needed. Native Google ad callbacks are simulated.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const tests=[];
function check(name,result){assert.ok(result,name);tests.push(name);console.log('PASS',name)}
let now=Date.parse('2026-12-16T12:00:00+03:00');
class Clock extends Date { static now(){return now;} }
const ls=new Map();
const ctx=vm.createContext({console,Date:Clock,location:{search:''},localStorage:{getItem:k=>ls.get(k)||null,setItem:(k,v)=>ls.set(k,v),removeItem:k=>ls.delete(k)},S:{},window:null});ctx.window=ctx;
vm.runInContext(src('src/events/seasonal_event_manager.js'),ctx);
vm.runInContext(src('src/events/winter_fest_2027.config.js'),ctx);
vm.runInContext('SeasonalEvents.register(WINTER_FEST_2027_CONFIG)',ctx);
let evalE=s=>vm.runInContext(s,ctx);
const id='winter_fest_2027';const status=()=>evalE(`SeasonalEvents.status('${id}')`);
check('launch active',status()==='active');
check('six regular event fish and three spots retained',ctx.WINTER_FEST_2027_CONFIG.eventFish.length===6&&ctx.WINTER_FEST_2027_CONFIG.fishingLocations.length===3);
check('event goal remains 100 gifts',ctx.WINTER_FEST_2027_CONFIG.specialEvent.goal===100);
check('event entry is the party ship berth',ctx.WINTER_FEST_2027_CONFIG.eventTown.berth.id==='winter_ship'&&ctx.WINTER_FEST_2027_CONFIG.eventTown.berth.x===2559);
now=Date.parse('2027-01-08T00:00:00+03:00');check('event ends on Jan 8, shop open',status()==='ended'&&evalE(`SeasonalEvents.shopOpen('${id}')`));
now=Date.parse('2027-01-15T00:00:00+03:00');check('event shop closure',status()==='closed');

function createAdsContext(native,keepS,opts){
 opts=opts||{};
 const saves=new Map(), data={rewardShows:0,interShows:0,acks:0,privacy:0,rewardReady:true,interReady:true,receipt:'',receiptKind:'',receiptCtx:'',remaining:{energy:2,chest:1,dayend:1000},mode:'earned',owned:new Set(),pending:new Set(),buyMode:'purchased',grants:[]};
 const game={scene:{},sceneName:'Town',paused:false,photo:false};
 const S=keepS||{saveId:'test-save',energy:50,cash:100,baitStock:{worm:0},stats:{daysCompleted:1}};
 const UI={panel:'Menu',modal:false,sceneui:null,P:{Menu:()=>({html:'original-menu'}),Settings:()=>({html:'original-settings'}),WF27Shop:()=>({html:'<h4>shop</h4><p class="dim small">note</p>'})},A:{wake:()=>{game.sceneName='Home';}},endDay(){},renderPanel(){},toastNow(t){data.toast=t}};
 const Save={LS:'save',now(){saves.set('save',JSON.stringify({state:S}))},lsGet(k){return saves.get(k)},db:false};
 const P={
  status:async()=>({enabled:true,test:true,privacyRequired:true,rewardReady:data.rewardReady,interReady:data.interReady,adsRemoved:data.owned.has('cozfis_remove_ads'),receipt:data.receipt,receiptKind:data.receiptKind,receiptCtx:data.receiptCtx,remaining:Object.assign({},data.remaining)}),
  showRewarded:async o=>{data.rewardShows++;data.lastKind=o.kind;data.lastCtx=o.ctx;if(data.mode==='earned'){data.remaining[o.kind]--;data.receipt='test-receipt-'+(native===2?'r':'')+data.rewardShows;data.receiptKind=o.kind;data.receiptCtx=o.ctx;return {earned:true,receipt:data.receipt}}return {earned:false}},
  ackReward:async r=>{if(data.receipt===r.receipt){data.acks++;data.receipt='';data.receiptKind='';data.receiptCtx='';}return {ok:true}},
  showInterstitial:async()=>{data.interShows++;return {shown:true}},
  privacyOptions:async()=>{data.privacy++;return {ok:true}}
 };
 const snap=()=>({available:true,queried:true,products:{cozfis_remove_ads:{price:'₺89,99'},cozfis_noel_pack:{price:'₺149,99'}},owned:[...data.owned],pending:[...data.pending]});
 const B={status:async()=>snap(),restore:async()=>Object.assign(snap(),{ok:true}),
  buy:async({productId})=>{data.buys=(data.buys||0)+1;if(data.buyMode==='purchased')data.owned.add(productId);if(data.buyMode==='pending')data.pending.add(productId);return Object.assign(snap(),{status:data.buyMode})}};
 const items=['wf27_a','wf27_b','wf27_c'].map(id=>({id})), cos=new Set(opts.cos||[]);
 const NoelPack={grantAll:src=>{let n=0;for(const id of ['noel_a','noel_b','noel_c'])if(!cos.has(id)){cos.add(id);data.grants.push(id+':'+src);n++}return n},previewHtml:()=>'<div class="noelprev"></div>',count:()=>cos.size};
 const WinterFest={ID:'wf',SE:{shopOpen:()=>opts.shopOpen!==false},earning:()=>!!opts.earning,Shop:{items},cosIcon:id=>id,
  Cosmetics:{owned:id=>cos.has(id),grant:(id,src)=>{if(cos.has(id))return false;cos.add(id);data.grants.push(id+':'+src);return true}},Currency:{add:(n)=>{data.sf=(data.sf||0)+n}}};
 const a=vm.createContext({console,Date:Clock,Math,JSON,window:null,Capacitor:native?{isNativePlatform:()=>true,getPlatform:()=> 'android',isPluginAvailable:()=>true,Plugins:{CozFisAds:P,CozFisBilling:B}}:undefined,
  S,Game:game,UI,Save,CORE:{daily_energy:100},Fishing:{ctx:null,holding:false,locked:()=>false},Sound:{suspend(){},sfx(){}},AndroidShell:{native,state:{active:true,focus:true}},
  BAIT:{worm:{name:'Worm'},shrimp:{name:'Shrimp'},fish:{name:'Fish'},lure:{name:'Lure'},deep:{name:'Deep'}},rand:()=>0,fmt:n=>String(n),img:n=>'['+n+']',WinterFest,NoelPack,
  document:{hidden:false,addEventListener(){}},performance:{now:()=>100},lastTs:0,setTimeout:()=>0,setInterval:()=>0,
  esc:s=>String(s),_t:(k,a)=>k+(a?':'+a.join(','):''),Tx:{run(n,f){const r=f();Save.now();return r}}});
 a.window=a;vm.runInContext(src('src/platform/monetization.js'),a);
 return {a,data,game,S,UI,Save,M:a.CozFisMonetization,cos};
}
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 now=Date.parse('2026-12-16T12:00:00+03:00');
 const w=createAdsContext(false);
 check('browser has no ads, rewards or purchases',!w.M.state.enabled&&!w.UI.A.adsReward&&!w.UI.A.iapBuy);
 const A=createAdsContext(true);
 const {M,UI,S,game,data,Save}=A;
 await M.refresh();
 check('normal town menu links bonuses & store',UI.P.Menu().html.includes('Monetization'));
 check('eligible energy + chest buttons available',UI.P.Monetization().html.includes('data-a="adsReward" >')&&UI.P.Monetization().html.includes('data-a="adsChest" >'));
 await UI.A.adsReward();await tick();
 check('completed ad grants exactly 25 energy',S.energy===75&&data.rewardShows===1&&data.acks===1&&data.lastKind==='energy');
 check('reward recorded in durable game save',JSON.parse(Save.lsGet('save')).state.monetization.receipts[0]==='test-receipt-1');
 data.receipt='test-receipt-1';data.receiptKind='energy';await M.refresh();
 check('receipt replay not double granted',S.energy===75&&data.acks===2);
 S.energy=40;data.mode='cancel';await M.refresh();await UI.A.adsReward();await tick();
 check('cancelled ad grants no reward',S.energy===40&&data.rewardShows===2);
 data.rewardReady=false;await M.refresh();
 check('no-fill button disabled',UI.P.Monetization().html.includes('disabled'));
 await UI.A.adsReward();check('unavailable button cannot request ad',data.rewardShows===2);
 data.receipt='recovery-3';data.receiptKind='energy';await M.refresh();check('persisted receipt recovered after interruption',S.energy===65&&data.acks===3);
 { // v0.5.7: enerji reklamı iskelede de, ama olta atılmışken değil
   const Px=createAdsContext(true);await Px.M.refresh();Px.game.sceneName='PierFishing';Px.S.energy=20;
   Px.a.Fishing.ctx={};Px.a.Fishing.locked=()=>true;await Px.UI.A.adsReward();await tick();
   check('pier: no energy ad while a line is cast',Px.S.energy===20&&!Px.data.rewardShows);
   Px.a.Fishing.locked=()=>false;await Px.UI.A.adsReward();await tick();
   check('pier: energy ad allowed when the rod is idle',Px.S.energy===45&&Px.data.rewardShows===1);
   Px.game.sceneName='SeaMap';Px.S.energy=20;await Px.UI.A.adsReward();await tick();
   check('energy ad refused outside play scenes',Px.S.energy===20&&Px.data.rewardShows===1);
 }
 check('privacy entry exposed when required',UI.P.Settings().html.includes('adsPrivacy'));
 await UI.A.adsPrivacy();await tick();check('privacy choice bridge',data.privacy===1);
 // ---- daily gift chest: 1 per real day ----
 data.mode='earned';data.rewardReady=true;await M.refresh();
 const cash0=S.cash;await UI.A.adsChest();await tick();
 check('gift chest grants coins + bait once',S.cash===cash0+Math.min(500,60+S.stats.daysCompleted*10)&&S.baitStock.worm===12&&data.lastKind==='chest'&&S.monetization.rewards.chest===1);
 data.remaining.chest=5;await M.refresh();const shows0=data.rewardShows;await UI.A.adsChest();await tick();
 check('gift chest max 1 per real day even if native allows more',data.rewardShows===shows0&&S.monetization.rewards.chest===1);
 // ---- end of day ×2: once per game day, amount bound to the receipt ctx ----
 game.sceneName='EndDay';game.scene={rep:{prevDay:7,marketIncome:300,orderIncome:120}};const cash1=S.cash;
 await UI.A.adsDayEnd();await tick();
 check('day-end x2 adds that day\'s income once',S.cash===cash1+420&&data.lastCtx==='dayend:7:420'&&S.monetization.dayEndDoubled===7);
 const shows1=data.rewardShows;await UI.A.adsDayEnd();await tick();
 check('day-end x2 cannot be repeated for the same day',data.rewardShows===shows1&&S.cash===cash1+420);
 data.receipt='replay-x';data.receiptKind='dayend';data.receiptCtx='dayend:7:420';await M.refresh();
 check('recovered day-end receipt for an already doubled day grants nothing',S.cash===cash1+420&&data.receipt==='');
 game.scene={rep:{prevDay:8,marketIncome:0}};const shows2=data.rewardShows;await UI.A.adsDayEnd();
 check('no day-end offer when the day earned nothing',data.rewardShows===shows2);
 // ---- interstitial: none on days 1-2, first after day 3, then every 2nd day; no daily cap, no minute gap ----
 UI.panel=null;game.scene={};
 const wakeDay=async(day,R)=>{R=R||A;R.game.sceneName='EndDay';R.S.stats.daysCompleted=day;const before=R.data.interShows;
  await R.UI.A.wake.call(R.UI);await tick();return {home:R.game.sceneName==='Home',shown:R.data.interShows-before};};
 let w1=await wakeDay(1);check('day 1 ends: no interstitial (wake still continues)',w1.home&&w1.shown===0);
 w1=await wakeDay(2);check('day 2 ends: no interstitial',w1.home&&w1.shown===0);
 w1=await wakeDay(3);check('day 3 ends: first interstitial, then the morning',w1.home&&w1.shown===1);
 w1=await wakeDay(4);check('day 4 ends: none',w1.shown===0);
 w1=await wakeDay(5);check('day 5 ends: interstitial right away (no minute gap)',w1.shown===1);
 w1=await wakeDay(5);check('never twice for the same game day',w1.shown===0);
 for(const d of [7,9,11,13]){w1=await wakeDay(d);if(w1.shown!==1)break;}
 check('no daily cap: 6 interstitials in one real day',data.interShows===6&&w1.shown===1);
 UI.panel='Menu';w1=await wakeDay(15);check('never while a menu is open',w1.shown===0&&w1.home);UI.panel=null;
 check('schedule helper',[1,2,4,6].every(d=>!M.interDue(d))&&[3,5,7,99].every(d=>M.interDue(d)));
 data.interReady=false;await M.refresh();w1=await wakeDay(17);check('no-fill interstitial never blocks progress',w1.home&&w1.shown===0);
 // restart keeps the per-game-day memory
 const R=createAdsContext(2,JSON.parse(Save.lsGet('save')).state);await R.M.refresh();R.UI.panel=null;
 w1=await wakeDay(13,R);check('restart: same game day never shows again (saved)',w1.shown===0&&w1.home);
 w1=await wakeDay(19,R);check('restart: next due day shows',w1.shown===1);
 // rewarded energy cap mirrored in the save: 2 per real day even if the native counter were reset
 R.game.sceneName='Town';R.S.energy=10;R.S.monetization.rewards.energy=0;R.data.remaining.energy=9;await R.M.refresh();
 for(let i=0;i<3;i++){await R.UI.A.adsReward();await tick();await R.M.refresh();}
 check('rewarded energy: +25 each, max 2 per real day (saved)',R.S.energy===60&&R.S.monetization.rewards.energy===2);
 now=Date.parse('2026-12-17T00:00:30+03:00');R.UI.P.Monetization();
 check('new TR calendar day resets the reward counters',R.S.monetization.rewards.energy===0&&R.S.monetization.rewards.chest===0);
 now=Date.parse('2026-12-16T15:00:00+03:00');R.S.monetization.rewards.chest=1;R.UI.P.Monetization();
 check('clock rollback does not reset the counters',R.S.monetization.rewards.chest===1);
 now=Date.parse('2026-12-17T12:00:00+03:00');
 // ---- billing ----
 const Bx=createAdsContext(true,null,{cos:['noel_a']});await Bx.M.refresh();await Bx.M.iapRefresh(true);Bx.UI.panel=null;
 let html=Bx.UI.P.Monetization().html;
 check('store lists remove-ads and the Noel pack with Play prices',html.includes('data-v="cozfis_remove_ads"')&&html.includes('₺89,99')&&html.includes('data-v="cozfis_noel_pack"')&&html.includes('₺149,99')&&html.includes('noelprev'));
 check('event shop is not linked to real money (snowflakes only)',Bx.UI.P.WF27Shop().html==='<h4>shop</h4><p class="dim small">note</p>');
 Bx.data.buyMode='cancelled';await Bx.UI.A.iapBuy({v:'cozfis_remove_ads'});
 check('cancelled purchase grants nothing',!Bx.M.adsRemoved()&&!Bx.S.monetization.iap.removeAds);
 Bx.data.buyMode='pending';await Bx.UI.A.iapBuy({v:'cozfis_noel_pack'});
 check('pending purchase grants nothing yet',Bx.data.grants.length===0&&Bx.UI.P.Monetization().html.includes('iap.pendingShort'));
 Bx.data.pending.clear();Bx.data.owned.add('cozfis_noel_pack');await Bx.M.iapRefresh(false);
 check('approved Noel pack grants the missing items once',Bx.data.grants.join()==='noel_b:iap,noel_c:iap'&&Bx.S.monetization.iap.noelPack);
 check('Noel pack grants no Winter Fest event cosmetics',!Bx.data.grants.some(g=>g.startsWith('wf27')));
 await Bx.M.iapRefresh(true);check('pack restore is idempotent',Bx.data.grants.length===2);
 Bx.data.buyMode='purchased';await Bx.UI.A.iapBuy({v:'cozfis_remove_ads'});await Bx.M.refresh();
 check('remove-ads purchase recorded',Bx.M.adsRemoved()&&Bx.S.monetization.iap.removeAds);
 Bx.game.sceneName='EndDay';Bx.S.stats.daysCompleted=3;await Bx.UI.A.wake.call(Bx.UI);await tick();
 check('remove-ads: no interstitial, morning continues',Bx.data.interShows===0&&Bx.game.sceneName==='Home');
 Bx.game.sceneName='Town';Bx.S.energy=10;await Bx.UI.A.adsReward();await tick();
 check('remove-ads keeps optional rewarded bonuses',Bx.S.energy===35);
 Bx.data.owned.delete('cozfis_remove_ads');await Bx.M.iapRefresh(true);await Bx.M.refresh();
 check('refund/revoke clears remove-ads; cosmetics stay',!Bx.M.adsRemoved()&&!Bx.S.monetization.iap.removeAds&&Bx.cos.has('noel_c'));
 const Cx=createAdsContext(true,null,{shopOpen:false,earning:false});await Cx.M.iapRefresh(true);
 check('Noel pack stays on sale when the event is over (not event-bound)',Cx.UI.P.Monetization().html.includes('data-v="cozfis_noel_pack"'));
 const l=vm.createContext({window:{}});vm.runInContext(src('src/localization/locale_data.js'),l);
 const keys=Object.keys(l.window.LOCALE_DATA.tr).filter(k=>/^(ads|iap|noel)\./.test(k)||/^wf27\.started_/.test(k));
 check(`${keys.length} ads/iap/noel/event-info keys in all 6 languages`,keys.length===56&&Object.values(l.window.LOCALE_DATA).every(o=>keys.every(k=>typeof o[k]==='string'&&o[k].length)));
 const used=[...new Set([...src('src/platform/monetization.js').matchAll(/\bt\('([a-zA-Z]+)'/g)].map(m=>'ads.'+m[1]).concat([...src('src/platform/monetization.js').matchAll(/\bti\('([a-zA-Z]+)'/g)].map(m=>'iap.'+m[1])).concat([...src('src/events/winter_fest_2027.intro.js').matchAll(/\bT\('([a-z_0-9.]+)'/g)].map(m=>'wf27.'+m[1])).concat([...src('src/shop/noel_pack.js').matchAll(/\bT\('([a-zA-Z]+)'/g)].map(m=>'noel.'+m[1])))];
 check('every key used by the store/intro code exists',used.every(k=>k in l.window.LOCALE_DATA.tr));
 fs.writeFileSync(path.join(root,'reports','production-vc13-unit.json'),JSON.stringify({tests,passed:tests.length,method:'Node VM; native ad + billing bridges mocked'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
