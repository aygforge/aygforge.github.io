// The walk cycle: a planted foot must travel with the ground, a lifted foot must swing forward. (1.0.0 had these the wrong way round.)
import test from 'node:test'; import assert from 'node:assert/strict';
import { gait, DUTY, strideOf } from '../src/render/body.js'; import { heroPose, HERO_ANIMS, HERO_STRIDE } from '../src/render/hero.js'; import { drawFoe, FOES } from '../src/render/foes.js'; import { ENEMY } from '../src/data/enemies.js';
test('planted foot moves back at exactly ground speed, lifted foot swings forward', () => {
  const S = 8, n = 400; for (let i = 0; i < n; i++) { const a = gait(i / n, S, 5), b = gait((i + 1) / n, S, 5); if (a.on && b.on) assert.ok(Math.abs((a.x - b.x) - strideOf(S) / n) < 1e-9, 'slides at ' + i / n); else if (!a.on && !b.on) { assert.ok(b.x > a.x, 'swings backward at ' + i / n); if (i / n < 0.95) assert.ok(a.y > 0.1, 'drags at ' + i / n); } }
  assert.ok(Math.abs(gait(0, S, 5).x - gait(1 - 1e-9, S, 5).x) < 1e-3); assert.ok(Math.abs(gait(DUTY - 1e-9, S, 5).x + S) < 1e-3);
});
test('hero steps alternate, one foot always carries weight, all styles', () => {
  for (const st of ['blade', 'bow', 'staff']) for (let i = 0; i < HERO_ANIMS.walk; i++) { const t = i / HERO_ANIMS.walk, p = heroPose('walk', t, st), q = heroPose('walk', (t + 0.5) % 1, st); assert.ok(gait(t, 8, 5).on || gait(t + 0.5, 8, 5).on); assert.ok(Math.abs(p.fN[1] - q.fF[1]) < 1e-6); assert.ok(Math.abs(p.hy - q.hy) < 1e-6); }
  assert.ok(HERO_STRIDE > 20 && HERO_STRIDE < 40);
});
test('walking creatures report the ground they cover per cycle', () => { let n = 0; for (const id in FOES) { const g = drawFoe(id, 'move', 0.2, { boss: ENEMY[id].kind !== 'normal' }); if (g.stride) { n++; assert.ok(g.stride > 6 && g.stride < 60, id); } } assert.ok(n >= 30, 'only ' + n); });
