// Debug araçları yalnız geliştirme (vite dev) veya açıkça istenen test derlemesinde (VITE_EVENT_DEBUG=1) açılır.
// Vite bu ifadeyi derleme anında sabite çevirir; production `npm run build` içinde false olur ve debug kodu
// (debug paneli, Asset Preview, etkinlik zaman geçersiz kılma) paketten tamamen atılır. Node testlerinde false.
export const DEBUG_TOOLS = typeof import.meta.env !== 'undefined' && !!(import.meta.env.DEV || import.meta.env.VITE_EVENT_DEBUG === '1');
