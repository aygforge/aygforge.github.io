const {chromium}=require('playwright');
const ROOT='/home/user/aygforge.github.io/cozfis/CozFis', path=require('path'), fs=require('fs');
const LANG=process.argv[2]||'en', OUT=path.join(__dirname,'raw_'+LANG); const ONLY=process.argv[3]?process.argv[3].split(','):null;
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const server=require(ROOT+'/tools/serve-lib.js').start(ROOT+'/dist/web',0); const port=await server.ready;
 const b=await chromium.launch(); const errs=[];
 const ctx=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1.5,locale:LANG==='tr'?'tr-TR':'en-US'});
 const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
 await p.clock.install({time:new Date('2026-12-20T13:00:00+03:00')});
 await p.goto(`http://localhost:${port}/index.html`); await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.scene);
 await p.clock.runFor(500);
 await p.addStyleTag({content:`.wf27pace{display:none!important}.hint,#objective,#toasts,.toast,#v5hint{visibility:hidden!important}.shake,.pulse{animation:none!important}`});
 await p.evaluate(()=>{
  UI.toastNow=()=>{}; UI.toast=()=>{};
  beginNewGame({ name: 'Deniz', body: 1, skin: 2, hair: 3, hairColor: 2, outfit: 'tisort', hat: 'klasik' }); V5.Tut.skip();
  WinterFest.st().startedSeen=1; S.tutorial.v5.skipped=true;
  S.gear.owned.rod=['old_bamboo','light','fiberglass','carbon']; S.gear.rod='carbon';
  S.cash=12480; S.day=96; S.energy=100;
  const W=WinterFest, s=W.st(); W.Pace.off=true; s.snowflakes=640; s.snowflakesEarned=900; s.tree.points=68; s.tourney.points=1450; s.gifts.caught=40; s.gifts.delivered=34; s.gifts.held=6;
  window.__sun=()=>{ for(const r of REGIONS) S.world.weather[r.id]='sunny'; };
  window.__bot={on:false,force:null,cast(f){this.on=true;this.done=false;this.force=f||null;},step(){
   if(!this.on) return; const F=Fishing; if(!F.ctx) return;
   switch(F.phase){
    case 'READY': if(!this.done&&!UI.modal) F.press(); break;
    case 'CHARGING': if(F.t>0.75) F.release(); break;
    case 'WAITING': { const pc=S.pendingCast; if(pc&&!pc.__b){ pc.__b=1; if(this.force){pc.wf27=1;pc.bite=true;pc.fish=this.force;pc.size=Selector.rollSize(this.force);} pc.wait=Math.min(pc.wait,F.t+1.0);} break; }
    case 'BITE_WINDOW': if(F.t>0.18 && S.pendingCast && S.pendingCast.fish) F.press(); break;
    case 'QUICK_PULL': F.holding=true; if(Math.random()<.3) F.press(); break;
    case 'REELING': F.holding = F.tension < 50 ? true : F.tension > 62 ? false : F.holding; F.setTilt(F.dir? -F.dir:0); break;
    case 'CATCH_RESULT': case 'STORAGE_DECISION': this.done=true; break;
   }}};
 });
 const ev=(f,a)=>p.evaluate(f,a); const want=n=>!ONLY||ONLY.includes(n);
 const tick=async ms=>{ for(let t=0;t<ms;t+=33){ await ev(()=>window.__bot.step()); await p.clock.runFor(33);} };
 const clean=async()=>{ await ev(()=>{ window.__bot.on=false; for(let k=0;k<6&&UI.modal;k++){ if(UI.A.catchClose) try{UI.A.catchClose.call(UI)}catch(e){} UI.closeModal(); } UI.closePanel&&UI.closePanel(); }); };
 const shot=async n=>{ await ev(()=>{window.__sun(); try{UI.hud()}catch(e){}}); await p.clock.runFor(120); await p.screenshot({path:path.join(OUT,n+'.png')}); console.log(n, await ev(()=>[Game.sceneName,Fishing.phase,UI.panel])); };
 if(want('1')){ await ev(x=>{window.__sun(); go('Town',{}); Game.scene.p.x=x;}, +(process.env.SHIPX||2650)); await p.clock.runFor(1500); await shot('1_party_ship'); }
 if(want('2')){ await clean(); await ev(()=>{window.__sun(); go('WinterTown',{}); Game.scene.p.x=600;}); await p.clock.runFor(1500); await shot('2_winter_town'); }
 if(want('3')){ await clean(); await ev(()=>{go('WinterTown',{}); Game.scene.p.x=960;}); await p.clock.runFor(1500); await shot('3_tournament_gifts'); }
 if(want('4')){ await clean(); await ev(()=>{window.__sun(); go('WinterBay',{});}); await p.clock.runFor(1200);
   await ev(()=>window.__bot.cast('winter_aurora_fish'));
   for(let i=0;i<600;i++){ await tick(33); const ph=await ev(()=>Fishing.phase); if(ph==='CATCH_RESULT'||ph==='STORAGE_DECISION') break; }
   await p.clock.runFor(700); await shot('4_event_fish'); await clean(); }
 if(want('5')){ await clean(); await ev(()=>{go('WinterTown',{}); Game.scene.p.x=420;}); await p.clock.runFor(800); await ev(()=>UI.openPanel('WF27Shop')); await p.clock.runFor(500); await shot('5_holiday_shop'); }
 console.log('errors',errs); await b.close(); process.exit(0);
})();
