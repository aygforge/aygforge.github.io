// CardGesture state machine + damage preview purity (Phase 03 B).
import { describe, it, expect } from 'vitest';
import { CardGesture, GS } from '../../src/ui/cardGesture.js';
import { createRun } from '../../src/core/runState.js';
import { startCombat } from '../../src/combat/combatService.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { previewPlay } from '../../src/combat/preview.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';

// A fake screen: enemy body x 300..500, part region x 340..380 (inside the body), play zone y < 200.
function makeGesture(over = {}) {
  const commits = [], taps = [], states = [];
  const hitTest = (x, y) => {
    if (x >= 340 && x <= 380 && y >= 60 && y <= 100) return { kind: 'part', enemy: 'e1', part: 'e1.arm' };
    if (x >= 300 && x <= 500 && y >= 40 && y <= 220) return { kind: 'body', enemy: 'e1' };
    if (y < 260) return { kind: 'zone' };
    return { kind: 'none' };
  };
  const rules = over.rules || { c_atk: ['body', 'part'], c_self: ['zone'], c_part: ['part'] };
  const validate = (uid, tg) => (rules[uid].includes(tg.kind) ? { ok: true } : { ok: false, reason: 'invalid_target' });
  const g = new CardGesture({ threshold: 14, hitTest, validate, onCommit: (u, t) => commits.push({ u, t }), onTap: (u) => taps.push(u), onChange: (x) => states.push(x.state) });
  return { g, commits, taps, states };
}
const path = (g, id, pts) => { for (const [x, y] of pts) g.move(id, x, y); };

describe('CardGesture state machine', () => {
  it('a stationary release commits exactly the previewed target, even if an overlay changed the hit-test since', () => {
    let overlay = false;
    const commits = [];
    const hitTest = (x, y) => (overlay ? { kind: 'part', enemy: 'e1', part: 'e1.arm' } : x > 300 ? { kind: 'body', enemy: 'e1' } : { kind: 'none' });
    const g = new CardGesture({ threshold: 14, hitTest, validate: () => ({ ok: true }), onCommit: (u, t) => commits.push(t) });
    g.down(1, 'c', 100, 350);
    g.move(1, 400, 120);
    expect(g.target.kind).toBe('body');
    overlay = true; // e.g. the part list opened after a dwell
    expect(g.up(1, 400, 120)).toBe('commit');
    expect(commits[0].kind).toBe('body');
  });
  it('drag to an enemy body: Pressed -> Dragging -> Valid -> Commit, exactly one commit', () => {
    const { g, commits, states } = makeGesture();
    expect(g.down(1, 'c_atk', 400, 350)).toBe(true);
    expect(g.state).toBe(GS.PRESSED);
    g.move(1, 402, 345); // below threshold
    expect(g.state).toBe(GS.PRESSED);
    path(g, 1, [[410, 300], [420, 250], [450, 180]]);
    expect(g.state).toBe(GS.VALID);
    expect(g.target).toEqual({ kind: 'body', enemy: 'e1' });
    expect(g.up(1, 450, 180)).toBe('commit');
    expect(g.up(1, 450, 180)).toBe(null); // double release
    expect(commits).toHaveLength(1);
    expect(commits[0]).toEqual({ u: 'c_atk', t: { kind: 'body', enemy: 'e1' } });
    expect(states).toContain(GS.DRAGGING);
    expect(states).toContain(GS.COMMIT);
    expect(g.state).toBe(GS.IDLE);
  });
  it('drag to a part region inside the body targets the part (region wins over body)', () => {
    const { g, commits } = makeGesture();
    g.down(1, 'c_atk', 400, 350);
    path(g, 1, [[380, 250], [360, 80]]);
    expect(g.target).toEqual({ kind: 'part', enemy: 'e1', part: 'e1.arm' });
    g.up(1, 360, 80);
    expect(commits[0].t.part).toBe('e1.arm');
  });
  it('self card commits only in the play zone; invalid target shows InvalidTarget and cancels on release', () => {
    const { g, commits } = makeGesture();
    g.down(1, 'c_self', 100, 350);
    path(g, 1, [[100, 300], [120, 220]]);
    expect(g.state).toBe(GS.VALID);
    expect(g.up(1, 120, 220)).toBe('commit');
    const b = makeGesture();
    b.g.down(1, 'c_part', 400, 350);
    path(b.g, 1, [[420, 260], [450, 180]]); // body, not a part
    expect(b.g.state).toBe(GS.INVALID);
    expect(b.g.result.reason).toBe('invalid_target');
    expect(b.g.up(1, 450, 180)).toBe('cancel');
    expect(b.g.lastCancel).toBe('invalid_release');
    expect(b.commits).toHaveLength(0);
    expect(commits).toHaveLength(1);
  });
  it('release over nothing cancels; neutral Targeting state while over empty space', () => {
    const { g, commits } = makeGesture();
    g.down(1, 'c_atk', 400, 350);
    path(g, 1, [[100, 340], [60, 300]]);
    expect(g.state).toBe(GS.TARGETING);
    expect(g.up(1, 60, 300)).toBe('cancel');
    expect(commits).toHaveLength(0);
  });
  it('pointer cancel / external cancel (resize, pause) never commit', () => {
    for (const reason of ['pointercancel', 'resize', 'pause', 'hidden']) {
      const { g, commits } = makeGesture();
      g.down(1, 'c_atk', 400, 350);
      path(g, 1, [[420, 250], [450, 180]]);
      expect(g.state).toBe(GS.VALID);
      expect(g.cancel(reason)).toBe('cancel');
      expect(g.lastCancel).toBe(reason);
      expect(g.up(1, 450, 180)).toBe(null); // the later release is ignored
      expect(commits).toHaveLength(0);
    }
  });
  it('multi-touch: a second pointer cannot start or steer a gesture', () => {
    const { g, commits } = makeGesture();
    g.down(1, 'c_atk', 400, 350);
    expect(g.down(2, 'c_self', 100, 350)).toBe(false);
    g.move(2, 450, 180);
    expect(g.state).toBe(GS.PRESSED);
    expect(g.up(2, 450, 180)).toBe(null);
    path(g, 1, [[450, 180]]);
    expect(g.up(1, 450, 180)).toBe('commit');
    expect(commits).toEqual([{ u: 'c_atk', t: { kind: 'body', enemy: 'e1' } }]);
  });
  it('a press without movement is a tap (tap-to-target alternative), not a commit', () => {
    const { g, commits, taps } = makeGesture();
    g.down(1, 'c_atk', 400, 350);
    expect(g.up(1, 401, 351)).toBe('tap');
    expect(taps).toEqual(['c_atk']);
    expect(commits).toHaveLength(0);
  });
});

describe('damage preview (no RNG, no state mutation, == resolution)', () => {
  const tailor = getCharacter('tailor');
  it('preview of every playable card/target equals the real resolution and leaves the run untouched', () => {
    for (const enc of ['sh_e01', 'sh_e02', 'sh_m01', 'sh_l01']) {
      const run = createRun({ seed: `PV-${enc}`, now: 1 });
      const ctl = new GameController({ run, events: new EventBus() });
      startCombat(run, tailor, { roomId: 'r_pv', encounterId: enc, entryPose: run.pose });
      run.combat.player.energy = 9;
      for (const uid of [...run.combat.piles.hand]) {
        const def = run.combat.cards[uid].defId;
        const targets = [];
        for (const e of run.combat.enemies) targets.push([e.uid, null]); // Phase 06.1: single target, no parts
        targets.push([null, null]);
        const snap = JSON.stringify(run);
        const results = targets.map(([t, p]) => ({ t, p, pv: previewPlay(run, tailor, uid, t) }));
        expect(JSON.stringify(run)).toBe(snap); // previews never mutate state or advance RNG streams
        const ok = results.find((r) => r.pv.ok);
        if (!ok) continue;
        const before = JSON.parse(snap);
        const r = ctl.dispatch(CMD.PLAY_CARD, { uid, target: ok.t });
        expect(r.ok, def).toBe(true);
        for (const e of ok.pv.enemies) {
          const b = before.combat.enemies.find((x) => x.uid === e.uid), a = run.combat.enemies.find((x) => x.uid === e.uid);
          expect(b.hp - a.hp, `${def} body`).toBe(e.hpLoss);
        }
        for (const e of ok.pv.enemies) {
          const a = run.combat.enemies.find((x) => x.uid === e.uid), b = before.combat.enemies.find((x) => x.uid === e.uid);
          expect(a.salvage || 0, `${def} salvage`).toBe(e.salvageAfter ?? (b.salvage || 0));
          for (const m of e.mechs || []) expect(a.mechs.find((x) => x.mid === m.mid).state, `${def} mechanism`).toBe(m.to);
        }
        if (run.combat.status !== 'active') break;
      }
    }
  });
});
