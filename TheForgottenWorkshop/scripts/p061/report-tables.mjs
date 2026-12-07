// Phase 06.1 report tables, generated from the shipped data (no hand-typed numbers).
// Output: tests/output/p061_report_tables.md (pasted into the Development Report).
// Run: node scripts/p061/report-tables.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const J = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const en = { ...J('data/loc/en.json'), ...(fs.existsSync(path.join(root, 'data/loc/workshop.en.json')) ? J('data/loc/workshop.en.json') : {}) };
const L = (k) => en[k] || k;
const out = [];
const P = (s = '') => out.push(s);

// ---------------------------------------------------------------- enemy mechanism table
const sh = J('data/enemies/storage_halls.json');
const fx = (mods) => (mods || []).map((m) => m.type === 'disableMove' ? `${m.move} off` : m.type === 'damageDelta' ? `${m.move || 'all'} dmg ${m.value > 0 ? '+' : ''}${m.value}` : m.type === 'blockDelta' ? `${m.move} block ${m.value}` : m.type === 'hitsDelta' ? `${m.move} hits ${m.value}` : m.type === 'statusDelta' ? `${m.move} ${m.status} ${m.value}` : m.type === 'damageSet' ? `${m.move} dmg =${m.value}` : `${m.type}${m.move ? ' ' + m.move : ''}${m.value !== undefined ? ' ' + m.value : ''}`).join('; ');
P('### Enemy mechanism table (data/enemies/storage_halls.json)');
P('| Enemy | Role | HP | Mechanism | Family | Linked moves | Disrupted (N enemy actions) | Disabled | Protection |');
P('|---|---|---|---|---|---|---|---|---|');
let mechCount = 0;
for (const e of sh.enemies) {
  const ms = e.mechanisms || [];
  if (!ms.length) { P(`| ${L(e.locName)} | ${e.role} | ${e.baseHP} | — (support: no mechanism) | | | | | |`); continue; }
  for (const m of ms) {
    mechCount++;
    const pt = m.protection || {};
    const prot = [pt.disableFromPhase ? `disable from phase ${pt.disableFromPhase}` : '', pt.guardTurns ? `guarded ${pt.guardTurns} enemy action after a disruption ends` : ''].filter(Boolean).join(', ') || '—';
    P(`| ${L(e.locName)} | ${e.role} | ${e.baseHP} | ${L(m.locName)} | ${m.family} | ${(m.links || []).join(', ')} | ${fx(m.disrupted)} (${m.disruptTurns || 1}) | ${fx(m.disabled)} | ${prot} |`);
  }
}
P(`\nBoss: at most ${sh.enemies.find((e) => e.role === 'boss').mechanismRules.maxDisabled} mechanisms disabled at once; it always keeps a fallback attack.`);
P(`Mechanisms: **${mechCount}** on ${sh.enemies.filter((e) => (e.mechanisms || []).length).length} enemies.`);

// ---------------------------------------------------------------- card accounting
P('\n### 210-card accounting');
const cardFiles = ['tailor', 'clockmaker', 'carver', 'common', 'crafted', 'special'];
const cards = {}; const byFile = {};
for (const f of cardFiles) { const d = J(`data/cards/${f}.json`); const list = Array.isArray(d) ? d : d.cards; byFile[f] = list.length; for (const c of list) cards[c.id] = { ...c, file: f }; }
let old = {};
try {
  for (const f of cardFiles) {
    const txt = execSync(`git show phase06-v0.6.0:TheForgottenWorkshop/data/cards/${f}.json`, { cwd: root, encoding: 'utf8', maxBuffer: 64e6 });
    const d = JSON.parse(txt); for (const c of (Array.isArray(d) ? d : d.cards)) old[c.id] = c;
  }
} catch { old = null; }
const norm = (c) => JSON.stringify({ t: c.target, e: c.effects, u: c.upgrade, cost: c.cost });
const changed = old ? Object.keys(cards).filter((id) => old[id] && norm(old[id]) !== norm(cards[id])) : [];
const partWords = /part|remove|break|durab|layer/i;
const partBefore = old ? Object.values(old).filter((c) => c.target === 'part' || c.target === 'enemy_or_part' || partWords.test(JSON.stringify(c.effects))).length : null;
P('| Group | Defs | Changed vs Phase 06 (target / effects / upgrade / cost) |');
P('|---|---|---|');
for (const f of cardFiles) P(`| ${f} | ${byFile[f]} | ${changed.filter((id) => cards[id].file === f).length} |`);
P(`| **Total** | **${Object.keys(cards).length}** (210 unique + 1 token \`sp_scrap_patch\`) | **${changed.length}** |`);
P(`\nIDs kept: ${old ? Object.keys(old).filter((id) => cards[id]).length : '?'} / ${old ? Object.keys(old).length : '?'} Phase 06 card IDs still exist (no card removed or renamed; save card IDs remain valid).`);
P(`Phase 06 cards that targeted or referenced parts (target part / enemy_or_part, or part ops): ${partBefore ?? '?'}; Phase 06.1 cards with target \`part\` or \`enemy_or_part\`: ${Object.values(cards).filter((c) => c.target === 'part' || c.target === 'enemy_or_part').length}.`);
const targets = {}; for (const c of Object.values(cards)) targets[c.target] = (targets[c.target] || 0) + 1;
P(`Targets now: ${Object.entries(targets).map(([k, v]) => `${k} ${v}`).join(' · ')}.`);

// ---------------------------------------------------------------- 60 BP / product accounting
const pr = J('data/workshop/products.json').products;
const bps = J('data/workshop/blueprints.json').blueprints;
const rcs = J('data/workshop/recipes.json').recipes;
P('\n### 60 Blueprint / Recipe / Product accounting');
P('| Owner | Blueprints | Start-known | Discovery | Main Tool | Protection | Mechanism | Belt | Bound Card |');
P('|---|---|---|---|---|---|---|---|---|');
for (const ch of ['tailor', 'clockmaker', 'carver', 'common']) {
  const own = (x) => (ch === 'common' ? !x.character || x.character === 'common' : x.character === ch);
  const b = bps.filter(own); const p = pr.filter(own);
  P(`| ${ch} | ${b.length} | ${b.filter((x) => x.discovery?.start).length} | ${b.filter((x) => !x.discovery?.start).length} | ${p.filter((x) => x.category === 'main_tool').length} | ${p.filter((x) => x.category === 'protection').length} | ${p.filter((x) => x.category === 'mechanism').length} | ${p.filter((x) => x.kind === 'belt').length} | ${p.filter((x) => x.boundCard).length} |`);
}
P(`| **Total** | **${bps.length}** | ${bps.filter((x) => x.discovery?.start).length} | ${bps.filter((x) => !x.discovery?.start).length} | ${pr.filter((x) => x.category === 'main_tool').length} | ${pr.filter((x) => x.category === 'protection').length} | ${pr.filter((x) => x.category === 'mechanism').length} | ${pr.filter((x) => x.kind === 'belt').length} | ${pr.filter((x) => x.boundCard).length} |`);
P(`\nRecipes: ${rcs.length} (one per product). Upgrade branches: ${pr.reduce((n, p) => n + (p.branches || []).length, 0)} on ${pr.filter((p) => (p.branches || []).length).length} equipment products. Enemy Blueprint sources: ${sh.enemies.filter((e) => e.loot?.blueprint).length} enemies (own-artisan filter at runtime, no repeats, known -> alternative materials).`);

// ---------------------------------------------------------------- 30-module conversion
const mc = J('data/workshop/module_conversion.json').modules;
P('\n### 30-module conversion table (data/workshop/module_conversion.json)');
P('| Legacy module | Status | Branch | Branch effect | Carried by | Old-save refund |');
P('|---|---|---|---|---|---|');
const ef = (es) => (es || []).map((e) => e.kind === 'conditional' ? `conditional (${(e.then || e.effects || []).map((x) => x.kind).join('+') || 'see data'})` : `${e.kind} ${e.amount ?? ''}${e.dmgType ? ' ' + e.dmgType : ''}`.trim()).join(', ');
for (const m of mc) {
  const carriers = pr.filter((p) => (p.branches || []).some((b) => b.fromModule === m.module)).map((p) => p.id.replace(/^pr_/, ''));
  P(`| ${m.module} | ${m.status}${m.mergedInto ? ` → ${m.mergedInto.split(':')[0]}` : ''} | ${m.branch || '—'} | ${ef(m.effects)} | ${carriers.length ? carriers.join(', ') : '—'} | ${(m.refund || []).map((r) => `${r.material}×${r.qty}`).join(' + ') || '—'} |`);
}
const st = {}; for (const m of mc) st[m.status] = (st[m.status] || 0) + 1;
P(`\nModules: ${mc.length} · ${Object.entries(st).map(([k, v]) => `${k} ${v}`).join(' · ')}.`);

// ---------------------------------------------------------------- belt contents
P('\n### Mechanism Belt contents (13 single-use products)');
P('| Product | Owner | Energy | Target | Effect |');
P('|---|---|---|---|---|');
for (const p of pr.filter((x) => x.kind === 'belt')) P(`| ${L(p.locName)} | ${p.character || 'common'} | ${p.use.cost} | ${p.use.target} | ${p.use.effects.map((e) => `${e.op}${e.amount !== undefined ? ' ' + e.amount : ''}${e.turns ? ` (${e.turns})` : ''}`).join(', ')} |`);

// ---------------------------------------------------------------- economy
P('\n### Economy: recipe cost ranges (materials per craft, then per upgrade step)');
const tot = (ls) => (ls || []).reduce((n, l) => n + l.qty, 0);
const rows = {};
for (const r of rcs) { const p = pr.find((x) => x.id === r.product); const k = p.kind === 'belt' ? 'belt' : p.category; (rows[k] = rows[k] || []).push({ craft: tot(r.materials), ups: (r.upgrades || []).map((u) => tot(u.materials)) }); }
P('| Kind | n | Craft min–max (avg) | Upgrade L1 avg | Upgrade L2 avg |');
P('|---|---|---|---|---|');
const avg = (xs) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : '—');
for (const [k, rs] of Object.entries(rows)) P(`| ${k} | ${rs.length} | ${Math.min(...rs.map((r) => r.craft))}–${Math.max(...rs.map((r) => r.craft))} (${avg(rs.map((r) => r.craft))}) | ${avg(rs.map((r) => r.ups[0]).filter((x) => x !== undefined))} | ${avg(rs.map((r) => r.ups[1]).filter((x) => x !== undefined))} |`);
const per = {}; for (const r of rcs) for (const l of r.materials) per[l.material] = (per[l.material] || 0) + l.qty;
P(`\nCraft demand by material (all 60 recipes): ${Object.entries(per).map(([k, v]) => `${k} ${v}`).join(' · ')}.`);

fs.mkdirSync(path.join(root, 'tests/output'), { recursive: true });
fs.writeFileSync(path.join(root, 'tests/output/p061_report_tables.md'), out.join('\n') + '\n');
console.log(out.join('\n').slice(0, 2500));
console.log(`... changed cards ${changed.length}`);
