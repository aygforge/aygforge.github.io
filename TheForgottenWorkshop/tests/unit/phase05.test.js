// Phase 05 — Workshop & Crafting domain tests (proportionate: one test per rule, real controller paths).
import { describe, it, expect } from 'vitest';
import { createRun, validateRun } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { runTopology } from '../../src/core/runState.js';
import { addBundleAtomic, inspect } from '../../src/inventory/inventoryService.js';
import { BLUEPRINTS, RECIPES, PRODUCTS, MODULES, PLANNED, contentCounts, linesValue, getProduct } from '../../src/workshop/workshopData.js';
import { allocate } from '../../src/workshop/materialAlloc.js';
import * as WS from '../../src/workshop/workshopService.js';
import { equipmentMods } from '../../src/workshop/equipmentRules.js';
import { validateWorkshopContent } from '../../src/core/contentValidator.js';
import { rollCardOffer, computeBattleLoot, discoverBlueprints } from '../../src/combat/rewardAuthority.js';
import { poolCards } from '../../src/cards/cardRegistry.js';
import { startCombat, playCard, endTurn } from '../../src/combat/combatService.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { MIGRATIONS } from '../../src/save/migrations.js';
import { showTechnicalSeed } from '../../src/core/visibility.js';

const tailor = getCharacter('tailor');
function setup(seed = 'P05-T') {
  const run = createRun({ seed, now: 1 });
  const events = new EventBus();
  const log = [];
  events.on('*', (e, type) => log.push(type));
  const ctl = new GameController({ run, events });
  const ws = runTopology(run).rooms.find((r) => r.kind === 'workshop');
  return { run, ctl, events, log, wsRoom: ws };
}
const give = (run, bundle) => { const r = addBundleAtomic(run.inventory, bundle); if (!r.ok) throw new Error('fixture inventory full'); };
const toWorkshop = ({ run, wsRoom }) => { run.pose = { x: wsRoom.x, y: wsRoom.y, facing: 0 }; };
const W = (ctl, op, extra = {}) => ctl.dispatch(CMD.WORKSHOP, { op, ...extra });
const snap = (run) => JSON.stringify({ inv: run.inventory, ws: run.workshop, deck: run.deck, player: run.player });

describe('Phase 05 content: Blueprint -> Recipe -> Product, modules', () => {
  it('has the full Phase 06 production scope (60 blueprints/products, 30 modules, no reserved IDs left)', () => {
    const c = contentCounts();
    expect(c.blueprints).toBe(60);
    expect(c.products).toBe(60);
    expect(c.byCharacter).toEqual({ tailor: 15, clockmaker: 15, carver: 15, common: 15 });
    expect(c.modules).toBe(30);
    expect(c.planned.blueprints + c.planned.modules).toBe(0);
    for (const p of PLANNED.blueprints) expect(BLUEPRINTS.has(p.id)).toBe(false);
    expect(validateWorkshopContent()).toEqual([]);
  });
  it('dismantle never returns more than the craft cost (no craft/dismantle resource loop)', () => {
    for (const p of PRODUCTS.values()) {
      const rc = RECIPES.get(`rc_${p.id.slice(3)}`);
      const ret = linesValue(p.dismantle.map((x) => ({ ...x, quality: x.mat.split('_').pop() })));
      expect(ret).toBeLessThan(linesValue(rc.materials));
      for (const x of p.dismantle) expect(x.mat.endsWith('_damaged')).toBe(true);
    }
  });
  it('Bound Cards are never in the normal reward pool', () => {
    const offers = new Set();
    for (let i = 0; i < 60; i++) for (const id of rollCardOffer('S' + i, 'r', 'tailor')) offers.add(id);
    for (const c of poolCards('crafted')) expect(offers.has(c.id)).toBe(false);
  });
});

describe('Atomic crafting, quality and allocation', () => {
  it('insufficient materials: rejected with no mutation and no commit', () => {
    const s = setup(); toWorkshop(s);
    give(s.run, [{ mat: 'metal_damaged', qty: 1 }]);
    const before = snap(s.run);
    const r = W(s.ctl, 'craft', { recipe: 'rc_tl_shears' });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('insufficient_materials');
    expect(snap(s.run)).toBe(before);
    expect(s.log.includes('domain:commit')).toBe(false);
  });
  it('craft consumes exactly the previewed materials, auto-equips and the effect reaches combat', () => {
    const s = setup(); toWorkshop(s);
    give(s.run, [{ mat: 'metal_damaged', qty: 2 }, { mat: 'wood_damaged', qty: 1 }, { mat: 'cloth_damaged', qty: 3 }]);
    const pv = WS.craftPreview(s.run, 'rc_tl_shears');
    expect(pv.ok).toBe(true);
    const r = W(s.ctl, 'craft', { recipe: 'rc_tl_shears', txId: 't1' });
    expect(r.ok).toBe(true);
    expect(r.consumed).toEqual(pv.alloc.consume);
    expect(inspect(s.run.inventory).totals).toEqual({ cloth_damaged: 3 });
    expect(s.run.workshop.equipment[0]).toBe(r.made[0].uid);
    expect(equipmentMods(s.run).damage.cut).toBe(1);
    // Snip (6 Cut) now deals 7 to the body through the central resolver.
    s.run.pose = { x: 0, y: 0, facing: 0 };
    startCombat(s.run, tailor, { roomId: 'x', encounterId: 'sh_e01', entryPose: s.run.pose });
    const c = s.run.combat;
    const snip = c.piles.hand.find((u) => c.cards[u].defId === 'tl_snip');
    const e = c.enemies[0];
    const hp = e.hp;
    playCard(s.run, tailor, snip, e.uid);
    expect(hp - e.hp).toBe(7 - Math.min(0, 0));
  });
  it('quality: Damaged never satisfies an Intact line; higher quality may be used, lowest first, or explicitly chosen', () => {
    const s = setup();
    give(s.run, [{ mat: 'metal_damaged', qty: 5 }, { mat: 'metal_intact', qty: 1 }, { mat: 'metal_pristine', qty: 1 }]);
    const need = [{ type: 'metal', quality: 'intact', qty: 2 }];
    const a = allocate(s.run.inventory, need);
    expect(a.ok).toBe(true);
    expect(a.consume).toEqual([{ mat: 'metal_intact', qty: 1 }, { mat: 'metal_pristine', qty: 1 }]); // never damaged
    const b = allocate(s.run.inventory, [{ type: 'metal', quality: 'damaged', qty: 2 }]);
    expect(b.consume).toEqual([{ mat: 'metal_damaged', qty: 2 }]); // lowest first: never auto-spends better metal
    const o = allocate(s.run.inventory, [{ type: 'metal', quality: 'damaged', qty: 1 }], { override: { 0: 'pristine' } });
    expect(o.consume).toEqual([{ mat: 'metal_pristine', qty: 1 }]);
    expect(allocate(s.run.inventory, [{ type: 'metal', quality: 'pristine', qty: 2 }]).ok).toBe(false);
  });
  it('double tap: the same txId commits once', () => {
    const s = setup(); toWorkshop(s);
    give(s.run, [{ mat: 'cloth_damaged', qty: 6 }, { mat: 'stuffing_damaged', qty: 2 }]);
    expect(W(s.ctl, 'craft', { recipe: 'rc_tl_mending_kit', txId: 'tap-1' }).ok).toBe(true);
    const before = snap(s.run);
    const again = W(s.ctl, 'craft', { recipe: 'rc_tl_mending_kit', txId: 'tap-1' });
    expect(again).toMatchObject({ ok: false, reason: 'duplicate_tx' });
    expect(snap(s.run)).toBe(before);
  });
  it('crafting ops need a Workshop room and no combat; equip/track work anywhere outside combat', () => {
    const s = setup();
    give(s.run, [{ mat: 'cloth_damaged', qty: 3 }, { mat: 'stuffing_damaged', qty: 1 }]);
    expect(W(s.ctl, 'craft', { recipe: 'rc_tl_apron' }).reason).toBe('not_in_workshop');
    expect(W(s.ctl, 'track', { id: 'rc_tl_apron' }).ok).toBe(true);
    expect(s.run.workshop.tracked).toBe('rc_tl_apron');
    expect(W(s.ctl, 'track', { id: 'rc_tl_master_kit' }).reason).toBe('unknown_blueprint');
  });
});

describe('Conversion, inventory expansion', () => {
  it('3 Damaged -> 1 Intact and 3 Intact -> 1 Pristine, same type, atomic; a full Satchel can still convert when a stack frees', () => {
    const s = setup(); toWorkshop(s);
    give(s.run, [{ mat: 'wood_damaged', qty: 3 }, ...['cloth', 'stuffing', 'metal', 'mechanism', 'ornament'].map((t) => ({ mat: `${t}_damaged`, qty: 1 })), { mat: 'cloth_intact', qty: 1 }, { mat: 'metal_intact', qty: 1 }]);
    expect(inspect(s.run.inventory).free).toBe(0);
    const r = W(s.ctl, 'convert', { type: 'wood', from: 'damaged' });
    expect(r.ok).toBe(true);
    expect(inspect(s.run.inventory).totals.wood_intact).toBe(1);
    expect(inspect(s.run.inventory).totals.wood_damaged).toBeUndefined();
    const before = snap(s.run);
    expect(W(s.ctl, 'convert', { type: 'cloth', from: 'intact' }).reason).toBe('insufficient_materials');
    expect(W(s.ctl, 'convert', { type: 'cloth', from: 'pristine' }).reason).toBe('invalid_conversion');
    expect(snap(s.run)).toBe(before);
  });
  it('inventory 8 -> 12 -> 16 -> 20 -> 24 with real materials, then max', () => {
    const s = setup(); toWorkshop(s);
    const caps = [];
    give(s.run, [{ mat: 'cloth_intact', qty: 5 }, { mat: 'wood_damaged', qty: 5 }, { mat: 'metal_damaged', qty: 3 }, { mat: 'metal_intact', qty: 3 }, { mat: 'mechanism_damaged', qty: 2 }, { mat: 'mechanism_intact', qty: 1 }, { mat: 'ornament_intact', qty: 1 }, { mat: 'cloth_damaged', qty: 2 }]);
    for (let i = 0; i < 4; i++) { const r = W(s.ctl, 'expand'); expect(r.ok).toBe(true); caps.push(s.run.inventory.capacity); }
    expect(caps).toEqual([12, 16, 20, 24]);
    expect(W(s.ctl, 'expand').reason).toBe('max_capacity');
    expect(validateRun(s.run)).toEqual([]);
  });
});

describe('Equipment, modules, upgrades, dismantle, repair', () => {
  function crafted(s, recipe, mats) { toWorkshop(s); give(s.run, mats); const r = W(s.ctl, 'craft', { recipe }); expect(r.ok).toBe(true); return r.made[0].uid; }
  it('equip/unequip swap: max HP from equipment never heals; unequipping clamps HP; slots full is explicit', () => {
    const s = setup();
    s.run.workshop.blueprints.push('bp_cm_padded_vest');
    const vest = crafted(s, 'rc_cm_padded_vest', [{ mat: 'stuffing_damaged', qty: 3 }, { mat: 'cloth_damaged', qty: 1 }]);
    expect(s.run.player.maxHp).toBe(84);
    expect(s.run.player.hp).toBe(80);
    s.run.player.hp = 84;
    expect(W(s.ctl, 'unequip', { uid: vest }).ok).toBe(true);
    expect(s.run.player).toMatchObject({ hp: 80, maxHp: 80 });
    expect(W(s.ctl, 'equip', { uid: vest }).ok).toBe(true);
    expect(s.run.player).toMatchObject({ hp: 80, maxHp: 84 });
  });
  it('modules: incompatible rejected, unique counted once, install/uninstall loops never stack', () => {
    const s = setup();
    const shears = crafted(s, 'rc_tl_shears', [{ mat: 'metal_damaged', qty: 2 }, { mat: 'wood_damaged', qty: 1 }]);
    give(s.run, [{ mat: 'cloth_damaged', qty: 2 }, { mat: 'stuffing_damaged', qty: 1 }, { mat: 'metal_damaged', qty: 2 }]);
    const lining = W(s.ctl, 'craft_module', { module: 'md_quilted_lining' }).uid;
    const edge = W(s.ctl, 'craft_module', { module: 'md_honed_edge' }).uid;
    expect(W(s.ctl, 'install', { module: lining, product: shears }).reason).toBe('incompatible');
    expect(W(s.ctl, 'install', { module: edge, product: shears }).ok).toBe(true);
    expect(equipmentMods(s.run).damage.cut).toBe(2);
    for (let i = 0; i < 3; i++) { W(s.ctl, 'uninstall', { module: edge }); W(s.ctl, 'install', { module: edge, product: shears }); W(s.ctl, 'unequip', { uid: shears }); W(s.ctl, 'equip', { uid: shears }); }
    expect(equipmentMods(s.run).damage.cut).toBe(2);
    expect(W(s.ctl, 'install', { module: lining, product: shears }).reason).toBe('incompatible');
  });
  it('product upgrade keeps uid, slot, modules and bound card; atomic on missing materials', () => {
    const s = setup();
    s.run.workshop.blueprints.push('bp_tl_pinking_shears');
    const ps = crafted(s, 'rc_tl_pinking_shears', [{ mat: 'metal_intact', qty: 2 }, { mat: 'ornament_damaged', qty: 1 }]);
    const bound = s.run.workshop.items[ps].boundCard.uid;
    expect(s.run.deck.filter((c) => c.uid === bound).length).toBe(1);
    const before = snap(s.run);
    expect(W(s.ctl, 'upgrade', { uid: ps }).reason).toBe('insufficient_materials');
    expect(snap(s.run)).toBe(before);
    give(s.run, [{ mat: 'metal_damaged', qty: 3 }]);
    const pv = WS.upgradePreview(s.run, ps);
    expect(pv.before).not.toEqual(pv.after);
    expect(W(s.ctl, 'upgrade', { uid: ps }).ok).toBe(true);
    expect(s.run.workshop.items[ps].level).toBe(1);
    expect(s.run.workshop.equipment[0]).toBe(ps);
    expect(s.run.deck.filter((c) => c.uid === bound).length).toBe(1);
    expect(equipmentMods(s.run).partDamage.cut).toBe(3);
  });
  it('Bound Card lifecycle: equip adds once, swap/unequip removes, upgrade survives, dismantle removes for good', () => {
    const s = setup();
    s.run.workshop.blueprints.push('bp_tl_needle_bracer');
    const br = crafted(s, 'rc_tl_needle_bracer', [{ mat: 'metal_damaged', qty: 2 }, { mat: 'cloth_intact', qty: 1 }]);
    const cardUid = s.run.workshop.items[br].boundCard.uid;
    const count = () => s.run.deck.filter((c) => c.defId === 'cr_prickle_guard').length;
    expect(count()).toBe(1);
    for (let i = 0; i < 4; i++) { W(s.ctl, 'unequip', { uid: br }); expect(count()).toBe(0); W(s.ctl, 'equip', { uid: br }); expect(count()).toBe(1); }
    give(s.run, [{ mat: 'cloth_intact', qty: 1 }, { mat: 'cloth_damaged', qty: 1 }]);
    expect(W(s.ctl, 'card_upgrade', { card: cardUid }).ok).toBe(true);
    W(s.ctl, 'unequip', { uid: br }); W(s.ctl, 'equip', { uid: br });
    expect(s.run.deck.find((c) => c.uid === cardUid).upgrade).toBe(1);
    expect(W(s.ctl, 'dismantle', { uid: br }).reason).toBe('not_confirmed');
    expect(W(s.ctl, 'dismantle', { uid: br, confirmed: true }).ok).toBe(true);
    expect(count()).toBe(0);
    expect(validateRun(s.run)).toEqual([]);
  });
  it('card upgrade: two copies of the same card upgrade independently', () => {
    const s = setup(); toWorkshop(s);
    give(s.run, [{ mat: 'metal_damaged', qty: 2 }]);
    const snips = s.run.deck.filter((c) => c.defId === 'tl_snip');
    const pv = WS.cardUpgradePreview(s.run, snips[0].uid);
    expect(pv.after.effects[0].amount).toBeGreaterThan(pv.before.effects[0].amount);
    expect(W(s.ctl, 'card_upgrade', { card: snips[0].uid }).ok).toBe(true);
    expect(snips[0].upgrade).toBe(1);
    expect(snips[1].upgrade).toBe(0);
    expect(W(s.ctl, 'card_upgrade', { card: snips[0].uid }).reason).toBe('already_upgraded');
  });
  it('repair: wear only at combat start (defined event), full-durability repair rejected, repair restores atomically', () => {
    const s = setup();
    s.run.workshop.blueprints.push('bp_cm_tin_buckler');
    const b = crafted(s, 'rc_cm_tin_buckler', [{ mat: 'metal_damaged', qty: 2 }, { mat: 'wood_damaged', qty: 1 }]);
    expect(W(s.ctl, 'repair', { uid: b }).reason).toBe('full_durability');
    startCombat(s.run, tailor, { roomId: 'x', encounterId: 'sh_e01', entryPose: s.run.pose });
    expect(s.run.combat.player.block).toBe(4);
    expect(s.run.workshop.items[b].durability).toBe(3);
    s.run.combat = null;
    give(s.run, [{ mat: 'metal_damaged', qty: 1 }]);
    expect(W(s.ctl, 'repair', { uid: b }).ok).toBe(true);
    expect(s.run.workshop.items[b].durability).toBe(4);
  });
  it('dismantle returns the preview bundle and installed modules go back to the rack', () => {
    const s = setup();
    const sh = crafted(s, 'rc_tl_shears', [{ mat: 'metal_damaged', qty: 2 }, { mat: 'wood_damaged', qty: 1 }]);
    give(s.run, [{ mat: 'metal_damaged', qty: 2 }]);
    const edge = W(s.ctl, 'craft_module', { module: 'md_honed_edge' }).uid;
    W(s.ctl, 'install', { module: edge, product: sh });
    const pv = WS.dismantlePreview(s.run, sh);
    const r = W(s.ctl, 'dismantle', { uid: sh, confirmed: true });
    expect(r.returned).toEqual(pv.bundle);
    expect(s.run.workshop.rack).toContain(edge);
    expect(s.run.workshop.items[edge].attachedTo).toBe(null);
    expect(equipmentMods(s.run).damage.cut).toBeUndefined();
  });
});

describe('Recipe tracking, salvage guidance, discovery, rewards', () => {
  it('tracked recipe status + part guidance respects quality, support actors and RNG', () => {
    const s = setup();
    s.run.workshop.blueprints.push('bp_cm_clamp');
    expect(W(s.ctl, 'track', { id: 'rc_cm_clamp' }).ok).toBe(true); // needs 2 Intact Wood + 1 Damaged Metal
    const rng = JSON.stringify(s.run.rngStates);
    const st = WS.trackingStatus(s.run);
    expect(st.craftable).toBe(false);
    const g = WS.partGuidance(s.run, 'wooden_sentry', 'sentry_shield');
    // Wooden Sentry shield: Damaged Wood when broken (not enough quality), Intact Wood when removed.
    expect(g).toMatchObject({ broken: false, removed: true, pristine: true });
    expect(WS.partGuidance(s.run, 'tin_recruit', 'x')).toBe(null);
    give(s.run, [{ mat: 'wood_intact', qty: 2 }, { mat: 'metal_damaged', qty: 1 }]);
    expect(WS.trackingStatus(s.run).craftable).toBe(true);
    expect(WS.partGuidance(s.run, 'wooden_sentry', 'sentry_shield')).toBe(null); // nothing missing -> no highlight
    expect(JSON.stringify(s.run.rngStates)).toBe(rng);
    const copy = JSON.parse(JSON.stringify(s.run));
    expect(copy.workshop.tracked).toBe('rc_cm_clamp');
  });
  it('blueprint discovery is deterministic, exactly once per source, tier-bound', () => {
    const a = setup('DISC'); const b = setup('DISC');
    const f1 = discoverBlueprints(a.run, 'eliteVictory', 'r_1').found;
    expect(discoverBlueprints(b.run, 'eliteVictory', 'r_1').found).toEqual(f1);
    expect(f1.length).toBe(2);
    for (const id of f1) expect([2, 3]).toContain(BLUEPRINTS.get(id).tier);
    expect(discoverBlueprints(a.run, 'eliteVictory', 'r_1').found).toEqual([]);
  });
  it('battle loot lines always sum to the bundle (reward breakdown never changes amounts)', () => {
    const s = setup();
    startCombat(s.run, tailor, { roomId: 'x', encounterId: 'sh_e01', entryPose: s.run.pose });
    const e = s.run.combat.enemies[0];
    e.parts[0].state = 'removed'; e.parts[0].removedExposed = true;
    e.hp = 0; e.alive = false;
    const { lines, bundle } = computeBattleLoot(s.run);
    const sum = {};
    for (const l of lines) for (const it of l.items) sum[it.mat] = (sum[it.mat] || 0) + it.qty;
    expect(Object.fromEntries(bundle.map((x) => [x.mat, x.qty]))).toEqual(sum);
    expect(lines.some((l) => l.source === 'part' && l.pristine)).toBe(true);
  });
});

describe('Save migration 4 -> 5 and hidden seed', () => {
  it('a schema 4 run gains an empty workshop (starting blueprints only, nothing free) and stays valid', () => {
    const run = createRun({ seed: 'MIG5', now: 1 });
    delete run.workshop; delete run.player.baseMaxHp; run.equipment = null; run.v = 4;
    give(run, [{ mat: 'wood_damaged', qty: 4 }]);
    const out = MIGRATIONS[4]({ run, settings: {} });
    expect(out.run.v).toBe(5);
    const out6 = MIGRATIONS[5](out);
    expect(out6.run.v).toBe(6);
    expect(out6.run.character).toBe('tailor');
    expect(out.run.workshop.items).toEqual({});
    expect(out.run.workshop.equipment).toEqual([null, null, null]);
    expect(out.run.workshop.blueprints.every((id) => BLUEPRINTS.get(id).discovery.start)).toBe(true);
    expect(inspect(out.run.inventory).totals).toEqual({ wood_damaged: 4 });
    expect(out.run.player.baseMaxHp).toBe(80);
    expect(out.tutorials).toEqual({});
    expect(validateRun(out6.run)).toEqual([]);
  });
  it('the technical seed is shown only in debug/QA profiles', () => {
    expect(showTechnicalSeed({ debug: false, qa: false })).toBe(false);
    expect(showTechnicalSeed({ debug: true })).toBe(true);
    expect(showTechnicalSeed({ qa: true })).toBe(true);
  });
});
