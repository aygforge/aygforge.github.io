'use strict';
/* Winter packet steamer. Native 1:1 PB plates, coordinates relative to stern.
   The quay, player boats, residents, weather and player remain in front. */
const PartyShip = (() => {
  const ink='#292438',wine='#77223c',red='#bd3343',rose='#eb6350',deep='#103d47',
    pine='#176454',green='#379265',mint='#76bd78',wood='#7c4237',oak='#aa6340',
    honey='#db8b49',bronze='#ad6235',gold='#f6bb49',ivory='#ffedbc',snow='#fffdf0',ice='#b9d7ed';
  const lamps=[rose,'#5de79a','#ffcf48','#80c9ff',ivory];
  const W=300,H=196,water=278;
  let cache=null;
  function build(){
    const p=new PB(W,H), lights=[], pennants=[];
    const r=(...a)=>p.rect(...a),l=(...a)=>p.line(...a),e=(...a)=>p.ellipse(...a);
    function trim(x,y,w,c=gold){r(x,y,w,5,ink);r(x+1,y+1,w-2,3,wood);r(x+1,y+1,w-2,2,c);r(x+2,y+1,w-4,1,ivory)}
    function post(x,y,h){r(x-2,y,5,h,ink);r(x-1,y+1,3,h-2,oak);r(x-1,y+1,1,h-2,honey);r(x-2,y+2,5,2,gold);r(x-2,y+h-4,5,2,bronze)}
    function lamp(x,y,i,kind=0){
      e(x,y,2,2,ink);e(x,y,1,1,lamps[i%5]);p.set(x,y,snow);lights.push({x,y,i,kind});
    }
    function drift(x,y,w){
      for(let i=0;i<w;i++){const n=ihash(i,x,y);let h=Math.round(1+2*vnoise(i/9,x)+n);
        r(x+i,y-h,1,h+1,ice);r(x+i,y-h,1,h,snow);if(n>.92)r(x+i,y,1,2+Math.floor(n*3),ice)}
    }
    function bow(x,y){
      p.poly([[x-6,y-4],[x,y-1],[x+6,y-4],[x+5,y+2],[x+1,y+1],[x+4,y+7],[x,y+5],[x-4,y+7],[x-2,y+1],[x-6,y+2]],wine);
      r(x-5,y-2,4,3,red);r(x+2,y-2,4,3,red);r(x-1,y-1,3,3,rose);p.set(x,y,gold)
    }
    function festoon(x,y,x2,y2,dip,flags=false){
      const w=x2-x;
      for(let i=0;i<=w;i++){
        const a=i/w,b=Math.round(y+(y2-y)*a+4*dip*a*(1-a));
        r(x+i,b,1,2,ink);
        if(i%10===5)lamp(x+i,b+3,Math.floor(i/10)+y);
        if(flags&&i%20===10)pennants.push({x:x+i,y:b+1,i})
      }
    }
    function garland(x,y,n){
      for(let j=0;j<n;j++){
        const left=x+j*32;
        for(let i=0;i<=32;i++){
          const b=y+Math.round(Math.sin(i*Math.PI/32)*6);
          r(left+i,b,1,5,deep);r(left+i,b,1,3,i%4?pine:green);if(i%3===0)l(left+i,b-1,left+i+2,b+1,mint);
          if(i%8===4)lamp(left+i,b+4,i/4|0);
        }
        bow(left,y+1);r(left-1,y+4,3,4,gold);r(left-2,y+7,5,1,ivory);p.set(left,y+8,bronze);
      }
      bow(x+n*32,y+1)
    }
    function wreath(x,y){
      for(const [a,c] of [[10,ink],[9,pine],[5,deep],[4,wine]])e(x,y,a,a,c);
      for(let i=0;i<16;i++){const a=i*Math.PI/8;e(Math.round(x+7*Math.sin(a)),Math.round(y+7*Math.cos(a)),1,2,i%4?green:rose)}
      bow(x,y-7)
    }
    function lantern(x,y){
      r(x-4,y-5,9,12,ink);r(x-3,y-4,7,9,bronze);r(x-2,y-4,5,8,gold);r(x-1,y-3,3,6,ivory);
      p.poly([[x-6,y-5],[x,y-10],[x+6,y-5]],ink);r(x-2,y-7,4,1,gold);r(x-4,y+5,9,1,gold);
      lights.push({x,y,i:2,kind:2})
    }
    // Two varnished masts, tension wires, snow-capped funnels.
    post(30,29,119);post(260,40,111);trim(22,50,17);trim(250,58,21);
    l(30,33,7,146,wood);l(260,44,290,142,wood);
    for(const x of [130,158]){
      r(x-1,44,21,43,ink);r(x+1,45,17,40,wine);r(x+3,45,9,37,red);r(x+4,47,3,33,rose);
      for(const y of [44,60,75])trim(x-3,y,25);r(x-3,40,25,5,ink);r(x,41,19,2,deep);
      r(x+1,64,17,6,ivory);r(x+2,69,16,2,bronze);drift(x-2,40,23)
    }
    r(121,84,65,22,ink);r(123,86,60,17,deep);
    for(let x=126;x<182;x+=7){r(x,86,3,17,pine);r(x,88,2,2,bronze)}
    trim(119,82,69);drift(121,82,65);
    festoon(30,39,114,68,15,true);festoon(167,52,260,44,26,true);
    // Tiered saloons. Recessed arched windows / pilasters / copper eaves.
    function cabin(x,y,w,n,roof){
      r(x,y,w,43,ink);r(x+2,y,w-4,40,wood);
      for(let k=2;k<w-3;k+=4){r(x+k,y,3,38,ivory);r(x+k+3,y,1,38,'#e4ad74')}
      for(let k=0;k<n;k++){
        const a=x+Math.round((k+.5)*w/n);
        r(a-8,y+10,17,22,wood);e(a,y+11,8,7,wood);e(a,y+12,7,6,ink);r(a-7,y+11,15,19,ink);
        e(a,y+12,5,5,gold);r(a-5,y+11,11,17,honey);r(a-4,y+11,9,14,gold);r(a-4,y+12,9,7,ivory);
        r(a,y+7,1,21,wood);r(a-6,y+13,13,2,wood);r(a-7,y+30,15,2,bronze);
        r(a-5,y+15,2,12,red);r(a+4,y+15,2,12,wine);
        lights.push({x:a,y:y+17,i:k,kind:2});
      }
      post(x+1,y,39);post(x+w-2,y,39);trim(x-4,y+35,w+8);
      p.poly([[x-8,y],[x+3,y-12],[x+w-4,y-12],[x+w+8,y]],ink);
      for(let i=1;i<11;i++){let b=6-i;r(x-b,y-i,w+2*b,1,i%3?roof:dark(roof,.3))}
      trim(x-9,y,w+18);drift(x+2,y-10,w-4);festoon(x-6,y+1,x+w+5,y+1,2)
    }
    cabin(99,108,143,6,wine);cabin(180,73,56,2,pine);
    post(208,29,35);trim(196,44,24);lantern(208,30);
    l(208,39,186,63,deep);l(208,39,229,63,deep);
    r(152,112,30,33,wine);wreath(167,129);garland(108,105,4);
    // Bowsprit, planked deck, taffrail and running lights.
    trim(7,146,283,honey);
    for(let i=9;i<290;i+=8){r(i,132,3,16,ink);r(i+1,132,1,15,ivory)}
    trim(7,131,283,oak);garland(62,131,3);garland(180,131,3);
    for(const x of [14,254,284]){post(x,111,36);lantern(x,108)}
    // Layered clinker hull with an upswept prow and brass gunwales.
    for(let x=4;x<299;x++){
      const b=Math.floor(147-18*Math.pow(x/299,10)-6*Math.pow((299-x)/299,9));
      const end=Math.min(195,Math.floor(162+(x-4)*1.9),Math.floor(129+(299-x)*1.42));
      for(let y=b;y<end;y++){
        let a=y-b,c=a<2||y>end-4?ink:a===2?ivory:a<6?gold:a<9?wood:y>=189?wine:y>=186?bronze:y>=183?gold:y>=181?ink:a<15?pine:((y-b)%5===0?dark(wine,.24):wine);
        if(a>15&&y<181&&ihash(x,y,2)>.89)c='#993241';p.set(x,y,c)
      }
      if(x%8===0)p.set(x,b+4,ivory);
    }
    for(const x of [29,50,71,92,113,188,209,230,251]){
      const y=169-(x>225?2:0);
      for(const [rad,c] of [[7,ink],[6,bronze],[5,gold],[4,deep],[3,'#397589']])e(x,y,rad,rad,c);
      l(x-2,y,x,y-2,ice);p.set(x+1,y+2,ivory);p.set(x,y-6,ivory)
    }
    trim(119,157,61);r(119,161,61,17,ink);r(121,162,57,15,pine);trim(119,176,61);
    drawText(p,'AURORA',126,162,ivory,2,deep);
    for(const x of [20,193,237]){
      e(x,146,9,9,ink);e(x,146,8,8,ivory);r(x-2,138,5,17,red);r(x-8,144,17,5,red);e(x,146,5,5,ink);e(x,146,4,4,pine)
    }
    for(let k=0;k<6;k++){e(275-k*3,146+k*4,3,3,ink);e(275-k*3,146+k*4,2,2,bronze);p.set(275-k*3,146+k*4,ivory)}
    // Hand-layered spruce: drooping tips, alternating needles, ornaments.
    const cx=72;
    post(cx,91,55);
    for(let j=4;j>=0;j--){
      const top=39+j*14,rad=13+j*6;
      for(let i=-rad;i<=rad;i++){
        let a=Math.abs(i)/rad,b=top+Math.round(31*Math.pow(a,.82)),
            bottom=top+32+Math.round(4*a+2*Math.cos(i*.7)+2*ihash(i,j,3));
        r(cx+i,b,1,bottom-b+1,deep);
        r(cx+i,b,1,bottom-b-3,i%4?pine:green);
        r(cx+i,b,1,3,i%5?green:mint);
        if(i%4===0)l(cx+i,bottom-7,cx+i+Math.sign(i)*2,bottom-4,green);
        if(ihash(Math.floor((i+60)/4),j,3)>.5)r(cx+i,b+1,1,2,ice)
      }
      for(let i=3-rad;i<rad;i+=7){let y=top+24+Math.round(6*Math.sin(2*i/rad+j));lamp(cx+i,y,(i+rad+j*3)%5,1)}
      for(let k=-j;k<=j;k+=2){let x=cx+k*5+j%2,y=top+19+(k*7+35)%10;e(x,y,3,3,ink);e(x,y,2,2,[red,gold,'#92c4dd'][Math.abs(k+j)%3]);p.set(x-1,y-1,snow)}
    }
    p.poly([[72,22],[75,31],[85,31],[77,37],[80,47],[72,41],[64,47],[67,37],[59,31],[69,31]],bronze);
    p.poly([[72,24],[75,32],[82,32],[76,37],[78,44],[72,40],[66,44],[68,37],[62,32],[70,32]],gold);
    l(72,27,72,38,ivory);l(67,33,77,33,snow);lights.push({x:72,y:34,i:2,kind:1});
    for(const [x,y,w,c] of [[57,130,12,red],[81,124,16,gold],[69,133,13,green],[92,135,11,rose]]){
      r(x,y,w,146-y,ink);r(x+1,y+1,w-2,144-y,c);r(x-1,y,w+2,3,c);r(x+(w>>1)-1,y,3,145-y,ivory);bow(x+(w>>1),y-2)
    }
    festoon(29,53,137,44,36);festoon(207,36,260,48,13);
    // Warm glows cached in staggered channels rather than radial gradients per bulb.
    const layers=Array.from({length:9},()=>mkCanvas(W,H));
    for(const q of lights){
      const {x,y,i,kind}=q,ctx=layers[kind===2?8:(kind?5+(i%3):Math.floor(x/14)%5)][1];
      const radius=kind===2?18:kind&&y<40?17:8;
      const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
      glow.addColorStop(0,ivory);glow.addColorStop(.28,(kind===2?gold:lamps[i%5])+'af');glow.addColorStop(1,'#ffbf4400');
      ctx.fillStyle=glow;ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
    }
    const flags=Array.from({length:6},(_,k)=>{
      const a=new PB(W,100);
      for(const f of [...pennants,{x:31,y:28,i:1,big:true},{x:261,y:40,i:2,big:true}]){
        const c=f.i%3===0?gold:f.i%3===1?red:green;
        if(f.big){for(let i=0;i<25;i++){let y=f.y+Math.round(2*Math.sin(i*.29-k*1.047));a.rect(f.x+i,y,1,12-(i>18?Math.min(i-18,25-i)*2:0),c);a.set(f.x+i,y,ivory);a.set(f.x+i,y+8,gold)}}
        else a.poly([[f.x-4,f.y],[f.x+4,f.y],[f.x+Math.round(3*Math.sin(k*1.047+f.i)),f.y+9]],c);
      }
      return a.canvas()
    });
    return {plate:p.canvas(),layers:layers.map(s=>s[0]),flags};
  }
  function draw(g,cam,t){
    const x=WINTER_FEST_2027_CONFIG.eventTown.berth.x+13-cam;
    if(x>LW+20||x+W<0)return;
    if(!cache)cache=build();
    const b=Math.round(Math.sin(t*1.18)*1.35),y=water-H+b;
    const night=Dayparts.cur()==='evening';
    g.save();g.translate(x,y);
    if(night){
      g.globalAlpha=.51*clamp((LW-x)/200,0,1);g.fillStyle='#151847';g.fillRect(-x,-y,LW,LH);g.globalAlpha=1
    }
    // A narrow channel of open water between the jetty and the far berth.
    for(let i=0;i<26;i++){
      g.fillStyle=i%5===0?'#49a4b5':night?'#1d405f':'#307b94';g.fillRect(-12-i,H-3+i,W+27+i*2,1)
    }
    for(let i=0;i<22;i+=2){
      g.globalAlpha=.5-i*.018;
      g.drawImage(cache.plate,0,H-4-i*3,W,3,Math.round(3*Math.sin(t*1.8+i)),H+i,W,2)
    }
    g.globalAlpha=1;g.drawImage(cache.plate,0,0);g.drawImage(cache.flags[Math.floor(t*5)%6],0,0);
    for(let i=0;i<9;i++){
      const pulse=i===8?.7:i>=5?.62+.35*Math.sin(2*t-i*1.9):.62+.33*Math.sin(1.5*t-i*1.256);
      g.globalAlpha=night?pulse:pulse*.56;g.drawImage(cache.layers[i],0,0)
    }
    for(let i=0;i<24;i++){
      g.globalAlpha=.45+.25*Math.sin(i+t*2);g.fillStyle=night&&i%3===0?'#ffc472':'#bbf1ec';
      g.fillRect(Math.round((i*43)%W+4*Math.sin(t+i)),H+2+(i*7)%15,4+i%13,1)
    }
    for(let i=0;i<5;i++){
      const k=(t*.18+i/5)%1;g.globalAlpha=.45*(1-k);g.fillStyle=ice;
      g.fillRect(135-Math.round(27*k),34-Math.round(30*k),5+Math.floor(8*k),5+Math.floor(7*k))
    }
    for(const a of [62,94,126,180,212]){
      g.fillStyle=red;
      for(let j=0;j<10;j++)g.fillRect(a+Math.round(j*.58+Math.sin(j*.45+t*2+a)*1.8),132+j,3,1)
    }
    // Gangway and moorings hinge against fixed shore coordinates.
    g.globalAlpha=1;
    for(let i=0;i<=60;i++){
      const a=i/60,xx=28-Math.round(41*a),yy=146+Math.round(a*(67-b));
      g.fillStyle=ink;g.fillRect(xx-11,yy,24,2);
      g.fillStyle=i%5?oak:honey;g.fillRect(xx-9,yy,20,2);
      for(const d of [-10,10]){
        g.fillStyle=wood;if(i%12===0)g.fillRect(xx+d-1,yy-12,3,14);
        g.fillStyle=ivory;g.fillRect(xx+d-1,yy-13,3,2)
      }
      g.fillStyle=wood;g.fillRect(-22+Math.round(34*a),199-b-Math.round((47-b)*a*a),2,3);
      g.fillStyle=ivory;g.fillRect(278+Math.round(22*a),151+Math.round((55-b)*a*(2-a)),2,3)
    }
    g.restore()
  }
  return {draw,release(){cache=null},thumbnail(){if(!cache)cache=build();return cache.url||(cache.url=cache.plate.toDataURL())}};
})();
