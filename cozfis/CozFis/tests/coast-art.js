'use strict';
// Usage after build: node tests/coast-art.js [path/to/previous-standalone.html]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const html=path.join(root,'dist/CozFis_Standalone.html');
(async()=>{
 const b=await chromium.launch(),errors=[];
 async function read(file,mode,lang='tr'){
  const p=await b.newPage({offline:true,viewport:{width:844,height:390},hasTouch:true,locale:lang});
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(l=>{localStorage.setItem('cozyfishing_lang_v1',l);window.requestAnimationFrame=()=>0},lang);
  await p.goto(pathToFileURL(file).href+'?assets='+mode);
  await p.waitForFunction("typeof Game!=='undefined'&&Game.scene && (!AssetManager.enabled||AssetManager.stats.pages===Object.keys(AssetManager.manifest.pages).length)");
  await p.evaluate(()=>{beginNewGame({name:'Deniz',body:0,skin:1,hair:4,hairColor:2,outfit:'tisort',hat:'klasik'});S.tutorial.v5={skipped:true};go('Town',{});UI.closePanel(true);UI.closeModal()});
  return p;
 }
 async function sample(file,mode,full){
  const p=await read(file,mode);
  const info=await p.evaluate(full=>{
   const hash=d=>{let k=2166136261;for(let i=0;i<d.length;i++)k=Math.imul(k^d[i],16777619);return k>>>0};
   const chars={},hands={},regions={};
   function check(id,l){
    chars[id]=[hash(portraitPB(l).d)];
    hands[id]=POSES.map(pose=>{const pb=personPB(l,pose);chars[id].push(hash(pb.d));return pb._hand});
   }
   for(const [id,n] of Object.entries(NPCS))check('npc.'+id,n.look);
   for(const [kind,list] of [['outfit',OUTFITS],['hat',HATS]])for(const v of list)check(kind+'.'+v.id,{...S.player,[kind]:v.id});
   for(let i=0;i<HAIR_STYLES.length;i++)check('hair.'+i,{...S.player,hair:i,hat:'none'});
   if(full)for(const s of ['spring','summer','autumn','winter']){
    for(const id of ['town',...REGIONS.map(r=>r.id)]){
     const layers=id==='town'?genTown(s):genRegion(id,s);
     for(const [key,v] of Object.entries(layers))if(v&&v.getContext){
      regions[[id,s,key].join('.')]=hash(v.getContext('2d').getImageData(0,0,v.width,v.height).data);
     }
    }
   }
   return {chars,hands,regions,enabled:window.WINTER_FEST_2027_CONFIG.enabled,poses:POSES.length};
  },full);
  await p.close();return info;
 }
 try{
  const a=await sample(html,'all',true),d=await sample(html,'off',true);
  assert.equal(a.enabled,false);
  assert.deepEqual(a.chars,d.chars);
  assert.deepEqual(a.regions,d.regions);
  const summary={eventEnabled:a.enabled,layers:Object.keys(a.regions).length,poses:a.poses,appearances:Object.keys(a.chars).length,ui:[]};
  if(process.argv[2]){
   const old=await sample(path.resolve(process.argv[2]),'all',false);
   assert.deepEqual(old.hands,a.hands);
   summary.handAnchorsCompared=Object.keys(a.hands).length*a.poses;
   summary.unchanged=Object.keys(a.chars).filter(k=>a.chars[k].join()===old.chars[k].join());
  }
  for(const lang of ['tr','en','de','es','fr','pt-BR']){
   const p=await read(html,'all',lang);
   for(const [width,height] of [[640,360],[844,390],[1024,768]]){
    await p.setViewportSize({width,height});
    for(const panel of ['Wardrobe','Boutique']){
     await p.evaluate(n=>{UI.closePanel(true);UI.openPanel(n);UI.pump()},panel);
     await p.evaluate(()=>Promise.all([...document.querySelectorAll('img.fit')].map(img=>img.decode())));
     const r=await p.evaluate(()=>{
      const w=document.querySelector('.win'),items=[...w.querySelectorAll('.opt')];
      return {count:w.querySelectorAll('img.fit').length,overflow:[w,...items,...w.querySelectorAll('.optgrid,.opt b,.opt small')].filter(e=>e.scrollWidth>e.clientWidth+2&&e.clientWidth).map(e=>e.className)};
     });
     assert.ok(r.count>0);summary.ui.push({lang,width,panel,...r});
    }
   }
   await p.close();
  }
  summary.errors=errors;
  fs.writeFileSync(path.join(root,'reports/coast-art.json'),JSON.stringify(summary,null,2));
  console.log({...summary,ui:summary.ui.filter(i=>i.overflow.length),tested:summary.ui.length});
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,750));process.exitCode=1});
