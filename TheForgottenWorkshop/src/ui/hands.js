// First-person hands overlay: persistent foreground composition, travel bob, turn response,
// bump recoil. Purely presentational; reads RenderBridge.handsState() each frame.
import { h } from './dom.js';

export class HandsView {
  constructor(layer, canvases, charId = 'tailor') {
    this.layer = layer;
    this.setCanvases(canvases, charId);
    this.t = 0;
    this.visible = true;
    this.recoilT = 0;
    this.recoilKind = null;
  }
  /** Swap the hand art (Phase 06: each artisan has their own hands/tools). */
  setCanvases(canvases, charId = 'tailor') {
    if (this.charId === charId && this.left === canvases.left) return;
    this.left?.remove(); this.right?.remove();
    this.charId = charId;
    this.left = canvases.left; this.right = canvases.right;
    this.left.className = 'hand left';
    this.right.className = 'hand right';
    this.left.setAttribute('aria-hidden', 'true');
    this.right.setAttribute('aria-hidden', 'true');
    this.layer.dataset.character = charId;
    this.layer.append(this.left, this.right);
  }
  /** Short presentation-only hand reaction: 'attack' (scissors thrust), 'cast' (spool lift), 'hit' (both jolt). */
  recoil(kind) { this.recoilKind = kind; this.recoilT = 1; }
  setCombat(on) { this.layer.classList.toggle('combat', on); }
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
    let rax = 0, ray = 0, rar = 0, lay = 0, lar = 0;
    if (this.recoilT > 0) {
      this.recoilT = Math.max(0, this.recoilT - dt * 3.2);
      const k = Math.sin((1 - this.recoilT) * Math.PI) * (s.reduced ? 0.35 : 1);
      if (this.recoilKind === 'attack') { rax = -k * vh * 9; ray = -k * vh * 12; rar = -k * 22; }
      else if (this.recoilKind === 'cast') { lay = -k * vh * 8; lar = k * 10; }
      else if (this.recoilKind === 'hit') { ray = k * vh * 7; lay = k * vh * 7; rar = k * 6; lar = -k * 6; }
    }
    this.left.style.transform = `translate(${lx.toFixed(1)}px, ${(ly + lay).toFixed(1)}px) rotate(${(-turn * 3 + step * 0.8 + lar).toFixed(2)}deg)`;
    this.right.style.transform = `translate(${(rx + rax).toFixed(1)}px, ${(ry + ray).toFixed(1)}px) rotate(${(-turn * 3 - step * 0.8 - nudge * 25 + rar).toFixed(2)}deg)`;
  }
}

export function handsLayer() { return h('div', { class: 'layer hands-layer' }); }
