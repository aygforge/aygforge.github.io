// Combat HUD (mobile-first landscape, Phase 06.1). Renders a DISPLAY model advanced by the
// CombatPresenter. Every enemy is ONE target: drag a card -> curved arrow -> release on the enemy
// silhouette (whole-body hit area, enlarged for small enemies, snapped with hysteresis so it never
// jitters between neighbours). Alternative: tap a card, then tap an enemy. Both paths call the same
// validator and onPlay(). Essentials are always visible; mechanism details open on demand.
import { smartPreviewLines, playerFxLines } from './smartPreviewView.js';
import { h, ICONS, iconBtn, bindPress, onTap } from './dom.js';
import { t } from '../localization/i18n.js';
import { cardEl } from './cardView.js';
import { getEnemyDef } from '../enemies/enemyRegistry.js';
import { effectiveDef } from '../cards/cardRegistry.js';
import { getStatusDef } from '../combat/statusRules.js';
import { CardGesture, GS } from './cardGesture.js';

const SVG = (b) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
export const INTENT_ICONS = {
  attack: SVG('<path d="M5 19L17 7M14 5l5 0 0 5M7 14l3 3"/>'),
  attack_multi: SVG('<path d="M3 17L13 7M10 5h4v4M9 21L19 11M16 9h4v4"/>'),
  block: SVG('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>'),
  buff: SVG('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  debuff: SVG('<path d="M4 12c3-6 6 6 9 0s6 6 7 0"/>'),
  status_card: SVG('<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 10c2-2 4 2 6 0M9 14c2-2 4 2 6 0"/>'),
  summon: SVG('<circle cx="12" cy="8" r="3.5"/><path d="M5 21c1-5 4-7 7-7s6 2 7 7M19 3v5M16.5 5.5h5"/>'),
  command: SVG('<ellipse cx="12" cy="9" rx="7" ry="3"/><path d="M5 9v7c0 1.7 3.1 3 7 3s7-1.3 7-3V9M8 3l3 4M16 3l-3 4"/>'),
  charge: SVG('<rect x="4" y="9" width="16" height="10" rx="1.5"/><path d="M9 13h6M7 9V6h10v3"/>'),
  prepare: SVG('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 3"/>'),
  shield_ally: SVG('<path d="M12 3l6 2.6v4.4c0 4.4-2.6 7-6 8.8-3.4-1.8-6-4.4-6-8.8V5.6z"/><path d="M3 20l4-3M21 20l-4-3"/>'),
  repair: SVG('<path d="M14 6a4 4 0 0 0 5 5l-8 8-3-3 8-8a4 4 0 0 0-2-2zM5 19l-1 1"/>'),
  queue: SVG('<rect x="3" y="6" width="5" height="12" rx="1"/><rect x="10" y="6" width="5" height="12" rx="1"/><path d="M17 12h4M19 10l2 2-2 2"/>'),
};
/** Simple mechanism family icons (UI only, no final art). State is shown by shape + text, never colour alone. */
export const MECH_ICONS = {
  guard: SVG('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>'),
  weapon: SVG('<path d="M5 19L18 6M15 5h4v4M7 15l2 2"/>'),
  spring: SVG('<path d="M6 4h12M6 20h12M8 4c8 2-8 4 0 6s-8 4 0 6 0 4 0 4"/>'),
  stitch: SVG('<path d="M4 20L18 6M16 4l4 4M7 13l4 4M5 9h3M15 19v-3"/>'),
  command: SVG('<ellipse cx="12" cy="8" rx="7" ry="3"/><path d="M5 8v8c0 1.7 3.1 3 7 3s7-1.3 7-3V8"/>'),
  core: SVG('<circle cx="12" cy="12" r="3.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>'),
};
const MECH_STATE_MARK = { active: '', disrupted: '~', disabled: '✕', guarded: '🔒' };
const STATUS_ICON = { frayed: INTENT_ICONS.debuff, slack: SVG('<path d="M4 8c4 8 12 8 16 0"/>'), taut: SVG('<path d="M3 12h18M6 8v8M18 8v8"/>'), splinters: SVG('<path d="M4 20l6-6M10 20l4-8M16 20l2-10"/>') };
const ENEMY_TARGETS = new Set(['enemy']);
const ZONE_TARGETS = new Set(['self', 'none', 'all_enemies', 'random_enemy']);
const DRAGGING = [GS.DRAGGING, GS.TARGETING, GS.VALID, GS.INVALID];
/** Minimum enemy hit box (px): small enemies get an enlarged silhouette target. */
export const MIN_HIT = { w: 96, h: 112 };
/** Snap hysteresis (px): a held target is kept while the pointer stays this close to its box. */
export const SNAP_KEEP = 18;

export class CombatHud {
  constructor(layer, deps) {
    this.layer = layer;
    this.deps = deps;
    this.d = null;
    this.selected = null; // card uid (tap path)
    this.beltPick = null; // Belt item uid waiting for an enemy tap
    this.enemyEls = new Map();
    this.cardEls = new Map();
    this.helperEl = null;
    this.root = h('div', { class: 'combat-hud hidden', 'data-testid': 'combat-hud' });
    // player plate
    this.hp = { fill: h('i'), text: h('b') };
    this.blockEl = h('span', { class: 'c-block zero', 'data-testid': 'player-block' }, '0');
    this.threadEl = h('span', { class: 'c-thread', 'data-testid': 'player-thread' });
    this.charEl = h('div', { class: 'c-row c-artisan', 'data-testid': 'player-artisan' });
    this.pChips = h('div', { class: 'chips', 'data-testid': 'player-statuses' });
    this.modEl = h('span', { class: 'next-mod hidden', 'data-testid': 'next-turn-mod' });
    this.root.appendChild(h('div', { class: 'plate c-player', 'data-testid': 'combat-player' },
      h('div', { class: 'c-row' }, h('span', { class: 'name', style: { fontFamily: 'var(--font)', color: 'var(--brass)' } }, t('char.tailor.name')), this.modEl),
      h('div', { class: 'c-row' }, h('div', { class: 'hpbar', 'data-testid': 'player-hp' }, this.hp.fill, this.hp.text), this.blockEl),
      h('div', { class: 'c-row' }, this.threadEl, this.pChips),
      this.charEl,
    ));
    // piles
    this.pileBtns = {};
    const piles = h('div', { class: 'c-piles' });
    for (const p of ['draw', 'discard', 'exhaust']) {
      const b = h('button', { class: `btn pile-btn pile-${p}`, type: 'button', 'data-testid': `pile-${p}` }, h('b', {}, '0'), h('span', {}, t(`combat.${p}`)));
      onTap(b, () => deps.onPile(p));
      this.pileBtns[p] = b;
      piles.appendChild(b);
    }
    this.root.appendChild(piles);
    this.pilesEl = piles;
    // Mechanism Belt: 3 single-use crafted items, each costs Energy (not part of the draw pile)
    this.belt = h('div', { class: 'c-belt', 'data-testid': 'mechanism-belt', 'aria-label': t('belt.title') });
    this.root.appendChild(this.belt);
    this.turnEl = h('span', { class: 'turn-counter', 'data-testid': 'turn-counter' });
    const pause = iconBtn('pause', 'icon-btn', 'pause', { 'data-testid': 'combat-pause' });
    onTap(pause, () => deps.onPause());
    this.root.appendChild(h('div', { class: 'c-top-right' }, this.turnEl, pause));
    this.energyEl = h('div', { class: 'energy-orb', 'data-testid': 'energy' }, '3/3');
    this.endBtn = h('button', { class: 'btn end-turn', type: 'button', 'data-testid': 'btn-end-turn' }, t('combat.end_turn'));
    bindPress(this.endBtn, { onTap: () => { this.deselect(); this.cancelGesture('end_turn'); deps.onEndTurn(); } });
    this.root.appendChild(h('div', { class: 'c-right' }, this.energyEl, this.endBtn));
    this.playZone = h('div', { class: 'play-zone hidden', 'data-testid': 'play-zone' }, h('span', {}, t('target.play_zone')));
    this.root.appendChild(this.playZone);
    this.hand = h('div', { class: 'hand-zone', 'data-testid': 'hand' });
    this.root.appendChild(this.hand);
    // tap-path side panel (hint + Play / Cancel)
    this.hint = h('div', { class: 'hint', 'data-testid': 'card-hint' });
    this.playBtn = h('button', { class: 'btn primary', type: 'button', 'data-testid': 'btn-play-card' }, '▶');
    onTap(this.playBtn, () => { if (this.selected) this.#tryPlay(this.selected, { kind: 'zone' }); });
    this.cancelBtn = h('button', { class: 'btn', type: 'button', 'data-testid': 'btn-cancel-card' }, t('combat.cancel'));
    onTap(this.cancelBtn, () => this.deselect());
    this.preview = h('div', { class: 'preview-zone hidden', 'data-testid': 'card-preview' }, h('div', { class: 'preview-side' }, this.hint, this.playBtn, this.cancelBtn));
    this.root.appendChild(this.preview);
    // overlays
    this.enemyLayer = h('div', { class: 'layer', style: { pointerEvents: 'none' } });
    this.root.prepend(this.enemyLayer);
    this.arrowSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.arrowSvg.setAttribute('class', 'arrow-layer hidden');
    this.arrowSvg.setAttribute('data-testid', 'target-arrow');
    this.arrowSvg.innerHTML = '<path class="arrow-glow"/><path class="arrow-path"/><polygon class="arrow-head"/><g class="arrow-x"><circle r="13"/><path d="M-6,-6 L6,6 M6,-6 L-6,6"/></g>';
    this.dmgPreview = h('div', { class: 'dmg-preview hidden', 'data-testid': 'damage-preview' });
    this.fx = h('div', { class: 'fx-layer' });
    this.vignette = h('div', { class: 'hurt-vignette' });
    this.root.append(this.vignette, this.fx, this.arrowSvg, this.dmgPreview);
    layer.appendChild(this.root);
    this.root.addEventListener('pointerdown', (e) => { if (e.target === this.root || e.target === this.enemyLayer) this.deselect(); });
    this.gesture = new CardGesture({
      threshold: 14,
      hitTest: (x, y) => this.hitTest(x, y, this.gesture.uid),
      validate: (uid, tg) => this.#validateTarget(uid, tg),
      onCommit: (uid, tg) => this.#tryPlay(uid, tg),
      onChange: () => this.#renderGesture(),
      onTap: (uid) => this.#onCardTap(uid),
    });
    this.moveHandler = (e) => this.gesture.move(e.pointerId, e.clientX - this.#ox(), e.clientY - this.#oy());
    this.upHandler = (e) => this.gesture.up(e.pointerId, e.clientX - this.#ox(), e.clientY - this.#oy());
    this.cancelHandler = (e) => { if (e.pointerId === this.gesture.pointerId) this.cancelGesture('pointercancel'); };
    window.addEventListener('pointermove', this.moveHandler);
    window.addEventListener('pointerup', this.upHandler);
    window.addEventListener('pointercancel', this.cancelHandler);
    window.addEventListener('blur', () => this.cancelGesture('blur'));
    // resize / orientation change / app backgrounded: an in-flight drag is cancelled, never committed
    window.addEventListener('resize', () => this.cancelGesture('resize'));
    window.addEventListener('orientationchange', () => this.cancelGesture('orientation'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.cancelGesture('hidden'); });
  }

  /** QA/a11y helper: the centre (viewport px) of an enemy's hit box. */
  bodyPoint(uid) {
    const el = this.enemyEls.get(uid);
    if (!el?.box) return null;
    const rr = this.root.getBoundingClientRect();
    return { x: rr.left + (el.box.left + el.box.right) / 2, y: rr.top + (el.box.top + el.box.bottom) / 2 };
  }
  hitBox(uid) { const b = this.enemyEls.get(uid)?.box; return b ? { ...b } : null; }

  #ox() { return this.root.getBoundingClientRect().left; }
  #oy() { return this.root.getBoundingClientRect().top; }

  relabel() {
    this.endBtn.textContent = t('combat.end_turn');
    this.cancelBtn.textContent = t('combat.cancel');
    this.playBtn.textContent = '▶ ' + t('combat.play');
    this.playZone.firstChild.textContent = t('target.play_zone');
    for (const p of ['draw', 'discard', 'exhaust']) { this.pileBtns[p].querySelector('span').textContent = t(`combat.${p}`); this.pileBtns[p].setAttribute('aria-label', t(`combat.${p}`)); }
    this.root.querySelector('.c-player .name').textContent = t(`char.${this.d?.player?.character || 'tailor'}.name`);
    this.energyEl.title = t('combat.energy');
    this.blockEl.title = t('combat.block');
  }

  show(enter = true) { this.relabel(); this.root.classList.remove('hidden'); this.root.classList.toggle('enter', enter); }
  hide() {
    this.cancelGesture('hide');
    this.root.classList.add('hidden');
    this.deselect(false);
    this.hand.replaceChildren(); this.cardEls.clear();
    for (const el of this.enemyEls.values()) { el.ui.remove(); el.hit.remove(); }
    this.enemyEls.clear();
    this.helperEl?.remove(); this.helperEl = null;
  }
  get visible() { return !this.root.classList.contains('hidden'); }

  // ------------------------------------------------------------------ display model
  setDisplay(d) { this.d = d; this.renderPlayer(); this.renderPiles(); this.renderEnemies(); this.renderHand(); this.renderBelt(); }

  renderPlayer() {
    const p = this.d.player;
    this.hp.fill.style.width = `${Math.max(0, Math.round((p.hp / p.maxHp) * 100))}%`;
    this.hp.text.textContent = `${p.hp} / ${p.maxHp}`;
    this.blockEl.textContent = String(p.block);
    this.blockEl.classList.toggle('zero', !p.block);
    const res = p.res || 'thread';
    const val = res === 'thread' ? p.thread : p.resValue;
    const max = res === 'thread' ? p.threadMax : p.resMax;
    this.threadEl.className = `c-thread res-${res}`;
    this.threadEl.replaceChildren(h('span', { class: 'lbl' }, `${t(`res.${res}`)} ${val}/${max}`), ...Array.from({ length: max }, (_, i) => h('i', { class: i < val ? 'on' : '' })));
    this.threadEl.setAttribute('data-value', String(val));
    this.threadEl.setAttribute('data-res', res);
    this.threadEl.title = t(`res.${res}.desc`);
    this.root.querySelector('.c-player .name').textContent = t(`char.${p.character || 'tailor'}.name`);
    this.#renderArtisan(p);
    this.pChips.replaceChildren(...chips(p.statuses));
    const nt = p.nextTurn || { draw: 0, energy: 0 };
    const parts = [];
    if (nt.draw) parts.push(`${nt.draw > 0 ? '+' : ''}${nt.draw}🂠`);
    if (nt.energy) parts.push(`${nt.energy > 0 ? '+' : ''}${nt.energy}⚡`);
    this.modEl.classList.toggle('hidden', !parts.length);
    this.modEl.textContent = parts.length ? t('combat.next_turn', { txt: parts.join(' ') }) : '';
    this.energyEl.textContent = `${p.energy}/${p.maxEnergy}`;
    this.energyEl.classList.toggle('empty', p.energy <= 0);
    this.turnEl.textContent = t('combat.turn_n', { n: this.d.turn });
    const playerTurn = this.d.phase === 'player';
    this.endBtn.disabled = !playerTurn;
    this.endBtn.classList.toggle('ready', playerTurn && !this.d.hand.some((c) => this.#playable(c.uid)));
    this.renderBelt();
  }

  #renderArtisan(p) {
    const kids = [];
    if (p.mechanism) {
      const jam = p.mechanism.state === 'jammed';
      kids.push(h('span', { class: `mech ${jam ? 'jammed' : 'running'}`, 'data-testid': 'player-mechanism', 'data-state': p.mechanism.state, title: t('hud.mech') }, jam ? '⛔ ' : '⚙ ', t(jam ? 'hud.mech.jammed' : 'hud.mech.running')));
    }
    if (p.character === 'clockmaker' || (p.program || []).length) {
      const q = p.program || [];
      const tgtName = (e) => { const en = e.target?.enemy && this.d.enemies.find((x) => x.uid === e.target.enemy); return en ? ` → ${t(getEnemyDef(en.defId).locName)}` : ''; };
      kids.push(h('span', { class: 'prog-q', 'data-testid': 'program-queue', 'data-count': String(q.length) },
        h('span', { class: 'lbl' }, `⏱ ${t('hud.program')}`),
        ...(q.length ? q.slice(0, 4).map((e) => h('span', { class: `prog ${e.delay <= 1 ? 'due' : ''}`, 'data-testid': `program-${e.id}`, 'data-delay': String(e.delay), title: t('hud.program.aria', { card: e.defId ? t(`card.${e.defId}.name`) : '?', n: e.delay, when: t(`hud.program.when.${e.trigger}`) }) + tgtName(e) }, h('b', {}, String(e.delay)), (e.defId ? t(`card.${e.defId}.name`) : '?').slice(0, 10)))
          : [h('span', { class: 'prog empty' }, '—')]),
        q.length > 4 ? h('span', { class: 'prog more' }, `+${q.length - 4}`) : null));
    }
    this.charEl.replaceChildren(...kids);
    this.charEl.classList.toggle('hidden', !kids.length);
  }

  renderPiles() { for (const p of ['draw', 'discard', 'exhaust']) this.pileBtns[p].querySelector('b').textContent = String(this.d.piles[p]); }

  renderEnemies() {
    for (const e of this.d.enemies) {
      let el = this.enemyEls.get(e.uid);
      const def = getEnemyDef(e.defId);
      if (!el) {
        const hp = { fill: h('i'), text: h('b') };
        const intent = h('span', { class: 'intent', 'data-testid': `intent-${e.uid}` });
        const blk = h('span', { class: 'c-block zero' }, '0');
        const ch = h('div', { class: 'chips' });
        const mechRow = h('div', { class: 'mech-row', 'data-testid': `mechs-${e.uid}` });
        const role = e.role || def.role || 'normal';
        const tag = role === 'normal' ? null : h('span', { class: `role-tag ${role}`, 'data-testid': `role-${e.uid}` }, t(role === 'support' ? 'combat.support' : `combat.${role}`));
        const res = h('div', { class: 'res-row', 'data-testid': `resources-${e.uid}` });
        const phase = h('span', { class: 'phase-tag hidden', 'data-testid': `phase-${e.uid}` });
        const queue = h('div', { class: 'queue-row hidden', 'data-testid': `queue-${e.uid}` });
        const ui = h('div', { class: `enemy-ui role-${role}`, 'data-testid': `enemy-${e.uid}` }, intent, h('div', { class: 'ename' }, tag, t(def.locName), phase), h('div', { class: 'bar-row' }, h('div', { class: 'hpbar' }, hp.fill, hp.text), blk), res, queue, mechRow, ch);
        const hit = h('div', { class: 'enemy-hit', 'data-testid': `target-${e.uid}`, 'data-uid': e.uid, role: 'button', 'aria-label': t(def.locName) });
        bindPress(hit, { onTap: () => this.#tapEnemy(e.uid) });
        this.enemyLayer.append(hit, ui);
        el = { ui, hit, hp, intent, blk, ch, mechRow, res, phase, queue };
        this.enemyEls.set(e.uid, el);
      }
      el.hp.fill.style.width = `${Math.max(0, Math.round((e.hp / e.maxHp) * 100))}%`;
      el.hp.text.textContent = `${e.hp}/${e.maxHp}`;
      el.blk.textContent = String(e.block);
      el.blk.classList.toggle('zero', !e.block);
      el.ch.replaceChildren(...chips(e.statuses));
      el.res.replaceChildren(...Object.entries(e.resources || {}).map(([id, r]) => h('div', { class: 'res', 'data-res': id, 'data-value': String(r.value), 'data-max': String(r.max) },
        h('span', { class: 'lbl' }, `${t(`combat.${id}`)} ${r.value}/${r.max}`),
        h('span', { class: 'segs' }, ...Array.from({ length: r.max }, (_, i) => h('i', { class: i < r.value ? 'on' : '' }))))));
      el.phase.classList.toggle('hidden', !(e.phases > 1));
      el.phase.textContent = e.phases > 1 ? t('combat.phase_n', { n: e.phase }) : '';
      el.phase.dataset.phase = String(e.phase || 1);
      el.ui.classList.toggle('phase2', (e.phase || 1) >= 2);
      el.ui.classList.toggle('absorbing', !!e.interceptor);
      this.#renderMechs(el.mechRow, e);
      this.#renderQueue(el.queue, e);
      el.ui.classList.toggle('dead', !e.alive);
      el.hit.style.display = e.alive ? '' : 'none';
      this.#renderIntent(el.intent, e);
    }
    this.#renderHelper();
    this.#refreshTargets();
  }

  /** Mechanism icons (family shape + state mark + text title) and the Smart Salvage counter. */
  #renderMechs(row, e) {
    const kids = (e.mechs || []).map((m) => h('span', { class: `mech-ic st-${m.state}`, 'data-testid': `mech-${m.mid}`, 'data-state': m.state, 'data-family': m.family, title: `${t(`mech.${m.mechId}.name`)} · ${t(`mechstate.${m.state}`)}${m.turns ? ` (${m.turns})` : ''}`, html: MECH_ICONS[m.family] || MECH_ICONS.core },
      MECH_STATE_MARK[m.state] ? h('i', { class: 'st' }, m.state === 'disrupted' && m.turns ? String(m.turns) : MECH_STATE_MARK[m.state]) : null));
    if (e.salvageCap) kids.push(h('span', { class: `salv ${e.salvage >= e.salvageCap ? 'full' : ''}`, 'data-testid': `salvage-${e.uid}`, 'data-value': String(e.salvage), title: t('salvage.points', { n: e.salvage, cap: e.salvageCap }) }, `⚒${e.salvage}/${e.salvageCap}`));
    row.replaceChildren(...kids);
    row.classList.toggle('hidden', !kids.length);
  }

  /** Phase 07 Production Queue: compact, readable job slots (move, countdown, held / cancelled marks). */
  #renderQueue(row, e) {
    const q = e.alive ? (e.queue || []) : [];
    row.classList.toggle('hidden', !q.length);
    row.dataset.size = String(q.length);
    if (!q.length) { row.replaceChildren(); return; }
    row.replaceChildren(h('span', { class: 'q-lbl' }, t('queue.title')), ...q.map((j) => h('span', {
      class: `q-job ${j.held ? 'held' : ''} ${j.disabled ? 'off' : ''} ${j.left <= 1 ? 'soon' : ''}`, 'data-testid': `qjob-${j.move}`, 'data-left': String(j.left),
      title: `${t(`move.${j.move}`)} · ${t('queue.in_turns', { n: j.left })}${j.held ? ` · ${t('queue.held_tag')}` : ''}`,
    }, h('b', {}, j.held ? '⏸' : String(j.left)), ` ${t(`move.${j.move}`)}${j.damage ? ` ${j.damage}${j.hits > 1 ? `×${j.hits}` : ''}` : ''}`)));
  }

  /** Phase 07 attack anticipation: the attacker's intent badge pops just before the hit lands. */
  intentPulse(uid) {
    const el = this.enemyEls.get(uid)?.intent;
    if (!el) return;
    el.classList.remove('incoming'); void el.offsetWidth; el.classList.add('incoming');
    setTimeout(() => el.classList.remove('incoming'), 420);
  }

  #renderIntent(node, e) {
    const it = e.intent;
    if (!e.alive || !it) { node.style.visibility = 'hidden'; return; }
    node.style.visibility = '';
    const main = it.kinds.includes('attack_multi') ? 'attack_multi' : it.kinds.includes('attack') ? 'attack' : it.kinds[0] || 'buff';
    node.className = `intent ${main.startsWith('attack') ? 'attack' : main}`;
    const parts = [];
    if (it.damage) parts.push(it.hits > 1 ? `${it.damage}×${it.hits}` : String(it.damage));
    if (it.block && !it.damage) parts.push(String(it.block));
    node.innerHTML = INTENT_ICONS[main] || '';
    node.appendChild(document.createTextNode(parts.join(' ')));
    for (const k of it.kinds.filter((x) => x !== main)) node.insertAdjacentHTML('beforeend', INTENT_ICONS[k] || '');
    node.title = it.kinds.map((k) => t(`intent.${k}`)).join(' + ');
    node.dataset.damage = String(it.damage || 0);
    node.dataset.hits = String(it.hits || 0);
    node.dataset.move = it.moveId;
  }

  #renderHelper() {
    const hl = (this.d.helpers || []).find((x) => x.alive);
    if (!hl) { this.helperEl?.remove(); this.helperEl = null; return; }
    if (!this.helperEl) {
      const hp = { fill: h('i'), text: h('b') };
      this.helperEl = h('div', { class: 'helper-ui', 'data-testid': 'helper-ui' }, h('div', { class: 'ename', style: { fontSize: '0.7rem', textShadow: '0 1px 2px #000' } }, t('helper.stitch_doll.name')), h('div', { class: 'hpbar' }, hp.fill, hp.text));
      this.helperEl._hp = hp;
      this.enemyLayer.appendChild(this.helperEl);
    }
    this.helperEl._hp.fill.style.width = `${Math.round((hl.hp / hl.maxHp) * 100)}%`;
    this.helperEl._hp.text.textContent = `${hl.hp}/${hl.maxHp}`;
    this.helperEl.dataset.uid = hl.uid;
  }

  /** Left column stacks under the player plate (the artisan row can make the plate taller). */
  #stackLeft() {
    const pl = this.root.querySelector('.c-player');
    if (!pl || !this.pilesEl) return;
    const top = pl.offsetTop + pl.offsetHeight + 6;
    if (this._stackTop === top) return;
    this._stackTop = top;
    this.pilesEl.style.top = `${top}px`;
    if (this.belt) this.belt.style.top = `${top + (this.pilesEl.offsetHeight || 48) + 8}px`;
  }

  /** Per-frame: anchor plates and whole-silhouette hit boxes to the projected billboards. */
  tick() {
    if (!this.visible || !this.d) return;
    this.#stackLeft();
    const stage = this.deps.stage();
    const vh = this.root.clientHeight;
    const handTop = vh - this.hand.offsetHeight;
    const blockers = [this.root.querySelector('.c-player'), this.root.querySelector('.c-piles'), this.root.querySelector('.c-top-right')].map((el) => el.getBoundingClientRect());
    const rr = this.root.getBoundingClientRect();
    const bossX = (pw) => Math.min(this.root.clientWidth * 0.72, this.root.clientWidth - pw / 2 - (this.root.querySelector('.c-top-right')?.offsetWidth || 90) - 14);
    const bossE = this.d.enemies.find((x) => x.role === 'boss' && this.enemyEls.get(x.uid));
    if (bossE) {
      const bu = this.enemyEls.get(bossE.uid).ui;
      const bph = bu.offsetHeight || 60, bpw = bu.offsetWidth || 110, bx = bossX(bpw);
      blockers.push({ left: rr.left + bx - bpw / 2, right: rr.left + bx + bpw / 2, top: rr.top + 2, bottom: rr.top + bph + 2 });
    }
    const boxes = [];
    for (const e of this.d.enemies) {
      const el = this.enemyEls.get(e.uid);
      const box = stage.screenBox(e.uid);
      if (!el || !box) continue;
      const ph = el.ui.offsetHeight || 60, pw = el.ui.offsetWidth || 110;
      let top = Math.max(ph + 4, box.top - 2);
      for (const b of (e.role === 'boss' ? blockers.slice(0, 3) : blockers)) {
        const l = b.left - rr.left, r = b.right - rr.left, bt = b.bottom - rr.top, tp = b.top - rr.top;
        if (box.x + pw / 2 > l - 4 && box.x - pw / 2 < r + 4 && top > tp && top - ph < bt + 4) top = bt + ph + 6;
      }
      if (e.role === 'boss') { top = ph + 2; el.ui.style.left = `${bossX(pw)}px`; }
      else el.ui.style.left = `${box.x}px`;
      el.ui.style.top = `${top}px`;
      // whole silhouette, enlarged to MIN_HIT for small enemies (centred on the billboard)
      const w = Math.max(MIN_HIT.w, box.right - box.left);
      const bottom = Math.min(Math.max(box.bottom, box.top + MIN_HIT.h), handTop - 4);
      const hgt = Math.max(MIN_HIT.h, bottom - box.top);
      boxes.push({ uid: e.uid, el, alive: e.alive, cx: box.x, left: box.x - w / 2, right: box.x + w / 2, top: bottom - hgt, bottom });
    }
    // neighbouring boxes never overlap: split the overlap at the midpoint between the centres
    boxes.sort((a, b) => a.cx - b.cx);
    for (let i = 1; i < boxes.length; i++) {
      const a = boxes[i - 1], b = boxes[i];
      if (a.alive && b.alive && a.right > b.left) { const mid = (a.cx + b.cx) / 2; a.right = Math.min(a.right, mid - 1); b.left = Math.max(b.left, mid + 1); }
    }
    for (const b of boxes) {
      b.el.box = { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
      Object.assign(b.el.hit.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.right - b.left}px`, height: `${b.bottom - b.top}px` });
    }
    if (this.helperEl) {
      const box = stage.screenBox(this.helperEl.dataset.uid);
      if (box) { this.helperEl.style.left = `${box.x}px`; this.helperEl.style.top = `${Math.max(60, box.top)}px`; }
    }
    if (this.gesture.state !== GS.IDLE) this.#renderGesture();
  }

  screenOf(id) {
    if (id === 'player') return { x: this.root.clientWidth / 2, y: this.root.clientHeight * 0.55 };
    const el = this.enemyEls.get(id);
    if (el?.box) return { x: (el.box.left + el.box.right) / 2, y: el.box.top + (el.box.bottom - el.box.top) * 0.42 };
    const box = this.deps.stage().screenBox(id);
    if (!box) return { x: this.root.clientWidth / 2, y: this.root.clientHeight * 0.35 };
    return { x: box.x, y: (box.top + box.bottom) / 2 };
  }

  pileCenter(name) {
    const b = this.pileBtns[name].getBoundingClientRect();
    const rr = this.root.getBoundingClientRect();
    return { x: b.left - rr.left + b.width / 2, y: b.top - rr.top + b.height / 2 };
  }

  // ------------------------------------------------------------------ targeting: hit testing
  /**
   * Deterministic: enemy hit boxes (held target kept within SNAP_KEEP px: no jitter at borders) >
   * play zone. Self / no-target / all-enemy cards play anywhere in the play zone.
   */
  hitTest(x, y, uid) {
    const inR = (r, pad = 0) => r && x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
    const inst = this.d?.hand.find((c) => c.uid === uid);
    const tgt = inst ? effectiveDef(inst.defId, inst.upgrade).target : null;
    if (ZONE_TARGETS.has(tgt)) return inR(this.#zoneRect()) ? { kind: 'zone' } : { kind: 'none' };
    const held = this.gesture.target?.kind === 'enemy' ? this.gesture.target.enemy : null;
    if (held) {
      const el = this.enemyEls.get(held);
      if (this.d.enemies.find((q) => q.uid === held)?.alive && inR(el?.box, SNAP_KEEP)) return { kind: 'enemy', enemy: held };
    }
    for (const [eu, el] of this.enemyEls) {
      const e = this.d.enemies.find((q) => q.uid === eu);
      if (e?.alive && inR(el.box)) return { kind: 'enemy', enemy: eu };
    }
    if (inR(this.#zoneRect())) return { kind: 'zone' };
    return { kind: 'none' };
  }

  #zoneRect() {
    const w = this.root.clientWidth, hgt = this.root.clientHeight;
    const handTop = hgt - this.hand.offsetHeight;
    return { left: w * 0.18, right: w * 0.82, top: hgt * 0.12, bottom: handTop - 8 };
  }

  #validateTarget(uid, tg) {
    const inst = this.d?.hand.find((c) => c.uid === uid);
    if (!inst) return { ok: false, reason: 'not_in_hand' };
    const def = effectiveDef(inst.defId, inst.upgrade);
    if (tg.kind === 'zone') {
      if (!ZONE_TARGETS.has(def.target)) return { ok: false, reason: 'needs_target' };
      return this.deps.validate(uid, null);
    }
    if (tg.kind === 'enemy') {
      if (ZONE_TARGETS.has(def.target)) return this.deps.validate(uid, null);
      return this.deps.validate(uid, tg.enemy);
    }
    return { ok: false, reason: 'needs_target' };
  }

  cancelGesture(reason) {
    if (this.gesture.state !== GS.IDLE) {
      this.gesture.cancel(reason);
      this.deps.audio?.('target_cancel');
      this.renderHand();
    }
  }

  // ------------------------------------------------------------------ targeting: rendering
  #renderGesture() {
    const g = this.gesture;
    const dragging = DRAGGING.includes(g.state);
    this.root.dataset.gesture = g.state;
    this.#syncStageTargeting();
    this.arrowSvg.classList.toggle('hidden', !dragging);
    const inst = this.d?.hand.find((c) => c.uid === g.uid);
    const def = inst ? effectiveDef(inst.defId, inst.upgrade) : null;
    this.playZone.classList.toggle('hidden', !(dragging && def && ZONE_TARGETS.has(def.target)));
    this.playZone.classList.toggle('hot', dragging && g.target?.kind === 'zone' && g.state === GS.VALID);
    for (const [eu, el] of this.enemyEls) {
      const e = this.d.enemies.find((q) => q.uid === eu);
      const can = dragging && def && e?.alive && (ENEMY_TARGETS.has(def.target) || def.target === 'all_enemies');
      el.hit.classList.toggle('targetable', !!can);
      el.hit.classList.toggle('hover', dragging && g.target?.enemy === eu);
      el.hit.classList.toggle('valid', dragging && g.state === GS.VALID && ((g.target?.kind === 'enemy' && g.target.enemy === eu) || (def?.target === 'all_enemies' && g.target?.kind === 'zone')));
    }
    if (!dragging || !def) { this.dmgPreview.classList.add('hidden'); return; }
    const cardEl0 = this.cardEls.get(g.uid);
    const rr = this.root.getBoundingClientRect();
    let sx = g.start.x, sy = g.start.y;
    if (cardEl0) { const b = cardEl0.getBoundingClientRect(); sx = b.left - rr.left + b.width / 2; sy = b.top - rr.top + 6; }
    let ex = g.pos.x, ey = g.pos.y;
    // snap: a valid enemy target pins the arrow to the enemy's fixed anchor (not the pointer)
    if (g.state === GS.VALID && g.target?.kind === 'enemy') { const c = this.screenOf(g.target.enemy); ex = c.x; ey = c.y; }
    const dx = ex - sx;
    const c1x = sx + dx * 0.05, c1y = sy - Math.max(60, (sy - ey) * 0.75);
    const c2x = ex - dx * 0.35, c2y = ey - 40;
    const d = `M${sx.toFixed(1)},${sy.toFixed(1)} C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
    this.arrowSvg.querySelector('.arrow-path').setAttribute('d', d);
    this.arrowSvg.querySelector('.arrow-glow').setAttribute('d', d);
    const ang = Math.atan2(ey - c2y, ex - c2x);
    const L = 22, W = 12;
    const pts = [[ex + Math.cos(ang) * 6, ey + Math.sin(ang) * 6], [ex - Math.cos(ang) * L + Math.sin(ang) * W, ey - Math.sin(ang) * L - Math.cos(ang) * W], [ex - Math.cos(ang) * L - Math.sin(ang) * W, ey - Math.sin(ang) * L + Math.cos(ang) * W]];
    this.arrowSvg.querySelector('.arrow-head').setAttribute('points', pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '));
    this.arrowSvg.querySelector('.arrow-x').setAttribute('transform', `translate(${(ex + 20).toFixed(1)},${(ey - 22).toFixed(1)})`);
    this.arrowSvg.dataset.state = g.state === GS.VALID ? 'valid' : g.state === GS.INVALID ? 'invalid' : 'neutral';
    this.arrowSvg.dataset.end = `${Math.round(ex)},${Math.round(ey)}`;
    if (g.state !== this.lastArrowState) {
      if (g.state === GS.VALID) this.deps.audio?.('target_valid');
      else if (g.state === GS.INVALID) this.deps.audio?.('target_invalid');
      this.lastArrowState = g.state;
    }
    this.#renderPreview(g, ex, ey);
  }

  #renderPreview(g, ex, ey) {
    if (g.state === GS.INVALID) {
      this.dmgPreview.className = 'dmg-preview bad';
      this.dmgPreview.dataset.kind = 'invalid';
      this.dmgPreview.textContent = t(`combat.reason.${g.result?.reason || 'invalid_target'}`) || t('target.invalid');
      this.#placeTip(ex, ey);
      return;
    }
    if (g.state !== GS.VALID) { this.dmgPreview.classList.add('hidden'); return; }
    // Fixed anchor per target: the tooltip only moves when the target changes (no jitter).
    if (g.target.kind === 'enemy') { const c = this.screenOf(g.target.enemy); ex = c.x; ey = c.y; }
    const key = `${g.uid}|${g.target.kind}|${g.target.enemy || ''}`;
    if (this.previewKey !== key) {
      this.previewKey = key;
      if (g.target.kind === 'zone' || ZONE_TARGETS.has(effectiveDef(this.d.hand.find((c) => c.uid === g.uid).defId).target)) {
        const pv = this.deps.preview?.(g.uid, null);
        this.previewData = pv?.ok ? { zone: true, pv } : null;
      } else this.previewData = this.deps.smartPreview?.(g.uid, g.target.enemy) || null;
    }
    const sp = this.previewData;
    const lines = !sp ? [] : sp.zone ? zoneLines(sp.pv, this.d) : smartPreviewLines(sp);
    if (!lines.length) { this.dmgPreview.classList.add('hidden'); return; }
    this.dmgPreview.className = 'dmg-preview';
    this.dmgPreview.dataset.kind = sp.zone ? 'self' : 'enemy';
    this.dmgPreview.dataset.outcome = sp.zone ? 'self' : sp.lethal ? 'lethal' : sp.mechanism ? sp.mechanism.to : 'hit';
    this.dmgPreview.innerHTML = lines.join('<br>');
    this.#placeTip(ex, ey);
  }

  #placeTip(x, y) {
    const w = this.dmgPreview.offsetWidth || 150, hgt = this.dmgPreview.offsetHeight || 60;
    const W = this.root.clientWidth;
    let left = x + 30;
    if (left + w > W - 8) left = x - w - 30;
    this.dmgPreview.style.left = `${Math.max(8, Math.round(left))}px`;
    this.dmgPreview.style.top = `${Math.max(8, Math.round(y - hgt - 12))}px`;
    this.dmgPreview.classList.remove('hidden');
  }

  // ------------------------------------------------------------------ Mechanism Belt
  /** items: [{uid, name, short, icon, cost, target, usable, reason}] (null = empty slot) */
  setBelt(items) { this.beltItems = items; this.renderBelt(); }
  renderBelt() {
    const items = this.beltItems || [];
    const energy = this.d?.player?.energy ?? 0;
    const turn = this.d?.phase === 'player';
    this.belt.replaceChildren(...items.map((it, i) => {
      const can = !!(it && it.usable && turn && energy >= it.cost);
      const b = h('button', { class: `btn belt-btn ${it ? '' : 'empty'} ${this.beltPick && it?.uid === this.beltPick ? 'picking' : ''}`, type: 'button', 'data-testid': `belt-${i}`, 'data-uid': it?.uid || null, disabled: can ? null : true, title: it ? `${it.name} · ${t('belt.cost', { n: it.cost })}` : t('belt.empty'), 'aria-label': it ? `${it.name}, ${t('belt.cost', { n: it.cost })}` : t('belt.empty') },
        it?.icon ? h('img', { src: it.icon, alt: '' }) : h('span', {}, '·'), it ? h('i', { class: 'belt-cost' }, String(it.cost)) : null, it ? h('small', {}, it.short) : null);
      if (it) onTap(b, () => this.#tapBelt(it));
      return b;
    }));
  }
  #tapBelt(it) {
    if (this.deps.isBusy?.()) return;
    this.deselect(false);
    this.cancelGesture('belt');
    if (it.target !== 'enemy') { this.deps.onBelt?.(it.uid, null); return; }
    const alive = (this.d?.enemies || []).filter((e) => e.alive && this.deps.validateBelt?.(it.uid, e.uid)?.ok);
    if (alive.length === 1) { this.deps.onBelt?.(it.uid, alive[0].uid); return; }
    if (this.beltPick === it.uid) { this.deselect(); return; }
    this.beltPick = it.uid;
    this.hint.className = 'hint';
    this.hint.textContent = t('belt.pick_enemy');
    this.playBtn.classList.add('hidden');
    this.preview.classList.remove('hidden');
    this.renderBelt();
    this.#refreshTargets();
  }

  // ------------------------------------------------------------------ hand
  renderHand({ deal = [] } = {}) {
    if (!this.d) return;
    const zoneW = this.hand.clientWidth || 400;
    const ids = this.d.hand.map((c) => c.uid);
    for (const [uid, el] of [...this.cardEls]) if (!ids.includes(uid)) { el.remove(); this.cardEls.delete(uid); }
    const cardH = parseFloat(getComputedStyle(this.root).getPropertyValue('--card-h')) || this.hand.clientHeight - 14;
    const cardW = cardH * 0.72;
    const n = ids.length;
    // fan: rotation per card shrinks with hand size; the rotated top corners of the outer cards
    // reach cardH*sin(maxRot) sideways, so that overhang is kept inside the zone (no clipping/overlap)
    const rotStep = n > 7 ? 0 : n > 6 ? 0.9 : 3; // 8+ cards: flat arc, every pixel goes to the visible strips
    const maxRot = (rotStep * Math.max(0, n - 1)) / 2;
    const overhang = Math.ceil(cardH * Math.sin((maxRot * Math.PI) / 180)) + 2;
    const usable = zoneW - 2 * overhang;
    const spacing = n > 1 ? Math.min(cardW + 6, (usable - cardW) / (n - 1)) : 0;
    const total = cardW + spacing * Math.max(0, n - 1);
    const x0 = (zoneW - total) / 2;
    const compact = cardH < 128;
    const drawFrom = this.pileCenter('draw');
    const handRect = this.hand.getBoundingClientRect(), rr = this.root.getBoundingClientRect();
    this.d.hand.forEach((inst, i) => {
      let el = this.cardEls.get(inst.uid);
      const fresh = !el;
      if (!el) {
        el = cardEl(inst, { energyCost: inst.cost, mods: this.d.mods, compact });
        this.#bindCard(el, inst.uid);
        this.cardEls.set(inst.uid, el);
        this.hand.appendChild(el);
      } else {
        const costEl = el.querySelector('.cost');
        if (costEl) { costEl.textContent = String(inst.cost); costEl.classList.toggle('reduced', inst.cost < effectiveDef(inst.defId, inst.upgrade).cost); }
      }
      const mid = (n - 1) / 2;
      const left = x0 + i * spacing;
      el.style.left = `${left}px`;
      el.style.zIndex = String(10 + i);
      el.dataset.rot = String((i - mid) * rotStep);
      const rest = `translateY(${-(mid - Math.abs(i - mid)) * (n > 6 ? 1.2 : 2.5)}px) rotate(${el.dataset.rot}deg)`;
      if (this.selected !== inst.uid && this.gesture.uid !== inst.uid) el.style.transform = rest;
      el.classList.toggle('unplayable-now', !this.#playable(inst.uid));
      if (fresh && deal.includes(inst.uid) && el.animate) {
        // draw animation starts at the Draw pile button
        const dx = drawFrom.x - (handRect.left - rr.left + left + cardW / 2), dy = drawFrom.y - (handRect.top - rr.top + this.hand.clientHeight - cardH / 2);
        const reduced = document.getElementById('app')?.classList.contains('reduced-motion');
        el.animate(reduced ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `translate(${dx}px, ${dy}px) scale(0.3) rotate(-20deg)`, opacity: 0.2 }, { transform: rest, opacity: 1 }], { duration: (reduced ? 150 : 340) / (this.deps.speed?.() || 1), delay: (deal.indexOf(inst.uid) * 70) / (this.deps.speed?.() || 1), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
      }
    });
  }

  /** Fly existing hand cards to a pile (discard: plain; exhaust: dissolving purple glow). */
  animateToPile(uids, pile) {
    const target = this.pileCenter(pile);
    const rr = this.root.getBoundingClientRect();
    const reduced = document.getElementById('app')?.classList.contains('reduced-motion');
    for (const uid of uids) {
      const el = this.cardEls.get(uid);
      if (!el) continue;
      const b = el.getBoundingClientRect();
      const ghost = el.cloneNode(true);
      ghost.classList.add('ghost', pile === 'exhaust' ? 'exhausting' : 'discarding');
      Object.assign(ghost.style, { left: `${b.left - rr.left}px`, top: `${b.top - rr.top}px`, bottom: 'auto', transform: 'none', zIndex: 45, position: 'absolute' });
      this.fx.appendChild(ghost);
      el.remove(); this.cardEls.delete(uid);
      const dx = target.x - (b.left - rr.left + b.width / 2), dy = target.y - (b.top - rr.top + b.height / 2);
      const frames = pile === 'exhaust'
        ? [{ transform: 'none', opacity: 1, filter: 'none' }, { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 30}px) scale(0.9)`, opacity: 0.8, filter: 'brightness(1.6) hue-rotate(220deg)' }, { transform: `translate(${dx}px, ${dy}px) scale(0.1)`, opacity: 0, filter: 'brightness(2) hue-rotate(260deg) blur(2px)' }]
        : [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(0.25) rotate(25deg)`, opacity: 0.3 }];
      const anim = ghost.animate ? ghost.animate(reduced ? [{ opacity: 1 }, { opacity: 0 }] : frames, { duration: (pile === 'exhaust' ? 520 : 360) / (this.deps.speed?.() || 1), easing: 'ease-in', fill: 'forwards' }) : null;
      const done = () => ghost.remove();
      if (anim) anim.onfinish = done; else setTimeout(done, 400);
    }
  }

  pulsePile(name) {
    const b = this.pileBtns[name];
    b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
    setTimeout(() => b.classList.remove('pulse'), 600);
  }

  markRetained(uids) {
    for (const uid of uids) {
      const el = this.cardEls.get(uid);
      if (!el) continue;
      el.classList.add('retained');
      el.setAttribute('data-retained', '1');
      const tag = h('div', { class: 'retain-tag' }, t('combat.retained'));
      el.appendChild(tag);
      setTimeout(() => { tag.remove(); el.classList.remove('retained'); }, 1600);
    }
  }

  #playable(uid) {
    if (!this.d || this.d.phase !== 'player') return false;
    const r = this.deps.validate(uid, null);
    if (r.ok) return true;
    if (r.reason !== 'needs_target') return false;
    // an enemy card is playable only if at least one living enemy gives it a valid effect
    return this.d.enemies.some((e) => e.alive && this.deps.validate(uid, e.uid).ok);
  }

  #bindCard(el, uid) {
    el.addEventListener('pointerdown', (e) => {
      if (this.deps.isBusy() || (e.button !== undefined && e.button > 0)) return;
      const rr = this.root.getBoundingClientRect();
      if (!this.gesture.down(e.pointerId, uid, e.clientX - rr.left, e.clientY - rr.top)) return;
      try { el.setPointerCapture(e.pointerId); } catch { /* */ }
      e.preventDefault();
      this.lastArrowState = null;
      this.previewKey = null;
      if (this.selected && this.selected !== uid) this.deselect(false);
      if (this.beltPick) this.deselect(false);
      el.classList.add('pressed-card');
    });
    el.addEventListener('pointermove', () => {
      if (this.gesture.uid === uid && DRAGGING.includes(this.gesture.state) && !el.classList.contains('lifted')) {
        el.classList.add('lifted');
        this.selected = uid;
        this.preview.classList.add('hidden');
        this.deps.audio?.('target_start');
      }
    });
    const clear = () => { el.classList.remove('pressed-card', 'lifted'); };
    el.addEventListener('pointerup', clear);
    el.addEventListener('pointercancel', clear);
    el.addEventListener('lostpointercapture', clear);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  #onCardTap(uid) {
    if (this.selected === uid) {
      const inst = this.d.hand.find((c) => c.uid === uid);
      const def = effectiveDef(inst.defId, inst.upgrade);
      if (ZONE_TARGETS.has(def.target)) this.#tryPlay(uid, { kind: 'zone' });
      else this.deselect();
    } else this.select(uid);
  }

  select(uid) {
    if (this.deps.isBusy()) return;
    this.deselect(false);
    this.selected = uid;
    const inst = this.d.hand.find((c) => c.uid === uid);
    if (!inst) return;
    const el = this.cardEls.get(uid);
    el?.classList.add('selected');
    if (el) el.style.transform = '';
    const def = effectiveDef(inst.defId, inst.upgrade);
    const name = el ? el.querySelector('.name').textContent : '';
    const v = this.deps.validate(uid, null);
    const anyEnemy = v.reason === 'needs_target' && this.#playable(uid);
    const bad = !v.ok && !anyEnemy;
    const reason = v.reason === 'needs_target' ? 'no_effect' : v.reason;
    this.hint.className = `hint ${bad ? 'bad' : ''}`;
    this.hint.textContent = bad ? t(`combat.reason.${reason}`) : ZONE_TARGETS.has(def.target) ? t('combat.tap_play') : t('combat.tap_target', { card: name });
    this.playBtn.classList.toggle('hidden', bad || !ZONE_TARGETS.has(def.target));
    this.preview.classList.remove('hidden');
    this.deps.audio?.('ui_tap');
    this.#refreshTargets();
  }

  deselect(refresh = true) {
    if (this.selected) this.cardEls.get(this.selected)?.classList.remove('selected');
    this.selected = null;
    const hadBelt = !!this.beltPick;
    this.beltPick = null;
    this.preview.classList.add('hidden');
    if (hadBelt) this.renderBelt();
    if (refresh && this.d) { this.#refreshTargets(); this.renderHand(); }
  }

  /**
   * 3D targeting rims from the current gesture / tap selection. Only VALID targets are highlighted
   * (validated through the same validator as play). hover / selected (snapped & valid) / invalid
   * are distinct states.
   */
  #syncStageTargeting() {
    const stage = this.deps.stage?.();
    if (!stage?.setTargeting || !this.d) return;
    const g = this.gesture;
    const dragging = DRAGGING.includes(g.state);
    const spec = { bodies: {} };
    if (this.beltPick) {
      for (const e of this.d.enemies) if (e.alive && this.deps.validateBelt?.(this.beltPick, e.uid)?.ok) spec.bodies[e.uid] = 'eligible';
    } else {
      const uid = dragging ? g.uid : this.selected;
      const inst = uid ? this.d.hand.find((c) => c.uid === uid) : null;
      if (inst) {
        const def = effectiveDef(inst.defId, inst.upgrade);
        const tg = dragging ? g.target : null;
        if (this.eligibleFor !== uid) { this.eligibleFor = uid; this.eligibleCache = new Map(); }
        const ok = (enemy) => { if (!this.eligibleCache.has(enemy)) this.eligibleCache.set(enemy, !!this.deps.validate?.(uid, enemy)?.ok); return this.eligibleCache.get(enemy); };
        for (const e of this.d.enemies) {
          if (!e.alive) continue;
          if (def.target === 'all_enemies') spec.bodies[e.uid] = g.state === GS.VALID && tg?.kind === 'zone' ? 'selected' : 'eligible';
          else if (ENEMY_TARGETS.has(def.target)) {
            if (tg?.kind === 'enemy' && tg.enemy === e.uid) spec.bodies[e.uid] = g.state === GS.VALID ? 'selected' : g.state === GS.INVALID ? 'invalid' : 'hover';
            else if (ok(e.uid)) spec.bodies[e.uid] = 'eligible';
          }
        }
      }
    }
    const key = JSON.stringify(spec);
    if (key === this.stageTargetKey) return;
    this.stageTargetKey = key;
    this.targetSpec = spec;
    stage.setTargeting(spec);
  }

  #refreshTargets() {
    this.#syncStageTargeting();
    let def = null;
    if (this.selected && this.d) {
      const inst = this.d.hand.find((c) => c.uid === this.selected);
      if (inst) def = effectiveDef(inst.defId, inst.upgrade);
    }
    for (const [uid, el] of this.enemyEls) {
      const e = this.d?.enemies.find((x) => x.uid === uid);
      const can = e?.alive && ((def && (ENEMY_TARGETS.has(def.target) || def.target === 'all_enemies')) || (this.beltPick && this.deps.validateBelt?.(this.beltPick, uid)?.ok));
      el.hit.classList.toggle('targetable', !!can);
    }
  }

  #tapEnemy(uid) {
    if (this.beltPick) {
      const it = this.beltPick;
      if (!this.deps.validateBelt?.(it, uid)?.ok) { this.deps.audio?.('error_buzz'); return; }
      this.deselect();
      this.deps.onBelt?.(it, uid);
      return;
    }
    if (!this.selected) { this.deps.onEnemyInfo?.(uid); return; } // details on demand
    const inst = this.d.hand.find((c) => c.uid === this.selected);
    const def = effectiveDef(inst.defId, inst.upgrade);
    if (ZONE_TARGETS.has(def.target)) { this.#tryPlay(this.selected, { kind: 'zone' }); return; }
    this.#tryPlay(this.selected, { kind: 'enemy', enemy: uid });
  }

  #tryPlay(uid, tg) {
    if (this.deps.isBusy()) return;
    const v = this.#validateTarget(uid, tg);
    if (!v.ok) {
      this.hint.className = 'hint bad';
      this.hint.textContent = t(`combat.reason.${v.reason}`);
      this.preview.classList.remove('hidden');
      this.deps.audio?.('error_buzz');
      this.renderHand();
      return;
    }
    const inst = this.d.hand.find((c) => c.uid === uid);
    const def = effectiveDef(inst.defId, inst.upgrade);
    const enemy = tg.kind === 'enemy' && ENEMY_TARGETS.has(def.target) ? tg.enemy : null;
    const el = this.cardEls.get(uid);
    this.selected = null;
    this.preview.classList.add('hidden');
    if (el) {
      const to = enemy ? this.screenOf(enemy) : { x: this.root.clientWidth / 2, y: this.root.clientHeight * 0.4 };
      const r = el.getBoundingClientRect(), rr = this.root.getBoundingClientRect();
      el.classList.add('flying');
      el.style.transform = `translate(${to.x - (r.left - rr.left + r.width / 2)}px, ${to.y - (r.top - rr.top + r.height / 2)}px) scale(0.4) rotate(8deg)`;
    }
    if (enemy) this.deps.stage?.()?.commitFlash?.(enemy);
    this.deps.onPlay(uid, enemy);
    this.#syncStageTargeting();
  }

  // ------------------------------------------------------------------ feedback
  float(x, y, text, cls = '') {
    const el = h('div', { class: `dmg-num ${cls}`, style: { left: `${x}px`, top: `${y}px` } }, text);
    this.fx.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
  slash(id, kind = 'cut') {
    const p = this.screenOf(id);
    const col = kind === 'impact' ? '#ffd8a0' : kind === 'mechanical' ? '#b8e0ff' : '#fff4d8';
    const el = h('div', { class: `slash-fx ${kind}`, style: { left: `${p.x}px`, top: `${p.y}px` }, html: `<svg viewBox="0 0 160 160"><path d="M20 130 Q80 70 145 20" stroke="${col}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M30 140 Q85 85 150 35" stroke="#ff9a5a" stroke-width="3" stroke-linecap="round" fill="none"/></svg>` });
    this.fx.appendChild(el);
    setTimeout(() => el.remove(), 600);
  }
  /**
   * Damage-type hit FX (distinct shapes, not recolours): cut = crossing slash streaks; impact =
   * shock ring + dust puffs; mechanical = gear-tooth sparks + bolt ticks; neutral = star burst;
   * absorb = shield arc.
   */
  typeFx(id, type = 'neutral', { multi = false } = {}) {
    const p = this.screenOf(id);
    const kind = ['cut', 'impact', 'mechanical', 'absorb'].includes(type) ? type : 'neutral';
    const SVG = {
      cut: '<path class="s1" d="M24 132 Q80 74 140 22"/><path class="s2" d="M44 140 Q96 90 150 46"/><path class="s3" d="M18 112 Q70 66 120 18"/>',
      impact: '<circle class="ring" cx="80" cy="80" r="26"/><circle class="ring r2" cx="80" cy="80" r="16"/><g class="dust"><circle cx="40" cy="96" r="9"/><circle cx="122" cy="92" r="8"/><circle cx="64" cy="124" r="7"/><circle cx="104" cy="122" r="7"/></g>',
      mechanical: '<g class="gear"><path d="M80 52 l6 10 h12 l-4 11 9 8 -11 5 v12 l-11-4 -8 9 -5-11 h-12 l4-11 -9-8 11-5 v-12 l11 4z"/></g><g class="sparks"><rect x="30" y="40" width="8" height="8"/><rect x="124" y="46" width="7" height="7"/><rect x="38" y="118" width="7" height="7"/><rect x="118" y="114" width="8" height="8"/></g>',
      neutral: '<path class="star" d="M80 40 L90 70 L120 80 L90 90 L80 120 L70 90 L40 80 L70 70 Z"/>',
      absorb: '<path class="shield" d="M40 64 Q80 30 120 64"/><path class="shield s2" d="M48 76 Q80 48 112 76"/>',
    };
    const el = h('div', { class: `type-fx fx-${kind}${multi ? ' multi' : ''}`, 'data-fx': kind, style: { left: `${p.x}px`, top: `${p.y}px` }, html: `<svg viewBox="0 0 160 160">${SVG[kind]}</svg>` });
    this.fx.appendChild(el);
    setTimeout(() => el.remove(), 700);
  }
  /** Mechanism disrupted / disabled burst on the enemy (kind: disrupted | disabled | restored). */
  mechBurst(uid, kind) {
    const p = this.screenOf(uid);
    const el = h('div', { class: `mech-burst ${kind}`, 'data-fx': `mech-${kind}`, style: { left: `${p.x}px`, top: `${p.y - 20}px` } });
    this.fx.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }
  banner(text, cls = '') {
    const el = h('div', { class: `banner ${cls}`, 'data-testid': 'combat-banner' }, text);
    this.root.appendChild(el);
    setTimeout(() => el.remove(), cls === 'victory' ? 1700 : 1000);
  }
  hurt() { this.vignette.classList.remove('on'); void this.vignette.offsetWidth; this.vignette.classList.add('on'); }
  moveLabel(uid, text) {
    const p = this.screenOf(uid);
    const el = h('div', { class: 'move-label', style: { left: `${p.x}px`, top: `${p.y - 30}px` } }, text);
    this.fx.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
  probe() {
    return {
      gesture: this.gesture.state, gestureUid: this.gesture.uid, lastCancel: this.gesture.lastCancel || null, target: this.gesture.target ? { ...this.gesture.target } : null, pos: this.gesture.pos ? { ...this.gesture.pos } : null,
      arrow: this.arrowSvg.classList.contains('hidden') ? null : { state: this.arrowSvg.dataset.state, end: this.arrowSvg.dataset.end },
      boxes: Object.fromEntries([...this.enemyEls].filter(([, el]) => el.box).map(([u, el]) => [u, { ...el.box }])),
      hand: this.d ? this.d.hand.map((c) => c.uid) : [],
      beltPick: this.beltPick,
      targeting: this.targetSpec || null,
      preview: this.dmgPreview.classList.contains('hidden') ? null : { kind: this.dmgPreview.dataset.kind || null, outcome: this.dmgPreview.dataset.outcome || null, text: this.dmgPreview.textContent, left: this.dmgPreview.style.left, top: this.dmgPreview.style.top },
    };
  }
}

/** Self / untargeted / all-enemy cards: player-side lines + every enemy it changes (same clone preview). */
function zoneLines(pv, d) {
  const L = [];
  for (const ev of pv.enemies || []) {
    const e = d.enemies.find((x) => x.uid === ev.uid);
    if (!e) continue;
    const bits = [];
    if (ev.hpLoss) bits.push(t('preview.hp_loss', { n: ev.hpLoss }));
    if (ev.blockLoss) bits.push(t('preview.block_absorb', { n: ev.blockLoss }));
    if (ev.lethal) bits.push(`<span class="hot">${t('preview.lethal')}</span>`);
    for (const m of ev.mechs || []) bits.push(t('preview.mech_to', { mech: t(`mech.${m.mechId}.name`), state: t(`mechstate.${m.to}`) }));
    if (ev.salvage) bits.push(t('preview.salvage', { n: ev.salvage, total: ev.salvageAfter, cap: e.salvageCap || ev.salvageAfter }));
    if (bits.length) L.push(`<small><b>${t(getEnemyDef(e.defId).locName)}</b> ${bits.join(' · ')}</small>`);
  }
  L.push(...playerFxLines(pv.player));
  if (pv.victory) L.push(`<span class="hot">${t('sp.victory')}</span>`);
  return L;
}

function chips(statuses) {
  return Object.entries(statuses || {}).filter(([, n]) => n > 0).map(([id, n]) => {
    const def = getStatusDef(id);
    const el = h('span', { class: `chip ${def.kind}`, title: `${t(def.locName)}: ${t(def.locDesc)}`, 'data-status': id, html: STATUS_ICON[id] || '' });
    el.appendChild(document.createTextNode(String(n)));
    return el;
  });
}

export { ICONS };
