import { Rng, deriveSeed } from '../core/rng.js';
import { nextUid } from '../combat/combatState.js';
import { createWorkshopState, recycleRefund } from '../workshop/workshopService.js';
import { emptyMods, equipmentMods, syncDerivedStats } from '../workshop/equipmentRules.js';
import { createMechanisms, mechDefs, salvageCap } from '../salvage/mechanismRules.js';
import { legacyToPool, addBundle, normalizeBundle } from '../inventory/materialPool.js';
import { getProduct, getRecipe, getBlueprint, RECIPES, BLUEPRINTS, MODULE_CONVERSION, WORKSHOP_RULES } from '../workshop/workshopData.js';
// Sequential, tested save migrations. Never silently wipes data.
// Schema 0 = pre-release prototype profile layout (used by fixtures and any early dev saves).
export const MIGRATIONS = {
  // 0 -> 1: settings were flat on the profile, run pose used "dir" strings, material alias.
  0: (p) => {
    const out = { ...p };
    const DIR = { N: 0, E: 1, S: 2, W: 3 };
    if (!out.settings && out.options) { out.settings = { ...out.options }; delete out.options; }
    if (out.run && out.run.pose && typeof out.run.pose.dir === 'string') {
      const { dir, ...rest } = out.run.pose;
      out.run = { ...out.run, pose: { ...rest, facing: DIR[dir] ?? 0 } };
    }
    if (out.materials && out.materials.decoration !== undefined) {
      out.materials = { ...out.materials, ornament: (out.materials.ornament || 0) + out.materials.decoration };
      delete out.materials.decoration;
    }
    out.meta = out.meta || { objectives: {}, stats: {} };
    out.ledger = out.ledger || { claims: {} };
    return out;
  },
};

// 1 -> 2 (Phase 02): runs gain a real starter deck, uid counter, combat/reward ledgers.
MIGRATIONS[1] = (p) => {
  const out = { ...p, meta: { ...(p.meta || {}), stats: { defeats: 0, combatsWon: 0, ...((p.meta || {}).stats || {}) } } };
  if (out.run) {
    const r = { ...out.run };
    if (!Array.isArray(r.deck) || !r.deck.length) {
      // Same deterministic layout as createRun()/starterDeck(): Tailor starter in data order.
      const STARTER = [['tl_snip', 4], ['tl_patch', 4], ['tl_running_stitch', 1], ['tl_stitch_doll', 1]];
      let n = 1;
      r.deck = [];
      for (const [card, count] of STARTER) for (let i = 0; i < count; i++) r.deck.push({ uid: `c${n++}`, defId: card, upgrade: 0, costMod: 0 });
    }
    r.nextUid = r.nextUid || r.deck.length + 1;
    r.combat = r.combat || null;
    r.pending = r.pending || null;
    r.ledgers = { objectives: {}, rewards: {}, combats: {}, ...(r.ledgers || {}) };
    r.resolvedRooms = r.resolvedRooms || [];
    r.v = 2;
    out.run = r;
  }
  return out;
};

// 2 -> 3 (Phase 03): inventory, pending loot, caches, part instances, deck-lifecycle fields.
// Active Phase 02 combats keep HP/turn/intents/piles exactly; parts are initialised at full
// durability (no retroactive part damage or loot), new RNG stream 'card' is derived from the seed.
MIGRATIONS[2] = (p) => {
  const out = { ...p };
  if (!out.run) return out;
  const r = JSON.parse(JSON.stringify(out.run));
  r.inventory = r.inventory || { capacity: 8, slots: Array(8).fill(null) };
  r.pendingLoot = r.pendingLoot || [];
  r.caches = r.caches || {};
  if (r.combat) {
    const c = r.combat;
    c.player.nextTurn = c.player.nextTurn || { draw: 0, energy: 0 };
    c.salvage = c.salvage || [];
    if (!c.rng.card) c.rng.card = new Rng(deriveSeed(deriveSeed(r.seed, 'combat', c.roomId), 'card')).getState();
    for (const e of c.enemies) if (!e.parts) e.parts = []; // Phase 03 part state; superseded by schema 7 (mechanisms)
  }
  if (r.pending && r.pending.kind === 'card_offer') {
    // Phase 02 pending card offer: keep the canonical options; no battle salvage existed then.
    r.pending = { ...r.pending, kind: 'combat', materials: { id: `${r.pending.id}:materials`, state: 'none', bundle: [], lines: [] } };
  }
  r.v = 3;
  out.run = r;
  return out;
};

// Schema 3 -> 4 (Phase 04: Storage Halls Complete). Legacy-run compatibility policy:
// * the stored topology is kept as-is (never silently regenerated); unresolved rooms bind their
//   content deterministically from (seed, room) when entered, exactly like a new run;
// * the Phase 01–03 "reach the Keeper's Gate" objective stays an objective record — it is NEVER
//   converted into a boss victory or a biome completion;
// * pose, fog, cleared rooms, deck, inventory, pending loot, caches and reward ledgers are kept;
// * an active Phase 03 combat gains the generic actor fields (resources/cooldowns/flags/phase/turn
//   counter) with neutral values, so the fight resumes exactly where it was.
MIGRATIONS[3] = (p) => {
  const out = { ...p };
  if (!out.run) return out;
  const r = JSON.parse(JSON.stringify(out.run));
  r.ledgers.biomes = r.ledgers.biomes || {};
  r.roomState = r.roomState || {};
  const st = r.stats || {};
  r.stats = { combatTurns: 0, combats: { normal: Object.values(r.ledgers.combats || {}).filter((x) => x.outcome === 'victory').length, elite: 0, boss: 0 }, parts: { broken: 0, removed: 0 }, materials: {}, quality: { damaged: 0, intact: 0, pristine: 0 }, cardsTaken: [], nonCombatResolved: 0, ...st };
  for (const v of Object.values(r.ledgers.combats || {})) if (!v.context) v.context = 'normal';
  r.legacy = { fromSchema: 3, policy: 'keep_topology_bind_unresolved_on_entry', gateObjectiveIsNotVictory: true };
  if (r.combat) {
    const c = r.combat;
    c.context = c.context || 'normal';
    c.ledger = c.ledger || { defeatTriggers: {}, commandDepth: 0 };
    for (const e of c.enemies) {
      e.role = e.role || 'normal';
      if (e.primary === undefined) e.primary = true;
      if (e.summonedBy === undefined) e.summonedBy = null;
      for (const [k, v] of Object.entries({ resources: {}, cooldowns: {}, flags: {}, turnCount: (e.history || []).length, phase: 1, summonSeq: 0, interceptor: null })) if (e[k] === undefined) e[k] = v;
    }
  }
  r.v = 4;
  out.run = r;
  return out;
};

// Schema 4 -> 5 (Phase 05: Workshop & Crafting). Policy: nothing is granted for free.
// * the run gains an EMPTY workshop state: the character's starting blueprints only (the same base
//   blueprint set every new run starts with), no products, modules, consumables or materials;
// * max HP gains an explicit base (equipment adds on top; there is none yet, so HP is unchanged);
// * an active combat gets an empty equipment modifier snapshot (it started without equipment);
// * the profile gains tutorial / codex records (empty: the salvage tutorial shows once).
MIGRATIONS[4] = (p) => {
  const out = { ...p, tutorials: { ...(p.tutorials || {}) }, codex: { blueprints: {}, ...(p.codex || {}) } };
  if (!out.run) return out;
  const r = JSON.parse(JSON.stringify(out.run));
  if (!r.workshop) r.workshop = createWorkshopState(r.character);
  delete r.equipment;
  r.player.baseMaxHp = r.player.baseMaxHp ?? r.player.maxHp;
  if (r.combat) r.combat.player.mods = r.combat.player.mods || emptyMods();
  r.legacy = { ...(r.legacy || {}), toSchema5: { policy: 'empty_workshop_starting_blueprints_only' } };
  r.v = 5;
  out.run = r;
  return out;
};

// Schema 5 -> 6 (Phase 06: Three Artisans). Policy: a migrated run KEEPS its character (every pre-06 run
// is a Tailor run and is never converted); nothing is granted. Combat gains the generic character
// fields with neutral values: resource id 'thread' (its value is the existing Thread), an empty Program
// Queue, no Mechanism, a zero combo counter and part statuses (no Carve Marks). The profile remembers the
// last selected character (default: the run's character, else Tailor).
MIGRATIONS[5] = (p) => {
  const out = { ...p };
  out.selectedCharacter = p.selectedCharacter || p.run?.character || 'tailor';
  if (!out.run) return out;
  const r = JSON.parse(JSON.stringify(out.run));
  r.character = r.character || 'tailor';
  if (r.combat) {
    const c = r.combat;
    c.rules.resource = c.rules.resource || 'thread';
    c.rules.resourceOverflow = c.rules.resourceOverflow || 'cap';
    if (c.player.thread === undefined) c.player.thread = 0;
    c.player.turnPlays = c.player.turnPlays || 0;
    c.player.program = c.player.program || [];
    c.player.mechanism = c.player.mechanism ?? null;
    for (const e of c.enemies) for (const pt of e.parts || []) pt.statuses = pt.statuses || {};
    for (const h of c.helpers || []) h.block = h.block || 0;
  }
  r.legacy = { ...(r.legacy || {}), toSchema6: { policy: 'keep_character_no_grants', character: r.character } };
  r.v = 6;
  out.run = r;
  return out;
};

// Schema 6 -> 7 (Phase 06.1: Core Gameplay Simplification). Policy: nothing lost, nothing duplicated,
// nothing granted for free. Every conversion is recorded in run.legacy.toSchema7.
// * materials: Satchel slots + pending loot + an undecided victory bundle -> six plain counters,
//   value-preserving (Damaged x1, Intact x2, Pristine x3; data: materials.json legacyQualityValue);
// * equipment: equipped items first, then the rack, fill the three categories (one each); a level >= 2
//   item takes the branch of an installed module that became one of its branches, else its first
//   branch; anything that does not fit is recycled with the normal 50% refund (shown in the notice);
// * consumables -> Mechanism Belt (3 slots); overflow refunded the same way;
// * modules: one consumed as the chosen branch, every other module refunded (module_conversion.json);
// * Bound Cards stay only for equipped items (never duplicated); card ids/upgrades are kept;
// * an active combat is MAPPED (HP, block, piles, energy, intents kept): parts become the enemy's
//   mechanisms (removed -> disabled, broken -> disrupted for 1 action), salvage = broken/removed parts
//   (capped), part Carve Marks -> enemy Marks (capped 3). The UI shows a one-time compatibility notice.
function investedFor(def, level) {
  const rc = getRecipe(getBlueprint(def.blueprint).recipes[0]);
  return normalizeBundle([...rc.materials, ...rc.upgrades.slice(0, level).flatMap((u) => u.materials)]);
}
MIGRATIONS[6] = (p) => {
  const out = { ...p };
  if (!out.run) return out;
  const r = JSON.parse(JSON.stringify(out.run));
  const note = { policy: 'value_preserving_no_grants', materialsFrom: {}, placed: [], refunded: [], modules: [], combat: null };
  // ---- materials
  const pend = [...(r.pendingLoot || [])];
  if (r.pending?.materials && r.pending.materials.state === 'offered') pend.push({ bundle: r.pending.materials.bundle || [] });
  r.materials = legacyToPool(r.inventory?.slots || [], pend);
  note.materialsFrom = { slots: (r.inventory?.slots || []).filter(Boolean).length, pendingLoot: (r.pendingLoot || []).length, undecidedVictory: r.pending?.materials?.state === 'offered' };
  if (r.pending?.materials?.state === 'offered') { r.ledgers.rewards[r.pending.materials.id] = { state: 'claimed', via: 'migration7' }; }
  delete r.inventory; delete r.pendingLoot;
  // ---- workshop
  const old = r.workshop || {};
  const items = old.items || {};
  const w = createWorkshopState(r.character);
  w.blueprints = (old.blueprints || w.blueprints).filter((b) => BLUEPRINTS.has(b));
  for (const b of w.blueprints) w.discovered[b] = old.discovered?.[b] || { source: 'legacy' };
  w.tracked = old.tracked && RECIPES.has(old.tracked) ? old.tracked : null;
  const refund = (lines, why) => { if (lines.length) { addBundle(r.materials, lines); note.refunded.push({ why, lines }); } };
  const usedModules = new Set();
  // Schema 4->5 now builds its empty workshop with the CURRENT shape (equipment = category map), so
  // accept both the Phase 05/06 slot arrays and the Phase 06.1 category object here.
  const listOf = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []);
  const order = [...listOf(old.equipment), ...listOf(old.rack)].filter(Boolean).filter((u) => items[u] && items[u].kind !== 'module');
  const keptEquip = new Set();
  for (const uid of order) {
    const it = items[uid];
    let def; try { def = getProduct(it.defId); } catch { continue; }
    if (def.character && def.character !== r.character) continue;
    const level = Math.min(it.level || 0, (def.levels?.length || 1) - 1);
    const fresh = { uid, kind: def.kind, defId: def.id, level: def.kind === 'belt' ? 0 : level, branch: null, invested: investedFor(def, def.kind === 'belt' ? 0 : level) };
    if (it.boundCard) fresh.boundCard = { ...it.boundCard };
    if (def.kind === 'equipment' && level >= WORKSHOP_RULES.branchLevel - 1) {
      const mods = (it.modules || []).map((m) => items[m]?.defId).filter(Boolean);
      const br = def.branches.find((b) => mods.includes(b.fromModule)) || def.branches[0];
      fresh.branch = br.id;
      const used = (it.modules || []).find((m) => items[m]?.defId === br.fromModule);
      if (used) usedModules.add(used);
    }
    if (def.kind === 'equipment' && !w.equipment[def.category]) { w.equipment[def.category] = uid; w.items[uid] = fresh; keptEquip.add(uid); note.placed.push({ defId: def.id, category: def.category, level, branch: fresh.branch }); }
    else if (def.kind === 'belt' && w.belt.includes(null)) { w.belt[w.belt.indexOf(null)] = uid; w.items[uid] = fresh; note.placed.push({ defId: def.id, belt: true }); }
    else refund(recycleRefund(fresh), `no_free_${def.kind === 'belt' ? 'belt_slot' : def.category}:${def.id}`);
  }
  for (const uid of [...listOf(old.consumables), ...listOf(old.belt)].filter(Boolean)) {
    const it = items[uid]; if (!it) continue;
    let def; try { def = getProduct(it.defId); } catch { continue; }
    const fresh = { uid, kind: 'belt', defId: def.id, level: 0, branch: null, invested: investedFor(def, 0) };
    if (w.belt.includes(null)) { w.belt[w.belt.indexOf(null)] = uid; w.items[uid] = fresh; note.placed.push({ defId: def.id, belt: true }); }
    else refund(recycleRefund(fresh), `no_free_belt_slot:${def.id}`);
  }
  for (const [uid, it] of Object.entries(items)) {
    if (it.kind !== 'module') continue;
    const conv = MODULE_CONVERSION.find((m) => m.module === it.defId);
    if (usedModules.has(uid)) { note.modules.push({ module: it.defId, became: 'branch' }); continue; }
    note.modules.push({ module: it.defId, became: 'refund' });
    refund(normalizeBundle(conv?.refund || []), `module:${it.defId}`);
  }
  // Bound Cards: keep only those of equipped items; remember the upgrade on the kept ones.
  r.deck = r.deck.filter((c) => !c.bound || keptEquip.has(c.bound));
  for (const uid of keptEquip) {
    const it = w.items[uid]; const def = getProduct(it.defId);
    if (def.boundCard && !it.boundCard) it.boundCard = { uid: nextUid(r, 'c'), upgrade: 0 };
    if (def.boundCard && !r.deck.some((c) => c.uid === it.boundCard.uid)) r.deck.push({ uid: it.boundCard.uid, defId: def.boundCard, upgrade: it.boundCard.upgrade || 0, costMod: 0, bound: uid });
  }
  w.tx = old.tx ? { seq: old.tx.seq || 0, recent: [] } : w.tx;
  r.workshop = w;
  syncDerivedStats(r);
  // ---- stats
  const st = r.stats || {};
  st.mechanisms = st.mechanisms || { disrupted: st.parts?.broken || 0, disabled: st.parts?.removed || 0 };
  delete st.parts; delete st.quality;
  st.salvage = st.salvage || 0;
  r.stats = st;
  // ---- active combat
  if (r.combat) {
    const c = r.combat;
    for (const e of c.enemies) {
      const parts = e.parts || [];
      e.mechs = createMechanisms(e.defId, e.uid);
      for (const m of e.mechs) {
        const md = mechDefs(e.defId).find((d) => d.id === m.mechId);
        const pt = parts.find((x) => x.partId === md.legacyPart);
        if (pt?.state === 'removed') m.state = 'disabled';
        else if (pt?.state === 'broken') { m.state = 'disrupted'; m.turns = 1; }
      }
      const marks = parts.reduce((k, x) => k + (x.statuses?.carve_mark || 0), 0);
      if (marks) e.statuses = { ...(e.statuses || {}), carve_mark: Math.min(3, (e.statuses?.carve_mark || 0) + marks) };
      e.salvage = e.primary === false ? 0 : Math.min(salvageCap(e.defId), parts.filter((x) => x.state === 'broken' || x.state === 'removed').length);
      delete e.parts;
    }
    delete c.salvage;
    for (const q of c.player.program || []) if (q.target) q.target = { enemy: q.target.enemy || null };
    c.player.mods = equipmentMods(r);
    note.combat = { mapped: true, roomId: c.roomId };
  }
  if (r.pending && r.pending.kind === 'combat') r.pending = { ...r.pending, materials: { ...(r.pending.materials || {}), state: r.pending.materials?.state === 'offered' ? 'claimed' : (r.pending.materials?.state || 'none') }, blueprints: r.pending.blueprints || [], heal: r.pending.heal || null };
  r.legacy = { ...(r.legacy || {}), toSchema7: note };
  r.v = 7;
  out.run = r;
  out.notices = [...(p.notices || []), { id: 'schema7', at: 'migration', combat: !!note.combat, refunded: note.refunded.length }];
  return out;
};

export function migratePayload(payload, fromSchema, toSchema) {
  let p = payload;
  for (let v = fromSchema; v < toSchema; v++) {
    const step = MIGRATIONS[v];
    if (!step) throw new Error(`No migration from schema ${v}`);
    p = step(p);
  }
  return p;
}
