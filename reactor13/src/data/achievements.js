// GDD 9.5: 24 local achievement IDs.
export const ACHIEVEMENTS = Object.freeze([
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: `restore_${n}`, group: 'campaign', chapter: n })),
  ...['first_resonance', 'first_vent', 'first_hold', 'first_trim', 'first_tier', 'first_patch', 'ten_thousand', 'million_pulse'].map((id) => ({ id, group: 'systems' })),
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: `gold_${n}`, group: 'mastery', chapter: n })),
  ...['ending_grid', 'ending_signal', 'ending_dawn'].map((id) => ({ id, group: 'endings' })),
  { id: 'career_complete', group: 'completion' },
].map(Object.freeze));
export const ACHIEVEMENT_IDS = Object.freeze(ACHIEVEMENTS.map((a) => a.id));
export const ENDINGS = Object.freeze(['grid', 'signal', 'dawn']);
