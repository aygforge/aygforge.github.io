'use strict';
/* =====================================================================
   Noel Paketi (v0.5.3) — Google Play ürünü "cozfis_noel_pack" ile açılan, ETKİNLİKTEN BAĞIMSIZ kalıcı paket.
   Yılbaşı etkinliğinin kozmetikleri yalnız kar tanesiyle alınır; bu paket ayrı ve ayrı içeriklidir:
     · Noel Baba kostümü: kırmızı takım (kıyafet) + sakallı Noel Baba başlığı (şapka)
     · Çam ağacı olta görünümü (yıldızlı uç)
     · "Noel Kızağı" tekne boyası
     · 2 ev dekoru: süslü Noel ağacı (zemin) ve şömine çorapları (duvar)
     · ufak tefek: yeşil Noel atkısı + 500 para hoş geldin hediyesi (tek sefer)
   Kozmetikler yalnız görünüştür; oyun gücü vermez. Satın alınmadan listelerde görünmez (paket panelinde önizlenir).
   ===================================================================== */
const NoelPack = (() => {
  const ID = 'noel_pack_2026';
  const SUIT = 'noel_santa_suit', HOOD = 'noel_santa_hood', ROD = 'noel_pine_rod', BOAT = 'noel_sleigh_boat';
  const TREE = 'noel_xmas_tree', STOCK = 'noel_stockings', SCARF = 'noel_green_scarf';
  const SCARF_COLOR = '#2f7a4a', BONUS_CASH = 500;
  const C = { red: '#c8323a', wine: '#8e2232', fur: '#f6f3ec', furS: '#d9d3c6', gold: '#f2c14e', amber: '#c98a2a', pine: '#2f7a4a', pineD: '#1d5233', pineL: '#4fa060', wood: '#7a4a2a', ink: '#1e1a1a', blue: '#4f86c6' };
  const T = (k, a) => _t('noel.' + k, a);
  const named = (o, key) => Object.defineProperty(o, 'name', { get() { return T(key); }, set(v) { }, enumerable: true, configurable: true });
  const base = id => ({ id, noel: true, get unlockTr() { return T('unlock'); }, set unlockTr(v) { } });

  /* ---------- kayıt: mevcut kıyafet/şapka/dekor/boya listelerine ---------- */
  OUTFITS.push(named(Object.assign(base(SUIT), { shirt: C.red, shirt2: C.fur, pants: C.red, shoes: C.ink, pat: 'plain' }), 'suit'));
  HATS.push(named(base(HOOD), 'hood'));
  BOAT_COLORS.push(named(Object.assign(base(BOAT), { price: 0, c: [C.pine, C.pineD, C.gold] }), 'boat'));
  if (!('floor' in DECOR_POS)) { DECOR_POS.floor = [214, 200]; Object.defineProperty(DECOR_SLOTS, 'floor', { get() { return _t('wf27.slot_floor'); }, set(v) { }, enumerable: true, configurable: true }); }
  for (const [id, slot, key] of [[TREE, 'floor', 'tree'], [STOCK, 'wall', 'stockings']]) { const d = named(Object.assign(base(id), { slot }), key); DECOR.push(d); DECOR_BY[id] = d; }
  /* olta görünümü: HARBOUR_RODS biçimi [gövde, gölge, sargı(gövde dibi), parıltı, makara yarıçapı, stil] */
  const ROD_SKIN = [C.pineL, C.pineD, C.wood, C.gold, 4, 'pine'];

  /* ---------- çizimler ---------- */
  // sprite şapkası + sakal (kafa ofsetine göre; karakter sağa bakar, burun x=13)
  function hood(P) {
    for (let x = 7; x <= 10; x++) P(x, 0, C.red);
    for (let x = 5; x <= 11; x++) P(x, 1, x === 6 ? '#e4505a' : C.red);
    for (let x = 4; x <= 12; x++) { P(x, 2, x < 6 ? C.wine : C.red); P(x, 3, x < 6 ? C.wine : C.red); }
    P(4, 1, C.red); P(3, 2, C.red); P(2, 3, C.wine); P(1, 4, C.fur); P(2, 4, C.fur); P(1, 5, C.furS);   // arkaya sarkan uç + ponpon
    for (let x = 3; x <= 13; x++) P(x, 4, x % 3 ? C.fur : C.furS);                                  // kürk kenar
    // sakal + bıyık
    for (let x = 10; x <= 13; x++) P(x, 9, C.fur);
    for (let y = 10; y <= 12; y++) for (let x = 6; x <= 13; x++) P(x, y, (x + y) % 4 ? C.fur : C.furS);
    for (let x = 7; x <= 12; x++) P(x, 13, x % 2 ? C.fur : C.furS);
    for (let x = 8; x <= 11; x++) P(x, 14, C.furS);
    P(6, 9, C.fur); P(6, 8, C.furS);                                                                // favori
  }
  { const _dh = drawHat; drawHat = function (pb, id, ox, oy) { if (id === HOOD) return hood((x, y, c) => pb.set(ox + x, oy + y, c)); return _dh(pb, id, ox, oy); }; }
  { const _pp = personPB;
    personPB = function (look, pose) {
      const pb = _pp(look, pose); const of = outfitOf(look); if (!of || of.id !== SUIT) return pb;
      const walk = String(pose).startsWith('walk') ? (+pose[4]) : -1, bob = (walk === 1 || walk === 3 || pose === 'idle1') ? 1 : 0;
      const tx0 = look.body === 1 ? 4 : 5, tx1 = look.body === 1 ? 12 : 11, ty0 = 13 + bob + (pose === 'sad' ? 1 : 0);
      for (let x = tx0; x <= tx1; x++) { pb.set(x, 19, C.ink); pb.set(x, 21, x % 2 ? C.fur : C.furS); }   // kemer + etek kürkü
      pb.set(9, 19, C.gold); pb.set(10, 19, C.gold); pb.set(9, 20, C.fur);
      for (let x = tx0 + 1; x < tx1; x++) if (pb.has(x, ty0)) pb.set(x, ty0, C.fur);                    // yaka kürkü
      return pb;
    }; }
  { const _po = portraitPB;
    portraitPB = function (look) {
      const pb = _po(look); const of = outfitOf(look);
      if (of && of.id === SUIT) {
        for (let x = 4; x < 36; x++) { if (pb.has(x, 33)) pb.set(x, 33, C.fur); if (pb.has(x, 34)) pb.set(x, 34, C.furS); }
        for (const y of [36, 38]) pb.set(20, y, C.gold);
      }
      if (look.hat === HOOD) {
        pb.ellipse(20, 28, 9, 7, C.furS); pb.ellipse(20, 27, 8, 6, C.fur);
        pb.rect(13, 22, 15, 3, C.fur); pb.rect(14, 24, 5, 1, C.furS); pb.rect(22, 24, 5, 1, C.furS);
        pb.rect(18, 25, 4, 2, '#b24a4a');                                                              // ağız
        const H = WF27_ASSETS && WF27_ASSETS.HAT_PORTRAIT_FN && WF27_ASSETS.HAT_PORTRAIT_FN.wf27_santa_hat;
        if (H) H(pb); else { pb.ellipse(20, 6, 12, 6, C.red); pb.rect(6, 9, 28, 4, C.fur); }
      }
      return pb;
    }; }
  // olta: yalnız oyuncunun oltası, seçiliyse
  { let mine = false;
    const _dp = drawPerson; drawPerson = function (g, look) { mine = !!(typeof S !== 'undefined' && S && look === S.player); return _dp.apply(this, arguments); };
    const _dr = drawRod;
    drawRod = function (g, hx, hy, pose, tension, rodId, flip) {
      if (!mine || flip || !rodOn()) return _dr.apply(this, arguments);
      const i = Math.max(0, RODS.findIndex(r => r.id === rodId)); const keep = HARBOUR_RODS[i]; HARBOUR_RODS[i] = ROD_SKIN;
      try { return _dr.apply(this, arguments); } finally { HARBOUR_RODS[i] = keep; }
    }; }

  /* ikonlar */
  function xmasTree(p, cx, by, h) {
    for (let k = 0; k < 3; k++) { const top = by - h + k * Math.round(h / 4), w = 5 + k * 4; p.poly([[cx, top], [cx + w, top + Math.round(h / 3) + 2], [cx - w, top + Math.round(h / 3) + 2]], k % 2 ? C.pine : C.pineD); }
    p.rect(cx - 2, by - 3, 4, 4, C.wood);
  }
  ic('decor_' + TREE, p => {
    xmasTree(p, 16, 27, 24);
    for (const [x, y, c] of [[13, 10, C.red], [19, 12, C.gold], [11, 17, C.blue], [16, 15, C.red], [21, 18, C.gold], [9, 22, C.red], [15, 21, C.gold], [22, 23, C.blue]]) { p.rect(x, y, 2, 2, c); p.set(x, y, C.fur); }
    for (let x = 10; x <= 22; x += 2) p.set(x, 13 + ((x / 2) | 0) % 2 + (x > 16 ? 2 : 0), '#fff2a8');
    p.poly([[16, 1], [18, 4], [16, 7], [14, 4]], C.gold); p.set(16, 3, '#fff8d0');
    p.rect(5, 27, 7, 4, C.red); p.rect(8, 27, 1, 4, C.gold); p.rect(21, 28, 6, 3, C.blue); p.rect(23, 28, 1, 3, C.fur);
  }, 32, 32);
  ic('decor_' + STOCK, p => {
    p.line(1, 5, 31, 5, C.pineD); for (let x = 1; x < 32; x += 3) p.set(x, 4, C.pine);
    for (const [x, c, t] of [[3, C.red, C.fur], [13, C.pine, C.fur], [23, C.red, C.gold]]) {
      p.rect(x + 1, 6, 1, 2, C.wood); p.rect(x, 8, 6, 3, t);
      p.rect(x + 1, 11, 4, 11, c); p.rect(x + 1, 19, 8, 5, c); p.rect(x + 7, 20, 2, 3, c);
      p.rect(x + 1, 22, 8, 2, x === 13 ? C.pineD : C.wine); p.set(x + 3, 15, t); p.set(x + 3, 13, t);
    }
    for (const x of [10, 20]) { p.ellipse(x, 6, 1.5, 1.5, C.gold); }
  }, 32, 32);
  ic('bc_' + BOAT, p => {
    p.rect(3, 5, 8, 4, C.fur); p.rect(4, 5, 5, 3, '#2a8a8a'); p.rect(2, 4, 9, 1, C.pineD);
    p.poly([[1, 8], [10, 8], [15, 5], [12, 13], [3, 13]], C.pine); p.rect(3, 12, 9, 1, C.pineD);
    p.line(1, 8, 9, 8, C.gold); p.line(9, 8, 14, 5, C.gold); p.line(15, 5, 15, 3, C.gold);
    for (let x = 4; x < 12; x += 3) p.set(x, 10, C.red);
  });
  ic('noel_rod', p => {
    p.line(3, 14, 13, 4, C.wood); p.line(5, 12, 13, 4, C.pineD); p.line(5, 13, 13, 5, C.pineL);
    for (const [x, y] of [[7, 10], [9, 8], [11, 6]]) { p.set(x - 1, y - 1, C.pine); p.set(x + 1, y + 1, C.pine); p.set(x - 1, y + 1, C.pineD); }
    p.set(14, 3, C.gold); p.set(13, 2, C.gold); p.set(15, 2, C.gold); p.set(14, 1, C.gold); p.set(14, 2, '#fff8d0');
    p.rect(2, 12, 3, 3, '#6a7480'); p.set(3, 13, '#e8ecf0');
  });
  ic('noel_scarf', p => { p.rect(3, 4, 10, 3, SCARF_COLOR); p.rect(3, 7, 3, 7, SCARF_COLOR); p.rect(3, 12, 3, 1, C.fur); p.rect(3, 14, 3, 1, C.red); for (let x = 4; x < 13; x += 3) p.set(x, 5, C.red); });
  ic('noel_pack', p => {
    p.rect(2, 6, 12, 9, C.red); p.rect(1, 4, 14, 3, C.wine); p.rect(7, 4, 2, 11, C.gold); p.rect(1, 5, 14, 1, C.gold);
    p.ellipse(5, 3, 2.5, 1.6, C.gold); p.ellipse(11, 3, 2.5, 1.6, C.gold); p.set(8, 3, '#fff2a8');
  });

  /* ---------- sahiplik ---------- */
  const st = () => { if (typeof S === 'undefined' || !S) return null; if (!S.noelPack || typeof S.noelPack !== 'object') S.noelPack = { granted: {}, bonus: false }; if (!S.noelPack.granted) S.noelPack.granted = {}; return S.noelPack; };
  const cos = () => { S.cosmetics = S.cosmetics || {}; return S.cosmetics; };
  const LIST = [SUIT, HOOD, ROD, BOAT, TREE, STOCK, SCARF];
  function owned(id) {
    if (typeof S === 'undefined' || !S || !S.wardrobe) return false;
    switch (id) {
      case SUIT: return S.wardrobe.outfits.includes(id);
      case HOOD: return S.wardrobe.hats.includes(id);
      case BOAT: return !!(S.cosmetics && S.cosmetics.boatColors && S.cosmetics.boatColors.includes(id));
      case TREE: case STOCK: return !!(S.home && S.home.owned.includes(id));
      case ROD: case SCARF: { const s = st(); return !!(s && s.granted[id]); }
    }
    return false;
  }
  /* paketi ver (tek sefer, tekrar çağrılırsa yalnız eksikleri tamamlar). Döner: yeni verilen öğe sayısı */
  function grantAll(src) {
    const s = st(); if (!s) return 0; let n = 0; const at = Date.now();
    const push = (arr, id) => { if (!arr.includes(id)) { arr.push(id); return true; } return false; };
    for (const id of LIST) {
      if (owned(id)) { if (!s.granted[id]) s.granted[id] = { at, src }; continue; }
      if (id === SUIT) push(S.wardrobe.outfits, id); else if (id === HOOD) push(S.wardrobe.hats, id);
      else if (id === BOAT) { cos().boatColors = cos().boatColors || []; push(cos().boatColors, id); }
      else if (id === TREE || id === STOCK) push(S.home.owned, id);
      s.granted[id] = { at, src }; n++;
    }
    if (!s.bonus) { s.bonus = at; S.cash += BONUS_CASH; }
    return n;
  }
  const rodOn = () => !!(typeof S !== 'undefined' && S && S.cosmetics && S.cosmetics.noelRod);
  function setRod(on) { if (on && !owned(ROD)) return false; cos().noelRod = on ? ROD : null; if (on && S.cosmetics.wf27Rod) S.cosmetics.wf27Rod = null; Save.soon(); return true; }
  const scarfOn = () => !!(S && S.player && S.player.scarf === SCARF_COLOR);
  function setScarf(on) { if (on && !owned(SCARF)) return false; S.player.scarf = on ? SCARF_COLOR : null; Save.soon(); return true; }
  // etkinlik oltası seçilirse Noel oltasını bırak (tek olta görünümü)
  if (typeof WinterFest !== 'undefined') { const W = WinterFest.Cosmetics, _sr = W.setRod.bind(W); W.setRod = function (on) { const r = _sr(on); if (on && r && r.ok && S.cosmetics) S.cosmetics.noelRod = null; return r; }; }

  /* ---------- arayüz ---------- */
  // satın alınmamış paket öğeleri listelerde görünmez
  function hideUnowned(fn) {
    const removed = [];
    for (const arr of [HATS, OUTFITS, DECOR, BOAT_COLORS]) for (let i = arr.length - 1; i >= 0; i--) if (arr[i].noel && !owned(arr[i].id)) removed.push([arr, i, arr.splice(i, 1)[0]]);
    try { return fn(); } finally { for (let k = removed.length - 1; k >= 0; k--) { const [arr, i, it] = removed[k]; arr.splice(i, 0, it); } }
  }
  { const _rp = UI.renderPanel.bind(UI); UI.renderPanel = function (keep) { return hideUnowned(() => _rp(keep)); }; }
  { const _wd = UI.P.Wardrobe;
    UI.P.Wardrobe = function (a) {
      const r = _wd.call(this, a); const rows = [];
      if (owned(ROD)) rows.push(`<button class="opt ${rodOn() ? 'on' : ''}" data-a="noelRod">${img('noel_rod', 2)}<b>${esc(T('rod'))}</b><small>${esc(rodOn() ? _t('wf27.worn') : _t('wf27.wear'))}</small></button>`);
      if (owned(SCARF)) rows.push(`<button class="opt ${scarfOn() ? 'on' : ''}" data-a="noelScarf">${img('noel_scarf', 2)}<b>${esc(T('scarf'))}</b><small>${esc(scarfOn() ? _t('wf27.worn') : _t('wf27.wear'))}</small></button>`);
      if (rows.length) r.html += `<h4>${esc(T('title'))}</h4><div class="optgrid">${rows.join('')}</div>`;
      return r;
    }; }
  Object.assign(UI.A, { noelRod() { setRod(!rodOn()); UI.renderPanel(true); }, noelScarf() { setScarf(!scarfOn()); UI.renderPanel(true); } });
  /* paket içeriği önizlemesi (mağaza satırı için) */
  function previewHtml() {
    const L = Object.assign({}, S.player, { outfit: SUIT, hat: HOOD, scarf: null });
    const who = `<img class="pix noelwho" src="${Atlas.url('noel:preview:' + (L.body | 0) + ':' + (L.skin | 0), () => portraitPB(L), 2)}" alt="">`;
    const icons = [['noel_rod', 'rod'], ['bc_' + BOAT, 'boat'], ['decor_' + TREE, 'tree'], ['decor_' + STOCK, 'stockings'], ['noel_scarf', 'scarf'], ['coin', 'cash']];
    return `<div class="noelprev">${who}<div class="iapitems">${icons.map(([ic, k]) => `<span class="noelitem" title="${esc(T(k, [BONUS_CASH]))}">${img(ic, 2)}</span>`).join('')}</div></div>
      <ul class="noellist small">${['suitHood', 'rod', 'boat', 'tree', 'stockings', 'scarf', 'cash'].map(k => `<li>${esc(T(k, [BONUS_CASH]))}</li>`).join('')}</ul>`;
  }
  const count = () => LIST.filter(owned).length;
  return { ID, LIST, owned, grantAll, previewHtml, count, rodOn, setRod, scarfOn, setScarf, BONUS_CASH, ROD_SKIN };
})();
window.NoelPack = NoelPack;
