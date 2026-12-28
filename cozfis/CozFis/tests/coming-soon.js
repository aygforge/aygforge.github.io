'use strict';
/* Yayın anahtarı: Başak Kasabası ve Pusula Adaları kapalıyken hiçbir yoldan girilmez; ana kasaba ve Yılbaşı kasabası çalışır; açılınca eski hâline döner. */
const assert=require('node:assert/strict'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),NOW=new Date('2026-12-28T12:00:00+03:00').getTime();
(async()=>{
 const server=require('../tools/serve-lib.js').start(path.join(root,'dist/web'),0),port=await server.ready,browser=await chromium.launch(),errors=[];
 const check=(name,ok,x)=>{assert.ok(ok,name+(x!==undefined?' '+JSON.stringify(x):''));console.log('PASS',name)};
 const p=await browser.newPage({viewport:{width:800,height:360},hasTouch:true});p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.stack));
 const E=(f,a)=>p.evaluate(f,a),boot=async()=>{await p.goto('http://localhost:'+port+'/index.html');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.sceneName==='MainMenu');await E(now=>{RT._now=now;I18N.setLang('tr')},NOW)};
 const MSG='Çok yakında bir sonraki güncellemede';
 /* mesaj görünene kadar bekler; art arda dokunuş sınırı (1,5 sn) için temizler */
 const says=async(name,act)=>{await p.waitForTimeout(1550);await p.waitForFunction(m=>!document.body.innerText.includes(m),MSG,{timeout:9000});await act();await p.waitForFunction(m=>document.body.innerText.includes(m),MSG);check(name,true)};
 await boot();
 await E(()=>{beginNewGame({name:'Soon QA',body:'m',skin:1,hair:'short',hairColor:1,outfit:OUTFITS.find(o=>o.start).id,hat:HATS.find(o=>o.start).id});S.tutorial.done=true;S.tutorial.skipped=true;S.day=4;S.cash=60000;RT.st().intro=true;UI.closeModal();UI.closePanel(true);go('Town',{at:'farmroad'})});
 check('iki bölge de kapalı gelir',await E(()=>ComingSoon.farm&&ComingSoon.isles));
 const pale=s=>E(s=>{const e=document.querySelector(s);return !!e&&getComputedStyle(e).backgroundColor==='rgb(211, 204, 189)'},s);
 await p.waitForSelector('#bottom .bc [data-a=interact]');
 check('Başak düğmesi soluk',await pale('#bottom .bc [data-a=interact]'));check('Pusula düğmesi soluk',await pale('#bottom .cpHub'));
 await says('Başak düğmesi: çok yakında',()=>p.locator('#bottom .bc [data-a=interact]').tap());
 await says('Pusula düğmesi: çok yakında',()=>p.locator('#bottom .cpHub').tap());
 check('kasabada kalır',await E(()=>Game.sceneName==='Town'&&!UI.panel));
 await E(()=>UI.openPanel('TownMap'));check('haritada iki düğme soluk',await pale('.tmpin[data-id=farmroad]')&&await pale('.tmap [data-i=atlas]'));
 await says('haritadaki Başak: çok yakında',()=>p.locator('.tmpin[data-id=farmroad]').tap());await says('haritadaki Pusula: çok yakında',()=>p.locator('.tmap [data-i=atlas]').tap());
 await p.locator('.tmap [data-i=harbour]').tap();check('liman rehberi açık',await E(()=>UI.panel==='Compass'&&UI.args.page==='harbour'));await E(()=>UI.closePanel(true));
 check('hiçbir kapalı sahneye girilmez',await E(()=>{const q=TOWN_DOORS[1];for(const [n,a] of [['FarmTown',{}],['FarmLake',{spot:1}],['FarmLake',{cp:0,spot:0}],['FarmGame',{id:'apple'}],['Isles',{i:0}],['Isles',{i:6}],['Sailing',{i:0}],['ReefGallery',{i:0}],['ShopRoom',{q,from:'FarmTown'}],['ShopRoom',{q,from:'Isles',i:0}]]){go(n,a);if(Game.sceneName!=='Town')return false}return true}));
 check('hiçbir kapalı pencere açılmaz',await E(()=>{for(const n of ComingSoon.FARM_PANELS.concat('FarmKitchen')){UI.openPanel(n,{id:'cafe'});if(UI.panel)return n}for(const g of ComingSoon.ISLE_PAGES){UI.openPanel('Compass',{page:g,i:0});if(UI.panel)return g}for(const [c,i] of [['isle',1],['district',5],['sail',0],['reef',0],['page','log']]){UI.A.cp({c,i});if(UI.panel||Game.sceneName!=='Town')return c}return !Farm.news()&&!Farm.st().news||'news'})===true);
 /* görünür bütün düğmeler: hiçbir pencerede açık kalan ada / çiftlik yolu yok */
 const leak=await E(()=>{const bad=[];for(const n of ['TackleShop','FishMarket','Bakery','Teahouse','TownMap','Wardrobe','Decor','Boatyard','HomeGoods','Encyclopedia','Boutique','Inventory']){UI.openPanel(n);if(UI.panel!==n)bad.push(n+' açılmadı');for(const b of document.querySelectorAll('#frame .win [data-a=cp]'))if(b.offsetParent&&(['district','reef','isle','sail','atlas'].includes(b.dataset.c)||b.dataset.i==='log'))bad.push(n+':'+b.dataset.c)}for(const g of ['rooms','dock','style','stamps','pals','harbour']){UI.A.cp({c:'page',i:g});if(UI.args.page!==g)bad.push(g);for(const b of document.querySelectorAll('#frame .win [data-a=cp]'))if(b.offsetParent&&(['district','reef','isle','sail','atlas'].includes(b.dataset.c)||b.dataset.i==='log'))bad.push(g+':'+b.dataset.c)}UI.closePanel(true);return bad});
 check('pencerelerde sızıntı yok',!leak.length,leak);
 check('ada yemleri satışta değil',await E(()=>!ComingSoon.baits().some(b=>b.id==='krill')&&(S.baitStock.krill=2,ComingSoon.baits().some(b=>b.id==='krill'))&&!(S.baitStock.krill=0)));
 /* ana kasaba ve ev */
 check('yedi dükkânın içi açık',await E(()=>{for(const id of ['shop','market','bakery','boutique','yard','homegoods','teahouse']){go('Town',{});Game.scene.interact(TOWN_DOORS.find(d=>d.id===id));if(Game.sceneName!=='ShopRoom')return id;Game.scene.interact();if(!UI.panel)return id+' pencere';UI.closePanel(true);Game.scene.leave();if(Game.sceneName!=='Town')return id+' çıkış'}return true})===true);
 check('evdeki oda açık',await E(()=>{go('CabinRoom',{r:0});return Game.sceneName==='CabinRoom'}));
 check('mutfak: ocağı olan pişirebilir',await E(()=>{go('Home',{});Farm.Kitchen.buy('stove');UI.openPanel('FarmKitchen');const ok=UI.panel==='FarmKitchen';UI.closePanel(true);return ok}));
 check('Yılbaşı kasabası açık',await E(()=>{go('WinterTown',{});return Game.sceneName==='WinterTown'}));
 check('iskelede avlanılır',await E(()=>{go('PierFishing',{});return Game.sceneName==='PierFishing'}));
 /* içeride kalmış kayıt */
 for(const last of [{i:0,k:1},{i:5,k:0},{i:6,k:2},{tank:2}]){
  await E(l=>{go('Town',{});S.compass.visited[0]=S.compass.visited[5]=S.compass.visited[6]=1;S.compass.last=l;S.compass.shells=37;startFromState()},last);
  check('kayıt '+JSON.stringify(last)+' ana kasabada açılır',await E(()=>Game.sceneName==='Town'&&S.compass.shells===37&&S.compass.visited[0]===1))}
 check('altı dilde mesaj',await E(()=>{const s=new Set();for(const l of ['tr','en','es','de','fr','pt-BR']){I18N.setLang(l);s.add(ComingSoon.text())}I18N.setLang('tr');return s.size===6}));
 /* yayınlanınca */
 await E(()=>{UI.closeModal();UI.closePanel(true);ComingSoon.set('farm',false);ComingSoon.set('isles',false);go('Town',{at:'farmroad'})});
 check('açılınca düğmeler canlı',!await pale('#bottom .bc [data-a=interact]')&&!await pale('#bottom .cpHub'));
 check('açılınca iki bölgeye girilir',await E(()=>{Game.scene.interact(TOWN_DOORS.find(d=>d.id==='farmroad'));const a=Game.sceneName;UI.closePanel(true);go('Isles',{i:0,k:0});return a==='FarmTown'&&Game.sceneName==='Isles'}));
 await p.waitForTimeout(400);check('açılınca kayıt adadan sürer',await E(()=>{startFromState();return Game.sceneName==='Isles'}));
 check('hata yok',!errors.length,errors);await browser.close();server.close&&server.close();server.server&&server.server.close();process.exit(0);
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
