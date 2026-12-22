/* DOM icons: every glyph is a code-drawn pixel sprite from src/art/icons. No emoji, no SVG, no icon fonts. */
import { uiIcon, spriteURL, emblem, UI_ICONS, AWARDS } from "../art/index.js";
export const ICONS = UI_ICONS;
const memo = new Map();
export const iconURL = (id, size = 24) => { const k = id + ":" + size; let u = memo.get(k); if (!u) { u = spriteURL(uiIcon(id, size), 2, "ico:" + k); memo.set(k, u); } return u; };
/** icon("star", false) draws the unlit variant. ep_XXX resolves to the district emblem. */
export function icon(id, on = true, cls = "") { if (id === "star" && !on) id = "star_off"; if (!UI_ICONS[id] && !AWARDS[id] && !/^ep_/.test(id)) { console.warn("[icons] unknown", id); id = "info"; } return `<img class="ico ${cls}" alt="" draggable="false" src="${iconURL(id)}">`; }
export { emblem };
