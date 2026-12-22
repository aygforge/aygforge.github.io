/* Scene backdrops as data URLs, painted once per screen height. */
import { backdropArt } from "../art/index.js";
const memo = new Map();
export function drawBackdrop(kind, h) { const k = kind + h; if (!memo.has(k)) memo.set(k, backdropArt(kind, h).img.toDataURL()); return memo.get(k); }
