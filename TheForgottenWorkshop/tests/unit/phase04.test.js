// Phase 04 — Storage Halls Complete & Balance Stabilization.
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { validateContent, accountCards } from '../../src/core/contentValidator.js';

describe('A. Phase 03 stabilization', () => {
  it('content scripts load modules without Vite dependency-scan errors (server lifecycle fixed at the root)', () => {
    const r = spawnSync('node', ['scripts/validate-content.mjs'], { encoding: 'utf8' });
    const out = r.stdout + r.stderr;
    expect(r.status).toBe(0);
    expect(out).not.toMatch(/dep-scan|Request is outdated|Failed to scan/);
  }, 60000);
  it('card accounting separates collectible, starter, reward-eligible, status/curse, tokens and upgrade variants', () => {
    const a = accountCards();
    expect(a.collectibleTailor + a.statusCurse + a.tokens).toBe(a.baseDefs);
    expect(a.rewardEligible).toBe(a.collectibleTailor - a.starterDefinitions);
    expect(a.starterDeckInstances).toBe(10);
    expect(a.upgradeVariants).toBeLessThanOrEqual(a.baseDefs); // variants are patches, never extra cards
    expect(validateContent().cardAccounting).toEqual(a);
  });
});
