// V1.6 pilot. Local extensions to widgets.js for the lobby and equipment screens.
// Geometry is in the game's existing 540-unit coordinate space. No DOM or extra render loop.
import { text, badge } from './widgets.js';

export const paint = {
  ink: 0x1d1530,
  night: 0x29213d,
  base: 0x372e50,
  well: 0x201930,
  ivory: '#fff3d8',
  dim: '#d0c6e1',
  gold: '#ffda72',
  tea: '#50293a',
  panel: [0x494065, 0x322943, 0x66577f],
  quiet: [0x3b3255, 0x29223e, 0x52466e],
  dark: [0x30273f, 0x201934, 0x453856],
  red: [0xe94842, 0x9c2436, 0xff8961],
  green: [0x39945b, 0x20614c, 0x72cf72],
  honey: [0xffbd42, 0xb95b28, 0xffed93],
  muted: [0x534c66, 0x383045, 0x69647c],
  timber: [0x854128, 0x512330, 0xc66d35],
  paper: [0xffedc2, 0xbd7850, 0xfff9dc],
};

export const icon = (s, x, y, name, size = 48) => s.add.image(x, y, 'pilot', name).setDisplaySize(size, size);
export function fit(t, width) {
  const k = Math.min(1, width / Math.max(1, t.width));
  return t.setScale(k);
}
export function type(s, x, y, value, size, width, opts = {}) {
  const label = text(s, x, y, String(value), size, opts.color || paint.ivory, {
    strokeThickness: opts.outline ?? 0,
    shadow: false,
    stroke: opts.ink || '#1d1530',
    ox: opts.left ? 0 : opts.right ? 1 : 0.5,
    align: opts.left ? 'left' : opts.right ? 'right' : 'center',
    weight: opts.weight || 'bold',
    wrap: opts.wrap ? width : undefined,
    lineSpacing: 0,
  });
  return fit(label, width);
}

// A two-step bevel repeats the sprite outline without anti-aliased round corners.
export function cut(g, x, y, w, h, color, r = 6, alpha = 1) {
  r = Math.max(0, Math.min(r, Math.floor(w / 2), Math.floor(h / 2)));
  g.fillStyle(color, alpha);
  if (r < 2) return g.fillRect(x, y, w, h);
  const d = Math.ceil(r / 2);
  g.fillRect(x + r, y, w - r * 2, d);
  g.fillRect(x + d, y + d, w - d * 2, r - d);
  g.fillRect(x, y + r, w, h - 2 * r);
  g.fillRect(x + d, y + h - r, w - 2 * d, r - d);
  return g.fillRect(x + r, y + h - d, w - r * 2, d);
}
export function plate(s, x, y, w, h, skin = paint.panel, opt = {}) {
  const g = s.add.graphics();
  const [base, shade, light] = skin;
  const { rim = paint.ink, r = 9, depth = 5, edge = 3 } = opt;
  const l = Math.round(x - w / 2),
    top = Math.round(y - h / 2);
  if (depth) cut(g, l, top + 3, w, h, 0x160f25, r, 0.48);
  cut(g, l, top, w, h, rim, r);
  cut(g, l + edge, top + edge, w - 2 * edge, h - 2 * edge, shade, r - 3);
  cut(g, l + edge, top + edge, w - 2 * edge, h - 2 * edge - depth, light, r - 3);
  cut(g, l + edge, top + edge + 3, w - 2 * edge, h - 2 * edge - depth - 3, base, r - 3);
  return g;
}
export function meter(s, x, y, w, h, portion, fill = 0xffbc43, back = paint.well) {
  const g = s.add.graphics();
  cut(g, x, y, w, h, back, 4);
  const n = Math.round((w - 4) * Math.max(0, Math.min(1, portion)));
  if (n) {
    cut(g, x + 2, y + 2, n, h - 4, fill, 2);
    if (n > 5) g.fillStyle(0xffffff, 0.3).fillRect(x + 4, y + 2, n - 4, 2);
  }
  return g;
}

// Same pointer lifecycle and label interface as button(). Only the initiating pointer can trigger a tap.
export function press(s, x, y, w, h, go, options = {}) {
  const c = s.add.container(x, y).setSize(w, h).setInteractive({ useHandCursor: true });
  const body = s.add.container(0, 0);
  c.add(body);
  c.faceGroup = body;
  let enabled = options.enabled ?? true,
    owner = null;
  const up = () => {
    owner = null;
    body.y = 0;
  };
  c.isEnabled = () => enabled;
  c.setEnabled = (v) => {
    enabled = !!v;
    up();
    return c;
  };
  c.on('pointerdown', (p, u, v, e) => {
    e?.stopPropagation?.();
    if (!enabled || owner !== null) return;
    owner = p?.id ?? 0;
    body.y = options.travel ?? 3;
  });
  c.on('pointerout', (p) => {
    if ((p?.id ?? 0) === owner) up();
  });
  c.on('pointerup', (p, u, v, e) => {
    e?.stopPropagation?.();
    if (!enabled || owner !== (p?.id ?? 0)) return;
    up();
    go?.();
  });
  return c;
}
export function caption(c, label) {
  c.faceGroup.add(label);
  c.label = label;
  return c;
}
export function counter(s, x, y, w, name, value, opts = {}) {
  const c = opts.onTap ? press(s, x, y, w, 62, opts.onTap) : s.add.container(x, y);
  const b = c.faceGroup || c;
  const g = s.add.graphics();
  cut(g, -w / 2, -23, w, 48, 0x564967, 9);
  cut(g, -w / 2, -24, w, 46, paint.well, 9);
  const small = opts.timer;
  const label = type(s, 15, small ? -8 : 0, value, opts.size || 21, w - 44, { color: opts.color });
  b.add([g, icon(s, -w / 2 + 18, 0, name, 36), label]);
  if (small) {
    c.timer = type(s, 15, 11, '', 14, w - 40, { color: '#a2e2fa' });
    b.add(c.timer);
  }
  c.value = label;
  c.setValue = (v) => {
    if (label.text !== String(v)) fit(label.setText(String(v)), w - 44);
    return c;
  };
  return c;
}
export function shortcut(s, x, y, w, h, label, art, go, opts = {}) {
  const c = press(s, x, y, w, h, go);
  const b = c.faceGroup;
  b.add(plate(s, 0, 0, w - 4, h - 5, opts.skin || paint.quiet, { depth: 4 }));
  b.add(icon(s, 0, -11, art, opts.size || 44).setAlpha(opts.locked ? 0.74 : 1));
  caption(c, type(s, 0, h / 2 - 20, label, opts.font || 14, w - 13, { color: opts.locked ? paint.dim : paint.ivory }));
  if (opts.locked) b.add(icon(s, w / 2 - 18, -h / 2 + 18, 'lock', 21));
  if (opts.dot) b.add(badge(s, w / 2 - 10, -h / 2 + 11));
  return c;
}
export function arrowButton(s, x, y, forward, go, enabled = true) {
  const c = press(s, x, y, 68, 72, go, { enabled });
  c.faceGroup.add(plate(s, 0, 0, 57, 56, enabled ? paint.timber : paint.dark, { r: 10 }));
  c.faceGroup.add(
    icon(s, 0, -2, 'arrow', 33)
      .setFlipX(!forward)
      .setAlpha(enabled ? 1 : 0.42),
  );
  return c;
}
export function lobbyHeader(s, save) {
  s.add.rectangle(0, 0, s.W, s.H, paint.base).setOrigin(0);
  s.tipPill = counter(s, 73, 34, 124, 'coin', save.tips);
  s.partsPill = counter(s, 191, 34, 98, 'parts', save.currencyParts);
  s.sealPill = counter(s, 291, 34, 88, 'seal', save.bossSeals || 0);
  s.energyPill = counter(s, 404, 34, 124, 'energy', '', { timer: true, onTap: () => s.openEnergy() });
  s.energyTimer = s.energyPill.timer;
  const button = press(s, 502, 34, 66, 64, () => s.openSettings());
  button.faceGroup.add([plate(s, 0, 0, 55, 54), icon(s, 0, -2, 'settings', 39)]);
}
export function navBar(s, parent, selected, items) {
  const width = s.W / 5,
    y = s.H - 55;
  const g = s.add.graphics();
  g.fillStyle(paint.ink).fillRect(0, y - 55, s.W, 110);
  g.fillStyle(paint.base).fillRect(0, y - 50, s.W, 102);
  g.fillStyle(0x675581).fillRect(0, y - 50, s.W, 3);
  parent.add(g);
  items.forEach(([label, frame, go, dot, custom], i) => {
    const active = i === selected,
      x = Math.round((i + 0.5) * width);
    if (i > 0 && !active && selected !== i - 1) g.fillStyle(0x261d39).fillRect(i * width - 1, y - 31, 2, 66);
    const c = press(s, x, y - (active ? 5 : 0), width, active ? 115 : 104, go);
    parent.add(c);
    const b = c.faceGroup;
    if (active) b.add(plate(s, 0, -3, 108, 110, paint.honey, { depth: 6, r: 12 }));
    b.add(custom ? s.add.image(0, -14, custom).setDisplaySize(54, 54) : icon(s, 0, active ? -17 : -14, frame, active ? 63 : 54));
    caption(c, type(s, 0, active ? 24 : 23, label, 17, 98, { color: active ? paint.tea : paint.ivory }));
    if (dot) b.add(badge(s, 31, -36));
  });
}
