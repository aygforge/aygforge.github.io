// Dil seçimi (V1.1): içerik tabloları kurulmadan ÖNCE, doğrulanmış kayıt zarfından okunur. Değişince sayfa yeniden
// yüklenir; böylece veri tablolarındaki TR/EN metinler (LM_EN ? en : tr) tek kez ve tutarlı seçilir.
// Node (testler) / bozuk kayıt: Türkçe.
export const APP_VERSION = 'V1.8.0-C'; // V1.8-C Tactical Enemy Formations, Build Strategy & Campaign Balance — internal dev build (Android stays VC20 / 1.7.0; final V1.8.0 = VC21)
export const LM_LANG = (() => {
  try {
    const keys = ['kepceUstasi.save.v1', 'kepceUstasi.save.v1.bak'];
    if (typeof import.meta.env !== 'undefined' && (import.meta.env.DEV || import.meta.env.VITE_EVENT_DEBUG === '1')) keys.unshift('kepceUstasi.save.v1.debug'); // debug builds
    for (const k of keys) {
      const a = JSON.parse(globalThis.localStorage?.getItem(k) || 'null');
      if (!a || typeof a.data !== 'string') continue;
      let h = 0x811c9dc5;
      for (let i = 0; i < a.data.length; i++) {
        h ^= a.data.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
      }
      if ((h >>> 0).toString(16) !== a.sum) continue;
      const v = JSON.parse(a.data).settings?.language;
      return v === 'en' || v === 'tr' ? v : 'tr';
    }
  } catch {
    /* no storage */
  }
  // V1.3: first launch (no save yet) follows the device language; the language picker confirms it
  const nav = (globalThis.navigator?.languages?.[0] || globalThis.navigator?.language || '').toLowerCase();
  if (typeof document === 'undefined') return 'tr'; // tests / node
  return nav.startsWith('tr') ? 'tr' : 'en';
})();
export const LM_EN = LM_LANG === 'en';
export const GAME_NAME = LM_EN ? 'Ladle Master' : 'Kepçe Ustası';

if (typeof document !== 'undefined') {
  document.documentElement.lang = LM_LANG;
  document.title = `${GAME_NAME} — ${APP_VERSION}`;
  const boot = document.getElementById('boot');
  if (boot && LM_EN) boot.textContent = 'Loading Ladle Master…';
  const rot = document.getElementById('rotate');
  if (rot && LM_EN) rot.innerHTML = '<div>↻<br />Please hold your phone <b>upright</b>.<br />This game is designed for portrait mode.</div>';
}
