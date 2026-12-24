// Scripted players used by automated sweeps. They only issue the same drive commands a person can.
import { navGrid, segHits } from '../content/levels.js';
import { PHY } from '../content/economy.js';
import { ST } from './sim.js';

export class Bot {
  /** style: 'direct' heads for the closest leftover, 'average' pauses and wanders, 'slow' drives at 60 %. */
  constructor(sim, style = 'direct') { this.s = sim; this.style = style; this.nav = navGrid(sim.level); this.path = null; this.target = null; this.wait = 0; this.best = 0; this.since = 0; }
  #field() {
    const N = this.nav, V = this.s.vac, D = new Int32Array(N.cols * N.rows).fill(-1);
    let ci = Math.min(N.cols - 1, Math.floor(V.x / N.cell)), cj = Math.min(N.rows - 1, Math.floor(V.y / N.cell)), s = cj * N.cols + ci;
    if (!N.seen[s]) { let b = 1e9; for (let j = cj - 4; j <= cj + 4; j++) for (let i = ci - 4; i <= ci + 4; i++) if (i >= 0 && j >= 0 && i < N.cols && j < N.rows && N.seen[j * N.cols + i]) { const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < b) { b = d; s = j * N.cols + i; } } }
    const q = [s], from = new Int32Array(N.cols * N.rows).fill(-1); D[s] = 0;
    for (let k = 0; k < q.length; k++) { const i = q[k] % N.cols, j = (q[k] / N.cols) | 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const I = i + a, J = j + b, n = J * N.cols + I; if (I < 0 || J < 0 || I >= N.cols || J >= N.rows || !N.seen[n] || D[n] >= 0) continue; if (a && b && (!N.seen[j * N.cols + I] || !N.seen[J * N.cols + i])) continue; D[n] = D[q[k]] + 1; from[n] = q[k]; q.push(n); } }
    return { D, from };
  }
  #plan() {
    const S = this.s, N = this.nav, { D, from } = this.#field(); let best = null, bs = 1e9;
    for (const e of S.ents) {
      if (e.st >= ST.INTAKE) continue;
      const reach = PHY.vacR + e.r + PHY.grab - 3, n = Math.ceil(reach / N.cell), ci = Math.floor(e.x / N.cell), cj = Math.floor(e.y / N.cell); let bc = -1, bd = 1e9;
      for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const c = j * N.cols + i; if (i < 0 || j < 0 || i >= N.cols || j >= N.rows || D[c] < 0 || D[c] >= bd) continue; const X = (i + 0.5) * N.cell, Y = (j + 0.5) * N.cell; if (Math.hypot(X - e.x, Y - e.y) <= reach && !S.level.props.some((p) => segHits(p, X, Y, e.x, e.y))) { bd = D[c]; bc = c; } }
      if (bc < 0) continue; const score = bd - e.dw * 3; if (score < bs) { bs = score; best = { e, c: bc }; }
    }
    if (!best) return false;
    const path = []; for (let c = best.c; c >= 0; c = from[c]) path.push([(c % N.cols + 0.5) * N.cell, (((c / N.cols) | 0) + 0.5) * N.cell]);
    this.path = path.reverse(); this.pi = 0; this.target = best.e; this.plannedAt = S.tick; return true;
  }
  command() {
    const S = this.s, V = S.vac;
    if (this.style === 'average' && S.tick % 420 < 55) return null;
    if (!this.target || this.target.st >= ST.INTAKE || S.tick - this.plannedAt > 240 || (Math.hypot(this.target.x - V.x, this.target.y - V.y) > 60 && this.pi >= this.path.length - 1)) { if (!this.#plan()) return null; }
    const t = this.target, d = Math.hypot(t.x - V.x, t.y - V.y);
    if (d <= PHY.vacR + t.r + PHY.grab - 1 && !S.blocked(V.x, V.y, t.x, t.y)) return null;
    const P = this.path; while (this.pi < P.length - 1 && Math.hypot(P[this.pi][0] - V.x, P[this.pi][1] - V.y) < 7) this.pi++;
    const [x, y] = P[Math.min(this.pi, P.length - 1)], dx = x - V.x, dy = y - V.y, q = Math.hypot(dx, dy) || 1, k = this.style === 'slow' ? 0.6 : 1;
    if (this.pi >= P.length - 1) return { k: 'to', x, y };
    return { k: 'dir', x: (dx / q) * k, y: (dy / q) * k };
  }
}
/** Drive until the wanted share is captured or the tick budget runs out. Returns tick counts at each star line. */
export function autoplay(sim, style = 'direct', goal = 1, maxTicks = 60 * 60 * 20) {
  const bot = new Bot(sim, style), at = { s80: 0, s90: 0, s100: 0 };
  while (sim.tick < maxTicks && sim.captured < Math.ceil(sim.total * goal - 1e-9)) {
    sim.step(bot.command()); sim.events.length = 0;
    const p = sim.captured / sim.total; if (!at.s80 && p >= 0.8) at.s80 = sim.tick; if (!at.s90 && p >= 0.9) at.s90 = sim.tick; if (!at.s100 && p >= 1) at.s100 = sim.tick;
  }
  return at;
}
