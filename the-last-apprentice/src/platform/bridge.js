// Native shell adapter. The web build has no shell, so every call is an honest no-op that reports "unavailable".
// A future Android / iOS / Steam wrapper replaces this object; the game never pretends that a sync, ad or purchase happened.
const na = () => Promise.resolve({ ok: false, why: 'unavailable' });
export const bridge = { name: 'web', available: false, unlockAchievement: na, haptic() {}, lockPortrait: na, onBack() {} };
// Android opens a downloaded page in a file viewer that accepts the request, never finishes the switch and stops drawing the page.
// So the button is not offered there. Elsewhere a switch that leaves the page at its old, small size is undone.
const phone = () => /Android/i.test(navigator.userAgent), viewer = () => phone() && !/^https?:$/.test(location.protocol);
let stuck = false;
export const canFullscreen = () => !stuck && !viewer() && !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);
export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) { await document.exitFullscreen(); return true; }
    const w = innerWidth, h = innerHeight; await Promise.race([document.documentElement.requestFullscreen(), new Promise((ok, no) => setTimeout(() => no(new Error('late')), 2500))]);
    if (!phone()) return true; for (let i = 0; i < 12; i++) { await new Promise(ok => setTimeout(ok, 100)); if (innerWidth !== w || innerHeight !== h || innerHeight >= screen.height * 0.9) return true; }
  } catch (e) { if (!document.fullscreenElement) return false; }
  stuck = true; try { await document.exitFullscreen(); } catch (e) { /* already out */ } return false;
}
