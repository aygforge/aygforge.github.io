import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { createRun } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { startCombat, validatePlay, intentPreview, validateCombat } from '../../src/combat/combatService.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { attackDamage } from '../../src/combat/statusRules.js';
import { hashObject } from '../../src/core/hash.js';
import { describeCard } from '../../src/cards/cardText.js';
import { CARD_DEFS } from '../../src/cards/cardRegistry.js';
import { ENCOUNTERS } from '../../src/enemies/enemyRegistry.js';
import { setLanguage } from '../../src/localization/i18n.js';

const tailor = getCharacter('tailor');

function setup(encounterId = 'sh_e01', seed = 'CMB-1') {
  const run = createRun({ seed, now: 1 });
  const events = new EventBus();
  const batches = [];
  events.on('combat:batch', (b) => batches.push(b));
  const rejected = [];
  events.on('command:rejected', (r) => rejected.push(r));
  const ctl = new GameController({ run, events });
  const evs = startCombat(run, tailor, { roomId: 'r_test', encounterId, entryPose: { ...run.pose } });
  return { run, ctl, c: run.combat, events, batches, rejected, startEvents: evs };
}
const hand = (run) => run.combat.piles.hand.map((u) => run.combat.cards[u].defId);
const uidOf = (run, defId) => run.combat.piles.hand.find((u) => run.combat.cards[u].defId === defId);
const firstEnemy = (run) => run.combat.enemies.find((e) => e.alive).uid;
const snapshot = (run) => JSON.stringify(run);

describe('combat engine — Tailor vs Storage Halls', () => {
  it('starter deck: 10 instances with unique uids, deterministic shuffle per seed+room', () => {
    const a = setup('sh_e01', 'SHUF');
    const b = setup('sh_e01', 'SHUF');
    const c = setup('sh_e01', 'SHUF-2');
    expect(a.run.deck.length).toBe(10);
    expect(new Set(a.run.deck.map((d) => d.uid)).size).toBe(10);
    expect(a.run.deck.filter((d) => d.defId === 'tl_snip').length).toBe(4);
    expect(a.run.deck.filter((d) => d.defId === 'tl_patch').length).toBe(4);
    const order = (s) => [...s.c.piles.hand, ...s.c.piles.draw];
    expect(order(a)).toEqual(order(b));
    expect(order(a)).not.toEqual(order(c));
  });

  it('turn 1: 3 energy, 5 cards drawn, Thread starts at 1, enemy intents planned', () => {
    const { c } = setup();
    expect(c.turn).toBe(1);
    expect(c.player.energy).toBe(3);
    expect(c.piles.hand.length).toBe(5);
    expect(c.piles.draw.length).toBe(5);
    expect(c.player.thread).toBe(1);
    expect(c.enemies.every((e) => e.intent)).toBe(true);
  });

  it('hand cap 10: extra draws stay in the draw pile', () => {
    const { run, c } = setup();
    // grow the hand artificially through the real draw path: play Threading-like draws repeatedly
    for (let i = 0; i < 9; i++) {
      const uid = `cx${i}`;
      c.cards[uid] = { uid, defId: 'tl_threading', upgrade: 0, costMod: 0 };
      c.piles.draw.unshift(uid);
    }
    const ctl = new GameController({ run, events: new EventBus() });
    // draw 5 more via 5 Threading plays would need them in hand; directly test drawCards through end of turn instead
    c.piles.hand.push(...c.piles.draw.splice(0, 5)); // hand 10
    expect(c.piles.hand.length).toBe(10);
    const t = c.piles.hand.find((u) => c.cards[u].defId === 'tl_threading');
    const drawBefore = c.piles.draw.length;
    const r = ctl.dispatch(CMD.PLAY_CARD, { uid: t });
    expect(r.ok).toBe(true);
    expect(c.piles.hand.length).toBe(10); // played one (9) then drew one (10)
    expect(c.piles.draw.length).toBe(drawBefore - 1);
    expect(validateCombat(run)).toEqual([]);
  });

  it('illegal plays never mutate state (wrong turn, no energy, bad target, not in hand, unplayable)', () => {
    const { run, ctl, rejected } = setup('sh_m01');
    const snip = uidOf(run, 'tl_snip') || uidOf(run, 'tl_running_stitch');
    const before = snapshot(run);
    expect(ctl.dispatch(CMD.PLAY_CARD, { uid: snip }).reason).toBe('needs_target');
    expect(ctl.dispatch(CMD.PLAY_CARD, { uid: snip, target: 'e999' }).reason).toBe('invalid_target');
    expect(ctl.dispatch(CMD.PLAY_CARD, { uid: 'c999', target: firstEnemy(run) }).reason).toBe('not_in_hand');
    const draw0 = run.combat.piles.draw[0];
    expect(ctl.dispatch(CMD.PLAY_CARD, { uid: draw0 }).reason).toBe('not_in_hand');
    run.combat.player.energy = 0;
    const snap0 = snapshot(run);
    expect(ctl.dispatch(CMD.PLAY_CARD, { uid: snip, target: firstEnemy(run) }).reason).toBe('no_energy');
    expect(snapshot(run)).toBe(snap0);
    run.combat.player.energy = 3;
    expect(snapshot(run)).toBe(before);
    expect(rejected.length).toBe(5);
    // unplayable status card
    const c = run.combat;
    c.cards.cz = { uid: 'cz', defId: 'st_tangle', upgrade: 0, costMod: 0 };
    c.piles.hand.push('cz');
    const s2 = snapshot(run);
    expect(ctl.dispatch(CMD.PLAY_CARD, { uid: 'cz' }).reason).toBe('unplayable');
    expect(snapshot(run)).toBe(s2);
    // dead target
    const e = c.enemies[0]; e.alive = false; e.hp = 0; e.intent = null;
    expect(validatePlay(run, tailor, snip, e.uid).reason).toBe('invalid_target');
  });

  it('energy is consumed exactly; damage and block resolve through Block', () => {
    const { run, ctl } = setup('sh_e01');
    const c = run.combat;
    const e = c.enemies[0];
    e.block = 4;
    const snip = uidOf(run, 'tl_snip') ?? (c.piles.hand.push('cs'), (c.cards.cs = { uid: 'cs', defId: 'tl_snip', upgrade: 0, costMod: 0 }), 'cs');
    ctl.dispatch(CMD.PLAY_CARD, { uid: snip, target: e.uid });
    expect(c.player.energy).toBe(2);
    expect(e.block).toBe(0);
    expect(e.hp).toBe(32 - 2);
    expect(c.piles.discard).toContain(snip);
  });

  it('damage pipeline: Taut adds per hit, Slack x0.75 floor, Frayed x1.5 floor', () => {
    expect(attackDamage(6, {}, {})).toBe(6);
    expect(attackDamage(6, { taut: 2 }, {})).toBe(8);
    expect(attackDamage(6, { slack: 1 }, {})).toBe(4);
    expect(attackDamage(6, {}, { frayed: 1 })).toBe(9);
    expect(attackDamage(7, { taut: 1, slack: 1 }, { frayed: 1 })).toBe(9); // (7+1)*.75=6 -> *1.5=9
  });

  it('Thread: gained, capped at 5, spent by thread costs, validated before mutation', () => {
    const { run, ctl } = setup();
    const c = run.combat;
    const add = (defId) => { const uid = 'k' + Object.keys(c.cards).length; c.cards[uid] = { uid, defId, upgrade: 0, costMod: 0 }; c.piles.hand.push(uid); return uid; };
    c.player.thread = 0;
    const lock = add('tl_lockstitch');
    expect(ctl.dispatch(CMD.PLAY_CARD, { uid: lock }).reason).toBe('no_thread');
    ctl.dispatch(CMD.PLAY_CARD, { uid: add('tl_basting') });
    expect(c.player.thread).toBe(2);
    expect(ctl.dispatch(CMD.PLAY_CARD, { uid: lock }).ok).toBe(true);
    expect(c.player.thread).toBe(0);
    expect(c.player.block).toBe(4 + 13);
    c.player.thread = 4; c.player.energy = 3;
    ctl.dispatch(CMD.PLAY_CARD, { uid: add('tl_basting') });
    expect(c.player.thread).toBe(5);
    const un = add('tl_unravel');
    const e = c.enemies[0]; const hp0 = e.hp;
    ctl.dispatch(CMD.PLAY_CARD, { uid: un, target: e.uid });
    expect(hp0 - e.hp).toBe(20);
    expect(c.player.thread).toBe(0);
  });

  it('helper: Stitch Doll summon, shares damage, attacks at end of turn, repair & command', () => {
    const { run, ctl, batches } = setup('sh_e02');
    const c = run.combat;
    const add = (defId) => { const uid = 'k' + Object.keys(c.cards).length; c.cards[uid] = { uid, defId, upgrade: 0, costMod: 0 }; c.piles.hand.push(uid); return uid; };
    const cmd = add('tl_doll_command');
    expect(ctl.dispatch(CMD.PLAY_CARD, { uid: cmd }).reason).toBe('needs_helper');
    ctl.dispatch(CMD.PLAY_CARD, { uid: add('tl_stitch_doll') });
    expect(c.helpers.length).toBe(1);
    expect(c.player.thread).toBe(0);
    const doll = c.helpers[0];
    expect(doll.hp).toBe(8);
    const e = c.enemies[0];
    const hpBefore = e.hp;
    c.player.thread = 1;
    ctl.dispatch(CMD.PLAY_CARD, { uid: cmd });
    const thorns = e.statuses.splinters || 0;
    expect(hpBefore - e.hp).toBe(6 - 0); // two doll actions of 3 Cut (splinters hits doll? no: thorns hit the attacker doll)
    expect(doll.hp).toBe(8 - 2 * thorns);
    // damage sharing: force an enemy attack
    e.intent = { moveId: 'spear_thrust' };
    c.player.block = 0;
    const playerHp = run.player.hp;
    const dollHp = doll.hp;
    ctl.dispatch(CMD.END_TURN);
    const dmg = batches.at(-1).events.find((x) => x.type === 'damage' && x.target === 'player');
    expect(dmg.shared).toBe(Math.min(dollHp, Math.floor(10 * 0.5)));
    expect(playerHp - run.player.hp).toBe(10 - dmg.shared);
    expect(batches.at(-1).events.some((x) => x.type === 'helper:acts' && x.reason === 'turn_end')).toBe(true);
  });

  it('status lifecycle: Frayed/Slack count down at owner turn end; Taut/Splinters persist', () => {
    const { run, ctl } = setup('sh_e02');
    const c = run.combat;
    c.player.statuses.slack = 2;
    c.player.statuses.taut = 1;
    const e = c.enemies[0];
    e.statuses.frayed = 1;
    ctl.dispatch(CMD.END_TURN);
    expect(c.player.statuses.slack).toBe(1);
    expect(c.player.statuses.taut).toBe(1);
    expect(e.statuses.frayed).toBeUndefined();
    expect(e.statuses.splinters).toBe(1);
  });

  it('intent preview equals the damage the enemy actually deals', () => {
    for (let s = 0; s < 40; s++) {
      const { run, ctl, batches } = setup(['sh_e01', 'sh_e02', 'sh_e03', 'sh_m01', 'sh_l02'][s % 5], 'INT-' + s);
      const c = run.combat;
      c.helpers = [];
      const previews = Object.fromEntries(c.enemies.map((e) => [e.uid, intentPreview(run, e.uid)]));
      ctl.dispatch(CMD.END_TURN);
      if (c.status !== 'active') continue;
      const evs = batches.at(-1).events;
      for (const [uid, p] of Object.entries(previews)) {
        const dealt = evs.filter((x) => x.type === 'damage' && x.source === uid && x.target === 'player' && !x.thorns);
        if (p.damage) {
          expect(dealt.length).toBe(p.hits);
          for (const d of dealt) expect(d.amount).toBe(p.damage);
        } else expect(dealt.length).toBe(0);
      }
    }
  });

  it('single, dual and triple encounters build independent actors with unique uids and slots', () => {
    for (const [id, n] of [['sh_e01', 1], ['sh_m01', 2], ['sh_l02', 3]]) {
      const { c } = setup(id);
      expect(c.enemies.length).toBe(n);
      expect(new Set(c.enemies.map((e) => e.uid)).size).toBe(n);
      expect(c.enemies.map((e) => e.slot)).toEqual([...Array(n).keys()]);
    }
    expect([...ENCOUNTERS.values()].map((e) => e.enemies.length).sort()).toEqual([1, 1, 2, 2, 2, 3, 3]);
  });

  it('dead actors leave the queue and intents; first kill is not victory; last kill is victory exactly once', () => {
    const { run, ctl, batches } = setup('sh_l01');
    const c = run.combat;
    const [m1, , m2] = c.enemies;
    m1.hp = 1;
    const add = (defId) => { const uid = 'k' + Object.keys(c.cards).length; c.cards[uid] = { uid, defId, upgrade: 0, costMod: 0 }; c.piles.hand.push(uid); return uid; };
    ctl.dispatch(CMD.PLAY_CARD, { uid: add('tl_snip'), target: m1.uid });
    expect(m1.alive).toBe(false);
    expect(m1.intent).toBe(null);
    expect(c.status).toBe('active');
    ctl.dispatch(CMD.END_TURN);
    expect(batches.at(-1).events.some((x) => x.type === 'enemy:acts' && x.enemy === m1.uid)).toBe(false);
    for (const e of c.enemies) if (e.alive) e.hp = 1;
    c.player.energy = 3;
    ctl.dispatch(CMD.PLAY_CARD, { uid: add('tl_snip_snip') });
    expect(c.status).toBe('victory');
    const all = batches.flatMap((b) => b.events);
    expect(all.filter((x) => x.type === 'combat:victory').length).toBe(1);
    expect(all.filter((x) => x.type === 'reward:offered').length).toBe(1);
    expect(run.pending.options.length).toBe(3);
    expect(new Set(run.pending.options).size).toBe(3);
    // no further combat commands
    expect(ctl.dispatch(CMD.END_TURN).ok).toBe(false);
    expect(ctl.dispatch(CMD.MOVE_FORWARD || 'move_forward').reason).toBe('in_combat');
    void m2;
  });

  it('lethal player damage -> defeat in the same cycle, no reward, run defeated', () => {
    const { run, ctl, batches } = setup('sh_e02');
    run.player.hp = 3;
    const c = run.combat;
    c.helpers = [];
    c.enemies[0].intent = { moveId: 'spear_thrust' };
    ctl.dispatch(CMD.END_TURN);
    expect(c.status).toBe('defeat');
    expect(run.status).toBe('defeated');
    expect(run.player.hp).toBe(0);
    expect(run.pending).toBe(null);
    const evs = batches.at(-1).events;
    expect(evs.filter((x) => x.type === 'combat:defeat').length).toBe(1);
    expect(evs.some((x) => x.type === 'reward:offered')).toBe(false);
    expect(evs.some((x) => x.type === 'turn:player' && x.turn === 2)).toBe(false);
    expect(ctl.dispatch(CMD.SKIP_REWARD).ok).toBe(false);
  });

  it('reward: choose adds exactly one card; skip is valid; duplicates are impossible; room resolved', () => {
    for (const choice of [1, 'skip']) {
      const { run, ctl } = setup('sh_e01', 'RW-' + choice);
      const c = run.combat;
      c.enemies[0].hp = 1;
      const add = (defId) => { const uid = 'k' + Object.keys(c.cards).length; c.cards[uid] = { uid, defId, upgrade: 0, costMod: 0 }; c.piles.hand.push(uid); return uid; };
      ctl.dispatch(CMD.PLAY_CARD, { uid: add('tl_snip'), target: c.enemies[0].uid });
      const offer = [...run.pending.options];
      const deck0 = run.deck.length;
      const r = choice === 'skip' ? ctl.dispatch(CMD.SKIP_REWARD) : ctl.dispatch(CMD.CHOOSE_REWARD, { index: choice });
      expect(r.ok).toBe(true);
      expect(run.deck.length).toBe(deck0 + (choice === 'skip' ? 0 : 1));
      if (choice !== 'skip') expect(run.deck.at(-1).defId).toBe(offer[choice]);
      expect(run.combat).toBe(null);
      expect(run.resolvedRooms).toContain('r_test');
      expect(ctl.dispatch(CMD.CHOOSE_REWARD, { index: 0 }).ok).toBe(false);
      expect(run.deck.length).toBe(deck0 + (choice === 'skip' ? 0 : 1));
      expect(Object.keys(run.ledgers.rewards)).toEqual(['rw_r_test']);
    }
  });

  it('reward offer is canonical (same seed/room -> same options, no re-roll)', () => {
    const a = setup('sh_e01', 'OFFER'); const b = setup('sh_e01', 'OFFER');
    for (const s of [a, b]) { s.c.enemies[0].hp = 1; const uid = 'kk'; s.c.cards[uid] = { uid, defId: 'tl_snip', upgrade: 0, costMod: 0 }; s.c.piles.hand.push(uid); s.ctl.dispatch(CMD.PLAY_CARD, { uid, target: s.c.enemies[0].uid }); }
    expect(a.run.pending.options).toEqual(b.run.pending.options);
  });

  it('draw/discard/exhaust lifecycle: ethereal Tangle exhausts, powers leave the deck cycle, discard reshuffles', () => {
    const { run, ctl } = setup('sh_e03');
    const c = run.combat;
    c.cards.tg = { uid: 'tg', defId: 'st_tangle', upgrade: 0, costMod: 0, temporary: true };
    c.piles.hand.push('tg');
    c.cards.pw = { uid: 'pw', defId: 'tl_taut_line', upgrade: 0, costMod: 0 };
    c.piles.hand.push('pw');
    ctl.dispatch(CMD.PLAY_CARD, { uid: 'pw' });
    expect(c.piles.powers).toContain('pw');
    expect(c.player.statuses.taut).toBe(2);
    ctl.dispatch(CMD.END_TURN);
    expect(c.piles.exhaust).toContain('tg');
    // play through turns until a reshuffle happens
    let reshuffled = false;
    for (let i = 0; i < 4 && c.status === 'active'; i++) {
      run.player.hp = 72;
      const before = c.piles.draw.length;
      ctl.dispatch(CMD.END_TURN);
      if (c.piles.draw.length > before) reshuffled = true;
    }
    expect(reshuffled).toBe(true);
    expect(validateCombat(run)).toEqual([]);
  });

  it('curse lifecycle: Moth-Eaten in hand at end of turn costs 1 HP', () => {
    const { run, ctl } = setup('sh_e03');
    const c = run.combat;
    c.cards.mo = { uid: 'mo', defId: 'cu_moth_eaten', upgrade: 0, costMod: 0, temporary: true };
    c.piles.hand.push('mo');
    c.enemies.forEach((e) => { e.intent = { moveId: 'squeak' }; });
    const hp = run.player.hp;
    ctl.dispatch(CMD.END_TURN);
    expect(hp - run.player.hp).toBe(1);
    expect(c.piles.discard).toContain('mo');
  });

  it('deterministic replay: seed + command script -> identical state hash', () => {
    const play = () => {
      const { run, ctl } = setup('sh_m02', 'REPLAY-C');
      for (let t = 0; t < 6 && run.combat?.status === 'active'; t++) {
        for (let k = 0; k < 4; k++) {
          const c = run.combat;
          const uid = c.piles.hand.find((u) => validatePlay(run, tailor, u, CARD_DEFS.get(c.cards[u].defId).target === 'enemy' ? firstEnemy(run) : null).ok);
          if (!uid) break;
          ctl.dispatch(CMD.PLAY_CARD, { uid, target: CARD_DEFS.get(c.cards[uid].defId).target === 'enemy' ? firstEnemy(run) : null });
          if (c.status !== 'active') break;
        }
        if (run.combat?.status === 'active') ctl.dispatch(CMD.END_TURN);
      }
      return hashObject(run);
    };
    expect(play()).toBe(play());
  });

  it('card text is derived from effect values (TR/EN)', () => {
    setLanguage('en');
    expect(describeCard('tl_snip').text).toBe('Deal 6 Cut damage.');
    expect(describeCard('tl_snip', 1).text).toBe('Deal 9 Cut damage.');
    expect(describeCard('tl_whipstitch').text).toBe('Deal 4 Cut damage 2 times.');
    expect(describeCard('tl_snip', 0, { attackBonus: 2, attackMult: 1 }).text).toBe('Deal 8 Cut damage.');
    setLanguage('tr');
    expect(describeCard('tl_patch').text).toBe('5 Blok kazan.');
    expect(describeCard('tl_snip_snip').text).toContain('4');
    for (const id of CARD_DEFS.keys()) {
      for (const lang of ['en', 'tr']) {
        setLanguage(lang);
        const d = describeCard(id);
        expect(d.text + d.keywords.join('')).not.toMatch(/⟦/);
        expect(d.name).not.toMatch(/⟦/);
      }
    }
    setLanguage('en');
  });

  it('balance simulation (greedy bot, starter deck, full HP): reports win rates per encounter', () => {
    const results = {};
    for (const enc of ENCOUNTERS.values()) {
      let wins = 0, hpLeft = 0, turns = 0;
      const N = 60;
      for (let s = 0; s < N; s++) {
        const { run, ctl } = setup(enc.id, `BAL-${enc.id}-${s}`);
        let guard = 0;
        while (run.combat && run.combat.status === 'active' && guard++ < 60) {
          const c = run.combat;
          const incoming = c.enemies.filter((e) => e.alive).reduce((n, e) => { const p = intentPreview(run, e.uid); return n + (p ? p.damage * p.hits : 0); }, 0);
          let played = true;
          while (played && c.status === 'active') {
            played = false;
            const target = [...c.enemies].filter((e) => e.alive).sort((a, b) => a.hp - b.hp)[0]?.uid;
            const order = [...c.piles.hand].sort((a, b) => {
              const da = CARD_DEFS.get(c.cards[a].defId), db = CARD_DEFS.get(c.cards[b].defId);
              const needBlock = c.player.block < incoming;
              const score = (d) => (d.type === 'power' ? 3 : d.id === 'tl_stitch_doll' ? 2.5 : needBlock && d.effects.some((x) => x.op === 'block') ? 2 : d.type === 'attack' ? 1 : 0.5);
              return score(db) - score(da);
            });
            for (const uid of order) {
              const d = CARD_DEFS.get(c.cards[uid].defId);
              const tgt = d.target === 'enemy' ? target : null;
              if (validatePlay(run, tailor, uid, tgt).ok) { ctl.dispatch(CMD.PLAY_CARD, { uid, target: tgt }); played = true; break; }
            }
          }
          if (run.combat?.status === 'active') ctl.dispatch(CMD.END_TURN);
        }
        if (run.combat?.status === 'victory') { wins++; hpLeft += run.player.hp; turns += run.combat.turn; }
      }
      results[enc.id] = { tier: enc.tier, enemies: enc.enemies.join('+'), winRate: wins / N, avgHpLeft: wins ? +(hpLeft / wins).toFixed(1) : 0, avgTurns: wins ? +(turns / wins).toFixed(1) : 0 };
    }
    fs.mkdirSync('tests/output', { recursive: true });
    fs.writeFileSync('tests/output/balance.json', JSON.stringify(results, null, 1));
    for (const r of Object.values(results)) {
      if (r.tier === 'early') expect(r.winRate).toBeGreaterThanOrEqual(0.95);
      if (r.tier === 'mid') expect(r.winRate).toBeGreaterThanOrEqual(0.8);
      if (r.tier === 'late') expect(r.winRate).toBeGreaterThanOrEqual(0.5);
    }
  });
});
