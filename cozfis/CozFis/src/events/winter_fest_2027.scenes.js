'use strict';
/* =====================================================================
   Winter Fest 2027 — SAHNELER ve mevcut sistemlere bağlantılar
     • WinterTown  : ayrı Yılbaşı Kasabası (winter_town_2027) — mevcut kasabaya hiçbir görsel değişiklik yapılmaz
     • WinterBay   : Kar Tanesi Koyu (3 nokta) — mevcut olta mini oyunu (Fishing) aynen kullanılır, mode 'event'
     • Kasaba      : yalnız etkinlik açıkken çay bahçesi ile sipariş panosu arasında bir tabela/ulaşım noktası (winter_gate)
     • Balıkçılık  : etkinlik noktalarında tür seçimi, hediye/gizli balık zarı, yakalama kaydı (normal noktalara etkisi yok)
     • Kozmetik    : şapka/portre çizimi, şeker kamışı olta görünümü
   ===================================================================== */
(() => {
  const W = WinterFest, SE = SeasonalEvents, CFG = W.CFG, A = WF27_ASSETS, ET = CFG.eventTown;
  const evSpot = pc => !!(pc && W.isSpot(pc.spotId));

  /* ================= balıkçılık bağlantıları ================= */
  const F = Fishing;
  { const _w = Selector.weights.bind(Selector);
    Selector.weights = function (spotId, o) {
      const sp = SPOTS[spotId]; if (!sp || !sp.event) return _w(spotId, o); o = o || {};
      if (o.auto) return { list: [], total: 0, baseTotal: 0 };   // otomatik olta etkinlik noktalarında çalışmaz
      const list = [];
      for (const fid in sp.weights) { const f = FISH[fid]; if (o.rodPower != null && f.power > o.rodPower + 1) continue;
        const fac = { band: !o.band ? 1 : (f.preferred_cast_band === o.band ? BAND_MATCH : ((f.preferred_cast_band === 'mid' || o.band === 'mid') ? 1 : BAND_MISS)) };
        list.push({ id: fid, base: sp.weights[fid], fac, w: sp.weights[fid] * fac.band }); }
      const total = sum(list.map(x => x.w)); list.forEach(x => x.p = total > 0 ? x.w / total : 0);
      return { list, total, baseTotal: sum(Object.values(sp.weights)) };
    }; }
  { const _tr = Trophy.roll.bind(Trophy); Trophy.roll = function (pc) { return evSpot(pc) ? null : _tr.apply(this, arguments); };
    const _oc = Opp.consume.bind(Opp); Opp.consume = function (pc) { return evSpot(pc) ? null : _oc.apply(this, arguments); };
    const _or = Opp.roll.bind(Opp); Opp.roll = function (pc) { if (evSpot(pc)) return; return _or.apply(this, arguments); }; }
  { const _cc = F.canCast.bind(F);
    F.canCast = function (atRelease) { if (this.ctx && W.isSpot(this.ctx.spotId()) && !W.earning()) return { ok: false, code: 'closed', msg: _t('wf27.closed') }; return _cc(atRelease); }; }
  /* etkinlik noktaları "ziyaret edilen av noktası/bölge" başarımlarına sayılmaz */
  let castGuard = null;
  { const _rel = F.releaseCast.bind(F);
    F.releaseCast = function () {
      const sid = this.ctx && this.ctx.spotId(); if (!W.isSpot(sid)) return _rel();
      const before = S.pendingCast; castGuard = { had: !!S.stats.regionsVisited.sakin_liman };
      try { _rel(); } finally { delete S.stats.spotsVisited[sid]; if (!castGuard.had) delete S.stats.regionsVisited.sakin_liman; castGuard = null; }
      if (S.pendingCast && S.pendingCast !== before) { W.Quests.visit(sid); Save.soon(); }
    };
    const _ach = Ach.check.bind(Ach);
    Ach.check = function () { if (S && S.stats) { for (const id of W.SPOT_IDS) delete S.stats.spotsVisited[id]; if (castGuard && !castGuard.had) delete S.stats.regionsVisited.sakin_liman; } return _ach.apply(this, arguments); }; }
  { const _hook = F.hook.bind(F); F.hook = function () { const pc = S.pendingCast; if (evSpot(pc)) W.Fish.onBite(pc); return _hook(); }; }
  { const _succ = F.success.bind(F);
    F.success = function () {
      const pc = S.pendingCast; if (!evSpot(pc)) return _succ();
      const fid = pc.fish, size = pc.size; let res = null;
      Tx.run('wf27Catch', () => {
        if (fid === W.GIFT) { W.Gifts.caught(); res = { gift: true }; }
        else { const ev = W.Fish.record(fid, size, pc.spotId); const rec = { isNew: ev.isNew, isRecord: ev.isRecord }; const where = Inv.place(Inv.manualOrder(), fid); res = { fid, size, rec, where, ev }; if (!where) S.pendingCatch = { fid, size, rec, wf27: ev }; }
        S.pendingCast = null; return { ok: true };
      });
      this.v4 = null; this.holding = false; this.lastOutcome = 'catch';
      if (!res) { this.phase = 'READY'; return; }
      const fp = this.fishPos || { x: this.bob ? this.bob.tx : 300, y: this.ctx.surf + 10 };
      this.splash(fp.x, this.ctx.surf, 18); this.ripple(fp.x);
      if (res.gift) {
        this.phase = 'OUTCOME'; this.t = 0; this.fishPos = null; Sound.sfx('record');
        this.say(_t('wf27.gift_caught', [W.st().gifts.held]), 2.8); this.pop(_t('wf27.gift_pop'), '#ffe070', 1.8);
        if (navigator.vibrate) try { navigator.vibrate([40, 40, 40]); } catch (e) { }
        return;
      }
      const tip = this.ctx.tip();
      this.jump = { t: 0, x0: fp.x, y0: fp.y, x1: tip[0] - 8, y1: tip[1] - 6, fid };
      this.phase = res.where ? 'CATCH_RESULT' : 'STORAGE_DECISION'; this.t = 0;
      Sound.sfx(res.rec.isNew || res.ev.secretFirst ? 'record' : 'catch');
      const c = { fid, size, rec: res.rec, where: res.where, wf27: res.ev };
      const big = !res.where || res.rec.isNew || res.ev.secretFirst || size.cls === 'exceptional' || Tempo.cur() === 'classic';
      this.resQ = { token: ++this.resTok, c, storage: !res.where, big, shown: false };
      if (res.ev.pts) this.pop(_t('wf27.gain', [res.ev.pts, res.ev.sf, res.ev.orn]), '#bfe8ff', 2);
      if (res.ev.secretFirst) Bus.toast(_t('wf27.santa_found'), 'ach', 'wf27_star');
    }; }

  /* ================= kozmetik çizim kancaları ================= */
  { const _dh = drawHat; drawHat = function (pb, id, ox, oy) { const f = A.HAT_FN[id]; if (f) return f((x, y, c) => pb.set(ox + x, oy + y, c)); return _dh(pb, id, ox, oy); }; }
  { const _pp = portraitPB; portraitPB = function (look) { const pb = _pp(look); const f = A.HAT_PORTRAIT_FN[look.hat]; if (f) f(pb); return pb; }; }
  let playerDraw = false;
  { const _dp = drawPerson; drawPerson = function (g, look) { playerDraw = !!(S && look === S.player); return _dp.apply(this, arguments); }; }
  { const _dr = drawRod;
    drawRod = function (g, hx, hy, pose, tension, rodId, flip) {
      if (!playerDraw || flip || !S || !S.cosmetics || !S.cosmetics.wf27Rod) return _dr.apply(this, arguments);
      const i = Math.max(0, RODS.findIndex(r => r.id === rodId)); const keep = HARBOUR_RODS[i]; HARBOUR_RODS[i] = A.ROD_SKINS.wf27_candy_cane_rod;
      try { return _dr.apply(this, arguments); } finally { HARBOUR_RODS[i] = keep; }
    }; }

  /* ================= normal kasaba: ulaşım noktası (yalnız etkinlik açıkken) ================= */
  const GATE = { id: 'winter_gate', x: ET.townGate.x, get name() { return _t('wf27.gate'); }, set name(v) { }, icon: 'wf27_gate' };
  function syncGate() { const on = W.earning(); const i = TOWN_DOORS.indexOf(GATE); if (on && i < 0) TOWN_DOORS.push(GATE); else if (!on && i >= 0) TOWN_DOORS.splice(i, 1); return on; }
  const T = Game.scenes.Town;
  { const _en = T.enter.bind(T); T.enter = function (prm) { syncGate(); return _en(prm); }; }
  { const _ti = T.interact.bind(T);
    T.interact = function (d) { d = d || this.near; if (d && d.id === GATE.id) { Sound.sfx('door'); if (W.earning()) go('WinterTown', {}); else UI.toastNow(_t('wf27.closed'), 'warn'); return; } return _ti(d); }; }
  /* tabela: kasaba ana katmanından sonra, NPC'lerden önce çizilir (Waterfront.embers kasaba çiziminde tam o sırada çağrılır) */
  { const _emb = Waterfront.embers;
    Waterfront.embers = function (g, x, t) { const r = _emb.apply(this, arguments); if (Game.sceneName === 'Town' && TOWN_DOORS.includes(GATE)) { const cam = 557 - x; const sx = GATE.x - cam - 22; if (sx > -50 && sx < LW + 10) g.drawImage(A.get('wf27_signpost'), Math.round(sx), TOWN_GROUND - 58); } return r; }; }

  /* ================= Yılbaşı Kasabası ================= */
  const PTS = ET.points;
  const BLD = { winter_return_gate: ['wf27_bld_gate', 64, 70], winter_quest_board: ['wf27_bld_board', 48, 60], winter_shop_2027: ['wf27_bld_shop', 96, 90], winter_tournament_board: ['wf27_bld_tournament', 60, 72], winter_lost_gift_office: ['wf27_bld_office', 96, 90], winter_snowflake_bay: ['wf27_bld_dock', 120, 50] };
  const ptName = pt => _t('wf27.pt.' + pt.id);
  const labelH = q => q.id === 'winter_square' ? 112 : (BLD[q.id] ? BLD[q.id][2] - (q.id === 'winter_snowflake_bay' ? 18 : 2) : 60) + 10;
  Game.scenes.WinterTown = {
    p: null, cam: 0, target: null, onArrive: null, near: null, move: 0, W: ET.width, G: ET.ground, PTS,
    enter(prm) {
      const pt = prm.at ? PTS.find(q => q.id === prm.at || q.action === prm.at) : null;
      this.p = { x: pt ? pt.x : PTS[0].x + 60, dir: 1, walkT: 0, moving: false }; this.target = null; this.onArrive = null; this.near = null; this.move = 0;
      Sound.setScene('town', 'sunny'); W.Quests.refresh(); W.st().visitedTown = (W.st().visitedTown || 0) + 1; UI.wf27TownBar(this);
    },
    exit() { },
    walkTo(x, cb) { this.target = clamp(x, 20, this.W - 20); this.onArrive = cb || null; },
    input(dir) { this.move = dir; if (dir) { this.target = null; this.onArrive = null; } },
    nearPt(x) { let best = null, bd = 1e9; for (const q of PTS) { const d = Math.abs(x - q.x); if (d < q.r && d < bd) { bd = d; best = q; } } return best; },
    update(dt) {
      const p = this.p; let v = 0;
      if (this.move) v = this.move * 96;
      else if (this.target != null) { const d = this.target - p.x; if (Math.abs(d) < 3) { this.target = null; const cb = this.onArrive; this.onArrive = null; p.x = Math.round(p.x); if (cb) cb(); } else v = Math.sign(d) * 110; }
      if (UI.modalOpen()) v = 0;
      p.moving = v !== 0; if (v) { p.dir = Math.sign(v); p.x = clamp(p.x + v * dt, 20, this.W - 20); p.walkT += dt; if (Math.floor(p.walkT * 8) !== Math.floor((p.walkT - dt) * 8) && Math.floor(p.walkT * 8) % 2 === 0) Sound.sfx('step'); }
      this.cam = clamp(Math.round(p.x - 300), 0, this.W - LW);
      const near = this.nearPt(p.x); if (near !== this.near) { this.near = near; UI.wf27TownBar(this); }
    },
    interact(pt) { pt = pt || this.near; if (!pt) return; Sound.sfx('door'); WF27UI.action(pt.action); },
    tap(x, y) { const wx = x + this.cam; const pt = this.nearPt(wx); if (pt) this.walkTo(pt.x, () => this.interact(pt)); else this.walkTo(wx); },
    render(g, dt) {
      const cam = this.cam, G = this.G, t = Game.t;
      A.nightSky(g, LW, LH, t); A.aurora(g, LW, 40, t);
      g.drawImage(A.get('wf27_town_far'), -Math.round(cam * 0.2), G - 200 + 10);
      g.fillStyle = '#dde9f6'; g.fillRect(0, G, LW, LH - G); g.fillStyle = '#c4d6ea'; g.fillRect(0, G, LW, 3); g.fillStyle = '#b8cce2'; for (let x = -cam % 24; x < LW; x += 24) g.fillRect(x, G + 14 + ((x + cam) % 48 ? 0 : 6), 10, 2);
      /* binalar (etkileşim noktalarının x değerine hizalı) */
      for (const q of PTS) { const b = BLD[q.id]; if (!b) continue; const sx = Math.round(q.x - b[1] / 2 - cam); if (sx < -b[1] || sx > LW) continue; g.drawImage(A.get(b[0]), sx, G - b[2] + (q.id === 'winter_snowflake_bay' ? 18 : 2)); }
      /* meydan: Büyük Yılbaşı Ağacı — aşama görseli ağaç puanına göre */
      { const sq = PTS.find(q => q.id === 'winter_square'); const sx = Math.round(sq.x - 34 - cam); g.drawImage(A.get('wf27_tree_s' + W.Tree.stage()), sx, G - 102);
        const s = W.st(); if (s.tree.celebrate) { for (let i = 0; i < 14; i++) { const a = t * 2 + i; g.fillStyle = ['#f2c230', '#c8323a', '#9fd8f2', '#5ef0b8'][i % 4]; g.fillRect(Math.round(sx + 34 + Math.cos(a) * (20 + i * 3)), Math.round(G - 60 + Math.sin(a * 1.3) * 30 - i), 2, 2); } } }
      for (const lx of [160, 340, 540, 740, 940, 1140]) { const sx = lx - cam; if (sx > -10 && sx < LW) g.drawImage(A.get('wf27_lamp'), Math.round(sx), G - 38); }
      { const sx = 1180 - cam; if (sx > -30 && sx < LW) g.drawImage(A.get('wf27_snowman_big'), Math.round(sx), G - 32); }
      /* tabela yazıları (placeholder) */
      for (const q of PTS) { const sx = q.x - cam; if (sx < -60 || sx > LW + 60) continue; const nm = ptName(q); const tw = textWidth(nm); drawText(g, nm, Math.round(sx - tw / 2), G - labelH(q), '#fff6e0', 1, '#1a1426'); }
      /* oyuncu */
      const p = this.p; const pose = p.moving ? 'walk' + (Math.floor(p.walkT * 8) % 4) : (Math.floor(t * 1.2) % 2 ? 'idle0' : 'idle1');
      drawPerson(g, S.player, pose, p.x - cam, G + 4, p.dir < 0);
      if (this.near) { const bob = Math.round(Math.sin(t * 5) * 2); g.drawImage(iconCanvas(this.near.icon), Math.round(this.near.x - cam - 8), G - labelH(this.near) - 22 + bob); }
      A.snowfall(g, LW, LH, t);
    }
  };

  /* ================= Kar Tanesi Koyu ================= */
  const BAY_SURF = 236, STAND_X = 200, STAND_Y = BAY_SURF - 14;
  Game.scenes.WinterBay = {
    idx: 0, trans: 0, transDir: 0, tipPt: [0, 0], lastIdx: 0,
    enter(prm) {
      this.idx = prm.spot != null ? clamp(prm.spot | 0, 0, 2) : this.lastIdx; this.trans = 0; Sound.setScene('pier', 'sunny'); const self = this;
      Fishing.attach({ mode: 'event', surf: BAY_SURF, minCast: 40, maxCast: 320, spotId: () => W.SPOT_IDS[self.idx], tip: () => self.tipPt, moving: () => self.trans > 0 });
      UI.fishBar(this);
    },
    exit() { this.lastIdx = this.idx; },
    spotId() { return W.SPOT_IDS[this.idx]; },
    input(dir) { if (Fishing.phase === 'REELING') { Fishing.setTilt(dir); return; } Fishing.setTilt(0); if (dir) this.switchSpot(dir); },
    switchSpot(dir) { if (Fishing.phase !== 'READY' || this.trans > 0) return; const n = this.idx + dir; if (n < 0 || n > 2) return; this.trans = 1; this.transDir = dir; },
    update(dt) {
      if (this.trans > 0) { this.trans += dt; if (this.trans > 1.4 && this.trans - dt <= 1.4) { this.idx += this.transDir; this.lastIdx = this.idx; UI.fishBar(this); } if (this.trans > 2.2) this.trans = 0; }
      Fishing.update(dt);
    },
    render(g, dt) {
      const t = Game.t; A.nightSky(g, LW, BAY_SURF, t); A.aurora(g, LW, 30 + this.idx * 6, t);
      g.drawImage(A.get('wf27_bay_far'), -this.idx * 60, BAY_SURF - 120);
      A.iceWater(g, LW, BAY_SURF, LH, t);
      g.drawImage(A.get('wf27_bay_spot' + this.idx), 0, BAY_SURF - 44);
      let sx = STAND_X; if (this.trans > 0) { const k = this.trans < 1.4 ? this.trans / 1.4 : 0; sx += this.transDir * k * 300; }
      const pose = this.trans > 0 ? 'walk' + (Math.floor(t * 8) % 4) : fishingPose(Fishing.phase, Fishing.t);
      drawPerson(g, S.player, pose, sx, STAND_Y, this.trans > 0 && this.transDir < 0);
      if (this.trans === 0) { const h = handPt(S.player, pose, sx, STAND_Y); this.tipPt = drawRod(g, h[0], h[1], pose, Fishing.rodBend(), S.gear.rod); }
      Fishing.render(g, 0);
      A.snowfall(g, LW, LH, t);
      if (this.trans > 0) { const a = this.trans < 1.4 ? clamp((this.trans - 0.9) / 0.5, 0, 1) : clamp(1 - (this.trans - 1.4) / 0.8, 0, 1); g.globalAlpha = a; g.fillStyle = '#0c1430'; g.fillRect(0, 0, LW, LH); g.globalAlpha = 1; }
      const sp = SPOTS[this.spotId()]; if (typeof V5 !== 'undefined' && V5.Loc) V5.Loc.set([REGION[CFG.fishingRegion.id].name, sp.name, _t('wf27.diff.' + sp.difficulty)].join(' · '));
      Fishing.renderHUD(g);
    }
  };
  /* konum etiketi (v5) koyda da görünsün */
  if (typeof V5 !== 'undefined' && V5.Loc) { const L = V5.Loc, _show = L.show.bind(L); L.show = function () { _show(); if (Game.sceneName === 'WinterBay' && this.el && this.text && !Game.photo && performance.now() - this.at < 1500) { this.el.style.display = ''; $('frame').classList.add('v5hasloc'); } }; }

  /* ================= etkinlik sonu ve kapı eşitlemesi ================= */
  let lastVis = null;
  function tick() {
    if (!S || (typeof QA !== 'undefined' && QA.silent)) return;
    try {
      syncGate(); const n = Game.sceneName;
      if ((n === 'WinterTown' || n === 'WinterBay') && !W.earning() && !Fishing.locked() && !UI.modal) { go('Town', { at: 'teahouse' }); UI.toastNow(_t('wf27.ended_return'), 'info', 'wf27_hub'); }
      const vis = W.visible(); if (vis !== lastVis) { lastVis = vis; if (Game.sceneName === 'Town' && Game.scene) UI.townBar(Game.scene); }
      if (W.earning()) W.Quests.refresh();
    } catch (e) { console.error('[WinterFest] tick', e); }
  }
  setInterval(tick, 1000);
  W.tick = tick; W.syncGate = syncGate; W.GATE = GATE; W.BAY_SURF = BAY_SURF;
})();
