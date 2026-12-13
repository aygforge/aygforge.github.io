// V1.8-D — Final balance, gamefeel, release candidate: targeted acceptance tests (static data + representative
// dynamic checks). Browser checks (preview UI, effects, release lock, performance probe) live in tests/e2e.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ENEMIES } from '../../src/data/content.js';
import { V18 } from '../../src/data/v18/balance_v18.js';
import { AB18_ACTIVE, AB18_BY_ID, tierText } from '../../src/data/v18/abilities_v18.js';
import * as F from '../../src/data/v18/formations_v18.js';
import { V17_ENEMIES, V18D_ENEMY_IDS, ATTACK_CLASS } from '../../src/data/v17_enemies.js';
import { STAGES, stageByLevel, V17_SCHEDULE, maxSpecialFor } from '../../src/data/stages.js';
import { resolveVolley } from '../../src/systems/CombatResolver.js';
import { RunController, PHASE } from '../../src/systems/RunController.js';
import { permStats } from '../../src/systems/Progression.js';
import { defaultSave } from '../../src/systems/SaveService.js';
import { SFX } from '../../src/platform/AudioService.js';
import { APP_VERSION } from '../../src/lang.js';
import { makeRun, addEnemy, CH1 } from './helpers.mjs';

const root = new URL('../../', import.meta.url);
const kind = (t) => ENEMIES[t]?.attack?.kind;
const specialKinds = (ep) => {
  const k = new Set();
  for (let l = ep * 10 - 9; l <= ep * 10; l++) for (const w of STAGES[l - 1].waves) for (const t of Object.keys(w)) if (kind(t)) k.add(kind(t));
  return k;
};

test('AC03 episodes 4, 8 and 11 get two special behaviours each; introduced on a normal level, then concentrated on walls', () => {
  assert.equal(V18D_ENEMY_IDS.length, 6);
  for (const ep of [4, 8, 11]) assert.ok(specialKinds(ep).size >= 2, `episode ${ep}: ${[...specialKinds(ep)]}`);
  assert.equal(specialKinds(1).size, 0, 'episode 1 stays a tutorial');
  for (const v of V17_ENEMIES.filter((x) => x.v18d)) {
    const d = ENEMIES[v.id];
    assert.ok(d.nameTr && d.nameEn && d.nameTr !== d.nameEn, v.id);
    assert.equal(d.recipe, ENEMIES[v.base].recipe, `${v.id} keeps the base recipe`);
    assert.ok(existsSync(new URL(`public/assets/enemies/${v.id}.png`, root)), `${v.id} sprite`);
    if (v.kind === 'flying') assert.ok(existsSync(new URL(`public/assets/enemies/${v.id}_f2.png`, root)), `${v.id} wing frame`);
    if (v.projectile) assert.ok(existsSync(new URL(`public/assets/fx/proj_${v.projectile}.png`, root)), `${v.id} projectile`);
    const first = V17_SCHEDULE.filter((x) => x.type === v.id).sort((a, b) => a.level - b.level)[0];
    assert.equal(first.level, v.level);
    assert.ok(!stageByLevel(v.level).difficulty.wall, `${v.id} is introduced on a normal level (L${v.level})`);
    // HP share of the base enemy, 1:1 replacement (wave size unchanged)
    const st = stageByLevel(v.level);
    assert.equal(st.balance.hp[v.id], Math.max(1, Math.round(st.balance.hp[v.base] * ATTACK_CLASS[v.kind].hpPct)));
    const before = st.legacyWaves.reduce((a, w) => a + Object.values(w).reduce((x, n) => x + n, 0), 0);
    const after = st.waves.reduce((a, w) => a + Object.values(w).reduce((x, n) => x + n, 0), 0);
    assert.equal(after, before);
  }
  // walls carry more specials than the introduction level
  for (const ep of [4, 8, 11]) {
    const count = (l) => STAGES[l - 1].waves.reduce((a, w) => a + Object.entries(w).filter(([t]) => kind(t)).reduce((x, [, n]) => x + n, 0), 0);
    const intro = Math.min(...V17_ENEMIES.filter((x) => x.v18d && Math.ceil(x.level / 10) === ep).map((x) => x.level));
    assert.ok(count(ep * 10) > count(intro), `episode ${ep}: hard wall L${ep * 10} has more specials than L${intro}`);
  }
  // still at most EPISODES[ep].maxSpecial (+ the wall allowance) specials per wave and the runtime fairness cap of 2
  for (const s of STAGES) for (const w of s.waves) assert.ok(Object.entries(w).filter(([t]) => kind(t)).reduce((x, [, n]) => x + n, 0) <= maxSpecialFor(s), `L${s.level}`);
  assert.equal(F.MAX_CONCURRENT_SPECIAL, 2);
});

test('AC02 all 120 levels still have a valid formation per wave and a final family', () => {
  for (const s of STAGES) {
    assert.equal(s.formations.length, s.waves.length, `L${s.level}`);
    for (const [i, fam] of s.formations.entries()) {
      const f = F.FAMILY_BY_ID[fam];
      assert.ok(f && f.cls === 'normal' && f.fits(F.compCounts(s.waves[i])), `L${s.level} w${i + 1} ${fam}`);
    }
    assert.ok(F.FAMILY_BY_ID[s.finalFormation]?.cls === 'final', `L${s.level} final`);
  }
});

test('AC11 the pick preview carries a mini map of the real line layout (no RNG draw) and the role of each enemy', () => {
  const ctl = new RunController({ chapterId: 'L35', perm: permStats(defaultSave()), seed: 9, runId: 'pv', autoAck: true });
  ctl.start();
  const before = [ctl.rng.state, ctl.run.skillRng?.state];
  const pv = ctl.previewWave(2);
  assert.deepEqual([ctl.rng.state, ctl.run.skillRng?.state], before, 'preview consumes no battle RNG');
  assert.equal(pv.formation, stageByLevel(35).formations[1]);
  const n = Object.values(pv.types).reduce((a, x) => a + x, 0);
  assert.equal(pv.layout.length, n, 'one dot per enemy');
  for (const [type, x, y, role] of pv.layout) {
    assert.ok(pv.types[type] > 0 && x > 0 && x <= 1 && y >= 0 && y <= 1);
    assert.equal(role, F.roleOf(type));
  }
  assert.ok(pv.layout.some(([t]) => kind(t)), 'L35 wave 2 shows its special enemy');
  // the front line is nearest to the chef (smallest x)
  const lines = pv.layout.map(([, x]) => x);
  assert.ok(Math.min(...lines) < Math.max(...lines));
  // final preview: boss / elites marked as finals, escorts listed
  const fin = ctl.previewWave(ctl.normalWaves + 1);
  assert.ok(fin.boss && fin.layout.some((p) => p[4] === 1));
  // a V1.8-C stored offer without a layout still restores (the UI falls back to the icon row)
  ctl.run.yellowStars = 3;
  ctl.enterSkillChoice('wave');
  const snap = JSON.parse(JSON.stringify(ctl.snapshot('choice')));
  if (snap.run?.offer?.preview) delete snap.run.offer.preview.layout;
  const again = new RunController({ chapterId: 'L35', perm: permStats(defaultSave()), seed: 9, runId: 'pv', autoAck: true, snapshot: snap });
  again.start();
  assert.equal(again.phase, PHASE.SKILL_CHOICE);
});

test('AC14 save / reload never duplicates stars, recycled ammo or the offer', () => {
  const ctl = new RunController({ chapterId: 'L54', perm: permStats(defaultSave()), seed: 3, runId: 'dup', autoAck: true });
  ctl.start();
  ctl.run.yellowStars = 4;
  ctl.run.redStars = 1;
  ctl.run.pendingAmmo = [{ oil: 'normal', ballId: null, recycled: true }, { oil: 'normal', ballId: null, recycled: true }];
  ctl.enterSkillChoice('wave');
  const seq = ctl.run.offer.seq;
  const snap = JSON.parse(JSON.stringify(ctl.snapshot('choice')));
  for (let k = 0; k < 3; k++) {
    // reopen the same snapshot several times (app killed and reopened)
    const again = new RunController({ chapterId: 'L54', perm: permStats(defaultSave()), seed: 3, runId: 'dup', autoAck: true, snapshot: JSON.parse(JSON.stringify(snap)) });
    again.start();
    assert.deepEqual([again.run.yellowStars, again.run.redStars, again.run.offer.seq], [4, 1, seq]);
    assert.equal(again.run.pendingAmmo.filter((a) => a.recycled).length, 2);
  }
});

test('AC10 the densest legal combo (every ability at Special) resolves: no cancelled legal attack, no endless loop', () => {
  const run = makeRun();
  run.enemies = [];
  run.chef.hp = run.chef.maxHp = 40;
  for (const id of AB18_ACTIVE) run.skills[id] = { lv: 3, sp: true };
  for (let k = 0; k < 8; k++) addEnemy(run, 'tomato', 0.45 + (k % 4) * 0.06, 0.3 + Math.floor(k / 4) * 0.35, { hp: 600, maxHp: 600, shield: 0, maxShield: 0 });
  const shots = [...Array(12)].map((_, i) => ({ oil: ['normal', 'big', 'bomb', 'cold'][i % 4], isBonus: false, source: 'pot' }));
  const t0 = Date.now();
  const res = resolveVolley(run, CH1, shots);
  assert.ok(Date.now() - t0 < 2000, 'resolves quickly');
  assert.equal(res.events.filter((e) => e.type === 'shot').length, 12, 'every real shot is resolved');
  assert.equal(run.stats.cappedEvents || 0, 0, 'no legal secondary attack cancelled by a limit');
  assert.ok(res.events.length < V18.limits.secondaryHardMax * 4, 'bounded event list');
});

test('AC12 ability cards: TR / EN names, tier and Special texts present for all 16', () => {
  assert.equal(AB18_ACTIVE.length, 16);
  for (const id of AB18_ACTIVE) {
    const a = AB18_BY_ID[id];
    assert.ok(a.tr && a.en && a.tr !== a.en || id === 'multishot', id);
    for (const tier of [1, 2, 3, 'special']) assert.ok(tierText(id, tier).length > 10, `${id} ${tier}`);
  }
});

test('AC18/AC20 release candidate version, VC21, execution sound and unchanged recycling cap', () => {
  assert.equal(APP_VERSION, 'V1.8.0-RC1');
  const g = readFileSync(new URL('android/app/build.gradle', root), 'utf8');
  assert.match(g, /versionCode 21\b/);
  assert.match(g, /versionName "1\.8\.0"/);
  assert.match(g, /applicationId "com\.aygforge\.ladlemaster"/);
  assert.ok(SFX.includes('execute') && existsSync(new URL('public/assets/audio/execute.wav', root)));
  assert.equal(V18.combat.recycling.cap, 24, 'V1.8-C recycling cap kept');
});
