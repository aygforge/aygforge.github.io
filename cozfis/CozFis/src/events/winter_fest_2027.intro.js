'use strict';
/* =====================================================================
   Winter Fest 2027 — TANITIM + ÜST DÜĞME (v0.5.3)
   · Etkinlik aktifken oyuncu ilk kez kasabada/evde boşta olduğunda (rehber bittikten sonra) 5 sayfalık tanıtım
     paneli açılır; "Atla" veya "Hadi başlayalım" sonrası bir daha kendiliğinden açılmaz (kayıtta introSeen).
   · Etkinlik görünür olduğu sürece (aktif + mağaza süresi) üst çubukta küçük dikdörtgen "Yılbaşı" düğmesi durur:
     kalan süre + alınmayı bekleyen ödül sayısı; tıklanınca WF27Info paneli: durum, neler yapılabilir, kısayollar.
   ===================================================================== */
const WF27Intro = (() => {
  const W = WinterFest, SE = SeasonalEvents, A = WF27_ASSETS, CFG = W.CFG;
  const PAGES = [['wf27_hub', 'intro1'], ['wf27_bay', 'intro2'], ['wf27_gift', 'intro3'], ['wf27_tree', 'intro4'], ['wf27_shop', 'intro5']];
  let page = 0;
  const T = (k, a) => _t('wf27.' + k, a);
  const card = ic => `<img class="pix wf27introimg" src="${A.postcard(ic, W.Tree.stage())}" alt="">`;
  const inWinter = () => ['WinterTown', 'WinterBay'].includes(Game.sceneName);
  const canTravel = () => W.earning() && !(Fishing.ctx && Fishing.locked());
  function pendingCount() {
    if (!S || !W.visible()) return 0;
    const s = W.st(); let n = W.Tourney.nClaimable();
    if (W.earning() && s.quests && Array.isArray(s.quests.list)) n += s.quests.list.filter(q => q.done && !q.claimed).length;
    return n;
  }
  function leftShort() { return WF27UI.left(SE.remainingMs(W.ID)); }

  UI.P.WF27Intro = function () {
    const [ic, k] = PAGES[page], n = PAGES.length, last = page === n - 1;
    const html = `<div class="wf27intro">${card(ic)}<div class="wf27introtxt"><b>${esc(T(k + '_t'))}</b><p>${esc(T(k, [leftShort()]))}</p>
      <div class="wf27dots">${PAGES.map((_, i) => `<i class="${i === page ? 'on' : ''}"></i>`).join('')}<span class="dim small">${esc(T('intro_step', [page + 1, n]))}</span></div></div></div>
      <div class="btns">${page > 0 ? `<button class="btn" data-a="wf27Intro" data-v="prev">${img('left', 1, 'ic')} ${esc(T('intro_prev'))}</button>` : `<button class="btn" data-a="wf27Intro" data-v="skip">${esc(T('intro_skip'))}</button>`}
      ${last ? `<button class="btn g" data-a="wf27Intro" data-v="done">${esc(T('intro_start'))}</button>` : `<button class="btn g" data-a="wf27Intro" data-v="next">${esc(T('intro_next'))} ${img('right', 1, 'ic')}</button>`}</div>`;
    return { title: T('title'), icon: 'wf27_hub', cls: 'wide wf27', html };
  };

  UI.P.WF27Info = function () {
    const s = W.summary(), st = W.st(), on = W.earning();
    const fishN = CFG.eventFish.length, caught = CFG.eventFish.filter(f => st.collection[f.id]).length;
    const shopLeft = W.Shop.items.filter(it => !W.Shop.owned(it.id)).length;
    const statusTxt = s.status === 'active' ? T('st_active', [leftShort()]) : s.status === 'ended' ? T('st_ended', [leftShort()]) : T('st_closed');
    const li = (ic, txt, act) => `<div class="row wf27todo">${img(ic, 2)}<div class="grow small">${esc(txt)}</div>${act || ''}</div>`;
    const go = (p, lab) => `<button class="btn sm" data-a="openPanel" data-p="${p}">${esc(lab)}</button>`;
    let html = `<div class="wf27head"><b>${esc(T('subtitle'))}</b><span>${esc(statusTxt)}</span></div>`;
    html += `<h4>${esc(T('info_todo'))}</h4>`;
    if (on) {
      if (!inWinter()) html += li('wf27_gate', T('todo_go'), canTravel() ? `<button class="btn sm g" data-a="wf27Go" data-v="town">${esc(T('go_town'))}</button>` : '');
      html += li('wf27_bay', T('todo_fish', [caught, fishN]), canTravel() && Game.sceneName !== 'WinterBay' ? `<button class="btn sm" data-a="wf27Go" data-v="bay">${esc(T('go_bay'))}</button>` : '');
      html += li('wf27_quest', T('todo_quests', [s.qDone, s.qN, st.quests.list.filter(q => q.done && !q.claimed).length]), go('WF27Quests', T('quests')));
      html += li('wf27_gift', T('todo_gifts', [s.giftsHeld, s.gifts, s.giftsGoal]), go('WF27Gifts', T('gifts')));
      html += li('wf27_tree', T('todo_tree', [s.tree, s.treeGoal]), go('WF27Tree', T('tree')));
    } else html += li('wf27_hub', T('todo_ended', [leftShort()]));
    html += li('wf27_trophy', T('todo_tourney', [fmt(s.pts), fmt(s.ptsGoal), s.claimable]), go('WF27Tourney', T('tourney')));
    if (SE.shopOpen(W.ID)) html += li('wf27_snowflake', T('todo_shop', [fmt(s.snowflakes), shopLeft]), go('WF27Shop', T('shop')));
    html += `<div class="btns"><button class="btn" data-a="wf27Intro" data-v="again">${esc(T('info_howto'))}</button><button class="btn g" data-a="openPanel" data-p="WinterFest">${img('wf27_hub', 1, 'ic')} ${esc(T('info_hub'))}</button></div>`;
    html += `<p class="dim small">${esc(T('hub_note'))}</p>`;
    return { title: T('info_title'), icon: 'wf27_hub', cls: 'wide wf27', html };
  };

  UI.A.wf27Intro = function (d) {
    const n = PAGES.length;
    if (d.v === 'next') page = Math.min(n - 1, page + 1);
    else if (d.v === 'prev') page = Math.max(0, page - 1);
    else if (d.v === 'again') { page = 0; UI.openPanel('WF27Intro'); return; }
    else if (d.v === 'done' || d.v === 'skip') {
      W.st().introSeen = SE.now(W.ID); Save.soon();
      if (d.v === 'done') { UI.openPanel('WF27Info'); return; }
      UI.closePanel(); return;
    }
    UI.renderPanel(true);
  };

  /* ---------- üst çubuk: küçük dikdörtgen etkinlik düğmesi ---------- */
  const HIDE = ['MainMenu', 'CharacterCreator', 'EndDay'];
  const chipKey = () => [leftShort(), pendingCount(), T('chip')].join('|');
  function chipHtml() {
    const n = pendingCount();
    return `<button class="chip wf27top" data-k="${esc(chipKey())}" data-a="openPanel" data-p="WF27Info" title="${esc(T('title'))}">${img('wf27_snowflake', 1, 'ic')}<b>${esc(T('chip'))}</b><span class="wf27left">${esc(leftShort())}</span>${n ? `<i class="wf27badge">${n}</i>` : ''}</button>`;
  }
  { const _hud = UI.hud.bind(UI);
    UI.hud = function () {
      _hud(); const el = this.hudEl;
      if (!el || el.style.display === 'none' || !S || !W.visible() || HIDE.includes(Game.sceneName)) return;
      const anchor = el.querySelector('[data-a=photo],[data-a=fullscreen]'); if (anchor) anchor.insertAdjacentHTML('beforebegin', chipHtml()); else el.insertAdjacentHTML('beforeend', chipHtml());
    }; }

  /* ---------- tanıtımı bir kez göster ---------- */
  function maybeIntro() {
    if (!S || !Game.scene || SE.status(W.ID) !== 'active') return;
    const st = W.st(); if (st.introSeen) return;
    if (!['Town', 'Home'].includes(Game.sceneName) || UI.panel || UI.modal || Game.photo || Fishing.ctx || document.hidden || Game.paused) return;
    if (Game.scene.move || (Game.scene.p && Game.scene.p.moving)) return;   // oyuncu yürürken açılmaz
    if (typeof V5 !== 'undefined' && V5.Tut && V5.Tut.cur()) return;   // önce yeni oyuncu rehberi bitsin
    if (window.CozFisMonetization && CozFisMonetization.busy) return;
    page = 0; UI.openPanel('WF27Intro');
  }
  setInterval(() => {
    try {
      maybeIntro();
      // kalan süre ve rozet: üst düğmeyi tazele (tam HUD çizimine gerek yok)
      const b = UI.hudEl && UI.hudEl.querySelector('.wf27top');
      if (b && !(S && W.visible())) b.remove();
      else if (b) { if (b.dataset.k !== chipKey()) b.outerHTML = chipHtml(); }
      else if (!b && S && W.visible() && UI.hudEl && UI.hudEl.style.display !== 'none' && !HIDE.includes(Game.sceneName) && UI.hudEl.childElementCount) UI.hud();
    } catch (e) { }
  }, 2000);
  return { maybeIntro, pendingCount, get page() { return page; } };
})();
window.WF27Intro = WF27Intro;
