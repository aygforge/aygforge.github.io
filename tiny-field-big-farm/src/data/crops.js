// growSeconds = base growth time, reward = base coins per harvested tile.
export const CROPS = Object.freeze({
  wheat:      Object.freeze({ id: 'wheat',      growSeconds: 4,  reward: 1 }),
  carrot:     Object.freeze({ id: 'carrot',     growSeconds: 5,  reward: 5 }),
  strawberry: Object.freeze({ id: 'strawberry', growSeconds: 6,  reward: 20 }),
  pumpkin:    Object.freeze({ id: 'pumpkin',    growSeconds: 7,  reward: 85 }),
  sunflower:  Object.freeze({ id: 'sunflower',  growSeconds: 8,  reward: 330 }),
  apple:      Object.freeze({ id: 'apple',      growSeconds: 10, reward: 1400 }),
});
export const CROP_IDS = Object.freeze(Object.keys(CROPS));
export const MIN_GROW_SECONDS = 1.8;
export const SOIL_FACTOR = 0.9;

// Visual growth stages (progress thresholds) - rendering only.
export const STAGE_LIMITS = Object.freeze([0.25, 0.65, 1]);
export function growthStage(progress) {
  if (progress >= 1) return 3;
  if (progress >= STAGE_LIMITS[1]) return 2;
  if (progress >= STAGE_LIMITS[0]) return 1;
  return 0;
}
