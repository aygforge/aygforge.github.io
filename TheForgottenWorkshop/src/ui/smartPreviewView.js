// Renders the compact target preview (data from combat/smartPreview.js) as short HTML lines for the
// drag tooltip. Phase 06.1: only enemy name, HP loss, Block absorbed, lethal, mechanism result,
// Smart Salvage and resource change. Text + small markers so it stays readable at 640x360.
import { t } from '../localization/i18n.js';

const mv = (id) => t(`move.${id}`);

export function consequenceText(c) {
  switch (c.kind) {
    case 'disabled': return t('preview.consequence.disabled', { move: mv(c.move) });
    case 'damage': return t('preview.consequence.damage', { move: mv(c.move), from: c.from, to: c.to });
    case 'hits': return t('preview.consequence.hits', { move: mv(c.move), from: c.from, to: c.to });
    case 'block': return t('preview.consequence.block', { move: mv(c.move), from: c.from, to: c.to });
    case 'loseStatus': return t('preview.consequence.loseStatus', { status: t(`status.${c.status}.name`) });
    case 'vulnerable': return t('preview.consequence.vulnerable', { value: c.value });
    case 'interrupt': return t('preview.consequence.interrupt');
    case 'queueCancel': return t('preview.consequence.queueCancel', { move: mv(c.move) });
    case 'queueDelay': return t('preview.consequence.queueDelay', { move: mv(c.move) });
    case 'queueDowngrade': return t('preview.consequence.queueDowngrade', { move: mv(c.move), from: c.from, to: c.to });
    default: return '';
  }
}

/** @returns {string[]} HTML lines */
export function smartPreviewLines(sp) {
  if (!sp) return [];
  const L = [];
  L.push(`<b>${t(sp.enemy.name)}</b> <small>${Math.max(0, sp.hpAfter)}/${sp.enemy.maxHp}</small>`);
  const dmg = [];
  if (sp.hpLoss) dmg.push(t('preview.hp_loss', { n: sp.hpLoss }));
  if (sp.blockLoss) dmg.push(t('preview.block_absorb', { n: sp.blockLoss }));
  if (dmg.length) L.push(dmg.join(' · '));
  if (sp.lethal) L.push(`<span class="hot">${t('preview.lethal')}</span>`);
  const m = sp.mechanism;
  if (m) {
    L.push(`<span class="${m.to === 'disabled' ? 'hot' : 'fx'}">⚙ ${t('preview.mech_to', { mech: t(`mech.${m.mechId}.name`), state: t(`mechstate.${m.to}`) })}${m.to === 'disrupted' && m.turns ? ` (${m.turns})` : ''}</span>`);
    for (const c of m.consequences.slice(0, 2)) L.push(`<small class="${c.current ? 'hot' : 'fx'}">• ${consequenceText(c)}</small>`);
  } else if (sp.blockedNoHit) L.push(`<small class="bad">${t('preview.blocked_no_hit')}</small>`);
  else if (sp.noMechanism) L.push(`<small class="dim">${t('preview.no_mechanism')}</small>`);
  if (sp.salvage) L.push(`<span class="craft">⚒ ${sp.salvage.total >= sp.salvage.cap ? t('preview.salvage_full', { cap: sp.salvage.cap }) : t('preview.salvage', { n: sp.salvage.added, total: sp.salvage.total, cap: sp.salvage.cap })}</span>`);
  if (sp.marks) L.push(`<span class="fx">${t('preview.marks', { n: sp.marks.added })} (${sp.marks.total})</span>`);
  L.push(...playerFxLines(sp.player));
  if (sp.victory) L.push(`<span class="hot">${t('sp.victory')}</span>`);
  return L;
}

/** Lines for the player-side consequences of a previewed play (resource / Program Queue / Mechanism). */
export function playerFxLines(pl) {
  const L = [];
  if (!pl) return L;
  if (pl.blockGain > 0) L.push(`<span class="fx">+${pl.blockGain} ${t('combat.block')}</span>`);
  if (pl.resDelta) L.push(`<span class="fx">${t(`res.${pl.res}`)} ${pl.resDelta > 0 ? '+' : ''}${pl.resDelta} → ${pl.resAfter}</span>`);
  if (pl.energyDelta > 0) L.push(`<span class="fx">+${pl.energyDelta} ${t('combat.energy')}</span>`);
  for (const e of pl.programAdded || []) L.push(`<span class="fx">⏱ ${t('toast.program_set', { n: e.delay })} · ${t(`hud.program.when.${e.trigger}`)}</span>`);
  if (pl.programFired) L.push(`<span class="hot">⏱ ${t('toast.program_fired')} ×${pl.programFired}</span>`);
  if (pl.programFizzled) L.push(`<span class="bad">⏱ ${t('toast.program_fizzled')} ×${pl.programFizzled}</span>`);
  if (pl.programCancelled) L.push(`<span class="fx">⏱ ${t('toast.program_cancelled')}</span>`);
  if (pl.mechanism) L.push(`<span class="${pl.mechanism === 'jammed' ? 'bad' : 'fx'}">⚙ ${t(pl.mechanism === 'jammed' ? 'toast.mech_jammed' : 'toast.mech_running')}</span>`);
  return L;
}
