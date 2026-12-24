'use strict';
/* CozFis Android monetization (VC21). Gameplay stays offline; nothing is ever granted on web without the native SDK.
 *
 * Interstitial — only when the player returns to town from a fishing place (natural break):
 *   ≥5 casts and ≥4 active minutes since the last one (the app launch counts as "last"), none in the first 30 casts of a
 *   save, none within 3 active minutes after a rewarded ad. Never while casting/reeling, on launch or on exit.
 *   Premium (cozfis_remove_ads) disables interstitials completely.
 * Rewarded (opt-in only, granted only on the SDK's reward callback; per local calendar day):
 *   energy  +50 energy, 5/day (Premium: same 5 refills without an ad)
 *   rescue  brings back the fish that just escaped or broke the line, 3/day
 *   lucky   10 minutes of higher rare-fish chance, 2/day
 *   fleet   a boat on a fleet mission returns at once, 2/day
 *   chest   daily gift chest (cash + bait, + snowflakes during Winter Fest), 1/day
 *   Per-kind counters are kept natively (SharedPreferences, rollback-guarded) and mirrored in the save.
 *   Each reward has a unique native receipt stored in the save; it is acknowledged only after the save holds it.
 * Google Play Billing (one-time products): cozfis_remove_ads (= CozFis Premium: no interstitials, ad-free energy refills,
 *   energy cap 130) · cozfis_noel_pack (permanent Noel cosmetics pack; Winter Fest cosmetics stay snowflake-only).
 *   Ownership comes from Play (cached natively + in the save); refunds/revokes clear Premium. */
const CozFisMonetization = (() => {
  const C = window.Capacitor;
  const native = !!(C && C.isNativePlatform && C.isNativePlatform() && C.getPlatform() === 'android');
  const plug = n => native && C.Plugins && (!C.isPluginAvailable || C.isPluginAvailable(n)) ? C.Plugins[n] || null : null;
  const P = plug('CozFisAds'), B = plug('CozFisBilling');
  const REWARD = 50, CAP = { energy: 5, chest: 1, rescue: 3, lucky: 2, fleet: 2 }, LUCKY_MS = 10 * 60000;
  const INTER = { firstCasts: 30, casts: 5, gapSec: 240, afterRewardSec: 180 };
  const DAY_MS = 86400000;
  const PRODUCT = { removeAds: 'cozfis_remove_ads', noelPack: 'cozfis_noel_pack' };
  const state = { enabled: false, test: false, privacyRequired: false, rewardReady: false, interReady: false, adsRemoved: false,
    remaining: { energy: 0, chest: 0, rescue: 0, lucky: 0, fleet: 0 }, receipt: '', receiptKind: '', receiptCtx: '' };
  const iap = { available: false, queried: false, products: {}, owned: [], pending: [] };
  let busy = false, querying = false, grantBusy = false, iapBusy = false;
  const t = (k, a) => _t('ads.' + k, a), ti = (k, a) => _t('iap.' + k, a);
  const saveId = () => S && S.saveId || '';
  const W = () => (typeof WinterFest !== 'undefined' ? WinterFest : null);
  const NP = () => (typeof NoelPack !== 'undefined' ? NoelPack : null);

  /* ---------- save-side state (local calendar day, clock rollback guarded) ---------- */
  function mon() {
    if (typeof S === 'undefined' || !S) return null;
    if (!S.monetization || typeof S.monetization !== 'object') S.monetization = {};
    const m = S.monetization;
    if (!Array.isArray(m.receipts)) m.receipts = [];
    for (const k of ['maxTs', 'day']) if (!Number.isFinite(m[k])) m[k] = 0;
    if (!Number.isFinite(m.luckyUntil)) m.luckyUntil = 0; if (!Number.isFinite(m.lastInterCast)) m.lastInterCast = -1000;
    if (!m.rewards || typeof m.rewards !== 'object') m.rewards = { energy: Number.isFinite(m.rewardsToday) ? m.rewardsToday : 0, chest: 0 };
    for (const k of Object.keys(CAP)) if (!Number.isFinite(m.rewards[k])) m.rewards[k] = 0;
    if (!m.iap || typeof m.iap !== 'object') m.iap = { removeAds: false, noelPack: false };
    delete m.rewardsToday; delete m.interToday; delete m.lastInterAt; delete m.lastInterGameDay;   // eski kuralların alanları
    const now = Math.max(m.maxTs, Date.now()); m.maxTs = now;
    const day = Math.floor((now - new Date(now).getTimezoneOffset() * 60000) / DAY_MS);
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
  // v0.5.7: enerji reklamı iskelede/teknede de (olta atılmamışken) izlenebilir; üst çubuktaki düğme enerji azalınca çıkar
  const ENERGY_SCENES = ['Town', 'Home', 'PierFishing', 'BoatFishing', 'WinterTown', 'WinterBay', 'FarmTown', 'FarmLake'];
  const safeEnergy = () => !!(S && ENERGY_SCENES.includes(Game.sceneName) && !UI.modal && !Game.photo && !(Fishing.ctx && Fishing.locked && Fishing.locked()) && S.energy < Energy.cap());
  const LOW_ENERGY = 50;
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
    if (kind === 'energy' && (S.energy >= Energy.cap() || !ENERGY_SCENES.includes(Game.sceneName))) return false;
    let msg = null, icon = 'coin';
    const r = Tx.run('ad_' + kind, () => {
      const mm = mon(); mm.receipts.push(token); if (mm.receipts.length > 100) mm.receipts.shift();
      if (kind === 'energy') { mm.rewards.energy++; Energy.add(REWARD); msg = t('received'); icon = 'energy'; }
      else if (kind === 'chest') {
        mm.rewards.chest++; const c = chestRoll(); S.cash += c.cash; S.baitStock[c.bait] = (S.baitStock[c.bait] || 0) + c.n;
        const w = W(); if (c.sf && w) w.Currency.add(c.sf, 'ad_chest');
        msg = t('chestGot', [chestText(c)]); icon = 'chest';
      } else if (kind === 'rescue') {
        mm.rewards.rescue++; const [fid, cm, kg, tt, cls, spot, tro] = String(ctx || '').split(':');
        if (FISH[fid]) {
          const size = { cm: +cm || 1, kg: +kg || 0.1, t: +tt || 0, cls: cls || 'normal' };
          Catch.record(fid, size, false, { bait: S.gear.bait, spot: SPOTS[spot] ? spot : null, rod: S.gear.rod });
          if (tro && typeof TROPHY !== 'undefined' && TROPHY[tro]) Trophy.onCatch(tro, size);
          const where = Inv.place(Inv.manualOrder(), fid); icon = 'star';
          if (where) msg = t('rescueGot', [FISH[fid].name_tr, size.cm]);
          else { const n = FISH[fid].base_price; S.cash += n; S.stats.totalSales += n; S.stats.marketSales += n; S.today.marketIncome += n; msg = t('rescueSold', [FISH[fid].name_tr, fmt(n)]); }
        }
      } else if (kind === 'lucky') { mm.rewards.lucky++; mm.luckyUntil = Math.max(luckyMs() + RT.now(), RT.now()) + LUCKY_MS; mm.luckyUntil = Math.min(mm.luckyUntil, RT.now() + LUCKY_MS); msg = t('luckyGot'); icon = 'star'; }
      else if (kind === 'fleet') { mm.rewards.fleet++; const f = S.fleet.missions.find(x => x.id === ctx && x.status === 'out'); if (f) f.retAt = RT.now(); icon = 'fleet_back'; }
      else if (kind === 'dayend') {   // VC20'den kalmış, henüz işlenmemiş makbuz
        const n = Math.min(10000000, Math.max(0, parseInt(String(ctx || '').split(':')[2], 10) || 0)); S.cash += n; msg = '+' + fmt(n);
      }
      return { ok: true };
    });
    if (!r.ok) return false;
    if (kind === 'fleet') { Fleet.onTime(); if (UI.panel) UI.renderPanel(true); if (Game.sceneName === 'Town') UI.showFleetReturns(); }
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
    if (typeof UI.hud === 'function' && UI.hudEl && UI.hudEl.style.display !== 'none') UI.hud();
  }
  async function refresh() {
    if (!P || querying || busy || !Game.scene || document.hidden) return;
    if (B && S && iapFor !== saveId()) iapRefresh(false);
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
  let iapFor = null;   // satın alımların en son işlendiği kayıt
  async function iapRefresh(full) {
    if (!B) return;   // fiyatlar kayıt açılmadan (ana menüde) da yüklenir
    iapFor = saveId();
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
        if (r) lastReward = active;
        if (r && r.earned && r.receipt) { if (!(await applyReceipt(id, r.receipt, kind, ctx))) UI.toastNow(t('pending'), 'info'); }
        else UI.toastNow(kind === 'energy' ? t('notCompleted') : t('notCompletedGeneric'), 'info');
      } catch (_) { UI.toastNow(t('unavailable'), 'info'); }
      if (['Monetization', 'Boatyard'].includes(UI.panel)) UI.renderPanel(true);
    });
  }
  async function privacy() {
    if (!P || busy || !state.privacyRequired) return;
    await exclusive(async () => { try { await P.privacyOptions(); } catch (_) { UI.toastNow(t('unavailable'), 'info'); } });
  }
  /* ---------- interstitial: return to town ---------- */
  const FISH_SCENES = ['PierFishing', 'BoatFishing', 'WinterBay', 'FarmLake'], TOWN_SCENES = ['Town', 'WinterTown', 'FarmTown'];
  let active = 0, lastInter = 0, lastReward = -Infinity;             // active (unpaused) seconds since launch
  function interAllowed(from, to) {
    const m = mon(); if (!P || !m || !state.enabled || !state.interReady || busy || adsRemoved()) return false;
    if (!FISH_SCENES.includes(from) || !TOWN_SCENES.includes(to)) return false;
    const casts = S.stats.manualCasts | 0;
    if (casts < INTER.firstCasts || casts - m.lastInterCast < INTER.casts) return false;
    return active - lastInter >= INTER.gapSec && active - lastReward >= INTER.afterRewardSec;
  }
  function showInter() {
    exclusive(async () => {
      state.interReady = false; let shown = false;
      try { const r = await P.showInterstitial({}); shown = !!(r && r.shown); } catch (_) { }
      if (shown && S) { lastInter = active; mon().lastInterCast = S.stats.manualCasts | 0; try { Save.now(); } catch (_) { } }
    });
  }

  /* ---------- offer card (energy finished / fish escaped) ---------- */
  let offer = null;
  function hideOffer() { if (offer) { offer.el.remove(); clearTimeout(offer.timer); offer = null; } }
  function showOffer(kind, icon, title, btn, onOk) {
    hideOffer(); const el = document.createElement('div'); el.className = 'adoffer'; el.setAttribute('role', 'dialog');
    el.innerHTML = `${icon}<div class="grow">${title}</div><button class="btn g sm" data-a="adsOffer">${btn}</button><button class="btn sm" data-a="adsOfferNo" aria-label="${esc(_t('ui.kapat'))}">✕</button>`;
    el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { e.preventDefault(); UI.act(b.dataset.a, b.dataset, b); } });   // kart, arayüzün dinlenen kutularının dışında
    UI.hudEl.parentNode.appendChild(el); offer = { kind, el, onOk, timer: setTimeout(hideOffer, 9000) };
  }
  const playMark = '<span class="adplay">▶</span>';
  const can = kind => !!(P && state.enabled && state.rewardReady && !busy && left(kind) > 0);
  function offerEnergy() {
    if (!S || S.energy >= Energy.cap() || Comp.active()) return;
    if (adsRemoved()) { if (premiumLeft() > 0) showOffer('energy', img('energy', 2), `<b>${esc(t('offerEnergy'))}</b><div class="small">${esc(t('premiumFree', [premiumLeft()]))}</div>`, `+${REWARD}`, () => premiumRefill()); return; }
    if (can('energy')) showOffer('energy', img('energy', 2), `<b>${esc(t('offerEnergy'))}</b><div class="small">${esc(t('remaining', [left('energy')]))}</div>`, `${playMark} +${REWARD}`, () => watch('energy', '', safeEnergy()));
  }
  /* kaçan balık: tür, boy ve trofe bilgisi makbuzla taşınır; uygulama kapansa da ödül kaybolmaz */
  function offerRescue(pc) {
    if (!pc || pc.comp || !pc.fish || !pc.size || !FISH[pc.fish] || (SPOTS[pc.spotId] || {}).event || !can('rescue')) return;
    const z = pc.size, ctx = [pc.fish, z.cm, z.kg, (+z.t || 0).toFixed(3), z.cls, pc.spotId, pc.trophy || ''].join(':'); if (!/^[a-zA-Z0-9:_.-]{1,120}$/.test(ctx)) return;
    showOffer('rescue', fishImgAlways(pc.fish, 2, 'mini'), `<b>${esc(t('rescueTitle', [FISH[pc.fish].name_tr, z.cm]))}</b><div class="small">${esc(t('rescueLeft', [left('rescue')]))}</div>`, `${playMark} ${esc(t('rescueBtn'))}`, () => watch('rescue', ctx, canBrowse()));
  }

  /* ---------- Premium: ad-free energy refills ---------- */
  function premiumLeft() { const m = mon(); return m && adsRemoved() ? Math.max(0, CAP.energy - m.rewards.energy) : 0; }
  function premiumRefill() {
    if (premiumLeft() < 1 || !safeEnergy()) { UI.toastNow(t(premiumLeft() < 1 ? 'limit' : 'energyFull'), 'info'); return; }
    const r = Tx.run('premium_energy', () => { mon().rewards.energy++; Energy.add(REWARD); return { ok: true }; });
    if (r.ok) UI.toastNow(t('received'), 'good', 'energy');
  }

  /* ---------- lucky bait ---------- */
  const luckyMs = () => { const m = S && S.monetization; if (!m || !m.luckyUntil) return 0; m.luckyUntil = Math.min(m.luckyUntil, RT.now() + LUCKY_MS); return Math.max(0, m.luckyUntil - RT.now()); };
  {
    const _w = Selector.weights.bind(Selector);
    Selector.weights = function (spotId, o) {
      const r = _w(spotId, o); if ((o && o.auto) || (SPOTS[spotId] && SPOTS[spotId].event) || !r.list.length || !luckyMs() || Comp.active()) return r;
      const avg = r.list.reduce((a, x) => a + x.base, 0) / r.list.length; let total = 0;
      for (const x of r.list) { x.fac.lucky = clamp(Math.sqrt(avg / Math.max(0.001, x.base)), 0.6, 2); x.w *= x.fac.lucky; total += x.w; }
      for (const x of r.list) x.p = total > 0 ? x.w / total : 0; r.total = total; return r;
    };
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
      if (S && canBrowse() && !['MainMenu', 'CharacterCreator'].includes(Game.sceneName))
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
        // lucky bait
        const ll = left('lucky'), on = luckyMs() > 0;
        html += `<h4>${img('star', 1, 'ic')} ${esc(t('luckyTitle'))}</h4><p class="small">${esc(t('luckyDesc'))}</p><p class="dim small">${esc(t('left2', [ll, CAP.lucky]))}${on ? ' · ' + esc(t('luckyOn', [RT.left(luckyMs())])) : ''}</p>`
          + `<div class="btns left"><button class="btn g" data-a="adsLucky" ${can('lucky') && !on ? '' : 'disabled'}>${playMark} ${esc(t('luckyBtn'))}</button></div>`;
        // energy
        const prem = adsRemoved(), eOk = safeEnergy(), el = prem ? premiumLeft() : left('energy'), eCan = eOk && (prem || state.rewardReady) && el > 0 && !busy;
        const info = !eOk ? t('energyFull') : el === 0 ? t('limit') : prem ? '' : state.rewardReady ? t('ready') : t('notReady');
        html += `<h4>${img('energy', 1, 'ic')} ${esc(t('energyTitle'))}</h4><p class="small">${esc(t(prem ? 'premiumDesc' : 'description'))}</p><p class="dim small">${esc(t('remaining', [el]))} · ${esc(info)}</p>`
          + `<div class="btns left"><button class="btn g" data-a="adsReward" ${eCan ? '' : 'disabled'}>${prem ? '' : playMark + ' '}${esc(t(prem ? 'take' : 'watch'))}</button></div>`;
      }
      return { title: t('title'), icon: 'star', cls: 'wide', html };
    };
    /* v0.5.7: üst çubuk — enerji azalınca "+50 enerji (reklam)" düğmesi, sağ üstte kalıcı "Mağaza" düğmesi */
    const energyBtnOn = () => lowEnergy() && safeEnergy() && (adsRemoved() ? premiumLeft() > 0 : can('energy'));
    function decorateHud() {
      const el = UI.hudEl; if (!S || !el || el.style.display === 'none' || !el.childElementCount) return;
      if (energyBtnOn()) {
        const bar = el.querySelector('.chip .ebar'), chip = bar && bar.closest('.chip');
        const h = `<button class="chip adenergy" data-a="adsReward" title="${esc(t('watch'))}" aria-label="${esc(t('watch'))}">${adsRemoved() ? '' : playMark}${img('energy', 1, 'ic')}<b>+${REWARD}</b></button>`;
        if (chip) chip.insertAdjacentHTML('afterend', h); else el.insertAdjacentHTML('beforeend', h);
      }
      if (luckyMs() > 0) (el.querySelector('[data-p="Inventory"]') || el.lastElementChild).insertAdjacentHTML('beforebegin', `<div class="chip fest" title="${esc(t('luckyTitle'))}">${img('star', 1, 'ic')}<span>${esc(RT.left(luckyMs()))}</span></div>`);
      if (B || P) {
        const h = `<button class="chip shopbtn" data-a="openPanel" data-p="Monetization" title="${esc(t('title'))}">${img(NP() ? 'noel_pack' : 'star', 1, 'ic')}<b>${esc(t('shopBtn'))}</b></button>`;
        const sp = el.querySelector('.sp'); if (sp) sp.insertAdjacentHTML('afterend', h); else el.insertAdjacentHTML('beforeend', h);
      }
    }
    if (typeof UI.hud === 'function') { const oldHud = UI.hud.bind(UI); UI.hud = function () { oldHud(); try { decorateHud(); } catch (_) { } }; }
    UI.A.adsReward = () => adsRemoved() ? premiumRefill() : watch('energy', '', safeEnergy());
    UI.A.adsLucky = () => watch('lucky', '', canBrowse() && !luckyMs());
    UI.A.adsFleet = d => watch('fleet', d.id, S.fleet.missions.some(m => m.id === d.id && m.status === 'out'));
    UI.A.adsOffer = () => { const o = offer; hideOffer(); if (o) o.onOk(); };
    UI.A.adsOfferNo = hideOffer;
    UI.offerEnergy = offerEnergy;
    Energy.premium = adsRemoved;
    const oldYard = UI.P.Boatyard;
    UI.P.Boatyard = function (a) {
      const r = oldYard.call(this, a); if (!(P && state.enabled)) return r;
      r.html = r.html.replace(/<button[^>]*data-a="flInfo"[^>]*data-id="([^"]+)"[^>]*>/g, (b, id) => `<button class="btn sm g" data-a="adsFleet" data-id="${id}" ${can('fleet') ? '' : 'disabled'}>${playMark} ${esc(t('fleetBtn', [left('fleet')]))}</button>` + b);
      return r;
    };
    UI.A.adsChest = () => watch('chest', '', canBrowse());
    UI.A.adsPrivacy = privacy;
    UI.A.iapBuy = buy; UI.A.iapRestore = restore;
    if (P) {
      const _go = go;
      go = function (name, params) {
        const from = Game.sceneName, show = interAllowed(from, name); hideOffer(); const r = _go(name, params);
        if (show && Game.sceneName === name) showInter(); return r;
      };
      const _fin = Fishing.finish.bind(Fishing);
      Fishing.finish = function (kind, text) { const pc = S.pendingCast; const r = _fin(kind, text); if (!QA.silent && (kind === 'LINE_BREAK' || kind === 'FISH_ESCAPED')) offerRescue(pc); return r; };
      const _rel = Fishing.releaseCast.bind(Fishing);
      Fishing.releaseCast = function () { hideOffer(); return _rel(); };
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
  /* 12_main duraklatılmamış her karede çağırır: zorunlu reklam aralığı aktif oyun süresiyle ölçülür */
  function activeFrame(dt) { active += dt || 0; }
  return { activeFrame, get busy() { return busy; }, get state() { return { ...state }; }, get iap() { return { ...iap }; }, refresh, iapRefresh,
    adsRemoved, interAllowed, luckyMs, PRODUCT };
})();
window.CozFisMonetization = CozFisMonetization;
