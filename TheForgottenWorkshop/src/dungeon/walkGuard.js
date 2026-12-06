// Hold-to-walk safety (Phase 05 · C). Pure: decides, after each committed step of a held walk,
// whether the walk must stop BEFORE the next step is sent. The domain still owns legality
// (DungeonGridService.probe); this only decides when an automatic repeat is no longer safe or
// meaningful, so a held button never carries the player past something they should see.
import { DIRS, opposite } from './grid.js';

const ENCOUNTER = new Set(['combat', 'elite', 'boss']);

const ONCE = new Set(['cache', 'safe', 'event']);
/** A tile the player should get the chance to use (cleared fights / spent rooms are walked through). */
export function isInteractable(room, run) {
  if (room.kind === 'workshop') return true;
  return ONCE.has(room.kind) && !run.resolvedRooms.includes(room.id);
}

/** Stop reasons, in priority order. Each maps to a HUD cue (hud.walk.<reason>). */
export const WALK_STOP = ['released', 'modal', 'room', 'fork', 'enemy', 'gate', 'turn_left', 'turn_right', 'wall'];

/**
 * @param grid  DungeonGridService
 * @param run   RunState (read only): pose, resolvedRooms
 * @param o     { held:boolean, modal:boolean, backwards:boolean }
 * @returns {null | { reason:string, room?:object, target?:object, exits?:number }}
 */
export function walkStopReason(grid, run, { held = true, modal = false, backwards = false } = {}) {
  if (!held) return { reason: 'released' };
  if (modal) return { reason: 'modal' };
  const p = run.pose;
  const here = grid.room(p.x, p.y);
  if (!here) return { reason: 'wall' };
  // Something to use here: the Workshop always, an unused cache / safe room / event once.
  if (isInteractable(here, run)) return { reason: 'room', room: here };
  // Fork: more than one way on besides where we came from.
  const cameFrom = backwards ? p.facing : opposite(p.facing);
  const exits = [0, 1, 2, 3].filter((d) => here.edges[d] && d !== cameFrom).length;
  if (exits >= 2) return { reason: 'fork', exits };
  const dir = backwards ? opposite(p.facing) : p.facing;
  const pr = grid.probe(p.x, p.y, dir);
  if (pr.ok && ENCOUNTER.has(pr.target.kind) && !run.resolvedRooms.includes(pr.target.id)) return { reason: 'enemy', target: pr.target };
  if (!pr.ok && pr.reason === 'sealed') return { reason: 'gate', target: pr.target };
  if (!pr.ok) {
    // the corridor bends: say which way instead of calling it a dead end
    const way = [0, 1, 2, 3].find((d) => here.edges[d] && d !== cameFrom);
    if (way === undefined) return { reason: 'wall' };
    return { reason: (way - p.facing + 4) % 4 === 1 ? 'turn_right' : 'turn_left' };
  }
  return null;
}

/**
 * Speed profile for one step of a held walk: the first step accelerates, middle steps cruise at
 * constant speed and the step that will be followed by a stop decelerates. Returns an ease id.
 */
export function stepProfile({ chained, willStop }) {
  if (!chained) return willStop ? 'inOut' : 'in';
  return willStop ? 'out' : 'linear';
}

/** Neighbour in a direction (helper for route reasons). */
export function neighbour(grid, x, y, d) { return grid.room(x + DIRS[d].dx, y + DIRS[d].dy); }

/**
 * Route reasons for the exits of the current tile (relative to facing): what the player already
 * knows lies that way, from fog + resolved state only (never reveals unseen rooms).
 * @returns [{ rel:'ahead'|'left'|'right'|'back', dir, what }]
 *   what: 'unknown' | 'visited' | 'gate' | 'enemy' | 'cleared' | room kind ('cache','safe','event','workshop',...)
 */
export function routeHints(grid, run) {
  const p = run.pose;
  const here = grid.room(p.x, p.y);
  if (!here) return [];
  const seen = new Set(run.fog?.seen || []);
  const visited = new Set(run.fog?.visited || []);
  const rels = ['ahead', 'right', 'back', 'left'];
  const out = [];
  for (let d = 0; d < 4; d++) {
    if (!here.edges[d]) continue;
    const pr = grid.probe(p.x, p.y, d);
    const n = neighbour(grid, p.x, p.y, d);
    if (!n) continue;
    const key = `${n.x},${n.y}`;
    let what = 'unknown';
    if (!pr.ok && pr.reason === 'sealed') what = 'gate';
    else if (!seen.has(key)) what = 'unknown';
    else if (ENCOUNTER.has(n.kind)) what = run.resolvedRooms.includes(n.id) ? 'cleared' : 'enemy';
    else if (n.kind !== 'corridor') what = run.resolvedRooms.includes(n.id) && n.kind !== 'workshop' ? 'visited' : n.kind;
    else what = visited.has(key) ? 'visited' : 'unknown';
    out.push({ rel: rels[(d - p.facing + 4) % 4], dir: d, what });
  }
  return out;
}
