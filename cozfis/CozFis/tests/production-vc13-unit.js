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
check('event entry unchanged for Astra',ctx.WINTER_FEST_2027_CONFIG.eventTown.townGate.x===2130);
now=Date.parse('2027-01-08T00:00:00+03:00');check('event ends on Jan 8, shop open',status()==='ended'&&evalE(`SeasonalEvents.shopOpen('${id}')`));
now=Date.parse('2027-01-15T00:00:00+03:00');check('event shop closure',status()==='closed');

function createAdsContext(native,keepS){
 const saves=new Map(), data={rewardShows:0,interShows:0,acks:0,privacy:0,rewardReady:true,interReady:true,receipt:'',remaining:2,mode:'earned'};
 const game={scene:{},sceneName:'Town',paused:false,photo:false};
 const S=keepS||{saveId:'test-save',energy:50,stats:{daysCompleted:1}};
 const UI={panel:'Menu',modal:false,P:{Menu:()=>({html:'original-menu'}),Settings:()=>({html:'original-settings'})},A:{wake:()=>{game.sceneName='Home';}},renderPanel(){},toastNow(t){data.toast=t}};
 const Save={LS:'save',now(){saves.set('save',JSON.stringify({state:S}))},lsGet(k){return saves.get(k)},db:false};
 const P={
  status:async()=>({enabled:true,test:true,privacyRequired:true,rewardReady:data.rewardReady,interReady:data.interReady,receipt:data.receipt,rewardRemaining:data.remaining}),
  showRewarded:async()=>{data.rewardShows++;if(data.mode==='earned'){data.remaining--;data.receipt='test-receipt-'+(native===2?'r':'')+data.rewardShows;return {earned:true,receipt:data.receipt}}return {earned:false}},
  ackReward:async r=>{if(data.receipt===r.receipt){data.acks++;data.receipt='';}return {ok:true}},
  showInterstitial:async()=>{data.interShows++;return {shown:true}},
  privacyOptions:async()=>{data.privacy++;return {ok:true}}
 };
 const a=vm.createContext({console,Date:Clock,window:null,Capacitor:native?{isNativePlatform:()=>true,getPlatform:()=> 'android',isPluginAvailable:()=>true,Plugins:{CozFisAds:P}}:undefined,
  S,Game:game,UI,Save,CORE:{daily_energy:100},Fishing:{ctx:null,holding:false},Sound:{suspend(){}},AndroidShell:{native,state:{active:true,focus:true}},
  document:{hidden:false,addEventListener(){}},performance:{now:()=>100},lastTs:0,setTimeout:()=>0,setInterval:()=>0,
  esc:s=>String(s),_t:(k,a)=>k+(a?':'+a.join(','):''),Tx:{run(n,f){const r=f();Save.now();return r}}});
 a.window=a;vm.runInContext(src('src/platform/monetization.js'),a);
 return {a,data,game,S,UI,Save,M:a.CozFisMonetization};
}
(async()=>{
 now=Date.parse('2026-12-16T12:00:00+03:00');
 const w=createAdsContext(false);
 check('browser has no ads or simulated reward',!w.M.state.enabled&&!w.UI.A.adsReward);
 const A=createAdsContext(true);
 const {M,UI,S,game,data,Save}=A;
 await M.refresh();
 check('normal town menu links optional bonus',UI.P.Menu().html.includes('Monetization'));
 check('eligible reward button available',!UI.P.Monetization().html.includes('disabled'));
 await UI.A.adsReward();
 // An exclusive call refreshes on exit; yield for its microtasks.
 await new Promise(r=>setImmediate(r));
 check('completed ad grants exactly 25 energy',S.energy===75&&data.rewardShows===1&&data.acks===1);
 check('reward recorded in durable game save',JSON.parse(Save.lsGet('save')).state.monetization.receipts[0]==='test-receipt-1');
 data.receipt='test-receipt-1';await M.refresh();
 check('receipt replay not double granted',S.energy===75&&data.acks===2);
 S.energy=40;data.mode='cancel';await M.refresh();await UI.A.adsReward();await new Promise(r=>setImmediate(r));
 check('cancelled ad grants no reward',S.energy===40&&data.rewardShows===2);
 data.rewardReady=false;await M.refresh();
 check('no-fill button disabled',UI.P.Monetization().html.includes('disabled'));
 await UI.A.adsReward();check('unavailable button cannot request ad',data.rewardShows===2);
 data.receipt='recovery-3';await M.refresh();check('persisted receipt recovered after interruption',S.energy===65&&data.acks===3);
 check('privacy entry exposed when required',UI.P.Settings().html.includes('adsPrivacy'));
 await UI.A.adsPrivacy();await new Promise(r=>setImmediate(r));check('privacy choice bridge',data.privacy===1);
 // ---- interstitial: every 2nd completed day, ≥10 min active play, ≥8 min gap, ≤3 / real day, persisted ----
 UI.panel=null; now=Date.parse('2026-12-16T12:00:00+03:00');
 const wakeDay=async(day)=>{game.sceneName='EndDay';S.stats.daysCompleted=day;const before=data.interShows;
  await UI.A.wake.call(UI);await new Promise(r=>setImmediate(r));return {home:game.sceneName==='Home',shown:data.interShows-before};};
 let w1=await wakeDay(2);check('no interstitial in the first 10 min of active play (wake still continues)',w1.home&&w1.shown===0);
 M._addActiveForTest(10*60000);
 w1=await wakeDay(3);check('odd day: no interstitial',w1.home&&w1.shown===0);
 w1=await wakeDay(4);check('every 2nd completed day after 10 min: interstitial then normal morning',w1.home&&w1.shown===1);
 now+=60000;w1=await wakeDay(6);check('8-minute gap between interstitials',w1.home&&w1.shown===0);
 now+=8*60000;UI.panel='Menu';game.sceneName='EndDay';S.stats.daysCompleted=8;await UI.A.wake.call(UI);await new Promise(r=>setImmediate(r));
 check('never while a menu is open',data.interShows===1&&game.sceneName==='Home');UI.panel=null;
 w1=await wakeDay(8);check('second interstitial after 8 min',w1.shown===1);
 now+=9*60000;w1=await wakeDay(8);check('never twice for the same game day',w1.shown===0);
 now+=9*60000;w1=await wakeDay(10);check('third interstitial',w1.shown===1);
 now+=9*60000;w1=await wakeDay(12);check('max 3 interstitials per real day',w1.home&&w1.shown===0);
 // restart: new JS context with the same save → limits are not reset, 10-minute rule starts again
 const R=createAdsContext(2,JSON.parse(Save.lsGet('save')).state);await R.M.refresh();
 R.UI.panel=null;R.game.sceneName='EndDay';R.S.stats.daysCompleted=14;await R.UI.A.wake.call(R.UI);await new Promise(r=>setImmediate(r));
 check('restart does not show an ad immediately (10-min active rule per launch)',R.data.interShows===0&&R.game.sceneName==='Home');
 R.M._addActiveForTest(10*60000);R.game.sceneName='EndDay';R.S.stats.daysCompleted=16;await R.UI.A.wake.call(R.UI);await new Promise(r=>setImmediate(r));
 check('restart does not reset the daily cap (saved counters)',R.data.interShows===0&&R.S.monetization.interToday===3);
 now=Date.parse('2026-12-17T00:00:30+03:00');R.game.sceneName='EndDay';R.S.stats.daysCompleted=18;await R.UI.A.wake.call(R.UI);await new Promise(r=>setImmediate(r));
 check('new TR calendar day resets the cap',R.data.interShows===1&&R.S.monetization.interToday===1);
 now=Date.parse('2026-12-16T15:00:00+03:00');R.S.stats.daysCompleted=20;R.game.sceneName='EndDay';await R.UI.A.wake.call(R.UI);await new Promise(r=>setImmediate(r));
 check('clock rollback does not reset the counters',R.data.interShows===1&&R.S.monetization.interToday===1);
 R.data.interReady=false;await R.M.refresh();now=Date.parse('2026-12-17T03:00:00+03:00');R.S.stats.daysCompleted=22;R.game.sceneName='EndDay';await R.UI.A.wake.call(R.UI);await new Promise(r=>setImmediate(r));
 check('no-fill interstitial never blocks progress',R.game.sceneName==='Home');
 // rewarded cap mirrored in the save: 2 per real day even if the native counter were reset
 R.game.sceneName='Town';R.UI.panel=null;R.S.energy=10;R.S.monetization.rewardsToday=0;R.data.mode='earned';R.data.remaining=9;R.data.rewardReady=true;await R.M.refresh();
 for(let i=0;i<3;i++){await R.UI.A.adsReward();await new Promise(r=>setImmediate(r));await R.M.refresh();}
 check('rewarded: +25 each, max 2 per real day (saved)',R.S.energy===60&&R.S.monetization.rewardsToday===2&&R.data.rewardShows===2);
 game.sceneName='WinterTown';check('no reward menu in event',!UI.P.Menu().html.includes('Monetization'));
 const l=vm.createContext({window:{}});vm.runInContext(src('src/localization/locale_data.js'),l);
 check('14 localized ad keys in all 6 languages',Object.values(l.window.LOCALE_DATA).every(o=>Object.keys(o).filter(k=>k.startsWith('ads.')).length===14));
 fs.writeFileSync(path.join(root,'reports','production-vc13-unit.json'),JSON.stringify({tests,pasSED:tests.length,method:'Node VM; native ad bridge mocked'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
