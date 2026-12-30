import { html } from '../html.js';
import { t, num, full, signed } from '../../i18n/index.js';
import { ico, btn, pips, bar, n0, moduleEffect, incidentName, incidentText, objectiveText, objectiveIcon, keyLabel } from '../components.js';
import { contractOf } from '../../core/contractView.js';
import { projectAll, previewTrim, reserveCap, shieldCap, hasFlag } from '../../core/solver.js';
import * as eco from '../../core/economy.js';
import { objectiveStatus, objectivesMet } from '../../core/progression.js';
import { forecast, activeIncident } from '../../core/incidents.js';
import { resonanceOdds } from '../../core/odds.js';
import { MODULE_BRANCHES } from '../../data/modules.js';
import { TIER_FACTORS, RULES } from '../../data/tiers.js';
import { DISPLAY_GATES, GATE_LETTERS } from '../../render/ringGeometry.js';
import { RING_IDS } from '../../data/glyphs.js';
import { BARKS } from '../../i18n/narrative.js';
import { RESONANCE_ART } from '../../render/sprites.js';

export const candidates = (app) => { const { run } = app.state; const { trim } = app.ui; return trim ? previewTrim(run, trim.ring, trim.dir) : projectAll(run); };
const needE = (run, cost) => (run.energy >= cost ? null : t('why.energy', { n: num(cost - run.energy) }));

function header(app, run, c) {
  const list = objectiveStatus(run); const e = list.find((o) => o.type === 'energy'); const s = app.state.settings;
  return html`<header class="hdr">
    <div class="brand">REACTOR <b>13</b></div>
    <div class="hdr-title"><small>${c.stress ? t('mastery.title') : `${c.chapter}. ${t(`chapter.${c.chapter}`)}`}</small><strong>${t(`c.${c.id}`)}</strong>${run.modifier ? html`<em class="mod-tag">${ico('mm', run.modifier, { size: 1.1 })}${t(`mm.${run.modifier}`)}</em>` : ''}</div>
    <div class="track" role="img" aria-label="${t('hud.pulse', { a: run.turn, b: c.maxPulses })}">
      <div class="track-label"><span>${t('hud.pulse', { a: run.turn, b: c.maxPulses })}</span>${e ? html`<span>${t('hud.delivered', { a: num(run.generated), b: num(e.value) })}</span>` : html`<span>${t('hud.best', { a: num(app.state.career.stress.best) })}</span>`}</div>
      <div class="pulses">${c.maxPulses <= 48 ? Array.from({ length: c.maxPulses }, (_, i) => html`<b class="${i < run.turn ? 'done' : ''} ${i === c.minPulses - 1 ? 'min' : ''} ${c.incidents.some((x) => x.at === i + 1) && i >= run.turn && forecast(run).some((f) => f.at === i + 1) ? 'inc' : ''}"></b>`) : bar(run.turn, c.maxPulses, 'plain')}</div>
    </div>
    ${btn('open', t('nav.glossary'), { args: { modal: 'glossary' }, cls: 'flat', icon: ico('tool', 'book', { size: 1.2 }) })}
    ${btn('open', t('nav.pause'), { args: { modal: 'pause' }, cls: 'flat', icon: ico('tool', 'pause', { size: 1.2 }), tip: s.muted ? t('set.muted') : undefined })}
  </header>`;
}
function meter(label, icon, value, max, cls, ghost, tip) {
  return html`<div class="meter" data-tip="${tip}" tabindex="0"><div class="meter-row">${ico('tool', icon, { size: 1.15 })}<span>${label}</span><strong>${value}<small> / ${max}</small>${ghost !== undefined && ghost !== value ? html`<em class="ghost">→ ${ghost}</em>` : ''}</strong></div>${bar(value, max, cls, ghost)}</div>`;
}
function left(app, run, c) {
  const list = objectiveStatus(run); const e = list.find((o) => o.type === 'energy'); const fc = forecast(run); const g = app.ui.hover >= 0 && run.phase === 'SELECT' && app.ui.revealed ? candidates(app)[app.ui.hover].after : null;
  return html`<aside class="side left" aria-label="${t('hud.instruments')}">
    <section class="plate energy" data-anchor="energy">
      <h2>${t('res.energy')}</h2>
      <div class="energy-num" id="energyNum" title="${full(run.energy)}">${num(run.energy)}</div>
      ${run.last && app.ui.delta ? html`<span class="delta" data-key="d${run.turn}">${signed(run.last.generated, num)}</span>` : ''}
      ${e ? html`<div class="target"><span>${t('hud.target')}</span><span>${n0(run.generated)} / ${n0(e.value)}</span></div>${bar(run.generated, e.value, 'power', g?.generated)}` : html`<div class="target"><span>${t('hud.generated')}</span><span>${n0(run.generated)}</span></div>`}
    </section>
    <section class="plate heat" data-anchor="heat" data-tip="${t('tip.heat')}" tabindex="0">
      <canvas id="gauge" data-key="gauge" role="img" aria-label="${t('res.heat')} ${run.heat} / 120"></canvas>
      <div class="heat-num ${run.heat >= 100 ? 'crit' : run.heat >= 70 ? 'warn' : ''}"><small>${t('res.heat')}</small><strong>${run.heat}</strong>${g && g.heat !== run.heat ? html`<em class="ghost">→ ${g.heat}</em>` : html`<em class="ghost dim">${t('hud.limit', { n: RULES.heatCritical })}</em>`}</div>
    </section>
    <section class="plate meters">
      ${meter(t('res.integrity'), 'integrity', run.integrity, run.maxIntegrity, run.integrity < RULES.lowIntegrity ? 'crit' : 'ok', g?.integrity, t('tip.integrity'))}
      ${meter(t('res.shield'), 'shield', run.shield, shieldCap(run), 'shield', g?.shield, t('tip.shield'))}
      ${meter(t('res.reserve'), 'reserve', run.reserve, reserveCap(run), 'reserve', g?.reserve, t('tip.reserve'))}
      <div class="meter" data-tip="${t('tip.telemetry')}" tabindex="0"><div class="meter-row">${ico('tool', 'telemetry', { size: 1.15, color: '#ADA1FF' })}<span>${t('res.telemetry')}</span><strong>${run.telemetry}${g && g.telemetry !== run.telemetry ? html`<em class="ghost">→ ${g.telemetry}</em>` : ''}</strong></div></div>
    </section>
    <section class="plate goals"><h2>${t('hud.objectives')}</h2><ul>${list.map((o) => html`<li class="${o.done ? 'done' : ''}">${objectiveIcon(o.type)}<span>${objectiveText(o)}</span><b>${o.done ? ico('tool', 'check', { size: 1, color: '#54E4D3' }) : html`${num(Math.min(o.current, o.value))}`}</b></li>`)}</ul></section>
    <section class="plate forecast" data-anchor="forecast"><h2>${t('hud.forecast')}</h2>${fc.length ? fc.map((f) => html`<div class="fc ${f.inPulses === 1 ? 'now' : ''}" data-key="fc${f.at}">${ico('inc', f.id, { size: 2 })}<div><strong>${incidentName(f)}</strong><small>${incidentText(f)}</small></div><b>${f.inPulses === 1 ? t('hud.next') : t('hud.in', { n: f.inPulses })}</b></div>`) : html`<p class="quiet">${t('hud.clear')}</p>`}</section>
  </aside>`;
}
function breakdown(o) {
  const x = (v) => full(Math.round(v * 100) / 100); const h = o.heatParts;
  return html`<div class="eq"><span>(${o.flatParts.base}${o.flatParts.glyphs ? ` + ${o.flatParts.glyphs}` : ''}${o.flatParts.bonus ? ` + ${o.flatParts.bonus}` : ''}${o.flatParts.resonance ? ` + ${o.flatParts.resonance}` : ''}) × ${x(o.amp)} × ${num(o.mult.tier)}${o.mult.environment !== 1 ? ` × ${x(o.mult.environment)}` : ''}${o.mult.damage !== 1 ? ` × ${x(o.mult.damage)}` : ''}${o.mult.vent !== 1 ? ` × ${x(o.mult.vent)}` : ''} = ${full(o.generated)} E</span>
    <span>${t('res.heat')}: ${h.base} ${Object.entries(h).filter(([k, v]) => k !== 'base' && v).map(([, v]) => (v > 0 ? `+ ${v}` : `− ${-v}`)).join(' ')} = ${signed(o.heatDelta)}</span></div>`;
}
function card(app, run, o, i) {
  const inc = activeIncident(run); const s = app.state.settings; const pos = DISPLAY_GATES.indexOf(i) + 1; const a = o.after; const lines = [];
  if (o.thermalDamage) lines.push(['crit', t('card.overheat', { n: o.thermalDamage })]);
  if (inc?.shock) lines.push([o.shockDamage ? 'crit' : 'good', o.shockDamage ? t('card.shock', { a: o.absorbed, b: o.shockDamage }) : t('card.absorbed', { n: o.absorbed })]);
  if (inc && !inc.shock) lines.push(['note', `${t(`inc.${inc.effectId ?? inc.id}`)}: ${incidentText(inc)}`]);
  if (o.fatal) lines.unshift(['crit', t('card.fatal')]);
  const chips = [['reserve', a.reserve - run.reserve, 'reserve'], ['shield', a.shield - run.shield, 'shield'], ['telemetry', o.telemetryGain, 'telemetry']].filter(([, v]) => v);
  const label = `${t('card.gate', { g: GATE_LETTERS[i] })}. ${o.triple.map((g) => t(`glyph.${g}`)).join(', ')}. ${signed(o.generated)} ${t('res.energy')}, ${signed(a.heat - run.heat)} ${t('res.heat')}. ${o.resonance ? t(`res.${o.resonance}`) : ''} ${lines.map((l) => l[1]).join('. ')}`;
  return html`<button type="button" class="card ${app.ui.hover === i ? 'hover' : ''} ${o.resonance ? 'reso' : ''}" data-act="commit" data-gate="${i}" data-key="g${i}" data-hover="${i}" aria-label="${label}" ${app.ui.trim ? html`aria-disabled="true" data-why="${t('why.trimPreview')}"` : ''}>
    <span class="card-head"><b class="gate">${GATE_LETTERS[i]}</b><span class="tri">${o.triple.map((g, r) => html`<span class="g" data-g="${g}">${ico('glyph', g, { size: 1.75, state: 'active' })}<small>${t(`ring.${RING_IDS[r]}`)}</small></span>`)}</span><kbd>${keyLabel(s.keys[`gate${pos}`])}</kbd></span>
    <span class="card-main"><span class="e">${signed(o.generated, num)}<small>E</small></span><span class="h ${a.heat >= 85 ? 'warn' : ''}">${ico('tool', 'heat', { size: 1.2, color: '#F0A65A' })}<b>${signed(a.heat - run.heat)}</b><small>${t('card.heatTo', { n: a.heat })}</small></span></span>
    <span class="chips">${o.resonance ? html`<em class="reso-tag" style="--c:${RESONANCE_ART[o.resonance].color}">${ico('res', o.resonance, { size: 1.35 })}${t(`res.${o.resonance}`)}</em>` : ''}${chips.map(([k, v, icon]) => html`<em class="chip ${k}" title="${t(`res.${k}`)}">${ico('tool', icon, { size: 1 })}${signed(v)}</em>`)}</span>
    ${lines.length ? html`<span class="card-lines">${lines.map(([c, x]) => html`<span class="${c}">${x}</span>`)}</span>` : ''}
    ${s.showBreakdown ? breakdown(o) : ''}
  </button>`;
}
const spark = (all) => { const last = all.slice(-24); const top = Math.max(...last, 1); return last.map((v) => html`<b style="height:${Math.max(6, Math.round((100 * v) / top))}%" title="${full(v)} E"></b>`); };
function tray(app, run) {
  if (run.phase === 'SELECT' && !app.ui.revealed) return html`<div class="tray scanning" data-key="scan">${DISPLAY_GATES.map((i) => html`<div class="card ghosted"><b class="gate">${GATE_LETTERS[i]}</b><span>${t('hud.aligning')}</span></div>`)}</div>`;
  if (run.phase === 'SELECT') { const list = candidates(app); return html`<div class="tray" data-key="cards" data-anchor="tray" role="group" aria-label="${t('hud.choose')}">${DISPLAY_GATES.map((i) => card(app, run, list[i], i))}</div>`; }
  const o = run.last; const odds = hasFlag(run.tech, 'archive') ? resonanceOdds(run).slice(0, 3) : null; const met = objectivesMet(run);
  return html`<div class="tray prep" data-key="prep">
    <div class="ledger">${o ? html`<small>${t('hud.last', { g: GATE_LETTERS[o.gate] })}</small><div class="ledger-row"><span class="tri">${o.triple.map((g) => ico('glyph', g, { size: 1.6 }))}</span><strong class="e">${signed(o.generated, num)} E</strong><span class="${o.heatDelta > 0 ? 'warnc' : 'good'}">${signed(o.after.heat - (run.heatHistory.at(-2) ?? contractOf(run).startHeat))} ${t('res.heat')}</span>${o.resonance ? html`<em class="reso-tag" style="--c:${RESONANCE_ART[o.resonance].color}">${ico('res', o.resonance, { size: 1.3 })}${t(`res.${o.resonance}`)}</em>` : ''}${o.thermalDamage + o.shockDamage ? html`<span class="crit">${t('card.lost', { n: o.thermalDamage + o.shockDamage })}</span>` : ''}</div>` : html`<small>${t('hud.ready')}</small><p>${t('hud.readyText')}</p>`}
      ${run.history.length > 1 ? html`<div class="spark" role="img" aria-label="${t('end.chart')}">${spark(run.history)}</div>` : ''}
      ${odds ? html`<div class="odds"><small>${t('hud.odds')}</small>${odds.map((x) => html`<span>${ico('res', x.id, { size: 1.1 })}${t(`res.${x.id}`)} <b>${t('unit.pct', { n: Math.round(x.p * 100) })}</b></span>`)}</div>` : ''}</div>
    <div class="orion"><small>ORION</small><p>${t(app.ui.bark ?? `bark.idle.${run.turn % BARKS.idle.length}`)}</p></div>
    ${met ? html`<div class="finish" data-anchor="finish"><strong>${t('hud.met')}</strong>${btn('finish', t('hud.finish'), { cls: 'primary', icon: ico('tool', 'check', { size: 1.2, color: '#0B1218' }) })}<small>${t('hud.metText')}</small></div>` : ''}
  </div>`;
}
function shop(app, run, c) {
  const inPrep = run.phase === 'PREP'; const phaseWhy = inPrep ? null : t('why.prep'); const tc = eco.tierCost(run); const list = eco.availableModules(run); const f = app.ui.shopFilter;
  const branches = MODULE_BRANCHES.filter((b) => list.some((m) => m.branch === b)); const shown = list.length > 8 && branches.includes(f) ? branches.filter((b) => b === f) : branches;
  return html`<aside class="side right" aria-label="${t('shop.title')}">
    <section class="plate tier" data-anchor="tier"><h2>${t('shop.tier')}</h2><div class="tier-row">${ico('tier', run.tier, { size: 3 })}<div><strong>${t(`tier.${run.tier}`)}</strong><small>${t('shop.tierMult', { n: full(TIER_FACTORS[run.tier - 1]) })}</small></div></div>
      ${tc === null ? html`<p class="quiet">${t('shop.tierMax')}</p>` : btn('tier', html`${t('shop.upgrade', { n: run.tier + 1 })} <small>${t('shop.mult', { n: full(TIER_FACTORS[run.tier]) })}</small><b class="cost">${num(tc)} E</b>`, { cls: `buy ${inPrep && run.energy >= tc ? 'can' : ''}`, why: phaseWhy ?? needE(run, tc) })}</section>
    <section class="plate shop" data-anchor="shop"><h2>${t('shop.title')}</h2>
      ${list.length > 8 ? html`<div class="filters" role="group" aria-label="${t('shop.filter')}">${[null, ...branches].map((b) => html`<button type="button" data-act="filter" data-branch="${b ?? ''}" class="chipbtn" aria-pressed="${String((b ?? null) === (branches.includes(f) ? f : null))}">${b ? t(`branch.${b}`) : t('shop.all')}</button>`)}</div>` : ''}
      <div class="scroll" data-key="shoplist" tabindex="-1">${shown.map((b) => html`<h3 data-key="b-${b}">${t(`branch.${b}`)}</h3>${list.filter((m) => m.branch === b).map((m) => {
        const r = run.ranks[m.id] ?? 0; const cost = eco.moduleCost(run, m.id); const why = cost === null ? t('why.rankMax') : phaseWhy ?? needE(run, cost); const permit = eco.hasPermit(run.tech, m.id);
        return html`<button type="button" class="module ${!why ? 'can' : ''} ${cost === null ? 'maxed' : ''}" data-act="buy" data-id="${m.id}" data-key="m-${m.id}" ${why ? html`aria-disabled="true" data-why="${why}" data-tip="${why}"` : ''}>${ico('mod', m.id, { size: 2.3, state: r ? 'active' : 'normal' })}<span class="mod-body"><span class="mod-name">${t(`mod.${m.id}`)} ${pips(r, m.max)}</span><span class="mod-fx">${r ? html`<span>${moduleEffect(m.id, r)}</span>` : ''}${cost !== null ? html`<span class="nextfx">${r ? '→ ' : ''}${moduleEffect(m.id, r + 1)}</span>` : ''}</span></span><b class="cost">${cost === null ? t('shop.max') : html`${num(cost)}<small> E</small>`}${permit && cost !== null ? html`<small class="permit">${t('shop.permit')}</small>` : ''}</b></button>`;
      })}`)}</div></section>
  </aside>`;
}
function commands(app, run) {
  const s = app.state.settings; const prep = run.phase === 'PREP'; const P = prep ? null : t('why.prep'); const k = s.keys; const heldName = run.held ? t(`ring.${RING_IDS[run.held.ring]}`) : null;
  const cell = (act, tool, label, sub, why, opt = {}) => btn(act, html`<b>${label}</b><small>${sub}</small>`, { cls: `cmd ${opt.on ? 'on' : ''}`, why, icon: ico('tool', tool, { size: 1.9, state: why && !opt.on ? 'disabled' : 'normal', color: opt.color }), tip: `${opt.tip} [${keyLabel(k[opt.key])}]`, key: `c-${act}`, pressed: opt.on });
  const R = (n) => (run.reserve >= n ? null : t('why.reserve', { n }));
  const items = [cell('vent', 'vent', t('cmd.vent'), run.ventCd ? t('cmd.cooldown', { n: run.ventCd }) : t('cmd.ventSub', { n: eco.ventAmount(run) }), P ?? (run.ventCd ? t('why.vent', { n: run.ventCd }) : run.heat === 0 ? t('why.cold') : null), { key: 'vent', on: run.vent, color: '#93E28C', tip: t('tip.vent', { n: eco.ventAmount(run) }) })];
  if (eco.toolUnlocked(run, 'boost')) items.push(cell('boost', 'boost', t('cmd.boost'), t('cmd.reserve', { n: RULES.boostCost }), run.boost ? t('why.boostOn') : P ?? R(RULES.boostCost), { key: 'boost', on: run.boost, color: '#FFB84A', tip: t('tip.boost') }));
  if (eco.toolUnlocked(run, 'hold')) items.push(cell('hold', 'hold', run.held ? t('cmd.held', { r: heldName }) : t('cmd.hold'), run.held ? t('cmd.release') : t('cmd.reserve', { n: eco.holdCost(run) }), P ?? (run.held ? null : R(eco.holdCost(run))), { key: 'hold', on: Boolean(run.held), color: '#D9B57C', tip: t('tip.hold') }));
  const after = [];
  if (eco.toolUnlocked(run, 'trim')) after.push(cell('trim', 'trim', t('cmd.trim'), t('cmd.reserve', { n: eco.trimCost(run) }), prep || !app.ui.revealed ? t('why.select') : run.trimUsed ? t('why.trimUsed') : R(eco.trimCost(run)), { key: 'trim', on: Boolean(app.ui.trim), color: '#D9B57C', tip: t('tip.trim') }));
  if (eco.toolUnlocked(run, 'fit')) after.push(cell('workshop', 'workshop', t('cmd.workshop'), t('cmd.fits', { a: run.rings.reduce((a, r) => a + r.fits, 0) }), P, { key: 'workshop', color: '#D8CCB8', tip: t('tip.workshop') }));
  const pc = eco.patchCost(run);
  after.push(cell('patch', 'patch', t('cmd.patch'), t('cmd.patchSub', { a: num(pc), b: RULES.patchMax - run.patches }), P ?? (run.patches >= RULES.patchMax ? t('why.patchMax') : run.integrity >= run.maxIntegrity ? t('why.full') : needE(run, pc)), { key: 'patch', color: '#80B7FF', tip: t('tip.patch', { n: eco.patchAmount(run) }) }));
  return html`<footer class="cmds" data-anchor="cmds"><div class="cmd-group">${items}</div>
    <button type="button" class="pulse ${prep ? 'ready' : ''}" data-act="scan" data-key="pulse" data-anchor="pulse" ${prep ? '' : html`aria-disabled="true" data-why="${t('why.choose')}"`}><strong>${prep ? t('cmd.pulse') : t('cmd.choose')}</strong><small>${prep ? keyLabel(k.scan) : `${keyLabel(k.gate1)} / ${keyLabel(k.gate2)} / ${keyLabel(k.gate3)}`}</small></button>
    <div class="cmd-group">${after}</div>${app.ui.popover === 'hold' ? holdPop(run) : app.ui.popover === 'trim' ? trimPop(app, run) : ''}</footer>`;
}
const holdPop = (run) => html`<div class="pop hold" role="dialog" aria-label="${t('cmd.hold')}"><p>${t('pop.hold')}</p><div class="row">${RING_IDS.map((r, i) => btn('holdRing', t(`ring.${r}`), { args: { ring: i } }))}${btn('closePop', t('ui.cancel'), { cls: 'flat' })}</div><small>${activeIncident(run)?.noise ? t('inc.phase_noise.d') : t('pop.holdHint')}</small></div>`;
const trimPop = (app, run) => { const sel = app.ui.trim; return html`<div class="pop trim" role="dialog" aria-label="${t('cmd.trim')}"><p>${t('pop.trim')}</p>${RING_IDS.map((r, i) => html`<div class="row"><span>${t(`ring.${r}`)}</span>${[-1, 1].map((d) => btn('trimSel', d < 0 ? t('pop.ccw') : t('pop.cw'), { args: { ring: i, dir: d }, pressed: Boolean(sel && sel.ring === i && sel.dir === d) }))}</div>`)}<div class="row">${btn('trimApply', t('pop.apply', { n: eco.trimCost(run) }), { cls: 'primary', why: sel ? null : t('why.trimPick') })}${btn('closePop', t('ui.cancel'), { cls: 'flat' })}</div></div>`; };

export function reactorScreen(app) {
  const { run } = app.state; const c = contractOf(run);
  return html`<div class="reactor phase-${run.phase.toLowerCase()}" data-key="reactor">${header(app, run, c)}${left(app, run, c)}<main class="center"><div class="stage-slot" id="stageSlot" data-key="slot"></div>${tray(app, run)}</main>${shop(app, run, c)}${commands(app, run)}</div>`;
}
