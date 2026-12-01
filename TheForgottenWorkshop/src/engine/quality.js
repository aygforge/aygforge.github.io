// Graphics quality profiles (starting targets; tuned by measurement, not device benchmarks).
export const QUALITY_PROFILES = Object.freeze({
  low: Object.freeze({ id: 'low', surfaceTex: 512, atlasTex: 1024, handsTex: 512, renderScale: 0.75, dprCap: 1.0, antialias: false, targetFps: 30, pointLights: 2, glow: false, fogFar: 15 }),
  medium: Object.freeze({ id: 'medium', surfaceTex: 1024, atlasTex: 2048, handsTex: 768, renderScale: 0.85, dprCap: 1.5, antialias: true, targetFps: 60, pointLights: 3, glow: true, fogFar: 18 }),
  high: Object.freeze({ id: 'high', surfaceTex: 1024, atlasTex: 2048, handsTex: 1024, renderScale: 1.0, dprCap: 2.0, antialias: true, targetFps: 60, pointLights: 4, glow: true, fogFar: 20 }),
});

export function resolveQuality(setting) {
  if (setting === 'low' || setting === 'medium' || setting === 'high') return QUALITY_PROFILES[setting];
  return QUALITY_PROFILES.medium; // 'auto' starts at medium, then FrameMonitor may step render scale down
}

/** Rolling frame-time monitor used for auto quality + debug panel. */
export class FrameMonitor {
  constructor(size = 120) { this.size = size; this.samples = []; this.frames = 0; }
  push(ms) { this.samples.push(ms); if (this.samples.length > this.size) this.samples.shift(); this.frames++; }
  avg() { return this.samples.length ? this.samples.reduce((a, b) => a + b, 0) / this.samples.length : 0; }
  fps() { const a = this.avg(); return a > 0 ? 1000 / a : 0; }
  p95() { if (!this.samples.length) return 0; const s = [...this.samples].sort((a, b) => a - b); return s[Math.floor(s.length * 0.95)]; }
}
