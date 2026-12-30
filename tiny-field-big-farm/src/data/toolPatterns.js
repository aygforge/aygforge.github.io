// Exact harvest footprints as [dCol, dRow] offsets around the centre tile.
function box(r, keep) {
  const out = [];
  for (let dr = -r; dr <= r; dr++) for (let dc = -r; dc <= r; dc++) if (keep(dc, dr)) out.push(Object.freeze([dc, dr]));
  return Object.freeze(out);
}
export const TOOL_PATTERNS = Object.freeze([
  box(0, () => true),                                                  // 1  hand sickle
  box(1, (c, r) => r === 0),                                           // 3  horizontal triple
  box(1, (c, r) => Math.abs(c) + Math.abs(r) <= 1),                    // 5  cross
  box(1, () => true),                                                  // 9  3x3
  box(2, (c, r) => Math.abs(c) + Math.abs(r) <= 2),                    // 13 Manhattan radius 2
  box(2, (c, r) => !(Math.abs(c) === 2 && Math.abs(r) === 2)),         // 21 5x5 without corners
  box(2, () => true),                                                  // 25 5x5
]);
export const TOOL_IDS = Object.freeze(['sickle', 'wideSickle', 'scythe', 'miniReaper', 'harvestBlade', 'reaperEngine', 'bigHarvester']);
