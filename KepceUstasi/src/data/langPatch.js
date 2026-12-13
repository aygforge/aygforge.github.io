// V1.1 İngilizce veri yamaları: JSON içerik dosyalarındaki adlar (level, boss, bölüm, ekipman) LM_EN ise
// tablolar kurulmadan önce yerinde değiştirilir. Kaynak: V1.1 sürümünün çevirileri (lang_en_patches.json).
import patches from './lang_en_patches.json' with { type: 'json' };
import { LM_EN } from '../lang.js';

export function patchEN(obj, file) {
  if (!LM_EN || !patches[file]) return obj;
  for (const [path, value] of patches[file]) {
    let o = obj;
    for (const k of path.slice(0, -1)) o = o?.[k];
    if (o && typeof o[path[path.length - 1]] === 'string') o[path[path.length - 1]] = value;
  }
  return obj;
}
