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

export function migratePayload(payload, fromSchema, toSchema) {
  let p = payload;
  for (let v = fromSchema; v < toSchema; v++) {
    const step = MIGRATIONS[v];
    if (!step) throw new Error(`No migration from schema ${v}`);
    p = step(p);
  }
  return p;
}
