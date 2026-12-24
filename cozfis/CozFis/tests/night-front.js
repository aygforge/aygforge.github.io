#!/usr/bin/env node
'use strict';
/* Kasabada akşam/gece: ışıklı pencere/raf pikselleri karakterin önüne geçmemeli.
   Karakter düz macenta çizilir; her durakta macentanın sarı/turuncu ışık pikselleriyle delinmediği ölçülür.
   Kullanım: node tests/night-front.js [ekran görüntüsü klasörü] */
const path=require('path'),{chromium}=require('playwright'),ROOT=path.resolve(__dirname,'..'),out=process.argv[2];
(async()=>{const sv=require('../tools/serve-lib.js').start(ROOT,0),port=await sv.ready,b=await chromium.launch();let bad=0;
 const p=await b.newPage({viewport:{width:1000,height:462}}),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(()=>localStorage.setItem('cozyfishing_lang_v1','tr'));
 await p.goto(`http://localhost:${port}/index.html`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.scene&&document.getElementById('boot').style.display==='none');
 await p.evaluate(()=>{RT._now=new Date(2026,11,18,22).getTime();beginNewGame({name:'A',body:0,skin:1,hair:0,hairColor:1,outfit:'tisort',hat:'klasik'});S.tutorial.v5.skipped=true;WinterFest.st().startedSeen=1;S.rt.intro=1;S.world.weather.sakin_liman='sunny';go('Town',{});SETTINGS.reduced=true});
 for(const [n,h] of [['day',12],['evening',18],['night',22]]){
  const r=await p.evaluate(h=>{RT._now=new Date(2026,11,18,h).getTime();const T=Game.scenes.Town,_d=drawPerson,_w=drawWeatherFx,_s=seasonFx;const res=[];seasonFx=()=>{};
   const [c,x]=mkCanvas(LW,LH);Game.paused=true;T.near=null;
   drawPerson=function(g,look,...a){if(look!==S.player)return;g.fillStyle='#ff00ff';g.fillRect(Math.round(a[1])-6,TOWN_GROUND-34,12,34)};
   for(let px=60;px<2300;px+=12){T.p.x=px;T.cam=clamp(px-300,0,TOWN_W-LW);T.near=null;T.render(x,0);const d=x.getImageData(px-T.cam-6,TOWN_GROUND-34,12,34).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+1]>110)n++;if(n)res.push([px,n])}
   drawPerson=_d;seasonFx=_s;Game.paused=false;return res},h);
  if(r.length)bad++;console.log((r.length?'✘':'✔')+` ${n}: karakterin önüne geçen ışık pikseli olan durak ${r.length}/187`,JSON.stringify(r.slice(0,6)));
 }
 if(out)for(const [n,h,x] of [['ev',22,130],['firin',22,475],['atolye',22,860],['butik',18,730],['cay',22,1820]]){await p.evaluate(([h,x])=>{RT._now=new Date(2026,11,18,h).getTime();Game.scene.p.x=x;UI.refresh();document.getElementById('toasts').innerHTML=''},[h,x]);await p.waitForTimeout(350);await p.screenshot({path:`${out}/nf_${n}.png`})}
 const ms=await p.evaluate(()=>{RT._now=new Date(2026,11,18,22).getTime();const t=performance.now();for(let i=0;i<60;i++)Game.scene.render(G,0);G.getImageData(0,0,1,1);return (performance.now()-t)/60});console.log('gece karesi',ms.toFixed(2),'ms');
 if(errs.length){bad++;console.log('✘ sayfa hatası',errs)}await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});
