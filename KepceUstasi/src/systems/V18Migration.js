// V1.8-A save compatibility.
// Every persistent V1.7 field (tips, gems, upgrades, equipment, bag, levels, stars, quests, energy, purchases,
// cosmetics, events…) is kept as it is — V1.8-A adds no persistent field to them.
// The ONLY thing that cannot be continued is a half battle saved by V1.7 (activeRun without the v18 marker):
// it was played with the removed ability system (abilities, sets, evolutions) and without the star economy.
// That single battle is closed safely: no battle reward is paid, its entry energy is given back once
// (per runId, never twice) and nothing else in the save is touched.
export function retireLegacyRun(save, findChapter, now = Date.now()) {
  const run = save.activeRun;
  if (!run || run.v18) return null;
  save.v18 ||= { retiredRuns: [] };
  if (!Array.isArray(save.v18.retiredRuns)) save.v18.retiredRuns = [];
  const ch = findChapter ? findChapter(run.chapterId) : null;
  let refund = 0;
  const id = run.runId || `legacy-${run.savedAt || 0}`;
  if (!save.v18.retiredRuns.includes(id)) {
    save.v18.retiredRuns.push(id);
    if (save.v18.retiredRuns.length > 20) save.v18.retiredRuns.shift();
    refund = Math.max(0, Number(ch?.energyCost) || 0);
    if (refund && save.energy) save.energy.value += refund; // may exceed the cap: it was the player's energy
  }
  save.activeRun = null;
  return { runId: id, chapterId: run.chapterId, refund, at: now };
}
