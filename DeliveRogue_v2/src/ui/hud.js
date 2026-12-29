// Combat HUD: DOM refs are updated only when the displayed value changes.
import { h, icon, bar, btn, t, num, time } from './dom.js';
import { nextXp } from '../combat/sim.js';
import { COMBO, comboTier } from '../content/contracts.js';
import { ENEMY } from '../content/enemies.js';
const ACT = { rookie: 'express', dash: 'blink', atlas: 'bulwark', ghost: 'vanish', spark: 'emp', blitz: 'overdrive' };
export class Hud {
  constructor(app, sim) {
    this.app = app; this.v = {}; const rd = app.rd, left = app.save.settings.left; const set = this.set.bind(this); this.hp = bar(1, 1, 'hp', ''); this.xp = bar(0, 1, 'xp'); this.lv = h('b.shadow'); this.wave = h('div.shadow'); this.sub = h('small.shadow'); this.tips = h('span'); this.boss = h('div.bossbar', { hidden: true, style: { top: (rd.ay + 8) / 16 + 'rem' } }); this.combo = h('div.combo.shadow', { style: { top: (rd.ay + 52) / 16 + 'rem' } });
    this.act = h('button.act', { type: 'button', 'aria-label': t('act.' + ACT[sim.cfg.courier] + '.n'), style: { [left ? 'left' : 'right']: '.5rem' }, onpointerdown: e => { e.stopPropagation(); e.preventDefault(); app.useActive(); } }, icon('ui:' + ACT[sim.cfg.courier], 2.3));
    this.hintBox = h('div', { style: { position: 'absolute', left: 0, right: 0, top: Math.min(rd.ay + 536, rd.H - 158) / 16 + 'rem' } });
    this.el = h('div.hud', h('div.htop', h('div.hpbox', this.hp, h('div.lv', this.lv, this.xp)), h('div.hmid', this.wave, this.sub), h('div.hright', h('span.chip', icon('ui:tips', 1.3), this.tips), h('button.btn.sq', { type: 'button', 'aria-label': t('u.pause'), 'data-a': 'pause', onclick: () => app.pause() }, h('span', { style: { letterSpacing: '.12rem', fontWeight: 900 } }, '❙❙')))), this.boss, this.combo, this.hintBox, this.act); void set;
  }
  set(k, v, f) { if (this.v[k] !== v) { this.v[k] = v; f(v); } }
  update(sim) {
    const p = sim.player, st = sim.st, sc = (b, x) => { b.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, x)).toFixed(3)})`; }; this.set('hp', Math.ceil(p.hp) + '/' + st.maxHp + '/' + Math.round(p.shield), () => { sc(this.hp, p.hp / st.maxHp); this.hp.lastChild.textContent = Math.max(0, Math.ceil(p.hp)) + ' / ' + st.maxHp + (p.shield >= 1 ? '  +' + Math.round(p.shield) : ''); });
    this.set('xp', Math.floor(sim.xp * 4) + '_' + sim.level, () => { sc(this.xp, sim.xp / nextXp(sim.level)); this.lv.textContent = t('u.lv', { n: sim.level }); }); this.set('tips', Math.floor(sim.tips), v => { this.tips.textContent = num(v); });
    if (sim.timer) this.set('w', time(sim.timer), v => { this.wave.textContent = v; this.sub.textContent = t('u.wave', { n: sim.wave }); }); else this.set('w', sim.wave, v => { this.wave.textContent = Number.isFinite(sim.waves) ? v + ' / ' + sim.waves : String(v); }); if (!sim.timer) { const c = sim.contract, left = c && c.maxHits ? c.maxHits - sim.stats.hits : null; this.set('s', (c ? c.id : '') + left, () => { this.sub.textContent = c ? t('con.' + c.id + '.n') + (left === null ? '' : ' ' + (left >= 0 ? t('u.hitsLeft', { n: left }) : '✕')) : t('u.waveWord'); }); }
    const b = sim.boss; this.set('boss', b ? b.uid : 0, () => { this.boss.hidden = !b; this.boss.replaceChildren(); if (b) { this.bb = bar(1, 1, 'boss'); for (const th of b.def.thresholds) this.bb.append(h('u', { style: { left: th * 100 + '%' } })); this.bph = h('span.shadow'); this.boss.append(this.bph, this.bb); this.v.bh = null; this.v.bp = null; } }); if (b) { this.set('bh', Math.ceil(b.hp / b.maxHp * 200), () => sc(this.bb, b.hp / b.maxHp)); this.set('bp', b.phase, () => { this.bph.textContent = t('en.' + ENEMY[b.id].slug) + '  ' + '●'.repeat(b.phase) + '○'.repeat(b.def.phases - b.phase); }); }
    const ct = comboTier(sim.combo); this.set('c', sim.combo > 2 ? sim.combo + '_' + ct : '', v => { this.combo.replaceChildren(...(v ? [h('b', '×' + num(COMBO[ct][1])), h('div', t('u.combo', { n: sim.combo }))] : [])); }); const ch = p.active > 0 ? 100 : Math.floor(p.charge); this.set('a', ch + (p.active > 0 ? 'x' : ''), () => { this.act.style.setProperty('--p', ch); this.act.classList.toggle('rdy', ch >= 100 && p.active <= 0); });
  }
  banner(title, sub, cls = '') { const b = h('div.banner', { cls }, h('div', title, sub && h('small', sub))); this.el.append(b); setTimeout(() => b.remove(), cls ? 2100 : 1500); }
  hint(key, skip) { if (this.hk === key) return; this.hk = key; this.hintBox.replaceChildren(); if (key) this.hintBox.append(h('div.hint.px', { 'data-hint': key }, icon('ui:' + { move: 'blink', stop: 'fire', dodge: 'skull', active: 'express' }[key], 2), h('span.grow', t('tut.' + key)), skip && btn(t('u.skip'), skip, '', {}))); }
}
