'use strict';
/* =====================================================================
   Winter Fest 2027 — Yılbaşı Fenerleri · OYUN MANTIĞI
   Modüller (hepsi WinterFest altında, ayrı nesneler):
     Fish (kayıt + puan), Spots (Kar Tanesi Koyu), Currency (kar tanesi), Tree (Büyük Yılbaşı Ağacı), Tourney (20 milestone),
     Quests (günlük görevler + telafi), Shop (kar tanesi mağazası), Gifts (Kayıp Hediyeler), Cosmetics (mevcut gardırop/dekor/tekne
     sistemlerine bağlanır), Debug. Kayıt: S.events.winter_fest_2027 (SeasonalEvents üzerinden).
   Normal oyunla ayrım:
     • etkinlik balıkları FISH haritasına kayıtlıdır (envanter/satış çalışır) ama FISH_LIST, ansiklopedi (S.ency), başarımlar,
       rekor tahtası, sipariş/çayevi ve normal av noktalarına GİRMEZ;
     • etkinlik noktaları SPOTS haritasında ama SPOT_LIST/REGIONS dışında; "ziyaret edilen nokta" başarımlarını etkilemez;
     • kar tanesi, turnuva puanı ve süs puanı ayrı sayaçlardır; altın ekonomisine yalnız balık satışı ve 4 milestone ödülü dokunur.
   ===================================================================== */
const WinterFest = (() => {
  const CFG = window.WINTER_FEST_2027_CONFIG, ID = CFG.eventId, SE = SeasonalEvents;
  SE.register(CFG);
  const SEC = CFG.secretFish, SP = CFG.specialEvent, TREE = CFG.treeProgression, TOUR = CFG.tournament, DQ = CFG.dailyQuests;
  const GIFT = SP.giftItemId, REG_ID = CFG.fishingRegion.id;
  const RANK = { common: 0, rare: 1, epic: 2, legendary: 3, secret: 4 };
  const FC = {}; for (const f of CFG.eventFish) FC[f.id] = f; FC[SEC.id] = SEC;
  const SPOT_IDS = CFG.fishingLocations.map(l => l.id);
  const isSpot = id => SPOT_IDS.includes(id);
  const isFish = id => !!FC[id];
  const st = () => SE.state(ID);
  const now = () => SE.now(ID);
  const earning = () => SE.active(ID);
  const short = id => id.replace(/^winter_|_fish$/g, '');

  /* ---------------- kayıt şeması (eski kayıtlara dokunmadan eklenir; eksik alanlar doldurulur) ---------------- */
  const num = (v, d) => (typeof v === 'number' && isFinite(v) && v >= 0) ? v : d;
  /* eksik alanlar YERİNDE doldurulur (nesneler yeniden oluşturulmaz; tutulan referanslar geçerli kalır) */
  const fillIn = (o, def) => { for (const k in def) if (o[k] === undefined || o[k] === null && def[k] !== null) o[k] = def[k]; return o; };
  const obj = (s, k) => (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k])) ? s[k] : (s[k] = {});
  SE.onInit(ID, s => {
    for (const k of ['snowflakes', 'snowflakesEarned', 'snowflakesSpent', 'santaFound', 'pity']) s[k] = num(s[k], 0);
    obj(s, 'collection'); obj(s, 'purchases'); obj(s, 'earned');
    const tr = fillIn(obj(s, 'tree'), { points: 0, done: 0, rewarded: false }); tr.points = Math.min(TREE.goal, num(tr.points, 0));
    const to = fillIn(obj(s, 'tourney'), { points: 0 }); to.points = num(to.points, 0); obj(to, 'claimed');
    const q = fillIn(obj(s, 'quests'), { day: null, bank: 0, used: 0, done: 0 }); if (!Array.isArray(q.list)) q.list = []; obj(q, 'visited');
    const g = fillIn(obj(s, 'gifts'), { rewarded: false }); for (const k of ['held', 'caught', 'delivered']) g[k] = num(g[k], 0);
    fillIn(obj(s, 'econ'), { day: null, fishSf: 0 });
    fillIn(obj(s, 'pace'), { day: null }); obj(s.pace, 'base');
    if (!Array.isArray(s.history)) s.history = [];
  });
  /* gelecekteki şema değişiklikleri için örnek: SE.migration(ID, 2, s => { ... }) — ödüller ve sayaçlar sıfırlanmaz */

  /* ---------------- kayıt defterleri: balıklar, bölge, noktalar ---------------- */
  REGION[REG_ID] = { id: REG_ID, get name() { return _t('wf27.bay'); }, fish_ids: [], spot_ids: SPOT_IDS.slice(), idx: -1, event: ID };
  function defFish(f, extra) {
    FISH[f.id] = Object.assign({
      id: f.id, get name_tr() { return _t('wf27.fish.' + short(f.id)); }, home_region: REG_ID, base_price: f.base_price, power: f.power, minimum_rod_power: f.power,
      preferred_cast_band: f.band, weather_boost: null, favored_baits: ['basic', 'worm', 'shrimp', 'fish', 'lure', 'deep'],
      size_game_range: { length_cm: f.length_cm, weight_kg: f.weight_kg }, season_boost: null, season_modifier: 1,
      sprite_key: f.asset, silhouette_key: f.asset + '_silhouette', get encyclopedia_tr() { return _t('wf27.fishd.' + short(f.id)); }, event: ID, rarity: f.rarity
    }, extra || {});
    if (f.fight && f.fight !== 'quick') FIGHT_STYLE[f.id] = f.fight;
    if (WF27_ASSETS.FISH_SPEC[f.id]) FISH_ART[f.id] = WF27_ASSETS.FISH_SPEC[f.id];
  }
  CFG.eventFish.forEach(f => defFish(f)); defFish(SEC, { secret: true });
  /* hediye: balık değildir; yalnız av animasyonu için çizim kaydı (envantere ve satışa girmez) */
  FISH[GIFT] = { id: GIFT, get name_tr() { return _t('wf27.gift'); }, home_region: REG_ID, base_price: 0, power: 1, minimum_rod_power: 1, preferred_cast_band: 'mid', favored_baits: [], size_game_range: { length_cm: [20, 20], weight_kg: [0.5, 0.5] }, event: ID, gift: true };
  { const _fp = fishPB; fishPB = function (id) { return id === GIFT ? WF27_ASSETS.giftPB() : _fp(id); }; }
  for (const l of CFG.fishingLocations) SPOTS[l.id] = { id: l.id, get name() { return _t(l.nameKey); }, region_id: 'sakin_liman', cast_band: l.cast_band, weights: Object.assign({}, l.weights), base_bite_chance: l.base_bite_chance, event: ID, difficulty: l.difficulty };

  /* ---------------- yardımcılar ---------------- */
  const pending = []; // Tx dışı bildirimler (Tx tamamlanınca gösterilir)
  const note = (msg, kind, icon) => Bus.toast(msg, kind || 'good', icon || 'wf27_snowflake');
  function log(type, data) { SE.log(ID, type, data); }

  /* ---------------- para birimi: kar tanesi ---------------- */
  const Currency = {
    id: CFG.currencies[0].id,
    balance() { return st().snowflakes; },
    add(n, src) { const s = st(); n = Math.max(0, Math.floor(n)); if (!n) return 0; s.snowflakes += n; s.snowflakesEarned += n; log('sf+', { n, src }); return n; },
    /* balık kaynaklı kar tanesi gerçek gün başına tavanlı (uyuyarak oyun gününü hızlandırma istismarına karşı) */
    addFishing(n) { const s = st(); const dk = SE.dayKey(ID); if (s.econ.day !== dk) { s.econ.day = dk; s.econ.fishSf = 0; } const cap = CFG.economy.fishingSnowflakesDailyCap; const k = Math.max(0, Math.min(n, cap - s.econ.fishSf)); s.econ.fishSf += k; if (k) this.add(k, 'fish'); return k; },
    spend(n) { const s = st(); if (s.snowflakes < n) return false; s.snowflakes -= n; s.snowflakesSpent += n; return true; }
  };

  /* ---------------- günlük tempo: ağaç / turnuva / hediye ilerlemesi gerçek güne bağlı ---------------- */
  const PC = CFG.pacing;
  const Pace = {
    total(k) { const s = st(); return k === 'tree' ? s.tree.points : k === 'tourney' ? s.tourney.points : s.gifts.caught; },
    sync() { const s = st(), P = s.pace, dk = SE.dayKey(ID); if (P.day !== dk) { P.day = dk; for (const k in PC) if (PC[k] && PC[k].perDay) P.base[k] = this.total(k); P.warned = {}; } return P; },
    /* bugün izin verilen toplam kazanç */
    limit(k) { const P = this.sync(), d = PC[k].perDay, day = Math.max(1, SE.eventDay(ID)); return Math.max(0, Math.min(d * PC.carryDays, Math.max(Math.ceil(d * PC.aheadRate), d * day - (P.base[k] || 0)))); },
    today(k) { const P = this.sync(); return Math.max(0, this.total(k) - (P.base[k] || 0)); },
    off: false, /* yalnız görsel önizleme sayfası kapatır */
    on(k) { return !this.off && !!(PC && PC[k] && PC[k].perDay); },
    left(k) { if (!this.on(k)) return Infinity; return Math.max(0, this.limit(k) - this.today(k)); },
    /* sınır dolunca günde bir kez bilgi ver */
    warn(k) { const P = this.sync(); P.warned = P.warned || {}; if (P.warned[k]) return; P.warned[k] = 1; note(_t('wf27.pace_full_' + k), 'warn', k === 'tree' ? 'wf27_tree' : k === 'tourney' ? 'wf27_trophy' : 'wf27_gift'); }
  };

  /* ---------------- kozmetikler: mevcut sistemlere kayıt ve kazandırma ---------------- */
  const ITEMS = {};
  for (const it of CFG.shopItems) ITEMS[it.id] = Object.assign({ source: 'shop' }, it);
  for (const id in CFG.rewards) ITEMS[id] = Object.assign({ id }, CFG.rewards[id]);
  const itemName = id => _t('wf27.item.' + id);
  const SCARF_COLOR = '#c8323a';
  const named = (o, id) => Object.defineProperty(o, 'name', { get() { return itemName(id); }, set(v) { }, enumerable: true, configurable: true });
  for (const id in ITEMS) {
    const it = ITEMS[id]; const base = { id, wf27: true, get unlockTr() { return _t('wf27.unlock_hint'); }, set unlockTr(v) { } };
    if (it.category === 'hat') HATS.push(named(base, id));
    else if (it.category === 'outfit') OUTFITS.push(named(Object.assign(base, id === 'wf27_red_winter_coat' ? { shirt: '#c8323a', shirt2: '#f4f0f0', pants: '#3a3a44', shoes: '#2a2226', pat: 'buttons' } : { shirt: '#9fd8f2', shirt2: '#eef6ff', pants: '#3a4a6a', shoes: '#2a2226', pat: 'nordic' }), id));
    else if (it.category === 'decor') { const d = named(Object.assign(base, { slot: it.slot }), id); DECOR.push(d); DECOR_BY[id] = d; }
    else if (it.category === 'boat_skin') BOAT_COLORS.push(named(Object.assign(base, { price: 0, c: WF27_ASSETS.BOAT_SKINS[id] }), id));
  }
  /* yeni dekor yuvası: zemin (halı, altın hediye) */
  Object.defineProperty(DECOR_SLOTS, 'floor', { get() { return _t('wf27.slot_floor'); }, set(v) { }, enumerable: true, configurable: true });
  DECOR_POS.floor = [214, 200];
  const Cosmetics = {
    ITEMS, name: itemName,
    owned(id) { if (typeof S === 'undefined' || !S || !S.wardrobe) return false; const s = st(); if (s && s.earned && s.earned[id]) return true; const it = ITEMS[id]; if (!it) return false;
      if (it.category === 'hat') return S.wardrobe.hats.includes(id); if (it.category === 'outfit') return S.wardrobe.outfits.includes(id);
      if (it.category === 'decor') return !!(S.home && S.home.owned.includes(id)); if (it.category === 'boat_skin') return !!(S.cosmetics && S.cosmetics.boatColors.includes(id));
      return false; },
    /* kazandır (tek sefer): kaynak etkinlik ve yıl kaydedilir; tekrar çağrılırsa hiçbir şey yapmaz */
    grant(id, source) {
      const s = st(); const it = ITEMS[id]; if (!it) return false; if (s.earned[id]) return false;
      s.earned[id] = { source, event: ID, year: CFG.collectionYear, at: now(), day: S.day };
      const push = (arr) => { if (!arr.includes(id)) arr.push(id); };
      if (it.category === 'hat') push(S.wardrobe.hats); else if (it.category === 'outfit') push(S.wardrobe.outfits);
      else if (it.category === 'decor') push(S.home.owned); else if (it.category === 'boat_skin') push(S.cosmetics.boatColors);
      else if (it.category === 'rod_skin') { S.cosmetics.wf27Rods = S.cosmetics.wf27Rods || []; push(S.cosmetics.wf27Rods); }
      else if (it.category === 'accessory') { S.cosmetics.wf27Acc = S.cosmetics.wf27Acc || []; push(S.cosmetics.wf27Acc); }
      log('grant', { id, source }); return true;
    },
    scarfOn() { return S.player.scarf === SCARF_COLOR; },
    setScarf(on) { if (on && !this.owned('wf27_holiday_scarf')) return { ok: false }; S.player.scarf = on ? SCARF_COLOR : null; Save.soon(); return { ok: true }; },
    rodOn() { return !!(S && S.cosmetics && S.cosmetics.wf27Rod); },
    setRod(on) { if (on && !this.owned('wf27_candy_cane_rod')) return { ok: false }; S.cosmetics.wf27Rod = on ? 'wf27_candy_cane_rod' : null; Save.soon(); return { ok: true }; }
  };

  /* ---------------- Büyük Yılbaşı Ağacı ---------------- */
  const Tree = {
    goal: TREE.goal,
    points() { return st().tree.points; },
    stage() { const p = this.points(); let i = 0; TREE.stages.forEach((s, k) => { if (p >= s.at) i = k; }); return i; },
    add(n, src) {
      const s = st(); if (!earning() || n <= 0 || s.tree.points >= TREE.goal) return 0;
      const before = this.stage(); let k = Math.min(n, TREE.goal - s.tree.points);
      if (src !== 'debug') { const lf = Pace.left('tree'); if (lf < k) { k = lf; Pace.warn('tree'); } if (k <= 0) return 0; } s.tree.points += k; Quests.ev('orn', k);
      if (this.stage() > before) note(_t('wf27.tree_stage', [TREE.stages[this.stage()].at]), 'good', 'wf27_tree');
      if (s.tree.points >= TREE.goal && !s.tree.done) { s.tree.done = now(); log('tree_done'); }
      if (s.tree.done && !s.tree.rewarded) { s.tree.rewarded = true; Cosmetics.grant(TREE.finalReward, 'tree'); s.tree.celebrate = 1; note(_t('wf27.tree_done'), 'ach', 'wf27_tree'); }
      return k;
    }
  };

  /* ---------------- balık kaydı ve puanlama ---------------- */
  const Fish = {
    FC, isFish, RANK,
    points(fid, size) { const f = FC[fid]; const sc = CFG.scoring; return Math.round(f.points * (1 + sc.sizeBonusMax * clamp(size.t || 0, 0, 1) + (sc.powerBonus[f.power] || 0))); },
    /* yakalama: koleksiyon kalıcıdır (etkinlik bitse de); puan/kar tanesi/süs yalnız etkinlik açıkken */
    record(fid, size, spot) {
      if(!earning())return {isNew:false,isRecord:false,pts:0,sf:0,orn:0,secretFirst:false,ev:true};
      const s = st(); const f = FC[fid];
      const col = s.collection[fid] || (s.collection[fid] = { caught: 0, maxCm: 0, maxKg: 0, first: now(), firstDay: S.day });
      const isNew = col.caught === 0, isRecord = !isNew && size.cm > col.maxCm;
      col.caught++; if (size.cm > col.maxCm) col.maxCm = size.cm; if (size.kg > col.maxKg) col.maxKg = size.kg;
      const out = { isNew, isRecord, pts: 0, sf: 0, orn: 0, secretFirst: false, ev: true };
      if (fid === SEC.id && !s.santaFound) { s.santaFound = now(); s.pity = 0; out.secretFirst = true; log('santa'); }
      if (!earning()) return out;
      out.pts = this.points(fid, size); { const lf = Pace.left('tourney'); if (lf < out.pts) { out.pts = lf; out.capT = true; Pace.warn('tourney'); } } s.tourney.points += out.pts;
      out.sf = Currency.addFishing(f.snowflakes);
      if (TREE.sources.fish) { out.orn = Tree.add(f.ornaments, 'fish'); if (out.orn < f.ornaments && s.tree.points < TREE.goal) out.capO = true; }
      Quests.ev('catch', { fid, rarity: f.rarity, spot, kg: size.kg, big: size.cls === 'large' || size.cls === 'exceptional' });
      Quests.ev('points', out.pts); Quests.ev('sf_fish', out.sf);
      return out;
    },
    /* vuruş anında: gizli balık (şans + acıma sayacı) ve kayıp hediye zarı — kalıcı RNG (rand) */
    onBite(pc) {
      if (pc.wf27) return; pc.wf27 = 1; if (!earning()) return;
      const s = st();
      if (SEC.spots.includes(pc.spotId)) {
        if (!s.santaFound) s.pity++;
        if (rand() < SEC.chance || (!s.santaFound && s.pity >= SEC.pityAfterBites)) { pc.fish = SEC.id; pc.size = Selector.rollSize(SEC.id); s.pity = 0; return; }
      }
      if (Gifts.remaining() > 0 && Pace.left('gifts') > 0 && rand() < SP.catchChance) { pc.fish = GIFT; pc.gift = true; pc.size = { cls: 'normal', t: 0, cm: 0, kg: 0 }; }
    }
  };

  /* ---------------- Kayıp Hediyeler ---------------- */
  const Gifts = {
    goal: SP.goal,
    remaining() { const g = st().gifts; return Math.max(0, SP.goal - g.delivered - g.held); },
    caught() { if(!earning())return; const g = st().gifts; g.held++; g.caught++; Quests.ev('gift', 1); log('gift'); if (Pace.left('gifts') <= 0) Pace.warn('gifts'); },
    deliver(all) {
      return Tx.run('wf27Deliver', () => {
        const s = st(), g = s.gifts; if (!earning()) return { ok: false, msg: _t('wf27.closed') };
        const k = Math.min(all ? g.held : 1, g.held, SP.goal - g.delivered); if (k <= 0) return { ok: false, msg: _t('wf27.gifts_none') };
        g.held -= k; g.delivered += k; Tree.add(k * SP.ornamentsPerDelivered, 'gift'); Quests.ev('deliver', k);
        let reward = false; if (g.delivered >= SP.goal && !g.rewarded) { g.rewarded = true; reward = Cosmetics.grant(SP.finalReward, 'lost_gifts'); }
        Sound.sfx('coin'); return { ok: true, n: k, reward };
      });
    }
  };

  /* ---------------- Turnuva (kişisel, 20 milestone) ---------------- */
  const Tourney = {
    goal: TOUR.goal, list: TOUR.milestones,
    points() { return st().tourney.points; },
    claimed(at) { return !!st().tourney.claimed[at]; },
    claimable(at) { return this.points() >= at && !this.claimed(at); },
    next() { return TOUR.milestones.find(m => this.points() < m.at) || null; },
    nClaimable() { return TOUR.milestones.filter(m => this.claimable(m.at)).length; },
    claim(at) {
      return Tx.run('wf27Milestone', () => {
        const m = TOUR.milestones.find(x => x.at === +at); if (!m) return { ok: false, msg: _t('wf27.no_reward') };
        const s = st(); if (s.tourney.points < m.at) return { ok: false, msg: _t('wf27.not_yet') }; if (s.tourney.claimed[m.at]) return { ok: false, msg: _t('wf27.already') };
        s.tourney.claimed[m.at] = now(); const r = m.reward;
        if (r.snowflakes) Currency.add(r.snowflakes, 'milestone');
        if (r.cash) { S.cash += r.cash; S.today.prizeIncome = (S.today.prizeIncome || 0) + r.cash; }
        if (r.bait) for (const b in r.bait) if (BAIT[b]) S.baitStock[b] = (S.baitStock[b] || 0) + r.bait[b];
        if (r.cosmetic) Cosmetics.grant(r.cosmetic, 'tournament');
        if (r.collection) Cosmetics.grant(r.collection, 'tournament');
        if (earning()) Quests.ev('claim', 1);
        log('milestone', { at: m.at }); Sound.sfx('coin'); return { ok: true, m };
      });
    },
    rewardText(r) {
      if (r.snowflakes) return _t('wf27.rw_sf', [r.snowflakes]);
      if (r.cash) return _t('wf27.rw_cash', [fmt(r.cash)]);
      if (r.bait) { const b = Object.keys(r.bait)[0]; return _t('wf27.rw_bait', [r.bait[b], BAIT[b] ? BAIT[b].name : b]); }
      return itemName(r.cosmetic || r.collection);
    },
    rewardIcon(r) { if (r.snowflakes) return 'wf27_snowflake'; if (r.cash) return 'coin'; if (r.bait) return 'bait_' + Object.keys(r.bait)[0]; return Cosmetics_icon(r.cosmetic || r.collection); }
  };
  function Cosmetics_icon(id) { const it = ITEMS[id]; if (!it) return 'wf27_star'; if (it.category === 'decor') return 'decor_' + id; if (it.category === 'boat_skin') return 'bc_' + id; if (it.category === 'rod_skin') return 'wf27_rod_candy'; if (it.category === 'accessory') return 'wf27_scarf'; if (it.category === 'collection') return 'wf27_collection'; return ICONS['wear_'+id]?'wear_'+id:'wardrobe'; }

  /* ---------------- Günlük görevler ---------------- */
  const POOL = {}; DQ.pool.forEach(q => POOL[q.id] = q);
  const Quests = {
    POOL,
    /* gün (TR 00.00) değişince yenile; kaçırılan günler için sınırlı telafi görevi */
    refresh() {
      if (!earning()) return false; const s = st(), Q = s.quests; const dk = SE.dayKey(ID);
      if (Q.day === dk) return false;
      const startDk = SE.dayKey(ID, SE.REG[ID].start); const prev = Q.day == null ? startDk - 1 : Q.day;
      const missed = Math.max(0, dk - prev - 1); const room = Math.max(0, DQ.makeup.maxTotal - Q.used - Q.bank);
      Q.bank = Math.min(DQ.makeup.maxBank, Q.bank + Math.min(missed, room));
      Q.day = dk; Q.visited = {}; Q.list = this.pick(dk, DQ.perDay).map(id => ({ id, p: 0, done: false, claimed: false }));
      log('quests', { dk, missed }); return true;
    },
    /* aynı gün için kararlı seçim; tür çeşitliliği; o an yapılamayacak görevler (ör. hediyeler bitti) seçilmez */
    pick(dk, n, exclude) {
      const R = mulberry((dk * 2654435761) ^ (S.seed | 0)); const ok = q => !(exclude && exclude.includes(q.id)) && this.feasible(q);
      const ids = DQ.pool.filter(ok).map(q => q.id); const out = [], types = {};
      while (ids.length && out.length < n) { const i = Math.floor(R() * ids.length); const id = ids.splice(i, 1)[0]; const t = POOL[id].type; if (types[t] && ids.some(x => !types[POOL[x].type])) continue; types[t] = 1; out.push(id); }
      return out;
    },
    feasible(q) { const g = st().gifts; if (q.type === 'deliver_gifts') return SP.goal - g.delivered >= q.n; if (q.type === 'claim_milestone') return Tourney.next() !== null || Tourney.nClaimable() > 0; if (q.type === 'earn_ornaments') return TREE.goal - st().tree.points >= q.n && Pace.left('tree') >= q.n + 1;
      if (q.type === 'earn_points') return Pace.left('tourney') >= q.n; if (q.type === 'catch_gifts') return Gifts.remaining() >= q.n && Pace.left('gifts') >= q.n; return true; },
    useMakeup() {
      return Tx.run('wf27Makeup', () => { const Q = st().quests; this.refresh(); if (!earning()) return { ok: false, msg: _t('wf27.closed') }; if (Q.bank <= 0) return { ok: false, msg: _t('wf27.no_makeup') };
        const id = this.pick(Q.day * 31 + Q.used + 7, 1, Q.list.map(x => x.id))[0]; if (!id) return { ok: false, msg: _t('wf27.no_makeup') };
        Q.bank--; Q.used++; Q.list.push({ id, p: 0, done: false, claimed: false, makeup: true }); return { ok: true }; });
    },
    def: id => POOL[id],
    target(q) { return POOL[q.id].n; },
    /* ilerleme olayı */
    ev(type, d) {
      if (!earning()) return; this.refresh(); const Q = st().quests;
      for (const q of Q.list) {
        if (q.done) continue; const D = POOL[q.id]; let inc = 0;
        switch (D.type) {
          case 'catch_any': if (type === 'catch') inc = 1; break;
          case 'catch_rarity': if (type === 'catch' && RANK[d.rarity] >= RANK[D.rarity]) inc = 1; break;
          case 'catch_species': if (type === 'catch' && d.fid === D.fish) inc = 1; break;
          case 'catch_at_spot': if (type === 'catch' && d.spot === D.spot) inc = 1; break;
          case 'catch_weight': if (type === 'catch' && d.kg >= D.kg) inc = 1; break;
          case 'catch_big': if (type === 'catch' && d.big) inc = 1; break;
          case 'visit_spots': if (type === 'visit') { q.p = Object.keys(Q.visited).length; } break;
          case 'earn_points': if (type === 'points') inc = d; break;
          case 'earn_snowflakes_fishing': if (type === 'sf_fish') inc = d; break;
          case 'catch_gifts': if (type === 'gift') inc = d; break;
          case 'deliver_gifts': if (type === 'deliver') inc = d; break;
          case 'earn_ornaments': if (type === 'orn') inc = d; break;
          case 'claim_milestone': if (type === 'claim') inc = d; break;
        }
        q.p = Math.min(D.n, q.p + (inc || 0));
        if (q.p >= D.n && !q.done) { q.done = true; Q.done = (Q.done || 0) + 1; note(_t('wf27.quest_done', [this.text(q)]), 'good', 'wf27_quest'); }
      }
    },
    visit(spot) { if (!earning()) return; this.refresh(); const Q = st().quests; if (!Q.visited[spot]) { Q.visited[spot] = 1; this.ev('visit', spot); } },
    claim(i) {
      return Tx.run('wf27Quest', () => {
        if(!earning())return {ok:false,msg:_t('wf27.closed')};
        const Q = st().quests; const q = Q.list[+i]; if (!q) return { ok: false };
        if (!q.done) return { ok: false, msg: _t('wf27.not_yet') }; if (q.claimed) return { ok: false, msg: _t('wf27.already') };
        q.claimed = true; const D = POOL[q.id]; Currency.add(D.reward, 'quest'); Tree.add(TREE.sources.questCompleted, 'quest'); Sound.sfx('coin'); return { ok: true, n: D.reward };
      });
    },
    text(q) {
      const D = POOL[q.id || q]; const a = [D.n];
      if (D.type === 'catch_rarity') a.push(_t('wf27.rar.' + D.rarity)); if (D.type === 'catch_species') a.push(FISH[D.fish].name_tr);
      if (D.type === 'catch_at_spot') a.push(SPOTS[D.spot].name); if (D.type === 'catch_weight') a.push(D.kg);
      return _t('wf27.q.' + D.type, a);
    },
    progress() { const L = st().quests.list; return { done: L.filter(q => q.done).length, n: L.length }; }
  };

  /* ---------------- Mağaza (kar tanesi) ---------------- */
  const Shop = {
    items: CFG.shopItems,
    total() { return CFG.shopItems.reduce((a, b) => a + b.price, 0); },
    owned: id => Cosmetics.owned(id),
    buy(id) {
      return Tx.run('wf27Buy', () => {
        const it = CFG.shopItems.find(x => x.id === id); if (!it) return { ok: false, msg: _t('wf27.no_item') };
        if (!SE.shopOpen(ID)) return { ok: false, msg: _t('wf27.shop_closed') };
        if (Cosmetics.owned(id) || st().purchases[id]) return { ok: false, msg: _t('wf27.already') };
        if (!Currency.spend(it.price)) return { ok: false, msg: _t('wf27.not_enough') };
        st().purchases[id] = now(); Cosmetics.grant(id, 'shop'); Sound.sfx('buy'); return { ok: true, it };
      });
    }
  };

  /* ---------------- durum özeti (arayüz) ---------------- */
  function summary() {
    const s = st(); Quests.refresh(); const qp = Quests.progress();
    return { pace: { tree: [Pace.today('tree'), Pace.limit('tree')], tourney: [Pace.today('tourney'), Pace.limit('tourney')], gifts: [Pace.today('gifts'), Pace.limit('gifts')] }, status: SE.status(ID), left: SE.remainingMs(ID), snowflakes: s.snowflakes, tree: s.tree.points, treeGoal: TREE.goal, pts: s.tourney.points, ptsGoal: TOUR.goal,
      gifts: s.gifts.delivered, giftsHeld: s.gifts.held, giftsGoal: SP.goal, qDone: qp.done, qN: qp.n, claimable: Tourney.nClaimable() };
  }
  /* etkinlik gösterilsin mi (arayüz girişi): aktif veya bitmiş-mağaza açık; başlamadan önce gizli */
  const visible = () => { const s = SE.status(ID); return s === 'active' || s === 'ended'; };

  return { CFG, ID, SE, st, now, earning, Pace, visible, isSpot, isFish, SPOT_IDS, GIFT, FC, Fish, Gifts, Tree, Tourney, Quests, Shop, Currency, Cosmetics, summary, short, cosIcon: Cosmetics_icon };
})();
window.WinterFest = WinterFest;
