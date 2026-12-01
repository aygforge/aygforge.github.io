import { describe, it, expect } from 'vitest';
import { Rng, deriveSeed, makeSeedString } from '../../src/core/rng.js';
import { hashObject, stableStringify } from '../../src/core/hash.js';

describe('Rng', () => {
  it('is deterministic for the same seed', () => {
    const a = new Rng('SEED'), b = new Rng('SEED');
    for (let i = 0; i < 1000; i++) expect(a.nextU32()).toBe(b.nextU32());
  });
  it('serializes and resumes state exactly', () => {
    const a = new Rng(12345);
    for (let i = 0; i < 37; i++) a.next();
    const s = a.getState();
    const b = Rng.fromState(JSON.parse(JSON.stringify(s)));
    for (let i = 0; i < 500; i++) expect(b.next()).toBe(a.next());
  });
  it('int() stays in range and covers it', () => {
    const r = new Rng('range');
    const seen = new Set();
    for (let i = 0; i < 5000; i++) { const v = r.int(3, 9); expect(v).toBeGreaterThanOrEqual(3); expect(v).toBeLessThanOrEqual(9); seen.add(v); }
    expect(seen.size).toBe(7);
  });
  it('derived streams are separated and stable', () => {
    expect(deriveSeed('S', 'topology', 1)).toBe(deriveSeed('S', 'topology', 1));
    expect(deriveSeed('S', 'topology', 1)).not.toBe(deriveSeed('S', 'decor', 1));
    expect(deriveSeed('S', 'a', 'b')).not.toBe(deriveSeed('S', 'ab'));
  });
  it('weighted() respects weights roughly', () => {
    const r = new Rng('w');
    const c = { a: 0, b: 0 };
    for (let i = 0; i < 20000; i++) c[r.weighted([{ k: 'a', weight: 1 }, { k: 'b', weight: 3 }]).k]++;
    expect(c.b / c.a).toBeGreaterThan(2.6);
    expect(c.b / c.a).toBeLessThan(3.4);
  });
  it('seed strings are 6 readable chars', () => {
    expect(makeSeedString(123456789)).toMatch(/^[A-Z2-9]{6}$/);
  });
  it('stable hashing ignores key order', () => {
    expect(stableStringify({ b: 1, a: [2, { d: 1, c: 2 }] })).toBe(stableStringify({ a: [2, { c: 2, d: 1 }], b: 1 }));
    expect(hashObject({ x: 1, y: 2 })).toBe(hashObject({ y: 2, x: 1 }));
  });
  it('gameplay source never uses Math.random', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    const offenders = [...walk('src'), ...walk('assets')].filter((f) => f.endsWith('.js')).filter((f) => /Math\.random\s*\(/.test(fs.readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
