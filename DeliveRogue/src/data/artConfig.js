// data/artConfig.js — Phase 13 real-art tunables (NEW DESIGN; tune after the first playtest).
export const ART_CFG = {
  enemy: {
    scale: 1.6,        // on-screen cell size = procedural height × scale (logical px); hitboxes are unchanged
    normalMin: 30,     // smallest on-screen cell for a Normal enemy
    eliteMin: 64,      // smallest on-screen cell for an Elite
    texel: 2.4,        // stored texels per logical px (≈ DPR 2 × view scale); low-quality mode uses texelLow
    texelLow: 1.2,
    walkFps: 8, idleFps: 2.5, attackFps: 10,
    deadT: 0.35,       // core death window (s) — the 4 Dead frames play inside it, the last part fades out
    faceLeft: [],      // ids whose art faces left (the renderer mirrors on movement direction; default art faces right)
  },
};
