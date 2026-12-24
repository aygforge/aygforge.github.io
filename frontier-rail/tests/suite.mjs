import { SUITES } from './suites.mjs';
const id = process.argv[2], tests = [], t0 = Date.now(); const verbose = process.argv[3];
const T = async (name, fn) => { const t = Date.now(); try { const info = await fn(); tests.push({ name, ok: true, info: info === undefined ? '' : String(info), ms: Date.now() - t }); } catch (e) { tests.push({ name, ok: false, info: verbose ? e.stack : String(e.message || e).slice(0, 400), ms: Date.now() - t }); } if (verbose) console.log(tests.at(-1)); };
await SUITES[id](T); console.log('\n@@' + JSON.stringify({ ms: Date.now() - t0, tests }));
