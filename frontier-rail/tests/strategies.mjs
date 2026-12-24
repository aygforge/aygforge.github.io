// Winning command sequences for every scenario. Only public commands are used; nothing touches cash, goals or deliveries.
import { cmd, must, st, track, line, run, newGame, previewTrack } from './lib.mjs';
import { CITIES, siteById } from '../src/data/registries.js';
import { goalVal, goalsOf, scnById } from '../src/modes/scenarios.js';
const at = (S, site, fam) => Object.values(S.nodes).find(n => n.t === 'st' && n.owner === 'me' && n.site === site && (!fam || n.fam === fam)).id;
const tr = (S, model) => Object.values(S.trains).filter(t => t.co === 'me' && (!model || t.model === model)).map(t => t.id);
const put = (S, kind, stops, ids, o = {}) => { const t = S.trains[ids[0]]; const r = must(cmd(S, 'route', { kind, stops, model: t.model, wag: t.wag, ...o }), 'route').id; for (const id of ids) must(cmd(S, 'assign', { id, route: r }), 'assign'); return r; };
const up = (S, ids) => ids.forEach(n => must(cmd(S, 'upStation', { n }), 'upStation'));
export const PLAN = {
  S01: { b: S => { const a = st(S, 'C01A'), b = st(S, 'C01B'); track(S, a, b); line(S, 'regional', [a, b], 'P01', 1, { head: 60 }); } },
  S02: { b: S => { const a = at(S, 'F01A'), b = at(S, 'F01B'); track(S, a, b); line(S, 'freight', [a, b], 'F01', 1, { load: '80', head: 120 }, [['HOP', 3]]); } },
  S03: { b: S => { const a = at(S, 'F02A'), b = at(S, 'F02B'); track(S, a, b); line(S, 'freight', [a, b], 'F03', 1, { load: '80', head: 120 }, [['INT', 5]]); } },
  S04: { b: S => { const d = st(S, 'C02C'), c = st(S, 'C02F'), a = at(S, 'C02B'), b = at(S, 'C02D'); track(S, b, c); track(S, a, d); up(S, [c]); put(S, 'regional', [d, a, b, c], tr(S, 'P03'), { head: 60, price: 80 }); line(S, 'regional', [c, b, a, d], 'P01', 1, { head: 60, price: 80 }); } },
  S05: { b: S => { const a = at(S, 'F03A'), b = at(S, 'F03B'); track(S, a, b); put(S, 'freight', [a, b], tr(S, 'F03'), { load: '80', head: 120 }); } },
  S06: { b: S => { const a = at(S, 'C03B'), b = at(S, 'C03F'), d = st(S, 'C03D'); track(S, a, d); track(S, d, b); up(S, [d]); put(S, 'regional', [a, d, b], tr(S, 'P05'), { head: 60, price: 78 }); } },
  S07: { b: S => { const a = at(S, 'F04A'), b = at(S, 'F04C'), c = at(S, 'C04C', 'F'); track(S, a, b); track(S, b, c); line(S, 'freight', [a, b], 'F03', 1, { load: '80', cargo: 'GR' }, [['HOP', 4]]); line(S, 'freight', [b, c], 'F01', 1, { load: '80', cargo: 'FD' }, [['BOX', 5]]); } },
  S08: { b: S => { const a = at(S, 'F04C'), b = at(S, 'F04D'), c = st(S, 'C04C', 'F'), e = st(S, 'C04E', 'F'); track(S, b, c, { elec: true }); track(S, a, e, { elec: true }); put(S, 'freight', [c, b, a, e], tr(S, 'F04'), { load: 'now', head: 240, cargo: 'RF' }); line(S, 'freight', [a, b], 'F01', 1, { load: '80', cargo: 'FD', head: 240 }, [['BOX', 4]]); }, d: (S, day) => { if (day === 1) { const f = st(S, 'C04F', 'F'), b = at(S, 'F04D'); track(S, b, f); } if (day === 2) { const f = at(S, 'C04F', 'F'), b = at(S, 'F04D'); line(S, 'freight', [b, f], 'F01', 1, { load: '50', cargo: 'RF', head: 240 }, [['REF', 2]]); } } },
  S09: { b: S => { const a = at(S, 'C05A'), b = at(S, 'C05B'); put(S, 'commuter', [a, b], tr(S, 'P06'), { head: 30, price: 85 }); } },
  S10: { b: S => { const a = at(S, 'C05A'), b = at(S, 'C05F'), e = Object.values(S.edges).map(x => x.id); must(cmd(S, 'upTrack', { edges: e, up: { lanes: 1, hs: 1 } }), 'hs'); line(S, 'highspeed', [a, b], 'P08', 1, { head: 180, price: 95 }); } },
  S11: { b: S => { const p = at(S, 'C06C', 'F'), q = st(S, 'F06C', 'F'), e = at(S, 'F06D'); up(S, [q]); track(S, q, e); track(S, q, p); const t = line(S, 'freight', [e, q, p], 'F06', 1, { load: '50', cargo: 'EN', head: 120 }, [['HEAVY', 4]]); void t; const id = tr(S, 'F06')[0]; put(S, 'freight', [q, e], [id], { load: '50', cargo: 'ST' }); line(S, 'freight', [q, e], 'F01', 1, { load: '50', cargo: 'EL' }, [['BOX', 2]]); } },
  S12: { b: S => { // wave 1: densest metro corridor; later waves are paid from real income
      const n = {}; for (const c of ['C05A', 'C05F', 'C06F', 'C04C']) n[c] = at(S, c); for (const c of ['C05B', 'C05E', 'C05D', 'C04D', 'C04F', 'C06D', 'C06E']) n[c] = st(S, c); const T = (a, b) => track(S, n[a], n[b]);
      T('C05A', 'C05B'); T('C05B', 'C05E'); T('C05E', 'C05F'); T('C05F', 'C05D');
      put(S, 'regional', [n.C04C, n.C05A, n.C05F], tr(S, 'P07'), { head: 180, price: 90 }); line(S, 'regional', [n.C05A, n.C05B, n.C05E, n.C05F, n.C05D], 'P03', 1, { head: 60, price: 90 });
      T('C04C', 'C04D'); T('C06F', 'C06D'); T('C06F', 'C06E'); T('C04C', 'C04F'); line(S, 'regional', [n.C04D, n.C04C, n.C04F], 'P01', 1, { head: 180, price: 90 }); line(S, 'regional', [n.C06D, n.C06F, n.C06E], 'P01', 1, { head: 240, price: 90 });
      must(cmd(S, 'sell', { id: tr(S, 'F07')[0] })); const p = st(S, 'F05C', 'F'), q = st(S, 'C05D', 'F'); track(S, p, q); line(S, 'freight', [p, q], 'F02', 1, { load: '80', head: 120 }, [['INT', 3]]);
    }, d: (S, day) => { const cash = () => S.cos.me.cash / 100, has = c => Object.values(S.nodes).some(q => q.site === c);
      if (day === 1) cmd(S, 'loan', { id: 'L1' }); if (day >= 30) cmd(S, 'loan', { id: 'L2' }).ok || cmd(S, 'loan', { id: 'L3' }); for (let z = 0; z < 2; z++) { let best = null; // cheapest unserved city next to the current network
      for (const c of CITIES) { if (has(c.id)) continue; for (const n of Object.values(S.nodes)) { if (n.t !== 'st' || n.owner !== 'me' || n.fam === 'F' || !siteById[n.site].role) continue; const d = Math.hypot(n.x - c.x, n.y - c.y); if (d < 45 && siteById[n.site].region === c.region && (!best || d < best.d)) best = { d, c: c.id, n: n.id }; } }
      if (best && cash() > best.d * 15500 + 55000 + (day > 20 ? 205000 : 240000)) { const c = st(S, best.c); const p = previewTrack(S, 'me', { a: { n: c }, b: { n: best.n } }); if (p.ok && Math.min(...p.opts.map(o => o.cost)) + (day > 20 ? 205000 : 240000) < cash()) { track(S, c, best.n, { maxGrade: 40 }); line(S, 'regional', [c, best.n], 'P01', 1, { head: 240, price: 90 }); } } } } },
};
export function play(id, seed = 1, log) {
  const S = newGame({ seed, scenario: id }); PLAN[id].b(S); const left = S.cos.me.cash / 100; const d = PLAN[id].d; let day = 0; while (!S.scn.res) { run(S, 1440); day++; if (d && !S.scn.res) d(S, day); if (log && day % 5 === 0) console.log(day, goalsOf(scnById[id], 3).map(g => g.k + '=' + goalVal(S, g.k) + '/' + g.g).join(' '), Math.round(S.cos.me.cash / 100)); } return { S, left, res: S.scn.res, day };
}
if (process.argv[1].endsWith('strategies.mjs')) for (const id of process.argv[2] ? process.argv[2].split(',') : Object.keys(PLAN)) { try { const r = play(id, +process.argv[3] || 1, process.argv[4]); console.log(id, 'medal', r.res.medal, 'day', r.day, 'cash after build', Math.round(r.left), r.res.vals.map(v => v.join('=')).join('  '), r.S.over && r.S.over.why); } catch (e) { console.log(id, 'ERR', e.message.slice(0, 300)); } }
