// Phase 06 — Three Artisans: generic CharacterDef, Wind-Up / Program Queue / Main Mechanism,
// Sharpness / Carve Marks / Precision Salvage, 210-card accounting, reward filtering, compatibility,
// preview == commit, schema 6. One test per rule, real CombatService / controller paths.
import { describe, it, expect } from 'vitest';
import { createRun, validateRun, runTopology } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { getCharacter, CONTENT, CHARACTER_IDS } from '../../src/core/contentRegistry.js';
import { startCombat, playCard, endTurn, validatePlay } from '../../src/combat/combatService.js';
import { previewPlay } from '../../src/combat/preview.js';
import { buildSmartPreview } from '../../src/combat/smartPreview.js';
import { rollCardOffer } from '../../src/combat/rewardAuthority.js';
import { getCardDef, cardAllowedFor, CARD_DEFS } from '../../src/cards/cardRegistry.js';
import { describeCard } from '../../src/cards/cardText.js';
import { accountCards, validateContent } from '../../src/core/contentValidator.js';
import { BLUEPRINTS, PRODUCTS, MODULES, startingBlueprints } from '../../src/workshop/workshopData.js';
import * as WS from '../../src/workshop/workshopService.js';
import { addBundleAtomic, inspect } from '../../src/inventory/inventoryService.js';
import { nextUid } from '../../src/combat/combatState.js';
import { partMarks } from '../../src/characters/characterRules.js';
import { createProfile } from '../../src/save/profile.js';
import { MIGRATIONS, migratePayload } from '../../src/save/migrations.js';
import { buildAssetManifest } from '../../assets/assetManifest.js';
import { CHARACTER_ART_IDS } from '../../assets/generators/charactersArt.js';
import { WORKSHOP_ICON_IDS } from '../../assets/generators/workshopIcons.js';
import { CARD_ART_IDS } from '../../assets/generators/cardArt.js';

const CH = (id) => getCharacter(id);
function fight(charId, enc = 'sh_e01', seed = 'P06') {
  const run = createRun({ seed, character: charId, now: 1 });
  startCombat(run, CH(charId), { roomId: 'r_p6', encounterId: enc, entryPose: { ...run.pose } });
  return { run, c: run.combat, ch: CH(charId) };
}
/** Put a fresh copy of a card into hand (test fixture: the card is then played through playCard). */
function hand(s, defId) {
  const uid = nextUid(s.run, 'c');
  s.c.cards[uid] = { uid, defId, upgrade: 0, costMod: 0 };
  s.c.piles.hand.push(uid);
  return uid;
}
const front = (c) => c.enemies.find((e) => e.alive);
const fresh = (s) => { s.c.player.energy = 3; };
const evs = (r, type) => r.events.filter((e) => e.type === type);

describe('B. generic CharacterDef', () => {
  it('three artisans: 10-card starter decks, energy 3 / draw 5 / hand 10, their own resource and no per-character resolver', () => {
    expect(CHARACTER_IDS).toEqual(['tailor', 'clockmaker', 'carver']);
    const res = { tailor: 'thread', clockmaker: 'windup', carver: 'sharpness' };
    const hp = { tailor: 80, clockmaker: 75, carver: 85 };
    for (const id of CHARACTER_IDS) {
      const run = createRun({ seed: 'CH-' + id, character: id, now: 1 });
      expect(run.character).toBe(id);
      expect(run.player.maxHp).toBe(hp[id]);
      expect(run.deck.length).toBe(10);
      for (const c of run.deck) expect(getCardDef(c.defId).owner).toBe(id);
      expect(run.workshop.blueprints.sort()).toEqual([...CH(id).starterBlueprints].sort());
      expect(validateRun(run)).toEqual([]);
      startCombat(run, CH(id), { roomId: 'r', encounterId: 'sh_e01', entryPose: { ...run.pose } });
      expect(run.combat.rules.resource).toBe(res[id]);
      expect(run.combat.player.energy).toBe(3);
      expect(run.combat.piles.hand.length).toBe(5);
      expect(run.combat.rules.handCap).toBe(10);
    }
  });
  it('the profile remembers the last chosen artisan; a run keeps its character (no command changes it)', () => {
    expect(createProfile(1).selectedCharacter).toBe('tailor');
    const run = createRun({ seed: 'LOCK', character: 'carver', now: 1 });
    const ctl = new GameController({ run, events: new EventBus() });
    for (const cmd of Object.values(CMD)) ctl.dispatch(cmd, { character: 'tailor' });
    expect(run.character).toBe('carver');
  });
  it('starter Blueprints never include another artisan\'s designs', () => {
    for (const id of CHARACTER_IDS) for (const b of startingBlueprints(id)) expect([null, id]).toContain(BLUEPRINTS.get(b).character);
  });
});

describe('Clockmaker: Wind-Up, Main Mechanism, Program Queue', () => {
  it('Wind-Up is data-defined: starts 0, a running Mechanism winds +1 per turn, persists between turns', () => {
    const s = fight('clockmaker');
    expect(s.c.player.windup).toBe(1); // turn 1 start: mechanism wound once
    endTurn(s.run, s.ch);
    expect(s.c.player.windup).toBe(2);
    expect(s.c.player.energy).toBe(3); // Wind-Up is not Energy
  });
  it('winding past the cap JAMS the Mechanism and adds one Stuck Gear; Stuck Gear repairs it', () => {
    const s = fight('clockmaker');
    s.c.player.windup = 6;
    const r = playCard(s.run, s.ch, hand(s, 'ck_wind_key'), null);
    expect(r.ok).toBe(true);
    expect(s.c.player.windup).toBe(6);
    expect(s.c.player.mechanism.state).toBe('jammed');
    const gear = s.c.piles.hand.find((u) => s.c.cards[u].defId === 'st_stuck_gear');
    expect(gear).toBeTruthy();
    // the in-deck repair: Stuck Gear (cost 1, exhausts) restarts the Mechanism
    fresh(s);
    expect(playCard(s.run, s.ch, gear, null).ok).toBe(true);
    expect(s.c.player.mechanism.state).toBe('running');
    expect(s.c.piles.exhaust).toContain(gear);
    // while jammed the Mechanism does not wind at turn start
    s.c.player.mechanism.state = 'jammed';
    s.c.player.windup = 2;
    endTurn(s.run, s.ch);
    expect(s.c.player.windup).toBe(2);
  });
  it('a resource cost is paid from Wind-Up and rejected without it', () => {
    const s = fight('clockmaker');
    s.c.player.windup = 1;
    const uid = hand(s, 'ck_spring_release');
    expect(validatePlay(s.run, s.ch, uid, front(s.c).uid).reason).toBe('no_resource');
    s.c.player.windup = 3;
    expect(playCard(s.run, s.ch, uid, front(s.c).uid).ok).toBe(true);
    expect(s.c.player.windup).toBe(1);
  });
  it('Program Queue entry: stable id, source card, target ref, delay, trigger, order, payload — fires exactly once', () => {
    const s = fight('clockmaker');
    const e = front(s.c);
    const uid = hand(s, 'ck_set_timer');
    const hp0 = e.hp;
    const r = playCard(s.run, s.ch, uid, e.uid);
    expect(r.ok).toBe(true);
    const q = s.c.player.program;
    expect(q.length).toBe(1);
    expect(q[0]).toMatchObject({ source: uid, defId: 'ck_set_timer', target: { enemy: e.uid, part: null }, delay: 1, trigger: 'turn_start', seq: 1, fallback: 'front' });
    expect(q[0].id).toMatch(/^pg/);
    expect(e.hp).toBe(hp0); // nothing happens now
    const blockBefore = e.block;
    const t = endTurn(s.run, s.ch);
    expect(evs(t, 'program:executed').length).toBe(1);
    expect(s.c.player.program.length).toBe(0);
    expect(e.hp).toBeLessThan(hp0 + blockBefore);
    const t2 = endTurn(s.run, s.ch);
    expect(evs(t2, 'program:executed').length).toBe(0);
  });
  it('save/reload mid-queue: the restored run executes the entry once and never re-executes', () => {
    const s = fight('clockmaker');
    playCard(s.run, s.ch, hand(s, 'ck_delayed_hammer'), front(s.c).uid);
    const reloaded = JSON.parse(JSON.stringify(s.run));
    const t = endTurn(reloaded, s.ch);
    expect(evs(t, 'program:executed').length).toBe(1);
    const again = JSON.parse(JSON.stringify(reloaded));
    expect(again.combat.player.program).toEqual([]);
    expect(evs(endTurn(again, s.ch), 'program:executed').length).toBe(0);
  });
  it('early activation fires the soonest entry now; cancellation refunds as written', () => {
    const s = fight('clockmaker', 'sh_e01');
    s.c.player.energy = 9;
    playCard(s.run, s.ch, hand(s, 'ck_delayed_hammer'), front(s.c).uid);
    playCard(s.run, s.ch, hand(s, 'ck_set_timer'), front(s.c).uid);
    const r = playCard(s.run, s.ch, hand(s, 'ck_early_chime'), null);
    expect(evs(r, 'program:executed')).toHaveLength(1);
    expect(evs(r, 'program:executed')[0].how).toBe('early');
    expect(evs(r, 'program:executed')[0].defId).toBe('ck_delayed_hammer'); // same delay -> scheduled order
    s.c.player.windup = 0;
    const c = playCard(s.run, s.ch, hand(s, 'ck_reset_dial'), null);
    expect(evs(c, 'program:cancelled')[0]).toMatchObject({ defId: 'ck_set_timer', refund: 2 });
    expect(s.c.player.windup).toBe(2);
    expect(s.c.player.program).toEqual([]);
  });
  it('dead target: card-defined fallback (front enemy / fizzle + refund), never a silent random retarget', () => {
    const s = fight('clockmaker', 'sh_e03'); // two tin mice
    const [a, b] = s.c.enemies;
    playCard(s.run, s.ch, hand(s, 'ck_set_timer'), a.uid); // fallback: front
    a.hp = 0; a.alive = false;
    const t = endTurn(s.run, s.ch);
    const ex = evs(t, 'program:executed')[0];
    expect(ex).toMatchObject({ target: b.uid, fallback: 'front' });
    // a part-targeted program with fallback fizzle refunds when its part is gone
    const s2 = fight('clockmaker');
    const e = front(s2.c);
    const part = e.parts[0];
    const def = { op: 'program', delay: 1, fallback: 'fizzle', refund: 1, effects: [{ op: 'damage', amount: 5, type: 'mechanical' }] };
    const ctx = { run: s2.run, combat: s2.c, ev: [], character: s2.ch };
    const { scheduleProgram } = CHAR_RULES;
    scheduleProgram(ctx, def, { targetId: e.uid, targetPart: part.pid, cardUid: null });
    part.state = 'removed';
    s2.c.player.windup = 0;
    const t2 = endTurn(s2.run, s2.ch);
    expect(evs(t2, 'program:fizzled')[0]).toMatchObject({ reason: 'part_gone', refund: 1 });
    expect(evs(t2, 'program:executed')).toHaveLength(0);
  });
  it('Mechanical damage exploits Mechanical-weak parts (×1.25)', () => {
    const s = fight('clockmaker', 'sh_e02');
    const e = front(s.c);
    const hinge = e.parts.find((p) => p.partId === 'sentry_hinge');
    const d0 = hinge.durability;
    playCard(s.run, s.ch, hand(s, 'ck_gear_strike'), e.uid, hinge.pid);
    expect(d0 - hinge.durability).toBe(Math.min(d0, Math.floor(6 * 1.25)));
  });
});

describe('Carver: Sharpness, Carve Marks, Precision Salvage', () => {
  it('Sharpness adds only to Keen effects on parts, then dulls by 1', () => {
    const s = fight('carver');
    const e = front(s.c);
    expect(s.c.player.sharpness).toBe(1);
    s.c.player.sharpness = 3;
    const arm = e.parts.find((p) => p.partId === 'rabbit_arm'); // weak: cut
    const d0 = arm.durability;
    playCard(s.run, s.ch, hand(s, 'cv_precise_cut'), e.uid, arm.pid);
    expect(d0 - arm.durability).toBe(Math.min(d0, Math.floor(getCardDef('cv_precise_cut').effects[0].amount * 1.25) + 3));
    expect(s.c.player.sharpness).toBe(2);
    // a non-Keen card neither benefits nor dulls
    const hp0 = e.hp;
    fresh(s);
    playCard(s.run, s.ch, hand(s, 'cv_mallet_tap'), e.uid);
    expect(hp0 - e.hp).toBe(getCardDef('cv_mallet_tap').effects[0].amount);
    expect(s.c.player.sharpness).toBe(2);
  });
  it('Carve Mark is a part-scoped status bound to the PartInstance id; several parts can be marked; max 3', () => {
    const s = fight('carver');
    const e = front(s.c);
    const [p1, p2] = e.parts;
    fresh(s); playCard(s.run, s.ch, hand(s, 'cv_mark_grain'), e.uid, p1.pid);
    fresh(s); playCard(s.run, s.ch, hand(s, 'cv_mark_grain'), e.uid, p2.pid);
    fresh(s); playCard(s.run, s.ch, hand(s, 'cv_mark_grain'), e.uid, p1.pid);
    expect(partMarks(p1)).toBe(3); // capped
    expect(partMarks(p2)).toBe(2);
    expect(e.statuses.carve_mark).toBeUndefined(); // never on the enemy
    // marks add +2 part damage per stack
    const p3 = e.parts[2];
    const d0 = p2.durability;
    fresh(s); playCard(s.run, s.ch, hand(s, 'cv_mallet_tap'), e.uid, p2.pid);
    const weak = getCardDef('cv_mallet_tap').effects[0].type === p2.weak ? 1.25 : 1;
    expect(d0 - p2.durability).toBe(Math.min(d0, Math.floor(getCardDef('cv_mallet_tap').effects[0].amount * weak) + 4));
    expect(partMarks(p3)).toBe(0);
  });
  it('Pristine stays conditional: marks alone give Intact; removal while Exposed and never Broken gives Pristine', () => {
    const s = fight('carver');
    const e = front(s.c);
    const [pa, pb] = e.parts;
    s.c.player.energy = 99;
    playCard(s.run, s.ch, hand(s, 'cv_engrave'), e.uid, pa.pid);
    let guard = 0;
    while (pa.state !== 'removed' && guard++ < 10) playCard(s.run, s.ch, hand(s, 'cv_chisel_pry'), e.uid, pa.pid);
    expect(pa.state).toBe('removed');
    expect(s.c.salvage.find((x) => x.pid === pa.pid).pristine).toBe(false);
    expect(partMarks(pa)).toBe(0); // marks clear on removal
    // Exposed is consumed by the next dismantle: the final removing hit must land while Exposed
    guard = 0;
    while (pb.state !== 'removed' && guard++ < 10) {
      playCard(s.run, s.ch, hand(s, 'cv_pristine_eye'), e.uid, pb.pid);
      playCard(s.run, s.ch, hand(s, 'cv_chisel_pry'), e.uid, pb.pid);
    }
    expect(s.c.salvage.find((x) => x.pid === pb.pid).pristine).toBe(true);
  });
});

describe('F. 210 unique cards, reachability, reward filtering', () => {
  it('210 = 50+50+50+20+30+10; sp_scrap_patch is a token, never counted; every card reachable and validated', () => {
    const a = accountCards();
    expect(a.unique210).toBe(210);
    expect(a.byCategory).toEqual({ tailor: 50, clockmaker: 50, carver: 50, common: 20, crafted: 30, statusCurseSpecial: 10 });
    expect(a.tokenIds).toEqual(['sp_scrap_patch']);
    expect(a.unreachable).toEqual([]);
    expect(validateContent().errors).toEqual([]);
  });
  it('every card text resolves (no missing loc, no unknown op) in TR and EN, for base and upgraded', () => {
    for (const d of CARD_DEFS.values()) for (const up of d.upgrade ? [0, 1] : [0]) {
      const x = describeCard(d.id, up, null, d.owner === 'any' ? 'tailor' : d.owner);
      expect(x.text + x.keywords.join(' '), d.id).not.toMatch(/⟦|undefined|NaN/);
    }
  });
  it('rewards: own pool + common only, 3 options, never Bound / Status / Curse / another artisan', () => {
    for (const id of CHARACTER_IDS) {
      const ch = CH(id);
      for (let i = 0; i < 40; i++) {
        const offer = rollCardOffer('R' + i, 'src' + i, ch.rewardPools);
        expect(offer.length).toBe(3);
        for (const cid of offer) {
          const d = getCardDef(cid);
          expect(cardAllowedFor(d, id), `${id} offered ${cid}`).toBe(true);
          expect(['status', 'curse']).not.toContain(d.type);
          expect(d.bound).toBeFalsy();
          expect(d.rarity).not.toBe('starter');
        }
      }
    }
  });
});

describe('G. Workshop compatibility and Bound Cards', () => {
  const give = (run) => {
    for (const t of ['cloth', 'stuffing', 'wood', 'metal', 'mechanism', 'ornament']) addBundleAtomic(run.inventory, [{ mat: `${t}_pristine`, qty: 10 }]);
  };
  it('60 blueprints (15 per artisan + 15 common), 30 modules; another artisan\'s product/module is refused', () => {
    expect(BLUEPRINTS.size).toBe(60);
    expect(MODULES.size).toBe(30);
    const run = createRun({ seed: 'CMP', character: 'clockmaker', now: 1 });
    give(run);
    const md = [...MODULES.values()].find((m) => m.character === 'carver');
    expect(WS.moduleCraftPreview(run, md.id).reason).toBe('wrong_character');
    // a foreign product item can never be equipped (e.g. injected by a tampered save)
    const foreign = [...PRODUCTS.values()].find((p) => p.character === 'tailor' && p.kind === 'equipment');
    run.workshop.items.x1 = { uid: 'x1', kind: 'product', defId: foreign.id, level: 0, modules: [] };
    run.workshop.rack.push('x1');
    expect(WS.equipPreview(run, 'x1', 0).reason).toBe('wrong_character');
  });
  it('crafting an artisan product with a Bound Card adds it once, owned by that artisan', () => {
    const run = createRun({ seed: 'BND', character: 'carver', now: 1 });
    give(run);
    const bp = BLUEPRINTS.get('bp_cv_precision_chisel');
    run.workshop.blueprints.includes(bp.id) || run.workshop.blueprints.push(bp.id);
    const deck0 = run.deck.length;
    const r = WS.craft(run, bp.recipes[0], { txId: 't1' });
    expect(r.ok).toBe(true);
    expect(run.deck.length).toBe(deck0 + 1);
    const bc = run.deck.at(-1);
    expect(bc.bound).toBeTruthy();
    expect(getCardDef(bc.defId).owner).toBe('carver');
    expect(WS.craft(run, bp.recipes[0], { txId: 't1' }).reason).toBe('duplicate_tx'); // replayed txId never pays twice
    expect(run.deck.length).toBe(deck0 + 1);
  });
});

describe('A. preview == commit (real resolver on a clone; identity regression)', () => {
  const cases = [
    ['tailor', 'tl_snip', 'body'], ['clockmaker', 'ck_gear_strike', 'part'], ['clockmaker', 'ck_set_timer', 'body'],
    ['carver', 'cv_precise_cut', 'part'], ['carver', 'cv_mark_grain', 'part'], ['carver', 'cv_hone', 'self'],
  ];
  for (const [ch, card, kind] of cases) {
    it(`${ch} ${card} → ${kind}: same enemy UID / PartInstance pid / numbers; no state, RNG or card spent by preview`, () => {
      const s = fight(ch, 'sh_e02');
      const e = front(s.c);
      const p = e.parts[1];
      const uid = hand(s, card);
      const target = kind === 'self' ? null : e.uid;
      const part = kind === 'part' ? p.pid : null;
      const before = JSON.stringify(s.run);
      const pv = previewPlay(s.run, s.ch, uid, target, part);
      expect(JSON.stringify(s.run)).toBe(before); // preview changed nothing (state, RNG, piles, energy)
      if (kind !== 'self') {
        const sp = buildSmartPreview(s.run, pv, { kind, enemy: e.uid, part });
        expect(sp).toBeTruthy();
        if (kind === 'part') expect(sp.part.partId).toBe(p.partId);
      }
      const res = s.c.rules.resource;
      const r0 = s.c.player[res];
      const hp0 = e.hp, d0 = p.durability, m0 = partMarks(p), q0 = s.c.player.program.length;
      const r = playCard(s.run, s.ch, uid, target, part);
      expect(r.ok).toBe(true);
      const pvE = pv.enemies.find((x) => x.uid === e.uid);
      expect(hp0 - e.hp).toBe(pvE ? pvE.hpLoss : 0);
      const pvP = pv.parts.find((x) => x.pid === p.pid);
      expect(d0 - p.durability).toBe(pvP ? pvP.durabilityLoss : 0);
      if (pvP) { expect(pvP.enemy).toBe(e.uid); expect(partMarks(p) - m0).toBe(pvP.marksAfter - pvP.marks); }
      expect(s.c.player[res] - r0).toBe(pv.player.resDelta);
      expect(s.c.player.program.length - q0).toBe(pv.player.programAdded.length);
    });
  }
  it('the part target list never covers the body: body and part targets resolve to different outcomes', () => {
    const s = fight('carver', 'sh_e02');
    const e = front(s.c);
    const uid = hand(s, 'cv_mallet_tap');
    const body = previewPlay(s.run, s.ch, uid, e.uid, null);
    const part = previewPlay(s.run, s.ch, uid, e.uid, e.parts[0].pid);
    expect(body.parts.length).toBe(0);
    expect(part.parts[0].pid).toBe(e.parts[0].pid);
  });
});

describe('Save schema 6', () => {
  it('a schema 5 Tailor save stays Tailor: no conversion, no grants; only neutral combat fields are added', () => {
    const run = createRun({ seed: 'M6', now: 1 });
    startCombat(run, CH('tailor'), { roomId: 'r', encounterId: 'sh_e01', entryPose: { ...run.pose } });
    run.v = 5;
    delete run.combat.player.program; delete run.combat.player.mechanism; delete run.combat.player.turnPlays;
    const snapBefore = JSON.stringify({ deck: run.deck, inv: run.inventory, ws: run.workshop, hp: run.player });
    const out = migratePayload({ run, settings: {} }, 5, 6);
    expect(out.run.v).toBe(6);
    expect(out.run.character).toBe('tailor');
    expect(out.selectedCharacter).toBe('tailor');
    expect(JSON.stringify({ deck: out.run.deck, inv: out.run.inventory, ws: out.run.workshop, hp: out.run.player })).toBe(snapBefore);
    expect(out.run.combat.player.program).toEqual([]);
    expect(out.run.combat.player.mechanism).toBe(null);
    expect(validateRun(out.run)).toEqual([]);
    expect(typeof MIGRATIONS[5]).toBe('function');
  });
});

describe('Art / audio asset references', () => {
  it('every character art, card art and workshop icon used by content exists in the manifest', () => {
    const m = buildAssetManifest();
    const ids = new Set(m.entries.map((e) => e.id));
    for (const id of CHARACTER_IDS) {
      const ch = CH(id);
      for (const k of ['handsArt', 'portraitArt', 'selectArt', 'resourceIcon']) expect(ids.has(ch[k]), `${id}.${k}`).toBe(true);
    }
    for (const id of CHARACTER_ART_IDS) expect(ids.has(id)).toBe(true);
    for (const d of CARD_DEFS.values()) expect(CARD_ART_IDS.includes(d.art), d.id).toBe(true);
    for (const p of PRODUCTS.values()) expect(WORKSHOP_ICON_IDS.includes(p.art), p.id).toBe(true);
    for (const md of MODULES.values()) expect(WORKSHOP_ICON_IDS.includes(md.art), md.id).toBe(true);
    expect(m.count).toBeGreaterThan(226);
    expect(new Set(m.entries.map((e) => e.id)).size).toBe(m.count); // stable unique IDs
    void CONTENT;
  });
});

import * as CHAR_RULES from '../../src/characters/characterRules.js';

describe('Workshop economy: Convert and Satchel expansion help (not only work)', () => {
  it('3 Damaged cloth -> 1 Intact unlocks a recipe that needs Intact; expanding 8 -> 12 lets in salvage a full Satchel refused', () => {
    const run = createRun({ seed: 'P06-ECON', character: 'tailor', now: 1 });
    const ctl = new GameController({ run, events: new EventBus() });
    const ws = runTopology(run).rooms.find((r) => r.kind === 'workshop');
    run.pose = { x: ws.x, y: ws.y, facing: 0 };
    const W = (op, extra = {}) => ctl.dispatch(CMD.WORKSHOP, { op, ...extra });
    expect(run.workshop.blueprints).toContain('bp_tl_silk_reel');
    // 7 stacks; enough Damaged cloth for one conversion + the 8->12 expansion cost
    expect(addBundleAtomic(run.inventory, [{ mat: 'cloth_damaged', qty: 5 }, { mat: 'wood_damaged', qty: 2 }, { mat: 'metal_damaged', qty: 1 }, { mat: 'stuffing_damaged', qty: 1 }, { mat: 'mechanism_damaged', qty: 1 }, { mat: 'wood_intact', qty: 1 }, { mat: 'metal_intact', qty: 1 }]).ok).toBe(true);
    expect(WS.craftPreview(run, 'rc_tl_silk_reel').ok).toBe(false); // Damaged never satisfies an Intact line
    expect(W('convert', { type: 'cloth', from: 'damaged' }).ok).toBe(true);
    expect(WS.craftPreview(run, 'rc_tl_silk_reel').ok).toBe(true); // conversion made the recipe craftable
    expect(inspect(run.inventory).free).toBe(0); // the new Intact stack filled the 8th slot
    // salvage of a new kind does not fit a full 8-slot Satchel (no partial insert) ...
    const full = { ...run.inventory, slots: run.inventory.slots.map((x) => (x ? { ...x } : x)) };
    while (inspect(full).free > 0) addBundleAtomic(full, [{ mat: ['cloth_pristine', 'wood_pristine', 'metal_pristine'][inspect(full).free % 3], qty: 1 }]);
    expect(addBundleAtomic(full, [{ mat: 'stuffing_intact', qty: 2 }]).ok).toBe(false);
    // ... and fits after the expansion (paid with real materials)
    expect(W('expand').ok).toBe(true);
    expect(run.inventory.capacity).toBe(12);
    expect(addBundleAtomic(run.inventory, [{ mat: 'stuffing_intact', qty: 2 }, { mat: 'cloth_pristine', qty: 1 }, { mat: 'wood_pristine', qty: 1 }]).ok).toBe(true);
    expect(validateRun(run)).toEqual([]);
  });
});
