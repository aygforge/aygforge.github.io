/* DOM icons: every glyph is a code-drawn pixel sprite from src/art/icons. No emoji, no SVG, no icon fonts. */
import { uiIcon, spriteURL, emblem, UI_ICONS, AWARDS } from "../art/index.js";
export const ICONS = UI_ICONS;
const memo = new Map();
export const iconURL = (id, size = 24) => { const k = id + ":" + size; let u = memo.get(k); if (!u) { u = spriteURL(uiIcon(id, size), 2, "ico:" + k); memo.set(k, u); } return u; };
/** icon("star", false) draws the unlit variant. ep_XXX resolves to the district emblem. */
export function icon(id, on = true, cls = "") { if (id === "star" && !on) id = "star_off"; if (!UI_ICONS[id] && !AWARDS[id] && !/^ep_/.test(id)) { console.warn("[icons] unknown", id); id = "info"; } return `<img class="ico ${cls}" alt="" draggable="false" data-i="${id}" src="${iconURL(id)}">`; }
/** Re-draws every icon at the exact size its layout gives it, so no glyph is ever stretched to a fractional pixel ratio. */
export function fitIcons(root) {
  const fit = (n) => { const w = n.offsetWidth, k = n.dataset.i + ":" + w; if (w > 7 && n.dataset.k !== k) { n.dataset.k = k; n.src = iconURL(n.dataset.i, w); } };
  const scan = (n) => { if (n.nodeType !== 1) return; if (n.matches("img.ico[data-i]")) fit(n); else n.querySelectorAll("img.ico[data-i]").forEach(fit); };
  scan(root); new MutationObserver((l) => { for (const m of l) { m.addedNodes.forEach(scan); if (m.type === "attributes") scan(m.target); } }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
}
export { emblem };
