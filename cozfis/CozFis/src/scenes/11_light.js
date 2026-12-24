'use strict';
/* =====================================================================
   11_light.js : telefon saatine göre kasaba, ev ve kıyı ışığı (VC21)
   Av sahnelerinin gün ışığı 10_v3_scenes.js içindedir. Burada:
     Kasaba : aynı gökyüzü/deniz katmanı + koyulaşan binalar + yanan pencere, kapı ve sokak lambaları
     Ev     : gece loş oda, sıcak lamba ışığı
     Kıyı   : yalnız renk tonu (ipuçları okunur kalır)
   ===================================================================== */
/* Kasabada önde duran her şey (karakterler, ilanlar, süsler, kedi) akşam/gece ayrı katmana çizilir;
   yanan pencere pikselleri bu katmanın üstüne bindirilmez. */
const TownLight = {
  front: null, mask: null, people: null, on: false, drawing: false, LIFT: 0.58,   // LIFT: gece kişilerin gündüz renginden aldığı pay
  layer(k, g) {
    const w = g.canvas.width, h = g.canvas.height; let l = this[k];
    if (!l || l.c.width !== w || l.c.height !== h) { const [c, x] = mkCanvas(w, h); l = this[k] = { c, x }; }
    const x = l.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h);
    x.setTransform(g.getTransform()); x.imageSmoothingEnabled = false; return x;
  },
  begin(g) { this.on = RT.light() !== 'day'; this.drawing = false; if (!this.on) return g;
    this.drawing = RT.light() === 'night'; if (this.drawing) this.layer('people', g); return this.layer('front', g); },
  blit(g, c) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore(); },
  end(g) { this.lift = this.drawing; this.drawing = false; if (this.on) this.blit(g, this.front.c); return g; },
  /* gece karakterler koyu arka planda seçilsin: karartmadan sonra kendi renkleri kısmen geri gelir */
  brighten(g) { if (!this.lift) return; this.lift = false; g.save(); g.globalAlpha = this.LIFT; this.blit(g, this.people.c); g.restore(); },
  /* ışıklı pikseller − öndeki katman */
  lit(g, img, x, y) {
    if (!this.on) { g.drawImage(img, x, y); return; }
    const m = this.layer('mask', g); m.drawImage(img, x, y); m.globalCompositeOperation = 'destination-out'; this.blit(m, this.front.c); this.blit(g, this.mask.c);
  }
};
{
  const TINT = { evening: '#ffd2b4', night: '#6a74b4' };
  const HOME_TINT = { evening: '#ffe2c4', night: '#8c86b8' }, SHORE_TINT = { evening: '#ffd8bc', night: '#8e98cc' };
  { const _s = Dayparts.scene.bind(Dayparts); Dayparts.scene = () => S && Game.sceneName === 'Town' ? RT.light() : _s(); }

  function multiply(g, col) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
  /* piksel görünümlü, basamaklı ışık lekesi */
  const glow = (r, col) => Atlas.get('glow:' + r + col, () => {
    const [c, x] = mkCanvas(r * 2, r * 2); x.fillStyle = col;
    for (let k = 5; k >= 1; k--) { x.globalAlpha = 0.09; const q = r * k / 5; for (let y = -q; y < q; y += 2) { const w = Math.floor(Math.sqrt(q * q - y * y) / 2) * 2; x.fillRect(r - w, Math.round(r + y), w * 2, 2); } }
    return c;
  });
  /* yanan ışıklar: kasaba görselindeki sıcak pencere, kapı ve lamba pikselleri koyulaştırılmadan yeniden çizilir */
  let lit = { src: null, c: null };
  function lights(main) {
    if (lit.src === main) return lit.c;
    const w = Math.min(main.width, TOWN_WATER_X - 70), top = TOWN_GROUND - 130, h = 126, [c, x] = mkCanvas(w, h); x.drawImage(main, 0, -top);
    const d = x.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], gr = p[i + 1], b = p[i + 2], px = (i / 4) % w, py = Math.floor(i / 4 / w) + top;
      if (p[i + 3] > 200 && r > 215 && gr > 150 && b < 185 && r - b > 62) { p[i + 3] = 225; continue; }
      if (p[i + 3] > 200 && px > 70 && px < 186 && py > TOWN_GROUND - 64 && py < TOWN_GROUND - 36 && b > r + 24 && gr > 100) { p[i] = 255; p[i + 1] = 206; p[i + 2] = 118; p[i + 3] = 225; continue; }   // evin camları
      p[i + 3] = 0;
    }
    x.putImageData(d, 0, 0); lit = { src: main, c }; return c;
  }
  { const _p = drawPerson; drawPerson = function (g, ...a) { if (TownLight.drawing && g === TownLight.front.x) _p(TownLight.people.x, ...a); return _p(g, ...a); }; }
  const DOORS = ['home', 'shop', 'bakery', 'market', 'boutique', 'yard', 'homegoods', 'teahouse'], LAMPS = [230, 436, 620, 880, 1062, 1380, 1580, 1858, 2058, 2236];
  const _wfx = drawWeatherFx;
  drawWeatherFx = function (g, wx, surf, dt) {
    const dp = Game.sceneName === 'Town' ? RT.light() : 'day'; if (dp === 'day') return _wfx(g, wx, surf, dt);
    const cam = Game.scenes.Town.cam; multiply(g, TINT[dp]);
    g.save(); g.globalAlpha = dp === 'night' ? 1 : 0.7; TownLight.lit(g, lights(townArt(World.season()).main), -cam, TOWN_GROUND - 130); TownLight.brighten(g);
    g.globalCompositeOperation = 'lighter'; const fl = SETTINGS.reduced ? 1 : 0.94 + Math.sin(Game.t * 2.3) * 0.06; g.globalAlpha = (dp === 'night' ? 0.6 : 0.25) * fl;
    const at = (x, y, r) => { if (x > cam - r && x < cam + LW + r) g.drawImage(glow(r, '#ff9c40'), Math.round(x - cam - r), y - r); };
    for (const d of TOWN_DOORS) if (DOORS.includes(d.id)) at(d.x, TOWN_GROUND - 34, 64);
    for (const x of LAMPS) at(x, TOWN_GROUND - 70, 30);
    g.restore(); _wfx(g, wx, surf, dt);
  };
  for (const [name, tint] of [['Home', HOME_TINT], ['Shore', SHORE_TINT]]) {
    const sc = Game.scenes[name], _r = sc.render.bind(sc);
    sc.render = function (g, dt) {
      _r(g, dt); const dp = RT.light(); if (dp === 'day') return; multiply(g, tint[dp]);
      if (name === 'Home') { if (dp === 'night') { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#5a66b0'; for (const [x, w] of [[419, 74], [498, 76]]) for (const [y, h] of [[89, 29], [123, 39]]) g.fillRect(x - sc.cam, y, w, h); g.restore(); }
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = dp === 'night' ? 0.55 : 0.25; for (let x = 150; x < HOME_W; x += 240) g.drawImage(glow(120, '#ffb060'), Math.round(x - 120 - sc.cam), 90); g.restore(); }
    };
  }
}

/* ---------- güncellemeden sonraki ilk açılış: yeni düzeni anlatan tek sayfa ---------- */
UI.P.RealTimeNews = function () {
  const ic = [img('energy', 2), img('dp_night', 2), img('decor_takvim', 2), img('star', 2)];
  return { title: _t('rt.news_title'), icon: 'star', cls: 'rtnewsp', html: _t('rt.news', ic) + `<p class="ok"><b>${esc(_t('rt.news_full'))}</b></p>`, foot: `<div class="btns"><button class="btn g" data-a="closePanel">${esc(_t('ui.tamam'))}</button></div>` };
};
RT.intro = function () {
  if (!S || QA.silent || !Game.scene || this.st().intro || !this.st().day) return false;
  if (!['Town', 'Home'].includes(Game.sceneName) || UI.panel || UI.modal || Game.photo || Fishing.ctx || document.hidden || Game.paused) return false;
  if (window.CozFisMonetization && CozFisMonetization.busy) return false;
  this.st().intro = 1; Save.soon(); UI.openPanel('RealTimeNews'); return true;
};
setInterval(() => { try { RT.intro(); } catch (e) { } }, 700);
