// Save envelope, checksum and structural validation. A state is only activated after validate() passes.
import { SCHEMA, hydrate } from '../core/sim.js';
import { SITE_IDS } from './ids.js';
import { hash32 } from '../core/util.js';
import { TRAINS, WAGONS } from '../data/registries.js';
export const BUILD = '1.0.0';
export const checksum = s => hash32(s).toString(16).padStart(8, '0') + hash32(s.length + '|' + s.slice(s.length >> 1) + s.slice(0, s.length >> 1)).toString(16).padStart(8, '0');
export function pack(payload, { slotId, revision, savedAt, meta, version = SCHEMA }) { return { schemaVersion: version, buildVersion: BUILD, slotId, revision, savedAt, meta, checksum: checksum(payload), payload }; }
export function inspect(env) { // -> 'ok' | 'empty' | 'damaged' | 'future' | 'old'
  if (!env) return 'empty'; if (typeof env !== 'object' || typeof env.payload !== 'string' || !Number.isInteger(env.schemaVersion)) return 'damaged';
  if (env.schemaVersion > SCHEMA) return 'future'; if (checksum(env.payload) !== env.checksum) return 'damaged'; return env.schemaVersion < SCHEMA ? 'old' : 'ok';
}
export function validate(S) { // throws on the first broken invariant
  const bad = m => { throw new Error('save: ' + m); }; if (!S || S.v !== SCHEMA) bad('version'); if (!Number.isInteger(S.tick) || S.tick < 0 || !Number.isInteger(S.nid)) bad('clock');
  const walk = (o, p) => { for (const k in o) { const v = o[k]; if (typeof v === 'number') { if (!Number.isFinite(v)) bad('not finite ' + p + k); } else if (v && typeof v === 'object') walk(v, p + k + '.'); } }; walk(S, '');
  for (const k of ['nodes', 'edges', 'depots', 'routes', 'trains', 'coh', 'batch', 'cos', 'city', 'fac']) if (!S[k] || typeof S[k] !== 'object') bad('missing ' + k); if (!S.cos[S.me]) bad('company');
  for (const id in S.edges) { const e = S.edges[id]; if (!S.nodes[e.a] || !S.nodes[e.b] || !S.cos[e.owner] || !Array.isArray(e.pts)) bad('edge ' + id); for (const o of e.occ) if (!S.trains[o.t]) bad('edge occupancy ' + id); }
  for (const id in S.nodes) { const n = S.nodes[id]; if (n.t === 'st' && (!SITE_IDS.has(n.site) || !S.cos[n.owner])) bad('station ' + id); if (n.tr) for (const k of n.tr) if (k.t && !S.trains[k.t]) bad('berth ' + id); if (n.t === 'st') { if ((n.q || []).reduce((a, p) => a + (S.coh[p] ? S.coh[p].n : bad('cohort ' + p)), 0) !== (n.wait || 0)) bad('waiting count ' + id); if ((n.sq || []).reduce((a, p) => a + (S.batch[p] ? S.batch[p].kg : bad('batch ' + p)), 0) !== (n.stock || 0)) bad('depot stock ' + id); } }
  for (const id in S.depots) if (!S.nodes[S.depots[id].n]) bad('depot ' + id);
  for (const id in S.routes) { const r = S.routes[id]; if (!S.cos[r.co] || r.stops.some(n => !S.nodes[n])) bad('route ' + id); }
  const berth = {}; for (const id in S.trains) { const t = S.trains[id]; if (!TRAINS[t.model] || !S.cos[t.co] || (t.route && !S.routes[t.route]) || t.wag.some(w => !WAGONS[w[0]])) bad('train ' + id); for (const s of t.segs) { if (!(s.k === 'e' ? S.edges : S.nodes)[s.id]) bad('train path ' + id); if (s.k === 'e' && !S.edges[s.id].occ.some(o => o.t === id)) bad('reservation ' + id); if (s.k === 'n') { const k = s.id + '/' + s.b; if (berth[k] || S.nodes[s.id].tr[s.b].t !== id) bad('berth ' + k); berth[k] = 1; } } for (const p of t.pax) if (!S.coh[p]) bad('manifest ' + id); for (const b of t.bat) if (!S.batch[b]) bad('manifest ' + id); }
  for (const id in S.cos) { const c = S.cos[id]; if (!Number.isInteger(c.cash) || c.open + c.sum !== c.cash) bad('ledger ' + id); }
  return hydrate(S);
}
