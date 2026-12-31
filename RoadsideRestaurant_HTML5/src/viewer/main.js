// AssetViewer: oyunla aynı üreticileri kullanan inceleme aracı.
import { REGISTRY, assetIds, asset, requiredIds, SEASON_IDS } from '../art/registry.js';
import { toCanvas } from '../render/sprites.js';
import { ambientAt } from '../render/renderer.js';
import { frame } from '../art/ui.js';
import { nameOf, lacking } from './names.js';
import { dupes } from '../i18n/index.js';

const T = {
  tr: { title: 'Varlık Görüntüleyici', all: 'Tümü', search: 'Kimlik ya da ad ara', found: 'varlık', season: 'Mevsim', weather: 'Hava', light: 'Işık', zoom: 'Yakınlık', bg: 'Zemin', anim: 'Animasyon', dir: 'Yön', variant: 'Çeşit', state: 'Durum', rot: 'Dönüş', play: 'Oynat', pause: 'Durdur', prev: 'Önceki kare', next: 'Sonraki kare', overlay: 'Çarpışma, pivot ve bağlantı', png: 'Kareyi PNG indir', sheet: 'Tüm kareleri indir', contact: 'Listenin tablosunu indir', report: 'Kapsam raporu', meta: 'Bilgi', size: 'Boyut', frames: 'Kare', fps: 'Hız', pivot: 'Pivot', foot: 'Taban', seed: 'Tohum', solid: 'Katı', yes: 'evet', no: 'hayır', none: 'Bu aramaya uyan varlık yok', close: 'Kapat', running: 'Bütün görseller üretiliyor', ok: 'Eksik, boş ya da yinelenen görsel yok.', need: 'Veri kayıtlarının istediği', have: 'Kayıtlı', gen: 'Üretilen', miss: 'Eksik', empty: 'Boş', dup: 'Birebir aynı', noname: 'Adsız', opaque: 'Tam opak', secs: 'Süre', lang: 'English' },
  en: { title: 'Asset Viewer', all: 'All', search: 'Search id or name', found: 'assets', season: 'Season', weather: 'Weather', light: 'Light', zoom: 'Zoom', bg: 'Backdrop', anim: 'Animation', dir: 'Direction', variant: 'Variant', state: 'State', rot: 'Rotation', play: 'Play', pause: 'Pause', prev: 'Previous frame', next: 'Next frame', overlay: 'Collider, pivot and anchors', png: 'Download frame PNG', sheet: 'Download all frames', contact: 'Download list sheet', report: 'Coverage report', meta: 'Details', size: 'Size', frames: 'Frames', fps: 'Speed', pivot: 'Pivot', foot: 'Footprint', seed: 'Seed', solid: 'Solid', yes: 'yes', no: 'no', none: 'No asset matches this search', close: 'Close', running: 'Generating every sprite', ok: 'No missing, empty or duplicate sprites.', need: 'Required by data', have: 'Registered', gen: 'Generated', miss: 'Missing', empty: 'Empty', dup: 'Identical', noname: 'Unnamed', opaque: 'Fully opaque', secs: 'Time', lang: 'Türkçe' },
};
const V = { tr: { spring: 'İlkbahar', summer: 'Yaz', autumn: 'Sonbahar', winter: 'Kış', sunny: 'Güneşli', cloudy: 'Bulutlu', rain: 'Yağmur', fog: 'Sis', snow: 'Kar', none: 'Işıksız', morning: 'Sabah', noon: 'Öğle', dusk: 'Akşam', night: 'Gece', checker: 'Dama', dark: 'Koyu', paper: 'Kâğıt', grass: 'Çim', d: 'Ön', u: 'Arka', r: 'Sağ', l: 'Sol' }, en: { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter', sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain', fog: 'Fog', snow: 'Snow', none: 'Unlit', morning: 'Morning', noon: 'Noon', dusk: 'Dusk', night: 'Night', checker: 'Checker', dark: 'Dark', paper: 'Paper', grass: 'Grass', d: 'Front', u: 'Back', r: 'Right', l: 'Left' } };
const CAT = { item: ['Malzeme', 'Items'], seed: ['Tohum', 'Seeds'], crop: ['Ekin', 'Crops'], fish: ['Balık', 'Fish'], dish: ['Yemek', 'Dishes'], plate: ['Tabak', 'Plates'], batch: ['Parti kabı', 'Batch pots'], furniture: ['Mobilya', 'Furniture'], station: ['Tezgâh', 'Stations'], indoor: ['İç mekân', 'Indoor'], outdoor: ['Dış mekân', 'Outdoor'], nature: ['Doğa', 'Nature'], building: ['Bina', 'Buildings'], character: ['Karakter', 'Characters'], portrait: ['Portre', 'Portraits'], ui: ['Simge', 'Icons'], event: ['Olay', 'Events'], cup: ['Festival', 'Festivals'], quest: ['İlan', 'Quests'], ach: ['Başarı', 'Achievements'], badge: ['Bölüm nişanı', 'Chapter badges'], frame: ['Çerçeve', 'Frames'], logo: ['Logo', 'Logos'], fx: ['Efekt', 'Effects'], terrain: ['Zemin', 'Terrain'] };
const el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) if (v === undefined || v === null || v === false) continue; else if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (n in e && n !== 'list') e[n] = v; else e.setAttribute(n, v); e.append(...k.flat().filter((x) => x !== null && x !== undefined)); return e; };
const S = { lang: /^tr/i.test(navigator.language || 'tr') ? 'tr' : 'en', cat: 'all', q: '', id: 'char.player', season: 'spring', weather: 'sunny', light: 'none', zoom: 8, bg: 'checker', anim: 'walk', dir: 'd', v: 0, st: 0, rot: 0, play: true, f: 0, over: true };
const ids = assetIds(), names = new Map(ids.map((i) => [i, nameOf(i)])), cats = [...new Set(ids.map((i) => asset(i).category))];
const L = (k) => T[S.lang][k], nm = (id) => names.get(id)[S.lang === 'tr' ? 0 : 1], cn = (c) => (CAT[c] || [c, c])[S.lang === 'tr' ? 0 : 1];
const MIN = { none: 0, morning: 500, noon: 780, dusk: 1100, night: 1300 };
const fold = (s) => s.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const list = () => { const q = fold(S.q.trim()); return ids.filter((i) => (S.cat === 'all' || asset(i).category === S.cat) && (!q || fold(i).includes(q) || names.get(i).some((n) => fold(n).includes(q)))); };
const opts = (a, f) => ({ f, season: S.season, weather: S.weather, night: S.light === 'dusk' || S.light === 'night', v: S.v, st: S.st, rot: S.rot, anim: S.anim, dir: S.dir, lang: S.lang, snow: S.season === 'winter' });
const nFrames = (a) => (a.category === 'character' ? a.anims[S.anim] : a.category === 'furniture' || a.category === 'station' ? (S.st === 1 ? a.frames : 1) : a.frames);
const fpsOf = (a) => (a.category === 'character' ? a.animFps[S.anim] : a.fps || 4);
const gen = (id, f) => asset(id).gen(opts(asset(id), f));
const thumbs = new Map();
function thumb(id) { const k = `${id}|${S.season}|${S.light === 'night' || S.light === 'dusk'}`; let u = thumbs.get(k); if (!u) { u = toCanvas(asset(id).gen({ season: S.season, night: S.light === 'night' || S.light === 'dusk', lang: S.lang })).toDataURL(); thumbs.set(k, u); } return u; }
const save = (cv, name) => cv.toBlob((b) => { const a = el('a', { href: URL.createObjectURL(b), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');

const root = document.getElementById('app'); let view, grid, stage, info, controls, frameLab, cur = null, io;
function seg(label, key, items, on) { return el('div', { className: 'ctl' }, el('span', { id: 'l-' + key }, label), el('div', { className: 'seg', role: 'group', 'aria-labelledby': 'l-' + key }, items.map(([v, l]) => el('button', { type: 'button', className: S[key] === v ? 'on' : '', 'aria-pressed': String(S[key] === v), onclick: () => { S[key] = v; if (on) on(); refresh(); } }, l)))); }
function sel(label, key, items) { const s = el('select', { onchange: (e) => { S[key] = e.target.value; refresh(true); } }, items.map(([v, l]) => el('option', { value: v, selected: S[key] === v }, l))); return el('label', { className: 'ctl' }, el('span', {}, label), s); }
function layout() {
  document.title = L('title'); document.documentElement.lang = S.lang;
  const names2 = (a) => a.map((k) => [k, V[S.lang][k]]);
  const p = frame('paper').scale(2); document.documentElement.style.setProperty('--paper', `url(${toCanvas(p).toDataURL()})`);
  grid = el('div', { className: 'grid', role: 'listbox', 'aria-label': L('title') }); stage = el('canvas', { className: 'stage' }); info = el('dl', { className: 'info' }); controls = el('div', { className: 'controls' }); frameLab = el('output', { className: 'flab' });
  const cntr = el('span', { className: 'count' });
  view = { cntr };
  root.replaceChildren(
    el('header', {}, el('h1', {}, 'Roadside Restaurant', el('small', {}, L('title'))), el('input', { type: 'search', placeholder: L('search'), 'aria-label': L('search'), value: S.q, oninput: (e) => { S.q = e.target.value; fill(); } }), el('select', { 'aria-label': L('all'), onchange: (e) => { S.cat = e.target.value; fill(); } }, [['all', `${L('all')} (${ids.length})`], ...cats.map((c) => [c, `${cn(c)} (${ids.filter((i) => asset(i).category === c).length})`])].map(([v, l]) => el('option', { value: v, selected: S.cat === v }, l))), sel(L('season'), 'season', names2(SEASON_IDS)), sel(L('weather'), 'weather', names2(['sunny', 'cloudy', 'rain', 'fog', 'snow'])), sel(L('light'), 'light', names2(['none', 'morning', 'noon', 'dusk', 'night'])), el('button', { type: 'button', className: 'btn', onclick: report }, L('report')), el('button', { type: 'button', className: 'btn', onclick: () => { S.lang = S.lang === 'tr' ? 'en' : 'tr'; layout(); } }, L('lang'))),
    el('main', {}, el('section', { className: 'left' }, el('div', { className: 'bar' }, cntr, el('button', { type: 'button', className: 'btn', onclick: contact }, L('contact'))), grid), el('section', { className: 'right' }, el('div', { className: 'stagebox' }, stage), el('div', { className: 'play' }, el('button', { type: 'button', className: 'btn', 'aria-label': L('prev'), onclick: () => step(-1) }, '◀'), el('button', { type: 'button', className: 'btn', id: 'pp', onclick: () => { S.play = !S.play; pp(); } }), el('button', { type: 'button', className: 'btn', 'aria-label': L('next'), onclick: () => step(1) }, '▶'), frameLab, el('button', { type: 'button', className: 'btn', onclick: () => save(toCanvas(gen(S.id, S.f)), `${S.id}.png`) }, L('png')), el('button', { type: 'button', className: 'btn', onclick: sheet }, L('sheet'))), controls, info)));
  pp(); fill(); pick(S.id);
}
const pp = () => { document.getElementById('pp').textContent = S.play ? L('pause') : L('play'); };
const step = (d) => { S.play = false; pp(); const n = nFrames(asset(S.id)); S.f = (S.f + d + n) % n; draw(); };
function fill() {
  const l = list(); view.cntr.textContent = `${l.length} ${L('found')}`; if (io) io.disconnect(); grid.scrollTop = 0;
  io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); const im = e.target.querySelector('img'); im.src = thumb(e.target.dataset.id); } }, { root: grid, rootMargin: '300px' });
  grid.replaceChildren(...(l.length ? l.map((id) => { const b = el('button', { type: 'button', className: 'cell' + (id === S.id ? ' on' : ''), role: 'option', 'aria-selected': String(id === S.id), onclick: () => pick(id) }, el('img', { alt: '' }), el('b', {}, nm(id)), el('code', {}, id)); b.dataset.id = id; io.observe(b); return b; }) : [el('p', { className: 'none' }, L('none'))]));
}
function pick(id) { S.id = id; S.f = 0; S.st = 0; S.rot = 0; S.v = 0; const p = gen(id, 0); S.zoom = [12, 8, 6, 4, 3, 2, 1].find((z) => (p.w + 24) * z <= 560 && (p.h + 24) * z <= 380) || 1; grid.querySelectorAll('.cell').forEach((c) => { const on = c.dataset.id === id; c.classList.toggle('on', on); c.setAttribute('aria-selected', String(on)); }); refresh(); }
function refresh(th = false) {
  const a = asset(S.id); if (S.f >= nFrames(a)) S.f = 0; if (th) { grid.querySelectorAll('.cell').forEach((c) => { const i = c.querySelector('img'); if (i.src) { i.removeAttribute('src'); io.observe(c); } }); }
  const n = (k) => Array.from({ length: k }, (_, i) => [i, String(i + 1)]);
  controls.replaceChildren(...[
    seg(L('zoom'), 'zoom', [1, 2, 3, 4, 6, 8, 12].map((z) => [z, z + '×'])), seg(L('bg'), 'bg', ['checker', 'grass', 'paper', 'dark'].map((k) => [k, V[S.lang][k]])),
    a.category === 'character' ? seg(L('anim'), 'anim', Object.keys(a.anims).map((k) => [k, k]), () => { S.f = 0; }) : null, a.category === 'character' ? seg(L('dir'), 'dir', ['d', 'u', 'r', 'l'].map((k) => [k, V[S.lang][k]])) : null,
    a.category === 'character' && a.id !== 'char.player' && !/char\.(ada|cem|miray|boran|iris|nuri|sela|rami|deniz|vera|mina|oren|lale|teo)/.test(a.id) ? seg(L('variant'), 'v', n(12)) : null,
    a.category === 'furniture' && a.frames === 1 ? seg(L('rot'), 'rot', n(4)) : null, a.category === 'station' || (a.category === 'furniture' && a.frames > 1) ? seg(L('state'), 'st', n(a.id === 'furn.hearth' ? 4 : 3), () => { S.f = 0; }) : null,
    el('button', { type: 'button', className: 'btn tog' + (S.over ? ' on' : ''), 'aria-pressed': String(S.over), onclick: () => { S.over = !S.over; refresh(); } }, L('overlay'))].filter(Boolean));
  const p = gen(S.id, S.f), R = (k, v) => [el('dt', {}, k), el('dd', {}, String(v))];
  info.replaceChildren(...[R('ID', a.id), R('TR / EN', names.get(a.id).join(' / ')), R(L('size'), `${p.w} × ${p.h} px`), R(L('frames'), nFrames(a)), R(L('fps'), `${fpsOf(a)} fps`), R(L('pivot'), piv(a, p).join(', ')), R(L('foot'), a.footprint ? a.footprint.join(' × ') : '–'), R(L('solid'), a.solid ? L('yes') : L('no')), R(L('seed'), a.seed)].flat());
  draw();
}
const piv = (a, p) => a.pivot || (p.ax !== undefined ? [p.ax, p.ay] : [p.w >> 1, p.h]);
function draw() {
  const a = asset(S.id), p = gen(S.id, S.f), z = S.zoom, pad = 12, W = (p.w + pad * 2) * z, H = (p.h + pad * 2) * z; stage.width = W; stage.height = H; const x = stage.getContext('2d'); x.imageSmoothingEnabled = false;
  if (S.bg === 'checker') { for (let j = 0; j < H; j += 16) for (let i = 0; i < W; i += 16) { x.fillStyle = ((i + j) / 16) & 1 ? '#d9cfc0' : '#eee6d8'; x.fillRect(i, j, 16, 16); } } else { x.fillStyle = { grass: { spring: '#8aa860', summer: '#84a34f', autumn: '#a3985a', winter: '#dfe6ea' }[S.season], paper: '#f8ecd0', dark: '#241d2b' }[S.bg]; x.fillRect(0, 0, W, H); }
  const c = toCanvas(p); x.drawImage(c, pad * z, pad * z, p.w * z, p.h * z);
  if (S.light !== 'none') { const q = ambientAt(MIN[S.light], S.season, S.weather, false); x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${q.map(Math.round).join(',')})`; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
  if (S.over) {
    const [px, py] = piv(a, p), X = (pad + px) * z, Y = (pad + py) * z; x.lineWidth = 1; x.strokeStyle = '#3f6fae'; x.strokeRect(pad * z + 0.5, pad * z + 0.5, p.w * z - 1, p.h * z - 1);
    if (a.cells) { x.fillStyle = 'rgba(200,60,50,.22)'; x.strokeStyle = '#c03c32'; for (const [cx, cy, cw, ch] of a.cells) { x.fillRect((pad + cx) * z, (pad + cy) * z, cw * z, ch * z); x.strokeRect((pad + cx) * z + 0.5, (pad + cy) * z + 0.5, cw * z - 1, ch * z - 1); } } else if (a.footprint) { const [fw, fh] = a.footprint; const fx = a.category === 'building' || p.ax !== undefined ? X : X - (fw * 16 * z) / 2, fy = p.footY !== undefined ? (pad + p.footY) * z - fh * 16 * z : Y - fh * 16 * z; x.fillStyle = 'rgba(200,60,50,.22)'; x.strokeStyle = '#c03c32'; x.fillRect(fx, fy, fw * 16 * z, fh * 16 * z); x.strokeRect(fx + 0.5, fy + 0.5, fw * 16 * z - 1, fh * 16 * z - 1); }
    x.strokeStyle = '#111'; x.lineWidth = 3; x.beginPath(); x.moveTo(X - 7, Y); x.lineTo(X + 7, Y); x.moveTo(X, Y - 7); x.lineTo(X, Y + 7); x.stroke(); x.strokeStyle = '#ffd24a'; x.lineWidth = 1; x.stroke();
    if (a.anchors) for (const [k, q] of Object.entries(a.anchors)) { const v = Array.isArray(q) ? q : q[S.dir]; if (!v) continue; x.fillStyle = '#39b36b'; x.fillRect((pad + v[0]) * z - 3, (pad + v[1]) * z - 3, 7, 7); x.font = '12px system-ui'; x.fillStyle = '#0d3a20'; x.fillText(k, (pad + v[0]) * z + 6, (pad + v[1]) * z + 4); }
  }
  frameLab.textContent = `${S.f + 1} / ${nFrames(a)}`;
}
function sheet() {
  const a = asset(S.id), rows = a.category === 'character' ? Object.keys(a.anims).flatMap((an) => ['d', 'u', 'r', 'l'].map((dir) => Array.from({ length: a.anims[an] }, (_, f) => a.gen({ ...opts(a, f), anim: an, dir })))) : [Array.from({ length: a.frames }, (_, f) => a.gen({ ...opts(a, f), st: a.frames > 1 && (a.category === 'furniture' || a.category === 'station') ? 1 : S.st }))];
  const w = Math.max(...rows.flat().map((p) => p.w)), hh = Math.max(...rows.flat().map((p) => p.h)), c = el('canvas', { width: w * Math.max(...rows.map((r) => r.length)), height: hh * rows.length }), x = c.getContext('2d'); rows.forEach((r, j) => r.forEach((p, i) => x.drawImage(toCanvas(p), i * w, j * hh))); save(c, `${S.id}_sheet.png`);
}
function contact() {
  const l = list(); if (!l.length) return; const im = l.map((id) => toCanvas(asset(id).gen({ season: S.season, lang: S.lang }))), cell = Math.min(176, Math.max(64, ...im.map((c) => Math.max(c.width, c.height)))), cw = cell + 16, ch = cell + 30, n = Math.max(1, Math.min(l.length, Math.floor(1600 / cw))), c = el('canvas', { width: n * cw, height: Math.ceil(l.length / n) * ch }), x = c.getContext('2d'); x.fillStyle = '#f8ecd0'; x.fillRect(0, 0, c.width, c.height); x.font = '10px system-ui'; x.textAlign = 'center'; x.imageSmoothingEnabled = false;
  im.forEach((q, i) => { const k = Math.min(1, cell / Math.max(q.width, q.height)), z = k < 1 ? k : Math.max(1, Math.min(3, Math.floor(cell / Math.max(q.width, q.height)))), X = (i % n) * cw + cw / 2, Y = Math.floor(i / n) * ch; x.drawImage(q, Math.round(X - (q.width * z) / 2), Math.round(Y + 6 + (cell - q.height * z) / 2), q.width * z, q.height * z); x.fillStyle = '#3b2a28'; x.fillText(l[i], X, Y + cell + 20, cw - 4); }); save(c, `contact_${S.cat}.png`);
}
export function coverage() {
  const t0 = performance.now(), req = requiredIds(), miss = [...new Set(req.filter((i) => !REGISTRY.has(i)))], seen = new Map(), dup = [], empty = []; let n = 0, err = [];
  for (const id of ids) { const a = asset(id); let p; try { p = a.gen({}); } catch (e) { err.push(id + ': ' + e.message); continue; } n++; let hh = p.w * 31 + p.h, on = 0; for (let i = 0; i < p.d.length; i++) { const v = p.d[i]; if (v >>> 24) on++; hh = (Math.imul(hh, 16777619) ^ v) >>> 0; } if (!on) empty.push(id); const k = hh + ':' + p.w + 'x' + p.h; if (seen.has(k)) dup.push(`${seen.get(k)} = ${id}`); else seen.set(k, id); }
  return { required: new Set(req).size, registered: ids.length, generated: n, missing: miss, empty, duplicate: dup, errors: err, unnamed: [...new Set(lacking)], i18nDupes: dupes, ms: Math.round(performance.now() - t0) };
}
function report() {
  const d = el('dialog', { onclose: () => d.remove() }, el('p', {}, L('running'))); document.body.append(d); d.showModal();
  setTimeout(() => { const r = coverage(), bad = r.missing.length + r.empty.length + r.duplicate.length + r.errors.length + r.unnamed.length, R = (k, v) => [el('dt', {}, k), el('dd', {}, String(v))], det = [...r.missing, ...r.empty, ...r.duplicate, ...r.errors, ...r.unnamed]; d.replaceChildren(el('h2', {}, L('report')), el('p', { className: bad ? 'bad' : 'good' }, bad ? det.join('\n') : L('ok')), el('dl', { className: 'info' }, [R(L('need'), r.required), R(L('have'), r.registered), R(L('gen'), r.generated), R(L('miss'), r.missing.length), R(L('empty'), r.empty.length), R(L('dup'), r.duplicate.length), R(L('noname'), r.unnamed.length), R(L('secs'), r.ms + ' ms')].flat()), el('button', { type: 'button', className: 'btn', onclick: () => d.close() }, L('close'))); }, 60);
}
let acc = 0, last = 0;
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(200, t - last); last = t; if (!S.play || document.hidden) return; const a = asset(S.id), n = nFrames(a); if (n < 2) return; acc += dt; const k = 1000 / fpsOf(a); if (acc >= k) { acc %= k; S.f = (S.f + 1) % n; draw(); } }
layout(); requestAnimationFrame(loop); globalThis.assetCoverage = coverage;
