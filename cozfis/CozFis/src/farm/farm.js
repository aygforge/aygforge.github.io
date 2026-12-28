'use strict';
/* =====================================================================
   Başak Kasabası — OYUN MANTIĞI
     Pantry (malzeme), Kitchen (mutfak + tarifler + günde 2 yemek), Cafe, Garden (gerçek saatle büyür), Order (köy siparişi),
     Games (günlük ödüller), Lake (6 göl balığı, ayrı albüm), Wares (dekor + giysi)
   Kayıt: S.farm; eski kayıtlarda ilk kullanımda oluşur, eksik alanlar yerinde doldurulur.
   Göl balıkları ansiklopedi (70 tür), başarım ve sipariş listelerine girmez; çantaya girer, halde ve gölde satılır, pişirilir.
   ===================================================================== */
const Farm = (() => {
  const C = FARM_CFG, T = (k, a) => _t('farm.' + k, a);
  const byId = l => Object.fromEntries(l.map(x => [x.id, x]));
  const RECIPE = byId(C.recipes), CROP = byId(C.garden.crops), KITCHEN = byId(C.kitchen), BOOK = byId(C.books), DRINK = byId(C.cafe.menu), POINT = byId(C.points);
  const ING = Object.keys(C.ingredients);
  const fail = (k, a) => ({ ok: false, msg: T(k, a) }), poor = () => ({ ok: false, msg: _t('sys.paran_yetmiyor') });

  /* ---------------- kayıt ---------------- */
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const num = v => (typeof v === 'number' && isFinite(v) && v >= 0) ? v : 0;
  function st() {
    const f = isObj(S.farm) ? S.farm : (S.farm = {});
    if (f.v !== 1) {
      for (const k of ['pantry', 'books', 'kitchen', 'cooked', 'album', 'best', 'plays']) if (!isObj(f[k])) f[k] = {};
      if (!Array.isArray(f.plots)) f.plots = [];
      f.plotN = clamp(num(f.plotN) || C.garden.plots, C.garden.plots, C.garden.maxPlots);
      for (const k of ['tickets', 'visits', 'meals', 'cafeN']) f[k] = num(f[k]);
      f.v = 1;
    }
    if (f.day !== S.day) { f.day = S.day; f.meals = 0; f.cafeN = 0; f.plays = {}; f.order = false; }   // S.day gerçek takvimde günde en çok 1 ilerler
    return f;
  }

  /* ---------------- malzeme dolabı ---------------- */
  const Pantry = {
    cap() { return C.pantry[st().kitchen.fridge ? 1 : 0]; },
    total() { return sum(Object.values(st().pantry)); },
    room() { return Math.max(0, this.cap() - this.total()); },
    have(id) { return st().pantry[id] || 0; },
    add(id, n) { const k = Math.min(n, this.room()); if (k > 0) st().pantry[id] = this.have(id) + k; return Math.max(0, k); },
    take(id, n) { const p = st().pantry; if (this.have(id) < n) return false; p[id] -= n; if (!p[id]) delete p[id]; return true; },
    /* günün indirimi: her mağazada bir ürün */
    deal(shop) { const l = ING.filter(i => C.ingredients[i].shop === shop); return l[Math.floor(hrand('farmdeal', S.day, shop) * l.length)]; },
    price(id) { const g = C.ingredients[id]; return this.deal(g.shop) === id ? Math.max(1, Math.round(g.price * C.dealRate)) : g.price; },
    sellPrice(id) { return Math.max(1, Math.floor(C.ingredients[id].price * C.sellRate)); },
    buy(id, n) {
      return Tx.run('farmBuy', () => {
        if (!C.ingredients[id] || !(n > 0)) return { ok: false }; const p = this.price(id) * n;
        if (this.room() < n) return fail('pantry_full'); if (S.cash < p) return poor();
        spend(p, 'home'); this.add(id, n); Sound.sfx('buy'); return { ok: true, n };
      });
    },
    sell(id, n) {
      return Tx.run('farmSell', () => {
        const k = Math.min(n, this.have(id)); if (k <= 0) return { ok: false }; this.take(id, k);
        const inc = k * this.sellPrice(id); S.cash += inc; S.today.marketIncome += inc; S.stats.totalSales += inc; Sound.sfx('coin'); return { ok: true, n: k, income: inc };
      });
    }
  };

  /* ---------------- mutfak ---------------- */
  const FISH_KEYS = ['bag', 'chest'];
  const Kitchen = {
    has(id) { return !!st().kitchen[id]; },
    ready() { return this.has('stove') || this.has('oven'); },
    buy(id) {
      return Tx.run('farmKitchen', () => {
        const it = KITCHEN[id]; if (!it) return { ok: false }; if (this.has(id)) return { ok: false, msg: _t('sys.zaten_sahipsin') }; if (S.cash < it.price) return poor();
        spend(it.price, 'home'); st().kitchen[id] = S.day; Sound.sfx('fanfare'); return { ok: true };
      });
    },
    knows(r) { return !r.book || !!st().books[r.book]; },
    known() { return C.recipes.filter(r => this.knows(r)); },
    buyBook(id) {
      return Tx.run('farmBook', () => {
        const b = BOOK[id]; if (!b) return { ok: false }; if (st().books[id]) return { ok: false, msg: _t('sys.zaten_sahipsin') }; if (S.cash < b.price) return poor();
        spend(b.price, 'home'); st().books[id] = S.day; Sound.sfx('buy'); return { ok: true };
      });
    },
    left() { return Math.max(0, C.cooking.perDay - st().meals); },
    /* günün yemeği: bilinen ve elindeki mutfakla pişirilebilen tariflerden */
    daily() { const l = this.known().filter(r => !this.ready() || this.has(r.tool)); return l.length ? l[Math.floor(hrand('farmdish', S.day) * l.length)].id : null; },
    /* tarifin istediği balık: '@fish' için en ucuz, favori olmayan */
    fishFor(key, n) {
      if (key !== '@fish') return Inv.count(FISH_KEYS, key) >= n ? [[key, n]] : null;
      const sp = Inv.species(FISH_KEYS), out = []; let left = n;
      for (const f of Object.keys(sp).filter(f => !S.favorites[f]).sort((a, b) => FISH[a].base_price - FISH[b].base_price)) { const k = Math.min(left, sp[f]); if (k > 0) out.push([f, k]); left -= k; if (left <= 0) return out; }
      return null;
    },
    haveOf(key) { if (key === '@fish') { const sp = Inv.species(FISH_KEYS); return sum(Object.keys(sp).filter(f => !S.favorites[f]).map(f => sp[f])); } return FISH[key] ? Inv.count(FISH_KEYS, key) : Pantry.have(key); },
    missing(r) { return Object.entries(r.need).filter(([k, n]) => this.haveOf(k) < n).map(([k, n]) => [k, n - this.haveOf(k)]); },
    gain(r, stars) { return Math.round(r.e * (1 + C.cooking.starBonus * (clamp(stars, 1, 3) - 1))) + (this.daily() === r.id ? C.cooking.dailyBonus : 0); },
    can(id, stars) {
      const r = RECIPE[id]; if (!r) return { ok: false }; if (!this.knows(r)) return fail('need_book'); if (!this.has(r.tool)) return fail('need_' + r.tool);
      if (!this.left()) return fail('cook_limit'); if (this.missing(r).length) return fail('need_ing');
      if (S.energy + this.gain(r, stars || 3) > Energy.OVER) return fail('energy_high');
      return { ok: true };
    },
    /* malzemeler düşer, enerji eklenir, günlük hak azalır (tek işlem) */
    cook(id, stars) {
      return Tx.run('farmCook', () => {
        const c = this.can(id, stars); if (!c.ok) return c; const f = st(), r = RECIPE[id], gain = this.gain(r, stars);
        for (const [k, n] of Object.entries(r.need)) {
          if (k === '@fish' || FISH[k]) { for (const [fid, q] of this.fishFor(k, n)) if (Inv.remove(FISH_KEYS, fid, q) !== q) throw new Error('balık eksik'); }
          else if (!Pantry.take(k, n)) throw new Error('malzeme eksik');
        }
        const m = f.cooked[id] || (f.cooked[id] = { n: 0, best: 0 }), first = !m.n; m.n++; m.best = Math.max(m.best, stars);
        f.meals++; if (first) f.tickets += C.cooking.firstTickets; const before = S.energy; Energy.add(gain); Sound.sfx('fanfare');
        return { ok: true, gain: S.energy - before, first, stars };
      });
    }
  };

  /* ---------------- cafe ve köy siparişi ---------------- */
  const Cafe = {
    left() { return Math.max(0, C.cafe.perDay - st().cafeN); },
    buy(id) {
      return Tx.run('farmCafe', () => {
        const d = DRINK[id]; if (!d) return { ok: false }; if (!this.left()) return fail('cafe_limit'); if (S.cash < d.price) return poor();
        if (S.energy + d.e > Energy.OVER) return fail('energy_high');
        spend(d.price, 'home'); st().cafeN++; Energy.add(d.e); Sound.sfx('buy'); return { ok: true, gain: d.e };
      });
    }
  };
  const Order = {
    /* her gün 2 malzeme ister; market fiyatının üstünde öder */
    today() {
      const pool = ING.filter(i => C.ingredients[i].shop === 'greengrocer'), a = Math.floor(hrand('farmord', S.day, 1) * pool.length), b = (a + 1 + Math.floor(hrand('farmord', S.day, 2) * (pool.length - 1))) % pool.length;
      const need = { [pool[a]]: 2 + Math.floor(hrand('farmord', S.day, 3) * 3), [pool[b]]: 2 + Math.floor(hrand('farmord', S.day, 4) * 2) };
      return { need, cash: Math.round(sum(Object.entries(need).map(([k, n]) => C.ingredients[k].price * n)) * C.order.mark), tickets: C.order.tickets, done: !!st().order };
    },
    deliver() {
      return Tx.run('farmOrder', () => {
        const o = this.today(); if (o.done) return { ok: false }; for (const k in o.need) if (Pantry.have(k) < o.need[k]) return fail('need_ing');
        for (const k in o.need) Pantry.take(k, o.need[k]); st().order = true; st().tickets += o.tickets; S.cash += o.cash; S.today.prizeIncome += o.cash; Sound.sfx('coin'); return { ok: true, cash: o.cash, tickets: o.tickets };
      });
    }
  };

  /* ---------------- bahçe ---------------- */
  const Garden = {
    size() { return st().plotN; },
    plot(i) { return st().plots[i] || null; },
    ms(p) { return CROP[p.c].hours * RT.HOUR * (p.w ? 1 - C.garden.water : 1); },
    left(p) { return Math.max(0, Math.min(this.ms(p), p.at + this.ms(p) - RT.now())); },
    ripe(p) { return this.left(p) <= 0; },
    progress(p) { return clamp(1 - this.left(p) / this.ms(p), 0, 1); },
    readyCount() { return st().plots.filter(p => p && this.ripe(p)).length; },
    plant(i, id) {
      return Tx.run('farmPlant', () => {
        const c = CROP[id], f = st(); if (!c || i < 0 || i >= f.plotN || f.plots[i]) return { ok: false }; if (S.cash < c.seed) return poor();
        spend(c.seed, 'home'); while (f.plots.length < f.plotN) f.plots.push(null); f.plots[i] = { c: id, at: RT.now(), w: 0 }; Sound.sfx('plop'); return { ok: true };
      });
    },
    water(i) { return Tx.run('farmWater', () => { const p = this.plot(i); if (!p || p.w || this.ripe(p)) return { ok: false }; p.w = 1; Sound.sfx('splash'); return { ok: true }; }); },
    harvest(i) {
      return Tx.run('farmHarvest', () => {
        const p = this.plot(i); if (!p || !this.ripe(p)) return { ok: false }; const c = CROP[p.c]; if (Pantry.room() < c.n) return fail('pantry_full');
        Pantry.add(p.c, c.n); st().plots[i] = null; Sound.sfx('coin'); return { ok: true, id: p.c, n: c.n };
      });
    },
    buyPlot() { return Tx.run('farmPlot', () => { const f = st(); if (f.plotN >= C.garden.maxPlots) return { ok: false }; if (S.cash < C.garden.plotPrice) return poor(); spend(C.garden.plotPrice, 'home'); f.plotN++; Sound.sfx('buy'); return { ok: true }; }); }
  };

  /* ---------------- mini oyun ödülleri ---------------- */
  const G = C.games;
  const Games = {
    left(id) { return Math.max(0, G.rewarded - (st().plays[id] || 0)); },
    tier(id, score) { return G.list[id].tiers.filter(t => score >= t).length; },
    best(id) { return st().best[id] || 0; },
    /* oyun bitti: en iyi puan her zaman, ödül günde ilk 3 oyunda. 0 yıldızlı oyun hak düşürmez */
    finish(id, score) {
      let out = null; score = Math.max(0, Math.round(score));
      Tx.run('farmGame', () => {
        const f = st(), tier = this.tier(id, score), record = score > this.best(id); if (record) f.best[id] = score;
        out = { score, tier, record, coins: 0, tickets: 0, gift: null, n: 0, paid: false };
        if (tier && this.left(id)) {
          f.plays[id] = (f.plays[id] || 0) + 1; out.paid = true; out.coins = G.coins[tier]; out.tickets = G.tickets[tier] * (id === 'tins' ? 2 : 1);
          S.cash += out.coins; S.today.prizeIncome += out.coins; f.tickets += out.tickets;
          const g = G.list[id].gift; if (g) { out.gift = g[Math.floor(hrand('farmgift', S.day, id, f.plays[id]) * g.length)]; out.n = Pantry.add(out.gift, tier); }
        }
        return { ok: true };
      });
      return out;
    }
  };

  /* ---------------- dekor ve giysi: mevcut gardırop/ev listelerine kayıt ---------------- */
  const named = (o, id) => Object.defineProperty(o, 'name', { get() { return T('item.' + id); }, set(v) { }, enumerable: true, configurable: true });
  const WARE = {};
  /* price alanı yazılmaz: ilk kasabanın butiği ve ev eşyacısı fiyatlı her ürünü listeler */
  const base = (it, kind) => { const w = WARE[it.id] = { id: it.id, kind, price: it.price || 0, tickets: it.tickets || 0, shop: it.tickets ? 'fair' : it.shop || 'wear' }; return { id: it.id, farm: true, get unlockTr() { return ComingSoon.farm ? ComingSoon.word() : T(w.tickets ? 'at_fair' : 'at_town'); }, set unlockTr(v) { } }; };
  for (const it of C.decor) { const d = named(Object.assign(base(it, 'decor'), { slot: it.slot }), it.id); DECOR.push(d); DECOR_BY[it.id] = d; }
  for (const it of C.outfits) OUTFITS.push(named(Object.assign(base(it, 'outfit'), { shirt: it.shirt, shirt2: it.shirt2, pants: it.pants, shoes: it.shoes, pat: it.pat, apron: it.apron }), it.id));
  for (const it of C.hats) HATS.push(named(base(it, 'hat'), it.id));
  const Wares = {
    ALL: WARE,
    list(kind) { return kind === 'decor' ? S.home.owned : kind === 'hat' ? S.wardrobe.hats : S.wardrobe.outfits; },
    owned(id) { return this.list(WARE[id].kind).includes(id); },
    buy(id) {
      return Tx.run('farmWare', () => {
        const w = WARE[id], f = st(); if (!w) return { ok: false }; if (this.owned(id)) return { ok: false, msg: _t('sys.zaten_sahipsin') };
        if (w.tickets) { if (f.tickets < w.tickets) return fail('need_tickets', [w.tickets - f.tickets]); f.tickets -= w.tickets; }
        else { if (S.cash < w.price) return poor(); spend(w.price, 'cosmetic'); }
        this.list(w.kind).push(id); Sound.sfx('buy'); return { ok: true };
      });
    }
  };

  /* ---------------- göl balıkları ---------------- */
  const RID = 'farm_lake', LAKE = C.lake.fish.map(f => f.id), SPOT_IDS = C.lake.spots.map(s => s.id);
  REGION[RID] = { id: RID, get name() { return T('lake'); }, fish_ids: [], spot_ids: SPOT_IDS.slice(), idx: -1, event: 'farm' };
  for (const f of C.lake.fish) {
    FISH[f.id] = {
      id: f.id, get name_tr() { return T('fish.' + f.id); }, home_region: RID, base_price: f.base_price, power: f.power, minimum_rod_power: f.power, preferred_cast_band: f.band, weather_boost: null,
      favored_baits: ['basic', 'worm', 'shrimp', 'fish', 'lure', 'deep'], size_game_range: { length_cm: f.length_cm, weight_kg: f.weight_kg }, season_boost: null, season_modifier: 1,
      sprite_key: f.id, silhouette_key: f.id + '_silhouette', get encyclopedia_tr() { return T('fishd.' + f.id); }, event: 'farm'
    };
    if (f.power > 1) FIGHT_STYLE[f.id] = f.fight;
  }
  for (const s of C.lake.spots) SPOTS[s.id] = { id: s.id, get name() { return T('spot.' + s.id); }, region_id: 'sakin_liman', cast_band: s.cast_band, weights: Object.assign({}, s.weights), base_bite_chance: s.bite, event: 'farm' };
  const Lake = {
    FISH: LAKE, SPOT_IDS, RID,
    isSpot: id => SPOT_IDS.includes(id), isFish: id => LAKE.includes(id),
    record(fid, size) {
      const a = st().album, e = a[fid] || (a[fid] = { n: 0, cm: 0, kg: 0, day: S.day }), isNew = !e.n, isRecord = !isNew && size.cm > e.cm;
      e.n++; e.cm = Math.max(e.cm, size.cm); e.kg = Math.max(e.kg, size.kg); S.stats.manualCatches++; S.today.manualCatches++;
      return { isNew, isRecord };
    },
    found() { return LAKE.filter(f => st().album[f]).length; },
    stock() { return LAKE.map(f => [f, Inv.count(Market.sources(false), f)]).filter(x => x[1] && !S.favorites[x[0]]); },
    sellAll() {
      return Tx.run('farmLakeSell', () => {
        let inc = 0, n = 0; for (const [f, q] of this.stock()) { const k = Inv.remove(Market.sources(false), f, q); inc += k * FISH[f].base_price; n += k; }
        if (!n) return fail('no_lake_fish'); S.cash += inc; S.stats.totalSales += inc; S.stats.marketSales += inc; S.stats.fishSoldMarket += n; S.today.marketIncome += inc; Sound.sfx('coin'); return { ok: true, n, income: inc };
      });
    }
  };

  /* bildirim noktası: kasaba girişinde "hasat hazır" gibi işaretler */
  const ingName = k => k === '@fish' ? T('any_fish') : FISH[k] ? FISH[k].name_tr : T('ing.' + k);
  return { C, T, st, POINT, RECIPE, CROP, DRINK, ING, Pantry, Kitchen, Cafe, Order, Garden, Games, Wares, Lake, ingName };
})();
window.Farm = Farm;
