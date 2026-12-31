// İçerik kayıtları doğrudan GDD tablolarıyla karşılaştırılır.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as D from '../../src/content/data.js'; import { keys, raw, dupes, hasKey } from '../../src/i18n/index.js';
import { getMap } from '../../src/world/maps.js'; import { newState } from '../../src/domain/state.js';
const tr = Object.fromEntries(keys().map((k) => [k, raw('tr', k)])), en = Object.fromEntries(keys().map((k) => [k, raw('en', k)]));
const md = readFileSync(new URL('../../docs/GDD.md', import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|').slice(1, -1).map((s) => s.trim()));
const row = (id) => md.filter((r) => r[0] === id || r[0].startsWith(id + ' /'));
const n = (o) => Object.keys(o).length;
test('içerik sayıları GDD hedefiyle birebir', () => {
  const E = D.EXPECTED;
  assert.deepEqual({ recipes: n(D.RECIPES), crops: n(D.CROPS), fish: n(D.FISH), baseItems: D.BASE_ITEM_IDS.length, seeds: D.SEED_IDS.length, furniture: n(D.FURNITURE), functional: D.FUNCTIONAL_IDS.length, decor: D.DECOR_IDS.length, profiles: n(D.PROFILES), regulars: n(D.REGULARS), stories: Object.values(D.REGULARS).reduce((s, r) => s + r.storyNodes.length, 0), quests: n(D.QUESTS), events: n(D.EVENTS), festivals: n(D.FESTIVALS), achievements: n(D.ACHIEVEMENTS), maps: D.MAP_IDS.length, ranks: D.RANKS.length, chapters: D.CHAPTERS.length, staff: n(D.STAFF) }, E);
});
test('48 tarif: girdi, istasyon, odun, süre, porsiyon GDD tablosuyla aynı', () => {
  for (const r of Object.values(D.RECIPES)) {
    const g = row(r.id).find((x) => /pot|prep|oven|grill|drinks/.test(x[3])); assert.ok(g, r.id);
    assert.equal(g[3], r.stationId, r.id); assert.equal(g[4], `${r.fuelUnits}/${r.cookSec}/${r.portions}`, r.id);
    assert.deepEqual(g[2].split(/[ ,]+/).sort(), r.ingredients.map((i) => i.itemId + i.qty).sort(), r.id);
    if (/^R\d/.test(g[5])) assert.equal(+g[5][1], r.unlock.rank, r.id); else assert.equal(parseInt(g[5], 10), r.unlock.minPaid, r.id);
    if (parseFloat(g[6])) assert.equal(parseFloat(g[6].replace(/[^0-9.]/g, '')), r.price, r.id);
  }
});
test('her tarif kârlı: porsiyon fiyatı × porsiyon > malzeme + odun', () => { for (const r of Object.values(D.RECIPES)) { const c = r.ingredients.reduce((s, i) => s + D.ITEMS[i.itemId].buyPrice * i.qty, 0) + r.fuelUnits * D.ITEMS.wood.buyPrice; assert.equal(c, r.cost, r.id); assert.ok(r.price * r.portions >= c * 1.3, r.id); } });
test('tarif malzemeleri, tarifin açıldığı derecede satın alınabilir', () => { for (const r of Object.values(D.RECIPES)) for (const i of r.ingredients) assert.ok(D.ITEMS[i.itemId].unlockRank <= r.unlock.rank, `${r.id}:${i.itemId}`); });
test('ürün, balık, mobilya, personel, müdavim ve pano satırları GDD ile aynı', () => {
  for (const c of Object.values(D.CROPS)) { const g = row(c.id).find((x) => x.length >= 6 && /^\d+$/.test(x[1])); assert.ok(g, c.id); assert.deepEqual([+g[1], +g[2], +g[3]], [c.seedPrice, c.wateredNights, c.yield], c.id); assert.equal(+g[5][1], c.unlockRank, c.id); }
  for (const f of Object.values(D.FISH)) assert.ok(md.some((r) => r[0] === f.locationId && r[1].includes(`${f.id} ${f.weight}`)), f.id);
  for (const f of Object.values(D.FURNITURE)) { const g = row(f.id)[0]; assert.ok(g, f.id); if (!f.rewardOnly) assert.equal(parseInt(g[2], 10), f.price, f.id); }
  for (const s of Object.values(D.STAFF)) { const g = row(s.id)[0]; assert.deepEqual([g[1], +g[2], +g[3]], ['R' + s.rank, s.hire, s.wage], s.id); }
  for (const r of Object.values(D.REGULARS)) { const g = row(r.id)[0]; assert.equal(g[1], 'R' + r.rank, r.id); }
  for (const q of Object.values(D.QUESTS)) { const g = row(q.id).find((x) => /^R\d/.test(x[1])); assert.ok(g, q.id); assert.equal(+g[1][1], q.rank, q.id); assert.equal(parseInt(g[3], 10), q.gold, q.id); }
  for (const e of Object.values(D.EVENTS)) { const g = row(e.id)[0]; assert.ok(g, e.id); assert.equal(parseInt(g[2], 10) || 0, e.gold || 0, e.id); }
});
test('TR ve EN metinleri: aynı anahtarlar, boş yok, içerik adları tam', () => {
  const a = Object.keys(tr); assert.deepEqual(dupes, []); assert.ok(a.length > 1000);
  for (const k of a) { assert.ok(String(tr[k] || '').trim(), 'tr ' + k); assert.ok(String(en[k] || '').trim(), 'en ' + k); const v = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join(); assert.equal(v(tr[k]), v(en[k]), 'değişkenler ' + k); }
  for (const src of [D.ITEMS, D.RECIPES, D.FURNITURE, D.REGULARS, D.PROFILES, D.STAFF, D.EVENTS, D.FESTIVALS, D.QUESTS, D.ACHIEVEMENTS, D.UPGRADES]) for (const x of Object.values(src)) for (const k of [x.nameKey, x.descKey]) if (k) assert.ok(hasKey(k), 'eksik ' + k);
  for (const r of Object.values(D.REGULARS)) for (const s of r.storyNodes) assert.ok(a.some((k) => k.startsWith(s)), s);
});
test('metinlerde emoji ve yer tutucu yok', () => { for (const d of [tr, en]) for (const [k, v] of Object.entries(d)) { assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(v), k); assert.ok(!/lorem|TODO|coming soon|çok yakında|placeholder/i.test(v), k); } });
test('6 harita: kapılar karşılıklı, varış noktaları yürünebilir, 5 restoran görünümü', () => {
  for (let exp = 0; exp <= 4; exp++) { const S = newState(1); S.exp = exp; S.layoutRev++; for (const id of D.MAP_IDS) { const m = getMap(id, S); assert.ok(m.w > 10 && m.h > 10); for (const p of m.portals) { const o = getMap(p.to, S); assert.ok(o.portals.some((q) => q.to === id), `${id}->${p.to}`); const sp = o.spawn[id]; assert.ok(sp && !o.solid[sp[1] * o.w + sp[0]], `${p.to} varış ${id}`); } } }
});
