// core/Clock.js — shared local clock for calendar features (Daily mode, daily / weekly tasks, special events).
// Tests replace it with setClock(). Period keys are local-time dates; callers keep their own monotonic guard
// (a clock set back never reopens an earlier period). Not an offline security measure.
let now = () => new Date();
const pad = v => String(v).padStart(2, '0');
export const Clock = {
  now: () => now(),
  setClock(f) { now = f || (() => new Date()); },
  dateStr(d = now()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; },
  /** Week key = local date of that week's Monday (weekly reset: Monday, local time). */
  weekStr(d = now()) { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return Clock.dateStr(m); },
  /** Running week number (weeks since 2024-01-01, a Monday) for calendar rotations. */
  weekNo(d = now()) { const [y, mo, da] = Clock.weekStr(d).split('-').map(Number); return Math.round((Date.UTC(y, mo - 1, da) - Date.UTC(2024, 0, 1)) / 604800000); },
};
