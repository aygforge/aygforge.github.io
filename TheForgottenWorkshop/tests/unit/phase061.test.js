// Phase 06.1 production contracts: single enemy target, mechanisms, bounded Smart Salvage, six-material
// pool, 3-op Workshop (craft / upgrade / recycle), three equipment categories + specializations,
// Mechanism Belt, enemy Blueprints, boss transition, onboarding v2, events, guided generator, hidden seed.
// Test fixtures write materials / energy directly ONLY to exercise a service contract; they are never a
// gameplay path.
import { describe, it, expect } from 'vitest';
import { createRun, validateRun, runTopology } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { startCombat, playCard, endTurn, validatePlay, validateConsumable, useConsumable } from '../../src/combat/combatService.js';
import { previewPlay } from '../../src/combat/preview.js';
import { getEnemyDef, ENEMY_DEFS } from '../../src/enemies/enemyRegistry.js';
import { selectMechanism, salvageCap, mechDefs, isMoveDisabled } from '../../src/salvage/mechanismRules.js';
import { offerCombatReward, computeBattleLoot, claimCache, openCache } from '../../src/combat/rewardAuthority.js';
import { BLUEPRINTS, PRODUCTS, RECIPES, MODULE_CONVERSION, CATEGORIES, getProduct, blueprintsFor } from '../../src/workshop/workshopData.js';
import * as WS from '../../src/workshop/workshopService.js';
import { MATERIAL_TYPES, createPool, addBundle, spendBundle } from '../../src/inventory/materialPool.js';
import { EVENT_DEFS, openEvent, chooseEvent, eventOptionPreview } from '../../src/rooms/roomService.js';
import { advanceTutorial, shouldStartTutorial, TUTORIAL_STEPS, TUTORIAL_VERSION } from '../../src/ui/combatTutorial.js';
import { showTechnicalSeed } from '../../src/core/visibility.js';
import { accountCards, validateContent } from '../../src/core/contentValidator.js';

const CH = (id) => getCharacter(id);
function fight(charId = 'tailor', enc = 'sh_e01', seed = 'P061') {
  const run = createRun({ seed, character: charId, now: 1 });
  const events = new EventBus();
  const ctl = new GameController({ run, events });
  startCombat(run, CH(charId), { roomId: 'r_t', encounterId: enc, entryPose: { ...run.pose } });
  return { run, c: run.combat, ch: CH(charId), ctl, events };
}
function hand(s, defId) {
  const uid = `t${Object.keys(s.c.cards).length}`;
  s.c.cards[uid] = { uid, defId, upgrade: 0, costMod: 0 };
  s.c.piles.hand.push(uid);
  return uid;
}
const front = (c) => c.enemies.find((e) => e.alive);
const fill = (run, n = 40) => { for (const m of MATERIAL_TYPES) run.materials[m] = n; };
const atWorkshop = (run) => { const ws = runTopology(run).rooms.find((r) => r.kind === 'workshop'); run.pose = { x: ws.x, y: ws.y, facing: 0 }; return ws; };

describe('single enemy target', () => {
  it('cards target an EnemyInstance UID; a part id is not part of the contract; dead/unknown targets are rejected', () => {
    const s = fight('tailor', 'sh_e03');
    const [a, b] = s.c.enemies;
    const snip = hand(s, 'tl_snip');
    expect(validatePlay(s.run, s.ch, snip, null).reason).toBe('needs_target');
    expect(validatePlay(s.run, s.ch, snip, 'nope').ok).toBe(false);
    expect(validatePlay(s.run, s.ch, snip, a.uid).ok).toBe(true);
    b.alive = false; b.hp = 0;
    expect(validatePlay(s.run, s.ch, snip, b.uid).ok).toBe(false);
    // the command ignores any legacy part field: the enemy is the only target
    const hp0 = a.hp + a.block;
    expect(s.ctl.dispatch(CMD.PLAY_CARD, { uid: snip, target: a.uid, part: 'a.legacy_part' }).ok).toBe(true);
    expect(a.hp + a.block).toBeLessThan(hp0);
  });
  it('a card whose only effect cannot apply (disrupt with no disruptable mechanism) is unplayable on that enemy', () => {
    const s = fight('tailor', 'sh_e01');
    const e = front(s.c);
    const pry = hand(s, 'cr_pry_open'); // disrupt only
    expect(validatePlay(s.run, s.ch, pry, e.uid).ok).toBe(true);
    for (const m of e.mechs) m.state = 'disabled';
    const v = validatePlay(s.run, s.ch, pry, e.uid);
    expect(v.ok).toBe(false);
    expect(v.reason).toBe('no_effect');
  });
});

describe('mechanisms', () => {
  it('normal enemies have 1, the elite 2, the boss 3–4, supports 0', () => {
    for (const d of ENEMY_DEFS.values()) {
      const n = mechDefs(d.id).length;
      if (d.role === 'support') expect(n, d.id).toBe(0);
      else if (d.role === 'elite') expect(n, d.id).toBe(2);
      else if (d.role === 'boss') expect(n >= 3 && n <= 4, d.id).toBe(true);
      else expect(n, d.id).toBe(1);
      for (const m of d.mechanisms || []) { expect(m.layer, `${d.id}.${m.id} visual layer`).toBeTruthy(); expect(m.locName || m.id).toBeTruthy(); }
    }
  });
  it('selection is deterministic: intent-linked first, then priority, then stable id; preview and commit pick the same one', () => {
    const s = fight('clockmaker', 'sh_elite_captain');
    const cap = s.c.enemies.find((e) => e.defId === 'toy_captain');
    const a = selectMechanism(cap), b = selectMechanism(JSON.parse(JSON.stringify(cap)));
    expect(a.mech.mid).toBe(b.mech.mid);
    const links = (a.def.links || []);
    if (cap.intent && cap.mechs.some((m) => (getEnemyDef(cap.defId).mechanisms.find((d) => d.id === m.mechId).links || []).includes(cap.intent.moveId))) expect(links).toContain(cap.intent.moveId);
    s.c.player.energy = 9;
    const uid = hand(s, 'cr_pry_open');
    const pv = previewPlay(s.run, s.ch, uid, cap.uid);
    const pm = pv.enemies.find((x) => x.uid === cap.uid).mechs[0];
    expect(pm.mid).toBe(a.mech.mid);
    expect(playCard(s.run, s.ch, uid, cap.uid).ok).toBe(true);
    expect(cap.mechs.find((m) => m.mid === pm.mid).state).toBe(pm.to);
  });
  it('disrupt -> disrupted for N enemy actions, then recovers; a second disruption while disrupted disables it (normal enemy)', () => {
    const s = fight('tailor', 'sh_e02'); // wooden sentry: shield
    const e = front(s.c);
    s.c.player.energy = 9;
    playCard(s.run, s.ch, hand(s, 'cr_pry_open'), e.uid);
    expect(e.mechs[0].state).toBe('disrupted');
    playCard(s.run, s.ch, hand(s, 'cr_pry_open'), e.uid);
    expect(e.mechs[0].state).toBe('disabled');
    // a disabled mechanism really changes behaviour (its modifiers apply) and never comes back by itself
    for (let i = 0; i < 3 && s.c.status === 'active'; i++) { s.run.player.hp = s.run.player.maxHp; endTurn(s.run, s.ch); }
    expect(e.mechs[0].state).toBe('disabled');
  });
  it('boss protection: no permanent disable in phase 1, at most 2 disabled at once; the boss keeps acting with everything impaired', () => {
    const s = fight('clockmaker', 'sh_boss_keeper');
    const boss = s.c.enemies.find((e) => e.defId === 'grand_toy_keeper');
    s.c.player.energy = 99;
    for (let i = 0; i < 4; i++) playCard(s.run, s.ch, hand(s, 'cr_pry_open'), boss.uid);
    expect(boss.mechs.filter((m) => m.state === 'disabled').length).toBe(0); // phase 1: disrupt only
    boss.phase = 2;
    for (let i = 0; i < 12; i++) { const u = hand(s, 'cr_pry_open'); if (validatePlay(s.run, s.ch, u, boss.uid).ok) playCard(s.run, s.ch, u, boss.uid); }
    expect(boss.mechs.filter((m) => m.state === 'disabled').length).toBeLessThanOrEqual(2);
    // fallback: with every mechanism impaired the boss still has a legal intent and acts
    s.run.player.hp = 999; s.run.player.maxHp = 999;
    const r = endTurn(s.run, s.ch);
    expect(r.ok !== false).toBe(true);
    expect(boss.alive && boss.intent).toBeTruthy();
  });
  it('a disabled mechanism disables its linked move (intent is re-planned)', () => {
    for (const d of ENEMY_DEFS.values()) {
      for (const m of d.mechanisms || []) {
        for (const mod of m.disabled || []) {
          if (mod.type !== 'disableMove') continue;
          const enemy = { defId: d.id, mechs: [{ mid: 'x', mechId: m.id, state: 'disabled' }] };
          expect(isMoveDisabled(enemy, mod.move), `${d.id}.${m.id}`).toBe(true);
        }
      }
    }
  });
});

describe('bounded Smart Salvage + exact-once rewards', () => {
  it('salvage is capped per enemy (cap = bonus table size), supports have 0, preview shows the cap', () => {
    const s = fight('carver', 'sh_e01');
    const e = front(s.c);
    s.c.player.energy = 99;
    const cap = salvageCap(e.defId);
    expect(cap).toBeGreaterThan(0);
    for (let i = 0; i < cap + 4; i++) { const u = hand(s, 'tl_pick_seam'); if (validatePlay(s.run, s.ch, u, e.uid).ok) playCard(s.run, s.ch, u, e.uid); }
    expect(e.salvage).toBe(cap);
    for (const d of ENEMY_DEFS.values()) if (d.role === 'support') expect(salvageCap(d.id)).toBe(0);
  });
  it('victory grants base + salvage lines once; reload of the record never grants twice; defeat grants nothing', () => {
    const s = fight('tailor', 'sh_e01');
    const e = front(s.c);
    e.salvage = 2;
    const loot = computeBattleLoot(s.run);
    expect(loot.lines.filter((l) => l.source === 'salvage').length).toBe(Math.min(2, salvageCap(e.defId)));
    const before = { ...s.run.materials };
    e.hp = 1; e.block = 0;
    s.c.player.energy = 3;
    s.ctl.dispatch(CMD.PLAY_CARD, { uid: hand(s, 'tl_snip'), target: e.uid });
    expect(s.c.status).toBe('victory');
    const got = MATERIAL_TYPES.reduce((n, m) => n + s.run.materials[m] - before[m], 0);
    const expected = s.run.pending.materials.bundle.reduce((n, b) => n + b.qty, 0);
    expect(got).toBe(expected);
    const again = offerCombatReward(s.run, s.ch, 'r_t'); // re-entry (e.g. presenter / reload) returns the same record
    expect(again.record.id).toBe(s.run.pending.id);
    expect(MATERIAL_TYPES.reduce((n, m) => n + s.run.materials[m] - before[m], 0)).toBe(expected);
    // defeat: no reward record, no materials
    const d = fight('tailor', 'sh_e01', 'DEF');
    const m0 = JSON.stringify(d.run.materials);
    d.run.player.hp = 1; d.c.player.block = 0;
    for (let i = 0; i < 6 && d.c.status === 'active'; i++) d.ctl.dispatch(CMD.END_TURN);
    expect(d.c.status).toBe('defeat');
    expect(JSON.stringify(d.run.materials)).toBe(m0);
    expect(d.run.pending).toBe(null);
  });
  it('enemy Blueprints: own artisan only, never repeated; a known Blueprint gives the data-defined alternative', () => {
    for (const ch of ['tailor', 'clockmaker', 'carver']) {
      const mine = new Set(blueprintsFor(ch).map((b) => b.id));
      for (const d of ENEMY_DEFS.values()) {
        const bp = d.loot?.blueprint;
        if (!bp) continue;
        const run = createRun({ seed: 'BP', character: ch, now: 1 });
        const seen = new Set();
        for (let k = 0; k < bp.ids.length + 1; k++) {
          const id = bp.ids.find((x) => mine.has(x) && !run.workshop.blueprints.includes(x)) || null;
          if (!id) { expect(Array.isArray(bp.known) && bp.known.length > 0, `${d.id}: alternative reward defined`).toBe(true); break; }
          expect(mine.has(id)).toBe(true);
          expect(seen.has(id)).toBe(false);
          seen.add(id); run.workshop.blueprints.push(id);
        }
      }
    }
  });
});

describe('six-material pool', () => {
  it('six non-negative counters, no capacity; spending is all-or-nothing', () => {
    const p = createPool();
    expect(Object.keys(p).sort()).toEqual([...MATERIAL_TYPES].sort());
    expect(MATERIAL_TYPES).toHaveLength(6);
    addBundle(p, [{ material: 'cloth', qty: 500 }, { material: 'wood', qty: 2 }]);
    expect(p.cloth).toBe(500);
    const snap = JSON.stringify(p);
    expect(spendBundle(p, [{ material: 'cloth', qty: 1 }, { material: 'wood', qty: 3 }]).ok).toBe(false);
    expect(JSON.stringify(p)).toBe(snap);
    expect(spendBundle(p, [{ material: 'wood', qty: 2 }]).ok).toBe(true);
    expect(p.wood).toBe(0);
  });
  it('caches and events grant plain materials, never block and resolve exactly once', () => {
    const run = createRun({ seed: 'EV', now: 1 });
    const topo = runTopology(run);
    const cache = topo.rooms.find((r) => r.kind === 'cache');
    if (cache) {
      openCache(run, cache.id);
      const before = { ...run.materials };
      expect(claimCache(run, cache.id).ok).toBe(true);
      expect(claimCache(run, cache.id).ok).toBe(false);
      for (const b of run.caches[cache.id].bundle) expect(run.materials[b.material] - before[b.material]).toBeGreaterThanOrEqual(b.qty);
    }
    for (const ev of [...EVENT_DEFS.values()].filter((e) => e.biome === 'storage_halls')) { // AF events: phase07.test.js
      for (const opt of ev.options) {
        const r = createRun({ seed: `EV-${ev.id}`, now: 1 });
        const room = runTopology(r).rooms.find((x) => x.kind === 'event');
        openEvent(r, room.id, runTopology(r));
        r.roomState[room.id].eventId = ev.id;
        r.player.hp = 50;
        r.materials.cloth = 10_000; // a large pool never blocks anything
        const pv = eventOptionPreview(r, room.id, opt, CH('tailor'));
        const m0 = { ...r.materials };
        const res = chooseEvent(r, CH('tailor'), room.id, opt.id);
        expect(res.ok, `${ev.id}.${opt.id}`).toBe(true);
        expect(r.player.hp).toBe(50 - pv.hpLoss + pv.heal);
        for (const b of pv.materials) expect(r.materials[b.material] - m0[b.material]).toBe(b.qty);
        expect(chooseEvent(r, CH('tailor'), room.id, opt.id).ok).toBe(false);
      }
    }
  });
});

describe('Workshop: craft / upgrade / recycle', () => {
  const setup = (ch = 'tailor') => {
    const run = createRun({ seed: 'WS', character: ch, now: 1 });
    const ctl = new GameController({ run, events: new EventBus() });
    atWorkshop(run);
    return { run, ctl, W: (op, extra = {}) => ctl.dispatch(CMD.WORKSHOP, { op, ...extra }) };
  };
  const firstEquip = (run, cat) => WS.knownRecipes(run).map((r) => RECIPES.get(r)).find((r) => { const p = getProduct(r.product); return p.kind === 'equipment' && (!cat || p.category === cat); });
  it('content: 60 blueprints / 60 recipes / 60 products (15 per artisan + 15 common), three categories, 30 modules converted', () => {
    expect(BLUEPRINTS.size).toBe(60); expect(RECIPES.size).toBe(60); expect(PRODUCTS.size).toBe(60);
    expect(CATEGORIES).toEqual(['main_tool', 'protection', 'mechanism']);
    for (const p of PRODUCTS.values()) {
      if (p.kind === 'equipment') {
        expect(CATEGORIES).toContain(p.category);
        expect(p.levels.length, p.id).toBe(3); // L1 base, L2 specialization, L3 advanced
        expect(p.branches.length >= 2 && p.branches.length <= 3, p.id).toBe(true);
      } else expect(p.kind).toBe('belt');
    }
    expect(MODULE_CONVERSION).toHaveLength(30);
    for (const m of MODULE_CONVERSION) expect(m.branch || m.refund, m.module).toBeTruthy();
    const a = accountCards();
    expect(a.unique210).toBe(210);
    expect(validateContent().errors || []).toEqual([]);
  });
  it('insufficient materials: rejected without mutation; a craft spends exactly the previewed cost; double tap commits once', () => {
    const { run, W } = setup();
    const rc = firstEquip(run);
    const snap = JSON.stringify(run);
    expect(W('craft', { recipe: rc.id, txId: 'a' }).ok).toBe(false);
    expect(JSON.stringify(run)).toBe(snap);
    fill(run);
    const pv = WS.craftPreview(run, rc.id);
    const m0 = { ...run.materials };
    expect(W('craft', { recipe: rc.id, txId: 'b' }).ok).toBe(true);
    for (const l of pv.cost) expect(m0[l.material] - run.materials[l.material]).toBe(l.qty);
    const m1 = JSON.stringify(run.materials);
    expect(W('craft', { recipe: rc.id, txId: 'b' }).ok).toBe(false); // same txId
    expect(JSON.stringify(run.materials)).toBe(m1);
    expect(validateRun(run)).toEqual([]);
  });
  it('replacement needs confirmation, recycles the old item (refund < cost), moves the Bound Card, never duplicates it', () => {
    const { run, W } = setup('carver');
    fill(run, 200);
    for (const b of blueprintsFor('carver')) if (!run.workshop.blueprints.includes(b.id)) run.workshop.blueprints.push(b.id);
    const withBound = [...RECIPES.values()].filter((r) => r.character === 'carver' || getProduct(r.product).character === 'carver').map((r) => getProduct(r.product)).filter((p) => p.kind === 'equipment' && p.boundCard);
    const p1 = withBound[0];
    const p2 = [...PRODUCTS.values()].find((p) => p.kind === 'equipment' && p.category === p1.category && p.id !== p1.id && (p.character === 'carver' || !p.character));
    const r1 = [...RECIPES.values()].find((r) => r.product === p1.id), r2 = [...RECIPES.values()].find((r) => r.product === p2.id);
    expect(W('craft', { recipe: r1.id }).ok).toBe(true);
    const old = run.workshop.equipment[p1.category];
    expect(run.deck.filter((c) => c.bound === old)).toHaveLength(1);
    const pv = WS.craftPreview(run, r2.id);
    expect(pv.needsConfirm).toBe(true);
    const snap = JSON.stringify(run);
    const rej = W('craft', { recipe: r2.id });
    expect(rej.ok).toBe(false); expect(rej.reason).toBe('needs_replace_confirm');
    expect(JSON.stringify(run)).toBe(snap); // nothing destroyed without confirmation
    const refundTotal = pv.place.refund.reduce((n, l) => n + l.qty, 0);
    const invested = run.workshop.items[old].invested.reduce((n, l) => n + l.qty, 0);
    expect(refundTotal).toBeLessThan(invested);
    expect(W('craft', { recipe: r2.id, replace: true }).ok).toBe(true);
    expect(run.workshop.items[old]).toBeUndefined();
    expect(run.deck.some((c) => c.bound === old)).toBe(false);
    const ids = run.deck.map((c) => c.uid);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('upgrade: L1 -> L2 needs a specialization choice (2–3 options), L3 is the last level; uid and Bound Card kept; max HP never heals', () => {
    const { run, W } = setup('tailor');
    fill(run, 200);
    const rc = firstEquip(run);
    W('craft', { recipe: rc.id });
    const uid = run.workshop.equipment[getProduct(rc.product).category];
    const pv = WS.upgradePreview(run, uid);
    expect(pv.choosing).toBe(true);
    expect(pv.options.length >= 2 && pv.options.length <= 3).toBe(true);
    expect(pv.ok).toBe(false); expect(pv.reason).toBe('choose_branch');
    expect(W('upgrade', { uid }).ok).toBe(false);
    run.player.hp = 10;
    expect(W('upgrade', { uid, branch: pv.options[1].id }).ok).toBe(true);
    expect(run.workshop.items[uid]).toMatchObject({ level: 1, branch: pv.options[1].id });
    expect(W('upgrade', { uid }).ok).toBe(true);
    expect(run.workshop.items[uid].level).toBe(2);
    expect(WS.upgradePreview(run, uid).reason).toBe('max_level');
    expect(run.player.hp).toBe(10); // HP bonuses raise max HP only
  });
  it('recycle needs confirmation; never in combat; refund is always below the investment (no loop)', () => {
    const { run, W } = setup('clockmaker');
    fill(run, 200);
    const rc = firstEquip(run);
    W('craft', { recipe: rc.id });
    const uid = run.workshop.equipment[getProduct(rc.product).category];
    W('upgrade', { uid, branch: WS.upgradePreview(run, uid).options[0].id });
    expect(W('recycle', { uid }).reason).toBe('needs_confirm');
    const total = () => MATERIAL_TYPES.reduce((n, m) => n + run.materials[m], 0);
    const t0 = total();
    const inv = run.workshop.items[uid].invested.reduce((n, l) => n + l.qty, 0);
    expect(W('recycle', { uid, confirmed: true }).ok).toBe(true);
    expect(total() - t0).toBeLessThan(inv);
    for (const p of PRODUCTS.values()) {
      const r = [...RECIPES.values()].find((x) => x.product === p.id);
      const it = { invested: r.materials };
      expect(WS.recycleRefund(it).reduce((n, l) => n + l.qty, 0), p.id).toBeLessThan(r.materials.reduce((n, l) => n + l.qty, 0));
    }
    startCombat(run, CH('clockmaker'), { roomId: 'r_x', encounterId: 'sh_e01', entryPose: { ...run.pose } });
    expect(WS.craft(run, rc.id).reason).toBe('in_combat');
  });
});

describe('Mechanism Belt', () => {
  it('3 slots; full belt needs an explicit slot (replace) or cancel; materials are never spent first', () => {
    const run = createRun({ seed: 'BELT', character: 'clockmaker', now: 1 });
    atWorkshop(run);
    fill(run, 200);
    for (const b of blueprintsFor('clockmaker')) if (!run.workshop.blueprints.includes(b.id)) run.workshop.blueprints.push(b.id);
    const belt = [...RECIPES.values()].filter((r) => getProduct(r.product).kind === 'belt' && WS.knowsRecipe(run, r.id));
    for (let i = 0; i < 3; i++) expect(WS.craft(run, belt[i % belt.length].id).ok).toBe(true);
    expect(run.workshop.belt.every(Boolean)).toBe(true);
    const snap = JSON.stringify(run.materials);
    const r = WS.craft(run, belt[0].id);
    expect(r.ok).toBe(false); expect(r.reason).toBe('belt_full');
    expect(JSON.stringify(run.materials)).toBe(snap);
    expect(WS.craft(run, belt[0].id, { beltSlot: 1 }).reason).toBe('needs_replace_confirm');
    expect(WS.craft(run, belt[0].id, { beltSlot: 1, replace: true }).ok).toBe(true);
  });
  it('a belt item costs Energy, stays out of the draw pile, is consumed for the run exactly once', () => {
    for (const p of PRODUCTS.values()) if (p.kind === 'belt') expect(p.use.cost, p.id).toBeGreaterThanOrEqual(1);
    const run = createRun({ seed: 'BELT2', character: 'clockmaker', now: 1 });
    atWorkshop(run); fill(run, 200);
    const rc = [...RECIPES.values()].find((r) => r.product === 'pr_cm_plank_shield');
    if (!WS.knowsRecipe(run, rc.id)) run.workshop.blueprints.push(rc.blueprint);
    expect(WS.craft(run, rc.id).ok).toBe(true);
    const uid = run.workshop.belt.find(Boolean);
    startCombat(run, CH('clockmaker'), { roomId: 'r_b', encounterId: 'sh_e01', entryPose: { ...run.pose } });
    const c = run.combat;
    expect(Object.values(c.cards).some((x) => x.defId === 'pr_cm_plank_shield')).toBe(false);
    c.player.energy = 0;
    expect(validateConsumable(run, uid).reason).toBe('no_energy');
    c.player.energy = 3;
    const b0 = c.player.block;
    expect(useConsumable(run, CH('clockmaker'), uid).ok).toBe(true);
    expect(c.player.energy).toBe(2);
    expect(c.player.block - b0).toBe(12);
    expect(run.workshop.belt.includes(uid)).toBe(false);
    expect(run.workshop.items[uid]).toBeUndefined();
    expect(useConsumable(run, CH('clockmaker'), uid).ok).toBe(false);
  });
});

describe('boss transition', () => {
  it('boss victory: boss materials, 30% of missing HP once, 3-card pick or skip, completion recorded once, no next biome opened', () => {
    const s = fight('tailor', 'sh_boss_keeper', 'BOSS');
    s.run.player.hp = 40; // 80 max -> 40 missing -> heal 12
    const boss = s.c.enemies.find((e) => e.defId === 'grand_toy_keeper');
    for (const e of s.c.enemies) if (e !== boss) { e.alive = false; e.hp = 0; }
    boss.phase = 2; boss.hp = 1; boss.block = 0;
    s.c.player.energy = 3;
    s.ctl.dispatch(CMD.PLAY_CARD, { uid: hand(s, 'tl_snip'), target: boss.uid });
    expect(s.c.status).toBe('victory');
    const rec = s.run.pending;
    expect(rec.heal).toMatchObject({ pct: 30, amount: 12, missing: 40 });
    expect(s.run.player.hp).toBe(52);
    expect(rec.options).toHaveLength(3);
    expect(rec.materials.lines.some((l) => l.source === 'boss')).toBe(true);
    offerCombatReward(s.run, s.ch, 'r_t');
    expect(s.run.player.hp).toBe(52); // never healed twice
    const done = [];
    s.events.on('biome:completed', (e) => done.push(e));
    expect(s.ctl.dispatch(CMD.SKIP_REWARD).ok).toBe(true);
    expect(done).toHaveLength(1);
    expect(s.run.ledgers.biomes.storage_halls.flag).toBe('storage_halls_complete');
    expect(s.run.biome).toBe('storage_halls'); // Assembly Floor is not opened in Phase 06.1
    expect(s.run.status).not.toBe('victory');
  });
});

describe('onboarding v2 (versioned, skippable, replayable)', () => {
  it('advances only on committed events of the active step, in order', () => {
    expect(TUTORIAL_STEPS).toEqual(['drag', 'disrupt', 'salvage', 'workshop']);
    expect(advanceTutorial(0, [{ type: 'mechanism:disrupted' }])).toBe(0);
    expect(advanceTutorial(0, [{ type: 'card:played', target: 'e1' }])).toBe(1);
    expect(advanceTutorial(0, [{ type: 'card:played', target: null }])).toBe(0);
    expect(advanceTutorial(1, [{ type: 'mechanism:disabled' }])).toBe(2);
    expect(advanceTutorial(2, [{ type: 'salvage:gained', added: 0 }])).toBe(2);
    expect(advanceTutorial(2, [{ type: 'salvage:gained', added: 1 }, { type: 'combat:victory' }])).toBe(4);
  });
  it('starts in the first normal combat, not again for this version; an older completion sees the new version; replay forces it', () => {
    expect(shouldStartTutorial({ tutorials: {} }, { context: 'normal' })).toBe(true);
    expect(shouldStartTutorial({ tutorials: {} }, { context: 'elite' })).toBe(false);
    expect(shouldStartTutorial({ tutorials: { combat: { state: 'skipped', version: TUTORIAL_VERSION } } }, { context: 'normal' })).toBe(false);
    expect(shouldStartTutorial({ tutorials: { combat: { state: 'completed', version: 1 } } }, { context: 'normal' })).toBe(true);
    expect(shouldStartTutorial({ tutorials: { combat: { state: 'completed', version: TUTORIAL_VERSION } } }, { context: 'normal' }, { force: true })).toBe(true);
  });
});

describe('hidden seed (guided generator: generator.test.js, 30 seeds)', () => {
  it('the technical seed is shown only in debug/QA', () => {
    expect(showTechnicalSeed({})).toBe(false);
    expect(showTechnicalSeed({ qa: true })).toBe(true);
    expect(showTechnicalSeed({ debug: true })).toBe(true);
  });
});
