// Full balance measurement -> JSON + Turkish markdown report. node tools/balance-report.mjs [seedsPerRow=40]
import fs from 'node:fs'; import os from 'node:os'; import { batch, digest } from './balance.mjs'; import { ELEMENTS, ROLES } from '../src/data/elements.js'; import { CFG } from '../src/core/config.js'; import { FORGES } from '../src/data/forges.js'; import { setLang, t } from '../src/core/i18n.js'; const forgeName = id => t('f.' + id + '.n');
const n = +(process.argv[2] || 40), t0 = Date.now(), AFF = { F02: 'fire', F03: 'volt', F04: 'shadow', F05: 'nature', F06: 'ice', F07: 'light' }; setLang('tr'); const rows = {}, raw = {};
const go = async (k, o) => { const R = await batch(Array.from({ length: n }, (_, i) => ({ diff: 'normal', style: 'mono', ...o, seed: i + 1 }))); raw[k] = R; rows[k] = digest(R); rows[k].m4 = R.filter(r => r.first.m && r.first.m <= 4).length / R.length; rows[k].min = R.map(r => r.log.reduce((a, l) => a + l.t, 0) / 60).filter((v, i) => R[i].win); console.log(k, JSON.stringify(rows[k]).slice(0, 160)); };
for (const d of ['easy', 'normal', 'hard', 'nightmare', 'cataclysm']) await go('d:' + d, { diff: d }); for (const s of ['hybrid', 'mixed']) await go('s:' + s, { style: s }); for (const f of FORGES.slice(1)) await go('f:' + f.id, { forge: f.id, ...(AFF[f.id] ? { aff: AFF[f.id] } : {}) }); await go('start', { pool: 'start' });
for (const e of ELEMENTS) await go('e:' + e, { aff: e });
// New profile against everything unlocked: more seeds than a row, and seeds no other row has used, played once with each pool.
const PN = n * 5, pool = await (async () => { const go2 = o => batch(Array.from({ length: PN }, (_, i) => ({ diff: 'normal', style: 'mono', seed: 1000 + i, ...o }))), A = await go2({}), B = await go2({ pool: 'start' }); let b = 0, c = 0; for (let i = 0; i < PN; i++) { if (A[i].win && !B[i].win) b++; if (!A[i].win && B[i].win) c++; } const w = R => R.filter(r => r.win).length / PN; return { A, B, a: w(A), s: w(B), b, c, d: 100 * (b - c) / PN, ci: 196 * Math.sqrt(b + c - (b - c) ** 2 / PN) / PN }; })(); console.log('pool', pool.a, pool.s, pool.d, pool.ci);
const pc = v => '%' + Math.round(v * 100), avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, all = [...Object.values(raw).flat(), ...pool.A, ...pool.B], N = [...raw['d:normal'], ...raw['s:hybrid'], ...raw['s:mixed']];
const row = (nm, d) => `| ${nm} | ${pc(d.win)} | ${pc(d.reach10)} | ${pc(d.reach20)} | ${d.core.join(' / ')} | ${pc(d.failWaves)} | ${d.tNormal} sn | ${d.tBoss} sn | ${pc(d.m4)} | ${d.first.replace(/^m:\S+ \(\d+\) /, '').replace(/s(\d):(\S+) \((\d+)\)/g, '$1★ d$2 ($3)').replace(/s(\d):-/g, '$1★ –')} |`;
const head = '| | Bitirme | 10. dalgayı geçen | 20. dalgayı geçen | Çekirdek (10/20/30) | Kaybedilen dalga | Normal dalga | Boss | İlk birleştirme ≤ 4. dalga | İlk kez görülen yıldız (dalga, koşu) |\n|---|---|---|---|---|---|---|---|---|---|';
const share = (key, R) => { const m = {}, c = {}; for (const r of R) for (const l of r.log) for (const [k, star, d, h, tk] of l.by) { const x = k.split(':')[key], w = CFG.star.atk[star - 1] * (1 + 0.15 * (l.w - 1)); void w; const p = Math.pow(3, star - 1); m[x] = m[x] || [0, 0, 0]; m[x][0] += d; m[x][1] += h; m[x][2] += tk; c[x] = c[x] || [0, 0]; c[x][0]++; c[x][1] += p; } return { m, c }; };
const table = (key, names, R, pre) => { const { m, c } = share(key, R), S = [0, 1, 2].map(i => names.reduce((a, k) => a + (m[k] ? m[k][i] : 0), 0)), C = names.reduce((a, k) => a + (c[k] ? c[k][0] : 0), 0); return names.map(k => `| ${t(pre + k)} | ${pc((c[k] ? c[k][0] : 0) / C)} | ${pc((m[k] ? m[k][0] : 0) / S[0])} | ${pc((m[k] ? m[k][1] : 0) / S[1])} | ${pc((m[k] ? m[k][2] : 0) / S[2])} |`).join('\n'); };
const byEl = ELEMENTS.map(e => { const R = N.filter(r => r.aff === e); return `| ${t('el.' + e)} | ${R.length} | ${pc(R.filter(r => r.win).length / R.length)} | ${pc(R.filter(r => r.reached >= 20 && r.log[19] && r.log[19].win).length / R.length)} |`; }).join('\n');
const bossT = {}; for (const r of all) for (const l of r.log) if (l.w % 10 === 0) { const id = r.bosses[l.w / 10 - 1]; if (id && l.win) (bossT[id] = bossT[id] || []).push(l.bt); }
const casts = all.flatMap(r => r.casts), over = casts.filter(c => c[4] > 5).length, lost = {}; for (const r of raw['d:normal']) if (!r.win) lost[r.reached] = (lost[r.reached] || 0) + 1; const mins = rows['d:normal'].min;
const md = `# ORBFORGE: Aetherfall – Denge raporu

Ölçüm: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · sürüm 1.0.0 (kurallar 1.0.1 ile aynı) · Node ${process.version} · ${os.cpus().length} çekirdek · her satır ${n} tohum · toplam ${all.length} koşu, ${casts.length} küre sonucu · süre ${Math.round((Date.now() - t0) / 1000)} sn.
Komut: \`node tools/balance-report.mjs ${n}\`

**Bu sayılar insan oyuncu verisi değildir.** Koşuları \`src/sim/bot.js\` içindeki kurallı deneme oyuncusu oynar. Oyuncuyla aynı fizik, savaş ve ekonomi kodunu, aynı eylemleri kullanır: nişanı ön izleme tahmininden seçer, birleştirir, dizilişi kurar, modül alır. Yetenekli bir insandan daha zayıf, ilk kez oynayan birinden daha düzenlidir. ${n} tohumda bir oranın belirsizliği yaklaşık ±${Math.round(98 * Math.sqrt(.25 / n))} puandır.

## Zorluklar (tek element odağı, Kadim Ocak)
${head}
${['easy', 'normal', 'hard', 'nightmare', 'cataclysm'].map(d => row(t('diff.' + d), rows['d:' + d])).join('\n')}

Normal'de biten koşuların toplam savaş süresi ortalama ${avg(mins).toFixed(1)} dakika (1× hızda, hazırlık süresi hariç). Normal'de koşunun bittiği dalgalar: ${Object.entries(lost).map(([w, c]) => `${w}. dalga ${c}`).join(', ') || 'yok'}.

## Üç oyun tarzı (Normal)
${head}
${row('Tek element', rows['d:normal'])}
${row('Reaksiyon ikilisi', rows['s:hybrid'])}
${row('Karışık', rows['s:mixed'])}
${row('Tek element, yalnız başlangıç içeriği', rows.start)}

Son satır, hiçbir kilit açılmamış yeni profilin içerik havuzuyla oynanmıştır.

## Yeni profil dezavantajlı mı
Kilitler sayısal güç vermez, küre, modül ve bölge çeşidi açar. Çeşidin kendisi avantaj olabilir; bu yüzden başka hiçbir satırda kullanılmamış ${PN} tohumun her biri iki havuzla da oynandı.

| | Bitirme | Yalnız bu havuzla kazanılan tohum |
|---|---|---|
| Bütün içerik açık | ${pc(pool.a)} | ${pool.b} |
| Yeni profil | ${pc(pool.s)} | ${pool.c} |

Fark ${Math.round(pool.d)} puan, %95 belirsizlik ±${Math.round(pool.ci)}. ${Math.abs(pool.d) > pool.ci ? 'Fark bu belirsizliğin dışında: çeşit, bu oyuncu için ölçülebilir bir avantajdır.' : 'Fark belirsizliğin sınırları içinde: küçük bir dezavantaj olabilir de olmayabilir de; bu ölçüm onu ne kanıtlar ne dışlar.'} Yukarıdaki satırların ${n} tohumu yerine bu ${PN} tohum, Normal bitirme oranının daha güvenilir tahminidir.

## Sekiz ocak (Normal, ocağın kendi elementiyle)
${head}
${FORGES.map(f => row(forgeName(f.id), f.id === 'F01' ? rows['d:normal'] : rows['f:' + f.id])).join('\n')}

## Element odağı (Normal, tek element tarzı, her biri ${n} tohum)
${head}
${ELEMENTS.map(e => row(t('el.' + e), rows['e:' + e])).join('\n')}

## Başlangıç elementine göre (üç tarz birlikte)
| Element | Koşu | Bitirme | 20. dalgayı geçen |
|---|---|---|---|
${byEl}

## Sınıf payları (sahadaki birlikler, üç tarz birlikte)
| Sınıf | Sahadaki pay | Hasar payı | İyileştirme payı | Alınan hasar payı |
|---|---|---|---|---|
${table(0, ROLES, N, 'role.')}

## Element payları (Karışık tarz)
| Element | Sahadaki pay | Hasar payı | İyileştirme payı | Alınan hasar payı |
|---|---|---|---|---|
${table(1, ELEMENTS, raw['s:mixed'], 'el.')}

## Boss’lar (kazanılan savaşlarda yenme süresi)
| Boss | Savaş | Ortalama |
|---|---|---|
${Object.keys(bossT).sort().map(b => `| ${t('e.' + b)} | ${bossT[b].length} | ${avg(bossT[b]).toFixed(1)} sn |`).join('\n')}

## Atışlar
${casts.length} küre sonucunun ${pc(1 - over / casts.length)}'i 5 simülasyon saniyesi içinde bitti (en uzun ${Math.max(...casts.map(c => c[4])).toFixed(2)} sn, ortalama ${avg(casts.map(c => c[4])).toFixed(2)} sn). Küre başına ortalama enerji bölüm 1/2/3: ${rows['d:normal'].E.join(' / ')}. Eşikler: 2 birim ${CFG.energy.two}, 2★ ${CFG.energy.star2}, 2★ ve iki 1★ ${CFG.energy.star2plus}, 3★ ${CFG.energy.star3}.

## Hedeflerle karşılaştırma
| Ölçüt (GDD §16) | Hedef | Ölçülen | Durum |
|---|---|---|---|
${[['5 sn içinde biten atış', '≥ %95', pc(1 - over / casts.length), 1 - over / casts.length >= .95], ['İlk birleştirme 4. dalgaya kadar', '≥ %80', pc(rows['d:normal'].m4), rows['d:normal'].m4 >= .8], ["Kolay'da 10. dalgaya ulaşma", '≥ %60', pc(rows['d:easy'].reach10), rows['d:easy'].reach10 >= .6], ["Normal'de bitirme", '%45–75', pc(rows['d:normal'].win), rows['d:normal'].win >= .45 && rows['d:normal'].win <= .75], ['Üç tarzın bitirme aralığı', '%45–75', [rows['d:normal'], rows['s:hybrid'], rows['s:mixed']].map(d => pc(d.win)).join(' / '), [rows['s:hybrid'], rows['s:mixed']].every(d => d.win >= .45 && d.win <= .75)], ['3★ bölüm 1–2 içinde (medyan)', '≤ 20. dalga', (rows['d:normal'].first.match(/s3:(\d+)/) || [0, '–'])[1] + '. dalga', +(rows['d:normal'].first.match(/s3:(\d+)/) || [0, 99])[1] <= 20], ['4★ bölüm 2–3 içinde (medyan)', '11–30. dalga', (rows['d:normal'].first.match(/s4:(\d+)/) || [0, '–'])[1] + '. dalga', +(rows['d:normal'].first.match(/s4:(\d+)/) || [0, 0])[1] > 10], ['Sekiz ocak', 'baskın veya oynanamaz ocak yok', FORGES.map(f => pc((rows['f:' + f.id] || rows['d:normal']).win)).join(' '), FORGES.every(f => { const w = (rows['f:' + f.id] || rows['d:normal']).win; return w >= .3 && w <= .85; })]].map(r => `| ${r[0]} | ${r[1]} | ${r[2]} | ${r[3] ? 'tutuyor' : '**tutmuyor**'} |`).join('\n')}
`;
fs.mkdirSync(new URL('../deliverables/', import.meta.url), { recursive: true }); fs.writeFileSync(new URL('../deliverables/Orbforge_BALANCE_REPORT.md', import.meta.url), md); fs.writeFileSync(process.env.RAW || '/dev/null', JSON.stringify(rows)); console.log(((Date.now() - t0) / 1000).toFixed(0) + 's');
