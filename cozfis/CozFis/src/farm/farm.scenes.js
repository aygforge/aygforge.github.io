'use strict';
/* =====================================================================
   Başak Kasabası — SAHNELER ve mevcut sistemlere bağlantılar
     • Kasaba      : evin solunda köy yolu durağı (farmroad)
     • FarmTown    : tarım kasabası (18 nokta)
     • FarmLake    : göl (3 nokta) — mevcut olta mini oyunu (Fishing) aynen kullanılır
     • Home        : mutfak köşesi
   Kayıtta S.scene yazılmaz: oyun kapanırsa ilk kasabadaki durakta açılır.
   ===================================================================== */
(() => {
  const C = FARM_CFG, A = FarmArt, Lk = Farm.Lake, PTS = C.points, W = C.width;
  const dayLight = () => RT.light();
  { const _s = Dayparts.scene.bind(Dayparts); Dayparts.scene = () => S && (Game.sceneName === 'FarmTown' || Game.sceneName === 'FarmLake' || Game.sceneName === 'FarmGame') ? dayLight() : _s(); }

  /* ================= ilk kasaba: evin solundaki durak ================= */
  TOWN_DOORS.unshift({ id: 'farmroad', x: C.roadX, get name() { return Farm.T('town'); }, set name(v) { }, icon: 'farm_bus' });
  function roadArt(c) {                                                   // kasaba çiziminin üstüne bir kez işlenir (harita da gösterir)
    const p = new PB(66, 110), B = Waterfront;
    B.beam(p, 7, 30, 6, 78, '#8a5a3a'); B.box(p, 0, 6, 62, 26, '#2f6a44', '#3e2830', 2); p.rect(3, 9, 56, 1, '#6ab07a'); p.poly([[12, 11], [3, 19], [12, 27]], '#fff0c6');
    p.blit(iconPB('farm_town'), 17, 11); p.blit(iconPB('farm_bus'), 37, 11); B.beam(p, 0, 102, 22, 8, '#8a9aa8');
    c.getContext('2d').drawImage(p.canvas(), 2, TOWN_GROUND - 108);
  }
  { const _d = typeof decorateTown === 'function' ? decorateTown : null; decorateTown = function (v, season, pm) { if (_d) _d(v, season, pm); roadArt(v.main); }; }
  const T = Game.scenes.Town;
  { const _i = T.interact.bind(T); T.interact = function (d) { d = d || this.near; if (!d || d.id !== 'farmroad') return _i(d); this.input(0); Sound.sfx('horn'); go('FarmTown', {}); }; }
  Farm.leave = () => { S.townX = C.roadX; Sound.sfx('horn'); go('Town', { at: 'farmroad' }); };

  /* ================= Başak Kasabası ================= */
  const TREES = [205, 452, 716, 986, 1250, 1500, 1738, 1978, 2224, 2458, 2728, 3010, 3262, 3530, 3764, 4006, 4262], LAMPS = [160, 430, 690, 960, 1225, 1475, 1715, 1950, 2205, 2430, 2700, 2985, 3270, 3520, 3990, 4240];
  const NPC_X = { greengrocer: 60, dairy: 38, cafe: -52, home: 46, wear: 44, flowers: 44, books: -46, mill: 46, fair: -76, garden: -104 };
  const FOLK = VILLAGERS.slice(0, 5).map((v, i) => ({ look: Object.assign({}, v.look, { hat: ['farm_strawbow', 'none', 'farm_cowboy', 'hasir', 'farm_sunhat'][i % 5], outfit: C.outfits[i % 5] }), x: 500 + i * 760, a: 250 + i * 640, b: 1100 + i * 760, v: i % 2 ? -17 : 19 }));
  const HENS = Array.from({ length: 7 }, (_, i) => ({ x: [3570, 3602, 3700, 3732, 3466, 660, 2486][i], c: i % 3 === 1, s: i }));
  const WATER_X = 4336, ROOF = {};
  const roofY = id => { if (ROOF[id] != null) return ROOF[id]; const c = A.building(id), d = c.getContext('2d').getImageData(c.width >> 1, 0, 1, c.height).data; let y = 0; while (y < c.height - 90 && !d[y * 4 + 3]) y++; return ROOF[id] = y; };   // rozet çatının üstünde durur, tabelayı kapatmaz
  Game.scenes.FarmTown = {
    p: null, cam: 0, target: null, onArrive: null, near: null, move: 0, run: 0, lastX: null, W, PTS,
    enter(prm) {
      const pt = prm.at ? PTS.find(q => q.id === prm.at) : null, first = !Farm.st().visits;
      if (!prm.at) { Farm.st().visits++; S.townX = C.roadX; Save.soon(); }
      this.p = { x: pt ? pt.x : PTS[0].x + 40, dir: 1, walkT: 0, moving: false }; this.target = this.onArrive = this.near = null; this.move = 0; this.run = 0; this.cam = clamp(Math.round(this.p.x - 300), 0, W - LW);
      Sound.setScene('town', 'sunny'); UI.farmTownBar(this); if (first && !QA.silent) UI.openPanel('FarmGuide', { hello: true });
    },
    exit() { },
    walkTo(x, cb, run) { this.target = clamp(x, 24, W - 106); this.onArrive = cb || null; this.run = run || 0; },
    input(dir) { this.move = dir; if (dir) { this.target = null; this.onArrive = null; this.run = 0; } },
    nearPt(x) { let best = null, bd = 1e9; for (const q of PTS) { const d = Math.abs(x - q.x); if (d < q.r && d < bd) { bd = d; best = q; } } return best; },
    update(dt) {
      const p = this.p; let v = 0;
      if (this.move) v = this.move * 120;
      else if (this.target != null) { const d = this.target - p.x, sp = this.run || 130; if (Math.abs(d) < Math.max(3, sp * dt)) { p.x = this.target; this.target = null; this.run = 0; const cb = this.onArrive; this.onArrive = null; if (cb) cb(); } else v = Math.sign(d) * sp; }
      if (UI.modalOpen()) v = 0;
      p.moving = v !== 0; if (v) { p.dir = Math.sign(v); p.x = clamp(p.x + v * dt, 24, W - 106); p.walkT += dt; if (Math.floor(p.walkT * 8) !== Math.floor((p.walkT - dt) * 8) && Math.floor(p.walkT * 8) % 2 === 0) Sound.sfx('step'); }
      this.cam = clamp(Math.round(p.x - 300), 0, W - LW);
      for (const f of FOLK) { f.x += f.v * dt; if (f.x > f.b) f.v = -Math.abs(f.v); if (f.x < f.a) f.v = Math.abs(f.v); }
      const near = this.nearPt(p.x); if (near !== this.near) { this.near = near; UI.farmTownBar(this); }
    },
    interact(pt) { pt = pt || this.near; if (!pt) return; this.input(0); this.target = null; Sound.sfx('door'); UI.farmOpen(pt); },
    tap(x, y) { const wx = x + this.cam, pt = this.nearPt(wx); if (pt) this.walkTo(pt.x, () => this.interact(pt)); else this.walkTo(wx); },
    render(g, dt) {
      const cam = this.cam, dp = dayLight(), G = Math.min(C.ground, Math.floor((V5.view ? V5.view.y1 : LH) - 54)), top = G - A.G0, t = Game.t, on = (x, m) => x - cam > -m && x - cam < LW + m;
      drawSky(g, 'farm', A.PAL.sky, 'sunny', 300, cam);
      g.drawImage(A.far(), -Math.round(cam * .15), G - 220); g.drawImage(A.mid(), -Math.round(cam * .4), G - 104);
      for (let x = -(cam % 64); x < LW; x += 64) g.drawImage(A.fence(), x, G - 34);
      for (let i = 0; i < TREES.length; i++) if (on(TREES[i], 60)) g.drawImage(A.treeSprite(i % 3), TREES[i] - cam - 48, top);
      const gx = cam % 640; g.drawImage(A.ground(), -gx, G - 8); if (gx) g.drawImage(A.ground(), 640 - gx, G - 8);
      if (WATER_X - cam < LW) {                                            // gölün kıyısı
        const wx = WATER_X - cam; g.save(); g.beginPath(); g.rect(wx, 0, LW - wx + 1, LH); g.clip(); g.fillStyle = '#3a9ab8'; g.fillRect(wx, G - 26, LW, LH); g.fillStyle = '#2a7c9c'; g.fillRect(wx, G + 22, LW, LH); g.fillStyle = '#b8f0f0';
        for (let i = 0; i < 34; i++) { const y = G - 24 + (i * 13) % 80, q = ((i * 47 + t * (4 + i % 5)) % 300); g.fillRect(Math.round(wx + q), y, 6 + i % 9, 1); } g.restore();
        g.fillStyle = '#e8d49a'; for (let y = 0; y < 90; y += 2) g.fillRect(wx - 8 + Math.round(Math.sin(y * .2) * 3), G - 26 + y, 12, 2);
      }
      const seen = [];
      for (const pt of PTS) { if (!on(pt.x, 130)) continue; const spr = A.building(pt.id); if (pt.id === 'mill') { g.drawImage(spr, pt.x - cam - (spr.width >> 1), top); A.blades(g, pt.x - cam, top + 104, t); } else g.drawImage(spr, pt.x - cam - (spr.width >> 1), top); seen.push([pt, spr]); }
      for (const x of LAMPS) if (on(x, 12)) g.drawImage(A.lampSprite(), x - cam - 9, top);
      { const F = Farm.st(), n = Farm.Garden.size(), gx0 = C.points.find(q => q.id === 'garden').x; if (on(gx0, 140)) for (let i = 0; i < n; i++) { const q = F.plots[i]; g.drawImage(A.plot(q && q.c, q ? Farm.Garden.progress(q) : 0, q && q.w), gx0 - cam + Math.round((i - (n - 1) / 2) * 33) - 17, G - 29); } }
      for (let i = 0; i < 5; i++) { const k = (t * .3 + i / 5) % 1, sx = 903 - cam; if (sx < -30 || sx > LW + 30) break; g.globalAlpha = .45 * (1 - k); g.fillStyle = '#f0eef4'; const r = 2 + k * 6; g.fillRect(Math.round(sx + Math.sin(k * 6 + i) * 5), Math.round(top + 104 - k * 34), r, r); } g.globalAlpha = 1;
      for (const h of HENS) if (on(h.x, 20)) { const f = Math.floor(t * 1.6 + h.s * 1.7) % 4 === 0 ? 1 : 0; g.drawImage(A.hen(f, h.c ? 1 : 0), Math.round(h.x + Math.sin(t * .25 + h.s) * 14 - cam), G + 2 + (h.s % 3) * 3); }
      if (!SETTINGS.reduced && dp !== 'night') for (let i = 0; i < 6; i++) { const x = ((i * 137 + Math.sin(t * .4 + i) * 60 + t * 6) % 760) - 60, y = G - 60 - (i * 23) % 70 + Math.sin(t * 2 + i * 2) * 8; g.fillStyle = ['#fff', '#f6d03a', '#f28ab0'][i % 3]; const w = Math.floor(t * 8 + i) % 2 ? 1 : 2; g.fillRect(Math.round(x) - w, Math.round(y), w, 2); g.fillRect(Math.round(x) + 1, Math.round(y), w, 2); }
      /* akşam/gece: önce her şey koyulaşır, sonra ışıklar, en son kişiler */
      if (dp !== 'day') {
        A.shade(g, dp); g.globalAlpha = dp === 'night' ? .92 : .6; for (const [pt, spr] of seen) for (const [x, y, w, h] of spr.lit) g.drawImage(spr, x, y, w, h, pt.x - cam - (spr.width >> 1) + x, top + y, w, h);
        for (const x of LAMPS) if (on(x, 12)) g.drawImage(A.lampSprite(), 5, 210, 9, 11, x - cam - 4, top + 210, 9, 11);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = dp === 'night' ? .55 : .22; for (const [pt, spr] of seen) if (spr.lit.length) g.drawImage(A.glow(64, '#ff9c40'), pt.x - cam - 64, G - 108); for (const x of LAMPS) if (on(x, 40)) g.drawImage(A.glow(34, '#ffb050'), x - cam - 34, G - 114);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      }
      const p = this.p, idle = k => Math.floor(t * 1.4 + k) % 2 ? 'idle0' : 'idle1';
      for (const [pt] of seen) if (pt.npc) { const x = pt.x + NPC_X[pt.id]; A.person(g, C.npcs[pt.npc].look, idle(pt.x), x - cam, G + 3, p.x < x, dp); }
      for (const f of FOLK) if (on(f.x, 20)) A.person(g, f.look, 'walk' + Math.floor(t * 5 + f.a) % 4, f.x - cam, G + 7, f.v < 0, dp);
      A.person(g, S.player, p.moving ? 'walk' + Math.floor(p.walkT * (this.run ? 12 : 8)) % 4 : idle(0), p.x - cam, G + 5, p.dir < 0, dp);
      if (Farm.Garden.readyCount()) { const x = C.points.find(q => q.id === 'garden').x - cam; if (x > -20 && x < LW + 20 && (!this.near || this.near.id !== 'garden')) Waterfront.badge(g, x, G - 84 + Math.round(Math.sin(t * 4) * 2), 'farm_sprout'); }
      if (this.near) Waterfront.badge(g, this.near.x - cam, Math.max((V5.view ? V5.view.y0 : 0) + 48, top + roofY(this.near.id) - 13) + Math.round(Math.sin(t * 3) * 2), this.near.icon);
    }
  };

  /* ================= göl ================= */
  const SURF = A.SURF, STAND = [[168, SURF - 14], [178, SURF - 14], [176, SURF - 17]];
  Game.scenes.FarmLake = {
    idx: 1, trans: 0, transDir: 0, tipPt: [0, 0],
    enter(prm) {
      this.idx = prm.spot != null ? clamp(prm.spot | 0, 0, 2) : this.idx; this.trans = 0; Sound.setScene('pier', 'sunny'); const self = this;
      Fishing.attach({ mode: 'farm', surf: SURF, minCast: 40, maxCast: 320, spotId: () => Lk.SPOT_IDS[self.idx], tip: () => self.tipPt, moving: () => self.trans > 0 }); UI.fishBar(this);
    },
    exit() { },
    spotId() { return Lk.SPOT_IDS[this.idx]; },
    input(dir) { if (Fishing.phase === 'REELING') { Fishing.setTilt(dir); return; } Fishing.setTilt(0); if (dir) this.switchSpot(dir); },
    switchSpot(dir) { if (Fishing.phase !== 'READY' || this.trans > 0) return; const n = this.idx + dir; if (n < 0 || n > 2) return; this.trans = .001; this.transDir = dir; },
    update(dt) {
      if (this.trans > 0) { const b = this.trans; this.trans += dt; if (this.trans > .8 && b <= .8) { this.idx += this.transDir; UI.fishBar(this); } if (this.trans > 1.4) { this.trans = 0; UI.fishBarUpdate(); } }
      Fishing.update(dt);
    },
    render(g, dt) {
      const t = Game.t, i = this.idx, dp = dayLight(), cam = i * 120, pal = A.PAL;
      drawSky(g, 'farm', pal.sky, 'sunny', SURF, cam); g.drawImage(A.tone(A.lakeFar(), dp, 'shore'), -Math.round(cam * .5), SURF - 128);
      drawWater(g, 'farm_lake', pal, 'sunny', SURF, cam);
      g.fillStyle = '#4a7a3a'; for (let k = 0; k < 26; k++) { const x = 250 + (k * 53) % 390, h = 12 + (k * 17) % 26, s = Math.round(Math.sin(t * 1.2 + k) * 2); g.fillRect(x, LH - h, 2, h); g.fillRect(x + s, LH - h - 5, 2, 6); }
      g.drawImage(A.tone(A.shore(i), dp, 'shore'), 0, SURF - 14 - 140);
      if (i === 1 && dp !== 'day') { g.fillStyle = '#ffe08a'; g.fillRect(222, SURF - 57, 12, 10); g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(A.glow(40, '#ff9c40'), 188, SURF - 92); g.restore(); }
      drawUnderTint(g, pal, SURF); drawSurface(g, 'farm_lake', pal, SURF, cam);
      for (let k = 0; k < 7; k++) { const x = 330 + (k * 97 + i * 60) % 300, s = Math.round(Math.sin(t + k) * 1); g.fillStyle = '#3f8a4a'; g.fillRect(x, SURF - 1 + s, 15, 3); g.fillStyle = '#7cc46a'; g.fillRect(x + 1, SURF - 1 + s, 12, 1); if (k % 3 === 0) { g.fillStyle = '#f8b0c8'; g.fillRect(x + 5, SURF - 5 + s, 5, 4); g.fillStyle = '#fff0f4'; g.fillRect(x + 6, SURF - 6 + s, 3, 2); } }
      let [sx, sy] = STAND[i]; if (this.trans > 0) sx += Math.round(this.transDir * 46 * (this.trans < .8 ? this.trans / .8 : 0));
      const pose = this.trans > 0 ? 'walk' + Math.floor(t * 8) % 4 : fishingPose(Fishing.phase, Fishing.t);
      drawPerson(g, S.player, pose, sx, sy, this.trans > 0 && this.transDir < 0);
      if (!this.trans) { const h = handPt(S.player, pose, sx, sy); this.tipPt = drawRod(g, h[0], h[1], pose, Fishing.rodBend(), S.gear.rod); }
      Fishing.render(g, 0); drawWeatherFx(g, 'sunny', SURF, dt);
      if (dp === 'night' && !SETTINGS.reduced) for (let k = 0; k < 14; k++) { const a = Math.sin(t * 1.7 + k * 2.1); if (a < 0) continue; g.globalAlpha = a; g.fillStyle = '#f6ff9a'; g.fillRect(Math.round((k * 71 + Math.sin(t * .5 + k) * 20) % 640), Math.round(SURF - 24 - (k * 29) % 80 + Math.cos(t * .7 + k) * 6), 2, 2); } g.globalAlpha = 1;
      if (this.trans > 0) { const a = this.trans < .8 ? clamp((this.trans - .4) / .4, 0, 1) : clamp(1 - (this.trans - .8) / .6, 0, 1); g.globalAlpha = a; g.fillStyle = '#100c18'; g.fillRect(0, 0, LW, LH); g.globalAlpha = 1; }
      if (V5.Loc) V5.Loc.set([Farm.T('lake'), SPOTS[this.spotId()].name].join(' · ')); Fishing.renderHUD(g);
    }
  };
  { const L = V5.Loc, _s = L.show.bind(L); L.show = function () { _s(); if (Game.sceneName === 'FarmLake' && this.el && this.text && !Game.photo && performance.now() - this.at < 1500) { this.el.style.display = ''; $('frame').classList.add('v5hasloc'); } }; }

  /* ---------------- balıkçılık bağlantıları: göl noktalarında ana oyunun trofe, fırsat, ansiklopedi ve nokta başarımları işlemez ---------------- */
  const F = Fishing, farmCast = pc => !!(pc && Lk.isSpot(pc.spotId));
  { const _tr = Trophy.roll.bind(Trophy); Trophy.roll = function (pc) { return farmCast(pc) ? null : _tr.apply(this, arguments); };
    const _oc = Opp.consume.bind(Opp); Opp.consume = function (pc) { return farmCast(pc) ? null : _oc.apply(this, arguments); };
    const _or = Opp.roll.bind(Opp); Opp.roll = function (pc) { if (!farmCast(pc)) return _or.apply(this, arguments); }; }
  { const _rel = F.releaseCast.bind(F); F.releaseCast = function () { const sid = this.ctx && this.ctx.spotId(); if (!Lk.isSpot(sid)) return _rel(); const had = !!S.stats.regionsVisited.sakin_liman; try { _rel(); } finally { delete S.stats.spotsVisited[sid]; if (!had) delete S.stats.regionsVisited.sakin_liman; } };
    const _ach = Ach.check.bind(Ach); Ach.check = function () { if (S && S.stats) for (const id of Lk.SPOT_IDS) delete S.stats.spotsVisited[id]; return _ach.apply(this, arguments); }; }
  { const _succ = F.success.bind(F);
    F.success = function () {
      const pc = S.pendingCast; if (!farmCast(pc)) return _succ(); const fid = pc.fish, size = pc.size; let res = null;
      Tx.run('farmCatch', () => {
        const rec = Lk.record(fid, size), where = Inv.place(Inv.manualOrder(), fid); RT.st().lights[RT.light()] = 1; res = { rec, where }; if (!where) S.pendingCatch = { fid, size, rec }; S.pendingCast = null; return { ok: true };
      });
      this.v4 = null; this.holding = false; this.lastOutcome = 'catch'; if (!res) { this.phase = 'READY'; return; }
      const fp = this.fishPos || { x: this.bob ? this.bob.tx : 300, y: this.ctx.surf + 10 }, tip = this.ctx.tip(); this.splash(fp.x, this.ctx.surf, 18); this.ripple(fp.x);
      this.jump = { t: 0, x0: fp.x, y0: fp.y, x1: tip[0] - 8, y1: tip[1] - 6, fid }; this.phase = res.where ? 'CATCH_RESULT' : 'STORAGE_DECISION'; this.t = 0; Sound.sfx(res.rec.isNew ? 'record' : 'catch');
      const big = !res.where || res.rec.isNew || size.cls === 'exceptional' || Tempo.cur() === 'classic'; this.resQ = { token: ++this.resTok, c: { fid, size, rec: res.rec, where: res.where }, storage: !res.where, big, shown: false };
    }; }

  /* ================= ev: mutfak ================= */
  HOME_SPOTS.kitchen = { x: 1098, w: 170, get name() { return Farm.T('kitchen'); }, set name(v) { }, icon: 'farm_pans' }; HOME_BADGE_Y.kitchen = 128;
  { const H0 = Game.scenes.Home, _a = H0.act.bind(H0); H0.act = function (id) { if (id !== 'kitchen') return _a(id); Sound.sfx('click'); UI.openPanel('FarmKitchen'); }; }
  window.FarmKitchen = {
    X: HOME_ART_W, W: HOME_W - HOME_ART_W,
    key() { const K = Farm.Kitchen; return ['stove', 'oven', 'fridge', 'pans'].map(k => +K.has(k)).join(''); },
    pb(key) {
      const p = new PB(this.W, LH), { box, beam, panel } = Waterfront, [stove, oven, fridge, pans] = [...key].map(Number), R = (x, y, w, h, c) => p.rect(x, y, w, h, c), ink = '#3e2830', wood = '#a45a38', honey = '#d68b50';
      Waterfront.room(p, [this.W - 15], true);
      box(p, 24, 130, 238, 72, '#e8f0ea', '#8a9a94'); for (let y = 0; y < 6; y++) for (let x = 0; x < 19; x++) if ((x + y) % 2) R(26 + x * 12.4, 132 + y * 11.5, 12, 11, '#9cc8c0');
      beam(p, 30, 118, 170, 6, honey); for (let i = 0; i < 6; i++) { const x = 38 + i * 26; if (i % 2) { p.ellipse(x + 6, 111, 6, 6, '#c8d8e0'); p.ellipse(x + 6, 111, 4, 4, '#f4fafc'); } else { R(x, 103, 11, 15, ['#c84a3a', 0, '#e8b83a', 0, '#4a9a6a'][i]); R(x, 101, 11, 3, '#f0e4c8'); } }
      if (pans) { R(206, 116, 54, 2, '#4a4a54'); for (const [x, r] of [[215, 8], [234, 9], [252, 7]]) { R(x, 118, 1, 12, '#4a4a54'); p.ellipse(x, 136, r, r, '#23262e'); p.ellipse(x, 136, r - 2, r - 2, '#4c525e'); } }
      for (const [x, w] of [[74, 50], [178, 22]]) { box(p, x, 212, w, 60, '#c87a48', ink); panel(p, x + 3, 224, w - 6, 40, '#b0683c'); R(x + w / 2 - 3, 232, 6, 3, '#ffca65'); } beam(p, 72, 206, 54, 8, '#f0e0c0'); beam(p, 176, 206, 26, 8, '#f0e0c0');
      R(84, 200, 26, 6, '#c89058'); p.ellipse(90, 198, 4, 3, '#dc4632'); p.ellipse(98, 197, 4, 4, '#e0a83a'); R(104, 192, 4, 8, '#6aae4a'); box(p, 182, 194, 13, 12, '#4f86a6', ink); for (let i = 0; i < 3; i++) R(184 + i * 4, 184 + i, 2, 11, '#a8743e');
      const ghost = (x, y, w, h) => { for (let i = 0; i < w; i += 6) { R(x + i, y, 3, 1, '#ffe0a0'); R(x + i, y + h, 3, 1, '#ffe0a0'); } for (let i = 0; i < h; i += 6) { R(x, y + i, 1, 3, '#ffe0a0'); R(x + w, y + i, 1, 3, '#ffe0a0'); } };
      if (fridge) { box(p, 24, 158, 44, 114, '#6fb4b8', ink, 2); R(28, 162, 6, 106, '#b0e4e2'); R(26, 194, 40, 3, '#2e6a72'); R(59, 174, 3, 14, '#f4f8f8'); R(59, 204, 3, 24, '#f4f8f8'); R(38, 208, 9, 9, '#fff4c0'); R(40, 210, 5, 1, '#c84a3a'); R(28, 270, 6, 3, ink); R(58, 270, 6, 3, ink); } else ghost(26, 160, 40, 110);
      if (stove) { box(p, 128, 208, 46, 64, '#dfe3ea', ink, 2); R(130, 210, 42, 5, '#363c48'); for (const x of [134, 145, 156, 165]) R(x, 218, 4, 4, '#c8423a'); box(p, 133, 228, 36, 30, '#39404c', '#8a94a0', 2); R(138, 234, 26, 16, '#6a4030'); R(138, 246, 26, 4, '#f0903a'); R(134, 224, 34, 2, '#8a94a0'); p.ellipse(142, 205, 9, 3, '#23262e'); R(150, 203, 12, 2, '#7a4a2a'); box(p, 156, 192, 14, 14, '#c84a3a', ink); R(154, 190, 18, 3, '#e87a5a'); R(133, 262, 36, 5, '#b8c0cc'); } else ghost(130, 208, 42, 62);
      if (oven) { box(p, 204, 176, 60, 96, '#b8543a', ink, 2); for (let y = 182; y < 268; y += 9) for (let x = 207 + (y / 9 & 1) * 6; x < 256; x += 13) R(x, y, 8, 1, '#8a3826'); box(p, 218, 64, 30, 114, '#a84a34', ink); for (let y = 72; y < 172; y += 10) R(221, y, 24, 1, '#7e3222'); beam(p, 200, 172, 68, 8, honey); p.ellipse(234, 222, 21, 22, '#5a2a22'); p.ellipse(234, 223, 18, 19, '#221418'); R(212, 232, 44, 14, '#b8543a'); R(214, 230, 40, 4, '#8a94a0'); p.ellipse(234, 226, 11, 6, '#e8641e'); p.ellipse(234, 228, 7, 4, '#ffd060'); box(p, 214, 250, 40, 18, '#4a2a22', ink); for (let i = 0; i < 4; i++) { p.ellipse(220 + i * 9, 259, 4, 4, '#c89058'); p.set(220 + i * 9, 259, '#7a4a2a'); } } else ghost(206, 178, 56, 92);
      return p;
    },
    draw(g) { const k = this.key(); g.drawImage(Atlas.get('farm:kitchen' + k, () => this.pb(k)), this.X, 0); if (k[0] === '1') for (let i = 0; i < 3; i++) { const q = (Game.t * .4 + i / 3) % 1; g.globalAlpha = .4 * (1 - q); g.fillStyle = '#fff'; g.fillRect(Math.round(this.X + 162 + Math.sin(q * 7 + i) * 3), Math.round(188 - q * 22), 3, 3); } g.globalAlpha = 1; }
  };
  /* masaüstü tarayıcı: E/Enter */
  window.addEventListener('keydown', e => { if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat && Game.sceneName === 'FarmTown' && !UI.modalOpen() && !(e.target.matches && e.target.matches('input,textarea'))) Game.scene.interact(); });
})();
