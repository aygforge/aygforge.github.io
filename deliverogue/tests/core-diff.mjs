/* Structural comparison: every function in src/core and src/data against the original game bundle (identifier names ignored).
   Usage: node tests/core-diff.mjs <original.html|bundle.js> [-v]. Lists functions whose logic is not present verbatim in the original. */
import { readFileSync, readdirSync } from "node:fs"; import { fileURLToPath } from "node:url"; import { join } from "node:path"; import * as acorn from "acorn";
const [src, v] = process.argv.slice(2); let code = readFileSync(src, "utf8"); if (/\.html$/.test(src)) code = [...code.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((t) => t.includes("deliverogue_save"));
const SKIP = new Set(["start", "end", "loc", "range", "raw", "sourceType"]);
/** Serialise a node with local identifiers removed; property names, literals and operators stay. */
function ser(n, key, parent) {
  if (n === null || typeof n !== "object") return typeof n === "bigint" ? String(n) : JSON.stringify(n); if (Array.isArray(n)) return "[" + n.map((x) => ser(x, key, parent)).join(",") + "]";
  if (n.type === "Identifier") return (key === "property" && !parent.computed) || (key === "key" && !parent.computed) ? "." + n.name : "_"; if (n.type === "Property" && n.shorthand) return `{Property:${ser(n.key, "key", n)}=${ser(n.value, "value", n)}}`; if (n.type === "Literal") return n.regex ? "/" + n.regex.pattern + "/" : JSON.stringify(n.value);
  if (n.type === "TemplateElement") return JSON.stringify(n.value.cooked); return "{" + n.type + ":" + Object.keys(n).filter((k) => !SKIP.has(k) && k !== "type" && k !== "shorthand").map((k) => k + "=" + ser(n[k], k, n)).join(";") + "}";
}
const walk = (n, f) => { if (!n || typeof n !== "object") return; if (Array.isArray(n)) return n.forEach((x) => walk(x, f)); if (n.type) f(n); for (const k in n) if (!SKIP.has(k)) walk(n[k], f); };
const FN = /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/, body = (n) => ser(n.params) + ser(n.body), O = new Set(); walk(acorn.parse(code, { ecmaVersion: 2023, sourceType: "script" }), (n) => { if (FN.test(n.type)) O.add(body(n)); });
const root = fileURLToPath(new URL("../src/", import.meta.url)); let total = 0, same = 0; const diff = [];
for (const d of ["core", "data"]) for (const f of readdirSync(join(root, d)).filter((x) => x.endsWith(".js"))) { const t = readFileSync(join(root, d, f), "utf8"), A = acorn.parse(t, { ecmaVersion: 2023, sourceType: "module", locations: true }); const bad = []; walk(A, (n) => { if (!FN.test(n.type)) return; total++; if (O.has(body(n))) same++; else bad.push(n); }); for (const n of bad) if (!bad.some((m) => m !== n && m.start >= n.start && m.end <= n.end)) diff.push([`${d}/${f}:${n.loc.start.line}`, t.slice(n.start, Math.min(n.end, n.start + 160)).replace(/\s+/g, " ")]); }
console.log(`core-diff: ${total} functions in src/core + src/data, ${same} structurally identical to the original, ${diff.length} innermost differences`); if (v) for (const [a, b] of diff) console.log("  " + a + "  " + b);
