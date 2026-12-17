/* Boot, rAF loop (delta clamped, paused when hidden), scene compositing,
 * the Hybrid Temporal Claw controller and input. */
(function (G) {
  'use strict';
  const CS = G.CS, Art = CS.Art, Sc = Art.Scenes, Game = CS.Game, UI = CS.UI, C = CS.Config, U = CS.U, Rift = CS.Rift;
  const t = (k, p) => CS.t(k, p);
  const Main = CS.Main = {};
  let cvs, g, last = 0, paused = false, saveTimer = 0;
  const anim = { t: 0, visitT: -9, talkT: -9, visitKey: '', shake: 0, flash: 0, floats: [], parts: [], banner: null, endT: null };
  const rc = { mode: 'idle', tid: null, t0: 0, lock: 0, zone: null, hover: null, grabPos: null };
  Main.rc = rc; Main.anim = anim;

  /* ---------------- storage ---------------- */
  function storage() {
    try {
      const k = '__cs_test'; localStorage.setItem(k, '1'); localStorage.removeItem(k);
      return { get: (x) => localStorage.getItem(x), set: (x, v) => localStorage.setItem(x, v), remove: (x) => localStorage.removeItem(x) };
    } catch (e) {
      const mem = {}; // private mode fallback: session only
      return { get: (x) => (x in mem ? mem[x] : null), set: (x, v) => { mem[x] = v; }, remove: (x) => { delete mem[x]; }, volatile: true };
    }
  }

  /* ---------------- flow ---------------- */
  function musicFor(S) {
    if (!S || UI.screen === 'menu') return 'menu';
    if (S.phase === 'day' || S.phase === 'dayClose') return 'shop';
    if (S.phase === 'rift') return 'rift_' + S.rift.era;
    return 'night';
  }
  Main.toMenu = function () { UI.screen = 'menu'; UI.closeAll(); CS.Audio.play('menu'); UI.mark(); };
  Main.enterGame = function () {
    UI.screen = 'game'; UI.closeAll();
    const S = Game.S;
    if (S.phase === 'rift') resetClaw();
    CS.Audio.play(musicFor(S)); UI.mark();
  };
  Main.continueGame = function () {
    const r = Game.loadSlots();
    if (!r.state) { UI.toast(t('ui.cantNow'), 'bad'); return; }
    Game.S = r.state;
    recover();
    Main.enterGame();
    const n = CS.Monet.claimPending(); if (n) UI.toast(t('store.ok') + ' +' + n, 'good', 'crystal');
  };
  Main.newGame = function () {
    Game.wipe();
    const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    Main.quiet = true; try { CS.Shop.newCareer(seed); } finally { Main.quiet = false; }
    UI.local = {};
    Main.enterGame();
  };
  function recover() {
    const S = Game.S;
    if (S && S.phase === 'rift' && S.rift && S.rift.pending) { Rift.commit(); UI.toast(t('ui.riftRecovered'), 'big'); }
  }
  Main.onArrive = () => { anim.visitT = anim.t; Main.talk(); };
  Main.talk = () => { anim.talkT = anim.t; };
  Main.onNewDay = (r) => {
    CS.Audio.play('shop'); CS.Audio.sfx('bell'); UI.local.cpKey = null;
    const gift = r && r.gift;
    if (gift && gift.free) UI.toast(t('t.gift', { n: gift.free }), 'good', 'crystal');
    else if (gift && gift.capped) UI.toast(t('t.capped', { c: C.crystals.cap }), '', 'crystal');
    if (gift && gift.gold) UI.toast(t('t.giftGold', { n: gift.gold }), 'good', 'star');
    if (r && r.confiscated && r.confiscated.length) UI.toast(t('t.confiscated', { n: r.confiscated.length }), 'bad', 'scroll');
  };
  Main.cancelAim = () => { if (rc.mode === 'extend' || rc.mode === 'sync') { resetClaw(); CS.Audio.sfx('retract'); } };
  Main.onRiftOpen = () => { resetClaw(); CS.Audio.sfx('portal'); CS.Audio.play(musicFor(Game.S)); anim.flash = UI.settings.flash ? 0.6 : 0; };
  Main.fx = function (kind, v) {
    if (kind === 'sale') { addFloat('+' + v, '#ffd76a', 240, 120); burst(240, 140, '#ffd76a', 14); }
  };
  function resetClaw() { rc.mode = 'idle'; rc.tid = null; rc.zone = null; anim.endT = null; }
  Main.endRift = function () {
    const S = Game.S; if (!S || S.phase !== 'rift') return;
    if (S.rift.pending) Rift.commit();
    resetClaw();
    const r = Rift.finish();
    if (r.ok) { CS.Audio.sfx('result'); CS.Audio.play('night'); }
  };

  /* ---------------- fx helpers ---------------- */
  function addFloat(text, color, x, y) { anim.floats.push({ text, color, x, y, t0: anim.t }); if (anim.floats.length > 8) anim.floats.shift(); }
  function burst(x, y, color, n) {
    if (UI.settings.reduce) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 20 + Math.random() * 50; anim.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, c: color, life: 0.6 + Math.random() * 0.4 }); }
    if (anim.parts.length > 160) anim.parts.splice(0, anim.parts.length - 160);
  }

  /* ---------------- claw controller ---------------- */
  const REST = { x: 240, y: 30 };
  function targetById(R, tid) { return Rift.allTargets(R).find((x) => x.tid === tid); }
  function recovering(R, tid) { return R.fails[tid] !== undefined && R.elapsed - R.fails[tid] < C.failRecover; }
  function pickTarget(R, x, y) {
    let best = null, bd = 22 * 22;
    Rift.activeTargets(R).forEach((tg) => {
      if (recovering(R, tg.tid)) return;
      const p = Rift.targetPos(R, tg, R.elapsed), d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bd) { bd = d; best = tg; }
    });
    return best;
  }
  function select(x, y) {
    const S = Game.S, R = S.rift; if (!R) return;
    if (rc.mode === 'sync') { Main.grab(); return; }
    if (rc.mode !== 'idle' || R.pending) return;
    const tg = pickTarget(R, x, y); if (!tg) return;
    if (!S.crystal && tg.itemId !== 'crystal') { if (Rift.canPull(S)) UI.toast(t('ui.notEnoughCrystal'), 'bad'); return; }
    rc.mode = 'extend'; rc.tid = tg.tid; rc.t0 = R.elapsed; rc.zone = null;
    CS.Audio.sfx('extend');
  }
  function autoSelect(R) {
    let best = null, bd = Infinity;
    Rift.activeTargets(R).forEach((tg) => {
      if (recovering(R, tg.tid)) return;
      const p = Rift.targetPos(R, tg, R.elapsed), d = (tg.tid === rc.hover ? -1e9 : 0) + (p.x - REST.x) ** 2 + (p.y - REST.y) ** 2 * 0.5;
      if (d < bd) { bd = d; best = { tg, p }; }
    });
    if (best) select(best.p.x, best.p.y);
  }
  Main._claw = () => rc; // read-only peek for automated tests
  Main.grab = function () {
    const S = Game.S, R = S && S.rift; if (!R) return;
    if (rc.mode === 'idle') { autoSelect(R); return; }
    if (rc.mode !== 'sync') return;
    const tg = targetById(R, rc.tid); if (!tg) { resetClaw(); return; }
    const pos = indicatorPos(S, R, tg);
    const r = Rift.press(rc.tid, pos);
    if (!r.ok) { resetClaw(); if (r.err === 'crystal') UI.toast(t('ui.notEnoughCrystal'), 'bad'); return; }
    rc.zone = r.zone; rc.mode = 'grab'; rc.t0 = Game.S.rift.elapsed;
    rc.grabPos = Rift.targetPos(R, tg, R.elapsed);
    CS.Audio.sfx('grab');
  };
  function indicatorPos(S, R, tg) { return Rift.indicator(Rift.sweepSpeed(S, R, tg.itemId, R.elapsed), R.elapsed - rc.lock); }
  function riftUpdate(dt) {
    const S = Game.S, R = S.rift; if (!R) return;
    Rift.tick(S, dt);
    if (rc.mode === 'extend') {
      const tg = targetById(R, rc.tid);
      if (!tg || R.captured.includes(rc.tid)) resetClaw();
      else if (R.elapsed - rc.t0 >= Rift.extendTime(S)) { rc.mode = 'sync'; rc.lock = R.elapsed; }
    } else if (rc.mode === 'grab') {
      if (R.elapsed - rc.t0 >= 0.22) { rc.mode = 'retract'; rc.t0 = R.elapsed; CS.Audio.sfx('retract'); }
    } else if (rc.mode === 'retract') {
      const tg = targetById(R, rc.tid);
      const rt = Rift.retractTime(S, R, tg ? tg.itemId : 'crystal');
      if (R.elapsed - rc.t0 >= rt) {
        const itemId = tg && tg.itemId;
        const r = Rift.commit();
        if (r.ok && !r.dup) onCaptured(r, itemId);
        if (r.event) { anim.banner = { text: t('rev.' + r.event), sub: t('rev.' + r.event + '.d'), t0: anim.t }; CS.Audio.sfx('alarm'); UI.toast(t('rev.' + r.event + '.d'), 'big', 'star'); }
        resetClaw();
      }
    }
    saveTimer += dt;
    if (saveTimer > 2) { saveTimer = 0; Game.save(); }
  }
  function onCaptured(r, itemId) {
    const x = REST.x, y = REST.y + 20;
    if (r.zone === 'red') {
      addFloat(t(r.slipped ? 'rift.slip' : 'rift.failed'), '#ff6a5a', x, y); CS.Audio.sfx('fail'); if (UI.settings.shake) anim.shake = 0.35;
      if (r.refund) addFloat(t('rift.refund'), '#9ff6ff', x, y + 14);
      return;
    }
    if (r.crystal) { addFloat(t('rift.crystal'), '#9ff6ff', x, y); CS.Audio.sfx('crystal'); burst(x, y, '#9ff6ff', 16); return; }
    const it = CS.Items.get(itemId);
    const inst = Game.inst(Game.S, r.uid);
    if (r.zone === 'green') { addFloat(t('rift.perfect'), '#8aff8a', x, y); }
    else { addFloat(t('rift.damaged', { c: Math.round(inst.cond * 100) }), '#ffd060', x, y); CS.Audio.sfx('damaged'); }
    CS.Audio.sfx(it.rarity === 'A' || it.rarity === 'E' ? 'rareA' : it.rarity === 'R' ? 'rareR' : it.rarity === 'U' ? 'rareU' : 'coin');
    if (it.rarity === 'A' || it.rarity === 'E') { if (UI.settings.flash) anim.flash = 0.8; burst(x, y, '#ffe27a', 40); }
    else burst(x, y, RCOL[it.rarity], 12);
    if (r.isNew) addFloat(t('rift.new') + ' ' + t(it.nameKey), '#ffffff', x, y + 14);
    if (r.bonus) { addFloat(t('rift.bonus'), '#ffd76a', x, y + 28); burst(x, y + 10, '#ffd76a', 10); }
  }
  const RCOL = { C: '#d8d8d8', U: '#6ad86a', R: '#5aa8ff', A: '#ffcf3a', E: '#ff70d8' };

  /* ---------------- drawing ---------------- */
  function drawFloats() {
    anim.floats = anim.floats.filter((f) => anim.t - f.t0 < 1.4);
    anim.floats.forEach((f) => {
      const k = (anim.t - f.t0) / 1.4, c = Art.pixelText(f.text, f.color, '#1a1020');
      g.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1;
      g.drawImage(c, Math.round(f.x - c.width / 2), Math.round(f.y - k * 18));
      g.globalAlpha = 1;
    });
    anim.parts = anim.parts.filter((p) => (p.life -= 1 / 60) > 0);
    anim.parts.forEach((p) => { p.x += p.vx / 60; p.y += p.vy / 60; p.vy += 80 / 60; g.fillStyle = p.c; g.fillRect(p.x | 0, p.y | 0, 1, 1); });
  }
  const MOOD = { neutral: 'neutral', happy: 'happy', doubt: 'doubt', angry: 'angry', think: 'think', surprise: 'surprise' };
  function drawCustomer(S, v) {
    let look, id = v.id;
    if (v.kind === 'basil') look = CS.Customers.basilLooks[Math.min(5, S.rival.lv - 1)];
    else look = CS.Customers.get(v.id).look;
    const k = Math.min(1, (anim.t - anim.visitT) / 0.45), e = 1 - Math.pow(1 - k, 3);
    const talking = anim.t - anim.talkT < 1.6;
    const expr = v.state === 'done' && v.result === 'sold' ? 'happy' : MOOD[v.mood] || 'neutral';
    const F = { expr, blink: (anim.t % 3.7) < 0.13, mouth: talking ? ((anim.t * 9) | 0) % 3 : 0, breath: ((anim.t * 0.9) | 0) % 2 === 1 };
    const c = Art.drawCharacter(id + (v.kind === 'basil' ? S.rival.lv : ''), look, F);
    g.globalAlpha = e;
    g.drawImage(c, Math.round(184 + (1 - e) * 60), 88);
    g.globalAlpha = 1;
  }
  function drawShop(S, dusk) {
    const lv = S.shopLv - 1, D = S.day_;
    const dp = dusk ? 1 : D ? Math.min(1, D.qi / Math.max(1, D.queue.length)) : 0.3;
    Sc.drawStreet(g, anim.t, dp, CS.World.visualKeys(S), !UI.settings.reduce);
    g.drawImage(Sc.shopBack(lv), 0, 0);
    const shown = S.inv.slice().sort((a, b) => b.val - a.val).slice(0, Sc.SLOTS.length);
    shown.forEach((x, i) => { const s = Sc.SLOTS[i]; g.drawImage(Sc.icon(x.itemId, 24), s[0], s[1] - 24); });
    Sc.drawShopAnim(g, lv, anim.t);
    const v = D && D.visit;
    if (v && !dusk) drawCustomer(S, v);
    g.drawImage(Sc.shopFront(lv), 0, 0);
    if (v && !dusk) {
      let iid = null;
      if (v.kind === 'normal' && v.uid && v.state !== 'done') { const inst = Game.inst(S, v.uid); iid = inst && inst.itemId; }
      if (v.kind === 'normal' && v.state === 'done' && v.result === 'sold') iid = v.soldItem;
      if (v.kind === 'seller' && (v.state !== 'done' || v.result === 'bought')) iid = v.itemId;
      if (iid) {
        const bob = v.state === 'done' && v.kind !== 'seller' ? -Math.min(30, (anim.t - anim.talkT) * 40) : 0;
        g.fillStyle = 'rgba(20,10,10,0.35)'; g.fillRect(312, 196, 40, 3);
        g.globalAlpha = v.state === 'done' && v.kind !== 'seller' ? Math.max(0, 1 - (anim.t - anim.talkT)) : 1;
        g.drawImage(Sc.icon(iid, 32), 316, 164 + bob);
        g.globalAlpha = 1;
      }
    }
  }
  function drawLab(S) {
    g.save(); if (S.phase === 'night') g.translate(-96, 0);
    g.drawImage(Sc.lab(S.clawLv - 1), 0, 0);
    const era = UI.local.era || 'ww';
    g.save(); g.beginPath(); g.arc(240, 122, 90, 0, 6.283); g.clip();
    g.globalAlpha = 0.18 + 0.06 * Math.sin(anim.t * 1.5);
    g.drawImage(Sc.rift(era), 0, -12);
    g.globalAlpha = 1;
    g.fillStyle = Sc.ERA_TINT[era];
    for (let k = 0; k < 24; k++) { const a = anim.t * 0.8 + k * 0.26, r = 40 + 45 * ((k * 0.37 + anim.t * 0.1) % 1); g.globalAlpha = 0.6; g.fillRect((240 + Math.cos(a) * r) | 0, (122 + Math.sin(a) * r) | 0, 1, 1); }
    g.globalAlpha = 1; g.restore();
    Sc.drawClaw(g, S.clawLv, 240, 8, 240, 30 + Math.sin(anim.t * 2) * 2, 0.5, anim.t);
    g.restore();
  }
  function drawRift(S) {
    const R = S.rift;
    g.drawImage(Sc.rift(R.era), 0, 0);
    if (!UI.settings.reduce) Sc.drawRiftFx(g, R.era, anim.t, 40);
    const carrying = rc.mode === 'retract' && rc.zone !== 'red' ? rc.tid : null;
    let held = null;
    // targets
    Rift.activeTargets(R).forEach((tg) => {
      if (tg.tid === carrying) { held = tg; return; }
      const p = Rift.targetPos(R, tg, R.elapsed);
      const rar = tg.itemId === 'crystal' ? 'U' : CS.Items.get(tg.itemId).rarity;
      const rec = recovering(R, tg.tid);
      if (rec && ((anim.t * 10) | 0) % 2) return;
      if (rar !== 'C') { g.fillStyle = RCOL[rar]; g.globalAlpha = 0.18 + 0.08 * Math.sin(anim.t * 4 + p.x); g.beginPath(); g.arc(p.x, p.y, rar === 'A' || rar === 'E' ? 20 : 17, 0, 6.283); g.fill(); g.globalAlpha = 1; }
      if (rec) g.globalAlpha = 0.45;
      g.drawImage(Sc.icon(tg.itemId, 32), Math.round(p.x - 16), Math.round(p.y - 16));
      g.globalAlpha = 1;
      if (UI.settings.cb) g.drawImage(Art.pixelText({ C: '●', U: 'U', R: 'R', A: 'A', E: 'E' }[rar] === '●' ? 'C' : rar, RCOL[rar], '#000'), Math.round(p.x + 10), Math.round(p.y + 9));
      if (tg.itemId === 'crystal') { const c = Art.pixelText(t('rift.free'), '#9ff6ff', '#1a1020'); g.drawImage(c, Math.round(p.x - c.width / 2), Math.round(p.y + 14)); }
      if (rc.hover === tg.tid && rc.mode === 'idle') bracket(p.x, p.y, 19, '#ffffff');
      if (rc.tid === tg.tid && (rc.mode === 'extend' || rc.mode === 'sync')) bracket(p.x, p.y, 19 - Math.sin(anim.t * 10), '#8aff8a');
    });
    // claw
    let hx = REST.x, hy = REST.y + Math.sin(anim.t * 2) * 2, open = 0.6;
    const tg = rc.tid && targetById(R, rc.tid);
    if (tg && rc.mode !== 'idle') {
      const p = rc.mode === 'grab' || rc.mode === 'retract' ? rc.grabPos : Rift.targetPos(R, tg, R.elapsed);
      const tp = { x: p.x, y: p.y - 12 };
      if (rc.mode === 'extend') { const k = Math.min(1, (R.elapsed - rc.t0) / Rift.extendTime(S)), e = 1 - (1 - k) * (1 - k); hx = REST.x + (tp.x - REST.x) * e; hy = REST.y + (tp.y - REST.y) * e; open = 1; }
      else if (rc.mode === 'sync') { hx = tp.x; hy = tp.y; open = 1; }
      else if (rc.mode === 'grab') { hx = tp.x; hy = tp.y; open = 1 - Math.min(1, (R.elapsed - rc.t0) / 0.2); }
      else { const k = Math.min(1, (R.elapsed - rc.t0) / Rift.retractTime(S, R, tg.itemId)), e = k * k * (3 - 2 * k); hx = tp.x + (REST.x - tp.x) * e; hy = tp.y + (REST.y - tp.y) * e; open = rc.zone === 'red' ? 0.8 : 0; }
    }
    if (held) g.drawImage(Sc.icon(held.itemId, 32), Math.round(hx - 16), Math.round(hy + 2));
    Sc.drawClaw(g, S.clawLv, 240, 3, hx, hy, open, anim.t);
    // sync bar
    const bx = 140, by = 238, bw = 200;
    g.fillStyle = 'rgba(10,8,20,0.75)'; g.fillRect(bx - 4, by - 4, bw + 8, 18);
    if (tg && (rc.mode === 'sync' || rc.mode === 'extend' || rc.mode === 'grab')) {
      const b = Rift.bands(S, R, tg.itemId);
      g.fillStyle = '#c8402e'; g.fillRect(bx, by, bw, 10);
      const yw = Math.min(100, b[0] + b[1]); g.fillStyle = '#e8b830'; g.fillRect(bx + bw / 2 - yw, by, yw * 2, 10);
      g.fillStyle = '#4ad86a'; g.fillRect(bx + bw / 2 - b[0], by, b[0] * 2, 10);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(bx, by, bw, 2);
      if (rc.mode === 'sync') { const pos = indicatorPos(S, R, tg); const ix = Math.round(bx + pos * bw); g.fillStyle = '#ffffff'; g.fillRect(ix - 1, by - 3, 3, 16); g.fillStyle = '#1a1020'; g.fillRect(ix, by - 2, 1, 14); }
    } else { g.fillStyle = '#3a3450'; g.fillRect(bx, by, bw, 10); }
    // banner
    if (anim.banner && anim.t - anim.banner.t0 < 2.6) { const c = Art.pixelText(anim.banner.text, '#ffe27a', '#1a1020'); g.fillStyle = 'rgba(10,8,20,0.6)'; g.fillRect(0, 54, 480, 14); g.drawImage(c, Math.round(240 - c.width / 2), 57); }
  }
  function bracket(x, y, r, c) {
    g.fillStyle = c; r = Math.round(r); x = Math.round(x); y = Math.round(y);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { g.fillRect(x + sx * r - (sx > 0 ? 3 : 0), y + sy * r, 4, 1); g.fillRect(x + sx * r, y + sy * r - (sy > 0 ? 3 : 0), 1, 4); });
  }
  function drawMenu() {
    g.drawImage(Sc.menu(), 0, 0);
    // glowing windows pulse + falling sparks of time
    g.fillStyle = 'rgba(190,130,255,' + (0.12 + 0.08 * Math.sin(anim.t * 2)) + ')'; g.fillRect(136, 112, 60, 56); g.fillRect(284, 112, 60, 56);
    if (!UI.settings.reduce) { g.fillStyle = '#d8b8ff'; for (let k = 0; k < 14; k++) { const x = 140 + ((k * 37) % 200), y = (k * 23 + anim.t * 12) % 120 + 100; g.globalAlpha = 0.5; g.fillRect(x | 0, y | 0, 1, 1); } g.globalAlpha = 1; }
  }
  function draw() {
    const S = Game.S;
    g.save();
    if (anim.shake > 0) { g.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 4)); }
    g.fillStyle = '#000'; g.fillRect(0, 0, 480, 270);
    if (UI.screen !== 'game' || !S) drawMenu();
    else if (S.phase === 'day') drawShop(S, false);
    else if (S.phase === 'dayClose') drawShop(S, true);
    else if (S.phase === 'rift') drawRift(S);
    else drawLab(S);
    drawFloats();
    if (anim.flash > 0) { g.fillStyle = 'rgba(255,250,230,' + Math.min(0.7, anim.flash) + ')'; g.fillRect(0, 0, 480, 270); }
    g.restore();
  }

  /* ---------------- per-frame DOM bits ---------------- */
  function hudTick() {
    const S = Game.S;
    if (!S || S.phase !== 'rift' || UI.screen !== 'game') return;
    const R = S.rift;
    const hint = UI.$('rt-hint'), gb = UI.$('grabBtn'), cb = UI.$('cancelBtn');
    if (hint) hint.textContent = rc.mode === 'sync' ? t('rift.hintSync') : rc.mode === 'idle' && Rift.canPull(S) ? t('rift.hintSelect') : '';
    if (gb) gb.classList.toggle('ready', rc.mode === 'sync');
    if (cb) cb.classList.toggle('on', rc.mode === 'sync' || rc.mode === 'extend');
    const lootEl = UI.$('rt-loot'); if (lootEl && +lootEl.textContent !== R.loot.length) UI.mark();
    const crEl = UI.$('rt-cr'); if (crEl && +crEl.textContent !== S.crystal) UI.mark();
  }

  /* ---------------- loop ---------------- */
  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (ts - last) / 1000)); last = ts;
    const blocking = UI.modals.length > 0 || paused || !!UI.local.tut;
    anim.t += dt;
    if (anim.shake > 0) anim.shake -= dt;
    if (anim.flash > 0) anim.flash -= dt * 1.6;
    const S = Game.S;
    if (S && UI.screen === 'game' && S.phase === 'rift' && !blocking) riftUpdate(dt);
    if (UI.dirty) {
      UI.render();
      if (UI.local.refocus) { const el = UI.$(UI.local.refocus); UI.local.refocus = null; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
      const want = musicFor(Game.S); if (CS.Audio.want !== want) CS.Audio.play(want);
    }
    hudTick();
    draw();
  }

  /* ---------------- input ---------------- */
  function toLogical(e) {
    const r = cvs.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 480, y: (e.clientY - r.top) / r.height * 270 };
  }
  function bindInput() {
    cvs.addEventListener('pointerdown', (e) => {
      CS.Audio.init();
      const S = Game.S;
      if (!S || UI.screen !== 'game' || S.phase !== 'rift' || UI.modals.length) return;
      const p = toLogical(e); select(p.x, p.y);
    });
    cvs.addEventListener('contextmenu', (e) => { const S = Game.S; if (S && S.phase === 'rift') { e.preventDefault(); Main.cancelAim(); } });
    cvs.addEventListener('pointermove', (e) => {
      const S = Game.S; if (!S || S.phase !== 'rift' || UI.screen !== 'game') { cvs.style.cursor = ''; return; }
      const p = toLogical(e), tg = pickTarget(S.rift, p.x, p.y);
      rc.hover = tg ? tg.tid : null; cvs.style.cursor = tg || rc.mode === 'sync' ? 'pointer' : 'crosshair';
    });
    window.addEventListener('keydown', (e) => {
      CS.Audio.init();
      const S = Game.S;
      const typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
      if (e.code === 'Space' && !typing) {
        e.preventDefault();
        if (S && S.phase === 'rift' && UI.screen === 'game' && !UI.modals.length) Main.grab();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (UI.local.tut) { UI.tutDone(false); return; }
        if (S && S.phase === 'rift' && !UI.modals.length && (rc.mode === 'sync' || rc.mode === 'extend')) { Main.cancelAim(); return; }
        const top = UI.top();
        if (top) { if (!(top.name === 'news' && top.args.auto) && top.name !== 'dayClose' && top.name !== 'summary') UI.closeTop(); return; }
        if (S && UI.screen === 'game') UI.open('pause');
      }
    });
    document.addEventListener('visibilitychange', () => {
      paused = document.hidden;
      CS.Audio.suspend(document.hidden);
      const S = Game.S;
      if (document.hidden && S && S.phase === 'rift' && UI.screen === 'game' && !UI.has('pause')) UI.open('pause');
      if (document.hidden && S) Game.save();
    });
    window.addEventListener('blur', () => { const S = Game.S; if (S && S.phase === 'rift' && UI.screen === 'game' && !UI.has('pause')) UI.open('pause'); });
    window.addEventListener('resize', UI.fit);
    window.addEventListener('orientationchange', () => setTimeout(UI.fit, 200));
  }

  /* ---------------- game events -> feedback ---------------- */
  function bindEvents() {
    CS.on('discover', (d) => !Main.quiet && UI.toast(t('t.discover', { n: t(CS.Items.get(d.itemId).nameKey) }), 'good', 'book'));
    CS.on('unlocks', (list) => list.forEach((u) => {
      if (u.kind === 'ach') { UI.toast(t('t.ach', { n: t('ach.' + u.id) }), 'big', 'trophy'); CS.Audio.sfx('upgrade'); }
      if (u.kind === 'ms') UI.toast(t('ms.reached', { m: msLabel(u.id) }) + ' +' + u.coin, 'good', 'star');
      if (u.kind === 'endgame') { UI.toast(t('t.endgame'), 'big', 'trophy'); CS.Audio.sfx('result'); }
    }));
    CS.on('goalDone', (gl) => UI.toast(t('t.goal', { n: t('goal.' + gl.id, { n: gl.target, era: gl.era ? t('era.' + gl.era) : '' }) }), 'good', 'target'));
    CS.on('orderExpired', (o) => UI.toast(t('ord.expired', { c: t('cust.' + o.client) }), '', 'scroll'));
    CS.on('saveError', (e) => UI.toast(t('ui.saveFail', { e }), 'bad'));
    CS.on('eventSeen', () => CS.Audio.sfx('paradox'));
  }
  function msLabel(id) {
    const p = id.split('.');
    if (p[0] === 'era') return t('ms.era', { era: t('era.' + p[1]), n: p[2] });
    if (p[0] === 'art') return t('ms.art', { n: p[1] });
    if (p[0] === 'egg') return t('ms.egg', { n: p[1] });
    return t('ms.ev', { n: p[1] });
  }

  /* ---------------- boot ---------------- */
  Main.boot = function () {
    Game.storage = storage();
    CS.Monet.loadEnt();
    UI.loadSettings();
    CS.Ads.init(); CS.IAP.init();
    cvs = UI.$('scene'); g = cvs.getContext('2d'); g.imageSmoothingEnabled = false;
    UI.bind(); bindInput(); bindEvents(); UI.fit();
    const r = Game.loadSlots();
    if (r.corrupt && r.state) UI.toast(t('ui.recovered'), 'big');
    if (Game.storage.volatile) setTimeout(() => UI.toast(t('ui.noStorage'), 'bad'), 600);
    UI.screen = 'menu';
    UI.mark();
    const bootEl = UI.$('boot'); if (bootEl) bootEl.remove();
    requestAnimationFrame((ts) => { last = ts; frame(ts); });
    // warm caches progressively so first transitions are instant
    const warm = [() => Sc.menu(), () => Sc.shopBack(0), () => Sc.shopFront(0), () => Sc.streetBase(), () => Sc.lab(0), () => Sc.rift('ww')];
    const step = () => { const f = warm.shift(); if (f) { f(); setTimeout(step, 30); } };
    setTimeout(step, 50);
  };
  Main.debug = { rc, anim, select, riftUpdate };
})(typeof window !== 'undefined' ? window : globalThis);
