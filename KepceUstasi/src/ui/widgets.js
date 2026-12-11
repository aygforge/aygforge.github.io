// UI kiti (V1.2) — sıcak, yuvarlak "casual mobil" görünüm: kalın konturlu yazı, 3B şeker butonlar, kapsül sayaçlar,
// yuvarlak paneller, kırmızı yuvarlak kapatma. Tamamen programatik ve özgün; API Alpha/V1 ile aynı kaldı
// (text / panel / button / blocker / COLORS), böylece bütün ekranlar aynı anda yeni stile geçer.
import Phaser from 'phaser';

export const FONT_NAME = 'Fredoka';
export const FONT = '"Fredoka", "Roboto", Arial, sans-serif';
export const COLORS = {
  ink: '#1d1530',
  cream: '#fff4dc',
  gold: '#ffd84a',
  red: '#e8402e',
  green: '#4caf3a',
  panel: 0x3a3358,
  panelLight: 0x4d4575,
  panelEdge: 0x1d1530,
  btn: 0xff9a2e, // orange (default)
  btnDark: 0xc4621a,
  btnLight: 0xffc46a,
  btnGreen: 0x5ccf3e,
  btnGreenDark: 0x2f8f24,
  btnGrey: 0x7d7896,
  btnGreyDark: 0x4e4a66,
};
// Button skins: face / depth / highlight
export const SKINS = {
  orange: [0xff9a2e, 0xc4621a, 0xffc46a],
  green: [0x5ccf3e, 0x2f8f24, 0x9cf27a],
  red: [0xf2525a, 0xb0262e, 0xff8f95],
  blue: [0x3fb6f0, 0x1f74b8, 0x8fe0ff],
  yellow: [0xffc928, 0xc98a0c, 0xffe684],
  purple: [0x9a5cf0, 0x5e2fb0, 0xc9a2ff],
  grey: [0x7d7896, 0x4e4a66, 0xa9a4c2],
};
const skinOf = (fill) => {
  if (typeof fill === 'string') return SKINS[fill] || SKINS.orange;
  const hit = Object.values(SKINS).find((s) => s[0] === fill);
  if (hit) return hit;
  if (fill === COLORS.btnGreen) return SKINS.green;
  if (fill === COLORS.btnGrey) return SKINS.grey;
  if (fill == null) return SKINS.orange;
  // any other colour: derive depth / highlight from it
  const c = Phaser.Display.Color.IntegerToColor(fill);
  return [fill, c.clone().darken(30).color, c.clone().lighten(22).color];
};

export function text(scene, x, y, str, size = 20, color = '#ffffff', opts = {}) {
  const t = scene.add.text(x, y, str, {
    fontFamily: FONT,
    fontStyle: opts.weight ?? 'bold',
    fontSize: `${size}px`,
    color: color === COLORS.cream ? '#ffffff' : color,
    align: opts.align || 'center',
    stroke: opts.stroke ?? COLORS.ink,
    strokeThickness: opts.strokeThickness ?? Math.max(2, Math.round(size / 5.5)),
    wordWrap: opts.wrap ? { width: opts.wrap, useAdvancedWrap: true } : undefined,
    lineSpacing: opts.lineSpacing ?? 2,
    resolution: 2,
  });
  if (opts.shadow !== false && size >= 18) t.setShadow(0, Math.max(2, Math.round(size / 10)), 'rgba(20,10,40,0.55)', 0, true, false);
  t.texture.setFilter(Phaser.Textures.FilterMode.LINEAR); // smooth font even though the game is pixel-art
  t.setOrigin(opts.ox ?? 0.5, opts.oy ?? 0.5);
  return t;
}

// Rounded panel with a dark outline, lighter top band and soft bottom shade.
export function panel(scene, x, y, w, h, opts = {}) {
  const g = scene.add.graphics();
  const r = Math.min(opts.radius ?? 18, h / 2, w / 2);
  const fill = opts.fill ?? COLORS.panel;
  g.fillStyle(0x000000, 0.28);
  g.fillRoundedRect(x - 1, y + 5, w + 2, h + 2, r + 2);
  g.fillStyle(COLORS.panelEdge, 1);
  g.fillRoundedRect(x - 3, y - 3, w + 6, h + 6, r + 3);
  g.fillStyle(fill, 1);
  g.fillRoundedRect(x, y, w, h, r);
  g.fillStyle(opts.light ?? COLORS.panelLight, 1);
  g.fillRoundedRect(x + 3, y + 3, w - 6, Math.min(14, h / 3), { tl: r - 2, tr: r - 2, bl: 6, br: 6 });
  g.fillStyle(fill, 1);
  g.fillRect(x + 3, y + 3 + Math.min(14, h / 3) - 6, w - 6, 6);
  return g;
}

// Capsule counter (coins / energy / parts / seals): dark pill + round icon on the left.
export function pill(scene, x, y, w, icon, value, opts = {}) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const h = opts.h ?? 40;
  g.fillStyle(COLORS.panelEdge, 0.9);
  g.fillRoundedRect(0, -h / 2, w, h, h / 2);
  g.lineStyle(3, 0x000000, 0.35);
  g.strokeRoundedRect(0, -h / 2, w, h, h / 2);
  const ic = scene.add.image(4 + h / 2 - 6, 0, icon).setScale(opts.iconScale ?? 2.2);
  const t = text(scene, w - 14, 0, String(value), opts.size ?? 20, opts.color ?? '#ffffff', { ox: 1 });
  c.add([g, ic, t]);
  c.value = t;
  c.setValue = (v) => (t.setText(String(v)), c);
  return c;
}

// Candy button: outline, depth, face, highlight band and a small gloss dot; optional icon tile + badge dot.
export function button(scene, x, y, w, h, label, onClick, opts = {}) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const size = opts.size ?? Math.min(28, Math.round(h * 0.42));
  const iconImg = opts.icon ? scene.add.image(0, 0, opts.icon).setScale(opts.iconScale ?? 3) : null;
  const t = text(scene, 0, -1, label, size, opts.color ?? '#ffffff');
  c.add(iconImg ? [g, iconImg, t] : [g, t]);
  c.setSize(w, h + 6);
  let enabled = opts.enabled ?? true;
  let down = false;
  const r = Math.min(opts.radius ?? Math.min(22, h * 0.38), h / 2);
  const depth = Math.max(5, Math.round(h * 0.1));
  const fit = () => {
    // V1.1: a label never overflows its button (shrinks to fit, min 10 px)
    t.setFontSize(size);
    if (t.width > w - 16) t.setFontSize(Math.max(10, Math.floor((size * (w - 16)) / t.width)));
  };
  const draw = () => {
    const [face, dark, light] = !enabled ? SKINS.grey : skinOf(opts.skin ?? opts.fill);
    g.clear();
    const oy = down ? depth - 1 : 0;
    const top = -h / 2;
    g.fillStyle(0x000000, 0.25);
    g.fillRoundedRect(-w / 2, top + 4, w, h + depth, r);
    g.fillStyle(COLORS.panelEdge, 1);
    g.fillRoundedRect(-w / 2 - 3, top - 3 + oy, w + 6, h + depth + 6 - oy, r + 3);
    g.fillStyle(dark, 1);
    g.fillRoundedRect(-w / 2, top + oy, w, h + depth - oy, r);
    g.fillStyle(face, 1);
    g.fillRoundedRect(-w / 2, top + oy, w, h, r);
    g.fillStyle(light, 0.55);
    g.fillRoundedRect(-w / 2 + 5, top + 4 + oy, w - 10, Math.max(6, h * 0.36), { tl: r - 4, tr: r - 4, bl: 4, br: 4 });
    g.fillStyle(0xffffff, 0.85);
    g.fillEllipse(-w / 2 + Math.min(18, w * 0.14), top + 10 + oy, Math.min(14, w * 0.1), 8);
    if (iconImg && label) {
      iconImg.y = -h * 0.14 + oy;
      t.y = h * 0.3 + oy;
    } else if (iconImg) iconImg.y = -1 + oy;
    else t.y = -2 + oy;
    t.setAlpha(enabled ? 1 : 0.7);
    iconImg?.setAlpha(enabled ? 1 : 0.55);
  };
  fit();
  draw();
  if (opts.badge) c.add(badge(scene, w / 2 - 6, -h / 2 + 4));
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', (p, lx, ly, ev) => {
    ev?.stopPropagation?.();
    if (!enabled) return;
    down = true;
    draw();
  });
  c.on('pointerout', () => {
    down = false;
    draw();
  });
  c.on('pointerup', (p, lx, ly, ev) => {
    ev?.stopPropagation?.();
    if (!enabled || !down) return;
    down = false;
    draw();
    onClick?.();
  });
  c.isEnabled = () => enabled;
  c.setEnabled = (v) => {
    enabled = v;
    draw();
    return c;
  };
  c.setLabel = (s) => {
    t.setText(s);
    fit();
    return c;
  };
  c.label = t;
  return c;
}

// Small red notification dot (something to claim / new).
export function badge(scene, x, y) {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.panelEdge, 1);
  g.fillCircle(x, y, 11);
  g.fillStyle(0xf2525a, 1);
  g.fillCircle(x, y, 8);
  g.fillStyle(0xffffff, 0.8);
  g.fillCircle(x - 3, y - 3, 2.5);
  return g;
}

// Big red round close button (bottom of overlays).
export function closeButton(scene, x, y, onClick) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const draw = (down) => {
    g.clear();
    const oy = down ? 4 : 0;
    g.fillStyle(0x000000, 0.25);
    g.fillCircle(0, 6, 36);
    g.fillStyle(COLORS.panelEdge, 1);
    g.fillCircle(0, oy, 37);
    g.fillStyle(0xb0262e, 1);
    g.fillCircle(0, 5, 33);
    g.fillStyle(0xf2525a, 1);
    g.fillCircle(0, oy, 33);
    g.fillStyle(0xff8f95, 0.6);
    g.fillEllipse(0, -14 + oy, 40, 14);
    g.lineStyle(9, COLORS.panelEdge, 1);
    g.lineBetween(-12, -12 + oy, 12, 12 + oy);
    g.lineBetween(12, -12 + oy, -12, 12 + oy);
    g.lineStyle(5, 0xffffff, 1);
    g.lineBetween(-12, -12 + oy, 12, 12 + oy);
    g.lineBetween(12, -12 + oy, -12, 12 + oy);
  };
  draw(false);
  c.add(g);
  c.setSize(80, 80);
  c.setInteractive({ useHandCursor: true });
  let down = false;
  c.on('pointerdown', (p, lx, ly, ev) => {
    ev?.stopPropagation?.();
    down = true;
    draw(true);
  });
  c.on('pointerout', () => {
    down = false;
    draw(false);
  });
  c.on('pointerup', (p, lx, ly, ev) => {
    ev?.stopPropagation?.();
    if (!down) return;
    down = false;
    draw(false);
    onClick?.();
  });
  return c;
}

// Header ribbon for overlays.
export function ribbon(scene, x, y, w, label, skin = 'yellow') {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const [face, dark, light] = SKINS[skin];
  const h = 50;
  g.fillStyle(COLORS.panelEdge, 1);
  g.fillRoundedRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 12, 16);
  g.fillStyle(dark, 1);
  g.fillRoundedRect(-w / 2, -h / 2, w, h + 6, 14);
  g.fillStyle(face, 1);
  g.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
  g.fillStyle(light, 0.6);
  g.fillRoundedRect(-w / 2 + 6, -h / 2 + 4, w - 12, 12, 6);
  const t = text(scene, 0, -1, label, 26, '#ffffff');
  if (t.width > w - 20) t.setFontSize(Math.floor((26 * (w - 20)) / t.width));
  c.add([g, t]);
  return c;
}

// Full-screen dim layer that swallows input below it.
export function blocker(scene, alpha = 0.6) {
  const r = scene.add.rectangle(0, 0, scene.scale.width, scene.scale.height, 0x120c1e, alpha).setOrigin(0);
  r.setInteractive();
  r.on('pointerdown', (p, lx, ly, ev) => ev?.stopPropagation?.());
  return r;
}

// Soft vertical gradient background with a faint repeated icon pattern (menu backdrop).
export function backdrop(scene, top = 0x4a2a6e, bottom = 0xc8553d, patternKey = null) {
  const { width: W, height: H } = scene.scale;
  const g = scene.add.graphics();
  g.fillGradientStyle(top, top, bottom, bottom, 1);
  g.fillRect(0, 0, W, H);
  if (patternKey) {
    for (let y = 30, row = 0; y < H; y += 96, row++) {
      for (let x = row % 2 ? 60 : 12; x < W + 40; x += 96) scene.add.image(x, y, patternKey).setScale(3).setAlpha(0.07).setAngle(-12);
    }
  }
  return g;
}
