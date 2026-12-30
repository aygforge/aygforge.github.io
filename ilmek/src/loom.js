// İLMEK / loom.js: koşu durumu, hatırlayan tezgâh, birleşme, ganimet. DOM yok, çizim yok.
const Loom = (() => {
  let R = Math.random; const setRng = f => { R = f; }; const pick = a => a[Math.floor(R() * a.length)];
  const wpick = o => { let s = 0; for (const k in o) s += o[k]; let x = R() * s; for (const k in o) { x -= o[k]; if (x < 0) return k; } return Object.keys(o)[0]; };
  let uid = 1;
  const gearSum = meta => { const s = { type: {} }; for (const k in SLOTS) { const g = meta.gear?.[k]; if (g) for (const a of g.aff) if (a.k === 'type') s.type[a.x] = (s.type[a.x] || 0) + a.v; else s[a.k] = (s[a.k] || 0) + a.v; } return s; };
  function newRun(kid, meta) {
    const K = KILIM[kid], up = meta.up || {}, g = gearSum(meta), r = { v: 1, kid, wave: 1, phase: 'prep', cols: 5, basket: { ...K.b }, cloth: [], army: [], rel: {}, core: [], dye: {}, paths: {}, ip: 70 + 15 * (up.ip || 0) + (g.start || 0), free: (up.bedava || 0) + (g.free || 0), warpMax: 20 + 2 * (up.cozgu || 0) + (g.warp || 0), dud: 0, pulls: 0, wavePulls: 0, shiftUsed: 0, kills: 0, frac: 0, bundles: [], ask: [], offer: null, stats: { lines: 0, best: 0, bosses: 0, merges: 0, combo: 0 }, up: { ...up }, g, seed: 0, gear: [] };
    r.warp = r.warpMax; r.basket.yildiz = (r.basket.yildiz || 0) + (up.yildiz || 0); for (const t of K.army) r.army.push({ id: uid++, type: t, tier: 1 });
    for (let i = 0; i < 12; i++) { let row, k = 0; do row = genRow(r, true); while (evaluate(r, row).length && k++ < 40); r.cloth.unshift({ c: row, g: row.map(() => 0) }); }
    return r;
  }
  const has = (r, k) => r.core.includes(k), rel = (r, k) => r.rel[k] || 0;
  function genRow(r, plain) {
    const n = r.cols, row = Array.from({ length: n }, () => wpick(r.basket)); if (plain) return row;
    if (has(r, 'c_ayna')) for (let i = 0; i < n >> 1; i++) row[n - 1 - i] = row[i]; return row;
  }
  const typesIn = r => TYPES.filter(t => r.basket[t] > 0);
  function roll(r, live) { // yeni sıra: sabır taşı ve üçleme burada
    let row = genRow(r); const force = r.dud >= 3, triple = has(r, 'c_ucleme') && (r.wavePulls % 3 === 2);
    if (triple) { const t = wpick(Object.fromEntries(typesIn(r).map(t => [t, r.basket[t]]))), s = Math.floor(R() * (r.cols - 2)); for (let i = 0; i < 3; i++) row[s + i] = t; }
    if (force) { let k = 0; while (!evaluate(r, row).length && k++ < 200) row = genRow(r); if (!evaluate(r, row).length) { const t = pick(typesIn(r)); row[1] = row[2] = row[3] = t; } }
    return { row, force };
  }
  const shifted = (row, o) => row.map((_, i) => row[((i - o) % row.length + row.length) % row.length]);
  // Yeni sıraya değen bütün sıralar. cells: [satır, sütun], satır 0 = yeni.
  function evaluate(r, row) {
    const n = row.length, out = [], cl = r.cloth, at = (y, x) => x < 0 || x >= n ? null : y === 0 ? row[x] : (cl[y - 1]?.c[x] ?? null), is = (v, t) => v === t || v === 'yildiz', kinds = [...new Set(row)].filter(t => t !== 'yildiz');
    const all = [...TYPES, 'sandik'];
    for (const t of all) { let s = 0; for (let x = 0; x <= n; x++) if (x < n && is(row[x], t)) continue; else { if (x - s >= 3) { let real = false; for (let i = s; i < x; i++) if (row[i] === t) real = true; if (real) out.push({ t, len: Math.min(5, x - s), dir: 'h', cells: Array.from({ length: x - s }, (_, i) => [0, s + i]) }); } s = x + 1; } }
    for (const [dx, dir] of [[0, 'v'], [1, 'd'], [-1, 'd']]) for (let x = 0; x < n; x++) { let t = null, L = 0; const cells = []; while (L < 6) { const v = at(L, x + dx * L); if (!v) break; if (v !== 'yildiz') { if (t && v !== t) break; t = v; } cells.push([L, x + dx * L]); L++; } if (L >= 3 && t) out.push({ t, len: Math.min(5, L), dir, cells: cells.slice(0, 5) }); else if (L >= 3 && !t) out.push({ t: 'yildiz', len: 3, dir, cells }); }
    if (n >= 3 && !kinds.length) out.push({ t: 'yildiz', len: n, dir: 'h', cells: row.map((_, i) => [0, i]) });
    if (has(r, 'c_gobek')) for (let x = 0; x < n - 1; x++) { const q = [at(0, x), at(0, x + 1), at(1, x), at(1, x + 1)], t = q.find(v => v && v !== 'yildiz'); if (t && q.every(v => v && is(v, t))) out.push({ t, len: 3, dir: 'b', cells: [[0, x], [0, x + 1], [1, x], [1, x + 1]] }); }
    return out;
  }
  // Bir sıranın ödülü: [tür, kademe] listesi
  function reward(r, l) {
    const o = []; let k = l.len === 3 ? 1 : 2; if (l.len >= 4) k += rel(r, 'kirkayak'); if (l.dir === 'd' && has(r, 'c_capraz')) k *= 2;
    if (l.t === 'sandik') { for (let i = 0; i < (l.len >= 5 ? 3 : k); i++) o.push({ bundle: 1, min: l.len >= 5 ? 2 : l.len === 4 ? 1 : 0 }); return o; }
    if (l.t === 'yildiz') { for (const t of typesIn(r)) o.push({ type: t, tier: 1 }); return o; }
    if (l.len >= 5) { o.push({ type: l.t, tier: 3 }); k = rel(r, 'kirkayak'); } for (let i = 0; i < k; i++) o.push({ type: l.t, tier: 1 }); return o;
  }
  const cost = r => { if (r.free > 0) return 0; const k = r.wavePaid || 0; return Math.max(1, Math.round((5 + 3 * k) * (1 + 0.08 * (r.wave - 1)) * (has(r, 'c_kan') ? 0.5 : 1))); };
  const pay = r => { if (r.free > 0) { r.free--; return true; } const c = cost(r); if (r.ip < c) return false; r.ip -= c; r.wavePaid = (r.wavePaid || 0) + 1; return true; };
  const shiftMax = r => 1 + (r.kid === 'usak' ? 1 : 0) + (r.up.mekik || 0) + (r.g.shift || 0) + (has(r, 'c_mekik') ? 2 : 0);
  function commit(r, row, off = 0) { // sırayı kilime işle, ödülleri döndür
    row = shifted(row, off); if (off) r.shiftUsed += Math.abs(off); const lines = evaluate(r, row), g = row.map(() => 0); r.cloth.unshift({ c: row, g }); r.pulls++; r.wavePulls++;
    const gains = []; for (const l of lines) { for (const [y, x] of l.cells) if (r.cloth[y]) { r.cloth[y].g[x] = 1; } for (const w of reward(r, l)) gains.push({ ...w, line: l }); }
    if (has(r, 'c_zincir')) for (const l of lines) for (const [y, x] of l.cells) if (r.cloth[y] && R() < 0.1) r.cloth[y].c[x] = 'yildiz';
    if (lines.length) r.dud = 0; else r.dud++; r.stats.lines += lines.length; r.stats.best = Math.max(r.stats.best, lines.length); if (lines.length >= 3 && !r.waveBonus) { r.waveBonus = 1; gains.push({ bundle: 1, min: lines.length >= 5 ? 2 : 1, bonus: 1 }); }
    return { lines, gains, row };
  }
  const bestShift = (r, row, max) => { let b = { off: 0, n: score(r, evaluate(r, row)) }; for (let o = 1; o <= max; o++) for (const s of [o, -o]) { const n = score(r, evaluate(r, shifted(row, s))); if (n > b.n) b = { off: s, n }; } return b; };
  const score = (r, ls) => ls.reduce((a, l) => a + reward(r, l).reduce((q, w) => q + (w.bundle ? 1.3 : TMUL[w.tier]), 0), 0);
  // hangi hücreye ne gelirse sıra olur
  function wants(r) { const n = r.cols, w = Array.from({ length: n }, () => new Set()); for (let x = 0; x < n; x++) for (const dx of [0, 1, -1]) { const a = r.cloth[0]?.c[x + dx], b = r.cloth[1]?.c[x + 2 * dx]; if (!a || !b) continue; if (a === b) w[x].add(a); else if (a === 'yildiz') w[x].add(b); else if (b === 'yildiz') w[x].add(a); } return w.map(s => [...s]); }
  // ordu
  const CAP = 34, need = r => rel(r, 'dokuz') ? 2 : 3;
  function addUnit(r, type, tier = 1) { // -> olaylar
    if (r.army.length >= CAP && tier < 3) { r.dye[type] = (r.dye[type] || 0) + 0.1; return [{ k: 'press', type }]; } const ev = [], u = { id: uid++, type, tier, path: tier >= 3 ? r.paths[type] : undefined }; r.army.push(u); ev.push({ k: 'add', u }); if (tier >= 3 && !r.paths[type] && !r.ask.includes(type)) r.ask.push(type);
    for (let t = tier; t < 5; t++) { const same = r.army.filter(a => a.type === type && a.tier === t), n = need(r); if (same.length < n) break; const use = same.slice(0, n); r.army = r.army.filter(a => !use.includes(a)); const m = { id: uid++, type, tier: t + 1, path: t + 1 >= 3 ? r.paths[type] : undefined }; r.army.push(m); r.stats.merges++; ev.push({ k: 'merge', from: use, u: m }); if (t + 1 >= 3 && !r.paths[type] && !r.ask.includes(type)) r.ask.push(type); }
    return ev;
  }
  const setPath = (r, type, p) => { r.paths[type] = p; for (const u of r.army) if (u.type === type && u.tier >= 3) u.path = p; r.ask = r.ask.filter(t => t !== type); };
  // ganimet
  const luck = r => 1 + 0.12 * (r.up.kismet || 0) + 0.25 * rel(r, 'nal') + (r.g.luck || 0) / 100;
  function rarity(r, min = 0) { const L = luck(r) * (1 + 0.05 * (r.wave - 1)), x = R(); const p3 = 0.018 * L, p2 = 0.085 * L, p1 = 0.29 * L; return Math.max(min, x < p3 ? 3 : x < p3 + p2 ? 2 : x < p3 + p2 + p1 ? 1 : 0); }
  const bundle = (r, min = 0) => { const b = { r: rarity(r, min) }; r.bundles.push(b); return b; };
  const relOf = (r, q) => { const a = Object.keys(REL).filter(k => REL[k].r === q && !(REL[k].max && rel(r, k) >= REL[k].max)); return pick(a); };
  function open(r, b) { // çıkını aç: hemen uygulanır
    const x = R(), q = b.r; if (b.gear) { const g = rollGear(r, b.r); r.gear.push(g); return { k: 'gear', g, r: g.r }; }
    if (q < 3 && x < 0.13) { const t = pick(typesIn(r)); r.dye[t] = (r.dye[t] || 0) + 1 + q; return { k: 'dye', t, n: 1 + q, r: q }; }
    if (q < 3 && x < 0.23) { const n = Math.round((14 + 16 * q) * (1 + 0.1 * r.wave)); r.ip += n; return { k: 'ip', n, r: q }; }
    if (x > 0.9) { const pool = q >= 2 ? ['yildiz', 'ejder', 'ejder'] : q ? TYPES : typesIn(r), t = pick(pool), n = 1 + (q && t !== 'yildiz' ? 1 : 0); return { k: 'motif', t, n, r: q }; }
    const id = relOf(r, q); r.rel[id] = rel(r, id) + 1; return { k: 'rel', id, r: q };
  }
  const addMotif = (r, t, n) => { r.basket[t] = (r.basket[t] || 0) + n; };
  function rollGear(r, q) { const slot = pick(Object.keys(SLOTS)), n = [1, 2, 3, 4, 4][q], lv = r.wave, aff = [], keys = Object.keys(AFF).filter(k => !AFF[k].rare || q >= 2); while (aff.length < n) { const k = pick(keys); if (aff.some(a => a.k === k)) continue; const [a, b] = AFF[k].v, v = AFF[k].rare ? 1 : Math.round((a + R() * (b - a)) * (1 + 0.22 * q) * (1 + 0.035 * lv)); aff.push({ k, v, ...(k === 'type' ? { x: pick(TYPES) } : {}) }); } return { id: Date.now().toString(36) + Math.floor(R() * 1e6).toString(36), slot, r: q, lv, aff, nm: [GNAME.suf[Math.floor(R() * GNAME.suf.length)], q] }; }
  const gearName = g => `${g.r >= 1 && g.nm[0] ? g.nm[0] + ' ' : ''}${GNAME.pre[g.r]} ${{ mekik: 'Mekiği', kirkit: 'Kirkiti', tarak: 'Tarağı', ig: 'İği' }[g.slot]}`;
  const salvage = g => [3, 7, 16, 40, 90][g.r];
  // çerçi
  const price = (r, base) => Math.max(1, Math.round(base * (1 + 0.11 * (r.wave - 1))));
  function stock(r) { const o = []; for (let i = 0; i < 3; i++) { let q = rarity(r), id = relOf(r, q); if (o.some(a => a.id === id)) id = relOf(r, q); o.push({ k: 'rel', id, r: q, p: price(r, [16, 32, 58, 105][q]) }); } const t = pick(typesIn(r)); o.push({ k: 'dye', t, n: 1, r: 1, p: price(r, 20) }); const nt = pick(TYPES); o.push(R() < 0.5 && Object.keys(r.basket).filter(k => r.basket[k] > 0).length > 3 ? { k: 'cut', r: 1, p: price(r, 18) } : { k: 'motif', t: nt, n: 2, r: 1, p: price(r, 18) }); if (r.warp < r.warpMax) o.push({ k: 'warp', n: 4, r: 0, p: price(r, 15) }); return o; }
  function buy(r, o, arg) { if (o.sold || r.ip < o.p) return false; r.ip -= o.p; o.sold = 1; if (o.k === 'rel') r.rel[o.id] = rel(r, o.id) + 1; if (o.k === 'dye') r.dye[o.t] = (r.dye[o.t] || 0) + o.n; if (o.k === 'motif') addMotif(r, o.t, o.n); if (o.k === 'warp') r.warp = Math.min(r.warpMax, r.warp + o.n); if (o.k === 'cut' && arg) r.basket[arg] = Math.max(0, r.basket[arg] - 2); return true; }
  const coreOffer = r => { const a = Object.keys(CORE).filter(k => !has(r, k)); const o = []; while (o.length < 3 && a.length) o.push(a.splice(Math.floor(R() * a.length), 1)[0]); return o; };
  function takeCore(r, k) { r.core.push(k); if (k === 'c_yildiz') addMotif(r, 'yildiz', 1); if (k === 'c_sandik') addMotif(r, 'sandik', 2); if (k === 'c_kan') { r.warpMax = Math.max(6, r.warpMax - 4); r.warp = Math.min(r.warp, r.warpMax); } if (k === 'c_kazan') { const e = typesIn(r).sort((a, b) => r.basket[a] - r.basket[b]); if (e.length > 2) r.basket[e[0]] = 0; r.basket[e[e.length - 1]] += 2; } if (k === 'c_genis') { r.cols = 6; for (const c of r.cloth) if (c.c.length < 6) { c.c.push(wpick(r.basket)); c.g.push(0); } } }
  // istatistik
  function stats(r) {
    const u = r.up, g = r.g, s = { dmg: 1 + 0.08 * rel(r, 'puskul') + 0.06 * (u.boya || 0) + (g.dmg || 0) / 100, hp: 1 + 0.12 * rel(r, 'astar') + 0.06 * (u.yun || 0) + (g.hp || 0) / 100, as: 1 + 0.07 * rel(r, 'kil') + (g.as || 0) / 100, crit: 0.05 * rel(r, 'igne') + (g.crit || 0) / 100, critD: 1.8 + 0.4 * rel(r, 'uc'), armor: 2 * rel(r, 'mum'), regen: 0.012 * rel(r, 'cay'), ip: 1 + 0.12 * rel(r, 'makara') + (g.ip || 0) / 100, boss: 1 + (g.boss || 0) / 100, kirkit: 1 + rel(r, 'kirkit') + (g.kirkit || 0) / 100, type: {} };
    for (const t of TYPES) s.type[t] = 1 + 0.2 * (r.dye[t] || 0); s.rel = { ...r.rel }; s.gtype = g.type || {}; s.liveNeed = Math.max(6, Math.round((28 + 11 * r.wave) * (has(r, 'c_ig') ? 0.6 : 1) * (1 - Math.min(0.4, (g.live || 0) / 100)))); s.perk = KILIM[r.kid].perk; s.paths = r.paths; return s;
  }
  const power = r => { const s = stats(r); return Math.round(r.army.reduce((a, u) => a + TMUL[u.tier] * 10 * s.type[u.type] * s.dmg * s.as * Math.sqrt(s.hp), 0)); };
  function endWave(r) { r.wave++; r.wavePulls = 0; r.wavePaid = 0; r.shiftUsed = 0; r.waveBonus = 0; }
  const buttons = r => Math.round((r.wave - 1) * 4 + r.kills / 33 + r.stats.bosses * 14);
  const bump = n => { uid = Math.max(uid, n + 1); };
  return { setRng, newRun, roll, shifted, evaluate, reward, commit, cost, pay, shiftMax, bestShift, score, wants, addUnit, setPath, rarity, bundle, open, addMotif, rollGear, gearName, salvage, stock, buy, coreOffer, takeCore, stats, power, endWave, buttons, has, rel, typesIn, need, bump, luck, gearSum, get R() { return R; } };
})();
