// Combat HUD (mobile-first landscape). Renders a DISPLAY model that the CombatPresenter advances
// event by event; card taps/drags only ever call onPlay/onEndTurn (domain commands).
import { h, ICONS, iconBtn, bindPress, onTap } from './dom.js';
import { t } from '../localization/i18n.js';
import { cardEl } from './cardView.js';
import { getEnemyDef } from '../enemies/enemyRegistry.js';
import { effectiveDef } from '../cards/cardRegistry.js';
import { getStatusDef } from '../combat/statusRules.js';

const SVG = (b) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
export const INTENT_ICONS = {
  attack: SVG('<path d="M5 19L17 7M14 5l5 0 0 5M7 14l3 3"/>'),
  attack_multi: SVG('<path d="M3 17L13 7M10 5h4v4M9 21L19 11M16 9h4v4"/>'),
  block: SVG('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>'),
  buff: SVG('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  debuff: SVG('<path d="M4 12c3-6 6 6 9 0s6 6 7 0"/>'),
  status_card: SVG('<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 10c2-2 4 2 6 0M9 14c2-2 4 2 6 0"/>'),
};
const STATUS_ICON = { frayed: INTENT_ICONS.debuff, slack: SVG('<path d="M4 8c4 8 12 8 16 0"/>'), taut: SVG('<path d="M3 12h18M6 8v8M18 8v8"/>'), splinters: SVG('<path d="M4 20l6-6M10 20l4-8M16 20l2-10"/>') };

export class CombatHud {
  constructor(layer, deps) {
    this.layer = layer;
    this.deps = deps;
    this.d = null;
    this.selected = null;
    this.enemyEls = new Map();
    this.cardEls = new Map();
    this.helperEl = null;
    this.root = h('div', { class: 'combat-hud hidden', 'data-testid': 'combat-hud' });
    // player
    this.hp = { fill: h('i'), text: h('b') };
    this.blockEl = h('span', { class: 'c-block zero', 'data-testid': 'player-block', title: t('combat.block') }, '0');
    this.threadEl = h('span', { class: 'c-thread', 'data-testid': 'player-thread' });
    this.pChips = h('div', { class: 'chips', 'data-testid': 'player-statuses' });
    this.root.appendChild(h('div', { class: 'plate c-player', 'data-testid': 'combat-player' },
      h('div', { class: 'c-row' }, h('span', { class: 'name', style: { fontFamily: 'var(--font)', color: 'var(--brass)' } }, t('char.tailor.name'))),
      h('div', { class: 'c-row' }, h('div', { class: 'hpbar', 'data-testid': 'player-hp' }, this.hp.fill, this.hp.text), this.blockEl),
      h('div', { class: 'c-row' }, this.threadEl, this.pChips),
    ));
    // piles
    this.pileBtns = {};
    const piles = h('div', { class: 'c-piles' });
    for (const p of ['draw', 'discard', 'exhaust']) {
      const b = h('button', { class: 'btn pile-btn', type: 'button', 'data-testid': `pile-${p}`, 'aria-label': t(`combat.${p}`) }, h('b', {}, '0'), h('span', {}, t(`combat.${p}`)));
      onTap(b, () => deps.onPile(p));
      this.pileBtns[p] = b;
      piles.appendChild(b);
    }
    this.root.appendChild(piles);
    // top right: turn + pause
    this.turnEl = h('span', { class: 'turn-counter', 'data-testid': 'turn-counter' });
    const pause = iconBtn('pause', 'icon-btn', 'pause', { 'data-testid': 'combat-pause' });
    onTap(pause, () => deps.onPause());
    this.root.appendChild(h('div', { class: 'c-top-right' }, this.turnEl, pause));
    // energy + end turn
    this.energyEl = h('div', { class: 'energy-orb', 'data-testid': 'energy', title: t('combat.energy') }, '3/3');
    this.endBtn = h('button', { class: 'btn end-turn', type: 'button', 'data-testid': 'btn-end-turn' }, t('combat.end_turn'));
    bindPress(this.endBtn, { onTap: () => { this.deselect(); deps.onEndTurn(); } });
    this.root.appendChild(h('div', { class: 'c-right' }, this.energyEl, this.endBtn));
    // hand
    this.hand = h('div', { class: 'hand-zone', 'data-testid': 'hand' });
    this.root.appendChild(this.hand);
    // preview
    this.previewSlot = h('div');
    this.hint = h('div', { class: 'hint', 'data-testid': 'card-hint' });
    this.playBtn = h('button', { class: 'btn primary', type: 'button', 'data-testid': 'btn-play-card' }, '▶ ' + t('combat.play'));
    onTap(this.playBtn, () => { if (this.selected) this.#tryPlay(this.selected, null); });
    this.cancelBtn = h('button', { class: 'btn', type: 'button', 'data-testid': 'btn-cancel-card' }, t('combat.cancel'));
    onTap(this.cancelBtn, () => this.deselect());
    this.preview = h('div', { class: 'preview-zone hidden', 'data-testid': 'card-preview' }, h('div', { class: 'preview-side' }, this.hint, this.playBtn, this.cancelBtn));
    this.root.appendChild(this.preview);
    // overlays
    this.enemyLayer = h('div', { class: 'layer', style: { pointerEvents: 'none' } });
    this.root.prepend(this.enemyLayer);
    this.fx = h('div', { class: 'fx-layer' });
    this.vignette = h('div', { class: 'hurt-vignette' });
    this.root.append(this.vignette, this.fx);
    layer.appendChild(this.root);
    // background tap cancels selection (only on empty hand area / world)
    this.root.addEventListener('pointerdown', (e) => { if (e.target === this.root || e.target === this.enemyLayer) this.deselect(); });
  }

  /** Static labels follow the current language (HUD is built once; language can change at runtime). */
  relabel() {
    this.endBtn.textContent = t('combat.end_turn');
    this.cancelBtn.textContent = t('combat.cancel');
    this.playBtn.textContent = '▶ ' + t('combat.play');
    for (const p of ['draw', 'discard', 'exhaust']) { this.pileBtns[p].querySelector('span').textContent = t(`combat.${p}`); this.pileBtns[p].setAttribute('aria-label', t(`combat.${p}`)); }
    this.root.querySelector('.c-player .name').textContent = t('char.tailor.name');
    this.energyEl.title = t('combat.energy');
    this.blockEl.title = t('combat.block');
  }

  show(enter = true) {
    this.relabel();
    this.root.classList.remove('hidden');
    this.root.classList.toggle('enter', enter);
  }
  hide() { this.root.classList.add('hidden'); this.deselect(); this.hand.replaceChildren(); this.cardEls.clear(); for (const el of this.enemyEls.values()) { el.ui.remove(); el.hit.remove(); } this.enemyEls.clear(); this.helperEl?.remove(); this.helperEl = null; }
  get visible() { return !this.root.classList.contains('hidden'); }

  // ------------------------------------------------------------------ display model
  setDisplay(d) {
    this.d = d;
    this.renderPlayer();
    this.renderPiles();
    this.renderEnemies();
    this.renderHand();
  }

  renderPlayer() {
    const p = this.d.player;
    this.hp.fill.style.width = `${Math.max(0, Math.round((p.hp / p.maxHp) * 100))}%`;
    this.hp.text.textContent = `${p.hp} / ${p.maxHp}`;
    this.blockEl.textContent = String(p.block);
    this.blockEl.classList.toggle('zero', !p.block);
    this.threadEl.replaceChildren(h('span', { class: 'lbl' }, t('combat.thread')), ...Array.from({ length: p.threadMax }, (_, i) => h('i', { class: i < p.thread ? 'on' : '' })));
    this.threadEl.setAttribute('data-value', String(p.thread));
    this.pChips.replaceChildren(...chips(p.statuses));
    this.energyEl.textContent = `${p.energy}/${p.maxEnergy}`;
    this.energyEl.classList.toggle('empty', p.energy <= 0);
    this.turnEl.textContent = t('combat.turn_n', { n: this.d.turn });
    const playerTurn = this.d.phase === 'player';
    this.endBtn.disabled = !playerTurn;
    this.endBtn.classList.toggle('ready', playerTurn && !this.d.hand.some((c) => this.#playable(c.uid)));
  }

  renderPiles() {
    for (const p of ['draw', 'discard', 'exhaust']) this.pileBtns[p].querySelector('b').textContent = String(this.d.piles[p]);
  }

  renderEnemies() {
    for (const e of this.d.enemies) {
      let el = this.enemyEls.get(e.uid);
      if (!el) {
        const def = getEnemyDef(e.defId);
        const hp = { fill: h('i'), text: h('b') };
        const intent = h('span', { class: 'intent', 'data-testid': `intent-${e.uid}` });
        const blk = h('span', { class: 'c-block zero' }, '0');
        const ch = h('div', { class: 'chips' });
        const ui = h('div', { class: 'enemy-ui', 'data-testid': `enemy-${e.uid}` }, intent, h('div', { class: 'ename' }, t(def.locName)), h('div', { class: 'bar-row' }, h('div', { class: 'hpbar' }, hp.fill, hp.text), blk), ch);
        const hit = h('div', { class: 'enemy-hit', 'data-testid': `target-${e.uid}`, 'data-uid': e.uid, role: 'button', 'aria-label': t(def.locName) });
        bindPress(hit, { onTap: () => this.#tapEnemy(e.uid) });
        this.enemyLayer.append(hit, ui);
        el = { ui, hit, hp, intent, blk, ch };
        this.enemyEls.set(e.uid, el);
      }
      el.hp.fill.style.width = `${Math.max(0, Math.round((e.hp / e.maxHp) * 100))}%`;
      el.hp.text.textContent = `${e.hp}/${e.maxHp}`;
      el.blk.textContent = String(e.block);
      el.blk.classList.toggle('zero', !e.block);
      el.ch.replaceChildren(...chips(e.statuses));
      el.ui.classList.toggle('dead', !e.alive);
      el.hit.style.display = e.alive ? '' : 'none';
      this.#renderIntent(el.intent, e);
    }
    this.#renderHelper();
    this.#refreshTargets();
  }

  #renderIntent(node, e) {
    const it = e.intent;
    if (!e.alive || !it) { node.style.visibility = 'hidden'; return; }
    node.style.visibility = '';
    const main = it.kinds.includes('attack_multi') ? 'attack_multi' : it.kinds.includes('attack') ? 'attack' : it.kinds[0];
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

  /** Per-frame: anchor overlays to billboard actors (screen projection). */
  tick() {
    if (!this.visible || !this.d) return;
    const stage = this.deps.stage();
    const vh = this.root.clientHeight;
    const handTop = vh - this.hand.offsetHeight;
    // fixed HUD panels enemy plates must not cover (player plate + pile buttons, top-right controls)
    const blockers = [this.root.querySelector('.c-player'), this.root.querySelector('.c-piles'), this.root.querySelector('.c-top-right')].map((el) => el.getBoundingClientRect());
    const rootRect = this.root.getBoundingClientRect();
    for (const e of this.d.enemies) {
      const el = this.enemyEls.get(e.uid);
      const box = stage.screenBox(e.uid);
      if (!el || !box) continue;
      const ph = el.ui.offsetHeight || 60, pw = el.ui.offsetWidth || 110;
      let top = Math.max(ph + 4, box.top - 2);
      for (const b of blockers) {
        const l = b.left - rootRect.left, r = b.right - rootRect.left, bt = b.bottom - rootRect.top, tp = b.top - rootRect.top;
        const overlapX = box.x + pw / 2 > l - 4 && box.x - pw / 2 < r + 4;
        const overlapY = top > tp && top - ph < bt + 4;
        if (overlapX && overlapY) top = bt + ph + 6; // drop the plate below the panel
      }
      el.ui.style.left = `${box.x}px`;
      el.ui.style.top = `${top}px`;
      const w = Math.max(72, box.right - box.left);
      const bottom = Math.min(box.bottom, handTop - 4);
      const hgt = Math.max(72, bottom - box.top);
      el.hit.style.left = `${box.x - w / 2}px`;
      el.hit.style.top = `${Math.min(box.top, bottom - hgt)}px`;
      el.hit.style.width = `${w}px`;
      el.hit.style.height = `${hgt}px`;
    }
    if (this.helperEl) {
      const box = stage.screenBox(this.helperEl.dataset.uid);
      if (box) { this.helperEl.style.left = `${box.x}px`; this.helperEl.style.top = `${Math.max(60, box.top)}px`; }
    }
  }

  screenOf(id) {
    if (id === 'player') return { x: this.root.clientWidth / 2, y: this.root.clientHeight * 0.55 };
    const box = this.deps.stage().screenBox(id);
    if (!box) return { x: this.root.clientWidth / 2, y: this.root.clientHeight * 0.35 };
    return { x: box.x, y: (box.top + box.bottom) / 2 };
  }

  // ------------------------------------------------------------------ hand
  renderHand({ deal = [] } = {}) {
    const zoneW = this.hand.clientWidth || 400;
    const ids = this.d.hand.map((c) => c.uid);
    for (const [uid, el] of [...this.cardEls]) if (!ids.includes(uid)) { el.remove(); this.cardEls.delete(uid); }
    const cardH = parseFloat(getComputedStyle(this.root).getPropertyValue('--card-h')) || this.hand.clientHeight - 14;
    const probe = this.cardEls.values().next().value;
    const cardW = probe ? probe.offsetWidth : cardH * 0.72;
    const n = ids.length;
    const spacing = n > 1 ? Math.min(cardW + 6, (zoneW - cardW) / (n - 1)) : 0;
    const total = cardW + spacing * Math.max(0, n - 1);
    const x0 = (zoneW - total) / 2;
    const compact = cardH < 128;
    this.d.hand.forEach((inst, i) => {
      let el = this.cardEls.get(inst.uid);
      if (!el) {
        el = cardEl(inst, { energyCost: inst.cost, mods: this.d.mods, compact });
        this.#bindCard(el, inst.uid);
        this.cardEls.set(inst.uid, el);
        this.hand.appendChild(el);
        if (deal.includes(inst.uid)) { el.classList.add('dealing'); el.style.animationDelay = `${deal.indexOf(inst.uid) * 70}ms`; setTimeout(() => el.classList.remove('dealing'), 450 + deal.length * 70); }
      } else {
        const costEl = el.querySelector('.cost');
        if (costEl) costEl.textContent = String(inst.cost);
      }
      const mid = (n - 1) / 2;
      el.style.left = `${x0 + i * spacing}px`;
      el.style.zIndex = String(10 + i);
      el.dataset.rot = String((i - mid) * (n > 6 ? 1.8 : 3));
      // fan: centre cards rise slightly; rotation pivots at the card bottom so corners stay on screen
      if (this.selected !== inst.uid) el.style.transform = `translateY(${-(mid - Math.abs(i - mid)) * (n > 6 ? 1.2 : 2.5)}px) rotate(${el.dataset.rot}deg)`;
      el.classList.toggle('unplayable-now', !this.#playable(inst.uid));
    });
  }

  #playable(uid) {
    if (!this.d || this.d.phase !== 'player') return false;
    const r = this.deps.validate(uid, null);
    return r.ok || r.reason === 'needs_target';
  }

  #bindCard(el, uid) {
    let start = null, dragging = false;
    el.addEventListener('pointerdown', (e) => {
      if (this.deps.isBusy()) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      dragging = false;
      try { el.setPointerCapture(e.pointerId); } catch { /* */ }
      e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const dy = e.clientY - start.y, dx = e.clientX - start.x;
      if (!dragging && Math.hypot(dx, dy) > 16 && dy < 0) {
        dragging = true;
        this.select(uid);
        el.classList.add('dragging');
      }
      if (dragging) {
        el.style.transform = `translate(${dx}px, ${dy}px) scale(1.05)`;
        const over = this.#enemyAt(e.clientX, e.clientY);
        for (const [id, x] of this.enemyEls) x.hit.classList.toggle('hover', id === over);
      }
    });
    const end = (e, cancelled) => {
      if (!start || e.pointerId !== start.id) return;
      const wasDrag = dragging;
      start = null; dragging = false;
      el.classList.remove('dragging');
      for (const x of this.enemyEls.values()) x.hit.classList.remove('hover');
      if (cancelled) { this.renderHand(); return; }
      if (wasDrag) {
        const def = effectiveDef(this.d.hand.find((c) => c.uid === uid)?.defId || 'tl_snip');
        const over = this.#enemyAt(e.clientX, e.clientY);
        const handTop = this.hand.getBoundingClientRect().top;
        if (def.target === 'enemy' && over) this.#tryPlay(uid, over);
        else if (def.target !== 'enemy' && e.clientY < handTop - 30) this.#tryPlay(uid, null);
        else { this.renderHand(); }
        return;
      }
      // tap
      if (this.selected === uid) {
        const def = effectiveDef(this.d.hand.find((c) => c.uid === uid).defId);
        if (def.target !== 'enemy') this.#tryPlay(uid, null);
        else this.deselect();
      } else this.select(uid);
    };
    el.addEventListener('pointerup', (e) => end(e, false));
    el.addEventListener('pointercancel', (e) => end(e, true));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  #enemyAt(x, y) {
    for (const [uid, el] of this.enemyEls) {
      if (el.hit.style.display === 'none') continue;
      const r = el.hit.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return uid;
    }
    return null;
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
    const bad = !v.ok && v.reason !== 'needs_target';
    this.hint.className = `hint ${bad ? 'bad' : ''}`;
    this.hint.textContent = bad ? t(`combat.reason.${v.reason}`) : def.target === 'enemy' ? t('combat.tap_target', { card: name }) : t('combat.tap_play');
    this.playBtn.classList.toggle('hidden', bad || def.target === 'enemy');
    this.preview.classList.remove('hidden');
    this.deps.audio?.('ui_tap');
    this.#refreshTargets();
  }

  deselect(refresh = true) {
    if (this.selected) {
      const el = this.cardEls.get(this.selected);
      el?.classList.remove('selected');
    }
    this.selected = null;
    this.preview.classList.add('hidden');
    if (refresh && this.d) { this.#refreshTargets(); this.renderHand(); }
  }

  #refreshTargets() {
    let targetable = false;
    if (this.selected && this.d) {
      const inst = this.d.hand.find((c) => c.uid === this.selected);
      if (inst) {
        const def = effectiveDef(inst.defId, inst.upgrade);
        const v = this.deps.validate(this.selected, null);
        targetable = def.target === 'enemy' && (v.ok || v.reason === 'needs_target');
      }
    }
    for (const [uid, el] of this.enemyEls) {
      const e = this.d?.enemies.find((x) => x.uid === uid);
      el.hit.classList.toggle('targetable', targetable && !!e?.alive);
    }
  }

  #tapEnemy(uid) {
    if (!this.selected) return;
    this.#tryPlay(this.selected, uid);
  }

  #tryPlay(uid, target) {
    if (this.deps.isBusy()) return;
    const v = this.deps.validate(uid, target);
    if (!v.ok) {
      this.hint.className = 'hint bad';
      this.hint.textContent = t(`combat.reason.${v.reason}`);
      this.preview.classList.remove('hidden');
      this.deps.audio?.('error_buzz');
      return;
    }
    const el = this.cardEls.get(uid);
    this.selected = null;
    this.preview.classList.add('hidden');
    if (el) {
      const to = target ? this.screenOf(target) : { x: this.root.clientWidth / 2, y: this.root.clientHeight * 0.4 };
      const r = el.getBoundingClientRect();
      el.classList.add('flying');
      el.style.transform = `translate(${to.x - (r.left + r.width / 2)}px, ${to.y - (r.top + r.height / 2)}px) scale(0.4) rotate(8deg)`;
    }
    this.deps.onPlay(uid, target);
  }

  // ------------------------------------------------------------------ feedback
  float(x, y, text, cls = '') {
    const el = h('div', { class: `dmg-num ${cls}`, style: { left: `${x}px`, top: `${y}px` } }, text);
    this.fx.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
  slash(id) {
    const p = this.screenOf(id);
    const el = h('div', { class: 'slash-fx', style: { left: `${p.x}px`, top: `${p.y}px` }, html: '<svg viewBox="0 0 160 160"><path d="M20 130 Q80 70 145 20" stroke="#fff4d8" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M30 140 Q85 85 150 35" stroke="#ff9a5a" stroke-width="3" stroke-linecap="round" fill="none"/></svg>' });
    this.fx.appendChild(el);
    setTimeout(() => el.remove(), 600);
  }
  banner(text, cls = '') {
    const el = h('div', { class: `banner ${cls}`, 'data-testid': 'combat-banner' }, text);
    this.root.appendChild(el);
    setTimeout(() => el.remove(), cls === 'victory' ? 1700 : 1000);
  }
  hurt() {
    this.vignette.classList.remove('on');
    void this.vignette.offsetWidth;
    this.vignette.classList.add('on');
  }
  moveLabel(uid, text) {
    const p = this.screenOf(uid);
    const el = h('div', { class: 'move-label', style: { left: `${p.x}px`, top: `${p.y - 30}px` } }, text);
    this.fx.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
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
