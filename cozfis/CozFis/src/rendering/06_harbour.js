'use strict';
/* Sakin Liman · Pixel clusters are generated in scene coordinates at cache/export time.
   All variation here uses coordinate hashes, never the game random stream. */
const Harbour = (() => {
  const pine = '#285452', cream = '#fff2cb', ink = '#233a46';
  function bands(p, stops, cut) {
    for (let y=0;y<p.h;y++) {
      const t=y/p.h, k=t<cut?0:1, v=k?(t-cut)/(1-cut):t/cut;
      const n=v*12, next=Math.floor(n)+1;
      const a=mix(stops[k],stops[k+1],(next-1)/12), b=mix(stops[k],stops[k+1],next/12);
      p.rect(0,y,p.w,1,n%1>.5?b:a);
      if(n%1>.27 && n%1<.73) for(let x=0;x<p.w;x+=2)
        p.rect(x,y,2,1,dith(x>>1,y,(n%1-.27)/.46)?b:a);
    }
  }
  function sky(p,key,pal,wx) {
    const day=!key.includes(':')&&!REGION_PAL[key]||key==='sakin_liman';
    const cols=(day?['#62b7dc','#acdff0','#ffebc9']:pal).map(c=>tint(c,wx));
    bands(p,cols,.55);
    const lit=mix(cols[2],cream,.42), shade=mix(cols[1],cols[2],.6);
    for(const [x,y,w] of [[-12,.55,90],[49,.62,108],[146,.69,62],[340,.67,64],[468,.59,100],[569,.51,95]]) {
      const base=p.h*y|0;
      for(let i=0;i<w;i++){
        const h=(Math.sin(Math.PI*i/w)**.7)*(5+fbm(i*.056,x,3)*22);
        const yy=base-Math.floor(h);
        p.vline(x+i,yy,base,shade);p.vline(x+i,yy,yy+Math.floor(h*.33),lit);
      }
      p.rect(x-16,base-1,w+24,2,shade); p.rect(x+12,base+4,w*.4,1,shade);
    }
  }
  function water(p,sea,wx){
    const cols=sea.map((c,i)=>mix(tint(c,wx),['#51ceb9','#158a98','#174061'][i],sea===REGION_PAL.sakin_liman.sea?.46:.1));
    bands(p,cols,.44);
    for(let i=0;i<85;i++){
      const y=7+Math.floor(ihash(i,4,7)**2*50), x=ihash(i,1,6)*640|0;
      p.rect(x,y,3+ihash(i,5,12)*20,1,mix(u32hex(p.get(x,y)),i%3?'#b5f7e2':'#154864',.18));
    }
  }
  function ripple(g,surf,cam){
    const t=SETTINGS.reduced?0:Game.t, x0=Math.round(cam*.45);
    g.save();
    for(let j=0;j<3;j++) {
      const x=[525,290,771][j]-x0;
      if(x<-48||x>688)continue;
      g.fillStyle=j?'#144c5d50':'#fff4b775';
      for(let i=0;i<14;i++){
        const w=Math.round(7+ihash(j,i,9)*21+Math.sin(t*1.8+i)*4);
        g.fillRect(x+Math.round(Math.sin(t*.8+i*1.8)*(5+i))-w/2|0,surf+7+i*2,w,1);
      }
    }
    g.fillStyle='#c9fff0a0';
    for(let i=0;i<20;i++){
      let x=(i*127+Math.round(t*4)-x0+1280)%660-10;
      g.fillRect(x,surf+3+(i*17)%13,4+Math.round(Math.sin(t*2+i)*3),1);
    }
    g.restore();
  }
  function leaves(p,x,y,r,season,seed){
    const c=({winter:['#426567','#729789','#b4d0bf','#f1f6f2'],autumn:['#914e3b','#be6932','#e89a3a','#ffcb5a'],summer:['#255951','#398056','#75a943','#aed264']})[season]||['#245951','#39865c','#77b451','#b5da6e'];
    p.ellipse(x,y,r,r*.73,c[0]);
    for(let j=0;j<17;j++){
      const a=j*2.4,d=Math.sqrt(j/17)*r*.82, cx=Math.round(x+d*Math.cos(a)),cy=Math.round(y+d*Math.sin(a)*.73);
      let w=Math.max(3,Math.round(r*(.23+ihash(j,seed,1)*.34)));
      p.ellipse(cx,cy,w,w*.82,c[0],(px,py,dx,dy)=>{
        const v=dy+.26*dx+.42*(py-y)/r+ihash(px>>1,py>>1,seed)*.44;
        return c[v<-.67?3:v<-.12?2:v<.48?1:0];
      });
    }
    for(let i=0;i<r*1.7;i++){
      const X=Math.floor(x+(ihash(i,seed,3)*2-1)*r),Y=Math.floor(y+(ihash(seed,i,1)-.6)*r*1.6);
      if(p.has(X,Y)&&c.includes(u32hex(p.get(X,Y))))p.rect(X,Y,2,1,i%6||season!=='spring'?c[3]:'#ffb8a8');
    }
  }
  function tree(p,x,y,r,s){
    p.rect(x-4,y-r*2,9,r*2,'#634835');p.rect(x-3,y-r*2,3,r*2,'#976140');
    for(const sign of [-1,1])for(let i=0;i<4;i++)p.line(x+i-2,y-r*.68,x+sign*r*.65+i,y-r*1.54,'#694437');
    leaves(p,x,y-r*1.95,r,s,x);
    leaves(p,x-r*.54,y-r*1.52,r*.68,s,7);
    leaves(p,x+r*.56,y-r*1.63,r*.55,s,15);
  }
  function beacon(p,x,y,h){
    const red='#c94f38',wine='#873e39',stone='#afc5c6';
    for(let i=0;i<h;i++){
      const w=5+Math.round(i/h*5),stripe=i>h*.23&&i<h*.46||i>h*.7&&i<h*.88;
      p.hline(x-w,x+w,y-h+i,stripe?red:cream);
      p.hline(x+Math.floor(w*.32),x+w,y-h+i,stripe?wine:stone);
      p.set(x-w,y-h+i,'#69615d');
    }
    const t=y-h;
    p.rect(x-9,t-3,19,4,ink);p.rect(x-6,t-14,13,11,ink);p.rect(x-4,t-12,9,8,'#ffc552');
    p.rect(x-3,t-11,4,5,cream); p.rect(x+2,t-13,1,10,wine);
    p.poly([[x-9,t-14],[x,t-22],[x+10,t-14]],red);p.rect(x-8,t-15,17,2,wine);
    p.rect(x,t-30,1,9,ink);p.poly([[x+1,t-30],[x+13,t-28],[x+1,t-25]],red);
    for(const i of [6,h*.55|0,h-7])p.rect(x-2,t+i,3,5,ink);
    for(let i=-9;i<=9;i+=3)p.rect(x+i,t-7,1,5,ink);p.rect(x-9,t-7,19,1,ink);
  }
  function coast(far,p,season){
    const s=SURF, winter=season==='winter';
    p.d.fill(0);
    ridge(far,0,far.w,s,18,24,.016,71,'#7197a0','#8ab6bc');
    for(let x=0;x<p.w;x++){
      const d=Math.min(...[0,236,522,764,1019].map(a=>Math.abs(x-a)));
      const h=Math.floor(5+Math.max(0,1-d/107)*(12+fbm(x*.034,51,3)*30));
      p.vline(x,s-h,s-1,pine);p.vline(x,s-h,s-h+4,winter?'#ddecea':'#779e56');
      p.vline(x,s-6,s-1,'#597776');p.set(x,s-7,'#e6c594');
      if(x%9===0)p.vline(x,s-5,s-2,'#435665');
    }
    for(const a of [5,233,516,766,1004]){
      for(let i=0;i<10;i++){
        const x=a-68+i*15, y=s-13-Math.floor(ihash(a,i,2)*13);
        cypress(p,x,y,14+ihash(a,i,3)*27,'#38745b',pine);
        if(i%3===0)leaves(p,x,y,9,season,i);
      }
      for(let i=0;i<6;i++){
        const x=a-62+i*21,y=s-10-Math.floor(ihash(a,i,9)*10);
        const h=10+Math.floor(ihash(i,a,4)*16);
        house(p,x,y,19,h,[cream,'#ffc994','#e7dbbb','#c5e0e0'][i%4],winter?'#e3eff0':i%2?'#ab523e':'#db7544');
        p.rect(x+14,y-h,5,h,'#bea88c');p.rect(x+15,y-h+4,2,3,'#597588');
        p.rect(x-1,y-h,21,1,'#8f503a');
        if(i%2)leaves(p,x-5,y-1,6,season,a);
      }
      if(a===516)beacon(p,a+9,s-21,59);
      if(a===766){
        // Pine-capped bluff at the outer mole
        for(let i=0;i<5;i++)tree(p,742+i*17,s-12,[10,14,19,15,13][i],season);
        for(let i=0;i<6;i++)rocks(p,731+i*17,s-4,22,11+i%3*4,'#927765',7+i);
      }
      for(let i=0;i<9;i++)leaves(p,a-73+i*18,s-9,4+i%3,season,i+a);
    }
    // Lateen sails, beyond the sea wall
    for(const [x,h] of [[122,23],[369,35],[656,22],[878,34]]){
      p.rect(x,s-h-7,1,h,ink); p.poly([[x-2,s-h-6],[x-2,s-10],[x-h*.48,s-10]],cream);
      p.poly([[x+2,s-h-1],[x+3,s-11],[x+h*.46,s-11]],'#f29a63');
      p.poly([[x-15,s-9],[x+16,s-9],[x+11,s-5],[x-10,s-5]],'#774744');
    }
  }
  function lamp(p,x,y){
    p.rect(x-2,y-66,5,66,ink);p.rect(x-1,y-58,1,55,'#638485');p.rect(x-4,y-6,9,6,ink);
    p.rect(x-5,y-73,11,13,ink); p.rect(x-4,y-71,9,9,'#ffbf55');p.rect(x-3,y-70,5,6,cream);
    p.rect(x,y-71,1,10,'#c78940');p.poly([[x-9,y-72],[x,y-80],[x+10,y-72]],pine);p.rect(x-8,y-73,17,2,ink);
    p.rect(x-1,y-81,3,3,'#ce904e');p.rect(x-3,y-59,7,2,'#ae7843');
  }
  function dock(p,s){
    lamp(p,61,s-33);
    for(let x=4;x<190;x+=30){
      p.rect(x-1,s-26,8,139,'#523838');p.rect(x,s-23,5,118,'#87553b');
      p.rect(x,s-20,2,94,'#b57b4b');
      for(let i=0;i<3;i++)p.rect(x-2,s-22+i*2,10,1,'#e9bf79');
      if(x<180)for(let n=0;n<4;n++)p.line(x+5,s-5-n,x+30,s-26-n,n<3?'#634334':'#a2714e');
      for(let i=0;i<18;i++)p.rect(x+ihash(x,i,4)*6,s+5+i*4,2,2,'#376360');
    }
    for(let x=0;x<190;x+=14){
      p.rect(x,s-34,14,2,'#633b2b');p.rect(x,s-33,13,1,'#ffd792');p.rect(x+1,s-31,12,2,'#d59853');
      p.rect(x+2,s-27,4+x%5,1,'#845135');p.set(x+3,s-30,ink);
    }
    // Coiled rope and life ring
    for(let k=0;k<3;k++)p.ellipse(21,s-35-k*2,11-k,2,k%2?'#97704b':'#edbe79');
    for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++){
      const a=Math.hypot(x,y); if(a<9&&a>=4)p.set(126+x,s-25+y,a>8||a<5?'#753e32':Math.min(Math.abs(x),Math.abs(y))<2?cream:'#e35c3b');
    }
    for(let i=0;i<11;i++)seagrass(p,i*17,355,25+i*17%40,i%2?'#176566':'#184657');
  }
  return {sky,water,ripple,coast,leaves,tree,lamp,dock,beacon};
})();

function harbourStreet(p,s) {
  const cream='#fff0cb', wood='#633830', deep='#203e49', gold='#ffcc6b', snow=s==='winter';
  function trough(x,y,w) {
    p.rect(x-1,y,w+2,6,wood); p.rect(x,y,w,4,'#c66b43');p.rect(x,y,w,1,'#f39a5c');
    for(let i=0;i<w;i+=3){
      const h=2+Math.floor(ihash(i,x,y)*5);
      p.rect(x+i,y-h,3,h+1,snow?'#d2e6ed':i%2?'#40754c':'#679544');
      p.rect(x+i,y-h-1,2,2,snow?'#fffdf2':s==='autumn'?gold:[cream,'#ee5a4d','#ff92a0',gold][i%4]);
    }
  }
  function glass(x,y,w,h){
    p.rect(x-1,y-1,w+2,h+2,wood);
    for(let i=0;i<h;i++)p.rect(x,y+i,w,1,mix('#254964','#8dc9ca',i/h));
    for(const k of [3,6,w-6])p.line(x+k,y+2,x+Math.max(1,k-5),y+7,'#b6e5d9');
  }
  function cornice(x,y,w){
    p.rect(x,y,w,3,wood);p.rect(x+1,y,w-2,1,'#f9bf76');
    for(let j=4;j<w-4;j+=11){p.rect(x+j,y+3,5,3,'#633f36');p.rect(x+j,y+3,3,2,'#ca8952');}
  }
  // Home: warm shingles, attic light, steps and shutter boxes.
  for(let j=0;j<43;j++){
    const half=Math.round(76*j/44);
    for(let i=-half;i<=half;i++){
      const tile=Math.floor((i+((j/5|0)%2)*4)/8);
      const c=i>j*.55?'#a74531':ihash(tile,j/5|0,6)>.55?'#c75d39':'#d56f3f';
      if(!snow)p.set(128+i,178+j,j%5===4?'#863831':j%5===0?light(c,.24):i%8===-1?dark(c,.12):c);
    }
    for(const a of [-1,1])p.rect(127+half*a,178+j,3,2,a<0?'#ffb968':wood);
  }
  p.rect(159,170,2,24,'#ba6640');for(let i=0;i<4;i++)p.rect(158,173+i*5,12,1,wood);
  cornice(53,220,151);
  p.ellipse(128,204,14,14,wood);p.ellipse(128,203,12,12,cream);p.ellipse(128,203,10,10,deep);
  p.ellipse(128,203,8,8,'#75b8ca');p.rect(127,194,2,18,cream);p.rect(119,202,18,2,cream);
  for(const x of [74,154]){
    glass(x+2,236,24,20);p.rect(x+13,235,2,21,cream);p.rect(x+1,244,26,2,cream);
    trough(x-1,257,30);
  }
  p.ellipse(128,250,15,12,wood);p.rect(113,250,30,32,wood);
  p.ellipse(128,250,12,9,'#af663b');p.rect(116,250,24,31,'#a15c36');
  for(let i=119;i<140;i+=5)p.rect(i,248,1,33,'#733e2d');
  p.ellipse(128,252,7,7,wood);p.ellipse(128,252,5,5,gold);p.rect(127,246,2,12,wood);
  p.rect(135,264,3,3,gold);
  for(let j=0;j<4;j++){p.rect(112-j*3,280+j*4,32+j*6,4,'#887566');p.rect(112-j*3,280+j*4,32+j*6,2,'#dfc499');}
  for(const x of [230,436,620,880,1062,1380,1580,1858,2058,2236])Harbour.lamp(p,x,296);
  for(let x=0;x<2340;x++){
    p.set(x,296,wood);p.set(x,297,'#ffdfa4');p.set(x,316,'#76685a');
    if(x%16!==0)p.set(x,317,'#e6c296');
    for(let y=299;y<316;y++){
      const j=Math.floor((y-299)/6),i=x+j*9,k=i/17|0;
      const base=['#c9ac88','#b99e80','#ceba97','#dcbe95'][ihash(k,j,9)*4|0];
      p.set(x,y,i%17===0||(y-299)%6===5?'#91725d':(y-299)%6===0?light(base,.32):base);
    }
  }
  for(let x=2;x<2340;x+=5){ const h=2+ihash(x,2,9)*6|0;p.rect(x,318,5,h,snow?'#d5dee2':'#548149'); }
  for(let i=0;i<18;i++)Harbour.leaves(p,Math.floor(ihash(i,8,44)*640),350,12+i%6,s,i);
}

function harbourGarden(p,s){
  for(const [x,r] of [[24,42],[222,35],[444,28],[608,31],[871,35],[1056,30],[1349,43],[1567,36],[1843,34],[2053,39],[2244,26]])Harbour.tree(p,x,295,r,s);
  for(const x of [8,43,207,242,432,602,625,865,889,1052,1080,1333,1358,1386,1564,1845,1866,2040,2066,2246])Harbour.leaves(p,x,285,14,s,x);
}

/* Display lettering in the same pixel grid as the boat. The float is the I. */
function harbourMark(){
  const p=new PB(232,62), body=new PB(232,62);
  const glyphs=[
    [30,63,115,96,96,96,115,63,30],
    [28,62,119,99,99,99,119,62,28],
    [127,127,7,14,28,56,112,127,127],
    [127,127,96,96,124,124,96,96,96],
    null,[62,127,97,112,62,7,67,127,62]
  ];
  for(const [i,rows] of glyphs.entries()){
    const x=9+i*37, y=[12,9,7,7,9,12][i];
    if(!rows){
      body.rect(x+12,y-6,4,49,'#543a32');body.rect(x+13,y-6,2,9,'#ff8c47');
      body.ellipse(x+14,y+17,11,17,'#fff5cd',(_,v)=>v<y+16?'#ef6444':v>y+26?'#35929a':'#fff5cd');
      body.rect(x+4,y+12,20,3,'#af3a37');body.rect(x+8,y+6,3,5,'#ffd697');
      continue;
    }
    rows.forEach((bits,j)=>{for(let col=0;col<7;col++)if(bits&(64>>col))body.rect(x+col*4,y+j*4,4,4,j>6?'#ffca6d':j>3?'#ffe5a2':'#fff7d1');});
  }
  for(let y=0;y<62;y++)for(let x=0;x<232;x++)if(body.has(x,y)){
    p.rect(x-3,y-3,7,12,'#193447');
  }
  for(let y=0;y<62;y++)for(let x=0;x<232;x++)if(body.has(x,y)){
    if(!body.has(x,y+1))p.rect(x,y+1,1,2,'#c77d42');
    p.set(x,y,body.get(x,y));
  }
  return p;
}

/* Cached paper theatre for the catch reveal. Empty centre for long bills & fins. */
function catchCove(){
  const p=new PB(256,62);
  for(let y=0;y<62;y++)p.rect(0,y,256,1,mix('#e9f7df','#8cc9c5',Math.floor(y/5)/12));
  for(let i=0;i<4;i++){
    const x=i*72-10;
    p.poly([[x,0],[x+19,0],[x-5,62],[x-34,62]],'#fff9d526');
  }
  for(const d of [-1,1]){
    const at=x=>d<0?255-x:x;
    for(let i=0;i<16;i++){
      const x=i*2;
      p.ellipse(at(x),61,9,4+ihash(i,d,5)*6,'#75b4ad');
      let h=8+Math.floor(ihash(i,d,6)*(32-x));
      for(let j=0;j<h;j++){
        const k=at(x+Math.floor(Math.sin(j*.31+i)*2));
        p.rect(k,61-j,2,1,i%2?'#4c9694':'#378782');
        if(j%4===0)p.line(k,61-j,k+(j%8?3:-3),59-j,'#62aba0');
      }
    }
    for(let i=0;i<7;i++){
      let x=at(i*5);
      p.ellipse(x,61,7,2+ihash(i,d,14)*5,'#497c82');
      p.ellipse(x-1,59,5,1+ihash(i,d,14)*4,'#619e9a');
    }
    for(let k=0;k<6;k++){
      const x=at(20+Math.round(ihash(k,d,4)*29)),y=9+k*6;
      p.ellipse(x,y,2,2,'#edfff1');p.ellipse(x+.5,y+.5,1,1,'#a5cecb');
    }
  }
  return p;
}

/* Brass porthole for the live portrait */
function portraitFrame(){
  const p=new PB(100,100);
  for(const [r,c] of [[49,'#422c27'],[47,'#ce8b45'],[44,'#f2ca81'],[42,'#624032'],[40,'#8fcfc6']]){
    p.ellipse(50,50,r,r,c,(_,y)=>y>59?dark(c,.13):c);
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,x=50+45*Math.cos(a),y=50+45*Math.sin(a);
    p.ellipse(x,y,2,2,'#775039');p.set(x-1,y-1,'#fff1ad');
  }
  return p;
}
