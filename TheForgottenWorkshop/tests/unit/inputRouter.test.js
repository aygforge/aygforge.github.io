import { describe, it, expect } from 'vitest';
import { InputRouter } from '../../src/core/inputRouter.js';

describe('InputRouter', () => {
  it('routes only to the top-most layer (modal exclusivity)', () => {
    const r = new InputRouter();
    const got = [];
    r.push('exploration', (c) => got.push(['exp', c]));
    const popModal = r.push('modal', (c) => { got.push(['modal', c]); return true; });
    r.push('pause', (c) => got.push(['pause', c]));
    expect(r.top().name).toBe('modal');
    r.send('move_forward');
    expect(got).toEqual([['modal', 'move_forward']]);
    popModal();
    r.send('move_forward');
    expect(got[1]).toEqual(['pause', 'move_forward']);
  });
  it('locks are visible to handlers and layers can be removed in any order', () => {
    const r = new InputRouter();
    let sawLock = null;
    const a = r.push('exploration', (c, p, { locked }) => { sawLock = locked; });
    r.lock('transition');
    r.send('x');
    expect(sawLock).toBe(true);
    r.unlock('transition');
    r.send('x');
    expect(sawLock).toBe(false);
    const b = r.push('modal', () => true);
    a(); b();
    expect(r.top()).toBe(null);
    expect(r.send('x')).toBe(false);
  });
  it('rejects unknown layers', () => {
    expect(() => new InputRouter().push('nope', () => {})).toThrow();
  });
});
