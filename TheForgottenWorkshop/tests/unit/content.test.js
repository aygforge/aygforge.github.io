import { describe, it, expect } from 'vitest';
import { validateContent } from '../../src/core/contentValidator.js';
import { t, setLanguage, CATALOGS } from '../../src/localization/i18n.js';
import { BANK_IDS } from '../../src/audio/bank.js';

describe('content registry audit', () => {
  it('has no schema/reference/localization errors', () => {
    const r = validateContent();
    expect(r.errors).toEqual([]);
    expect(r.counts.decorStorageHalls).toBeGreaterThanOrEqual(15);
    expect(r.counts.roomKinds).toBe(9);
  });
  it('TR/EN catalogs have identical key sets and interpolate params', () => {
    expect(Object.keys(CATALOGS.tr).sort()).toEqual(Object.keys(CATALOGS.en).sort());
    setLanguage('tr');
    expect(t('hud.objective.rooms', { found: 2, total: 17, tiles: 3, tilesTotal: 40 })).toBe('Oda 2/17 · Karo 3/40');
    setLanguage('en');
    expect(t('hud.objective.rooms', { found: 2, total: 17, tiles: 3, tilesTotal: 40 })).toBe('Rooms 2/17 · Tiles 3/40');
    expect(t('missing.key')).toBe('⟦missing.key⟧');
  });
  it('audio bank exposes replaceable IDs used by content', () => {
    expect(BANK_IDS.music).toEqual(expect.arrayContaining(['mus_storage_explore', 'mus_menu']));
    expect(BANK_IDS.ambience).toContain('amb_storage_halls');
    expect(BANK_IDS.sfx).toEqual(expect.arrayContaining(['step_wood', 'turn_swish', 'bump', 'door_creak', 'ui_tap', 'keeper_bell', 'locked_rattle', 'objective_chime']));
    expect(BANK_IDS.sfxVariants).toBeGreaterThanOrEqual(20);
  });
});
