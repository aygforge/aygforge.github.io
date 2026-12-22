/* Bundles src/ into self-contained HTML files. No network, no binary assets: the output is markup, CSS and code. */
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), dist = resolve(root, "dist"), dev = process.argv.includes("--dev"); mkdirSync(dist, { recursive: true });
async function page(entry, html, css, out) {
  const js = (await build({ entryPoints: [resolve(root, entry)], bundle: true, write: false, format: "iife", target: "es2020", charset: "utf8", minify: !dev, legalComments: "none", logLevel: "warning" })).outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  const style = (await build({ entryPoints: [resolve(root, css)], bundle: true, write: false, minify: !dev, charset: "utf8", logLevel: "warning" })).outputFiles[0].text;
  const page = readFileSync(resolve(root, html), "utf8").replace("/*__CSS__*/", () => style).replace("/*__JS__*/", () => js); for (const bad of [/data:image\/(webp|png|jpe?g|gif)[;,][A-Za-z0-9+/;,=]{40}/i, /<(img|link|script)[^>]+(src|href)="https?:/i]) if (bad.test(page)) throw new Error(out + ": embedded or remote asset found " + bad);
  writeFileSync(resolve(dist, out), page); console.log(out, (page.length / 1024).toFixed(0) + " KB");
}
await page("src/ui/app.js", "src/index.html", "src/ui/style.css", "DeliveRogue_PremiumVisualOverhaul_Standalone.html");
if (existsSync(resolve(root, "src/viewer/viewer.js"))) await page("src/viewer/viewer.js", "src/viewer/viewer.html", "src/viewer/viewer.css", "DeliveRogue_PremiumArt_AssetViewer.html");
