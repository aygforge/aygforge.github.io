// Card DOM view. Text comes from cardText (derived from effect data); art from cardArt generator.
import { h } from './dom.js';
import { t } from '../localization/i18n.js';
import { describeCard } from '../cards/cardText.js';
import { effectiveDef } from '../cards/cardRegistry.js';
import { renderCardArt } from '../../assets/generators/cardArt.js';

// Phase 06: a card's secondary cost is its owner's resource; glyph + number (never colour alone)
const RES_OF = { tailor: 'thread', clockmaker: 'windup', carver: 'sharpness' };
const RES_GLYPH = { thread: '◆', windup: '⟳', sharpness: '▲' };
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
  const desc = describeCard(inst.defId, inst.upgrade, opts.mods || null, opts.character || null);
  const cost = opts.energyCost ?? def.cost;
  const el = h('div', { class: `card ${def.type} ${opts.compact ? 'compact' : ''}`, 'data-uid': inst.uid || '', 'data-def': def.id, 'data-testid': `card-${def.id}`, role: 'button', 'aria-label': `${desc.name}. ${desc.text}` },
    h('div', { class: 'frame' }),
    def.unplayable ? null : h('div', { class: 'cost', 'data-testid': 'card-cost' }, String(cost)),
    (def.threadCost ?? def.resCost) ? h('div', { class: `tcost res-${RES_OF[def.owner] || 'thread'}`, title: t(`res.${RES_OF[def.owner] || 'thread'}`), 'data-testid': 'card-rescost' }, `${RES_GLYPH[RES_OF[def.owner] || 'thread']}${def.threadCost ?? def.resCost}`) : null,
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
