// Public entry for creature drawing: picks the drawing, applies pose, mirroring, mutation tint, death treatment and contour.
import { animState, canvasFor, EN_ANIMS } from './rigs.js';
import { FOES1, post1 } from './foes1.js';
import { FOES2, post2 } from './foes2.js';
import { FOES3, post3 } from './foes3.js';
import { PEOPLE } from './people.js';
export const FOES = Object.assign({}, FOES1, FOES2, FOES3, PEOPLE);
const POST = Object.assign({}, post1, post2, post3);
export { EN_ANIMS };
export const MUT_TINT = { ash: '#ff7a2c', frozen: '#8fe0ff', charged: '#ffe04a', wardbound: '#9f8cff', hungry: '#d2304a', hollow: '#5a5378', gleaming: '#ffd45a', frenzied: '#ff4a6a' };
export function drawFoe(id, anim, t, o) {
  o = o || {}; const boss = !!o.boss, g = canvasFor(boss), gx = g.w / 2 + (boss ? 6 : 4), gy = g.h - (boss ? 12 : 9), A = animState(anim, t); A.phase = o.phase || 0;
  g.push(gx, gy, 0, -1, 1); FOES[id](g, A); g.pop();
  if (o.mut) { const c = MUT_TINT[o.mut]; g.tint((x, y) => 0.35 + 0.65 * (y / g.h), c, 0.34); }
  if (A.die > 0) g.erase((x, y) => y > gy + 1); // nothing sinks into the ground while falling
  g.finish({ rim: o.elite ? '#ffd45a' : o.rim || null, rk: o.elite ? 0.7 : 0.35 });
  if (A.die > 0) { const p = POST[id]; if (p) p(g, t < 0.25 ? 0 : (t - 0.25) / 0.75, gy); }
  g.gx = gx; g.gy = gy; return g;
}

