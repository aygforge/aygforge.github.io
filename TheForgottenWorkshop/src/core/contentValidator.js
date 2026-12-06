// Content audit shared by unit tests and `npm run validate:content`.
// Checks: ID uniqueness, schema fields, cross references (art, loc keys, room kinds), counts.
import { CONTENT } from './contentRegistry.js';
import { CATALOGS } from '../localization/i18n.js';
import { ATLAS_SPRITES } from '../../assets/generators/props.js';
import { SURFACE_GENERATORS } from '../../assets/generators/textures.js';
import { ENEMY_SPRITES } from '../../assets/generators/enemies.js';
import { CARD_ART_IDS } from '../../assets/generators/cardArt.js';
import { CHARACTER_ART_IDS } from '../../assets/generators/charactersArt.js';
import { describeCard } from '../cards/cardText.js';
import { setLanguage, getLanguage } from '../localization/i18n.js';
import eventsData from '../../data/events/storage_halls.json';
import { CARD_DEFS, CARD_TYPES, RARITIES } from '../cards/cardRegistry.js';
import { ENEMY_DEFS, ENCOUNTERS } from '../enemies/enemyRegistry.js';
import { STATUS_DEFS } from '../combat/statusRules.js';
import { MATERIALS } from '../inventory/inventoryService.js';
import { DAMAGE_TYPES, MODIFIER_TYPES } from '../salvage/partRules.js';
import { ENEMY_LAYERS } from '../../assets/generators/enemies.js';
import { MATERIAL_ICONS } from '../../assets/generators/materials.js';
import cacheTable from '../../data/loot/storage_halls_cache.json';
import { WORKSHOP_ICON_IDS } from '../../assets/generators/workshopIcons.js';
import { BLUEPRINTS, RECIPES, PRODUCTS, MODULES, PLANNED, WORKSHOP_RULES, EFFECT_KINDS, linesValue, QUALITY_ORDER, contentCounts } from '../workshop/workshopData.js';
const MOD_TYPES = MODIFIER_TYPES;

const BUILDERS = new Set(['sconce', 'shelf', 'crates', 'fabricRolls', 'cutout', 'painting', 'barrel', 'blocks', 'cobweb', 'bunting', 'hanging', 'chest', 'workbench']);
const ANCHORS = new Set(['wall', 'wallHigh', 'corner', 'ceiling', 'ceilingCorner']);

export function validateContent() {
  const errors = [];
  const warnings = [];
  const art = new Set([...ATLAS_SPRITES.map(([id]) => id), ...Object.keys(SURFACE_GENERATORS), ...ENEMY_SPRITES.map(([id]) => id), ...CARD_ART_IDS, ...CHARACTER_ART_IDS]);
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
  const OPS = new Set(['damage', 'block', 'gainThread', 'spendThread', 'draw', 'gainEnergy', 'heal', 'loseHp', 'applyStatus', 'summon', 'repairHelper', 'helperAct', 'addCard', 'if', 'dismantle', 'exposePart', 'loosenPart', 'securePart', 'repairPart', 'discard', 'drawNextTurn', 'energyNextTurn', 'costModify',
    'reduceBlock', 'summonSupport', 'commandAllies', 'gainResource', 'spendResource', 'setFlag', 'clearFlag', 'interceptor', 'ifActor',
    'gainRes', 'spendRes', 'program', 'triggerProgram', 'advanceProgram', 'cancelProgram', 'repairMechanism', 'jamMechanism', 'markPart', 'clearMarks', 'blockHelper']);
  const ALL_HELPERS = Object.assign({}, ...Object.values(CONTENT.characters).map((ch) => ch.helpers || {}));
  const SOURCES = new Set(['thread', 'windup', 'sharpness', 'played', 'marks', 'program', 'block']);
  const checkEffects = (effs, where) => {
    for (const e of effs || []) {
      if (!OPS.has(e.op)) errors.push(`${where}: unknown op ${e.op}`);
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
    if (!['enemy', 'part', 'enemy_or_part', 'self', 'none', 'all_enemies', 'random_enemy'].includes(c.target)) errors.push(`card ${c.id} target`);
    const partOps = (c.effects || []).filter((e) => ['dismantle', 'exposePart', 'loosenPart', 'clearMarks'].includes(e.op) || (e.op === 'markPart' && e.scope !== 'enemy'));
    if (partOps.length && !['part', 'enemy_or_part'].includes(c.target)) errors.push(`card ${c.id} has part ops but target ${c.target}`);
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
    if (c.upgrade) for (const k of Object.keys(c.upgrade)) { const root = k.split('.')[0]; if (!(root in c)) errors.push(`card ${c.id} upgrade path ${k}`); }
  }
  // enemies & encounters
  for (const e of ENEMY_DEFS.values()) {
    uniq(`enemy:${e.id}`, 'enemies');
    if (!art.has(e.art)) errors.push(`enemy ${e.id} art missing`);
    locKey(e.locName, `enemy ${e.id}`);
    for (const m of e.moves) { checkEffects(m.effects, `enemy ${e.id}.${m.id}`); locKey(`move.${m.id}`, `enemy ${e.id}`); }
    const ids = e.moves.map((m) => m.id);
    if (!e.ai.fallback || !ids.includes(e.ai.fallback)) errors.push(`enemy ${e.id} ai fallback missing`);
    if (e.role !== 'support' && (!e.parts || e.parts.length < 3)) errors.push(`enemy ${e.id} needs >= 3 parts`);
    if (e.role === 'support' && (e.loot || (e.parts || []).length)) errors.push(`support ${e.id} must have no independent loot/parts`);
    if (e.role === 'boss' && (e.parts || []).length < 4) errors.push(`boss ${e.id} needs its 4 parts`);
    for (const id of Object.keys(e.resources || {})) if (!(e.resources[id].max > 0)) errors.push(`enemy ${e.id} resource ${id}`);
    if (e.ai.type === 'priority') {
      const rules = e.ai.rules || Object.values(e.ai.phases || {}).flat();
      for (const r of rules) if (!ids.includes(r.move)) errors.push(`enemy ${e.id} priority rule move ${r.move}`);
      for (const f of Object.values(e.ai.phaseFallback || {})) if (!ids.includes(f)) errors.push(`enemy ${e.id} phase fallback ${f}`);
    }
    for (const ph of e.phases || []) if (!e.ai.phases?.[ph.id]) errors.push(`enemy ${e.id} phase ${ph.id} has no AI rules`);
    if (e.immediateMove && !ids.includes(e.immediateMove)) errors.push(`enemy ${e.id} immediateMove`);
    for (const m of e.moves) if (m.when) for (const c of m.when) if (Object.keys(c).length !== 1) errors.push(`enemy ${e.id}.${m.id} condition`);
    for (const pt of e.parts || []) {
      uniq(`part:${pt.id}`, `enemy ${e.id}`);
      locKey(pt.locName, `part ${pt.id}`);
      if (!DAMAGE_TYPES.includes(pt.weak)) errors.push(`part ${pt.id} weak type`);
      if (!(pt.durability > 0 && pt.dismantle > 0)) errors.push(`part ${pt.id} stats`);
      if (!ENEMY_LAYERS[e.art]?.includes(pt.layer)) errors.push(`part ${pt.id} layer ${pt.layer} not drawn by ${e.art}`);
      const hr = pt.hitRegion;
      if (!hr || hr.x < 0 || hr.y < 0 || hr.x + hr.w > 100 || hr.y + hr.h > 100) errors.push(`part ${pt.id} hitRegion`);
      for (const m of [...pt.broken, ...pt.removed]) {
        if (!MOD_TYPES.includes(m.type)) errors.push(`part ${pt.id} modifier ${m.type}`);
        if (m.move && !ids.includes(m.move)) errors.push(`part ${pt.id} modifier move ${m.move}`);
        if (m.type === 'disableMove' && m.move === e.ai.fallback) errors.push(`part ${pt.id} disables the fallback move`);
      }
      if (!pt.broken.length || !pt.removed.length) errors.push(`part ${pt.id} must change behaviour when broken and removed`);
      for (const k of ['broken', 'removed']) for (const l of pt.loot[k] || []) if (!MATERIALS.has(`${l.material}_${l.quality}`)) errors.push(`part ${pt.id} loot ${l.material}_${l.quality}`);
      if (!(pt.loot.broken.every((l) => l.quality === 'damaged'))) errors.push(`part ${pt.id}: broken loot should be Damaged`);
      if (!(pt.loot.removed.every((l) => l.quality === 'intact'))) errors.push(`part ${pt.id}: removed loot should be Intact`);
    }
    for (const en of e.loot?.body?.entries || []) for (const l of en.items) if (!MATERIALS.has(`${l.material}_${l.quality}`)) errors.push(`enemy ${e.id} body loot ${l.material}`);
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
  const normals = [...ENCOUNTERS.values()].filter((e) => e.context === 'normal');
  const byTier = (t) => normals.filter((e) => e.tier === t).length;
  if (normals.length !== 16) errors.push(`expected 16 normal encounters, got ${normals.length}`);
  if (byTier('early') !== 5 || byTier('mid') !== 6 || byTier('late') !== 5) errors.push('normal encounter tiers must be 5/6/5');
  const sig = normals.map((e) => [...e.enemies].sort().join('+'));
  if (new Set(sig).size !== sig.length) errors.push('two normal encounters differ only by enemy order');
  if ([...ENEMY_DEFS.values()].filter((e) => e.role === 'normal').length !== 8) errors.push('Storage Halls needs 8 normal enemies');
  if (![...ENCOUNTERS.values()].some((e) => e.context === 'elite') || ![...ENCOUNTERS.values()].some((e) => e.context === 'boss')) errors.push('missing elite/boss encounter');
  for (const tier of ['early', 'mid', 'late']) if (![...ENCOUNTERS.values()].some((e) => e.tier === tier)) errors.push(`no ${tier} encounter`);
  for (const s of STATUS_DEFS.values()) { locKey(s.locName, `status ${s.id}`); locKey(s.locDesc, `status ${s.id}`); }
  // materials & cache
  if (MATERIALS.size !== 18) errors.push(`expected 18 material variants, got ${MATERIALS.size}`);
  for (const m of MATERIALS.values()) { locKey(m.locName, `mat ${m.id}`); locKey(m.locQuality, `mat ${m.id}`); locKey(m.locDesc, `mat ${m.id}`); if (!MATERIAL_ICONS.includes(m.icon)) errors.push(`mat ${m.id} icon`); if (m.stack !== 20) errors.push(`mat ${m.id} stack`); }
  if (cacheTable.entries.reduce((n, e) => n + e.weight, 0) !== 14) errors.push('cache table weight must total 14 (GDD)');
  for (const en of cacheTable.entries) if (!MATERIALS.has(`${en.material}_${cacheTable.quality}`)) errors.push('cache material ' + en.material);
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
    atlasSprites: ATLAS_SPRITES.length,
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
    parts: [...ENEMY_DEFS.values()].reduce((n, e) => n + (e.parts || []).length, 0),
    materials: MATERIALS.size,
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
  for (const ev of eventsData.events) for (const o of ev.options || []) if (o.effects?.curse) add(o.effects.curse, `event:${ev.id}`);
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
 * Workshop content audit (Phase 05): Blueprint <-> Recipe <-> Product references, effect kinds, material
 * lines, module compatibility tags, loc keys, icons, bound cards (owner = product character), anti-loop
 * dismantle values, and that no reserved planned ID collides with production content.
 */
export function validateWorkshopContent() {
  const errors = [];
  const types = new Set(['cloth', 'stuffing', 'wood', 'metal', 'mechanism', 'ornament']);
  const icons = new Set(WORKSHOP_ICON_IDS);
  const loc = (k, w) => { for (const lang of Object.keys(CATALOGS)) if (!(k in CATALOGS[lang])) errors.push(`missing loc ${k} [${lang}] (${w})`); };
  const lines = (ls, w) => { if (!Array.isArray(ls) || !ls.length) errors.push(`${w}: no material lines`); for (const l of ls || []) { if (!types.has(l.type)) errors.push(`${w}: bad type ${l.type}`); if (!QUALITY_ORDER.includes(l.quality)) errors.push(`${w}: bad quality`); if (!(Number.isInteger(l.qty) && l.qty > 0)) errors.push(`${w}: bad qty`); } };
  // Phase 06: every effect / condition / use line has player-facing text in each language (no raw ⟦key⟧ in the Workshop)
  const fxLoc = (e, w) => {
    if (e.kind === 'conditional') { const c = e.when || {}; loc(c.helper !== undefined ? 'ws.when.helper' : c.mechanism !== undefined ? `ws.when.mechanism_${c.mechanism}` : c.programMin !== undefined ? 'ws.when.program_min' : 'ws.when.hp_below', w); if (e.effect) fxLoc(e.effect, w); }
    else loc(`ws.fx.${e.kind}`, w);
  };
  const effects = (list, w) => { for (const e of list) { fxLoc(e, w); if (!EFFECT_KINDS.includes(e.kind)) errors.push(`${w}: unknown effect ${e.kind}`); if (e.kind === 'conditional') { if (!EFFECT_KINDS.includes(e.effect?.kind)) errors.push(`${w}: bad conditional`); if (!e.when || (e.when.helper === undefined && e.when.hpBelowPct === undefined && e.when.mechanism === undefined && e.when.programMin === undefined)) errors.push(`${w}: bad condition`); } if (e.kind === 'startStatus' && !STATUS_DEFS.has(e.status)) errors.push(`${w}: unknown status`); } };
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
    // No craft -> dismantle resource loop: the return is worth strictly less and never above Damaged.
    const back = (pd.dismantle || []).map((x) => ({ qty: x.qty, quality: x.mat.split('_').pop() }));
    if (linesValue(back) >= linesValue(rc.materials)) errors.push(`${rc.id}: dismantle return >= cost`);
    if (back.some((x) => x.quality !== 'damaged')) errors.push(`${rc.id}: dismantle returns above Damaged`);
  }
  for (const p of PRODUCTS.values()) {
    loc(p.locName, p.id); loc(p.locDesc, p.id);
    if (!icons.has(p.art)) errors.push(`${p.id}: icon ${p.art} missing`);
    if (p.kind === 'equipment') { if (!p.levels?.length) errors.push(`${p.id}: levels`); for (const l of p.levels || []) effects(l.effects, p.id); }
    else if (p.kind === 'consumable') {
      if (!p.use || !['combat', 'any'].includes(p.use.context) || !['none', 'part', 'enemy'].includes(p.use.target)) errors.push(`${p.id}: use`);
      if (p.use?.context === 'any' && p.use.effects.some((e) => e.op !== 'heal')) errors.push(`${p.id}: out-of-combat use may only heal`);
      for (const e of p.use?.effects || []) loc(`ws.use.${e.op}`, p.id);
    } else errors.push(`${p.id}: kind`);
    if (p.boundCard) { const c = CARD_DEFS.get(p.boundCard); if (!c || c.pool !== 'crafted' || !c.bound) errors.push(`${p.id}: bound card ${p.boundCard}`); else if (c.owner !== 'any' && c.owner !== p.character) errors.push(`${p.id}: bound card ${p.boundCard} owner ${c.owner} != product character ${p.character}`); }
    if (p.durability && !p.repair?.perPoint?.length) errors.push(`${p.id}: durable product without repair cost`);
  }
  for (const m of MODULES.values()) {
    loc(m.locName, m.id); if (m.locDesc) loc(m.locDesc, m.id);
    if (m.character && !CONTENT.characters[m.character]) errors.push(`${m.id}: character ${m.character}`);
    if (!icons.has(m.art)) errors.push(`${m.id}: icon ${m.art} missing`);
    effects(m.effects, m.id); lines(m.recipe.materials, m.id);
    const tags = new Set([...PRODUCTS.values()].flatMap((p) => p.tags).concat('any'));
    if (!m.compatible.some((t) => tags.has(t))) errors.push(`${m.id}: compatible with nothing`);
  }
  for (const id of [...PLANNED.blueprints.map((x) => x.id), ...PLANNED.modules.map((x) => x.id)]) if (BLUEPRINTS.has(id) || MODULES.has(id)) errors.push(`planned id ${id} collides with production`);
  for (const u of WORKSHOP_RULES.inventoryUpgrades) lines(u.materials, `inventory ${u.to}`);
  return errors;
}
