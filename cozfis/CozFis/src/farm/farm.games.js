'use strict';
/* =====================================================================
   Başak Kasabası — MİNİ OYUNLAR
   Tek sahne (FarmGame), altı oyun: apple (elma toplama), milk (süt sağma), eggs (yumurta eşleştirme),
   mole (köstebek kovalama), tractor (traktörle hasat), tins (teneke devirme).
   Her oyun: init(s) · update(s, dt) · draw(g, s) · tap(s, x, y) · dir(s, d). s.add(puan, x, y) puan yazar.
   Ödül ve günlük sınır: Farm.Games.finish
   ===================================================================== */
const FarmGames = (() => {
  const C = FARM_CFG, A = FarmArt, rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)];
  const icon = (g, n, x, y, k) => { const c = iconCanvas(n), w = c.width * (k || 1), h = c.height * (k || 1); g.drawImage(c, Math.round(x - w / 2), Math.round(y - h / 2), w, h); };
  const txt = (g, s, x, y, c, sc) => drawText(g, s, Math.round(x - textWidth(s, sc || 1) / 2), Math.round(y), c, sc || 1, '#2a1424');
  const GY = 300;
  const disc = (g, cx, cy, rx, ry, c) => { g.fillStyle = c; for (let y = -Math.floor(ry); y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - y * y / (ry * ry + .01)))); if (w) g.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2, 1); } };
  function country(g, cam, up) { const Y = 300 - (up || 0), f = A.far(), x = -Math.round((cam || 0) * .1) % Math.max(1, f.width - LW); drawSky(g, 'farm', A.PAL.sky, 'sunny', 300, cam || 0); g.drawImage(f, x, Y - 220); if (!up) g.drawImage(A.mid(), 0, Y - 104); }
  const soil = g => g.drawImage(A.ground(), 0, GY - 8);

  const GAME = {
    /* düşen elmaları sepetle yakala; çürükten kaç */
    apple: {
      keys: true,
      init(s) { s.x = 320; s.items = []; s.next = .4; s.face = 1; },
      dir(s, d) { s.move = d; if (d) s.to = null; }, tap(s, x) { s.to = clamp(x, 40, 600); },
      update(s, dt) {
        const sp = 235; let v = s.move || 0; if (!v && s.to != null) { const d = s.to - s.x; if (Math.abs(d) < 5) s.to = null; else v = Math.sign(d); } s.v = v; if (v) { s.face = v; s.x = clamp(s.x + v * sp * dt, 40, 600); s.walk = (s.walk || 0) + dt; }
        s.next -= dt; if (s.next <= 0) { const k = s.t / s.sec; s.next = lerp(.85, .5, k); const r = Math.random(); s.items.push({ x: clamp(s.x + rnd(-210, 210), 60, 580), y: 104 + rnd(-14, 14), v: lerp(78, 135, k) * rnd(.9, 1.15), k: r < .1 ? 'gold' : r < .3 ? 'bad' : 'ok', w: .45 }); }
        for (const q of s.items) { if (q.w > 0) { q.w -= dt; continue; } q.y += q.v * dt; q.v += 60 * dt; if (!q.d && q.y > GY - 46 && q.y < GY - 18 && Math.abs(q.x - s.x) < 21) { q.d = 1; if (q.k === 'bad') { s.add(-15, q.x, q.y); s.combo = 0; Sound.sfx('error'); } else { s.combo = (s.combo || 0) + 1; s.add((q.k === 'gold' ? 30 : 10) + (s.combo % 10 === 0 ? 10 : 0), q.x, q.y); Sound.sfx(q.k === 'gold' ? 'coin' : 'click'); } } if (q.y > GY + 4) { if (!q.d && q.k !== 'bad') s.combo = 0; q.d = 1; } }
        s.items = s.items.filter(q => !q.d);
      },
      draw(g, s) {
        country(g); soil(g); for (const x of [40, 160, 290, 420, 545]) { const c = A.treeSprite(2); g.drawImage(c, 0, 296 - 110, 96, 110, x - 75, GY - 226, 192, 226); }
        for (const q of s.items) { const sh = q.w > 0 ? Math.round(Math.sin(s.t * 40) * 1) : 0; if (q.k === 'gold') { g.globalAlpha = .4; disc(g, q.x, q.y, 13, 13, '#ffe070'); g.globalAlpha = 1; } icon(g, q.k === 'gold' ? 'farm_goldapple' : q.k === 'bad' ? 'farm_badapple' : 'ing_apple', q.x + sh, q.y); }
        drawPerson(g, S.player, s.v ? 'walk' + Math.floor((s.walk || 0) * 10) % 4 : 'idle0', s.x, GY + 6, s.face < 0); icon(g, 'farm_basketw', s.x, GY - 30, 2);
      }
    },
    /* işaret yeşil bölgedeyken dokun */
    milk: {
      init(s) { s.pos = 0; s.dirr = 1; s.zone = .5; s.zw = .24; s.speed = .75; s.fill = 0; s.drop = []; s.side = 0; },
      tap(s) {
        const d = Math.abs(s.pos - s.zone); if (s.lock > 0) return; s.side ^= 1; s.sq = .18;
        if (d < s.zw * .2) { s.combo = (s.combo || 0) + 1; s.add(20, 470, 170); Sound.sfx('perfect'); s.fill += 1.5; } else if (d < s.zw / 2) { s.combo = (s.combo || 0) + 1; s.add(10, 470, 170); Sound.sfx('plop'); s.fill += 1; } else { s.combo = 0; s.add(-5, 470, 170); Sound.sfx('error'); s.lock = .5; s.moo = .8; return; }
        for (let i = 0; i < 6; i++) s.drop.push({ x: 300 + s.side * 22 + rnd(-2, 2), y: 214 + i * 5, v: 160 }); s.speed = Math.min(1.6, s.speed + .035); s.zw = Math.max(.15, s.zw - .004); let z; do z = rnd(.16, .84); while (Math.abs(z - s.zone) < .2); s.zone = z;
      },
      update(s, dt) { s.lock = Math.max(0, (s.lock || 0) - dt); s.moo = Math.max(0, (s.moo || 0) - dt); s.sq = Math.max(0, (s.sq || 0) - dt); if (!s.lock) { s.pos += s.dirr * s.speed * dt; if (s.pos > 1) { s.pos = 1; s.dirr = -1; } if (s.pos < 0) { s.pos = 0; s.dirr = 1; } } for (const q of s.drop) q.y += q.v * dt; s.drop = s.drop.filter(q => q.y < 262); },
      draw(g, s) {
        g.fillStyle = '#7a2c22'; g.fillRect(0, 0, LW, LH); for (let x = 0; x < LW; x += 32) { g.fillStyle = '#94382a'; g.fillRect(x, 0, 29, 270); g.fillStyle = '#b04c38'; g.fillRect(x, 0, 2, 270); } g.fillStyle = '#5a2018'; g.fillRect(0, 84, LW, 8); g.fillRect(0, 262, LW, 6);
        g.fillStyle = '#d8a83a'; g.fillRect(0, 268, LW, 92); for (let i = 0; i < 150; i++) { g.fillStyle = i % 2 ? '#f2cc60' : '#b07c26'; g.fillRect((i * 97) % 640, 270 + (i * 31) % 86, 9, 2); }
        const c = Atlas.get('farm:bigcow', () => { const p = new PB(250, 180), W = '#fbf6ec', K = '#3a3034', P = '#f2a8a8'; for (const x of [58, 84, 168, 194]) { p.rect(x, 104, 18, 62, '#e4dace'); p.rect(x, 158, 18, 10, K); } p.ellipse(134, 82, 86, 42, W); p.ellipse(104, 62, 26, 19, K); p.ellipse(176, 86, 24, 20, K); p.ellipse(140, 118, 28, 15, P); for (const x of [120, 142]) p.rect(x, 126, 8, 17, '#e08a8a'); p.rect(216, 58, 5, 62, '#e4dace'); p.rect(213, 116, 11, 14, K); p.ellipse(42, 56, 28, 31, W); p.rect(18, 30, 20, 26, K); p.ellipse(34, 80, 27, 14, P); p.ellipse(24, 78, 3, 4, '#a85a5a'); p.ellipse(42, 78, 3, 4, '#a85a5a'); p.ellipse(30, 54, 4, 5, '#fff'); p.ellipse(54, 54, 4, 5, '#1a1426'); p.set(55, 52, '#fff'); p.rect(28, 53, 3, 4, '#1a1426'); p.poly([[64, 34], [86, 26], [80, 46]], K); p.poly([[20, 34], [0, 26], [6, 46]], W); for (const x of [30, 52]) p.poly([[x, 28], [x + 3, 10], [x + 9, 28]], '#e0cc98'); p.rect(28, 92, 30, 5, '#c8423a'); p.ellipse(42, 102, 6, 6, '#f2c230'); p.outline(null, .45); return p; });
        g.drawImage(c, 174 + (s.lock > 0 ? Math.round(Math.sin(s.t * 50) * 3) : 0), 92); if (s.moo > 0) txt(g, Farm.T('moo'), 130, 116, '#fff6d8', 2);
        if (s.sq > 0) { g.fillStyle = '#ffd0d0'; g.fillRect(294 + s.side * 22, 226, 8, 10); }
        g.fillStyle = '#fff'; for (const q of s.drop) g.fillRect(Math.round(q.x), Math.round(q.y), 2, 6);
        g.fillStyle = '#5a626e'; g.fillRect(286, 252, 54, 40); g.fillStyle = '#a8b4c0'; g.fillRect(288, 254, 50, 36); g.fillStyle = '#dfe6ec'; g.fillRect(290, 254, 5, 36); const f = Math.min(30, s.fill); g.fillStyle = '#fff'; g.fillRect(290, 288 - f, 46, f);
        g.save(); g.scale(2, 2); drawPerson(g, S.player, 'idle0', 218, 145, true); g.restore();
        const X = 170, Y = Math.min(308, Math.round(V5.view.y1) - 26), WW = 300; g.fillStyle = '#2a1424'; g.fillRect(X - 4, Y - 4, WW + 8, 24); g.fillStyle = '#6a4a3a'; g.fillRect(X, Y, WW, 16); g.fillStyle = '#4aa85a'; g.fillRect(Math.round(X + (s.zone - s.zw / 2) * WW), Y, Math.round(s.zw * WW), 16); g.fillStyle = '#f6d84a'; g.fillRect(Math.round(X + (s.zone - s.zw * .2) * WW), Y, Math.round(s.zw * .4 * WW), 16); g.fillStyle = '#fff'; g.fillRect(Math.round(X + s.pos * WW) - 2, Y - 6, 5, 28); g.fillStyle = '#c8303e'; g.fillRect(Math.round(X + s.pos * WW) - 1, Y - 5, 3, 26);
      }
    },
    /* aynı yumurtaları bul */
    eggs: {
      init(s) { const l = [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } s.cards = l.map(k => ({ k, up: false, done: false, a: 0 })); s.sel = []; s.peek = 2.2; s.miss = 0; s.found = 0; },
      at(i) { return [172 + (i % 4) * 99, 130 + Math.floor(i / 4) * 65]; },
      tap(s, x, y) {
        if (s.peek > 0 || s.hold > 0) return; const i = s.cards.findIndex((c, i) => { const [a, b] = this.at(i); return Math.abs(x - a) < 46 && Math.abs(y - b) < 33; }), c = s.cards[i]; if (!c || c.up || c.done) return;
        c.up = true; s.sel.push(i); Sound.sfx('click'); if (s.sel.length < 2) return; const [p, q] = s.sel.map(j => s.cards[j]);
        if (p.k === q.k) { p.done = q.done = true; s.sel = []; s.found++; const [a, b] = this.at(i); s.add(15, a, b); Sound.sfx('perfect'); if (s.found === 6) { const left = Math.ceil(s.sec - s.t); s.add(left * 2, 320, 170); s.t = s.sec; } } else { s.miss++; s.hold = .7; s.add(-4, x, y); }
      },
      update(s, dt) { if (s.peek > 0) { s.peek -= dt; s.t = 0; } if (s.hold > 0) { s.hold -= dt; if (s.hold <= 0) { for (const j of s.sel) s.cards[j].up = false; s.sel = []; } } for (const c of s.cards) { const up = c.up || c.done || s.peek > 0 ? 1 : 0; c.a += clamp(up - c.a, -dt * 7, dt * 7); } },
      draw(g, s) {
        g.fillStyle = '#c89a5a'; g.fillRect(0, 0, LW, LH); for (let y = 0; y < LH; y += 18) { g.fillStyle = y % 36 ? '#d8aa68' : '#cfa05e'; g.fillRect(0, y, LW, 16); } for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? '#f2cc60' : '#b07c26'; g.fillRect((i * 71) % 640, 300 + (i * 17) % 60, 10, 2); }
        const EG = [['#fbf6ec', '#d8423a'], ['#e8c8a0', '#8a5a2a'], ['#a8dcf0', '#3a6ab8'], ['#f8d0dc', '#c83a7a'], ['#c8e8a8', '#3f8a3a'], ['#ffe89a', '#c8801a']];
        s.cards.forEach((c, i) => { const [x, y] = this.at(i), w = Math.max(2, Math.round(42 * Math.abs(c.a * 2 - 1))), up = c.a > .5; g.globalAlpha = c.done ? .55 : 1; g.fillStyle = '#3a2414'; g.fillRect(x - w - 2, y - 31, w * 2 + 4, 62); g.fillStyle = up ? '#fff6e0' : '#a8743e'; g.fillRect(x - w, y - 29, w * 2, 58);
          if (w > 30) { if (up) { const e = Atlas.get('farm:egg' + c.k, () => { const p = new PB(36, 44), [a, b] = EG[c.k]; p.ellipse(18, 23, 15, 19, a); p.ellipse(15, 18, 7, 9, light(a, .4)); if (c.k === 0) for (let x = 4; x < 32; x += 6) p.ellipse(x + 2, 24 + (x % 4), 2, 2, b); if (c.k === 1) for (let j = 0; j < 14; j++) p.set(8 + (j * 7) % 21, 12 + (j * 11) % 24, b), p.set(9 + (j * 7) % 21, 12 + (j * 11) % 24, b); if (c.k === 2) { p.rect(4, 17, 28, 3, b); p.rect(4, 27, 28, 3, b); } if (c.k === 3) for (let x = 4; x < 32; x++) p.rect(x, 22 + Math.abs(x % 8 - 4), 1, 3, b); if (c.k === 4) for (const [x, y] of [[13, 15], [23, 22], [13, 30]]) { p.ellipse(x, y, 4, 4, b); p.ellipse(x, y, 1.6, 1.6, '#fff'); } if (c.k === 5) { p.poly([[18, 12], [21, 20], [29, 21], [23, 26], [25, 34], [18, 29], [11, 34], [13, 26], [7, 21], [15, 20]], b); } const m = new PB(36, 44); m.ellipse(18, 23, 15, 19, a); for (let q = 0; q < p.d.length; q++) if (!(m.d[q] >>> 24)) p.d[q] = 0; p.outline(null, .5); return p; }); g.drawImage(e, x - 18, y - 22); } else { for (let q = -36; q < 38; q += 12) { g.fillStyle = '#c89058'; g.fillRect(x + q, y - 25, 5, 50); } icon(g, 'farm_egg', x, y, 2); } } g.globalAlpha = 1; });
      }
    },
    /* köstebeğe dokun, tavşana dokunma */
    mole: {
      init(s) { s.holes = Array.from({ length: 8 }, () => ({ st: 0, t: 0 })); s.next = .5; },
      at(i) { return [128 + (i % 4) * 128 + (i > 3 ? 0 : 0), i < 4 ? 196 : 272]; },
      tap(s, x, y) {
        let b = -1; for (let i = 0; i < 8; i++) { const [a, c] = this.at(i); if (Math.abs(x - a) < 44 && y > c - 58 && y < c + 20) b = i; } if (b < 0) return; const h = s.holes[b], [a, c] = this.at(b); s.ham = { x: a, y: c - 30, t: .18 };
        if (h.st !== 1) { Sound.sfx('step'); return; } h.st = 2; h.t = .35; if (h.k === 'rabbit') { s.combo = 0; s.add(-15, a, c - 40); Sound.sfx('error'); } else { s.combo = (s.combo || 0) + 1; s.add(h.k === 'gold' ? 25 : 10, a, c - 40); Sound.sfx(h.k === 'gold' ? 'coin' : 'plop'); }
      },
      update(s, dt) {
        const k = s.t / s.sec; if (s.ham) { s.ham.t -= dt; if (s.ham.t <= 0) s.ham = null; }
        for (const h of s.holes) if (h.st) { h.t -= dt; if (h.t <= 0) h.st = 0; }
        s.next -= dt; if (s.next <= 0) { s.next = lerp(.8, .46, k); const f = s.holes.filter(h => !h.st); if (f.length > 3) { const h = pick(f), r = Math.random(); h.st = 1; h.k = r < .1 ? 'gold' : r < .3 ? 'rabbit' : 'mole'; h.T = h.t = lerp(1.35, .85, k) * (h.k === 'gold' ? .8 : 1); } }
      },
      draw(g, s) {
        country(g, 0, 112); g.fillStyle = '#8a5a34'; g.fillRect(0, 158, LW, LH); for (let y = 158; y < LH; y += 14) { g.fillStyle = y % 28 < 14 ? '#94623a' : '#7e5030'; g.fillRect(0, y, LW, 12); } for (let i = 0; i < 22; i++) icon(g, 'ing_carrot', 24 + i * 29, 166 + (i % 2) * 3);
        for (let i = 0; i < 8; i++) {
          const h = s.holes[i], [x, y] = this.at(i); disc(g, x, y, 34, 10, '#4a2a1c'); disc(g, x, y + 1, 28, 7, '#2a1610');
          if (h.st) { let up = h.st === 2 ? clamp(h.t / .35, 0, 1) * .6 : Math.min(1, (h.T - h.t) / .14, h.t / .14); up = clamp(up, 0, 1); g.save(); g.beginPath(); g.rect(x - 40, y - 70, 80, 72); g.clip(); const c = this.spr(h.k, h.st === 2); g.drawImage(c, x - 24, Math.round(y + 4 - 52 * up)); g.restore(); }
          g.fillStyle = '#a8703e'; for (let q = -34; q < 34; q += 8) g.fillRect(x + q, y + 5 + Math.round(4 * Math.cos(q / 34 * 1.5)), 9, 5);
        }
        if (s.ham) { g.save(); g.translate(s.ham.x + 26, s.ham.y - 8); g.rotate(-.9 * (s.ham.t / .18)); g.fillStyle = '#8a5a2a'; g.fillRect(-2, -4, 5, 34); g.fillStyle = '#c8423a'; g.fillRect(-20, -14, 32, 16); g.fillStyle = '#f2705a'; g.fillRect(-20, -14, 32, 4); g.restore(); }
      },
      spr(k, hit) { return Atlas.get('farm:pop' + k + hit, () => { const p = new PB(48, 56), rab = k === 'rabbit', c = rab ? '#f4ece4' : k === 'gold' ? '#f2c23a' : '#6a5660'; if (rab) for (const x of [15, 27]) { p.ellipse(x + 3, 10, 5, 12, c); p.ellipse(x + 3, 11, 2.4, 9, '#f2b0b8'); } p.ellipse(24, 38, 18, 21, c); p.ellipse(24, 46, 11, 10, light(c, .35)); p.ellipse(24, 32, 5, 3.6, '#f2808a'); p.rect(22, 30, 2, 1, '#fff'); for (const x of [15, 31]) { if (hit) { p.line(x - 1, 23, x + 3, 27, '#1a1426'); p.line(x + 3, 23, x - 1, 27, '#1a1426'); } else { p.ellipse(x + 1, 26, 2.4, 3, '#1a1426'); p.set(x + 1, 24, '#fff'); } } if (!rab) for (const d of [-1, 1]) for (let i = 0; i < 2; i++) p.line(24 + d * 7, 34 + i * 2, 24 + d * 15, 32 + i * 4, dark(c, .4)); else p.rect(22, 37, 4, 4, '#fff'); p.outline(null, .5); return p; }); }
    },
    /* üç şeritte başak topla, kayadan kaç */
    tractor: {
      keys: true, vert: true,
      init(s) { s.lane = 1; s.y = 1; s.x = 0; s.items = []; s.next = .3; s.slow = 0; s.last = -1; },
      dir(s, d) { if (d) { s.lane = clamp(s.lane + d, 0, 2); Sound.sfx('tick'); } }, tap(s, x, y) { const l = y < 196 ? 0 : y < 248 ? 1 : 2; if (l !== s.lane) this.dir(s, Math.sign(l - s.lane)); },
      update(s, dt) {
        const k = s.t / s.sec, v = (s.slow > 0 ? 70 : lerp(165, 270, k)); s.slow = Math.max(0, s.slow - dt); s.x += v * dt; s.y += clamp(s.lane - s.y, -dt * 6, dt * 6);
        s.next -= v * dt / 100; if (s.next <= 0) { s.next = rnd(.75, 1.15); let l = Math.floor(Math.random() * 3); const r = Math.random(); s.items.push({ x: 680, l, k: r < .08 ? 'gold' : r < .66 ? 'wheat' : 'rock' }); if (r >= .66 && Math.random() < .6) s.items.push({ x: 684, l: (l + 1 + Math.floor(Math.random() * 2)) % 3, k: 'wheat' }); }
        for (const q of s.items) { q.x -= v * dt; if (!q.d && Math.abs(q.x - 142) < 34 && Math.abs(q.l - s.y) < .45) { q.d = 1; const y = 174 + q.l * 52; if (q.k === 'rock') { s.combo = 0; s.slow = .55; s.add(-15, 150, y); Sound.sfx('snap'); } else { s.combo = (s.combo || 0) + 1; s.add(q.k === 'gold' ? 25 : 10, 160, y); Sound.sfx(q.k === 'gold' ? 'coin' : 'click'); } } } s.items = s.items.filter(q => !q.d && q.x > -40);
      },
      draw(g, s) {
        country(g, s.x * .5, 122); for (let l = 0; l < 3; l++) { const y = 148 + l * 52; g.fillStyle = l % 2 ? '#d8a83a' : '#e4b84a'; g.fillRect(0, y, LW, 52); g.fillStyle = '#b8842a'; g.fillRect(0, y + 49, LW, 3); g.fillStyle = '#f6d67a'; for (let i = 0; i < 24; i++) { const x = ((i * 29 + l * 13 - s.x) % 690 + 690) % 690 - 20; g.fillRect(Math.round(x), y + 6 + (i * 17) % 36, 7, 2); } } g.fillStyle = '#6fa044'; g.fillRect(0, 304, LW, 56);
        const it = s.items.slice().sort((a, b) => a.l - b.l), me = 174 + s.y * 52; let drawn = false; const T = () => { drawn = true; icon(g, 'farm_tractor', 142, me - 8 + (s.slow > 0 ? Math.round(Math.sin(s.t * 60) * 2) : Math.round(Math.sin(s.t * 18))), 4); g.globalAlpha = .4; g.fillStyle = '#4a4a54'; for (let i = 0; i < 3; i++) { const q = (s.t * 2 + i / 3) % 1; g.fillRect(Math.round(160 - q * 22), Math.round(me - 34 - q * 18), 4, 4); } g.globalAlpha = 1; };
        for (const q of it) { if (!drawn && q.l > s.y) T(); const y = 174 + q.l * 52; if (q.k === 'rock') { disc(g, q.x, y + 6, 19, 13, '#6a6258'); disc(g, q.x - 2, y + 3, 15, 9, '#a89c8c'); g.fillStyle = '#d8d0c0'; g.fillRect(Math.round(q.x) - 9, Math.round(y) - 2, 7, 2); } else { if (q.k === 'gold') { g.globalAlpha = .4 + .2 * Math.sin(s.t * 9); disc(g, q.x, y, 21, 21, '#fff6b0'); g.globalAlpha = 1; } icon(g, q.k === 'gold' ? 'farm_ticket' : 'farm_town', q.x, y, 2); } } if (!drawn) T();
      }
    },
    /* nişan üstündeyken dokun, tenekeleri devir */
    tins: {
      init(s) { s.wave = 0; this.stack(s); s.cool = 0; s.balls = []; },
      stack(s) { s.wave++; s.tins = []; const n = s.wave % 2 ? 3 : 4, cx = [320, 220, 420, 300, 350][s.wave % 5], gold = Math.floor(Math.random() * (n * (n + 1) / 2)); let i = 0; for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) s.tins.push({ x: cx + (c - (n - r - 1) / 2) * 34, y: 236 - r * 38, r, c, gold: i++ === gold, vy: 0 }); },
      aim(s) { const t = s.t * (1.25 + s.wave * .06); return [320 + Math.sin(t * 1.3) * 165, 182 + Math.sin(t * 2.1) * 70]; },
      tap(s) { if (s.cool > 0) return; s.cool = .5; const [x, y] = this.aim(s); s.balls.push({ x, y, t: 0 }); Sound.sfx('cast'); },
      hit(s, b) {
        const q = s.tins.filter(q => !q.f && Math.abs(q.x - b.x) < 20 && Math.abs(q.y - b.y) < 23).sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))[0]; if (!q) { Sound.sfx('step'); s.combo = 0; return; }
        const fall = [q]; for (let i = 0; i < fall.length; i++) for (const o of s.tins) if (!o.f && !fall.includes(o) && o.r === fall[i].r + 1 && Math.abs(o.x - fall[i].x) < 20) fall.push(o);   // altı boşalan teneke de düşer
        let p = 0; for (const o of fall) { o.f = 1; o.vy = -90 - Math.random() * 60; o.vx = rnd(-60, 60); p += o.gold ? 25 : 10; } s.combo = (s.combo || 0) + 1; s.add(p, q.x, q.y); Sound.sfx('snap');
        if (s.tins.every(o => o.f)) { s.add(20, 320, 110); Sound.sfx('fanfare'); s.wait = .7; }
      },
      update(s, dt) { s.cool = Math.max(0, s.cool - dt); for (const b of s.balls) { b.t += dt; if (b.t > .22 && !b.d) { b.d = 1; this.hit(s, b); } } s.balls = s.balls.filter(b => !b.d); for (const o of s.tins) if (o.f) { o.vy += 520 * dt; o.y += o.vy * dt; o.x += o.vx * dt; } if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) this.stack(s); } },
      draw(g, s) {
        for (let x = 0; x < LW; x += 40) { g.fillStyle = (x / 40) % 2 ? '#8a2434' : '#a83444'; g.fillRect(x, 0, 40, LH); } for (let x = 0; x < LW; x += 32) disc(g, x + 16, 58, 16, 12, (x / 32) % 2 ? '#fff4e0' : '#f2c23a'); g.fillStyle = '#4a1a2a'; g.fillRect(0, 48, LW, 8); for (let x = 12; x < LW; x += 26) { g.fillStyle = Math.floor(s.t * 3 + x / 26) % 2 ? '#fff6b0' : '#e8a020'; g.fillRect(x, 50, 5, 5); }
        g.fillStyle = '#6a3a1e'; g.fillRect(60, 255, 520, 8); g.fillStyle = '#c8844a'; g.fillRect(60, 255, 520, 3); g.fillStyle = '#3f7ab0'; g.fillRect(60, 263, 520, 97); g.fillStyle = '#2e5e8a'; for (let x = 60; x < 580; x += 26) g.fillRect(x, 263, 3, 97);
        for (const o of s.tins) if (o.y < 380) { const X = Math.round(o.x), Y = Math.round(o.y); g.fillStyle = '#2a2430'; g.fillRect(X - 15, Y - 19, 30, 38); g.fillStyle = o.gold ? '#e8a820' : '#b8c0ca'; g.fillRect(X - 14, Y - 18, 28, 36); g.fillStyle = o.gold ? '#fff0a0' : ['#d8483a', '#4f86c6', '#4a9a5a', '#d8a030'][(o.r + o.c) % 4]; g.fillRect(X - 14, Y - 10, 28, 20); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(X - 10, Y - 18, 4, 36); if (o.gold) icon(g, 'star', X, Y); }
        for (const b of s.balls) { const k = b.t / .22, x = lerp(320, b.x, k), y = lerp(340, b.y, k) - Math.sin(k * Math.PI) * 30, r = lerp(11, 5, k); disc(g, x, y, r + 1, r + 1, '#3a2414'); disc(g, x, y, r, r, '#fff6e0'); }
        const [x, y] = this.aim(s).map(Math.round), c = s.cool > 0 ? '#c8a8b0' : '#ffe070'; for (const [k, r] of [['#2a1424', 1], [c, 0]]) { g.fillStyle = k; g.fillRect(x - 17 - r, y - 1 - r, 11 + r * 2, 3 + r * 2); g.fillRect(x + 7 - r, y - 1 - r, 11 + r * 2, 3 + r * 2); g.fillRect(x - 1 - r, y - 17 - r, 3 + r * 2, 11 + r * 2); g.fillRect(x - 1 - r, y + 7 - r, 3 + r * 2, 11 + r * 2); g.fillRect(x - 1, y - 1, 3, 3); }
      }
    }
  };
  ic('farm_goldapple', p => { ICONS.ing_apple.fn(p); for (let i = 0; i < p.d.length; i++) if (p.d[i] >>> 24) { const h = u32hex(p.d[i]); if (parseInt(h.slice(1, 3), 16) > 150 && parseInt(h.slice(3, 5), 16) < 170) p.d[i] = U32(parseInt(h.slice(3, 5), 16) > 100 ? '#fff6b0' : '#f2c230'); } });
  ic('farm_badapple', p => { p.ellipse(6, 9, 4.6, 5.2, '#5a4a2e'); p.ellipse(10, 9, 4.6, 5.2, '#6e5c38'); p.line(8, 5, 9, 1, '#4a3420'); p.ellipse(10, 9, 2, 2, '#2a2018'); p.rect(10, 8, 4, 2, '#a8d84a'); p.set(13, 8, '#1a1426'); });
  ic('farm_basketw', p => { p.poly([[1, 8], [15, 8], [13, 15], [3, 15]], '#c89050'); for (let x = 3; x < 14; x += 3) p.rect(x, 9, 1, 6, '#8a5a2a'); p.rect(1, 7, 14, 2, '#e8b878'); });

  Game.scenes.FarmGame = {
    id: null, s: null, pops: [],
    enter(prm) { this.start(prm.id || this.id || 'apple'); Sound.setScene('town', 'sunny'); },
    exit() { this.s = null; },
    start(id) {
      this.id = id; this.G = GAME[id]; this.pops = []; const self = this;
      this.s = { t: 0, sec: C.games.list[id].sec, score: 0, ready: 2.4, done: false, add(n, x, y) { this.score = Math.max(0, this.score + n); self.pops.push({ x, y, t: 0, s: (n > 0 ? '+' : '') + n, c: n > 0 ? (n >= 20 ? '#ffe070' : '#ffffff') : '#ff9a8a' }); } };
      this.G.init(this.s); UI.farmGameBar(this);
    },
    input(d) { const s = this.s; if (!s || s.done || s.ready > 0 || UI.modalOpen()) { if (s) s.move = 0; return; } if (this.G.dir) this.G.dir(s, d); },
    tap(x, y) { const s = this.s; if (!s || s.done || s.ready > 0 || UI.modalOpen()) return; this.G.tap(s, x, y); },
    update(dt) {
      const s = this.s; if (!s || UI.modalOpen()) return; if (s.done && s.shown) { UI.A.farmQuit(); return; } for (const p of this.pops) p.t += dt; this.pops = this.pops.filter(p => p.t < .9);
      if (s.done) return; if (s.ready > 0) { const b = Math.ceil(s.ready / .8); s.ready -= dt; if (Math.ceil(s.ready / .8) !== b) Sound.sfx(s.ready > 0 ? 'tick' : 'hook'); return; }
      s.t += dt; this.G.update(s, dt); if (s.t >= s.sec) { s.done = true; s.move = 0; this.res = Farm.Games.finish(this.id, s.score); Sound.sfx(this.res.tier ? 'fanfare' : 'error'); UI.farmGameEnd(this.id, this.res); s.shown = true; }
    },
    render(g) {
      const s = this.s; if (!s) return; this.G.draw(g, s); const y0 = Math.round(V5.view.y0) + 34, x0 = Math.round(V5.view.x0) + 8;
      for (const p of this.pops) { g.globalAlpha = clamp((.9 - p.t) / .3, 0, 1); txt(g, p.s, p.x, p.y - 18 - p.t * 30, p.c, 2); } g.globalAlpha = 1;
      const k = clamp(1 - s.t / s.sec, 0, 1), W2 = 150; g.fillStyle = 'rgba(30,16,30,.8)'; g.fillRect(320 - W2 - 4, y0, W2 * 2 + 8, 26); g.fillStyle = '#5a4050'; g.fillRect(320 - W2, y0 + 18, W2 * 2, 5); g.fillStyle = k < .25 ? '#e8483a' : '#6ac46a'; g.fillRect(320 - W2, y0 + 18, Math.round(W2 * 2 * k), 5);
      drawText(g, String(s.score), 320 - W2 + 2, y0 + 3, '#ffe08a', 2); const T = C.games.list[this.id].tiers, n = Farm.Games.tier(this.id, s.score); for (let i = 0; i < 3; i++) { g.drawImage(iconCanvas(i < n ? 'star' : 'starOff'), 320 - 26 + i * 18, y0 + 1); } const nx = n < 3 ? '/' + T[n] : ''; if (nx) drawText(g, nx, 320 - W2 + 6 + textWidth(String(s.score), 2), y0 + 8, '#d8c8d0'); const sec = Math.max(0, Math.ceil(s.sec - s.t)) + ''; drawText(g, sec, 320 + W2 - textWidth(sec, 2) - 2, y0 + 3, '#fff', 2);
      if (s.combo >= 5) txt(g, Farm.T('combo', [s.combo]), 320, y0 + 32, '#ffe070');
      if (s.ready > 0) { g.fillStyle = 'rgba(30,16,30,.55)'; g.fillRect(0, 0, LW, LH); const n2 = Math.ceil(s.ready / .8); txt(g, Farm.T('game.' + this.id), 320, 120, '#fff6d8', 3); txt(g, String(n2), 320, 160, '#ffe070', 8); }
    }
  };
  return { GAME, ids: Object.keys(GAME) };
})();
window.FarmGames = FarmGames;
