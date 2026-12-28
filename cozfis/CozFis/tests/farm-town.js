'use strict';
/* Başak Kasabası: yol, 18 nokta, mağazalar, mutfak (günde 2), kafe, bahçe, sipariş, mini oyun ödül sınırı, göl balıkları, eski kayıt, 6 dil.
   Kullanım: node tests/farm-town.js [flow|langs]   (boş: ikisi) */
const assert=require('node:assert/strict'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),only=process.argv[2]||'',OUT=process.env.SHOTS;
const NOW=new Date('2026-12-23T12:00:00+03:00').getTime();
(async()=>{
 const server=require('../tools/serve-lib.js').start(path.join(root,'dist/web'),0),port=await server.ready,browser=await chromium.launch(),errors=[];
 const check=(name,ok,x)=>{assert.ok(ok,name+(x!==undefined?' '+JSON.stringify(x):''));console.log('PASS',name)};
 const open=async(vp)=>{const p=await browser.newPage({viewport:vp||{width:800,height:360},hasTouch:true});p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.stack));
  await p.goto('http://localhost:'+port+'/index.html');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.sceneName==='MainMenu');
  await p.evaluate(now=>{RT._now=now;ComingSoon.set("farm",false);beginNewGame({name:'Farm QA',body:'m',skin:1,hair:'short',hairColor:1,outfit:OUTFITS.find(o=>o.start).id,hat:HATS.find(o=>o.start).id});S.tutorial.done=true;S.tutorial.skipped=true;S.day=4;S.cash=60000;RT.st().intro=1;go('Town',{});UI.closeModal();UI.closePanel(true)},NOW);
  await p.waitForFunction(()=>Game.sceneName==='Town'&&Game.scene.p);return p};
 const flow=async()=>{
  const p=await open(),E=(f,a)=>p.evaluate(f,a),scene=n=>p.waitForFunction(n=>Game.sceneName===n&&!Game.fading,n);
  /* güncelleme haberi: bir kez */
  check('haber penceresi bir kez açılır',await E(()=>{const a=Farm.news(),b=UI.panel;UI.closePanel(true);return a&&b==='FarmNews'&&!Farm.news()}));
  /* yol evin solunda; gidiş ve dönüş */
  check('durak evin solunda',await E(()=>{const h=TOWN_DOORS.find(d=>d.id==='home'),r=TOWN_DOORS.find(d=>d.id==='farmroad');return r.x<h.x}));
  await E(()=>Game.scene.interact(TOWN_DOORS.find(d=>d.id==='farmroad')));await scene('FarmTown');
  check('ilk ziyarette rehber',await E(()=>UI.panel==='FarmGuide'));
  check('ilk kasabadan büyük',await E(()=>FARM_CFG.width>TOWN_W),await E(()=>[FARM_CFG.width,TOWN_W]));
  if(OUT)await p.screenshot({path:path.join(OUT,'farm_guide.png')});
  await p.locator('.fmguide [data-id="cafe"]').tap();check('rehberden koşu',await E(()=>{const F=Game.scenes.FarmTown;let n=0;while(F.target!=null&&n<4000){F.update(1/60);n++}const room=Game.sceneName==='ShopRoom';if(room)Game.scene.interact();return room&&UI.panel==='FarmCafe'&&n/60<12}));
  for(const id of await E(()=>FARM_CFG.points.map(q=>q.id).filter(i=>i!=='road'))){const r=await E(id=>{UI.closePanel(true);if(Game.sceneName==='ShopRoom')Game.scene.leave();const F=Game.scenes.FarmTown;F.p.x=Farm.POINT[id].x;F.update(0);const n=F.near&&F.near.id;F.interact();if(Game.sceneName==='ShopRoom')Game.scene.interact();return {n,panel:UI.panel,html:(document.querySelector('#frame .win')||{}).textContent||''}},id);check('nokta '+id,r.n===id&&r.panel&&!/undefined|NaN|farm\./.test(r.html),r)}
  /* pişirme */
  const cook=await E(()=>{UI.closePanel(true);const K=Farm.Kitchen,P=Farm.Pantry,o={};o.noStove=K.can('fries',1);P.add('potato',12);P.add('oil',4);o.buy=K.buy('stove').ok;o.again=K.buy('stove').ok;S.energy=50;const c=S.cash;
   const a=K.cook('fries',3);o.gain=a.gain;o.e=S.energy;K.cook('fries',1);o.third=K.cook('fries',1);o.left=K.left();o.pot=P.have('potato');o.oil=P.have('oil');
   Farm.st().meals=0;S.energy=195;o.high=K.cook('fries',1).ok;o.pot2=P.have('potato');o.all=C=FARM_CFG.recipes.length;
   o.max=Math.max(...FARM_CFG.recipes.map(r=>r.e));o.min=Math.min(...FARM_CFG.recipes.map(r=>r.e));o.dist=new Set(FARM_CFG.recipes.map(r=>r.e)).size;return o});
  check('ocaksız pişmez',!cook.noStove.ok);check('ocak bir kez alınır',cook.buy&&!cook.again);check('günde 2 yemek',cook.left===0&&!cook.third.ok&&cook.pot===6&&cook.oil===2,cook);check('enerji eklenir',cook.e===50+cook.gain&&cook.gain>=13,cook);check('200 üstünde pişmez, malzeme durur',!cook.high&&cook.pot2===6);check('27 tarif, farklı enerjiler',cook.all===27&&cook.dist>=20&&cook.max<=45,cook);
  /* pişirme penceresi gerçek dokunuşla */
  await E(()=>{S.energy=50;Farm.st().meals=0;go('Home',{})});await scene('Home');await E(()=>{UI.openPanel('FarmKitchen');UI.A.farmCook({id:'fries'})});
  await p.waitForSelector('[data-fmtap]');check('iptal: malzeme durur',await E(()=>{UI.closeModal();return Farm.Pantry.have('potato')===6&&Farm.Kitchen.left()===2}));
  await p.waitForTimeout(100);await E(()=>UI.A.farmCook({id:'fries'}));for(let i=0;i<3;i++){await p.locator('[data-fmtap]').tap();await p.waitForTimeout(120)}
  check('dokunarak pişirme',await E(()=>Farm.Kitchen.left()===1&&S.energy>50&&Farm.Pantry.have('potato')===3));await E(()=>{UI.closeModal();UI.closePanel(true)});
  check('her tarif pişebilir',await E(()=>{const K=Farm.Kitchen,f=Farm.st(),bad=[];K.buy('oven');K.buy('fridge');f.books={village:1,lake:1,sweet:1};for(const r of FARM_CFG.recipes){f.meals=0;f.pantry={};S.energy=20;S.bag.length=0;for(const [k,n] of Object.entries(r.need)){if(k==='@fish')Inv.place(Inv.manualOrder(),'lake_perch')&&n>1&&Inv.place(Inv.manualOrder(),'lake_perch');else if(FISH[k])for(let i=0;i<n;i++)Inv.place(Inv.manualOrder(),k);else Farm.Pantry.add(k,n)}const x=K.cook(r.id,2);if(!x.ok)bad.push(r.id+':'+x.msg)}return bad.length?bad:true})===true);
  /* kafe */
  check('kafe günde 2',await E(()=>{S.energy=50;const a=Farm.Cafe.buy('tea').ok,b=Farm.Cafe.buy('coffee').ok,c=Farm.Cafe.buy('tea').ok;return a&&b&&!c&&S.energy===61}));
  /* al-sat kârsız, kiler sınırı */
  check('al-sat para kazandırmaz',await E(()=>Farm.ING.every(i=>Farm.Pantry.sellPrice(i)<=Math.round(FARM_CFG.ingredients[i].price*FARM_CFG.dealRate))));
  check('kiler sınırı',await E(()=>{Farm.st().pantry={};Farm.Pantry.buy('onion',10);for(let i=0;i<30;i++)Farm.Pantry.buy('onion',10);return Farm.Pantry.total()===Farm.Pantry.cap()&&!Farm.Pantry.buy('onion',1).ok}));
  /* bahçe */
  check('bahçe: ek, sula, bekle, topla',await E(now=>{Farm.st().pantry={};const g=Farm.Garden;if(!g.plant(0,'pumpkin').ok)return 1;if(g.harvest(0).ok)return 2;g.water(0);if(g.water(0).ok)return 3;const L=g.left(g.plot(0));if(Math.abs(L-6*RT.HOUR)>1)return L;RT._now=now+L+1;const r=g.harvest(0);RT._now=now;return r.ok&&Farm.Pantry.have('pumpkin')===r.n&&!g.plot(0)},NOW)===true);
  check('saat geri alınırsa süre uzamaz',await E(now=>{const g=Farm.Garden;g.plant(0,'carrot');RT._now=now-864e5;const ok=g.left(g.plot(0))<=RT.HOUR*2;RT._now=now;return ok},NOW));
  /* sipariş */
  check('köy siparişi bir kez',await E(()=>{const o=Farm.Order.today();for(const k in o.need)Farm.Pantry.add(k,o.need[k]);const c=S.cash,a=Farm.Order.deliver();return a.ok&&S.cash===c+o.cash&&!Farm.Order.deliver().ok}));
  /* eşyalar: ilk kasaba satmaz */
  check('ürünler ilk kasabadan farklı',await E(()=>Object.values(Farm.Wares.ALL).every(w=>{const x=w.kind==='decor'?DECOR_BY[w.id]:(w.kind==='hat'?HATS:OUTFITS).find(q=>q.id===w.id);return x&&x.price==null})));
  check('tüm eşyalar alınır',await E(()=>{Farm.st().tickets=2000;const b=Object.values(Farm.Wares.ALL).filter(w=>!Farm.Wares.buy(w.id).ok||!Farm.Wares.owned(w.id)||Farm.Wares.buy(w.id).ok).map(w=>w.id);return b.length?b:true})===true);
  /* mini oyunlar */
  for(const id of ['apple','milk','eggs','mole','tractor','tins']){await E(id=>go('FarmGame',{id}),id);await scene('FarmGame');
   const r=await E(id=>{const G=Game.scenes.FarmGame,s=G.s;s.ready=0;let n=0;const r0=Farm.Games.left(id);while(!s.done&&n<9000){n++;if(n%7===0)G.tap(120+(n*37)%420,130+(n*13)%160);if(n%50===0&&G.G.dir){G.input(n%100?1:-1);if(!G.G.vert)G.input(0)}G.update(1/60)}const sc=s.score,t=FARM_CFG.games.list[id].tiers,f=Farm.st(),k=f.tickets;const a=[];const left=Farm.Games.left(id);for(let i=0;i<5;i++)a.push(Farm.Games.finish(id,t[2]).paid);return {done:s.done,n,sc,modal:!!UI.modal,left,r0,paid:a.filter(Boolean).length,best:Farm.Games.best(id)>=t[2],zero:Farm.Games.finish(id,0).paid}},id);
   check('mini oyun '+id,r.done&&r.modal&&r.paid===r.left&&r.best&&!r.zero&&(r.sc>0||r.left===3),r);
   if(id==='apple'){await p.locator('.modal [data-a="farmStart"], #frame [data-a="farmStart"]').first().tap();await p.waitForFunction(()=>Game.sceneName==='FarmGame'&&!Game.scene.s.done);check('tekrar oyna',true)}}
  await E(()=>UI.closeModal());await scene('FarmTown');check('pencere kapanınca kasabaya döner',await E(()=>Game.scene.p.x===Farm.POINT.fair.x));
  /* göl: gerçek av akışı */
  await E(()=>go('FarmLake',{spot:1}));await scene('FarmLake');
  const lake=await E(()=>{const F=Fishing,o={fish:{},spots:Object.keys(S.stats.spotsVisited).length,ency:Object.keys(S.ency).length};S.bag.length=0;S.energy=200;
   o.w=Farm.Lake.SPOT_IDS.map(s=>Object.keys(SPOTS[s].weights));o.six=Farm.Lake.FISH.length;return o});
  check('6 yeni balık, noktalarda çıkar',lake.six===6&&new Set(lake.w.flat()).size===6&&lake.w.flat().every(f=>f.startsWith('lake_')),lake.w);
  let caught=0,last='';
  for(let i=0;i<40&&caught<4;i++){last=await E(i=>{const F=Fishing,run=(f,max)=>{let n=0;while(f()&&n<max){F.update(1/60);n++}};S.energy=100;UI.closeModal();if(F.phase==='CATCH_RESULT')F.resultClosed();run(()=>F.phase!=='READY',600);if(F.phase!=='READY')return 'faz '+F.phase;
   Game.scene.idx=i%3;F.press();run(()=>F.t<.5,200);F.release();run(()=>!['BITE_WINDOW','QUICK_PULL','REELING','READY','OUTCOME'].includes(F.phase),6000);if(F.phase==='BITE_WINDOW')F.press();run(()=>F.phase==='QUICK_PULL'&&(F.press(),true),900);const f=S.pendingCast&&S.pendingCast.fish;if(F.phase==='REELING')F.success();return ['CATCH_RESULT'].includes(F.phase)?f:F.phase},i);if(last&&last.startsWith('lake_'))caught++}
  const after=await E(()=>({found:Farm.Lake.found(),n:Object.values(Farm.st().album).reduce((a,b)=>a+b.n,0),stock:Farm.Lake.stock().length,spots:Object.keys(S.stats.spotsVisited),ency:Object.keys(S.ency).filter(k=>k.startsWith('lake_'))}));
  check('göl avı deftere yazılır, ansiklopediye karışmaz',caught>=1&&after.found>=1&&after.stock>=1&&!after.ency.length&&!after.spots.some(s=>s.startsWith('lake_')),{caught,last,after});
  check('göl balıkları satılır',await E(()=>{const c=S.cash,r=Farm.Lake.sellAll();return r.ok&&S.cash===c+r.income&&!Farm.Lake.stock().length}));
  await E(()=>{UI.closeModal();if(Fishing.phase==='CATCH_RESULT')Fishing.resultClosed();UI.A.backTown()});await scene('FarmTown');check('gölden kasabaya',await E(()=>Farm.POINT.lake.x===Game.scene.p.x));
  await E(()=>Farm.leave());await scene('Town');check('ilk kasabaya, durağa dönüş',await E(()=>Math.abs(Game.scene.p.x-FARM_CFG.roadX)<30));
  /* yeni gün */
  check('yeni gün haklar yenilenir',await E(()=>{const f=Farm.st();f.meals=2;f.cafeN=2;S.day++;return Farm.Kitchen.left()===2&&Farm.Cafe.left()===2&&Farm.Games.left('apple')===3&&!Farm.Order.today().done}));
  /* kayıt */
  check('kayıt gidiş-dönüş ve eski kayıt',await E(()=>{const raw=JSON.parse(JSON.stringify(S)),v=Save.validate(raw);const old=JSON.parse(JSON.stringify(S));delete old.farm;const ownedNow=old;const e2=Save.validate(Save.migrate(old));const bak=S;S=old;const f=Farm.st(),ok=f.tickets===0&&f.plotN===4&&Farm.Kitchen.left()===2;S=bak;const er=x=>Array.isArray(x)?x.length:x&&x.errors?x.errors.length:x===true||x==null?0:x.ok===false?1:0;return !er(v)&&!er(e2)&&ok}));
  check('Yılbaşı kasabası duruyor',await E(()=>!!Game.scenes.WinterTown&&!!Game.scenes.WinterBay));
  await p.close();
 };
 const langs=async lang=>{
  const p=await open();const r=await p.evaluate(async lang=>{const o=[];I18N.setLang(lang);UI.toastNow=()=>{};const wait=n=>new Promise(r=>setTimeout(r,n));await new Promise(r=>{go('FarmTown',{});setTimeout(r,700)});
   const f=Farm.st();f.tickets=9999;f.books={village:1};f.kitchen={stove:1,oven:1};for(const i of Farm.ING)f.pantry[i]=2;f.plots=[{c:'pumpkin',at:RT.now(),w:0},{c:'carrot',at:RT.now()-9e8,w:0},null,null];f.album={lake_wels:{n:12,cm:211.4,kg:60},lake_perch:{n:1,cm:22,kg:1}};
   const scan=w=>{const win=document.querySelector('#frame .win'),t=win?win.textContent:'';if(/undefined|NaN|farm\.[a-z]|\{\d\}/.test(t))o.push(w+' metin '+(t.match(/.{0,20}(undefined|NaN|farm\.[a-z]+|\{\d\}).{0,20}/)||[])[0]);if(!win)return o.push(w+' açılmadı');
     const W=win.getBoundingClientRect();win.querySelectorAll('.btn,b,small,h4,p').forEach(e=>{const b=e.getBoundingClientRect();if(!b.width)return;if(b.right>W.right+1||b.left<W.left-1)o.push(w+' taşma: '+e.textContent.slice(0,30))});
     win.querySelectorAll('.opt').forEach(e=>{const b=e.getBoundingClientRect();e.querySelectorAll('.btn,b,small').forEach(q=>{const c=q.getBoundingClientRect();if(c.right>b.right+2||c.left<b.left-2)o.push(w+' kart taşması: '+q.textContent.slice(0,30))})})};
   const L=[['FarmGuide',{hello:true}],['FarmShop',{id:'greengrocer'}],['FarmShop',{id:'dairy'}],['FarmShop',{id:'mill'}],['FarmCafe'],['FarmHome'],['FarmWear'],['FarmFlowers'],['FarmBooks'],['FarmBoard'],['FarmFair'],['FarmGarden'],['FarmLakeP'],['FarmKitchen'],['FarmNews'],...FarmGames.ids.map(id=>['FarmPlay',{id}])];
   for(const [P,a] of L){UI.closePanel(true);UI.openPanel(P,a);await wait(30);scan(P+(a&&a.id||''));for(const t of [...document.querySelectorAll('#frame .win .tabs button')].slice(1)){t.click();await wait(20);scan(P+' 2');document.querySelector('#frame .win .tabs button').click()}}
   UI.closePanel(true);
   /* alt çubuk: her noktada düğmeler çakışmaz */
   for(const q of FARM_CFG.points){Game.scene.p.x=q.x;Game.scene.near=null;Game.scene.update(0);const g=s=>document.querySelector('#bottom '+s).getBoundingClientRect(),a=g('.bl'),b=document.querySelector('#bottom .bc .btn'),c=g('.br');if(!b){o.push('düğme yok '+q.id);continue}const r=b.getBoundingClientRect();if(r.left<a.right-1||r.right>c.left+1)o.push('çubuk çakışması '+q.id)}
   const miss=[...(I18N.missing?(I18N.missing.keys?I18N.missing.keys():[]):[])].filter(k=>k.includes('farm.'));return o.concat(miss.map(m=>'eksik '+m))},lang);
  if(OUT){for(const [i,P] of ['FarmKitchen','FarmGarden','FarmHome'].entries()){await p.evaluate(P=>{UI.closePanel(true);UI.openPanel(P)},P);await p.waitForTimeout(200);await p.screenshot({path:path.join(OUT,`farm_${lang}_${i}.png`)})}}
  check(lang+': bütün pencereler (metin, taşma)',!r.length,[...new Set(r)].slice(0,12));await p.close();
 };
 let rc=0;
 try{
  if(only!=='langs')await flow();
  if(only!=='flow'){const l=['tr','en','es','de','fr','pt-BR'];for(let i=0;i<6;i+=3)await Promise.all(l.slice(i,i+3).map(langs))}
  assert.deepEqual(errors,[]);console.log('PASS sayfa hatası yok');
 }catch(e){rc=1;console.error('FAIL',e.message.slice(0,1500));if(errors.length)console.error(errors.slice(0,3).join('\n'))}
 await browser.close();server.close();process.exit(rc);
})();
