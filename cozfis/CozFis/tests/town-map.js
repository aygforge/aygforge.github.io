'use strict';
/* Kasaba haritası: panel açılır, işaretler ekranda ve çakışmasız, her yere/kişiye ve boş yola dokununca karakter varır, yön düğmesi iptal eder. */
const assert=require('node:assert/strict'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),OUT=process.env.SHOTS;
(async()=>{
 const server=require('../tools/serve-lib.js').start(path.join(root,'dist/web'),0);
 const port=await server.ready, browser=await chromium.launch(), errors=[];
 const check=(name,ok,x)=>{assert.ok(ok,name+(x!==undefined?' '+JSON.stringify(x):''));console.log('PASS',name)};
 try{
  const p=await browser.newPage({viewport:{width:800,height:360},hasTouch:true});p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-12-23T12:00:00+03:00')});
  await p.goto('http://localhost:'+port+'/index.html');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.sceneName==='MainMenu');
  await p.evaluate(()=>{beginNewGame({name:'Map QA',body:'m',skin:1,hair:'short',hairColor:1,outfit:OUTFITS.find(o=>o.start).id,hat:HATS.find(o=>o.start).id});if(S.tutorial)S.tutorial.done=true;S.day=4;go('Town',{});UI.closeModal()});
  await p.waitForFunction(()=>Game.sceneName==='Town'&&Game.scene.p);await p.waitForTimeout(600);
  const open=async()=>{await p.evaluate(()=>{UI.closeModal();if(UI.panel)UI.closePanel()});await p.waitForTimeout(280);await p.locator('#bottom .tmbtn').tap();await p.waitForSelector('.tmpin')};
  // adım adım ilerlet: gerçek update(), 60 fps
  const arrive=()=>p.evaluate(()=>{const T=Game.scenes.Town;let n=0;while(T.target!=null&&n<3000){T.update(1/60);n++}return {x:T.p.x,near:T.near&&T.near.id,sec:n/60,run:T.run}});
  for(const lang of ['tr','en','es','de','fr','pt-BR']){
    await p.evaluate(l=>I18N.setLang(l),lang).catch(()=>{});
    await open();
    const bad=await p.evaluate(()=>{const o=[];const body=document.querySelector('#frame .win.tmap').getBoundingClientRect();
      document.querySelectorAll('.tmrow').forEach(r=>{for(const s of ['.tmpin','.tmwho']){const b=[...r.querySelectorAll(s)].map(e=>e.getBoundingClientRect()).sort((a,c)=>a.left-c.left);
        b.forEach((q,i)=>{if(q.left<body.left-1||q.right>body.right+1)o.push('taşma');if(i&&b[i-1].right>q.left+1)o.push('çakışma')})}});return o});
    check(lang+': işaretler taşmıyor / çakışmıyor',!bad.length,bad);
    if(OUT) await p.screenshot({path:path.join(OUT,'map_'+lang+'.png')});
  }
  const ids=await p.evaluate(()=>TOWN_DOORS.filter(d=>!(ComingSoon.farm&&d.id==='farmroad')).map(d=>d.id)); // kapalı durak: tests/coming-soon.js
  for(const id of ids){
    await open();const loc=p.locator(`.tmap [data-id="${id}"]`);assert.equal(await loc.count(),1,id+' haritada yok');
    await loc.tap();const r=await arrive();check(`${id}: varış (${r.sec.toFixed(1)} sn)`,r.near===id&&r.sec<16&&!r.run,r);
  }
  await open();const box=await p.locator('.tmart').first().boundingBox();
  await p.touchscreen.tap(box.x+box.width*.55,box.y+box.height*.5);let r=await arrive();
  check('boş yola dokunma: x ≈ 875',Math.abs(r.x-1590*.55)<8,r);
  await open();await p.locator('.tmap [data-id="pier"]').tap();
  if(OUT){await p.waitForTimeout(500);await p.screenshot({path:path.join(OUT,'run.png')})}
  check('yön düğmesi koşuyu iptal eder',await p.evaluate(()=>{const T=Game.scenes.Town;T.input(-1);T.update(1/60);T.input(0);const x=T.p.x;T.update(1/60);return T.target==null&&!T.run&&T.p.x===x}));
  assert.deepEqual(errors,[]);console.log('PASS sayfa hatası yok');
}catch(e){if(OUT)for(const c of browser.contexts())for(const q of c.pages()){await q.screenshot({path:path.join(OUT,'fail.png')});console.error(await q.evaluate(()=>[Game.sceneName,UI.panel,!!UI.modal].join()),errors)}throw e
 }finally{await browser.close();server.close&&server.close()}
})().catch(e=>{console.error(e.message);process.exit(1)});
