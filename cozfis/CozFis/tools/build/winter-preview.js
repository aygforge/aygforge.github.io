'use strict';
// Yalnızca tarayıcı önizlemesi. dist/web ve Android derlemesinin dışında kalır.
const fs=require('fs'),path=require('path');
const dist=path.resolve(__dirname,'../../dist');
const html=fs.readFileSync(path.join(dist,'CozFis_Standalone.html'),'utf8');
const isolate=`<script>
(() => {
  const m=new Map([['cozyfishing_lang_v1','tr']]);
  Object.defineProperty(window,'localStorage',{value:{
    getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),
    clear:()=>m.clear(),key:i=>Array.from(m.keys())[i]??null,get length(){return m.size;}
  }});
})();
</script>`;
const preview=`
    Save.suspended=true;
    Save.init=async()=>{};
    Save.loadBest=async()=>({state:null});
    await boot();
    const W=WinterFest;
    W.debug.enable();SeasonalEvents.debug.state.allowed=false;
    beginNewGame({name:'Deniz',body:0,skin:1,hair:3,hairColor:2,outfit:'tisort',hat:'klasik'});
    S.tutorial.v5={skipped:true};
    const s=W.st();
    s.snowflakes=2000;s.snowflakesEarned=2000;s.gifts.caught=100;s.gifts.delivered=75;s.gifts.held=25;
    s.tourney.points=1340;s.tree.points=75;WinterFest.Pace.off=true;
    for(const id of ['wf27_red_winter_coat','wf27_santa_hat','wf27_candy_cane_rod'])W.Cosmetics.grant(id,'shop');
    S.player.hat='wf27_santa_hat';S.player.outfit='wf27_red_winter_coat';S.cosmetics.wf27Rod=true;
    for(const f of W.CFG.eventFish)s.collection[f.id]={caught:1,maxCm:f.length_cm[0]+2,maxKg:f.weight_kg[0],first:W.now(),firstDay:S.day};
    go('WinterTown',{at:'winter_square'});Game.scene.update(0);UI.refresh();
    document.getElementById('toasts').replaceChildren();
`;
if(!html.includes('<head>')||html.split('    await boot();').length!==2)throw Error('boot');
fs.writeFileSync(path.join(dist,'CozFis_WinterArt_Preview.html'),html.replace('<head>','<head>'+isolate).replace('    await boot();',preview));
