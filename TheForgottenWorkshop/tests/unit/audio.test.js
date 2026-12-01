import { describe, it, expect } from 'vitest';
import { AudioManager } from '../../src/audio/audioManager.js';

describe('AudioManager (headless parts)', () => {
  it('spatialize: pan follows relative direction, attenuation falls with distance', () => {
    const am = new AudioManager();
    am.listener = { x: 0, z: 0, yaw: 0 }; // facing north (-z)
    expect(am.spatialize(0, -8).pan).toBeCloseTo(0, 5);
    expect(am.spatialize(8, 0).pan).toBeGreaterThan(0.9); // east = right
    expect(am.spatialize(-8, 0).pan).toBeLessThan(-0.9); // west = left
    am.listener = { x: 0, z: 0, yaw: -Math.PI / 2 }; // facing east
    expect(am.spatialize(0, 8).pan).toBeGreaterThan(0.9); // south is right when facing east
    expect(am.spatialize(0, -2).att).toBeGreaterThan(am.spatialize(0, -20).att);
  });
  it('never throws without an AudioContext (gameplay is never blocked by audio)', () => {
    const am = new AudioManager();
    expect(am.unlock()).toBe(false);
    expect(am.play('step_wood')).toBe(false);
    expect(() => am.playMusic('mus_menu')).not.toThrow();
    expect(am.stats().counts.step_wood).toBe(1);
  });
});
