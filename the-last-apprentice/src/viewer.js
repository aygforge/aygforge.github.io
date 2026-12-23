// Animation viewer: every hero, enemy, icon and scene exactly as the game draws them.
import { h, t, setLang, lang, ic, btn } from './ui/dom.js';
import { heroFrame, foeFrame, toCanvas, sceneOf, frame } from './render/cache.js';
import { HERO_ANIMS, HX, HY } from './render/hero.js';
import { EN_ANIMS } from './render/foes.js';
import { SCENE_W, SCENE_H, GROUND_Y } from './render/scenes.js';
import { ENEMIES, ENEMY, MUTATION_IDS } from './data/enemies.js';
import { STYLE_IDS } from './data/balance.js';
import { REGIONS, NODES } from './data/world.js';
import { GEAR } from './data/gear.js';
import { SKILLS, TREE } from './data/skills.js';
import { ACHIEVEMENTS } from './data/meta.js';
import { drawBook } from './render/book.js';
const V = { kind: 'hero', style: 'blade', T: 1, off: 'auto', foe: ENEMIES[0].id, phase: 0, mut: '', elite: false, anim: 'idle', scale: 3, speed: 1, play: true, i: 0, bg: 'r01_a' };
const X = { tr: { hero: 'Kahraman', foe: 'Düşman ve bosslar', icons: 'Simgeler', scene: 'Sahneler', book: 'Grimoire', gear: 'Donanım kademesi', phase: 'Evre', mut: 'Mutasyon', none: 'Yok', elite: 'Elit', scale: 'Büyütme', speed: 'Hız', prev: 'Önceki kare', next: 'Sonraki kare', play: 'Oynat', stop: 'Durdur', frame: 'Kare', all: 'Tüm kareler', bg: 'Zemin', off: 'Yan el' }, en: { hero: 'Hero', foe: 'Enemies and bosses', icons: 'Icons', scene: 'Scenes', book: 'Grimoire', gear: 'Gear tier', phase: 'Phase', mut: 'Mutation', none: 'None', elite: 'Elite', scale: 'Zoom', speed: 'Speed', prev: 'Previous frame', next: 'Next frame', play: 'Play', stop: 'Stop', frame: 'Frame', all: 'All frames', bg: 'Backdrop', off: 'Off hand' } }, w = (k) => X[lang()][k];
const AN = { idle: ['Bekleme', 'Idle'], walk: ['Yürüme', 'Walk'], attack: ['Saldırı', 'Attack'], hit: ['İsabet alma', 'Hit'], cast: ['Büyü', 'Cast'], skill: ['Beceri', 'Skill'], defeat: ['Yenilgi', 'Defeat'], victory: ['Zafer', 'Victory'], retreat: ['Geri çekilme', 'Retreat'], block: ['Blok', 'Block'], move: ['Yürüme', 'Move'], hurt: ['İsabet alma', 'Hurt'], death: ['Yenilme', 'Death'] }, anName = (a) => (AN[a] ? AN[a][lang() === 'en' ? 1 : 0] : a);
let cv, strip, info, side, last = 0, acc = 0;
const list = () => (V.kind === 'hero' ? HERO_ANIMS : EN_ANIMS), N = () => list()[V.anim] || 1;
function get(i) {
  if (V.kind === 'hero') { const T = V.T, off = V.off === 'none' ? null : { type: V.off === 'auto' ? (V.style === 'blade' ? 'shield' : 'focus') : V.off, T }; const f = heroFrame({ style: V.style, main: T, off: V.style === 'bow' ? null : off, head: T, body: T, legs: T, boots: T, charm: T, ring: T }, V.anim, (i + 0.1) / N()); return { im: f.im, x: HX, y: HY }; }
  const f = foeFrame(V.foe, V.anim, (i + 0.1) / N(), { boss: ENEMY[V.foe].kind !== 'normal', phase: V.phase, mut: V.mut || null, elite: V.elite }); return { im: f.im, x: f.gx, y: f.gy };
}
function draw() {
  const x = cv.getContext('2d'), k = V.scale, W = cv.width, H = cv.height; x.imageSmoothingEnabled = false; x.fillStyle = '#1b1430'; x.fillRect(0, 0, W, H);
  if (V.kind === 'scene' || V.bg) { const s = sceneOf(V.bg || 'hub'), q = V.kind === 'scene' ? W / SCENE_W : k; const g = H - 24 - 0, oy = V.kind === 'scene' ? (H - SCENE_H * q) / 2 : g - GROUND_Y * q; for (const l of s.layers) x.drawImage(l.im || l.c || l, V.kind === 'scene' ? 0 : W / 2 - 200 * q, oy, SCENE_W * q, SCENE_H * q); }
  if (V.kind === 'scene') return; if (V.kind === 'book') { const g = frame('vb' + (V.i % 12), () => { const p = drawBook((V.i % 12) / 12); return { im: toCanvas(p), b: p.w * p.h * 4 }; }).im; x.drawImage(g, W / 2 - g.width * k / 2, H / 2 - g.height * k / 2, g.width * k, g.height * k); return; }
  const f = get(V.i % N()); if (V.kind === 'foe') { x.save(); x.translate(W / 2, 0); x.drawImage(f.im, -f.x * k, H - 24 - f.y * k, f.im.width * k, f.im.height * k); x.restore(); } else x.drawImage(f.im, W / 2 - f.x * k, H - 24 - f.y * k, f.im.width * k, f.im.height * k); info.textContent = w('frame') + ' ' + (V.i % N() + 1) + '/' + N();
}
const sel = (l, v, o, fn) => h('label.fld', h('span', l), h('select', { onchange: (e) => { fn(e.target.value); build(); } }, o.map(([a, b]) => h('option', { value: a, selected: String(a) === String(v) }, b)))), tg = (l, on, fn) => h('button.chipb', { 'aria-pressed': String(on), onclick: () => { fn(); build(); } }, l);
function build() {
  if (V.kind === 'hero' || V.kind === 'foe') { if (!list()[V.anim]) V.anim = 'idle'; } V.i = 0; document.title = 'The Last Apprentice · Animation Viewer';
  const c = [h('div.row.wrap', ['hero', 'foe', 'scene', 'icons', 'book'].map(k => tg(w(k), V.kind === k, () => { V.kind = k; V.scale = k === 'foe' && ENEMY[V.foe].kind !== 'normal' ? 2 : 3; }))), h('div.row', tg('Türkçe', lang() === 'tr', () => setLang('tr')), tg('English', lang() === 'en', () => setLang('en')))];
  if (V.kind === 'hero') c.push(sel(t('slot.main'), V.style, STYLE_IDS.map(s => [s, t('style.' + s)]), v => { V.style = v; }), sel(w('gear'), V.T, REGIONS.map(r => [r.n, r.n + ' · ' + t('region.r' + r.n)]), v => { V.T = +v; }), sel(w('off'), V.off, [['auto', '✓'], ['none', w('none')]], v => { V.off = v; }));
  if (V.kind === 'foe') c.push(sel(w('foe'), V.foe, ENEMIES.map(e => [e.id, e.r + ' · ' + t('enemy.' + e.id) + (e.kind !== 'normal' ? ' (' + t(e.kind === 'mini' ? 'u.mini' : 'u.boss') + ')' : '')]), v => { V.foe = v; V.phase = 0; V.scale = ENEMY[v].kind !== 'normal' ? 2 : 3; }), sel(w('phase'), V.phase, [0, 1, 2].map(i => [i, i + 1]), v => { V.phase = +v; }), sel(w('mut'), V.mut, [['', w('none')], ...MUTATION_IDS.map(m => [m, t('mut.' + m)])], v => { V.mut = v; }), h('div.row', tg(w('elite'), V.elite, () => { V.elite = !V.elite; })));
  if (V.kind === 'hero' || V.kind === 'foe') c.push(h('div.row.wrap', Object.keys(list()).map(a => tg(anName(a), V.anim === a, () => { V.anim = a; }))));
  if (V.kind !== 'icons') c.push(sel(w('bg'), V.bg, [...(V.kind === 'scene' ? [] : [['', w('none')]]), ['hub', t('node.hub')], ...NODES.map(n => [n.id, n.r + ' · ' + t('node.' + n.id)])], v => { V.bg = v; }));
  if (V.kind !== 'icons' && V.kind !== 'scene') c.push(sel(w('scale'), V.scale, [1, 2, 3, 4, 5].map(i => [i, i + '×']), v => { V.scale = +v; }), sel(w('speed'), V.speed, [0.25, 0.5, 1, 2].map(i => [i, i + '×']), v => { V.speed = +v; }), h('div.row.wrap', btn(V.play ? w('stop') : w('play'), () => { V.play = !V.play; build(); }, { cls: 'gold' }), btn('−1', () => { V.play = false; V.i = V.i + N() - 1; draw(); }, { 'aria-label': w('prev') }), btn('+1', () => { V.play = false; V.i++; draw(); }, { 'aria-label': w('next') })));
  side.replaceChildren(...c); strip.replaceChildren(); cv.hidden = V.kind === 'icons'; info.hidden = !(V.kind === 'hero' || V.kind === 'foe');
  if (V.kind === 'icons') { const G = [[t('coll.gear') + ' · 88', GEAR.map(g => ['g:' + g.id, t('gear.' + g.id)])], [t('sub.skills') + ' · 24', SKILLS.map(s => ['s:' + s.id, t('skill.' + s.id)])], [t('sub.tree') + ' · 90', TREE.map(n => ['n:' + n.id, t('tree.' + n.id)])], [t('sub.ach') + ' · 40', ACHIEVEMENTS.map(a => ['a:' + a.id, t('ach.' + a.id)])]]; for (const [n, l] of G) strip.append(h('h3', n), h('div.vic', l.map(([k, s]) => h('div', { title: s }, ic(k, 1.5), h('small', s))))); return; }
  if (V.kind === 'hero' || V.kind === 'foe') { strip.append(h('h3', w('all') + ' · ' + anName(V.anim))); const r = h('div.vst'); for (let i = 0; i < N(); i++) { const f = get(i), c2 = document.createElement('canvas'); c2.width = f.im.width; c2.height = f.im.height; c2.getContext('2d').drawImage(f.im, 0, 0); c2.className = 'ic'; r.append(h('div', c2, h('small', i + 1))); } strip.append(r); } draw();
}
function tick(n) { requestAnimationFrame(tick); const dt = Math.min(0.1, (n - last) / 1000); last = n; if (!V.play || V.kind === 'icons' || V.kind === 'scene') return; acc += dt * 10 * V.speed; if (acc >= 1) { acc -= 1; V.i++; draw(); } }
setLang((navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en'); cv = h('canvas.vcv', { width: '900', height: '420' }); strip = h('div.vstrip'); info = h('div.vinfo'); side = h('aside.vside'); document.getElementById('root').append(h('div.viewer', side, h('main.vmain', h('h2', 'The Last Apprentice · Animation Viewer'), cv, info, strip))); build(); requestAnimationFrame(tick);
