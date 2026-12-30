import { quoteUpgrade } from '../core/economy.js';

const COINS_MS = 4200;
/** At most one short line at a time; silent for good once the first upgrade is bought. */
export class Tutorial {
  constructor() { this.firstHarvestAt = null; }
  /** -> hint key or null. `playing` time only, so a pause cannot swallow a hint. */
  hint(state, elapsedMs) {
    const f = state.tutorialFlags;
    if (!f.harvested) return 'hint.sweep';
    if (f.upgraded) return null;
    this.firstHarvestAt ??= elapsedMs;
    if (elapsedMs - this.firstHarvestAt < COINS_MS) return 'hint.coins';
    return quoteUpgrade(state, 'tool').ok ? 'hint.buyTool' : 'hint.coins';
  }
}
