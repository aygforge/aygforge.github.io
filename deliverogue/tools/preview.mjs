// Contact-sheet renderer used during art QA: node tools/preview.mjs <out.png> <js expression returning [[sprite,...],...]> [scale] [bg]
import { build } from "esbuild"; import { createRequire } from "module"; import { writeFileSync } from "fs"; import path from "path"; import { fileURLToPath } from "url";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const [out, expr, scale = 3, bg = "#8a7f78"] = process.argv.slice(2);
const r = await build({ stdin: { contents: `import * as A from "./src/art/index.js"; window.A=A;`, resolveDir: root }, bundle: true, write: false, format: "iife", logLevel: "error" });
const b = await chromium.launch(), p = await b.newPage(); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => console.log(m.text()));
await p.setContent("<body></body>"); await p.addScriptTag({ content: r.outputFiles[0].text });
const url = await p.evaluate(([expr, scale, bg]) => {
  const t0 = performance.now(), rows = new Function("A", "return " + expr)(window.A), t1 = performance.now(); console.log("gen ms", (t1 - t0).toFixed(0));
  const cv = (s) => s && (s.img || s); let W = 0, H = 0; const m = rows.map((r) => { const h = Math.max(...r.map((s) => (s ? cv(s).height : 0))) + 4, w = r.reduce((a, s) => a + (s ? cv(s).width : 10) + 4, 4); W = Math.max(W, w); H += h; return h; });
  const c = document.createElement("canvas"); c.width = W * scale; c.height = H * scale; const g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; let y = 2;
  rows.forEach((r, i) => { let x = 2; r.forEach((s) => { if (!s) { x += 14; return; } const k = cv(s); g.drawImage(k, x * scale, (y + m[i] - 4 - k.height) * scale, k.width * scale, k.height * scale); x += k.width + 4; }); y += m[i]; });
  return c.toDataURL();
}, [expr, +scale, bg]);
writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); await b.close();
