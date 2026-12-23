'use strict';
/* =====================================================================
   07_realtime.js : gerçek zaman çekirdeği (VC21)
     RT      : telefon saati → oyun günü, gün ışığı, hafta numarası, geri sayım metinleri
     Energy  : 2 dakikada +1 enerji (oyun kapalıyken de), saat geri alma koruması
   Mevsim oyun içinde ilerlemez; mevsim yalnızca güncellemeyle (SEASON_NOW) değişir.
   Testler RT._now ile saati sabitleyebilir.
   ===================================================================== */
const SEASON_NOW = 'winter';
const RT = {
  _now: null,
  MIN: 60000, HOUR: 3600000,
  now() { return this._now != null ? this._now : Date.now(); },
  date(off) { const d = new Date(this.now()); if (off) d.setDate(d.getDate() + off); return d; },
  /* cihazın yerel takvim günü */
  key(off) { const d = this.date(off); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  num(key) { const [y, m, d] = key.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); },
  /* pazartesi başlayan hafta numarası */
  week(off) { return Math.floor((this.num(this.key(off)) + 3) / 7); },
  weekday(off) { return this.date(off).getDay(); },
  /* 06–17 gündüz, 17–20 akşamüstü, 20–06 gece */
  light() { const h = this.date().getHours(); return h >= 6 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'evening' : 'night'; },
  dark() { return this.light() !== 'day'; },
  left(ms) { const m = Math.max(1, Math.ceil(ms / this.MIN)), h = Math.floor(m / 60); return h ? _t('rt.left_hm', [h, m % 60]) : _t('rt.left_m', [m]); },
  shortDate(off) { try { return new Intl.DateTimeFormat(I18N.lang, { day: 'numeric', month: 'short' }).format(this.date(off)); } catch (e) { return this.key(off).slice(5); } },
  st() {
    const r = S.rt || (S.rt = {}); if (!r.lights) r.lights = {}; if (!r.eAt) r.eAt = 0; if (!r.day) r.day = '';
    return r;
  },
  /* gün değişimi atış, sefer veya yarışma sürerken ertelenir */
  busy() { return !!(S.pendingCast || S.pendingCatch || S.trip || Comp.active() || (Fishing.ctx && Fishing.phase !== 'READY')); },
  /* eski kayıtların gerçek zamana ilk geçişi: enerji dolar, süren filo görevleri saate çevrilir */
  bind() {
    const r = this.st(); if (r.day) return false;
    r.day = this.key(); r.eAt = this.now(); S.energy = Math.max(S.energy, Energy.cap());
    Fleet.toClock(); return true;
  },
  /* gerçek takvimde yeni gün: girilmeyen günler ilan yakmaz, oyun günü en çok 1 ilerler */
  rollover() {
    const r = this.st(), k = this.key(); if (k === r.day) return null;
    const diff = this.num(k) - this.num(r.day);
    if (diff < 0) { if (diff < -2) r.day = k; return null; }        // saat geri alınmış: gün yeniden verilmez
    if (this.busy()) return null;
    r.day = k; return World.nextDay();
  },
  /* saniyede bir ve oyuna dönüşte çağrılır */
  tick() {
    if (!S || QA.silent || !Game.sceneName || ['MainMenu', 'CharacterCreator'].includes(Game.sceneName)) return;
    this.bind(); const e0 = S.energy; Energy.sync();
    const rep = this.rollover(); Fleet.onTime();
    if (rep) { Save.backup(); UI.refresh(); UI.morning(); }
    else if (S.energy !== e0) { Save.soon(); UI.hud(); }
    else UI.energyClock();
    const l = this.light(); if (l !== this._light) { if (this._light) UI.refresh(); this._light = l; }
  }
};

const Energy = {
  MS: 120000, OVER: 200,
  premium() { return false; },                                       // monetization.js bağlar
  cap() { return CORE.daily_energy + (this.premium() ? 30 : 0); },
  sync() {
    const r = RT.st(), n = RT.now(), cap = this.cap();
    if (!r.eAt || S.energy >= cap) { r.eAt = n; return; }
    /* saat ileri alınıp geri çekilirse yenileme, gerçek saat yetişene kadar bekler (en çok tam dolum süresi) */
    r.eAt = Math.min(r.eAt, n + CORE.daily_energy * this.MS);
    const k = Math.floor((n - r.eAt) / this.MS); if (k <= 0) return;
    S.energy = Math.min(cap, S.energy + k); r.eAt = S.energy >= cap ? n : r.eAt + k * this.MS;
  },
  nextMs() { return S.energy >= this.cap() ? 0 : Math.max(0, RT.st().eAt + this.MS - RT.now()); },
  /* n enerjiye ulaşmak için kalan süre */
  waitMs(n) { return S.energy >= n ? 0 : this.nextMs() + (n - S.energy - 1) * this.MS; },
  spend(n) { this.sync(); S.energy = Math.max(0, S.energy - n); if (S.trip) S.trip.eUsed = (S.trip.eUsed || 0) + n; },
  add(n) { this.sync(); S.energy = Math.min(this.OVER, S.energy + n); return S.energy; }
};
