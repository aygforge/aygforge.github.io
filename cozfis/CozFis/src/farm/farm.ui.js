'use strict';
/* =====================================================================
   Başak Kasabası — ARAYÜZ (mevcut UI.P panel sistemi)
   FarmGuide (rehber/koşma) · FarmShop (manav, mandıra, değirmen) · FarmCafe · FarmHome · FarmWear · FarmFlowers · FarmBooks ·
   FarmBoard · FarmFair · FarmGarden · FarmLakeP · FarmPlay (mini oyun girişi) · FarmKitchen (evde mutfak) · FarmNews
   ===================================================================== */
(() => {
  const C = FARM_CFG, T = Farm.T, K = Farm.Kitchen, Pn = Farm.Pantry, e = s => esc(s), tk = n => `${img('farm_ticket', 1, 'ic')}${fmt(n)}`, en = n => `${img('energy', 1, 'ic')}+${n}`;
  const btn = (a, label, o) => `<button class="btn ${o && o.c || 'sm'}" data-a="${a}" ${Object.entries(o && o.d || {}).map(([k, v]) => `data-${k}="${v}"`).join(' ')} ${o && o.off ? 'disabled' : ''}>${label}</button>`;
  const pt = id => T('pt.' + id), ptOf = id => Farm.POINT[id];
  /* esnaf balonu: her gün başka bir söz */
  const say = (id, key) => { const n = C.npcs[ptOf(id).npc]; return `<div class="npc"><img class="pix portrait" src="${portraitUrl(n.look, 2)}" alt=""><p><b>${e(n.name)}</b> “${e(T('say.' + (key || id)))}”</p></div>`; };
  const wallet = () => `<div class="fmwallet"><span>${coin(S.cash)}</span><span>${tk(Farm.st().tickets)}</span><span>${img('farm_basket', 1, 'ic')}${Pn.total()}/${Pn.cap()}</span></div>`;
  const done = (r, msg, icon) => { if (!r.ok) { if (r.msg) UI.toastNow(r.msg, 'warn'); Sound.sfx('error'); } else if (msg) UI.toastNow(msg, 'good', icon); UI.refresh(); if (UI.panel) UI.renderPanel(true); return r; };

  /* ================= alt çubuklar ================= */
  const walk = d => `<button class="btn mv walk" data-hold="${d}">${d < 0 ? `${img('left', 2)}<span class="wl">${e(_t('v5.walk'))}</span>` : `${img('right', 2)}<span class="wl">${e(_t('v5.walk'))}</span>`}</button>`;
  UI.farmTownBar = function (sc) {
    const n = sc.near;
    this.bottom.innerHTML = `<div class="bl">${walk(-1)}${walk(1)}</div><div class="bc">${n ? `<button class="btn g big" data-a="farmInteract">${img(n.icon, 2)} ${e(n.id === 'road' ? T('back') : pt(n.id))}</button>` : `<span class="hint">${e(T('hint'))}</span>`}</div>
      <div class="br"><button class="btn tmbtn" data-a="openPanel" data-p="FarmGuide" title="${e(T('guide'))}" aria-label="${e(T('guide'))}">${img('map', 2)}</button><button class="btn" data-a="openPanel" data-p="Inventory">${img('bag', 2)}</button></div>`;
    this.bindHolds(sc);
  };
  UI.farmGameBar = function (sc) {
    const v = sc.G.vert, a = (d, i) => `<button class="btn mv walk" data-hold="${d}">${i}</button>`;
    this.bottom.innerHTML = `<div class="bl">${sc.G.keys ? a(-1, v ? '<span class="fmarrow">▲</span>' : img('left', 2)) + a(1, v ? '<span class="fmarrow">▼</span>' : img('right', 2)) : ''}</div><div class="bc"></div><div class="br"><button class="btn" data-a="farmQuit">${img('exit', 2)}<span class="lbl">${e(T('quit'))}</span></button></div>`;
    this.bindHolds(sc);
  };
  UI.A.farmInteract = () => { if (Game.sceneName === 'FarmTown') Game.scene.interact(); };
  UI.farmOpen = pt => {
    if (pt.id === 'road') return Farm.leave(); if (pt.game) return UI.openPanel('FarmPlay', { id: pt.game });
    const P = { greengrocer: 'FarmShop', dairy: 'FarmShop', mill: 'FarmShop', cafe: 'FarmCafe', home: 'FarmHome', wear: 'FarmWear', flowers: 'FarmFlowers', books: 'FarmBooks', board: 'FarmBoard', fair: 'FarmFair', garden: 'FarmGarden', lake: 'FarmLakeP' }[pt.id]; UI.openPanel(P, { id: pt.id });
  };

  /* ================= rehber: dokununca oraya koşar ================= */
  // Aynı dildeki sokak çiziminden küçültülmüş kart. Tuşun metni ve yönlendirmesi değişmez.
  const miniature=id=>Atlas.url('farm:map:'+I18N.lang+':'+id,()=>{
    const A=FarmArt,sp=A.building(id),[canvas,g]=mkCanvas(256,122);
    g.imageSmoothingEnabled=false;
    g.fillStyle='#a2d9e0';g.fillRect(0,0,256,122);
    g.drawImage(A.far(),Math.floor(ptOf(id).x*.16),5,380,185,0,15,256,106);
    g.drawImage(A.mid(),Math.floor(ptOf(id).x*.4),0,320,100,0,68,256,52);
    g.drawImage(A.ground(),0,0,500,50,0,111,256,26);
    for(const x of [1,184])g.drawImage(A.treeSprite(0),0,172,96,125,x,32,72,84);
    const scale=id==='mill'?.423:id==='barn'?.475:Math.min(160/sp.width,.548),dx=Math.round(128-sp.width*scale*.5);
    g.save();g.translate(dx,114);g.scale(scale,scale);g.drawImage(sp,0,-296);
    if(id==='mill')A.blades(g,90,-192,1);
    g.restore();return canvas;
  });
  UI.P.FarmGuide = function (a) {
    const g = (k) => `<h4>${e(T('kind.' + k))}</h4><div class="optgrid fmguide">${C.points.filter(p => p.kind === k).map(p => `<button class="opt" data-a="farmGo" data-id="${p.id}"><img class="fmplace" alt="" src="${miniature(p.id)}"><b>${e(pt(p.id))}</b><small>${e(T('ptd.' + p.id))}</small></button>`).join('')}</div>`;
    return { title: T('town'), icon: 'farm_town', cls: 'wide fmp', html: (a && a.hello ? `<div class="evbox fmhello">${img('farm_town', 3)}<p>${e(T('hello'))}</p></div>` : `<p class="small">${e(T('guide_hint'))}</p>`) + wallet() + g('shop') + g('game') + g('nature') };
  };
  UI.A.farmGo = d => { const p = ptOf(d.id); if (Game.sceneName !== 'FarmTown' || !p) return; UI.closePanel(); Game.scene.input(0); Game.scene.walkTo(p.x, () => Game.scene.interact(p), 420); };

  /* ================= malzeme mağazaları ================= */
  UI.P.FarmShop = function (a) {
    const id = a.id, tab = this.curTab('fmshop', 'buy'), deal = Pn.deal(id); let html = say(id) + wallet();
    if (tab === 'buy') html += `<div class="optgrid fming">${Farm.ING.filter(i => C.ingredients[i].shop === id).map(i => { const p = Pn.price(i), q = this.qty['fm'] || 1; return `<div class="opt ${deal === i ? 'on' : ''}">${img('ing_' + i, 2)}<b>${e(T('ing.' + i))}</b><small>${deal === i ? `<span class="ok">${e(T('deal'))}</span> ` : ''}${e(T('have', [Pn.have(i)]))}</small>${btn('farmBuy', coin(p * q), { c: 'g sm', d: { id: i, n: q }, off: S.cash < p * q || Pn.room() < q })}</div>`; }).join('')}</div>`;
    else { const own = Farm.ING.filter(i => Pn.have(i)); html += own.length ? `<div class="optgrid fming">${own.map(i => `<div class="opt">${img('ing_' + i, 2)}<b>${e(T('ing.' + i))}</b><small>${e(T('have', [Pn.have(i)]))}</small>${btn('farmSell', `+${coin(Pn.sellPrice(i) * Math.min(this.qty.fm || 1, Pn.have(i)))}`, { d: { id: i, n: this.qty.fm || 1 } })}</div>`).join('')}</div>` : `<p class="dim">${e(T('pantry_empty'))}</p>`; }
    html += `<div class="btns left">${[1, 5, 10].map(n => btn('farmQty', '×' + n, { c: 'sm ' + ((this.qty.fm || 1) === n ? 'on' : ''), d: { n } })).join('')}<span class="small dim">${e(T('pantry_note', [Pn.cap()]))}</span></div>`;
    return { title: pt(id), icon: ptOf(id).icon, cls: 'wide fmp', tabs: this.tabsHtml('fmshop', [['buy', e(T('buy'))], ['sell', e(T('sell'))]]), html };
  };
  UI.A.farmQty = function (d) { this.qty.fm = +d.n; this.renderPanel(true); };
  UI.A.farmBuy = d => done(Pn.buy(d.id, +d.n)); UI.A.farmSell = d => done(Pn.sell(d.id, +d.n));

  /* ================= dekor / giysi / kitap / mutfak ================= */
  const priceBtn = (w) => w.tickets ? btn('farmWare', tk(w.tickets), { c: 'g sm', d: { id: w.id }, off: Farm.st().tickets < w.tickets }) : btn('farmWare', coin(w.price), { c: 'g sm', d: { id: w.id }, off: S.cash < w.price });
  const ware = id => { const w = Farm.Wares.ALL[id], own = Farm.Wares.owned(id), src = w.kind === 'decor' ? DECOR_BY[id] : (w.kind === 'hat' ? HATS : OUTFITS).find(x => x.id === id), worn = S.player[w.kind] === id;
    const act = !own ? priceBtn(w) : w.kind === 'decor' ? `<small class="ok">${e(T('owned_home'))}</small>` : worn ? `<small class="ok">${e(T('worn'))}</small>` : btn('farmWear', e(T('wear')), { d: { id } });
    return `<div class="opt ${worn ? 'on' : ''}">${w.kind === 'decor' ? img('decor_' + id, 2) : `<img class="pix fit" src="${fittingRoom(S.player, w.kind, src)}" alt="">`}<b>${e(src.name)}</b>${w.kind === 'decor' ? `<small class="dim">${e(DECOR_SLOTS[src.slot])}</small>` : ''}${act}</div>`; };
  const wares = f => `<div class="optgrid">${Object.values(Farm.Wares.ALL).filter(f).map(w => ware(w.id)).join('')}</div>`;
  UI.A.farmWare = function (d) { const w = Farm.Wares.ALL[d.id]; if (!w) return; const nm = T('item.' + w.id), ok = () => done(Farm.Wares.buy(w.id), T('bought', [nm]), 'check'); if (w.tickets) this.confirm({ title: nm, icon: 'farm_ticket', text: T('buy_tickets', [w.tickets]), ok: T('buy'), onOk: ok }); else this.confirm({ title: nm, icon: w.kind === 'decor' ? 'decor_' + w.id : 'farm_cowboy', price: w.price, text: T(w.kind === 'decor' ? 'decor_desc' : 'wear_desc'), ok: T('buy'), onOk: ok }); };
  UI.A.farmWear = d => { const w = Farm.Wares.ALL[d.id]; if (!w || !Farm.Wares.owned(d.id)) return; done(Tx.run('wear', () => { S.player[w.kind] = d.id; return { ok: true }; })); Sound.sfx('click'); };
  UI.P.FarmHome = function () {
    const tab = this.curTab('fmhome', 'kitchen'); let html = say('home') + wallet();
    if (tab === 'kitchen') html += `<div class="optgrid fmkit">${C.kitchen.map(k => `<div class="opt">${img('farm_' + k.id, 3)}<b>${e(T('kit.' + k.id))}</b><small>${e(T('kitd.' + k.id, k.id === 'fridge' ? C.pantry : []))}</small>${K.has(k.id) ? `<small class="ok">${e(T('installed'))}</small>` : btn('farmKit', coin(k.price), { c: 'g sm', d: { id: k.id }, off: S.cash < k.price })}</div>`).join('')}</div><p class="small dim">${e(T('kit_note'))}</p>`;
    else html += wares(w => w.kind === 'decor' && w.shop === 'home') + `<p class="small dim">${e(T('decor_note'))}</p>`;
    return { title: pt('home'), icon: 'farm_stove', cls: 'wide fmp', tabs: this.tabsHtml('fmhome', [['kitchen', e(T('kitchen'))], ['decor', e(T('decor'))]]), html };
  };
  UI.A.farmKit = function (d) { const k = C.kitchen.find(x => x.id === d.id), nm = T('kit.' + k.id); this.confirm({ title: nm, icon: 'farm_' + k.id, price: k.price, text: T('kitd.' + k.id, C.pantry), ok: T('buy'), onOk: () => done(K.buy(k.id), T('kit_ok', [nm]), 'farm_' + k.id) }); };
  UI.P.FarmWear = function () { return { title: pt('wear'), icon: 'farm_cowboy', cls: 'wide fmp', html: say('wear') + wallet() + `<h4>${e(T('outfits'))}</h4>` + wares(w => w.kind === 'outfit' && !w.tickets) + `<h4>${e(T('hats'))}</h4>` + wares(w => w.kind === 'hat' && !w.tickets) }; };
  UI.P.FarmFlowers = function () { return { title: pt('flowers'), icon: 'farm_flower', cls: 'wide fmp', html: say('flowers') + wallet() + wares(w => w.shop === 'flowers') + `<p class="small dim">${e(T('decor_note'))}</p>` }; };
  UI.P.FarmBooks = function () {
    return { title: pt('books'), icon: 'farm_cookbook', cls: 'wide fmp', html: say('books') + wallet() + C.books.map(b => { const l = C.recipes.filter(r => r.book === b.id), own = !!Farm.st().books[b.id]; return `<div class="row fmbook">${img('farm_book_'+b.id, 3)}<div class="grow"><b>${e(T('book.' + b.id))}</b> <small class="dim">${e(T('n_recipes', [l.length]))}</small><div class="fmdishes">${l.map(r => `<span title="${e(T('dish.' + r.id))}">${img('dish_' + r.id, 2)}<i>+${r.e}</i></span>`).join('')}</div></div>${own ? `<b class="ok">${img('check', 1, 'ic')}</b>` : btn('farmBook', coin(b.price), { c: 'g sm', d: { id: b.id }, off: S.cash < b.price })}</div>`; }).join('') };
  };
  UI.A.farmBook = function (d) { const b = C.books.find(x => x.id === d.id), nm = T('book.' + b.id); this.confirm({ title: nm, icon: 'farm_cookbook', price: b.price, text: T('book_desc'), ok: T('buy'), onOk: () => done(K.buyBook(b.id), T('bought', [nm]), 'farm_cookbook') }); };

  /* ================= cafe, pano, panayır, bahçe, göl ================= */
  UI.P.FarmCafe = function () { const left = Farm.Cafe.left(); return { title: pt('cafe'), icon: 'farm_coffee', cls: 'wide fmp', html: say('cafe') + wallet() + `<p>${e(T('cafe_left', [left, C.cafe.perDay]))}</p><div class="optgrid">${C.cafe.menu.map(d => `<div class="opt">${img('drink_' + d.id, 2)}<b>${e(T('drink.' + d.id))}</b><small>${en(d.e)}</small>${btn('farmCafe', coin(d.price), { c: 'g sm', d: { id: d.id }, off: !left || S.cash < d.price })}</div>`).join('')}</div>` }; };
  UI.A.farmCafe = d => { const r = Farm.Cafe.buy(d.id); done(r, r.ok && T('ate', [T('drink.' + d.id), r.gain]), 'energy'); };
  const needs = need => `<div class="fmneed">${Object.entries(need).map(([k, n]) => { const h = K.haveOf(k); return `<span class="${h >= n ? 'ok' : 'bad'}">${k === '@fish' ? img('fishI', 1, 'ic') : FISH[k] ? fishImgAlways(k, 1, 'mini') : img('ing_' + k, 1, 'ic')} ${e(Farm.ingName(k))} ${h}/${n}</span>`; }).join('')}</div>`;
  UI.P.FarmBoard = function () {
    const o = Farm.Order.today(), d = K.daily(), can = !o.done && Object.entries(o.need).every(([k, n]) => Pn.have(k) >= n);
    return { title: pt('board'), icon: 'farm_board', html: wallet() + `<div class="evbox"><b>${e(T('order'))}</b>${needs(o.need)}<p>${coin(o.cash)} · ${tk(o.tickets)}</p>${o.done ? `<b class="ok">${e(T('order_done'))}</b>` : btn('farmOrder', e(T('deliver')), { c: 'g sm', off: !can })}</div>
      ${d ? `<div class="evbox"><b>${e(T('daily_dish'))}</b><p>${img('dish_' + d, 2)} ${e(T('dish.' + d))} · ${e(T('daily_bonus', [C.cooking.dailyBonus]))}</p></div>` : ''}
      <div class="evbox"><b>${e(T('deals'))}</b><p>${['greengrocer', 'dairy', 'mill'].map(s => { const i = Pn.deal(s); return `${img('ing_' + i, 1, 'ic')} ${e(T('ing.' + i))} ${coin(Pn.price(i))}`; }).join(' · ')}</p></div>` };
  };
  UI.A.farmOrder = () => { const r = Farm.Order.deliver(); done(r, r.ok && T('order_ok', [r.cash, r.tickets]), 'farm_ticket'); };
  UI.P.FarmFair = function () { return { title: pt('fair'), icon: 'farm_ticket', cls: 'wide fmp', html: say('fair') + wallet() + `<div class="row">${img('farm_tins', 3)}<div class="grow"><b>${e(T('game.tins'))}</b><br><small>${e(T('best', [Farm.Games.best('tins')]))}</small></div>${btn('farmPlayP', e(T('play')), { c: 'g', d: { id: 'tins' } })}</div><h4>${e(T('prizes'))}</h4><p class="small dim">${e(T('prizes_note'))}</p>` + wares(w => w.tickets) }; };
  const clock = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return T('time', [Math.floor(m / 60), m % 60]); };
  UI.P.FarmGarden = function () {
    const f = Farm.st(), Gd = Farm.Garden, sel = this.sel.fmPlot;
    let html = say('garden') + wallet() + `<div class="optgrid fmplots">${Array.from({ length: f.plotN }, (_, i) => { const p = f.plots[i];
      if (!p) return `<div class="opt ${sel === i ? 'on' : ''}"><img class="pix fmplot" src="${Atlas.url('farm:plotu', () => FarmArt.plot(null, 0, 0), 2)}" alt=""><b>${e(T('empty_plot'))}</b>${btn('farmPick', e(T('plant')), { c: 'g sm', d: { i } })}</div>`;
      const ripe = Gd.ripe(p), k = Gd.progress(p), s = ripe ? 3 : k > .5 ? 2 : 1; return `<div class="opt"><img class="pix fmplot" src="${Atlas.url('farm:plotu:' + p.c + s + (p.w ? 1 : 0), () => FarmArt.plot(p.c, k, p.w), 2)}" alt=""><b>${e(T('ing.' + p.c))}</b>${ripe ? btn('farmHarvest', e(T('harvest', [Farm.CROP[p.c].n])), { c: 'g sm', d: { i } }) : `<div class="bar"><i style="width:${Math.round(k * 100)}%"></i><span>${e(clock(Gd.left(p)))}</span></div>${p.w ? `<small class="ok">${e(T('watered'))}</small>` : btn('farmWater', e(T('water')), { d: { i } })}`}</div>`; }).join('')}
      ${f.plotN < C.garden.maxPlots ? `<div class="opt">${img('lock', 2)}<b>${e(T('new_plot'))}</b>${btn('farmPlotBuy', coin(C.garden.plotPrice), { c: 'g sm', off: S.cash < C.garden.plotPrice })}</div>` : ''}</div>`;
    if (sel != null && !f.plots[sel] && sel < f.plotN) html += `<h4>${e(T('pick_seed'))}</h4><div class="optgrid">${C.garden.crops.map(c => `<div class="opt">${img('ing_' + c.id, 2)}<b>${e(T('ing.' + c.id))}</b><small>×${c.n} · ${e(T('hours', [c.hours]))}</small>${btn('farmPlant', coin(c.seed), { c: 'g sm', d: { id: c.id }, off: S.cash < c.seed })}</div>`).join('')}</div>`;
    return { title: pt('garden'), icon: 'farm_sprout', cls: 'wide fmp', html: html + `<p class="small dim">${e(T('garden_note'))}</p>` };
  };
  UI.A.farmPick = function (d) { this.sel.fmPlot = +d.i; this.renderPanel(true); const b = this.panelEl.querySelector('.body'); if (b) b.scrollTop = b.scrollHeight; };
  UI.A.farmPlant = function (d) { const i = this.sel.fmPlot; this.sel.fmPlot = null; done(Farm.Garden.plant(i, d.id)); };
  UI.A.farmWater = d => done(Farm.Garden.water(+d.i)); UI.A.farmHarvest = d => { const r = Farm.Garden.harvest(+d.i); done(r, r.ok && T('harvested', [r.n, T('ing.' + r.id)]), r.ok && 'ing_' + r.id); };
  UI.A.farmPlotBuy = function () { this.confirm({ title: T('new_plot'), icon: 'farm_sprout', price: C.garden.plotPrice, text: T('new_plot_desc'), ok: T('buy'), onOk: () => done(Farm.Garden.buyPlot()) }); };
  UI.P.FarmLakeP = function () {
    const L = Farm.Lake, al = Farm.st().album, st = L.stock(), sum2 = sum(st.map(([f, n]) => FISH[f].base_price * n));
    return { title: pt('lake'), icon: 'farm_lake', cls: 'wide fmp', html: `<div class="row">${img('farm_lake', 3)}<div class="grow"><b>${e(T('lake_go_t'))}</b><br><small>${e(T('lake_go_d'))}</small></div>${btn('farmFish', `${img('cast', 1, 'ic')} ${e(T('lake_go'))}`, { c: 'g' })}</div>
      <div class="row">${img('coin', 2)}<div class="grow"><b>${e(T('lake_sell_t'))}</b><br><small>${st.length ? st.map(([f, n]) => `${e(FISH[f].name_tr)} ×${n}`).join(', ') : e(T('no_lake_fish'))}</small></div>${btn('farmLakeSell', `${e(T('sell'))} ${coin(sum2)}`, { off: !st.length })}</div>
      <h4>${e(T('album', [L.found(), L.FISH.length]))}</h4><div class="optgrid">${L.FISH.map(f => { const a = al[f]; return `<div class="opt fmfish">${a ? fishImgAlways(f, 2) : `<img class="pix" src="${Atlas.url('farm:sil:' + f, () => fishPB(f).silhouette('#3a4a5a'), 2)}" alt="">`}<b>${a ? e(FISH[f].name_tr) : '???'}</b><small>${a ? e(T('album_row', [a.n, num1(a.cm), FISH[f].base_price])) : e(T('fishhint.' + f))}</small></div>`; }).join('')}</div>` };
  };
  const num1 = v => String(Math.round(v * 10) / 10).replace('.', I18N.num.dec);
  UI.A.farmFish = () => go('FarmLake', { spot: 1 });
  UI.A.farmLakeSell = () => { const r = Farm.Lake.sellAll(); done(r, r.ok && T('lake_sold', [r.n, fmt(r.income)]), 'coin'); };

  /* ================= mini oyunlar ================= */
  const stars = n => [0, 1, 2].map(i => img(i < n ? 'star' : 'starOff', 2)).join('');
  const GI = { apple: 'farm_apple', milk: 'farm_cow', eggs: 'farm_egg', mole: 'farm_mole', tractor: 'farm_tractor', tins: 'farm_tins' };
  UI.P.FarmPlay = function (a) {
    const id = a.id, g = C.games.list[id], left = Farm.Games.left(id), G = C.games, m = id === 'tins' ? 2 : 1;
    return { title: T('game.' + id), icon: GI[id], html: `<div class="evbox fmhello">${img(GI[id], 4)}<p>${e(T('gamed.' + id))}</p></div><div class="kv"><span>${e(T('best_t'))}</span><b>${fmt(Farm.Games.best(id))}</b></div>
      ${g.tiers.map((t, i) => `<div class="kv"><span>${stars(i + 1)} ${fmt(t)}</span><b>${coin(G.coins[i + 1])} · ${tk(G.tickets[i + 1] * m)}${g.gift ? ` · ${img('ing_' + g.gift[0], 1, 'ic')}×${i + 1}` : ''}</b></div>`).join('')}<p class="${left ? 'ok' : 'dim'}">${e(left ? T('rewards_left', [left, G.rewarded]) : T('rewards_none'))}</p>`,
      foot: `<div class="btns">${btn('farmStart', `${img('right', 1, 'ic')} ${e(T('play'))}`, { c: 'g big', d: { id } })}</div>` };
  };
  UI.A.farmPlayP = function (d) { this.openPanel('FarmPlay', { id: d.id }); };
  UI.A.farmStart = function (d) { this.closePanel(true); this.closeModal(); go('FarmGame', { id: d.id }); };
  UI.A.farmQuit = () => { const sc = Game.scenes.FarmGame, p = C.points.find(q => q.game === sc.id) || ptOf('fair'); UI.closeModal(); go('FarmTown', { at: p.id }); };
  UI.farmGameEnd = function (id, r) {
    const left = Farm.Games.left(id), gift = r.gift && r.n ? `${img('ing_' + r.gift, 2)} ×${r.n}` : '';
    this.showModal(`<h3>${img(GI[id], 2)} ${e(T('game.' + id))}</h3><div class="fmres"><p class="fmstars">${stars(r.tier)}</p><p class="fmscore">${fmt(r.score)}</p>${r.record ? `<p class="ok">${e(T('new_best'))}</p>` : `<p class="dim">${e(T('best', [Farm.Games.best(id)]))}</p>`}
      <p>${r.paid ? `${coin(r.coins)} · ${tk(r.tickets)} ${gift}` : e(T(r.tier ? 'rewards_none' : 'try_again'))}</p><p class="small dim">${e(left ? T('rewards_left', [left, C.games.rewarded]) : '')}</p></div><div class="btns">${btn('farmQuit', e(T('quit')), { c: '' })}${btn('farmStart', e(T('again')), { c: 'g', d: { id } })}</div>`); this.refresh();
  };

  /* ================= evde mutfak ================= */
  UI.P.FarmKitchen = function () {
    const left = K.left(), day = K.daily(), tab = this.curTab('fmcook', 'known'); let html = '';
    if (!K.ready()) html += `<div class="evbox">${img('farm_stove', 3)} ${img('farm_oven', 3)}<p>${e(T('no_kitchen'))}</p></div>`;
    if (tab === 'pantry') { const own = Farm.ING.filter(i => Pn.have(i)); html += wallet() + (own.length ? `<div class="fmneed big">${own.map(i => `<span>${img('ing_' + i, 2)} ${e(T('ing.' + i))} ×${Pn.have(i)}</span>`).join('')}</div>` : `<p class="dim">${e(T('pantry_empty'))}</p>`); }
    else {
      const rank = r => (K.can(r.id, 1).ok ? 0 : K.has(r.tool) ? 1 : 2), l = C.recipes.filter(r => K.knows(r)).sort((a, b) => (b.id === day) - (a.id === day) || rank(a) - rank(b) || a.e - b.e), lock = C.recipes.length - l.length;
      html += `<p><b class="${left ? 'ok' : 'warn'}">${e(T('cook_left', [left, C.cooking.perDay]))}</b> · ${img('energy', 1, 'ic')} ${S.energy}</p>` + l.map(r => { const can = K.can(r.id, 1), m = Farm.st().cooked[r.id]; return `<div class="row fmrec ${r.id === day ? 'on' : ''}">${img('dish_' + r.id, 3)}<div class="grow"><b>${e(T('dish.' + r.id))}</b> <small>${img('farm_' + r.tool, 1, 'ic')} ${e(T('kit.' + r.tool))}${m ? ' · ' + '★'.repeat(m.best) : ''}${r.id === day ? ` · <span class="ok">${e(T('daily_dish'))} +${C.cooking.dailyBonus}</span>` : ''}</small>${needs(r.need)}</div><div class="fmgo"><b>${img('energy', 1, 'ic')} ${K.gain(r, 1)}–${K.gain(r, 3)}</b>${btn('farmCook', e(T('cook')), { c: 'g sm', d: { id: r.id }, off: !can.ok })}</div></div>`; }).join('') + (lock ? `<p class="dim small">${img('lock', 1, 'ic')} ${e(T('more_recipes', [lock]))}</p>` : '');
    }
    return { title: T('kitchen'), icon: 'farm_pans', cls: 'wide fmp', tabs: this.tabsHtml('fmcook', [['known', e(T('recipes'))], ['pantry', e(T('pantry'))]]), html };
  };
  /* pişirme: üç kısa zamanlama adımı. İlk dokunuştan önce kapatılırsa hiçbir şey harcanmaz; malzeme ancak sonunda düşer */
  let cook = null;
  function cookView() {
    const c = cook, r = Farm.RECIPE[c.id];
    UI.showModal(`<h3>${img('dish_' + r.id, 2)} ${e(T('dish.' + r.id))}</h3><div class="fmcook"><p>${e(T('step.' + (c.n === 0 ? 'chop' : c.n === 1 ? 'season' : r.tool)))}</p><div class="fmbar"><i class="z" style="left:${(c.z - c.w / 2) * 100}%;width:${c.w * 100}%"></i><i class="m"></i></div><p class="fmstars">${[0, 1, 2].map(i => img(i < c.hits.length ? (c.hits[i] ? 'star' : 'cross') : 'starOff', 2)).join('')}</p></div>
      <div class="btns">${c.n ? '' : btn('mCancel', e(_t('ui.vazgec')), { c: '' })}<button class="btn g big" data-fmtap="1">${e(T('now'))}</button></div>`, 'fmcookdlg');
  }
  function cookLoop(ts) {
    const c = cook; if (!c) return; const m = UI.modalEl.querySelector('.fmbar .m'); if (!m) { cook = null; return; }
    if (c.ts) c.t += Math.min(.05, (ts - c.ts) / 1000); c.ts = ts; const v = c.t * c.speed % 2; c.pos = v > 1 ? 2 - v : v; m.style.left = c.pos * 100 + '%'; requestAnimationFrame(cookLoop);
  }
  const step = () => { cook.z = .25 + Math.random() * .5; cook.w = (K.has('pans') ? .3 : .2) - cook.n * .015; cook.speed = .85 + cook.n * .2; cook.t = Math.random() * .3; };
  UI.A.farmCook = d => { const r = K.can(d.id, 1); if (!r.ok) return done(r); const over = S.energy + K.gain(Farm.RECIPE[d.id], 3) > Energy.OVER; if (over) return done({ ok: false, msg: T('energy_high') }); cook = { id: d.id, n: 0, hits: [], t: 0 }; step(); cookView(); requestAnimationFrame(cookLoop); };
  UI.farmCookTap = () => {
    const c = cook; if (!c || c.wait) return; const hit = Math.abs(c.pos - c.z) <= c.w / 2 + .01; c.hits.push(hit ? 1 : 0); Sound.sfx(hit ? 'perfect' : 'error'); c.n++;
    if (c.n < 3) { step(); c.ts = 0; cookView(); return; }
    const n = Math.max(1, sum(c.hits)), id = c.id; cook = null; UI.closeModal(); const r = K.cook(id, n); if (!r.ok) { done(r); return; }
    UI.refresh(); if (UI.panel) UI.renderPanel(true);
    UI.showModal(`<h3>${img('farm_pans', 2)} ${e(T('cooked'))}</h3><div class="fmres">${img('dish_' + id, 5)}<p class="fmstars">${stars(n)}</p><p><b>${e(T('dish.' + id))}</b></p><p class="fmscore">${img('energy', 2)} +${r.gain}</p>${r.first ? `<p class="ok">${e(T('first_cook', [C.cooking.firstTickets]))}</p>` : ''}<p class="small dim">${e(T('cook_left', [K.left(), C.cooking.perDay]))}</p></div><div class="btns">${btn('mCancel', e(_t('ui.tamam')), { c: 'g' })}</div>`);
  };
  document.addEventListener('pointerdown', ev => { if (ev.target.closest && ev.target.closest('[data-fmtap]')) { ev.preventDefault(); UI.farmCookTap(); } });
  UI.farmCookState = () => cook;

  /* ================= göl çubuğu, sahne dönüşleri ================= */
  { const _fu = UI.fishBarUpdate.bind(UI);
    UI.fishBarUpdate = function () {
      _fu(); if (Game.sceneName !== 'FarmLake') return; const sc = Game.scene, bl = this.bottom.querySelector('.bl'); if (!bl || !sc) return; const ready = Fishing.phase === 'READY', ids = sc.isles || Farm.Lake.SPOT_IDS, names = [sc.idx > 0 ? SPOTS[ids[sc.idx - 1]].name : null, sc.idx < 2 ? SPOTS[ids[sc.idx + 1]].name : null];
      bl.querySelectorAll('[data-hold]').forEach(b => { const d = +b.dataset.hold, nm = ready ? names[d < 0 ? 0 : 1] : null, key = 'L' + ready + (nm || ''); if (b._fm === key) return; b._fm = key; b._v5 = null; b.classList.toggle('v5spot', !!nm); b.innerHTML = nm ? (d < 0 ? `${img('left', 2)}<span class="v5s">${e(nm)}</span>` : `<span class="v5s">${e(nm)}</span>${img('right', 2)}`) : img(d < 0 ? 'left' : 'right', 2); });
    }; }
  { const _fb = UI.fishBar.bind(UI); UI.fishBar = function (sc) { _fb(sc); if (Game.sceneName === 'FarmLake') this.fishBarUpdate(); }; }
  { const _r = UI.refresh.bind(UI); UI.refresh = function () { _r(); if (S && Game.sceneName === 'FarmLake' && !(typeof QA !== 'undefined' && QA.silent)) this.fishBarUpdate(); }; }
  { const _rl = UI.relocalize.bind(UI); UI.relocalize = function () { _rl(); try { if (Game.sceneName === 'FarmTown') this.farmTownBar(Game.scene); else if (Game.sceneName === 'FarmGame') this.farmGameBar(Game.scene); else if (Game.sceneName === 'FarmLake') this.fishBar(Game.scene); } catch (x) { } }; }
  { const _bt = UI.A.backTown; UI.A.backTown = function (d) { if (Game.sceneName === 'FarmLake') { if (!Fishing.locked()) go('FarmTown', { at: 'lake' }); return; } return _bt.call(this, d); }; }
  /* bahçe paneli açıkken süre yenilenir */
  setInterval(() => { if (UI.panel === 'FarmGarden' && !UI.modal && !document.hidden) UI.renderPanel(true); }, 15000);

  /* ================= güncellemeden sonraki ilk açılış ================= */
  UI.P.FarmNews = function () { const r = n => `<div class="row">${img(['farm_bus', 'farm_pans', 'farm_apple', 'farm_lake'][n], 2)}<div class="grow">${e(T('news' + (n + 1)))}</div></div>`; return { title: T('news_title'), icon: 'farm_town', html: [0, 1, 2, 3].map(r).join(''), foot: `<div class="btns">${btn('closePanel', e(_t('ui.tamam')), { c: 'g' })}</div>` }; };
  Farm.news = () => {
    if (!S || QA.silent || !Game.scene || !['Town', 'Home'].includes(Game.sceneName) || UI.panel || UI.modal || Game.photo || Fishing.ctx || document.hidden || Game.paused || Game.portrait) return false;
    if (window.CozFisMonetization && CozFisMonetization.busy || !RT.st().intro || Tutorial.current()) return false; const f = Farm.st(); if (f.news || f.visits) return false;
    f.news = 1; Save.soon(); UI.openPanel('FarmNews'); return true;
  };
  setInterval(() => { try { Farm.news(); } catch (x) { } }, 1300);
})();
