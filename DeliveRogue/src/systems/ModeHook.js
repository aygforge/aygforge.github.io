// systems/ModeHook.js — settlement hook between the runtime core and GameModeController (Phase 10).
// Keeps the core free of a controller import (and the controller testable without the canvas runtime).
let settleFn = null;
export const ModeHook = {
  bind(f) { settleFn = f; },
  settle(run) { return settleFn ? settleFn(run) : null; },
};
