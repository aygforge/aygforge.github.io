'use strict';
/* =====================================================================
   Başak Kasabası — MİNİ OYUNLAR
   Tek sahne (FarmGame), altı oyun: apple (elma toplama), milk (süt sağma), eggs (yumurta eşleştirme),
   mole (köstebek kovalama), tractor (traktörle hasat), tins (teneke devirme).
   Her oyun: init(s) · update(s, dt) · draw(g, s) · tap(s, x, y) · dir(s, d). s.add(puan, x, y) puan yazar.
   Ödül ve günlük sınır: Farm.Games.finish
   ===================================================================== */
const FarmGames = (() => {
  const C = FARM_CFG, A = FarmArt, rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)];
  const icon = (g, n, x, y, k) => { const c = iconCanvas(n), w = c.width * (k || 1), h = c.height * (k || 1); g.drawImage(c, Math.round(x - w / 2), Math.round(y - h / 2), w, h); };
  const txt = (g, s, x, y, c, sc) => drawText(g, s, Math.round(x - textWidth(s, sc || 1) / 2), Math.round(y), c, sc || 1, '#2a1424');
  const GY = 300;
  const disc = (g, cx, cy, rx, ry, c) => { g.fillStyle = c; for (let y = -Math.floor(ry); y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - y * y / (ry * ry + .01)))); if (w) g.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2, 1); } };
  function country(g, cam, up) { const Y = 300 - (up || 0), f = A.far(), x = -Math.round((cam || 0) * .1) % Math.max(1, f.width - LW); drawSky(g, 'farm', A.PAL.sky, 'sunny', 300, cam || 0); g.drawImage(f, x, Y - 220); if (!up) g.drawImage(A.mid(), 0, Y - 104); }
  const soil = g => g.drawImage(A.ground(), 0, GY - 8);

  // Statik sahne parçaları. Aynı anda yalnızca son mini oyunun büyük arka planını tut.
  const {box,beam,pane}=Waterfront,ink='#3a2932',berry='#b44538',teal='#206562',gold='#f7bd52',cream='#fff1cc',oak='#83462e';
  let previous;
  function scenery(g,id,make){
    if(previous!==id){Atlas.drop('farm:stage:');previous=id;}
    g.drawImage(Atlas.get('farm:stage:'+id,()=>{const p=new PB(640,360);make(p);return p;}),0,0);
  }
  function plank(p,x,y,w,h,c){
    beam(p,x,y,w,h,c);for(let j=0;j<Math.floor(w*h/210);j++){
      const a=x+4+(ihash(j,x,y)*Math.max(w-14,1)|0),b=y+4+(ihash(j,y+43,x)*Math.max(h-12,1)|0);
      p.rect(a,b,w>h?7:1,w>h?1:6,j%2?light(c,.16):dark(c,.16));
    }
  }
  function straw(p,x,y,w,h){
    box(p,x,y,w,h,'#d29438','#7a4626',2);
    for(let j=0;j<w*h/14;j++){
      let a=x+3+ihash(j,4,x)*(w-11),b=y+4+ihash(9,j,x)*(h-6);
      p.line(a,b,a+6,b-2+j%3,j%3?'#efae41':'#f9cf67');
    }
    for(const a of [x+w*.25,x+w*.75])beam(p,a,y,4,h,oak);
  }
  function bulbs(p,y,n,col){
    for(let x=0;x<640;x++){
      const b=Math.round(y+12*Math.abs(Math.sin(Math.PI*x/n)));p.rect(x,b,1,2,ink);
      if(x%21===4){p.rect(x-1,b,3,6,ink);p.ellipse(x,b+7,4,5,'#a46535');p.ellipse(x,b+6,3,4,col||cream);p.rect(x-1,b+5,2,3,'#fffbe1');}
    }
  }
  function rail(p,x,y,w){
    for(let a=x;a<x+w;a+=49){plank(p,a,y,10,54,oak);beam(p,a-2,y-3,14,6,'#bc7c43');}
    for(let i=0;i<2;i++)beam(p,x,y+10+i*22,w,8,'#ac6a38');
  }
  function orchard(p){
    rail(p,0,251,640);
    for(const [x,h] of [[21,205],[132,168],[293,195],[480,166],[619,210]]){
      const y=298-h;
      p.ellipse(x,297,38,4,'#79512f');
      p.poly([[x-23,300],[x-12,274],[x-8,y],[x+13,y],[x+10,274],[x+24,300]],'#583727');
      p.rect(x-7,y,10,h-8,'#935237');p.rect(x-6,y,3,h-16,'#bf7543');
      for(let j=0;j<4;j++){let d=j%2?1:-1,b=y+69+j*16;
        for(let k=0;k<10;k++)p.line(x,y+66+k,x+d*(45+j*6),b-56+k-10*j,k<4?oak:'#643726');
      }
      for(let j=0;j<6;j++)Harbour.leaves(p,x+(j-3)*29,y+Math.abs(j-3)*9,43-j%2*6,'summer',x+j);
      Harbour.leaves(p,x,y-13,46,'summer',h);
    }
    for(let i=0;i<36;i++){let x=ihash(i,4,7)*640|0; p.line(x,298,x-4,290,'#82a840');p.rect(x-6,289,4,3,i%2?gold:cream);}
  }
  function barnRoom(p){
    for(let i=0;i<21;i++)plank(p,i*32,0,33,270,i%3===0?'#a14531':'#944232');
    p.rect(0,263,640,97,'#c5924b');
    for(let j=0;j<460;j++){const x=ihash(j,4,9)*640,y=264+ihash(j,5,8)*96;p.line(x,y,x+8,y+j%5-2,j%3?'#e4b659':'#b17a40');}
    for(const x of [28,481]){
      pane(p,x,107,132,95,oak,'#9edbc9');for(let a=0;a<4;a++)Harbour.leaves(p,x+21+29*a,180,15,'summer',a);
      for(const a of [40,82])beam(p,x+a,109,6,89,oak);beam(p,x,149,132,6,oak);beam(p,x-8,198,148,10,'#d39856');
      straw(p,x-13,225,96,52);straw(p,x+16,185,73,40);straw(p,x+65,237,71,46);
    }
    for(const x of [0,165,453,625])plank(p,x,0,14,266,'#643528');
    plank(p,0,76,640,14,'#693528');bulbs(p,78,155);
    p.ellipse(312,266,110,11,'#a46735');
  }
  function dairyCow(){
    const p=new PB(250,180),milk='#fff3d5',spot='#493439',shade='#d2b596',pink='#ee8f80';
    const hoof=(x,c,b)=>{p.poly([[x-10,80],[x+11,86],[x+8,135],[x+11,161],[x-9,161],[x-6,137]],c);p.rect(x-8,143,17,5,b);box(p,x-10,156,23,12,spot,ink,2);p.rect(x-7,157,10,2,'#84605a');};
    hoof(94,shade,oak);hoof(176,shade,oak);
    for(let i=0;i<5;i++)p.line(201,52,235+i,105,i<2?spot:cream);
    p.ellipse(236,111,6,11,spot);
    p.ellipse(139,116,34,20,'#cc746a');p.ellipse(136,115,32,17,'#f6ae99');
    for(const x of [120,142]){p.rect(x,126,8,16,pink);p.rect(x+1,132,2,8,'#ffceaf');}
    p.ellipse(132,81,89,47,shade);p.ellipse(132,77,88,45,milk);p.rect(87,32,92,68,milk);
    p.ellipse(178,75,44,43,milk);hoof(203,milk,shade);hoof(65,milk,shade);
    for(const [x,y,w,h] of [[111,52,26,19],[124,63,14,18],[183,81,25,28],[161,84,18,13],[71,104,14,18],[201,124,9,10],[194,50,11,8]])p.ellipse(x,y,w,h,spot);
    p.ellipse(69,92,17,21,milk);p.poly([[46,79],[88,86],[76,100],[43,102]],berry);box(p,55,96,14,14,gold);p.rect(53,106,18,4,'#b07629');p.rect(58,98,3,7,cream);
    for(const d of [-1,1]){
      const x=45+d*32;
      p.poly([[x,29],[x+10*d,26],[x+13*d,36],[x+7*d,46],[x-15*d,44]],spot);p.ellipse(x,36,7,4,'#da937f');
      const a=44+d*13;
      p.poly([[a-7,27],[a+d*9,7],[a+8,31]],'#d2a36c');p.rect(a,16,4,10,'#f3d789');
    }
    p.ellipse(45,53,31,35,shade);p.ellipse(45,50,30,33,milk);p.ellipse(27,43,13,18,spot);p.ellipse(55,27,15,7,spot);
    for(const x of [32,56]){
      p.ellipse(x,50,7,9,cream);p.ellipse(x-1,50,5,7,ink);p.rect(x-3,45,3,4,'#ffffff');
      p.ellipse(x+(x<42?-7:7),61,6,3,'#edaa84');p.line(x-5,39,x+3,37,ink);
    }
    p.ellipse(41,74,29,15,'#9b4e49');p.ellipse(41,72,28,15,'#ef9a89');
    for(const x of [30,51]){p.ellipse(x,69,4,5,'#974a47');p.rect(x-2,64,4,1,cream);}
    p.line(36,79,42,81,oak);p.line(42,81,48,79,oak);p.outline(null,.52);return p;
  }
  function eggTable(p){
    for(let i=0;i<14;i++)plank(p,-2,28*i,645,28,i%3?'#a15e39':'#955037');
    for(let x of [3,521]){straw(p,x,115,114,189);for(let j=0;j<3;j++)p.blit(iconPB('farm_egg'),x+12+j*38,174+j%2*31);}
    box(p,106,78,428,238,'#7c4930',ink,3);box(p,113,85,414,224,'#3c695b','#dfaa60',3);
    for(let i=0;i<6;i++)beam(p,118,101+i*38,405,2,'#396355');
    for(const x of [7,540])for(let y of [92,258]){Harbour.leaves(p,x+41,y+22,36,'summer',y);p.blit(iconPB('farm_flower'),x+41,y+13);}
  }
  function dirt(p){
    rail(p,0,112,640);
    p.rect(0,158,640,202,'#965334');
    for(let j=0;j<5;j++){
      const y=158+j*38;
      p.rect(0,y,640,7,'#713f30');p.rect(0,y+7,640,3,'#b97745');
      for(let k=0;k<139;k++){
        const x=ihash(k,j,3)*639|0,b=y+10+ihash(k,j,4)*26|0;p.rect(x,b,k%6+1,2,k%3?'#a7653b':'#75402c');
      }
    }
    for(let x=8;x<640;x+=31)p.blit(iconPB('ing_carrot'),x,146);
    for(let x=0;x<640;x+=18)Harbour.leaves(p,x,336+x%7,23,'summer',x);
    for(const x of [0,575]){straw(p,x,222,66,94);straw(p,x+6,182,49,42);}
  }
  function fairground(p){
    p.rect(0,0,640,360,'#773046');
    for(let i=0;i<16;i++){const x=i*40;p.rect(x,0,28,360,'#9d394a');p.rect(x,0,4,360,'#b44c49');p.rect(x+30,0,6,360,'#602739');}
    for(let x=0;x<640;x+=40)p.ellipse(x+20,63,20,17,x%80?cream:berry);
    for(const x of [17,570]){
      plank(p,x,0,46,360,'#634133');for(let j=0;j<8;j++){p.ellipse(x+23,28+j*41,7,7,'#ac653a');p.ellipse(x+23,27+j*41,5,5,cream);}
    }
    bulbs(p,86,160,gold);
    for(const x of [105,532])for(let i=0;i<3;i++){
      const a=x+(i-1)*19,y=157-i%2*31;p.line(x,245,a,y,cream);p.ellipse(a,y,17,24,ink);p.ellipse(a,y-2,16,22,[teal,gold,berry][i]);p.ellipse(a-7,y-11,4,6,cream);
    }
    for(let j=0;j<16;j++)plank(p,60+j*33,259,33,110,teal);
    for(let j=0;j<3;j++)beam(p,56,252+5*j,528,6,j%2?gold:oak);
    for(let j=0;j<13;j++){const x=60+j*40;p.poly([[x,272],[x+40,272],[x+20,300]],j%2?cream:berry);p.ellipse(x+20,280,3,3,gold);}
  }
  function lanes(p){
    rail(p,0,105,640);p.rect(0,148,640,160,'#b58342');
    for(let i=0;i<3;i++){
      const y=148+i*52;p.rect(0,y,640,48,i%2?'#d5a454':'#e3b967');
      for(let a of [6,39]){p.rect(0,y+a,640,4,'#c99143');p.rect(0,y+a+4,640,1,'#f3cd7e');}
      for(let j=0;j<104;j++)p.rect(ihash(j,i,4)*640,y+ihash(j,i,13)*44,3+j%6,1,j%2?'#bf8839':'#edc878');
    }
    p.rect(0,304,640,56,'#628b39');for(let i=0;i<640;i+=5){
      let y=304+i%9;p.line(i,y+15,i+3,y,'#bed459');p.rect(i,y+14,3,3,'#aab548');
    }
  }

  const GAME = {
    /* düşen elmaları sepetle yakala; çürükten kaç */
    apple: {
      keys: true,
      init(s) { s.x = 320; s.items = []; s.next = .4; s.face = 1; },
      dir(s, d) { s.move = d; if (d) s.to = null; }, tap(s, x) { s.to = clamp(x, 40, 600); },
      update(s, dt) {
        const sp = 235; let v = s.move || 0; if (!v && s.to != null) { const d = s.to - s.x; if (Math.abs(d) < 5) s.to = null; else v = Math.sign(d); } s.v = v; if (v) { s.face = v; s.x = clamp(s.x + v * sp * dt, 40, 600); s.walk = (s.walk || 0) + dt; }
        s.next -= dt; if (s.next <= 0) { const k = s.t / s.sec; s.next = lerp(.85, .5, k); const r = Math.random(); s.items.push({ x: clamp(s.x + rnd(-210, 210), 60, 580), y: 104 + rnd(-14, 14), v: lerp(78, 135, k) * rnd(.9, 1.15), k: r < .1 ? 'gold' : r < .3 ? 'bad' : 'ok', w: .45 }); }
        for (const q of s.items) { if (q.w > 0) { q.w -= dt; continue; } q.y += q.v * dt; q.v += 60 * dt; if (!q.d && q.y > GY - 46 && q.y < GY - 18 && Math.abs(q.x - s.x) < 21) { q.d = 1; if (q.k === 'bad') { s.add(-15, q.x, q.y); s.combo = 0; Sound.sfx('error'); } else { s.combo = (s.combo || 0) + 1; s.add((q.k === 'gold' ? 30 : 10) + (s.combo % 10 === 0 ? 10 : 0), q.x, q.y); Sound.sfx(q.k === 'gold' ? 'coin' : 'click'); } } if (q.y > GY + 4) { if (!q.d && q.k !== 'bad') s.combo = 0; q.d = 1; } }
        s.items = s.items.filter(q => !q.d);
      },
      draw(g, s) {
        country(g);soil(g);scenery(g,'apple',orchard);
        for (const q of s.items) { const sh = q.w > 0 ? Math.round(Math.sin(s.t * 40) * 1) : 0; if (q.k === 'gold') { g.globalAlpha = .4; disc(g, q.x, q.y, 13, 13, '#ffe070'); g.globalAlpha = 1; } icon(g, q.k === 'gold' ? 'farm_goldapple' : q.k === 'bad' ? 'farm_badapple' : 'ing_apple', q.x + sh, q.y); }
        drawPerson(g, S.player, s.v ? 'walk' + Math.floor((s.walk || 0) * 10) % 4 : 'idle0', s.x, GY + 6, s.face < 0); icon(g, 'farm_basketw', s.x, GY - 30, 2);
      }
    },
    /* işaret yeşil bölgedeyken dokun */
    milk: {
      init(s) { s.pos = 0; s.dirr = 1; s.zone = .5; s.zw = .24; s.speed = .75; s.fill = 0; s.drop = []; s.side = 0; },
      tap(s) {
        const d = Math.abs(s.pos - s.zone); if (s.lock > 0) return; s.side ^= 1; s.sq = .18;
        if (d < s.zw * .2) { s.combo = (s.combo || 0) + 1; s.add(20, 470, 170); Sound.sfx('perfect'); s.fill += 1.5; } else if (d < s.zw / 2) { s.combo = (s.combo || 0) + 1; s.add(10, 470, 170); Sound.sfx('plop'); s.fill += 1; } else { s.combo = 0; s.add(-5, 470, 170); Sound.sfx('error'); s.lock = .5; s.moo = .8; return; }
        for (let i = 0; i < 6; i++) s.drop.push({ x: 300 + s.side * 22 + rnd(-2, 2), y: 214 + i * 5, v: 160 }); s.speed = Math.min(1.6, s.speed + .035); s.zw = Math.max(.15, s.zw - .004); let z; do z = rnd(.16, .84); while (Math.abs(z - s.zone) < .2); s.zone = z;
      },
      update(s, dt) { s.lock = Math.max(0, (s.lock || 0) - dt); s.moo = Math.max(0, (s.moo || 0) - dt); s.sq = Math.max(0, (s.sq || 0) - dt); if (!s.lock) { s.pos += s.dirr * s.speed * dt; if (s.pos > 1) { s.pos = 1; s.dirr = -1; } if (s.pos < 0) { s.pos = 0; s.dirr = 1; } } for (const q of s.drop) q.y += q.v * dt; s.drop = s.drop.filter(q => q.y < 262); },
      draw(g, s) {
        scenery(g,'milk',barnRoom);

        const c=Atlas.get('farm:bigcow',dairyCow);
        g.drawImage(c, 174 + (s.lock > 0 ? Math.round(Math.sin(s.t * 50) * 3) : 0), 92); if (s.moo > 0) txt(g, Farm.T('moo'), 130, 116, '#fff6d8', 2);
        if (s.sq > 0) { g.fillStyle = '#ffd0d0'; g.fillRect(294 + s.side * 22, 226, 8, 10); }
        g.fillStyle = '#fff'; for (const q of s.drop) g.fillRect(Math.round(q.x), Math.round(q.y), 2, 6);
        g.drawImage(Atlas.get('farm:pail',()=>{
          const p=new PB(60,44);box(p,2,1,56,42,'#7e999e',ink,2);p.rect(7,3,44,36,'#c6dfda');p.rect(11,4,37,35,'#8aa5b0');
          for(let j=0;j<4;j++)p.rect(8,11+7*j,5,2,cream);
          beam(p,0,0,60,6,teal);beam(p,2,38,56,5,teal);return p;
        }),283,250);
        const f=Math.min(30,s.fill); g.fillStyle='#fff';g.fillRect(290,288-f,46,f);
        g.save(); g.scale(2, 2); drawPerson(g, S.player, 'idle0', 218, 145, true); g.restore();
        const X = 170, Y = Math.min(308, Math.round(V5.view.y1) - 26), WW = 300; g.fillStyle = '#2a1424'; g.fillRect(X - 4, Y - 4, WW + 8, 24); g.fillStyle = '#6a4a3a'; g.fillRect(X, Y, WW, 16); g.fillStyle = '#4aa85a'; g.fillRect(Math.round(X + (s.zone - s.zw / 2) * WW), Y, Math.round(s.zw * WW), 16); g.fillStyle = '#f6d84a'; g.fillRect(Math.round(X + (s.zone - s.zw * .2) * WW), Y, Math.round(s.zw * .4 * WW), 16); g.fillStyle = '#fff'; g.fillRect(Math.round(X + s.pos * WW) - 2, Y - 6, 5, 28); g.fillStyle = '#c8303e'; g.fillRect(Math.round(X + s.pos * WW) - 1, Y - 5, 3, 26);
      }
    },
    /* aynı yumurtaları bul */
    eggs: {
      init(s) { const l = [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } s.cards = l.map(k => ({ k, up: false, done: false, a: 0 })); s.sel = []; s.peek = 2.2; s.miss = 0; s.found = 0; },
      at(i) { return [172 + (i % 4) * 99, 130 + Math.floor(i / 4) * 65]; },
      tap(s, x, y) {
        if (s.peek > 0 || s.hold > 0) return; const i = s.cards.findIndex((c, i) => { const [a, b] = this.at(i); return Math.abs(x - a) < 46 && Math.abs(y - b) < 33; }), c = s.cards[i]; if (!c || c.up || c.done) return;
        c.up = true; s.sel.push(i); Sound.sfx('click'); if (s.sel.length < 2) return; const [p, q] = s.sel.map(j => s.cards[j]);
        if (p.k === q.k) { p.done = q.done = true; s.sel = []; s.found++; const [a, b] = this.at(i); s.add(15, a, b); Sound.sfx('perfect'); if (s.found === 6) { const left = Math.ceil(s.sec - s.t); s.add(left * 2, 320, 170); s.t = s.sec; } } else { s.miss++; s.hold = .7; s.add(-4, x, y); }
      },
      update(s, dt) { if (s.peek > 0) { s.peek -= dt; s.t = 0; } if (s.hold > 0) { s.hold -= dt; if (s.hold <= 0) { for (const j of s.sel) s.cards[j].up = false; s.sel = []; } } for (const c of s.cards) { const up = c.up || c.done || s.peek > 0 ? 1 : 0; c.a += clamp(up - c.a, -dt * 7, dt * 7); } },
      draw(g, s) {
        scenery(g,'eggs',eggTable);
        const EG = [['#fbf6ec', '#d8423a'], ['#e8c8a0', '#8a5a2a'], ['#a8dcf0', '#3a6ab8'], ['#f8d0dc', '#c83a7a'], ['#c8e8a8', '#3f8a3a'], ['#ffe89a', '#c8801a']];
        s.cards.forEach((c, i) => { const [x, y] = this.at(i), w = Math.max(2, Math.round(42 * Math.abs(c.a * 2 - 1))), up = c.a > .5; g.globalAlpha = c.done ? .55 : 1; g.fillStyle = '#3a2414'; g.fillRect(x - w - 2, y - 31, w * 2 + 4, 62); g.fillStyle = up ? '#fff6e0' : '#a8743e'; g.fillRect(x - w, y - 29, w * 2, 58);
          if(w>12){g.fillStyle=up?'#d3a464':'#f2be62';for(let j of [-1,1]){g.fillRect(x-w+3,y+25*j,2*w-6,2);g.fillRect(x+(w-5)*j,y-23,2,47);}}
          if (w > 30) { if (up) { const e = Atlas.get('farm:egg' + c.k, () => { const p = new PB(36, 44), [a, b] = EG[c.k]; p.ellipse(18, 23, 15, 19, a); p.ellipse(15, 18, 7, 9, light(a, .4)); if (c.k === 0) for (let x = 4; x < 32; x += 6) p.ellipse(x + 2, 24 + (x % 4), 2, 2, b); if (c.k === 1) for (let j = 0; j < 14; j++) p.set(8 + (j * 7) % 21, 12 + (j * 11) % 24, b), p.set(9 + (j * 7) % 21, 12 + (j * 11) % 24, b); if (c.k === 2) { p.rect(4, 17, 28, 3, b); p.rect(4, 27, 28, 3, b); } if (c.k === 3) for (let x = 4; x < 32; x++) p.rect(x, 22 + Math.abs(x % 8 - 4), 1, 3, b); if (c.k === 4) for (const [x, y] of [[13, 15], [23, 22], [13, 30]]) { p.ellipse(x, y, 4, 4, b); p.ellipse(x, y, 1.6, 1.6, '#fff'); } if (c.k === 5) { p.poly([[18, 12], [21, 20], [29, 21], [23, 26], [25, 34], [18, 29], [11, 34], [13, 26], [7, 21], [15, 20]], b); } for(let j=0;j<9;j++)p.rect(6+j*3,33+Math.round(Math.sin(j*.4)*3),2,2,b);
            p.ellipse(13,11,3,2,'#fffbef');p.rect(9,14,2,4,cream);
            const m = new PB(36, 44); m.ellipse(18, 23, 15, 19, a); for (let q = 0; q < p.d.length; q++) if (!(m.d[q] >>> 24)) p.d[q] = 0; p.outline(null, .5); return p; }); g.drawImage(e, x - 18, y - 22); } else {icon(g,'farm_egg',x,y,2);g.fillStyle='#f6ce75';for(const d of [-1,1])g.fillRect(x+d*22-2,y-2,5,5);}
 } g.globalAlpha = 1; });
      }
    },
    /* köstebeğe dokun, tavşana dokunma */
    mole: {
      init(s) { s.holes = Array.from({ length: 8 }, () => ({ st: 0, t: 0 })); s.next = .5; },
      at(i) { return [128 + (i % 4) * 128 + (i > 3 ? 0 : 0), i < 4 ? 196 : 272]; },
      tap(s, x, y) {
        let b = -1; for (let i = 0; i < 8; i++) { const [a, c] = this.at(i); if (Math.abs(x - a) < 44 && y > c - 58 && y < c + 20) b = i; } if (b < 0) return; const h = s.holes[b], [a, c] = this.at(b); s.ham = { x: a, y: c - 30, t: .18 };
        if (h.st !== 1) { Sound.sfx('step'); return; } h.st = 2; h.t = .35; if (h.k === 'rabbit') { s.combo = 0; s.add(-15, a, c - 40); Sound.sfx('error'); } else { s.combo = (s.combo || 0) + 1; s.add(h.k === 'gold' ? 25 : 10, a, c - 40); Sound.sfx(h.k === 'gold' ? 'coin' : 'plop'); }
      },
      update(s, dt) {
        const k = s.t / s.sec; if (s.ham) { s.ham.t -= dt; if (s.ham.t <= 0) s.ham = null; }
        for (const h of s.holes) if (h.st) { h.t -= dt; if (h.t <= 0) h.st = 0; }
        s.next -= dt; if (s.next <= 0) { s.next = lerp(.8, .46, k); const f = s.holes.filter(h => !h.st); if (f.length > 3) { const h = pick(f), r = Math.random(); h.st = 1; h.k = r < .1 ? 'gold' : r < .3 ? 'rabbit' : 'mole'; h.T = h.t = lerp(1.35, .85, k) * (h.k === 'gold' ? .8 : 1); } }
      },
      draw(g, s) {
        country(g,0,112);scenery(g,'mole',dirt);
        for (let i = 0; i < 8; i++) {
          const h = s.holes[i], [x, y] = this.at(i); disc(g,x,y-1,37,13,'#bf814a');disc(g, x, y, 34, 10, '#4a2a1c'); disc(g, x, y + 1, 28, 7, '#2a1610');
          if (h.st) { let up = h.st === 2 ? clamp(h.t / .35, 0, 1) * .6 : Math.min(1, (h.T - h.t) / .14, h.t / .14); up = clamp(up, 0, 1); g.save(); g.beginPath(); g.rect(x - 40, y - 70, 80, 72); g.clip(); const c = this.spr(h.k, h.st === 2); g.drawImage(c, x - 24, Math.round(y + 4 - 52 * up)); g.restore(); }
          g.fillStyle = '#a8703e'; for (let q = -34; q < 34; q += 8) g.fillRect(x + q, y + 5 + Math.round(4 * Math.cos(q / 34 * 1.5)), 9, 5);
        }
        if (s.ham) { g.save(); g.translate(s.ham.x + 26, s.ham.y - 8); g.rotate(-.9 * (s.ham.t / .18)); g.fillStyle = '#8a5a2a'; g.fillRect(-2, -4, 5, 34); g.fillStyle = '#c8423a'; g.fillRect(-20, -14, 32, 16); g.fillStyle = '#f2705a'; g.fillRect(-20, -14, 32, 4); g.fillStyle=gold;g.fillRect(-17,-14,4,16);g.fillRect(5,-14,4,16); g.restore(); }
      },
      spr(k, hit) { return Atlas.get('farm:pop' + k + hit, () => { const p = new PB(48, 56), rab = k === 'rabbit', c = rab ? '#f4ece4' : k === 'gold' ? '#f2c23a' : '#6a5660'; if (rab) for (const x of [15, 27]) { p.ellipse(x + 3, 10, 5, 12, c); p.ellipse(x + 3, 11, 2.4, 9, '#f2b0b8'); } p.ellipse(24, 38, 18, 21, c); p.ellipse(24, 46, 11, 10, light(c, .35)); p.ellipse(24, 32, 5, 3.6, '#f2808a'); p.rect(22, 30, 2, 1, '#fff'); for (const x of [15, 31]) { if (hit) { p.line(x - 1, 23, x + 3, 27, '#1a1426'); p.line(x + 3, 23, x - 1, 27, '#1a1426'); } else { p.ellipse(x + 1, 26, 2.4, 3, '#1a1426'); p.set(x + 1, 24, '#fff'); } } if (!rab) for (const d of [-1, 1]) for (let i = 0; i < 2; i++) p.line(24 + d * 7, 34 + i * 2, 24 + d * 15, 32 + i * 4, dark(c, .4)); else p.rect(22, 37, 4, 4, '#fff'); for(const d of [-1,1]){
        p.ellipse(24+d*13,30,3,2,'#ed9371');p.ellipse(24+d*14,43,6,5,dark(c,.16));p.ellipse(24+d*14,42,5,4,light(c,.24));
        for(let a=0;a<3;a++)p.rect(21+a*3+d*14,42,1,3,cream);
        if(!rab)p.ellipse(24+d*13,21,3,3,light(c,.15));
      }
      if(k==='gold'){p.poly([[14,10],[19,14],[24,7],[29,14],[34,10],[31,19],[17,19]],gold);p.rect(22,14,4,4,berry);}
      p.outline(null, .5); return p; }); }
    },
    /* üç şeritte başak topla, kayadan kaç */
    tractor: {
      keys: true, vert: true,
      init(s) { s.lane = 1; s.y = 1; s.x = 0; s.items = []; s.next = .3; s.slow = 0; s.last = -1; },
      dir(s, d) { if (d) { s.lane = clamp(s.lane + d, 0, 2); Sound.sfx('tick'); } }, tap(s, x, y) { const l = y < 196 ? 0 : y < 248 ? 1 : 2; if (l !== s.lane) this.dir(s, Math.sign(l - s.lane)); },
      update(s, dt) {
        const k = s.t / s.sec, v = (s.slow > 0 ? 70 : lerp(165, 270, k)); s.slow = Math.max(0, s.slow - dt); s.x += v * dt; s.y += clamp(s.lane - s.y, -dt * 6, dt * 6);
        s.next -= v * dt / 100; if (s.next <= 0) { s.next = rnd(.75, 1.15); let l = Math.floor(Math.random() * 3); const r = Math.random(); s.items.push({ x: 680, l, k: r < .08 ? 'gold' : r < .66 ? 'wheat' : 'rock' }); if (r >= .66 && Math.random() < .6) s.items.push({ x: 684, l: (l + 1 + Math.floor(Math.random() * 2)) % 3, k: 'wheat' }); }
        for (const q of s.items) { q.x -= v * dt; if (!q.d && Math.abs(q.x - 142) < 34 && Math.abs(q.l - s.y) < .45) { q.d = 1; const y = 174 + q.l * 52; if (q.k === 'rock') { s.combo = 0; s.slow = .55; s.add(-15, 150, y); Sound.sfx('snap'); } else { s.combo = (s.combo || 0) + 1; s.add(q.k === 'gold' ? 25 : 10, 160, y); Sound.sfx(q.k === 'gold' ? 'coin' : 'click'); } } } s.items = s.items.filter(q => !q.d && q.x > -40);
      },
      draw(g, s) {
        country(g,s.x*.5,122);scenery(g,'tractor',lanes);
        for(let j=0;j<3;j++)for(let a=0;a<18;a++){g.fillStyle='#a87337';g.fillRect(Math.floor(((a*41-s.x)%738+738)%738)-20,155+j*52,7,3);}
        const it = s.items.slice().sort((a, b) => a.l - b.l), me = 174 + s.y * 52; let drawn = false; const T = () => { drawn = true; const y=Math.round(me-44+(s.slow>0?Math.sin(s.t*60)*2:Math.sin(s.t*18)));
          g.drawImage(A.trackTractor(),108,y,68,63); g.globalAlpha = .4; g.fillStyle = '#4a4a54'; for (let i = 0; i < 3; i++) { const q = (s.t * 2 + i / 3) % 1; g.fillRect(Math.round(160 - q * 22), Math.round(me - 34 - q * 18), 4, 4); } g.globalAlpha = 1; };
        for (const q of it) { if (!drawn && q.l > s.y) T(); const y = 174 + q.l * 52; if (q.k === 'rock') { disc(g, q.x, y + 6, 19, 13, '#6a6258'); disc(g, q.x - 2, y + 3, 15, 9, '#a89c8c'); g.fillStyle = '#d8d0c0'; g.fillRect(Math.round(q.x) - 9, Math.round(y) - 2, 7, 2); } else { if (q.k === 'gold') { g.globalAlpha = .4 + .2 * Math.sin(s.t * 9); disc(g, q.x, y, 21, 21, '#fff6b0'); g.globalAlpha = 1; } icon(g, q.k === 'gold' ? 'farm_ticket' : 'farm_town', q.x, y, 2); } } if (!drawn) T();
      }
    },
    /* nişan üstündeyken dokun, tenekeleri devir */
    tins: {
      init(s) { s.wave = 0; this.stack(s); s.cool = 0; s.balls = []; },
      stack(s) { s.wave++; s.tins = []; const n = s.wave % 2 ? 3 : 4, cx = [320, 220, 420, 300, 350][s.wave % 5], gold = Math.floor(Math.random() * (n * (n + 1) / 2)); let i = 0; for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) s.tins.push({ x: cx + (c - (n - r - 1) / 2) * 34, y: 236 - r * 38, r, c, gold: i++ === gold, vy: 0 }); },
      aim(s) { const t = s.t * (1.25 + s.wave * .06); return [320 + Math.sin(t * 1.3) * 165, 182 + Math.sin(t * 2.1) * 70]; },
      tap(s) { if (s.cool > 0) return; s.cool = .5; const [x, y] = this.aim(s); s.balls.push({ x, y, t: 0 }); Sound.sfx('cast'); },
      hit(s, b) {
        const q = s.tins.filter(q => !q.f && Math.abs(q.x - b.x) < 20 && Math.abs(q.y - b.y) < 23).sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))[0]; if (!q) { Sound.sfx('step'); s.combo = 0; return; }
        const fall = [q]; for (let i = 0; i < fall.length; i++) for (const o of s.tins) if (!o.f && !fall.includes(o) && o.r === fall[i].r + 1 && Math.abs(o.x - fall[i].x) < 20) fall.push(o);   // altı boşalan teneke de düşer
        let p = 0; for (const o of fall) { o.f = 1; o.vy = -90 - Math.random() * 60; o.vx = rnd(-60, 60); p += o.gold ? 25 : 10; } s.combo = (s.combo || 0) + 1; s.add(p, q.x, q.y); Sound.sfx('snap');
        if (s.tins.every(o => o.f)) { s.add(20, 320, 110); Sound.sfx('fanfare'); s.wait = .7; }
      },
      update(s, dt) { s.cool = Math.max(0, s.cool - dt); for (const b of s.balls) { b.t += dt; if (b.t > .22 && !b.d) { b.d = 1; this.hit(s, b); } } s.balls = s.balls.filter(b => !b.d); for (const o of s.tins) if (o.f) { o.vy += 520 * dt; o.y += o.vy * dt; o.x += o.vx * dt; } if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) this.stack(s); } },
      draw(g, s) {
        scenery(g,'tins',fairground);

        for (const o of s.tins) if (o.y < 380) { const X = Math.round(o.x), Y = Math.round(o.y); g.fillStyle = '#2a2430'; g.fillRect(X - 15, Y - 19, 30, 38); g.fillStyle = o.gold ? '#e8a820' : '#b8c0ca'; g.fillRect(X - 14, Y - 18, 28, 36); g.fillStyle = o.gold ? '#fff0a0' : ['#d8483a', '#4f86c6', '#4a9a5a', '#d8a030'][(o.r + o.c) % 4]; g.fillRect(X - 14, Y - 10, 28, 20); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(X - 10, Y - 18, 4, 36); g.fillStyle=ink;g.fillRect(X+10,Y-17,3,34);g.fillStyle=cream;g.fillRect(X-13,Y-17,25,2);g.fillRect(X-13,Y+13,25,2);
          if(o.gold)icon(g,'star',X,Y);else{disc(g,X,Y,7,7,cream);disc(g,X,Y,4,4,berry);disc(g,X,Y,2,2,cream);} }
        for (const b of s.balls) { const k = b.t / .22, x = lerp(320, b.x, k), y = lerp(340, b.y, k) - Math.sin(k * Math.PI) * 30, r = lerp(11, 5, k); disc(g, x, y, r + 1, r + 1, '#3a2414'); disc(g, x, y, r, r, '#fff6e0'); }
        const [x, y] = this.aim(s).map(Math.round), c = s.cool > 0 ? '#c8a8b0' : '#ffe070'; for (const [k, r] of [['#2a1424', 1], [c, 0]]) { g.fillStyle = k; g.fillRect(x - 17 - r, y - 1 - r, 11 + r * 2, 3 + r * 2); g.fillRect(x + 7 - r, y - 1 - r, 11 + r * 2, 3 + r * 2); g.fillRect(x - 1 - r, y - 17 - r, 3 + r * 2, 11 + r * 2); g.fillRect(x - 1 - r, y + 7 - r, 3 + r * 2, 11 + r * 2); g.fillRect(x - 1, y - 1, 3, 3); }
      }
    }
  };
  ic('farm_goldapple', p => { ICONS.ing_apple.fn(p); for (let i = 0; i < p.d.length; i++) if (p.d[i] >>> 24) { const h = u32hex(p.d[i]); if (parseInt(h.slice(1, 3), 16) > 150 && parseInt(h.slice(3, 5), 16) < 170) p.d[i] = U32(parseInt(h.slice(3, 5), 16) > 100 ? '#fff6b0' : '#f2c230'); }
    p.rect(3,6,3,1,cream);p.rect(4,5,1,4,cream);p.rect(10,2,4,2,'#4c8e49');p.set(12,1,'#99bd48'); });
  ic('farm_badapple', p => { p.ellipse(6, 9, 4.6, 5.2, '#5a4a2e'); p.ellipse(10, 9, 4.6, 5.2, '#6e5c38'); p.line(8, 5, 9, 1, '#4a3420'); p.ellipse(10, 9, 2, 2, '#2a2018'); p.rect(10, 8, 4, 2, '#a8d84a'); p.ellipse(5,7,2,1,'#997149');p.rect(11,7,4,3,'#83b245');p.rect(12,6,3,2,'#bbdd67');p.set(13,7,ink);p.line(6,12,9,13,'#412633'); });
  ic('farm_basketw', p => { p.poly([[1, 8], [15, 8], [13, 15], [3, 15]], '#c89050'); for (let x = 3; x < 14; x += 3) p.rect(x, 9, 1, 6, '#8a5a2a'); p.line(3,7,6,4,oak);p.line(13,7,10,4,oak);p.rect(6,4,5,1,gold);
    for(let i=0;i<3;i++)p.rect(3+i*4,10,3,1,'#ffda7f');
    p.rect(4,12,3,1,gold);p.rect(9,12,3,1,gold);p.rect(3,14,10,1,oak);
    p.rect(1,7,14,2,'#e8b878');p.rect(2,7,9,1,cream);p.rect(1,9,14,1,oak); });

  Game.scenes.FarmGame = {
    id: null, s: null, pops: [],
    enter(prm) { this.start(prm.id || this.id || 'apple'); Sound.setScene('town', 'sunny'); },
    exit() { this.s = null; },
    start(id) {
      this.id = id; this.G = GAME[id]; this.pops = []; const self = this;
      this.s = { t: 0, sec: C.games.list[id].sec, score: 0, ready: 2.4, done: false, add(n, x, y) { this.score = Math.max(0, this.score + n); self.pops.push({ x, y, t: 0, s: (n > 0 ? '+' : '') + n, c: n > 0 ? (n >= 20 ? '#ffe070' : '#ffffff') : '#ff9a8a' }); } };
      this.G.init(this.s); UI.farmGameBar(this);
    },
    input(d) { const s = this.s; if (!s || s.done || s.ready > 0 || UI.modalOpen()) { if (s) s.move = 0; return; } if (this.G.dir) this.G.dir(s, d); },
    tap(x, y) { const s = this.s; if (!s || s.done || s.ready > 0 || UI.modalOpen()) return; this.G.tap(s, x, y); },
    update(dt) {
      const s = this.s; if (!s || UI.modalOpen()) return; if (s.done && s.shown) { UI.A.farmQuit(); return; } for (const p of this.pops) p.t += dt; this.pops = this.pops.filter(p => p.t < .9);
      if (s.done) return; if (s.ready > 0) { const b = Math.ceil(s.ready / .8); s.ready -= dt; if (Math.ceil(s.ready / .8) !== b) Sound.sfx(s.ready > 0 ? 'tick' : 'hook'); return; }
      s.t += dt; this.G.update(s, dt); if (s.t >= s.sec) { s.done = true; s.move = 0; this.res = Farm.Games.finish(this.id, s.score); Sound.sfx(this.res.tier ? 'fanfare' : 'error'); UI.farmGameEnd(this.id, this.res); s.shown = true; }
    },
    render(g) {
      const s = this.s; if (!s) return; this.G.draw(g, s); const y0 = Math.round(V5.view.y0) + 34, x0 = Math.round(V5.view.x0) + 8;
      for (const p of this.pops) { g.globalAlpha = clamp((.9 - p.t) / .3, 0, 1); txt(g, p.s, p.x, p.y - 18 - p.t * 30, p.c, 2); } g.globalAlpha = 1;
      const k = clamp(1 - s.t / s.sec, 0, 1), W2 = 150; g.drawImage(Atlas.get('farm:scorecase',()=>{const p=new PB(316,32);beam(p,0,0,316,32,oak);box(p,4,3,308,26,teal,ink);p.rect(6,4,304,1,'#81b9a1');for(let x of [2,311])p.rect(x,13,3,4,gold);return p;}),162,y0-3);
      g.fillStyle = 'rgba(20,52,53,.65)'; g.fillRect(320 - W2 - 4, y0, W2 * 2 + 8, 26); g.fillStyle = '#5a4050'; g.fillRect(320 - W2, y0 + 18, W2 * 2, 5); g.fillStyle = k < .25 ? '#e8483a' : '#6ac46a'; g.fillRect(320 - W2, y0 + 18, Math.round(W2 * 2 * k), 5);
      drawText(g, String(s.score), 320 - W2 + 2, y0 + 3, '#ffe08a', 2); const T = C.games.list[this.id].tiers, n = Farm.Games.tier(this.id, s.score); for (let i = 0; i < 3; i++) { g.drawImage(iconCanvas(i < n ? 'star' : 'starOff'), 320 - 26 + i * 18, y0 + 1); } const nx = n < 3 ? '/' + T[n] : ''; if (nx) drawText(g, nx, 320 - W2 + 6 + textWidth(String(s.score), 2), y0 + 8, '#d8c8d0'); const sec = Math.max(0, Math.ceil(s.sec - s.t)) + ''; drawText(g, sec, 320 + W2 - textWidth(sec, 2) - 2, y0 + 3, '#fff', 2);
      if (s.combo >= 5) txt(g, Farm.T('combo', [s.combo]), 320, y0 + 32, '#ffe070');
      if (s.ready > 0) { g.fillStyle = 'rgba(30,16,30,.55)'; g.fillRect(0, 0, LW, LH); const n2 = Math.ceil(s.ready / .8); txt(g, Farm.T('game.' + this.id), 320, 120, '#fff6d8', 3); txt(g, String(n2), 320, 160, '#ffe070', 8); }
    }
  };
  return { GAME, ids: Object.keys(GAME) };
})();
window.FarmGames = FarmGames;
