// Card DOM view. Text comes from cardText (derived from effect data); art from cardArt generator.
import { h } from './dom.js';
import { t } from '../localization/i18n.js';
import { describeCard } from '../cards/cardText.js';
import { effectiveDef } from '../cards/cardRegistry.js';
import { renderCardArt } from '../../assets/generators/cardArt.js';

const artCache = new Map();
export function cardArtUrl(defId) {
  if (artCache.has(defId)) return artCache.get(defId);
  const d = effectiveDef(defId);
  let url = '';
  try { url = renderCardArt(d.art, d.type, 240).toDataURL('image/png'); } catch { url = ''; }
  artCache.set(defId, url);
  return url;
}

/**
 * @param inst { uid, defId, upgrade, costMod }
 * @param opts { mods, energyCost, compact }
 */
export function cardEl(inst, opts = {}) {
  const def = effectiveDef(inst.defId, inst.upgrade);
  const desc = describeCard(inst.defId, inst.upgrade, opts.mods || null);
  const cost = opts.energyCost ?? def.cost;
  const el = h('div', { class: `card ${def.type} ${opts.compact ? 'compact' : ''}`, 'data-uid': inst.uid || '', 'data-def': def.id, 'data-testid': `card-${def.id}`, role: 'button', 'aria-label': `${desc.name}. ${desc.text}` },
    h('div', { class: 'frame' }),
    def.unplayable ? null : h('div', { class: 'cost', 'data-testid': 'card-cost' }, String(cost)),
    def.threadCost ? h('div', { class: 'tcost', title: t('combat.thread') }, `◆${def.threadCost}`) : null,
    h('div', { class: 'art', style: { backgroundImage: `url(${cardArtUrl(inst.defId)})` } }),
    h('div', { class: 'name' }, desc.name),
    h('div', { class: 'ctype' }, `${t(`cardtype.${def.type}`)} · ${t(`rarity.${def.rarity}`)}`),
    h('div', { class: 'text' }, [desc.text, ...desc.keywords].filter(Boolean).join(' ')),
  );
  const len = [desc.text, ...desc.keywords].join(' ').length;
  if (len > 95) el.classList.add('longer-text');
  else if (len > 60) el.classList.add('long-text');
  return el;
}
