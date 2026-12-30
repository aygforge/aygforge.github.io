import { html, raw } from './html.js';
import { t, num, full, signed } from '../i18n/index.js';
import { iconURL } from '../render/sprites.js';
import { MODULE_BY_ID } from '../data/modules.js';
import { BLUEPRINT_BY_ID } from '../data/blueprints.js';

export const ico = (kind, id, { size = 1.6, state = 'normal', color, cls = '' } = {}) => html`<i class="ico ${cls}" aria-hidden="true" style="width:${size}rem;height:${size}rem;background-image:url(${raw(iconURL(kind, id, state, color))})"></i>`;
/**
 * Every button goes through here. `why` marks it unavailable and explains the reason; it stays focusable.
 */
export function btn(act, label, { args = {}, why = null, cls = '', key, tip, icon, aria, pressed } = {}) {
  const data = Object.entries(args).map(([k, v]) => html` data-${raw(k)}="${v}"`);
  return html`<button type="button" class="btn ${cls}" data-act="${act}"${data}${key ? html` data-key="${key}"` : ''}${why ? html` aria-disabled="true" data-why="${why}"` : ''}${tip || why ? html` data-tip="${[tip, why].filter(Boolean).join('\n')}"` : ''}${aria ? html` aria-label="${aria}"` : ''}${pressed !== undefined ? html` aria-pressed="${String(pressed)}"` : ''}>${icon ?? ''}<span>${label}</span></button>`;
}
export const medalMark = (m, size = 1.5) => (m ? html`<i class="medal ${m}" style="width:${size}rem;height:${size}rem" role="img" aria-label="${t(`medal.${m}`)}"></i>` : '');
export const n0 = (n) => html`<span title="${full(n)}">${num(n)}</span>`;
export const pips = (rank, max) => html`<span class="pips" role="img" aria-label="${t('shop.rank', { a: rank, b: max })}">${Array.from({ length: max }, (_, i) => html`<b class="${i < rank ? 'on' : ''}"></b>`)}</span>`;
export const bar = (v, max, cls, ghost) => html`<span class="bar ${cls}"><b style="width:${Math.min(100, (100 * v) / Math.max(1, max))}%"></b>${ghost !== undefined && ghost !== v ? html`<u style="left:${Math.min(100, (100 * ghost) / Math.max(1, max))}%"></u>` : ''}</span>`;

export function moduleEffect(id, rank) {
  const m = MODULE_BY_ID[id]; const v = Math.round(m.per * rank * 100) / 100;
  return t(`mod.${id}.d`, { v, p: Math.round(v * 100), h: (m.heatPer ?? 0) * rank });
}
export function blueprintEffect(id) {
  const n = BLUEPRINT_BY_ID[id];
  if (n.permit) return t('bpfx.permit', { m: t(`mod.${n.permit}`) });
  if (n.flag) return t(`bpfx.${n.flag}`);
  const [[k, v]] = Object.entries(n.mod);
  return t(`bpfx.${k}`, { v: k === 'startHeat' ? signed(v) : v, p: Math.round(v * 100) });
}
export function resonanceEffect(r) {
  const parts = [];
  for (const k of ['flat', 'amp', 'heat', 'reserve', 'shield', 'telemetry']) if (r[k]) parts.push(t(`fx.${k}`, { v: k === 'amp' ? signed(Math.round(r[k] * 100)) : signed(r[k]) }));
  return parts.join(', ');
}
/** Description of an incident record with its real numbers. */
export function incidentText(i) {
  if (!i) return '';
  const e = i.effectId ?? i.id;
  return t(`inc.${e}.d`, { n: i.shock || i.heat || i.drain || i.coolingLoss || i.telemetryLoss });
}
export const incidentName = (i) => (i.effectId ? `${t('inc.final_sync')}: ${t(`inc.${i.effectId}`)}` : t(`inc.${i.id}`));
export function objectiveText(o) { return t(`obj.${o.type}`, { n: num(o.value) }); }
export const objectiveIcon = (type) => ico('tool', { energy: 'energy', pulses: 'pulses', telemetry: 'telemetry', integrity: 'integrity', reserve: 'reserve', shield: 'shield' }[type] ?? type, { size: 1.15 });
export const keyLabel = (code) => code.replace(/^Key|^Digit/, '').replace('Space', t('key.space'));
