// Balance simulator. Drives the PRODUCTION reducer (dispatch), the production pointer queue
// (SweepQueue) and real plot geometry at 20 Hz. The "players" are scripted bots, not people.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createState, TICKS_PER_SECOND, isReady } from '../src/core/state.js';
import { dispatch } from '../src/core/actions.js';
import { SweepQueue } from '../src/core/sweep.js';
import { quotePlot, quoteUpgrade, cropReward } from '../src/core/economy.js';
import { PLOTS, CELL_W, CELL_H } from '../src/data/plots.js';
import { UPGRADE_IDS, UPGRADES } from '../src/data/upgrades.js';
import { cellCenter } from '../src/render/gridGeometry.js';
import { validateGame } from '../src/core/validation.js';

// Rows fully covered by one horizontal stroke, per tool rank.
const STROKE_ROWS = [1, 1, 3, 3, 5, 5, 5];

export const PROFILES = {
  ACTIVE:      { speed: 620, strokeGap: 0.35, readyShare: 0.6, buySeconds: 1.6, playFor: Infinity, restFor: 0 },
  MIXED:       { speed: 480, strokeGap: 0.7,  readyShare: 0.7, buySeconds: 2.4, playFor: 90, restFor: 60 },
  HELPER_ONLY: { speed: 480, strokeGap: 0.7,  readyShare: 0.7, buySeconds: 2.4, playFor: Infinity, restFor: 0, stopAfterHelper: true },
};

/** Sensible shopper: next plot when affordable; otherwise the cheapest upgrade, but stop
 *  nibbling once half-way to the next plot unless the upgrade is small change (<=12% of it). */
export function choosePurchase(state) {
  const plot = quotePlot(state);
  if (plot.ok) return { type: 'buyPlot', cost: plot.cost };
  const options = UPGRADE_IDS.map((id) => ({ id, q: quoteUpgrade(state, id) })).filter((o) => o.q.ok).sort((a, b) => a.q.cost - b.q.cost);
  if (!options.length) return null;
  const { id, q } = options[0];
  if (plot.plot && state.walletCoins >= plot.cost * 0.5 && q.cost > plot.cost * 0.12) return null;
  return { type: 'buyUpgrade', id, cost: q.cost };
}

function planSweep(state, profile, from) {
  let best = null;
  for (let p = 0; p < state.unlockedPlotCount; p++) {
    const plot = PLOTS[p];
    const ready = state.plots[p].cells.filter(isReady).length;
    if (ready / plot.cells < profile.readyShare) continue;
    const rows = STROKE_ROWS[state.ranks.tool];
    const strokes = Math.ceil(plot.rows / rows);
    const points = [];
    for (let s = 0; s < strokes; s++) {
      const row = Math.min(plot.rows - 1, s * rows + Math.floor(rows / 2));
      const y = plot.y + (row + 0.5) * CELL_H, l = plot.x + CELL_W / 2, r = plot.x + plot.w - CELL_W / 2;
      points.push(...(s % 2 ? [{ x: r, y }, { x: l, y }] : [{ x: l, y }, { x: r, y }]));
    }
    let len = Math.hypot(points[0].x - from.x, points[0].y - from.y) / 1.6;
    for (let i = 1; i < points.length; i++) len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    const value = (ready * cropReward(plot.cropId, state.ranks.market)) / (len / profile.speed + profile.strokeGap);
    if (!best || value > best.value) best = { value, points };
  }
  return best;
}

export function simulate(profileName, { maxSeconds = 4 * 3600, untilAllMax = false } = {}) {
  const profile = PROFILES[profileName];
  const state = createState();
  const sweep = new SweepQueue();
  const log = [], minutes = [];
  let pos = { x: 128, y: 300 }, path = [], wait = 1.5, buy = null, manual = 0, passive = 0, lastPurchase = 0, longestGap = 0;
  const maxTicks = maxSeconds * TICKS_PER_SECOND;
  const mark = (event, extra = '') => log.push({ profile: profileName, seconds: state.activeElapsedTicks / TICKS_PER_SECOND, event, detail: extra, wallet: state.walletCoins, lifetime: state.lifetimeCoins, harvests: state.harvestCount });
  const record = (events) => {
    for (const e of events) {
      if (e.type === 'harvest') { if (!manual) mark('first_harvest'); manual += e.total; }
      else if (e.type === 'helperHarvest') passive += e.coins;
      else if (e.type === 'plotOpened') mark('plot', PLOTS[e.plot].id);
      else if (e.type === 'upgraded') mark('upgrade', `${e.id}:${e.rank}`);
      else if (e.type === 'grandHarvest') mark('grand_harvest');
    }
  };
  while (state.activeElapsedTicks < maxTicks) {
    const now = state.activeElapsedTicks / TICKS_PER_SECOND;
    const resting = profile.restFor && now % (profile.playFor + profile.restFor) >= profile.playFor;
    const handsOff = resting || (profile.stopAfterHelper && state.ranks.helper > 0);
    if (handsOff) { sweep.release(); path = []; }
    if (buy) {
      buy.wait -= 1 / TICKS_PER_SECOND;
      if (buy.wait <= 0) {
        const r = dispatch(state, buy.command);
        if (r.ok) { longestGap = Math.max(longestGap, now - lastPurchase); lastPurchase = now; record(r.events); }
        buy = null;
      }
    } else if (!path.length && !resting) {
      const c = choosePurchase(state);
      if (c) buy = { command: c, wait: profile.buySeconds };
    }
    if (!buy && !handsOff) {
      if (path.length) {
        let left = (profile.speed * (sweep.held ? 1 : 1.6)) / TICKS_PER_SECOND;
        while (left > 0 && path.length) {
          const t = path[0], d = Math.hypot(t.x - pos.x, t.y - pos.y);
          if (d <= left) { pos = t; path = path.slice(1); left -= d; if (!sweep.held) sweep.press(pos.x, pos.y, state.unlockedPlotCount); else sweep.move(pos.x, pos.y, state.unlockedPlotCount); }
          else { pos = { x: pos.x + ((t.x - pos.x) * left) / d, y: pos.y + ((t.y - pos.y) * left) / d }; left = 0; if (sweep.held) sweep.move(pos.x, pos.y, state.unlockedPlotCount); }
        }
        if (!path.length) { sweep.release(); wait = profile.strokeGap; }
      } else if (wait > 0) wait -= 1 / TICKS_PER_SECOND;
      else { const plan = planSweep(state, profile, pos); if (plan) path = plan.points; }
    }
    const before = state.lifetimeCoins;
    record(dispatch(state, { type: 'tick', centers: sweep.drain(state.unlockedPlotCount) }).events);
    const m = Math.floor(now / 60);
    minutes[m] = (minutes[m] ?? 0) + state.lifetimeCoins - before;
    const maxed = UPGRADE_IDS.every((id) => state.ranks[id] === UPGRADES[id].costs.length);
    if (maxed && !log.some((l) => l.event === 'all_max')) mark('all_max');
    if (untilAllMax ? maxed && state.grandHarvestCompleted : state.grandHarvestCompleted) break;
  }
  validateGame(state); // the end state must be a legal save
  return { profile: profileName, state, log, minutes, manual, passive, longestGap };
}

/** Income/min for a fixed late setup, with and without a hand on the mouse. */
export function throughput(build, manualOn, seconds = 300) {
  const st = createState();
  st.lifetimeCoins = st.walletCoins = 9e11;
  while (st.unlockedPlotCount < build.plots) dispatch(st, { type: 'buyPlot' });
  for (const id of ['tool', 'soil', 'helper', 'market']) for (let i = 0; i < (build[id] ?? 0); i++) dispatch(st, { type: 'buyUpgrade', id });
  const start = st.lifetimeCoins, profile = PROFILES.ACTIVE, sweep = new SweepQueue();
  let pos = { x: 0, y: 0 }, path = [], wait = 0;
  for (let t = 0; t < seconds * TICKS_PER_SECOND; t++) {
    if (manualOn) {
      if (path.length) {
        let left = (profile.speed * (sweep.held ? 1 : 1.6)) / TICKS_PER_SECOND;
        while (left > 0 && path.length) {
          const g = path[0], d = Math.hypot(g.x - pos.x, g.y - pos.y);
          if (d <= left) { pos = g; path = path.slice(1); left -= d; if (!sweep.held) sweep.press(pos.x, pos.y, st.unlockedPlotCount); else sweep.move(pos.x, pos.y, st.unlockedPlotCount); }
          else { pos = { x: pos.x + ((g.x - pos.x) * left) / d, y: pos.y + ((g.y - pos.y) * left) / d }; left = 0; if (sweep.held) sweep.move(pos.x, pos.y, st.unlockedPlotCount); }
        }
        if (!path.length) { sweep.release(); wait = profile.strokeGap; }
      } else if (wait > 0) wait -= 0.05;
      else path = planSweep(st, profile, pos)?.points ?? [];
    }
    dispatch(st, { type: 'tick', centers: sweep.drain(st.unlockedPlotCount) });
  }
  return ((st.lifetimeCoins - start) * 60) / seconds;
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

if (process.argv[1]?.endsWith('simulate.mjs')) {
  const outArg = process.argv.indexOf('--out');
  const out = outArg > 0 ? process.argv[outArg + 1] : '.sim';
  mkdirSync(out, { recursive: true });
  const rows = [['profile', 'seconds', 'time', 'event', 'detail', 'wallet', 'lifetime', 'harvests']];
  const summary = {};
  for (const name of Object.keys(PROFILES)) {
    const r = simulate(name, { maxSeconds: 12 * 3600, untilAllMax: true });
    for (const l of r.log) rows.push([l.profile, l.seconds.toFixed(2), mmss(l.seconds), l.event, l.detail, l.wallet, l.lifetime, l.harvests]);
    r.minutes.forEach((c, i) => rows.push([name, (i + 1) * 60, mmss((i + 1) * 60), 'income_per_minute', `minute ${i + 1}`, '', c, '']));
    const at = (e, d) => { const l = r.log.find((x) => x.event === e && (d === undefined || x.detail === d)); return l ? mmss(l.seconds) : '-'; };
    summary[name] = {
      firstHarvest: at('first_harvest'), firstUpgrade: at('upgrade'), firstHelper: at('upgrade', 'helper:1'),
      P1: at('plot', 'P1'), P2: at('plot', 'P2'), P3: at('plot', 'P3'), P4: at('plot', 'P4'), P5: at('plot', 'P5'),
      grandHarvest: at('grand_harvest'), allUpgrades: at('all_max'), longestGapBetweenPurchases: mmss(r.longestGap),
      manualShare: `${Math.round((100 * r.manual) / (r.manual + r.passive))}%`,
    };
  }
  console.table(summary);
  const builds = { afterFirstHelper: { plots: 2, tool: 2, soil: 2, helper: 1 }, midGame: { plots: 4, tool: 4, soil: 4, helper: 5, market: 3 }, lateGame: { plots: 6, tool: 6, soil: 8, helper: 8, market: 7 } };
  const flow = {};
  for (const [k, b] of Object.entries(builds)) {
    const active = throughput(b, true), helperOnly = throughput(b, false);
    flow[k] = { activePerMin: Math.round(active), helperOnlyPerMin: Math.round(helperOnly), ratio: +(active / helperOnly).toFixed(1) };
    for (const [n, v] of Object.entries(flow[k])) rows.push(['THROUGHPUT', '', '', k, n, '', v, '']);
  }
  console.table(flow);
  writeFileSync(`${out}/TinyFieldBigFarm_Balance_Results.csv`, rows.map((r) => r.join(',')).join('\n') + '\n');
  writeFileSync(`${out}/summary.json`, JSON.stringify({ summary, flow }, null, 2));
}
