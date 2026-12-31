// Klavye, fare ve dokunma → tek yön vektörü + ayrık eylemler. Arayüz öğeleri kendi olaylarını tüketir.
const KEY = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const ACT = { KeyE: 'action', Space: 'action', Enter: 'action', KeyF: 'second', KeyQ: 'tray', Tab: 'bag', KeyR: 'rotate', Escape: 'back', KeyM: 'map', KeyJ: 'book' };
export class Input {
  constructor(app, world, joy) {
    this.app = app; this.world = world; this.joy = joy; this.knob = joy.firstElementChild; this.keys = new Set(); this.stick = null; this.taps = new Map(); this.touch = false; this.vec = [0, 0];
    addEventListener('keydown', (e) => this.down(e)); addEventListener('keyup', (e) => { this.keys.delete(e.code); this.update(); });
    addEventListener('blur', () => this.reset());
    world.addEventListener('pointerdown', (e) => this.pd(e)); world.addEventListener('pointermove', (e) => this.pm(e));
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) world.addEventListener(n, (e) => this.pu(e, n));
    world.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !this.touch) { this.touch = true; app.onTouch(); } }, true);
  }
  typing(e) { const n = e.target; return n && (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA' || n.tagName === 'SELECT'); }
  down(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (this.typing(e) && e.code !== 'Escape') return;
    const a = ACT[e.code], v = KEY[e.code];
    if (this.app.modals.open || this.app.screen !== 'game') { if (a === 'back') { e.preventDefault(); this.app.back(); } else if (v && e.code.startsWith('Arrow')) this.app.navFocus(v, e); return; }
    if (v) { e.preventDefault(); if (!e.repeat) { this.keys.add(e.code); if (this.app.nudge(v)) this.keys.delete(e.code); this.update(); } return; }
    if (!a) return;
    if ((a === 'action') && e.target && e.target.tagName === 'BUTTON' && e.code !== 'KeyE') return; // odaktaki düğme kendi tıklamasını alır
    e.preventDefault(); if (e.repeat) return; this.app.key(a);
  }
  update() {
    let x = 0, y = 0; for (const k of this.keys) { x += KEY[k][0]; y += KEY[k][1]; }
    if (this.stick) { x = this.stick.vx; y = this.stick.vy; }
    const l = Math.hypot(x, y); this.vec = l > 1 ? [x / l, y / l] : [x, y];
  }
  local(e) { const r = this.world.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  pd(e) {
    if (!this.app.playing) return; if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    try { this.world.setPointerCapture(e.pointerId); } catch { /* yakalama desteklenmiyor */ }
    const [x, y] = this.local(e), mode = this.app.settings.joystick, r = this.world.getBoundingClientRect(), p = { x, y, t: e.timeStamp, moved: false, touch: e.pointerType !== 'mouse' };
    this.taps.set(e.pointerId, p);
    if (p.touch && mode !== 'off' && !this.stick && !this.app.mode && x < r.width * 0.5 && y > r.height * 0.22) { const f = mode === 'fixed' ? this.home() : [x, y]; if (mode === 'fixed' && Math.hypot(x - f[0], y - f[1]) > 74) return; this.stick = { id: e.pointerId, cx: f[0], cy: f[1], vx: 0, vy: 0, live: mode === 'fixed' }; if (mode === 'fixed') this.move(x, y); }
    if (this.app.mode) this.app.hover(x, y);
  }
  home() { const r = this.world.getBoundingClientRect(); return [Math.max(84, r.width * 0.1), r.height - 88]; }
  pm(e) {
    const [x, y] = this.local(e), p = this.taps.get(e.pointerId);
    if (p && Math.hypot(x - p.x, y - p.y) > 10) p.moved = true;
    if (this.stick && this.stick.id === e.pointerId) { if (!this.stick.live && p && p.moved) { this.stick.live = true; } if (this.stick.live) this.move(x, y); } else if (this.app.playing) this.app.hover(x, y, !!p);
  }
  move(x, y) { const s = this.stick; let dx = x - s.cx, dy = y - s.cy; const l = Math.hypot(dx, dy), M = 46; if (l > M) { dx *= M / l; dy *= M / l; } const k = Math.hypot(dx, dy) / M; s.vx = k < 0.18 ? 0 : dx / M; s.vy = k < 0.18 ? 0 : dy / M; const n = Math.hypot(s.vx, s.vy); if (n > 0) { const u = Math.min(1, 0.55 + n * 0.5) / n; s.vx *= u; s.vy *= u; } this.showJoy(s.cx, s.cy, dx, dy); this.update(); }
  showJoy(cx, cy, dx, dy) { const j = this.joy; j.classList.add('on'); j.style.transform = `translate(${cx - 56}px,${cy - 56}px)`; this.knob.style.transform = `translate(${dx}px,${dy}px)`; }
  pu(e, type) {
    const p = this.taps.get(e.pointerId); if (!p) return; this.taps.delete(e.pointerId);
    const st = this.stick && this.stick.id === e.pointerId ? this.stick : null, used = st && (st.vx || st.vy || p.moved);
    if (st) { this.stick = null; this.hideJoy(); this.update(); }
    if (type !== 'pointerup' || !this.app.playing || used || (p.moved && !this.app.mode)) return;
    if (e.timeStamp - p.t < 700 || this.app.mode) { const [x, y] = this.local(e); this.app.tap(x, y, p.touch); }
  }
  hideJoy() { this.joy.classList.remove('on'); this.knob.style.transform = ''; if (this.app.settings.joystick === 'fixed' && this.touch) { const [x, y] = this.home(); this.joy.style.transform = `translate(${x - 56}px,${y - 56}px)`; this.joy.classList.add('rest'); } else this.joy.classList.remove('rest'); }
  reset() { this.keys.clear(); this.stick = null; this.taps.clear(); this.vec = [0, 0]; this.hideJoy(); }
}
