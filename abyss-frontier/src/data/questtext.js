// Quest text is generated from the very condition object the sim evaluates, so wording and rule cannot drift apart.
import { oreOf, STATS } from './catalog.js';
export function questText(q, lang) {
  const tr = lang === 'tr', o = (id) => oreOf(id)[lang], p = [];
  if (q.type === 'sell') return tr ? `Toplam ${q.n} ${o(q.ore)} sat` : `Sell ${q.n} ${o(q.ore)} in total`;
  if (q.type === 'repair') return tr ? `En az ${q.n} HP tamir et (ücretli ya da kit)` : `Repair at least ${q.n} HP (paid or kit)`;
  if (q.type === 'oil') return tr ? `Toplam ${q.n} kez petrolle yakıt kazanıp dön` : `Gain fuel from oil ${q.n} times and return`;
  if (q.type === 'streak') return tr ? `Hiç tamir olmadan art arda ${q.n} başarılı dalış` : `${q.n} successful dives in a row with no repair`;
  if (q.type === 'level') return Object.keys(q.lv).map((k) => `${STATS[k][lang]} ${tr ? 'Sv' : 'Lv'} ${q.lv[k]}`).join(', ');
  const c = q.c;
  if (c.fuelMax) p.push(tr ? `en çok %${c.fuelMax} yakıtla başla` : `start on ${c.fuelMax}% fuel or less`);
  if (c.oil) p.push(tr ? 'petrolden yakıt kazan' : 'gain fuel from oil'); if (c.oilAnt) p.push(tr ? 'antik petrolden yakıt kazan' : 'gain fuel from antique oil');
  if (c.depth) p.push(tr ? `${c.depth} m'ye in` : `reach ${c.depth} m`); if (c.hazard) p.push(tr ? 'bölge tehlikesinden hasar al' : 'take damage from a regional hazard');
  if (c.low) p.push(tr ? `HP %20 veya altındayken ${o(c.low)} kaz ve sat` : `mine and sell ${o(c.low)} at 20% HP or less`);
  if (c.sold) for (const k in c.sold) p.push(tr ? `tek dalışta ${c.sold[k]} ${o(k)} sat` : `sell ${c.sold[k]} ${o(k)} in one dive`);
  if (c.count) p.push(tr ? `${c.count} maden sat` : `sell ${c.count} minerals`); if (c.gross) p.push(tr ? `${c.gross} brüt coin kazan` : `earn ${c.gross} gross coins`);
  if (c.full) p.push(tr ? 'kargoyu doldur' : 'fill the cargo'); if (c.minHp) p.push(tr ? `HP %${c.minHp} altına düşmesin` : `never drop below ${c.minHp}% HP`); if (c.exitMax) p.push(tr ? `HP %${c.exitMax} veya altında yüzeye çık` : `surface at ${c.exitMax}% HP or less`);
  let s = p.join(', '); s = s ? s[0].toLocaleUpperCase(tr ? 'tr' : 'en') + s.slice(1) : '';
  if (q.type === 'dives') { const base = tr ? `${q.n} başarılı dalış (en az 20 m)` : `${q.n} successful dive${q.n > 1 ? 's' : ''} (20 m or deeper)`; return s ? `${s}: ${base}` : base; }
  if (!c.exitMax) s += tr ? ', güvenle çık' : ', surface safely'; return s;
}
