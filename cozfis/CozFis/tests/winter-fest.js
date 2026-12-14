#!/usr/bin/env node
/* tests/winter-fest.js — Winter Fest 2027 (Yılbaşı Fenerleri) Faz 01 doğrulaması
   Üretimde kapalı · ulaşım noktası · Yılbaşı Kasabası etkileşimleri · Kar Tanesi Koyu (gerçek atış yolu) · 6 balık + gizli balık ·
   kayıp hediyeler · ağaç · 20 milestone · günlük görev + telafi · mağaza (10 ürün) · kozmetik/dekor · kayıt/geri yükleme ·
   saat geri alma koruması · etkinlik sonu · normal oyunun etkilenmemesi · 6 dil. Kullanım: node tests/winter-fest.js → reports/winter_fest.json */
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const server = require('../tools/serve-lib.js').start(ROOT, 0); const port = await server.ready;
  const b = await chromium.launch(); const out = { checks: {} }; let fail = 0;
  const ok = (k, v, info) => { out.checks[k] = { ok: !!v, info }; if (!v) fail++; console.log((v ? '✔' : '✘') + ' ' + k + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 260) : '')); };
  const ctx = await b.newContext({ viewport: { width: 915, height: 412 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().split('\n')[0].slice(0, 200)); });
  await p.addInitScript(() => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', 1); localStorage.clear(); localStorage.setItem('cozyfishing_lang_v1', 'tr'); } });
  const ready = () => p.waitForFunction(() => typeof Game !== 'undefined' && Game.scene && document.getElementById('boot').style.display === 'none');
  await p.goto(`http://localhost:${port}/index.html`); await ready();

  /* 1) üretim yapılandırması: kapalı, normal içerik değişmedi */
  const r1 = await p.evaluate(() => { beginNewGame({ name: 'W', body: 0, skin: 1, hair: 0, hairColor: 1, outfit: 'tisort', hat: 'klasik' }); S.tutorial.v5.skipped = true; go('Town', {}); WinterFest.tick();
    return { cfgEnabled: WINTER_FEST_2027_CONFIG.enabled, status: SeasonalEvents.status('winter_fest_2027'), gate: TOWN_DOORS.some(d => d.id === 'winter_gate'), hubBtn: !!document.querySelector('#bottom [data-p=WinterFest]'),
      fish: FISH_LIST.length, spots: SPOT_LIST.length, regions: REGIONS.length, ency: Object.keys(S.ency).length, evInList: FISH_LIST.some(f => /^winter_/.test(f.id)),
      normalSpots: SPOT_LIST.every(sp => Selector.weights(sp.id, { rodPower: 5, bait: 'basic' }).list.every(x => !FISH[x.id].event)) }; });
  ok('1. Üretimde enabled:false → etkinlik kapalı, kapı ve giriş görünmez', !r1.cfgEnabled && r1.status === 'disabled' && !r1.gate && !r1.hubBtn, r1);
  ok('1b. Normal içerik aynı (70 tür, 21 nokta, bölgeler), normal noktalarda etkinlik balığı yok', r1.fish === 70 && r1.spots === 21 && !r1.evInList && r1.normalSpots, r1);

  /* 2) geliştirici açması + ulaşım */
  const r2 = await p.evaluate(async () => { WinterFest.debug.enable(); go('Town', {}); WinterFest.tick(); const gate = TOWN_DOORS.find(d => d.id === 'winter_gate'); const T = Game.scene; T.p.x = gate.x; T.update(0.016);
    const near = T.near && T.near.id; const hub = !!document.querySelector('#bottom [data-p=WinterFest]'); T.interact(); await new Promise(r => setTimeout(r, 50)); return { near, hub, scene: Game.sceneName, active: WinterFest.earning() }; });
  ok('2. Debug ile açılır; kasabada ulaşım noktası ve Winter Fest girişi; Yılbaşı Kasabası\'na geçiş', r2.active && r2.near === 'winter_gate' && r2.hub && r2.scene === 'WinterTown', r2);

  /* 3) Yılbaşı Kasabası etkileşim noktaları */
  const r3 = await p.evaluate(() => { const res = {}; for (const q of WINTER_FEST_2027_CONFIG.eventTown.points) { if (q.action === 'return' || q.action === 'bay') continue; const T = Game.scene; T.p.x = q.x; T.update(0.016); const n = T.near && T.near.id; T.interact(); res[q.id] = n === q.id ? UI.panel : 'near:' + n; UI.closePanel(); }
    const T = Game.scene; T.p.x = 1290; T.update(0.016); T.interact(); const bay = Game.sceneName; go('WinterTown', {}); Game.scene.p.x = 70; Game.scene.update(0.016); Game.scene.interact(); const back = Game.sceneName; go('WinterTown', {}); return { res, bay, back }; });
  ok('3. Kasabadaki 7 nokta doğru ekranı açar (görev, mağaza, ağaç, turnuva, büro, koy, dönüş)', JSON.stringify(r3.res) === JSON.stringify({ winter_quest_board: 'WF27Quests', winter_shop_2027: 'WF27Shop', winter_square: 'WF27Tree', winter_tournament_board: 'WF27Tourney', winter_lost_gift_office: 'WF27Gifts' }) && r3.bay === 'WinterBay' && r3.back === 'Town', r3);

  /* 4) koy: gerçek atış yolu */
  const r4 = await p.evaluate(() => { const W = WinterFest; go('WinterBay', { spot: 0 }); const sv0 = JSON.stringify(S.stats.spotsVisited); const e0 = S.energy;
    const sel = W.SPOT_IDS.map(id => Selector.weights(id, { rodPower: 1, bait: 'basic' }).list.map(x => x.id));
    Fishing.press(); Fishing.t = 0.6; Fishing.power = 50; Fishing.releaseCast(); const pc = S.pendingCast; const mode = pc && pc.mode;
    Fishing.finish('NO_BITE', ''); Fishing.phase = 'READY';
    return { mode, sv: JSON.stringify(S.stats.spotsVisited) === sv0, energy: e0 - S.energy, sel, visited: Object.keys(W.st().quests.visited) }; });
  ok('4. Koyda atış: mevcut mini oyun (mode event), enerji normal, nokta başarımlarına sayılmaz, ziyaret görevi işler', r4.mode === 'event' && r4.sv && r4.energy > 0 && r4.visited[0] === 'wf27_frozen_pier' && r4.sel.every(l => l.length && l.every(id => /^winter_/.test(id) && id !== 'winter_secret_santa_fish')), r4);

  /* 5) altı balık: koleksiyon, puan, kar tanesi, süs; normal ansiklopedi/istatistik değişmez; envanter ve satış */
  const r5 = await p.evaluate(() => { const W = WinterFest; const s = W.st(); const ency0 = JSON.stringify(S.ency), mc0 = S.stats.manualCatches, p0 = s.tourney.points;
    const catchFish = (idx, fid) => { go('WinterBay', { spot: idx }); S.pendingCast = { spotId: W.SPOT_IDS[idx], mode: 'event', fish: fid, size: Selector.rollSize(fid), bait: 'basic', band: 'near', method: 'float', wf27: 1 }; Fishing.bob = { x0: 200, y0: 200, x: 400, y: 236, tx: 400, ty: 236, dip: 0 }; Fishing.phase = 'BITE_WINDOW'; Fishing.t = 0.2; Fishing.hook(); Fishing.fishPos = { x: 400, y: 250 }; Fishing.success(); const ph = Fishing.phase; UI.closeModal(); Fishing.phase = 'READY'; Fishing.resQ = null; return ph; };
    const ids = WINTER_FEST_2027_CONFIG.eventFish.map(f => f.id); const ph = ids.map((id, i) => catchFish(i % 3, id));
    const inv = ids.map(id => Inv.count(['bag'], id)); const cash0 = S.cash; const sold = Market.sell('winter_dragon_fish', 1, ['bag']);
    return { ph, col: ids.every(id => s.collection[id] && s.collection[id].caught === 1), pts: s.tourney.points - p0, sf: s.snowflakes, tree: s.tree.points, ency: JSON.stringify(S.ency) === ency0, mc: S.stats.manualCatches === mc0, inv, sold: S.cash - cash0, ptsAfterSell: s.tourney.points - p0, qp: s.quests.list.map(q => q.p) }; });
  ok('5. Altı etkinlik balığı: koleksiyon, puan, kar tanesi, süs; ansiklopedi ve istatistik değişmez', r5.col && r5.pts > 0 && r5.sf > 0 && r5.tree > 0 && r5.ency && r5.mc && r5.ph.every(x => x === 'CATCH_RESULT'), r5);
  ok('5b. Envanter + satış çalışır; satış turnuva puanını düşürmez', r5.inv.every(n => n === 1) && r5.sold === 260 && r5.ptsAfterSell === r5.pts, { inv: r5.inv, sold: r5.sold });

  /* 6) vuruş zarı: hediye oranı, gizli balık yalnız Kuzey Yıldızı'nda, acıma sayacı */
  const r6 = await p.evaluate(() => { const W = WinterFest; const s = W.st(); let gifts = 0, santa = 0, n = 3000; const held = s.gifts.held;
    s.santaFound = 1; for (let i = 0; i < n; i++) { const pc = { spotId: 'wf27_frozen_pier', fish: 'winter_snowflake_fish' }; W.Fish.onBite(pc); if (pc.fish === W.GIFT) gifts++; if (pc.fish === 'winter_secret_santa_fish') santa++; }
    let santaN = 0; for (let i = 0; i < 4000; i++) { const pc = { spotId: 'wf27_north_star_waters', fish: 'winter_aurora_fish' }; W.Fish.onBite(pc); if (pc.fish === 'winter_secret_santa_fish') santaN++; }
    s.santaFound = 0; s.pity = 0; let k = 0, found = false; const R = rand; rand = () => 0.99; try { for (; k < 400 && !found; k++) { const pc = { spotId: 'wf27_north_star_waters', fish: 'winter_aurora_fish' }; W.Fish.onBite(pc); found = pc.fish === 'winter_secret_santa_fish'; } } finally { rand = R; }
    s.gifts.held = held; return { giftRate: gifts / n, santaPier: santa, santaN, pityAt: k }; });
  ok('6. Hediye ≈%25 (ayarlanabilir), gizli balık yalnız Kuzey Yıldızı\'nda çok düşük şans, 260 vuruşta acıma', r6.giftRate > 0.21 && r6.giftRate < 0.29 && r6.santaPier === 0 && r6.santaN > 0 && r6.santaN < 50 && r6.pityAt === 260, r6);

  /* 7) gizli balık keşfi + gizlilik */
  const r7 = await p.evaluate(() => { const W = WinterFest; const s = W.st(); s.santaFound = 0; delete s.collection.winter_secret_santa_fish; UI.openPanel('WF27Collection'); const before = UI.panelEl.innerHTML.includes('winter_secret_santa_fish') || UI.panelEl.innerHTML.includes(FISH.winter_secret_santa_fish.name_tr); UI.closePanel();
    go('WinterBay', { spot: 2 }); S.pendingCast = { spotId: 'wf27_north_star_waters', mode: 'event', fish: 'winter_secret_santa_fish', size: Selector.rollSize('winter_secret_santa_fish'), bait: 'basic', band: 'far', method: 'float', wf27: 1 }; Fishing.bob = { tx: 400, x: 400, y: 236, ty: 236 }; Fishing.phase = 'BITE_WINDOW'; Fishing.t = 0.2; Fishing.hook(); Fishing.fishPos = { x: 400, y: 250 }; Fishing.success();
    const big = Fishing.resQ && Fishing.resQ.big; Fishing.phase = 'READY'; Fishing.resQ = null; UI.closeModal(); UI.openPanel('WF27Collection'); const after = UI.panelEl.innerHTML.includes(FISH.winter_secret_santa_fish.name_tr); UI.closePanel();
    const inShop = WINTER_FEST_2027_CONFIG.shopItems.some(i => /santa_fish/.test(i.id)); const inSpots = W.SPOT_IDS.some(id => SPOTS[id].weights.winter_secret_santa_fish);
    return { before, after, found: !!s.santaFound, big, inShop, inSpots, notRequired: !WINTER_FEST_2027_CONFIG.eventFish.some(f => f.id === 'winter_secret_santa_fish') }; });
  ok('7. Noel Baba Balığı: keşiften önce gizli, özel bildirim, koleksiyonda kalıcı, liste/mağaza/tamamlanma dışı', !r7.before && r7.after && r7.found && r7.big && !r7.inShop && !r7.inSpots && r7.notRequired, r7);

  /* 8) hediye yakalama ve büro */
  const r8 = await p.evaluate(() => { const W = WinterFest; const s = W.st(); const inv0 = Inv.total('bag'), pts0 = s.tourney.points;
    go('WinterBay', { spot: 0 }); S.pendingCast = { spotId: 'wf27_frozen_pier', mode: 'event', fish: W.GIFT, gift: true, size: { cls: 'normal', t: 0, cm: 0, kg: 0 }, bait: 'basic', band: 'near', method: 'float', wf27: 1 }; Fishing.bob = { tx: 400, x: 400, y: 236, ty: 236 }; Fishing.phase = 'BITE_WINDOW'; Fishing.t = 0.2; Fishing.hook(); Fishing.fishPos = { x: 400, y: 250 }; Fishing.success();
    const r = { held: s.gifts.held, invSame: Inv.total('bag') === inv0, ptsSame: s.tourney.points === pts0, ph: Fishing.phase }; Fishing.phase = 'READY';
    s.gifts.held = 100; s.gifts.caught = 100; s.gifts.delivered = 0; s.gifts.rewarded = false; const t0 = s.tree.points; const d1 = W.Gifts.deliver(false); const d2 = W.Gifts.deliver(true); const owned = S.home.owned.includes('winter_2027_golden_gift_decoration');
    s.gifts.held = 3; const d3 = W.Gifts.deliver(true); return Object.assign(r, { d1: d1.n, d2: d2.n, reward: d2.reward, owned, delivered: s.gifts.delivered, d3: d3.ok, heldAfter: s.gifts.held, treeGain: s.tree.points - t0, dup: S.home.owned.filter(x => x === 'winter_2027_golden_gift_decoration').length }); });
  ok('8. Hediye: ayrı envanter (balık değil, puan yok); teslim 1/tümü; 100\'de Altın Hediye bir kez; fazla teslim yok', r8.held === 1 && r8.invSame && r8.ptsSame && r8.ph === 'OUTCOME' && r8.d1 === 1 && r8.d2 === 99 && r8.reward && r8.heldAfter === 3 && r8.owned && r8.delivered === 100 && !r8.d3 && r8.dup === 1, r8);

  /* 9) ağaç */
  const r9 = await p.evaluate(() => { const W = WinterFest; const s = W.st(); const stages = []; s.tree.points = 0; s.tree.done = 0; s.tree.rewarded = false; S.home.owned = S.home.owned.filter(x => x !== 'winter_2027_tree_memento'); delete s.earned.winter_2027_tree_memento;
    for (let i = 0; i < 6; i++) { Tx.run('t', () => { W.Tree.add(20, 'test'); return { ok: true }; }); stages.push(W.Tree.stage()); }
    Tx.run('t', () => { W.Tree.add(50, 'test'); return { ok: true }; }); return { stages, pts: s.tree.points, owned: S.home.owned.filter(x => x === 'winter_2027_tree_memento').length, done: !!s.tree.done }; });
  ok('9. Ağaç: 0/25/50/75/100 aşamaları, 100\'de hatıra bir kez, sınır 100', JSON.stringify(r9.stages) === '[0,1,2,3,4,4]' && r9.pts === 100 && r9.owned === 1 && r9.done, r9);

  /* 10) turnuva */
  const r10 = await p.evaluate(() => { const W = WinterFest; const s = W.st(); const T = W.Tourney; const cash0 = S.cash, sh0 = S.baitStock.shrimp || 0;
    const early = T.claim(5000).ok; s.tourney.points = 5000; let n = 0; for (const m of T.list) if (T.claim(m.at).ok) n++; const again = T.claim(100).ok;
    return { cnt: T.list.length, last: T.list[19].at, early, n, again, trophy: S.home.owned.includes('winter_2027_tournament_trophy'), beanie: S.wardrobe.hats.includes('wf27_snowflake_beanie'), cash: S.cash - cash0, shrimp: (S.baitStock.shrimp || 0) - sh0, album: !!s.earned.wf27_winter_album, notInShop: T.list.every(m => !WINTER_FEST_2027_CONFIG.shopItems.some(i => i.id === (m.reward.cosmetic || m.reward.collection))) }; });
  ok('10. Turnuva: 20 hedef, 5000 final, erken alınamaz, her ödül bir kez, kupa ev dekoru, ödüller mağazada yok', r10.cnt === 20 && r10.last === 5000 && !r10.early && r10.n === 20 && !r10.again && r10.trophy && r10.beanie && r10.cash === 1400 && r10.shrimp === 5 && r10.album && r10.notInShop, r10);

  /* 11) günlük görevler + telafi + gün değişimi */
  const r11 = await p.evaluate(() => { const W = WinterFest, SE = SeasonalEvents; const s = W.st(); const Q = s.quests; W.Quests.refresh(); const day0 = Q.day, ids0 = Q.list.map(q => q.id);
    const types = new Set(Q.list.map(q => W.Quests.def(q.id).type)); const q0 = Q.list[0]; q0.p = W.Quests.def(q0.id).n - 0; q0.done = true; const sf0 = s.snowflakes; const c1 = W.Quests.claim(0); const c2 = W.Quests.claim(0); const gain = s.snowflakes - sf0;
    SE.debug.shift(86400000); W.Quests.refresh(); const day1 = Q.day, ids1 = Q.list.map(q => q.id);
    SE.debug.shift(4 * 86400000); W.Quests.refresh(); const bank = Q.bank; const m = W.Quests.useMakeup(); const len = Q.list.length;
    return { n: ids0.length, uniq: new Set(ids0).size, types: types.size, c1: c1.ok, c2: c2.ok, gain, newDay: day1 === day0 + 1 && JSON.stringify(ids1) !== JSON.stringify(ids0), bank, m: m.ok, len, pool: WINTER_FEST_2027_CONFIG.dailyQuests.pool.length, msLeft: SE.msToNextDay(W.ID) <= 86400000 }; });
  ok('11. Günlük 5 görev (havuz 30, çeşitli), ödül bir kez, TR 00.00\'da yenilenir, kaçırılan günler için en fazla 3 telafi', r11.n === 5 && r11.uniq === 5 && r11.types >= 4 && r11.c1 && !r11.c2 && r11.gain > 0 && r11.newDay && r11.bank === 3 && r11.m && r11.len === 6 && r11.pool === 30 && r11.msLeft, r11);

  /* 12) mağaza */
  const r12 = await p.evaluate(() => { const W = WinterFest; const s = W.st(); s.purchases = {}; const items = WINTER_FEST_2027_CONFIG.shopItems; const total = W.Shop.total();
    s.snowflakes = 100; const poor = W.Shop.buy('wf27_santa_hat'); s.snowflakes = total; let n = 0; for (const it of items) if (W.Shop.buy(it.id).ok) n++; const again = W.Shop.buy('wf27_santa_hat');
    const cash = S.cash; return { total, poor: poor.ok, n, again: again.ok, bal: s.snowflakes, owned: items.every(it => W.Cosmetics.owned(it.id)), cashSame: S.cash === cash, cats: [...new Set(items.map(i => i.category))].length }; });
  ok('12. Mağaza: 10 ürün kar tanesiyle; yetersiz bakiye reddedilir; tekrar satın alma yok; altın harcanmaz', r12.n === 10 && !r12.poor && !r12.again && r12.bal === 0 && r12.owned && r12.cashSame && r12.cats === 6, r12);

  /* 13) kozmetik entegrasyonu */
  const r13 = await p.evaluate(() => { const W = WinterFest; UI.openPanel('Wardrobe'); const wh = UI.panelEl.innerHTML; UI.closePanel(); UI.openPanel('Decor'); const dh = UI.panelEl.innerHTML; UI.closePanel();
    const place = () => { Cosmetics.placeDecor('floor', 'wf27_winter_rug'); const a = S.home.decor.floor; Cosmetics.placeDecor('floor', null); const b2 = S.home.decor.floor; Cosmetics.placeDecor('floor', 'winter_2027_golden_gift_decoration'); return [a, b2, S.home.decor.floor]; };
    const pl = place(); W.Cosmetics.setScarf(true); const scarf = S.player.scarf; W.Cosmetics.setRod(true); S.player.hat = 'wf27_santa_hat'; S.player.outfit = 'wf27_red_winter_coat';
    go('Home', {}); const [c, g] = mkCanvas(640, 360); Game.scene.render(g, 0.016); go('WinterBay', { spot: 1 }); Game.scene.render(g, 0.016); portraitPB(S.player);
    return { hatInWardrobe: wh.includes('wf27_santa_hat') && wh.includes('wf27_snowflake_beanie'), accSection: wh.includes('wf27Scarf') && wh.includes('wf27Rod'), floorInDecor: dh.includes('wf27_winter_rug'), pl, scarf, boat: S.cosmetics.boatColors.includes('wf27_holiday_boat') && S.cosmetics.boatColors.includes('wf27_aurora_boat_paint'), arrays: HATS.length + OUTFITS.length + DECOR.length }; });
  ok('13. Kozmetik: gardırop/dekor/tekne sistemlerinde; zemin yuvası yerleştir-kaldır-yeniden; atkı ve olta görünümü; çizim hatasız', r13.hatInWardrobe && r13.accSection && r13.floorInDecor && r13.pl[0] === 'wf27_winter_rug' && r13.pl[1] === null && r13.pl[2] === 'winter_2027_golden_gift_decoration' && r13.scarf && r13.boat, r13);
  const r13b = await p.evaluate(() => { const st = Save.pack(S); const s2 = JSON.parse(st); const fresh = newState({ name: 'X', body: 0, skin: 0, hair: 0, hairColor: 0, outfit: 'tisort', hat: 'none' }); const prev = S; S = fresh; UI.openPanel('Wardrobe'); const h = UI.panelEl.innerHTML; UI.closePanel(); UI.openPanel('Decor'); const d = UI.panelEl.innerHTML; UI.closePanel(); S = prev; return { hidden: !/wf27_|winter_2027/.test(h) && !/wf27_|winter_2027/.test(d), floorHidden: !d.includes(_t('wf27.slot_floor')) }; });
  ok('13b. Kazanılmamış etkinlik kozmetikleri gardırop/dekor listelerinde görünmez', r13b.hidden && r13b.floorHidden, r13b);

  /* 14) kayıt: kalıcılık, geriye uyumluluk, doğrulama */
  const r14 = await p.evaluate(() => { const W = WinterFest; const s = W.st(); const snap = JSON.stringify(s); const u = Save.unpack(Save.pack(S)); const same = u.ok && JSON.stringify(u.state.events.winter_fest_2027.tourney) === JSON.stringify(s.tourney);
    const old = JSON.parse(Save.pack(S)); delete old.state.events; old.checksum = hash32(JSON.stringify(old.state)); const u2 = Save.unpack(JSON.stringify(old));
    const prev = S; S = u2.state; const st2 = W.st(); const fresh = st2.snowflakes === 0 && st2.tree.points === 0 && Array.isArray(st2.quests.list); S = prev;
    const broken = JSON.parse(Save.pack(S)); broken.state.events.winter_fest_2027.snowflakes = -5; broken.state.events.winter_fest_2027.tree = null; broken.checksum = hash32(JSON.stringify(broken.state)); const u3 = Save.unpack(JSON.stringify(broken)); S = u3.state; const rep = W.st(); const repaired = rep.snowflakes === 0 && rep.tree.points === 0; S = prev;
    return { same, oldOk: u2.ok, fresh, u3: u3.ok, repaired, schema: s.schemaVersion, keys: Object.keys(JSON.parse(snap)).sort() }; });
  ok('14. Kayıt: etkinlik verisi kaydedilir; eski kayıt (etkinliksiz) yüklenir ve şema eklenir; bozuk alanlar onarılır', r14.same && r14.oldOk && r14.fresh && r14.u3 && r14.repaired && r14.schema === 1, r14);
  await p.evaluate(() => Save.now()); await p.reload(); await ready();
  const r14b = await p.evaluate(async () => { UI.A.continue.call(UI); await new Promise(r => setTimeout(r, 300)); const s = WinterFest.st(); return { pts: s.tourney.points, trophy: S.home.owned.includes('winter_2027_tournament_trophy'), coll: Object.keys(s.collection).length, purchases: Object.keys(s.purchases).length, scene: Game.sceneName }; });
  ok('14b. Uygulama yeniden açılınca: puan, ödüller, koleksiyon ve satın alımlar korunur; oyun normal sahnede açılır (etkinlik sahnesi kaydedilmez)', r14b.pts >= 5000 && r14b.trophy && r14b.coll === 7 && r14b.purchases === 10 && !/^Winter/.test(r14b.scene), r14b);

  /* 15) saat geri alma koruması */
  const r15 = await p.evaluate(() => { const SE = SeasonalEvents, W = WinterFest; const s = W.st(); const t0 = SE.now(W.ID); const d0 = SE.dayKey(W.ID); SE.debug.shift(-3 * 86400000); const t1 = SE.now(W.ID), d1 = SE.dayKey(W.ID); W.Quests.refresh(); const sameDay = s.quests.day === d0; SE.debug.shift(3 * 86400000); return { held: t1 >= t0 - 1000, d0, d1, sameDay, rb: s.clock.rollbacks }; });
  ok('15. Saat geri alınınca zaman geri gitmez (görevler yeniden üretilmez); geri alma sayılır', r15.held && r15.d1 === r15.d0 && r15.sameDay && r15.rb >= 1, r15);

  /* 16) etkinlik sonu */
  const r16 = await p.evaluate(async () => { const SE = SeasonalEvents, W = WinterFest; const s = W.st(); go('WinterBay', { spot: 0 }); W.debug.end(); W.tick(); await new Promise(r => setTimeout(r, 50));
    const scene = Game.sceneName, gate = TOWN_DOORS.some(d => d.id === 'winter_gate'); const pts = s.tourney.points, sf = s.snowflakes;
    const rec = W.Fish.record('winter_snowflake_fish', Selector.rollSize('winter_snowflake_fish'), 'wf27_frozen_pier'); W.Tree.add(5); const pc = { spotId: 'wf27_north_star_waters', fish: 'winter_aurora_fish' }; W.Fish.onBite(pc);
    const shopOpen = SE.shopOpen(W.ID); s.tourney.claimed = {}; const claim = W.Tourney.claim(100).ok; const vis = W.visible(); go('Town', {}); const hub = !!document.querySelector('#bottom [data-p=WinterFest]');
    W.debug.close(); const shopClosed = !SE.shopOpen(W.ID); const kept = S.home.owned.includes('winter_2027_tournament_trophy') && Object.keys(s.collection).length === 7;
    go('Town', {}); const hub2 = !!document.querySelector('#bottom [data-p=WinterFest]'); W.debug.clear();
    return { scene, gate, noGain: rec.pts === 0 && s.tourney.points >= pts && s.snowflakes === sf + 30, noGift: pc.fish === 'winter_aurora_fish', shopOpen, claim, vis, hub, shopClosed, kept, hub2 }; });
  ok('16. Etkinlik bitince: oyuncu güvenle limana döner, kapı kapanır, yeni puan/kar/hediye yok; mağaza ve alınmamış ödüller ayrı tarihe kadar açık; kazanılanlar kalır', r16.scene === 'Town' && !r16.gate && r16.noGain && r16.noGift && r16.shopOpen && r16.claim && r16.hub && r16.shopClosed && r16.kept && !r16.hub2, r16);

  /* 17) gerçek tarihler (zorlama yok) */
  const r17 = await p.evaluate(() => { const SE = SeasonalEvents, ID = 'winter_fest_2027', C = WINTER_FEST_2027_CONFIG; const real = C.enabled; C.enabled = true; const st = t => { SE.debug.reset(); SE.debug.shift(Date.parse(t) - Date.now()); const s = SE.REG[ID]; const S0 = S; S = JSON.parse(JSON.stringify(S0)); delete S.events; const r = SE.status(ID); S = S0; return r; };
    const r = [st('2026-12-23T23:59:00+03:00'), st('2026-12-24T00:00:30+03:00'), st('2027-01-07T23:59:00+03:00'), st('2027-01-08T00:00:30+03:00'), st('2027-01-15T00:00:30+03:00')]; SE.debug.reset(); C.enabled = real;
    const dk = SE.dayKey(ID, Date.parse('2026-12-25T00:00:00+03:00')) - SE.dayKey(ID, Date.parse('2026-12-24T23:59:59+03:00')); return { r, dk }; });
  ok('17. Tarihler (TR saati): 24.12.2026 başlar, 08.01.2027 00.00 biter, mağaza 15.01\'e kadar; gün TR 00.00\'da döner', JSON.stringify(r17.r) === '["upcoming","active","active","ended","closed"]' && r17.dk === 1, r17);

  /* 18) altı dil: eksik anahtar yok */
  const r18 = await p.evaluate(() => { WinterFest.debug.enable(); const bad = []; for (const l of I18N.LANGS.map(x => x.code)) { I18N.setLang(l, { noSave: true, silent: true }); for (const pn of ['WinterFest', 'WF27Tree', 'WF27Tourney', 'WF27Quests', 'WF27Shop', 'WF27Gifts', 'WF27Collection']) { UI.openPanel(pn); const h = UI.panelEl.innerText; if (/wf27\.[a-z]/.test(h)) bad.push(l + ':' + pn + ':' + (h.match(/wf27\.[a-z_.]+/) || [])[0]); } UI.closePanel(); } I18N.setLang('tr', { noSave: true, silent: true }); WinterFest.debug.clear(); return bad; });
  ok('18. Altı dilde etkinlik ekranları eksiksiz (çevrilmemiş anahtar yok)', r18.length === 0, r18);

  ok('19. Sayfa/çizim hatası yok', errs.length === 0, errs.slice(0, 5));
  fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'reports/winter_fest.json'), JSON.stringify(out, null, 1));
  console.log(fail ? `✘ ${fail} başarısız` : '✔ Winter Fest: tümü geçti'); await b.close(); server.close && server.close(); process.exit(fail ? 1 : 0);
})();
