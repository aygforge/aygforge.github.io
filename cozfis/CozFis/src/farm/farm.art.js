'use strict';
/* =====================================================================
   Başak Kasabası — DÜNYA ÇİZİMLERİ
   Binalar tek tek önbelleğe alınır (G = 296 kaldırım çizgisi); arka plan üç paralaks katmandır.
   Akşam/gece: sahne tonu koyulaşır, pencereler (lit dikdörtgenleri) koyulaşmadan yeniden çizilir, kişiler en son ve daha aydınlık çizilir.
   ===================================================================== */
const FarmArt = (() => {
  const W = Waterfront, H = 300, G0 = 296, { box, beam, panel, roof, facade, door, pane, canopy, sign } = W;
  const ink = '#3e2830', oak = '#754233', wood = '#a45a38', honey = '#d68b50', cream = '#fff0c6', gold = '#ffca65';
  const PAL = { sky: ['#62b8e4', '#b4e2f0', '#fff0d0'], sea: ['#4ab0b4', '#24788c', '#123f56'], land: '#8aaa4a', land2: '#6a8a3a', rock: '#a89878' };
  const R = (p, x, y, w, h, c) => p.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h), c), E = (p, x, y, a, b, c, f) => p.ellipse(x, y, a, b, c, f), Q = (p, pts, c) => p.poly(pts, c), L = (p, a, b, c, d, k) => p.line(a, b, c, d, k);
  const GLASS = '#ffdc95';
  /* yanan pencere: lit listesine yazılır */
  const win = (p, x, y, w, h, c, glass) => { pane(p, x, y, w, h, c, glass || GLASS); (p.lit = p.lit || []).push([x + 4, y + 4, w - 8, h - 9]); };
  const dr = (p, cx, y, w, c) => { door(p, cx, y, w, c); (p.lit = p.lit || []).push([cx - w / 2 + 5, y + 6, w - 10, G0 - y - 34]); };
  const put = (p, name, x, y) => p.blit(iconPB(name), Math.round(x), Math.round(y));
  /* ürün kasası */
  function crate(p, x, y, w, icon, n) { for (let i = 0; i < n; i++) put(p, icon, x + 1 + i * ((w - 18) / Math.max(1, n - 1)), y - 11); beam(p, x, y, w, 9, honey); beam(p, x, y + 8, w, 9, wood); }
  function barrel(p, x, c) { box(p, x, 270, 20, 26, c || wood); for (const y of [274, 288]) R(p, x, y, 20, 2, '#5a626e'); R(p, x + 4, 271, 2, 24, light(c || wood, .3)); }
  function hay(p, x, y, w, h) { box(p, x, y, w, h, '#e0ae3e', '#8a5a1e'); for (let i = 0; i < w * h / 14; i++) R(p, x + 2 + ihash(i, x, 1) * (w - 6), y + 2 + ihash(i, x, 2) * (h - 4), 3, 1, i % 3 ? '#f6d068' : '#b87e24'); for (const k of [.3, .7]) R(p, x + w * k, y, 2, h, '#9a4a2a'); }
  function flowers(p, x, w, cols) { box(p, x, 286, w, 10, '#b05a38'); R(p, x + 1, 287, w - 2, 1, '#e08a5a'); for (let i = 3; i < w - 2; i += 4) { E(p, x + i, 283, 3, 3, i % 8 ? '#3f7a3a' : '#5aa04a'); E(p, x + i, 280 - (i % 3), 2, 2, cols[(i / 4 | 0) % cols.length]); } }
  function lampPost(p, x) { R(p, x - 1, 222, 3, 74, ink); R(p, x - 4, 292, 9, 4, ink); box(p, x - 6, 208, 13, 15, '#ffdf8a', ink, 2); Q(p, [[x - 8, 208], [x, 201], [x + 9, 208]], '#355a4a'); }
  const plaque = (p, cx, y, w, key, c) => sign(p, cx, y, w, 'farm.pt.' + key, c);

  // Başak • ana sokak. Malzeme, vitrin ve ahşap işleri bina başına bir kez çizilir.
  const pineGreen='#245947', patina='#28706b', clay='#b34c38', nightBlue='#233d50', wheat='#f1bc53';
  function gable(p,x,y,r,h,c,cap,edge=ink){
    for(let i=-r;i<=r;i++){
      const a=y-h+Math.floor(Math.abs(i)*h/r);
      p.vline(x+i,a,y,i%8===0?dark(c,.21):i>r*.55?dark(c,.13):c);
      R(p,x+i,a-3,1,10,edge);R(p,x+i,a-2,1,6,cap);
      p.set(x+i,a-1,light(cap,.34));if(i%7===0)R(p,x+i,a,1,4,dark(cap,.3));
    }
    beam(p,x-r,y,r*2,5,edge);
  }
  function sprig(p,x,y,n,side=1){
    for(let j=0;j<n;j++){
      const a=x+side*j*4,b=y-Math.round(4*Math.sin(j*.6));
      R(p,a,b,2,5,'#28553d');E(p,a,b-2,4,3,j%3?'#38744a':'#24533e');E(p,a-1,b-3,3,2,'#79a04a');
      if(j%3!==1){E(p,a,b,2,2,j%2?'#ec6951':cream);p.set(a,b,gold);}
    }
  }
  function bulb(p,x,y){
    R(p,x-1,y-6,3,8,ink);box(p,x-4,y,9,13,ink);R(p,x-3,y+2,7,8,gold);R(p,x-2,y+3,3,6,cream);
    R(p,x-5,y-1,11,3,ink);R(p,x-3,y-3,7,2,oak);(p.lit ||= []).push([x-3,y+2,7,8]);
  }
  function crest(p,x,y,key,c){
    for(const [r,col] of [[19,ink],[17,c],[15,honey],[14,cream]])E(p,x,y,r,r,col);
    put(p,key,x-8,y-8);for(const d of [-1,1]){R(p,x+d*16-1,y-1,3,3,gold);R(p,x+d*12,y,1,1,oak);}
  }
  function bracket(p,x,y,d){
    for(let i=0;i<4;i++)L(p,x+i*d,y+20,x+(20+i)*d,y,oak);
    beam(p,d<0?x-3:x,y,4,23);R(p,x-1,y+14,3,3,gold);
  }
  function lintel(p,x,y,w,c=oak){
    beam(p,x,y,w,6,c);
    for(let a=x+4;a<x+w-4;a+=11)R(p,a,y+3,5,1,dark(c,.22));
    for(const a of [x+2,x+w-9]){R(p,a,y+6,7,4,ink);R(p,a+1,y+6,5,3,c);}
  }
  function step(p,x,w){
    box(p,x-w/2-5,289,w+10,7,'#a47854');R(p,x-w/2-4,290,w+8,2,'#f4cf96');
    R(p,x-w/2+5,287,w-10,3,'#bf5337');R(p,x-w/2+7,288,w-14,1,wheat);
  }
  function stand(p,x,y,w,c,goods){
    box(p,x,y,w,21,c,ink,2);
    for(let i=4;i<w-3;i+=7)R(p,x+i,y+2,2,17,dark(c,.3));
    for(let i=0;i<goods.length;i++)put(p,goods[i],x+4+i*(w-23)/Math.max(goods.length-1,1),y-11-i%2*2);
    beam(p,x-2,y,w+4,5,honey);R(p,x+5,y+7,w-10,2,light(c,.28));beam(p,x,y+17,w,4,oak);
  }
  function pot(p,x,y,r,c){
    E(p,x,y-1,r+2,2,'#5a382e');
    Q(p,[[x-r,y-14],[x+r,y-14],[x+r-2,y-1],[x-r+2,y-1]],'#974635');
    R(p,x-r+3,y-12,4,10,'#d17346');beam(p,x-r-2,y-16,2*r+4,5,'#c76240');
    for(let j=-2;j<=2;j++){
      let a=x+j*4,b=y-28+j*j*2;
      L(p,x,y-16,a,b,pineGreen);E(p,a,b+3,4,3,'#548041');E(p,a-1,b,3,3,j%2?c:cream);p.set(a-1,b,gold);
    }
  }
  function wheel(p,x,y,r){
    for(const [k,c] of [[1,ink],[.83,'#323442'],[.6,'#151f2a'],[.5,'#a15a36'],[.4,wheat],[.19,ink]])E(p,x,y,r*k,r*k,c);
    for(let i=0;i<12;i++){const a=i*Math.PI/6;R(p,x+Math.sin(a)*r*.85-1,y+Math.cos(a)*r*.85-1,3,2,'#58515a');}
  }
  function tractorBody(p,x,y){
    const a=x+26,b=y-20;
    box(p,a-15,b-41,35,44,clay,ink,2);box(p,a-11,b-38,26,24,'#78adb7',ink,2);
    Q(p,[[a-8,b-36],[a+5,b-36],[a-8,b-21]],'#deeddd');R(p,a+6,b-38,3,23,ink);beam(p,a-20,b-45,45,7,clay);
    beam(p,a+38,b-40,5,24,nightBlue);R(p,a+37,b-41,9,4,ink);
    box(p,a+18,b-18,46,28,clay,ink,2);R(p,a+20,b-16,42,3,'#f58747');R(p,a+22,b-9,26,3,gold);
    for(let j=50;j<=60;j+=3)R(p,a+j,b-11,2,13,ink);
    beam(p,a+58,b+3,13,6,nightBlue);box(p,a+60,b-15,7,8,gold);wheel(p,a+51,b+7,12);wheel(p,a,b,20);
    R(p,a-16,b-22,32,3,clay);R(p,a-14,b-22,25,1,'#ffab59');
  }
  function silo(p,x,y,w,h){
    E(p,x,y,w/2,14,ink);E(p,x,y,w/2-2,12,'#5a878a');box(p,x-w/2,y,w,h,'#b3cfcb');
    for(let j=2;j<w-1;j++)R(p,x-w/2+j,y+1,1,h-2,j<w*.28?'#ecf3dc':j>w*.68?'#7ba1a7':'#b3cfcb');
    for(let j=0;j<h;j+=14)beam(p,x-w/2-1,y+j,w+2,3,'#668992');
    R(p,x-2,y-22,4,8,ink);R(p,x-4,y-23,8,3,nightBlue);
  }
  function ribbon(p,x,y,w){
    for(let i=0;i<=w;i++){
      const v=y+Math.round(8*Math.sin(i/w*Math.PI));
      p.set(x+i,v,ink);
      if(i%11===4)Q(p,[[x+i-4,v],[x+i+4,v],[x+i,v+9]],['#d75140','#edb744','#398b79',cream][(i/11|0)%4]);
    }
  }
  const special={
    flowers(p){
      box(p,6,186,138,110,'#91c9b0',pineGreen,3);
      for(let i=9;i<140;i+=19){R(p,i,189,16,83,'#c1dfc4');Q(p,[[i,194],[i+15,194],[i,231]],'#ecf4ce');beam(p,i,186,3,92,patina);}
      gable(p,75,185,73,52,'#a6dfc6',patina);beam(p,73,143,5,42,patina);
      for(const d of [-1,1])for(let j=1;j<4;j++)L(p,75+16*j*d,140+11*j,75+14*j*d,185,pineGreen);
      crest(p,75,150,'farm_flower',patina);plaque(p,75,172,122,'flowers',pineGreen);
      for(const x of [10,94]){
        box(p,x,265,46,31,patina);beam(p,x-1,262,48,6,oak);
        for(let j=0;j<2;j++){
          beam(p,x,232+j*30,46,5,wood);
          for(let k=0;k<2;k++)pot(p,x+12+k*22,232+j*30,7,['#e45870','#efaf39','#9663bb','#e96944'][(x+k+j*2)%4]);
        }
        sprig(p,x,201,11);
      }
      dr(p,75,213,32,patina);step(p,75,32);pot(p,21,296,10,'#db5661');pot(p,127,296,10,'#eabe52');
      (p.lit ||= []).push([13,208,40,50],[99,208,39,50]);
    },
    board(p){
      for(const x of [11,88])beam(p,x,177,9,119,wood);
      box(p,6,204,95,71,'#714332',ink,3);box(p,12,211,83,56,'#bd8751',oak,2);
      for(let j=0;j<3;j++){
        const x=16+26*j,y=216+j%2*9;
        box(p,x,y,22,34,j===1?'#edce91':cream,oak);
        R(p,x+9,y+1,4,3,clay);put(p,['ing_corn','farm_ticket','ing_apple'][j],x+3,y+5);
        for(let a=0;a<3;a++)R(p,x+4,y+22+3*a,14-a*2,1,'#99643a');
      }
      roof(p,158,25,clay,17);plaque(p,53,185,104,'board',pineGreen);
      crest(p,53,153,'farm_board',pineGreen);pot(p,16,296,8,'#e9ae4a');sprig(p,98,271,5,-1);
    },
    garden(p){
      for(let x=2;x<193;x+=13){beam(p,x,230,6,55,'#e5ce99');Q(p,[[x,230],[x+3,223],[x+6,230]],cream);}
      for(const y of [238,251])beam(p,0,y,196,5,'#dfbd87');
      for(const x of [22,166]){beam(p,x,172,8,102,wood);bracket(p,x+4,176,x<80?1:-1);}
      lintel(p,16,169,164);plaque(p,98,179,125,'garden',pineGreen);
      for(const x of [22,170])for(let j=0;j<4;j++)sprig(p,x-7,177+16*j,5);
      sprig(p,15,165,19);sprig(p,180,165,16,-1);crest(p,98,161,'farm_sprout',pineGreen);
      R(p,2,269,192,26,'#693e29');for(let i=0;i<48;i++)R(p,6+i*4,272+i%3*5,2,2,'#a56239');
      beam(p,1,285,194,11,wood);beam(p,1,266,194,5,honey);
    },
    field(p){
      for(let i=0;i<8;i++)for(let j=0;j<3;j++){
        const x=9+i*19+(j%2)*6,y=256+j*17;E(p,x,y,10,5,'#5a3929');E(p,x,y-2,9,4,'#8f5331');
        if(i!==3||j!==1)put(p,'ing_carrot',x-7,y-13);
      }
      beam(p,77,174,7,103,oak);beam(p,45,218,70,6,honey);
      Q(p,[[54,217],[68,211],[95,211],[109,217],[102,230],[97,226],[96,248],[65,248],[64,227],[56,233]],'#a4312a');
      for(let i=68;i<=94;i+=6)R(p,i,215,2,32,'#eb7353');
      for(let j=220;j<247;j+=6)R(p,67,j,28,2,'#7a3830');
      box(p,69,226,23,23,'#436b87');R(p,74,231,13,8,'#2b4557');R(p,75,231,11,2,'#8fb9b5');
      E(p,80,202,15,15,ink);E(p,80,202,14,14,'#efbf75');
      for(const d of [-1,1]){R(p,79+d*6,199,3,4,ink);R(p,78+d*9,204,5,2,'#e18453');R(p,69+d*23,216,21,6,wheat);}
      R(p,76,210,9,2,oak);R(p,79,204,5,3,clay);box(p,66,177,29,16,wheat);box(p,57,190,47,6,'#c88637');R(p,67,185,27,5,clay);
      beam(p,19,155,6,101,oak);beam(p,136,155,6,101,oak);plaque(p,80,149,158,'field',oak);ribbon(p,22,170,117);
      hay(p,0,272,29,22);
    },
    tractor(p){
      facade(p,'#a48257',175,oak);roof(p,127,46,'#526453',22);gable(p,80,170,44,56,'#977044',pineGreen);
      crest(p,80,136,'farm_tractor',pineGreen);plaque(p,80,158,140,'tractor',pineGreen);
      box(p,16,197,128,99,'#473234',ink,4);
      for(let j=0;j<5;j++)R(p,21,201+17*j,118,2,'#664234');
      for(const x of [15,128]){beam(p,x,197,17,99,wood);bulb(p,x+8,204);}
      lintel(p,9,188,142);tractorBody(p,30,296);barrel(p,4);hay(p,133,274,25,22);
      for(let i=0;i<6;i++)R(p,43+i*12,204,5,8+i%3*4,i%2?'#c7874c':'#9ba9a1');
    },
    lake(p){
      for(let i=0;i<6;i++){beam(p,8+i*27,260,7,40,oak);R(p,8+i*27,264,7,4,cream);}
      for(let i=0;i<3;i++)L(p,11+i*54,264,65+i*54,288,oak);
      beam(p,0,288,154,9,honey);for(let i=0;i<12;i++)R(p,i*13,289,1,6,oak);
      for(const x of [17,116]){beam(p,x,177,7,111,wood);bulb(p,x+4,226);}
      gable(p,70,183,69,35,patina,nightBlue);plaque(p,70,184,137,'lake',nightBlue);
      crest(p,70,156,'farm_lake',nightBlue);
      E(p,113,257,15,15,ink);E(p,113,257,13,13,clay);E(p,113,257,8,8,nightBlue);
      for(const d of [-1,1]){R(p,109,254+10*d,8,6,cream);R(p,110+10*d,253,6,8,cream);}
      barrel(p,27);for(let j=0;j<13;j++){const x=145+j*3,y=236+ihash(j,5,8)*42;L(p,x,299,x-5,y,pineGreen);R(p,x-6,y-5,3,10,'#80442c');}
    }
  };
  function tuft(p,x,y,c){
    for(let j=0;j<6;j++)L(p,x,y,x+j*3-8,y-3-ihash(j,x,7)*7,j%2?c:'#467541');
  }
  function cow(p,x,y){
    for(const d of [-1,1]){
      R(p,x+12*d-2,y-14,5,14,cream);R(p,x+12*d-2,y-3,5,3,ink);
    }
    E(p,x,y-20,21,14,ink);E(p,x,y-20,20,13,'#fff2d8');
    E(p,x+10,y-22,7,8,ink);E(p,x-4,y-13,7,5,ink);
    for(const d of [-1,1]){
      E(p,x-8+13*d,y-34,7,4,ink);E(p,x-8+13*d,y-34,5,2,'#ce8068');
      Q(p,[[x-8+6*d,y-34],[x-8+10*d,y-44],[x-8+11*d,y-34]],wheat);
    }
    E(p,x-8,y-30,12,11,ink);E(p,x-8,y-30,11,10,cream);E(p,x-3,y-34,4,5,'#634041');
    E(p,x-8,y-22,10,5,'#e5988c');
    for(const a of [-13,-4]){R(p,x+a,y-32,2,4,ink);p.set(x+a,y-32,cream);R(p,x+a,y-23,2,2,'#8c5241');}
    R(p,x-14,y-17,14,2,clay);box(p,x-10,y-16,6,6,gold);
  }
  const finish={
    road(p){
      lintel(p,2,209,82,clay);ribbon(p,5,193,73);sprig(p,1,287,5);bulb(p,71,251);
      for(let j=0;j<4;j++){const x=100+j*20;R(p,x+1,243,14,13,'#497581');Q(p,[[x+1,243],[x+14,243],[x+1,255]],'#a0d3d3');R(p,x+2,244,12,2,'#cee8dc');}
      for(let j=0;j<3;j++){box(p,102+j*18,213+j%2*4,17,13,j===1?patina:clay);R(p,106+j*18,214+j%2*4,3,11,wheat);}
      beam(p,94,274,86,6,oak);R(p,110,267,39,3,'#c96031');R(p,171,269,11,4,cream);
      for(const x of [112,162])wheel(p,x,284,11);
    },
    greengrocer(p){
      gable(p,80,151,39,41,pineGreen,oak);crest(p,80,126,'farm_basket',pineGreen);
      for(const x of [14,117])sprig(p,x,177,8);bracket(p,147,180,-1);
      canopy(p,5,191,100,8,'#477e42');
      stand(p,10,252,88,'#975035',['ing_apple','ing_lemon','ing_pepper','ing_mushroom','ing_onion']);
      for(let i=0;i<3;i++)beam(p,9+32*i,288,28,4,honey);
      bulb(p,122,192);step(p,122,30);tuft(p,150,297,'#85ac49');
    },
    dairy(p){
      gable(p,80,155,63,53,'#bddad9','#355c78');crest(p,80,128,'farm_cow',nightBlue);
      for(const x of [7,98]){canopy(p,x,187,54,6,'#468a9b');lintel(p,x+2,257,52,'#47768a');}
      for(const x of [14,32]){R(p,x+1,277,12,5,nightBlue);R(p,x+6,278,3,3,cream);R(p,x+1,291,12,2,'#73949f');}
      bulb(p,80,192);step(p,80,32);pot(p,106,296,8,'#cd6c48');
    },
    cafe(p){
      beam(p,127,104,21,7,oak);R(p,131,113,10,3,clay);R(p,135,122,9,3,'#b85639');
      crest(p,85,126,'farm_coffee',oak);ribbon(p,15,178,140);
      gable(p,35,212,26,23,'#ca6847',oak);bulb(p,35,199);step(p,36,32);
      lintel(p,61,256,97);for(let i=0;i<7;i++)put(p,i%2?'drink_coffee':'drink_tea',65+i*12,219);
      for(const x of [96,140]){
        beam(p,x-10,274,22,4,honey);R(p,x-6,293,13,3,ink);
        for(const d of [-1,1]){let a=x+d*14;beam(p,a-5,282,11,4,oak);R(p,a-3,286,2,10,ink);R(p,a+3,286,2,10,ink);}
      }
      sprig(p,6,174,5);pot(p,10,296,8,'#f57961');
    },
    home(p){
      gable(p,84,152,36,47,'#dfa25f',clay);crest(p,84,129,'farm_pans',oak);
      for(const x of [10,104]){lintel(p,x,197,54);lintel(p,x,266,54);for(let i=0;i<4;i++)R(p,x+4+i*12,207,9,5,i%2?cream:clay);}
      canopy(p,58,188,52,5,patina);step(p,84,34);bulb(p,54,181);bulb(p,114,181);
      for(let i=0;i<3;i++)R(p,21+i%2*4,114+i*6,10,2,'#546778');
    },
    wear(p){
      gable(p,78,148,36,39,'#f2bc78','#78422d');crest(p,78,126,'farm_cowboy',oak);
      for(const x of [34,122]){
        R(p,x-4,227,8,3,'#925a42');R(p,x-8,264,16,3,oak);
        if(x<80){R(p,x-6,239,13,14,'#3e6351');R(p,x-5,233,2,9,pineGreen);R(p,x+4,233,2,9,pineGreen);R(p,x-3,242,7,4,'#839a57');}
        else{Q(p,[[x-5,242],[x+5,242],[x+12,257],[x-12,257]],'#b83c55');R(p,x-9,254,19,2,cream);R(p,x-5,241,11,2,wheat);}
        beam(p,x-22,272,44,6,oak);
      }
      ribbon(p,11,177,136);step(p,78,32);pot(p,20,296,9,'#e56058');pot(p,135,296,9,'#d78bd4');
    },
    books(p){
      gable(p,62,151,26,53,'#705168',nightBlue);win(p,49,122,26,26,oak);
      for(const x of [11,99])sprig(p,x,155,4);
      canopy(p,5,194,49,5,pineGreen);crest(p,32,196,'farm_cookbook',nightBlue);
      lintel(p,55,195,60,oak);lintel(p,55,264,60,oak);
      for(let j=0;j<3;j++)for(let k=0;k<10;k++)R(p,63+k*4,223+j*16,2,1,k%2?gold:cream);
      pot(p,59,296,8,'#d38bcd');step(p,34,30);bulb(p,114,184);
    },
    mill(p){
      for(let y=112;y<291;y+=9){const r=26+Math.floor((y-96)*.13);
        for(let x=90-r+6;x<90+r-7;x+=11)if(ihash(x,y,6)<.4&&(Math.abs(x-90)>18||y<130))R(p,x,y,7,3,'#d2b998');}
      for(const d of [-1,1])for(let j=0;j<4;j++)L(p,90+30*d,191+j,90+58*d,173+j,oak);
      for(let i=0;i<=10;i++)beam(p,29+12*i,158,4,17,oak);
      for(const y of [156,171])beam(p,26,y,128,6,wood);
      gable(p,90,224,26,16,clay,oak);step(p,90,30);bulb(p,61,232);bulb(p,119,232);
      for(const x of [19,151]){tuft(p,x,279,'#b58c3b');put(p,'ing_flour',x,277);}
    },
    fair(p){
      for(const d of [-1,1])for(let i=0;i<2;i++)L(p,85+d*6,137+i,85+d*82,196+i,'#923741');
      for(let j=0;j<8;j++){
        const x=5+j*20;E(p,x+10,198,10,7,'#903649');E(p,x+10,196,9,6,j%2?'#c74145':cream);
        E(p,x+10,197,2,2,gold);
      }
      for(const x of [13,149]){beam(p,x,195,8,101,'#8e3140');bulb(p,x+4,228);}
      ribbon(p,26,224,119);
      for(let j=0;j<7;j++)Q(p,[[26+17*j,270],[42+17*j,270],[34+17*j,287]],j%2?cream:'#e9a735');
      beam(p,19,289,132,7,nightBlue);
      for(const x of [16,153])for(let j=0;j<3;j++){
        const z=x-7+j*7,b=164-j%2*14;L(p,z,b,x,206,ink);E(p,z,b,7,10,ink);E(p,z,b,6,9,[clay,wheat,patina][j]);R(p,z-3,b-6,2,4,cream);
      }
    },
    orchard(p){
      ribbon(p,44,195,137);beam(p,51,255,121,4,oak);
      stand(p,12,275,44,wood,['ing_apple','ing_apple']);stand(p,164,275,50,wood,['ing_apple','ing_apple','ing_apple']);pot(p,113,296,9,wheat);
    },
    barn(p){
      silo(p,19,142,30,153);
      for(const x of [43,180]){beam(p,x,184,9,109,'#f0c586');bulb(p,x+4,209);}
      for(let j=0;j<4;j++){L(p,10,176+j,31,132+j,ink);L(p,31,132+j,110,104+j,ink);L(p,110,104+j,190,132+j,ink);L(p,190,132+j,210,177+j,ink);}
      // Kiremit sıralarını kırma çatının iki eğimine uydur.
      for(let y=124;y<=171;y+=8){
        const inset=Math.ceil(y<139?36+(139-y)*2.85:17+(171-y)*.57);
        for(let x=inset+(y%16?2:6);x<216-inset;x+=12){
          R(p,x,y,10,1,'#a4352a');R(p,x+1,y+1,8,1,'#d45135');R(p,x,y-3,1,3,'#aa3828');
        }
      }
      gable(p,110,136,24,44,'#a5402d',nightBlue);win(p,98,111,24,19,oak);
      beam(p,5,177,210,8,oak);beam(p,70,210,80,6,wood);
      box(p,76,216,68,80,'#462c2d',oak,2);hay(p,79,249,62,25);cow(p,110,267);
      for(let x=76;x<144;x+=8)beam(p,x,259,8,37,'#9c462d');
      for(const y of [257,287])beam(p,74,y,72,8,'#e9b874');
      for(const x of [78,130]){R(p,x,268,11,4,ink);p.set(x+4,269,cream);}
      for(const x of [39,149]){box(p,x,223,31,68,'#9c352b',cream,2);for(let k=0;k<3;k++){L(p,x+3+k,226,x+26+k,288,cream);L(p,x+3+k,288,x+26+k,226,cream);}}
      tufts(p);
    },
    coop(p){
      gable(p,75,190,55,43,'#c67e44',clay);crest(p,75,165,'farm_egg',oak);beam(p,13,213,124,6,wood);
      for(const x of [21,125])beam(p,x,219,5,55,oak);
      beam(p,24,269,110,6,wood);sprig(p,95,260,8);hay(p,99,278,35,17);
      tuft(p,11,294,'#91aa4b');tuft(p,143,294,'#91aa4b');
    }
  };
  function tufts(p){for(const x of [5,28,190,211])tuft(p,x,296,'#a79949');}

  /* ================= binalar ================= */
  const B = {
    road(p) {                                                            // durak ve köy minibüsü
      for (const x of [8, 70]) beam(p, x, 212, 6, 84, wood); Q(p, [[0, 214], [10, 198], [74, 198], [84, 214]], '#b8482e'); R(p, 1, 213, 82, 3, ink); R(p, 12, 200, 60, 1, '#e8805a');
      R(p, 14, 216, 56, 54, '#e8d4a4'); for (let x = 20; x < 70; x += 8) R(p, x, 216, 1, 54, '#c8ac74'); beam(p, 14, 272, 56, 6, honey); R(p, 18, 278, 4, 18, oak); R(p, 62, 278, 4, 18, oak);
      plaque(p, 42, 222, 82, 'road', '#276067');
      const x = 94; box(p, x, 234, 86, 46, '#f0b03e', ink, 2); R(p, x + 2, 236, 82, 3, '#ffe49a'); R(p, x + 2, 262, 82, 5, '#fff6e0'); for (const a of [6, 26, 46]) box(p, x + a, 242, 17, 15, '#a8dcf0', ink); box(p, x + 66, 242, 16, 32, '#c8e8f4', ink); R(p, x + 80, 266, 5, 6, '#fff2a0');
      R(p, x + 6, 226, 64, 6, '#8a5a34'); for (const a of [10, 26, 44]) E(p, x + a, 224, 7, 6, a === 26 ? '#e08030' : '#d8a83a'); for (const a of [18, 68]) { E(p, x + a, 284, 11, 11, ink); E(p, x + a, 284, 5, 5, '#c8d0d8'); }
    },
    greengrocer(p) {
      facade(p, '#e8d8a8', 172, '#4a7a3a'); roof(p, 138, 34, '#4f8a44', 20); plaque(p, p.w / 2, 158, 142, 'greengrocer', '#2f5a34'); dr(p, 122, 218, 30, '#3f7a44'); win(p, 14, 204, 86, 50, '#4a7a3a'); canopy(p, 6, 192, 100, 8, '#4f9a4a');
      put(p, 'ing_corn', 26, 222); put(p, 'ing_pumpkin', 50, 224); put(p, 'ing_eggplant', 74, 222);
      crate(p, 8, 279, 30, 'ing_tomato', 2); crate(p, 40, 279, 30, 'ing_apple', 2); crate(p, 72, 279, 30, 'ing_carrot', 2); put(p, 'ing_pumpkin', 142, 281);
    },
    dairy(p) {
      facade(p, '#dceaf2', 176, '#3a6a9a'); Q(p, [[0, 178], [24, 134], [80, 112], [136, 134], [160, 178]], '#3a6a9a'); Q(p, [[8, 174], [28, 138], [80, 118], [132, 138], [152, 174]], '#dceaf2'); for (let x = 14; x < 150; x += 7) R(p, x, 150, 1, 26, '#b8ccdc'); beam(p, 0, 175, 160, 6, '#5a90c0');
      E(p, 80, 138, 14, 13, ink); E(p, 80, 138, 12, 11, '#a8dcf0'); put(p, 'farm_cow', 72, 130); plaque(p, 80, 158, 138, 'dairy', '#28507a'); dr(p, 80, 218, 32, '#3a6a9a'); win(p, 14, 208, 44, 52, '#3a6a9a'); win(p, 102, 208, 44, 52, '#3a6a9a');
      put(p, 'ing_milk', 20, 226); put(p, 'ing_yogurt', 36, 228); put(p, 'ing_cheese', 108, 228); put(p, 'ing_butter', 126, 228); for (const x of [14, 32]) { box(p, x, 270, 14, 26, '#c8d4de'); R(p, x + 2, 272, 3, 22, '#f0f6fa'); R(p, x + 3, 265, 8, 6, '#8a9aa8'); } hay(p, 116, 274, 36, 22);
    },
    cafe(p) {
      facade(p, '#b86a4a', 168, '#4a2e28'); for (let y = 172; y < 284; y += 8) for (let x = 8 + (y / 8 % 2) * 6; x < p.w - 14; x += 14) R(p, x, y, 6, 1, '#d88a64'); roof(p, 132, 36, '#5a4a5a', 16); beam(p, 128, 108, 16, 30, '#8a4a38');
      plaque(p, 85, 154, 120, 'cafe', '#4a2e28'); E(p, 85, 138, 13, 12, ink); E(p, 85, 138, 11, 10, cream); put(p, 'farm_coffee', 77, 130); dr(p, 36, 218, 32, '#6a4434'); win(p, 64, 204, 92, 58, '#4a2e28'); canopy(p, 58, 192, 104, 8, '#c84a3a');
      put(p, 'drink_muffin', 74, 238); put(p, 'drink_cheesecake', 98, 238); put(p, 'drink_lemonade', 124, 238); for (const x of [96, 140]) { R(p, x - 9, 274, 20, 3, '#f8f0e0'); R(p, x, 277, 2, 19, ink); } put(p, 'drink_coffee', 88, 260); put(p, 'drink_tea', 134, 260); flowers(p, 62, 22, ['#e8485a', '#ffffff']);
    },
    home(p) {
      facade(p, '#d8b070', 172, '#7a3a2e'); roof(p, 134, 38, '#a8483a', 22); beam(p, 20, 104, 18, 36, '#8a94a0'); R(p, 17, 100, 24, 6, ink); plaque(p, p.w / 2, 158, 146, 'home', '#6a2e2a'); dr(p, 84, 218, 34, '#8a4434'); win(p, 12, 204, 50, 64, '#7a3a2e'); win(p, 106, 204, 50, 64, '#7a3a2e');
      const o = iconPB('farm_oven'), s = iconPB('farm_stove'); for (const [q, x] of [[s, 21], [o, 115]]) for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const v = q.get(i >> 1, j >> 1); if (v >>> 24) p.set(x + i, 226 + j, v); }
      barrel(p, 8, '#a86a3a'); put(p, 'farm_pans', 140, 279); beam(p, 124, 284, 14, 12, honey);
    },
    wear(p) {
      facade(p, '#5aa4a0', 172, '#8a4a2a'); roof(p, 136, 36, '#c87a3a', 26); plaque(p, 78, 158, 134, 'wear', '#7a3a22'); dr(p, 78, 218, 32, '#a85a34'); win(p, 12, 204, 44, 70, '#8a4a2a', '#ffe8b8'); win(p, 100, 204, 44, 70, '#8a4a2a', '#ffe8b8'); canopy(p, 6, 194, 144, 12, '#f2c23a', '#d8623a');
      for (const [x, c, d] of [[34, '#4a7ab8', '#e8f0f4'], [122, '#d84a6a', '#f2c8d0']]) { E(p, x, 226, 4, 4, '#d8b088'); Q(p, [[x - 8, 233], [x + 8, 233], [x + 6, 252], [x - 6, 252]], c); for (let y = 236; y < 251; y += 4) R(p, x - 6, y, 12, 1, d); R(p, x - 1, 252, 2, 12, oak); R(p, x - 9, 222, 18, 2, '#a8693a'); R(p, x - 5, 218, 10, 5, '#a8693a'); }
    },
    books(p) {
      facade(p, '#8a6a9a', 156, '#4a3454'); roof(p, 108, 48, '#4a5a7a', 34); win(p, 46, 122, 32, 30, '#4a3454'); plaque(p, 62, 160, 114, 'books', '#3a2a4a'); dr(p, 34, 218, 30, '#5a4464'); win(p, 58, 200, 54, 66, '#4a3454');
      for (const y of [216, 232, 248]) { R(p, 62, y + 12, 46, 2, oak); for (let i = 0; i < 11; i++) { const h = 8 + ihash(i, y, 1) * 4 | 0; R(p, 63 + i * 4, y + 12 - h, 3, h, ['#c8423a', '#4f86c6', '#e8b83a', '#4a9a5a', '#9a5ac0'][ihash(i, y, 2) * 5 | 0]); } } barrel(p, 98, '#7a5a8a'); put(p, 'farm_cookbook', 100, 256);
    },
    mill(p) {                                                            // kanatlar sahnede döner
      for (let y = 96; y < 296; y++) { const w = 27 + (y - 96) * .13; for (let x = -w; x < w; x++) { const k = (x + w) / (2 * w); p.set(90 + x, y, x < -w + 2 || x > w - 2 ? ink : k < .2 ? '#fff8e8' : k > .8 ? '#c8b48e' : ihash(x >> 2, y >> 2, 4) < .1 ? '#dccba6' : '#f0e4c8'); } }
      Q(p, [[58, 98], [90, 58], [122, 98]], '#a8442e'); for (let i = 0; i < 6; i++) L(p, 90, 60, 62 + i * 11, 96, '#7e2e22'); beam(p, 58, 95, 64, 6, wood); win(p, 78, 136, 24, 26, wood); dr(p, 90, 224, 30, '#8a5a34'); plaque(p, 90, 186, 120, 'mill', '#7a4a22');
      for (const [x, y] of [[14, 278], [32, 278], [23, 262], [138, 278], [156, 278]]) { Q(p, [[x, y + 4], [x + 3, y], [x + 14, y], [x + 17, y + 4], [x + 18, y + 18], [x - 1, y + 18]], '#e8dcc0'); R(p, x + 2, y + 5, 13, 1, '#b8a47e'); R(p, x + 5, y + 9, 7, 4, '#d89a2a'); }
    },
    fair(p) {
      const w = p.w; for (let x = 10; x < w - 10; x++) { const s = Math.floor((x - 10) / 15) % 2; R(p, x, 196, 1, 100, s ? '#d8423a' : '#fff4e0'); } for (let y = 136; y < 196; y++) { const k = (y - 136) / 60, a = w / 2 * (.08 + .92 * k * k * .5 + .42 * k); for (let x = w / 2 - a; x < w / 2 + a; x++) p.set(x, y, Math.floor((x - w / 2 + a) / (2 * a) * 12) % 2 ? '#d8423a' : '#fff4e0'); }
      R(p, w / 2, 112, 2, 26, ink); Q(p, [[w / 2 + 2, 112], [w / 2 + 22, 118], [w / 2 + 2, 124]], '#f2c23a'); for (let x = 4; x < w - 4; x += 10) E(p, x + 5, 197, 5, 5, '#f2c23a'); box(p, 22, 214, w - 44, 66, '#4a2434', ink, 2); (p.lit = []).push([26, 218, w - 52, 12]); for (let x = 30; x < w - 28; x += 12) E(p, x, 222, 2.4, 2.4, '#ffe890');
      const t = iconPB('farm_tins'); for (const x of [34, 74, 114]) p.blit(t, x, 244); beam(p, 18, 260, w - 36, 9, honey); R(p, 22, 269, w - 44, 26, '#3f7ab0'); for (let x = 28; x < w - 28; x += 16) E(p, x + 6, 282, 5, 5, '#f2c23a'); plaque(p, w / 2, 176, 136, 'fair', '#7a2a3a'); put(p, 'decor_farm_duck', w - 52, 230);
    },
    orchard(p) {
      for (const [x, r] of [[46, 36], [110, 42], [178, 36]]) { Harbour.tree(p, x, 296, r, 'summer'); for (let i = 0; i < 13; i++) { const a = i * 2.4, d = Math.sqrt(i / 13) * r * .9; const X = x + Math.cos(a) * d, Y = 296 - r * 1.85 + Math.sin(a) * d * .66; E(p, X, Y, 3.4, 3.4, '#8e1f22'); E(p, X - .5, Y - .5, 2.4, 2.4, '#e2443a'); p.set(X - 1, Y - 1, '#ffb0a0'); } }
      for (let i = 0; i < 9; i++) R(p, 130, 222 + i * 8, 14, 2, '#b87a3a'); L(p, 130, 294, 132, 216, oak); L(p, 144, 294, 142, 216, oak); crate(p, 64, 279, 30, 'farm_apple', 2); plaque(p, 112, 236, 120, 'orchard', '#7a2a2a'); for (const x of [58, 164]) R(p, x, 256, 3, 40, oak);
    },
    barn(p) {
      const w = p.w, m = w / 2; Q(p, [[4, 180], [30, 132], [m, 104], [w - 30, 132], [w - 4, 180]], '#6a2a2a'); Q(p, [[14, 180], [36, 138], [m, 112], [w - 36, 138], [w - 14, 180]], '#c23e30'); box(p, 14, 178, w - 28, 118, '#c23e30', ink, 2); for (let x = 20; x < w - 18; x += 9) { R(p, x, 180, 1, 114, '#94281f'); R(p, x + 1, 180, 1, 114, '#dc6650'); } beam(p, 8, 176, w - 16, 7, cream);
       box(p, m - 34, 212, 68, 84, '#5a2420', cream, 3); Q(p, [[m - 31, 293], [m - 31, 268], [m + 31, 268], [m + 31, 293]], '#d8a83a'); (p.lit = p.lit || []).push([m - 30, 216, 60, 40]); for (const d of [-1, 1]) { const x = m + d * 51 - 16; box(p, x, 212, 32, 84, '#a83428', cream, 3); L(p, x + 3, 215, x + 28, 292, cream); L(p, x + 28, 215, x + 3, 292, cream); }

      plaque(p, m, 188, 130, 'barn', '#6a2222'); hay(p, 4, 270, 34, 26); hay(p, w - 38, 272, 34, 24);
    },
    coop(p) {
      const w = p.w; for (const x of [28, w - 34]) R(p, x, 270, 6, 26, oak); box(p, 18, 210, w - 36, 64, '#e8c074', ink, 2); for (let y = 218; y < 272; y += 8) R(p, 20, y, w - 40, 1, '#b88a44'); Q(p, [[6, 214], [w / 2, 168], [w - 6, 214]], '#8a4a3a'); for (let y = 176; y < 212; y += 6) L(p, w / 2 - (y - 168) * 1.3, y, w / 2 + (y - 168) * 1.3, y, '#a8644e');
      win(p, w - 60, 224, 30, 30, wood); box(p, 32, 230, 28, 44, '#3a2420', wood, 2); Q(p, [[34, 274], [58, 274], [26, 296], [6, 296]], honey); for (let i = 0; i < 5; i++) L(p, 32 - i * 5, 276 + i * 4, 55 - i * 5, 276 + i * 4, oak); plaque(p, w / 2, 194, 108, 'coop', '#6a3a2a');
      for (let i = 0; i < 3; i++) { E(p, 76 + i * 9, 292, 4, 3, i === 1 ? '#fff8ea' : '#e8c8a0'); } R(p, 70, 293, 32, 3, '#d8a83a');
    },
  };
  const trackTractor=()=>Atlas.get('farm:tracktractor:'+lookKey(S.player),()=>{
    const p=new PB(108,92);tractorBody(p,3,91);p.blit(personPB(S.player,'idle0'),19,29);beam(p,43,30,4,24,clay);return p;
  });

  const BW = { road: 184, greengrocer: 160, dairy: 160, cafe: 170, home: 168, wear: 156, flowers: 150, books: 124, mill: 180, board: 107, fair: 170, garden: 196, orchard: 224, barn: 220, coop: 150, field: 160, tractor: 160, lake: 190 };
  const building = id => { const key = 'farm:b:' + id + ':' + I18N.lang; const c = Atlas.get(key, () => { const p = new PB(BW[id], H); (special[id] || B[id])(p); if (finish[id]) finish[id](p); const cv = p.canvas(); cv.lit = p.lit || []; return cv; }); return c; };

  /* ================= arka plan ve zemin ================= */
  // Kır manzarası. Dağ sırası, ekili yamaçlar ve sokak birbirinden bağımsız katmanlar.
  const far=()=>Atlas.get('farm:far',()=>{
    const p=new PB(1300,190);
    Islets.mountains(p,156,144,'#89b5bb',91,false);
    for(let x=0;x<p.w;x++){
      const v=Math.round(97+16*Math.sin(x*.014)+9*Math.sin(x*.038)+8*fbm(x*.06,3,2));
      R(p,x,v,1,102,'#599283');
      const y=Math.round(132+14*Math.cos(x*.017)+11*Math.sin(x*.042));
      R(p,x,y,1,80,'#8eaf62');R(p,x,y,1,3,'#bed178');
      if(x%7===0)Islets.pine(p,x,v+9,12+ihash(x,2,33)*24|0,'summer',true);
    }
    for(const x of [98,498,741,1056]){
      const y=137;
      for(let i=0;i<3;i++)Islets.cottage(p,x+i*23,y+3*i,23,i===1?'#e6a661':'#ffe5bb',false,i===2?'#713e2e':clay);
      for(let j=0;j<6;j++)Harbour.leaves(p,x-8+14*j,146,12,'summer',j);
    }
    return p;
  });
  const mid=()=>Atlas.get('farm:mid',()=>{
    const p=new PB(2400,110),cols=['#dba440','#8da542','#ce8544','#d5af42','#759956'];
    for(let x=0;x<p.w;x++){
      const y=Math.floor(13+10*Math.sin(x*.01)+4*Math.cos(x*.041));
      for(let j=y;j<110;j++){
        const u=x+j*.7+Math.sin(j*.026)*22,k=Math.floor(u/162)%5;
        const r=Math.floor(u+j*.4)%11,c=cols[k];
        p.set(x,j,j<y+2?light(c,.38):r<2?dark(c,.13):r===3?light(c,.18):c);
      }
    }
    for(let i=0;i<27;i++){
      const x=i*90+24,y=58+Math.sin(i*2.6)*9|0;
      if(i%4===1){E(p,x,y,14,14,oak);for(let j=12;j>0;j-=3){E(p,x,y,j,j,j%2?'#f8c65a':'#e39d3b');}}
      if(i%7===2){silo(p,x+17,7,24,58);Islets.cottage(p,x-10,62,56,clay,false,nightBlue);}
      Harbour.leaves(p,x-10,81,19+i%4*3,'summer',i);Harbour.leaves(p,x+25,89,23,'summer',i+7);
    }
    return p;
  });
  const ground=()=>Atlas.get('farm:ground',()=>{
    const p=new PB(640,90);R(p,0,3,640,87,'#6e9545');R(p,0,9,640,40,'#b98d59');
    for(let j=0;j<4;j++)for(let i=-1;i<32;i++){
      const x=i*20+(j%2)*10,y=10+j*8,c=['#deac70','#e5b87c','#deb078','#e5ba86'][ihash(i,j,8)*4|0];
      R(p,x,y,19,7,c);R(p,x+1,y,17,1,'#f7d69b');R(p,x+3,y+5,5,1,dark(c,.06));R(p,x+15,y+6,4,1,'#cf9f68');
    }
    for(let x=0;x<640;x++){
      const y=47+Math.round(Math.sin(x*.078)*2+ihash(x>>1,1,7)*3);
      R(p,x,41,1,y-41,'#a97b4d');R(p,x,41,1,2,'#ffce85');R(p,x,y,1,2,'#94b84b');
      if(x%13===5)tuft(p,x,y+8,'#a6c94c');
      if(x%39===8)sprig(p,x,61,5);
    }
    return p;
  });
  const lampSprite=()=>Atlas.get('farm:lamp',()=>{
    const p=new PB(19,H);beam(p,7,214,5,82,nightBlue);beam(p,4,282,11,14,patina);
    for(const y of [225,279,289])beam(p,3,y,13,4,oak);
    box(p,3,206,13,18,gold,ink,2);R(p,6,209,5,11,cream);Q(p,[[0,208],[9,196],[18,208]],nightBlue);
    R(p,1,207,17,2,ink);R(p,6,202,5,2,patina);E(p,9,196,2,2,wheat);tuft(p,10,296,'#92ab42');return p;
  });
  const treeSprite=i=>Atlas.get('farm:tree'+i,()=>{
    const p=new PB(96,H);
    if(i===1){for(const [x,h] of [[32,99],[58,138]])Islets.pine(p,x,296,h,'summer');}
    else{Harbour.tree(p,47,296,34+4*i,'summer');
      if(i===2)for(let j=0;j<16;j++){
        const a=j*2.4,x=46+Math.sin(a)*Math.sqrt(j)*9,y=216+Math.cos(a)*Math.sqrt(j)*6;
        E(p,x,y,4,4,'#782f26');E(p,x,y-1,3,3,'#cc4732');R(p,x-2,y-3,2,2,'#ffc17a');R(p,x,y-6,3,2,'#97bf56');
      }
    }
    for(let j=0;j<4;j++)Harbour.leaves(p,18+18*j,287,11+j%2*5,'summer',i+j);
    sprig(p,14,291,10);return p;
  });
  const fence=()=>Atlas.get('farm:fence',()=>{
    const p=new PB(64,40);
    for(const y of [12,24])beam(p,-1,y,67,5,'#cc8c53');
    for(const a of [4,36]){beam(p,a,5,7,34,oak);beam(p,a-1,3,9,5,honey);R(p,a+3,14,2,2,cream);tuft(p,a+3,34,'#b1c249');}
    return p;
  });
  const hen=(f,c)=>Atlas.get('farm:hen'+f+c,()=>{
    const p=new PB(20,18),k=c?'#d0854d':'#ffefd2',y=f?9:4;
    for(const x of [6,11]){R(p,x,13,1,3,'#ce732a');R(p,x,15,3,1,gold);}
    Q(p,[[1,3],[8,8],[4,12]],dark(k,.14));E(p,8,10,6,4.5,k);E(p,7,11,3,2,dark(k,.16));
    R(p,5,9,5,1,light(k,.33));E(p,14,y+2,3,3,k);R(p,12,y-2,4,2,clay);R(p,13,y-3,2,1,'#ea4729');R(p,16,y+2,3,2,wheat);R(p,15,y+4,1,2,clay);p.set(15,y+1,ink);
    p.outline(null,.5);return p;
  });

  /* bahçe: bir tarla karesi; k = büyüme 0…1 */
  const plot=(crop,k,wet)=>{
    const stage=!crop?0:k>=1?3:k>.5?2:1;
    return Atlas.get('farm:plot:'+crop+stage+!!wet,()=>{
      const p=new PB(34,34);
      E(p,17,27,16,5,'#67341f');E(p,17,26,15,4,wet?'#724532':'#a8663c');
      for(let j=0;j<9;j++)R(p,j*3+4,25+j%3,2,1,wet?'#bd9270':'#e4ad68');
      if(stage)for(const x of [8,17,25]){
        const h=stage===1?6:stage===2?13:crop==='corn'?22:18;
        R(p,x,26-h,2,h,pineGreen);
        for(let j=0;j<h-3;j+=5)for(const d of [-1,1]){
          const y=26-h+j+(d===1?2:0);Q(p,[[x,y+5],[x+d*6,y+2],[x+d*7,y-1],[x+d*3,y]],d===1?'#62a440':'#97c64b');
        }
        if(stage===2)R(p,x,26-h,3,3,wheat);
      }
      if(stage===3)for(const x of [1,17])p.blit(iconPB('ing_'+crop),x,crop==='corn'?6:crop==='carrot'||crop==='potato'?14:10);
      if(wet){R(p,7,27,4,1,'#9ed4d4');R(p,19,29,5,1,'#97c5b4');}
      p.outline(null,.5);return p;
    });
  };
  function blades(g,x,y,t){
    const blade=Atlas.get('farm:blade',()=>{
      const p=new PB(66,17);beam(p,1,1,64,4,oak);box(p,16,4,48,12,cream,oak);
      for(let j=17;j<64;j+=8){R(p,j,4,1,11,wood);R(p,j+1,5,1,10,'#e7c185');}
      R(p,58,4,5,11,clay);R(p,16,14,48,1,'#d1a371');return p;
    });
    g.save();g.imageSmoothingEnabled=false;g.translate(Math.round(x),Math.round(y));g.rotate(SETTINGS.reduced?.4:t*.5);
    for(let i=0;i<4;i++){g.drawImage(blade,0,-3);g.rotate(Math.PI/2);}g.restore();
    g.fillStyle=ink;g.fillRect(x-5,y-5,11,11);g.fillStyle=honey;g.fillRect(x-3,y-3,7,7);g.fillStyle=gold;g.fillRect(x-2,y-2,4,4);
  }

  /* ================= akşam / gece ================= */
  const TINT = { evening: '#ffd2b4', night: '#7e88c6' }, PEOPLE = { evening: '#ffe6d2', night: '#d0d4f0' }, SHORE = { evening: '#ffd8bc', night: '#7480ba' };
  function multiply(g, col) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
  const shade = (g, dp) => { if (dp !== 'day') multiply(g, TINT[dp]); };
  const toned = new Map();
  function tone(sp, dp, col) { if (dp === 'day') return sp; const key = dp + (col || ''); let m = toned.get(key); if (!m) toned.set(key, m = new WeakMap()); let c = m.get(sp); if (!c) { const [o, x] = mkCanvas(sp.width, sp.height); x.drawImage(sp, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1; x.globalCompositeOperation = 'multiply'; x.fillStyle = (col === 'shore' ? SHORE : PEOPLE)[dp]; x.fillRect(0, 0, sp.width, sp.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(sp, 0, 0); m.set(sp, c = o); } return c; }
  function person(g, look, pose, x, footY, flip, dp) { const sp = tone(personSprite(look, pose, flip), dp || 'day'); g.fillStyle = 'rgba(48,28,30,.28)'; g.fillRect(Math.round(x) - 7, footY - 1, 14, 2); g.drawImage(sp, Math.round(x - CH_W / 2), Math.round(footY - 30)); }
  const glow = (r, col) => Atlas.get('farm:glow' + r + col, () => { const [c, x] = mkCanvas(r * 2, r * 2); x.fillStyle = col; for (let k = 12; k >= 1; k--) { x.globalAlpha = .04; const q = r * k / 12; for (let y = -q; y < q; y += 2) { const w = Math.floor(Math.sqrt(q * q - y * y) / 2) * 2; x.fillRect(r - w, Math.round(r + y), w * 2, 2); } } return c; });

  /* ================= göl ================= */
  const SURF = 236;
  // Her avlak için sabit silüet. Öndeki karakter ve misina boş alanda kalır.
  function reeds(p,x,y,n){
    for(let i=0;i<n;i++){
      const xx=x+i*4,h=8+Math.floor(ihash(i,x,3)*37),a=xx+(i%2?3:-5);
      L(p,xx,y,a,y-h,pineGreen);L(p,xx+1,y,a+1,y-h,'#739d47');
      if(i%3===0){R(p,a-1,y-h-7,4,10,'#67362b');R(p,a,y-h-6,1,7,'#b86838');}
      else Q(p,[[xx,y],[xx-8,y-h*.8],[xx-3,y]],i%2?'#518044':'#91aa49');
    }
  }
  const lakeFar=i=>Atlas.get('farm:lakefar:'+i,()=>{
    const p=new PB(800,202),y=200,off=i*60;
    Islets.mountains(p,y,[127,151,174][i],['#92b4b1','#82adbd','#7b9eaf'][i],47+i*17,i===2);
    for(let x=0;x<p.w;x++){
      const a=y-27-Math.floor(17*Math.sin(x*.016+i)+fbm(x*.013,i+1,3)*34);
      R(p,x,a,1,y-a,'#4d8278');if(x%9===0&&(x-off<130||x-off>237))Islets.pine(p,x,a+10,14+Math.floor(ihash(x,i,4)*26),'summer',true);
    }
    function island(a,b,k){
      a+=off;b+=off;
      for(let x=a;x<=b;x++){
        const h=Math.round(Math.sin((x-a)*Math.PI/(b-a))**.6*(k+9*vnoise(x*.09,23)));
        R(p,x,y-h,1,h,'#81654a');R(p,x,y-h,1,4,'#96b351');R(p,x,y-3,1,2,'#c49c63');
      }
      for(let x=a+20;x<b-18;x+=18)Harbour.leaves(p,x,y-k-4,12+ihash(x,i,3)*7,'summer',x);
    }
    if(i===0){
      island(-60,144,21);island(300,693,20);
      for(let j=0;j<6;j++)Harbour.tree(p,402+j*43,y-13,18+4*(j%3),'summer');
      for(let x=320;x<678;x+=112)reeds(p,x,199,13);
      Islets.cottage(p,510,184,57,'#d77642',false,nightBlue);
      Islets.cottage(p,70,185,42,'#d38955',false);Islets.cottage(p,110,180,35,cream,false,nightBlue);
    }else if(i===1){
      island(-30,157,27);island(409,689,25);
      for(const x of [287,365,426]){beam(p,x,158,7,42,oak);beam(p,x-5,156,17,7,wood);}
      for(let x=286;x<490;x++){
        const z=157+Math.round(15*((x-375)/115)**2);
        R(p,x,z,1,6,oak);R(p,x,z,1,2,honey);
        if(x%11===0)R(p,x,z-8,2,8,wood);R(p,x,z-9,1,2,ink);
      }
      for(const [x,w,c] of [[110,56,cream],[175,44,'#c7673a'],[494,38,cream],[540,54,'#cd6040'],[594,44,'#f5b657']])Islets.cottage(p,x,183,w,c,false,x%3?nightBlue:clay);
      for(const x of [45,193,642,669])Islets.pine(p,x,183,67,'summer');
    }else{
      island(352,483,22);island(-33,90,26);island(540,687,16);
      for(let j=0;j<6;j++)Islets.pine(p,488+j*17,184,41+Math.floor(31*ihash(j,2,5)),'summer');
      for(const [x,a] of [[437,28],[651,38]]){
        R(p,x,y-a-6,1,a,ink);Q(p,[[x-2,y-a-6],[x-2,y-9],[x-a*.54,y-9]],cream);Q(p,[[x+2,y-a*.76],[x+2,y-9],[x+a*.45,y-9]],x===437?clay:wheat);
        Q(p,[[x-a*.7,y-7],[x+a*.6,y-7],[x+a*.44,y],[x-a*.48,y]],ink);R(p,x-7,y-5,13,2,honey);
      }
    }
    // Arka kıyıyı ön plandan hafif pusla ayır.
    const haze=new Map();
    for(let n=0;n<p.d.length;n++){
      const v=p.d[n];if(!v)continue;
      let c=haze.get(v);
      if(c===undefined){c=U32(light(u32hex(v),.115));haze.set(v,c)}
      p.d[n]=c;
    }
    return p;
  });
  const edge=()=>Atlas.get('farm:edge',()=>{
    const p=new PB(250,150);
    for(let x=0;x<250;x++){
      let y=Math.floor(29+Math.sin(x*.058)*4);
      if(x%18===3)Harbour.leaves(p,x,23,13,'summer',x);
      R(p,x,y,1,150,'#2f8595');R(p,x,y,1,28,'#46a5a1');R(p,x,y,1,2,'#b3e0bf');
      if(x%11<4)R(p,x,y+3,2,7,'#4e9388');
    }
    for(let y=34;y<150;y++){
      const n=19+Math.floor(6*Math.sin(y*.09)+4*vnoise(y*.12,4));
      R(p,0,y,n,1,y<100?'#d8ac74':'#779947');R(p,n,y,5,1,'#f5cd8b');R(p,n+5,y,3,1,'#b7eacc');
    }
    reeds(p,12,94,7);reeds(p,191,58,13);return p;
  });
  const lakeBed=i=>Atlas.get('farm:bed:'+i,()=>{
    const p=new PB(640,124);
    for(let x=0;x<640;x++){
      const y=95+i*7+Math.floor(8*Math.sin(x*.029)+7*fbm(x*.08,i,3));
      R(p,x,y,1,124,'#345760');R(p,x,y,1,6,'#65827a');R(p,x,y,1,2,'#94a68a');
      if(x%19===3)E(p,x,y,5+ihash(x,2,3)*6,5,'#3e6468');
      if(x%27===3)R(p,x,6+x%6,19,1,'#79c1b0');
    }
    for(let j=0;j<19;j++){
      const x=ihash(i,j,37)*640|0;
      for(let d=-2;d<=2;d++){
        const h=8+ihash(j,d,7)*28|0;
        for(let k=0;k<h;k++)R(p,x+d*k*.22+Math.sin(k*.27+d)*2,108-k,2,2,d%2?'#245b54':'#4c8264');
      }
      E(p,x,111,11,6,'#304e56');E(p,x-1,109,8,4,'#638078');
    }
    return p;
  });
  const lily=i=>Atlas.get('farm:pad:'+i,()=>{
    const p=new PB(25,17);E(p,11,11,11,3,'#235651');E(p,10,10,10,2,'#72a847');R(p,4,9,10,1,'#b0c663');E(p,19,13,5,2,'#468752');
    if(i!==1){
      for(let j=-2;j<=2;j++)Q(p,[[11,10],[11+j*3-2,3+Math.abs(j)*2],[11+j*3+2,2+Math.abs(j)*2]],j%2?'#f9949e':'#ffe3c7');
      R(p,9,7,4,2,gold);
    }return p;
  });
  const shore=i=>Atlas.get('farm:shore'+i,()=>{
    const p=new PB(300,278);
    if(!i){
      for(let x=0;x<300;x++){
        const y=140+Math.floor(Math.max(0,(x-181)/119)**2*143);
        R(p,x,y,1,156,'#705238');R(p,x,y,1,9,'#ac7c43');R(p,x,y,1,4,'#79a443');R(p,x,y,1,2,'#bbcf58');
        for(let j=0;j<9;j++)R(p,x,y+10+j*15+Math.sin(x*.062+j*2)*4+4*vnoise(x*.11,j),1,3+j%2,((x-j*5)>>4)%2?'#8f6942':'#584840');
      }
      Harbour.tree(p,44,140,41,'summer');Harbour.leaves(p,16,126,25,'summer',88);Harbour.leaves(p,89,130,19,'summer',4);
      reeds(p,1,142,16);reeds(p,213,151,7);sprig(p,81,136,14);
      for(let j=0;j<4;j++){E(p,201+7*j,156+j*3,8,6,'#50453f');E(p,200+7*j,153+j*3,6,3,'#ba9364');}
    }else if(i===1){
      for(const x of [16,76,136,206]){
        beam(p,x,138,11,147,oak);R(p,x+2,157,7,8,'#584038');if(x<200)for(let j=0;j<5;j++)L(p,x+4,191+j,x+61,143+j,oak);
      }
      for(const x of [6,60,114]){beam(p,x,104,8,39,wood);beam(p,x-2,102,12,6,honey);}
      for(let j=0;j<108;j++)R(p,10+j,110+9*Math.abs(Math.sin(j*Math.PI/54)),1,3,'#c79e63');
      beam(p,0,140,237,12,wood);for(let x=0;x<234;x+=13){beam(p,x,140,13,6,honey);R(p,x+2,143,2,2,oak);}
      barrelLake(p);stand(p,107,119,43,wood,['fishI']);beam(p,225,92,6,48,oak);box(p,219,95,18,15,gold,ink,2);
      gable(p,228,92,12,8,patina,ink);R(p,226,96,2,13,ink);
    }else{
      for(let y=0;y<20;y++){
        const a=Math.round(89+y*.96),b=Math.round(266-y*.72);
        R(p,a,135+y,b-a,1,y<2||y%7===0?ink:y<5?wheat:y<16?'#ab5130':y<20?cream:patina);
        if(y%7===1)R(p,a+2,135+y,b-a-4,1,honey);
      }
      for(const x of [129,226])beam(p,x,131,21,5,wood);
      beam(p,116,116,19,15,patina);R(p,119,121,13,2,cream);
      for(let k=0;k<4;k++)L(p,139,117+k,84,166+k,k===0?ink:honey);
      Q(p,[[95,154],[103,158],[80,179],[72,174]],oak);
      for(const x of [156,216]){box(p,x-3,132,9,16,cream,ink);R(p,x-2,137,7,4,clay);}
      R(p,239,141,12,3,wheat);
    }
    return p;
  });
  function barrelLake(p){beam(p,33,111,27,29,wood);for(const y of [112,130])beam(p,32,y,29,5,nightBlue);put(p,'farm_basket',37,99);}

  return { trackTractor, lakeBed, edge, lily, PAL, SURF, H, G0, BW, building, far, mid, ground, lampSprite, treeSprite, fence, hen, plot, blades, shade, tone, person, glow, multiply, lakeFar, shore, box, beam };
})();
window.FarmArt = FarmArt;
