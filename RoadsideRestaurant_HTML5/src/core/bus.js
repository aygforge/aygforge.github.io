// Olaylar işlem/tick bitince teslim edilir: dinleyiciler yarım kalmış durum görmez.
export class Bus {
  constructor() { this.map = new Map(); this.any = []; this.q = []; this.flushing = false; }
  on(type, fn) {
    if (type === '*') { this.any.push(fn); return () => { this.any = this.any.filter((f) => f !== fn); }; }
    if (!this.map.has(type)) this.map.set(type, []);
    this.map.get(type).push(fn);
    return () => this.map.set(type, this.map.get(type).filter((f) => f !== fn));
  }
  emit(type, data = {}) { this.q.push([type, data]); }
  clear() { this.q.length = 0; }
  flush() {
    if (this.flushing) return;
    this.flushing = true;
    try {
      while (this.q.length) {
        const [t, d] = this.q.shift();
        for (const f of this.map.get(t) || []) f(d, t);
        for (const f of this.any) f(d, t);
      }
    } finally { this.flushing = false; }
  }
}
