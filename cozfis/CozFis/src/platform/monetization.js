'use strict';
/* CozFis Android monetization (v0.5.3). Gameplay stays offline; nothing is ever granted on web without the native SDK.
 *
 * Interstitial (cozfis_interstitial_day_end) — only on the explicit "Wake" of the end-of-day screen:
 *   no ads during the first 2 game days; the first one after day 3 ends, then after every 2nd completed day
 *   (3, 5, 7, …). No minute/daily caps (decided by AygForge). Never twice for the same game day, never while a
 *   panel/modal is open, never while fishing, on launch, on the party ship or on Winter Town travel.
 *   A failed/no-fill ad never blocks the morning. The "remove ads" purchase disables interstitials completely.
 * Rewarded (cozfis_rewarded_energy, opt-in only, granted only on the SDK's reward callback):
 *   energy  +25 energy, ≤2 / real (TR) day, energy ≤75 in Town/Home
 *   chest   daily gift chest (cash + bait, + snowflakes during Winter Fest), 1 / real day
 *   dayend  end-of-day ×2: a bonus equal to that day's sales income, once per game day
 *   Per-kind counters are kept natively (SharedPreferences, rollback-guarded) and mirrored in the save.
 *   Each reward has a unique native receipt stored in the save; it is acknowledged only after the save holds it.
 * Google Play Billing (one-time products): cozfis_remove_ads · cozfis_noel_pack (permanent Noel cosmetics pack, not tied
 *   to the Winter Fest event: its cosmetics stay snowflake-only). Ownership comes from Play (cached natively + in the save); refunds/revokes clear "remove ads". */
const CozFisMonetization = (() => {
  const C = window.Capacitor;
  const native = !!(C && C.isNativePlatform && C.isNativePlatform() && C.getPlatform() === 'android');
  const plug = n => native && C.Plugins && (!C.isPluginAvailable || C.isPluginAvailable(n)) ? C.Plugins[n] || null : null;
  const P = plug('CozFisAds'), B = plug('CozFisBilling');
  const REWARD = 25, CAP = { energy: 2, chest: 1 }, FIRST_INTER_DAY = 3, INTER_EVERY = 2;
  const DAY_MS = 86400000, TR_OFFSET_MS = 180 * 60000;
  const PRODUCT = { removeAds: 'cozfis_remove_ads', noelPack: 'cozfis_noel_pack' };
  const state = { enabled: false, test: false, privacyRequired: false, rewardReady: false, interReady: false, adsRemoved: false,
    remaining: { energy: 0, chest: 0, dayend: 0 }, receipt: '', receiptKind: '', receiptCtx: '' };
  const iap = { available: false, queried: false, products: {}, owned: [], pending: [] };
  let busy = false, querying = false, grantBusy = false, iapBusy = false;
  const t = (k, a) => _t('ads.' + k, a), ti = (k, a) => _t('iap.' + k, a);
  const saveId = () => S && S.saveId || '';
  const W = () => (typeof WinterFest !== 'undefined' ? WinterFest : null);
  const NP = () => (typeof NoelPack !== 'undefined' ? NoelPack : null);

  /* ---------- save-side state (TR calendar day, clock rollback guarded) ---------- */
  function mon() {
    if (typeof S === 'undefined' || !S) return null;
    if (!S.monetization || typeof S.monetization !== 'object') S.monetization = {};
    const m = S.monetization;
    if (!Array.isArray(m.receipts)) m.receipts = [];
    for (const k of ['maxTs', 'day']) if (!Number.isFinite(m[k])) m[k] = 0;
    for (const k of ['dayEndDoubled', 'lastInterGameDay']) if (!Number.isFinite(m[k])) m[k] = -1;
    if (!m.rewards || typeof m.rewards !== 'object') m.rewards = { energy: Number.isFinite(m.rewardsToday) ? m.rewardsToday : 0, chest: 0 };
    for (const k of Object.keys(CAP)) if (!Number.isFinite(m.rewards[k])) m.rewards[k] = 0;
    if (!m.iap || typeof m.iap !== 'object') m.iap = { removeAds: false, noelPack: false };
    delete m.rewardsToday; delete m.interToday; delete m.lastInterAt;   // v0.5.2 caps removed in v0.5.3
    const now = Math.max(m.maxTs, Date.now()); m.maxTs = now;
    const day = Math.floor((now + TR_OFFSET_MS) / DAY_MS);
    if (day > m.day) { m.day = day; for (const k of Object.keys(CAP)) m.rewards[k] = 0; }
    return m;
  }
  function left(kind) {
    const m = mon(); if (!m) return 0;
    const nat = state.remaining && Number.isFinite(state.remaining[kind]) ? state.remaining[kind] : 0;
    return kind in CAP ? Math.max(0, Math.min(nat, CAP[kind] - m.rewards[kind])) : Math.max(0, nat);
  }
  const owns = id => iap.owned.includes(id);
  function adsRemoved() { const m = mon(); return owns(PRODUCT.removeAds) || state.adsRemoved || !!(m && m.iap.removeAds); }
  const interDue = d => d >= FIRST_INTER_DAY && (d - FIRST_INTER_DAY) % INTER_EVERY === 0;
  const dayIncome = rep => rep ? Math.max(0, Math.floor((rep.marketIncome || 0) + (rep.orderIncome || 0) + (rep.teaIncome || 0) + (rep.prizeIncome || 0) + (rep.guildIncome || 0))) : 0;
  const endRep = () => Game.sceneName === 'EndDay' && Game.scene ? Game.scene.rep : null;
  // v0.5.7: enerji reklamı iskelede/teknede de (olta atılmamışken) izlenebilir; üst çubuktaki düğme enerji azalınca çıkar
  const ENERGY_SCENES = ['Town', 'Home', 'PierFishing', 'BoatFishing', 'WinterTown', 'WinterBay'];
  const safeEnergy = () => !!(S && ENERGY_SCENES.includes(Game.sceneName) && !UI.modal && !Game.photo && !(Fishing.ctx && Fishing.locked && Fishing.locked()) && S.energy <= CORE.daily_energy - REWARD);
  const LOW_ENERGY = 25;
  const lowEnergy = () => !!(S && (S.energy <= LOW_ENERGY || (typeof rodOf === 'function' && S.energy < rodOf().energy)));
  const canBrowse = () => !!(S && !(Fishing.ctx && Fishing.locked && Fishing.locked()));

  /* ---------- rewards ---------- */
  function chestRoll() {
    const d = S.stats.daysCompleted | 0;
    const cash = Math.min(500, 60 + d * 10);
    const baits = [['worm', 12], ['shrimp', 8], ['fish', 6], ['lure', 5], ['deep', 3]];
    const [b, n] = baits[Math.floor(rand() * baits.length) % baits.length];
    const w = W(); const sf = w && w.earning() ? 15 : 0;
    return { cash, bait: b, n, sf };
  }
  function chestText(c) {
    const bn = (typeof BAIT !== 'undefined' && BAIT[c.bait] && BAIT[c.bait].name) || c.bait;
    return [fmt(c.cash) + ' ' + _t('ui.para'), c.n + '× ' + bn].concat(c.sf ? [c.sf + ' ❄'] : []).join(' · ');
  }
  /* apply one rewarded receipt; returns true when granted (or already granted), false to retry later */
  function grant(kind, token, ctx) {
    const m = mon(); if (!m) return false;
    if (m.receipts.includes(token)) return true;
    if (kind === 'energy' && (S.energy > CORE.daily_energy - REWARD || !ENERGY_SCENES.includes(Game.sceneName))) return false;
    let msg = null, icon = 'coin';
    const r = Tx.run('ad_' + kind, () => {
      const mm = mon(); mm.receipts.push(token); if (mm.receipts.length > 100) mm.receipts.shift();
      if (kind === 'energy') { mm.rewards.energy++; S.energy = Math.min(CORE.daily_energy, S.energy + REWARD); msg = t('received'); icon = 'energy'; }
      else if (kind === 'chest') {
        mm.rewards.chest++; const c = chestRoll(); S.cash += c.cash; S.baitStock[c.bait] = (S.baitStock[c.bait] || 0) + c.n;
        const w = W(); if (c.sf && w) w.Currency.add(c.sf, 'ad_chest');
        msg = t('chestGot', [chestText(c)]); icon = 'chest';
      } else if (kind === 'dayend') {
        const [, day, amt] = String(ctx || '').split(':'); const n = Math.min(10000000, Math.max(0, parseInt(amt, 10) || 0));
        if (mm.dayEndDoubled !== (+day | 0)) { S.cash += n; mm.dayEndDoubled = +day | 0; msg = t('dayEndGot', [fmt(n)]); }
      }
      return { ok: true };
    });
    if (!r.ok) return false;
    if (msg) UI.toastNow(msg, 'good', icon);
    return true;
  }
  async function persistedHas(id, token) {
    const chk = raw => { try { const x = JSON.parse(raw || '{}').state; return !!(x && x.saveId === id && x.monetization && x.monetization.receipts.includes(token)); } catch (_) { return false; } };
    if (chk(Save.lsGet(Save.LS))) return true;
    if (Save.db) { try { return chk(await Save.idbGet('main')); } catch (_) { } }
    return false;
  }
  async function applyReceipt(id, token, kind, ctx) {
    if (!token || !S || saveId() !== id || grantBusy) return false;
    grantBusy = true;
    try {
      if (!grant(kind || 'energy', token, ctx)) return false;
      try { Save.now(); } catch (_) { }
      // Native removes its copy only after a verified copy of the save holds the receipt.
      if (await persistedHas(id, token)) { try { await P.ackReward({ saveId: id, receipt: token }); state.receipt = ''; } catch (_) { } }
      return true;
    } finally { grantBusy = false; }
  }

  /* ---------- native status ---------- */
  function updateUI(old) {
    if (old === JSON.stringify([state, iap])) return;
    if (['Monetization', 'Settings', 'Menu'].includes(UI.panel)) UI.renderPanel(true);
    if (Game.sceneName === 'EndDay') dayEndBox();
    if (typeof UI.hud === 'function' && UI.hudEl && UI.hudEl.style.display !== 'none') UI.hud();
  }
  async function refresh() {
    if (!P || querying || busy || !Game.scene || document.hidden) return;
    querying = true;
    const id = saveId(), old = JSON.stringify([state, iap]);
    try {
      const r = await Promise.race([P.status({ saveId: id }), new Promise((_, reject) => setTimeout(() => reject(Error('status timeout')), 2500))]);
      if (!r) return;
      Object.assign(state, r);
      if (r.receipt && id && saveId() === id) await applyReceipt(id, r.receipt, r.receiptKind, r.receiptCtx);
    } catch (_) {
      state.rewardReady = false; state.interReady = false;
    } finally { querying = false; updateUI(old); }
  }

  /* ---------- billing ---------- */
  function applyEntitlements(fresh) {
    const m = mon(); if (!m) return;
    let gained = 0;
    const r = Tx.run('iap', () => {
      if (owns(PRODUCT.removeAds)) m.iap.removeAds = true; else if (iap.queried) m.iap.removeAds = false;   // refund → revoke
      if (owns(PRODUCT.noelPack) && NP()) { m.iap.noelPack = true; gained = NP().grantAll('iap'); }
      else if (iap.queried && !owns(PRODUCT.noelPack)) m.iap.noelPack = false;   // items already granted stay
      return { ok: true };
    });
    if (r.ok && fresh && gained) UI.toastNow(ti('thanks', [ti('packTitle')]), 'good', 'noel_pack');
  }
  async function iapRefresh(full) {
    if (!B || !S) return;
    const old = JSON.stringify([state, iap]);
    try {
      const r = await Promise.race([full ? B.restore() : B.status(), new Promise((_, rej) => setTimeout(() => rej(Error('billing timeout')), 6000))]);
      if (r) { iap.available = !!r.available; iap.queried = iap.queried || !!r.queried; iap.products = r.products || {}; iap.owned = Array.isArray(r.owned) ? r.owned : []; iap.pending = Array.isArray(r.pending) ? r.pending : []; }
      applyEntitlements(false);
    } catch (_) { } finally { updateUI(old); }
  }
  async function buy(d) {
    const id = d && d.v; if (!B || iapBusy || !Object.values(PRODUCT).includes(id) || owns(id)) return;
    iapBusy = true; if (UI.panel) UI.renderPanel(true);
    try {
      const r = await B.buy({ productId: id });
      if (r) { iap.owned = Array.isArray(r.owned) ? r.owned : iap.owned; iap.pending = Array.isArray(r.pending) ? r.pending : iap.pending; iap.products = r.products || iap.products; }
      const name = id === PRODUCT.removeAds ? ti('removeAdsTitle') : ti('packTitle');
      const st = r && r.status;
      if (st === 'purchased' || st === 'owned') { applyEntitlements(false); try { Save.now(); } catch (_) { } UI.toastNow(ti('thanks', [name]), 'good', 'star'); Sound.sfx('buy'); }
      else if (st === 'pending') UI.toastNow(ti('pending'), 'info');
      else if (st !== 'cancelled' && st !== 'busy') UI.toastNow(ti('unavailable'), 'warn');
    } catch (_) { UI.toastNow(ti('unavailable'), 'warn'); }
    finally { iapBusy = false; if (UI.panel) UI.renderPanel(true); }
  }
  async function restore() { if (!B || iapBusy) return; iapBusy = true; try { await iapRefresh(true); UI.toastNow(iap.available ? ti('restored') : ti('unavailable'), iap.available ? 'good' : 'warn'); } finally { iapBusy = false; if (UI.panel) UI.renderPanel(true); } }

  /* ---------- full-screen bridge ---------- */
  async function exclusive(fn) {
    if (busy) return;
    busy = true;
    Game.paused = true; Fishing.holding = false;
    try { if (S) Save.now(); Sound.suspend(true); await fn(); }
    finally {
      busy = false;
      const foreground = !document.hidden && (!AndroidShell.native || AndroidShell.state.active);
      Game.paused = !foreground || !!Game.photo; lastTs = performance.now();
      if (foreground && (!AndroidShell.native || AndroidShell.state.focus)) Sound.suspend(false);
      refresh();
    }
  }
  async function watch(kind, ctx, ok) {
    if (!P || busy || !state.enabled || !state.rewardReady || left(kind) < 1 || !ok) { UI.toastNow(t('unavailable'), 'info'); return; }
    const id = saveId();
    await exclusive(async () => {
      state.rewardReady = false;
      try {
        const r = await P.showRewarded({ saveId: id, kind, ctx: ctx || '' });
        if (r && r.earned && r.receipt) { if (!(await applyReceipt(id, r.receipt, kind, ctx))) UI.toastNow(t('pending'), 'info'); }
        else UI.toastNow(kind === 'energy' ? t('notCompleted') : t('notCompletedGeneric'), 'info');
      } catch (_) { UI.toastNow(t('unavailable'), 'info'); }
      if (UI.panel === 'Monetization') UI.renderPanel(true);
      if (Game.sceneName === 'EndDay') dayEndBox();
    });
  }
  async function privacy() {
    if (!P || busy || !state.privacyRequired) return;
    await exclusive(async () => { try { await P.privacyOptions(); } catch (_) { UI.toastNow(t('unavailable'), 'info'); } });
  }
  function allowedWake() {
    const m = mon();
    return !!(P && m && state.enabled && state.interReady && Game.sceneName === 'EndDay' && interDue(S.stats.daysCompleted)
      && m.lastInterGameDay !== S.stats.daysCompleted && !adsRemoved() && !UI.modal && !UI.panel && !Game.photo && !Fishing.ctx);
  }

  /* ---------- end-of-day ×2 box ---------- */
  function dayEndBox() {
    const root = UI.sceneui; if (!root || !P || !state.enabled) return;
    const rep = endRep(), m = mon(); let box = root.querySelector('#adDayEnd');
    const inc = dayIncome(rep);
    if (!rep || !m || inc <= 0) { if (box) box.remove(); return; }
    const done = m.dayEndDoubled === (rep.prevDay | 0);
    const ready = state.rewardReady && left('dayend') > 0 && !busy;
    const html = done ? `<p class="good">${esc(t('dayEndDone'))}</p>`
      : `<button class="btn g" data-a="adsDayEnd" ${ready ? '' : 'disabled'}>${img('coin', 1, 'ic')} ${esc(t('dayEndBtn', [fmt(inc)]))}</button><div class="dim small">${esc(ready ? t('dayEndNote') : t('notReady'))}</div>`;
    if (!box) {
      const wake = root.querySelector('[data-a=wake]'); if (!wake) return;
      (wake.closest('.btns') || wake).insertAdjacentHTML('beforebegin', '<div id="adDayEnd" class="adbonus"></div>');
      box = root.querySelector('#adDayEnd');
    }
    if (box && box.innerHTML !== html) box.innerHTML = html;
  }

  /* ---------- panels ---------- */
  function iapRow(id, title, desc, extra) {
    const price = iap.products[id] && iap.products[id].price;
    const have = owns(id), pend = iap.pending.includes(id);
    const btn = have ? `<span class="good">${esc(ti('owned'))}</span>`
      : pend ? `<span class="dim">${esc(ti('pendingShort'))}</span>`
      : `<button class="btn g" data-a="iapBuy" data-v="${id}" ${price && iap.available && !iapBusy ? '' : 'disabled'}>${esc(price ? ti('buy', [price]) : ti('loading'))}</button>`;
    return `<div class="row iaprow"><div class="grow"><b>${esc(title)}</b><div class="small">${esc(desc)}</div>${extra || ''}</div>${btn}</div>`;
  }
  function packExtra() { const np = NP(); return np ? np.previewHtml() : ''; }
  const packOnSale = () => !!NP();

  if (P || B) {
    const oldMenu = UI.P.Menu;
    UI.P.Menu = function (a) {
      const r = oldMenu.call(this, a);
      if (S && canBrowse() && !['MainMenu', 'CharacterCreator', 'EndDay'].includes(Game.sceneName))
        r.html += `<div class="btns left"><button class="btn sm g" data-a="openPanel" data-p="Monetization">${img('star', 1, 'ic')} ${esc(t('title'))}</button></div>`;
      return r;
    };
    const oldSettings = UI.P.Settings;
    UI.P.Settings = function (a) {
      const r = oldSettings.call(this, a);
      if (state.privacyRequired) r.html += `<h4>${esc(t('privacy'))}</h4><div class="btns left"><button class="btn sm" data-a="adsPrivacy">${esc(t('privacyButton'))}</button></div>`;
      if (B && S) r.html += `<h4>${esc(ti('title'))}</h4><div class="btns left"><button class="btn sm" data-a="iapRestore" ${iapBusy ? 'disabled' : ''}>${esc(ti('restore'))}</button></div>`;
      return r;
    };
    UI.P.Monetization = function () {
      let html = '';
      // v0.5.7: satın alınabilir ürünler en üstte, ücretsiz (reklamlı) bonuslar altta
      if (B) {
        html += `<h4>${img('star', 1, 'ic')} ${esc(ti('title'))}</h4>`;
        html += iapRow(PRODUCT.removeAds, ti('removeAdsTitle'), ti('removeAdsDesc'));
        if (packOnSale()) html += iapRow(PRODUCT.noelPack, ti('packTitle'), ti('packDesc'), packExtra());
        html += `<div class="btns left"><button class="btn sm" data-a="iapRestore" ${iapBusy ? 'disabled' : ''}>${esc(ti('restore'))}</button></div><p class="dim small">${esc(ti('note'))}</p>`;
      }
      if (P && state.enabled) {
        // daily gift chest
        const cl = left('chest'), cReady = state.rewardReady && cl > 0 && !busy;
        html += `<h4>${img('chest', 1, 'ic')} ${esc(t('chestTitle'))}</h4><p class="small">${esc(t('chestDesc'))}</p>`
          + `<div class="btns left"><button class="btn g" data-a="adsChest" ${cReady ? '' : 'disabled'}>${esc(t('chestWatch'))}</button></div>`
          + `<p class="dim small">${esc(cl < 1 ? t('chestDone') : state.rewardReady ? t('ready') : t('notReady'))}</p>`;
        // energy
        const eOk = safeEnergy(), el = left('energy'), eCan = eOk && state.rewardReady && el > 0 && !busy;
        const info = !eOk ? t('energyHigh') : el === 0 ? t('limit') : state.rewardReady ? t('ready') : t('notReady');
        html += `<h4>${img('energy', 1, 'ic')} ${esc(t('energyTitle'))}</h4><p class="small">${esc(t('description'))}</p><p class="dim small">${esc(t('remaining', [el]))} · ${esc(info)}</p>`
          + `<div class="btns left"><button class="btn g" data-a="adsReward" ${eCan ? '' : 'disabled'}>${esc(t('watch'))}</button></div>`;
      }
      return { title: t('title'), icon: 'star', cls: 'wide', html };
    };
    /* v0.5.7: üst çubuk — enerji azalınca "+25 enerji (reklam)" düğmesi, sağ üstte kalıcı "Mağaza" düğmesi */
    const energyBtnOn = () => !!(P && state.enabled && state.rewardReady && !busy && left('energy') > 0 && lowEnergy() && safeEnergy());
    function decorateHud() {
      const el = UI.hudEl; if (!S || !el || el.style.display === 'none' || !el.childElementCount) return;
      if (energyBtnOn()) {
        const bar = el.querySelector('.chip .ebar'), chip = bar && bar.closest('.chip');
        const h = `<button class="chip adenergy" data-a="adsReward" title="${esc(t('watch'))}" aria-label="${esc(t('watch'))}"><span class="adplay">▶</span>${img('energy', 1, 'ic')}<b>+${REWARD}</b></button>`;
        if (chip) chip.insertAdjacentHTML('afterend', h); else el.insertAdjacentHTML('beforeend', h);
      }
      if (B || P) {
        const h = `<button class="chip shopbtn" data-a="openPanel" data-p="Monetization" title="${esc(t('title'))}">${img(NP() ? 'noel_pack' : 'star', 1, 'ic')}<b>${esc(t('shopBtn'))}</b></button>`;
        const sp = el.querySelector('.sp'); if (sp) sp.insertAdjacentHTML('afterend', h); else el.insertAdjacentHTML('beforeend', h);
      }
    }
    if (typeof UI.hud === 'function') { const oldHud = UI.hud.bind(UI); UI.hud = function () { oldHud(); try { decorateHud(); } catch (_) { } }; }
    UI.A.adsReward = () => watch('energy', '', safeEnergy());
    UI.A.adsChest = () => watch('chest', '', canBrowse());
    UI.A.adsDayEnd = () => { const rep = endRep(), m = mon(), inc = dayIncome(rep); if (!rep || !m || inc <= 0 || m.dayEndDoubled === (rep.prevDay | 0)) return; return watch('dayend', `dayend:${rep.prevDay | 0}:${inc}`, true); };
    UI.A.adsPrivacy = privacy;
    UI.A.iapBuy = buy; UI.A.iapRestore = restore;
    if (P) {
      const oldEnd = UI.endDay.bind(UI);
      UI.endDay = function (rep) { oldEnd(rep); dayEndBox(); };
      const oldWake = UI.A.wake;
      UI.A.wake = function (d, el) {
        if (busy) return;
        if (!allowedWake()) return oldWake.call(this, d, el);
        const self = this;
        exclusive(async () => {
          state.interReady = false;
          let shown = false;
          try { const r = await P.showInterstitial({}); shown = !!(r && r.shown); } catch (_) { }
          if (shown && S) { const m = mon(); m.lastInterGameDay = S.stats.daysCompleted; try { Save.now(); } catch (_) { } }
          if (Game.sceneName === 'EndDay') oldWake.call(self, d, el);   // no-fill/error: continue to the morning
        });
      };
      // Prevent double taps/navigation while the full-screen native bridge is in-flight.
      ['pointerdown', 'click', 'keydown', 'touchstart'].forEach(name => document.addEventListener(name, e => {
        if (busy) { e.preventDefault(); e.stopImmediatePropagation(); }
      }, { capture: true, passive: false }));
      setTimeout(refresh, 1000);
      setInterval(refresh, 8000);
    }
    if (B) { setTimeout(() => iapRefresh(true), 1500); setInterval(() => { if (S && !document.hidden) iapRefresh(false); }, 60000); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { setTimeout(refresh, 500); if (B) setTimeout(() => iapRefresh(true), 800); } });
  }
  /* yüklenen VC13 sürümünde 12_main her karede çağırır; v0.5.3 kurallarında aktif süre ölçülmez (gün sayısı esas) */
  function activeFrame() { }
  return { activeFrame, get busy() { return busy; }, get state() { return { ...state }; }, get iap() { return { ...iap }; }, refresh, iapRefresh,
    adsRemoved, interDue, PRODUCT };
})();
window.CozFisMonetization = CozFisMonetization;
