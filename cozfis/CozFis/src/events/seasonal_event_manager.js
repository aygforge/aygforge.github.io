'use strict';
/* =====================================================================
   Seasonal Event Manager — sezonluk etkinlikler için yeniden kullanılabilir çekirdek (Winter Fest 2027 ile başladı;
   Sevgililer Günü, İlkbahar/Yaz festivalleri vb. aynı API ile eklenir).
   Sorumluluklar:
     • kayıt: SeasonalEvents.register(config)  — config alanları: eventId, enabled, startAt, endAt, shopCloseAt, schemaVersion …
     • zaman: yapılandırılmış saat dilimine göre gün anahtarı (dayKey), cihaz saati geri alınmasına karşı yerel koruma
     • durum: disabled | upcoming | active | ended (mağaza/ödül süresi) | closed
     • kayıt verisi: S.events[eventId] — mevcut kayda geriye uyumlu ek alan (eski kayıtlarda yoksa oluşturulur, normal veriye dokunulmaz)
     • geliştirici araçları: zorla aç/kapat, sanal saat kaydırma (localStorage 'cozfis_event_debug' veya ?wfdebug=1)
   Not: güvenilir sunucu saati yoktur. Koruma yalnız yereldir: saat geri alınınca görülen en son zaman kullanılır (günlük
   görevler yeniden üretilemez); ileri alınan saat çevrimdışı engellenemez (rapora bakın).
   ===================================================================== */
const SeasonalEvents = (() => {
  const REG = {};
  const DEBUG_KEY = 'cozfis_event_debug';
  const parse = s => typeof s === 'number' ? s : Date.parse(s);
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } };
  let dbg = null;
  function debugState() {
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()
        && !/\.debug$/.test(window.__cozfisAppId || '')) return {};
    if (dbg) return dbg;
    try { dbg = JSON.parse(lsGet(DEBUG_KEY) || '{}') || {}; } catch (e) { dbg = {}; }
    try { if (/[?&]wfdebug=1\b/.test(location.search)) dbg.allowed = true; } catch (e) { }
    return dbg;
  }
  function saveDebug() { lsSet(DEBUG_KEY, JSON.stringify(dbg || {})); }

  const api = {
    REG,
    register(cfg) {
      if (!cfg || !cfg.eventId) throw new Error('etkinlik kimliği yok');
      REG[cfg.eventId] = { cfg, start: parse(cfg.startAt), end: parse(cfg.endAt), shopClose: parse(cfg.shopCloseAt || cfg.endAt), migrations: [], init: null };
      return REG[cfg.eventId];
    },
    cfg(id) { return REG[id] && REG[id].cfg; },
    /* ---------- zaman ---------- */
    realNow() { const d = debugState(); return Date.now() + (Number(d.offsetMs) || 0); },
    /* korumalı zaman: kayıtta görülen en son zamandan geriye gidilmez */
    now(id) {
      const t = this.realNow(); const st = this.rawState(id); if (!st) return t;
      const c = st.clock || (st.clock = { maxTs: 0, rollbacks: 0 }); const tol = (REG[id] && REG[id].cfg.clockGuard && REG[id].cfg.clockGuard.toleranceMs) || 300000;
      if (c.maxTs && t < c.maxTs - tol) { if (!c.flagged) { c.rollbacks++; c.flagged = true; } return c.maxTs; }
      c.flagged = false; if (t > c.maxTs) c.maxTs = t; return Math.max(t, c.maxTs - tol);
    },
    dayKey(id, ts) { const r = REG[id]; const off = (r && r.cfg.dailyResetUtcOffsetMinutes != null ? r.cfg.dailyResetUtcOffsetMinutes : 180) * 60000; return Math.floor(((ts != null ? ts : this.now(id)) + off) / 86400000); },
    msToNextDay(id) { const r = REG[id]; const off = (r.cfg.dailyResetUtcOffsetMinutes != null ? r.cfg.dailyResetUtcOffsetMinutes : 180) * 60000; const t = this.now(id); return 86400000 - ((t + off) % 86400000); },
    /* ---------- durum ---------- */
    status(id) {
      const r = REG[id]; if (!r) return 'closed'; const d = debugState(); const f = d.force && d.force[id];
      if (f === 'active' || f === 'ended' || f === 'closed' || f === 'upcoming') return f;
      if (!r.cfg.enabled) return 'disabled';
      const t = this.now(id);
      if (t < r.start) return 'upcoming'; if (t < r.end) return 'active'; if (t < r.shopClose) return 'ended'; return 'closed';
    },
    active(id) { return this.status(id) === 'active'; },
    /* etkinlik bitti mi (yeni kazanım yok) — disabled/upcoming da "kapalı" sayılır */
    earning(id) { return this.active(id); },
    shopOpen(id) { const s = this.status(id); return s === 'active' || s === 'ended'; },
    remainingMs(id) { const r = REG[id]; const s = this.status(id); const t = this.now(id); if (s === 'active') { const d = debugState(); return d.force && d.force[id] === 'active' && t >= r.end ? 7 * 86400000 : Math.max(0, r.end - t); } if (s === 'ended') return Math.max(0, r.shopClose - t); return 0; },
    /* etkinliğin kaçıncı günü (1'den) — günlük görev ve telafi hesabı için */
    eventDay(id) { const r = REG[id]; const d0 = this.dayKey(id, r.start); return this.dayKey(id) - d0 + 1; },
    /* ---------- kayıt verisi ---------- */
    rawState(id) { return (typeof S !== 'undefined' && S && S.events && S.events[id]) || null; },
    state(id) {
      if (typeof S === 'undefined' || !S) return null; const r = REG[id]; if (!r) return null;
      if (!S.events || typeof S.events !== 'object') S.events = {};
      let st = S.events[id];
      if (!st) st = S.events[id] = { eventId: id, schemaVersion: r.cfg.schemaVersion, createdAt: Date.now(), clock: { maxTs: 0, rollbacks: 0 }, history: [] };
      if (r.init) r.init(st);
      if ((st.schemaVersion | 0) < r.cfg.schemaVersion) { for (const m of r.migrations) if ((st.schemaVersion | 0) < m.to) { m.fn(st); st.schemaVersion = m.to; } st.schemaVersion = r.cfg.schemaVersion; }
      return st;
    },
    onInit(id, fn) { REG[id].init = fn; },
    migration(id, to, fn) { REG[id].migrations.push({ to, fn }); REG[id].migrations.sort((a, b) => a.to - b.to); },
    log(id, type, data) { const st = this.state(id); if (!st) return; (st.history = st.history || []).push(Object.assign({ t: type, at: this.now(id), day: typeof S !== 'undefined' && S ? S.day : 0 }, data || {})); if (st.history.length > 80) st.history.splice(0, st.history.length - 80); },
    /* ---------- geliştirici araçları ---------- */
    debug: {
      get state() { return debugState(); },
      allowed() { const d = debugState(); if (d.allowed) return true; try { return !!(window.Capacitor && window.__cozfisAppId && /\.debug$/.test(window.__cozfisAppId)); } catch (e) { return false; } },
      force(id, st) { const d = debugState(); d.force = d.force || {}; if (st) d.force[id] = st; else delete d.force[id]; d.allowed = true; saveDebug(); },
      shift(ms) { const d = debugState(); d.offsetMs = (Number(d.offsetMs) || 0) + ms; d.allowed = true; saveDebug(); },
      reset() { dbg = { allowed: debugState().allowed }; saveDebug(); }
    }
  };
  /* debug APK tespiti (com.aygforge.cozfis.debug) — yalnız geliştirici panelini göstermek için */
  try { const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (App && App.getInfo) App.getInfo().then(i => { window.__cozfisAppId = i && i.id; }).catch(() => { }); } catch (e) { }
  return api;
})();
window.SeasonalEvents = SeasonalEvents;
