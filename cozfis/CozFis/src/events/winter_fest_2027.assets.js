'use strict';
/* Yılbaşı Fenerleri — PB çizimleri. Kayıt anahtarları ve Atlas yolları VC10 ile aynıdır.
   Sabit yüzeyler mevsim saatinden, oynanış RNG'sinden ve oyuncu kaydından bağımsızdır. */
const WF27_ASSETS = (() => {
  const {beam,box,panel,roof,facade,door,pane,canopy,sign}=Waterfront;
  const REG={},ink='#24233b',navy='#193955',teal='#226064',pine='#175155',fir='#29756a',mint='#78dabe',
    red='#c63b41',wine='#783043',peach='#ff7860',amber='#ef9347',gold='#ffcc65',milk='#fff3cc',
    ice='#91cce5',frost='#c6e3fa',snow='#f6fbff',blue='#508ab7',wood='#905039',oak='#613744',brass='#c78240';
  const C={night:ink,night2:navy,snow,snow2:frost,ice,ice2:blue,red,red2:wine,green:fir,green2:pine,gold,gold2:brass,wood,wood2:oak,white:snow,aur:mint,aur2:'#aa90ed'};
  function reg(id,category,screens,size,draw){return REG[id]={id,category,screens,size,draw,status:'procedural'};}
  const get=id=>Atlas.get('wf27:'+id,()=>REG[id].draw());
  const url=(id,sc)=>Atlas.url('wf27:'+id,()=>REG[id].draw(),sc||2);
  function stamp(id,cat,scene,w,h,paint){
    reg(id,cat,scene,[w,h],()=>{const p=new PB(w,h);paint(p);return p;});
  }
  function star(p,x,y,r,c=gold){
    const a=[];
    for(let k=0;k<10;k++){const t=k*Math.PI/5,s=k%2?r*.51:r;a.push([x+s*Math.sin(t),y-s*Math.cos(t)]);}
    p.poly(a,c,(_,v)=>v>y?dark(c,.18):c);p.rect(x-1,y-2,2,3,milk);
  }
  function flake(p,x,y,r,c){
    for(let k=0;k<6;k++){
      const t=k*Math.PI/3,dx=Math.sin(t),dy=Math.cos(t);
      p.line(x,y,x+r*dx,y+r*dy,c);
      for(const d of [-1,1])p.line(x+r*.56*dx,y+r*.56*dy,x+r*(.8*dx+.22*d*dy),y+r*(.8*dy-.22*d*dx),c);
    }
    p.rect(x-1,y-1,3,3,snow);
  }
  function present(p,x,y,w,h,c=red,t=gold){
    const m=x+(w>>1),b=Math.max(2,w>>2);
    box(p,x,y,w,h,c,ink);p.rect(x+w-b,y+1,b-1,h-2,dark(c,.22));
    p.rect(x+1,y+1,w-2,2,light(c,.3));p.rect(x,y+3,w,1,dark(c,.5));
    p.rect(m-(b>>1),y,b,h-1,t);p.rect(m-1,y,1,h-1,light(t,.35));
    for(const d of [-1,1]){
      p.ellipse(m+d*b*.77,y-1,b*.87,b*.72,t);
      p.ellipse(m+d*b*.83,y-1,b*.43,b*.33,dark(t,.42));
    }
    p.rect(m-1,y-2,2,3,milk);
  }
  function lantern(p,x,y,r=5){
    box(p,x-r,y-r,2*r,2*r+3,amber,ink);p.rect(x-r+2,y-r+1,2*r-4,2*r,gold);
    p.ellipse(x,y+1,r*.43,r*.81,milk);p.rect(x-r-1,y+r+2,2*r+2,3,ink);
    p.poly([[x-r-2,y-r],[x,y-r-5],[x+r+2,y-r]],navy);p.rect(x-r-1,y-r,2*r+2,1,brass);
    p.rect(x-1,y-r-5,2,2,gold);
  }
  function cup(p,x,y,r){
    for(const d of [-1,1]){
      p.ellipse(x+d*r,y-r*.2,r*.63,r*.72,amber);
      p.ellipse(x+d*r,y-r*.23,r*.39,r*.44,0);
    }
    p.rect(x-1,y,3,r+2,brass);p.ellipse(x,y,r,r*.88,amber);
    p.rect(x-r,y-r,2*r,r,gold);p.rect(x-r,y-r,2*r,1,milk);
    p.rect(x-r+1,y-r+1,1,r,milk);p.rect(x-2,y+r,5,2,gold);
    p.rect(x-r,y+r+2,2*r,2,navy);p.set(x,y,teal);
    if(r>6)flake(p,x,y-2,r*.55,navy);
  }
  function wreath(p,x,y,r){
    for(let i=0;i<16;i++){
      const a=x+Math.round(r*Math.sin(i*Math.PI/8)),b=y+Math.round(r*Math.cos(i*Math.PI/8));
      p.ellipse(a,b,r*.42,r*.44,i%2?pine:fir);
      p.set(a-1,b-1,mint);if(i%3===1)p.rect(a,b,2,2,i%2?red:gold);
    }
    for(const d of [-1,1])p.ellipse(x+d*r*.42,y+r,r*.49,r*.35,red);
    p.rect(x-1,y+r-1,2,2,gold);
  }
  function firTree(p,x,y,h,w,stage=-1){
    const back=stage===-2, vivid=stage>=0;
    const layers=h>90?8:5;
    p.rect(x-w*.10,y-h*.24,w*.2,h*.24,oak);
    for(let i=layers-1;i>=0;i--){
      const d=i/(layers-1),top=Math.round(y-h+h*d*.57),wide=Math.round(w*(.22+d*.78)),depth=Math.round(h*(.22+d*.13));
      for(let j=-wide;j<=wide;j++){
        const u=Math.abs(j/wide),wave=Math.sin(j*16/wide+i)*.05;
        const a=top+Math.round(depth*(u**.73*.72+u*.04));
        const b=top+Math.round(depth*(.97-u*.19+wave+ihash(j>>2,i,h)*.055));
        const col=back?'#264969':j<0?'#16615e':'#154655';
        p.vline(x+j,a,b,col);p.rect(x+j,b-1,1,2,back?'#203c60':'#102e43');
        const rim=Math.round((b-a)*(.26+.24*Math.sin(j*.38+i)**2));
        p.rect(x+j,a,1,rim,back?'#5281a4':j<0?'#388879':'#246765');
        if(!vivid||u>.5||i===0){
          const t=Math.floor(depth*(.055+.055*Math.cos(j*.28+i)**2));
          p.rect(x+j,a-1,1,t+2,back?'#779bbb':ice);
          if(!back)p.rect(x+j,a-1,1,t,j<0?snow:frost);
        }
        if(!back&&Math.abs(j)%4===0)p.line(x+j,b-4,x+j+Math.sign(j)*3,b-1,'#297267');
      }
    }
  }
  function globe(p,x,y,r,c){
    p.rect(x-1,y-r-1,2,2,brass);p.ellipse(x,y,r,r,dark(c,.25));p.ellipse(x-.5,y-1,r*.84,r*.74,c);p.set(x-1,y-2,milk);
  }
  function ribbon(p,x,y,w,sag,step,endY=y){
    for(let i=0;i<=w;i++){
      const h=y+Math.round(Math.sin(i*Math.PI/w)*sag+(endY-y)*i/w);
      p.set(x+i,h,ink);
      if(i%step===Math.floor(step/2)){
        p.rect(x+i,h,1,3,navy);
        globe(p,x+i,h+4,2,[gold,peach,mint,milk][Math.floor(i/step)%4]);
      }
    }
  }
  function holidayTree(p,stage){
    firTree(p,88,216,191,80,stage);
    beam(p,65,200,46,16,wood);beam(p,62,197,52,6,brass);
    for(let i=0;i<5;i++){
      const y=61+i*26,w=14+i*12;
      if(stage>=2)ribbon(p,88-w,y,w*2,8+i*2,10);
      if(stage>=1)for(let j=-i-1;j<=i+1;j++){
        const x=88+j*10+(i%2?3:-2),v=y-6+Math.round(10*(1-(j/(i+1))**2));
        if((i+j)%2===0||stage>=3)globe(p,x,v,3,[red,gold,'#7ed1fe','#fc779c'][Math.abs(i*2+j)%4]);
      }
      if(stage>=3&&i>0)for(const d of [-1,1])lantern(p,88+d*(w-5),y+11,4);
    }
    if(stage===4){
      star(p,88,19,18,amber);star(p,88,18,14,gold);
      for(const [x,y,w,c] of [[39,194,24,red],[55,201,18,teal],[110,192,24,teal],[126,200,21,red],[100,203,15,peach]])present(p,x,y,w,218-y,c);
    }
    p.outline(null,.36);
  }
  for(let i=0;i<5;i++)stamp('wf27_tree_s'+i,'tree',['winter_town','tree_panel'],176,222,p=>holidayTree(p,i));

  // Tahta işçiliği ve vitrinler ana kasaba ile aynı çiziciyi kullanır.
  function drift(p,x,y,w,n=4){
    for(let j=0;j<w;j++){
      const a=Math.round(n*(.8+.22*Math.cos(j*.23)+.12*Math.sin(j*.7)));
      p.rect(x+j,y-a,1,a+2,ice);p.rect(x+j,y-a,1,a,snow);
      if(j%23===6||j%19===15)p.rect(x+j,y,2,2+(j%5),frost);
    }
  }
  function roofSnow(p,y,h,k){
    for(let i=0;i<h;i++){
      const a=Math.round(k*(1-i/h));
      for(const x of [a,p.w-a-4])p.rect(x,y+i,4,2,i%3?frost:snow);
    }
    drift(p,k-2,y,p.w-k*2+4,5);drift(p,1,y+h,p.w-2,4);
  }
  function baubleShop(p,office){
    const c=office?teal:wine,m=office?'#6696aa':'#da8455',cx=p.w/2;
    const q=new PB(p.w,296);
    beam(q,121,135,14,40,wood);beam(q,118,132,20,6,oak);drift(q,118,132,20);
    facade(q,m,172,c);roof(q,143,30,office?'#255779':'#a43a42',30);roofSnow(q,143,30,30);
    door(q,cx,218,32,c);canopy(q,2,187,p.w-4,13,office?'#298475':red);drift(q,8,187,p.w-16);
    for(const d of [-1,1]){
      const x=cx+d*50;
      pane(q,x-24,206,48,72,c,office?'#ffb762':'#ffd28a');
      beam(q,x-19,244,38,5,wood);
      if(office){
        for(let j=0;j<3;j++){
          present(q,x-16+j*11,232,10,11,[wine,teal,red][j]);
          box(q,x-17+j*12,251,11,15,'#b87644',oak);q.rect(x-14+j*12,254,5,3,milk);
        }
        const a=x-10;q.rect(a,215,20,12,milk);q.line(a,215,x,222,wood);q.line(x,222,a+9,215,wood);
      }else{
        wreath(q,x,228,9);for(let i=-1;i<=1;i++)globe(q,x+11*i,258,5,[red,teal,'#9060ac'][i+1]);
      }
      drift(q,x-25,275,50,3);lantern(q,cx+d*23,217);
      panel(q,x-22,281,44,13,c);
    }
    q.ellipse(cx,147,27,19,ink);q.ellipse(cx,147,25,17,office?pine:wine);q.ellipse(cx,147,22,15,milk);
    if(office)present(q,cx-11,143,22,16,red);else{q.ellipse(cx,147,15,14,teal);flake(q,cx,147,11,frost);}
    ribbon(q,8,176,36,6,9);ribbon(q,q.w-44,176,36,6,9);
    p.blit(q,0,p.h-296);
  }
  function notice(p,tour){
    const x=p.w/2,c=tour?navy:teal;
    for(const u of [10,p.w-20]){
      beam(p,u,38,10,p.h-38,wood);beam(p,u-3,p.h-15,16,15,c);
    }
    box(p,11,45,p.w-22,68,wood,ink,2);box(p,16,51,p.w-32,55,tour?'#243e60':'#ad7041',oak,2);
    if(tour){
      cup(p,x,72,17);
      for(const d of [-1,1]){
        const a=x+d*33;
        p.poly([[a-11,51],[a+11,51],[a+11,95],[a,87],[a-11,95]],red);
        p.rect(a-9,52,2,39,gold);p.rect(a+7,52,2,39,gold);star(p,a,69,8);
      }
    }else for(let i=0;i<6;i++){
      const a=23+i%3*25,b=55+Math.floor(i/3)*24;
      box(p,a,b,22,21,i%2?milk:frost,oak);p.rect(a+9,b+1,3,3,red);
      p.rect(a+4,b+7,14,2,wood);p.rect(a+4,b+11,10-i%3,1,wood);
      p.rect(a+4,b+14,8,1,wood);p.ellipse(a+16,b+16,3,3,i%2?teal:red);
    }
    beam(p,7,105,p.w-14,8,c);drift(p,9,106,p.w-18,2);
    roof(p,16,26,c,43);roofSnow(p,16,26,43);
    p.ellipse(x,18,17,14,ink);p.ellipse(x,18,15,12,c);
    if(tour)star(p,x,18,11);else{p.rect(x-9,12,18,12,milk);p.line(x-9,12,x,19,oak);p.line(x,19,x+9,12,oak);}
    for(const u of [8,p.w-8])lantern(p,u,56,5);
  }
  function gate(p){
    for(const x of [10,96]){
      beam(p,x,37,14,115,wood);panel(p,x+2,67,10,65,wine);beam(p,x-4,135,22,17,navy);
      lantern(p,x+7,66,7);
    }
    roof(p,20,25,'#993d47',38);roofSnow(p,20,25,38);
    wreath(p,60,20,13);ribbon(p,22,54,76,9,10);
    beam(p,56,92,8,60,wood);
    p.poly([[35,103],[47,92],[84,92],[84,114],[47,114]],teal);
    p.rect(47,101,26,4,milk);p.poly([[44,103],[54,95],[54,111]],milk);drift(p,46,92,38);
  }
  function dock(p){
    p.rect(0,119,210,31,'#4884a6');
    for(let i=0;i<43;i++)p.rect((i*71)%204,121+i%27,7,1,ice);
    for(let i=0;i<7;i++){beam(p,7+i*22,92,7,48,wood);drift(p,6+i*22,92,9);}
    beam(p,0,109,158,13,wood);beam(p,0,104,158,7,teal);drift(p,0,104,158);
    for(const x of [18,120]){
      beam(p,x,24,10,80,oak);lantern(p,x+5,65,6);
    }
    beam(p,10,23,128,10,teal);drift(p,8,23,132);
    ribbon(p,29,34,91,14,12);
    p.rect(174,49,3,62,oak);
    p.poly([[171,54],[171,101],[143,101]],milk);p.poly([[180,63],[180,101],[201,101]],red);
    p.poly([[137,105],[209,105],[198,121],[149,121]],navy);p.rect(141,108,63,3,amber);
    p.rect(174,50,14,6,red);
  }
  const buildings={gate:[120,152,gate],board:[120,142,p=>notice(p,false)],shop:[166,174,p=>baubleShop(p,false)],
    tournament:[134,148,p=>notice(p,true)],office:[166,174,p=>baubleShop(p,true)],dock:[210,150,dock]};
  for(const [id,[w,h,f]] of Object.entries(buildings))stamp('wf27_bld_'+id,'town_building',['winter_town'],w,h,f);
  stamp('wf27_lamp','town_decor',['winter_town'],20,85,p=>{
    beam(p,8,19,5,66,navy);beam(p,4,75,13,10,teal);lantern(p,10,14,7);drift(p,4,7,12,3);wreath(p,10,34,5);
  });
  stamp('wf27_snowman_big','town_decor',['winter_town'],43,56,p=>{
    for(const d of [-1,1]){p.line(21,36,21+d*20,25,wood);p.line(21+d*16,28,21+d*17,22,wood);}
    for(const [y,r] of [[40,15],[20,10]]){
      p.ellipse(21,y,r,r,blue);p.ellipse(21,y-1,r-1,r-1,frost);p.ellipse(19,y-3,r-3,r-3,snow);
    }
    beam(p,10,10,22,4,navy);p.rect(14,1,14,10,ink);p.rect(14,7,14,3,red);
    for(const x of [17,24])p.rect(x,17,2,3,ink);
    p.poly([[20,20],[31,22],[20,24]],amber);p.rect(11,26,20,4,red);p.rect(14,29,5,11,wine);
    for(const y of [34,40,46])p.ellipse(22,y,2,2,ink);
  });
  stamp('wf27_signpost','town_decor',['town'],44,72,p=>{
    beam(p,19,18,7,54,wood);beam(p,14,65,17,7,navy);
    p.poly([[1,9],[32,9],[44,21],[32,34],[1,34]],ink);
    p.poly([[3,11],[31,11],[41,21],[31,32],[3,32]],teal);drift(p,1,9,31);
    flake(p,14,21,8,frost);p.poly([[28,14],[36,21],[28,28]],gold);lantern(p,22,43,4);
  });

  // Arka plan ve ışık katmanları yalnız ilk gösterimde üretilir.
  const layer=(key,w,h,fn)=>Atlas.get('wf27:layer:'+key,()=>{const p=new PB(w,h);fn(p);return p;});
  function nightSky(g,w,h,t){
    g.drawImage(layer('sky'+h,w,h,p=>{
      const cols=['#101d40','#233666','#54518b','#d7868b'];
      for(let y=0;y<h;y++){
        const k=Math.min(2.99,y*3.95/h),i=Math.floor(k);
        p.rect(0,y,w,1,mix(cols[i],cols[i+1],k-i));
      }
      for(let i=0;i<126;i++)p.set(ihash(i,8,1)*w,ihash(i,1,7)*h*.65,i%3?ice:snow);
      for(const [r,c] of [[37,'#314275'],[28,'#454e80'],[21,'#62608e'],[17,'#ffe4ad'],[15,milk]])p.ellipse(512,78,r,r,c);
      for(const [x,y] of [[502,77],[519,83],[517,87],[508,69]])p.ellipse(x,y,2,2,'#ffe8bd');
    }),0,0);
    for(let i=0;i<14;i++){
      const x=30+i*43,y=32+(i*59)%68;g.globalAlpha=.65+.31*Math.sin(i*2+t*1.35);
      g.fillStyle=milk;g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3);
    }g.globalAlpha=1;
  }
  function aurora(g,w,y0,t){
    for(let j=0;j<2;j++){
      const a=layer('veil'+j,w+70,106,p=>{
        const palette=Array.from({length:24},(_,i)=>mix(j?'#836ad2':'#209da4',j?'#e69ff2':'#8fffcf',i/24)+(8+i*5).toString(16).padStart(2,'0'));
        for(let x=0;x<p.w;x++){
          const wave=Math.sin(x/100+j)*15+Math.cos(x/41+j)*8;
          const y=67+Math.round(wave),h=22+Math.floor(vnoise(x*.025,5)*19+vnoise(x*.32,83)*8);
          for(let k=0;k<h;k++)p.set(x,y-k,palette[Math.floor((1-k/h)**1.5*(17+5*Math.cos(x/27)))]);
        }
      });
      g.globalAlpha=j?.58:.86;g.drawImage(a,-35+Math.round(31*Math.sin(t*.075+j)),y0-35+Math.round(4*Math.sin(t*.21+j*3)));
    }g.globalAlpha=1;
  }
  function snowfall(g,w,h,t){
    g.fillStyle=snow;
    for(let i=0;i<68;i++){
      const x=(i*89+Math.sin(t*.65+i)*11+w)%w,y=(i*41+t*(8+i%5*4))%h;
      g.globalAlpha=.36+i%4*.14;g.fillRect(Math.round(x),Math.round(y),i%5?1:2,i%5?1:2);
    }g.globalAlpha=1;
  }
  function hills(p,town){
    const base=p.h;
    for(let i=0;i<2;i++){
      for(let x=0;x<p.w;x++){
        const a=x+i*251,tri=1-Math.abs((a%173)/86.5-1),f=fbm(x*.049,60+i,4);
        const y=base-Math.round((town?96:46)+(town?60:62)*tri+f*28-i*32);
        const col=i?'#2e4870':'#526299',lit=a%173<87;
        p.vline(x,y,base,lit?col:i?'#213b62':'#3b5184');
        const cap=Math.max(0,Math.round(tri*36-17+7*Math.sin(a*.32)+5*f));
        if(cap)p.rect(x,y,1,cap,lit?(i?'#97bdda':'#e6deec'):(i?'#6991bb':'#9aaad5'));
      }
    }
    for(let i=0;i<p.w/9;i++){
      const h=15+Math.floor(ihash(i,3,91)*36);firTree(p,i*9,base-(town?49:6),h,h*.28,-2);
    }
    for(let i=0;i<p.w/41;i++){
      const x=i*41+3,y=base-(town?49:9)-(ihash(i,4,9)*17|0);
      p.rect(x,y,26,22,'#344567');p.poly([[x-4,y],[x+10,y-12],[x+20,y-12],[x+30,y]],'#93b9d8');
      for(let j=0;j<3;j++)p.rect(x+4+j*7,y+4,3,4,(i+j)%4?'#ffce87':'#557795');
    }
    if(!town)p.rect(0,base-6,p.w,6,'#8fbad8');
  }
  stamp('wf27_town_far','background',['winter_town'],800,210,p=>hills(p,true));
  stamp('wf27_bay_far','background',['winter_bay'],760,140,p=>hills(p,false));
  function street(g,cam,G){
    const a=layer('street',1400,288,p=>{
      p.rect(0,127,1400,111,'#759ac2');
      for(let i=0;i<1400;i++){
        const top=163+Math.round(Math.cos(i/63)*5+Math.sin(i/21)*3);
        p.vline(i,top,287,frost);p.rect(i,top,1,6,snow);
        if(i%17<6)p.set(i,134+(i*67%21),ice);
      }
      for(const [x,h] of [[20,131],[152,113],[198,85],[317,89],[530,121],[572,84],[738,98],[766,132],[938,82],[1124,142],[1156,94],[1377,98]])firTree(p,x,176,h,h*.31);
      for(const y of [145,162]){beam(p,0,y,1192,7,wood);drift(p,0,y,1192,3);}
      for(let x=2;x<1192;x+=48){beam(p,x,137,8,41,oak);drift(p,x-2,137,12,4);}
      for(let x=0;x<1400;x++){
        const y=173+Math.round(2*Math.sin(x*.07)+3*Math.sin(x*.025));
        p.vline(x,y,181,snow);
        for(let j=0;j<4;j++){
          const b=182+j*6,dx=x+j*11;
          p.rect(x,b,1,5,dx%23===0?'#7195bd':ihash(dx/23|0,j,13)<.4?'#92b5d4':'#a6c3df');
          p.set(x,b,frost);
        }
        p.rect(x,206,1,3,snow);
      }
      for(let i=0;i<200;i++)p.rect(ihash(i,20,8)*1398,211+i%23,3+i%7,1,i%3?snow:'#a2c9e2');
      for(const [x,w] of [[70,68],[250,66],[420,94],[640,104],[850,72],[1020,90],[1290,108]])p.ellipse(x,178,w,6,'#7095b7');
      for(const [x,w] of [[0,159],[159,163],[322,195],[517,123],[640,120],[760,171],[931,191],[1122,159],[1281,119]]){
        const y=x===517||x===640?18:33;
        ribbon(p,x,y,w,20,13,x+w===517||x+w===640?18:33);
      }
    });
    g.drawImage(a,-cam,G-178);
  }
  function iceWater(g,w,surf,h,t,idx){
    g.drawImage(layer('water'+idx,w,h-surf,p=>{
      const top=['#418aab','#43759b','#39699b'][idx];
      for(let j=0;j<p.h;j++)p.rect(0,j,w,1,mix(top,'#142852',Math.sqrt(j/p.h)));
      for(let i=0;i<190;i++){
        const x=ihash(i,31,36)*w,y=ihash(i,7,2)**2*95;
        p.rect(x,y,2+i%13,1,y<15?'#639fbe':'#315681');
      }
    }),0,surf);
    for(let i=0;i<55;i++){
      const y=i%26*3,x=(i<26?512:idx===1?434:idx===0?401:369)+Math.round(Math.sin(t*1.12+i*51)*(8+y*.39));
      g.fillStyle=i<26?milk:idx===1?gold:mint;g.globalAlpha=.45*(1-y/80);g.fillRect(x,surf+y,4+i%14,1);
    }
    g.globalAlpha=.8;g.fillStyle=ice;
    for(let x=0;x<w;x+=9)g.fillRect(x,surf+Math.round(Math.sin(x*.037+t)),9,1);
    g.globalAlpha=1;
  }
  function bayLand(g,n,t){
    const a=layer('coast'+n,640,162,p=>{
      if(n===0){
        for(const x of [359,391,421]){
          const y=x===391?124:132,c=x===391?'#316274':'#90504c';
          box(p,x,y,28,159-y,c,navy);
          for(let j=y+3;j<156;j+=4)p.rect(x+1,j,26,1,dark(c,.22));
          p.rect(x+18,y-15,5,13,oak);p.rect(x+17,y-16,7,2,snow);
          p.poly([[x-4,y],[x+14,y-14],[x+32,y]],navy);
          p.poly([[x-3,y-2],[x+14,y-16],[x+31,y-2]],snow);
          p.poly([[x+3,y-2],[x+14,y-11],[x+25,y-2]],c);
          p.rect(x+12,y-6,4,4,gold);p.rect(x-3,y,34,2,ice);
          box(p,x+3,y+6,10,11,gold,navy);p.rect(x+7,y+6,1,10,wood);p.rect(x+4,y+10,8,1,wood);
          box(p,x+16,137,9,20,oak,navy);p.rect(x+18,139,5,5,amber);p.set(x+22,149,milk);
        }
        for(let i=0;i<5;i++)firTree(p,460+14*i,159,40+i%3*14,15);
        p.ellipse(423,160,93,6,frost);
        for(let i=0;i<3;i++){
          const x=554+33*i;p.rect(x,105-i*6,2,47+i*6,oak);p.poly([[x-2,111],[x-2,143],[x-19,143]],milk);
          p.poly([[x-21,145],[x+16,145],[x+7,155],[x-13,155]],navy);
          p.poly([[x+2,117],[x+2,143],[x+13,143]],i%2?red:ice);
          p.rect(x+1,106-i*6,7,3,red);p.rect(x-17,146,30,2,brass);
          p.rect(x-13,156,23,1,ice);p.rect(x-8,159,17,1,blue);
        }
      }else if(n===1){
        for(const x of [390,477,486,499,516])firTree(p,x,153,50+x%37,18);
        p.ellipse(445,161,102,19,'#314769');p.ellipse(445,151,93,9,frost);
        const x=434;
        for(let j=0;j<85;j++){
          const w=9+(j/11|0),c=Math.floor(j/17)%2?red:milk;
          p.rect(x-w,63+j,2*w,1,c);p.rect(x+Math.floor(w*.3),63+j,Math.ceil(w*.7),1,dark(c,.26));
        }
        for(const y of [72,98,123])box(p,x-5,y,7,10,gold,navy,2);
        beam(p,x-19,61,38,6,navy);box(p,x-12,42,24,20,gold,ink,2);
        p.rect(x-7,44,14,15,milk);p.poly([[x-18,42],[x,28],[x+18,42]],wine);p.rect(x-1,24,2,8,gold);
        p.rect(x-10,40,20,2,snow);
        for(let j=-18;j<=18;j+=6)p.rect(x+j,55,1,7,navy);
        p.rect(x-18,55,37,1,navy);p.rect(x-19,60,38,1,frost);
        for(let j=0;j<12;j++)p.rect(x-7+j%4*3,70+j*6,3,1,'#ac613945');
        p.rect(451,125,35,24,red);p.poly([[446,125],[469,109],[492,125]],snow);
        for(const u of [455,468,478])box(p,u,130,8,10,gold,ink);
      }else{
        for(let i=0;i<5;i++){
          const x=395+i*57,y=25+Math.abs(i-2)*29;
          p.poly([[x-42,162],[x-18,y+28],[x,y],[x+13,y+32],[x+39,162]],'#7497cd');
          p.poly([[x-42,162],[x-18,y+28],[x,y],[x-11,135]],frost);
          p.poly([[x-11,135],[x,y],[x+13,y+32]],'#8bdaeb');
          p.poly([[x-35,162],[x+13,y+32],[x+27,162]],blue);
          p.line(x-18,y+28,x,y,snow);p.line(x+3,y+32,x-10,129,'#bef5fa');
          for(let k=0;k<5;k++){
            const yy=y+40+k*9,dx=x-18+k*2;
            p.line(dx,yy,dx+6,yy-9,ice);
          }
        }
        for(let i=0;i<16;i++)p.ellipse(347+i*20,159-i%4,25,5,i%2?ice:frost);
        star(p,365,44,12,milk);p.rect(365,25,1,38,snow);
      }
    });
    g.drawImage(a,0,74);
    if(n===1){
      const d=Math.round(16*Math.sin(t*.4));g.globalAlpha=.16;g.fillStyle=milk;g.beginPath();
      g.moveTo(434,126);g.lineTo(299,95+d);g.lineTo(299,125+d);g.fill();g.globalAlpha=1;
    }
  }
  function shore(p,n){
    // y=140: ayak çizgisi. Sağ taraf şamandıra için açık kalır.
    if(n===0){
      for(const x of [9,64,119,174,229]){
        beam(p,x,144,11,79,wood);beam(p,x-2,161,15,7,navy);p.rect(x-2,156,15,3,oak);
        if(x<229)for(let i=0;i<5;i++)p.line(x+3,153+i,x+58,202+i,i===0?brass:oak);
        for(let j=166;j<218;j+=7){p.rect(x+1,j,2,4,'#b37350');p.rect(x+6,j-4,1,7,oak);}
        p.rect(x,213,11,10,'#214168');p.rect(x+1,203,9,14,'#345470');p.rect(x+4,221,13,1,'#5699ac');p.rect(x-5,211,20,1,ice);p.rect(x+4,214,19,1,blue);
      }
      beam(p,0,140,260,15,wood);beam(p,0,141,260,5,brass);drift(p,0,140,260);
      for(let x=0;x<257;x+=17){p.rect(x,146,1,7,oak);p.set(x+3,148,milk);}
      for(let x=4;x<176;x+=42){beam(p,x,100,7,40,wood);drift(p,x-1,99,10);if(x<130)ribbon(p,x+7,104,35,9,9);}
      beam(p,25,50,9,91,oak);beam(p,25,50,41,6,wood);drift(p,23,50,45);
      p.rect(55,55,2,15,ink);lantern(p,56,78,8);present(p,104,118,22,19,red);
      for(let j=0;j<8;j++){p.rect(20+j*30,155,2,j%4*4+5,ice);p.rect(21+j*30,155,1,j%4*4+2,snow);}
    }else{
      for(let x=0;x<258;x++){
        const top=x<240?140:140+(x-240)*2;
        p.vline(x,top,p.h-1,n===1?'#395972':'#30456b');
        const ledge=top+Math.round(24+vnoise(x*.049,123)*24+Math.sin(x*.14)*5);
        p.vline(x,top,ledge+6,n===1?'#476b8b':'#32497b');
        p.vline(x,top,ledge,n===1?'#76aaca':'#577faf');
        const rim=top+9+Math.round(vnoise(x*.1,334)*7);
        p.vline(x,top,rim,ice);p.rect(x,top-3,1,8,snow);
        if(x%9<3&&x<236){
          const len=6+(ihash(x/9|0,12,23)*17|0);
          p.rect(x,rim-1,1,len-(x%9)*2,x%9?frost:snow);
        }
        if(x%7===0)p.set(x,ledge-3,ice);
      }
      for(let i=0;i<23;i++){
        const x=i*11,y=195+Math.round(Math.sin(i*1.2)*7),c=n===1?'#304b6a':'#243b69';
        p.poly([[x-21,p.h],[x,y],[x+14,p.h]],c);
        p.line(x-9,y+13,x,y,n===1?'#537992':'#446998');
      }
      if(n===1){
        for(const x of [10,64,110])firTree(p,x,136,130-x*.41,39-x*.08);
        for(const x of [31,114,155]){
          beam(p,x,94,6,46,oak);lantern(p,x+3,88,7);drift(p,x-3,80,12);
        }
        ribbon(p,36,99,79,12,9);ribbon(p,120,99,35,12,9);
      }else{
        for(let i=0;i<7;i++){
          const x=10+i*20,y=34+Math.floor(37*Math.sin(i*1.5)+i*9);
          p.poly([[x-16,140],[x-9,y+15],[x,y],[x+12,y+19],[x+21,140]],'#45769b');
          p.poly([[x-10,140],[x,y],[x+12,y+19],[x+5,140]],'#64c7cf');
          p.poly([[x-9,y+15],[x,y],[x+12,y+19],[x,y+32]],'#adffed');p.line(x,y+32,x+4,137,ice);
        }
        for(let i=0;i<8;i++)p.ellipse(9+i*20,134,19,7,i%2?frost:snow);
        lantern(p,147,124,7);
      }
    }
  }
  for(let i=0;i<3;i++)stamp('wf27_bay_spot'+i,'fishing_spot',['winter_bay'],282,278,p=>shore(p,i));
  // Cephelerdeki küçük motiflerin arayüz ve ev eşyası ölçüleri.
  function miniature(p,x,y,r){
    for(let i=2;i>=0;i--){
      const h=r*(.6+i*.2),v=y-r*(1.7-i*.49);
      p.poly([[x,v],[x-h,v+r*.85],[x+h,v+r*.85]],i===1?fir:pine);
      p.line(x-h,v+r*.85,x-h*.35,v+r*.3,ice);
      p.rect(x+i-1,v+r*.68,2,1,i===1?gold:peach);
    }
    p.rect(x-1,y,3,2,wood);star(p,x,y-r*1.6,r*.34);
  }
  const ICON_FN={
    wf27_snowflake:p=>{p.ellipse(8,8,6,6,blue);p.ellipse(8,8,5,5,ice);flake(p,8,8,7,snow);p.set(8,8,teal);},
    wf27_gate:p=>{
      for(const x of [2,12]){p.rect(x,5,2,10,oak);p.rect(x,5,1,9,wood);p.rect(x-1,12,4,2,navy);}
      p.poly([[1,6],[8,1],[15,6]],red);p.rect(1,5,14,2,wine);p.rect(1,4,14,1,snow);
      wreath(p,8,6,2.6);p.rect(5,11,6,2,gold);p.poly([[10,9],[14,12],[10,14]],gold);
    },
    wf27_board:p=>{
      p.rect(3,10,2,5,wood);p.rect(11,10,2,5,wood);box(p,1,3,14,10,teal,oak);p.rect(1,2,14,2,snow);
      for(const x of [3,9]){p.rect(x,5,4,6,milk);p.set(x+1,5,red);p.rect(x+1,7,2,1,wood);}
    },
    wf27_shop:p=>{
      box(p,2,5,12,10,gold,oak);p.rect(6,8,4,7,wine);p.set(8,11,milk);
      p.poly([[1,6],[4,2],[12,2],[15,6]],red);p.rect(4,2,8,1,snow);
      for(let i=0;i<7;i++){const c=i%2?milk:red;p.rect(1+i*2,5,2,3,c);p.rect(1+i*2,7,2,1,dark(c,.24));}
    },
    wf27_tree:p=>miniature(p,8,13,6.6),
    wf27_trophy:p=>cup(p,8,7,4),
    wf27_gift:p=>present(p,2,5,12,10),
    wf27_bay:p=>{
      p.ellipse(8,10,7,5,blue);p.poly([[1,10],[5,4],[11,10]],ice);p.line(2,8,5,4,snow);
      p.rect(9,4,4,7,milk);p.rect(9,7,4,2,red);p.rect(9,4,4,2,amber);
      p.poly([[7,4],[11,1],[15,4]],wine);p.rect(3,11,6,1,frost);p.rect(8,13,4,1,ice);
    },
    wf27_ornament:p=>{p.rect(6,1,4,4,brass);globe(p,8,9,5.6,red);for(let i=-4;i<=4;i++)p.set(8+i,10-Math.abs(i%3-1),gold);p.rect(5,6,2,2,milk);},
    wf27_star:p=>{star(p,8,8,7.6);p.line(8,8,12,12,amber);p.line(8,2,8,7,milk);},
    wf27_quest:p=>{
      box(p,3,2,10,12,milk,brass);p.rect(5,1,6,3,wine);p.rect(6,1,4,1,red);
      p.rect(5,5,6,1,wood);p.line(5,9,7,11,fir);p.line(7,11,11,7,fir);p.line(7,10,10,7,fir);
    },
    wf27_collection:p=>{
      box(p,2,2,12,13,navy,ink);p.rect(3,2,2,12,red);p.rect(5,13,8,1,milk);
      p.ellipse(9,8,3,2,ice);p.poly([[11,8],[14,5],[14,11]],mint);p.set(7,7,ink);p.rect(7,4,4,1,gold);
    },
    wf27_hub:p=>{p.ellipse(8,8,7,7,teal);p.ellipse(8,8,6,6,navy);lantern(p,8,8,3);p.set(3,9,mint);p.set(13,6,mint);},
    wf27_lock:p=>{box(p,4,2,8,8,frost,blue);p.rect(6,4,4,4,navy);box(p,2,7,12,8,gold,brass);p.rect(3,8,10,1,milk);p.rect(7,10,2,3,oak);},
    wf27_rod_candy:p=>{
      p.line(13,2,14,10,blue);p.rect(13,9,2,3,red);
      for(let i=0;i<13;i++)p.rect(1+i,13-i,2,2,i<4?pine:i%4<2?red:snow);
      p.ellipse(7,11,2.6,2.6,amber);p.ellipse(7,11,1.6,1.6,navy);p.set(6,10,snow);
    },
    wf27_scarf:p=>{
      p.rect(4,6,4,8,wine);p.rect(9,6,4,7,red);
      for(const x of [4,9]){p.rect(x,10,4,1,milk);p.rect(x,13,1,2,gold);p.rect(x+2,13,1,2,gold);}
      p.ellipse(8,5,7,3,red);p.ellipse(8,4,5,1.6,wine);p.rect(9,5,2,3,milk);p.rect(4,6,2,1,peach);
    }
  };
  for(const k in ICON_FN){ic(k,ICON_FN[k]);reg(k,'icon',['ui'],[16,16],()=>iconPB(k));}

  function carpet(p,w,y,h){
    for(let i=0;i<h;i+=3)p.rect(0,y+i,w,2,milk);
    for(const [d,c] of [[0,wine],[1,red],[3,gold],[4,pine]]){
      p.rect(3+d,y+d,w-6-d*2,h-d*2,c);
    }
    const v=y+h/2;
    for(let x=w<42?w/2:w/2%18+18;x<w-8;x+=18){
      p.poly([[x-7,v],[x,v-5],[x+7,v],[x,v+5]],fir);
      p.line(x-4,v,x,v-3,mint);p.line(x,v+3,x+4,v,mint);
      if(x===w/2)flake(p,x,v,7,snow);else star(p,x,v,3);
    }
    for(let x=6;x<w-5;x+=5){p.set(x,y+2,milk);p.set(x,y+h-3,milk);}
  }
  const rug=()=>layer('rug',170,30,p=>carpet(p,170,0,30));
  const DECOR_FN={
    wf27_wall_wreath:p=>{wreath(p,16,15,10);for(const d of [-1,1])p.line(16,25,16+d*5,30,red);},
    wf27_snowman:p=>{
      for(const d of [-1,1]){p.line(16,23,16+d*13,15,wood);p.line(16+d*10,17,16+d*10,14,wood);}
      for(const [y,r] of [[22,9],[11,6]]){
        p.ellipse(16,y,r,r,ice);p.ellipse(15,y-1,r-1,r-1,snow);
      }
      p.rect(10,15,12,3,red);p.rect(19,16,3,7,wine);p.rect(19,20,3,1,gold);
      p.rect(11,2,10,5,navy);p.rect(11,5,10,2,red);p.rect(8,7,16,2,ink);p.rect(18,5,2,2,gold);
      for(const x of [13,17])p.rect(x,10,2,2,ink);p.line(15,13,10,14,amber);p.rect(15,13,2,1,amber);
      for(const y of [20,24,28])p.rect(15,y,2,2,navy);
    },
    wf27_holiday_lantern:p=>{
      lantern(p,16,17,9);p.rect(13,1,6,3,brass);p.rect(11,16,10,1,amber);
      p.rect(15,9,2,19,brass);p.rect(6,29,20,2,wood);p.rect(7,28,18,1,gold);
      p.ellipse(9,9,4,2,fir);p.rect(11,7,3,3,red);
    },
    wf27_winter_rug:p=>carpet(p,32,6,20),
    wf27_snow_globe:p=>{
      p.ellipse(16,14,13,13,frost);p.ellipse(16,14,12,12,blue);p.ellipse(16,14,11,11,navy);
      p.ellipse(16,21,9,3,snow);miniature(p,16,19,6);
      for(const [x,y] of [[9,12],[21,9],[14,6],[23,16],[8,16]])p.set(x,y,snow);
      p.line(6,12,10,6,snow);box(p,6,25,20,6,wood,oak);p.rect(7,25,18,1,gold);p.rect(12,27,8,2,brass);
    },
    wf27_ice_lantern_figurine:p=>{
      p.poly([[4,26],[6,10],[16,1],[26,10],[28,26]],blue);
      p.poly([[6,10],[16,1],[26,10],[16,14]],frost);
      p.poly([[6,10],[16,14],[16,26],[6,26]],ice);p.line(16,14,16,26,snow);
      p.poly([[10,21],[16,10],[22,21],[16,26]],gold);star(p,16,19,5,milk);
      box(p,3,26,26,5,teal,navy);p.rect(5,26,22,2,mint);
    },
    winter_2027_tournament_trophy:p=>{
      cup(p,16,13,9);box(p,6,25,20,6,navy,ink);p.rect(10,26,12,3,brass);p.rect(11,26,10,1,milk);
      p.line(8,5,23,5,milk);p.rect(15,20,3,4,amber);
    },
    winter_2027_tree_memento:p=>{
      miniature(p,16,23,11);box(p,5,25,22,6,wood,oak);p.rect(6,25,20,2,frost);p.rect(12,27,8,2,gold);
      for(const [x,y] of [[12,14],[19,16],[16,10],[9,21],[21,22]])globe(p,x,y,1.6,y%3?red:gold);
    },
    winter_2027_golden_gift_decoration:p=>{
      present(p,3,10,26,20,gold,red);p.rect(5,26,8,2,amber);p.rect(19,26,7,2,amber);
      star(p,8,19,3,milk);star(p,22,22,3,milk);p.rect(14,10,4,2,peach);
    }
  };
  for(const k in DECOR_FN){
    const id='decor_'+k;
    ic(id,DECOR_FN[k],32,32);reg(id,'decor',['home','shop','collection'],[32,32],()=>iconPB(id));
  }
  function giftPB(){
    const p=new PB(24,22);present(p,2,6,20,15);p.rect(4,11,4,3,milk);p.set(5,12,red);p.outline(null,.55);return p;
  }
  reg('wf27_lost_gift','gift',['fishing','office'],[24,22],giftPB);

  const wool={r:red,w:snow,s:frost,b:blue,t:navy,g:gold,a:amber,o:wood,c:peach,m:mint,d:wine};
  function knit(rows){return P=>rows.forEach((row,y)=>[...row].forEach((c,x)=>{if(wool[c])P(x+2,y,wool[c]);}));}
  const HAT_FN={
    wf27_santa_hat:knit(['.....rcrrr..','....crrrdrd.','...crrrrd.ww','..rrrrrrd.ws','..swwwwwss..']),
    wf27_reindeer_antlers:knit(['a..o.....o.a','oa.a.....a.o','.oao.....oa.','..oo.....o..','..rggddddggr']),
    wf27_snowflake_beanie:knit(['.....ws.....','....sbbb....','...bwmwwb...','..bmwmwmmb..','..ttbtbtbt..'])
  };
  const HAT_PORTRAIT_FN={
    wf27_santa_hat:p=>{
      p.poly([[7,11],[11,5],[20,0],[27,1],[36,8],[26,6],[30,11]],wine);
      p.poly([[8,10],[12,4],[20,0],[26,1],[32,6],[24,4],[27,10]],red);
      p.line(13,5,20,1,peach);p.ellipse(34,8,3.5,3.5,frost);p.ellipse(33,7,2.6,2.6,snow);
      box(p,6,8,26,6,frost,navy);p.rect(7,9,24,3,snow);p.ellipse(11,10,3,1.6,pine);p.rect(12,9,2,2,red);
    },
    wf27_reindeer_antlers:p=>{
      for(const d of [-1,1]){
        const x=20+d*9;
        for(const a of [0,1]){
          const c=a?brass:oak;
          p.line(x+a,11,x+a+d*2,1,c);p.line(x+a+d,6,x+a-d*3,2,c);
          p.line(x+a+d,7,x+a+d*7,4,c);p.line(x+a+d*7,4,x+a+d*7,1,c);
        }
        p.ellipse(x+4*d,11,4,2,wood);p.line(x+d,11,x+d*5,10,peach);
        globe(p,x,9,2.3,gold);
      }
      p.rect(9,10,22,3,wine);p.rect(11,10,18,1,red);
    },
    wf27_snowflake_beanie:p=>{
      p.ellipse(20,10,13,8,blue,(x,y)=>x%4?blue:'#3873a0');
      p.rect(7,9,26,5,navy);p.rect(7,9,26,1,mint);
      for(let x=9;x<33;x+=3)p.rect(x,11,1,2,blue);
      p.ellipse(19,2,4,3,frost);p.ellipse(18,1,3,2,snow);flake(p,24,7,4,snow);
    }
  };
  for(const k in HAT_FN){
    const fn=p=>HAT_FN[k]((x,y,c)=>p.set(x,y+1,c));
    stamp('hat_'+k,'cosmetic_hat',['character','wardrobe','shop'],16,6,fn);
    ic('wear_'+k,p=>HAT_FN[k]((x,y,c)=>p.set(x,y+6,c)));
  }
  for(const id of ['wf27_red_winter_coat','wf27_ice_blue_sweater'])ic('wear_'+id,p=>{
    const coat=id==='wf27_red_winter_coat',c=coat?red:blue;
    p.poly([[1,10],[2,5],[6,2],[10,2],[14,5],[15,10],[12,11],[12,14],[4,14],[4,11]],c);
    p.rect(5,2,6,2,snow);p.rect(4,12,8,2,coat?milk:navy);
    if(coat){p.rect(8,4,1,8,wine);for(let i=5;i<12;i+=3)p.set(8,i,gold);}
    else flake(p,8,8,3,frost);
  });

  // Tek çizim yolu: boy, sırt profili ve yüzgeçler fishPB içinde şekillenir.
  const FISH_SPEC={
    winter_snowflake_fish:{
      L:36,D:.37,mx:.46,nose:.54,ped:.22,tail:'fork',tailH:1.12,tl:.23,
      dorsal:[[.31,.72,.38,'round']],anal:[[.51,.82,.22,'round']],
      back:'#4273af',side:'#83cde9',belly:snow,fin:'#81ace5',tailEdge:frost,ring:milk,
      eye:{u:.15,v:.28},pat:[{t:'dotsrow',n:5,u0:.3,u1:.86,v:-.58,r:.85,c:milk}],
      crest(p,x,y,l){flake(p,x+Math.round(l*.57),Math.round(y),4,snow);}
    },
    winter_candy_cane_fish:{
      L:43,D:.225,mx:.35,nose:.89,ped:.3,tail:'dfork',tailH:1.44,tl:.21,
      dorsal:[[.26,.54,.35,'tri'],[.66,.82,.17,'low',peach]],anal:[[.59,.82,.2,'low']],
      back:'#bf354a',side:'#ffe9db',belly:snow,fin:red,tailEdge:milk,ring:gold,
      eye:{u:.12,v:.28},pat:[{t:'oblique',slope:.64,per:7,w:3,v0:-1,v1:1,c:red},
        {t:'oblique',slope:.64,per:7,w:1,v0:-.45,v1:.45,c:peach}]
    },
    winter_ice_crystal_fish:{
      L:45,D:.36,mx:.42,nose:.68,ped:.2,tail:'trunc',tailH:1.03,
      dorsal:[[.22,.63,.58,'spiny'],[.68,.89,.29,'tri',ice]],anal:[[.55,.85,.35,'tri']],
      back:'#285996',side:'#59bbdf',belly:'#ddfcff',fin:'#4784c0',tailEdge:mint,ring:ice,
      eye:{u:.13,v:.28},pat:[{t:'oblique',slope:.55,per:5,w:1,v0:-.9,v1:.36,c:frost}],
      crest(p,x,y,l,top){
        for(let i=0;i<4;i++){
          const u=.32+i*.117,a=x+Math.round(l*u),b=top(u),h=8-i;
          p.poly([[a-2,b+1],[a+2,b-h],[a+3,b+1]],ice);p.line(a-2,b,a+2,b-h,snow);
          p.line(a+1,b+1,a+3,b-1,mint);
        }
      }
    },
    winter_lantern_fish:{
      L:42,D:.42,mx:.34,nose:.42,ped:.22,tail:'round',tailH:.82,tl:.24,
      dorsal:[[.45,.72,.46,'round',brass]],anal:[[.5,.85,.2,'round']],
      back:'#192647',side:'#425286',belly:'#868ac0',fin:amber,tailEdge:gold,ring:gold,
      eye:{u:.16,v:.32},mouthLen:.16,pat:[{t:'dotsrow',n:6,u0:.31,u1:.88,v:.05,r:1,c:gold}],
      crest(p,x,y,l,top){
        const a=x+9,b=top(.29);
        p.line(a,b,a-1,b-5,navy);p.line(a-1,b-5,a-6,b-6,navy);p.line(a-6,b-6,a-7,b-3,navy);
        p.ellipse(a-7,b-2,2.6,2.5,amber);p.ellipse(a-7,b-2,1.6,1.6,milk);
      }
    },
    winter_aurora_fish:{
      L:57,D:.225,mx:.33,nose:.82,ped:.2,tail:'lunate',tailH:1.82,tl:.28,lowerLobe:.82,
      dorsal:[[.26,.78,.68,'sickle','#8173cc'],[.7,.91,.17,'low',mint]],anal:[[.47,.85,.45,'sickle']],
      back:'#234884',side:'#41bca8',belly:'#d1fff0',fin:'#736cc4',tailEdge:'#9dfce3',ring:mint,
      eye:{u:.105,v:.3},pat:[{t:'lat',fn:u=>.32*Math.sin(u*10)-.28,u0:.17,c:'#b5a1ff'},
        {t:'lat',fn:u=>.35*Math.sin(u*10),u0:.18,c:milk},{t:'lat',fn:u=>.35*Math.sin(u*10)+.24,u0:.22,c:mint}],
      crest(p,x,y,l,top){for(let j=0;j<3;j++){const a=x+Math.round(l*.32)+j*3,b=top(.33+j*.07);
        p.line(a,b,a+9,b-6+j,mint);p.line(a+9,b-6+j,a+14,b-6+j,ice);}}
    },
    winter_dragon_fish:{
      L:65,D:.20,mx:.31,nose:.8,ped:.32,tail:'dfork',tailH:1.7,tl:.23,lowerLobe:1.15,
      dorsal:[[.18,.83,.61,'spiny',gold]],anal:[[.48,.86,.29,'fringe',amber]],
      back:'#802742',side:'#db4848',belly:'#ffdb95',fin:'#db642b',tailEdge:gold,ring:gold,
      eye:{u:.09,v:.29},barbels:true,mouthLen:.13,pat:[{t:'scutes',c:gold,c2:wine,u0:.2,u1:.97,fn:u=>Math.sin(u*12)*.24}],
      crest(p,x,y,l,top){
        for(const i of [0,4]){const a=x+6+i,b=top((6+i)/l);p.line(a,b,a+6,b-6,amber);p.line(a,b-1,a+6,b-7,milk);p.line(a+3,b-4,a+3,b-7,gold);}
        p.line(x+2,y+2,x+11,y+9,gold);p.line(x+11,y+9,x+19,y+8,milk);
        for(let j=0;j<5;j++)p.set(x+15+j*5,y-3,milk);
      }
    },
    winter_secret_santa_fish:{
      L:43,D:.42,mx:.44,nose:.54,ped:.25,tail:'round',tailH:1.06,tl:.23,
      dorsal:[[.47,.71,.46,'round',wine]],anal:[[.55,.8,.23,'tri']],
      back:wine,side:red,belly:snow,fin:peach,tailEdge:milk,ring:milk,
      eye:{u:.15,v:.25},mouthLen:.09,pat:[{t:'band',u:.6,w:3,v0:-1,v1:.56,c:ink},{t:'blotch',u:.6,v:0,ru:2,rv:2,c:gold}],
      crest(p,x,y,l,top){
        const b=top(.3)+2;
        p.poly([[x+2,b],[x+11,b-8],[x+21,b-5],[x+14,b-5],[x+16,b]],red);
        p.line(x+5,b-3,x+11,b-7,peach);p.ellipse(x+20,b-5,2.5,2.5,snow);p.rect(x+2,b,15,2,snow);
        for(let i=0;i<4;i++)p.ellipse(x+3+i*2,y+4+i%2,2,2.5,snow);p.rect(x+2,y,2,2,peach);
      }
    }
  };
  for(const k in FISH_SPEC)FISH_SPEC[k].winterDetail=true;
  for(const k in FISH_SPEC)reg('fish_'+k,'fish',['fishing','catch','collection','inventory'],null,()=>fishPB(k));

  const BOAT_SKINS={wf27_holiday_boat:[red,wine,milk],wf27_aurora_boat_paint:['#33548a',navy,mint]};
  for(const k in BOAT_SKINS){
    const [main,shade,rim]=BOAT_SKINS[k],winter=k==='wf27_holiday_boat';
    ic('bc_'+k,p=>{
      p.rect(3,5,8,4,milk);p.rect(4,5,5,3,teal);p.rect(6,5,1,3,frost);p.rect(2,4,9,1,shade);
      p.rect(5,2,1,2,wood);p.rect(6,2,3,1,winter?red:mint);
      p.poly([[1,8],[10,8],[15,6],[12,13],[3,13]],main);p.rect(3,12,9,1,shade);
      p.line(1,8,9,8,rim);p.line(9,8,14,6,rim);
      for(let x=3;x<13;x++)p.set(x,10+(winter?0:Math.round(Math.sin(x*.75))),winter?gold:mint);
      p.rect(2,14,9,1,ice);
    });
    reg('bc_'+k,'boat_skin',['boatyard','shop'],[16,16],()=>iconPB('bc_'+k));
  }
  const ROD_SKINS={wf27_candy_cane_rod:[milk,red,pine,gold,4,'candy']};
  // Menünün küçük kış manzaraları da aynı pikselleri ve aynı Atlas'ı kullanır.
  function postcard(icon,stage){
    const kind=icon.slice(5);
    const id={gate:'bld_gate',tree:'tree_s'+stage,quest:'bld_board',shop:'bld_shop',gift:'bld_office'}[kind];
    return Atlas.url('wf27:card:'+(id||icon),()=>{
      const [out,g]=mkCanvas(160,52),p=new PB(160,52);
      const dawn=kind==='bay'||kind==='trophy'||kind==='shop'||kind==='quest';
      for(let y=0;y<52;y++)p.rect(0,y,160,1,mix(dawn?'#283663':navy,dawn?'#bb7891':'#4da7a9',y/52));
      for(let i=0;i<58;i++)p.set(i*59%160,(i*31+i*i)%38,i%3?frost:gold);
      p.ellipse(dawn?31:127,13,7,7,milk);
      for(let i=0;i<11;i++){
        const x=i*16,h=16+11*Math.sin(i*7+icon.length);
        p.poly([[x-25,47],[x,45-h],[x+24,47]],'#3c5581');
        p.poly([[x-9,45-h*.6],[x,45-h],[x+10,45-h*.6],[x+1,42-h*.67]],frost);
      }
      for(let i=0;i<8;i++)firTree(p,i<4?i*13:160-(i-4)*13,47,14+Math.round(22*ihash(i,icon.length,19)),9);
      p.rect(0,45,160,7,ice);p.rect(0,45,160,3,kind==='bay'?blue:snow);
      if(kind==='bay'){
        p.rect(0,40,160,12,teal);p.rect(0,39,160,2,ice);
        for(let i=0;i<19;i++)p.rect(11*i%158,42+i*23%10,5,1,ice);
        p.ellipse(80,40,22,3,snow);p.rect(74,14,12,26,milk);p.rect(74,21,12,6,red);p.rect(74,33,12,6,red);
        lantern(p,80,10,5);p.rect(70,16,20,2,navy);p.rect(13,10,60,1,'#ffefb976');
      }
      if(kind==='trophy'){cup(p,80,23,15);for(const x of [44,116])star(p,x,23,6);}
      if(kind==='gift'){present(p,42,33,17,14,red);present(p,99,33,18,14,teal);}
      g.imageSmoothingEnabled=false;g.drawImage(p.canvas(),0,0);
      if(id){
        const spr=get('wf27_'+id),w=Math.round(47*spr.width/spr.height);
        g.drawImage(spr,80-(w>>1),2,w,47);
      }else if(kind==='collection') {
        const sprite=fishPB('winter_aurora_fish').canvas();
        g.drawImage(sprite,80-(sprite.width>>1),26-(sprite.height>>1));
      }else if(!['bay','trophy'].includes(kind))g.drawImage(iconCanvas(icon),64,10,32,32);
      return out;
    },1);
  }
  return {street,bayLand,rug,postcard,REG,C,get,url,reg,ICON_FN,DECOR_FN,HAT_FN,HAT_PORTRAIT_FN,FISH_SPEC,BOAT_SKINS,ROD_SKINS,giftPB,nightSky,aurora,snowfall,iceWater};
})();
window.WF27_ASSETS=WF27_ASSETS;
