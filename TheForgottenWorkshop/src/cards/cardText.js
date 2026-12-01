// Card/intent text is DERIVED from effect parameters so TR/EN text can never drift from data.
import { t } from '../localization/i18n.js';
import { effectiveDef } from './cardRegistry.js';

const dmgType = (ty) => t(`dmgtype.${ty || 'neutral'}`);
const statusName = (id) => t(`status.${id}.name`);
const helperName = (id) => t(`helper.${id}.name`);

/** mods: { attackBonus, attackMult } shown live in hand (Taut/Slack) — optional. */
export function describeEffects(effects, mods = null) {
  const out = [];
  for (let i = 0; i < effects.length; i++) {
    const e = effects[i];
    switch (e.op) {
      case 'damage': {
        let n = e.amount;
        if (mods && !e.amountFrom) n = Math.max(0, Math.floor((n + (mods.attackBonus || 0)) * (mods.attackMult || 1)));
        const ty = dmgType(e.type);
        if (e.amountFrom) out.push(t('fx.damage_thread', { n: e.amountFrom.mult, type: ty }));
        else if (e.target === 'all_enemies') out.push(t((e.hits || 1) > 1 ? 'fx.damage_all_multi' : 'fx.damage_all', { n, type: ty, hits: e.hits }));
        else if (e.target === 'front_enemy') out.push(t('fx.damage_front', { n, type: ty }));
        else if (e.target === 'player') out.push(t((e.hits || 1) > 1 ? 'fx.enemy_attack_multi' : 'fx.enemy_attack', { n, hits: e.hits }));
        else out.push(t((e.hits || 1) > 1 ? 'fx.damage_multi' : 'fx.damage', { n, type: ty, hits: e.hits }));
        break;
      }
      case 'block': out.push(t('fx.block', { n: e.amount })); break;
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
      case 'addCard': out.push(t('fx.add_card', { n: e.count || 1, card: t(`card.${e.card}.name`) })); break;
      case 'if':
        out.push(t('fx.if_helper', { helper: helperName('stitch_doll'), then: describeEffects(e.then, mods).join(' '), else: describeEffects(e.else || [], mods).join(' ') }));
        break;
      default: out.push(`⟦${e.op}⟧`);
    }
  }
  return out;
}

export function describeCard(defId, upgrade = 0, mods = null) {
  const d = effectiveDef(defId, upgrade);
  const parts = [];
  if (d.requires?.helper) parts.push(t('kw.requires_helper', { helper: helperName('stitch_doll') }));
  if (d.requires?.threadMin) parts.push(t('kw.requires_thread', { n: d.requires.threadMin }));
  parts.push(...describeEffects(d.effects, mods));
  if (d.endOfTurnInHand) parts.push(t('fx.end_turn_hand', { text: describeEffects(d.endOfTurnInHand).join(' ') }));
  const kws = [];
  if (d.unplayable) kws.push(t('kw.unplayable'));
  if (d.ethereal) kws.push(t('kw.ethereal'));
  if (d.exhaust) kws.push(t('kw.exhaust'));
  if (d.type === 'power') kws.push(t('kw.power'));
  return { name: t(`card.${d.id}.name`) + (d.upgraded ? '+' : ''), text: parts.join(' '), keywords: kws, def: d };
}
