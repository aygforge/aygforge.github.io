// Named persistence checkpoints for Phase 04 save/reload tests. Pure function over a plain RunState
// (works on the browser's runFull() JSON and on a live Node run alike). Returns the checkpoint ids
// that are true RIGHT NOW; tests reload the game the first time each one appears during a replay.
export function checkpointsOf(run) {
  const out = [];
  const c = run.combat;
  const active = c && c.status === 'active';
  const prim = active ? c.enemies.find((e) => e.primary !== false) : null;
  if (active && c.context === 'elite') {
    if (c.turn >= 2) out.push('elite_mid');
    if ((prim?.cooldowns?.command || 0) > 0) out.push('elite_after_command');
    if (c.enemies.some((e) => e.primary === false && e.alive)) out.push('elite_with_support');
  }
  if (active && c.context === 'boss') {
    out.push('boss_mid');
    if ((prim?.phase || 1) >= 2) out.push('boss_phase2');
    if (prim?.flags?.perfect_order) out.push('boss_perfect_order_pending');
    if (c.enemies.some((e) => e.interceptor)) out.push('boss_interceptor_active');
    if ((prim?.parts || []).some((p) => p.state === 'removed')) out.push('boss_part_removed');
    if (c.enemies.some((e) => e.primary === false && !e.alive)) out.push('boss_support_defeated');
  }
  if (!c && Object.values(run.roomState || {}).some((s) => s.kind === 'safe' && s.used)) out.push('after_safe_room');
  if (!c && Object.values(run.roomState || {}).some((s) => s.kind === 'event' && s.pending)) out.push('event_pending');
  if (!c && Object.values(run.roomState || {}).some((s) => s.kind === 'event' && s.state === 'resolved')) out.push('after_event');
  if (run.pending && run.pending.context === 'boss') out.push('boss_reward_pending');
  if (run.ledgers?.biomes?.storage_halls) out.push('after_completion');
  return out;
}
