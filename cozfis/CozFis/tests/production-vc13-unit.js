'use strict';
process.env.TZ='Europe/Istanbul';   // gün dönümü beklentileri bu saat dilimine göre yazıldı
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
 const saves=new Map(), data={rewardShows:0,interShows:0,acks:0,privacy:0,rewardReady:true,interReady:true,receipt:'',receiptKind:'',receiptCtx:'',remaining:{energy:5,chest:1,rescue:3,lucky:2,fleet:2},mode:'earned',owned:new Set(),pending:new Set(),buyMode:'purchased',grants:[]};
 const game={scene:{},sceneName:'Town',paused:false,photo:false};
 const S=keepS||{saveId:'test-save',energy:50,cash:100,baitStock:{worm:0},stats:{daysCompleted:1,manualCasts:0,totalSales:0,marketSales:0},today:{marketIncome:0},gear:{bait:'basic',rod:'old_bamboo'},fleet:{missions:[]}};
 const UI={panel:'Menu',modal:false,sceneui:null,P:{Boatyard:()=>({html:'<button class="btn sm" data-a="flInfo" data-id="m1">i</button>'}),Menu:()=>({html:'original-menu'}),Settings:()=>({html:'original-settings'}),WF27Shop:()=>({html:'<h4>shop</h4><p class="dim small">note</p>'})},A:{},hudEl:null,offerBasicBait(){},showFleetReturns(){data.returns=(data.returns||0)+1},renderPanel(){},toastNow(t){data.toast=t}};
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
  S,Game:game,UI,Save,CORE:{daily_energy:100},Fishing:{ctx:null,holding:false,locked:()=>false,finish(k){S.pendingCast=null;return k},releaseCast(){}},QA:{silent:false},Comp:{active:()=>false},
  RT:{now:()=>now,left:ms=>Math.ceil(ms/60000)+'dk'},Energy:{premium:()=>false,cap(){return 100+(this.premium()?30:0)},add(n){S.energy=Math.min(200,S.energy+n);return S.energy}},
  Fleet:{onTime(){for(const m of S.fleet.missions)if(m.retAt<=now)m.status='back'}},FISH:{levrek:{name_tr:'Levrek',base_price:57}},SPOTS:{p1:{},bay:{event:true}},TROPHY:{},Trophy:{onCatch(){}},
  Catch:{record:(f,z)=>{data.caught=(data.caught||[]).concat(f+z.cm)}},Inv:{manualOrder:()=>['bag'],place:()=>opts.full?null:'bag'},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),fishImgAlways:()=>'',
  Selector:{weights:()=>({list:[{id:'a',base:80,w:80,p:.8,fac:{}},{id:'b',base:20,w:20,p:.2,fac:{}}],total:100})},go:n=>{game.sceneName=n},Sound:{suspend(){},sfx(){}},AndroidShell:{native,state:{active:true,focus:true}},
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
 check('completed ad grants exactly 50 energy',S.energy===100&&data.rewardShows===1&&data.acks===1&&data.lastKind==='energy');
 check('reward recorded in durable game save',JSON.parse(Save.lsGet('save')).state.monetization.receipts[0]==='test-receipt-1');
 data.receipt='test-receipt-1';data.receiptKind='energy';await M.refresh();
 check('receipt replay not double granted',S.energy===100&&data.acks===2);
 S.energy=40;data.mode='cancel';await M.refresh();await UI.A.adsReward();await tick();
 check('cancelled ad grants no reward',S.energy===40&&data.rewardShows===2);
 data.rewardReady=false;await M.refresh();
 check('no-fill button disabled',UI.P.Monetization().html.includes('disabled'));
 await UI.A.adsReward();check('unavailable button cannot request ad',data.rewardShows===2);
 data.receipt='recovery-3';data.receiptKind='energy';await M.refresh();check('persisted receipt recovered after interruption',S.energy===90&&data.acks===3);
 { // v0.5.7: enerji reklamı iskelede de, ama olta atılmışken değil
   const Px=createAdsContext(true);await Px.M.refresh();Px.game.sceneName='PierFishing';Px.S.energy=20;
   Px.a.Fishing.ctx={};Px.a.Fishing.locked=()=>true;await Px.UI.A.adsReward();await tick();
   check('pier: no energy ad while a line is cast',Px.S.energy===20&&!Px.data.rewardShows);
   Px.a.Fishing.locked=()=>false;await Px.UI.A.adsReward();await tick();
   check('pier: energy ad allowed when the rod is idle',Px.S.energy===70&&Px.data.rewardShows===1);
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
 // ---- rescue: the fish that just got away, bound to the receipt ctx ----
 await tick();await M.refresh();
 const el={remove(){data.card=null},setAttribute(){},addEventListener(){},set innerHTML(h){data.card=h}};A.a.document.createElement=()=>el;UI.hudEl={parentNode:{appendChild(){}}};A.a.clearTimeout=()=>0;
 const lose=(k,o)=>{data.card=null;S.pendingCast=Object.assign({fish:'levrek',size:{cm:40,kg:1.1,t:.5,cls:'big'},spotId:'p1'},o);A.a.Fishing.finish(k,'')};
 lose('LINE_BREAK');check('broken line offers the rescue card',!!data.card&&data.card.includes('Levrek'));
 await UI.A.adsOffer();await tick();await M.refresh();
 check('rescue ad returns exactly that fish',data.caught.join()==='levrek40'&&data.lastKind==='rescue'&&S.monetization.rewards.rescue===1);
 data.receipt='test-receipt-'+data.rewardShows;data.receiptKind='rescue';data.receiptCtx=data.lastCtx;await M.refresh();check('rescue receipt replay gives no second fish',data.caught.length===1);
 lose('NO_BITE');check('no rescue card without a lost fish',!data.card);
 lose('FISH_ESCAPED',{comp:true});check('no rescue in contests',!data.card);
 lose('FISH_ESCAPED',{spotId:'bay'});check('no rescue in the event bay',!data.card);
 for(let i=0;i<4;i++){lose('FISH_ESCAPED');if(data.card){await UI.A.adsOffer();await tick();await M.refresh();}}
 check('rescue max 3 per day',data.caught.length===3&&!data.card);
 {const F=createAdsContext(true,null,{full:true});await F.M.refresh();F.data.receipt='rx';F.data.receiptKind='rescue';F.data.receiptCtx='levrek:40:1:0.5:big:p1:';await F.M.refresh();check('rescued fish is sold when storage is full',F.S.cash===157);}
 // ---- lucky bait ----
 const pB=()=>A.a.Selector.weights('p1',{}).list[1].p,p0=pB();await UI.A.adsLucky();await tick();await M.refresh();
 check('lucky bait raises the rare fish chance for manual casts',data.lastKind==='lucky'&&p0===.2&&pB()>.3&&A.a.Selector.weights('p1',{auto:true}).list[1].p===.2);
 check('lucky bait has no effect in the event bay',A.a.Selector.weights('bay',{}).list[1].p===.2);
 const sh=data.rewardShows;await UI.A.adsLucky();check('lucky bait cannot be stacked while active',data.rewardShows===sh);
 now+=10*60000+1;check('lucky bait ends after 10 minutes',pB()===.2);
 // ---- fleet ----
 S.fleet.missions=[{id:'m1',status:'out',retAt:now+3e7}];check('boatyard shows the return button',UI.P.Boatyard().html.includes('adsFleet'));
 await UI.A.adsFleet({id:'m1'});await tick();check('fleet ad returns the boat at once',S.fleet.missions[0].status==='back'&&data.lastKind==='fleet'&&data.returns===1);
 const sh2=data.rewardShows;await UI.A.adsFleet({id:'m1'});check('no fleet ad without a boat at sea',data.rewardShows===sh2);
 // ---- interstitial: return to town ----
 const Ix=createAdsContext(true);const I=Ix.M,ID=Ix.data,home=async(casts,from='PierFishing',to='Town')=>{Ix.S.stats.manualCasts+=casts;Ix.game.sceneName=from;const b=ID.interShows;Ix.a.go(to);await tick();await I.refresh();return ID.interShows-b};
 await I.refresh();I.activeFrame(1000);
 check('new player: none in the first 30 casts',await home(29)===0);
 check('30th cast: return to town shows one',await home(1)===1);
 I.activeFrame(1000);check('needs 5 casts since the last one',await home(4)===0&&await home(1)===1);
 check('needs 4 active minutes since the last one',await home(20)===0);
 I.activeFrame(239);check('239 s is not enough',await home(0)===0);I.activeFrame(1);check('240 s is enough',await home(0)===1);
 I.activeFrame(1000);check('never when leaving other places',await home(20,'Home')===0&&await home(0,'PierFishing','SeaMap')===0);
 Ix.game.sceneName='Town';Ix.S.energy=10;await Ix.UI.A.adsReward();await tick();await I.refresh();
 I.activeFrame(179);check('none within 3 minutes after a rewarded ad',await home(9)===0);I.activeFrame(1);check('allowed 3 minutes after a rewarded ad',await home(0)===1);
 I.activeFrame(1000);ID.interReady=false;await I.refresh();check('no-fill never blocks returning to town',await home(9)===0&&Ix.game.sceneName==='Town');ID.interReady=true;await I.refresh();
 const R=createAdsContext(2,JSON.parse(Ix.Save.lsGet('save')).state);await R.M.refresh();R.S.stats.manualCasts+=50;R.game.sceneName='PierFishing';R.a.go('Town');await tick();check('restart: none right after launch',R.data.interShows===0);
 // rewarded energy cap mirrored in the save
 R.S.monetization.rewards.energy=0;R.data.remaining.energy=9;R.game.sceneName='Town';let got=0;
 for(let i=0;i<7;i++){R.S.energy=10;await R.M.refresh();await R.UI.A.adsReward();await tick();if(R.S.energy===60)got++;}
 check('rewarded energy: +50 each, max 5 per day (saved)',got===5&&R.S.monetization.rewards.energy===5);
 R.S.energy=99;R.S.monetization.rewards.energy=0;await R.M.refresh();await R.UI.A.adsReward();await tick();check('energy ad is never wasted near the cap',R.S.energy===149);
 const sh3=R.data.rewardShows;await R.M.refresh();await R.UI.A.adsReward();check('no energy ad while energy is full',R.data.rewardShows===sh3);
 now=Date.parse('2026-12-17T00:00:30+03:00');R.UI.P.Monetization();
 check('new local calendar day resets the reward counters',Object.values(R.S.monetization.rewards).every(v=>v===0));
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
 Bx.M.activeFrame(1000);Bx.S.stats.manualCasts=500;Bx.game.sceneName='PierFishing';Bx.a.go('Town');await tick();check('Premium: no interstitial',Bx.data.interShows===0);
 check('Premium: energy cap 130',Bx.a.Energy.cap()===130);
 const ps=Bx.data.rewardShows;let pg=0;for(let i=0;i<7;i++){Bx.S.energy=10;await Bx.UI.A.adsReward();if(Bx.S.energy===60)pg++;}
 check('Premium: 5 energy refills a day without an ad',pg===5&&Bx.data.rewardShows===ps);
 await Bx.UI.A.adsChest();await tick();check('Premium keeps the optional bonus ads',Bx.data.lastKind==='chest');
 Bx.data.owned.delete('cozfis_remove_ads');await Bx.M.iapRefresh(true);await Bx.M.refresh();
 check('refund/revoke clears remove-ads; cosmetics stay',!Bx.M.adsRemoved()&&!Bx.S.monetization.iap.removeAds&&Bx.cos.has('noel_c'));
 const Cx=createAdsContext(true,null,{shopOpen:false,earning:false});await Cx.M.iapRefresh(true);
 check('Noel pack stays on sale when the event is over (not event-bound)',Cx.UI.P.Monetization().html.includes('data-v="cozfis_noel_pack"'));
 const l=vm.createContext({window:{}});vm.runInContext(src('src/localization/locale_data.js'),l);
 const keys=Object.keys(l.window.LOCALE_DATA.tr).filter(k=>/^(ads|iap|noel)\./.test(k)||/^wf27\.started_/.test(k));
 check(`${keys.length} ads/iap/noel/event-info keys in all 6 languages`,keys.length===68&&Object.values(l.window.LOCALE_DATA).every(o=>keys.every(k=>typeof o[k]==='string'&&o[k].length)));
 const used=[...new Set([...src('src/platform/monetization.js').matchAll(/\bt\('([a-zA-Z]+)'/g)].map(m=>'ads.'+m[1]).concat([...src('src/platform/monetization.js').matchAll(/\bti\('([a-zA-Z]+)'/g)].map(m=>'iap.'+m[1])).concat([...src('src/events/winter_fest_2027.intro.js').matchAll(/\bT\('([a-z_0-9.]+)'/g)].map(m=>'wf27.'+m[1])).concat([...src('src/shop/noel_pack.js').matchAll(/\bT\('([a-zA-Z]+)'/g)].map(m=>'noel.'+m[1])))];
 check('every key used by the store/intro code exists',used.every(k=>k in l.window.LOCALE_DATA.tr));
 fs.writeFileSync(path.join(root,'reports','production-vc13-unit.json'),JSON.stringify({tests,passed:tests.length,method:'Node VM; native ad + billing bridges mocked'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
