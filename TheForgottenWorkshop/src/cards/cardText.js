// Card/intent text is DERIVED from effect parameters so TR/EN text can never drift from data.
import { t } from '../localization/i18n.js';
import { effectiveDef } from './cardRegistry.js';

const dmgType = (ty) => t(`dmgtype.${ty || 'neutral'}`);
const statusName = (id) => t(`status.${id}.name`);
const helperName = (id) => t(`helper.${id}.name`);
// Phase 06: a card's resource is its owner's (Thread / Wind-Up / Sharpness); shared cards say "resource".
const OWNER_RES = { tailor: 'thread', clockmaker: 'windup', carver: 'sharpness' };
const resName = (id) => t(id ? `res.${id}` : 'res.generic');
const keen = (txt, e) => (e.keen ? `${txt} ${t('fx.keen')}` : txt);

/** Text of a derived amount: "{n} per X" or "{add}, +{n} per X". */
function fromText(kind, e, extra = {}, res = null) {
  const f = e.amountFrom;
  const src = t(`fx.src.${f.source}`, { res: resName(res) });
  return t(f.add ? `fx.${kind}_from_add` : `fx.${kind}_from`, { n: f.mult ?? 1, add: f.add || 0, src, ...extra });
}

function condText(c, res) {
  if (c.helper !== undefined) return t(c.helper ? 'fx.cond.helper' : 'fx.cond.no_helper', { helper: helperName('stitch_doll') });
  if (c.threadMin !== undefined) return t('fx.cond.res_min', { n: c.threadMin, res: resName('thread') });
  if (c.resMin !== undefined) return t('fx.cond.res_min', { n: c.resMin, res: resName(res) });
  if (c.playedMin !== undefined) return t('fx.cond.combo', { n: c.playedMin });
  if (c.mechanism !== undefined) return t(`fx.cond.mech_${c.mechanism}`);
  if (c.programMin !== undefined) return t('fx.cond.program_min', { n: c.programMin });
  if (c.marked !== undefined) return t(c.marked ? 'fx.cond.marked' : 'fx.cond.unmarked');
  if (c.exposed !== undefined) return t('fx.cond.exposed');
  if (c.blockMin !== undefined) return t('fx.cond.block_min', { n: c.blockMin });
  return '?';
}

function programText(e, mods, res) {
  const body = describeEffects(e.effects, null, null, res).join(' ');
  const when = e.trigger === 'turn_end'
    ? t(e.delay > 1 ? 'fx.program.end_n' : 'fx.program.end_1', { n: e.delay })
    : t(e.delay > 1 ? 'fx.program.start_n' : 'fx.program.start_1', { n: e.delay });
  const fb = e.fallback === 'front' ? t('fx.program.fb_front') : e.fallback === 'body' ? t('fx.program.fb_body') : t('fx.program.fb_fizzle');
  const refund = e.refund ? ' ' + t('fx.program.refund', { n: e.refund, res: resName(res) }) : '';
  const targeted = e.effects.some((x) => ['damage', 'dismantle', 'applyStatus', 'loosenPart', 'exposePart', 'markPart'].includes(x.op) && !x.target);
  return t('fx.program', { when, text: body }) + (targeted ? ' ' + fb + refund : '');
}

/** mods: { attackBonus, attackMult } shown live in hand (Taut/Slack) — optional. */
export function describeEffects(effects, mods = null, cardTarget = null, res = null) {
  const out = [];
  for (let i = 0; i < effects.length; i++) {
    const e = effects[i];
    switch (e.op) {
      case 'damage': {
        let n = e.amount;
        if (mods && !e.amountFrom) n = Math.max(0, Math.floor((n + (mods.attackBonus || 0)) * (mods.attackMult || 1)));
        const ty = dmgType(e.type);
        if (e.amountFrom?.source === 'thread' && !e.amountFrom.add) out.push(t('fx.damage_thread', { n: e.amountFrom.mult, type: ty }));
        else if (e.amountFrom) out.push(keen(fromText(cardTarget === 'part' ? 'damage_part' : 'damage', e, { type: ty }, res), e));
        else if (e.target === 'random_enemy') out.push(t('fx.damage_random', { n, type: ty }));
        else if (e.target === 'all_enemies') out.push(t((e.hits || 1) > 1 ? 'fx.damage_all_multi' : 'fx.damage_all', { n, type: ty, hits: e.hits }));
        else if (e.target === 'front_enemy') out.push(t('fx.damage_front', { n, type: ty }));
        else if (e.target === 'player') out.push(t((e.hits || 1) > 1 ? 'fx.enemy_attack_multi' : 'fx.enemy_attack', { n, hits: e.hits }));
        else if (cardTarget === 'part') out.push(keen(t((e.hits || 1) > 1 ? 'fx.damage_part_multi' : 'fx.damage_part', { n, type: ty, hits: e.hits }), e));
        else if (cardTarget === 'enemy_or_part') out.push(keen(t((e.hits || 1) > 1 ? 'fx.damage_any_multi' : 'fx.damage_any', { n, type: ty, hits: e.hits }), e));
        else out.push(keen(t((e.hits || 1) > 1 ? 'fx.damage_multi' : 'fx.damage', { n, type: ty, hits: e.hits }), e));
        break;
      }
      case 'block': out.push(e.amountFrom ? fromText('block', e, {}, res) : t('fx.block', { n: e.amount })); break;
      case 'gainRes': out.push(t('fx.gain_res', { n: e.amount, res: resName(e.res || res) })); break;
      case 'spendRes': out.push(e.amount === 'all' ? t('fx.spend_res_all', { res: resName(e.res || res) }) : t('fx.spend_res', { n: e.amount, res: resName(e.res || res) })); break;
      case 'program': out.push(programText(e, mods, res)); break;
      case 'triggerProgram': out.push(t(e.count > 1 ? 'fx.trigger_program_n' : 'fx.trigger_program', { n: e.count || 1 })); break;
      case 'advanceProgram': out.push(t('fx.advance_program', { n: e.amount || 1 })); break;
      case 'cancelProgram': out.push(e.refund ? t('fx.cancel_program_refund', { n: e.refund, res: resName(res) }) : t('fx.cancel_program')); break;
      case 'repairMechanism': out.push(t('fx.repair_mechanism')); break;
      case 'jamMechanism': out.push(t('fx.jam_mechanism')); break;
      case 'markPart': out.push(t(e.scope === 'enemy' ? 'fx.mark_enemy' : 'fx.mark_part', { n: e.stacks })); break;
      case 'clearMarks': out.push(t('fx.clear_marks')); break;
      case 'blockHelper': out.push(t('fx.block_helper', { n: e.amount, helper: helperName('stitch_doll') })); break;
      case 'gainThread': out.push(t('fx.gain_thread', { n: e.amount })); break;
      case 'spendThread': out.push(e.amount === 'all' ? t('fx.spend_thread_all') : t('fx.spend_thread', { n: e.amount })); break;
      case 'draw': out.push(t(e.amount === 1 ? 'fx.draw_one' : 'fx.draw', { n: e.amount })); break;
      case 'gainEnergy': out.push(t('fx.gain_energy', { n: e.amount })); break;
      case 'heal': out.push(t('fx.heal', { n: e.amount })); break;
      case 'loseHp': out.push(t('fx.lose_hp', { n: e.amount })); break;
      case 'applyStatus':
        out.push(t(e.target === 'self' ? 'fx.gain_status' : e.target === 'all_enemies' ? 'fx.apply_status_all' : e.target === 'player' ? 'fx.inflict_status' : 'fx.apply_status', { n: e.stacks, status: statusName(e.status) }));
        break;
      case 'summon': out.push(t('fx.summon', { helper: helperName(e.helper) })); break;
      case 'repairHelper': out.push(t('fx.repair', { n: e.amount, helper: helperName('stitch_doll') })); break;
      case 'helperAct': {
        let k = 1;
        while (effects[i + 1] && effects[i + 1].op === 'helperAct') { k++; i++; }
        out.push(t(k > 1 ? 'fx.helper_act_n' : 'fx.helper_act', { n: k, helper: helperName('stitch_doll') }));
        break;
      }
      case 'addCard': out.push(t(e.pile === 'hand' ? 'fx.add_card_hand' : 'fx.add_card', { n: e.count || 1, card: t(`card.${e.card}.name`) })); break;
      case 'dismantle': out.push(keen(e.amountFrom ? fromText('dismantle', e, {}, res) : t('fx.dismantle', { n: e.amount }), e)); break;
      case 'exposePart': out.push(t('fx.expose')); break;
      case 'loosenPart': out.push(t('fx.loosen', { n: e.stacks })); break;
      case 'securePart': out.push(t('fx.secure', { part: t(`part.${e.part}.name`) })); break;
      case 'repairPart': out.push(t('fx.repair_part', { n: e.amount })); break;
      case 'discard': out.push(t(e.amount === 1 ? 'fx.discard_random_one' : 'fx.discard_random', { n: e.amount })); break;
      case 'drawNextTurn': out.push(t(e.amount >= 0 ? 'fx.draw_next_turn' : 'fx.draw_next_turn_neg', { n: Math.abs(e.amount) })); break;
      case 'energyNextTurn': out.push(t('fx.energy_next_turn', { n: e.amount })); break;
      case 'costModify': out.push(t(e.scope === 'hand' ? 'fx.cost_hand' : 'fx.cost_random', { n: Math.abs(e.amount), when: t(e.duration === 'combat' ? 'fx.when_combat' : 'fx.when_turn') })); break;
      case 'if':
        if (e.cond.helper === true && e.else) { out.push(t('fx.if_helper', { helper: helperName('stitch_doll'), then: describeEffects(e.then, mods, cardTarget, res).join(' '), else: describeEffects(e.else || [], mods, cardTarget, res).join(' ') })); break; }
        out.push(t(e.else ? 'fx.if_else' : 'fx.if', { cond: condText(e.cond, res), then: describeEffects(e.then, mods, cardTarget, res).join(' '), else: describeEffects(e.else || [], mods, cardTarget, res).join(' ') }));
        break;
      default: out.push(`⟦${e.op}⟧`);
    }
  }
  return out;
}

export function describeCard(defId, upgrade = 0, mods = null, charId = null) {
  const d = effectiveDef(defId, upgrade);
  const res = OWNER_RES[d.owner] || OWNER_RES[charId] || null;
  const parts = [];
  if (d.requires?.helper) parts.push(t('kw.requires_helper', { helper: helperName('stitch_doll') }));
  if (d.requires?.threadMin) parts.push(t('kw.requires_thread', { n: d.requires.threadMin }));
  if (d.requires?.resMin) parts.push(t('kw.requires_res', { n: d.requires.resMin, res: resName(res) }));
  if (d.requires?.mechanism) parts.push(t(`kw.requires_mech_${d.requires.mechanism}`));
  if (d.requires?.programMin) parts.push(t('kw.requires_program', { n: d.requires.programMin }));
  parts.push(...describeEffects(d.effects, mods, d.target, res));
  if (d.endOfTurnInHand) parts.push(t('fx.end_turn_hand', { text: describeEffects(d.endOfTurnInHand, null, null, res).join(' ') }));
  const kws = [];
  if (d.innate) kws.push(t('kw.innate'));
  if (d.retain) kws.push(t('kw.retain'));
  if (d.temporary) kws.push(t('kw.temporary'));
  if (d.unplayable) kws.push(t('kw.unplayable'));
  if (d.ethereal) kws.push(t('kw.ethereal'));
  if (d.exhaust) kws.push(t('kw.exhaust'));
  if (d.type === 'power') kws.push(t('kw.power'));
  if (JSON.stringify(d.effects).includes('"keen":true')) kws.push(t('kw.keen'));
  if (d.resCost) kws.push(t('kw.res_cost', { n: d.resCost, res: resName(res) }));
  return { name: t(`card.${d.id}.name`) + (d.upgraded ? '+' : ''), text: parts.join(' '), keywords: kws, def: d };
}
