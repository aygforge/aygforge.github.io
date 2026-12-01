// InputRouter: a stack of layers; only the top-most active layer receives commands.
// Priority: blocking modal > reward > combat > pause/run menu > exploration.
export const LAYER_PRIORITY = Object.freeze({ modal: 50, reward: 40, combat: 30, pause: 20, exploration: 10, menu: 5 });

export class InputRouter {
  constructor() {
    this.layers = [];
    this.locks = new Set();
    this.log = [];
  }
  push(name, handler) {
    if (!(name in LAYER_PRIORITY)) throw new Error('Unknown input layer ' + name);
    const layer = { name, handler, id: Symbol(name) };
    this.layers.push(layer);
    this.layers.sort((a, b) => LAYER_PRIORITY[a.name] - LAYER_PRIORITY[b.name]);
    return () => { this.layers = this.layers.filter((l) => l !== layer); };
  }
  top() { return this.layers[this.layers.length - 1] || null; }
  isTop(name) { return this.top()?.name === name; }
  lock(reason) { this.locks.add(reason); }
  unlock(reason) { this.locks.delete(reason); }
  isLocked() { return this.locks.size > 0; }
  /** Route a command to the top layer. Returns true if consumed. */
  send(command, payload) {
    const top = this.top();
    if (!top) return false;
    const r = top.handler(command, payload, { locked: this.isLocked() });
    this.log.push({ command, layer: top.name, consumed: r !== false });
    if (this.log.length > 100) this.log.shift();
    return r !== false;
  }
}
