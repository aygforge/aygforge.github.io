'use strict';
/* CozFis • Çarşı ve ev. Bütün sabit parçalar PB üzerinde, mevsim atlası oluşturulurken çizilir.
   Cephelerde y=296 kaldırım, evde y=272 döşeme hattıdır. */
const Waterfront = (() => {
  const ink='#3e2830', oak='#754233', wood='#a45a38', honey='#d68b50',
    cream='#fff0c6', gold='#ffca65', sea='#276067', deep='#213f49', sage='#649248';
  function box(p,x,y,w,h,c,edge=ink,n=1){
    p.rect(x,y,w,h,edge);p.rect(x+n,y+n,w-2*n,h-2*n,c);
  }
  function beam(p,x,y,w,h,c=wood){
    box(p,x,y,w,h,c);p.rect(x+1,y+1,w-2,1,light(c,.45));
    if(h>6)p.rect(x+1,y+1,1,h-2,light(c,.3));
    p.rect(x+2,y+h-3,w-3,2,dark(c,.33));
    for(let i=5;i<w-3;i+=13)p.rect(x+i,y+2,Math.min(5,w-i-1),1,light(c,.18));
  }
  function panel(p,x,y,w,h,c){
    box(p,x,y,w,h,dark(c,.18),dark(c,.53));
    p.rect(x+2,y+2,w-4,h-4,c);p.rect(x+2,y+h-3,w-4,1,light(c,.42));
    p.rect(x+2,y+2,1,h-5,light(c,.22));
  }
  function lamp(p,x,y,len){
    p.rect(x-1,y,2,len,ink);y+=len;
    p.poly([[x-9,y+5],[x-4,y],[x+4,y],[x+9,y+5]],deep);
    p.rect(x-8,y+3,16,2,sea);p.rect(x-8,y+5,16,2,ink);
    p.ellipse(x,y+8,5,5,ink);p.ellipse(x,y+8,4,4,gold);
    p.ellipse(x,y+8,2,3,'#fffbd9');p.rect(x-7,y+6,14,1,'#ffe190');
  }
  function planter(p,x,y,w,s){
    box(p,x,y-8,w,8,'#ae5336');p.rect(x+2,y-6,2,5,honey);beam(p,x-1,y-10,w+2,5,'#cc6942');
    for(let i=2;i<w;i+=3){
      const a=x+i,b=y-11-(ihash(a,y,1)*4|0);
      p.ellipse(a,b,4,4,'#315e42');p.ellipse(a-1,b-2,2,3,s==='autumn'?'#c38e3c':sage);
      if(s==='winter')p.ellipse(a,b-4,3,2,'#eef5fa');
      else if(i%2){p.ellipse(a,b-4,2,2,i%4===1?'#ef6351':cream);p.set(a,b-4,gold);}
    }
  }
  function sign(p,cx,y,w,key,c=sea,fg=cream){
    const t=_t(key.includes('.')?key:'world.'+key),sc=textWidth(t,2)<=w-12?2:1,x=cx-w/2;
    box(p,x,y+2,w,19,ink);box(p,x,y,w,20,c,ink,2);
    p.rect(x+3,y+2,w-6,1,light(c,.48));p.rect(x+3,y+17,w-6,1,dark(c,.28));
    for(const a of [x+3,x+w-5])p.rect(a,y+9,2,2,gold);
    drawText(p,t,Math.round(cx-textWidth(t,sc)/2),y+(sc===2?5:7),fg,sc);
    // 2× harflerde üst aksan ile gövde arasına bir piksel boşluk.
    if(sc===2 && (key==='core.olta_dukkani'||key==='firin')) p.rect(x+5,y+4,w-10,1,c);
  }
  function facade(p,c,top,trim){
    const w=p.w;
    box(p,5,top,w-10,296-top,c,ink,2);
    for(let x=8;x<w-9;x+=7){
      p.rect(x,top,1,292-top,dark(c,.18));p.rect(x+1,top,1,292-top,light(c,.24));
    }
    for(const x of [5,w-13])beam(p,x,top,8,296-top,trim);
    beam(p,5,284,w-10,12,trim);beam(p,2,top-2,w-4,9,trim);
  }
  function roof(p,y,h,c,inset){
    const w=p.w;
    for(let j=0;j<h;j++){
      const a=Math.round(inset*(1-j/h)),r=j%6,k=j/6|0;
      for(let x=a;x<w-a;x++){
        const u=x+k*5,b=ihash(u/10|0,k,18);
        const v=(u%10===0||u%10===9)?1:0;
        p.set(x,y+j,x===a||x===w-a-1?ink:r===5-v||!r&&v?dark(c,.38):
          r===4-v?light(c,.19):b<.25?light(c,.09):b>.8?dark(c,.13):c);
      }
    }
    beam(p,Math.max(0,inset-3),y-3,w-Math.max(0,inset-3)*2,6,c);
    beam(p,0,y+h,w,6,dark(c,.22));
  }
  function canopy(p,x,y,w,n,c,alt=cream){
    for(let j=0;j<21;j++){
      const a=Math.max(0,6-Math.floor(j/2));
      for(let i=a;i<w-a;i++){
        const t=(i-a)*n/(w-2*a),u=t%1,col=(t|0)%2?alt:c;
        if(j>17+Math.round(Math.sin(u*Math.PI)*3))continue;
        p.set(x+i,y+j,j===0||j===17+Math.round(Math.sin(u*Math.PI)*3)?ink:
          j===1||j===12?light(col,.38):j===13||u<.055?dark(col,.35):j>13?dark(col,.17):col);
      }
    }
  }
  function door(p,cx,y,w,c,floor=296){
    const x=cx-w/2,h=floor-y;
    box(p,x-2,y-2,w+4,h+2,oak,ink,2);box(p,x+1,y+1,w-2,h-3,c);
    panel(p,x+4,floor-23,w-8,18,c);
    box(p,x+4,y+5,w-8,h-32,'#ffcf81',dark(c,.6),2);
    p.rect(x+6,y+7,w-12,4,'#d38c4b');p.rect(cx-1,y+6,2,h-35,c);
    p.rect(x+5,y+16,w-10,2,c);p.line(x+6,y+21,x+9,y+18,cream);
    box(p,x+w-7,floor-31,5,6,gold);beam(p,x-4,floor-4,w+8,5,'#b68b67');
  }
  function pane(p,x,y,w,h,c,glass='#ffdc95'){
    box(p,x,y,w,h,c,ink,2);box(p,x+4,y+4,w-8,h-8,glass,oak);
    p.rect(x+5,y+5,w-10,5,dark(glass,.24));p.rect(x+5,y+10,w-10,2,dark(glass,.12));
    p.rect(x+5,y+h-10,w-10,5,dark(glass,.32));beam(p,x-2,y+h-5,w+4,6,c);
  }
  function fish(p,id,x,y,w){
    const f=fishPB(id),h=Math.round(f.h*w/f.w);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const v=f.get((i+.5)*f.w/w,(j+.5)*f.h/h);
      if(v>>>24)p.set(x+i,y+j,v);
    }
  }
  // Olta dükkânı. Merkezdeki amblemde misina ve mantar havada, vitrinde tam takımlar var.
  function floatMark(p,x,y,c,r){
    p.rect(x-1,y-r-4,2,r*2+9,deep);
    p.ellipse(x,y,r+1,r+2,ink);
    p.ellipse(x,y,r,r+1,c,(_,py)=>py>=y?cream:c);
    p.rect(x-r,y-1,2*r,1,ink);p.rect(x-r+1,y-r+1,1,2,'#fff6e1');
  }
  function tackleCrest(p,x,y){
    p.ellipse(x,y,29,19,deep);p.ellipse(x,y,26,17,'#a6dfcf');p.ellipse(x,y,24,15,'#fff1ca');
    for(const [u,v,w] of [[-17,9,11],[-5,10,12],[10,9,7],[-3,12,10]])p.rect(x+u,y+v,w,1,'#57a2a5');
    for(let i=0;i<33;i++){
      const u=x-16+i,v=y+9-Math.round(18*(1-(1-i/32)**2));
      p.rect(u,v,1,i<12?4:2,deep);
      if(i<12)p.set(u,v+1,honey);
      if(i===13||i===22||i===31)p.rect(u,v-1,2,3,wood);
    }
    p.ellipse(x-7,y+6,5,5,deep);p.ellipse(x-7,y+6,3,3,gold);p.rect(x-8,y+5,2,2,oak);
    p.vline(x+16,y-9,y-6,sea);p.line(x+16,y-6,x+12,y-5,sea);
    floatMark(p,x+12,y+3,'#e44f39',4);
  }
  function displayRod(p,x,y,h,i){
    const [c,trim]=ROD_COL[i],tip=x+9;
    p.line(x-1,y,tip-1,y-h,deep);p.line(x+1,y,tip+1,y-h,deep);
    p.line(x,y,tip,y-h,c);
    for(let j=1;j<4;j++){
      const u=x+Math.round(9*j/4),v=y-Math.round(h*j/4);
      p.rect(u-1,v,3,2,trim);p.rect(u+2,v,1,1,cream);
    }
    p.line(x,y,x+2,y-11,wood);p.line(x+1,y,x+3,y-11,honey);
    p.rect(x-1,y-2,4,3,deep);
    p.ellipse(x+5,y-11,4,4,deep);p.ellipse(x+5,y-11,3,3,i%2?gold:'#cdeae3');
    p.rect(x+4,y-12,2,2,sea);p.set(tip,y-h,cream);
  }
  function outfitter(p,s){
    const blue='#285473',jade='#238982';
    facade(p,'#76b1b7',174,blue);roof(p,140,33,'#346883',26);
    for(const x of [8,139])beam(p,x,165,9,124,blue);
    sign(p,78,163,144,'core.olta_dukkani',deep);
    tackleCrest(p,78,145);
    door(p,76,218,30,blue);
    pane(p,12,202,45,76,blue,'#a7d9d3');
    pane(p,95,202,49,76,blue,'#79bbb8');
    for(const x of [20,33,46])p.line(x,223,x+8,215,'#daf2da');
    for(const y of [234,260])beam(p,16,y,37,5,wood);
    for(let i=0;i<3;i++)displayRod(p,19+11*i,266,[43,50,46][i],i+2);
    // Mantar askısı ve misina makaraları
    beam(p,99,214,41,5,wood);
    for(let i=0;i<3;i++){
      const x=107+i*12,y=i===1?232:229;
      p.vline(x,218,y,deep);p.set(x,216,gold);
      floatMark(p,x,y,['#e4563f','#e99b23','#d35231'][i],i===1?4:3);
      p.ellipse(x,254,6,7,deep);p.ellipse(x,254,5,5,i===1?gold:'#e9e2bd');
      p.ellipse(x,254,3,3,sea);p.rect(x-1,253,2,2,'#bce2cb');
    }
    for(const y of [241,261])beam(p,99,y,41,5,wood);
    canopy(p,0,185,156,13,jade);
    for(const d of [-1,1])lamp(p,76+d*18,202,5);
    // Kamış fıçısı
    for(let i=0;i<3;i++){
      const x=10+i*5;
      p.line(x,281,x+(i-1)*7,254-i*3,deep);
      p.line(x+1,281,x+1+(i-1)*7,254-i*3,honey);
    }
    box(p,5,274,22,22,wood);for(let x=8;x<26;x+=5)p.rect(x,275,2,20,honey);
    for(const y of [274,279,290])beam(p,4,y,24,4,sea);
    planter(p,129,296,22,s);
  }
  function loaf(p,x,y,r){
    const h=Math.round(r*.5);
    p.ellipse(x,y,r+1,h+1,oak);p.ellipse(x,y,r,h,'#cc6b29');
    p.ellipse(x,y-1,r-1,h-1,'#f19c3a');p.ellipse(x,y-2,r-2,Math.max(1,h-3),gold);
    for(const u of [-1,0,1]){
      const a=x+Math.round(u*r*.5);
      p.line(a-1,y-h+1,a+Math.floor(r*.17),y+1,wood);
      p.line(a,y-h+1,a+1+Math.floor(r*.17),y,cream);
    }
  }
  function baguettes(p,x,y){
    for(const i of [-1,0,1]){
      const a=x+i*5,h=i===0?29:23;
      for(let j=0;j<h;j++){
        const u=a+Math.round(i*j*.22),r=j>h-3?2:3;
        p.rect(u-r,y-j,2*r+1,1,oak);p.rect(u-r+1,y-j,2*r-1,1,'#eda03c');
        p.set(u-1,y-j,gold);if(j%5<2)p.rect(u-1+j%5,y-j,2,1,cream);
      }
    }
    box(p,x-11,y-8,22,16,wood);
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)p.rect(x-9+j*5,y-5+i*4,4,3,(i+j)%2?honey:'#f3ba62');
    beam(p,x-12,y-10,24,5,wood);
  }
  function bakery(p,s){
    const brick='#aa4e36',wine='#77352d';
    facade(p,'#e59b61',175,wine);
    for(let y=181;y<284;y+=6){
      for(let x=12+(y%12===1?0:-4);x<118;x+=10){
        const c=ihash(x,y,28)>.5?'#be6039':'#ce7441';
        p.rect(x,y,9,5,c);p.rect(x,y,8,1,light(c,.24));
      }
    }
    beam(p,94,131,15,38,brick);
    for(let j=0;j<4;j++)p.rect(95,134+j*6,13,1,oak);
    beam(p,91,125,21,8,brick);
    roof(p,146,29,'#a44532',33);
    sign(p,65,165,112,'firin',wine);
    p.ellipse(65,148,27,18,wine);p.ellipse(65,148,24,16,'#ffde93');
    // Buğday başakları ve fırın somunu
    for(const d of [-1,1]){
      for(let j=0;j<4;j++){
        const x=65+d*(8+3*j),y=156-j*4;
        p.line(x,y,x+d*3,y-4,oak);p.ellipse(x+2*d,y-4,1.6,3,'#bf6a25');
        p.ellipse(x+4*d,y-1,2.5,1.5,'#b55b24');
      }
    }
    loaf(p,65,147,13);
    door(p,64,218,28,wine);
    pane(p,10,205,38,73,wine,'#ffc466');
    for(let i=0;i<2;i++){
      const y=236+i*18;
      for(let j=0;j<2;j++)loaf(p,22+j*14,y-5,6);
      beam(p,14,y,30,5,wood);
    }
    for(const x of [19,29,39]){
      p.ellipse(x,263,5,5,oak);p.ellipse(x,263,4,4,gold);p.ellipse(x,263,2,2,'#ba612c');p.set(x,263,cream);
    }
    // Kemerli taş fırın ve kor ışığı
    p.ellipse(101,239,20,23,wine);p.rect(81,239,40,37,wine);
    p.ellipse(101,239,18,21,'#f5b26c');p.rect(83,239,36,32,'#f5b26c');
    for(let i=1;i<8;i++){
      const a=i*Math.PI/8;
      p.line(101+Math.cos(a)*13,239-Math.sin(a)*14,101+Math.cos(a)*18,239-Math.sin(a)*21,brick);
    }
    for(let y=239;y<270;y+=7)p.rect(83,y,36,1,brick);
    p.ellipse(101,241,13,15,ink);p.rect(88,241,26,27,ink);
    p.ellipse(101,243,11,13,'#873332');p.rect(90,243,22,22,'#873332');
    for(const x of [95,106,101]){
      const h=x===101?19:12;
      p.poly([[x-5,254],[x-5,246],[x+1,254-h],[x+1,245],[x+4,242],[x+5,254]],'#ed6327');
      p.ellipse(x,252,4,7,gold);p.ellipse(x,254,2,5,cream);
    }
    p.rect(90,257,22,9,oak);beam(p,80,259,42,7,wood);
    canopy(p,0,187,130,11,'#df7536','#fff0bf');
    lamp(p,29,206,5);baguettes(p,20,288);planter(p,108,296,18,s);
  }
  // Közlerin iki küçük parıltısı. Baca ve fırın aynı dünya ekseninde.
  function embers(g,x,t){
    if(x < -12 || x > LW+12) return;
    const beat=Math.floor(t*4);
    for(let i=0;i<2;i++){
      const k=(beat+i*5)%10;
      if(k>=7)continue;
      g.fillStyle=k<3?'#fff0aa':'#ffab47';
      g.fillRect(x+(i?5:-5)+(k%3)-1,241-k*2,1,k<4?2:1);
    }
  }
  function market(p,s){
    facade(p,'#5d9693',172,sea);roof(p,145,26,'#2d747d',38);
    for(const x of [13,131]){
      pane(p,x,198,72,76,sea,'#38616a');
      for(let j=0;j<6;j++)p.line(x+6+j*10,210,x+18+j*10,225,'#738a7c');
      for(let j=0;j<6;j++)p.line(x+18+j*10,210,x+6+j*10,225,'#738a7c');
      lamp(p,x+36,201,9);
    }
    door(p,107,215,34,'#387e84');
    for(const x of [10,128]){
      box(p,x,240,78,56,sea,deep,2);
      for(let j=0;j<3;j++){
        const a=x+2+j*25;
        panel(p,a,266,24,26,'#a25e3d');
        p.rect(a+7,271,10,3,ink);p.rect(a+3,277,18,1,oak);p.rect(a+3,285,18,1,oak);
        box(p,a,236,25,25,'#a9dbe0',deep);
        for(let k=0;k<32;k++)p.rect(a+1+(ihash(a,k,7)*21|0),237+(ihash(k,a,4)*21|0),2,2,'#f1fff6');
        const id=['kefal','istavrit','sardalya','sarpan','iskorpit','lufer'][j+(x>100?3:0)];
        fish(p,id,a+1,236,23);fish(p,id,a+1,245,23);
        p.rect(a+6,230,1,9,ink);box(p,a+1,227,13,7,cream,oak);p.rect(a+4,230,6,1,wood);
        p.ellipse(a+20,257,3,3,gold);p.set(a+19,256,cream);
      }
      beam(p,x-2,260,82,7,'#568c91');
    }
    canopy(p,0,183,216,17,'#d95643');
    sign(p,108,161,148,'balik_hali',deep);
    p.ellipse(108,146,35,18,deep);p.ellipse(108,146,32,16,'#ffdda0');
    fish(p,'lufer',78,132,60);
    for(const x of [11,178]){
      p.ellipse(x+13,173,10,10,ink);p.ellipse(x+13,173,9,9,cream);
      p.rect(x+10,164,6,18,'#e45b41');p.rect(x+4,170,18,6,'#e45b41');
      p.ellipse(x+13,173,5,5,deep);
    }
  }
  function boutique(p,s){
    const plum='#763950',rose='#cf6480';
    facade(p,'#efb99e',179,plum);roof(p,144,31,'#95405f',21);
    for(const x of [11,117])beam(p,x,148,12,34,plum);
    p.ellipse(70,148,23,17,plum);p.ellipse(70,148,21,15,'#ffdfbc');
    p.ellipse(70,142,4,4,plum);p.ellipse(70,142,2,2,'#ffdfbc');p.rect(65,142,4,3,'#ffdfbc');
    for(let i=0;i<2;i++){p.line(55,153+i,70,146+i,plum);p.line(70,146+i,85,153+i,plum);p.rect(55,153+i,31,1,plum);}
    sign(p,70,163,102,'butik',plum);door(p,70,218,30,plum);
    for(const x of [11,89]){
      pane(p,x,206,40,72,plum,'#ffdfb6');const a=x+20;
      p.rect(a-1,220,2,46,oak);p.rect(a-8,265,16,2,oak);p.ellipse(a,219,4,5,'#a96a50');p.rect(a-2,220,4,5,honey);
      const c=x<50?'#28747b':'#d94965';
      p.poly([[a-6,224],[a+6,224],[a+11,229],[a+8,233],[a+5,231],[a+4,239],[a+13,258],[a-13,258],[a-4,239],[a-6,231],[a-9,234],[a-11,229]],c);
      p.poly([[a-4,224],[a+4,224],[a,229]],cream);
      p.poly([[a+2,239],[a+5,239],[a+12,258],[a+5,258]],dark(c,.26));
      p.line(a-4,242,a-9,255,light(c,.35));p.rect(a-5,237,11,2,honey);p.rect(a-2,237,4,2,gold);
      p.rect(a-11,255,23,1,cream);p.rect(a-13,258,26,1,plum);
      for(let i=0;i<3;i++)p.set(a,231+2*i,cream);
      p.line(x+6,223,x+13,216,cream);p.line(x+6,227,x+16,217,cream);
    }
    canopy(p,1,185,138,13,rose,'#ffe7c0');
    planter(p,5,296,18,s);planter(p,117,296,18,s);
  }
  function yard(p,s){
    facade(p,'#a75636',174,oak);
    // Açık hangar, makaslar ve tavandan inen palanga
    box(p,29,178,174,118,'#472f30',ink,3);
    for(let i=32;i<200;i+=9)p.rect(i,181,2,111,'#573834');
    for(const x of [39,185])beam(p,x,183,8,113,wood);
    for(let j=0;j<7;j++){
      p.line(30,223-j,68,185-j,wood);p.line(200,223-j,162,185-j,wood);
    }
    for(let i=0;i<9;i++){
      const x=67+i*12,y=201+i%3;
      p.rect(x,y,2,13,wood);p.rect(x-3,y,9,4,i%2?'#9fb0ac':'#b97c45');
    }
    beam(p,57,216,117,5,oak);
    for(const x of [58,170]){
      p.rect(x,184,2,51,'#ce995f');p.ellipse(x+1,211,5,6,ink);
      p.ellipse(x+1,211,3,4,honey);p.rect(x,210,2,2,ink);
      p.line(x,223,x-8,243,'#dcb46b');p.line(x,223,x+11,244,'#dcb46b');
    }
    // Omurga ve çapraz takozlar
    for(const x of [73,151]){
      for(let j=0;j<6;j++){p.line(x+j-16,294,x+j+8,262,honey);p.line(x+j+16,294,x+j-8,262,wood);}
      beam(p,x-16,285,37,5,oak);
    }
    for(let i=0;i<152;i++){
      const t=i/151,x=39+i,y=239-Math.round(14*t**4+6*(1-t)**3);
      const end=Math.round(270-45*t**9-29*(1-t)**13);
      p.rect(x,y,1,end-y,ink);
      if(end-y<8)continue;
      p.rect(x,y+2,1,end-y-4,'#25575f');p.rect(x,y+2,1,3,honey);
      p.rect(x,y+5,1,3,cream);p.rect(x,y+9,1,6,'#499a93');
      if(end-y>18)p.rect(x,y+16,1,2,'#347f82');
      if(end-y>22)p.rect(x,end-6,1,4,'#b15439');
      if(i%12===3)p.set(x,y+3,ink);
    }
    for(let x=76;x<=152;x+=23){p.ellipse(x,250,4,4,gold);p.ellipse(x,250,3,3,deep);p.set(x-1,249,cream);}
    for(const x of [23,201])beam(p,x,179,9,117,wood);
    for(let j=0;j<4;j++)beam(p,1+j%2*4,290-j*6,43,6,honey);
    for(const x of [213,224]){p.rect(x-2,245,4,51,honey);p.ellipse(x,250,5,12,oak);p.ellipse(x,248,4,10,honey);}
    roof(p,126,46,'#365363',95);
    p.poly([[49,174],[116,132],[183,174]],oak);
    for(let j=0;j<6;j++){p.line(45,175-j,116,130-j,honey);p.line(116,130-j,187,175-j,honey);}
    p.ellipse(116,147,10,10,ink);p.ellipse(116,147,8,8,gold);p.ellipse(116,147,6,6,deep);
    p.rect(115,140,2,14,honey);p.rect(109,146,14,2,honey);
    beam(p,3,176,226,9,wood);sign(p,116,160,150,'tekne_atolyesi',deep);
    for(const x of [14,217])lamp(p,x,184,11);
  }
  function goods(p,s){
    facade(p,'#edba79',172,'#99532f');
    roof(p,140,33,'#59754c',31);
    sign(p,75,162,126,'ev_esyasi','#34584b');door(p,75,217,28,'#45715e');
    for(const x of [11,90]){
      pane(p,x,196,49,81,wood);lamp(p,x+24,191,12);
    }
    // Koltuk, minder ve ayaklı abajur
    p.rect(48,235,2,32,ink);p.rect(43,266,12,2,oak);
    p.poly([[42,224],[53,224],[56,237],[39,237]],'#c75b31');p.rect(41,235,14,2,cream);
    for(const x of [22,42])p.rect(x,259,3,9,ink);
    box(p,20,237,27,25,'#38726a',deep,2);panel(p,23,240,21,12,'#61a697');
    box(p,21,252,25,10,'#519484',deep);p.rect(23,253,20,2,'#95c398');
    for(const x of [17,42]){box(p,x,248,7,14,sea,deep);p.rect(x+1,249,5,2,'#6baa91');}
    p.poly([[23,243],[33,245],[31,253],[21,251]],'#e6844c');
    box(p,98,221,34,47,oak);for(let j=0;j<2;j++){
      const y=234+j*13;
      for(let i=0;i<3;i++){const x=105+i*10,c=[cream,'#8bcabc','#ee9961'][(i+j)%3];
        p.ellipse(x,y-4,4,5,c);p.rect(x-2,y-11,4,5,c);p.rect(x-3,y-10,6,1,gold);p.rect(x-2,y-5,4,1,sea);}
      beam(p,98,y,34,5,honey);
    }
    for(const x of [99,115]){panel(p,x,252,16,14,wood);p.rect(x+7,258,3,2,gold);}
    beam(p,3,186,144,7,'#507158');planter(p,8,296,19,s);planter(p,124,296,19,s);
  }
  function tea(p,x,y){
    p.rect(x-5,y-2,11,2,cream);p.ellipse(x,y-5,4,3,'#fff6d8');p.rect(x-3,y-9,6,5,'#ffdc8a');
    p.rect(x-2,y-7,4,5,'#b03e20');p.rect(x-3,y-4,6,1,'#ed7030');
  }
  function terrace(p,x,y,cloth){
    for(const d of [-1,1]){
      const a=x+d*21;
      for(const dx of [-5,5])p.rect(a+dx,y-14,2,14,oak);
      beam(p,a-6,y-16,14,5,wood);beam(p,a+5*d,y-33,4,20,wood);
      p.rect(a+5*d-2,y-34,8,3,honey);
    }
    beam(p,x-2,y-21,5,21,oak);beam(p,x-9,y-5,20,5,oak);beam(p,x-17,y-23,35,6,wood);
    if(cloth)for(let j=0;j<10;j++)for(let i=0;i<36;i++)p.set(x-18+i,y-23+j,((i/4|0)+(j/4|0))%2?cream:'#dd5237');
    if(cloth){
      for(const a of [x-10,x+10]){
        p.ellipse(a,y-25,7,2,cream);p.ellipse(a,y-26,5,5,'#959faa');
        p.rect(a-6,y-26,12,2,'#d1e2df');p.rect(a-3,y-29,2,3,cream);
        p.rect(a-1,y-32,3,2,oak);
      }
    }else{tea(p,x-9,y-23);tea(p,x+10,y-23);}
    p.rect(x,y-38,2,13,'#638140');p.ellipse(x,y-30,3,6,'#60a9a4');p.ellipse(x,y-38,4,3,cloth?'#b63035':'#f87759');
  }
  function cafe(p,s){
    facade(p,'#ffe0a4',176,'#385443');roof(p,154,22,'#417858',24);
    pane(p,11,198,47,66,sea,'#a5cdbe');pane(p,99,198,46,66,sea,'#a5cdbe');
    door(p,79,214,32,sea);
    for(const x of [16,104]){
      for(let i=0;i<3;i++){
        const a=x+3+i*12;p.ellipse(a+3,251,5,3,oak);p.rect(a,246,6,5,'#a15536');
        p.ellipse(a+3,246,4,2,honey);p.rect(a+1,247,4,2,cream);
      }
      p.rect(x,254,36,3,sea);
      p.rect(x,232,36,3,sea);p.rect(x+16,200,3,58,sea);
      for(let k=0;k<4;k++){
        p.ellipse(x+6+k*8,228,3,3,cream);p.rect(x+3+k*8,224,6,4,cream);
      }
    }
    canopy(p,1,186,154,13,'#4c9066');
    for(const x of [6,144])for(let i=0;i<4;i++)Harbour.leaves(p,x+3,175+i*14,9-i,s,i+x);
    for(const x of [11,143])for(let i=0;i<13;i++){
      const a=x+Math.round(Math.sin(1.4*i)*4),y=185+i*4;
      p.ellipse(a,y,3,4,'#386040');p.ellipse(a-1,y-1,2,3,s==='autumn'?honey:'#8eae4c');
      if(i%3===0){p.ellipse(a+2,y+1,2,2,s==='winter'?cream:'#fd7e72');p.set(a+2,y+1,gold);}
    }
    lamp(p,58,204,9);lamp(p,99,204,9);
    sign(p,78,165,128,'cay_bahcesi','#284c40');
    // Porselen fincan ve buhar
    p.ellipse(78,149,24,18,'#284c40');p.ellipse(90,149,7,6,cream);p.ellipse(90,149,5,4,sea);
    p.ellipse(76,147,12,10,cream);p.rect(62,136,27,10,'#284c40');
    p.ellipse(76,146,12,3,'#ffde9d');p.ellipse(76,146,10,2,oak);p.ellipse(77,159,16,2,cream);
    for(let j=0;j<2;j++)for(let i=0;i<11;i++)p.rect(72+j*7+Math.round(1.5*Math.sin(i*.5)),133+i,2,1,cream);
    for(const x of [32,124])terrace(p,x,296,false);
    planter(p,4,296,14,s);planter(p,137,296,14,s);
  }
  function restaurant(p,s){
    beam(p,117,131,15,37,'#a24d35');beam(p,114,128,21,7,wood);
    facade(p,'#f3bc7d',175,oak);roof(p,140,35,'#b94731',51);
    door(p,75,217,30,'#853934');
    for(const x of [34,116]){
      p.ellipse(x,220,23,25,oak);p.ellipse(x,220,20,22,'#ffce74');
      p.rect(x-23,220,46,57,oak);p.rect(x-20,220,40,51,'#ffce74');
      for(const d of [-1,1]){
        for(let i=0;i<14;i++)p.rect(x+(d<0?-19+i:19-i),218,1,34-2*i,i%4?'#ad3433':'#db5237');
        p.rect(x+d*15-3,242,7,3,gold);
      }
      p.rect(x-21,217,43,3,oak);p.rect(x-1,197,3,21,oak);
      lamp(p,x,219,7);terrace(p,x,296,true);
    }
    sign(p,75,168,116,'lokanta','#7b302b');
    p.ellipse(75,151,21,18,'#773633');p.ellipse(75,151,13,13,cream);p.ellipse(75,151,10,10,'#deb471');
    p.ellipse(75,151,8,8,cream);
    for(const x of [58,91])p.rect(x,146,2,15,cream);
    for(let j=0;j<3;j++)p.rect(56+2*j,141,1,9,cream);
    p.ellipse(92,146,3,6,cream);
    planter(p,5,296,15,s);planter(p,130,296,15,s);
  }
  function front(pb,x,g,w,s,paint){
    const p=new PB(w,296);paint(p,s);pb.blit(p,x,g-296);
  }
  // Aynı tente kalıbı proje açıldığında üst katmana yeşil basılır.
  function marketUpgrade(p,s){
    for(let i=0;i<236;i++){
      const y=4+Math.round(Math.sin(i/236*Math.PI)*7);
      p.set(34+i,y,oak);
      if(i%10===0)for(let k=0;k<5;k++)p.rect(32+i+Math.ceil(k/2),y+1+k,5-k,1,
        ['#50a47b',gold,'#5286b8','#ea795d'][(i/10)%4]);
    }
    canopy(p,44,77,216,17,'#408760');
    for(const x of [53,231])planter(p,x,190,21,s);
    for(const x of [9,267]){
      for(const [a,b] of [[0,177],[13,177],[6,164]]){
        box(p,x+a,b,13,13,honey);p.rect(x+a+1,b+6,11,2,oak);
        p.rect(x+a+2,b+1,9,2,'#d2f1ee');p.rect(x+a+5,b+4,4,1,oak);
      }
    }
  }
  // Ev. Sabit mobilyalar tek PB, yerleştirilen eşyalar sahnede ayrı katmandır.
  function rug(p,x,y,w,c){
    const border='#e7ad65';
    for(let i=0;i<26;i+=3){
      p.rect(x-4,y+i,5,1,border);p.rect(x+w,y+i,4,1,border);
    }
    box(p,x,y,w,26,c,ink);box(p,x+3,y+3,w-6,20,c,border);
    for(let i=10;i<w-6;i+=14){
      const u=x+i;
      p.poly([[u-6,y+13],[u,y+7],[u+6,y+13],[u,y+19]],dark(c,.22));
      for(const d of [-1,1]){
        p.line(u-6,y+13,u,y+13+d*6,light(c,.27));
        p.line(u,y+13+d*6,u+6,y+13,light(c,.27));
      }
      p.rect(u-1,y+12,3,2,border);
    }
  }
  function room(p,posts=[0,192,389,629,945],plain=false){
    const w=p.w;
    p.rect(0,0,w,272,'#edb976');
    for(let j=0;j<20;j++){
      const y=j*12;
      p.rect(0,y,w,12,['#f4c788','#eec081','#f3c587','#f0c382'][j%4]);
      p.rect(0,y,w,1,'#dba668');p.rect(0,y+1,w,1,'#ffda9a');
      for(let x=(j*37)%91;x<w;x+=91){
        p.rect(x,y,1,12,'#daaa70');
        p.rect(x+15,y+6,9,1,'#eab779');p.rect(x+35,y+4,22,1,'#ffcf90');
      }
    }
    p.rect(0,199,w,73,oak);
    for(let x=0;x<w;x+=16)panel(p,x,203,16,61,'#a85f3a');
    beam(p,0,195,w,9,wood);beam(p,0,261,w,11,oak);
    p.rect(0,0,w,63,oak);
    for(let y=0;y<60;y+=13)beam(p,0,y,w,13,'#7d4533');
    p.rect(0,61,w,8,'#bf8456');p.rect(0,69,w,4,'#da9f65');
    for(const x of posts){
      for(let j=0;j<9;j++){
        p.line(x+4,99-j,x-31,64-j,oak);p.line(x+10,99-j,x+45,64-j,oak);
      }
      beam(p,x,60,15,212,oak);beam(p,x-2,63,19,15,wood);beam(p,x-2,253,19,19,wood);
    }
    beam(p,0,49,w,15,wood);
    for(let j=0;j<9;j++){
      const y=272+j*10;
      for(let x=-108+(j*41)%108;x<w;x+=108){
        const c=['#ad6840','#b97345','#be784a','#ab633f'][Math.floor(ihash(x,j,21)*4)];
        p.rect(x,y,108,10,c);p.rect(x,y,108,1,'#6e4030');p.rect(x+1,y+1,106,1,light(c,.24));
        p.rect(x,y,1,10,oak);p.rect(x+3,y+5,2,1,oak);p.rect(x+38,y+6,19,1,dark(c,.12));
        p.rect(x+62,y+4,29,1,light(c,.13));
      }
    }
    p.rect(0,272,w,4,'#77432e');
    if(plain)return;
    for(const [x,len] of [[22,77],[109,76],[287,92],[388,80],[478,140],[677,60],[755,91],[848,108]])
      p.ellipse(x+len/2,274,len/2+4,4,'#67382b');
    rug(p,114,284,160,'#b94e37');rug(p,358,284,216,'#28616b');rug(p,688,284,216,'#326f68');
  }
  function windowBay(p,s){
    // Mevsimlik koy, fener, yelkenli ve bağcıklı perdeler
    const ice=s==='winter',fall=s==='autumn';
    box(p,411,83,170,84,'#95cee1',ink,4);
    p.rect(415,115,162,17,'#cde5d8');
    p.ellipse(536,104,10,10,'#fff1b0');
    for(const x of [434,474,549]){
      const y=98+x%9;p.ellipse(x,y,11,2,cream);p.ellipse(x+4,y-2,6,3,cream);
    }
    for(let x=415;x<577;x++){
      const y=112+Math.round(5*Math.sin(x/17)+4*Math.cos(x/9));
      p.rect(x,y,1,133-y,ice?'#bed5e0':'#7babc2');
      const a=122+Math.round(3*Math.sin(x/8)+2*Math.cos(x/17));
      p.rect(x,a,1,133-a,ice?'#89a5b0':fall?'#ac7957':'#639583');
      if(ice)p.rect(x,a,1,2,'#f1f8f9');
    }
    p.rect(415,132,162,31,ice?'#6097b2':'#479fae');
    for(let i=0;i<90;i++)p.rect(416+Math.round(ihash(i,7,6)*151),132+Math.round(ihash(i,8,9)*28),2+i%7,1,i%3?'#7ec6c6':'#d3eee0');
    p.ellipse(455,132,20,4,ice?cream:'#497963');
    Harbour.beacon(p,456,132,22);
    p.poly([[515,143],[526,126],[526,143]],cream);p.poly([[529,143],[529,130],[537,143]],'#f59a50');
    p.rect(527,124,1,23,oak);p.poly([[513,144],[541,144],[536,149],[518,149]],oak);
    for(const x of [414,493,574])beam(p,x,84,5,78,wood);
    beam(p,414,118,163,5,wood);beam(p,407,162,177,8,honey);
    beam(p,405,78,181,6,oak);
    for(const d of [-1,1]){
      const x=d<0?409:582;
      for(let y=84;y<162;y++){
        const w=Math.round(y<134?10+22*Math.cos((y-84)/50*Math.PI*.5):11+(y-134)*.28);
        for(let i=0;i<w;i++){
          const k=i/w;
          p.set(x+i*d*-1,y,i===w-1?'#813438':y<91||y>155?'#e87e4d':
            k<.24?'#8f3435':k<.39?'#b94437':k<.58?'#db5342':k<.7?'#a83f37':'#ea6847');
        }
      }
      p.rect(d<0?408:571,132,13,4,gold);
    }
  }
  function wardrobe(p){
    box(p,26,137,73,132,wood,ink,2);
    for(const x of [27,88])beam(p,x,261,10,11,oak);
    beam(p,22,131,81,10,honey);beam(p,25,140,75,5,wood);
    for(const x of [31,63]){
      box(p,x,146,31,86,honey,oak,2);
      panel(p,x+4,151,23,49,'#b2683a');panel(p,x+4,204,23,24,'#af5f38');
      p.ellipse(x+15,173,7,11,'#985333');p.ellipse(x+15,172,5,9,'#c87740');
    }
    for(const x of [46,78]){
      p.rect(x-1,166,2,14,gold);p.rect(x-4,169,8,2,gold);
      p.line(x-5,174,x,180,gold);p.line(x+5,174,x,180,gold);
      p.rect(x-5,174,2,3,gold);p.rect(x+4,174,2,3,gold);
    }
    for(const x of [56,68]){p.ellipse(x,200,3,4,ink);p.ellipse(x,199,2,2,gold);}
    panel(p,31,235,63,20,honey);box(p,56,241,12,5,gold);
    beam(p,24,257,77,8,wood);
    // Hasır sepet ve katlanmış kumaşlar
    box(p,33,116,30,15,'#c68646',oak,2);
    for(let i=0;i<3;i++)for(let x=0;x<5;x++)p.rect(35+x*5,119+i*4,4,2,(x+i)%2?honey:'#f0b962');
    beam(p,31,113,34,6,honey);
    for(let i=0;i<3;i++){box(p,68+i,126-5*i,23,5,[sea,cream,'#cc5840'][i],oak);}
    lamp(p,112,64,38);
  }
  function chest(p){
    for(const x of [118,171])beam(p,x,261,10,11,oak);
    box(p,116,227,68,41,wood,ink,2);
    for(let i=0;i<5;i++)beam(p,117,227+i*8,66,8,i===0?honey:wood);
    box(p,118,219,64,16,'#af6634',ink,2);beam(p,115,224,70,11,honey);
    for(const x of [122,171]){
      box(p,x,220,7,46,'#53747a',deep);p.rect(x+1,221,1,44,'#aac1ae');
      for(const y of [225,242,262])p.rect(x+3,y,2,2,cream);
    }
    box(p,143,231,14,14,gold,ink,2);p.rect(149,236,2,5,oak);p.rect(148,236,4,3,oak);
    // Kamış ve misina sandığın arkasında
    for(let j=0;j<2;j++){
      p.line(107+j,271,128+j,159,oak);p.line(114+j,270,137+j,170,wood);
    }
    p.vline(128,159,191,oak);p.ellipse(128,190,2,4,'#db4d32');p.rect(126,191,4,2,cream);
    p.ellipse(111,246,5,5,ink);p.ellipse(111,246,3,3,gold);
  }
  function exitDoor(p){
    box(p,211,141,59,131,'#984c32',ink,2);
    for(let x=217;x<266;x+=8)beam(p,x,149,8,119,'#357575');
    beam(p,210,142,7,130,wood);beam(p,266,142,7,130,wood);
    beam(p,208,136,66,12,honey);beam(p,215,255,52,8,sea);
    for(const y of [158,239]){p.rect(214,y,12,5,ink);p.set(222,y+2,gold);}
    for(const [r,c] of [[19,ink],[17,honey],[15,gold],[13,deep],[11,'#85ccdf']])p.ellipse(241,179,r,r,c);
    p.line(233,182,243,172,cream);p.line(237,183,245,175,cream);
    p.rect(240,168,2,22,sea);p.rect(230,178,22,2,sea);
    box(p,254,205,8,17,oak);p.ellipse(258,211,5,5,ink);p.ellipse(258,210,4,4,gold);
    p.rect(256,208,3,2,cream);beam(p,209,266,65,6,'#85513b');
  }
  function wallDisplay(p,x,y,w,h){
    box(p,x+2,y+3,w,h,'#bd804b',wood);box(p,x,y,w,h,honey,oak,2);
    box(p,x+4,y+4,w-8,h-8,'#c38b53',oak);p.rect(x+w/2-1,y+6,3,3,oak);
    for(const a of [x+7,x+w-9]){
      p.rect(a,y+7,2,2,cream);p.rect(a,y+h-9,2,2,gold);
    }
    for(let j=0;j<5;j++)p.rect(x+5,y+10+j*7,w-10,1,'#b7804d');
  }
  function hutch(p){
    box(p,287,172,90,97,'#784131',ink,2);
    for(const x of [288,366])beam(p,x,260,10,12,oak);
    for(let i=0;i<9;i++)p.rect(292+i*9,177,1,58,'#884a34');
    for(const y of [200,236])beam(p,288,y,88,7,honey);
    for(const x of [287,370])beam(p,x,172,7,91,wood);
    for(const x of [294,332]){panel(p,x,244,38,16,wood);box(p,x+15,248,8,5,gold);}
    beam(p,283,165,98,11,honey);beam(p,285,259,94,7,wood);
    wallDisplay(p,291,89,46,48);
    beam(p,345,157,42,6,honey);
    for(const x of [348,378])p.rect(x,163,5,2,oak);
    wallDisplay(p,130,105,49,47);
  }
  function desk(p){
    for(const x of [390,457])beam(p,x,224,9,48,wood);
    beam(p,386,222,84,8,honey);panel(p,398,230,59,11,wood);box(p,422,232,10,5,gold);
    for(const x of [409,432])beam(p,x,251,5,21,oak);
    beam(p,405,248,36,7,wood);box(p,406,244,34,6,'#49827b');
    for(let i=0;i<3;i++){
      const x=392+(i%2)*3,y=217-5*i;
      box(p,x,y,22,5,['#b64c37',sea,oak][i]);p.rect(x+4,y+1,16,2,cream);
    }
    box(p,418,215,9,7,deep);p.line(422,215,431,197,oak);
    p.poly([[424,208],[425,198],[432,193],[430,203]],cream);
  }
  function bed(p){
    for(const x of [479,605]){
      const top=x===479?220:185;
      beam(p,x,top,11,272-top,wood);p.ellipse(x+5,top,7,7,oak);p.ellipse(x+5,top-2,5,5,honey);
      p.rect(x+3,top-5,3,2,gold);
    }
    box(p,490,221,115,26,'#fff3da',oak,2);
    p.ellipse(585,216,20,8,'#bd8862');p.ellipse(586,214,18,8,cream);p.rect(570,214,34,6,cream);
    p.rect(574,218,24,2,'#e7bb8d');
    box(p,490,219,77,32,'#b03834',oak);
    for(let i=0;i<7;i++)for(let j=0;j<3;j++){
      const x=492+i*10,y=220+j*10;
      p.rect(x,y,10,10,(i+j)%2?'#cf513e':'#b64338');
      if((i+j)%2)p.poly([[x+1,y+5],[x+5,y+1],[x+9,y+5],[x+5,y+9]],'#ffc16f');
      else p.rect(x+4,y+4,2,2,'#ee8254');
    }
    p.rect(491,220,74,3,'#f38758');p.rect(557,219,12,30,cream);p.rect(560,219,2,30,'#e5a468');
    beam(p,477,246,141,11,honey);panel(p,490,257,115,9,wood);
    lamp(p,604,64,55);
  }
  function corner(p,s){
    box(p,655,99,289,65,oak,ink,2);
    for(let i=0;i<5;i++)panel(p,664+i*54,104,54,53,wood);
    beam(p,652,96,295,9,honey);beam(p,652,155,295,10,wood);
    sign(p,800,79,180,'rekor_duvari',deep);
    for(const [x,y,w] of [[678,250,56],[754,238,92],[848,266,107]]){
      if(y<260){
        box(p,x+3,y+3,w-6,269-y,wood);
        for(const a of [x+4,x+w-11])beam(p,a,y+6,7,266-y,oak);
        for(let i=0;i<2;i++){
          const a=x+6+i*(w/2-6);panel(p,a,y+6,w/2-6,262-y,honey);p.rect(a+((w/2-6)/2|0)-2,y+10,5,2,oak);
        }
      }
      beam(p,x,y,w,6,honey);
    }
    lamp(p,661,165,14);planter(p,650,272,24,s);
  }
  function home(s){
    const p=new PB(HOME_ART_W,LH);
    room(p);windowBay(p,s);wardrobe(p);chest(p);exitDoor(p);hutch(p);desk(p);bed(p);homeCorner(p,s);
    // Işık kuşakları da tek sefer hesaplanır. Düz yüzeylerde az sayıda ton kullan.
    const tint=new Map();
    function brighten(x,y,k){
      const v=p.get(x,y),key=v*8+k;
      if(!tint.has(key))tint.set(key,U32(mix(u32hex(v),'#ffe59b',k*.038)));
      p.set(x,y,tint.get(key));
    }
    for(let y=170;y<298;y++){
      const a=Math.round((y-170)*.68);
      for(let x=422-a;x<566-a;x++){
        const j=x+a;
        if(j>=490&&j<502)continue;
        brighten(x,y,j<430||j>556?1:j<445||j>546?2:3);
      }
    }
    for(const [x,y] of [[112,110],[604,127],[661,187]]){
      for(let j=-15;j<=35;j++)for(let i=-23;i<=23;i++){
        const k=4-Math.floor((i*i+(j-5)*(j-5)*.56)/140);
        if(k>0)brighten(x+i,y+j,k);
      }
    }
    return p;
  }
  // Saydam kenarların yüksekliğini dekor başına yalnızca bir defa ölç.
  const offsets=new Map();
  function decorY(slot,id,y){
    if(slot==='wall'||slot==='board')return y;
    if(!offsets.has(id)){
      const b=iconPB('decor_'+id);
      const hanging=id==='ruzgar_cani';
      let pad=0;
      while(pad<b.h){
        const j=hanging?pad:b.h-1-pad;
        if(b.d.subarray(j*b.w,(j+1)*b.w).some(v=>v>>>24))break;
        pad++;
      }
      offsets.set(id,Math.round((hanging?-1:1)*pad*32/b.h));
    }
    return y+offsets.get(id);
  }
  function mount(g,slot,x,y){
    if(slot!=='wall'&&slot!=='board')return;
    // Boş panoda asılı bir ürün yerine iki pirinç raptiye ve ip.
    g.fillStyle='#875232';
    for(let i=0;i<32;i++)g.fillRect(x+i,y+5+Math.round(Math.sin(Math.PI*i/31)*4),1,1);
    for(const a of [x,x+29]){
      g.fillStyle=oak;g.fillRect(a,y+3,4,4);g.fillStyle=gold;g.fillRect(a+1,y+3,2,2);
    }
  }
  function badge(g,x,y,icon){
    g.fillStyle=ink;g.fillRect(x-11,y-9,22,18);g.fillRect(x-9,y-11,18,22);
    g.fillStyle=deep;g.fillRect(x-9,y-9,18,18);g.drawImage(iconCanvas(icon),x-8,y-8);
  }
  return {displayRod,rug,windowBay,lamp,planter,beam,box,panel,roof,facade,door,pane,canopy,sign,front,outfitter,bakery,embers,market,boutique,yard,goods,cafe,restaurant,marketUpgrade,home,room,corner,decorY,mount,badge};
})();
