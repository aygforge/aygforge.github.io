// Writes docs/PERFORMANCE_REPORT.md from reports/performance.json.
import fs from 'node:fs'; const j = JSON.parse(fs.readFileSync('reports/performance.json')), S = j.scenarios, e = j.env, N = { early: 'Episode 1, normal graphics', low: 'Dense late waves, low graphics, 30 fps mode', dense: 'Dense late waves, normal graphics', endless: 'Endless, normal graphics' }, k = ['early', 'low', 'dense', 'endless'].filter(x => S[x]), all = k.every(x => S[x].pass);
fs.writeFileSync('docs/PERFORMANCE_REPORT.md', `# Performance report

Measured on ${j.date.slice(0, 10)} in a cloud container. **These numbers say nothing about phones.** A phone has a slower processor, a real GPU and heat limits; it must be profiled before a store release.

${all ? 'Every scenario met its frame interval target without script errors.' : 'NOT every scenario met its target.'}

## Environment

| | |
|---|---|
| Processor | ${e.cpu}, ${e.cores} cores |
| Memory | ${e.ramGB} GB |
| System | ${e.os} |
| Browser | Chromium ${e.chromium}, headless |
| Graphics | ${e.gpu} |
| Viewport | ${e.viewport}, pixel ratio 1 |

Nothing else was running. The clock was normal. A bot chose the movement inside the page and health was topped up, so that scenes lasted. In the dense scenes enemies were refilled to 28, the director's live limit, and weapon damage was reduced.

## Frames

| Scenario | Seconds | Frames/s | Interval median ms | p95 | p99 | Max | Target p95 | Result |
|---|---|---|---|---|---|---|---|---|
${k.map(x => { const r = S[x]; return `| ${N[x]} | ${r.seconds} | ${r.fps} | ${r.interval.p50} | ${r.interval.p95} | ${r.interval.p99} | ${r.interval.max} | ≤ ${r.target} | ${r.pass ? 'met' : 'missed'} |`; }).join('\n')}

## Script time per frame

Simulation, drawing commands and interface together, including the bot. Rasterisation by the browser is not included.

| Scenario | Mean ms | p95 | p99 | Max | Enemies mean / max | Projectiles max | Highest wave |
|---|---|---|---|---|---|---|---|
${k.map(x => { const r = S[x]; return `| ${N[x]} | ${r.cpu.mean} | ${r.cpu.p95} | ${r.cpu.p99} | ${r.cpu.max} | ${r.enemiesMean} / ${r.enemiesMax} | ${r.projectilesMax} | ${r.waveReached} |`; }).join('\n')}

## Memory over time

Six samples per scenario, evenly spaced; the first is taken at the start. The heap includes the measuring arrays. The sprite cache is estimated from pixel sizes and is limited to 40 MB (24 MB in low graphics); the oldest sprites are dropped first.

| Scenario | JavaScript heap MB | Sprite cache MB | Sprites drawn in total |
|---|---|---|---|
${k.map(x => { const r = S[x]; return `| ${N[x]} | ${r.samples.map(s => s.heapMB).join(', ')} | ${r.samples.map(s => s.cacheMB).join(', ')} | ${r.bakes} |`; }).join('\n')}

## Start

| | |
|---|---|
| File size | ${S.boot.fileKB} KB, no further downloads |
| Document ready, median of five | ${S.boot.medianDomReady} ms |
| First picture, median of five | ${S.boot.medianFirstPaint} ms |

## Not measured

Phones, a real GPU, battery, heat, 90/120 Hz screens, and sessions longer than about five minutes.

Repeat with \`node tools/perf.mjs && node tools/perf-report.mjs\`. Raw data: \`reports/performance.json\`. Two small picture fixes in the menus were made after this measurement.
`); console.log(all ? 'targets met' : 'TARGET MISSED');
