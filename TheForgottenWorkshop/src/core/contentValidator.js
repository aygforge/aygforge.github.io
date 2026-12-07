// Content audit shared by unit tests and `npm run validate:content`.
// Checks: ID uniqueness, schema fields, cross references (art, loc keys, room kinds), counts.
import { CONTENT } from './contentRegistry.js';
import { CATALOGS } from '../localization/i18n.js';
import { ATLAS_SPRITES, PROP_ATLAS_SPRITES } from '../../assets/generators/props.js';
import { AF_PROP_SPRITES } from '../../assets/generators/propsAssembly.js';
import { SURFACE_GENERATORS } from '../../assets/generators/textures.js';
import { ENEMY_SPRITES } from '../../assets/generators/enemies.js';
import { CARD_ART_IDS } from '../../assets/generators/cardArt.js';
import { CHARACTER_ART_IDS } from '../../assets/generators/charactersArt.js';
import { describeCard } from '../cards/cardText.js';
import { setLanguage, getLanguage } from '../localization/i18n.js';
import { EVENT_SETS } from '../rooms/roomService.js';
import { EVENT_ART_IDS } from '../../assets/generators/events.js';
import { CARD_DEFS, CARD_TYPES, RARITIES, effectiveDef } from '../cards/cardRegistry.js';
const effectiveDefLocal = (c) => effectiveDef(c.id, 1);
import { ENEMY_DEFS, ENCOUNTERS } from '../enemies/enemyRegistry.js';
import { STATUS_DEFS } from '../combat/statusRules.js';
import { MATERIALS, MATERIAL_TYPES } from '../inventory/materialPool.js';
import { MODIFIER_TYPES, MECH_FAMILIES } from '../salvage/mechanismRules.js';
import { ENEMY_LAYERS } from '../../assets/generators/enemies.js';
import { MATERIAL_ICONS } from '../../assets/generators/materials.js';
import { CACHE_TABLES } from '../combat/rewardAuthority.js';
import { WORKSHOP_ICON_IDS } from '../../assets/generators/workshopIcons.js';
import { BLUEPRINTS, RECIPES, PRODUCTS, MODULE_CONVERSION, WORKSHOP_RULES, EFFECT_KINDS, CATEGORIES, contentCounts } from '../workshop/workshopData.js';
const MOD_TYPES = MODIFIER_TYPES;

const BUILDERS = new Set(['sconce', 'shelf', 'crates', 'fabricRolls', 'cutout', 'painting', 'barrel', 'blocks', 'cobweb', 'bunting', 'hanging', 'chest', 'workbench',
  // Phase 07 Assembly Floor 3D builders
  'conveyor', 'assemblyTable', 'pipes', 'valve', 'boiler', 'gearbox', 'gearSpin']);
// Phase 07: condition keys understood by actorRules.evalActorCond (AI rules + conditional moves)
const ACTOR_CONDS = new Set(['hpPctLte', 'phase', 'flag', 'notFlag', 'turnModulo', 'resourceAtMax', 'resourceGte', 'supportsBelowCap', 'canSummon', 'alliesAlive', 'allyOfDef', 'selfMechanismImpaired',
  'alliesMechanismImpaired', 'mechanismState', 'playerBlockGte', 'playerHpPctLte', 'turnGte', 'allyHpPctLte', 'otherEnemiesAlive', 'queueLacks', 'queueBelowCap']);
const ANCHORS = new Set(['wall', 'wallHigh', 'corner', 'ceiling', 'ceilingCorner']);

export function validateContent() {
  const errors = [];
  const warnings = [];
  const art = new Set([...ATLAS_SPRITES.map(([id]) => id), ...AF_PROP_SPRITES.map(([id]) => id), ...Object.keys(SURFACE_GENERATORS), ...ENEMY_SPRITES.map(([id]) => id), ...CARD_ART_IDS, ...CHARACTER_ART_IDS]);
  const locKey = (k, where) => { for (const lang of Object.keys(CATALOGS)) if (!(k in CATALOGS[lang])) errors.push(`missing loc key ${k} [${lang}] (${where})`); };
  const ids = new Set();
  const uniq = (id, where) => { if (ids.has(id)) errors.push(`duplicate id ${id} (${where})`); ids.add(id); };

  // room kinds
  for (const rk of Object.values(CONTENT.roomKinds)) {
    uniq(`room:${rk.id}`, 'room_kinds');
    if (rk.badgeArt && !art.has(rk.badgeArt)) errors.push(`room ${rk.id} badgeArt ${rk.badgeArt} missing`);
    if (rk.door && !['arch', 'plank', 'painted', 'curtain', 'gate'].includes(rk.door)) errors.push(`room ${rk.id} unknown door ${rk.door}`);
    locKey(rk.locName, `room ${rk.id}`); locKey(rk.locDesc, `room ${rk.id}`);
    if (!(rk.availablePhase >= 1 && rk.availablePhase <= 13)) errors.push(`room ${rk.id} availablePhase`);
    // Phase 05 environmental identity (lighting mood per room kind)
    const am = rk.ambience;
    if (!am) errors.push(`room ${rk.id} missing ambience`);
    else {
      for (const c of ['lamp', 'fogTint']) if (!/^#[0-9a-f]{6}$/i.test(am[c] || '')) errors.push(`room ${rk.id} ambience.${c} colour`);
      for (const n of ['lampScale', 'hemiScale']) if (!(am[n] >= 0.5 && am[n] <= 1.6)) errors.push(`room ${rk.id} ambience.${n} range`);
      if (!(am.fogMix >= 0 && am.fogMix <= 1)) errors.push(`room ${rk.id} ambience.fogMix range`);
    }
  }
  // biomes
  for (const b of Object.values(CONTENT.biomes)) {
    uniq(`biome:${b.id}`, 'biomes');
    locKey(b.locName, `biome ${b.id}`);
    for (const k of Object.keys(b.quota)) if (!CONTENT.roomKinds[k]) errors.push(`biome ${b.id} quota references unknown room kind ${k}`);
    const ds = CONTENT.decorSets[b.decorSet];
    if (!ds) { errors.push(`biome ${b.id} decorSet ${b.decorSet} missing`); continue; }
    const dIds = new Set();
    for (const d of ds.decor) {
      if (dIds.has(d.id)) errors.push(`duplicate decor ${d.id}`);
      dIds.add(d.id);
      uniq(`decor:${d.id}`, ds.id);
      if (!BUILDERS.has(d.builder)) errors.push(`decor ${d.id} unknown builder ${d.builder}`);
      if (!ANCHORS.has(d.anchor)) errors.push(`decor ${d.id} unknown anchor ${d.anchor}`);
      if (!(d.weight > 0)) errors.push(`decor ${d.id} weight`);
      for (const a of d.art) if (!art.has(a)) errors.push(`decor ${d.id} art ${a} missing`);
      // Phase 07: a biome's decor sprites must live in THAT biome's prop atlas (one atlas resident per biome)
      const resident = new Set((PROP_ATLAS_SPRITES[b.id] || []).map(([id]) => id));
      for (const a of d.art) if (!a.startsWith('tex_') && !resident.has(a)) errors.push(`decor ${d.id} art ${a} not in the ${b.id} prop atlas`);
      locKey(d.locName, `decor ${d.id}`);
    }
    if (ds.decor.length !== ds.declaredCount) errors.push(`decor count ${ds.decor.length} != declaredCount ${ds.declaredCount}`);
    if (ds.decor.length < ds.targetCount) errors.push(`decor ${ds.id}: ${ds.decor.length}/${ds.targetCount} (Phase 04 requires the full set)`);
    const artSet = ds.decor.map((d) => `${d.builder}:${d.art.join('+')}`); // same builder + same art = a recolour duplicate
    if (new Set(artSet).size !== artSet.length) errors.push(`decor ${ds.id}: two decor types share the same art (no recolour duplicates)`);
    for (const [kind, c] of Object.entries(ds.centerpieces)) {
      if (!CONTENT.roomKinds[kind]) errors.push(`centerpiece for unknown kind ${kind}`);
      if (!BUILDERS.has(c.builder)) errors.push(`centerpiece ${kind} builder`);
      for (const a of c.art) if (!art.has(a)) errors.push(`centerpiece ${kind} art ${a} missing`);
    }
    if (!b.audio?.music || !b.audio?.ambience) errors.push(`biome ${b.id} audio ids`);
  }
  // characters (Phase 06: generic CharacterDef — one resolver, behaviour is data)
  const RES = new Set(['thread', 'windup', 'sharpness']);
  for (const c of Object.values(CONTENT.characters)) {
    uniq(`char:${c.id}`, 'characters');
    locKey(c.locName, `char ${c.id}`); locKey(c.locDesc, `char ${c.id}`); locKey(c.resource.locName, `char ${c.id}`);
    for (const k of ['storyLoc', 'playstyleLoc']) if (c[k]) locKey(c[k], `char ${c.id}`); else errors.push(`char ${c.id} ${k}`);
    for (const k of ['handsArt', 'portraitArt', 'selectArt', 'resourceIcon']) if (!art.has(c[k])) errors.push(`char ${c.id} ${k} ${c[k]} missing`);
    if (!(c.baseStats.maxHp > 0)) errors.push(`char ${c.id} maxHp`);
    if (c.baseStats.energyPerTurn !== 3 || c.baseStats.drawPerTurn !== 5 || c.baseStats.handCap !== 10) errors.push(`char ${c.id} energy/draw/hand must be 3/5/10`);
    if (!RES.has(c.resource.id)) errors.push(`char ${c.id} resource ${c.resource.id}`);
    if (!(c.resource.max > 0) || !(c.resource.startOfCombat >= 0) || c.resource.startOfCombat > c.resource.max) errors.push(`char ${c.id} resource lifecycle`);
    if (!['cap', 'jam'].includes(c.resource.overflow || 'cap')) errors.push(`char ${c.id} overflow`);
    if (c.resource.overflow === 'jam' && !c.mechanism) errors.push(`char ${c.id} jam overflow needs a mechanism`);
    if (c.mechanism && !CARD_DEFS.has(c.mechanism.jamCard)) errors.push(`char ${c.id} jamCard`);
    const deckN = c.starterDeck.reduce((n, s) => n + (s.count || 1), 0);
    if (deckN !== 10) errors.push(`char ${c.id} starter deck has ${deckN} cards (10 required)`);
    for (const s of c.starterDeck) { const d = CARD_DEFS.get(s.card); if (!d) errors.push(`char ${c.id} starter card ${s.card} missing`); else if (d.owner !== c.id) errors.push(`char ${c.id} starter card ${s.card} owned by ${d.owner}`); }
    for (const pool of c.rewardPools || []) if (pool !== 'common' && pool !== c.id) errors.push(`char ${c.id} rewardPool ${pool}`);
    const startBps = [...BLUEPRINTS.values()].filter((b) => b.discovery?.start && (b.character === c.id || b.character === null)).map((b) => b.id).sort();
    if (JSON.stringify([...(c.starterBlueprints || [])].sort()) !== JSON.stringify(startBps)) errors.push(`char ${c.id} starterBlueprints != derived start set`);
    if (!(c.buildFamilies?.length >= 3)) errors.push(`char ${c.id} needs 3 build families`);
    for (const b of c.buildFamilies || []) locKey(b.locName, `char ${c.id} build`);
  }
  // cards
  const OPS = new Set(['damage', 'block', 'gainThread', 'spendThread', 'draw', 'gainEnergy', 'heal', 'loseHp', 'applyStatus', 'summon', 'repairHelper', 'helperAct', 'addCard', 'if', 'disrupt', 'salvage', 'restoreMechanism', 'discard', 'drawNextTurn', 'energyNextTurn', 'costModify',
    'reduceBlock', 'summonSupport', 'commandAllies', 'gainResource', 'spendResource', 'setFlag', 'clearFlag', 'interceptor', 'ifActor',
    'gainRes', 'spendRes', 'program', 'triggerProgram', 'advanceProgram', 'cancelProgram', 'repairMechanism', 'jamMechanism', 'markEnemy', 'clearMarks', 'blockHelper', 'enqueue']);
  // Phase 06.1: legacy part ops / targets must be gone from every data layer.
  const LEGACY_OPS = new Set(['dismantle', 'exposePart', 'loosenPart', 'securePart', 'repairPart', 'markPart']);
  const ALL_HELPERS = Object.assign({}, ...Object.values(CONTENT.characters).map((ch) => ch.helpers || {}));
  const SOURCES = new Set(['thread', 'windup', 'sharpness', 'played', 'marks', 'program', 'block']);
  const checkEffects = (effs, where) => {
    for (const e of effs || []) {
      if (LEGACY_OPS.has(e.op)) errors.push(`${where}: legacy part op ${e.op}`);
      else if (!OPS.has(e.op)) errors.push(`${where}: unknown op ${e.op}`);
      if (e.op === 'disrupt' && e.families && !e.families.every((f) => MECH_FAMILIES.includes(f))) errors.push(`${where}: disrupt family`);
      if (e.op === 'salvage' && !(e.amount >= 0)) errors.push(`${where}: salvage amount`);
      if (e.op === 'applyStatus' && !STATUS_DEFS.has(e.status)) errors.push(`${where}: unknown status ${e.status}`);
      if (e.op === 'addCard' && !CARD_DEFS.has(e.card)) errors.push(`${where}: unknown card ${e.card}`);
      if (e.op === 'summon' && !ALL_HELPERS[e.helper]) errors.push(`${where}: unknown helper ${e.helper}`);
      if (e.amountFrom && !SOURCES.has(e.amountFrom.source)) errors.push(`${where}: amountFrom ${e.amountFrom.source}`);
      if (e.op === 'program') { if (!(e.delay >= 1) || !['turn_start', 'turn_end'].includes(e.trigger || 'turn_start') || !['fizzle', 'front', 'body'].includes(e.fallback || 'fizzle')) errors.push(`${where}: program schedule`); checkEffects(e.effects, where + ' program'); }
      if ((e.op === 'gainRes' || e.op === 'spendRes') && e.res && !SOURCES.has(e.res)) errors.push(`${where}: res ${e.res}`);
      if (e.op === 'damage' && !(e.amount >= 0) ) errors.push(`${where}: damage amount`);
      if (e.op === 'if' || e.op === 'ifActor') { checkEffects(e.then, where); checkEffects(e.else, where); }
      if (e.op === 'summonSupport') for (const sid of e.sequence || [e.support]) if (ENEMY_DEFS.get(sid)?.role !== 'support') errors.push(`${where}: summon target ${sid} is not a support`);
      if (e.op === 'interceptor') for (const sid of e.priority || []) if (ENEMY_DEFS.get(sid)?.role !== 'support') errors.push(`${where}: interceptor ${sid}`);
    }
  };
  for (const c of CARD_DEFS.values()) {
    uniq(`card:${c.id}`, 'cards');
    if (!CARD_TYPES.includes(c.type)) errors.push(`card ${c.id} type`);
    if (!RARITIES.includes(c.rarity)) errors.push(`card ${c.id} rarity`);
    if (!['enemy', 'self', 'none', 'all_enemies', 'random_enemy'].includes(c.target)) errors.push(`card ${c.id} target ${c.target}`);
    const enemyOps = (c.effects || []).filter((e) => ['disrupt', 'salvage', 'markEnemy', 'clearMarks'].includes(e.op) && !e.target);
    if (enemyOps.length && c.target !== 'enemy') errors.push(`card ${c.id} has single-enemy ops but target ${c.target}`);
    if (!['any', ...Object.keys(CONTENT.characters)].includes(c.owner)) errors.push(`card ${c.id} owner ${c.owner}`);
    if (c.resCost && c.owner === 'any') errors.push(`card ${c.id}: shared card with a character-resource cost`);
    for (const k of Object.keys(c.requires || {})) if (!['helper', 'threadMin', 'resMin', 'mechanism', 'programMin'].includes(k)) errors.push(`card ${c.id} requires ${k}`);
    // the card's own text is generated from its effects: it must resolve fully in every language
    const lang0 = getLanguage();
    for (const lang of Object.keys(CATALOGS)) for (const up of c.upgrade ? [0, 1] : [0]) {
      let t = '';
      setLanguage(lang);
      try { const d = describeCard(c.id, up, null, c.owner === 'any' ? 'tailor' : c.owner); t = [d.name, d.text, ...d.keywords].join(' | '); } catch (err) { errors.push(`card ${c.id} text: ${err.message}`); }
      if (!t.replace(/[| ]/g, '').length || /⟦|\{\w+\}|undefined|NaN|\b(fx|kw|res|status|card|helper|dmgtype)\.[a-z_]+/.test(t)) errors.push(`card ${c.id} text unresolved [${lang}${up ? '+' : ''}]: ${t.slice(0, 80)}`);
    }
    setLanguage(lang0);
    if (!art.has(c.art)) errors.push(`card ${c.id} art ${c.art} missing`);
    if (!(c.cost >= 0)) errors.push(`card ${c.id} cost`);
    locKey(`card.${c.id}.name`, `card ${c.id}`);
    checkEffects(c.effects, `card ${c.id}`);
    checkEffects(c.endOfTurnInHand, `card ${c.id}`);
    // Every upgrade patch path must exist on the base def (Phase 06.1: all 200 upgrade variants re-validated).
    if (c.upgrade) for (const k of Object.keys(c.upgrade)) {
      const keys = k.split('.'); let o = c; let ok = true;
      for (let i = 0; i < keys.length - 1; i++) { o = o?.[keys[i]]; if (o === undefined) { ok = false; break; } }
      // the parent must exist; the leaf may be new (e.g. adding amountFrom.add or exhaust:false)
      if (!ok || typeof o !== 'object' || o === null) errors.push(`card ${c.id} upgrade path ${k}`);
    }
    if (c.upgrade) checkEffects(effectiveDefLocal(c).effects, `card ${c.id}+`);
  }
  // enemies & encounters
  for (const e of ENEMY_DEFS.values()) {
    uniq(`enemy:${e.id}`, 'enemies');
    if (!art.has(e.art)) errors.push(`enemy ${e.id} art missing`);
    locKey(e.locName, `enemy ${e.id}`);
    for (const rid of Object.keys(e.resources || {})) locKey(`combat.${rid}`, `enemy ${e.id} resource label`);
    for (const m of e.moves) { checkEffects(m.effects, `enemy ${e.id}.${m.id}`); locKey(`move.${m.id}`, `enemy ${e.id}`); }
    const ids = e.moves.map((m) => m.id);
    if (!e.ai.fallback || !ids.includes(e.ai.fallback)) errors.push(`enemy ${e.id} ai fallback missing`);
    for (const f of Object.values(e.ai.phaseFallback || {})) if (!ids.includes(f)) errors.push(`enemy ${e.id} phase fallback ${f}`);
    // Phase 07: condition vocabulary + Production Queue integrity
    const conds = [...e.moves.flatMap((m) => m.when || []), ...(e.ai.rules || []).flatMap((r) => r.when || []), ...Object.values(e.ai.phases || {}).flat().flatMap((r) => r.when || []), ...(e.phases || []).map((p) => p.when)];
    for (const c of conds) for (const k of Object.keys(c || {})) if (!ACTOR_CONDS.has(k)) errors.push(`enemy ${e.id}: unknown condition ${k}`);
    for (const r of [...(e.ai.rules || []), ...Object.values(e.ai.phases || {}).flat()]) if (!ids.includes(r.move)) errors.push(`enemy ${e.id}: ai rule move ${r.move}`);
    const queued = e.moves.filter((m) => m.queued).map((m) => m.id);
    for (const m of e.moves) for (const f of m.effects) if (f.op === 'enqueue') {
      if (!queued.includes(f.move)) errors.push(`enemy ${e.id}.${m.id}: enqueue target ${f.move} is not a queued move`);
      if (!(e.queue?.cap >= 1 && e.queue.cap <= 2)) errors.push(`enemy ${e.id}: queue cap must be 1-2`);
      if (!(f.countdown >= 1 && f.countdown <= 3)) errors.push(`enemy ${e.id}.${m.id}: queue countdown must be 1-3 (short, visible)`);
    }
    for (const q of queued) {
      if ([...(e.ai.rules || []), ...Object.values(e.ai.phases || {}).flat()].some((r) => r.move === q) || e.ai.fallback === q) errors.push(`enemy ${e.id}: queued move ${q} must never be AI-picked`);
      if (!e.moves.some((m) => m.effects.some((f) => f.op === 'enqueue' && f.move === q))) errors.push(`enemy ${e.id}: queued move ${q} is never scheduled`);
    }
    // Phase 06.1 mechanisms: normal 1, elite 2, boss 3-4, supports none. Stable ids, layers, behaviour change.
    const want = { normal: [1, 1], elite: [2, 2], boss: [3, 4], support: [0, 0] }[e.role] || [0, 4];
    const ms = e.mechanisms || [];
    if ((e.parts || []).length) errors.push(`enemy ${e.id} still has legacy parts`);
    if (ms.length < want[0] || ms.length > want[1]) errors.push(`enemy ${e.id} (${e.role}) has ${ms.length} mechanisms, expected ${want.join('-')}`);
    if (e.role === 'support' && e.loot) errors.push(`support ${e.id} must have no independent loot`);
    for (const m of ms) {
      uniq(`mech:${m.id}`, `enemy ${e.id}`);
      locKey(m.locName, `mech ${m.id}`); locKey(m.locDesc, `mech ${m.id}`);
      if (!MECH_FAMILIES.includes(m.family)) errors.push(`mech ${m.id} family ${m.family}`);
      if (!ENEMY_LAYERS[e.art]?.includes(m.layer)) errors.push(`mech ${m.id} layer ${m.layer} not drawn by ${e.art}`);
      if (!(m.disruptTurns >= 1)) errors.push(`mech ${m.id} disruptTurns`);
      for (const l of m.links || []) if (!ids.includes(l)) errors.push(`mech ${m.id} link ${l}`);
      for (const st of ['disrupted', 'disabled']) {
        if (!(m[st] || []).length) errors.push(`mech ${m.id} must change behaviour when ${st}`);
        for (const md of m[st] || []) {
          if (!MOD_TYPES.includes(md.type)) errors.push(`mech ${m.id} modifier ${md.type}`);
          if (md.move && !ids.includes(md.move)) errors.push(`mech ${m.id} modifier move ${md.move}`);
          if (md.type === 'disableMove' && (md.move === e.ai.fallback || Object.values(e.ai.phaseFallback || {}).includes(md.move))) errors.push(`mech ${m.id} disables a fallback move`);
          if (md.type === 'queueHold' && !queued.includes(md.move)) errors.push(`mech ${m.id} queueHold on non-queued move ${md.move}`);
          // Phase 06.1 regression guard: a cooldown set by a mechanism state must be longer than the move's own cooldown (else it changes nothing)
          if (md.type === 'cooldownSet') { const mv = e.moves.find((x) => x.id === md.move); if (!(md.value > (mv?.cooldown || 0))) errors.push(`mech ${m.id} cooldownSet ${md.value} does not exceed ${md.move} cooldown ${mv?.cooldown || 0}`); }
        }
      }
      if (e.role === 'boss' && !(m.protection?.disableFromPhase >= 1)) errors.push(`boss mech ${m.id} needs protection`);
    }
    if (e.role === 'boss' && !(e.mechanismRules?.maxDisabled >= 1 && e.mechanismRules.maxDisabled < ms.length)) errors.push(`boss ${e.id}: maxDisabled must keep fallback behaviour`);
    if (e.loot) {
      const matOk = (l) => MATERIAL_TYPES.includes(l.material) && Number.isInteger(l.qty) && l.qty > 0 && l.quality === undefined;
      for (const en of e.loot.body?.entries || []) for (const l of en.items) if (!matOk(l)) errors.push(`enemy ${e.id} base loot ${JSON.stringify(l)}`);
      if (!Array.isArray(e.loot.bonus) || e.loot.bonus.length !== { normal: 2, elite: 3, boss: 4 }[e.role]) errors.push(`enemy ${e.id} Smart Salvage bonus table size`);
      for (const b of e.loot.bonus || []) for (const l of b) if (!matOk(l)) errors.push(`enemy ${e.id} bonus loot`);
      const bp = e.loot.blueprint;
      if (!bp || !['salvage', 'disabled', 'victory'].includes(bp.when) || !bp.known?.every(matOk)) errors.push(`enemy ${e.id} blueprint discovery`);
      for (const id of bp?.ids || []) if (!BLUEPRINTS.has(id)) errors.push(`enemy ${e.id} blueprint ${id}`);
      const owners = new Set((bp?.ids || []).map((id) => BLUEPRINTS.get(id)?.character ?? 'common'));
      for (const o of ['tailor', 'clockmaker', 'carver', 'common']) if (!owners.has(o)) errors.push(`enemy ${e.id}: blueprint list needs a ${o} entry (never another artisan's only)`);
    }
    if (e.ai.type === 'cycle' && !e.ai.order.every((x) => ids.includes(x))) errors.push(`enemy ${e.id} ai cycle refs`);
    if (e.ai.type === 'weighted' && !Object.keys(e.ai.weights).every((x) => ids.includes(x))) errors.push(`enemy ${e.id} ai weight refs`);
  }
  for (const enc of ENCOUNTERS.values()) {
    if (!enc.enemies.length || enc.enemies.length > 3) errors.push(`encounter ${enc.id} size`); // max 3 primary actors
    for (const id of enc.enemies) if (!ENEMY_DEFS.has(id)) errors.push(`encounter ${enc.id} unknown enemy ${id}`);
    for (const id of enc.enemies) if (ENEMY_DEFS.get(id)?.role === 'support') errors.push(`encounter ${enc.id} lists a support as primary`);
    for (const k of ['weight', 'difficulty', 'staging', 'context']) if (enc[k] === undefined) errors.push(`encounter ${enc.id} missing ${k}`);
    locKey(`encounter.${enc.id}.name`, `encounter ${enc.id}`);
  }
  // Phase 07: per-biome content targets (Storage Halls unchanged; Assembly Floor 20 encounters 6/8/6, 10 normals)
  const BIOME_TARGETS = { storage_halls: { normals: 8, enc: 16, tiers: [5, 6, 5], elites: 1, bosses: 1, supports: 4 }, assembly_floor: { normals: 10, enc: 20, tiers: [6, 8, 6], elites: 2, bosses: 1, supports: 4 } };
  for (const [biome, tg] of Object.entries(BIOME_TARGETS)) {
    const normals = [...ENCOUNTERS.values()].filter((e) => e.context === 'normal' && e.biome === biome);
    const byTier = (t) => normals.filter((e) => e.tier === t).length;
    if (normals.length !== tg.enc) errors.push(`${biome}: expected ${tg.enc} normal encounters, got ${normals.length}`);
    if (byTier('early') !== tg.tiers[0] || byTier('mid') !== tg.tiers[1] || byTier('late') !== tg.tiers[2]) errors.push(`${biome}: normal encounter tiers must be ${tg.tiers.join('/')}`);
    const sig = normals.map((e) => [...e.enemies].sort().join('+'));
    if (new Set(sig).size !== sig.length) errors.push(`${biome}: two normal encounters differ only by enemy order`);
    const defs = [...ENEMY_DEFS.values()].filter((e) => e.biome === biome);
    for (const [role, n] of [['normal', tg.normals], ['elite', tg.elites], ['boss', tg.bosses], ['support', tg.supports]]) if (defs.filter((e) => e.role === role).length !== n) errors.push(`${biome} needs ${n} ${role} enemies`);
    for (const enc of ENCOUNTERS.values()) if (enc.biome === biome) for (const id of enc.enemies) if (ENEMY_DEFS.get(id)?.biome !== biome) errors.push(`encounter ${enc.id} uses ${id} from another biome`);
    // every normal enemy of the biome appears in at least one of its encounters
    for (const d of defs.filter((x) => x.role === 'normal')) if (!normals.some((e) => e.enemies.includes(d.id))) errors.push(`${biome}: enemy ${d.id} is in no encounter`);
    for (const ctx of ['elite', 'boss']) if (![...ENCOUNTERS.values()].some((e) => e.biome === biome && e.context === ctx)) errors.push(`${biome}: missing ${ctx} encounter`);
  }
  if (![...ENCOUNTERS.values()].some((e) => e.context === 'elite') || ![...ENCOUNTERS.values()].some((e) => e.context === 'boss')) errors.push('missing elite/boss encounter');
  for (const tier of ['early', 'mid', 'late']) if (![...ENCOUNTERS.values()].some((e) => e.tier === tier)) errors.push(`no ${tier} encounter`);
  for (const s of STATUS_DEFS.values()) { locKey(s.locName, `status ${s.id}`); locKey(s.locDesc, `status ${s.id}`); }
  // materials & cache
  if (MATERIALS.length !== 6) errors.push(`expected 6 materials, got ${MATERIALS.length}`);
  for (const m of MATERIALS) { locKey(m.locName, `mat ${m.id}`); locKey(m.locDesc, `mat ${m.id}`); if (!MATERIAL_ICONS.includes(m.icon)) errors.push(`mat ${m.id} icon`); }
  for (const [biome, cacheTable] of Object.entries(CACHE_TABLES)) {
    if (cacheTable.biome !== biome) errors.push(`cache table ${cacheTable.id} biome`);
    if (cacheTable.entries.reduce((n, e) => n + e.weight, 0) !== 14) errors.push(`${biome} cache table weight must total 14 (GDD)`);
    for (const en of cacheTable.entries) if (!MATERIAL_TYPES.includes(en.material) || en.quality !== undefined) errors.push('cache material ' + en.material);
  }
  // events (Phase 07: every playable biome has its own set; ids unique; exact effect vocabulary)
  const EVENT_EFFECTS = new Set(['hpLoss', 'materials', 'healPct', 'healMin', 'card', 'curse', 'cost', 'blueprint', 'upgradeCard']);
  const seenEv = new Set();
  for (const [biome, set] of Object.entries(EVENT_SETS)) {
    if (set.biome !== biome) errors.push(`event set ${biome} biome`);
    if (!set.safeRoom?.healPct) errors.push(`event set ${biome} safe room rule`);
    for (const ev of set.events) {
      if (seenEv.has(ev.id)) errors.push(`duplicate event ${ev.id}`);
      seenEv.add(ev.id);
      if (!EVENT_ART_IDS.includes(ev.art)) errors.push(`event ${ev.id} art ${ev.art}`);
      locKey(`event.${ev.id}.title`, `event ${ev.id}`); locKey(`event.${ev.id}.text`, `event ${ev.id}`);
      if (!ev.options?.length) errors.push(`event ${ev.id} has no options`);
      if (!ev.options.some((o) => !o.effects?.cost && !o.effects?.hpLoss)) errors.push(`event ${ev.id} has no free option (could soft-lock a poor or wounded player)`);
      for (const o of ev.options || []) {
        locKey(`event.${ev.id}.${o.id}`, `event ${ev.id}`);
        const e = o.effects || {};
        for (const k of Object.keys(e)) if (!EVENT_EFFECTS.has(k)) errors.push(`event ${ev.id}.${o.id}: unknown effect ${k}`);
        for (const l of [...(e.materials || []), ...(e.cost || [])]) if (!MATERIAL_TYPES.includes(l.material) || l.quality !== undefined || !(l.qty > 0)) errors.push(`event ${ev.id} material`);
        if (e.blueprint && !WORKSHOP_RULES.discovery[e.blueprint]) errors.push(`event ${ev.id}.${o.id}: discovery rule ${e.blueprint}`);
        if (e.curse && !CARD_DEFS.has(e.curse)) errors.push(`event ${ev.id}.${o.id}: curse ${e.curse}`);
      }
    }
  }
  for (const b of BLUEPRINTS.values()) if (!b.availability?.biomes?.length) errors.push(`blueprint ${b.id} has no availability`);
  // catalogs parity
  const langs = Object.keys(CATALOGS);
  for (const l of langs) for (const k of Object.keys(CATALOGS[l])) for (const o of langs) if (!(k in CATALOGS[o])) errors.push(`loc key ${k} in ${l} missing in ${o}`);
  for (const l of langs) for (const [k, v] of Object.entries(CATALOGS[l])) if (typeof v !== 'string' || !v.trim()) errors.push(`empty loc ${l}:${k}`);
  // placeholder params consistent between languages
  for (const k of Object.keys(CATALOGS.en)) {
    const p = (s) => [...(s || '').matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    if (CATALOGS.tr[k] !== undefined && p(CATALOGS.en[k]) !== p(CATALOGS.tr[k])) errors.push(`loc params differ for ${k}`);
  }
  const counts = {
    roomKinds: Object.keys(CONTENT.roomKinds).length,
    biomes: Object.keys(CONTENT.biomes).length,
    decorStorageHalls: CONTENT.decorSets.storage_halls_decor.decor.length,
    decorAssemblyFloor: CONTENT.decorSets.assembly_floor_decor.decor.length,
    atlasSprites: ATLAS_SPRITES.length,
    atlasSpritesAssemblyFloor: PROP_ATLAS_SPRITES.assembly_floor.length,
    surfaceTextures: Object.keys(SURFACE_GENERATORS).length,
    locKeys: Object.keys(CATALOGS.en).length,
    characters: Object.keys(CONTENT.characters).length,
    cards: CARD_DEFS.size,
    tailorCards: [...CARD_DEFS.values()].filter((c) => c.owner === 'tailor').length,
    enemies: ENEMY_DEFS.size,
    normalEnemies: [...ENEMY_DEFS.values()].filter((e) => e.role === 'normal').length,
    elites: [...ENEMY_DEFS.values()].filter((e) => e.role === 'elite').length,
    bosses: [...ENEMY_DEFS.values()].filter((e) => e.role === 'boss').length,
    supports: [...ENEMY_DEFS.values()].filter((e) => e.role === 'support').length,
    normalEncounters: [...ENCOUNTERS.values()].filter((e) => e.context === 'normal').length,
    encounters: ENCOUNTERS.size,
    statuses: STATUS_DEFS.size,
    cardArt: CARD_ART_IDS.length,
    mechanisms: [...ENEMY_DEFS.values()].reduce((n, e) => n + (e.mechanisms || []).length, 0),
    materials: MATERIALS.length,
  };
  const cardAccounting = accountCards();
  const ws = validateWorkshopContent();
  errors.push(...ws);
  counts.workshop = contentCounts();

  // A temporary token / status / upgrade variant must never be miscounted as a collectible card.
  const A = cardAccounting;
  if (A.unique210 !== 210) errors.push(`unique card total ${A.unique210} != 210`);
  for (const [k, want] of Object.entries({ tailor: 50, clockmaker: 50, carver: 50, common: 20, crafted: 30, statusCurseSpecial: 10 })) if (A.byCategory[k] !== want) errors.push(`card category ${k}: ${A.byCategory[k]}/${want}`);
  if (A.unique210 + A.tokens !== A.baseDefs) errors.push('card accounting does not add up');
  for (const id of A.unreachable) errors.push(`card ${id} is unreachable`);
  return { ok: errors.length === 0, errors, warnings, counts, cardAccounting };
}

/**
 * Card accounting against the 210 unique base CardDef target (GDD: 50 per character ×3 + 20 common
 * + 30 crafted + 10 status/curse/special). Upgrade variants are patches on a base CardDef and are NOT
 * separate cards; temporary tokens (e.g. sp_scrap_patch) are tracked apart and never counted.
 * Reachability: every counted card has at least one real source (starter deck, reward pool, product
 * Bound Card, an addCard op / jam card / enemy move, or an event curse).
 */
export function accountCards() {
  const defs = [...CARD_DEFS.values()];
  const isStatus = (c) => ['status', 'curse'].includes(c.type);
  const tokens = defs.filter((c) => c.temporary && !isStatus(c));
  const counted = defs.filter((c) => !tokens.includes(c));
  const chars = Object.keys(CONTENT.characters);
  const byCategory = Object.fromEntries(chars.map((id) => [id, counted.filter((c) => c.pool === id).length]));
  byCategory.common = counted.filter((c) => c.pool === 'common').length;
  byCategory.crafted = counted.filter((c) => c.pool === 'crafted').length;
  byCategory.statusCurseSpecial = counted.filter((c) => c.pool === 'special').length;
  // reachability sources
  const src = new Map();
  const add = (id, how) => { if (!src.has(id)) src.set(id, new Set()); src.get(id).add(how); };
  for (const ch of Object.values(CONTENT.characters)) {
    for (const s of ch.starterDeck) add(s.card, `starter:${ch.id}`);
    for (const c of counted) if ((ch.rewardPools || [ch.rewardPool]).includes(c.pool) && ['common', 'uncommon', 'rare'].includes(c.rarity) && !c.bound && !isStatus(c)) add(c.id, `reward:${ch.id}`);
    if (ch.mechanism?.jamCard) add(ch.mechanism.jamCard, 'jam');
  }
  for (const p of PRODUCTS.values()) if (p.boundCard) add(p.boundCard, `product:${p.id}`);
  const walk = (effs, how) => { for (const e of effs || []) { if (e.op === 'addCard') add(e.card, how); walk(e.then, how); walk(e.else, how); walk(e.effects, how); } };
  for (const c of defs) { walk(c.effects, `card:${c.id}`); walk(c.endOfTurnInHand, `card:${c.id}`); }
  for (const e of ENEMY_DEFS.values()) for (const m of e.moves) walk(m.effects, `enemy:${e.id}`);
  for (const set of Object.values(EVENT_SETS)) for (const ev of set.events) for (const o of ev.options || []) if (o.effects?.curse) add(o.effects.curse, `event:${ev.id}`);
  const rewardEligible = counted.filter((c) => [...(src.get(c.id) || [])].some((h) => h.startsWith('reward:')));
  return {
    baseDefs: defs.length,
    unique210: counted.length,
    byCategory,
    tokens: tokens.length,
    tokenIds: tokens.map((c) => c.id),
    starterDefinitions: counted.filter((c) => c.rarity === 'starter').length,
    rewardEligible: rewardEligible.length,
    rewardByCharacter: Object.fromEntries(chars.map((id) => [id, rewardEligible.filter((c) => src.get(c.id).has(`reward:${id}`)).length])),
    rewardByRarity: Object.fromEntries(['common', 'uncommon', 'rare'].map((r) => [r, rewardEligible.filter((c) => c.rarity === r).length])),
    boundCards: counted.filter((c) => c.pool === 'crafted' && c.bound).length,
    statusCurse: counted.filter(isStatus).length,
    upgradeVariants: counted.filter((c) => c.upgrade).length,
    starterDeckInstances: Object.fromEntries(Object.values(CONTENT.characters).map((ch) => [ch.id, ch.starterDeck.reduce((n, e) => n + (e.count || 1), 0)])),
    unreachable: counted.filter((c) => !src.has(c.id)).map((c) => c.id),
    sources: Object.fromEntries([...src].map(([k, v]) => [k, [...v]])),
  };
}

/**
 * Workshop content audit (Phase 06.1): Blueprint <-> Recipe <-> Product references, three equipment
 * categories with finite 3-level paths and 2-3 Level-2 branches, Belt items (Energy cost, combat use),
 * plain six-material lines, loc keys, icons, Bound Cards, recycle never >= cost, module conversion coverage.
 */
export function validateWorkshopContent() {
  const errors = [];
  const types = new Set(MATERIAL_TYPES);
  const icons = new Set(WORKSHOP_ICON_IDS);
  const loc = (k, w) => { for (const lang of Object.keys(CATALOGS)) if (!(k in CATALOGS[lang])) errors.push(`missing loc ${k} [${lang}] (${w})`); };
  const lines = (ls, w) => { if (!Array.isArray(ls) || !ls.length) errors.push(`${w}: no material lines`); for (const l of ls || []) { if (!types.has(l.material)) errors.push(`${w}: bad material ${l.material}`); if (l.quality !== undefined) errors.push(`${w}: legacy quality`); if (!(Number.isInteger(l.qty) && l.qty > 0)) errors.push(`${w}: bad qty`); } };
  const fxLoc = (e, w) => {
    if (e.kind === 'conditional') { const c = e.when || {}; loc(c.helper !== undefined ? 'ws.when.helper' : c.mechanism !== undefined ? `ws.when.mechanism_${c.mechanism}` : c.programMin !== undefined ? 'ws.when.program_min' : 'ws.when.hp_below', w); if (e.effect) fxLoc(e.effect, w); }
    else loc(`ws.fx.${e.kind}`, w);
  };
  const effects = (list, w) => { for (const e of list) { fxLoc(e, w); if (!EFFECT_KINDS.includes(e.kind)) errors.push(`${w}: unknown effect ${e.kind}`); if (e.kind === 'conditional') { if (!EFFECT_KINDS.includes(e.effect?.kind)) errors.push(`${w}: bad conditional`); if (!e.when || (e.when.helper === undefined && e.when.hpBelowPct === undefined && e.when.mechanism === undefined && e.when.programMin === undefined)) errors.push(`${w}: bad condition`); } if (e.kind === 'startStatus' && !STATUS_DEFS.has(e.status)) errors.push(`${w}: unknown status`); } };
  const sum = (ls) => ls.reduce((n, l) => n + l.qty, 0);
  for (const b of BLUEPRINTS.values()) {
    loc(b.locName, b.id);
    for (const r of b.recipes) { const rc = RECIPES.get(r); if (!rc) errors.push(`${b.id}: recipe ${r} missing`); else if (rc.blueprint !== b.id) errors.push(`${b.id}: recipe back-reference`); }
    for (const p of b.products) if (!PRODUCTS.has(p)) errors.push(`${b.id}: product ${p} missing`);
    if (![1, 2, 3].includes(b.tier)) errors.push(`${b.id}: tier`);
    if (b.character !== null && !CONTENT.characters[b.character]) errors.push(`${b.id}: character ${b.character} has no runtime support`);
  }
  for (const rc of RECIPES.values()) {
    if (!BLUEPRINTS.has(rc.blueprint)) errors.push(`${rc.id}: blueprint`);
    const pd = PRODUCTS.get(rc.product);
    if (!pd) { errors.push(`${rc.id}: product`); continue; }
    lines(rc.materials, rc.id);
    for (const u of rc.upgrades) lines(u.materials, `${rc.id} upgrade ${u.level}`);
    if (pd.kind === 'equipment' && rc.upgrades.length !== pd.levels.length - 1) errors.push(`${rc.id}: upgrade count != product levels`);
    if (pd.kind === 'belt' && rc.upgrades.length) errors.push(`${rc.id}: belt items have no upgrades`);
    // No craft -> recycle loop: the refund is strictly below the total invested.
    const invested = sum(rc.materials) + rc.upgrades.reduce((n, u) => n + sum(u.materials), 0);
    if (Math.floor(invested * WORKSHOP_RULES.recycle.refundPct / 100) >= invested) errors.push(`${rc.id}: recycle >= cost`);
  }
  for (const p of PRODUCTS.values()) {
    loc(p.locName, p.id); loc(p.locDesc, p.id);
    if (!icons.has(p.art)) errors.push(`${p.id}: icon ${p.art} missing`);
    for (const k of ['durability', 'repair', 'modules', 'dismantle']) if (p[k] !== undefined) errors.push(`${p.id}: legacy field ${k}`);
    if (p.kind === 'equipment') {
      if (!CATEGORIES.includes(p.category)) errors.push(`${p.id}: category ${p.category}`);
      if (p.levels?.length !== 3) errors.push(`${p.id}: equipment needs exactly 3 levels`);
      for (const l of p.levels || []) effects(l.effects, p.id);
      if (!(p.branches?.length >= 2 && p.branches.length <= 3)) errors.push(`${p.id}: needs 2-3 Level-2 branches`);
      if (new Set((p.branches || []).map((b) => b.id)).size !== (p.branches || []).length) errors.push(`${p.id}: duplicate branch`);
      for (const b of p.branches || []) { effects(b.effects, `${p.id}/${b.id}`); loc(`ws.branch.${b.id}`, `${p.id}/${b.id}`); }
    } else if (p.kind === 'belt') {
      const u = p.use;
      if (!u || u.context !== 'combat' || !['none', 'enemy'].includes(u.target) || !(u.cost >= 0 && u.cost <= 2)) errors.push(`${p.id}: belt use`);
      for (const e of u?.effects || []) { loc(`ws.use.${e.op}`, p.id); if (['disrupt', 'salvage', 'markEnemy'].includes(e.op) && u.target !== 'enemy') errors.push(`${p.id}: enemy op without enemy target`); }
    } else errors.push(`${p.id}: kind ${p.kind}`);
    if (p.boundCard) { const c = CARD_DEFS.get(p.boundCard); if (!c || c.pool !== 'crafted' || !c.bound) errors.push(`${p.id}: bound card ${p.boundCard}`); else if (c.owner !== 'any' && c.owner !== p.character) errors.push(`${p.id}: bound card ${p.boundCard} owner ${c.owner} != product character ${p.character}`); if (p.kind !== 'equipment') errors.push(`${p.id}: only equipment carries a Bound Card`); }
  }
  // 30 legacy modules: each is a branch on >= 1 product, or explicitly merged (documented), and has a refund.
  if (MODULE_CONVERSION.length !== 30) errors.push(`module conversion covers ${MODULE_CONVERSION.length}/30`);
  for (const m of MODULE_CONVERSION) {
    const used = [...PRODUCTS.values()].some((p) => (p.branches || []).some((b) => b.fromModule === m.module));
    if (m.status === 'branch' && !used) errors.push(`${m.module}: marked branch but on no product`);
    if (m.status !== 'branch' && !m.mergedInto) errors.push(`${m.module}: not a branch and no merge note`);
    lines(m.refund, `${m.module} refund`);
  }
  for (const k of ['cost']) for (const r of Object.keys(WORKSHOP_RULES.cardUpgrade[k])) if (!(WORKSHOP_RULES.cardUpgrade[k][r] > 0)) errors.push(`cardUpgrade ${r}`);
  return errors;
}
