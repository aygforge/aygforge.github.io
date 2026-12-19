'use strict';
/* =====================================================================
   Winter Fest 2027 — ARAYÜZ
   Giriş noktası: kasaba alt çubuğundaki Winter Fest düğmesi (etkinlik açıkken / mağaza süresinde) ve Yılbaşı Kasabası.
   Paneller (mevcut UI.P sistemi): WinterFest (merkez) · WF27Tree · WF27Tourney · WF27Quests · WF27Shop · WF27Gifts ·
   WF27Collection · WF27Debug. Metinler: "wf27.*" (6 dil).
   Kazanılmamış etkinlik kozmetikleri gardırop/dekor/tersane listelerinde gizlenir; kazanılanlar kalıcıdır.
   ===================================================================== */
const WF27UI = (() => {
  const W = WinterFest, SE = SeasonalEvents, CFG = W.CFG, A = WF27_ASSETS;
  const RCOL = { common: '#8aa0b4', rare: '#4f86c6', epic: '#9a5ad0', legendary: '#e0a020', secret: '#c8323a' };
  const rar = r => `<span class="wf27rar" style="background:${RCOL[r] || '#888'}">${esc(_t('wf27.rar.' + r))}</span>`;
  const bar = (v, n) => `<div class="bar"><i style="width:${Math.min(100, v / n * 100)}%"></i><span>${fmt(Math.min(v, n))}/${fmt(n)}</span></div>`;
  const sf = n => `${img('wf27_snowflake', 1, 'ic')}${fmt(n)}`;
  const back = () => `<button class="btn sm wf27back" data-a="openPanel" data-p="WinterFest">${img('left', 1, 'ic')} ${esc(_t('wf27.hub'))}</button>`;
  function left(ms) { const m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60; return d > 0 ? _t('wf27.left_dh', [d, h]) : _t('wf27.left_hm', [h, mi]); }
  function statusLine() {
    const s = SE.status(W.ID);
    if (s === 'active') return _t('wf27.st_active', [left(SE.remainingMs(W.ID))]);
    if (s === 'ended') return _t('wf27.st_ended', [left(SE.remainingMs(W.ID))]);
    if (s === 'upcoming') return _t('wf27.st_upcoming'); return _t('wf27.st_closed');
  }
  const canTravel = () => W.earning() && !(Fishing.ctx && Fishing.locked());
  const itemIcon = id => W.cosIcon(id);
  /* kıyafet/şapka/atkı önizlemesi oyuncunun kendi karakteriyle */
  function preview(id, sc) {
    const it = W.Cosmetics.ITEMS[id]; const L = S.player;
    if (it && (it.category === 'hat' || it.category === 'outfit' || it.category === 'accessory')) {
      const look = Object.assign({}, L, it.category === 'hat' ? { hat: id } : it.category === 'outfit' ? { outfit: id } : { scarf: '#c8323a' });
      return `<img class="pix" src="${Atlas.url('wf27:preview:' + lookKey(look) + ':idle0', () => personPB(look, 'idle0'), sc || 2)}" alt="">`;
    }
    return img(itemIcon(id), (sc || 2) + 1);
  }

  /* ================= alt çubuk: Yılbaşı Kasabası ================= */
  UI.wf27TownBar = function (sc) {
    const n = sc.near;
    this.bottom.innerHTML = `<div class="bl"><button class="btn mv" data-hold="-1">${img('left', 2)}</button><button class="btn mv" data-hold="1">${img('right', 2)}</button></div>
      <div class="bc">${n ? `<button class="btn g big" data-a="wf27Interact">${img(n.icon, 2)} ${esc(_t('wf27.pt.' + n.id))}</button>` : `<span class="hint">${esc(_t('wf27.town_hint'))}</span>`}</div>
      <div class="br"><button class="btn" data-a="openPanel" data-p="WinterFest">${img('wf27_hub', 2)}</button><button class="btn" data-a="openPanel" data-p="Inventory">${img('bag', 2)}</button></div>`;
    this.bindHolds(sc);
  };
  /* normal kasaba çubuğuna Winter Fest girişi (etkinlik görünürken) */
  { const _tb = UI.townBar.bind(UI); UI.townBar = function (sc) { _tb(sc); if(sc.near===W.SHIP){const el=this.bottom.querySelector('[data-a=interact]');if(el)el.classList.add('shipgo')} if (W.visible()) { const br = this.bottom.querySelector('.br'); if (br) br.insertAdjacentHTML('afterbegin', `<button class="btn wf27hubbtn" data-a="openPanel" data-p="WinterFest" title="${esc(_t('wf27.title'))}">${img('wf27_hub', 2)}</button>`); } }; }
  /* koy: komşu nokta adları ve kasabaya dönüş */
  { const _fu = UI.fishBarUpdate.bind(UI);
    UI.fishBarUpdate = function () { _fu(); if (Game.sceneName !== 'WinterBay') return; const sc = Game.scene, bl = this.bottom.querySelector('.bl'); if (!bl || !sc) return; const ready = Fishing.phase === 'READY';
      const names = [sc.idx > 0 ? SPOTS[W.SPOT_IDS[sc.idx - 1]].name : null, sc.idx < 2 ? SPOTS[W.SPOT_IDS[sc.idx + 1]].name : null];
      bl.querySelectorAll('[data-hold]').forEach(b => { const d = +b.dataset.hold, nm = ready ? names[d < 0 ? 0 : 1] : null, key = 'W' + (ready ? 'R' : 'F') + (nm || ''); if (b._wf !== key) { b._wf = key; b._v5 = null; b.classList.toggle('v5spot', !!nm); b.innerHTML = nm ? (d < 0 ? `${img('left', 2)}<span class="v5s">${esc(nm)}</span>` : `<span class="v5s">${esc(nm)}</span>${img('right', 2)}`) : img(d < 0 ? 'left' : 'right', 2); } b.style.visibility = ready && !nm ? 'hidden' : ''; });
    }; }
  { const _fb = UI.fishBar.bind(UI); UI.fishBar = function (sc) { _fb(sc); if (Game.sceneName === 'WinterBay') this.fishBarUpdate(); }; }
  { const _r = UI.refresh.bind(UI); UI.refresh = function () { _r(); if (S && Game.sceneName === 'WinterBay' && !(typeof QA !== 'undefined' && QA.silent)) this.fishBarUpdate(); }; }
  { const _rl = UI.relocalize.bind(UI); UI.relocalize = function () { _rl(); try { if (Game.sceneName === 'WinterTown') this.wf27TownBar(Game.scene); else if (Game.sceneName === 'WinterBay') this.fishBar(Game.scene); } catch (e) { } }; }
  { const _bt = UI.A.backTown; UI.A.backTown = function (d) { if (Game.sceneName === 'WinterBay') { if (Fishing.locked()) return; go('WinterTown', { at: 'winter_snowflake_bay' }); return; } return _bt.call(this, d); }; }

  /* ================= kazanılmamış etkinlik kozmetiklerini listelerden gizle ================= */
  function hideUnowned(fn) {
    const removed = []; const own = id => W.Cosmetics.owned(id);
    for (const arr of [HATS, OUTFITS, DECOR, BOAT_COLORS]) for (let i = arr.length - 1; i >= 0; i--) if (arr[i].wf27 && !own(arr[i].id)) removed.push([arr, i, arr.splice(i, 1)[0]]);
    const floorUsed = DECOR.some(d => d.slot === 'floor'); const fd = Object.getOwnPropertyDescriptor(DECOR_SLOTS, 'floor'); if (!floorUsed) Object.defineProperty(DECOR_SLOTS, 'floor', Object.assign({}, fd, { enumerable: false }));
    try { return fn(); } finally { for (let k = removed.length - 1; k >= 0; k--) { const [arr, i, it] = removed[k]; arr.splice(i, 0, it); } Object.defineProperty(DECOR_SLOTS, 'floor', fd); }
  }
  { const _rp = UI.renderPanel.bind(UI); UI.renderPanel = function (keep) { return hideUnowned(() => _rp(keep)); }; }
  /* gardırop: atkı ve olta görünümü (etkinlikten kazanıldıysa) */
  { const _wd = UI.P.Wardrobe;
    UI.P.Wardrobe = function (a) {
      const r = _wd.call(this, a); const C = W.Cosmetics; const rows = [];
      if (C.owned('wf27_holiday_scarf')) rows.push(`<button class="opt ${C.scarfOn() ? 'on' : ''}" data-a="wf27Scarf">${img('wf27_scarf', 2)}<b>${esc(C.name('wf27_holiday_scarf'))}</b><small>${esc(C.scarfOn() ? _t('wf27.worn') : _t('wf27.wear'))}</small></button>`);
      if (C.owned('wf27_candy_cane_rod')) rows.push(`<button class="opt ${C.rodOn() ? 'on' : ''}" data-a="wf27Rod">${img('wf27_rod_candy', 2)}<b>${esc(C.name('wf27_candy_cane_rod'))}</b><small>${esc(C.rodOn() ? _t('wf27.worn') : _t('wf27.wear'))}</small></button>`);
      if (rows.length) r.html += `<h4>${esc(_t('wf27.accessories'))}</h4><div class="optgrid">${rows.join('')}</div><p class="dim small">${esc(_t('wf27.no_stats'))}</p>`;
      return r;
    }; }
  /* ayarlar: geliştirici paneli bağlantısı (yalnız ?wfdebug=1 / debug kimliği) */
  { const _st = UI.P.Settings; UI.P.Settings = function (a) { const r = _st.call(this, a); if (SE.debug.allowed()) r.html += `<h4>Winter Fest 2027 (dev)</h4><div class="btns left"><button class="btn sm" data-a="openPanel" data-p="WF27Debug">${img('wf27_hub', 1, 'ic')} ${esc(_t('wf27.debug'))}</button></div>`; return r; }; }
  /* av sonucu kartı: etkinlik kazanımları ve gizli balık bildirimi */
  { const _sc = UI.showCatch.bind(UI);
    UI.showCatch = function (c, storage) { _sc(c, storage); const ev = c && (c.wf27 || (S.pendingCatch && S.pendingCatch.wf27)); if (!ev || !this.modalEl) return; const h = this.modalEl.querySelector('h2');
      const parts = []; if (ev.secretFirst) parts.push(`<p class="evbox wf27secret">${img('wf27_star', 1, 'ic')} ${esc(_t('wf27.santa_found'))}</p>`);
      if (ev.pts || ev.capT || ev.capO) parts.push(`<p class="evbox wf27gain">${img('wf27_star', 1, 'ic')} +${ev.pts} · ${sf(ev.sf)} · ${img('wf27_ornament', 1, 'ic')}+${ev.orn}${ev.capT || ev.capO ? `<br><small>${esc(_t('wf27.pace_capped'))}</small>` : ''}</p>`);
      if (h && parts.length) h.insertAdjacentHTML('afterend', parts.join('')); }; }

  /* günlük tempo satırı: "Bugün x/y" (yalnız etkinlik açıkken ve hedef bitmemişken) */
  function paceLine(k) {
    if (!W.earning() || !W.Pace.on(k)) return ''; const s = W.st();
    if ((k === 'tree' && s.tree.points >= CFG.treeProgression.goal) || (k === 'tourney' && s.tourney.points >= CFG.tournament.goal) || (k === 'gifts' && W.Gifts.remaining() <= 0)) return '';
    const a = W.Pace.today(k), b = W.Pace.limit(k), full = a >= b;
    return `<p class="small wf27pace ${full ? 'full' : ''}">${esc(_t(full ? 'wf27.pace_done' : 'wf27.pace_today', [fmt(Math.min(a, b)), fmt(b)]))}</p>`;
  }
  /* ================= paneller ================= */
  const P = {
    ShipTravel(){
      return {title:_t('wf27.title'),icon:'wf27_hub',cls:'wf27 shiptravel',
        html:`<div class="shipcard"><img class="pix" src="${PartyShip.thumbnail()}" alt=""><div><h4>${esc(_t('wf27.ship.name'))}</h4><p>${esc(_t('wf27.ship.info'))}</p></div></div>`,
        foot:`<div class="btns"><button class="btn" data-a="closePanel">${esc(_t('wf27.ship.cancel'))}</button><button class="btn g" data-a="shipBoard">${esc(_t('wf27.ship.go'))}</button></div>`};
    },
    WinterFest() {
      const s = W.summary(); const on = W.earning();
      const chip = (ic, lab, v) => `<div class="wf27chip">${img(ic, 2)}<div><small>${esc(lab)}</small><b>${v}</b></div></div>`;
      const tile = (act, p, ic, lab, dis, badge) => `<button class="btn tile wf27tile" ${dis ? 'disabled' : ''} data-a="${act}" ${p}><img class="pix" src="${A.postcard(ic,W.Tree.stage())}" alt=""><span>${esc(lab)}</span>${badge ? `<i class="wf27badge">${badge}</i>` : ''}</button>`;
      let html = `<div class="wf27head"><b>${esc(_t('wf27.subtitle'))}</b><span>${esc(statusLine())}</span></div>`;
      html += `<div class="wf27chips">${chip('wf27_snowflake', _t('wf27.cur.snowflake'), fmt(s.snowflakes))}${chip('wf27_tree', _t('wf27.tree'), s.tree + '/' + s.treeGoal)}${chip('wf27_trophy', _t('wf27.tourney'), fmt(s.pts) + '/' + fmt(s.ptsGoal))}${chip('wf27_gift', _t('wf27.gifts'), s.gifts + '/' + s.giftsGoal)}${chip('wf27_quest', _t('wf27.daily'), on ? s.qDone + '/' + s.qN : '—')}</div>`;
      html += `<div class="tiles wf27tiles">${[
        tile('wf27Go', 'data-v="town"', 'wf27_gate', Game.sceneName === 'WinterTown' ? _t('wf27.go_back') : _t(Game.sceneName==='Town'?'wf27.ship.find':'wf27.go_town'), !(canTravel() || Game.sceneName === 'WinterTown')),
        tile('wf27Go', 'data-v="bay"', 'wf27_bay', _t('wf27.go_bay'), !canTravel() || Game.sceneName !== 'WinterTown'),
        tile('openPanel', 'data-p="WF27Tree"', 'wf27_tree', _t('wf27.tree')),
        tile('openPanel', 'data-p="WF27Tourney"', 'wf27_trophy', _t('wf27.tourney'), false, s.claimable || ''),
        tile('openPanel', 'data-p="WF27Quests"', 'wf27_quest', _t('wf27.quests'), !on, on ? W.st().quests.list.filter(q => q.done && !q.claimed).length || '' : ''),
        tile('openPanel', 'data-p="WF27Shop"', 'wf27_shop', _t('wf27.shop'), !SE.shopOpen(W.ID)),
        tile('openPanel', 'data-p="WF27Gifts"', 'wf27_gift', _t('wf27.gifts'), false, s.giftsHeld || ''),
        tile('openPanel', 'data-p="WF27Collection"', 'wf27_collection', _t('wf27.collection')),
        SE.debug.allowed() ? tile('openPanel', 'data-p="WF27Debug"', 'gear', _t('wf27.debug')) : ''].join('')}</div>`;
      html += `<p class="dim small">${esc(_t('wf27.hub_note'))}</p>`;
      return { title: _t('wf27.title'), icon: 'wf27_hub', cls: 'wide wf27', html };
    },
    WF27Tree() {
      const s = W.st(), T = CFG.treeProgression, st = W.Tree.stage(); const rw = T.finalReward; const got = !!s.earned[rw];
      let html = back() + `<div class="wf27tree"><img class="pix" src="${A.url('wf27_tree_s' + st, 3)}" alt=""><div class="grow"><b>${esc(_t('wf27.tree_name'))}</b>${bar(s.tree.points, T.goal)}
        <div class="wf27stages">${T.stages.map((x, i) => `<span class="${s.tree.points >= x.at ? 'on' : ''}">${x.at}</span>`).join('')}</div>
        <p class="small">${esc(_t('wf27.tree_src', [T.sources.giftDelivered, T.sources.questCompleted]))}</p>${paceLine('tree')}</div></div>`;
      html += `<div class="row">${img('decor_' + rw, 3)}<div class="grow"><b>${esc(W.Cosmetics.name(rw))}</b> ${rar('legendary')}<div class="dim small">${esc(_t('wf27.tree_reward'))}</div></div>${got ? `<span class="good">✓ ${esc(_t('wf27.earned'))}</span>` : `<span class="dim">${s.tree.points}/${T.goal}</span>`}</div>`;
      if (s.tree.celebrate) { s.tree.celebrate = 0; Save.soon(); }
      return { title: _t('wf27.tree'), icon: 'wf27_tree', cls: 'wide wf27', html };
    },
    WF27Tourney() {
      const T = W.Tourney, pts = T.points(), nx = T.next();
      let html = back() + `<div class="wf27head"><b>${esc(_t('wf27.tourney_total', [fmt(pts), fmt(T.goal)]))}</b><span>${esc(statusLine())}</span></div>${bar(pts, T.goal)}${paceLine('tourney')}`;
      html += `<div class="row">${img('decor_winter_2027_tournament_trophy', 3)}<div class="grow"><b>${esc(W.Cosmetics.name('winter_2027_tournament_trophy'))}</b> ${rar('legendary')}<div class="dim small">${esc(nx ? _t('wf27.next_reward', [fmt(nx.at - pts), T.rewardText(nx.reward)]) : _t('wf27.all_milestones'))}</div></div></div>`;
      html += `<p class="dim small">${esc(_t('wf27.tourney_note'))}</p>`;
      html += T.list.map(m => { const c = T.claimed(m.at), ok = pts >= m.at; return `<div class="row wf27ms ${c ? 'done' : ok ? 'ready' : ''}"><b class="wf27at">${fmt(m.at)}</b>${img(T.rewardIcon(m.reward), 2)}<div class="grow">${esc(T.rewardText(m.reward))}</div>${c ? `<span class="good">✓</span>` : ok ? `<button class="btn g sm" data-a="wf27Claim" data-v="${m.at}">${esc(_t('wf27.claim'))}</button>` : `<span class="dim small">${fmt(m.at - pts)}</span>`}</div>`; }).join('');
      return { title: _t('wf27.tourney'), icon: 'wf27_trophy', cls: 'wide wf27', html };
    },
    WF27Quests() {
      W.Quests.refresh(); const Q = W.st().quests; const on = W.earning();
      let html = back() + `<div class="wf27head"><b>${esc(_t('wf27.quests'))}</b><span>${esc(on ? _t('wf27.refresh_in', [left(SE.msToNextDay(W.ID))]) : statusLine())}</span></div>`;
      html += Q.list.map((q, i) => { const D = W.Quests.def(q.id); return `<div class="row ${q.claimed ? 'done' : ''}">${img('wf27_quest', 2)}<div class="grow"><b>${esc(W.Quests.text(q))}</b>${q.makeup ? ` <span class="dim small">(${esc(_t('wf27.makeup'))})</span>` : ''}${bar(q.p, D.n)}</div><div class="wf27rw">${sf(D.reward)}<br>${q.claimed ? `<span class="good">✓ ${esc(_t('wf27.claimed'))}</span>` : q.done ? `<button class="btn g sm" data-a="wf27QClaim" data-i="${i}">${esc(_t('wf27.claim'))}</button>` : `<span class="dim small">${q.p}/${D.n}</span>`}</div></div>`; }).join('') || `<p class="dim">${esc(_t('wf27.closed'))}</p>`;
      if (on) html += `<div class="row">${img('wf27_star', 2)}<div class="grow"><b>${esc(_t('wf27.makeup_title'))}</b><div class="dim small">${esc(_t('wf27.makeup_desc', [Q.bank, CFG.dailyQuests.makeup.maxTotal - Q.used]))}</div></div><button class="btn sm" data-a="wf27Makeup" ${Q.bank > 0 ? '' : 'disabled'}>${esc(_t('wf27.makeup_use'))}</button></div>`;
      return { title: _t('wf27.quests'), icon: 'wf27_quest', cls: 'wide wf27', html };
    },
    WF27Shop() {
      const bal = W.Currency.balance(); const open = SE.shopOpen(W.ID);
      let html = back() + `<div class="wf27head"><b>${esc(_t('wf27.balance'))} ${sf(bal)}</b><span>${esc(open ? statusLine() : _t('wf27.shop_closed'))}</span></div><p class="dim small">${esc(_t('wf27.shop_note'))}</p>`;
      html += `<div class="optgrid wf27shop">${W.Shop.items.map(it => { const own = W.Shop.owned(it.id); const can = bal >= it.price;
        return `<div class="opt ${own ? 'on' : ''}"><div class="wf27art">${preview(it.id, 3)}${['hat','outfit','accessory'].includes(it.category)?img(itemIcon(it.id),2,'wf27sample'):''}</div><b>${esc(W.Cosmetics.name(it.id))}</b>${rar(it.rarity)}<small>${esc(_t('wf27.cat.' + it.category))}</small>${own ? `<span class="good">✓ ${esc(_t('wf27.owned'))}</span>` : `<button class="btn ${can ? 'g' : ''} sm" data-a="wf27Buy" data-id="${it.id}" ${open ? '' : 'disabled'}>${sf(it.price)}</button>${can ? '' : `<small class="bad">${esc(_t('wf27.not_enough'))}</small>`}`}</div>`; }).join('')}</div>`;
      return { title: _t('wf27.shop'), icon: 'wf27_shop', cls: 'wide wf27', html };
    },
    WF27Gifts() {
      const g = W.st().gifts, goal = CFG.specialEvent.goal, rw = CFG.specialEvent.finalReward, open = W.earning();
      let html = back() + `<div class="wf27head"><b>${esc(_t('wf27.office'))}</b><span>${esc(statusLine())}</span></div><p class="small">${esc(_t('wf27.office_desc'))}</p>`;
      html += `<div class="wf27chips"><div class="wf27chip">${img('wf27_gift', 2)}<div><small>${esc(_t('wf27.gifts_held'))}</small><b>${g.held}</b></div></div><div class="wf27chip">${img('wf27_gift', 2)}<div><small>${esc(_t('wf27.gifts_delivered'))}</small><b>${g.delivered}/${goal}</b></div></div></div>${bar(g.delivered, goal)}${paceLine('gifts')}`;
      html += `<div class="btns"><button class="btn" data-a="wf27Deliver" data-v="1" ${g.held && open && g.delivered < goal ? '' : 'disabled'}>${esc(_t('wf27.deliver_one'))}</button><button class="btn g" data-a="wf27Deliver" data-v="all" ${g.held && open && g.delivered < goal ? '' : 'disabled'}>${esc(_t('wf27.deliver_all'))}</button></div>`;
      html += `<div class="row">${img('decor_' + rw, 3)}<div class="grow"><b>${esc(W.Cosmetics.name(rw))}</b> ${rar('legendary')}<div class="dim small">${esc(_t('wf27.office_reward', [goal]))}</div></div>${g.rewarded ? `<span class="good">✓ ${esc(_t('wf27.earned'))}</span>` : ''}</div>`;
      return { title: _t('wf27.gifts'), icon: 'wf27_gift', cls: 'wide wf27', html };
    },
    WF27Collection() {
      const s = W.st(); const list = CFG.eventFish.map(f => f.id).concat(s.santaFound ? [CFG.secretFish.id] : []);
      let html = back() + `<p class="small">${esc(_t('wf27.coll_note'))}</p><div class="optgrid wf27fish">${list.map(id => { const c = s.collection[id]; const f = W.FC[id];
        return `<div class="opt ${c ? 'on' : ''}"><div class="wf27art"><img class="pix" src="${c ? fishUrl(id, 3) : fishSilUrl(id, 3)}" alt=""></div><b>${c ? esc(FISH[id].name_tr) : '???'}</b>${rar(f.rarity)}<small>${c ? esc(_t('wf27.coll_stat', [c.caught, c.maxCm])) : esc(_t('wf27.coll_unknown'))}</small></div>`; }).join('')}</div>`;
      const earned = Object.keys(s.earned);
      html += `<h4>${esc(_t('wf27.coll_items'))}</h4>` + (earned.length ? earned.map(id => { const e = s.earned[id]; const it = W.Cosmetics.ITEMS[id] || {}; return `<div class="row">${img(itemIcon(id), 2)}<div class="grow"><b>${esc(W.Cosmetics.name(id))}</b> ${rar(it.rarity || 'common')}<div class="dim small">${esc(_t('wf27.src.' + e.source))} · ${e.year}</div></div></div>`; }).join('') : `<p class="dim">${esc(_t('wf27.coll_none'))}</p>`);
      if (s.earned.wf27_winter_album) html += `<p class="evbox">${img('wf27_collection', 1, 'ic')} ${esc(_t('wf27.album_desc'))}</p>`;
      return { title: _t('wf27.collection'), icon: 'wf27_collection', cls: 'wide wf27', html };
    },
    WF27Debug() {
      if (!SE.debug.allowed()) return { title: _t('wf27.debug'), icon: 'gear', html: '' };
      const d = SE.debug.state, s = W.st(); const b = (a, v, l) => `<button class="btn sm" data-a="wf27Dbg" data-v="${a}" data-n="${v}">${esc(l)}</button>`;
      let html = back() + `<p class="small">status: <b>${SE.status(W.ID)}</b> · force: ${esc(JSON.stringify(d.force || {}))} · offset: ${Math.round((Number(d.offsetMs) || 0) / 3600000)} h · dayKey ${SE.dayKey(W.ID)} · eventDay ${SE.eventDay(W.ID)} · rollbacks ${(s.clock && s.clock.rollbacks) || 0}</p>`;
      html += `<div class="btns left">${b('force', 'active', 'force ACTIVE')}${b('force', 'ended', 'force ENDED')}${b('force', 'closed', 'force CLOSED')}${b('force', '', 'clear force')}${b('shift', 86400000, '+1 day')}${b('shift', -86400000, '-1 day')}${b('shift', 3600000, '+1 h')}</div>`;
      html += `<div class="btns left">${b('sf', 100, '+100 ❄')}${b('pts', 500, '+500 pts')}${b('orn', 25, '+25 tree')}${b('gift', 10, '+10 gifts')}${b('santa', 1, 'Santa next bite')}${b('reset', 1, 'reset event save')}</div>`;
      return { title: _t('wf27.debug'), icon: 'gear', cls: 'wide wf27', html };
    }
  };
  Object.assign(UI.P, P);

  /* ================= eylemler ================= */
  function action(a) {
    switch (a) {
      case 'return': W.returnToPort(); break;
      case 'quests': UI.openPanel('WF27Quests'); break;
      case 'shop': UI.openPanel('WF27Shop'); break;
      case 'tree': UI.openPanel('WF27Tree'); break;
      case 'tournament': UI.openPanel('WF27Tourney'); break;
      case 'gifts': UI.openPanel('WF27Gifts'); break;
      case 'bay': if (W.earning()) go('WinterBay', {}); else UI.toastNow(_t('wf27.closed'), 'warn'); break;
    }
  }
  const res = (r, okMsg, icon) => { if (r && r.ok === false && r.msg) UI.toastNow(r.msg, 'warn'); else if (r && r.ok && okMsg) UI.toastNow(okMsg, 'good', icon); UI.renderPanel(true); };
  Object.assign(UI.A, {
    wf27Interact() { const sc = Game.scene; if (sc && sc.interact) sc.interact(); },
    shipBoard(){
      if(UI.panel!=='ShipTravel'||!W.nearShip()||!canTravel()){
        UI.closePanel();UI.toastNow(_t('wf27.closed'),'info');return;
      }
      UI.closePanel(true);go('WinterTown',{});Save.now();
    },
    wf27Go(d){
      if(d.v==='town'&&Game.sceneName==='WinterTown'){W.returnToPort();return}
      if(!canTravel())return;
      if(d.v==='town'&&Game.sceneName==='Town') W.findShip();
      else if(d.v==='town'&&Game.sceneName==='WinterBay') go('WinterTown',{at:'bay'});
      else if(d.v==='bay'&&Game.sceneName==='WinterTown') go('WinterBay',{});
    },
    wf27Claim(d) { const r = W.Tourney.claim(+d.v); res(r, r.ok ? _t('wf27.got', [W.Tourney.rewardText(r.m.reward)]) : '', 'wf27_trophy'); },
    wf27QClaim(d) { const r = W.Quests.claim(+d.i); res(r, r.ok ? _t('wf27.got', [_t('wf27.rw_sf', [r.n])]) : '', 'wf27_snowflake'); },
    wf27Makeup() { res(W.Quests.useMakeup(), _t('wf27.makeup_added'), 'wf27_quest'); },
    wf27Deliver(d) { const r = W.Gifts.deliver(d.v === 'all'); res(r, r.ok ? (r.reward ? _t('wf27.office_done') : _t('wf27.delivered', [r.n])) : '', 'wf27_gift'); },
    wf27Buy(d) {
      const it = W.Shop.items.find(x => x.id === d.id); if (!it) return; const bal = W.Currency.balance();
      if (bal < it.price) { UI.toastNow(_t('wf27.not_enough'), 'warn', 'wf27_snowflake'); Sound.sfx('error'); return; }
      UI.confirm({ title: W.Cosmetics.name(it.id), icon: 'wf27_shop', html: `<div class="wf27buy">${preview(it.id, 3)}<div>${rar(it.rarity)}<p>${esc(_t('wf27.cat.' + it.category))}</p><p>${sf(it.price)} → ${esc(_t('wf27.balance'))} ${sf(bal - it.price)}</p><p class="dim small">${esc(_t('wf27.no_stats'))}</p></div></div>`, ok: _t('wf27.buy'),
        onOk: () => { const r = W.Shop.buy(it.id); res(r, r.ok ? _t('wf27.bought', [W.Cosmetics.name(it.id)]) : '', 'wf27_shop'); } });
    },
    wf27Scarf() { const C = W.Cosmetics; C.setScarf(!C.scarfOn()); UI.renderPanel(true); },
    wf27Rod() { const C = W.Cosmetics; C.setRod(!C.rodOn()); UI.renderPanel(true); },
    wf27Dbg(d) {
      if (!SE.debug.allowed()) return; const n = +d.n; const s = W.st();
      switch (d.v) {
        case 'force': SE.debug.force(W.ID, d.n || null); break;
        case 'shift': SE.debug.shift(n); break;
        case 'sf': Tx.run('wf27Dbg', () => { W.Currency.add(n, 'debug'); return { ok: true }; }); break;
        case 'pts': Tx.run('wf27Dbg', () => { s.tourney.points += n; return { ok: true }; }); break;
        case 'orn': Tx.run('wf27Dbg', () => { W.Tree.add(n, 'debug'); return { ok: true }; }); break;
        case 'gift': Tx.run('wf27Dbg', () => { const k = Math.min(n, W.Gifts.remaining()); s.gifts.held += k; s.gifts.caught += k; return { ok: true }; }); break;
        case 'santa': Tx.run('wf27Dbg', () => { s.pity = CFG.secretFish.pityAfterBites; return { ok: true }; }); break;
        case 'reset': Tx.run('wf27Dbg', () => { delete S.events[W.ID]; W.st(); return { ok: true }; }); break;
      }
      W.syncShip(); UI.renderPanel(true); if (Game.sceneName === 'Town') UI.townBar(Game.scene);
    }
  });
  return { action, hideUnowned, preview, left };
})();
window.WF27UI = WF27UI;
/* konsol araçları (geliştirme): WinterFest.debug.enable() / end() / close() / clear() / days(n) */
WinterFest.debug = {
  enable() { SeasonalEvents.debug.force(WinterFest.ID, 'active'); WinterFest.syncShip(); return SeasonalEvents.status(WinterFest.ID); },
  end() { SeasonalEvents.debug.force(WinterFest.ID, 'ended'); return SeasonalEvents.status(WinterFest.ID); },
  close() { SeasonalEvents.debug.force(WinterFest.ID, 'closed'); return SeasonalEvents.status(WinterFest.ID); },
  clear() { SeasonalEvents.debug.force(WinterFest.ID, null); return SeasonalEvents.status(WinterFest.ID); },
  days(n) { SeasonalEvents.debug.shift((n || 1) * 86400000); return SeasonalEvents.dayKey(WinterFest.ID); }
};
