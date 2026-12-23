'use strict';
/* =====================================================================
   town_map.js : kasaba mini haritası
   Gerçek kasaba çizimi iki sıra halinde küçültülür; bir yere, kişiye ya da boş yola dokununca
   karakter oraya kendiliğinden koşar. Yön düğmeleri yürüyüşü her an iptal eder.
   ===================================================================== */
const TownMap = (() => {
  const T = Game.scenes.Town;
  const RUN = 240, SPLIT = 1590, TOP = TOWN_GROUND - 190, SRC_H = 232, PEOPLE = ['ali', 'efe', 'mert', 'elif'];
  const ROWS = [[0, SPLIT], [SPLIT, TOWN_W]];
  const doorX = d => d.id === 'efe' ? T.efeX : d.x;
  let art = { key: null, urls: [] };

  /* sıra görselleri: kasaba çiziminin kendisi (mevsim / proje değişince yenilenir) */
  function rowUrls() {
    const main = townArt(World.season()).main, key = main;
    if (art.key === key) return art.urls;
    const urls = ROWS.map(([a, b]) => {
      const c = document.createElement('canvas'); c.width = 800; c.height = Math.round(800 * SRC_H / (b - a));
      const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, c.height);
      gr.addColorStop(0, '#8fc3dd'); gr.addColorStop(1, '#dcecf0'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
      const k = c.width / (b - a), wx = Math.max(a, TOWN_WATER_X - 60);
      if (wx < b) { g.fillStyle = '#3f86a8'; g.fillRect((wx - a) * k, (TOWN_GROUND - TOP + 4) * k, c.width, c.height); }
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(main, a, TOP, b - a, SRC_H, 0, 0, c.width, c.height);
      return c.toDataURL('image/png');
    });
    art = { key, urls }; return urls;
  }
  /* işaretler birbirine binmesin: yüzde konumları en az `gap` kadar açılır, sıra sınırında kalır */
  function spread(list, gap) {
    list.sort((p, q) => p.at - q.at); const half = gap / 2;
    list.forEach((p, i) => { p.pos = Math.max(p.at, i ? list[i - 1].pos + gap : half); });
    for (let i = list.length - 1, lim = 100 - half; i >= 0; i--) { if (list[i].pos > lim) list[i].pos = lim; lim = list[i].pos - gap; }
    return list;
  }
  const inRow = ([a, b], x) => x >= a && x < b;
  const pct = ([a, b], x) => (x - a) / (b - a) * 100;
  function rowHtml(row, i) {
    const p = T.p, all = TOWN_DOORS.filter(d => inRow(row, doorX(d))).map(d => ({ d, at: pct(row, doorX(d)) }));
    const here = T.near, places = spread(all.filter(o => !PEOPLE.includes(o.d.id)), 12.3), people = spread(all.filter(o => PEOPLE.includes(o.d.id)), 7);
    const go = d => `data-a="mapGo" data-id="${esc(d.id)}" aria-label="${esc(d.name)}" title="${esc(d.name)}"`;
    const me = inRow(row, p.x) ? `<span class="tmme" style="left:${pct(row, p.x).toFixed(2)}%"><img class="pix" src="${portraitUrl(S.player, 1)}" alt=""><b>${esc(_t('map.you'))}</b></span>` : '';
    return `<div class="tmrow"><div class="tmart" data-tmrow="${i}" style="background-image:url(${rowUrls()[i]});aspect-ratio:${row[1] - row[0]}/${SRC_H}">
      ${people.map(o => `<button class="tmwho" ${go(o.d)} style="left:${o.pos.toFixed(2)}%"><img class="pix" src="${portraitUrl(NPCS[o.d.id].look, 1)}" alt=""></button>`).join('')}${me}</div>
      <div class="tmpins">${places.map(o => `<button class="tmpin ${here === o.d ? 'on' : ''}" ${go(o.d)} style="left:${o.pos.toFixed(2)}%">${img(o.d.icon, 1, 'ic')}<span>${esc(o.d.name)}</span></button>`).join('')}</div></div>`;
  }
  UI.P.TownMap = function () {
    return { title: _t('map.title'), icon: 'map', cls: 'wide tmap', html: `<p class="small tmhint">${esc(_t('map.hint'))}</p>${ROWS.map(rowHtml).join('')}` };
  };

  /* koşma: hedefe varınca durur; hareketli kişi (iskeledeki balıkçılar) hedefse konumu izlenir */
  function run(x, who) { UI.closePanel(); T.move = 0; T.walkTo(x); T.run = RUN; T.follow = who || null; Sound.sfx('step'); }
  UI.A.mapGo = d => {
    if (Game.sceneName !== 'Town' || !T.p) return;
    const to = TOWN_DOORS.find(o => o.id === d.id); if (to) run(doorX(to), PEOPLE.includes(to.id) ? to : null);
  };
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('.tmart'); if (!el || e.target.closest('button') || Game.sceneName !== 'Town' || UI.panel !== 'TownMap') return;
    const row = ROWS[+el.dataset.tmrow], r = el.getBoundingClientRect();
    run(row[0] + clamp((e.clientX - r.left) / r.width, 0, 1) * (row[1] - row[0]));
  });
  { const _u = T.update.bind(T); T.update = function (dt) { if (this.follow && this.target != null) this.target = doorX(this.follow); _u(dt); if (this.target == null) { this.run = 0; this.follow = null; } }; }
  { const _e = T.enter.bind(T); T.enter = function (prm) { this.run = 0; this.follow = null; _e(prm); }; }
  /* hedef işareti: karakter koşarken varış noktasında zıplayan ok */
  { const _r = T.render.bind(T); T.render = function (g, dt) {
    _r(g, dt); if (!this.run || this.target == null) return;
    const x = Math.round(this.target - this.cam), y = TOWN_GROUND - 74 + Math.round(Math.sin(Game.t * 7) * 3); if (x < 0 || x > LW) return;
    for (let i = 0; i < 7; i++) { g.fillStyle = '#3a2414'; g.fillRect(x - 8 + i, y + i, 17 - 2 * i, 2); }
    for (let i = 0; i < 6; i++) { g.fillStyle = '#f2c94c'; g.fillRect(x - 6 + i, y + i, 13 - 2 * i, 1); }
  }; }
  /* alt çubuk düğmesi */
  { const _tb = UI.townBar.bind(UI); UI.townBar = function (sc) { _tb(sc); const br = this.bottom.querySelector('.br'); if (br) br.insertAdjacentHTML('afterbegin', `<button class="btn tmbtn" data-a="openPanel" data-p="TownMap" title="${esc(_t('map.title'))}" aria-label="${esc(_t('map.title'))}">${img('map', 2)}</button>`); }; }
  return { ROWS, RUN };
})();
window.TownMap = TownMap;
