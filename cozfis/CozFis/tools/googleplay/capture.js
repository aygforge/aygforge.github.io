/* App Store görselleri için gerçek oyun ekranları: her cihazın oyun alanı boyutunda, esnetmeden */
const {chromium}=require('playwright');
const ROOT='/home/user/aygforge.github.io/cozfis/CozFis', fs=require('fs'), path=require('path');
const L=require('./layout.json'); const LANG=process.argv[2]||'tr'; const ONLY=process.argv[3]; const SHOTS=process.argv[4]?process.argv[4].split(','):null;
const TAG={tr:'tr-TR',en:'en-US',es:'es-ES',de:'de-DE',fr:'fr-FR','pt-BR':'pt-BR'}[LANG];
const OUT=path.join(process.env.RAW||path.join(__dirname,'raw'),LANG);
function region(d){ if(d.mode==='feature') return {w:d.W,h:d.H}; const U=d.dsf===1.5?6:2*d.dsf; const even=x=>x-(x%U);
  if(d.mode==='side') return {w:even(d.W-d.panel-d.m), h:even(d.H-2*d.m)};
  return {w:even(d.W-2*d.m), h:even(d.H-d.band-d.m)}; }
(async()=>{
 const server=require(ROOT+'/tools/serve-lib.js').start(ROOT+'/dist/web',0); const port=await server.ready;
 const b=await chromium.launch(); const errs=[];
 for(const [dev,d] of Object.entries(L)){ if(ONLY&&ONLY!=='all'&&ONLY!==dev) continue;
  const R=region(d); fs.mkdirSync(path.join(OUT,dev),{recursive:true});
  const ctx=await b.newContext({viewport:{width:R.w/d.dsf,height:R.h/d.dsf},deviceScaleFactor:d.dsf,locale:TAG});
  const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(dev+': '+e.message));
  await p.clock.install({time:new Date('2026-12-20T13:00:00+03:00')});
  await p.goto(`http://localhost:${port}/index.html`); await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.scene);
  await p.clock.runFor(500);
  await p.addStyleTag({content:`.wf27pace{display:none!important}.hint,#objective,#toasts,.toast,#v5hint{visibility:hidden!important}.shake,.pulse{animation:none!important}`});
  await p.evaluate(()=>{
   UI.toastNow=()=>{}; UI.toast=()=>{};
   beginNewGame({ name: 'Deniz', body: 1, skin: 2, hair: 3, hairColor: 2, outfit: 'tisort', hat: 'klasik' }); V5.Tut.skip();
   WinterFest.st().startedSeen=1; S.tutorial.v5.skipped=true;
   S.cash=1e7; window.__buy=['coastal_skiff','motorboat','cabin','offshore'].map(x=>JSON.stringify(Boats.buy(x))); for (const bb of S.boats.owned) for (const u of BOAT_INFO[bb].ups) S.boats.byId[bb].ups[u.key]=true; Boats.updateUnlocked();
   S.boats.active=S.boats.owned[S.boats.owned.length-1];
   for (const r of ['sakin_liman','yesil_koy','kayalik_adalar','serin_akintilar','sisli_kuzey']) REGION[r].fish_ids.forEach((f,i)=>{ if(r!=='sisli_kuzey'||i<5) S.ency[f]={caught:3+i,maxLen:30+i*4,maxKg:0.8+i*.3,firstDay:1}; });
   S.gear.owned.rod=['old_bamboo','light','fiberglass','carbon']; S.gear.rod='carbon'; S.gear.owned.line=['thin','durable','braided']; S.gear.line='braided'; S.gear.owned.reel=['basic','light','balanced']; S.gear.reel='balanced'; S.gear.owned.hook=['standard','sharp']; S.gear.hook='sharp';
   window.__sun=()=>{ for(const r of REGIONS) S.world.weather[r.id]='sunny'; };
   S.cash=12480; S.day=12; S.energy=100; S.baitStock.worm=60; S.baitStock.shrimp=24; S.baitStock.lure=12;
   try{ for(const id of DECOR.slice(0,6).map(x=>x.id)) if(!S.home.owned.includes(id)) S.home.owned.push(id); }catch(e){}
   window.__bot={on:false,force:null,cast(f){this.on=true;this.done=false;this.force=f||null;},step(){
     if(!this.on) return; const F=Fishing; if(!F.ctx) return;
     switch(F.phase){
      case 'READY': if(!this.done&&!UI.modal) F.press(); break;
      case 'CHARGING': if(F.t>0.75) F.release(); break;
      case 'WAITING': { const pc=S.pendingCast; if(pc&&!pc.__b){ pc.__b=1; if(this.force){pc.bite=true;pc.fish=this.force;pc.size=Selector.rollSize(this.force);} pc.wait=Math.min(pc.wait,F.t+(pc.bite&&pc.fish?1.2:0.4));} break; }
      case 'BITE_WINDOW': if(F.t>0.18 && S.pendingCast && S.pendingCast.fish) F.press(); break;
      case 'QUICK_PULL': F.holding=true; if(Math.random()<.3) F.press(); break;
      case 'REELING': F.holding = F.tension < 50 ? true : F.tension > 62 ? false : F.holding; F.setTilt(F.dir? -F.dir:0); break;
      case 'CATCH_RESULT': case 'STORAGE_DECISION': this.done=true; break;
     }}};
  });
  console.log(await p.evaluate(()=>[window.__buy,S.boats.owned,S.boats.active]));
  const ev=(f,a)=>p.evaluate(f,a); const tick=async(ms)=>{ for(let t=0;t<ms;t+=33){ await ev(()=>window.__bot.step()); await p.clock.runFor(33);} };
  const clean=async()=>{ await ev(()=>{ window.__bot.on=false; for(let k=0;k<6&&UI.modal;k++){ if(UI.A.catchClose) try{UI.A.catchClose.call(UI)}catch(e){} UI.closeModal(); } if(Fishing.resultClosed) try{Fishing.resultClosed()}catch(e){} UI.closePanel&&UI.closePanel(); }); };
  const shot=async(name,full)=>{ await ev(()=>{ if(window.__wx){ for(const r of REGIONS) S.world.weather[r.id]=window.__wx; } else window.__sun(); try{UI.hud()}catch(e){} }); await p.clock.runFor(120); await p.screenshot({path:path.join(OUT,dev,name+'.png')}); console.log(dev,name,await ev(()=>[Game.sceneName,Fishing.phase,UI.panel&&UI.panel.name||UI.panel])); };
  const want=n=>!SHOTS||SHOTS.includes(n);
  const sail=async rid=>{ await clean(); await ev(()=>go('SeaMap',{})); await p.clock.runFor(600); await ev(r=>{Game.scene.sel=r; window.__sun(); Game.scene.depart();},rid); await p.clock.runFor(4200); await clean(); await p.clock.runFor(300); };
  if(d.mode==='feature'){ await ev(()=>{S.day=40; S.daypart='evening'; S.spotId='liman_iskele'; window.__sun(); go('PierFishing',{});}); await p.clock.runFor(1500);
    await ev(()=>{ for(const el of document.querySelectorAll('#frame > :not(canvas)')) el.style.visibility='hidden'; });
    await p.screenshot({path:path.join(OUT,dev,'feature.png')}); console.log(dev,'feature'); await ctx.close(); continue; }
  // 01 balık tutma: iskelede sarma anı
  if(want('01')){ await ev(()=>{S.day=12; S.spotId='liman_iskele'; window.__sun(); go('PierFishing',{});}); await p.clock.runFor(900);
   await ev(()=>window.__bot.cast('levrek')); for(let i=0;i<400;i++){ await tick(33); const ph=await ev(()=>[Fishing.phase,Fishing.t]); if(ph[0]==='REELING'&&ph[1]>1.1) break; }
   await shot('01_fishing'); await tick(4000); await clean(); }
  // 02 kasaba ve liman
  if(want('02p')){ for(const x of (process.env.XS||'2100,2250,2400').split(',').map(Number)){ await clean(); await ev(xx=>{S.day=40; window.__sun(); go('Town',{}); Game.scene.p.x=xx;},x); await p.clock.runFor(1200); await shot('02p_'+x);} }
  if(want('02')){ await clean(); await ev(()=>{S.day=40; go('Town',{}); window.__sun(); Game.scene.p.x=(innerWidth/innerHeight<1.65?2100:2250);}); await p.clock.runFor(1500); await shot('02_town'); }
  // 03 balık çeşitleri: tropik adada renkli balık kartı
  if(want('03')){ await ev(()=>{S.day=40;}); await sail('gunes_adalari'); await ev(()=>window.__bot.cast('papagan_baligi'));
   for(let i=0;i<500;i++){ await tick(33); const ph=await ev(()=>Fishing.phase); if(ph==='CATCH_RESULT'||ph==='STORAGE_DECISION') break; }
   await p.clock.runFor(700); await shot('03_fish'); await clean(); }
  // 04 tekne ve keşif
  if(want('04')){ await ev(()=>{S.day=44;}); await sail('derin_mavi'); await p.clock.runFor(1200); await shot('04_explore'); await clean(); }
  // 05 koleksiyon
  if(want('05')){ await clean(); await ev(()=>{go('Home',{});}); await p.clock.runFor(900); await clean(); await p.clock.runFor(300); await clean(); await ev(()=>UI.openPanel('Encyclopedia')); await p.clock.runFor(500); await shot('05_collection'); await clean(); }
  // 06 ekipman
  if(want('06')){ await ev(()=>{go('Town',{}); Game.scene.p.x=700;}); await p.clock.runFor(600); await ev(()=>UI.openPanel('TackleShop')); await p.clock.runFor(500); await shot('06_gear'); await clean(); }
  // 07 mevsimler (konum etiketi gizli): aynı limanın dört mevsimi, döşeme boyutunda
  if(want('07')){ const gap=32, tw=(R.w-gap)/2, th=(R.h-gap)/2; const U2=d.dsf===1.5?3:d.dsf; const ev2=x=>x-(x%U2);
   await p.setViewportSize({width:ev2(tw)/d.dsf,height:ev2(th)/d.dsf});
   for(const [i,day,dp,wx] of [[0,8,'morning','sunny'],[1,36,'day','sunny'],[2,64,'evening','sunny'],[3,92,'day',process.env.WWX||'rain']]){ await clean(); await ev(([dd,dpp,w])=>{S.day=dd; S.daypart=dpp; S.spotId='liman_iskele'; window.__sun(); window.__wx=w; for(const r of REGIONS) S.world.weather[r.id]=w; go('PierFishing',{});},[day,dp,wx]); await p.clock.runFor(1500);
     await ev(()=>{ for(const el of document.querySelectorAll('#frame > :not(canvas)')) el.style.visibility='hidden'; });
     await shot('07_season_'+i); await ev(()=>{window.__wx=null; S.daypart='day';});
     await ev(()=>{ for(const el of document.querySelectorAll('#frame > :not(canvas)')) el.style.visibility=''; }); }
   await p.setViewportSize({width:R.w/d.dsf,height:R.h/d.dsf}); }
  // 08 yılbaşı etkinliği
  if(want('08')){ await clean(); await ev(()=>{S.day=96; go('WinterTown',{}); Game.scene.p.x=560;}); await p.clock.runFor(1500); await shot('08_event'); }
  await ctx.close();
 }
 console.log('errors',errs); await b.close(); process.exit(0);
})();
