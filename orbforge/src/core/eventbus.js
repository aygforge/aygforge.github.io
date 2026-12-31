// Minimal event bus; on() returns an unsubscribe so screens can clean up after themselves.
export class EventBus {
  constructor() { this.map = new Map(); }
  on(type, fn) {
    if (!this.map.has(type)) this.map.set(type, new Set());
    this.map.get(type).add(fn);
    return () => this.off(type, fn);
  }
  off(type, fn) { const s = this.map.get(type); if (s) s.delete(fn); }
  emit(type, data) {
    const s = this.map.get(type); if (s) for (const fn of [...s]) fn(data, type);
    const a = this.map.get('*'); if (a) for (const fn of [...a]) fn(data, type);
  }
  count() { let n = 0; for (const s of this.map.values()) n += s.size; return n; }
}
