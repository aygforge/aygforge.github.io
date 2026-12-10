// systems/ReviveHook.js — Phase 12: lets the monetization layer offer an emergency revival before a failed run is
// settled, without the simulation core importing the platform / ad code. `offer(run, reason)` returns true to freeze
// the run in state 'revive' (no settlement yet). Default: no offer — identical to the pre-Phase-12 behaviour.
export const ReviveHook = { offer: null };
