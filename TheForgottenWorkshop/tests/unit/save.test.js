import { describe, it, expect } from 'vitest';
import { SaveManager, checksumOf } from '../../src/save/saveManager.js';
import { MemoryBackend, LocalStorageBackend, probeBackend } from '../../src/save/backends.js';
import { createProfile, validateProfile, normalizeSettings } from '../../src/save/profile.js';
import { migratePayload } from '../../src/save/migrations.js';
import { createRun } from '../../src/core/runState.js';
import legacy from '../fixtures/save_schema0.json';

const mk = async (backend = new MemoryBackend()) => {
  const sm = new SaveManager({ backends: [backend], schemaVersion: 7, contentVersion: 'test', validatePayload: validateProfile });
  await sm.init();
  return sm;
};
const profileWithRun = (seed = 'SAVE-1') => { const p = createProfile(1); p.run = createRun({ seed, now: 1 }); return p; };

describe('SaveManager A/B', () => {
  it('alternates slots with monotonic revisions and loads the newest', async () => {
    const sm = await mk();
    const p = profileWithRun();
    const r1 = await sm.save(p); p.run.pose.facing = (p.run.pose.facing + 1) % 4;
    const r2 = await sm.save(p);
    const r3 = await sm.save(p);
    expect([r1.slot, r2.slot, r3.slot]).toEqual(['slotA', 'slotB', 'slotA']);
    expect([r1.revision, r2.revision, r3.revision]).toEqual([1, 2, 3]);
    const sm2 = new SaveManager({ backends: [sm.backend], schemaVersion: 7, contentVersion: 'test', validatePayload: validateProfile });
    await sm2.init();
    const l = await sm2.load();
    expect(l.status).toBe('ok');
    expect(l.revision).toBe(3);
    expect(l.payload.run.pose).toEqual(p.run.pose);
  });

  it('falls back to the previous valid slot when the newest is corrupt (no silent wipe)', async () => {
    const be = new MemoryBackend();
    const sm = await mk(be);
    const p = profileWithRun();
    await sm.save(p);
    const keep = JSON.parse(JSON.stringify(p));
    p.run.stats.steps = 99;
    const r2 = await sm.save(p);
    await be.set(sm.key(r2.slot), (await be.get(sm.key(r2.slot))).replace('"steps":99', '"steps":98'));
    const l = await (await mk(be)).load();
    expect(l.status).toBe('recovered');
    expect(l.revision).toBe(1);
    expect(l.payload.run.stats.steps).toBe(keep.run.stats.steps);
    expect(l.errors.join()).toMatch(/checksum/);
  });

  it('reports corrupt (not empty) when both slots are invalid, keeping raw data', async () => {
    const be = new MemoryBackend();
    const sm = await mk(be);
    await sm.save(profileWithRun());
    await sm.save(profileWithRun());
    await sm.corruptSlot('slotA');
    await be.set(sm.key('slotB'), 'not json');
    const l = await (await mk(be)).load();
    expect(l.status).toBe('corrupt');
    expect(await be.get(sm.key('slotB'))).toBe('not json');
  });

  it('read-back failure leaves the previous save as latest', async () => {
    class Lying extends MemoryBackend { constructor() { super(); this.lie = false; } async get(k) { const v = await super.get(k); return this.lie && k.includes('slotB') ? v.slice(0, -5) : v; } }
    const be = new Lying();
    const sm = await mk(be);
    const p = profileWithRun();
    await sm.save(p);
    be.lie = true;
    const r = await sm.save(p);
    expect(r.ok).toBe(false);
    expect(r.error).toBe('readback');
    expect(sm.revision).toBe(1);
    expect(sm.latestSlot).toBe('slotA');
  });

  it('coalesces rapid saves and serializes writes', async () => {
    const sm = await mk();
    const p = profileWithRun();
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => { p.run.stats.steps = i; return sm.save(p); }));
    expect(results.every((r) => r.ok)).toBe(true);
    const l = await sm.load();
    expect(l.payload.run.stats.steps).toBe(9);
    expect(sm.revision).toBeLessThanOrEqual(10);
  });

  it('rejects invalid payloads before writing', async () => {
    const sm = await mk();
    const bad = profileWithRun(); bad.run.pose.x = 999;
    const r = await sm.save(bad);
    expect(r.ok).toBe(false);
    expect(sm.revision).toBe(0);
  });

  it('export -> import round-trips; invalid import does not touch storage', async () => {
    const be = new MemoryBackend();
    const sm = await mk(be);
    const p = profileWithRun('EXP-1');
    await sm.save(p);
    const text = sm.exportText(p);
    const ok = sm.parseImport(text);
    expect(ok.ok).toBe(true);
    expect(ok.payload.run.seed).toBe('EXP-1');
    const snapshot = JSON.stringify([...be.store.entries()]);
    for (const bad of ['', 'garbage', '{"magic":"NOPE"}', text.replace('"EXP-1"', '"EXP-2"'), JSON.stringify({ ...JSON.parse(text), schema: 99 })]) {
      expect(sm.parseImport(bad).ok).toBe(false);
    }
    expect(JSON.stringify([...be.store.entries()])).toBe(snapshot);
  });

  it('migrates schema 0 saves (fixture) through every step to schema 7 (Phase 06.1 six-counter pool)', async () => {
    const be = new MemoryBackend();
    const env = { magic: 'TFW-SAVE', schema: 0, content: 'p00', revision: 4, savedAt: 0, checksum: checksumOf(legacy), payload: legacy };
    await be.set('profile:slotA', JSON.stringify(env));
    const sm = await mk(be);
    const l = await sm.load();
    expect(l.status).toBe('ok');
    expect(l.migratedFrom).toBe(0);
    expect(l.payload.settings.lang).toBe('tr');
    expect(l.payload.run.pose.facing).toBe(1);
    expect(l.payload.materials.ornament).toBe(3); // profile-level legacy counters (Phase 00)
    expect(l.payload.materials.decoration).toBeUndefined();
    expect(Object.keys(l.payload.run.materials).sort()).toEqual(['cloth', 'mechanism', 'metal', 'ornament', 'stuffing', 'wood']);
    expect(l.payload.run.v).toBe(7);
    expect(validateProfile(l.payload)).toEqual([]);
    expect(() => migratePayload({}, 0, 8)).toThrow(/No migration/); // beyond the newest schema (7) there is no step
  });

  it('localStorage backend + probe work with a Storage-like object', async () => {
    const mem = new Map();
    const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
    const be = new LocalStorageBackend(storage);
    expect(await probeBackend(be)).toBe(true);
    const broken = new LocalStorageBackend({ getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} });
    expect(await probeBackend(broken)).toBe(false);
    const sm = new SaveManager({ backends: [broken, be], schemaVersion: 7, contentVersion: 't', validatePayload: validateProfile });
    const st = await sm.init();
    expect(st.backend).toBe('localStorage');
  });

  it('normalizes settings into safe ranges', () => {
    const s = normalizeSettings({ masterVolume: 7, textScale: 3, animSpeed: 5, quality: 'ultra', lang: 'de' });
    expect(s).toMatchObject({ masterVolume: 1, textScale: 1, animSpeed: 1, quality: 'auto', lang: 'auto' });
  });
});

describe('Phase 01 -> Phase 02 save migration (real exported Phase 01 save)', () => {
  it('a real Phase 01 export imports into schema 7 (Phase 02 starter deck at migration time, empty material pool), keeping pose/fog/objectives', async () => {
    const fs = await import('node:fs');
    const text = fs.readFileSync('tests/fixtures/save_phase01_export.json', 'utf8');
    const env = JSON.parse(text);
    expect(env.schema).toBe(1);
    const sm = await mk();
    const r = sm.parseImport(text);
    expect(r.ok).toBe(true);
    expect(r.migratedFrom).toBe(1);
    const run = r.payload.run;
    expect(run.v).toBe(7); // Phase 06.1: schema 7 (migrations chain through 6->7)
    expect(run.inventory).toBeUndefined(); // Satchel removed
    expect(Object.values(run.materials).every((n) => n === 0)).toBe(true); // nothing granted
    expect(run.pendingLoot).toBeUndefined();
    // Saves created before Phase 03 keep the deck they were migrated with (Phase 02 starter).
    expect(run.deck.map((c) => c.defId)).toEqual(['tl_snip', 'tl_snip', 'tl_snip', 'tl_snip', 'tl_patch', 'tl_patch', 'tl_patch', 'tl_patch', 'tl_running_stitch', 'tl_stitch_doll']);
    expect(run.nextUid).toBe(11);
    expect(run.combat).toBe(null);
    expect(run.ledgers.rewards).toEqual({});
    expect(run.pose).toEqual(env.payload.run.pose);
    expect(run.fog).toEqual(env.payload.run.fog);
    expect(run.ledgers.objectives).toEqual(env.payload.run.ledgers.objectives);
    expect(validateProfile(r.payload)).toEqual([]);
    // and it is playable: the migrated run can enter combat
    const { GameController } = await import('../../src/core/commands.js');
    const { EventBus } = await import('../../src/core/events.js');
    const ctl = new GameController({ run, events: new EventBus() });
    expect(ctl.dispatch('turn_left').ok).toBe(true);
  });
});

describe('Phase 02 -> Phase 03 save migration (real exports produced by the v0.2.0 code)', () => {
  const load = async (name) => {
    const fs = await import('node:fs');
    const text = fs.readFileSync(`tests/fixtures/${name}`, 'utf8');
    const sm = await mk();
    return { env: JSON.parse(text), r: sm.parseImport(text) };
  };
  it('an ACTIVE Phase 02 combat resumes in Phase 06.1: same piles/HP/intents, intact mechanisms, no salvage, nextTurn + card RNG added', async () => {
    const { env, r } = await load('save_phase02_midcombat_export.json');
    expect(env.schema).toBe(2);
    expect(env.payload.run.combat.status).toBe('active');
    expect(r.ok).toBe(true);
    expect(r.migratedFrom).toBe(2);
    const run = r.payload.run, old = env.payload.run.combat, c = run.combat;
    expect(run.v).toBe(7);
    expect(c.piles).toEqual(old.piles); // nothing re-dealt or refilled
    expect(c.enemies.map((e) => [e.uid, e.hp, e.block, e.intent?.moveId])).toEqual(old.enemies.map((e) => [e.uid, e.hp, e.block, e.intent?.moveId]));
    expect(c.player.nextTurn).toEqual({ draw: 0, energy: 0 });
    expect(c.salvage).toBeUndefined();
    expect(c.rng.card).toBeTruthy();
    for (const e of c.enemies) {
      expect(e.parts).toBeUndefined();
      expect(e.mechs.length).toBe(1); // normal enemy: exactly one mechanism
      expect(e.mechs.every((m) => m.state === 'active')).toBe(true);
      expect(e.salvage).toBe(0);
    }
    expect(r.payload.notices.some((n) => n.id === 'schema7' && n.combat)).toBe(true); // one-time compatibility notice
    expect(validateProfile(r.payload)).toEqual([]);
    // still playable through the Phase 06.1 pipeline (single enemy target)
    const { GameController, CMD } = await import('../../src/core/commands.js');
    const { EventBus } = await import('../../src/core/events.js');
    const ctl = new GameController({ run, events: new EventBus() });
    c.player.energy = 3;
    const snip = c.piles.hand.find((u) => c.cards[u].defId === 'tl_snip');
    if (snip) {
      const e = c.enemies.find((x) => x.alive); const hp0 = e.hp + e.block;
      expect(ctl.dispatch(CMD.PLAY_CARD, { uid: snip, target: e.uid }).ok).toBe(true);
      expect(e.hp + e.block).toBeLessThan(hp0);
    }
    expect(ctl.dispatch(CMD.END_TURN).ok).toBe(true);
  });
  it('a pending Phase 02 card reward stays claimable exactly once; materials record is "none" (no retroactive loot)', async () => {
    const { env, r } = await load('save_phase02_pending_reward_export.json');
    expect(env.payload.run.pending.kind).toBe('card_offer');
    const run = r.payload.run;
    expect(run.pending.kind).toBe('combat');
    expect(run.pending.options).toEqual(env.payload.run.pending.options);
    expect(run.pending.materials.state).toBe('none');
    const { GameController, CMD } = await import('../../src/core/commands.js');
    const { EventBus } = await import('../../src/core/events.js');
    const ctl = new GameController({ run, events: new EventBus() });
    const deck0 = run.deck.length;
    expect(ctl.dispatch(CMD.CHOOSE_REWARD, { index: 1 }).ok).toBe(true);
    expect(run.deck.length).toBe(deck0 + 1);
    expect(run.deck.at(-1).defId).toBe(env.payload.run.pending.options[1]);
    expect(ctl.dispatch(CMD.CHOOSE_REWARD, { index: 0 }).ok).toBe(false);
    expect(run.pendingLoot).toBeUndefined();
  });
});

describe('Phase 06 -> Phase 06.1 save migration (real export produced by the v0.6.0 code)', () => {
  it('quality materials -> six counters at value (no loss, no grant); equipment -> categories; modules -> branch or refund; Bound Cards kept once; combat mapped', async () => {
    const fs = await import('node:fs');
    const text = fs.readFileSync('tests/fixtures/save_phase06_workshop_export.json', 'utf8');
    const env = JSON.parse(text);
    expect(env.schema).toBe(6);
    const old = env.payload.run;
    const sm = await mk();
    const r = sm.parseImport(text);
    expect(r.ok).toBe(true);
    expect(r.migratedFrom).toBe(6);
    const run = r.payload.run;
    expect(run.v).toBe(7);
    expect(run.inventory).toBeUndefined();
    // value: Damaged x1, Intact x2, Pristine x3 (data: materials.json legacyQualityValue) + recorded refunds
    const QV = { damaged: 1, intact: 2, pristine: 3 };
    const expected = { cloth: 0, stuffing: 0, wood: 0, metal: 0, mechanism: 0, ornament: 0 };
    for (const s of old.inventory.slots.filter(Boolean)) { const [m, q] = s.mat.split('_'); expected[m] += s.qty * QV[q]; }
    for (const l of (old.pendingLoot || [])) for (const b of l.bundle || []) { const [m, q] = (b.mat || '').split('_'); if (m) expected[m] += b.qty * QV[q]; }
    for (const ref of run.legacy.toSchema7.refunded) for (const l of ref.lines) expected[l.material] += l.qty;
    expect(run.materials).toEqual(expected);
    // equipment: one per category, nothing silently lost (every old product placed or refunded)
    const w = run.workshop;
    expect(Object.keys(w.equipment).sort()).toEqual(['main_tool', 'mechanism', 'protection']);
    const oldProducts = Object.values(old.workshop.items).filter((x) => x.kind !== 'module').length;
    expect(run.legacy.toSchema7.placed.length + run.legacy.toSchema7.refunded.filter((x) => !x.why.startsWith('module:')).length).toBe(oldProducts);
    const oldModules = Object.values(old.workshop.items).filter((x) => x.kind === 'module').length;
    expect(run.legacy.toSchema7.modules.length).toBe(oldModules);
    // Bound Cards: same uid/defId/upgrade, exactly once, only for equipped items
    const oldBound = old.deck.filter((c) => c.bound);
    for (const c of oldBound) expect(run.deck.filter((x) => x.uid === c.uid)).toHaveLength(Object.values(w.equipment).includes(c.bound) ? 1 : 0);
    expect(new Set(run.deck.map((c) => c.uid)).size).toBe(run.deck.length);
    // deck ids / upgrades kept for normal cards
    expect(run.deck.filter((c) => !c.bound).map((c) => [c.uid, c.defId, c.upgrade])).toEqual(old.deck.filter((c) => !c.bound).map((c) => [c.uid, c.defId, c.upgrade]));
    // active combat mapped: HP / piles / intents kept, parts -> mechanisms, untouched parts give no salvage
    const c = run.combat, oc = old.combat;
    expect(c.piles).toEqual(oc.piles);
    expect(c.enemies.map((e) => [e.uid, e.hp, e.block])).toEqual(oc.enemies.map((e) => [e.uid, e.hp, e.block]));
    for (const e of c.enemies) { expect(e.parts).toBeUndefined(); expect(e.mechs.length).toBeGreaterThan(0); }
    expect(c.enemies.reduce((n, e) => n + e.salvage, 0)).toBe(oc.enemies.reduce((n, e) => n + (e.parts || []).filter((p) => p.state === 'broken' || p.state === 'removed').length, 0));
    expect(r.payload.notices.some((n) => n.id === 'schema7' && n.combat)).toBe(true);
    expect(validateProfile(r.payload)).toEqual([]);
    // still playable
    const { GameController, CMD } = await import('../../src/core/commands.js');
    const { EventBus } = await import('../../src/core/events.js');
    const ctl = new GameController({ run, events: new EventBus() });
    expect(ctl.dispatch(CMD.END_TURN).ok).toBe(true);
  });
});
