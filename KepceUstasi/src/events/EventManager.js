// Seasonal Event System — yönetici: yapılandırma, durum (disabled / upcoming / active / ended), zaman, açılım ve
// etkinlik içeriğinin (düşman, boss, level) mevcut kayıt defterlerine veri odaklı kaydı. Yeni bir sezon = yeni bir
// *.config.json + asset manifesti; bu dosyada sezonluk özel kod yoktur.
import { ENEMIES, RECIPE_LABELS } from '../data/content.js';
import { LM_EN } from '../lang.js';
import { DEBUG_TOOLS } from '../debugFlag.js';
import winter2027 from './winter_fest_2027.config.json' with { type: 'json' };

export const EVENT_CONFIGS = [winter2027];
export const L = (o) => (o == null ? '' : typeof o === 'string' ? o : LM_EN ? o.en ?? o.tr : o.tr ?? o.en);
export const eventById = (id) => EVENT_CONFIGS.find((c) => c.eventId === id) || null;

// ---------------------------------------------------------------- state
const DEBUG_KEY = 'kepceUstasi.debug.events';
export function debugOverride(eventId) {
  if (!DEBUG_TOOLS) return null; // production: never
  try {
    return JSON.parse(globalThis.localStorage?.getItem(DEBUG_KEY) || '{}')[eventId] || null;
  } catch {
    return null;
  }
}
export function setDebugOverride(eventId, state) {
  if (!DEBUG_TOOLS) return false;
  try {
    const o = JSON.parse(globalThis.localStorage?.getItem(DEBUG_KEY) || '{}');
    if (state) o[eventId] = state;
    else delete o[eventId];
    globalThis.localStorage?.setItem(DEBUG_KEY, JSON.stringify(o));
    return true;
  } catch {
    return false;
  }
}
const ms = (iso) => new Date(iso).getTime();
// Local clock guard: the event never moves backwards in time for this save (rolling the device clock back cannot
// re-open an event day or regenerate quests). Forward manipulation cannot be fully prevented offline.
export function effectiveNow(save, cfg, now = Date.now()) {
  const ev = save?.events?.[cfg.eventId];
  return ev ? Math.max(now, ev.lastSeenAt || 0) : now;
}
export function eventState(cfg, now = Date.now(), override = undefined) {
  const ov = override !== undefined ? override : debugOverride(cfg.eventId);
  if (ov) return ov;
  if (!cfg.enabled) return 'disabled';
  if (now < ms(cfg.startAt)) return 'upcoming';
  if (now >= ms(cfg.endAt)) return 'ended';
  return 'active';
}
export const isActive = (cfg, now, override) => eventState(cfg, now, override) === 'active';
export function shopOpen(cfg, now = Date.now(), override = undefined) {
  const st = eventState(cfg, now, override);
  if (st === 'active') return true;
  return st === 'ended' && !debugOverride(cfg.eventId) && now < ms(cfg.shopCloseAt || cfg.endAt);
}
export const timeLeftMs = (cfg, now = Date.now()) => Math.max(0, ms(cfg.endAt) - now);
export const isEventUnlocked = (save, cfg) => !!save?.stageProgress?.levels?.[cfg.unlockLevel]?.cleared || debugOverride(`${cfg.eventId}:unlockAll`) === 'yes';
// any currently active event (used for the seasonal look of normal levels)
export function activeEvent(now = Date.now()) {
  return EVENT_CONFIGS.find((c) => isActive(c, now)) || null;
}

// ---------------------------------------------------------------- content registration (data-driven)
const RECIPE_LABEL_DONE = new Set();
// recipe key -> icon texture (event ingredients use their enemy's sprite)
export const RECIPE_ICONS = {};
function registerContent(cfg) {
  for (const [k, v] of Object.entries(cfg.recipeLabels || {})) if (!RECIPE_LABEL_DONE.has(k)) {
    RECIPE_LABELS[k] = L(v);
    RECIPE_LABEL_DONE.add(k);
  }
  for (const [id, e] of Object.entries(cfg.enemies || {})) {
    if (e.recipe && !RECIPE_ICONS[e.recipe]) RECIPE_ICONS[e.recipe] = e.asset;
    ENEMIES[id] = {
      id, name: L(e.name), hp: e.hp, shield: e.shield || 0, shell: e.shell || 0, move: e.move || 'one', recipe: e.recipe ?? null,
      speed: 1, contactDamage: e.contact || 1, sprite: e.asset, eventId: cfg.eventId, eventEnemy: true,
      ...(e.telegraph ? { telegraph: true } : {}), ...(e.split ? { split: e.split } : {}), ...(e.splitChild ? { splitChild: true } : {}),
      ...(e.gift ? { gift: e.gift } : {}), ...(e.iceShield ? { iceShield: true } : {}), ...(e.secret ? { secret: true, santa: true } : {}),
    };
  }
  for (const [id, b] of Object.entries(cfg.bosses || {})) {
    ENEMIES[id] = {
      id, name: L(b.name), hp: b.hp, shield: b.shield || 0, move: 'one', recipe: null, speed: 1, boss: true, chapterBoss: true,
      contactDamage: b.contact || 2, retreatX: 0.62, sprite: b.asset, eventId: cfg.eventId, eventEnemy: true,
      phases: b.phases.map((p) => ({ ...p, label: L(p.label) })),
    };
  }
}

function buildEventStage(cfg, lv) {
  const sc = lv.hpScale || 1;
  const types = new Set(lv.waves.flatMap((w) => Object.keys(w)));
  const hp = {};
  for (const t of types) hp[t] = Math.max(1, Math.round(ENEMIES[t].hp * sc));
  for (const t of Object.keys(cfg.enemies)) if (!hp[t]) hp[t] = Math.max(1, Math.round(ENEMIES[t].hp * sc)); // summons / splits
  let finals;
  let bossHp = null;
  let bossShield = null;
  const f = lv.final;
  if (f.type === 'boss') {
    finals = [f.id];
    bossHp = ENEMIES[f.id].hp;
    bossShield = ENEMIES[f.id].shield;
  } else {
    const list = f.type === 'dual' ? f.list : [f];
    finals = list.map((x, k) => {
      const base = ENEMIES[x.base];
      const type = `final_${cfg.eventId}_${lv.n}_${k + 1}`;
      const { name, boss, recipe, split, gift, ...rest } = base; // finals never split / open (no farmable loot)
      ENEMIES[type] = { ...rest, id: type, name: L(x.name), hp: x.hp, shield: x.shield || 0, boss: true, elite: true, recipe: base.recipe, sprite: base.sprite || base.id, retreatX: 0.62, tint: list.length > 1 ? [0xffd0a0, 0xa0d8ff][k] : 0xffe9a0 };
      return type;
    });
  }
  const near = lv.spawn === 'near';
  return {
    id: `E_${cfg.eventId}:${lv.n}`, isEventStage: true, eventId: cfg.eventId, level: lv.n, index: 0, chapterId: cfg.eventId,
    chapterName: L(cfg.name), name: L(lv.name), stageType: f.type === 'boss' ? 'chapter_boss' : f.type === 'dual' ? 'dual_elite' : 'elite',
    identity: { format: f.type, spawnStyle: lv.spawn === 'staggered' ? 'staggered' : near ? 'near' : 'normal', label: L(cfg.name), subtitle: L(lv.name) },
    customer: L(cfg.name), tags: [...types], recipe: { ...lv.recipe }, boss: finals[0], finals, finalName: finals.map((t) => ENEMIES[t].name).join(' + '),
    baseTip: 0, firstClearBonus: 0, starMultipliers: { 1: 1, 2: 1, 3: 1 }, unlocksOnFirstClear: [], energyCost: cfg.energyCost,
    bigOilRate: 0.08, bellRate: cfg.bellRate, bellsForSnowstorm: cfg.bellsForSnowstorm, giftSnowflakeMax: cfg.rewards.giftSnowflakeMaxPerRun, dish: 'dish_menemen', theme: 0xd8e8ff, skillWaves: lv.waves.map((_, i) => i + 1),
    balance: { hp, bossHp, bossShield, spawnXMin: near ? 0.55 : 0.6, spawnXMax: near ? 0.62 : 0.67, bossX: 0.72 },
    waves: lv.waves.map((w) => ({ ...w })),
  };
}

export const EVENT_STAGES = new Map();
for (const cfg of EVENT_CONFIGS) {
  registerContent(cfg);
  for (const lv of cfg.levels) {
    const st = buildEventStage(cfg, lv);
    EVENT_STAGES.set(st.id, st);
  }
}
export const eventStage = (eventId, n) => EVENT_STAGES.get(`E_${eventId}:${n}`) || null;
