// Renders the smart target preview (data from combat/smartPreview.js) as compact HTML lines for the
// drag tooltip. Text-only + small markers so it stays readable at 640x360.
import { t } from '../localization/i18n.js';
import { getMaterial } from '../inventory/inventoryService.js';

const mv = (id) => t(`move.${id}`);
const lootText = (bundle) => bundle.map((b) => { const m = getMaterial(b.mat); return `${t(`mat.${m.type}.name`)} ${t(`quality.short.${m.quality}`)}×${b.qty}`; }).join(', ');

export function consequenceText(c) {
  switch (c.kind) {
    case 'disabled': return t('sp.fx.disabled', { move: mv(c.move) });
    case 'damage': return t('sp.fx.damage', { move: mv(c.move), from: c.from, to: c.to });
    case 'hits': return t('sp.fx.hits', { move: mv(c.move), from: c.from, to: c.to });
    case 'block': return t('sp.fx.block', { move: mv(c.move), from: c.from, to: c.to });
    case 'status': return t('sp.fx.status', { move: mv(c.move), status: t(`status.${c.status}.name`), from: c.from, to: c.to });
    case 'gain': return t('sp.fx.gain', { move: mv(c.move), resource: t(`combat.${c.resource}`), from: c.from, to: c.to });
    case 'loseStatus': return t('sp.fx.lose_status', { status: t(`status.${c.status}.name`) });
    case 'vulnerable': return t('sp.fx.vulnerable', { x: c.value });
    case 'interrupt': return t(c.current ? 'sp.fx.interrupt_now' : 'sp.fx.interrupt');
    case 'cooldown': return t('sp.fx.cooldown', { move: mv(c.move), n: c.to });
    case 'cooldownDelta': return t('sp.fx.cooldown_delta', { move: mv(c.move), n: c.value });
    case 'resourceMax': return t('sp.fx.resource_max', { resource: t(`combat.${c.resource}`), n: c.value });
    default: return '';
  }
}

/** @returns {string[]} HTML lines */
export function smartPreviewLines(sp, enemyName) {
  if (!sp) return [];
  const L = [];
  const b = sp.body;
  if (sp.kind === 'part' && sp.part) {
    const p = sp.part;
    L.push(`<b>${t(`part.${p.partId}.name`)}</b> <small>${enemyName} · ${t('sp.weak_to', { type: t(`dmgtype.${p.weak}`) })}</small>`);
    if (p.secureBlocked) L.push(`<span class="bad">${t('preview.secured')}</span>`);
    if (p.state === 'active' && (p.durabilityLoss || p.outcome === 'broken')) L.push(`${t('sp.durability', { from: p.durability, to: Math.max(0, p.durabilityAfter), max: p.maxDurability })}${p.weakHit ? ` <span class="weak">${t('preview.weak')}</span>` : ''}${p.exposedBonus ? ` <span class="weak">${t('preview.exposed')}</span>` : ''}`);
    if (p.progressGain) L.push(`${t('sp.dismantle', { from: p.progress, to: p.progressAfter, r: p.resistance })}${p.exposedBonus && !p.durabilityLoss ? ` <span class="weak">${t('preview.exposed')}</span>` : ''}`);
    if (p.outcome === 'removed') L.push(`<span class="hot">${t('preview.removes')}</span>${p.pristine ? ` <span class="pristine">★ ${t('sp.precision')}</span>` : ''}`);
    else if (p.outcome === 'broken') L.push(`<span class="hot">${t('preview.breaks')}</span>`);
    else if (p.state === 'active' && !p.progressGain) L.push(`<small>${t('sp.to_break', { n: p.toBreak })}</small>`);
    else if (p.progressGain) L.push(`<small>${t('sp.to_remove', { n: p.toRemove })}</small>`);
    const cons = p.outcome ? p.consequences : p.nextConsequences;
    if (cons.length) {
      L.push(`<small class="dim">${t(p.outcome ? (p.outcome === 'removed' ? 'sp.after_remove' : 'sp.after_break') : p.nextOutcome === 'removed' ? 'sp.if_remove' : 'sp.if_break')}</small>`);
      for (const c of cons.slice(0, 3)) L.push(`<span class="${c.current ? 'hot' : 'fx'}">• ${consequenceText(c)}${c.current ? ` <small>(${t('sp.current_intent')})</small>` : ''}</span>`);
    }
    if (p.support) L.push(`<small class="dim">${t('sp.support_no_loot')}</small>`);
    else if (p.loot.length) L.push(`<small>${t('sp.loot', { list: lootText(p.loot) })}</small>`);
    else if (!p.outcome && p.pristinePossible && p.state === 'active') L.push(`<small class="dim">${t('sp.pristine_rule')}</small>`);
    if (p.tracked && (p.outcome ? p.tracked[p.pristine ? 'pristine' : p.outcome] : true)) L.push(`<span class="craft">⚒ ${t('sp.tracked')}</span>`);
    if (b.hpLoss || b.lethal) L.push(`${t('sp.body_too', { n: b.hpLoss })}${b.lethal ? ` <span class="hot">${t('preview.lethal')}</span>` : ''}`);
  } else {
    L.push(`<b>${enemyName}</b> <small>${t('sp.hp', { from: b.hp, to: Math.max(0, b.hpAfter), max: b.maxHp })}</small>`);
    L.push(`${t('sp.damage', { n: b.hpLoss })}${b.blockLoss ? ` · ${t('sp.block_absorbs', { n: b.blockLoss })}` : ''}`);
    if (b.lethal) L.push(`<span class="hot">${t('preview.lethal')}</span>${b.quickKill ? ` · ${t('sp.quick_kill')}` : ''}${b.standardLoot ? ` · <small>${t('sp.standard_loot')}</small>` : ''}`);
  }
  // Phase 06: artisan effects of the same resolution (resource, marks, Program Queue, Mechanism)
  if (sp.kind === 'part' && sp.part && sp.part.marksAfter !== sp.part.marks) L.push(`<span class="fx">✕ ${t('hud.marks', { n: sp.part.marksAfter })}</span>`);
  L.push(...playerFxLines(sp.player));
  if (sp.others?.length) L.push(`<small>${t('sp.others', { n: sp.others.length, dmg: sp.others.reduce((n, e) => n + e.hpLoss, 0) })}</small>`);
  if (sp.victory) L.push(`<span class="hot">${t('sp.victory')}</span>`);
  return L;
}

/** Lines for the player-side consequences of a previewed play (shared by body/part/self previews). */
export function playerFxLines(pl) {
  const L = [];
  if (!pl) return L;
  if (pl.resDelta) L.push(`<span class="fx">${t(`res.${pl.res}`)} ${pl.resDelta > 0 ? '+' : ''}${pl.resDelta} → ${pl.resAfter}</span>`);
  for (const e of pl.programAdded || []) L.push(`<span class="fx">⏱ ${t('toast.program_set', { n: e.delay })} · ${t(`hud.program.when.${e.trigger}`)}</span>`);
  if (pl.programFired) L.push(`<span class="hot">⏱ ${t('toast.program_fired')} ×${pl.programFired}</span>`);
  if (pl.programFizzled) L.push(`<span class="bad">⏱ ${t('toast.program_fizzled')} ×${pl.programFizzled}</span>`);
  if (pl.programCancelled) L.push(`<span class="fx">⏱ ${t('toast.program_cancelled')}</span>`);
  if (pl.mechanism) L.push(`<span class="${pl.mechanism === 'jammed' ? 'bad' : 'fx'}">⚙ ${t(pl.mechanism === 'jammed' ? 'toast.mech_jammed' : 'toast.mech_running')}</span>`);
  return L;
}
