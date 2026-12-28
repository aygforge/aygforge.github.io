'use strict';
/* =====================================================================
   13_v5_polish.js : Faz 4 oyuncu geri bildirimi (oyunun v2/v3/v4 katmanlama düzeniyle, önceki modüllere dokunmadan)
     1. Görevler kaldırıldı  : Kasaba Hikâyeleri ve Balıkçı Birliği haftalık görevleri (veri/şema aynı kalır, sistem kapalı)
     2. Yeni rehber          : eski 4 adımlı hedef şeridi yerine 8 adımlı, düğmeleri parlatarak gösteren rehber
     3. Hareket              : sahneye dokunarak yürüme kaldırıldı; büyük, yazılı "Yürü" düğmeleri
     4. Tam ekran            : canvas ekranı tamamen kaplar (en-boy korunur, sahneye göre gökyüzünden kırpılır),
                               arayüz güvenli alanın tamamını kullanır; fotoğraf modunda eski tam görünüm
     5. Av noktası geçişleri : ◀ ▶ düğmelerinde komşu noktanın adı; "Kasabaya dön / Limana dön" yazılı çıkış düğmesi
     6. İskele geçişi        : karakter platformun gerçek zemininde yürür (havada yürümez), kenarda durur
     7. Martılar             : limandaki duran martılar iskele babalarının üstüne oturtuldu
     8. Karakter adları      : uluslararası adlar (metinler tools/i18n/rename-characters.js ile); karakter adı alanı boş
   Kayıt şeması (5), anahtarlar, ekonomi ve balık tutma kuralları değişmez.
   ===================================================================== */
const V5 = (() => {
  const view = { x0: 0, y0: 0, x1: LW, y1: LH, cover: false };

  /* ---------------- 9. okunaklı konum etiketi (iskele / tekne / kıyı) ---------------- */
  const Loc = {
    el: null, text: '', at: 0,
    set(t) { this.text = t; this.at = performance.now(); this.show(); },
    show() {
      if (!this.el) { this.el = document.createElement('div'); this.el.id = 'v5loc'; $('frame').appendChild(this.el); }
      const on = !!this.text && ['PierFishing', 'BoatFishing', 'Shore'].includes(Game.sceneName) && !Game.photo && performance.now() - this.at < 1500;
      if (this.el.textContent !== this.text) this.el.textContent = this.text;
      this.el.style.display = on ? '' : 'none'; $('frame').classList.toggle('v5hasloc', on);
    },
    clear() { this.text = ''; this.show(); }
  };

  /* ---------------- 8. karakter adları (kod içindeki sabit adlar) ---------------- */
  const NEW = { zeynep: 'Mia', nihat: 'Victor', bora: 'Hugo', bahar: 'Lily', efe: 'Leo', selin: 'Nora', kerem: 'Tim', mert: 'Noah', elif: 'Emma' };
  const setName = (o, v) => { const d = Object.getOwnPropertyDescriptor(o, 'name'); if (d && !d.get) o.name = v; };
  for (const id in NEW) if (NPCS[id]) setName(NPCS[id], NEW[id]);
  for (const d of TOWN_DOORS) if (NEW[d.id]) setName(d, NEW[d.id]);
  const FLEET = { tuna: 'Kai', ozan: 'Ivan', melis: 'Ella', duru: 'Zoe', kemal: 'Omar', nil: 'Ava' };
  for (const f of (V3.fleetNpc || [])) if (FLEET[f.id]) setName(f, FLEET[f.id]);

  /* karakter oluşturma: ad alanı boş başlar; ad yazılmadan oyun başlamaz */
  {
    const CC = Game.scenes.CharacterCreator; const _enter = CC.enter.bind(CC);
    CC.enter = function (p) { _enter(p); if (!(p && p.look && p.look.name)) { this.look.name = ''; if (Game.scene === this) UI.charCreator(this); } };
    const _ui = UI.charCreator.bind(UI);
    UI.charCreator = function (cc) {
      _ui(cc); const inp = this.sceneui.querySelector('input[data-cc=name]');
      if (inp) { inp.placeholder = _t('v5.name_placeholder'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.addEventListener('input', () => inp.classList.remove('v5-need')); }
    };
    const _sg = UI.A.startGame;
    UI.A.startGame = function (d) {
      const cc = Game.scenes.CharacterCreator; const inp = this.sceneui.querySelector('input[data-cc=name]');
      if (inp) cc.look.name = inp.value;
      if (!String(cc.look.name || '').trim()) { this.toastNow(_t('v5.name_required'), 'warn'); Sound.sfx('error'); if (inp) { inp.classList.add('v5-need'); inp.focus(); } return; }
      return _sg.call(this, d);
    };
  }

  /* ---------------- 1. görevler: Kasaba Hikâyeleri + Balıkçı Birliği kapalı ---------------- */
  Guild.open = () => false; Guild.ensure = () => null; Guild.ev = () => { };
  for (const f of ['check', 'auto', 'onSpot', 'onTripEnd', 'track']) Stories[f] = function () { };
  Stories.canTalk = () => false; Stories.inspectable = () => [];
  Unlocks.list = Unlocks.list.filter(u => !['guild', 'efe', 'boatStories', 'kerem'].includes(u.key));
  for (let i = TOWN_DOORS.length - 1; i >= 0; i--) if (TOWN_DOORS[i].id === 'guild') TOWN_DOORS.splice(i, 1);
  UI.storyTracker = function () { const el = $('storytrack'); if (el) { el.style.display = 'none'; el.innerHTML = ''; el._h = ''; } };
  UI.storyBox = () => '';
  const stripQuests = html => html.replace(/<button[^>]*data-p="(Guild|Stories)"[^>]*>[\s\S]*?<\/button>/g, '');
  for (const P of ['Menu', 'People', 'HomeGoods', 'Dialog', 'Help', 'Journal']) {
    const f = UI.P[P]; if (!f) continue;
    UI.P[P] = function (...a) { const r = f.apply(this, a); if (r && r.html) r.html = stripQuests(r.html); return r; };
  }
  { const _st = UI.P.Stories; UI.P.Stories = function () { this.tab.st = 'album'; const r = _st.call(this); r.tabs = ''; r.title = _t('ui4.hatira_albumu'); r.icon = 'album'; return r; }; }
  /* kaldırılan sistemlerin kabul testleri artık geçerli değil (sistem kapalı) — testler listeden çıkarılır */
  const REMOVED_TESTS = /^v4-(4[5-9]|5[0-9]|6[0-2])\b/;
  if (QA.v4Tests) { const _vt = QA.v4Tests; QA.v4Tests = function (T, H) { return _vt((name, fn) => { if (REMOVED_TESTS.test(name)) return; return T(name, fn); }, H); }; }

  /* ---------------- 3. hareket: yalnız düğmelerle ---------------- */
  Game.scenes.Town.tap = function () { };
  Game.scenes.Home.tap = function () { };
  { const BF = Game.scenes.BoatFishing; const _bt = BF.tap.bind(BF); BF.tap = function (x, y) { if (this.bin) return _bt(x, y); };   /* şamandıraya dokunarak sürme kapalı (A/B/C düğmeleri var); dürbün kaydırma korunur */ }
  const walkButtons = root => {
    root.querySelectorAll('.bl [data-hold]').forEach(b => {
      const d = +b.dataset.hold; b.classList.add('walk');
      b.innerHTML = d < 0 ? `${img('left', 2)}<span class="wl">${esc(_t('v5.walk'))}</span>` : `${img('right', 2)}<span class="wl">${esc(_t('v5.walk'))}</span>`;
    });
  };
  const arrowIcons = html => html.replace(/◀/g,img('left',1,'ic')).replace(/▶/g,img('right',1,'ic')).replace(/☰/g,img('menu',1,'ic'));
  for (const bar of ['townBar', 'homeBar']) {
    const f = UI[bar].bind(UI);
    UI[bar] = function (sc) { f(sc); walkButtons(this.bottom); const h = this.bottom.querySelector('.bc .hint'); if (h) h.innerHTML = arrowIcons(esc(_t('v5.town_hint'))); };
  }

  /* ---------------- 5. av noktası geçişleri ve çıkış ---------------- */
  let prevPhase = null, pulseTm = 0;
  function fishNav() {
    const bl = UI.bottom && UI.bottom.querySelector('.bl'); if (!bl) return;
    const ex = bl.querySelector('[data-a=backTown],[data-a=backHarbor]');
    if (ex && !ex.querySelector('.v5x')) { ex.classList.add('v5exit'); const l = ex.querySelector('.lbl'); if (l) l.remove(); ex.insertAdjacentHTML('beforeend', `<span class="v5x">${esc(_t(ex.dataset.a === 'backTown' ? 'v5.back_town' : 'v5.back_harbor'))}</span>`); }
    const ph = Fishing.phase, ready = ph === 'READY', sc = Game.scene; let names = null;
    if (Game.sceneName === 'PierFishing' && sc) { const i = sc.idx; names = [i > 0 ? SPOTS[PIER_SPOTS[i - 1]].name : null, i < PIER_SPOTS.length - 1 ? SPOTS[PIER_SPOTS[i + 1]].name : null]; }
    else if (Game.sceneName === 'BoatFishing' && sc && sc.rid) { const ids = REGION[sc.rid].spot_ids, i = sc.spotIdx(); names = [i > 0 ? SPOTS[ids[i - 1]].name : null, i < ids.length - 1 ? SPOTS[ids[i + 1]].name : null]; }
    bl.querySelectorAll('[data-hold]').forEach(b => {
      const d = +b.dataset.hold, nm = ready && names ? names[d < 0 ? 0 : 1] : null, key = (ready ? 'R' : 'F') + (nm || '');
      if (b._v5 !== key) { b._v5 = key; b.classList.toggle('v5spot', !!nm); b.innerHTML = nm ? (d < 0 ? `${img('left', 2)}<span class="v5s">${esc(nm)}</span>` : `<span class="v5s">${esc(nm)}</span>${img('right', 2)}`) : img(d < 0 ? 'left' : 'right', 2); }
      b.style.visibility = ready && names && !nm ? 'hidden' : '';
    });
    /* balık tutulduktan sonra çıkış düğmesi birkaç saniye parlar (ilk 6 avda) */
    if (ex && ready && ['CATCH_RESULT', 'STORAGE_DECISION', 'OUTCOME'].includes(prevPhase) && totalCatches() <= 6) { ex.classList.add('v5pulse'); clearTimeout(pulseTm); pulseTm = setTimeout(() => { const e = UI.bottom.querySelector('.v5exit'); if (e) e.classList.remove('v5pulse'); }, 4500); }
    const busy=ph==='REELING'||ph==='QUICK_PULL';
    if(UI.objEl.classList.contains('fighting')!==busy)UI.objEl.classList.toggle('fighting',busy);
    prevPhase = ph;
  }
  { const _fb = UI.fishBar.bind(UI); UI.fishBar = function (sc) { _fb(sc); fishNav(); }; const _fu = UI.fishBarUpdate.bind(UI); UI.fishBarUpdate = function () { _fu(); fishNav(); }; }

  /* ---------------- 6. iskele: karakter gerçek zeminde yürür ---------------- */
  const PIER_WALK = [[12, 280], [12, 186], [12, 206]];
  const pierGround = (i, x) => i === 0 ? Math.round(PIER_SURF - 30 + Math.pow(clamp(x, 0, 299) / 300, 1.6) * 36) - 1 : PIER_STAND[i][1];
  function pierWalker(sc) {
    const [sx0, sy0] = PIER_STAND[sc.idx]; if (!(sc.trans > 0)) return { x: sx0, y: sy0, pose: null, flip: false };
    if (sc.trans >= 1.4) return { x: sx0, y: sy0, pose: 'idle0', flip: false };          // yeni noktada belirir
    const [a, b] = PIER_WALK[sc.idx]; let dir = sc.transDir;
    if ((dir > 0 ? b - sx0 : sx0 - a) < 60) dir = -dir;                                 // o yönde yer yoksa karaya doğru yürü
    const x = clamp(sx0 + dir * 110 * sc.trans, a, b); const moving = x > a && x < b;
    return { x, y: pierGround(sc.idx, x), pose: moving ? 'walk' + (Math.floor(Game.t * 8) % 4) : 'idle0', flip: dir < 0 };
  }
  Game.scenes.PierFishing.render = function (g, dt) {
    const wx = S.world.weather.sakin_liman, pal = REGION_PAL.sakin_liman, season = World.season(); const art = regionArt('sakin_liman', season);
    const cam = SPOT_X[this.idx] - 180;
    drawSky(g, 'pier', pal.sky, wx, PIER_SURF, cam);
    g.drawImage(art.far, -Math.round(cam * 0.15), PIER_SURF - SURF); g.drawImage(art.mid, -Math.round(cam * 0.45), PIER_SURF - SURF);
    drawWater(g, 'pier', pal, wx, PIER_SURF, cam); g.drawImage(art.bed, -cam, PIER_SURF + 10);
    g.drawImage(pierArt(this.idx, season), 0, 0);
    { const PF = [['elif', 196], ['ali', 96], ['mert', 132]][this.idx]; const fx = PF[1]; const fy = this.idx === 0 ? Math.round(PIER_SURF - 30 + Math.pow(fx / 300, 1.6) * 36) : PIER_STAND[this.idx][1]; npcFisher(g, PF[0], fx, fy, PIER_SURF, 12 + this.idx * 2, 0, false); }
    if (Comp.active() || (S.comp && S.comp.done)) festBunting(g, 0, view.y0, LW, 30, World.festival());
    drawUnderTint(g, pal, PIER_SURF); drawSurface(g, 'pier', pal, PIER_SURF, cam);
    const w = pierWalker(this); const pose = this.trans > 0 ? w.pose : fishingPose(Fishing.phase, Fishing.t);
    drawPerson(g, S.player, pose, w.x, w.y, this.trans > 0 && w.flip);
    if (this.trans === 0) { const h = handPt(S.player, pose, w.x, w.y); this.tipPt = drawRod(g, h[0], h[1], pose, Fishing.rodBend(), S.gear.rod); }
    Fishing.render(g, 0);
    drawWeatherFx(g, wx, PIER_SURF, dt); seasonFx(g, season, dt, LH);
    if (this.trans > 0) { const a = this.trans < 1.4 ? clamp((this.trans - 0.9) / 0.5, 0, 1) : clamp(1 - (this.trans - 1.4) / 0.8, 0, 1); g.globalAlpha = a; g.fillStyle = '#100c18'; g.fillRect(0, 0, LW, LH); g.globalAlpha = 1; }
    if (S.comp && FEST[S.comp.fest]) { const c = S.comp, f = FEST[c.fest]; const st = Comp.standings(); const x = Math.min(470, Math.floor(view.x1) - 170), y = 44 + Math.round(view.y0); g.fillStyle = 'rgba(20,14,26,0.78)'; g.fillRect(x, y, 166, 20 + st.length * 9); drawText(g, f.comp_name, x + 4, y + 4, '#ffe08a'); drawText(g, _t('scene.kalan_atis_n_n', [c.castsLeft, COMP.casts]), x + 4, y + 12, '#e8e0f0'); st.forEach((r, i) => { const yy = y + 21 + i * 9; if (r.player) { g.fillStyle = 'rgba(255,224,138,0.25)'; g.fillRect(x + 2, yy - 2, 162, 9); } drawText(g, (i + 1) + '. ' + r.name.split(' (')[0], x + 4, yy, i === 0 ? '#ffe070' : '#ffffff'); const s2 = Comp.fmt(f.comp, r.score); drawText(g, s2, x + 162 - textWidth(s2), yy, '#c8e8ff'); }); }
    Loc.set([REGION.sakin_liman.name, SPOTS[PIER_SPOTS[this.idx]].name, V3.dayparts[Dayparts.cur()].name, V3.methods[Methods.cur()].short].join(' · '));   /* okunaklı HTML konum etiketi (eskiden 3×5 piksel yazı) */
    Fishing.renderHUD(g);
  };

  /* ---------------- 7. martılar iskele babalarının üstünde ---------------- */
  {
    const T = Game.scenes.Town; const _r = T.render.bind(T);
    const MOVE = { 2458: 2428, 2878: 2908 };       // baba x: TOWN_WATER_X+30+k·120 → 2430, 2910; martının ayakları sprite'ın 4-5. sütununda
    T.render = function (g, dt) {
      const gull = Atlas.get('gullS', gullStandPB), cam = this.cam, di = g.drawImage;
      g.drawImage = function (im, x, y, ...r) { if (im === gull && !r.length) { const to = MOVE[Math.round(x + cam)]; if (to != null) x = to - cam; } return di.call(this, im, x, y, ...r); };
      try { return _r(g, dt); } finally { delete g.drawImage; }
    };
  }

  /* ---------------- 4b. ekran klavyesi (v0.4.5) ----------------
     Android'de klavye açılınca WebView kısalır (adjustResize) → eskiden oyun bu kısa alana yeniden ölçeklenip kırpılıyor, isim
     alanı da klavyenin altında kalıyordu. Artık: bir metin alanı odaktayken pencere yalnızca dikeyde belirgin kısalırsa
     düzen DEĞİŞMEZ (oyun tam boyda kalır, klavye altını örter) ve odaktaki alan, başlığıyla birlikte görünür bölgenin üstündeki
     bir şeride taşınır (yalnızca CSS konumu; DOM'a dokunulmaz, odak/klavye kapanmaz). Klavye kapanınca/odak gidince eski hal. */
  const KB = {
    base: null, el: null,
    isText(el) { return !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|email|number|tel|url|password)?$/i.test(el.getAttribute('type') || ''))); },
    check(vw, vh) {
      const el = document.activeElement, vv = window.visualViewport;
      const h = vv ? Math.min(vh, vv.height) : vh;                    // klavye pencereyi küçültmeyip kaydırırsa (adjustPan) da yakala
      if (this.isText(el) && this.base && Math.abs(vw - this.base.w) < 4 && h < this.base.h * 0.85) { this.on(el, h, vv && vh > h + 2 ? vv.offsetTop : 0); return true; }
      if (this.el) this.off(); return false;
    },
    caption(el) { let sp = el.previousElementSibling; if (sp && sp.id === 'v5kbbar') sp = sp.previousElementSibling; const t = (sp && sp.tagName === 'SPAN' && sp.textContent) || el.getAttribute('placeholder') || ''; return t.trim(); },
    on(el, vh, top) {
      if (this.el !== el) { if (this.el) this.el.classList.remove('v5kbfield'); this.el = el; el.classList.add('v5kbfield'); }
      let bar = document.getElementById('v5kbbar');
      if (!bar) { bar = document.createElement('div'); bar.id = 'v5kbbar'; bar.innerHTML = '<span class="cap"></span><button type="button" data-kbdone="1"></button>';
        bar.addEventListener('pointerdown', e => { e.preventDefault(); if (e.target.closest('[data-kbdone]')) KB.done(); }); }
      /* şerit, alanla aynı katman bağlamına (alanın hemen yanına) konur → alan şeridin üstünde kalır; odak bozulmaz */
      if (bar.parentNode !== el.parentNode || bar.nextSibling !== el) el.parentNode.insertBefore(bar, el);
      bar.querySelector('.cap').textContent = this.caption(el); bar.querySelector('[data-kbdone]').textContent = _t('v5.kb.done');
      document.body.classList.add('v5kb'); document.documentElement.style.setProperty('--v5kbh', vh + 'px'); document.documentElement.style.setProperty('--v5kbtop', Math.round(top || 0) + 'px');
      if (!top) KB.unscroll();
    },
    /* odaklanınca tarayıcı taşma gizli kapsayıcıları kaydırabilir → arayüz kayık kalmasın */
    unscroll() { window.scrollTo(0, 0); for (const el of [document.scrollingElement, document.body, $('frame')]) if (el && el.scrollTop) el.scrollTop = 0; const f = $('frame'); if (f && f.scrollLeft) f.scrollLeft = 0; },
    off() { if (this.el) this.el.classList.remove('v5kbfield'); this.el = null; document.body.classList.remove('v5kb'); const bar = document.getElementById('v5kbbar'); if (bar) bar.remove(); this.unscroll(); },
    done() { const el = this.el; this.off(); if (el) el.blur(); setTimeout(() => resize(), 60); },
  };
  document.addEventListener('keydown', e => { if (KB.el && e.target === KB.el && e.key === 'Enter' && KB.el.tagName !== 'TEXTAREA') { e.preventDefault(); KB.done(); } }, true);
  document.addEventListener('focusout', e => { if (KB.el && e.target === KB.el) setTimeout(() => { if (document.activeElement !== e.target) { KB.off(); resize(); } }, 120); }, true);

  /* ---------------- 4. tam ekran (kaplama) ---------------- */
  const ANCHOR = { Town: 0.8, PierFishing: 0.75, BoatFishing: 0.65, Home: 0.5, MainMenu: 0, CharacterCreator: 0.15, SeaMap: 0.5, Shore: 0.5, EndDay: 0.3 };   // 1 = kırpma tamamen üstten (gökyüzü), 0 = tamamen alttan
  const _oldResize = resize;
  window.removeEventListener('resize', _oldResize); if (window.visualViewport) window.visualViewport.removeEventListener('resize', _oldResize);
  resize = function () {
    const vw = window.innerWidth, vh = window.innerHeight;
    if (KB.check(vw, vh)) return;                                     // ekran klavyesi açık: düzeni koru (bkz. KB)
    const ins = safeInsets();
    const portrait = vh > vw * 1.08 && Math.min(vw, vh) < 900;
    document.body.classList.toggle('portrait', portrait); Game.portrait = portrait;
    const aw = Math.max(100, vw - ins.l - ins.r), ah = Math.max(100, vh - ins.t - ins.b);
    const fr = $('frame'); const dpr = Math.min(3, window.devicePixelRatio || 1);
    SCALE = Math.min(aw / LW, ah / LH);
    const contain = !!Game.photo;
    let fx, fy, fw, fh, cx, cy, cw, ch;
    if (contain) {                                                    // fotoğraf modu: kadrajın tamamı görünür (eski davranış)
      fw = Math.floor(LW * SCALE); fh = Math.floor(LH * SCALE); fx = Math.round(ins.l + (aw - fw) / 2); fy = Math.round(ins.t + (ah - fh) / 2);
      cw = fw; ch = fh; cx = 0; cy = 0;
    } else {                                                          // arayüz: güvenli alanın tamamı · canvas: ekranın tamamı
      fw = aw; fh = ah; fx = ins.l; fy = ins.t;
      const cs = Math.max(vw / LW, vh / LH); cw = Math.ceil(LW * cs); ch = Math.ceil(LH * cs);
      const a = ANCHOR[Game.sceneName] != null ? ANCHOR[Game.sceneName] : 0.5;
      cx = Math.round((vw - cw) / 2) - fx; cy = Math.round((vh - ch) * a) - fy;
    }
    fr.style.left = fx + 'px'; fr.style.top = fy + 'px'; fr.style.width = fw + 'px'; fr.style.height = fh + 'px';
    fr.style.setProperty('--u', SCALE.toFixed(4)); fr.classList.toggle('v5cover', !contain);
    Object.assign(cvs.style, { left: cx + 'px', top: cy + 'px', width: cw + 'px', height: ch + 'px', right: 'auto', bottom: 'auto' });
    const pw = Math.round(cw * dpr), ph = Math.round(ch * dpr); if (cvs.width !== pw) cvs.width = pw; if (cvs.height !== ph) cvs.height = ph;
    sctx.imageSmoothingEnabled = false;
    const s = cw / LW;                                                 // görünür mantıksal dikdörtgen (arayüz alanı içinde)
    view.cover = !contain; view.x0 = Math.max(0, -cx / s); view.y0 = Math.max(0, -cy / s); view.x1 = Math.min(LW, (fw - cx) / s); view.y1 = Math.min(LH, (fh - cy) / s);    KB.base = { w: vw, h: vh };
  };
  window.addEventListener('resize', resize); if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  { const _go = go; go = function (name, params) { Loc.clear(); const r = _go(name, params); resize(); return r; }; }
  if (typeof Photo !== 'undefined') for (const f of ['open', 'close']) { const o = Photo[f]; if (o) Photo[f] = function (...a) { const r = o.apply(this, a); resize(); return r; }; }
  /* av ekranı göstergeleri ve tekne bilgi satırı kırpılan üst bölgenin altına kaydırılır */
  { const _hud = Fishing.renderHUD.bind(Fishing); Fishing.renderHUD = function (g) { const dy = Math.round(view.y0); if (!dy) return _hud(g); g.save(); g.translate(0, dy); try { return _hud(g); } finally { g.restore(); } }; }
  {
    /* tekne ve kıyı sahnelerinin sol üstteki (8,56) konum satırı canvas'a değil, okunaklı HTML etiketine yazılır */
    for (const name of ['BoatFishing', 'Shore']) {
      const SC = Game.scenes[name]; if (!SC) continue; const _r = SC.render.bind(SC);
      SC.render = function (g, dt) {
        const dt0 = drawText; drawText = function (t, str, x, y, ...r) { if (t === g && x === 8 && y === 56) { Loc.set(String(str)); return; } return dt0(t, str, x, y, ...r); };
        try { return _r(g, dt); } finally { drawText = dt0; }
      };
    }
  }

  /* ---------------- 10. titreşim (dokunsal geri bildirim) ----------------
     Oyunda zaten navigator.vibrate çağrıları ve "Titreşim" ayarı (SETTINGS.vibrate) vardı, fakat Android uygulamasında titreşim
     izni olmadığı için hiç çalışmıyordu. Artık:
       • tüm navigator.vibrate çağrıları Android'de Capacitor Haptics eklentisine yönlendirilir (desenler parça parça çalınır),
       • takılma anındaki zayıf 30 ms titreşim güçlü bir darbeye çevrilir,
       • yeni olaylar: sararken gerilime göre hızlanan tıkırtılar, yakalama (başarı), kaçma/kopma, sıçrama uyarısı.
     Ayar: mevcut Ayarlar › Titreşim (kapalıysa hiçbir titreşim çalmaz). Kabul testleri sırasında (QA sessiz) titreşim yok. */
  const Haptic = (() => {
    /* v0.4.4: Android'de önce CozFis'in kendi eklentisi (titreşimi oyun/medya türünde gönderir; Capacitor Haptics'in türsüz
       titreşimleri bazı cihazlarda bastırılıyordu), yoksa Capacitor Haptics, en son navigator.vibrate. Hatalar yutulmaz: lastError. */
    const C = window.Capacitor; const native = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
    const V = native && C.Plugins && C.Plugins.CozFisHaptics && typeof C.Plugins.CozFisHaptics.pattern === 'function' ? C.Plugins.CozFisHaptics : null;
    const H = !V && native && C.Plugins ? C.Plugins.Haptics : null;
    const webVib = navigator.vibrate ? navigator.vibrate.bind(navigator) : null;
    /* desen [titre, bekle, …] ms + şiddet (1–255) */
    const PAT = { tick: [14], tickHard: [24], hook: [45, 35, 70], jump: [50], catch: [30, 60, 30, 60, 110], snap: [320], escape: [80, 60, 80] };
    const AMP = { tick: 110, tickHard: 190, hook: 255, jump: 200, catch: 230, snap: 255, escape: 230 };
    const stats = {}; const lastBy = {}; let hooking = false; const diag = { path: V ? 'cozfis' : H ? 'capacitor' : webVib ? 'web' : 'none', lastMode: '', lastError: '' };
    /* anahtar açık görünsün (davranış zaten açıktı); ayarlar açılışta Save.settings() ile yüklenir */
    const defOn = o => { if (o && (o.vibrate === undefined || o.vibrate === null)) o.vibrate = true; return o; };
    { const _st = Save.settings.bind(Save); Save.settings = function (...a) { return defOn(_st(...a)); }; } defOn(SETTINGS);
    const on = () => !(SETTINGS && SETTINGS.vibrate === false) && !(typeof QA !== 'undefined' && QA.silent) && !document.hidden && !(typeof AndroidShell !== 'undefined' && AndroidShell.native && !AndroidShell.state.active);
    const fail = e => { diag.lastError = String((e && (e.message || e.code)) || e); console.warn('[CozFis] titreşim:', diag.lastError); };
    const norm = p => (Array.isArray(p) ? p : [p]).map(x => Math.max(0, Math.round(+x || 0)));
    function play(p, amp) {                             // ham desen: sayı (ms) veya [titre, bekle, titre, …]
      const seq = norm(p); if (!seq.some(x => x > 0)) return false;
      if (V) { try { Promise.resolve(V.pattern({ pattern: seq, amplitude: amp || 255 })).then(r => { diag.lastMode = (r && r.mode) || '?'; if (/^error/.test(diag.lastMode)) fail(diag.lastMode); }, fail); } catch (e) { fail(e); } return true; }
      if (H) { let t = 0; seq.forEach((d, i) => { if (i % 2 === 0 && d > 0) { const go = () => { try { Promise.resolve(H.vibrate({ duration: d })).catch(fail); } catch (e) { fail(e); } }; t ? setTimeout(go, t) : go(); } t += d; }); return true; }
      try { return webVib ? webVib(seq.length === 1 ? seq[0] : seq) : false; } catch (e) { fail(e); return false; }
    }
    function fire(kind, force) {
      if (!force && !on()) return false; const now = performance.now(); if (!kind.startsWith('tick') && now - (lastBy[kind] || -1e9) < 120) return false; lastBy[kind] = now; stats[kind] = (stats[kind] || 0) + 1;
      try {
        if (H) switch (kind) {
          case 'tick': H.impact({ style: 'LIGHT' }); break; case 'tickHard': case 'jump': H.impact({ style: 'MEDIUM' }); break;
          case 'hook': H.impact({ style: 'HEAVY' }); break; case 'catch': H.notification({ type: 'SUCCESS' }); break; case 'escape': H.notification({ type: 'WARNING' }); break;
          default: play(PAT[kind], AMP[kind]);
        } else play(PAT[kind], AMP[kind]);
      } catch (e) { fail(e); }
      return true;
    }
    /* cihaz bilgisi (Ayarlar › Titreşimi dene) */
    async function info() { const r = { path: diag.path, lastMode: diag.lastMode, lastError: diag.lastError }; if (V && typeof V.info === 'function') { try { Object.assign(r, await V.info()); } catch (e) { r.infoError = String(e && e.message || e); } } return r; }
    /* oyunun kendi titreşim çağrıları (vuruş, dip vuruşu, çekiş, özel hareket): ayar + Android yönlendirmesi; takılmada güçlü darbe */
    if (navigator.vibrate || H || V) navigator.vibrate = function (p) { if (!on()) return false; if (hooking) return fire('hook'); stats.game = (stats.game || 0) + 1; return play(p); };
    { const _hk = Fishing.hook.bind(Fishing); Fishing.hook = function (...a) { hooking = true; try { return _hk(...a); } finally { hooking = false; } }; }
    /* yeni olaylar: ses olaylarına bağlanır (ses kapalı olsa da titreşim ayrı ayardır) */
    const SFX = { jumpwarn: 'jump', snap: 'snap', escape: 'escape' };
    const _sfx = Sound.sfx.bind(Sound);
    Sound.sfx = function (n) { if (SFX[n] && Fishing.ctx) fire(SFX[n]); return _sfx(n); };
    /* yakalama + sarma tıkırtıları (aşama geçişi ve gerilim; tıkırtı aralığı oyun zamanıyla) */
    let prev = null, acc = 0;
    const _up = Fishing.update.bind(Fishing);
    Fishing.update = function (dt) {
      const r = _up(dt); const ph = this.phase;
      if (ph !== prev) { if ((ph === 'CATCH_RESULT' || ph === 'STORAGE_DECISION') && this.lastOutcome === 'catch' && (prev === 'REELING' || prev === 'QUICK_PULL')) fire('catch'); prev = ph; acc = 0; }
      if (ph === 'REELING' && this.holding) {
        const t = clamp(this.tension || 0, 0, 100), hard = t > RC.break_threshold_above;
        acc += dt; const iv = hard ? 0.09 : 0.26 - 0.14 * (t / 100);
        if (acc >= iv) { acc = 0; fire(hard ? 'tickHard' : 'tick'); }
      }
      return r;
    };
    const _pr = Fishing.press.bind(Fishing);
    Fishing.press = function (...a) { const quick = this.phase === 'QUICK_PULL'; const r = _pr(...a); if (quick) fire('tick'); return r; };
    /* Ayarlar › Titreşim açılınca örnek titreşim */
    document.addEventListener('change', e => { const t = e.target; if (t && t.dataset && t.dataset.set === 'vibrate' && t.checked) fire('hook', true); });
    return { fire, play, info, stats, diag, get native() { return !!(V || H); } };
  })();

  /* ---------------- 1b. pencerelere ✕ (v0.4.5) ----------------
     showModal pencerelerinin (olta ayarları, yem seçimi, sefer raporu, fotoğraf …) kapatma düğmesi kaydırılan içeriğin sonunda
     kalıyordu. Her pencereye sağ üstte kaymayan bir ✕ eklenir; davranışı Geri/Escape ile aynıdır. Balık "sakla/sat" kararı
     (STORAGE_DECISION) gibi seçim zorunlu pencerelerde ✕ gösterilmez. */
  const modalX = () => {
    if (typeof Fishing !== 'undefined' && Fishing.phase === 'STORAGE_DECISION') return;
    const d = UI.modalEl && UI.modalEl.querySelector('.dlg'); if (!d || d.querySelector(':scope > .v5x')) return;
    const b = document.createElement('button'); b.className = 'x v5x'; b.type = 'button'; b.dataset.a = 'v5ModalX'; b.textContent = '✕'; b.setAttribute('aria-label', _t('v5.kb.close'));
    d.insertBefore(b, d.firstChild);
  };
  { const _sm = UI.showModal; UI.showModal = function (...a) { const r = _sm.apply(this, a); try { modalX(); } catch (e) { console.warn('[✕]', e); } return r; }; }
  UI.A.v5ModalX = function () { if (Fishing.phase === 'CATCH_RESULT' && this.A.catchClose) this.A.catchClose.call(this); else if (Fishing.phase !== 'STORAGE_DECISION') this.closeModal(); };

  /* ---------------- 2. yeni rehber ---------------- */
  const FISH_ACTIVE = ['CAST_FLYING', 'WAITING', 'BITE_WINDOW'], FIGHT = ['REELING', 'QUICK_PULL'], AFTER = ['CATCH_RESULT', 'STORAGE_DECISION', 'OUTCOME'];
  const inFishing = () => Game.sceneName === 'PierFishing' || Game.sceneName === 'BoatFishing';
  /* baştan başlatılan rehber, geçmiş istatistikleri değil başlatmadan sonraki ilerlemeyi sayar */
  const caught = () => totalCatches() - ((S.tutorial.v5 && S.tutorial.v5.base && S.tutorial.v5.base.c) || 0);
  const sold = () => S.stats.totalSales - ((S.tutorial.v5 && S.tutorial.v5.base && S.tutorial.v5.base.s) || 0);
  const door = id => TOWN_DOORS.find(d => d.id === id);
  const towards = id => { const d = door(id), sc = Game.scene; if (!d || Game.sceneName !== 'Town' || !sc || !sc.p) return null; /* v0.4.6: p yokken (sahneye girilmeden) de çağrılabilir */ if (sc.near && sc.near.id === id) return '#bottom [data-a=interact]'; return d.x < sc.p.x ? '#bottom [data-hold="-1"]' : '#bottom [data-hold="1"]'; };
  const fishingText = () => FIGHT.includes(Fishing.phase) ? _t('v5.tut.reel') : FISH_ACTIVE.includes(Fishing.phase) ? _t('v5.tut.bite') : (S.tutorial.v5.tries ? _t('v5.tut.recast', [_t('ui.olta_at')]) : _t('v5.tut.cast', [_t('ui.olta_at')]));
  const inMarket = () => Game.sceneName === 'ShopRoom' && Game.scene.q && Game.scene.q.id === 'market';   /* VC27: balık hali içine girilen bir oda */
  const STEPS = [
    { id: 'walk', text: () => _t('v5.tut.walk'), target: () => Game.sceneName === 'Town' ? '#bottom .bl [data-hold]' : null, done: t => t.walked >= 60 || caught() > 0 },
    { id: 'pier', text: () => _t('v5.tut.pier', [esc(door('pier') ? door('pier').name : '')]), target: () => towards('pier'), done: () => inFishing() || caught() > 0 },
    { id: 'cast', text: fishingText, target: () => inFishing() ? '#castBtn' : towards('pier'), done: () => (inFishing() && [...FISH_ACTIVE, ...FIGHT, ...AFTER].includes(Fishing.phase)) || caught() > 0 },
    { id: 'bite', text: fishingText, target: () => inFishing() ? '#castBtn' : towards('pier'), done: () => (inFishing() && [...FIGHT, ...AFTER].includes(Fishing.phase)) || caught() > 0 },
    { id: 'reel', text: fishingText, target: () => inFishing() ? '#castBtn' : towards('pier'), done: () => caught() > 0 },
    { id: 'leave', text: () => _t('v5.tut.leave', [esc(_t('v5.back_town'))]), target: () => Game.sceneName === 'PierFishing' && Fishing.phase === 'READY' ? '#bottom [data-a=backTown]' : null, done: () => Game.sceneName === 'Town' || sold() > 0, hideIn: AFTER },
    { id: 'sell', text: () => UI.panel === 'FishMarket' ? _t('v5.tut.sell_panel') : inMarket() ? _t('v5.tut.sell_room', [esc(NPCS.nihat.name)]) : _t('v5.tut.sell', [esc(door('market') ? door('market').name : '')]), target: () => UI.panel === 'FishMarket' ? '#panel [data-a=mSell],#panel [data-a=mSellAll]' : inMarket() ? '#bottom [data-c=trade]' : towards('market'), done: () => sold() > 0, panelOk: 'FishMarket' },
    { id: 'done', text: () => _t('v5.tut.done'), ok: true, done: () => false }
  ];
  const Tut = {
    STEPS,
    st() { if (!S || !S.tutorial) return null; if (!S.tutorial.v5) S.tutorial.v5 = { step: S.stats.totalSales > 0 ? STEPS.length : 0, walked: 0, tries: 0 }; return S.tutorial.v5; },
    cur() { const t = this.st(); if (!t || t.skipped || t.step >= STEPS.length) return null; return STEPS[t.step]; },
    advance() { const t = this.st(); if (!t || t.skipped) return; let moved = false; while (t.step < STEPS.length && STEPS[t.step].done(t)) { t.step++; moved = true; } if (moved) Save.soon(); },
    skip() { const t = this.st(); if (t) { t.skipped = true; Save.soon(); } this.render(true); },
    ok() { const t = this.st(); if (t) { t.step = Math.min(STEPS.length, t.step + 1); Save.soon(); } this.render(true); },
    restart() { if (!S) return; S.tutorial.v5 = { step: 0, walked: 0, tries: 0, base: { c: totalCatches(), s: S.stats.totalSales } }; Save.soon(); this.render(true); },
    _html: null, _hl: [],
    render(force) {
      const el = UI.objEl; if (!el) return;
      let html = '', targets = [];
      const s = S && Game.scene && this.cur();
      const scenes = ['Town', 'PierFishing', 'BoatFishing', 'Home'];
      if(!inFishing())el.classList.remove('fighting');
      const show = s && (scenes.includes(Game.sceneName) || s.id === 'sell' && inMarket()) && !Game.photo && !UI.modal && (!UI.panel || UI.panel === s.panelOk) && !(s.hideIn && s.hideIn.includes(Fishing.phase)) && el.style.display !== 'none';
      if (show) {
        const t = this.st(), n = STEPS.length;
        html = `<div class="v5tut"><div class="v5h"><span>${esc(_t('v5.tut.title'))} · ${esc(_t('v5.tut.step', [Math.min(t.step + 1, n), n]))}</span><span class="v5dots">${STEPS.map((x, i) => `<i class="${i <= t.step ? 'on' : ''}"></i>`).join('')}</span><button data-a="v5TutSkip" title="${esc(_t('v5.tut.skip'))}">✕</button></div><div class="v5t">${arrowIcons(s.text())}</div>${s.ok ? `<button class="btn g sm" data-a="v5TutOk">${esc(_t('v5.tut.ok'))}</button>` : ''}</div>`;
        const sel = s.target && s.target(); if (sel) targets = [...document.querySelectorAll(sel)];
      }
      if (force || html !== this._html) { this._html = html; el.innerHTML = html; }
      for (const e of this._hl) if (!targets.includes(e)) e.classList.remove('v5-hl');
      for (const e of targets) e.classList.add('v5-hl');
      this._hl = targets;
    },
    _lastPh: null,
    tick() { try { if (!S || !Game.scene) { Tut.render(); return; } const t = Tut.st(); const ph = Fishing.phase; if (t && FISH_ACTIVE.includes(ph) && !FISH_ACTIVE.includes(Tut._lastPh)) t.tries = (t.tries || 0) + 1; Tut._lastPh = ph; Tut.advance(); Tut.render(); } catch (e) { console.warn('[rehber]', e); } }
  };
  UI.objective = function () { try { Tut.render(); } catch (e) { console.warn('[rehber]', e); } };
  UI.A.v5VibTest = async function () {
    const el = () => document.getElementById('v5vibinfo'); const ok = Haptic.fire('catch', true); await new Promise(r => setTimeout(r, 250));
    const i = await Haptic.info(); const msg = [];
    if (i.path === 'none' || !ok) msg.push(_t('v5.vib.unsupported'));
    else if (i.hasVibrator === false) msg.push(_t('v5.vib.none'));
    else msg.push(_t('v5.vib.sent'));
    if (i.ringerMode === 0) msg.push(_t('v5.vib.silent'));
    if (i.lastError) msg.push(_t('v5.vib.error', [i.lastError]));
    if (el()) { el().textContent = msg.join(' '); el().title = JSON.stringify(i); }
  };
  Object.assign(UI.A, { v5TutSkip() { Tut.skip(); }, v5TutOk() { Tut.ok(); }, v5TutRestart() { Tut.restart(); this.toastNow(_t('v5.tut.restarted'), 'good'); this.closePanel(); } });
  { const T = Game.scenes.Town; const _u = T.update.bind(T); T.update = function (dt) { const x0 = this.p ? this.p.x : 0; _u(dt); const t = S && S.tutorial && S.tutorial.v5; if (t && t.step === 0 && this.p) t.walked = (t.walked || 0) + Math.abs(this.p.x - x0); }; }
  { const _set = UI.P.Settings; UI.P.Settings = function (...a) {
      const r = _set.apply(this, a); if (!r || !r.html) return r;
      if (S) r.html = r.html.replace(/<button[^>]*data-a="(un)?skipTut"[^>]*>[\s\S]*?<\/button>/g, '') + `<h4>${esc(_t('v5.tut.title'))}</h4><div class="btns left"><button class="btn sm" data-a="v5TutRestart">${esc(_t('v5.tut.restart'))}</button></div>`;
      /* v0.4.4: Titreşim anahtarının hemen altına "Titreşimi dene" + durum satırı */
      r.html = r.html.replace(/(<label[^>]*>(?:(?!<\/label>)[\s\S])*data-set="?vibrate"?[\s\S]*?<\/label>)/, `$1<div class="btns left v5vib"><button class="btn sm" data-a="v5VibTest">${esc(_t('v5.vib.test'))}</button></div><div id="v5vibinfo" class="v5vibinfo"></div>`);
      return r; }; }
  setInterval(() => { Tut.tick(); Loc.show(); }, 200);

  /* ---------------- 10b. sahne geçişi sağlamlığı (v0.4.6) ----------------
     Hata: "A drawing error occurred: Cannot set properties of null (setting 'moving')" — oyun "Devam et" ile açılınca sürekli.
     Sebep: go() sahneyi değiştirip ÖNCE arayüzü kurar (UI.onScene → HUD + rehber), SONRA sahnenin enter()'ını çağırır. Rehber
     "iskeleye / satış yerine git" adımındayken hedef ok yönü için Kasaba'daki karakterin konumunu (sc.p.x) okuyordu; uygulama
     yeni açıldığında Kasaba'ya henüz girilmediği için p = null → onScene hata verip enter() hiç çalışmıyor, karakter yok kalıyor ve
     her karede update() aynı hatayı veriyordu (ekran menüde donuk kalır). Rehberin ortasında oyunu kapatan herkes etkileniyordu.
     Düzeltme: (1) rehber p yokken hedef aramaz, (2) arayüz kurulumu hata verse de enter() mutlaka çalışır ve arayüz sonra
     yeniden kurulur, (3) Kasaba/Ev karakteri herhangi bir nedenle yoksa sahne kendini yeniden kurar (kayıt değişmez). */
  {
    const _os = UI.onScene;
    UI.onScene = function (name) { try { return _os.call(this, name); } catch (e) { console.error('[onScene]', name, e); this._onSceneErr = name; } };
    const _g = go;
    go = function (name, params) {
      UI._onSceneErr = null; const r = _g(name, params);
      if (UI._onSceneErr === name) { UI._onSceneErr = null; try { UI.refresh(); } catch (e) { console.error('[onScene/refresh]', e); } }
      return r;
    };
    for (const n of ['Town', 'Home']) {
      const sc = Game.scenes[n]; const heal = () => { if (!sc.p && Game.scene === sc) { console.warn('[sahne] ' + n + ' karakteri yoktu, yeniden kuruluyor'); sc.enter({}); } };
      const _u = sc.update, _r = sc.render;
      sc.update = function (...a) { heal(); return _u.apply(this, a); };
      sc.render = function (...a) { heal(); return _r.apply(this, a); };
    }
  }

  /* ---------------- 11. arka plandan dönünce karanlık ekran ----------------
     Android WebView, uygulama arka plandayken GPU'daki canvas içeriklerini atabilir. Ana döngü her karede çizmeye devam eder
     ama önbellekteki sprite/katman canvas'ları boş kalır → ekran oyunun zemin rengiyle (koyu) dolu görünür.
     Çözüm: öne dönüşte ve canvas bağlamı kaybolduğunda/geri geldiğinde tüm canvas önbellekleri boşaltılır; görseller PNG
     atlaslarından (yoksa prosedürel) yeniden üretilir — dil değiştirmedeki (UI.relocalize) ile aynı yol. */
  const Gfx = {
    refreshes: 0, last: '',
    refresh(why) {
      try { Atlas.cache.clear(); TXT.clear(); if (typeof AQ_SWIM !== 'undefined') for (const k in AQ_SWIM) delete AQ_SWIM[k]; } catch (e) { }
      try { resize(); } catch (e) { }
      this.refreshes++; this.last = why;
    }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Gfx.refresh('visible'); });
  window.addEventListener('pageshow', e => { if (e.persisted) Gfx.refresh('pageshow'); });
  cvs.addEventListener('contextrestored', () => Gfx.refresh('contextrestored'));
  cvs.addEventListener('contextlost', e => { e.preventDefault(); });          // varsayılan: tarayıcı bağlamı geri yükler
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
    const App = window.Capacitor.Plugins.App;
    App.addListener('resume', () => Gfx.refresh('resume'));
    App.addListener('appStateChange', st => { if (st && st.isActive) Gfx.refresh('active'); });
  }

  /* ---------------- 12. yürüme düğmeleri: takılı kalan basılı tutma ----------------
     Eski bağlama her düğmeye ayrı dinleyici koyuyordu. Kapı önüne gelince alt çubuk yeniden çizildiğinde basılı düğme DOM'dan
     silinir, parmak kalkınca "bırakıldı" olayı ona ulaşmaz ve karakter yürümeye devam eder. Artık basılışlar işaretçi kimliğiyle
     merkezde tutulur; bırakma pencere düzeyinde yakalanır. Arka plan, odak kaybı ve sahne değişiminde tüm basılışlar sıfırlanır. */
  const Hold = {
    active: new Map(),                                     // pointerId → yön
    dirs() { return [...this.active.values()]; },
    apply() {
      const ds = this.dirs(), d = ds.length ? ds[ds.length - 1] : 0, sc = Game.scene;
      if (sc && sc.input && this._d !== d) { this._d = d; sc.input(d); }
      document.querySelectorAll('#bottom [data-hold]').forEach(b => b.classList.toggle('down', ds.includes(+b.dataset.hold)));
    },
    down(id, dir) { this.active.delete(id); this.active.set(id, dir); this._d = null; this.apply(); },
    up(id) { if (this.active.delete(id)) this.apply(); },
    clear(why) { const had = this.active.size || this._d; this.active.clear(); if (had) { const sc = Game.scene; this._d = 0; if (sc && sc.input) sc.input(0); } document.querySelectorAll('#bottom [data-hold].down').forEach(b => b.classList.remove('down')); this.lastClear = why; }
  };
  UI.bindHolds = function (sc) {
    this.bottom.querySelectorAll('[data-hold]').forEach(b => {
      if (Hold.dirs().includes(+b.dataset.hold)) b.classList.add('down');            // yeniden çizilen çubukta basılı görünüm korunur
      b.addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); Hold.down(e.pointerId, +b.dataset.hold); try { b.setPointerCapture(e.pointerId); } catch (x) { } });
    });
  };
  for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, e => Hold.up(e.pointerId), true);
  window.addEventListener('blur', () => Hold.clear('blur'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) Hold.clear('hidden'); });
  { const _go = go; go = function (name, params) { Hold.clear('scene'); return _go(name, params); }; }
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
    const App = window.Capacitor.Plugins.App; App.addListener('pause', () => Hold.clear('pause')); App.addListener('appStateChange', st => { if (st && !st.isActive) Hold.clear('background'); });
  }

  return { view, Tut, NEW, FLEET, pierWalker, pierGround, Loc, Haptic, Gfx, Hold };
})();
