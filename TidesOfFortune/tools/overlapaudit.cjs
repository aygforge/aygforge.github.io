// Sahne çakışma denetimi: her olayın her seçeneğinde, yaklaşmadan seyre dönüşe kadar her karede
//  - gemi/tekne gövdelerinin (bizim gemimiz dahil) birbirinin üzerine binmesi (döndürülmüş dikdörtgen kesişimi)
//  - ekran dışı: oyuncu karar verirken görünür olması gereken sahne nesnesinin ekranın dışında/kenarında kalması
//  - (overlap:true işaretli, bilerek üst üste duran nesneler hariç)
//  - eşlik nesnelerinin (duman, fener, ışık…) taşıyıcısından kopması: sahnede birlikte doğan ve yakın duran
//    küçük nesne, taşıyıcı hareket ederken geride kalırsa
// Kullanım: node tools/overlapaudit.cjs [EVENT_ID] [seçenek]   (PREFIX=, SHARD=i/n, HTML=, SPEED=)
const { chromium } = require('playwright');
const path = require('path');
const [, , onlyId, onlyOpt] = process.argv;
const SPEED = Number(process.env.SPEED || 6);
const MIN = Number(process.env.MIN || 0.12); // raporlanacak en küçük kesişim oranı (küçük gövdenin alanına göre)

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 915, height: 412 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const URL = 'file://' + path.resolve(process.env.HTML || path.join(__dirname, '../dist/TidesOfFortune.html')) + `?lang=${process.env.TOF_LANG || 'tr'}&hiz=${SPEED}`;
  await page.goto(URL); await page.waitForTimeout(900);
  let all = onlyId ? [onlyId] : await page.evaluate(() => window.__tofAllEvents());
  if (process.env.PREFIX) all = all.filter((id) => process.env.PREFIX.split(',').some((p) => id.startsWith(p)));
  if (process.env.SHARD) { const [i, n] = process.env.SHARD.split('/').map(Number); all = all.filter((_, j) => j % n === i); }
  const rows = [];
  for (const id of all) {
    const nOpts = await page.evaluate((id) => window.__tofEventInfo(id).options, id);
    const list = onlyOpt != null ? [Number(onlyOpt)] : [...Array(nOpts).keys()];
    for (const k of list) {
      errors.length = 0;
      await page.goto(URL); await page.waitForTimeout(500);
      const ok = await page.evaluate(({ id, k }) => window.__tofForceEvent(id, k), { id, k });
      if (!ok) continue;
      await page.evaluate(() => {
        const DIMS = { rowboat: [16, 32], boat: [16, 30], raft: [24, 17], tentBoat: [20, 32], pressBoat: [52, 22] };
        const A = (window.__ov = { pairs: {}, drift: {}, off: [], on: true, done: false });
        const born = new Map(); // eşlik adayları: id → { parent, dx, dy }
        const obb = (e) => {
          if (e.kind === 'ship') { const d = window.__tofShipDims(e.level); return { x: e.x, y: e.y, w: d.beam * (e.scale || 1), h: d.len * (e.scale || 1), r: e.rot || 0 }; }
          const d = DIMS[e.kind]; if (!d) return null; const hz = /left|right/.test(e.opts?.dir || ''); return { x: e.x, y: e.y, w: d[hz ? 1 : 0] * (e.scale || 1), h: d[hz ? 0 : 1] * (e.scale || 1), r: e.rot || 0 };
        };
        const inside = (p, b) => { const c = Math.cos(-b.r), s = Math.sin(-b.r); const dx = p.x - b.x, dy = p.y - b.y; const lx = dx * c - dy * s, ly = dx * s + dy * c; return Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2; };
        const frac = (a, b) => { // a'nın b içinde kalan oranı (örnekleme)
          let n = 0, t = 0; const c = Math.cos(a.r), s = Math.sin(a.r);
          for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) { const lx = ((i + 0.5) / 6 - 0.5) * a.w, ly = ((j + 0.5) / 10 - 0.5) * a.h; t++; if (inside({ x: a.x + lx * c - ly * s, y: a.y + lx * s + ly * c }, b)) n++; }
          return n / t;
        };
        const f = () => {
          const T = window.__tof; const w = T.world; const d = T.ui.director;
          if (A.on && w.mode === 'sail') {
            const L = w.layout();
            const ours = { id: 'BİZ', o: { x: w.ship.x, y: w.ship.y, w: L.beam, h: L.len, r: (w.ship.rot || 0) + (w.extraRot || 0) } };
            const vis = (e) => (e.alpha ?? 1) > 0.3 && !e.leaving;
            const list = [ours, ...w.entities.filter((e) => vis(e) && !e.local && !e.overlap).map((e) => ({ id: e.id, o: obb(e) })).filter((x) => x.o)];
            for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
              const a = list[i].o, b = list[j].o;
              if (Math.hypot(a.x - b.x, a.y - b.y) > (Math.max(a.w, a.h) + Math.max(b.w, b.h)) / 2) continue;
              const small = a.w * a.h <= b.w * b.h ? [a, b] : [b, a];
              const v = frac(small[0], small[1]);
              const key = `${list[i].id}×${list[j].id}`;
              if (!A.pairs[key] || v > A.pairs[key].v) A.pairs[key] = { v, ph: d.phase };
            }
            // eşlik nesneleri: ilk görüldüğü karede 40 px içinde bir taşıyıcı (gemi/tekne/ada) varsa bağ kur, sonra kopmayı ölç
            for (const e of w.entities) {
              if (e.persist || e.local || e.leaving || obb(e) || e.kind === 'ship') continue;
              if (!born.has(e)) {
                let best = null, bd = 40;
                for (const p of w.entities) { if (p === e || p.leaving || !(obb(p) || /isle|island|lighthouse|fort|cave/i.test(p.kind || ''))) continue; const dd = Math.hypot(p.x - e.x, p.y - e.y); if (dd < bd) { bd = dd; best = p; } }
                born.set(e, best ? { p: best, dx: e.x - best.x, dy: e.y - best.y, px: best.x, py: best.y } : null);
                continue;
              }
              const b = born.get(e); if (!b || !w.entities.includes(b.p) || b.p.leaving) continue;
              if (e.tween && (e.tween.to.x != null || e.tween.to.y != null)) { b.dx = e.x - b.p.x; b.dy = e.y - b.p.y; b.px = b.p.x; b.py = b.p.y; continue; } // kendi hareketi: kopma sayılmaz
              const moved = Math.hypot(b.p.x - b.px, b.p.y - b.py);
              const gap = Math.hypot(e.x - b.p.x - b.dx, e.y - b.p.y - b.dy);
              if (moved > 20 && (e.alpha ?? 1) > 0.3) { const key = `${e.kind}#${e.id}←${b.p.id}`; if (!A.drift[key] || gap > A.drift[key].v) A.drift[key] = { v: gap, ph: d.phase }; }
            }
          }
          // karar anında ekran dışı/kenarda kalan sahne nesneleri (yarıdan fazlası görünmüyorsa)
          if (d.phase === 'PLAYER_DECISION' && !A.offChecked) {
            A.offChecked = true;
            const W = w.W, H = w.H;
            for (const e of w.entities) {
              if (e.persist || e.local || e.screen || e.leaving || (e.alpha ?? 1) < 0.3 || !e.encounter && !obb(e)) continue;
              if (/fog|mist|wave|rain|smoke|spark|stars|moon|cloud|storm|wind|shadow|danger|glyph|current|flash|frost|ray|beam|glow|rainbow/i.test(e.kind || '')) continue;
              const s = w.toScreen(e.x, e.y, W, H);
              const hb = obb(e); const rad = hb ? Math.max(hb.w, hb.h) / 2 : 12;
              if (s.x < -rad * 0 - 4 || s.x > W + 4 || s.y < 6 || s.y > H - 4) A.off.push(`${e.kind}#${e.id}(${Math.round(s.x)},${Math.round(s.y)})`);
            }
          }
          if (d.phase === 'NORMAL_SAILING' && A.exiting) A.done = true;
          requestAnimationFrame(f);
        };
        requestAnimationFrame(f);
      });
      const t0 = Date.now(); let chosen = false, exiting = false;
      while (Date.now() - t0 < 45000) {
        const st = await page.evaluate(() => ({ d: window.__tof.ui.director.phase, res: !!window.__tof.core.host()?.current?.result, id: window.__tof.core.host()?.current?.id, cine: !!document.querySelector('.cinematic'), done: window.__ov.done, rp: window.__tof.core.run?.phase }));
        if (st.cine) await page.evaluate(() => document.querySelector('.cinematic .cineBtn')?.click());
        if (st.d === 'PLAYER_DECISION' && !chosen && st.id === id) { chosen = true; const r = await page.evaluate((k) => window.__tof.ui.director.choose('o' + k), k); if (!r.ok) break; }
        if (st.d === 'OUTCOME_ANIMATION' && st.res && !exiting) {
          const idle = await page.evaluate(() => { const d = window.__tof.ui.director; return !d.steps.length && d.stepDur < 0 && !d.after; });
          if (idle) { await page.evaluate(() => { window.__ov.exiting = true; window.__tof.ui.director.continueAfter(); }); exiting = true; }
        }
        if (exiting && (st.done || st.rp !== 'voyage')) break;
        await page.waitForTimeout(80);
      }
      const A = await page.evaluate(() => window.__ov);
      const ov = Object.entries(A.pairs).filter(([, x]) => x.v >= MIN).map(([kk, x]) => `${kk} %${Math.round(x.v * 100)}@${x.ph.replace('ENCOUNTER_', '').replace('_ANIMATION', '')}`);
      const dr = Object.entries(A.drift).filter(([, x]) => x.v >= 24).map(([kk, x]) => `${kk} ${Math.round(x.v)}px@${x.ph.replace('ENCOUNTER_', '').replace('_ANIMATION', '')}`);
      const off = A.off || [];
      rows.push({ sc: `${id} o${k}`, ov, dr, off, err: errors.slice(0, 1) });
      const bad = ov.length || dr.length || off.length || errors.length;
      console.log(`${bad ? 'SORUN' : 'ok   '} ${id} o${k}${ov.length ? ' çakışma=' + ov.join(', ') : ''}${dr.length ? ' kopma=' + dr.join(', ') : ''}${off.length ? ' ekranDışı=' + off.join(', ') : ''}${errors.length ? ' HATA ' + errors[0] : ''}`);
    }
  }
  await browser.close();
  const bad = rows.filter((r) => r.ov.length || r.dr.length || r.off.length || r.err.length);
  console.log(`\n${rows.length} senaryo, ${bad.length} sorunlu`);
})();
