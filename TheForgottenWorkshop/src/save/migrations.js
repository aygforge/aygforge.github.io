// Sequential, tested save migrations. Never silently wipes data.
// Schema 0 = pre-release prototype profile layout (used by fixtures and any early dev saves).
export const MIGRATIONS = {
  // 0 -> 1: settings were flat on the profile, run pose used "dir" strings, material alias.
  0: (p) => {
    const out = { ...p };
    const DIR = { N: 0, E: 1, S: 2, W: 3 };
    if (!out.settings && out.options) { out.settings = { ...out.options }; delete out.options; }
    if (out.run && out.run.pose && typeof out.run.pose.dir === 'string') {
      const { dir, ...rest } = out.run.pose;
      out.run = { ...out.run, pose: { ...rest, facing: DIR[dir] ?? 0 } };
    }
    if (out.materials && out.materials.decoration !== undefined) {
      out.materials = { ...out.materials, ornament: (out.materials.ornament || 0) + out.materials.decoration };
      delete out.materials.decoration;
    }
    out.meta = out.meta || { objectives: {}, stats: {} };
    out.ledger = out.ledger || { claims: {} };
    return out;
  },
};

// 1 -> 2 (Phase 02): runs gain a real starter deck, uid counter, combat/reward ledgers.
MIGRATIONS[1] = (p) => {
  const out = { ...p, meta: { ...(p.meta || {}), stats: { defeats: 0, combatsWon: 0, ...((p.meta || {}).stats || {}) } } };
  if (out.run) {
    const r = { ...out.run };
    if (!Array.isArray(r.deck) || !r.deck.length) {
      // Same deterministic layout as createRun()/starterDeck(): Tailor starter in data order.
      const STARTER = [['tl_snip', 4], ['tl_patch', 4], ['tl_running_stitch', 1], ['tl_stitch_doll', 1]];
      let n = 1;
      r.deck = [];
      for (const [card, count] of STARTER) for (let i = 0; i < count; i++) r.deck.push({ uid: `c${n++}`, defId: card, upgrade: 0, costMod: 0 });
    }
    r.nextUid = r.nextUid || r.deck.length + 1;
    r.combat = r.combat || null;
    r.pending = r.pending || null;
    r.ledgers = { objectives: {}, rewards: {}, combats: {}, ...(r.ledgers || {}) };
    r.resolvedRooms = r.resolvedRooms || [];
    r.v = 2;
    out.run = r;
  }
  return out;
};

export function migratePayload(payload, fromSchema, toSchema) {
  let p = payload;
  for (let v = fromSchema; v < toSchema; v++) {
    const step = MIGRATIONS[v];
    if (!step) throw new Error(`No migration from schema ${v}`);
    p = step(p);
  }
  return p;
}
