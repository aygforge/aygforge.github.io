import {CFG} from '../src/core/config.js';
import * as P from '../src/sim/physics.js';
import {FORGE_BY_ID} from '../src/data/forges.js';
import {Rng} from '../src/core/rng.js';
import fs from 'fs';
// usage: node tools/tune-boards.mjs F01 <symmetric 0|1> <seconds> <seed>  -> writes build/opt_F01.json (review, then copy into src/data/forges.js)
const id=process.argv[2], sym=process.argv[3]==='1', secs=+process.argv[4]||100; const f=FORGE_BY_ID[id];
const envOf=mods=>({forge:id,mods:mods.map(m=>({id:m,tier:1})),slotsOpen:3,affinity:'fire',focusRole:'warrior',biomeEls:['nature','earth'],agg:()=>0,owned:new Set(),leastRole:'mage',firstOfWave:false,firstPortal:false,freeNormal:true,bank:0,waveUse:{},allow3:false});
const E0=envOf([]),E1=envOf(f.start);
function evalB(N){let cr=0,resc=0,n=0,col=0,T=0;const all=[0,0,0,0,0,0];const tab=[];let tot=0;
 for(let a=0;a<f.launch.length;a++){const h=[0,0,0,0,0,0];for(let i=0;i<N;i++){const c=P.runCast(i&1?E0:E1,'ORB01',a,i*977+a*13+5);cr+=c.crystalHits;resc+=c.rescues;col+=c.collisions;T+=c.t;n++;for(const r of c.results){h[r.portal]++;all[r.portal]++;tot++;}}const s=h.reduce((x,y)=>x+y);tab.push(h.map(v=>v/s));}
 const best=[0,1,2,3,4,5].map(p=>Math.max(...tab.map(r=>r[p]))),peak=tab.map(r=>Math.max(...r));
 const mb=Math.min(...best),sb=best.slice().sort((x,y)=>x-y),mp=peak.reduce((x,y)=>x+y)/peak.length;cr/=n;resc/=n;col/=n;T/=n;
 const un=Math.sqrt(all.reduce((s,v)=>s+(v/tot-1/6)**2,0)/6);
 const sat=v=>Math.min(v,.5);return {J:1.6*sat(mb)+1.0*(sat(sb[1])+sat(sb[2]))/2+0.5*Math.min(mp,.52)-3*Math.max(0,resc-.015)-1.2*un+0.22*Math.min(cr,2.6)-0.09*Math.max(0,7-col)-0.05*Math.max(0,T-3.4),best,peak,cr,resc,col,T,un,all:all.map(v=>v/tot)};}
const R=new Rng(+(process.argv[5]||7));
const wf='build/opt_'+id+'.json';if(process.argv[6]!=='cold'&&fs.existsSync(wf)){const w=JSON.parse(fs.readFileSync(wf));f.pegs.splice(0,99,...w.pegs);f.stones.splice(0,99,...w.stones);f.crystals.splice(0,99,...w.crystals);}
const rad={pegs:5,stones:7,crystals:9};
const items=()=>[...f.pegs.map((p,i)=>({p,k:'pegs',i})),...f.stones.map((p,i)=>({p,k:'stones',i})),...f.crystals.map((p,i)=>({p,k:'crystals',i}))];
function segD(s,x,y){const ax=s[2]-s[0],ay=s[3]-s[1];let u=((x-s[0])*ax+(y-s[1])*ay)/(ax*ax+ay*ay);u=Math.max(0,Math.min(1,u));return Math.hypot(x-s[0]-ax*u,y-s[1]-ay*u);}
function valid(){const it=items();for(let i=0;i<it.length;i++){const a=it[i],r=rad[a.k];const [x,y]=a.p;
  if(y<54||y>356)return false; if(x<r||x>280-r)return false; const wg=Math.min(x,280-x)-r; if(wg>3&&wg<17)return false;
  for(let j=i+1;j<it.length;j++){const b=it[j],d=Math.hypot(x-b.p[0],y-b.p[1])-r-rad[b.k];if(d<17)return false;}
  for(const s of f.slots){if(Math.hypot(x-s[0],y-s[1])<r+26)return false;}
  for(const s of f.segs){const d=segD(s,x,y)-r-2;if(d<17)return false;}
  if(f.soft&&Math.hypot(x-f.soft[0],y-f.soft[1])<r+20)return false;}
 return true;}
const snap=()=>JSON.stringify([f.pegs,f.stones,f.crystals]);const load=s=>{const [a,b,c]=JSON.parse(s);f.pegs.splice(0,99,...a);f.stones.splice(0,99,...b);f.crystals.splice(0,99,...c);};
// repair start positions
for(let t=0;t<200000&&!valid();t++){const it=items();const a=R.pick(it);const o=[...a.p];const bad=()=>{let n=0;const r=rad[a.k],[x,y]=a.p;if(y<54||y>356)n+=5;const wg=Math.min(x,280-x)-r;if(wg<0)n+=9;if(wg>3&&wg<17)n++;for(const b of it)if(b!==a){const d=Math.hypot(x-b.p[0],y-b.p[1])-r-rad[b.k];if(d<17)n++;}for(const s of f.slots)if(Math.hypot(x-s[0],y-s[1])<r+26)n++;for(const s of f.segs)if(segD(s,x,y)-r-2<17)n++;if(f.soft&&Math.hypot(x-f.soft[0],y-f.soft[1])<r+20)n++;return n;};
 const n0=bad();if(!n0)continue;const m=sym?items().find(b=>b!==a&&b.k===a.k&&Math.abs(b.p[1]-a.p[1])<1&&Math.abs(280-b.p[0]-a.p[0])<2):null;const mo=m?[...m.p]:null;a.p[0]=Math.round(o[0]+R.range(-9,9));a.p[1]=Math.round(o[1]+R.range(-9,9));if(sym&&Math.abs(o[0]-140)<1)a.p[0]=140;if(m){m.p[0]=280-a.p[0];m.p[1]=a.p[1];}if(bad()>n0||(bad()===n0&&R.next()<.5)){a.p[0]=o[0];a.p[1]=o[1];if(m){m.p[0]=mo[0];m.p[1]=mo[1];}} else if(t>150000&&a.k==='pegs'){f.pegs.splice(f.pegs.indexOf(a.p),1);}}
if(!valid()){ // drop offending pegs
 for(let i=f.pegs.length-1;i>=0&&!valid();i--){const p=f.pegs.splice(i,1)[0];if(!valid()){/*keep removed only if helps*/const it=items();f.pegs.splice(i,0,p);const cnt=()=>{let n=0;const it=items();for(let i=0;i<it.length;i++){const a=it[i],r=rad[a.k];for(let j=i+1;j<it.length;j++)if(Math.hypot(a.p[0]-it[j].p[0],a.p[1]-it[j].p[1])-r-rad[it[j].k]<17)n++;for(const s of f.slots)if(Math.hypot(a.p[0]-s[0],a.p[1]-s[1])<r+26)n++;for(const s of f.segs)if(segD(s,...a.p)-r-2<17)n++;}return n;};const c0=cnt();f.pegs.splice(i,1);if(cnt()>=c0)f.pegs.splice(i,0,p);}}}
console.error(id,'valid',valid());
let cur=evalB(40),best=cur,bs=snap();const st=cur;const t0=Date.now();let it=0,acc=0;
while(Date.now()-t0<secs*1000){it++;const s=snap();const T=0.05*(1-(Date.now()-t0)/(secs*1000))+1e-4;
 const n=1+R.int(3);let ok=true;for(let q=0;q<n;q++){const roll=R.next();
 if(roll<0.06&&f.pegs.length>16){const i=R.int(f.pegs.length);const p=f.pegs[i];if(sym){const j=f.pegs.findIndex((b,jj)=>jj!==i&&Math.abs(b[1]-p[1])<1&&Math.abs(280-b[0]-p[0])<2);if(j>=0)f.pegs.splice(Math.max(i,j),1),f.pegs.splice(Math.min(i,j),1);else f.pegs.splice(i,1);}else f.pegs.splice(i,1);}
 else if(roll<0.14&&f.pegs.length<36){const x=Math.round(R.range(8,272)),y=Math.round(R.range(60,350));f.pegs.push([x,y]);if(sym&&Math.abs(x-140)>8)f.pegs.push([280-x,y]);else if(sym)f.pegs[f.pegs.length-1][0]=140;}
 else{const its=items(),a=R.pick(its);const m=sym?its.find(b=>b!==a&&b.k===a.k&&Math.abs(b.p[1]-a.p[1])<1&&Math.abs(280-b.p[0]-a.p[0])<2):null;const g=R.next()<.2?22:7;const cen=sym&&!m;a.p[0]=cen?a.p[0]:Math.round(a.p[0]+R.range(-g,g));a.p[1]=Math.round(a.p[1]+R.range(-g,g));if(m){m.p[0]=280-a.p[0];m.p[1]=a.p[1];}}}
 if(!valid()){load(s);continue;}
 const e=evalB(40);if(e.J>cur.J||R.next()<Math.exp((e.J-cur.J)/T)){cur=e;acc++;if(e.J>best.J){best=e;bs=snap();}}else load(s);}
load(bs);const fin=evalB(400);const F=v=>v.map(x=>Math.round(x*100)).join(' ');
console.log(id,'it',it,'acc',acc,'J',st.J.toFixed(2),'->',fin.J.toFixed(2),'best',F(fin.best),'peak',F(fin.peak),'all',F(fin.all),'cr',fin.cr.toFixed(2),'resc',fin.resc.toFixed(3),'col',fin.col.toFixed(1),'T',fin.T.toFixed(2));
const srt=a=>a.sort((x,y)=>x[1]-y[1]||x[0]-y[0]);
fs.writeFileSync('build/opt_'+id+'.json',JSON.stringify({pegs:srt(f.pegs),stones:f.stones,crystals:f.crystals}));
