// Oyunun dili. Türkçe kaynak koddur; İngilizce paket derlemede üretilir (tools/build.mjs) ve
// derleme bu dosyanın içeriğini İngilizce sürümüyle değiştirir (LANG = 'en' ve etiket geri eşlemesi).
export const LANG = 'tr';

/** Sayı biçimi için yerel ayar */
export const LOCALE = 'tr-TR';

/**
 * Seçenek etiketinin Türkçe kaynak hali. Etiket üzerinden yapılan sınıflandırmalar (animasyon seçimi,
 * dalış bonusu…) her dilde aynı sonucu versin diye Türkçe metin üzerinde çalışır.
 */
export function srcLabel(s) {
  return s || '';
}

/** Kayıtlı dil tercihi ('tr' | 'en' | null) */
export function savedLang() {
  try { const v = globalThis.localStorage?.getItem('tof.lang'); return v === 'tr' || v === 'en' ? v : null; } catch { return null; }
}

/** Dili değiştirip oyunu yeniden yükler */
export function switchLang(l) {
  try { globalThis.localStorage?.setItem('tof.lang', l); } catch { /* depolama kapalı */ }
  try { globalThis.location?.reload(); } catch { /* yok */ }
}
