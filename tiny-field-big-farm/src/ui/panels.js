import { PLOTS } from '../data/plots.js';
import { TOOL_PATTERNS } from '../data/toolPatterns.js';
import { FINAL_GOAL_COINS, UPGRADE_IDS, maxRank } from '../data/upgrades.js';
import { cropReward, isUpgradeVisible, quotePlot, quoteUpgrade } from '../core/economy.js';
import { growSeconds } from '../core/growth.js';
import { drawIcon, iconElement } from '../render/assetCache.js';
import { decimal, fullNumber, shortNumber, t } from '../i18n/index.js';
import { $, h, setAttr, setText } from './dom.js';

const secs = (crop, rank) => { const s = growSeconds(crop, rank); return decimal(s, Math.abs(s * 10 - Math.round(s * 10)) < 0.001 ? 1 : 2); };
const cropName = (id) => t(`crop.${id}`);
/** The most valuable open crop is the one whose numbers matter most to the player. */
const topCrop = (s) => PLOTS[s.unlockedPlotCount - 1].cropId;

/** Everything a card shows, derived from the same quotes the reducer uses. */
export function cardModel(s, id) {
  if (id === 'plot') {
    const q = quotePlot(s);
    if (!q.plot) { const done = s.grandHarvestCompleted; return { icon: 'grand', title: t('card.goal.title'), effect: done ? t('card.goal.done') : t('card.goal.effect', { goal: FINAL_GOAL_COINS / 1e6 }), sub: `${shortNumber(Math.min(s.lifetimeCoins, FINAL_GOAL_COINS))} / ${shortNumber(FINAL_GOAL_COINS)}`, goal: Math.min(1, s.lifetimeCoins / FINAL_GOAL_COINS), q, tip: [t('tip.goal', { n: fullNumber(s.lifetimeCoins) })] }; }
    const crop = q.plot.cropId;
    return { icon: `plot${q.plot.index}`, title: t('card.plot.title'), effect: t('card.plot.effect', { name: t(`plot.${q.plot.id}`) }), sub: t('card.plot.sub', { crop: cropName(crop), n: fullNumber(cropReward(crop, s.ranks.market)) }), q, tip: [t('tip.plot', { n: q.plot.cells, crop: cropName(crop) })] };
  }
  const q = quoteUpgrade(s, id), r = s.ranks[id], max = r >= maxRank(id), open = PLOTS.slice(0, s.unlockedPlotCount).map((p) => p.cropId), crop = topCrop(s);
  const m = { q, max, rank: r, ranks: maxRank(id), title: t(`card.${id}.title`), icon: id };
  if (id === 'tool') { const a = TOOL_PATTERNS[r].length, b = TOOL_PATTERNS[r + 1]?.length; return { ...m, icon: `tool${max ? r : r + 1}`, effect: max ? t('card.tool.max', { a }) : t('card.tool.effect', { a, b }), sub: t(`tool.${max ? r : r + 1}`), tip: [max ? t('tip.toolMax', { name: t(`tool.${r}`), n: a }) : t('tip.tool', { name: t(`tool.${r + 1}`), n: b })] }; }
  if (id === 'soil') { const v = (c, k) => secs(c, k), pair = (c) => (max || v(c, r) === v(c, r + 1) ? t('tip.single', { name: cropName(c), a: t('tip.seconds', { n: v(c, r) }) }) : t('tip.pair', { name: cropName(c), a: t('tip.seconds', { n: v(c, r) }), b: t('tip.seconds', { n: v(c, r + 1) }) })); return { ...m, effect: max ? t('card.soil.max', { a: v(crop, r) }) : t('card.soil.effect', { a: v(crop, r), b: v(crop, r + 1) }), sub: t('card.soil.sub'), tip: [t('tip.soil'), ...open.map(pair)] }; }
  if (id === 'helper') return { ...m, effect: max ? t('card.helper.max', { a: r }) : t(r === 0 ? 'card.helper.effect1' : 'card.helper.effect', { a: r, b: r + 1 }), sub: t('card.helper.sub'), tip: [t('tip.helper')] };
  const price = (c, k) => fullNumber(cropReward(c, k));
  return { ...m, effect: max ? t('card.market.max', { a: price(crop, r) }) : t('card.market.effect', { a: price(crop, r), b: price(crop, r + 1) }), sub: t('card.market.sub', { crop: cropName(crop) }), tip: [t('tip.market'), ...open.map((c) => (max ? t('tip.single', { name: cropName(c), a: price(c, r) }) : t('tip.pair', { name: cropName(c), a: price(c, r), b: price(c, r + 1) })))] };
}
export function reasonText(s, q) { return q.ok ? t('reason.ok') : q.reason === 'funds' ? t('reason.funds', { n: fullNumber(q.cost - s.walletCoins) }) : t(`reason.${q.reason}`); }

export class Panels {
  constructor(actions) {
    this.actions = actions; this.cards = {}; this.tipFor = null;
    $('basket').append(iconElement('basket', 56)); $('coin').append(iconElement('coin', 40));
    this.buttons = {};
    for (const [id, icon] of [['achievements', 'trophy'], ['pause', 'pause'], ['settings', 'gear']]) { const b = h('button', { type: 'button', className: 'round', onclick: () => actions[id]() }, iconElement(icon, 30)); this.buttons[id] = b; $('tools').append(b); }
    for (const id of ['plot', ...UPGRADE_IDS]) this.cards[id] = this.#card(id);
    $('panel').append(...Object.values(this.cards).map((c) => c.root));
  }
  #card(id) {
    const c = { icon: iconElement('coin', 60), title: h('span', { className: 'title' }), effect: h('strong', { className: 'effect' }), sub: h('span', { className: 'sub' }), pips: h('span', { className: 'pips', 'aria-hidden': 'true' }), price: h('span', { className: 'num' }), fill: h('i'), iconId: '' };
    c.pill = h('span', { className: 'price' }, iconElement('coin', 22), c.price); c.bar = h('span', { className: 'bar', 'aria-hidden': 'true' }, c.fill);
    c.root = h('button', { type: 'button', className: `card ${id}`, id: `card-${id}`, 'aria-describedby': 'tip', onclick: () => this.actions.buy(id) }, h('span', { className: 'art' }, c.icon), h('span', { className: 'body' }, c.title, c.effect, c.sub, c.pips), c.pill, c.bar);
    const show = () => { this.tipFor = id; this.refreshTip = true; }, hide = () => { if (this.tipFor === id) { this.tipFor = null; $('tip').classList.remove('on'); } };
    for (const e of ['pointerenter', 'focus']) c.root.addEventListener(e, show); for (const e of ['pointerleave', 'blur']) c.root.addEventListener(e, hide);
    return c;
  }
  relabel() { $('panel').setAttribute('aria-label', t('panel.label')); for (const [id, b] of Object.entries(this.buttons)) { b.setAttribute('aria-label', t(`hud.${id}`)); b.title = t(`hud.${id}`); } this.key = null; }
  update(s) {
    const key = `${s.walletCoins}|${s.lifetimeCoins}|${s.unlockedPlotCount}|${UPGRADE_IDS.map((u) => s.ranks[u])}|${s.grandHarvestCompleted}`;
    if (key !== this.key) {
      this.key = key;
      const gold = $('gold'); setText(gold, s.walletCoins < 1e7 ? fullNumber(s.walletCoins) : shortNumber(s.walletCoins)); setAttr(gold, 'title', t('coins.exact', { n: fullNumber(s.walletCoins) })); setAttr(gold, 'aria-label', t('coins.label', { n: fullNumber(s.walletCoins) }));
      setText($('landCount'), t('hud.plots', { n: s.unlockedPlotCount, total: PLOTS.length })); const next = PLOTS[s.unlockedPlotCount]; setText($('landNext'), next ? t('hud.next', { name: t(`plot.${next.id}`) }) : t('hud.allPlots'));
      for (const id of Object.keys(this.cards)) this.#updateCard(s, id); this.refreshTip = true;
    }
    if (this.tipFor && this.refreshTip) this.#tip(s); this.refreshTip = false;
  }
  #updateCard(s, id) {
    const c = this.cards[id], visible = id === 'plot' || isUpgradeVisible(s, id); c.root.hidden = !visible; if (!visible) return;
    const m = cardModel(s, id); if (c.iconId !== m.icon) { c.iconId = m.icon; drawIcon(c.icon, m.icon); }
    setText(c.title, m.title); setText(c.effect, m.effect); setText(c.sub, m.sub);
    if (m.ranks) { if (c.pips.childElementCount !== m.ranks) c.pips.replaceChildren(...Array.from({ length: m.ranks }, () => h('i'))); [...c.pips.children].forEach((e, i) => e.classList.toggle('on', i < m.rank)); }
    const priced = m.q.cost !== null; setText(c.price, priced ? shortNumber(m.q.cost) : t('card.max')); c.pill.hidden = m.goal !== undefined; c.pill.classList.toggle('max', !priced); setAttr(c.pill, 'title', priced ? t('coins.exact', { n: fullNumber(m.q.cost) }) : '');
    const share = m.goal ?? (priced ? Math.min(1, s.walletCoins / m.q.cost) : 1); c.fill.style.transform = `scaleX(${share.toFixed(3)})`; c.bar.hidden = m.goal === undefined && !priced;
    if (m.q.ok && !c.root.classList.contains('can')) { c.root.classList.add('can', 'fresh'); setTimeout(() => c.root.classList.remove('fresh'), 700); } else if (!m.q.ok) c.root.classList.remove('can');
    c.root.classList.toggle('goal', m.goal !== undefined); setAttr(c.root, 'aria-disabled', String(!m.q.ok));
    setAttr(c.root, 'aria-label', [m.title, m.effect, m.sub, m.ranks ? t('card.level', { n: m.rank, max: m.ranks }) : '', priced ? t('coins.exact', { n: fullNumber(m.q.cost) }) : '', m.goal === undefined ? reasonText(s, m.q) : ''].filter(Boolean).join('. '));
  }
  #tip(s) {
    const m = cardModel(s, this.tipFor), tip = $('tip'), card = this.cards[this.tipFor].root; if (card.hidden) return;
    const lines = [...m.tip.map((x, i) => h('p', { className: i ? 'row' : '' }, x))]; if (m.goal === undefined) lines.push(h('p', { className: m.q.ok ? 'yes' : 'no' }, reasonText(s, m.q)));
    tip.replaceChildren(...lines); tip.classList.add('on'); const r = card.getBoundingClientRect(), b = tip.getBoundingClientRect(); if (document.body.classList.contains('tall')) { tip.style.left = `${Math.min(innerWidth - b.width - 8, Math.max(8, r.left))}px`; tip.style.top = `${Math.max(8, r.top - b.height - 10)}px`; return; }
    tip.style.left = `${Math.max(8, r.left - b.width - 14)}px`; tip.style.top = `${Math.min(innerHeight - b.height - 8, Math.max(8, r.top + r.height / 2 - b.height / 2))}px`;
  }
  bump() { const p = $('purse'); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  shake(id) { const r = this.cards[id].root; r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); }
  celebrate(id) { const r = this.cards[id].root; r.classList.remove('bought'); void r.offsetWidth; r.classList.add('bought'); }
  nudge(id, on) { this.cards[id].root.classList.toggle('nudge', on); }
}
