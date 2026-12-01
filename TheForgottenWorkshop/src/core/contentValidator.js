// Content audit shared by unit tests and `npm run validate:content`.
// Checks: ID uniqueness, schema fields, cross references (art, loc keys, room kinds), counts.
import { CONTENT } from './contentRegistry.js';
import { CATALOGS } from '../localization/i18n.js';
import { ATLAS_SPRITES } from '../../assets/generators/props.js';
import { SURFACE_GENERATORS } from '../../assets/generators/textures.js';
import { ENEMY_SPRITES } from '../../assets/generators/enemies.js';
import { CARD_ART_IDS } from '../../assets/generators/cardArt.js';
import { CARD_DEFS, CARD_TYPES, RARITIES } from '../cards/cardRegistry.js';
import { ENEMY_DEFS, ENCOUNTERS } from '../enemies/enemyRegistry.js';
import { STATUS_DEFS } from '../combat/statusRules.js';

const BUILDERS = new Set(['sconce', 'shelf', 'crates', 'fabricRolls', 'cutout', 'painting', 'barrel', 'blocks', 'cobweb', 'bunting', 'hanging', 'chest', 'workbench']);
const ANCHORS = new Set(['wall', 'wallHigh', 'corner', 'ceiling', 'ceilingCorner']);

export function validateContent() {
  const errors = [];
  const warnings = [];
  const art = new Set([...ATLAS_SPRITES.map(([id]) => id), ...Object.keys(SURFACE_GENERATORS), ...ENEMY_SPRITES.map(([id]) => id), ...CARD_ART_IDS, 'hands_tailor', 'portrait_tailor']);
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
    if (ds.decor.length !== ds.phase01Count) errors.push(`decor count ${ds.decor.length} != declared phase01Count ${ds.phase01Count}`);
    if (ds.decor.length < ds.targetCount) warnings.push(`decor ${ds.id}: ${ds.decor.length}/${ds.targetCount} (target completed in Phase 04)`);
    for (const [kind, c] of Object.entries(ds.centerpieces)) {
      if (!CONTENT.roomKinds[kind]) errors.push(`centerpiece for unknown kind ${kind}`);
      if (!BUILDERS.has(c.builder)) errors.push(`centerpiece ${kind} builder`);
      for (const a of c.art) if (!art.has(a)) errors.push(`centerpiece ${kind} art ${a} missing`);
    }
    if (!b.audio?.music || !b.audio?.ambience) errors.push(`biome ${b.id} audio ids`);
  }
  // characters
  for (const c of Object.values(CONTENT.characters)) {
    uniq(`char:${c.id}`, 'characters');
    locKey(c.locName, `char ${c.id}`); locKey(c.locDesc, `char ${c.id}`); locKey(c.resource.locName, `char ${c.id}`);
    if (!art.has(c.handsArt)) errors.push(`char ${c.id} handsArt`);
    if (!(c.baseStats.maxHp > 0)) errors.push(`char ${c.id} maxHp`);
  }
  // cards
  const OPS = new Set(['damage', 'block', 'gainThread', 'spendThread', 'draw', 'gainEnergy', 'heal', 'loseHp', 'applyStatus', 'summon', 'repairHelper', 'helperAct', 'addCard', 'if']);
  const checkEffects = (effs, where) => {
    for (const e of effs || []) {
      if (!OPS.has(e.op)) errors.push(`${where}: unknown op ${e.op}`);
      if (e.op === 'applyStatus' && !STATUS_DEFS.has(e.status)) errors.push(`${where}: unknown status ${e.status}`);
      if (e.op === 'addCard' && !CARD_DEFS.has(e.card)) errors.push(`${where}: unknown card ${e.card}`);
      if (e.op === 'summon' && !CONTENT.characters.tailor.helpers[e.helper]) errors.push(`${where}: unknown helper ${e.helper}`);
      if (e.op === 'damage' && !(e.amount >= 0) ) errors.push(`${where}: damage amount`);
      if (e.op === 'if') { checkEffects(e.then, where); checkEffects(e.else, where); }
    }
  };
  for (const c of CARD_DEFS.values()) {
    uniq(`card:${c.id}`, 'cards');
    if (!CARD_TYPES.includes(c.type)) errors.push(`card ${c.id} type`);
    if (!RARITIES.includes(c.rarity)) errors.push(`card ${c.id} rarity`);
    if (!['enemy', 'none', 'all_enemies'].includes(c.target)) errors.push(`card ${c.id} target`);
    if (!art.has(c.art)) errors.push(`card ${c.id} art ${c.art} missing`);
    if (!(c.cost >= 0)) errors.push(`card ${c.id} cost`);
    locKey(`card.${c.id}.name`, `card ${c.id}`);
    checkEffects(c.effects, `card ${c.id}`);
    checkEffects(c.endOfTurnInHand, `card ${c.id}`);
    if (c.upgrade) for (const k of Object.keys(c.upgrade)) { const root = k.split('.')[0]; if (!(root in c)) errors.push(`card ${c.id} upgrade path ${k}`); }
  }
  for (const id of CONTENT.characters.tailor.starterDeck.map((s) => s.card)) if (!CARD_DEFS.has(id)) errors.push(`starter card ${id} missing`);
  // enemies & encounters
  for (const e of ENEMY_DEFS.values()) {
    uniq(`enemy:${e.id}`, 'enemies');
    if (!art.has(e.art)) errors.push(`enemy ${e.id} art missing`);
    locKey(e.locName, `enemy ${e.id}`);
    for (const m of e.moves) { checkEffects(m.effects, `enemy ${e.id}.${m.id}`); locKey(`move.${m.id}`, `enemy ${e.id}`); }
    const ids = e.moves.map((m) => m.id);
    if (e.ai.type === 'cycle' && !e.ai.order.every((x) => ids.includes(x))) errors.push(`enemy ${e.id} ai cycle refs`);
    if (e.ai.type === 'weighted' && !Object.keys(e.ai.weights).every((x) => ids.includes(x))) errors.push(`enemy ${e.id} ai weight refs`);
  }
  for (const enc of ENCOUNTERS.values()) {
    if (!enc.enemies.length || enc.enemies.length > 3) errors.push(`encounter ${enc.id} size`);
    for (const id of enc.enemies) if (!ENEMY_DEFS.has(id)) errors.push(`encounter ${enc.id} unknown enemy ${id}`);
  }
  for (const tier of ['early', 'mid', 'late']) if (![...ENCOUNTERS.values()].some((e) => e.tier === tier)) errors.push(`no ${tier} encounter`);
  for (const s of STATUS_DEFS.values()) { locKey(s.locName, `status ${s.id}`); locKey(s.locDesc, `status ${s.id}`); }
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
    encounters: ENCOUNTERS.size,
    statuses: STATUS_DEFS.size,
    cardArt: CARD_ART_IDS.length,
  };
  return { ok: errors.length === 0, errors, warnings, counts };
}
