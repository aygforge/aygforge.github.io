// First-person hands overlay: persistent foreground composition, travel bob, turn response,
// bump recoil. Purely presentational; reads RenderBridge.handsState() each frame.
import { h } from './dom.js';

export class HandsView {
  constructor(layer, canvases) {
    this.layer = layer;
    this.left = canvases.left; this.right = canvases.right;
    this.left.className = 'hand left';
    this.right.className = 'hand right';
    this.left.setAttribute('aria-hidden', 'true');
    this.right.setAttribute('aria-hidden', 'true');
    layer.append(this.left, this.right);
    this.t = 0;
    this.visible = true;
  }
  setVisible(v) { this.visible = v; this.layer.classList.toggle('hidden', !v); }
  update(dt, s) {
    if (!this.visible) return;
    this.t += dt;
    const breathe = s.reduced ? 0 : Math.sin(this.t * 1.6) * 0.6;
    const bob = s.reduced ? 0 : s.bob;
    const step = s.reduced ? 0 : Math.sin(s.walkPhase * Math.PI);
    const turn = s.reduced ? 0 : s.turning;
    const nudge = s.reduced ? 0 : s.nudge;
    const vh = window.innerHeight / 100;
    const lx = (-turn * 3.2 + step * 0.6) * vh;
    const rx = (-turn * 3.2 - step * 0.6) * vh;
    const ly = (bob * 2.4 + breathe + nudge * -12) * vh * 0.6 + (bob ? Math.max(0, step) * vh * 0.8 : 0);
    const ry = (bob * 2.4 - breathe + nudge * -18) * vh * 0.6 + (bob ? Math.max(0, -step) * vh * 0.8 : 0);
    this.left.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px) rotate(${(-turn * 3 + step * 0.8).toFixed(2)}deg)`;
    this.right.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px) rotate(${(-turn * 3 - step * 0.8 - nudge * 25).toFixed(2)}deg)`;
  }
}

export function handsLayer() { return h('div', { class: 'layer hands-layer' }); }
