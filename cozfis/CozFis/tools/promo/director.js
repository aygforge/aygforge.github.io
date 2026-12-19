/* CozFis tanıtım videosu — oyunun kendisinden kare kare kayıt (sahte saat, 30 fps) */
const { chromium } = require('/home/user/aygforge.github.io/cozfis/CozFis/node_modules/playwright');
const ROOT='/home/user/aygforge.github.io/cozfis/CozFis', fs=require('fs'), path=require('path');
const OUT=process.argv[2]||path.join(__dirname,'frames'), PREVIEW=process.argv[3]==='preview', LANG=process.argv[4]||'tr';
const FPS=30, STEP=PREVIEW?3:1;
const CAPS=require('./captions.json')[LANG]; const CAP=Object.fromEntries(Object.keys(CAPS).map(k=>[k,k])); const TL=[];
(async()=>{
  fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(OUT,{recursive:true});
  const server=require(ROOT+'/tools/serve-lib.js').start(ROOT+'/dist/web',0); const port=await server.ready;
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:PREVIEW?0.5:1.5,locale:LANG==='tr'?'tr-TR':'en-US'});
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-12-20T13:00:00+03:00')});
  await p.goto(`http://localhost:${port}/index.html`); await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.scene);
  await p.clock.runFor(500);
  await p.addStyleTag({content:`.wf27pace{display:none!important}
    #promoCap{position:fixed;left:50%;top:15%;transform:translateX(-50%);z-index:9999;pointer-events:none;text-align:center;
      font-family:inherit;color:#fff6dd;background:rgba(24,14,34,.84);border:3px solid #f2c14e;border-radius:14px;padding:.38em .9em .42em;
      box-shadow:0 6px 0 rgba(0,0,0,.35);white-space:nowrap;opacity:0}
    #promoCap b{display:block;font-size:34px;letter-spacing:.01em;line-height:1.15;text-shadow:0 3px 0 #000}
    #promoCap small{display:block;font-size:19px;margin-top:.25em;color:#ffd98a;font-weight:600}
    #promoCap.end{top:auto;bottom:9%}
    .hint,#objective,#toasts,.toast,#v5hint{visibility:hidden!important}
    .shake,.pulse{animation:none!important}`});
  await p.evaluate(()=>{
    const d=document.createElement('div'); d.id='promoCap'; document.body.appendChild(d);
    window.__cap=(t,s,a,end)=>{d.innerHTML=t?`<b>${t}</b>${s?`<small>${s}</small>`:''}`:'';d.style.opacity=t?a:0;d.classList.toggle('end',!!end);};
    UI.toastNow=()=>{}; UI.toast=()=>{};
    beginNewGame({ name: 'Deniz', body: 1, skin: 2, hair: 3, hairColor: 2, outfit: 'tisort', hat: 'klasik' }); V5.Tut.skip();
    WinterFest.st().startedSeen=1; S.tutorial.v5.skipped=true;
    // orta seviye bir oyuncu: tekne, açık bölgeler, bilinen balıklar, ev dekoru
    S.cash=1e7; ['coastal_skiff','motorboat'].forEach(b=>Boats.buy(b)); for (const bb of S.boats.owned) for (const u of BOAT_INFO[bb].ups) S.boats.byId[bb].ups[u.key]=true; Boats.updateUnlocked(); S.boats.active=S.boats.owned[S.boats.owned.length-1];
    for (const r of ['sakin_liman','yesil_koy','kayalik_adalar']) REGION[r].fish_ids.forEach(f=>S.ency[f]={caught:3,maxLen:30,maxKg:0.8,firstDay:1});
    S.cash=2480; S.day=12; S.energy=100; S.baitStock.worm=60;
    try{ for(const id of DECOR.slice(0,6).map(x=>x.id)) if(!S.home.owned.includes(id)) S.home.owned.push(id); }catch(e){}
    // balık tutma botu: basılı tut → bırak, ısırınca vur, gerginliği güvenli bantta tut
    window.__bot={on:false,cast(){this.on=true;this.st=0;this.done=false;},step(){
      if(!this.on) return; const F=Fishing; if(!F.ctx) return;
      switch(F.phase){
        case 'READY': if(!this.done&&!UI.modal){ F.press(); } break;
        case 'CHARGING': if(F.t>0.75) F.release(); break;
        case 'WAITING': { const pc=S.pendingCast; if(pc&&!pc.__b){ pc.__b=1; pc.wait=Math.min(pc.wait,F.t+(pc.bite&&pc.fish?2.2:0.6));} break; }
        case 'BITE_WINDOW': if(F.t>0.18 && S.pendingCast && S.pendingCast.fish){ F.press(); } break;
        case 'QUICK_PULL': F.holding=true; if(Math.random()<.3){ F.press(); } break;
        case 'REELING': { F.holding = F.tension < 58 ? true : F.tension > 70 ? false : F.holding; F.setTilt(F.dir? -F.dir:0); break; }
        case 'CATCH_RESULT': case 'STORAGE_DECISION': this.done=true; break;
      }
    }};
  });
  let n=0, seg=0;
  const shot=async()=>{ await p.screenshot({path:path.join(OUT,String(n).padStart(5,'0')+'.jpg'),type:'jpeg',quality:PREVIEW?70:93}); };
  /* bir bölümü kaydet: sec saniye; her karede isteğe bağlı fn(i, t) */
  async function run(sec, cap, fn, opt={}){
    const N=Math.round(sec*FPS); seg++;
    for(let i=0;i<N;i++){
      if(fn) await fn(i,i/FPS);
      if(i%STEP===0){
        await p.evaluate(()=>window.__bot.step());
        TL.push({cap:cap||null, end:!!opt.end, i, N, delay:opt.capDelay||0});
        await shot(); n++;
      } else await p.evaluate(()=>window.__bot.step());
      await p.clock.runFor(1000/FPS);
    }
    console.log('bölüm',seg,'bitti',Math.round(n*STEP/FPS*10)/10,'sn', await p.evaluate(()=>[Game.sceneName,Fishing.phase,UI.panel]));
  }
  const ev=s=>p.evaluate(s);
  // 1) Yılbaşı: kasabada parti gemisinin yanında
  await ev(()=>{go('Town',{}); Game.scene.p.x=2380; });
  await p.clock.runFor(1200);
  await run(3.4, CAP.event, async i=>{ if(i===1) await ev(()=>{Game.scene.move=1}); });
  await ev(()=>{Game.scene.move=0; UI.openPanel('ShipTravel');});
  await run(1.8, CAP.ship);
  await ev(()=>{ if(!WinterFest.nearShip()) Game.scene.p.x=WinterFest.SHIP.x; UI.A.shipBoard(); });
  // 2) Yılbaşı Kasabası
  await p.clock.runFor(600);
  await run(4.2, CAP.wtown, async i=>{ if(i===2) await ev(()=>{Game.scene.move=1}); });
  await ev(()=>{Game.scene.move=0; go('WinterBay',{});});
  await p.clock.runFor(900);
  // 3) Etkinlik koyunda balık
  await ev(()=>window.__bot.cast());
  await run(7.5, CAP.wbay);
  await ev(()=>{window.__bot.on=false; if(UI.modal&&UI.A.catchClose) UI.A.catchClose.call(UI); UI.closeModal&&UI.closeModal(); Fishing.resultClosed&&Fishing.resultClosed();});
  // 4) Ağaç + mağaza
  await ev(()=>{WinterFest.Currency&&WinterFest.Currency.add&&WinterFest.Currency.add(640,'promo'); WinterFest.Pace.off=true;WinterFest.st().tree.points=Math.max(WinterFest.st().tree.points,62);UI.openPanel('WF27Tree');});
  await run(2.2, CAP.tree);
  await ev(()=>UI.openPanel('WF27Shop'));
  await run(2.2, CAP.tree);
  await ev(()=>{UI.closePanel(); go('PierFishing',{});});
  await p.clock.runFor(900);
  // 5) Asıl oyun: iskelede balık
  await ev(()=>window.__bot.cast());
  await run(9.0, CAP.pier);
  await ev(()=>{window.__bot.on=false; if(UI.A.catchClose) UI.A.catchClose.call(UI); Fishing.resultClosed&&Fishing.resultClosed(); go('SeaMap',{});});
  await p.clock.runFor(700);
  // 6) Deniz haritası + yolculuk
  await ev(()=>{Game.scene.sel='yesil_koy'; UI.mapPanel&&UI.mapPanel(Game.scene);});
  await run(1.2, CAP.sea);
  await ev(()=>Game.scene.depart());
  await run(2.4, CAP.sea);
  await ev(()=>{ for(let k=0;k<5&&UI.modal;k++) UI.closeModal(); window.__bot.cast(); });
  await run(5.4, CAP.boat);
  // 7) Kasaba ve dükkânlar
  await ev(()=>{window.__bot.on=false; UI.closePanel(); go('Town',{}); Game.scene.p.x=330;});
  await p.clock.runFor(400);
  await ev(()=>{ for(let k=0;k<5&&UI.modal;k++) UI.closeModal(); UI.closePanel(); });
  await p.clock.runFor(700);
  await run(2.6, CAP.town, async i=>{ if(i===1) await ev(()=>{Game.scene.move=1}); });
  await ev(()=>{Game.scene.move=0; UI.openPanel('FishMarket');});
  await run(2.0, CAP.town);
  // 8) Ev
  await ev(()=>{UI.closePanel(); go('Home',{});});
  await p.clock.runFor(700);
  await run(2.6, CAP.home);
  await ev(()=>UI.openPanel('Encyclopedia'));
  await run(2.4, CAP.ency);
  // 9) Kapanış
  await ev(()=>{UI.closePanel(); go('MainMenu',{}); });
  await p.clock.runFor(600);
  await ev(()=>{ const s=document.getElementById('sceneui'); if(s) s.querySelectorAll('button,.btns,.foot,small,p').forEach(el=>el.style.visibility='hidden'); });
  await run(4.0, CAP.end, null, {end:true, capDelay:0.3});
  fs.writeFileSync(path.join(OUT,'timeline.json'),JSON.stringify({fps:FPS/STEP,frames:TL}));
  console.log('kareler',n,'süre',(n*STEP/FPS).toFixed(1),'sn; hatalar',errs);
  await b.close(); process.exit(0);
})();
