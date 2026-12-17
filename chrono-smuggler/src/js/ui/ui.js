/* DOM UI core: 1920x1080 stage scaled to the viewport, HUD, contextual panels,
 * modal stack, toasts, tutorial coach marks, settings persistence. */
(function (G) {
  'use strict';
  const CS = G.CS, Art = CS.Art, Game = CS.Game, C = CS.Config, U = CS.U;
  const UI = CS.UI = { dirty: true, modals: [], screen: 'boot', local: {} };
  const t = (k, p) => CS.t(k, p);
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  UI.esc = esc;
  const $ = (id) => document.getElementById(id);
  UI.$ = $;

  /* ---------------- settings ---------------- */
  const SKEY = 'chronoSmuggler.settings';
  UI.settings = { lang: null, master: 0.8, music: 0.55, sfx: 0.8, mute: false, reduce: false, shake: true, flash: true, readable: false, cb: false, tut: true, tutSeen: {} };
  UI.loadSettings = function () {
    try { const raw = G.localStorage && localStorage.getItem(SKEY); if (raw) Object.assign(UI.settings, JSON.parse(raw)); } catch (e) { /* ignore */ }
    if (!UI.settings.lang) UI.settings.lang = (navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en';
    UI.applySettings();
  };
  UI.saveSettings = function () { try { localStorage.setItem(SKEY, JSON.stringify(UI.settings)); } catch (e) { /* ignore */ } };
  UI.applySettings = function () {
    const s = UI.settings;
    CS.i18n.setLang(s.lang);
    document.documentElement.lang = s.lang;
    const A = CS.Audio; A.vol.master = s.master; A.vol.music = s.music; A.vol.sfx = s.sfx; A.muted = s.mute; A.applyVolume();
    document.body.classList.toggle('readable', !!s.readable);
    document.body.classList.toggle('reduce', !!s.reduce);
    document.title = t('ui.title');
  };

  /* ---------------- helpers ---------------- */
  UI.icon = (name, cls) => `<img class="ico ${cls || ''}" src="${Art.uiIcon(name)}" alt="">`;
  UI.item = (itemId, size, cls) => `<img class="item ${cls || ''}" src="${Art.Scenes.iconURL(itemId, size || 32)}" alt="">`;
  UI.ptext = (str, color, cls) => `<img class="ptext ${cls || ''}" src="${Art.pixelTextURL(str, color || '#f4e6c0', '#2a1a20')}" alt="${esc(str)}">`;
  UI.itemName = (id) => (id === 'crystal' ? t('ui.crystal') : t(CS.Items.get(id).nameKey));
  UI.rarTag = (r) => `<span class="rar r${r}">${UI.settings.cb ? '<b>' + { C: '●', U: '▲', R: '◆', A: '★', E: '✦' }[r] + '</b> ' : ''}${esc(t('rar.' + r))}</span>`;
  UI.money = (n) => `<span class="money">${UI.icon('coin')}${U.fmt ? U.fmt(n) : n}</span>`;
  UI.cry = (n) => `<span class="money cr">${UI.icon('crystal')}${n}</span>`;
  UI.btn = (act, label, cls, data, dis) => `<button class="btn ${cls || ''}" data-a="${act}" ${data ? Object.keys(data).map((k) => `data-${k}="${esc(data[k])}"`).join(' ') : ''} ${dis ? 'disabled' : ''}>${label}</button>`;
  UI.custName = (id) => t('cust.' + id);
  UI.condPct = (c) => Math.round(c * 100);
  UI.mark = () => { UI.dirty = true; };
  UI.adBtn = (S, cls) => { const n = CS.Monet.adLeft(S); return n > 0 ? UI.btn('watchAd', UI.icon('crystal') + esc(t('ad.watch', { n })), cls || 'ok', null, CS.Ads.busy) : `<span class="note">${esc(t('ad.none'))}</span>`; };
  CS.on('state', () => { UI.dirty = true; });

  /* ---------------- stage scaling ---------------- */
  UI.fit = function () {
    const st = $('stage'); if (!st) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const s = Math.min(vw / 1920, vh / 1080);
    UI.scale = s;
    st.style.transform = `translate(${Math.round((vw - 1920 * s) / 2)}px, ${Math.round((vh - 1080 * s) / 2)}px) scale(${s})`;
    document.body.classList.toggle('portrait', vh > vw * 1.05 && vw < 900);
  };

  /* ---------------- toasts ---------------- */
  UI.toast = function (msg, kind, icon) {
    const box = $('toasts'); if (!box) return;
    const d = document.createElement('div');
    d.className = 'toast ' + (kind || '');
    d.innerHTML = (icon ? UI.icon(icon) : '') + '<span>' + esc(msg) + '</span>';
    box.appendChild(d);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, kind === 'big' ? 5200 : 3200);
  };

  /* ---------------- modal stack ---------------- */
  UI.open = function (name, args) { UI.modals.push({ name, args: args || {} }); UI.dirty = true; CS.Audio.sfx('page'); };
  UI.closeTop = function () { const m = UI.modals.pop(); UI.dirty = true; if (m && m.args.onClose) m.args.onClose(); return m; };
  UI.closeAll = () => { UI.modals = []; UI.dirty = true; };
  UI.top = () => UI.modals[UI.modals.length - 1];
  UI.has = (name) => UI.modals.some((m) => m.name === name);
  UI.confirm = (msg, onYes) => UI.open('confirm', { msg, onYes });
  UI.MODALS = {};

  /* ---------------- tutorial ---------------- */
  UI.tut = function (key) {
    const s = UI.settings;
    if (!key || !s.tut || s.tutSeen[key] || UI.local.tut) return;
    if (UI.modals.length && key !== 'welcome' && key !== 'summary') return; // panel tips wait until modals close
    UI.local.tut = key; UI.dirty = true;
  };
  UI.tutDone = function (skipAll) {
    const s = UI.settings;
    if (UI.local.tut) s.tutSeen[UI.local.tut] = true;
    if (skipAll) s.tut = false;
    UI.local.tut = null; UI.saveSettings(); UI.dirty = true;
  };

  /* ---------------- HUD ---------------- */
  function hud(S) {
    const lvT = Game.repTitle(S.rep);
    const claimable = S.goals.list.some((g) => g.done && !g.claimed) || S.orders.active.some((o) => CS.World.orderPick(S, o));
    const night = S.phase !== 'day' && S.phase !== 'dayClose';
    if (S.phase === 'rift') return `<div class="hud-l"></div><div class="hud-r">${UI.btn('pause', UI.icon('pause'), 'ib', null)}</div>`;
    return `<div class="hud-l">
      <div class="dayb ${night ? 'night' : ''}">${UI.icon(night ? 'moon' : 'sun')}<div><b>${esc(t('ui.day', { n: S.day }))}</b><small>${esc(t('phase.' + S.phase))}</small></div></div>
      <div class="stat" title="${esc(t('ui.coin'))}">${UI.icon('coin')}<b id="hud-coin">${S.coin}</b></div>
      <div class="stat" title="${esc(t('ui.crystal'))}">${UI.icon('crystal')}<b>${S.crystal}</b></div>
      <div class="stat rep" title="${esc(t('ui.rep'))}">${UI.icon('rep')}<b>${S.rep}</b><small>${esc(t('repTitle.' + lvT))}</small></div>
    </div>
    <div class="hud-r">
      ${S.phase === 'rift' ? '' : `
      ${UI.btn('news', UI.icon('news'), 'ib', null)}
      ${UI.btn('ledger', UI.icon('scroll') + (claimable ? '<i class="badge"></i>' : ''), 'ib', null)}
      ${UI.btn('chrono', UI.icon('book'), 'ib', null)}
      ${UI.btn('inv', UI.icon('bag'), 'ib', null)}
      ${UI.btn('store', UI.icon('crystal') + '<i class="plus">+</i>', 'ib store', null)}`}
      ${UI.btn('pause', UI.icon(S.phase === 'rift' ? 'pause' : 'gear'), 'ib', null)}
    </div>`;
  }

  /* ---------------- dialogue helpers ---------------- */
  function speechFor(S, v) {
    const L = UI.local;
    if (v.kind === 'basil') return v.state === 'done' ? CS.tl('basil.bye', v.line) : CS.tl('basil.cameo', v.line);
    if (v.kind === 'special') {
      const k = 'story.' + v.id + '.' + (v.stage + 1);
      if (v.state === 'done') return v.result === 'story' ? CS.t(k + '.done') + ' ' + (CS.tl(k + '.done', 1) || '') : CS.t(k + '.wait');
      const ss = S.stories[v.id];
      const lines = CS.i18n.tables[CS.i18n.lang][k + '.intro'] || CS.i18n.tables.en[k + '.intro'] || [];
      return ss.met && !v.canDeliver ? CS.t(k + '.wait') : lines.join(' ');
    }
    if (v.kind === 'seller') return sellerSpeech(S, v);
    const it = v.uid && Game.inst(S, v.uid) ? CS.Items.get(Game.inst(S, v.uid).itemId) : null;
    const name = it ? t(it.nameKey) : '';
    if (v.state === 'done') {
      if (v.result === 'sold') return CS.tl(L.neg === 'counterOk' ? 'dlg.counterOk' : 'dlg.accept', v.line, { price: v.soldPrice });
      if (v.result === 'angry') return CS.tl('dlg.leave', v.line);
      if (v.result === 'closed') return CS.tl('dlg.closed', v.line);
      return v.result === 'browse' ? CS.tl('dlg.browse', v.line) : CS.tl('dlg.reject', v.line);
    }
    if (v.state === 'browse') return CS.tl('dlg.browse', v.line);
    const p = { item: name, price: v.offer };
    if (L.negFor === v.id + ':' + S.day_.qi && L.neg) {
      if (L.neg === 'raise') return CS.tl(Shop().interestHint(v) === 'final' ? 'dlg.final' : 'dlg.raise', v.line + v.counters, p);
      if (L.neg === 'greedy') return CS.tl('dlg.greedy', v.line + v.counters) + ' ' + CS.tl('dlg.raise', v.line, p);
      if (L.neg === 'altYes') return CS.tl('dlg.altYes', v.line + v.alts.length, p);
      if (L.neg === 'altNo') return CS.tl('dlg.altNo', v.line + v.alts.length);
    }
    if (v.fakeReveal) return CS.tl('dlg.fakeReveal', v.line, p);
    const greet = v.returning ? CS.tl('dlg.returning', v.line) : CS.tl('dlg.' + v.arch + '.greet', v.line);
    return greet + ' ' + CS.tl('dlg.' + v.arch + '.offer', v.line >> 2, p);
  }
  function sellerSpeech(S, v) {
    const L = UI.local;
    const p = { item: t(CS.Items.get(v.itemId).nameKey), price: v.ask };
    if (v.state === 'done') {
      if (v.result === 'bought') return CS.tl('sdlg.deal', v.line);
      if (v.result === 'reported') return CS.tl('sdlg.reported', v.line);
      if (v.result === 'angry') return CS.tl('sdlg.leave', v.line);
      if (v.result === 'closed') return CS.tl('dlg.closed', v.line);
      return CS.tl('sdlg.pass', v.line);
    }
    if (L.negFor === v.id + ':' + S.day_.qi && L.neg) {
      const k = v.line + v.offers + v.insp;
      if (L.neg === 'lower') return CS.tl(v.ask <= v.minAccept ? 'sdlg.firm' : 'sdlg.lower', k, p);
      if (L.neg === 'insult') return CS.tl('sdlg.insult', k, p) + ' ' + CS.tl(v.ask <= v.minAccept ? 'sdlg.firm' : 'sdlg.lower', k, p);
      if (L.neg === 'found') return CS.tl('sdlg.nervous', k) + ' ' + CS.tl('sdlg.lower', k, p);
      if (L.neg === 'clear') return CS.tl('sdlg.inspect', k) + (v.patience <= 2 ? ' ' + CS.tl('sdlg.annoyed', k) : '');
    }
    const greet = v.returning ? CS.tl('dlg.returning', v.line) : CS.tl('sdlg.greet', v.line);
    return greet + ' ' + CS.tl('sdlg.pitch', v.line >> 2, p);
  }
  const Shop = () => CS.Shop;
  UI.speechFor = speechFor;

  function reqText(req) {
    if (!req || req.type === 'none') return t('req.none');
    if (req.type === 'era') return t('req.era', { era: t('era.' + req.era), min: t('rar.' + (req.min || 'C')) });
    if (req.type === 'item') return t('req.item', { item: UI.itemName(req.item) });
    if (req.type === 'rarity') return t('req.rarity', { rar: t('rar.' + req.rarity) });
    if (req.type === 'cond') return t('req.cond', { era: t('era.' + req.era) });
    if (req.type === 'artifact') return req.era ? t('req.artifactEra', { era: t('era.' + req.era) }) : t('req.artifact');
    return t('req.egg');
  }
  UI.reqText = reqText;
  function rewardText(r) {
    const parts = [];
    if (r.coin) parts.push(t('ui.coins', { n: Math.round(r.coin * C.storyCoinMul) }) + ' +');
    if (r.crystal) parts.push(t('ui.crystals', { n: Math.ceil(r.crystal / 2) }));
    return parts.join(' ').replace(/\+$/, '').trim() || '—';
  }

  function itemCard(S, inst) {
    const it = CS.Items.get(inst.itemId), vw = Game.view(inst);
    const mk = CS.World.marketMult(S, it.era), fair = Math.round(vw.val * mk);
    const md = Math.round((mk - 1) * 100);
    const tags = (vw.fake ? `<span class="tag bad">${esc(t('sell.replica'))}</span>` : '') + (inst.hot ? `<span class="tag warn">${esc(t('sell.hotTag'))}</span>` : '')
      + (inst.paid !== undefined ? `<span class="tag">${esc(t('inv.paid', { p: inst.paid }))}</span>` : '');
    return `<div class="icard">
      <div class="icard-img r${it.rarity}">${UI.item(it.id, 64, 'big')}</div>
      <div class="icard-t"><b>${esc(t(it.nameKey))}</b>
      <div>${UI.rarTag(it.rarity)} <span class="era">${esc(t('era.' + it.era))}</span> ${tags}</div>
      <div class="kv"><span>${esc(t('day.cond'))}</span><b>${UI.condPct(vw.cond)}%</b><i class="cbar"><i style="width:${UI.condPct(vw.cond)}%"></i></i></div>
      <div class="kv"><span>${esc(t('day.catalog'))}</span><b>${UI.money(vw.val)}</b></div>
      <div class="kv"><span>${esc(t('day.market'))}</span><b>${UI.money(fair)} <em class="${md > 0 ? 'up' : md < 0 ? 'down' : ''}">${md > 0 ? '+' : ''}${md}%</em></b></div>
      </div></div>`;
  }
  UI.itemCard = itemCard;
  function sellerCard(S, v, sv) {
    const it = CS.Items.get(v.itemId);
    const md = Math.round((sv.mkt - 1) * 100);
    const badge = (ok, txt, cls) => `<em class="vb ${cls || (ok ? 'ok' : '')}">${esc(txt)}</em>`;
    const auth = sv.fakeKnown ? (sv.isFake ? badge(false, t('sell.replica'), 'bad') : badge(true, t('sell.genuine'))) : badge(false, t('sell.unknown'), 'q');
    const prov = sv.hotKnown ? (sv.isHot ? badge(false, t('sell.hotTag'), 'warn') : badge(true, t('sell.clean'))) : badge(false, t('sell.unknown'), 'q');
    return `<div class="icard seller">
      <div class="icard-img r${it.rarity}">${UI.item(it.id, 64, 'big')}</div>
      <div class="icard-t"><b>${esc(t(it.nameKey))}</b>
      <div>${UI.rarTag(it.rarity)} <span class="era">${esc(t('era.' + it.era))}</span></div>
      <div class="kv"><span>${esc(t('day.cond'))}</span><b>${UI.condPct(sv.cond)}% ${badge(sv.condKnown, sv.condKnown ? t('sell.verified') : t('sell.claimed'), sv.condKnown ? 'ok' : 'q')}</b><i class="cbar"><i style="width:${UI.condPct(sv.cond)}%"></i></i></div>
      <div class="kv"><span>${esc(t('sell.authenticity'))}</span><b>${auth}</b></div>
      <div class="kv"><span>${esc(t('sell.provenance'))}</span><b>${prov}</b></div>
      <div class="kv"><span>${esc(t('sell.est'))}</span><b>${UI.money(sv.fair)}${md ? ` <em class="${md > 0 ? 'up' : 'down'}">${md > 0 ? '+' : ''}${md}%</em>` : ''}</b></div>
      </div></div>`;
  }

  /* ---------------- day panel ---------------- */
  function dayPanel(S) {
    const D = S.day_, v = D.visit, L = UI.local;
    if (!v) {
      const left = D.queue.length - D.qi;
      if (left > 0) UI.tut(S.stats.served === 0 ? 'next_cust' : null); else UI.tut('close');
      return `<div class="bar">
        <div class="queue">${UI.icon('door')}<span>${esc(left > 0 ? t('day.waiting', { n: left }) : t('day.noneLeft'))}</span>
          ${D.queue.slice(D.qi).map((q) => `<i class="qdot ${q.kind} ${q.role || ''}"></i>`).join('')}</div>
        <div class="grow"></div>
        ${UI.btn('services', UI.icon('wrench') + esc(t('svc.title')), 'sec')}
        ${UI.btn('inv', UI.icon('bag') + esc(t('inv.title')), 'sec')}
        ${left > 0 ? UI.btn('closeShop', esc(t('day.closeEarly')), 'warn') + UI.btn('arrive', UI.icon('door') + esc(t('day.next')), 'pri big') : UI.btn('closeShop', UI.icon('moon') + esc(t('day.close')), 'pri big')}
      </div>`;
    }
    const nameCls = v.kind === 'special' ? 'special' : v.kind === 'basil' ? 'rival' : v.kind === 'seller' ? 'seller' : '';
    const arch = v.kind === 'normal' || v.kind === 'seller' ? t('arch.' + v.arch) + ' · ' + t(v.kind === 'seller' ? 'day.sellerTag' : 'day.buyerTag') : v.kind === 'special' ? t('arch.special') : t('arch.rival');
    const speech = speechFor(S, v);
    const head = `<div class="speaker ${nameCls}"><b>${esc(UI.custName(v.id))}</b><small>${esc(arch)}${v.returning ? ' · ' + esc(t('day.returning')) : ''}${v.kind === 'special' ? ' · ' + esc(t('day.story.stage', { n: Math.min(3, v.stage + 1) })) : ''}</small></div>`;
    let mid = '', right = '';
    if (v.kind === 'normal' && v.state === 'offer') {
      UI.tut('offer');
      const inst = Game.inst(S, v.uid);
      mid = itemCard(S, inst);
      const key = v.id + ':' + D.qi + ':' + v.uid;
      if (L.cpKey !== key) { L.cpKey = key; L.cp = Math.max(v.offer + 1, CS.Shop.fairPrice(S, inst)); }
      const hint = CS.Shop.interestHint(v);
      right = `<div class="neg">
        <div class="offer">${esc(t('day.offer'))}<b>${UI.money(v.offer)}</b></div>
        <div class="pat">${esc(t('day.patience'))} ${Array.from({ length: v.patienceMax }, (_, i) => `<i class="pip ${i < v.patience ? 'on' : ''}"></i>`).join('')}</div>
        <div class="hint h-${hint}">${esc(t('day.hint.' + hint))}</div>
        <div class="cp"><span>${esc(t('day.yourPrice'))}</span>
          ${UI.btn('cp', '−5', 'mini', { d: -5 })}${UI.btn('cp', '−1', 'mini', { d: -1 })}
          <input id="cpIn" type="number" min="1" max="99999" value="${L.cp}" inputmode="numeric">
          ${UI.btn('cp', '+1', 'mini', { d: 1 })}${UI.btn('cp', '+5', 'mini', { d: 5 })}
          ${UI.btn('cpq', '+10%', 'mini q', { m: 1.1 })}${UI.btn('cpq', '+25%', 'mini q', { m: 1.25 })}${UI.btn('cpq', '+50%', 'mini q', { m: 1.5 })}
        </div>
        <div class="acts">
          ${UI.btn('accept', UI.icon('check') + esc(t('day.accept')), 'ok')}
          ${UI.btn('counter', UI.icon('coin') + esc(t('day.counter')), 'pri')}
          ${UI.btn('suggest', UI.icon('arrow') + esc(t('day.suggest')), 'sec', null, CS.Shop.altCandidates(S).length === 0)}
          ${UI.btn('reject', UI.icon('cross') + esc(t('day.reject')), 'bad')}
        </div></div>`;
    } else if (v.kind === 'seller' && v.state === 'offer') {
      UI.tut('seller');
      const sv = CS.Shop.sellerView(S, v);
      mid = sellerCard(S, v, sv);
      const key = 's:' + v.id + ':' + D.qi + ':' + v.offers + ':' + v.insp;
      if (L.cpKey !== key) { L.cpKey = key; L.cp = Math.max(1, Math.min(v.ask - 1, Math.round(v.ask * 0.6))); }
      const hint = v.ask <= v.minAccept ? 'firm' : v.offers || v.insp ? 'room' : 'start';
      const layer = sv.nextLayer, can = CS.Shop.canInspect(S, v);
      const insLbl = !layer ? t('sell.inspectDone') : v.insp >= sv.layers ? t('sell.inspectLocked', { n: v.insp + 1 }) : v.patience < C.sell.inspectMinPatience ? t('sell.noPatience') : null;
      const pct = (m) => UI.btn('cpa', Math.round(m * 100) + '%', 'mini q', { m });
      right = `<div class="neg">
        <div class="offer">${esc(t('sell.ask'))}<b>${UI.money(v.ask)}</b><small class="wallet">${esc(t('sell.wallet', { c: S.coin }))}</small></div>
        <div class="pat">${esc(t('day.patience'))} ${Array.from({ length: v.patienceMax }, (_, i) => `<i class="pip ${i < v.patience ? 'on' : ''}"></i>`).join('')}</div>
        <div class="hint h-${hint === 'firm' ? 'final' : hint === 'room' ? 'open' : 'keen'}">${esc(t('sell.hint.' + hint))}</div>
        <div class="cp"><span>${esc(t('sell.yourOffer'))}</span>
          ${UI.btn('cp', '−5', 'mini', { d: -5 })}${UI.btn('cp', '−1', 'mini', { d: -1 })}
          <input id="cpIn" type="number" min="1" max="99999" value="${L.cp}" inputmode="numeric">
          ${UI.btn('cp', '+1', 'mini', { d: 1 })}${UI.btn('cp', '+5', 'mini', { d: 5 })}
          ${pct(0.5)}${pct(0.7)}${pct(0.9)}
        </div>
        <div class="acts">
          ${UI.btn('sAccept', UI.icon('check') + esc(t('sell.accept', { p: v.ask })), 'ok', null, S.coin < v.ask)}
          ${UI.btn('sOffer', UI.icon('coin') + esc(t('sell.offer')), 'pri')}
          ${!layer ? '' : UI.btn('inspect', UI.icon('search') + (insLbl ? esc(insLbl) : `<span class="two">${esc(t('sell.inspect.' + layer))}<small>${esc(t('sell.inspectCost'))}</small></span>`), 'sec', null, !can)}
          ${sv.isHot ? UI.btn('report', UI.icon('scroll') + esc(t('sell.report')), 'warn') : ''}
          ${UI.btn('reject', UI.icon('cross') + esc(t('sell.pass')), 'bad')}
        </div>
        ${sv.isHot ? `<p class="note warn">${esc(t('sell.hotWarn'))}</p>` : ''}</div>`;
    } else if (v.kind === 'normal' && v.state === 'browse') {
      right = `<div class="neg end">${UI.btn('reject', esc(t('day.done')), 'pri big')}</div>`;
    } else if (v.kind === 'special' && v.state === 'talk') {
      const st = CS.Stories.find((x) => x.id === v.id), stage = st.stages[v.stage];
      const match = CS.World.storyMatch(S, stage.req);
      const give = match && match[0];
      mid = `<div class="story"><div class="req">${UI.icon('target')}<span>${esc(t('day.story.need', { req: reqText(stage.req) }))}</span></div>
        <div class="req">${UI.icon('trophy')}<span>${esc(t('day.story.reward', { r: rewardText(stage.reward) }))}</span></div>
        ${give ? `<div class="give">${UI.item(give.itemId, 32)}<span>${esc(UI.itemName(give.itemId))} · ${UI.condPct(give.cond)}%</span></div>` : ''}</div>`;
      right = `<div class="neg end">${v.canDeliver ? UI.btn('storyGive', UI.icon('check') + esc(give ? t('day.story.deliver', { item: UI.itemName(give.itemId) }) : t('day.accept')), 'ok big') : ''}
        ${UI.btn('storyLater', esc(t('day.story.later')), v.canDeliver ? 'sec' : 'pri big')}</div>`;
    } else if (v.kind === 'basil' && v.state === 'talk') {
      right = `<div class="neg end">${UI.btn('basilDone', esc(t('day.basil.ok')), 'pri big')}</div>`;
    } else {
      // visit resolved
      let res = '';
      if (v.result === 'sold') res = `<div class="result ok">${UI.icon('coin')}${esc(t('day.sold', { p: v.soldPrice }))}${v.profit !== undefined ? ` <small class="${v.profit >= 0 ? 'up' : 'down'}">${esc(t(v.profit >= 0 ? 'day.profit' : 'day.loss', { p: Math.abs(v.profit) }))}</small>` : ''}</div>`;
      else if (v.result === 'bought') res = `<div class="result ok">${UI.item(v.itemId, 32)}${esc(t('sell.bought', { p: v.boughtPrice }))}</div>`;
      else if (v.result === 'passed') res = `<div class="result">${esc(t('sell.passed'))}</div>`;
      else if (v.result === 'reported') res = `<div class="result ok">${esc(t('sell.reported'))}</div>`;
      else if (v.kind === 'seller' && v.result === 'angry') res = `<div class="result bad">${esc(t('sell.left'))}</div>`;
      else if (v.result === 'angry') res = `<div class="result bad">${esc(t('day.leftAngry'))}</div>`;
      else if (v.result === 'story') res = `<div class="result ok">${UI.icon('trophy')}${esc(t('day.story.done'))} +${v.reward.coin}${v.reward.crystal ? ' · +' + v.reward.crystal + ' ' + esc(t('ui.crystal')) : ''}</div>`;
      else if (v.kind === 'normal') res = `<div class="result">${esc(t('day.left'))}</div>`;
      mid = res;
      right = `<div class="neg end">${UI.btn('dismiss', esc(t('day.done')) + UI.icon('arrow'), 'pri big')}</div>`;
    }
    return `<div class="dlg ${v.kind === 'seller' && v.state === 'offer' ? 'sell' : ''}">
      <div class="say">${head}<p class="bubble" data-k="${esc(speech.length)}">${esc(speech)}</p></div>
      <div class="mid">${mid}</div>
      <div class="right">${right}</div>
    </div>`;
  }

  /* ---------------- night prep ---------------- */
  function nightPanel(S) {
    UI.tut('night');
    const L = UI.local;
    const tab = L.ntab || 'rift';
    const tabs = ['rift', 'up', 'research'].map((k) => `<button class="tab ${tab === k ? 'on' : ''}" data-a="ntab" data-t="${k}">${esc(t('night.tab.' + k))}</button>`).join('');
    let body = '';
    if (S.day_.riftDone) {
      body = `<div class="center-msg"><p>${esc(t('night.done'))}</p>${UI.btn('nextDay', UI.icon('sun') + esc(t('night.startDay')), 'pri big')}</div>`;
    } else if (tab === 'rift') body = riftTab(S);
    else if (tab === 'up') body = upTab(S);
    else body = researchTab(S);
    return `<div class="nightp"><div class="ntitle">${UI.ptext(t('night.title'), '#cfe6ff')}</div><div class="tabs">${tabs}</div><div class="nbody">${body}</div></div>`;
  }
  function riftTab(S) {
    const L = UI.local;
    if (!L.era || !S.research[L.era]) L.era = CS.ERAS.filter((e) => S.research[e]).slice(-1)[0];
    const types = ['stable', 'standard', 'unstable'];
    if (!L.rtype || !Game.riftTypeUnlocked(S, L.rtype)) L.rtype = types.filter((x) => Game.riftTypeUnlocked(S, x)).slice(-1)[0] || 'stable';
    const eras = CS.ERAS.map((e) => {
      const open = !!S.research[e];
      return `<button class="era-card ${L.era === e ? 'on' : ''} ${open ? '' : 'locked'}" data-a="pickEra" data-e="${e}" ${open ? '' : 'disabled'}>
        <i class="swatch" style="background:${Art.Scenes.ERA_TINT[e]}"></i><b>${esc(t('era.' + e))}</b>
        <small>${open ? esc(t('night.discovered', { n: Game.eraDiscovered(S, e) })) : UI.icon('lock') + esc(t('night.eraLocked'))}</small></button>`;
    }).join('');
    const greenTxt = (g) => (g > 0 ? '+' : '') + g;
    const tps = types.map((ty) => {
      const un = Game.riftTypeUnlocked(S, ty), cfg = C.rifts[ty];
      const lockTxt = ty === 'standard' ? t('night.lockedType.standard') : t('night.lockedType.unstable', { n: S.stats.rifts });
      return `<button class="type-card t-${ty} ${L.rtype === ty ? 'on' : ''} ${un ? '' : 'locked'}" data-a="pickType" data-t="${ty}" ${un ? '' : 'disabled'}>
        <b>${esc(t('type.' + ty))}</b>
        <small>${esc(un ? t('type.' + ty + '.d') : lockTxt)}</small>
        <div class="tstats"><span>${esc(t('night.targets', { a: cfg.count[0], b: cfg.count[1] }))}</span><span>${esc(t('night.green', { g: greenTxt(cfg.greenAdd + Game.clawCfg(S).green) }))}</span>
        <span>${esc(t('night.artChance', { p: Math.round(cfg.art * 100) }))}</span><span>${esc(t('night.paradox', { p: Math.round(cfg.paradox * 100) }))}</span></div></button>`;
    }).join('');
    const plan = CS.Rift.plan(S, L.era, L.rtype);
    const mods = plan.mods.length ? plan.mods.map((id) => { const m = CS.Mods.find((x) => x.id === id); return `<div class="mod k-${m.kind}"><b>${esc(t('mod.' + id))}</b><em>${esc(t('mod.kind.' + m.kind))}</em><small>${esc(t('mod.' + id + '.d'))}</small></div>`; }).join('') : `<div class="mod calm">${esc(t('night.noMods'))}</div>`;
    const can = S.crystal >= C.pullCost;
    return `<h4>${esc(t('night.chooseEra'))}</h4><div class="eras">${eras}</div>
      <p class="erafx">${esc(t('era.' + L.era + '.fx'))}</p>
      <h4>${esc(t('night.chooseType'))}</h4><div class="types">${tps}</div>
      <h4>${esc(t('night.forecastV2', { m: (plan.gauge * plan.fx.sweepMul).toFixed(2) }))}</h4><div class="mods">${mods}</div>
      <p class="note">${UI.icon('crystal')}${esc(t('night.pullInfo', { n: S.crystal }))}</p>
      <div class="go">${UI.btn('skipNight', esc(t('night.skip')), 'sec')}
        ${!can ? UI.adBtn(S) : ''}
        ${UI.btn('openRift', UI.icon('claw') + esc(t('night.open')), 'pri big', null, !can)}</div>
      ${!can ? `<p class="note bad">${esc(t('night.noCrystal', { c: C.crystals.cap }))}</p>` : ''}`;
  }
  function upTab(S) {
    const card = (kind) => {
      const lv = kind === 'shop' ? S.shopLv : S.clawLv;
      const tbl = kind === 'shop' ? C.shopLevels : C.clawLevels;
      const fx = (L) => kind === 'shop' ? t(L.restore.n ? 'up.shop.fx' : 'up.shop.fx0', { a: L.cust[0], b: L.cust[1], t: L.tol, r: Math.round(L.restore.cap * 100), n: L.restore.n, o: L.orders, i: L.inspect })
        : t('up.claw.fx', { g: L.green, s: L.slip.toFixed(2), e: Math.round(L.extra * 100) });
      const cur = tbl[lv - 1], nx = tbl[lv];
      return `<div class="up-card"><div class="up-h">${UI.icon(kind === 'shop' ? 'shop' : 'claw')}<b>${esc(t('up.' + kind))}</b><span>${esc(t('ui.lv', { n: lv }))} · ${esc(t((kind === 'shop' ? 'shopLv.' : 'clawLv.') + lv))}</span></div>
        <div class="lvbar">${tbl.map((x, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>
        <p><em>${esc(t('up.now'))}</em> ${esc(fx(cur))}</p>
        ${nx ? `<p><em>${esc(t('up.next'))}</em> <b>${esc(t((kind === 'shop' ? 'shopLv.' : 'clawLv.') + (lv + 1)))}</b> — ${esc(fx(nx))}</p>
        ${UI.btn(kind === 'shop' ? 'upShop' : 'upClaw', esc(t('up.buy', { c: nx.cost })) + ' ' + UI.icon('coin'), 'pri', null, S.coin < nx.cost)}` : `<p class="maxed">${esc(t('ui.max'))}</p>`}</div>`;
    };
    return `<div class="ups">${card('shop')}${card('claw')}</div>`;
  }
  function researchTab(S) {
    const rows = CS.ERAS.map((e) => {
      const r = CS.Shop.researchStatus(S, e), ec = Game.eraCfg(e);
      if (r.done) return `<div class="res done"><i class="swatch" style="background:${Art.Scenes.ERA_TINT[e]}"></i><b>${esc(t('era.' + e))}</b><span class="ok">${UI.icon('check')}${esc(t('res.done'))}</span></div>`;
      const chk = (ok, txt) => `<li class="${ok ? 'ok' : ''}">${UI.icon(ok ? 'check' : 'lock')}${esc(txt)}</li>`;
      return `<div class="res"><i class="swatch" style="background:${Art.Scenes.ERA_TINT[e]}"></i><b>${esc(t('era.' + e))}</b>
        <ul>${chk(r.prevOk, t('res.prev'))}${chk(r.shopOk, t('res.shop', { n: ec.shop }))}${chk(r.clawOk, t('res.claw', { n: ec.claw }))}
        ${chk(r.discOk, t('res.disc', { n: r.disc, m: r.discNeed, era: r.prev ? t('era.' + r.prev) : '' }))}${chk(r.coinOk, t('res.coin', { c: r.cost }))}</ul>
        ${UI.btn('research', esc(t('res.btn', { c: r.cost })), 'pri', { e }, !r.ready)}</div>`;
    }).join('');
    return `<h4>${esc(t('res.title'))}</h4><div class="resl">${rows}</div>`;
  }

  /* ---------------- rift HUD ---------------- */
  function riftPanel(S) {
    const R = S.rift;
    UI.tut('rift');
    const left = CS.Rift.activeTargets(R).length;
    const out = !R.pending && (left === 0 || !CS.Rift.canPull(S));
    return `<div class="rift-top"><div class="rift-era"><i class="swatch" style="background:${Art.Scenes.ERA_TINT[R.era]}"></i><b>${esc(t('era.' + R.era))}</b><small>${esc(t('type.' + R.type))}${R.plan.mods.length ? ' · ' + R.plan.mods.map((m) => esc(t('mod.' + m))).join(', ') : ''}</small></div>
      <div class="rift-cr ${S.crystal ? '' : 'empty'}">${UI.icon('crystal')}<b id="rt-cr">${S.crystal}</b></div>
      <div class="rift-loot">${UI.icon('bag')}<b id="rt-loot">${R.loot.length}</b><span>${UI.icon('coin')}<b id="rt-val">${U.sum(R.loot, (l) => l.val)}</b></span>${R.crystals ? `<span>${UI.icon('crystal')}<b>+${R.crystals}</b></span>` : ''}</div>
      ${UI.btn('leaveRift', esc(t('rift.leave')), 'warn mini')}</div>
      <div class="rift-hint" id="rt-hint"></div>
      ${out ? `<div class="rift-out"><b>${esc(left === 0 ? t('rift.allDone') : t('rift.out'))}</b>${left === 0 ? '' : `<p>${esc(t('rift.outBody'))}</p>`}
        <div class="row">${left === 0 ? '' : UI.adBtn(S)}${UI.btn('endRift', esc(t('rift.abort')), 'pri')}</div></div>` : ''}
      <button class="cancel-aim" id="cancelBtn" data-a="cancelAim">${esc(t('rift.cancel'))}</button>
      <button class="grab" id="grabBtn" data-a="grab">${esc(t('rift.grab'))}<small>${esc(t('ui.space'))}</small></button>`;
  }

  /* ---------------- render ---------------- */
  UI.render = function () {
    UI.dirty = false;
    const S = Game.S;
    const hudEl = $('hud'), pan = $('panel');
    if (UI.screen === 'menu' || !S) {
      hudEl.innerHTML = ''; pan.className = 'panel menu';
      pan.innerHTML = UI.MODALS.menu();
    } else {
      // phase-driven modals (pushed first so their coach tips win over panel tips)
      if (S.phase === 'day' && !S.day_.newsSeen && !UI.has('news')) { UI.modals.push({ name: 'news', args: { auto: true } }); UI.tut('welcome'); }
      if (S.phase === 'dayClose' && !UI.has('dayClose')) UI.modals.push({ name: 'dayClose', args: {} });
      if (S.phase === 'riftSummary' && !UI.has('summary')) { UI.modals.push({ name: 'summary', args: {} }); UI.tut('summary'); }
      hudEl.innerHTML = hud(S);
      pan.className = 'panel p-' + S.phase;
      pan.innerHTML = S.phase === 'day' ? dayPanel(S) : S.phase === 'night' ? nightPanel(S) : S.phase === 'rift' ? riftPanel(S) : '';
    }
    const m = $('modal');
    if (UI.modals.length) {
      m.className = 'modal-root on';
      m.innerHTML = UI.modals.map((md, i) => `<div class="mwrap ${i === UI.modals.length - 1 ? 'top' : 'under'}"><div class="modal m-${md.name}">${(UI.MODALS[md.name] || (() => ''))(md.args, S)}</div></div>`).join('');
    } else { m.className = 'modal-root'; m.innerHTML = ''; }
    const tutEl = $('tut');
    if (UI.local.tut && UI.settings.tut) {
      tutEl.className = 'tut on t-' + UI.local.tut;
      tutEl.innerHTML = `<div class="coach">${UI.icon('rep')}<p>${esc(t('tut.' + UI.local.tut))}</p><div>${UI.btn('tutSkip', esc(t('tut.skip')), 'mini sec')}${UI.btn('tutOk', esc(t('tut.next')), 'mini pri')}</div></div>`;
    } else { tutEl.className = 'tut'; tutEl.innerHTML = ''; }
    const cpIn = $('cpIn'); if (cpIn) cpIn.addEventListener('input', () => { UI.local.cp = Math.max(1, Math.round(+cpIn.value || 1)); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
