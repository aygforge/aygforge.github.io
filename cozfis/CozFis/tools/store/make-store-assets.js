/* tools/store/make-store-assets.js — Google Play gorselleri (balikli logo, 512 ikon, 1024x500 one cikan grafik) oyunun kendi cizimleriyle uretilir.
   Cikti: store/GooglePlay/. Play kurali: one cikan grafik 24-bit PNG (alfasiz) olmali; uretimden sonra RGB'ye cevrilir. */
const { chromium } = require('playwright'); const fs = require('fs'); const path=require('path'); const ROOT=path.resolve(__dirname,'../..'); process.chdir(path.join(ROOT,'store'));
(async()=>{ const s=require(ROOT+'/tools/serve-lib.js').start(ROOT,0); const port=await s.ready; const b=await chromium.launch(); const p=await b.newPage();
 await p.addInitScript(()=>{ let s=4242; Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296); try{localStorage.clear();localStorage.setItem('cozyfishing_lang_v1','tr');}catch(e){} });
 await p.goto(`http://localhost:${port}/index.html?assets=off`); await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.scene&&document.getElementById('boot').style.display==='none');
 const out = await p.evaluate(()=>{
  const FISH = 'lambuka';
  const fish = fishSprR(FISH);                                  // sağa bakan lambuka (oyunun sprite'ı)
  /* menüdeki COZFIS yazısı (5× bitmap font + koyu mor kenar) */
  const word = () => { const t='COZFIS', sc=5, tw=textWidth(t,sc); const [c,g]=mkCanvas(tw+8,40); for (const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,3],[2,3],[-2,3]]) drawText(g,t,4+dx,4+dy,'#2a1a3a',sc); drawText(g,t,4,4,'#ffe08a',sc); return crop(c); };
  function crop(c){ const g=c.getContext('2d'),W=c.width,H=c.height,d=g.getImageData(0,0,W,H).data; let x0=W,y0=H,x1=-1,y1=-1; for(let y=0;y<H;y++)for(let x=0;x<W;x++) if(d[(y*W+x)*4+3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);} const [o,og]=mkCanvas(x1-x0+1,y1-y0+1); og.drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height); return o; }
  /* su damlaları: açık mavi, koyu kenarlı (oyunun dış hat kuralıyla) */
  function drops(pb, pts){ for (const [x,y,s] of pts){ if (s===2){ pb.rect(x,y,2,2,'#bfe8ff'); pb.set(x,y,'#ffffff'); } else pb.set(x,y,'#bfe8ff'); } }
  /* 1) balıklı logo (şeffaf) */
  const W = word();
  const logoFish = (() => {
    const gap=6, fw=fish.width, fh=fish.height; const H=Math.max(W.height, fh)+14, Wd=fw+gap+W.width+4;
    const pb=new PB(Wd,H); const fy=0, wy=Math.round((H-W.height)/2)+3;
    const dp=new PB(Wd,H); drops(dp, [[2,fh+2,2],[7,fh+6,1],[12,fh+3,2],[5,fh+10,1],[16,fh+8,1],[10,fh+11,2]]); dp.outline('#2a4a6a');
    const [c,g]=mkCanvas(Wd,H); g.drawImage(dp.canvas(),0,0); g.drawImage(fish,0,fy); g.drawImage(W,fw+gap,wy); return crop(c);
  })();
  const scale=(c,k,pad,bg)=>{ pad=pad||0; const [o,g]=mkCanvas(c.width*k+pad*2,c.height*k+pad*2); g.imageSmoothingEnabled=false; if(bg){g.fillStyle=bg;g.fillRect(0,0,o.width,o.height);} g.drawImage(c,pad,pad,c.width*k,c.height*k); return o; };
  /* sahne arka planı: ana menü manzarası, yazısız (oyunun kendi render'ı; COZFIS ve alt yazı çizilmez) */
  const sceneBuf = (t) => { go('MainMenu'); Game.t=t; Game.fade=0; const dt0=drawText; drawText=function(){}; try { G.setTransform(1,0,0,1,0,0); G.fillStyle='#100c18'; G.fillRect(0,0,LW,LH); Game.scene.render(G,0); } finally { drawText=dt0; } const [c,g]=mkCanvas(LW,LH); g.drawImage(BUF,0,0); return c; };
  const bg = sceneBuf(3.0);
  const cut=(src,x,y,w,h)=>{ const [c,g]=mkCanvas(w,h); g.drawImage(src,x,y,w,h,0,0,w,h); return c; };
  /* 2) uygulama ikonu 64×64 → ×8 = 512 */
  const icon = (() => {
    const [c,g]=mkCanvas(64,64); g.drawImage(bg, 420, 166, 64, 64, 0, 0, 64, 64);           // gökyüzü + tepeler + su yüzeyi (SURF=214 → y 48)
    const dp=new PB(64,64); drops(dp, [[6,47,2],[10,43,1],[13,46,2],[17,49,1],[3,51,1]]); dp.outline('#2a4a6a'); g.drawImage(dp.canvas(),0,0);
    g.drawImage(fish, Math.round((64-fish.width)/2)+1, 17);
    return c; })();
  /* 3) öne çıkan grafik 256×125 → ×4 = 1024×500 */
  const feat = (() => {
    const [c,g]=mkCanvas(256,125); g.drawImage(bg, 112, 110, 256, 125, 0, 0, 256, 125);       // tekne ve kasaba manzarası
    g.fillStyle='rgba(16,12,24,0.18)'; g.fillRect(0,0,256,125);
    g.drawImage(logoFish, Math.round((256-logoFish.width)/2), 14);
    return c; })();
  const svg=(c)=>{ const g=c.getContext('2d'),Wd=c.width,H=c.height,d=g.getImageData(0,0,Wd,H).data; let r=''; const hex=i=>'#'+[d[i],d[i+1],d[i+2]].map(v=>v.toString(16).padStart(2,'0')).join('');
    for(let y=0;y<H;y++){ let x=0; while(x<Wd){ const i=(y*Wd+x)*4; if(!d[i+3]){x++;continue;} const col=hex(i); let e=x+1; while(e<Wd){const j=(y*Wd+e)*4; if(!d[j+3]||hex(j)!==col)break; e++;} r+=`<rect x="${x}" y="${y}" width="${e-x}" height="1" fill="${col}"/>`; x=e; } }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${H}" width="${Wd*10}" height="${H*10}" shape-rendering="crispEdges">${r}</svg>`; };
  const res={};
  res['CozFis_Logo_Balikli_1x.png']=logoFish.toDataURL(); for (const k of [4,8,16]) res[`CozFis_Logo_Balikli_${k}x.png`]=scale(logoFish,k).toDataURL();
  res['CozFis_Logo_Balikli_8x_koyu_zemin.png']=scale(logoFish,8,96,'#1a1426').toDataURL();
  res['CozFis_Logo_Balikli.svg']='data:text/plain,'+encodeURIComponent(svg(logoFish));
  res['GooglePlay_Ikon_512.png']=scale(icon,8).toDataURL();
  res['GooglePlay_OneCikanGrafik_1024x500.png']=scale(feat,4).toDataURL();
  res._size=[logoFish.width,logoFish.height];
  return res; });
 fs.mkdirSync('GooglePlay',{recursive:true});
 for (const [n,u] of Object.entries(out)) { if(n==='_size') continue; const buf = n.endsWith('.svg') ? Buffer.from(decodeURIComponent(u.split(',')[1])) : Buffer.from(u.split(',')[1],'base64'); fs.writeFileSync('GooglePlay/'+n, buf); }
 console.log('logo 1x', out._size); await b.close(); s.close(); })();
