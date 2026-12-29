// Writes docs/QA_REPORT.md from the real logs: reports/unit.txt, reports/validate.txt, reports/browser-summary.json, reports/browser/*.json.
import fs from 'node:fs'; const u = fs.readFileSync('reports/unit.txt', 'utf8'), v = fs.readFileSync('reports/validate.txt', 'utf8'), b = JSON.parse(fs.readFileSync('reports/browser-summary.json')), n = k => +(u.match(new RegExp('^# ' + k + ' (\\d+)', 'm')) || [])[1], bosses = b.suites.filter(s => s.suite.startsWith('bosses')).flatMap(s => JSON.parse(fs.readFileSync('reports/browser/bosses_' + s.suite.split(' ')[1] + '.json')).rows.filter(r => /beaten/.test(r.m)));
const what = { 'standalone.mjs': 'Shipping file offline from `file://`: language, tutorial, keyboard play to a result, reload', 'viewer.mjs': 'Every frame of every asset: not empty, not cut, anchor inside', 'touch.mjs': 'Real touch events: walk in four directions, second finger, both hands', 'launch.mjs': 'All 120 episodes start and draw; boot from localhost', 'play.mjs win': 'Episode 1 won with the mouse joystick at normal speed', 'play.mjs lose': 'Defeat, revive replies, double reward, retry, pause, background', 'screens.mjs a': '360×640, 360×800: every screen, German, Turkish, French, +30 % text', 'screens.mjs b': '390×844, 412×915: every screen, Turkish, Portuguese, Spanish, +30 %', 'screens.mjs c': '430×932, desktop: every screen, German, Turkish, Italian, English, +30 %', 'flows.mjs meta': 'Equip, upgrade, merge, academy, courier, login, shop, case, settings, export/import', 'flows.mjs save': 'Checkpoint after reload, damaged slot, damaged storage', 'flows.mjs modes': 'Endless, Rush Hour, Boss Rush, Nightmare, Daily: start, play, end' };
const L = b.suites.filter(s => !s.suite.startsWith('bosses')).sort((x, y) => x.suite < y.suite ? -1 : 1), ok = !b.fail && !n('fail') && /validate: OK/.test(v); const o = `# QA report

Tested ${b.date.slice(0, 10)}, Node ${process.version}, headless Chromium with software rendering on Linux.

## Result

| Check | Passed | Failed |
|---|---|---|
| Unit tests | ${n('pass')} | ${n('fail')} |
| Browser checks | ${b.pass} | ${b.fail} |
| Content validator | ${/validate: OK/.test(v) ? 'OK' : 'FAILED'} | |

**Release gate: ${ok ? 'passed for the browser build' : 'NOT passed'}.** The store release is not cleared: no phone, native shell, live advertisement or store was tested, and no person has played it.

## What is real and what is simulated

| Evidence | Kind |
|---|---|
| Episode 1 win | A bot decides, but it plays through genuine mouse events at normal speed |
| Standalone run | Genuine key presses and clicks on the shipping file; it ended in a defeat, as blind play does |
| 20 boss fights | Genuine mouse events on a 2× clock. The save was given gear, five skills and a start at the boss wave. No invulnerability |
| Modes, defeat flow | Genuine clicks on a 3× clock with a prepared save. In the mode tests the final hit was forced |
| Touch | Genuine browser touch events, desktop Chromium |
| Balance | Bots without a screen. See BALANCE_REPORT.md |
| Human play, physical devices | **None** |

## Browser suites

| Suite | Checks | Failed | Seconds | Covers |
|---|---|---|---|---|
${L.map(s => `| ${s.suite} | ${s.pass + s.fail} | ${s.fail} | ${s.sec} | ${what[s.suite] || ''} |`).join('\n')}

## Boss fights in the browser

| Boss | Won | Tries |
|---|---|---|
${bosses.map(r => `| ${r.m.split(' ')[0]} | ${r.ok ? 'yes' : 'no'} | ${r.extra.tries} |`).join('\n')}

## Unit tests and validator

The unit tests cover movement and fire rate, targeting, collision, damage and status caps, spawn distance, telegraph order, every boss action, skill offers, all evolutions and masteries, the 48 weapon and courier pairs, contracts, economy transactions, date rules, saves and the advertisement and purchase adapter.

The validator compares every content count with the approved number, resolves all references, checks 1,110 arenas for reachability, and checks that all seven languages have the same keys.

## Commands

\`\`\`sh
npm test                      # reports/unit.txt
node tools/validate.mjs       # reports/validate.txt, reports/content-manifest.json
npm run test:browser          # reports/browser-summary.json, reports/browser/*.json
node tools/package.mjs        # builds, zips, rebuilds from the zip, compares
\`\`\`

## Pictures

In \`docs/screenshots/\`: \`01\`–\`07\` first session, \`20\`–\`21\` revive and resume, \`boss_*\` all 20 bosses, \`mode_*\` results, \`ui_*\` screens by size and language, \`sheet_*\` contact sheets, \`perf_*\` load scenes. Looked at by eye: the contact sheets of couriers, normal enemies, bosses, maps and skills, the first-session pictures, and samples of fights and screens. The rest was checked only by the automated audit.

## Known issues

| Level | Issue |
|---|---|
| P0 | None open |
| P1 | None open in the browser build |
| P2 | Balance is off target in places: episode 6 is easy for the intermediate bot, episode 60 very hard for the novice bot |
| P2 | Hot sauce and drone win less often than the other weapons at episode 60 |
| P2 | No refund message in the native bridge contract |
| P2 | No vibration on iOS until a native call exists |
| P2 | Translations were written without review by native speakers |

Defects found and fixed are listed in CHANGELOG.md. The most serious one, touch input being swallowed during combat, was found only by playing through the real input path.
`; fs.writeFileSync('docs/QA_REPORT.md', o); console.log(ok ? 'gate passed' : 'GATE NOT PASSED');
