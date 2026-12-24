// One full bot campaign per message, so seeds run in parallel.
import { parentPort } from 'node:worker_threads';
import { campaign, playDive } from './bot.mjs';
import * as E from '../src/sim/economy.js';
import { MAPS, STAT_IDS, QUESTS } from '../src/data/catalog.js';

function masterShip(S, id) { const need = QUESTS[id].find((q) => q.type === 'level' && q.lv.drill === 10).lv, sh = S.ships[id]; sh.owned = true; for (const k of STAT_IDS) sh.lv[k] = need[k]; sh.hp = E.maxHp(S, id); sh.fuel = E.tankCap(S, id); S.active = id; }
const jobs = {
  campaign({ seed, rows }) {
    const log = [], bad = []; let coin = 240, prevSeq = 0, paid = {};
    const { S, per, cycles } = campaign(seed, { onCycle(S, c, n) {
      const sh = S.ships[c.r.mapId];
      if (!(S.coin >= 0) || !Number.isInteger(S.coin)) bad.push('coin ' + S.coin); if (!(sh.hp >= 0 && sh.hp <= E.maxHp(S, c.r.mapId) + 1e-6)) bad.push('hp ' + sh.hp); if (!(sh.fuel >= 0 && sh.fuel <= E.tankCap(S, c.r.mapId) + 1e-6)) bad.push('fuel ' + sh.fuel);
      if (c.r.seq <= prevSeq) bad.push('seq'); prevSeq = c.r.seq; for (const q of c.r.quests) { if (paid[q]) bad.push('double ' + q); paid[q] = 1; }
      if (n <= (rows || 0)) log.push({ n, map: c.r.mapId, coinBefore: coin, spentPrep: c.r.prepCost, spentUp: c.log.reduce((a, x) => a + x.cost, 0), ups: c.log.map((x) => x.up + x.lv), startPct: +c.r.startPct.toFixed(0), depth: c.r.depth, ores: c.r.count, oil: c.r.oilCount, sale: c.r.payout, quests: c.r.quests, questCoin: c.r.questCoin, net: c.r.net, coinAfter: S.coin, fuelLeft: +c.r.fuel.toFixed(1), hpPct: +((100 * c.r.hp) / c.r.hpMax).toFixed(0), sec: Math.round(c.r.time), outcome: c.r.outcome });
      coin = S.coin;
    } });
    return { seed, finale: S.finale, cycles, per, bad, coin: S.coin, quests: Object.keys(S.ledger), ach: Object.keys(S.ach), ores: Object.keys(S.counters.sold).length, log };
  },
  deep({ id, seed }) {
    const S = E.newProfile(seed); masterShip(S, id); const r0 = E.startDive(S, seed); if (!r0.ok) return { id, seed, ok: false, why: r0.reason };
    const M = MAPS.find((m) => m.id === id); playDive(S.dive, { depth: M.depth, skipMine: false, minHp: 0.3 }); const r = E.settleDive(S).result;
    return { id, seed, ok: r.success && r.depth >= M.depth, depth: r.depth, exit: r.outcome, fuel: +r.fuel.toFixed(1), hp: +((100 * r.hp) / r.hpMax).toFixed(0) };
  },
};
parentPort.on('message', (m) => { let out; try { out = jobs[m.job](m); } catch (e) { out = { error: e.stack.slice(0, 400), ...m }; } parentPort.postMessage(out); });
