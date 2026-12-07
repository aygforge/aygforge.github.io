// Screens & overlays: modal manager, title, new expedition, pause, settings, map, room info,
// orientation prompt, loading and fatal screens. All text from the TR/EN catalog.
import { h, ICONS, iconBtn, onTap } from './dom.js';
import { t, getLanguage } from '../localization/i18n.js';
import { drawMap, MAP_KIND_COLORS } from './minimap.js';
import { renderSprite } from '../../assets/generators/props.js';
import { renderPortrait, renderResourceIcon } from '../../assets/generators/charactersArt.js';
import { CONTENT, CHARACTER_IDS } from '../core/contentRegistry.js';
import { BLUEPRINTS } from '../workshop/workshopData.js';

export class ModalManager {
  constructor(layer, router, audio) {
    this.layer = layer; this.router = router; this.audio = audio; this.stack = [];
  }
  get open() { return this.stack.length > 0; }
  /**
   * @param {{title:string, body:Node|Node[], buttons?:Array, narrow?:boolean, layer?:string, testid?:string, onClose?:Function, dismissable?:boolean}} o
   */
  show(o) {
    const close = (reason = 'close') => {
      const i = this.stack.indexOf(entry);
      if (i < 0) return;
      this.stack.splice(i, 1);
      entry.unroute();
      entry.el.remove();
      this.audio?.play('ui_close');
      o.onClose?.(reason);
    };
    const closeBtn = o.dismissable === false ? null : iconBtn('close', 'icon-btn', t('ui.close'), { 'data-testid': 'modal-close' });
    if (closeBtn) onTap(closeBtn, () => close('x'));
    const footer = (o.buttons || []).length ? h('footer', {}, ...(o.buttons || []).map((b) => {
      const el = h('button', { class: `btn ${b.kind || ''}`, type: 'button', 'data-testid': b.testid || null, disabled: b.disabled || null }, b.label);
      onTap(el, () => { this.audio?.play('ui_tap'); b.onClick?.(close); });
      return el;
    })) : null;
    const panel = h('div', { class: `panel ${o.narrow ? 'narrow' : ''} ${o.wide ? 'wide' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title, 'data-testid': o.testid || 'modal' },
      h('header', {}, h('h2', {}, o.title), closeBtn),
      h('div', { class: 'body' }, ...(Array.isArray(o.body) ? o.body : [o.body])),
      footer,
    );
    const el = h('div', { class: 'backdrop', 'data-testid': 'backdrop' }, panel);
    // Taps on the backdrop are swallowed (no tap-through); optional dismiss on backdrop tap.
    el.addEventListener('pointerdown', (e) => { if (e.target === el) e.preventDefault(); });
    el.addEventListener('click', (e) => { if (e.target === el && o.dismissable !== false && o.backdropClose) close('backdrop'); });
    const entry = { el, close, unroute: this.router.push(o.layer || 'modal', (cmd) => { if (cmd === 'back' && o.dismissable !== false) { close('back'); return true; } return true; }) };
    this.stack.push(entry);
    this.layer.appendChild(el);
    this.audio?.play('ui_open');
    return close;
  }
  closeAll() { for (const e of [...this.stack]) e.close('all'); }
  closeTop() { this.stack[this.stack.length - 1]?.close('back'); }
}

export function confirmModal(modals, { title, text, confirmLabel, cancelLabel = null, danger = false, testid = 'confirm' }) {
  return new Promise((resolve) => {
    let done = false;
    modals.show({
      title, narrow: true, testid,
      body: h('p', {}, text),
      buttons: [
        { label: cancelLabel || t('ui.cancel'), testid: 'confirm-no', onClick: (c) => { done = true; c(); resolve(false); } },
        { label: confirmLabel, kind: danger ? 'danger' : 'primary', testid: 'confirm-yes', onClick: (c) => { done = true; c(); resolve(true); } },
      ],
      onClose: () => { if (!done) resolve(false); },
    });
  });
}

// ------------------------------------------------------------------ title
export function titleScreen({ hasRun, runInfo, buildInfo, onContinue, onNew, onSettings, onImport, onLanguage, saveStatus }) {
  const btn = (label, cls, test, fn) => onTap(h('button', { class: `btn ${cls}`, type: 'button', 'data-testid': test }, label), fn);
  return h('div', { class: 'title-screen', 'data-testid': 'title-screen' },
    h('div', { class: 'title-col' },
      h('h1', { class: 'game-title' }, t('title.game')),
      h('p', { class: 'game-sub' }, t('title.phase')),
      hasRun ? btn(t('title.continue'), 'primary', 'btn-continue', onContinue) : null,
      hasRun ? h('div', { class: 'title-meta' }, runInfo) : null,
      btn(t('title.new'), hasRun ? '' : 'primary', 'btn-new', onNew),
      h('div', { class: 'title-row' },
        btn(t('title.settings'), 'small', 'btn-settings', onSettings),
        btn(t('title.import'), 'small', 'btn-import', onImport),
        btn(getLanguage() === 'tr' ? 'EN' : 'TR', 'small lang', 'btn-lang', onLanguage),
      ),
      h('div', { class: 'title-meta' }, saveStatus),
    ),
    h('div', { class: 'title-foot' },
      h('div', {}, 'Ayg Forge'),
      h('div', {}, `v${buildInfo.version} · ${t('title.build')} ${buildInfo.mode} · ${t('title.content')} ${buildInfo.contentVersion}`),
      h('div', {}, t('title.locked_note')),
    ),
  );
}

/**
 * New Expedition: choose one of the three artisans (Phase 06). The character is fixed for the whole
 * run once started. Details show story, HP, resource, playstyle, starter deck, starter Blueprints and
 * strengths. The technical seed stays hidden unless Debug/QA.
 */
export function newExpeditionBody({ defaultSeed, onRandom, showSeed = false, selected = 'tailor', onSelect = null }) {
  const seedInput = h('input', { type: 'text', maxlength: 16, value: defaultSeed, 'data-testid': 'seed-input', 'aria-label': t('new.seed'), inputmode: 'text', autocomplete: 'off', spellcheck: 'false' });
  const dice = iconBtn('dice', 'icon-btn', t('new.random'), { 'data-testid': 'btn-random-seed' });
  onTap(dice, () => { seedInput.value = onRandom(); });
  let current = CONTENT.characters[selected] ? selected : 'tailor';
  const canvasOf = (cv, px) => { const c = h('canvas', { width: px, height: px }); c.getContext('2d').drawImage(cv, 0, 0, px, px); return c; };
  const cards = {};
  const detail = h('div', { class: 'char-detail', 'data-testid': 'char-detail' });
  const renderDetail = () => {
    const ch = CONTENT.characters[current];
    const deck = ch.starterDeck.map((e) => `${t(`card.${e.card}.name`)}${(e.count || 1) > 1 ? ` ×${e.count}` : ''}`).join(', ');
    const bps = (ch.starterBlueprints || []).filter((id) => BLUEPRINTS.get(id)?.character === ch.id).map((id) => t(BLUEPRINTS.get(id).locName)).join(', ');
    const row = (k, v, test) => [h('dt', {}, t(k)), h('dd', { 'data-testid': test }, v)];
    detail.replaceChildren(
      h('div', { class: 'cd-head' },
        canvasOf(renderPortrait(ch.id, 160), 80),
        h('div', {},
          h('div', { class: 'cd-name' }, t(ch.locName)),
          h('div', { class: 'cd-stats' },
            h('span', { class: 'cd-hp', 'data-testid': 'char-hp' }, `♥ ${ch.baseStats.maxHp}`),
            h('span', { class: 'cd-res', 'data-testid': 'char-resource' }, canvasOf(renderResourceIcon(`res_${ch.id}`, 48), 20), ` ${t(ch.resource.locName)} (${t('char.select.max', { n: ch.resource.max })})`)),
          h('div', { class: 'cd-story' }, t(ch.storyLoc)))),
      h('dl', { class: 'cd-list' },
        ...row('char.select.playstyle', t(ch.playstyleLoc), 'char-playstyle'),
        ...row('char.select.resource', t(`res.${ch.resource.id}.desc`), 'char-resource-desc'),
        ...row('char.select.builds', ch.buildFamilies.map((b) => t(b.locName)).join(' · '), 'char-builds'),
        ...row('char.select.strengths', ch.strengths.map((k) => t(`char.strength.${k}`)).join(' · '), 'char-strengths'),
        ...row('char.select.deck', deck, 'char-deck'),
        ...row('char.select.blueprints', bps, 'char-blueprints')),
      h('p', { class: 'cd-note' }, t('char.select.fixed')),
    );
  };
  const pick = (id) => { current = id; for (const [k, el] of Object.entries(cards)) { el.classList.toggle('sel', k === id); el.setAttribute('aria-pressed', String(k === id)); } renderDetail(); onSelect?.(id); };
  const card = (id) => {
    const el = h('button', { type: 'button', class: `char-card ${id === current ? 'sel' : ''}`, 'data-testid': `char-${id}`, 'aria-pressed': String(id === current) }, canvasOf(renderPortrait(id, 112), 56),
      h('div', {}, h('div', { class: 't' }, t(`char.${id}.name`)), h('div', { class: 's' }, t(`char.${id}.desc`))));
    onTap(el, () => pick(id));
    cards[id] = el;
    return el;
  };
  renderDetail();
  const body = [
    h('div', { class: 'char-select' }, h('div', { class: 'char-list' }, ...CHARACTER_IDS.map(card)), detail),
    // Hidden seed (Phase 05): the seed field exists only for Debug/QA profiles.
    showSeed ? h('div', { class: 'setting' }, h('label', {}, t('new.seed')), seedInput, dice) : null,
    showSeed ? h('p', { style: { fontSize: '0.78rem', color: 'var(--parch-dim)' } }, t('new.seed_hint')) : h('p', { style: { fontSize: '0.78rem', color: 'var(--parch-dim)' }, 'data-testid': 'new-unique-note' }, t('new.unique_hint')),
  ].filter(Boolean);
  return { body, getSeed: () => (showSeed ? seedInput.value.trim().toUpperCase() : ''), getCharacter: () => current };
}

// ------------------------------------------------------------------ settings
export function settingsBody(draft, { onFullscreen, fullscreenSupported }) {
  const seg = (key, options, test) => {
    const wrap = h('div', { class: 'seg', 'data-testid': test });
    const render = () => { for (const b of wrap.children) b.classList.toggle('on', String(draft[key]) === b.dataset.v); };
    for (const [v, label] of options) {
      const b = h('button', { type: 'button', 'data-v': String(v) }, label);
      onTap(b, () => { draft[key] = typeof v === 'number' ? v : v; render(); });
      wrap.appendChild(b);
    }
    render();
    return wrap;
  };
  const toggle = (key, test) => {
    const b = h('button', { type: 'button', class: `toggle ${draft[key] ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!draft[key]), 'data-testid': test });
    onTap(b, () => { draft[key] = !draft[key]; b.classList.toggle('on', draft[key]); b.setAttribute('aria-checked', String(draft[key])); });
    return b;
  };
  const slider = (key, test) => {
    const s = h('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(draft[key] * 100), 'data-testid': test });
    s.addEventListener('input', () => { draft[key] = Number(s.value) / 100; });
    return s;
  };
  const row = (label, ctl) => h('div', { class: 'setting' }, h('label', {}, label), ctl);
  const fs = h('button', { class: 'btn', type: 'button', 'data-testid': 'btn-fullscreen', disabled: fullscreenSupported ? null : true }, t('settings.fullscreen'));
  onTap(fs, onFullscreen);
  return [
    h('h3', {}, t('settings.section.general')),
    row(t('settings.language'), seg('lang', [['auto', t('settings.auto')], ['tr', 'TR'], ['en', 'EN']], 'set-lang')),
    row(t('settings.left_handed'), toggle('leftHanded', 'set-lefty')),
    row(t('settings.fullscreen_row'), fs),
    h('h3', {}, t('settings.section.display')),
    row(t('settings.quality'), seg('quality', [['auto', t('settings.auto')], ['low', t('settings.low')], ['medium', t('settings.medium')], ['high', t('settings.high')]], 'set-quality')),
    row(t('settings.text_scale'), seg('textScale', [[0.9, '90%'], [1, '100%'], [1.15, '115%'], [1.3, '130%']], 'set-text')),
    row(t('settings.show_fps'), toggle('showFps', 'set-fps')),
    h('h3', {}, t('settings.section.access')),
    row(t('settings.reduced_motion'), toggle('reducedMotion', 'set-motion')),
    row(t('settings.reduced_flashes'), toggle('reducedFlashes', 'set-flashes')),
    row(t('settings.screen_shake'), toggle('screenShake', 'set-shake')),
    row(t('settings.anim_speed'), seg('animSpeed', [[1, '1×'], [1.5, '1.5×'], [2, '2×']], 'set-speed')),
    h('h3', {}, t('settings.section.audio')),
    row(t('settings.mute'), toggle('muted', 'set-mute')),
    row(t('settings.master'), slider('masterVolume', 'set-master')),
    row(t('settings.music'), slider('musicVolume', 'set-music')),
    row(t('settings.sfx'), slider('sfxVolume', 'set-sfx')),
    row(t('settings.ambience'), slider('ambienceVolume', 'set-amb')),
  ];
}

// ------------------------------------------------------------------ full map
export function fullMapBody({ topology, fog, pose, revealAll }) {
  const c = h('canvas', { style: { width: '100%', height: 'min(62vh, 420px)', display: 'block' }, 'data-testid': 'fullmap' });
  requestAnimationFrame(() => drawMap(c, { topology, fog, pose, revealAll, center: false }));
  const legend = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginTop: '8px', fontSize: '0.78rem' } },
    ...Object.entries(MAP_KIND_COLORS).filter(([, v]) => v).map(([k, col]) => h('span', {}, h('span', { style: { display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: col, marginRight: '5px', border: '1px solid #000' } }), t(`room.${k}.name`))),
  );
  return [c, legend, h('p', { style: { fontSize: '0.75rem', color: 'var(--parch-dim)', marginTop: '6px' } }, t('map.no_teleport'))];
}

// ------------------------------------------------------------------ misc screens
export function orientationPrompt(onFullscreen, fullscreenSupported) {
  const b = h('button', { class: 'btn primary', type: 'button', 'data-testid': 'btn-orient-fullscreen' }, t('orient.fullscreen'));
  onTap(b, onFullscreen);
  return h('div', { class: 'orient hidden', 'data-testid': 'orientation-prompt', role: 'alert' },
    h('div', { html: ICONS.rotate }),
    h('div', { style: { fontFamily: 'var(--font)', fontSize: '1.2rem', color: 'var(--parch)' } }, t('orient.title')),
    h('div', { style: { fontSize: '0.9rem', color: 'var(--parch-dim)', maxWidth: '420px' } }, t('orient.text')),
    fullscreenSupported ? b : null,
  );
}

export function loadingScreen(text) {
  return h('div', { class: 'loading', 'data-testid': 'loading' }, h('div', {}, text), h('div', { class: 'bar' }, h('i')));
}

export function fatalScreen(title, text, detail) {
  return h('div', { class: 'loading', 'data-testid': 'fatal' },
    h('div', { style: { fontSize: '1.3rem' } }, title),
    h('div', { style: { fontFamily: 'var(--font-ui)', color: 'var(--parch)', maxWidth: '560px', textAlign: 'center', padding: '0 20px' } }, text),
    detail ? h('pre', { style: { fontSize: '0.7rem', color: '#a99', whiteSpace: 'pre-wrap', maxWidth: '80vw' } }, detail) : null,
  );
}

export function badgeCanvas(id, px = 72) {
  const c = h('canvas', { width: px, height: px, style: { width: `${px / 1.5}px`, height: `${px / 1.5}px`, float: 'left', marginRight: '12px' } });
  c.getContext('2d').drawImage(renderSprite(id, px), 0, 0);
  return c;
}
