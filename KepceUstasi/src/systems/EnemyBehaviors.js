// V1.7 — data-driven special attack behaviours (def.attack). Pure, deterministic, turn-based; no timers.
// The EnemyDirector calls specialAction() for an enemy with def.attack during ENEMY_ACTION (after the frozen skip
// and the move-opportunity count). Damage is never applied here: an enemy whose attack fires this turn is put in an
// explicit state ('fire' / 'dive' / charge hit) and resolveContacts() applies it ONCE through damageChef().
//
// e.atk states
//   ranged : null (approach / in range) -> 'aim' -> 'fire' (hit in CONTACT_RESOLVE) -> 'rest' -> null -> 'aim' …
//   flying : null -> 'aim' (dive warning) -> 'dive' (hit + return in CONTACT_RESOLVE) -> 'rest' -> null -> 'aim' …
//   charger: null (walks) -> 'aim' (charge prep, within chargeSteps) -> charge move (e.chargeHit, e.chargeUsed)
//            -> normal contact loop for the rest of its life (one special charge per life)
// Knockback / any push out of range cancels a pending aim (the enemy approaches again). A frozen enemy keeps its
// state but does not act that turn. A dead enemy never acts (the director only iterates living enemies).
import { ENEMIES, FIELD } from '../data/content.js';
import { MAX_CONCURRENT_SPECIAL } from '../data/v18/formations_v18.js';

// V1.8-C fairness: at most MAX_CONCURRENT_SPECIAL special attackers may be preparing / striking at once; others wait
// their turn (no unavoidable simultaneous burst from several ranged / flying / charging enemies).
function specialSlotFree(run, e) {
  let busy = 0;
  for (const o of run.enemies || []) {
    if (o === e || o.dead || o.escaped || !attackOf(o)) continue;
    if (o.atk === 'aim' || o.atk === 'fire' || o.atk === 'dive') busy++;
  }
  return busy < MAX_CONCURRENT_SPECIAL;
}

const EPS = 1e-6;
export const attackOf = (e) => ENEMIES[e.type]?.attack || null;
const round4 = (v) => +v.toFixed(4);
const chargeReach = (a) => (a.chargeSteps || 3) * FIELD.step;

// in position for its special attack?
export function inRange(e, a = attackOf(e)) {
  if (!a) return false;
  if (a.kind === 'charger') return e.x - FIELD.contactX <= chargeReach(a) + EPS;
  return e.x <= a.stopX + EPS;
}

// Will this enemy really hit the chef in the NEXT enemy phase (if nothing changes)? Used by auto-targeting.
export function attackReady(e) {
  const a = attackOf(e);
  if (!a || e.dead || e.escaped || e.frozen) return false;
  if (a.kind === 'charger') return e.atk === 'aim' && !e.chargeUsed && inRange(e, a);
  return e.atk === 'aim' && inRange(e, a);
}

// Prep cancelled when pushed out of range (knockback). Returns true when something was cancelled.
export function onDisplaced(e) {
  const a = attackOf(e);
  if (!a || e.atk !== 'aim' || inRange(e, a)) return false;
  e.atk = null;
  return true;
}

// One enemy turn. Returns true when handled (the director then skips its normal move / contact loop logic).
export function specialAction(run, e, events, stepsFor) {
  const a = attackOf(e);
  if (!a) return false;
  if (a.kind === 'charger') {
    if (e.chargeUsed) return false; // after its one charge: normal walker + contact loop
    if (e.atk === 'aim') {
      if (!inRange(e, a)) {
        e.atk = null; // knocked back out of charge distance: re-evaluate below (walks again)
        events.push({ type: 'specialCancel', id: e.id, kind: a.kind });
      } else {
        const fromX = e.x;
        const need = Math.max(1, Math.ceil((e.x - FIELD.contactX) / FIELD.step - EPS));
        const steps = Math.min(a.chargeSteps || 3, need);
        e.x = round4(Math.max(Math.min(FIELD.contactX, e.x), e.x - steps * FIELD.step));
        e.atk = null;
        e.chargeUsed = true;
        e.bonusStep = 0;
        e.contactState = null; // hits in this turn's CONTACT_RESOLVE when it reached the chef
        e.chargeHit = e.x <= FIELD.contactX + EPS;
        events.push({ type: 'charge', id: e.id, fromX, toX: e.x, steps });
        return true;
      }
    }
    if (e.contactState) return false; // already in the contact loop (should not happen before the charge)
    if (inRange(e, a) && specialSlotFree(run, e)) {
      e.atk = 'aim';
      e.bonusStep = 0;
      events.push({ type: 'specialPrep', id: e.id, kind: a.kind });
      return true;
    }
    return false; // normal walk this turn
  }
  // ranged / flying
  if (e.atk === 'rest') {
    e.atk = null;
    e.bonusStep = 0;
    events.push({ type: 'rest', id: e.id, special: a.kind });
    return true;
  }
  if (e.atk === 'aim') {
    if (!inRange(e, a)) {
      e.atk = null;
      events.push({ type: 'specialCancel', id: e.id, kind: a.kind });
    } else {
      e.atk = a.kind === 'ranged' ? 'fire' : 'dive';
      e.bonusStep = 0;
      events.push({ type: a.kind === 'ranged' ? 'rangedFire' : 'diveStart', id: e.id, x: e.x, y: e.y, projectile: a.projectile || null });
      return true;
    }
  }
  if (inRange(e, a)) {
    if (!specialSlotFree(run, e)) {
      events.push({ type: 'rest', id: e.id, special: a.kind, waiting: true }); // waits its turn (fairness cap)
      return true;
    }
    e.atk = 'aim';
    e.bonusStep = 0;
    events.push({ type: 'specialPrep', id: e.id, kind: a.kind });
    return true;
  }
  // approach: normal steps, never past the stop line
  let steps = stepsFor(e, e.moveOpp);
  if (e.bonusStep) {
    steps += e.bonusStep;
    e.bonusStep = 0;
  }
  const fromX = e.x;
  e.x = round4(Math.max(a.stopX, e.x - steps * FIELD.step));
  if (e.x < fromX - EPS) events.push({ type: 'move', id: e.id, fromX, toX: e.x, steps: Math.round((fromX - e.x) / FIELD.step) || 1, special: a.kind });
  else events.push({ type: 'rest', id: e.id });
  return true;
}

// Enemies attacking from distance in this CONTACT_RESOLVE (ranged shot / flying dive), consumed exactly once.
export const strikesNow = (e) => e.atk === 'fire' || e.atk === 'dive';
