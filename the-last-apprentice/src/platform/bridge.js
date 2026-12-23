// Native shell adapter. The web build has no shell, so every call is an honest no-op that reports "unavailable".
// A future Android / iOS / Steam wrapper replaces this object; the game never pretends that a sync, ad or purchase happened.
const na = () => Promise.resolve({ ok: false, why: 'unavailable' });
export const bridge = { name: 'web', available: false, unlockAchievement: na, haptic() {}, lockPortrait: na, onBack() {} };
export const canFullscreen = () => !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);
export async function toggleFullscreen() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); return true; } catch (e) { return false; } }
