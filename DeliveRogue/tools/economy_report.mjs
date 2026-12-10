// tools/economy_report.mjs — Phase 12 economy sheet: income sources vs. sinks, from the live config (no hand numbers).
// Usage: node tools/economy_report.mjs [--md]   (the --md output is pasted into docs/ECONOMY.md)
import { CHAPTERS, EPISODE_ORDER } from '../src/data/chapters.js';
import { CONFIG } from '../src/data/config.js';
import { COSMETICS } from '../src/data/cosmetics.js';
import { GARAGE_ORDER, GARAGE_MAX, garageCost, garageTotalCost } from '../src/data/garage.js';
import { deliveryReward, AD_PLACEMENTS, IAP_PRODUCTS, SINKS, EPISODE_ECON } from '../src/data/economy.js';

const fmt = n => Math.round(n).toLocaleString('en-US');
const firstClear = CHAPTERS.reduce((a, c) => a + deliveryReward(c.coins, { first: true, stars: 2 }).total, 0);
const replay3 = CHAPTERS.reduce((a, c) => a + deliveryReward(c.coins, { stars: 3 }).total, 0);
const boss = EPISODE_ORDER.reduce((a, ep) => a + (CONFIG.bossFirstClearCoins[ep] || 0), 0);
const starRw = EPISODE_ORDER.length * Object.values(CONFIG.starRewardCoins).reduce((a, b) => a + b, 0);
const mastery = CHAPTERS.reduce((a, c) => a + (c.mastery || []).length, 0) * CONFIG.masteryCoins;
const campaign = firstClear + boss + starRw + mastery;
const nmFirst = CHAPTERS.reduce((a, c) => a + deliveryReward(c.coins, { first: true, stars: 2, modeMul: CONFIG.modes.nightmare.reward }).total, 0);
const garage = garageTotalCost(), skins = COSMETICS.reduce((a, c) => a + c.price, 0);
const perEp = EPISODE_ORDER.map(ep => { const l = CHAPTERS.filter(c => c.ep === ep); return { ep, start: l[0].coins, end: l.at(-1).coins, boss: EPISODE_ECON[ep][1],
  first: l.reduce((a, c) => a + deliveryReward(c.coins, { first: true, stars: 2 }).total, 0) }; });
const lvl = l => GARAGE_ORDER.reduce((a, id) => a + garageCost(id, l), 0);
const adDay = AD_PLACEMENTS.daily_gift.coins * AD_PLACEMENTS.daily_gift.perDay + AD_PLACEMENTS.garage_bonus.coins * AD_PLACEMENTS.garage_bonus.perDay;

const rows = [
  ['Campaign first clears (2★ avg, 120 chapters)', firstClear], ['Boss first clears (10)', boss], ['Episode star rewards (10 × 12/24/36)', starRw], ['Mastery goals (360 × ' + CONFIG.masteryCoins + ')', mastery],
  ['= Campaign total (no ads, no IAP)', campaign], ['Nightmare first clears (×' + CONFIG.modes.nightmare.reward + ')', nmFirst], ['One 3★ replay of every chapter', replay3],
];
const out = [];
out.push('| Income source | Coins |', '|---|---:|', ...rows.map(([k, v]) => `| ${k} | ${fmt(v)} |`));
out.push('', '| Sink | Coins |', '|---|---:|', `| Garage: 8 parts × ${GARAGE_MAX} levels (growth ×1.20) | ${fmt(garage)} |`, `| Skins (5) | ${fmt(skins)} |`,
  `| Optional: extra coin reroll (per run) | ${SINKS.reroll.costs.join(' / ')} |`, `| Optional: daily task refresh (1/day) | ${SINKS.dailyRefresh.cost} |`);
out.push('', `Campaign covers **${Math.round(campaign / (garage + skins) * 100)} %** of garage + skins; Nightmare first clears bring it to **${Math.round((campaign + nmFirst) / (garage + skins) * 100)} %**. Optional rewarded ads add at most ${fmt(adDay)} coins/day.`);
out.push('', '| District | Chapter base (first → last) | First-clear income (2★) | Boss |', '|---|---|---:|---:|', ...perEp.map(e => `| ${e.ep} | ${e.start} → ${e.end} | ${fmt(e.first)} | ${fmt(e.boss)} |`));
out.push('', '| Garage level (all 8 parts) | Cost of that step |', '|---|---:|', ...[0, 4, 9, 14, 19].map(l => `| ${l} → ${l + 1} | ${fmt(lvl(l))} |`));
out.push('', '| IAP | Coins | USD ref | Coins / USD |', '|---|---:|---:|---:|', ...IAP_PRODUCTS.map(p => `| ${p.id}${p.type === 'once' ? ' (once)' : ''} | ${fmt(p.coins)} | ${p.usd} | ${fmt(p.coins / p.usd)} |`));
console.log(out.join('\n'));
