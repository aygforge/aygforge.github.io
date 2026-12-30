// Asset viewer: draws every shipped visual with the same functions the game uses.
import './styles/viewer.css';
import { t, setLang } from './i18n/index.js';
import { html } from './ui/html.js';
import { drawIcon, ICON_IDS } from './render/sprites.js';
import { paintHall, paintEnding } from './render/backdrops.js';
import { paintRing, paintMedallion, paintHousing, ReactorStage } from './render/reactor.js';
import { drawMap } from './render/districtMap.js';
import { PAL, TIER_COLORS, CHAPTER_COLORS } from './render/theme.js';
import { RINGS } from './render/ringGeometry.js';
import { GLYPH_CODES, RING_IDS } from './data/glyphs.js';
import { RESONANCES, RESONANCE_BY_ID } from './data/resonances.js';
import { BLUEPRINTS } from './data/blueprints.js';
import { ENDINGS } from './data/achievements.js';
import { createRun } from './core/state.js';
import { projectTriple } from './core/solver.js';
import { createAudio } from './platform/audio.js';

const UI = {
  title: ['Asset Viewer', 'Varlık Görüntüleyici'], note: ['Every image is drawn live by the code that ships in the game. Nothing here is a downloaded file.', 'Bütün görselleri oyunla gelen kod anında çizer. Burada indirilmiş dosya yok.'],
  normal: ['normal', 'normal'], active: ['active', 'etkin'], disabled: ['disabled', 'kapalı'],
  live: ['Live reactor', 'Canlı reaktör'], palette: ['Palette', 'Palet'], glyph: ['Glyphs', 'Glifler'], res: ['Resonances', 'Rezonanslar'], tier: ['Reactor tiers', 'Reaktör kademeleri'], ring: ['Rings', 'Halkalar'], mod: ['Modules', 'Modüller'], inc: ['Incidents', 'Olaylar'], bp: ['Blueprints', 'Şemalar'], district: ['Districts', 'Bölgeler'], hall: ['Chapter halls', 'Bölüm salonları'], map: ['District map', 'Bölge haritası'], mm: ['Mastery modifiers', 'Ustalık değiştiricileri'], tool: ['Interface icons', 'Arayüz simgeleri'], ending: ['Endings', 'Sonlar'], sound: ['Sound effects', 'Ses efektleri'],
  scan: ['Scan', 'Tara'], dispatch: ['Dispatch', 'Sevk et'], vent: ['Vent', 'Tahliye'], patch: ['Patch', 'Onarım'], grow: ['Tier up', 'Kademe artır'], shock: ['Shock', 'Şok'], over: ['Overload', 'Aşırı yük'], heat: ['Heat', 'Isı'], tierN: ['Tier', 'Kademe'], hallN: ['Hall', 'Salon'], resFx: ['Resonance effect', 'Rezonans efekti'], soundNote: ['Synthesized in the browser. The game has no music.', 'Tarayıcıda sentezlenir. Oyunda müzik yok.'],
  dark: ['Dark', 'Karanlık'], partial: ['Partly restored', 'Kısmen onarılmış'], full: ['Restored', 'Onarılmış'],
};
let L = navigator.language?.toLowerCase().startsWith('tr') ? 1 : 0; let only = null;
const u = (k) => UI[k][L];
const paints = [];
/** Canvas placeholder that is painted after the HTML is in the page. */
const cv = (w, h, paint) => { paints.push({ w, h, paint }); return html`<canvas data-p="${paints.length - 1}" width="${w * 2}" height="${h * 2}" style="aspect-ratio:${w}/${h}"></canvas>`; };
const fig = (body, name, id, extra = '') => html`<figure>${body}<figcaption><strong>${name}</strong>${extra ? html`<small>${extra}</small> ` : ''}<code>${id}</code></figcaption></figure>`;
const icons = (kind, id) => html`<div class="states">${['normal', 'active', 'disabled'].map((s) => html`<div>${cv(56, 56, (g) => drawIcon(g, kind, id, 56, s))}${u(s)}</div>`)}</div>`;
const NAME = { mod: (i) => t(`mod.${i}`), inc: (i) => t(`inc.${i}`), res: (i) => t(`res.${i}`), mm: (i) => t(`mm.${i}`), tool: (i) => i, bp: (i) => t(`bp.${i}`), district: (i) => t(`district.${i}`), tier: (i) => t(`tier.${i}`) };
const list = (kind, ids, extra) => html`<div class="grid">${ids.map((i) => fig(icons(kind, i), NAME[kind](i), i, extra?.(i)))}</div>`;
const SOUNDS = ['click', 'deny', 'step', 'lock', 'discharge', 'resonance', 'coolant', 'vent', 'buffer', 'shield', 'shock', 'warning', 'install', 'tier', 'restore', 'fail', 'page'];

const SECTIONS = {
  live: () => html`<div class="live"><div class="view" id="view"><canvas id="bg"></canvas><canvas id="fx"></canvas></div><div class="ctl"><label>${u('tierN')}<input type="range" min="1" max="8" value="5" data-c="tier"></label><label>${u('hallN')}<input type="range" min="1" max="6" value="4" data-c="chapter"></label><label>${u('heat')}<input type="range" min="0" max="120" value="40" data-c="heat"></label><div>${['scan', 'dispatch', 'grow', 'vent', 'patch', 'shock', 'over'].map((k) => html`<button data-fx="${k}">${u(k)}</button>`)}</div><span class="muted">${u('resFx')}</span><div>${RESONANCES.map((r) => html`<button data-res="${r.id}">${t(`res.${r.id}`)}</button>`)}</div></div></div>`,
  palette: () => html`<div class="grid">${[...Object.entries(PAL), ...TIER_COLORS.map((c, i) => [`tier ${i + 1}`, c]), ...CHAPTER_COLORS.map((c, i) => [`district ${i + 1}`, c])].map(([k, c]) => html`<figure><div class="swatch" style="background:${c}"></div><figcaption><strong>${k}</strong><code>${c}</code></figcaption></figure>`)}</div>`,
  glyph: () => html`<div class="grid">${GLYPH_CODES.map((c) => fig(html`<div class="states">${['normal', 'active', 'disabled'].map((s) => html`<div>${cv(56, 56, (g) => { g.translate(28, 28); g.scale(1.45, 1.45); paintMedallion(g, c, s); })}${u(s)}</div>`)}</div>`, t(`glyph.${c}`), c, t(`glyph.${c}.d`)))}</div>`,
  res: () => list('res', ICON_IDS.res, (i) => RESONANCE_BY_ID[i].triple.map((g) => t(`glyph.${g}`)).join(', ')),
  tier: () => html`<div class="grid big">${TIER_COLORS.map((_, i) => fig(html`${cv(400, 330, (g) => { g.translate(200, 160); g.scale(0.5, 0.5); paintHousing(g, i + 1); for (let r = 0; r < 3; r += 1) paintRing(g, r); })}${icons('tier', i + 1)}`, t(`tier.${i + 1}`), `tier ${i + 1}`))}</div>`,
  ring: () => html`<div class="grid big">${RINGS.map((_, i) => fig(cv(360, 360, (g) => { g.translate(180, 180); g.scale(0.76, 0.76); paintRing(g, i); }), t(`ring.${RING_IDS[i]}`), RING_IDS[i]))}</div>`,
  mod: () => list('mod', ICON_IDS.mod), inc: () => list('inc', ICON_IDS.inc), bp: () => list('bp', BLUEPRINTS.map((n) => n.id), (i) => t(`bpb.${i[0]}`)), district: () => list('district', [1, 2, 3, 4, 5, 6]),
  hall: () => html`<div class="grid big">${[1, 2, 3, 4, 5, 6].map((n) => fig(cv(480, 270, (g) => { g.scale(0.3, 0.3); paintHall(g, n, 1600, 900); }), t(`chapter.${n}`), `hall ${n}`))}</div>`,
  map: () => html`<div class="grid big">${[['dark', 0], ['partial', 0.5], ['full', 1]].map(([k, v]) => fig(cv(500, 390, (g) => drawMap(g, 500, 390, { levels: Array(6).fill(v) })), u(k), `map ${v}`))}</div>`,
  mm: () => list('mm', ICON_IDS.mm, (i) => t(`mm.${i}.d`)), tool: () => list('tool', ICON_IDS.tool),
  ending: () => html`<div class="grid big">${ENDINGS.map((e) => fig(cv(480, 270, (g) => paintEnding(g, e, 480, 270)), t(`end.${e}`), e))}</div>`,
  sound: () => html`<p>${u('soundNote')}</p><div class="ctl"><div>${SOUNDS.map((s) => html`<button data-sound="${s}">${s}</button>`)}</div></div>`,
};
const audio = createAudio(() => ({ muted: false, volMaster: 80, volSfx: 80, volAmbience: 0 }));
let stage; const run = { ...createRun({ contractId: 'C6C', seed: 13 }), tier: 5, heat: 40, access: 17 }; let chapter = 4;
function mountStage() {
  stage?.stop(); stage = null; const v = document.getElementById('view'); if (!v) return; stage = new ReactorStage(document.getElementById('bg'), document.getElementById('fx')); stage.onHeat = () => {};
  const own = stage; const fit = () => { if (stage !== own) return; const w = v.clientWidth; const h = v.clientHeight; stage.resize({ w, h, cx: w / 2, cy: h * 0.49, scale: Math.min(w / 860, h / 640) }); }; fit(); stage.sync(run, { chapter }); stage.start(); new ResizeObserver(fit).observe(v);
}
const act = {
  scan() { const from = run.rings.map((r) => r.offset); const steps = [3, 5, 1]; run.phase = 'SELECT'; stage.sync(run); stage.playScan(from, steps, 1100, () => {}); run.rings.forEach((r, i) => { r.offset = (r.offset + steps[i]) % 8; }); },
  dispatch(id) { stage.skip(); const triple = id ? RESONANCE_BY_ID[id].triple : ['P', 'S', 'P']; run.phase = 'PREP'; stage.sync(run); stage.playDispatch(0, { ...projectTriple(run, triple), resonance: id ?? null, shock: 0, thermalDamage: 0 }, 900); },
  grow() { if (run.tier < 8) run.tier += 1; else run.tier = 1; document.querySelector('[data-c=tier]').value = run.tier; stage.sync(run); stage.playTier(900); }, vent() { stage.playVent(900); }, patch() { stage.playPatch(900); },
  shock() { stage.skip(); stage.playDispatch(1, { ...projectTriple(run, ['P', 'P', 'S']), resonance: null, shock: 6, absorbed: 2, shockDamage: 4, thermalDamage: 0 }, 900); }, over() { stage.skip(); stage.playDispatch(2, { ...projectTriple(run, ['P', 'A', 'A']), resonance: null, shock: 0, thermalDamage: 8 }, 900); },
};
function draw() {
  setLang(L ? 'tr' : 'en'); document.documentElement.lang = L ? 'tr' : 'en'; paints.length = 0; const show = only ? [only] : Object.keys(SECTIONS);
  document.getElementById('app').innerHTML = html`<header><h1>REACTOR <b>13</b> ${u('title')}</h1><nav>${Object.keys(SECTIONS).map((k) => html`<button data-s="${k}" aria-pressed="${String(only === k)}">${u(k)}</button>`)}</nav><button data-lang>${L ? 'English' : 'Türkçe'}</button></header><main><section><p style="margin:0">${u('note')}</p></section>${show.map((k) => html`<section id="s-${k}"><h2>${u(k)}</h2>${SECTIONS[k]()}</section>`)}</main>`.s;
  for (const c of document.querySelectorAll('canvas[data-p]')) { const { w, h, paint } = paints[c.dataset.p]; const g = c.getContext('2d'); g.scale(2, 2); g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); paint(g); g.restore(); }
  mountStage();
}
document.addEventListener('click', (e) => {
  audio.unlock(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('lang' in d) { L = 1 - L; draw(); } else if (d.s) { only = only === d.s ? null : d.s; draw(); scrollTo(0, 0); } else if (d.fx) act[d.fx](); else if (d.res) act.dispatch(d.res); else if (d.sound) audio.play(d.sound, d.sound === 'discharge' ? 4 : 0);
});
document.addEventListener('input', (e) => { const k = e.target.dataset.c; if (!k) return; const v = Number(e.target.value); if (k === 'chapter') chapter = v; else run[k] = v; stage.sync(run, { chapter }); });
document.fonts.load('700 25px "Barlow Condensed"').catch(() => {}).then(draw);
