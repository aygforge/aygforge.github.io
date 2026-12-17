/* Modal screens and UI actions. */
(function (G) {
  'use strict';
  const CS = G.CS, Art = CS.Art, Game = CS.Game, C = CS.Config, U = CS.U, UI = CS.UI;
  const t = (k, p) => CS.t(k, p), esc = UI.esc, M = UI.MODALS;
  const close = () => UI.btn('closeModal', UI.icon('cross'), 'ib xclose');

  /* ---------------- main menu ---------------- */
  M.menu = function () {
    const has = Game.hasSave();
    return `<div class="menu-box">
      <div class="logo">${UI.ptext(t('ui.title'), '#ffd76a', 'logo-t')}<div class="studio">${esc(t('ui.studio'))}</div><p>${esc(t('ui.tagline'))}</p></div>
      <div class="menu-btns">
        ${has ? UI.btn('continue', UI.icon('arrow') + esc(t('ui.continue')), 'pri big') : ''}
        ${UI.btn('newGame', UI.icon('star') + esc(t('ui.newGame')), has ? 'sec big' : 'pri big')}
        ${UI.btn('settings', UI.icon('gear') + esc(t('ui.settings')), 'sec')}
        ${UI.btn('credits', UI.icon('book') + esc(t('ui.credits')), 'sec')}
        ${UI.btn('lang', UI.icon('globe') + (UI.settings.lang === 'tr' ? 'English' : 'Türkçe'), 'sec')}
      </div>
      <div class="ver">${esc(t('ui.version', { v: CS.VERSION }))}</div></div>`;
  };
  M.credits = () => `${close()}<h2>${UI.ptext(t('ui.credits'))}</h2><p class="pre">${esc(t('ui.credits.body'))}</p>${UI.btn('closeModal', esc(t('ui.close')), 'pri')}`;
  M.confirm = (a) => `<p class="cmsg">${esc(a.msg)}</p><div class="row">${UI.btn('closeModal', esc(t('ui.no')), 'sec')}${UI.btn('confirmYes', esc(t('ui.yes')), 'pri')}</div>`;
  M.pause = function (a, S) {
    const rift = S && S.phase === 'rift';
    return `<h2>${UI.ptext(t('ui.pause'))}</h2><div class="col">
      ${UI.btn('closeModal', UI.icon('arrow') + esc(t('ui.resume')), 'pri big')}
      ${UI.btn('settings', UI.icon('gear') + esc(t('ui.settings')), 'sec')}
      ${rift ? UI.btn('abortRift', esc(t('rift.abort')), 'warn') : ''}
      ${UI.btn('toMenu', esc(t('ui.mainMenu')), 'sec')}</div>`;
  };

  /* ---------------- newspaper ---------------- */
  function basilQuote(S, n) {
    const rv = n.rival || {}, line = rv.line || 0;
    if (n.contest) return CS.tl(n.contest.win ? (S.rival.streak <= -3 ? 'basil.streak' : 'basil.lose') : 'basil.win', line);
    if (S.flags.endgame && line % 5 === 0) return CS.tl('basil.endgame', line);
    if (rv.leveled) return CS.tl('basil.level', Math.max(0, (rv.lv || 2) - 2));
    if (rv.changed) return CS.tl('basil.strat.' + rv.strategy, line);
    if (rv.strategy === 'friendly_truce') return CS.tl('basil.truce', line);
    return CS.tl('basil.taunt', line);
  }
  function effects(r) {
    return (r.changes || []).map((c) => `<span class="eff ${c.amt >= 0 ? 'up' : 'down'}">${esc(t('news.effect', { era: c.era === '*' ? t('news.effectAll') : t('era.' + c.era), d: (c.amt > 0 ? '+' : '') + Math.round(c.amt * 100), n: c.days }))}</span>`).join(' ');
  }
  M.news = function (a, S) {
    const n = a.edition || S.news.today;
    if (!n) return close();
    const items = n.items || [];
    const head = items[0];
    const rv = n.rival || {};
    const rest = items.slice(1);
    const contest = n.contest ? `<div class="col-box"><h5>${esc(t('news.contest', { w: n.contest.week }))}</h5><p>${esc(n.contest.win ? (n.contest.reward ? t('news.contestWin', { p: n.contest.total, r: n.contest.rival, c: n.contest.reward.coin, k: n.contest.reward.crystal }) : t('news.contestWinNoReward', { p: n.contest.total, r: n.contest.rival })) : t('news.contestLose', { p: n.contest.total, r: n.contest.rival }))}</p></div>` : '';
    return `${a.auto ? '' : close()}<div class="paper">
      <div class="mast">${UI.ptext(t('news.title'), '#2a2018', 'mast-t')}<div class="ed"><span>${esc(t('news.edition', { n: n.day }))}</span><span>${UI.icon('clock')}</span></div></div>
      <div class="pcols">
        <div class="pmain">
          ${head ? `<h3>${esc(t('ev.' + head.id))}</h3><p>${esc(t('ev.' + head.id + '.b'))}</p><div>${effects(head)}</div>` : `<h3>${esc(CS.tl('news.filler', n.filler || 0))}</h3><p>${esc(CS.tl('news.quiet', n.day))}</p>`}
          ${rest.map((r) => `<h4>${esc(t('ev.' + r.id))}</h4><p>${esc(t('ev.' + r.id + '.b'))}</p><div>${effects(r)}</div>`).join('')}
          ${n.forecastBroken ? `<p class="flag">${esc(t('news.forecastBroken'))}</p>` : ''}
          ${head ? `<h5>${esc(t('news.misc'))}</h5><p class="filler">${esc(CS.tl('news.filler', n.filler || 0))}</p>` : ''}
        </div>
        <div class="pside">
          <div class="col-box"><h5>${esc(t('news.market'))}</h5><table class="mkt">${(n.market || []).map(([e, d]) => `<tr><td>${esc(t('era.' + e))}</td><td class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '▲ +' : d < 0 ? '▼ ' : '· '}${d}%</td></tr>`).join('')}</table></div>
          <div class="col-box rival"><h5>${esc(t('news.rival'))}</h5><p class="quote">“${esc(basilQuote(S, n))}”</p><small>${esc(t('news.rivalBy'))}</small>
            <small>${esc(t('news.strategy', { s: t('rival.strat.' + (rv.strategy || S.rival.strategy)) }))}${rv.leveled ? ' · ' + esc(t('news.leveled', { n: rv.lv })) : ''}</small></div>
          ${contest}
          ${n.forecast ? `<div class="col-box"><h5>${esc(t('news.forecast'))}</h5><p>${esc(n.forecast === 'calm' ? t('news.forecastCalm') : t('news.forecastEv', { h: t('ev.' + n.forecast) }))}</p></div>` : ''}
          ${n.hint ? `<div class="col-box"><h5>${esc(t('news.hint'))}</h5><p>${esc(t('news.hintBody', { n: UI.custName(n.hint) }))}</p></div>` : ''}
        </div></div></div>
      <div class="row">${a.auto ? UI.btn('newsRead', UI.icon('shop') + esc(t('news.read')), 'pri big') : UI.btn('closeModal', esc(t('ui.close')), 'pri')}</div>`;
  };

  /* ---------------- day close / night summary ---------------- */
  M.dayClose = function (a, S) {
    const d = S.daySummary || {};
    return `<h2>${UI.ptext(t('close.title'), '#ffd76a')}</h2>
      <div class="sumgrid"><div><span>${esc(t('close.revenue'))}</span><b>${UI.money(d.revenue || 0)}</b></div><div><span>${esc(t('close.sales'))}</span><b>${d.sales || 0}</b></div>
      <div><span>${esc(t('close.bought'))}</span><b>${d.bought || 0}</b></div><div><span>${esc(t('close.spent'))}</span><b>${UI.money(d.spent || 0)}</b></div>
      <div><span>${esc(t('close.net'))}</span><b class="${(d.revenue || 0) - (d.spent || 0) >= 0 ? 'up' : 'down'}">${UI.money((d.revenue || 0) - (d.spent || 0))}</b></div>
      <div><span>${esc(t('close.served'))}</span><b>${d.served || 0}</b></div><div><span>${esc(t('close.rep'))}</span><b>${(d.rep >= 0 ? '+' : '') + (d.rep || 0)}</b></div></div>
      <div class="row">${UI.btn('toNight', UI.icon('moon') + esc(t('close.toNight')), 'pri big')}</div>`;
  };
  M.summary = function (a, S) {
    const s = S.summary; if (!s) return '';
    const loot = s.loot.map((l) => { const it = CS.Items.get(l.itemId); return `<div class="loot z-${l.zone}">${UI.item(l.itemId, 64)}<b>${esc(t(it.nameKey))}</b><small>${UI.rarTag(it.rarity)}</small><small>${UI.condPct(l.cond)}% · ${UI.money(l.val)}</small>${l.isNew ? `<em class="new">${esc(t('rift.new'))}</em>` : ''}</div>`; }).join('');
    return `<h2>${UI.ptext(t('sum.title'), '#cfe6ff')}</h2><p class="sub">${esc(t('era.' + s.era))} · ${esc(t('type.' + s.type))}</p>
      <div class="lootl">${loot || `<p>${esc(t('sum.nothing'))}</p>`}</div>
      <div class="sumgrid"><div><span>${esc(t('sum.value'))}</span><b>${UI.money(s.value)}</b></div><div><span>${esc(t('sum.bonus'))}</span><b>${UI.money(s.bonus)}</b></div>
      <div><span>${esc(t('sum.pulls'))}</span><b>${esc(t('sum.pullsV', { n: s.pulls || 0, c: s.spent || 0 }))}</b></div><div><span>${esc(t('sum.crystals'))}</span><b>${UI.cry(s.crystals)}</b></div>
      <div><span>${esc(t('sum.new', { n: s.newDisc.length }))}</span><b>${esc(t('sum.stats', { g: s.greens, y: s.yellows, r: s.reds }))}</b></div>${s.bonusLoot ? `<div><span>${esc(t('sum.extra', { n: s.bonusLoot }))}</span><b>+${s.bonusLoot}</b></div>` : ''}</div>
      ${s.perfect ? `<p class="flag ok">${esc(t('sum.perfect'))}</p>` : ''}
      ${s.firstEvents && s.firstEvents.length ? `<p class="flag">${esc(t('sum.artifactEvent'))}</p>` : ''}
      ${s.paradox ? `<p class="flag">${esc(t('sum.paradox'))}</p>` : ''}
      <div class="row">${UI.btn('nextDay', UI.icon('sun') + esc(t('sum.next', { n: S.day + 1 })), 'pri big')}</div>`;
  };

  /* ---------------- inventory & services ---------------- */
  function sortInv(S) {
    const k = UI.local.isort || 'val';
    const l = S.inv.slice();
    if (k === 'val') l.sort((a, b) => b.val - a.val);
    if (k === 'era') l.sort((a, b) => (CS.Items.get(a.itemId).era + a.itemId < CS.Items.get(b.itemId).era + b.itemId ? -1 : 1));
    if (k === 'new') l.sort((a, b) => b.day - a.day || (a.uid < b.uid ? 1 : -1));
    return l;
  }
  M.inv = function (a, S) {
    const L = UI.local;
    const list = sortInv(S);
    if (!L.isel || !Game.inst(S, L.isel)) L.isel = list[0] && list[0].uid;
    const sel = L.isel && Game.inst(S, L.isel);
    const grid = list.map((x) => { const vw = Game.view(x); return `<button class="slot ${x.uid === L.isel ? 'on' : ''} r${CS.Items.get(x.itemId).rarity} ${vw.fake ? 'fake' : ''} ${x.hot ? 'hot' : ''}" data-a="isel" data-u="${x.uid}">${UI.item(x.itemId, 32)}<i class="cbar"><i style="width:${UI.condPct(vw.cond)}%"></i></i></button>`; }).join('');
    let det = '';
    if (sel) {
      const it = CS.Items.get(sel.itemId);
      const q = CS.Shop.restoreQuote(S, sel.uid);
      const lv = Game.shopCfg(S);
      let rs;
      if (!lv.restore.n) rs = `<p class="note">${esc(t('svc.restoreNone'))}</p>`;
      else if (q && q.blocked === 'fake') rs = `<p class="note">${esc(t('svc.restoreFake'))}</p>`;
      else if (!q || q.blocked) rs = `<p class="note">${esc(t('svc.restoreCap', { c: Math.round(lv.restore.cap * 100) }))}</p>`;
      else if (q.left <= 0) rs = `<p class="note">${esc(t('svc.restoreLimit'))}</p>`;
      else rs = `<p>${esc(t('svc.restoreDesc', { c: Math.round(q.newCond * 100), p: q.cost, n: q.left }))}</p>${UI.btn('restore', UI.icon('wrench') + esc(t('svc.restore')) + ' · ' + q.cost, 'pri', { u: sel.uid }, S.coin < q.cost)}`;
      const cl = CS.Shop.clearanceValue(sel), left = C.clearance.perDay - S.day_.clearance;
      det = `${UI.itemCard(S, sel)}<p class="lore">${esc(t(it.loreKey))}</p>
        <div class="stats3"><span>${esc(t('item.weight'))}: ${esc(t('lvl.' + (it.weight - 1)))}</span><span>${esc(t('item.fragility'))}: ${esc(t('lvl.' + it.fragility))}</span><span>${esc(t('item.instability'))}: ${esc(t('lvl.' + it.instability))}</span></div>
        <small>${esc(t('inv.acquired', { d: sel.day }))}</small>
        ${Game.view(sel).fake ? `<p class="note bad">${esc(t('inv.replica'))}</p>` : ''}${sel.hot ? `<p class="note warn">${esc(t('inv.hot'))}</p>` : ''}
        ${S.phase !== 'rift' ? `<div class="svc"><h5>${UI.icon('wrench')}${esc(t('svc.restore'))}</h5>${rs}</div>
        <div class="svc"><h5>${UI.icon('coin')}${esc(t('svc.clearance'))}</h5><p>${esc(t('svc.clearanceDesc', { p: cl, n: left }))}</p>${UI.btn('clearance', esc(t('svc.clearanceBtn', { p: cl })), 'warn', { u: sel.uid }, left <= 0)}</div>` : ''}`;
    }
    const sorts = ['val', 'era', 'new'].map((k) => `<button class="tab sm ${(L.isort || 'val') === k ? 'on' : ''}" data-a="isort" data-k="${k}">${esc(t('inv.sort.' + k))}</button>`).join('');
    return `${close()}<h2>${UI.ptext(t('inv.title'))}</h2><p class="sub">${esc(t('inv.count', { n: S.inv.length }))} · ${esc(t('inv.value', { v: U.sum(S.inv, (x) => Game.view(x).val) }))}</p>
      <div class="tabs">${sorts}</div>
      <div class="split"><div class="grid inv-grid">${grid || `<p>${esc(t('inv.empty'))}</p>`}</div><div class="detail">${det}</div></div>`;
  };
  M.services = function (a, S) {
    return `${close()}<h2>${UI.ptext(t('svc.title'))}</h2><p class="sub">${esc(t('svc.desc'))}</p>
      <div class="svc"><h5>${UI.icon('wrench')}${esc(t('svc.restore'))}</h5><p>${esc(Game.shopCfg(S).restore.n ? t('svc.restoreDesc', { c: Math.round(Game.shopCfg(S).restore.cap * 100), p: '…', n: Game.shopCfg(S).restore.n - S.day_.restored }) : t('svc.restoreNone'))}</p>${UI.btn('inv', UI.icon('bag') + esc(t('inv.title')), 'sec')}</div>
      <div class="svc"><h5>${UI.icon('coin')}${esc(t('svc.clearance'))}</h5><p>${esc(t('svc.clearanceDesc', { p: '…', n: C.clearance.perDay - S.day_.clearance }))}</p>${UI.btn('inv', UI.icon('bag') + esc(t('inv.title')), 'sec')}</div>`;
  };
  M.alt = function (a, S) {
    const list = CS.Shop.altCandidates(S).sort((x, y) => y.val - x.val);
    return `${close()}<h2>${UI.ptext(t('day.suggest'))}</h2><p class="sub">${esc(t('day.pickAlt'))}</p>
      <div class="altl">${list.map((x) => { const it = CS.Items.get(x.itemId); return `<button class="altb r${it.rarity}" data-a="suggestPick" data-u="${x.uid}">${UI.item(x.itemId, 32)}<b>${esc(t(it.nameKey))}</b><small>${UI.rarTag(it.rarity)} ${esc(t('era.' + it.era))} · ${UI.condPct(x.cond)}%</small>${UI.money(CS.Shop.fairPrice(S, x))}</button>`; }).join('') || esc(t('day.noAlt'))}</div>`;
  };

  /* ---------------- store & ads ---------------- */
  M.store = function (a, S) {
    const Mo = CS.Monet, can = CS.IAP.available();
    const card = (p) => {
      const owned = p.kind === 'noads' && Mo.ent.noAds;
      const gold = p.kind === 'gold' && Mo.goldActive();
      const desc = p.kind === 'crystals' ? t('store.crystals.d', { n: p.crystals }) : t('store.' + p.id + '.d');
      return `<div class="prod k-${p.kind} ${p.tag ? 'tagged' : ''}">${p.tag ? `<em class="ptag">${esc(t('store.tag.' + p.tag))}</em>` : ''}
        <div class="pico">${UI.icon(p.kind === 'noads' ? 'cross' : p.kind === 'gold' ? 'star' : 'crystal')}${p.kind === 'crystals' ? `<b>${p.crystals}</b>` : ''}</div>
        <b>${esc(t('store.' + p.id))}</b><small>${esc(desc)}</small>
        ${gold ? `<span class="ok">${esc(t('store.goldActive', { n: Mo.goldDaysLeft() }))}</span>` : ''}
        ${owned ? `<span class="ok">${UI.icon('check')}${esc(t('store.owned'))}</span>` : UI.btn('buyProduct', esc(t('store.buy', { p: CS.IAP.price(p.id) })), 'pri', { id: p.id }, !can)}</div>`;
    };
    return `${close()}<h2>${UI.ptext(t('store.title'), '#9ff6ff')}</h2>
      <p class="sub">${UI.icon('crystal')} ${esc(t('store.free', { d: C.crystals.daily, c: C.crystals.cap }))} · ${esc(t('store.ads', { n: C.crystals.adPerDay }))}</p>
      ${S && S.day_ ? `<div class="row">${UI.adBtn(S)}</div>` : ''}
      <div class="prods">${Mo.PRODUCTS.map(card).join('')}</div>
      <p class="note">${esc(CS.Platform.native ? '' : CS.Platform.test ? t('store.testNote') : t('store.webNote'))}</p>
      ${CS.Platform.native ? `<div class="row">${UI.btn('restorePurchases', esc(t('store.restore')), 'sec mini')}</div>` : ''}`;
  };
  M.adStub = function (a) {
    const left = Math.max(0, a.secs - Math.floor((Date.now() - a.t0) / 1000));
    return `<div class="adstub"><em class="adlabel">${esc(t('ad.test'))}</em>${UI.icon('crystal', 'bigico')}<p>${esc(t('ad.testBody'))}</p>
      <div class="row">${left > 0 ? `<span class="note">${esc(t('ad.wait', { s: left }))}</span>` : UI.btn('adClaim', esc(t('ad.claim')), 'ok big')}
      ${UI.btn('closeModal', esc(t('ad.close')), 'sec mini')}</div></div>`;
  };
  M.adInter = () => `<div class="adstub"><em class="adlabel">${esc(t('ad.inter'))}</em><p>${esc(t('ad.interBody', { n: C.crystals.interstitialEvery }))}</p>
      <div class="row">${UI.btn('closeModal', esc(t('ad.continue')), 'pri')}</div></div>`;

  /* ---------------- ledger ---------------- */
  function orderText(o) {
    const p = { c: UI.custName(o.client), era: t('era.' + o.era), n: o.n, item: o.itemId ? UI.itemName(o.itemId) : '', rar: o.rarity ? t('rar.' + o.rarity.replace('+', '')) : '' };
    return t('ord.' + o.type, p);
  }
  M.ledger = function (a, S) {
    const tab = UI.local.ltab || 'orders';
    const tabs = ['orders', 'goals', 'rival', 'milestones'].map((k) => `<button class="tab ${tab === k ? 'on' : ''}" data-a="ltab" data-t="${k}">${esc(t('led.' + k))}</button>`).join('');
    let body = '';
    if (tab === 'orders') {
      body = S.orders.active.length ? S.orders.active.map((o) => {
        const pick = CS.World.orderPick(S, o), rew = pick ? CS.World.orderReward(S, o, pick) : null, left = o.deadline - S.day;
        return `<div class="order">${o.itemId ? UI.item(o.itemId, 32) : UI.icon('scroll')}<div><b>${esc(orderText(o))}</b><small>${esc(left <= 0 ? t('led.dueToday') : t('led.dueIn', { n: left + 1 }))} · ${esc(t('ord.bonus', { b: Math.round(o.bonus * 100) }))}${o.crystals ? ' · +' + o.crystals + ' ' + esc(t('ui.crystal')) : ''}</small>
          ${pick ? `<div class="pick">${pick.map((x) => UI.item(x.itemId, 32)).join('')}</div>` : ''}</div>
          ${pick ? UI.btn('deliver', esc(t('led.deliver', { c: rew })), 'ok', { o: o.oid }, S.phase === 'rift') : `<span class="miss">${esc(t('led.missing'))}</span>`}</div>`;
      }).join('') : `<p>${esc(t('led.noOrders'))}</p>`;
    } else if (tab === 'goals') {
      body = S.goals.list.map((g, i) => `<div class="goal ${g.done ? 'done' : ''}">${UI.icon(g.done ? 'check' : 'target')}<div><b>${esc(t('goal.' + g.id, { n: g.target, era: g.era ? t('era.' + g.era) : '' }))}</b>
        <i class="cbar"><i style="width:${Math.round(g.prog / g.target * 100)}%"></i></i><small>${g.prog}/${g.target} · +${g.coin}${g.crystal ? ' · +' + g.crystal + ' ' + esc(t('ui.crystal')) : ''}</small></div>
        ${g.claimed ? `<span class="ok">${esc(t('led.claimed'))}</span>` : UI.btn('claimGoal', esc(t('led.claim')), 'ok', { i }, !g.done)}</div>`).join('');
    } else if (tab === 'rival') {
      const R = S.rival, wk = S.week;
      const bar = (lab, p, r) => { const tot = p + r || 1; return `<div class="vs"><span>${esc(lab)}</span><div class="vsbar"><i style="width:${Math.round(p / tot * 100)}%"></i></div><small>${p} — ${r}</small></div>`; };
      body = `<div class="rivalh">${UI.icon('crow')}<div><b>Basil Crowe</b><small>Crowe's Curiosities · ${esc(t('ui.lv', { n: R.lv }))} · ${esc(t('news.strategy', { s: t('rival.strat.' + R.strategy) }))}</small></div></div>
        <h5>${esc(t('led.week', { w: wk.n }))}</h5>${bar(t('led.revenue'), wk.revenue, R.weekRevenue)}${bar(t('led.ordersCat'), wk.orders, R.weekOrders)}${bar(t('led.repCat'), S.rep, R.rep)}
        <p>${esc(t('led.nextContest', { d: wk.start + C.rival.week }))} ${esc(t('led.record', { w: S.stats.rivalWins, l: R.wins }))}</p>
        <h5>${esc(t('led.history'))}</h5><div class="hist">${R.history.slice(-8).reverse().map((h) => `<span class="${h.win ? 'up' : 'down'}">W${h.week}: ${h.total}–${h.rival}</span>`).join('') || '—'}</div>`;
    } else {
      const ms = C.milestones, row = (key, label, coin, cr) => `<div class="goal ${S.ms[key] ? 'done' : ''}">${UI.icon(S.ms[key] ? 'check' : 'lock')}<div><b>${esc(label)}</b><small>+${coin}${cr ? ' · +' + cr + ' ' + esc(t('ui.crystal')) : ''}</small></div></div>`;
      body = CS.ERAS.map((e) => ms.era.map((n, i) => row('era.' + e + '.' + n, t('ms.era', { era: t('era.' + e), n }), ms.eraCoin[i], ms.eraCr[i])).join('')).join('')
        + ms.art.map((n, i) => row('art.' + n, t('ms.art', { n }), ms.artCoin[i], ms.artCr[i])).join('')
        + ms.egg.map((n, i) => row('egg.' + n, t('ms.egg', { n }), ms.eggCoin[i], ms.eggCr[i])).join('')
        + ms.events.map((n, i) => row('ev.' + n, t('ms.ev', { n }), ms.eventCoin[i], ms.eventCr[i])).join('');
      body = `<div class="msl">${body}</div>`;
    }
    return `${close()}<h2>${UI.ptext(t('led.title'))}</h2><div class="tabs">${tabs}</div><div class="lbody">${body}</div>`;
  };

  /* ---------------- chronopedia ---------------- */
  const portraitURL = (() => { const c = {}; return (id, look) => c[id] || (c[id] = Art.drawCharacter(id, look, { expr: 'neutral' }).toDataURL()); })();
  M.chrono = function (a, S) {
    const L = UI.local, tab = L.ctab || 'items';
    const tabs = ['items', 'events', 'customers', 'news', 'ach', 'stats'].map((k) => `<button class="tab ${tab === k ? 'on' : ''}" data-a="ctab" data-t="${k}">${esc(t('cp.' + k))}</button>`).join('');
    let body = '';
    if (tab === 'items') {
      const era = L.cera || 'ww', st = L.cst || 'all', q = (L.cq || '').toLowerCase();
      const eras = CS.ERAS.concat(['egg']).map((e) => `<button class="tab sm ${era === e ? 'on' : ''}" data-a="cera" data-e="${e}">${esc(t('era.' + e))} <small>${(e === 'egg' ? CS.Items.eggs() : CS.Items.ofEra(e)).filter((x) => S.disc[x.id]).length}/${e === 'egg' ? 30 : 40}</small></button>`).join('');
      const sts = ['all', 'owned', 'disc', 'undisc'].map((k) => `<button class="tab sm ${st === k ? 'on' : ''}" data-a="cst" data-k="${k}">${esc(t(k === 'all' ? 'cp.all' : 'cp.' + k))}</button>`).join('');
      const owned = new Set(S.inv.map((x) => x.itemId));
      let list = era === 'egg' ? CS.Items.eggs() : CS.Items.ofEra(era);
      if (L.crar) list = list.filter((x) => x.rarity === L.crar);
      if (st === 'owned') list = list.filter((x) => owned.has(x.id));
      if (st === 'disc') list = list.filter((x) => S.disc[x.id]);
      if (st === 'undisc') list = list.filter((x) => !S.disc[x.id]);
      if (q) list = list.filter((x) => S.disc[x.id] && t(x.nameKey).toLowerCase().includes(q));
      const rars = ['C', 'U', 'R', 'A', 'E'].map((r) => `<button class="tab sm ${L.crar === r ? 'on' : ''}" data-a="crar" data-r="${r}">${esc(t('rar.short.' + r))}</button>`).join('');
      const grid = list.map((x) => `<button class="slot ${L.citem === x.id ? 'on' : ''} r${x.rarity} ${S.disc[x.id] ? '' : 'undisc'}" data-a="citem" data-i="${x.id}">${UI.item(x.id, 32)}${owned.has(x.id) ? '<i class="own"></i>' : ''}</button>`).join('');
      let det = '';
      const sel = L.citem && CS.Items.get(L.citem);
      if (sel) {
        const d = S.disc[sel.id];
        const ev = CS.EventsData.list.find((e) => e.trig === sel.id);
        det = d ? `<div class="icard-img r${sel.rarity}">${UI.item(sel.id, 64, 'big')}</div><b>${esc(t(sel.nameKey))}</b><div>${UI.rarTag(sel.rarity)} ${esc(t('era.' + sel.era))} · ${UI.money(sel.base)}</div>
          <p class="lore">${esc(t(sel.loreKey))}</p><small>${esc(t('cp.firstDay', { d: d.first }))}</small><small>${esc(t('cp.captured', { n: d.count, p: d.perfect }))}</small>
          ${d.best ? `<small>${esc(t('cp.best', { p: d.best }))}</small>` : ''}
          <div class="stats3"><span>${esc(t('item.weight'))}: ${esc(t('lvl.' + (sel.weight - 1)))}</span><span>${esc(t('item.fragility'))}: ${esc(t('lvl.' + sel.fragility))}</span><span>${esc(t('item.instability'))}: ${esc(t('lvl.' + sel.instability))}</span></div>
          ${ev ? `<small>${esc(t('cp.linked', { e: S.events.seen[ev.id] ? t('ev.' + ev.id) : t('cp.unknown') }))}</small>` : ''}`
          : `<div class="icard-img undisc">${UI.item(sel.id, 64, 'big')}</div><b>${esc(t('cp.unknown'))}</b><div>${UI.rarTag(sel.rarity)} ${esc(t('era.' + sel.era))}</div>`;
      }
      body = `<div class="tabs">${eras}</div><div class="tabs">${sts}${rars}<input id="cpSearch" class="search" placeholder="${esc(t('cp.search'))}" value="${esc(L.cq || '')}"></div>
        <p class="sub">${esc(t('cp.progress', { n: Object.keys(S.disc).length, m: 270 }))}</p>
        <div class="split"><div class="grid cp-grid">${grid}</div><div class="detail">${det}</div></div>`;
    } else if (tab === 'events') {
      const types = ['artifact', 'anomaly', 'market', 'rival', 'story'];
      body = types.map((ty) => `<h5>${esc(t('cp.evType.' + ty))}</h5><div class="evl">${CS.EventsData.list.filter((e) => e.type === ty).map((e) => S.events.seen[e.id]
        ? `<div class="ev seen"><b>${esc(t('ev.' + e.id))}</b><p>${esc(t('ev.' + e.id + '.b'))}</p><small>${esc(t('cp.evSeen', { d: S.events.seen[e.id] }))}</small></div>`
        : `<div class="ev"><b>${esc(t('cp.unknown'))}</b><small>${esc(t('cp.evLocked'))}</small></div>`).join('')}</div>`).join('');
      body = `<p class="sub">${Object.keys(S.events.seen).length}/60</p>` + body;
    } else if (tab === 'customers') {
      const card = (c, kind) => {
        const mem = S.custMem[c.id], ss = S.stories[c.id];
        const met = kind === 'special' ? ss && (ss.met || ss.stage > 0) : kind === 'basil' ? true : !!mem;
        if (!met) return `<div class="cust locked"><div class="por unknown"></div><b>${esc(t('cp.unknown'))}</b><small>${esc(t('cp.custLocked'))}</small></div>`;
        const info = kind === 'special' ? (ss.stage >= 3 ? t('cp.storyDone') : t('cp.story', { n: ss.stage + 1 })) : kind === 'basil' ? 'Crowe\'s Curiosities' : t('cp.visits', { n: mem.visits, g: mem.good });
        return `<div class="cust ${kind}"><img class="por" src="${portraitURL(c.id, c.look)}" alt=""><b>${esc(UI.custName(c.id))}</b><small>${esc(kind === 'normal' ? t('arch.' + c.arch) : kind === 'special' ? t(c.era ? 'era.' + c.era : 'era.any') : t('arch.rival'))}</small><small>${esc(info)}</small>
          ${kind === 'special' ? `<p>${esc(t('story.' + c.id + '.bio'))}</p>` : ''}</div>`;
      };
      body = `<h5>${esc(t('arch.special'))}</h5><div class="custl">${CS.Customers.special.map((c) => card(c, 'special')).join('')}</div>
        <h5>${esc(t('arch.rival'))}</h5><div class="custl">${card({ id: 'basil', look: CS.Customers.basilLooks[0] }, 'basil')}</div>
        <h5>${esc(t('cp.customers'))}</h5><div class="custl">${CS.Customers.normal.map((c) => card(c, 'normal')).join('')}</div>`;
    } else if (tab === 'news') {
      body = S.news.archive.length ? `<div class="newsl">${S.news.archive.slice().reverse().map((n, i) => `<button class="newsb" data-a="oldNews" data-i="${S.news.archive.length - 1 - i}"><b>${esc(t('news.edition', { n: n.day }))}</b><span>${esc(n.head ? t('ev.' + n.head) : CS.tl('news.filler', n.filler || 0))}</span></button>`).join('')}</div>` : `<p>${esc(t('cp.noNews'))}</p>`;
    } else if (tab === 'ach') {
      const cats = ['eco', 'claw', 'col', 'cust', 'par', 'car'];
      body = `<p class="sub">${esc(t('cp.achProg', { n: Object.keys(S.ach).length }))}</p>` + cats.map((c) => `<h5>${esc(t('cp.achCat.' + c))}</h5><div class="achl">${CS.Achievements.filter((x) => x.cat === c).map((x) => `<div class="ach ${S.ach[x.id] ? 'done' : ''}">${UI.icon(S.ach[x.id] ? 'trophy' : 'lock')}<div><b>${esc(t('ach.' + x.id))}</b><small>${esc(t('ach.' + x.id + '.d'))}</small><small>+${x.coin}${x.crystal ? ' · +' + x.crystal + ' ' + esc(t('ui.crystal')) : ''}</small></div></div>`).join('')}</div>`).join('');
    } else {
      const s = S.stats, rows = [['st.days', S.day], ['st.sold', s.sold], ['st.revenue', s.revenue], ['st.best', s.bestSale], ['st.served', s.served], ['st.rifts', s.rifts], ['st.captures', s.captures],
        ['st.green', s.green], ['st.streak', s.bestGreenStreak], ['st.orders', s.ordersDone], ['st.stories', s.storyStages], ['st.paradoxes', Object.keys(S.events.seen).length], ['st.rival', s.rivalWins], ['st.earned', s.coinEarned]];
      body = `<table class="stt">${rows.map(([k, v]) => `<tr><td>${esc(t(k))}</td><td>${v}</td></tr>`).join('')}</table>`;
    }
    return `${close()}<h2>${UI.ptext(t('cp.title'), '#ffd76a')}</h2><div class="tabs">${tabs}</div><div class="cbody">${body}</div>`;
  };

  /* ---------------- settings ---------------- */
  M.settings = function () {
    const s = UI.settings;
    const sl = (k) => `<label class="srow"><span>${esc(t('set.' + k))}</span><input type="range" min="0" max="100" value="${Math.round(s[k] * 100)}" data-s="${k}"><b>${Math.round(s[k] * 100)}</b></label>`;
    const tg = (k, key) => `<label class="srow"><span>${esc(t('set.' + (key || k)))}</span><button class="tog ${s[k] ? 'on' : ''}" data-a="tog" data-k="${k}">${esc(s[k] ? t('set.on') : t('set.off'))}</button></label>`;
    return `${close()}<h2>${UI.ptext(t('set.title'))}</h2><div class="sets">
      <label class="srow"><span>${esc(t('set.lang'))}</span><span>${UI.btn('setLang', 'Türkçe', s.lang === 'tr' ? 'pri mini' : 'sec mini', { l: 'tr' })}${UI.btn('setLang', 'English', s.lang === 'en' ? 'pri mini' : 'sec mini', { l: 'en' })}</span></label>
      ${sl('master')}${sl('music')}${sl('sfx')}${tg('mute')}${tg('reduce')}${tg('shake')}${tg('flash')}${tg('readable')}${tg('cb')}${tg('tut')}
      <label class="srow"><span>${esc(t('set.fs'))}</span>${UI.btn('fullscreen', UI.icon('arrow'), 'sec mini')}</label>
      <label class="srow"><span>${esc(t('set.tutReplay'))}</span>${UI.btn('tutReplay', UI.icon('rep'), 'sec mini')}</label>
      ${Game.S ? `<label class="srow"><span>${esc(t('set.save'))}</span><span>${UI.btn('exportSave', esc(t('set.export')), 'sec mini')}${UI.btn('importSave', esc(t('set.import')), 'sec mini')}${UI.btn('wipeSave', esc(t('set.wipe')), 'bad mini')}</span></label>` : ''}
      ${UI.local.exportCode ? `<textarea class="code" readonly>${esc(UI.local.exportCode)}</textarea>` : ''}
      ${UI.local.importing ? `<textarea class="code" id="importBox" placeholder="${esc(t('set.importPrompt'))}"></textarea>${UI.btn('importGo', esc(t('ui.confirm')), 'pri mini')}` : ''}
    </div>`;
  };

  /* ---------------- actions ---------------- */
  const A = UI.actions = {};
  const fail = (r) => { if (r && !r.ok) { CS.Audio.sfx('reject'); UI.toast(r.err === 'coin' ? t('ui.notEnoughCoin') : r.err === 'crystal' ? t('ui.notEnoughCrystal') : r.err === 'price' ? t('ui.cantNow') : t('ui.cantNow'), 'bad'); } return r; };
  A.closeModal = () => UI.closeTop();
  A.confirmYes = () => { const m = UI.closeTop(); if (m && m.args.onYes) m.args.onYes(); };
  A.continue = () => CS.Main.continueGame();
  A.newGame = () => (Game.hasSave() ? UI.confirm(t('ui.newGameWarn'), () => CS.Main.newGame()) : CS.Main.newGame());
  A.settings = () => UI.open('settings');
  A.credits = () => UI.open('credits');
  A.lang = () => { UI.settings.lang = UI.settings.lang === 'tr' ? 'en' : 'tr'; UI.saveSettings(); UI.applySettings(); UI.mark(); };
  A.setLang = (d) => { UI.settings.lang = d.l; UI.saveSettings(); UI.applySettings(); UI.mark(); };
  A.tog = (d) => { UI.settings[d.k] = !UI.settings[d.k]; if (d.k === 'tut' && UI.settings.tut) UI.settings.tutSeen = {}; UI.saveSettings(); UI.applySettings(); UI.mark(); };
  A.tutReplay = () => { UI.settings.tut = true; UI.settings.tutSeen = {}; UI.saveSettings(); UI.closeAll(); UI.mark(); };
  A.tutOk = () => UI.tutDone(false);
  A.tutSkip = () => UI.tutDone(true);
  A.fullscreen = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* unsupported */ } };
  A.exportSave = () => { UI.local.exportCode = Game.exportSave(); UI.mark(); };
  A.importSave = () => { UI.local.importing = true; UI.mark(); };
  A.importGo = () => { const v = (UI.$('importBox') || {}).value || ''; UI.local.importing = false; if (Game.importSave(v)) { UI.toast(t('set.importOk')); UI.closeAll(); CS.Main.enterGame(); } else UI.toast(t('set.importBad'), 'bad'); UI.mark(); };
  A.wipeSave = () => UI.confirm(t('set.wipeConfirm'), () => { Game.wipe(); Game.S = null; UI.closeAll(); CS.Main.toMenu(); });
  A.pause = () => { if (!UI.has('pause')) UI.open('pause'); };
  A.toMenu = () => { Game.save(); UI.closeAll(); CS.Main.toMenu(); };
  A.abortRift = () => UI.confirm(t('rift.abortConfirm'), () => { UI.closeAll(); CS.Main.endRift(); });
  A.leaveRift = () => (Game.S.rift && CS.Rift.canPull(Game.S) && CS.Rift.activeTargets(Game.S.rift).length ? A.abortRift() : CS.Main.endRift());
  A.endRift = () => CS.Main.endRift();
  A.cancelAim = () => CS.Main.cancelAim();
  A.store = () => UI.open('store');
  A.watchAd = async () => {
    if (CS.Monet.adLeft(Game.S) <= 0) { UI.toast(t('ad.none'), 'bad'); return; }
    const r = await CS.Ads.rewarded();
    if (r.rewarded) { const g = CS.Monet.grantAdCrystal(); if (g.ok) { CS.Audio.sfx('crystal'); UI.toast(t('ad.ok'), 'good', 'crystal'); } }
    else UI.toast(t(r.error ? 'ad.fail' : 'ad.cancel'), 'bad');
    UI.mark();
  };
  A.adClaim = () => { const m = UI.top(); if (m && m.name === 'adStub') { const f = m.args.finish; m.args.onClose = null; UI.closeTop(); f(true); } };
  A.buyProduct = async (d) => {
    const r = await CS.IAP.buy(d.id);
    if (r.ok && !r.pending && !r.dup) { CS.Audio.sfx('result'); UI.toast(t('store.ok'), 'big', 'crystal'); }
    else if (!r.ok) UI.toast(t('store.fail'), 'bad');
    UI.mark();
  };
  A.restorePurchases = async () => { await CS.IAP.restore(); UI.toast(t('store.restored')); UI.mark(); };
  A.news = () => UI.open('news');
  A.oldNews = (d) => UI.open('news', { edition: Game.S.news.archive[+d.i] });
  A.newsRead = () => { Game.act('newsSeen', (S) => { S.day_.newsSeen = true; return { ok: true }; }); UI.closeTop(); };
  A.ledger = () => UI.open('ledger');
  A.chrono = () => UI.open('chrono');
  A.inv = () => UI.open('inv');
  A.services = () => UI.open('services');
  A.ltab = (d) => { UI.local.ltab = d.t; UI.mark(); };
  A.ctab = (d) => { UI.local.ctab = d.t; UI.mark(); };
  A.ntab = (d) => { UI.local.ntab = d.t; UI.mark(); CS.Audio.sfx('click'); };
  A.cera = (d) => { UI.local.cera = d.e; UI.local.citem = null; UI.mark(); };
  A.cst = (d) => { UI.local.cst = d.k; UI.mark(); };
  A.crar = (d) => { UI.local.crar = UI.local.crar === d.r ? null : d.r; UI.mark(); };
  A.citem = (d) => { UI.local.citem = d.i; UI.mark(); };
  A.isel = (d) => { UI.local.isel = d.u; UI.mark(); };
  A.isort = (d) => { UI.local.isort = d.k; UI.mark(); };
  A.arrive = () => { const r = fail(CS.Shop.arrive()); if (r.ok) { CS.Audio.sfx('bell'); UI.local.neg = null; CS.Main.onArrive(); } };
  A.dismiss = () => { fail(CS.Shop.dismissVisit()); CS.Audio.sfx('step'); };
  A.closeShop = () => {
    const D = Game.S.day_;
    const go = () => { fail(CS.Shop.closeShop()); };
    if (D.qi < D.queue.length) UI.confirm(t('day.closeConfirm'), go); else go();
  };
  const negKey = () => { const S = Game.S; return S.day_.visit.id + ':' + S.day_.qi; };
  A.sAccept = () => { const r = fail(CS.Shop.sellerAccept()); if (r.ok) { CS.Audio.sfx('coin'); CS.Main.talk(); } };
  A.sOffer = () => {
    const i = UI.$('cpIn'); if (i) UI.local.cp = Math.max(1, Math.round(+i.value || 1));
    const k = negKey();
    const r = fail(CS.Shop.sellerOffer(UI.local.cp));
    if (!r.ok) return;
    UI.local.negFor = k;
    if (r.bought) { CS.Audio.sfx('coin'); UI.local.neg = 'deal'; }
    else if (r.left) { UI.local.neg = 'left'; CS.Audio.sfx('angry'); }
    else { UI.local.neg = r.insult ? 'insult' : 'lower'; CS.Audio.sfx(r.lowered ? 'offer' : 'reject'); }
    CS.Main.talk();
  };
  A.cpa = (d) => { const v = Game.S.day_.visit; UI.local.cp = Math.max(1, Math.round(v.ask * +d.m)); const i = UI.$('cpIn'); if (i) i.value = UI.local.cp; };
  A.inspect = () => {
    const k = negKey(); const r = fail(CS.Shop.inspect());
    if (!r.ok) return;
    UI.local.negFor = k; UI.local.neg = r.found ? 'found' : 'clear';
    CS.Audio.sfx(r.found ? 'alarm' : 'page'); CS.Main.talk();
  };
  A.report = () => { const r = fail(CS.Shop.report()); if (r.ok) { CS.Audio.sfx('result'); CS.Main.talk(); } };
  A.accept = () => { const r = fail(CS.Shop.accept()); if (r.ok) { CS.Audio.sfx('coin'); UI.local.neg = 'accept'; CS.Main.fx('sale', r.price); } };
  A.cp = (d) => { UI.local.cp = Math.max(1, (UI.local.cp || 1) + (+d.d)); const i = UI.$('cpIn'); if (i) i.value = UI.local.cp; };
  A.cpq = (d) => { const v = Game.S.day_.visit; UI.local.cp = Math.max(v.offer + 1, Math.round(v.offer * +d.m)); const i = UI.$('cpIn'); if (i) i.value = UI.local.cp; };
  A.counter = () => {
    const i = UI.$('cpIn'); if (i) UI.local.cp = Math.max(1, Math.round(+i.value || 1));
    const v0 = Game.S.day_.visit, greedy = UI.local.cp > v0.maxPay * C.neg.greedyRatio, k = negKey();
    const r = fail(CS.Shop.counter(UI.local.cp));
    if (!r.ok) return;
    UI.local.negFor = k;
    if (r.sold) { UI.local.neg = 'counterOk'; CS.Audio.sfx('coin'); CS.Main.fx('sale', r.price); }
    else if (r.left) { UI.local.neg = 'left'; CS.Audio.sfx('angry'); }
    else { UI.local.neg = greedy ? 'greedy' : 'raise'; CS.Audio.sfx(r.raised ? 'offer' : 'reject'); UI.local.cpKey = null; }
    CS.Main.talk();
  };
  A.reject = () => { fail(CS.Shop.reject()); CS.Audio.sfx('reject'); CS.Main.talk(); };
  A.suggest = () => UI.open('alt');
  A.suggestPick = (d) => {
    const k = negKey(); UI.closeTop();
    const r = fail(CS.Shop.suggest(d.u));
    if (!r.ok) return;
    UI.local.negFor = k; UI.local.neg = r.left ? 'left' : r.compat ? 'altYes' : 'altNo'; UI.local.cpKey = null;
    CS.Audio.sfx(r.compat ? 'offer' : 'reject'); CS.Main.talk();
  };
  A.storyGive = () => { const r = fail(CS.World.storyDeliver()); if (r.ok) { CS.Audio.sfx('result'); CS.Main.talk(); } };
  A.storyLater = () => { fail(CS.World.storyLater()); CS.Main.talk(); };
  A.basilDone = () => { fail(CS.World.basilDone()); CS.Main.talk(); };
  A.restore = (d) => { const r = fail(CS.Shop.restore(d.u)); if (r.ok) CS.Audio.sfx('upgrade'); };
  A.clearance = (d) => { const r = fail(CS.Shop.clearance(d.u)); if (r.ok) { CS.Audio.sfx('coin'); UI.local.isel = null; } };
  A.toNight = async () => {
    // the end-of-day ad (every few days, never with Remove Ads) plays over the closing report, never mid-deal or mid-rift
    if (CS.Monet.interstitialDue(Game.S)) { CS.Monet.markInterstitial(); await CS.Ads.interstitial(); }
    UI.closeAll(); fail(CS.Shop.toNight()); UI.mark();
  };
  A.pickEra = (d) => { UI.local.era = d.e; CS.Audio.sfx('click'); UI.mark(); };
  A.pickType = (d) => { UI.local.rtype = d.t; CS.Audio.sfx('click'); UI.mark(); };
  A.upShop = () => { const r = fail(CS.Shop.upgradeShop()); if (r.ok) { CS.Audio.sfx('upgrade'); UI.toast(t('up.done', { name: t('up.shop'), n: Game.S.shopLv }), 'good', 'shop'); } };
  A.upClaw = () => { const r = fail(CS.Shop.upgradeClaw()); if (r.ok) { CS.Audio.sfx('upgrade'); UI.toast(t('up.done', { name: t('up.claw'), n: Game.S.clawLv }), 'good', 'claw'); } };
  A.research = (d) => { const r = fail(CS.Shop.research(d.e)); if (r.ok) { CS.Audio.sfx('result'); UI.toast(t('res.unlocked', { era: t('era.' + d.e) }), 'big', 'globe'); UI.local.era = d.e; } };
  A.openRift = () => { const L = UI.local; const r = fail(CS.Rift.open(L.era, L.rtype)); if (r.ok) CS.Main.onRiftOpen(); };
  A.skipNight = () => UI.confirm(t('night.skipConfirm'), () => A.nextDay());
  A.nextDay = () => { UI.closeAll(); const r = fail(CS.Shop.startNextDay()); if (r.ok) CS.Main.onNewDay(r); };
  A.grab = () => CS.Main.grab();
  A.claimGoal = (d) => { const r = fail(CS.World.claimGoal(+d.i)); if (r.ok) CS.Audio.sfx('coin'); };
  A.deliver = (d) => { const r = fail(CS.World.deliverOrder(d.o)); if (r.ok) { CS.Audio.sfx('result'); UI.toast(t('ord.done', { c: r.coin }), 'good', 'scroll'); } };

  /* global delegated input */
  UI.bind = function () {
    const stage = UI.$('stage');
    stage.addEventListener('click', (e) => {
      const el = e.target.closest('[data-a]');
      if (!el || el.disabled) return;
      CS.Audio.init();
      const a = el.dataset.a;
      if (A[a]) { if (a !== 'grab') CS.Audio.sfx('click'); A[a](el.dataset, e); UI.mark(); }
    });
    stage.addEventListener('input', (e) => {
      const el = e.target;
      if (el.dataset && el.dataset.s) { UI.settings[el.dataset.s] = (+el.value) / 100; UI.applySettings(); UI.saveSettings(); const b = el.parentNode.querySelector('b'); if (b) b.textContent = el.value; }
      if (el.id === 'cpSearch') { UI.local.cq = el.value; clearTimeout(UI.local.sT); UI.local.sT = setTimeout(() => { UI.mark(); UI.local.refocus = 'cpSearch'; }, 250); }
    });
    stage.addEventListener('keydown', (e) => { if (e.target.id === 'cpIn' && e.key === 'Enter') { e.preventDefault(); A.counter(); UI.mark(); } });
  };
})(typeof window !== 'undefined' ? window : globalThis);
