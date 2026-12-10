// systems/Meta.js — Phase 11 Meta Progression runtime (Master Prompt §14).
// One canonical commit per settled run (campaign AND every endgame mode) writes the telemetry counters in
// `save.tele`; daily / weekly tasks, special events, the Delivery Board contracts, milestones, Courier Book and
// Trophy Room all read from that telemetry or from real save state — never from UI counters.
// Idempotence: commitRun is guarded by the run sequence high-water mark (+ run id list), every coin goes through
// RewardLedger with a unique key, so repeated callbacks, RunSummary re-entry or reloads never double count or pay.
// Periods: local-time day (daily) and Monday-based week (weekly + event). A period only moves FORWARD (a clock set
// back keeps the current period); finished-but-unclaimed rewards of an ending period move to a pending list.
import { Save } from '../core/SaveManager.js';
import { Clock } from '../core/Clock.js';
import { RNG, hashStr } from '../core/util.js';
import { Bus } from '../core/state.js';
import { EV } from '../core/EventBus.js';
import { RewardLedger } from './RewardLedger.js';
import { CONFIG } from '../data/config.js';
import { SINKS } from '../data/economy.js';
import { xpToNext } from '../data/quests.js';
import { EPISODE_ORDER, epFirst } from '../data/chapters.js';
import { ENEMY_ORDER } from '../data/enemies.js';
import { GARAGE_ORDER } from '../data/garage.js';
import { SKIN_IDS } from '../data/cosmetics.js';
import { PACKAGE_IDS } from '../data/packages.js';
import { SKILLS, EVOLUTIONS, SKILL_BY_ID, EVO_BY_ID } from '../data/skills.js';
import {
  CAREER_MAX, RANKS, rankOf, levelReward, DAILY_TEMPLATES, WEEKLY_TEMPLATES, DAILY_SET_BONUS, WEEKLY_SET_BONUS, DAILY_XP, WEEKLY_XP,
  CONTRACTS, EVENTS, EVENT_REWARDS, MILESTONES, TROPHIES, BOOK_PARTS, hasElement, totalStars, totalMastery, garageTotal, metaDefaults,
} from '../data/meta.js';

const TPL = { daily: DAILY_TEMPLATES, weekly: WEEKLY_TEMPLATES };
const SET = { daily: [DAILY_SET_BONUS, 'dqs'], weekly: [WEEKLY_SET_BONUS, 'wqs'] };
const COUNT = { daily: 3, weekly: 5 }, PFX = { daily: 'dq', weekly: 'wq' }, TXP = { daily: DAILY_XP, weekly: WEEKLY_XP };
const tv = (s, k) => (s.tele && s.tele[k]) || 0;
const M = s => { if (!s.meta) s.meta = metaDefaults(); return s.meta; };

export const Meta = (() => {
  /* ------------------------------ career ------------------------------ */
  /** Courier XP with the level-100 cap (no stats, no campaign gate). Returns the number of level-ups. */
  function addXp(s, v) {
    let ups = 0; if (!(v > 0)) return 0;
    s.xp += v;
    while (s.level < CAREER_MAX && s.xp >= xpToNext(s.level)) { s.xp -= xpToNext(s.level); s.level++; ups++; }
    if (s.level >= CAREER_MAX) { s.level = CAREER_MAX; s.xp = 0; }
    return ups;
  }
  /** Level rewards, paid once per level (ledger lvl:<n>) — also retroactively for levels reached before Phase 11. */
  function levelRewards(s) { let c = 0; for (let l = 2; l <= s.level; l++) { const r = levelReward(l); if (RewardLedger.grant('lvl:' + l, r)) c += r; } return c; }
  function career(s = Save.data) {
    const r = rankOf(s.level), i = RANKS.indexOf(r), next = RANKS[i + 1];
    return { level: s.level, max: CAREER_MAX, xp: s.xp, need: s.level >= CAREER_MAX ? 0 : xpToNext(s.level), rank: r.id, rankIdx: i, nextRank: next ? next.id : null, nextAt: next ? next.from : null };
  }

  /* ------------------------------ periods ------------------------------ */
  const done = (s, p, t) => tv(s, t.m) - (p.base[t.m] || 0) >= t.n;
  function roll(s, kind, key) {
    const m = M(s), p = m[kind];
    if (p.key === key || (p.key && key < p.key)) return false; // same period, or the clock went back: keep the current one
    if (p.key) { // ending period: finished but unclaimed rewards are never lost
      const list = TPL[kind];
      for (const id of p.ids) { const t = list.find(x => x.id === id); if (!t) continue; const d = done(s, p, t);
        if (d && !p.claimed[id]) pend(m, PFX[kind] + ':' + p.key + ':' + id, t.r, TXP[kind], kind + ':' + id); }
      const allDone = p.ids.length > 0 && p.ids.every(id => { const t = list.find(x => x.id === id); return t && done(s, p, t); });
      if (allDone && !p.set) pend(m, SET[kind][1] + ':' + p.key, SET[kind][0], 0, kind + ':set');
    }
    const pool = TPL[kind].filter(t => t.avail(s)), rng = RNG(hashStr(kind + ':' + key));
    const ids = rng.shuffle(pool.map(t => t.id)).slice(0, COUNT[kind]);
    p.key = key; p.ids = ids; p.claimed = {}; p.set = false; p.base = {};
    for (const id of ids) { const t = TPL[kind].find(x => x.id === id); p.base[t.m] = tv(s, t.m); }
    return true;
  }
  function pend(m, k, r, xp, t) { if (RewardLedger.has(k) || m.pending.some(x => x.k === k)) return; m.pending.push({ k, r, xp, t }); if (m.pending.length > 40) m.pending.shift(); }
  /** The event of a week: calendar rotation; an event whose content is not open yet is replaced by the next open one. */
  function eventFor(s, weekNo) { for (let j = 0; j < EVENTS.length; j++) { const e = EVENTS[(weekNo + j) % EVENTS.length]; if (e.open(s)) return e; } return EVENTS[0]; }
  function rollEvent(s, key) {
    const m = M(s), ev = m.event;
    if (ev.key === key || (ev.key && key < ev.key)) return false;
    if (ev.key) { const e = EVENTS.find(x => x.id === ev.id); if (e) for (let i = ev.claimed; i < 3; i++) if (tv(s, e.m) - ev.base >= e.t[i]) pend(m, 'ev:' + ev.key + ':' + e.id + ':' + i, EVENT_REWARDS[i], 0, 'event:' + e.id); }
    const e = eventFor(s, Clock.weekNo());
    m.event = { key, id: e.id, base: tv(s, e.m), claimed: 0 };
    return true;
  }
  /** Bring daily / weekly / event periods up to date (no write). Returns true when something rolled over. */
  function refresh(s = Save.data) {
    M(s); const a = roll(s, 'daily', Clock.dateStr()), b = roll(s, 'weekly', Clock.weekStr()), c = rollEvent(s, Clock.weekStr());
    return a || b || c;
  }
  /** Refresh + persist (scene entry). */
  function tick() { const s = Save.data; const a = refresh(s), b = syncBook(s), c = evalMilestones(s).length; if (a || b || c) Save.write(); }

  function tasks(kind, s = Save.data) {
    const p = M(s)[kind];
    return p.ids.map(id => { const t = TPL[kind].find(x => x.id === id); const v = Math.max(0, Math.min(t.n, tv(s, t.m) - (p.base[t.m] || 0)));
      return { id, m: t.m, n: t.n, r: t.r, xp: TXP[kind], v, done: v >= t.n, claimed: !!p.claimed[id] }; });
  }
  function setInfo(kind, s = Save.data) { const p = M(s)[kind], l = tasks(kind, s); return { bonus: SET[kind][0], ready: l.length > 0 && l.every(t => t.claimed) && !p.set, claimed: p.set, n: l.filter(t => t.claimed).length, of: l.length }; }
  function claimTask(kind, id) {
    return Save.transact(s => {
      refresh(s); const p = s.meta[kind], t = TPL[kind] && TPL[kind].find(x => x.id === id);
      if (!t || !p.ids.includes(id) || p.claimed[id] || !done(s, p, t)) return false;
      if (!RewardLedger.grant(PFX[kind] + ':' + p.key + ':' + id, t.r)) return false;
      p.claimed[id] = true; addXp(s, TXP[kind]); levelRewards(s); evalMilestones(s);
      Bus.emitTyped(EV.REWARD_CLAIMED, null, { kind, id, coins: t.r });
    });
  }
  function claimSet(kind) {
    return Save.transact(s => { refresh(s); const p = s.meta[kind]; if (!p.ids.length || p.set || !p.ids.every(id => p.claimed[id])) return false;
      if (!RewardLedger.grant(SET[kind][1] + ':' + p.key, SET[kind][0])) return false; p.set = true; });
  }
  /** Optional coin sink (Phase 12): replace one unfinished, unclaimed daily task (limited per day). */
  function refreshLeft(s = Save.data) { return Math.max(0, SINKS.dailyRefresh.perDay - ((s.econ && s.econ.refresh[M(s).daily.key]) || 0)); }
  function refreshTask(id) {
    return Save.transact(s => {
      refresh(s); const p = s.meta.daily, t = DAILY_TEMPLATES.find(x => x.id === id), c = SINKS.dailyRefresh.cost;
      if (!t || !p.ids.includes(id) || p.claimed[id] || done(s, p, t) || refreshLeft(s) <= 0 || s.coins < c) return false;
      const pool = DAILY_TEMPLATES.filter(x => x.avail(s) && !p.ids.includes(x.id)); if (!pool.length) return false;
      const nt = pool[hashStr(p.key + ':' + id + ':r') % pool.length];
      p.ids[p.ids.indexOf(id)] = nt.id; if (p.base[nt.m] == null) p.base[nt.m] = tv(s, nt.m);
      s.coins -= c; s.econ.refresh = { [p.key]: ((s.econ.refresh[p.key]) || 0) + 1 }; s.ledger.log.push({ k: 'sink:refresh', a: -c, t: Date.now() });
      return nt.id;
    });
  }
  function claimPending(k) {
    return Save.transact(s => { const m = s.meta, i = m.pending.findIndex(x => x.k === k); if (i < 0) return false; const x = m.pending[i];
      m.pending.splice(i, 1); if (!RewardLedger.grant(x.k, x.r)) return; addXp(s, x.xp); levelRewards(s); });
  }

  /* ------------------------------ special event ------------------------------ */
  function event(s = Save.data) {
    const ev = M(s).event, e = EVENTS.find(x => x.id === ev.id); if (!e) return null;
    const v = Math.max(0, tv(s, e.m) - ev.base);
    return { id: e.id, bonus: e.bonus, m: e.m, t: e.t, r: EVENT_REWARDS, v, claimed: ev.claimed, ready: ev.claimed < 3 && v >= e.t[ev.claimed], key: ev.key, ends: ev.key };
  }
  function claimEvent() {
    return Save.transact(s => { refresh(s); const ev = s.meta.event, e = EVENTS.find(x => x.id === ev.id); if (!e || ev.claimed >= 3) return false;
      if (tv(s, e.m) - ev.base < e.t[ev.claimed]) return false;
      if (!RewardLedger.grant('ev:' + ev.key + ':' + e.id + ':' + ev.claimed, EVENT_REWARDS[ev.claimed])) return false; ev.claimed++; });
  }

  /* ------------------------------ Delivery Board contracts ------------------------------ */
  function contracts(s = Save.data) {
    return CONTRACTS.map(c => { const tier = M(s).contracts[c.id] || 0, v = c.v(s); return { id: c.id, tier, v, t: c.t, r: c.r, next: tier < 5 ? c.t[tier] : null, ready: tier < 5 && v >= c.t[tier] }; });
  }
  /** Tiers are claimed in order (tier k+1 only after tier k). */
  function claimContract(id) {
    return Save.transact(s => { const c = CONTRACTS.find(x => x.id === id); if (!c) return false; const tier = s.meta.contracts[id] || 0;
      if (tier >= 5 || c.v(s) < c.t[tier]) return false; if (!RewardLedger.grant('contract:' + id + ':' + tier, c.r[tier])) return false;
      s.meta.contracts[id] = tier + 1; evalMilestones(s); });
  }

  /* ------------------------------ milestones ------------------------------ */
  function evalMilestones(s = Save.data) {
    const out = []; for (const x of MILESTONES) if (!s.milestones.unlocked[x.id] && x.check(s)) { s.milestones.unlocked[x.id] = true; out.push(x.name); }
    return out;
  }

  /* ------------------------------ Courier Book (216) ------------------------------ */
  function book(s = Save.data) {
    const c = M(s).codex;
    const parts = {
      district: EPISODE_ORDER.filter(ep => s.unlocked >= epFirst(ep)),
      monster: ENEMY_ORDER.filter(id => s.book[id] && s.book[id].seen),
      upgrade: GARAGE_ORDER.filter(id => s.garage[id] >= 1),
      skill: SKILLS.map(x => x.id).filter(id => c.skill[id]),
      evo: EVOLUTIONS.map(x => x.id).filter(id => c.evo[id]),
      package: PACKAGE_IDS.filter(id => c.pkg[id]),
      skin: SKIN_IDS.filter(id => s.cosmetics.owned.includes(id)),
    };
    const counts = {}; let have = 0, total = 0;
    for (const k in BOOK_PARTS) { counts[k] = [parts[k].length, BOOK_PARTS[k]]; have += parts[k].length; total += BOOK_PARTS[k]; }
    return { parts, counts, have, total };
  }
  function syncBook(s) { if (s.meta.bookFull) return false; const b = book(s); if (b.have >= b.total) { s.meta.bookFull = true; return true; } return false; }

  /* ------------------------------ trophies ------------------------------ */
  function trophies(s = Save.data) { return TROPHIES.map(t => ({ id: t.id, cat: t.cat, ep: t.ep || null, ok: !!t.ok(s), badge: t.badge ? !!t.badge(s) : false })); }

  /* ------------------------------ the run commit ------------------------------ */
  const inc = (s, k, v = 1) => { if (v > 0) s.tele[k] = (s.tele[k] || 0) + v; };
  /**
   * Canonical per-run commit (campaign + modes). `res` is the settlement result; adds res.milestones / res.eventBonus /
   * res.levelCoins. Quit runs only record codex discoveries.
   */
  function commitRun(run, res) {
    const s = Save.data; if (!run || !res) return res; const m = M(s);
    if (run.seq != null ? !(run.seq > m.seq) : m.ids.includes(run.id)) return res;
    if (run.seq != null) m.seq = run.seq; m.ids.push(run.id); if (m.ids.length > 40) m.ids.splice(0, m.ids.length - 40);
    if (!s.tele) s.tele = {};
    refresh(s);
    for (const id of run.skills || []) if (SKILL_BY_ID[id]) m.codex.skill[id] = 1;
    for (const id of run.evos || []) if (EVO_BY_ID[id]) m.codex.evo[id] = 1;
    const st = run.stats || {}, ch = run.ch, ok = !!run.success, mode = run.mode || 'campaign';
    if (run.reason !== 'quit') {
      inc(s, 'run'); if (!ok) inc(s, 'fail');
      inc(s, 'kill', st.kills | 0); inc(s, 'elite', st.eliteKills | 0); inc(s, 'drops', st.drops | 0); inc(s, 'skillPick', run.pickN | 0);
      if ((st.kills | 0) > m.runMax.kills) m.runMax.kills = st.kills | 0;
      if (ok) {
        const pid = (run.pkg && (run.pkg.shownAs || run.pkg.id)) || ch.pkg;
        inc(s, 'del'); inc(s, 'del:mode:' + mode); if (ch.ep) inc(s, 'del:ep:' + ch.ep); if (pid) { inc(s, 'del:pkg:' + pid); if (PACKAGE_IDS.includes(pid)) m.codex.pkg[pid] = 1; }
        const pp = st.pkgPct != null ? st.pkgPct : 1;
        if (pp >= 0.7) inc(s, 'pkg70'); if (pp >= 0.9) inc(s, 'pkg90'); if (pp >= 0.999) inc(s, 'pkg100');
        if (ch.fast && st.time <= ch.fast) inc(s, 'fast');
        if (ch.type === 'HAZARD_CORRIDOR' || ch.steam) inc(s, 'hazardClear');
        if (!(st.playerDmg > 0) && !run.revived) inc(s, 'nodmg');
        if ((st.dropsTotal | 0) > 1) inc(s, 'multi');
        if (st.risky) inc(s, 'risky');
        if (st.bossKill) { inc(s, 'boss'); const b = run.boss && run.boss.e && run.boss.e.id; if (b && st.bossTime > 0) { const bt = Math.round(st.bossTime * 10) / 10; if (!m.codex.bossBest[b] || bt < m.codex.bossBest[b]) m.codex.bossBest[b] = bt; } }
        inc(s, 'evoGot', (run.evos || []).length);
        if (hasElement(run)) inc(s, 'elemRun');
        if (run.timer && run.timer - st.time <= 3 && run.timer - st.time >= 0 && !run.revived) inc(s, 'clutch');
        if (st.maxHp && st.hp / st.maxHp < 0.1 && !run.revived) inc(s, 'lastHp');
        if (st.bossKill && garageTotal(s) === 0) inc(s, 'nakedBoss');
        if (!(st.kills > 0) && ch.local >= 4) inc(s, 'pacifist4');
        if (mode === 'daily' && res.special) inc(s, 'dailyClear');
        if (mode === 'bossRush') inc(s, 'rushStep');
      }
      const ts = totalStars(s), tm = totalMastery(s);
      if (ts > m.hw.stars) inc(s, 'star', ts - m.hw.stars); m.hw.stars = Math.max(m.hw.stars, ts);
      if (tm > m.hw.mastery) inc(s, 'mastery', tm - m.hw.mastery); m.hw.mastery = Math.max(m.hw.mastery, tm);
      // special event: bonus coins for a matching run (paid once with that run)
      const e = EVENTS.find(x => x.id === m.event.id);
      if (ok && e && e.match(run) && res.coins > 0) { const b = Math.round(res.coins * e.bonus); const key = 'evb:' + (run.seq != null ? run.seq : run.id.replace(/[^A-Za-z0-9_]/g, ''));
        if (b > 0 && RewardLedger.grant(key, b)) { res.eventBonus = b; res.eventId = e.id; res.coins += b; } }
      inc(s, 'coinsRun', res.coins | 0);
      const mx = ok && CONFIG.meta.modeXp[mode]; if (mx) { res.xp = (res.xp || 0) + mx; res.levelUps = (res.levelUps || 0) + addXp(s, mx); res.level = s.level; }
    }
    const lc = levelRewards(s); if (lc) res.levelCoins = (res.levelCoins || 0) + lc;
    syncBook(s);
    const ms = evalMilestones(s); res.milestones = (res.milestones || []).concat(ms);
    Bus.emitTyped(EV.RUN_SETTLED, { runId: run.id, mode, episode: ch && ch.ep, chapter: ch && ch.n }, { success: ok, reason: run.reason || null, coins: res.coins | 0 });
    return res;
  }
  /** Garage purchase hook (inside the purchase transaction). */
  function onUpgrade(s) { inc(s, 'upgrade'); syncBook(s); evalMilestones(s); }

  /** Everything ready to claim (hub badge). */
  function claimable(s = Save.data) {
    let n = M(s).pending.length;
    for (const k of ['daily', 'weekly']) { n += tasks(k, s).filter(t => t.done && !t.claimed).length; if (setInfo(k, s).ready) n++; }
    const e = event(s); if (e && e.ready) n++;
    n += contracts(s).filter(c => c.ready).length;
    return n;
  }
  const milestone = id => MILESTONES.find(x => x.id === id);
  return { milestone, refreshLeft, refreshTask, addXp, levelRewards, career, refresh, tick, tasks, setInfo, claimTask, claimSet, claimPending, event, claimEvent, contracts, claimContract,
    evalMilestones, book, trophies, commitRun, onUpgrade, claimable };
})();
