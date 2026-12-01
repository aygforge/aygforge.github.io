import { createServer } from 'vite';
import fs from 'node:fs';
const server = await createServer({ root: process.cwd(), server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { createRun } = await server.ssrLoadModule('/src/core/runState.js');
const run = createRun({ seed: 'LEGACY-0', now: 1 });
const { facing, ...rest } = run.pose;
run.pose = { ...rest, dir: 'E' };
const legacy = {
  profileId: 'p_legacy', createdAt: 1,
  options: { lang: 'tr', masterVolume: 0.5, musicVolume: 0.5, sfxVolume: 0.5, ambienceVolume: 0.5, muted: false, textScale: 1, reducedMotion: false, reducedFlashes: false, screenShake: true, animSpeed: 1, leftHanded: true, quality: 'low', showFps: false },
  materials: { cloth: 2, decoration: 3 },
  run,
};
fs.writeFileSync('tests/fixtures/save_schema0.json', JSON.stringify(legacy, null, 1));
await server.close();
console.log('fixture written');
