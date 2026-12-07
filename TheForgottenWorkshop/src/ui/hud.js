// Exploration HUD: vitals, objective, minimap, pause, D-pad (left), interact/materials (right).
// Buttons emit commands; the App routes them through the InputRouter (never mutates domain).
import { h, ICONS, iconBtn, bindPress } from './dom.js';
import { t, tb } from '../localization/i18n.js';
import { drawMap } from './minimap.js';
import { renderSprite } from '../../assets/generators/props.js';

const FACING_LETTERS = ['N', 'E', 'S', 'W'];

export class ExplorationHud {
  constructor(layer, { onCommand, onHoldStart, onHoldEnd }) {
    this.layer = layer;
    this.onCommand = onCommand;
    this.badgeCache = new Map();
    this.revealAll = false;
    const hpFill = h('i');
    const hpText = h('b');
    this.hp = { fill: hpFill, text: hpText };
    this.charName = h('span', { class: 'name' });
    this.biomeName = h('span');
    const vitals = h('div', { class: 'plate vitals', 'data-testid': 'vitals' },
      h('div', { class: 'row' }, this.charName, h('span', { style: { opacity: 0.6 } }, '·'), this.biomeName),
      h('div', { class: 'row' }, h('div', { class: 'hpbar', role: 'meter', 'aria-label': 'HP' }, hpFill, hpText)),
    );
    this.objTitle = h('div', { class: 'title' });
    this.objSub = h('div', { class: 'sub' });
    // Phase 05 progression strip (from the real objective state): biome order · elite · gate · boss
    this.progBiome = h('span', { class: 'prog-biome', 'data-testid': 'prog-biome' });
    this.pips = Object.fromEntries(['elite', 'gate', 'boss'].map((k) => [k, h('span', { class: 'pip', 'data-testid': `prog-${k}` })]));
    this.progRow = h('div', { class: 'prog-row', 'data-testid': 'progression' }, this.progBiome, this.pips.elite, this.pips.gate, this.pips.boss);
    this.objective = h('div', { class: 'plate objective', 'data-testid': 'objective' }, this.objTitle, this.progRow, this.objSub);
    // tracked recipe (one at a time)
    this.trackedEl = h('div', { class: 'plate hud-tracked hidden', role: 'button', 'data-testid': 'hud-tracked' });
    this.trackedEl.addEventListener('click', () => onCommand('materials'));
    this.minimapCanvas = h('canvas', { 'data-testid': 'minimap', 'aria-label': 'minimap' });
    this.facingLabel = h('span', { class: 'facing' });
    const mm = h('div', { class: 'plate minimap-wrap', role: 'button', 'data-testid': 'minimap-btn' }, this.minimapCanvas, this.facingLabel);
    mm.addEventListener('click', () => onCommand('map'));
    this.pauseBtn = iconBtn('pause', 'icon-btn', 'pause', { 'data-testid': 'btn-pause' });
    this.pauseBtn.addEventListener('click', () => onCommand('pause'));
    const top = h('div', { class: 'topbar' }, vitals, this.objective, h('div', { class: 'top-right' }, mm, this.pauseBtn));

    // D-pad
    const mk = (icon, cls, cmd, test) => {
      const b = iconBtn(icon, cls, cmd, { 'data-testid': test, 'data-cmd': cmd });
      bindPress(b, { onPress: () => onHoldStart(cmd), onRelease: () => onHoldEnd(cmd) });
      return b;
    };
    this.compass = h('div', { class: 'compass', 'data-testid': 'compass' }, 'N');
    this.dpad = h('div', { class: 'dpad', 'data-testid': 'dpad' },
      mk('forward', 'fwd', 'move_forward', 'btn-forward'),
      mk('turnLeft', 'tl', 'turn_left', 'btn-turn-left'),
      this.compass,
      mk('turnRight', 'tr', 'turn_right', 'btn-turn-right'),
      mk('back', 'back', 'move_back', 'btn-back'),
    );
    this.interactLabel = h('span', { class: 'lbl' });
    this.interactBtn = h('button', { class: 'btn interact', type: 'button', 'data-testid': 'btn-interact', 'aria-label': 'interact' });
    this.interactBtn.innerHTML = ICONS.interact;
    this.interactBtn.appendChild(this.interactLabel);
    bindPress(this.interactBtn, { onTap: () => onCommand('interact') });
    this.matsBtn = iconBtn('satchel', 'icon-btn', 'materials', { 'data-testid': 'btn-materials' });
    bindPress(this.matsBtn, { onTap: () => onCommand('materials') });
    this.actions = h('div', { class: 'actions', 'data-testid': 'actions' }, h('div', { class: 'row' }, this.matsBtn), this.interactBtn);

    this.promptIcon = h('canvas', { width: 80, height: 80 });
    this.promptTitle = h('div', { class: 't' });
    this.promptSub = h('div', { class: 's' });
    this.prompt = h('div', { class: 'plate room-prompt hidden', 'data-testid': 'room-prompt' }, this.promptIcon, h('div', {}, this.promptTitle, this.promptSub));
    this.toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
    // Phase 05 hold-to-walk stop cue + route reasons (why the walk stopped, what each exit leads to)
    this.walkCueEl = h('div', { class: 'plate walk-cue hidden', 'data-testid': 'walk-stop', 'aria-live': 'polite' });
    this.root = h('div', { class: 'hud', 'data-testid': 'hud' }, top, this.trackedEl, this.dpad, this.actions, this.prompt, this.walkCueEl, this.toasts);
    layer.appendChild(this.root);
  }

  setVisible(v) { this.root.classList.toggle('hidden', !v); }

  update({ run, character, biomeName, topology, objectiveDone, roomsFound, roomsTotal, interaction, progression = null, biomeOrder = 1, biomeTotal = 4, biome = 'storage_halls', tracked = null }) {
    const p = run.player;
    this.charName.textContent = character;
    this.biomeName.textContent = biomeName;
    this.hp.fill.style.width = `${Math.round((p.hp / p.maxHp) * 100)}%`;
    this.hp.text.textContent = `${p.hp} / ${p.maxHp}`;
    // Phase 04 biome progression replaces the Phase 01 "find the gate" milestone
    const stage = progression?.stage;
    this.objective.classList.toggle('done', stage ? stage === 'complete' : objectiveDone);
    this.objective.dataset.stage = stage || (objectiveDone ? 'gate_found' : 'find_gate');
    this.objTitle.textContent = stage === 'complete' && progression?.transition?.available ? t('hud.objective.next_biome', { biome: t(progression.transition.nextInfo.locName) })
      : stage ? tb(`hud.objective.${stage}`, biome) : objectiveDone ? tb('hud.objective.done', biome) : tb('hud.objective.find_gate', biome);
    this.objSub.textContent = t('hud.objective.rooms', { found: roomsFound, total: roomsTotal, tiles: run.fog.visited.length, tilesTotal: topology.rooms.length });
    if (progression) {
      this.progBiome.textContent = t('hud.prog.biome', { n: biomeOrder, total: biomeTotal });
      this.progBiome.dataset.biome = biome;
      const pip = (k, done, label) => { const el = this.pips[k]; el.classList.toggle('done', done); el.dataset.done = done ? '1' : '0'; el.textContent = `${done ? '✓' : '•'} ${label}`; };
      pip('elite', progression.eliteDone, t(progression.eliteDone ? 'hud.prog.elite_done' : 'hud.prog.elite'));
      pip('gate', progression.gateOpen, t(progression.gateOpen ? 'hud.prog.gate_open' : 'hud.prog.gate_sealed'));
      pip('boss', progression.complete, t(progression.complete ? 'hud.prog.boss_done' : 'hud.prog.boss'));
    }
    this.progRow.classList.toggle('hidden', !progression);
    this.trackedEl.classList.toggle('hidden', !tracked);
    if (tracked) {
      this.trackedEl.classList.toggle('ready', tracked.craftable);
      this.trackedEl.dataset.ready = tracked.craftable ? '1' : '0';
      this.trackedEl.replaceChildren(h('b', {}, `★ ${tracked.name}`), h('span', {}, tracked.craftable ? t('ws.tracked_ready') : tracked.lines.filter((l) => l.have < l.qty).map((l) => `${t(`mat.${l.material}.name`)} ${l.have}/${l.qty}`).join(' · ')));
    }
    this.compass.textContent = t(`dir.${FACING_LETTERS[run.pose.facing]}`);
    this.facingLabel.textContent = t(`dir.${FACING_LETTERS[run.pose.facing]}`);
    drawMap(this.minimapCanvas, { topology, fog: run.fog, pose: run.pose, revealAll: this.revealAll });
    // interaction affordance
    const ready = interaction.type !== 'none';
    this.interactBtn.classList.toggle('ready', ready);
    const isCache = interaction.type === 'room' && interaction.room.kind === 'cache';
    const cacheRec = isCache ? run.caches?.[interaction.room.id] : null;
    const kindLabel = interaction.type === 'room' && !interaction.resolved ? { cache: 'hud.interact.cache', safe: 'hud.interact.rest', event: 'hud.interact.event' }[interaction.room.kind] : null;
    this.interactLabel.textContent = interaction.type === 'gate' ? t('hud.interact.gate') : interaction.type === 'transition' ? t('hud.interact.transition') : kindLabel ? t(kindLabel) : interaction.type === 'room' && interaction.room.kind === 'workshop' ? t('hud.interact.workshop') : interaction.type === 'room' ? t('hud.interact.inspect') : t('hud.interact.none');
    void cacheRec;
    this.matsBtn.title = t('mats.title');
    if (interaction.type === 'room' || interaction.type === 'gate' || interaction.type === 'transition') {
      const kind = interaction.type === 'gate' ? 'boss' : interaction.room.kind;
      const trans = interaction.type === 'transition';
      const badge = interaction.type === 'gate' ? 'badge_boss' : interaction.kindDef.badgeArt;
      this.#setBadge(badge);
      this.promptTitle.textContent = interaction.type === 'gate' ? tb('gate.keeper.name', biome) : trans ? t('transition.prompt.title') : t(`room.${kind}.name`);
      this.promptSub.textContent = interaction.type === 'gate' ? tb('gate.sealed.short', biome) : trans ? (interaction.state.available ? t('transition.prompt.ready', { biome: t(interaction.state.nextInfo.locName) }) : t('transition.prompt.locked', { biome: interaction.state.nextInfo ? t(interaction.state.nextInfo.locName) : '—' })) : interaction.resolved && ['combat', 'elite', 'boss'].includes(kind) ? t(`room.${kind}.cleared`) : kind === 'cache' ? (interaction.resolved ? t('room.cache.cleared') : t('room.cache.open')) : kind === 'safe' ? t(interaction.resolved ? 'room.safe.used' : 'room.safe.ready') : kind === 'event' ? t(interaction.resolved ? 'room.event.resolved' : 'room.event.open') : kind === 'workshop' ? t('room.workshop.open') : (interaction.kindDef.availablePhase > 1 ? t('room.locked.short', { phase: String(interaction.kindDef.availablePhase).padStart(2, '0') }) : t('room.explore.short'));
      this.prompt.classList.remove('hidden');
    } else this.prompt.classList.add('hidden');
  }

  #setBadge(id) {
    if (this.currentBadge === id) return;
    this.currentBadge = id;
    if (!this.badgeCache.has(id)) this.badgeCache.set(id, renderSprite(id, 80));
    const ctx = this.promptIcon.getContext('2d');
    ctx.clearRect(0, 0, 80, 80);
    ctx.drawImage(this.badgeCache.get(id), 0, 0);
  }

  /** @param stop {reason} from walkStopReason · @param hints routeHints() */
  walkCue(stop, hints = []) {
    clearTimeout(this.walkCueTimer);
    const el = this.walkCueEl;
    el.replaceChildren();
    if (!stop || stop.reason === 'released') { el.classList.add('hidden'); return; }
    el.dataset.reason = stop.reason;
    el.appendChild(h('b', {}, t(`hud.walk.${stop.reason}`)));
    const arrows = { ahead: '↑', left: '←', right: '→', back: '↓' };
    const show = stop.reason === 'fork' ? hints.filter((x) => x.rel !== 'back') : [];
    for (const x of show) el.appendChild(h('span', { class: `route r-${x.what}`, 'data-testid': `route-${x.rel}`, 'data-what': x.what }, `${arrows[x.rel]} ${t(`hud.route.${x.what}`)}`));
    el.classList.remove('hidden');
    this.walkCueTimer = setTimeout(() => el.classList.add('hidden'), stop.reason === 'fork' ? 3200 : 1800);
  }
  hideWalkCue() { clearTimeout(this.walkCueTimer); this.walkCueEl.classList.add('hidden'); }

  toast(text, ms = 2200) {
    const el = h('div', { class: 'toast' }, text);
    this.toasts.appendChild(el);
    while (this.toasts.children.length > 3) this.toasts.firstChild.remove();
    setTimeout(() => el.remove(), ms);
  }
}
