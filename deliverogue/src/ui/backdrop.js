import { canvas } from "../art/index.js";
const memo = new Map();
export function drawBackdrop(kind, h) { const k = kind + h; if (!memo.has(k)) { const c = canvas(360, h), g = c.getContext("2d"); g.fillStyle = "#1a2648"; g.fillRect(0, 0, 360, h); memo.set(k, c.toDataURL()); } return memo.get(k); }
