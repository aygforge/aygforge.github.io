'use strict';
/* CozFis Android monetization. Gameplay stays offline; never synthesize an ad reward on web.
 * Reward: exactly +25 energy, available only at <=75 in normal Town/Home, max 2 per real day (native).
 * Interstitial: only explicit Wake after each second completed day, additionally gated natively.
 * Native receipt is persisted before returning and acknowledged only after a saved grant. */
const CozFisMonetization = (() => {
  const C = window.Capacitor;
  const native = !!(C && C.isNativePlatform && C.isNativePlatform() && C.getPlatform() === 'android');
  const P = native && C.Plugins && (!C.isPluginAvailable || C.isPluginAvailable('CozFisAds')) ? C.Plugins.CozFisAds : null;
  const REWARD = 25;
  const state = { enabled:false, test:false, privacyRequired:false, rewardReady:false, interReady:false, rewardRemaining:0, receipt:'' };
  let busy = false, querying = false, grantBusy = false;
  const t = k => _t('ads.' + k);
  const saveId = () => S && S.saveId || '';
  const safeReward = () => !!(S && ['Town','Home'].includes(Game.sceneName) && !UI.modal && !Game.photo && !Fishing.ctx && S.energy <= CORE.daily_energy - REWARD);
  function updateUI(old) {
    if (old !== JSON.stringify(state) && ['Monetization','Settings','Menu'].includes(UI.panel)) UI.renderPanel(true);
  }
  async function applyReceipt(id, token) {
    if (!token || !S || saveId() !== id || grantBusy) return false;
    grantBusy = true;
    try {
      const granted = S.monetization && S.monetization.receipts;
      if (!Array.isArray(granted) || !granted.includes(token)) {
        if (S.energy > CORE.daily_energy - REWARD || !['Town','Home'].includes(Game.sceneName)) return false; // recover later if needed
        const r = Tx.run('adEnergy', () => {
          if (!S.monetization || !Array.isArray(S.monetization.receipts)) S.monetization = { receipts: [] };
          S.monetization.receipts.push(token);
          if (S.monetization.receipts.length > 100) S.monetization.receipts.shift();
          S.energy = Math.min(CORE.daily_energy, S.energy + REWARD);
          return { ok:true };
        });
        if (!r.ok) return false;
        UI.toastNow(t('received'), 'good', 'energy');
      }
      // Native only removes a receipt after a verified copy of the save has the transaction.
      const local = Save.lsGet(Save.LS);
      let persisted = false;
      try { const x = JSON.parse(local || '{}').state; persisted = x && x.saveId === id && x.monetization && x.monetization.receipts.includes(token); } catch (_) {}
      if (!persisted && Save.db) {
        try { const x = JSON.parse((await Save.idbGet('main')) || '{}').state; persisted = x && x.saveId === id && x.monetization && x.monetization.receipts.includes(token); } catch (_) {}
      }
      if (persisted) {
        try { await P.ackReward({saveId:id,receipt:token}); state.receipt = ''; } catch (_) {}
      }
      return true;
    } finally { grantBusy = false; }
  }
  let activeMs=0;
  function activeFrame(dt){
    if(P && S && !busy && !UI.panel && !UI.modal && !Game.photo &&
      (!AndroidShell.native || (AndroidShell.state.active && AndroidShell.state.focus)) &&
      ['Town','PierFishing','BoatFishing','Home','WinterTown','WinterBay'].includes(Game.sceneName))
      activeMs=Math.min(10000,activeMs+dt*1000);
  }
  async function refresh() {
    if (!P || querying || busy || !Game.scene || document.hidden) return;
    querying = true;
    const id = saveId(), old = JSON.stringify(state);
    try {
      const elapsed=Math.floor(activeMs); activeMs-=elapsed;
      const r = await Promise.race([P.status({saveId:id,activeMs:elapsed}), new Promise((_, reject) => setTimeout(() => reject(Error('status timeout')), 2500))]);
      if (!r) return;
      Object.assign(state, r);
      if (r.receipt && id && saveId() === id) await applyReceipt(id,r.receipt);
    } catch (_) {
      state.rewardReady = false; state.interReady = false;
    } finally { querying = false; updateUI(old); }
  }
  function allowedWake() {
    return P && state.enabled && state.interReady && S && Game.sceneName === 'EndDay' && S.stats.daysCompleted >= 2 && S.stats.daysCompleted % 2 === 0 && !UI.modal && !Game.photo;
  }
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
  async function watch() {
    if (!P || busy || !safeReward() || !state.enabled || !state.rewardReady || state.rewardRemaining < 1) { UI.toastNow(t('unavailable'),'info'); return; }
    const id = saveId();
    await exclusive(async () => {
      state.rewardReady = false;
      try {
        const r = await P.showRewarded({saveId:id});
        if (r && r.earned && r.receipt) {
          const ok = await applyReceipt(id,r.receipt);
          if (!ok) UI.toastNow(t('pending'),'info');
        } else UI.toastNow(t('notCompleted'),'info');
      } catch (_) { UI.toastNow(t('unavailable'),'info'); }
      if (UI.panel === 'Monetization') UI.renderPanel(true);
    });
  }
  async function privacy() {
    if (!P || busy || !state.privacyRequired) return;
    await exclusive(async () => {
      try { await P.privacyOptions(); } catch (_) { UI.toastNow(t('unavailable'),'info'); }
    });
  }
  if (P) {
    // No web controls and no fake rewards. The Android test build uses test creatives only.
    const oldMenu = UI.P.Menu;
    UI.P.Menu = function (a) {
      const r = oldMenu.call(this,a);
      if (state.enabled && S && ['Town','Home'].includes(Game.sceneName))
        r.html += `<div class="btns left"><button class="btn sm" data-a="openPanel" data-p="Monetization">${esc(t('title'))}</button></div>`;
      return r;
    };
    const oldSettings = UI.P.Settings;
    UI.P.Settings = function (a) {
      const r = oldSettings.call(this,a);
      if (state.privacyRequired) r.html += `<h4>${esc(t('privacy'))}</h4><div class="btns left"><button class="btn sm" data-a="adsPrivacy">${esc(t('privacyButton'))}</button></div>`;
      return r;
    };
    UI.P.Monetization = function () {
      const eligible = safeReward();
      const can = eligible && state.rewardReady && state.rewardRemaining > 0 && !busy;
      const info = !eligible ? t('energyHigh') : state.rewardRemaining === 0 ? t('limit') : state.rewardReady ? t('ready') : t('unavailable');
      return {title:t('title'), icon:'energy', html:
        `<h4>${esc(t('energyTitle'))}</h4><p>${esc(t('description'))}</p><p class="dim">${esc(_t('ads.remaining',[state.rewardRemaining]))}</p><p class="dim">${esc(info)}</p><div class="btns left"><button class="btn g" data-a="adsReward" ${can?'':'disabled'}>${esc(t('watch'))}</button></div>`};
    };
    UI.A.adsReward = watch; UI.A.adsPrivacy = privacy;
    const oldWake = UI.A.wake;
    UI.A.wake = function (d,el) {
      if (busy) return;
      if (!allowedWake()) return oldWake.call(this,d,el);
      const self = this;
      exclusive(async () => {
        state.interReady = false;
        try { await P.showInterstitial({}); } catch (_) {}
        // On no-fill/error, immediately continue to the normal morning.
        if (Game.sceneName === 'EndDay') oldWake.call(self,d,el);
      });
    };
    // Prevent double taps/navigation while the full-screen native bridge is in-flight.
    ['pointerdown','click','keydown','touchstart'].forEach(name => document.addEventListener(name,e=>{
      if (busy) { e.preventDefault(); e.stopImmediatePropagation(); }
    },{capture:true,passive:false}));
    setTimeout(refresh,1000);
    setInterval(refresh,8000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(refresh,500)});
  }
  return { activeFrame, get busy(){return busy;}, get state(){return {...state};}, refresh };
})();
window.CozFisMonetization = CozFisMonetization;
