// scenes/MainMenu.js — animated restaurant atmosphere (live canvas world), logo, active courier,
// last open restaurant + campaign progress, large Play / Continue. Hub chrome visible.
import { Save } from '../core/SaveManager.js';
import { T } from '../core/i18n.js';
import { esc } from '../core/util.js';
import { CHAPTERS, EPISODE_KEY, EPISODE_ORDER, epFirst } from '../data/chapters.js';
import { districtOf } from '../data/districts.js';
import { EPISODE_IDS } from '../data/ids.js';
import { icon } from '../ui/icons.js';
import { bar, btn, stars } from '../ui/UITheme.js';
import { App } from '../ui/App.js';

export const MainMenu = {
  id: 'MainMenu', hub: true, navIndex: 0, canvas: 'menu',
  enter(ctx) { this.render(ctx); ctx.on(ctx.root, 'click', e => this.onClick(e, ctx)); },
  render(ctx) {
    const s = Save.data, next = Math.min(CHAPTERS.length, s.unlocked), ch = CHAPTERS[next - 1], D = districtOf(ch.ep), f0 = epFirst(ch.ep) - 1;
    const done = s.completed.slice(f0, f0 + 12).filter(Boolean).length, total = s.stars.slice(f0, f0 + 12).reduce((a, b) => a + b, 0);
    const started = s.stats.runs > 0 || s.completed.some(Boolean);
    const allDone = EPISODE_ORDER.every(ep => s.episodes[EPISODE_KEY[ep]]);
    const locked = EPISODE_IDS.length - 1 - EPISODE_ORDER.indexOf(ch.ep); // restaurants after the current one
    ctx.root.innerHTML = `<div class="mm">
      <div class="mm-logo"><div class="mm-t">Delive<b>Rogue</b></div><div class="mm-s">${T('subtitle')}</div></div>
      <div class="mm-ep p-panel p-steel">
        <div class="mm-ep-h"><span class="mm-ep-ic">${D.icon}</span><div><div class="mm-ep-k">${T('episodeN', D.ep)}</div><div class="mm-ep-n">${D.name}</div></div>${stars(Math.min(3, Math.floor(total / 12)), 3, 'sm')}</div>
        <div class="mm-ep-row"><span>${T('chapters')}</span><b>${done}/12</b></div>${bar(done / 12, 'gold')}
        <div class="mm-ep-row"><span>${T('stars')}</span><b>${total}/36</b></div>${bar(total / 36, 'blue')}
        ${allDone ? `<div class="mm-ep-more">👑<span>${T('mm_campaignDone')}</span></div>` : locked > 0 ? `<div class="mm-ep-more">${icon('lock')}<span>${T('mm_moreEpisodes', locked)}</span></div>` : ''}
      </div>
      <div class="mm-cta">
        ${btn(`${icon('play')}<span class="mm-cta-l">${started ? T('continue') : T('play')}</span>`, 'data-a="play"', 'orange', 'mm-play')}
        <div class="mm-next">${allDone ? T('mm_allDone') : `${T('chapter')} ${ch.local} · ${esc(ch.name)}`}</div>
      </div>
      <div class="mm-ver">v0.3 · AYG FORGE</div></div>`;
  },
  onClick(e, ctx) {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'play') App.go('RunPrep', { chapter: Math.min(CHAPTERS.length, Save.data.unlocked) });
  },
  refresh(ctx) { this.render(ctx); },
  exit() {},
};
