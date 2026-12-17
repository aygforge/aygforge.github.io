// Çeviri altyapısı: kaynak koddaki doğal dil metinlerini bulur ve (derlemede) çevirisiyle değiştirir.
// - Düz dizgiler: anahtar = dizginin değeri.
// - Şablon dizgiler (`...${x}...`): anahtar = metin parçaları, ifadeler {0}, {1}… yer tutucularıyla.
//   Çeviride yer tutucular korunur; derlemede her biri orijinal ifadeyle (o da çevrilmiş haliyle) doldurulur.
import * as acorn from 'acorn';

const TR_CHARS = /[çğıöşüÇĞİÖŞÜâîû]/;
const CODE_LIKE = /[;{}<>]|^\s*[.#][\w-]|\bpx\b|rgba?\(|var\(--|url\(|^\s*[a-z]+[A-Z]\w*\s*$|^[a-z0-9_-]+\.[a-z0-9]{2,4}$|^https?:|=>|\$\{/;
// Tek kelime ama kod/özel ad olan büyük harfle başlayanlar
const KEEP_WORDS = new Set(['Escape', 'Enter', 'Arial', 'Roboto', 'Rubik', 'Jersey', 'HTML5', 'XP', 'HP', 'OK', 'Tides', 'Fortune']);

// Araç kuralına uymasa da çevrilmesi gereken metinler (i18n/manual.tsv anahtarları)
const FORCED = new Set();
export function addForced(keys) { for (const k of keys) FORCED.add(k); }

/** Bu metin oyuncuya görünen doğal dil mi? */
export function isNatural(text) {
  if (FORCED.has(text)) return true;
  const t = text.trim();
  if (!t || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(t)) return false;
  if (CODE_LIKE.test(t) && !TR_CHARS.test(t)) return false;
  if (TR_CHARS.test(t)) return true;
  if (/^[A-Z0-9_]+$/.test(t)) return false; // kimlik (EVT_D_01, CREW_X…)
  if (/^#[0-9a-f]{3,8}$/i.test(t)) return false;
  if (/\s/.test(t)) {
    // boşluklu ama Türkçe harfsiz: büyük harfle başlıyorsa, noktalama içeriyorsa ya da 3+ kelimeyse metin say
    if (/[()%=+*\/\\[\]|]/.test(t)) return false; // transform, hesap, seçici…
    return /^[A-Z]/.test(t) || /[.!?…,:'"]/.test(t) || t.split(/\s+/).filter((w) => /^[A-Za-z]{2,}$/.test(w)).length >= 3;
  }
  if (KEEP_WORDS.has(t)) return false;
  return /^[A-ZÇĞİÖŞÜ][a-zçğıöşü]+[.!?…]*$/.test(t); // tek, büyük harfle başlayan kelime (Devam, Rota…)
}

/** Şablonun anahtarı: metin parçaları + {i} */
function templateKey(node) {
  let s = '';
  node.quasis.forEach((q, i) => { s += q.value.cooked ?? q.value.raw; if (i < node.expressions.length) s += `{${i}}`; });
  return s;
}

function isSkippable(node, parent) {
  if (!parent) return false;
  if ((parent.type === 'ImportDeclaration' || parent.type === 'ExportNamedDeclaration' || parent.type === 'ExportAllDeclaration' || parent.type === 'ImportExpression') && parent.source === node) return true;
  if (parent.type === 'Property' && parent.key === node && !parent.computed) return true;
  if (parent.type === 'ExpressionStatement' && parent.directive) return true;
  if (parent.type === 'TaggedTemplateExpression') return true;
  // obj['anahtar'] erişimi
  if (parent.type === 'MemberExpression' && parent.property === node && parent.computed) return true;
  return false;
}

/** Bir kaynaktaki çevrilebilir düğümleri (dizgi/şablon) döndürür: { node, key, kind } */
export function findTexts(src) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', ranges: true, locations: true });
  const out = [];
  const visit = (node, parent) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'Literal' && typeof node.value === 'string' && !node.regex) {
      if (!isSkippable(node, parent) && isNatural(node.value)) out.push({ node, key: node.value, kind: 's', parent });
    } else if (node.type === 'TemplateLiteral' && !(parent && parent.type === 'TaggedTemplateExpression')) {
      const key = templateKey(node);
      const text = node.quasis.map((q) => q.value.cooked ?? '').join(' ');
      if (isNatural(text) || FORCED.has(key)) out.push({ node, key, kind: 't', parent });
    }
    for (const k of Object.keys(node)) {
      if (k === 'type' || k === 'start' || k === 'end' || k === 'loc' || k === 'range') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && visit(c, node));
      else if (v && typeof v.type === 'string') visit(v, node);
    }
  };
  visit(ast, null);
  return out;
}

/** Düzenli ifadeler içinde Türkçe geçenler (elle ele alınmalı) */
export function findTurkishRegex(src) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  const out = [];
  const visit = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'Literal' && node.regex && /[A-Za-zÇĞİÖŞÜçğıöşü]{3,}/.test(node.regex.pattern)) out.push({ line: node.loc.start.line, pattern: node.regex.pattern });
    for (const k of Object.keys(node)) {
      if (k === 'loc') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && visit(c));
      else if (v && typeof v.type === 'string') visit(v);
    }
  };
  visit(ast);
  return out;
}

const escTpl = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

/**
 * Kaynağı çevirir: haritada karşılığı olan dizgi/şablonlar değiştirilir.
 * Şablonlarda ifadeler, kendi içlerindeki metinler de çevrilmiş olarak yerine konur.
 * Döner: { code, used: Set(anahtar), missing: Set(anahtar) }
 */
export function translateSource(src, map) {
  const texts = findTexts(src);
  const used = new Set(), missing = new Set();
  const byStart = texts.slice().sort((a, b) => a.node.start - b.node.start);
  // aralık [s,e) içindeki en dıştaki düğümleri çevirerek yaz
  const emit = (s, e) => {
    let res = '', pos = s;
    for (const t of byStart) {
      if (t.node.start < pos || t.node.end > e) continue;
      const en = map[t.key];
      if (en == null) { missing.add(t.key); continue; }
      used.add(t.key);
      res += src.slice(pos, t.node.start);
      if (t.kind === 's') res += JSON.stringify(en);
      else {
        const exprs = t.node.expressions.map((x) => emit(x.start, x.end));
        // {i} yer tutucularını ifadelerle doldur
        const parts = en.split(/\{(\d+)\}/);
        let tpl = '';
        parts.forEach((p, i) => { tpl += i % 2 ? '${' + (exprs[Number(p)] ?? "''") + '}' : escTpl(p); });
        res += '`' + tpl + '`';
      }
      pos = t.node.end;
    }
    return res + src.slice(pos, e);
  };
  return { code: emit(0, src.length), used, missing };
}
