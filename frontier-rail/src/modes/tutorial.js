// Tutorial steps watch real engine state; nothing is granted.
const st = (S, site, fr) => Object.values(S.nodes).find(n => n.t === 'st' && n.owner === S.me && n.site === site && (fr ? n.fam !== 'P' : n.fam !== 'F'));
const linked = (S, a, b) => a && b && Object.values(S.edges).some(e => (e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id)) || (a && b && Object.values(S.routes).some(r => r.co === S.me && r.stops.includes(a.id) && r.stops.includes(b.id)));
const T = (id, check, focus, act) => ({ id, check, focus, act });
export const TUTORIAL = [
  T('stA', S => st(S, 'C01A'), 'C01A', 'build'), T('stB', S => st(S, 'C01B'), 'C01B', 'build'), T('track', S => linked(S, st(S, 'C01A'), st(S, 'C01B')), 'C01B', 'track'),
  T('route', S => Object.values(S.routes).some(r => r.co === S.me && r.kind !== 'freight'), null, 'routes'), T('train', S => Object.values(S.trains).some(t => t.co === S.me && t.route), null, 'fleet'), T('pax', S => S.cos[S.me].k.pax > 0, null, 'watch'),
  T('frSt', S => st(S, 'F01A', 1) && st(S, 'F01B', 1), 'F01A', 'build'), T('frTrack', S => linked(S, st(S, 'F01A', 1), st(S, 'F01B', 1)), 'F01B', 'track'), T('frTrain', S => Object.values(S.trains).some(t => t.co === S.me && t.route && S.routes[t.route] && S.routes[t.route].kind === 'freight'), null, 'routes'), T('grain', S => S.cos[S.me].k.kg > 0, null, 'watch'),
  T('finance', S => S.seen && S.seen.fin, null, 'finance'), T('expand', S => Object.values(S.trains).filter(t => t.co === S.me).length >= 3 || Object.values(S.nodes).some(n => n.t === 'sd' && n.owner === S.me) || Object.values(S.edges).some(e => e.owner === S.me && e.lanes > 1) || S.cos[S.me].lic > 1, null, 'license'),
];
export function tickTutorial(S) { const t = S.tut; if (!t || !t.on) return; while (t.i < TUTORIAL.length && TUTORIAL[t.i].check(S)) { t.i++; S.news.push({ t: S.tick, k: 'tut', a: { i: t.i } }); } if (t.i >= TUTORIAL.length) t.on = false; }
