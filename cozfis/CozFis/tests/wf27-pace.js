'use strict';
/* Yılbaşı etkinliği denge testi: ağaç / turnuva / hediye ilerlemesi gerçek güne (TR 00.00) bağlı mı? */
const assert=require('node:assert/strict'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=require('../tools/serve-lib.js').start(path.join(root,'dist/web'),0);
 const port=await server.ready, browser=await chromium.launch(), errors=[];
 const check=(name,ok)=>{assert.ok(ok,name);console.log('PASS',name)};
 try{
  const p=await browser.newPage({viewport:{width:1024,height:576}});
  p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-12-16T12:00:00+03:00')});
  await p.goto('http://localhost:'+port+'/index.html');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.sceneName==='MainMenu');
  await p.evaluate(()=>{beginNewGame({name:'Pace QA'});go('Town',{});QA.silent=true});
  // bir günde çok sayıda balık: ejderha balığı (en yüksek puan) ve hediye zarı
  const grind=()=>p.evaluate(()=>{const W=WinterFest;let gifts=0;
    for(let i=0;i<300;i++){W.Fish.record('winter_dragon_fish',{t:1,cm:100,kg:10,cls:'large'},'wf27_north_star_waters');
      const pc={spotId:'wf27_lantern_shore',fish:'winter_snowflake_fish'};W.Fish.onBite(pc);if(pc.gift){W.Gifts.caught();gifts++}}
    W.Gifts.deliver(true);const s=W.st();return {tree:s.tree.points,pts:s.tourney.points,gifts:s.gifts.caught,sf:s.snowflakes,sum:W.summary().pace}});
  let r=await grind();
  check('day 1: tree capped at 7',r.tree===7);
  check('day 1: tournament capped at 300',r.pts===300);
  check('day 1: gifts capped at 6',r.gifts===6);
  check('day 1: fishing snowflakes capped at 30',r.sf===30);
  check('summary exposes daily pace',r.sum.tree[0]===7&&r.sum.tree[1]===7);
  await p.clock.setFixedTime(new Date('2026-12-17T00:05:00+03:00'));
  r=await grind();
  check('day 2 (after TR midnight): +7 tree, +300 pts, +6 gifts',r.tree===14&&r.pts===600&&r.gifts===12);
  // 3 gün ara verip gelen oyuncu: en fazla 2 günlük yetişme
  await p.clock.setFixedTime(new Date('2026-12-21T10:00:00+03:00'));
  r=await grind();
  check('returning player catches up at most 2 days',r.tree===28&&r.pts===1200&&r.gifts===24);
  // takvimin önündeki oyuncu (eski sürümde hızlı ilerlemiş): yarım hızla devam
  await p.evaluate(()=>{const s=WinterFest.st();s.tourney.points=4000;s.tree.points=90});
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00+03:00'));
  r=await grind();
  check('player ahead of schedule still earns half pace',r.pts===4150&&r.tree===94);
  // quests never ask for more than the daily limit allows
  check('quest pool targets fit daily limits',await p.evaluate(()=>WinterFest.CFG.dailyQuests.pool.every(q=>q.type!=='earn_points'||q.n<=300)&&WinterFest.CFG.dailyQuests.pool.every(q=>q.type!=='earn_snowflakes_fishing'||q.n<=30)));
  // panel line
  await p.evaluate(()=>{QA.silent=false;UI.openPanel('WF27Tree')});
  check('tree panel shows daily line',await p.locator('.wf27pace').count()===1);
  check('no page errors',errors.length===0);
  console.log('OK wf27-pace');
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close&&server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
