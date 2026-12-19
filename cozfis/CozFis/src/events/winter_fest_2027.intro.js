'use strict';
/* =====================================================================
   Winter Fest 2027 — "ETKİNLİK BAŞLADI" PANELİ (v0.5.5)
   · Etkinlik açıkken oyuncu oyuna ilk girdiğinde, kasabada/evde boşta olduğu ilk anda (yeni oyuncu rehberi
     bittikten sonra) tek sayfalık "Yılbaşı etkinliği başladı!" paneli bir kez açılır (kayıtta startedSeen).
   · "Gemiye Yürü": kasabadaysa oyuncuyu limandaki Yılbaşı Parti Gemisi'ne yürütür (ulaşım yalnız gemiyle).
   ===================================================================== */
const WF27Intro = (() => {
  const W = WinterFest, SE = SeasonalEvents;
  const T = (k, a) => _t('wf27.' + k, a);

  UI.P.WF27Started = function () {
    const thumb = (typeof PartyShip !== 'undefined' && PartyShip.thumbnail) ? `<img class="pix" src="${PartyShip.thumbnail()}" alt="">` : img('wf27_hub', 4);
    const html = `<div class="shipcard wf27started">${thumb}<div><h4>${esc(T('started_t'))}</h4><p>${esc(T('started_body'))}</p><p class="small"><b>${esc(T('started_when'))}</b></p></div></div>`;
    const walk = Game.sceneName === 'Town' && W.earning();
    const foot = `<div class="btns"><button class="btn" data-a="wf27StartedOk">${esc(T('started_ok'))}</button>${walk ? `<button class="btn g" data-a="wf27StartedOk" data-v="ship">${img('wf27_hub', 1, 'ic')} ${esc(T('ship.find'))}</button>` : ''}</div>`;
    return { title: T('title'), icon: 'wf27_hub', cls: 'wf27 shiptravel', html, foot };
  };

  UI.A.wf27StartedOk = function (d) {
    UI.closePanel();
    if (d && d.v === 'ship' && Game.sceneName === 'Town' && W.earning()) W.findShip();
  };

  function maybeShow() {
    if (!S || !Game.scene || SE.status(W.ID) !== 'active') return;
    const st = W.st(); if (st.startedSeen) return;
    if (!['Town', 'Home'].includes(Game.sceneName) || UI.panel || UI.modal || Game.photo || Fishing.ctx || document.hidden || Game.paused) return;
    if (Game.scene.move || (Game.scene.p && Game.scene.p.moving)) return;   // oyuncu yürürken açılmaz
    if (typeof V5 !== 'undefined' && V5.Tut && V5.Tut.cur()) return;   // önce yeni oyuncu rehberi bitsin
    if (window.CozFisMonetization && CozFisMonetization.busy) return;
    st.startedSeen = SE.now(W.ID); Save.soon();   // açıldığı anda görüldü say (✕ ile kapatılsa da tekrar açılmaz)
    UI.openPanel('WF27Started');
  }
  setInterval(() => { try { maybeShow(); } catch (e) { } }, 1500);
  return { maybeShow };
})();
window.WF27Intro = WF27Intro;
