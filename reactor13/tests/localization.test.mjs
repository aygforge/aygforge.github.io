import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import content from '../src/i18n/content.js';
import narrative, { LOG_IDS, BARKS } from '../src/i18n/narrative.js';
import ui from '../src/i18n/ui.js';
import { STRINGS, t, setLang, num, signed } from '../src/i18n/index.js';
import { MODULES } from '../src/data/modules.js';
import { BLUEPRINTS } from '../src/data/blueprints.js';
import { RESONANCES } from '../src/data/resonances.js';
import { INCIDENTS } from '../src/data/incidents.js';
import { CONTRACTS } from '../src/data/contracts.js';
import { MODIFIERS } from '../src/data/modifiers.js';
import { GLYPH_CODES, RING_IDS } from '../src/data/glyphs.js';
import { ENDINGS } from '../src/data/achievements.js';
import { defaultSettings } from '../src/core/state.js';

const root = new URL('../src/', import.meta.url).pathname;
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : e.name.endsWith('.js') ? [join(d, e.name)] : []));
const src = files(root).filter((f) => !f.includes('/i18n/')).map((f) => readFileSync(f, 'utf8')).join('\n');
const has = (k) => assert.ok(STRINGS[k], `missing text ${k}`);

test('L01 every text exists in English and Turkish with the same placeholders', () => {
  const slots = (s) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
  for (const [k, v] of Object.entries(STRINGS)) {
    assert.equal(v.length, 2, k);
    assert.ok(v[0].trim() && v[1].trim(), `empty text ${k}`);
    assert.equal(slots(v[0]), slots(v[1]), `placeholders differ in ${k}`);
  }
});
test('L02 the three text files never define the same key twice', () => {
  assert.equal(Object.keys(STRINGS).length, Object.keys(content).length + Object.keys(narrative).length + Object.keys(ui).length);
});
test('L03 every literal text key used by the code exists', () => {
  const keys = [...src.matchAll(/\bt\('([^']+)'/g)].map((m) => m[1]);
  assert.ok(keys.length > 150);
  keys.forEach(has);
});
test('L04 every generated text family is complete', () => {
  for (const m of MODULES) { has(`mod.${m.id}`); has(`mod.${m.id}.d`); has(`branch.${m.branch}`); }
  for (const n of BLUEPRINTS) { has(`bp.${n.id}`); has(`bpb.${n.branch}`); has(n.permit ? 'bpfx.permit' : n.flag ? `bpfx.${n.flag}` : `bpfx.${Object.keys(n.mod)[0]}`); }
  for (const r of RESONANCES) has(`res.${r.id}`);
  for (const i of INCIDENTS) { has(`inc.${i.id}`); has(`inc.${i.id}.d`); }
  for (const c of CONTRACTS) { has(`c.${c.id}`); has(`c.${c.id}.d`); has(`chapter.${c.chapter}`); has(`district.${c.chapter}`); has(`district.${c.chapter}.d`); for (const o of c.objectives) has(`obj.${o.type}`); }
  for (const m of MODIFIERS) { has(`mm.${m.id}`); has(`mm.${m.id}.d`); }
  for (const g of GLYPH_CODES) { has(`glyph.${g}`); has(`glyph.${g}.d`); }
  for (const r of RING_IDS) has(`ring.${r}`);
  for (let i = 1; i <= 8; i += 1) has(`tier.${i}`);
  for (const e of ENDINGS) { has(`end.${e}`); has(`end.${e}.c`); has(`end.${e}.d`); }
  for (const l of LOG_IDS) { has(`log.${l}`); has(`log.${l}.d`); }
  for (const [k, list] of Object.entries(BARKS)) list.forEach((_, i) => has(`bark.${k}.${i}`));
  for (const k of Object.keys(defaultSettings().keys)) has(`key.${k}`);
  for (const k of ['thermal', 'shock', 'objective', 'tier', 'resonance', 'energy']) { has(`fail.${k}`); has(`fail.${k}.d`); }
  for (const k of ['career', 'restart', 'abandon', 'replace', 'import']) for (const s of ['', '.d', '.y']) has(`confirm.${k}${s}`);
  for (const [, id] of readFileSync(join(root, 'ui/tutorial.js'), 'utf8').matchAll(/\bs\('(\w+)'/g)) { has(`tut.${id}`); has(`tut.${id}.d`); }
  assert.equal(LOG_IDS.length, 48);
});
test('L05 every refusal the rules can return has a message', () => {
  const code = readFileSync(join(root, 'core/commands.js'), 'utf8');
  const codes = new Set(['needPrep', 'needSelect', 'unknownCommand', 'stale', ...[...code.matchAll(/,\s*'([a-z]\w+)'(?:\);|, \{)/g)].map((m) => m[1])]);
  assert.ok(codes.size > 20, `found ${codes.size}`);
  codes.forEach((c) => has(`err.${c}`));
  const save = [...readFileSync(join(root, 'core/saveSchema.js'), 'utf8').matchAll(/'(save[A-Z]\w+)'/g)].map((m) => m[1]);
  assert.ok(save.length >= 3); save.forEach((c) => has(`save.${c}`));
});
test('L06 numbers follow the language', () => {
  setLang('en'); assert.equal(num(12345), '12.3K'); assert.equal(num(9999), '9,999'); assert.equal(signed(-4), '−4');
  setLang('tr'); assert.equal(num(12345), '12,3 bin'); assert.equal(num(9999), '9.999'); assert.equal(num(4.5e6), '4,5 mn');
  assert.equal(t('hud.pulse', { a: 2, b: 24 }), 'Darbe 2 / 24'); setLang('en');
});
