// Debug panel (debug profile / ?debug=1): seed & graph inspection, FPS, draw calls, save tests.
// Debug actions are presentation-only or explicitly flagged; never production fallbacks.
import { h, onTap } from '../ui/dom.js';
import { topologyStats } from '../dungeon/generator.js';
import { DIRS } from '../dungeon/grid.js';

export class DebugPanel {
  constructor(app, { full }) {
    this.app = app;
    this.full = full;
    this.acc = 0;
    this.chip = h('div', { class: 'fps-chip', 'data-testid': 'fps-chip' });
    app.root.appendChild(this.chip);
    if (full) {
      this.pre = h('pre');
      const btn = (label, fn) => onTap(h('button', { type: 'button' }, label), fn);
      this.el = h('div', { class: 'debug', 'data-testid': 'debug-panel' },
        h('div', {},
          btn('reveal map', () => { app.hud.revealAll = !app.hud.revealAll; }),
          btn('ascii graph', () => { console.info(asciiGraph(app.controller.topology, app.controller.run?.pose)); app.toast('graph -> console'); }),
          btn('corrupt slot A', async () => { await app.save.corruptSlot('slotA'); app.toast('slotA corrupted (reload to test)'); }),
          btn('lose ctx', () => app.renderer.renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext()),
        ),
        this.pre,
      );
      app.root.appendChild(this.el);
    }
  }
  tick(dt) {
    this.acc += dt;
    if (this.acc < 0.5) return;
    this.acc = 0;
    const r = this.app.renderer.probe();
    this.chip.textContent = `${r.fps.toFixed(0)} fps · ${r.frameMsAvg.toFixed(1)} ms · ${r.drawCalls} dc · ${(r.triangles / 1000).toFixed(1)}k tri · pr ${r.pixelRatio}`;
    if (!this.full) return;
    const run = this.app.controller.run;
    const topo = this.app.controller.topology;
    const st = topo ? topologyStats(topo) : null;
    this.pre.textContent = [
      `state ${this.app.state}  build ${this.app.buildInfo.mode} v${this.app.buildInfo.version}`,
      run ? `seed ${run.seed}  hash ${topo.hash}  attempt ${topo.attempt}` : 'no run',
      st ? `tiles ${st.tiles} edges ${st.edges} loops ${st.cycles} branches ${st.branches} dead ${st.shapes.dead_end}` : '',
      run ? `pose ${run.pose.x},${run.pose.y} ${DIRS[run.pose.facing].name}  steps ${run.stats.steps}  seen ${run.fog.seen.length}` : '',
      `cam ${r.camera.x},${r.camera.z} yaw ${r.camera.yaw} fov ${r.camera.fov}`,
      `p95 ${r.frameMsP95}ms geo ${r.geometries} tex ${r.textures} world ${JSON.stringify(r.worldStats)}`,
      `save ${this.app.save.status.backend} rev ${this.app.save.revision} slot ${this.app.save.latestSlot}`,
      `audio ${JSON.stringify(this.app.audio.stats().state)} router ${this.app.router.top()?.name}`,
    ].join('\n');
  }
  destroy() { this.chip.remove(); this.el?.remove(); }
}

export function asciiGraph(topo, pose) {
  if (!topo) return '';
  const lines = [];
  for (let y = 0; y < topo.height; y++) {
    let row = '', below = '';
    for (let x = 0; x < topo.width; x++) {
      const r = topo.rooms.find((q) => q.x === x && q.y === y);
      if (!r) { row += '   '; below += '   '; continue; }
      const ch = pose && pose.x === x && pose.y === y ? '@' : { entrance: 'S', boss: 'B', combat: 'c', elite: 'E', workshop: 'W', safe: 's', cache: '$', event: '?', corridor: '.' }[r.kind];
      row += `[${ch}` + (r.edges[1] ? '-' : ']');
      below += r.edges[2] ? ' | ' : '   ';
    }
    lines.push(row, below);
  }
  return lines.join('\n');
}
