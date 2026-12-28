'use strict';
/* =====================================================================
   Yayın anahtarı: hazır olan ama henüz açılmayan bölgeler.
     farm  : Başak Kasabası (kasaba, göl, bahçe, mini oyunlar)
     isles : Pusula Adaları (adalar, sefer, ada çarşıları, balık müzesi)
   Yayınlamak için ilgili değeri false yapıp yeni sürüm almak yeterlidir; kayıttaki ilerlemeye dokunulmaz.
   Kapalıyken: düğmeler soluk görünür, dokununca "çok yakında" yazar; hiçbir yoldan içeri girilmez,
   kaydı içeride kalmış oyuncu ana kasabada açılır. Ana kasabadaki dükkân içleri, evdeki odalar,
   dolap, tekneler ve Yılbaşı kasabası açık kalır.
   ===================================================================== */
const ComingSoon = (() => {
  const state = { farm: true, isles: true };
  const pickText = o => o[I18N.lang] || o.en;
  const text = () => pickText({ tr: 'Çok yakında bir sonraki güncellemede', en: 'Coming very soon in the next update', es: 'Muy pronto, en la próxima actualización', de: 'Sehr bald im nächsten Update', fr: 'Très bientôt, dans la prochaine mise à jour', 'pt-BR': 'Muito em breve, na próxima atualização' });
  const word = () => pickText({ tr: 'Çok yakında', en: 'Coming soon', es: 'Muy pronto', de: 'Demnächst', fr: 'Bientôt', 'pt-BR': 'Em breve' });
  let last = 0;
  function tell() { const n = performance.now(); if (n - last < 1500) return; last = n; Sound.sfx('click'); UI.toastNow(text(), 'info', 'star'); }

  /* hangi sahne / pencere hangi bölgeye ait */
  const SCENES = { FarmTown: 'farm', FarmGame: 'farm', Isles: 'isles', Sailing: 'isles', ReefGallery: 'isles' };
  function sceneArea(name, p) {
    if (name === 'FarmLake') return p && p.cp != null ? 'isles' : 'farm';
    if (name === 'ShopRoom') return p && p.from === 'FarmTown' ? 'farm' : p && p.from === 'Isles' ? 'isles' : null;
    return SCENES[name] || null;
  }
  const FARM_PANELS = ['FarmGuide', 'FarmShop', 'FarmHome', 'FarmWear', 'FarmFlowers', 'FarmBooks', 'FarmCafe', 'FarmBoard', 'FarmFair', 'FarmGarden', 'FarmLakeP', 'FarmPlay', 'FarmNews'];
  const ISLE_PAGES = ['atlas', 'log', 'specimen', 'store', 'talk', 'bell'];
  const kitchenShut = () => state.farm && !Farm.Kitchen.has('stove') && !Farm.Kitchen.has('oven');
  function panelArea(name, a) {
    if (FARM_PANELS.includes(name)) return 'farm'; if (name === 'FarmKitchen') return kitchenShut() ? 'farm' : null;
    return name === 'Compass' && ISLE_PAGES.includes(a && a.page) ? 'isles' : null;
  }
  const shut = area => !!area && state[area];

  /* ---- giriş kapıları ---- */
  { const _go = go; go = function (name, p) {
    if (!shut(sceneArea(name, p))) return _go(name, p); tell();
    if (!Game.scene || Game.sceneName === 'MainMenu' || shut(sceneArea(Game.sceneName, Game.scene))) return _go('Town', {});
  }; }
  { const _o = UI.openPanel; UI.openPanel = function (name, a) { if (shut(panelArea(name, a))) return tell(); return _o.apply(this, arguments); }; }
  { const _c = UI.A.cp; UI.A.cp = function (d) {      // pusula düğmeleri: ada işlemleri kapalıyken yalnız bilgi verir
    if (state.isles && (['atlas', 'isle', 'district', 'sail', 'reef', 'quest', 'craft'].includes(d.c) || d.c === 'page' && ISLE_PAGES.includes(d.i))) return tell(); return _c.call(this, d);
  }; }
  { const T = Game.scenes.Town, _i = T.interact.bind(T); T.interact = function (d) { d = d || this.near; if (d && d.id === 'farmroad' && state.farm) { this.input(0); return tell(); } return _i(d); }; }
  { const _m = UI.A.mapGo; UI.A.mapGo = function (d) { if (d.id === 'farmroad' && state.farm) return tell(); return _m.call(this, d); }; }
  /* kapalı bölgede kalan kayıt ana kasabada açılır; son konum bilgisi bölge açılınca yine geçerlidir */
  { const _r = Compass.resume; Compass.resume = function () { const a = S && S.compass && S.compass.last; if (a && state.isles && !Number.isInteger(a.room)) return false; return _r(); }; }
  { const _n = Farm.news; Farm.news = function () { return state.farm ? false : _n(); }; }

  /* ---- görünüm: soluk düğmeler css/release.css içinde, gövde sınıfına bağlı ---- */
  { const _t = UI.townBar; UI.townBar = function (sc) { _t.call(this, sc); const b = this.bottom.querySelector('.bc [data-a="interact"]'); if (b) b.classList.toggle('soon', state.farm && !!sc.near && sc.near.id === 'farmroad'); }; }
  { const _h = UI.homeBar; UI.homeBar = function (sc) { _h.call(this, sc); const b = this.bottom.querySelector('.bc [data-id="kitchen"]'); if (b) b.classList.toggle('soon', kitchenShut()); }; }
  /* liman rehberi (ana kasabanın dükkânları) ada haritasından açılıyordu; kapalıyken kasaba haritasında durur */
  { const _p = UI.P.TownMap; UI.P.TownMap = function (x) { const r = _p.call(this, x); if (state.isles) r.html = r.html.replace('<div class="cpNav">', `<div class="cpNav"><button class="btn g" data-a="cp" data-c="page" data-i="harbour">${img('star', 1)} ${esc(REGION.sakin_liman.name)}</button>`); return r; }; }
  /* adalara özgü yemler ada balıkları içindir: kapalıyken yalnız elinde olanlar listelenir */
  const baits = () => BAITS.filter(b => !state.isles || !['krill', 'pearl', 'glow'].includes(b.id) || S.baitStock[b.id] > 0);
  function apply() { for (const k in state) document.body.classList.toggle('soon-' + k, state[k]); if (S && Game.scene && Game.sceneName === 'Town') UI.townBar(Game.scene); }
  function set(k, v) { if (k in state) { state[k] = !!v; apply(); } }
  apply();
  return { get farm() { return state.farm; }, get isles() { return state.isles; }, set, text, word, baits, sceneArea, panelArea, SCENES, FARM_PANELS, ISLE_PAGES };
})();
window.ComingSoon = ComingSoon;
