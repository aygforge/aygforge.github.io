// The combat view. Reads the simulation, never writes to it. Everything is drawn at logical resolution and scaled by whole pixels.
import { MU, TPS, MOVE, FLOW } from '../data/balance.js';
import { ENEMY } from '../data/enemies.js';
import { GEARS } from '../data/gear.js';
import { SKILL } from '../data/skills.js';
import { equipped, styleOf } from '../sim/stats.js';
import { painter, FX, SKFX, ELC, projSprite, numSprite } from './fx.js';
import { HERO_STRIDE, HERO_ANIMS } from './hero.js';
import { heroFrame, foeFrame, sceneOf, CACHE, iconCanvas, townStrip, npcFrame, fireFrame } from './cache.js';
import { TOWN_W, TOWN_START } from '../data/town.js';
import { SCENE_W, SCENE_H, GROUND_Y } from './scenes.js';
import { MUT_TINT } from './foes.js';
const wrap = (v) => v - Math.floor(v);
const cl = (v, a, b) => (v < a ? a : v > b ? b : v), floor = Math.floor;
export const QUALITY = { low: { cache: 24e6, part: 0.35, light: 0, dpr: 1 }, medium: { cache: 48e6, part: 0.7, light: 0.7, dpr: 1.5 }, high: { cache: 96e6, part: 1, light: 1, dpr: 2 } };
export function lookOf(S) {
  const e = equipped(S), T = (s) => (e[s] ? GEARS[e[s].b].T : 0), st = styleOf(S);
  return { style: st, main: T('main') || 1, off: e.off ? { type: GEARS[e.off.b].type, T: T('off') } : null, head: T('head'), body: T('body') || 1, legs: T('legs') || 1, boots: T('boots') || 1, charm: T('charm'), ring: T('ring'), arrow: (S.items.arrow_silver > 0 && !(S.items.arrow_steel > 0)) ? 'silver' : 'steel' };
}
let vs = 12345; const rnd = () => { vs = Math.imul(vs ^ vs >>> 15, 2246822507) + 0x9e3779b9 | 0; return ((vs ^ vs >>> 13) >>> 0) / 4294967296; };

export function createStage(cv) {
  const X = cv.getContext('2d', { alpha: false }), lo = document.createElement('canvas'), L = lo.getContext('2d'), G = painter(L);
  const s = { cv, w: 320, h: 180, k: 2, q: QUALITY.high, qn: 'high', reduce: false, scene: null, sid: null, cam: 0, trav: 0, owe: 0, eStride: 0, hx: 0, clock: 0, real: 0, list: [], proj: [], words: [], amb: [], shakeT: 0, shakeA: 0, fl: null, corpse: null, foe: null, hurtH: 0, hurtE: 0, hsx: 80, sep: 0, look: null, mode: 'idle', H: [0, 0], E: [0, 0], HF: [0, 0], EF: [0, 0], sceneFade: 0, warm: [], frames: 0, ft: [], heroAnim: 'idle', showNum: true, tip: [0, 0], pet: 0, boltT: 5 };
  s.resize = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(s.q.dpr, window.devicePixelRatio || 1, 2), W = Math.max(64, Math.round(r.width * d)), H = Math.max(64, Math.round(r.height * d));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    let k = Math.max(1, Math.round(H / 172)); if (W / k < 190) k = Math.max(1, floor(W / 190)); s.k = k; s.w = Math.ceil(W / k); s.h = Math.ceil(H / k); if (lo.width !== s.w || lo.height !== s.h) { lo.width = s.w; lo.height = s.h; } L.imageSmoothingEnabled = false; s.oy = s.h - 184; if (s.h > 200) s.oy = s.h - 184;
  };
  s.quality = (n) => { s.qn = n; s.q = QUALITY[n] || QUALITY.high; CACHE.limit = s.q.cache; s.resize(); s.amb = []; };
  s.setScene = (id) => { if (s.sid === id) return; s.sid = id; s.scene = sceneOf(id); s.amb = []; s.cam = s.trav = s.owe = 0; s.corpse = null; s.sceneFade = 1; const m = s.scene.mark; if (m) s.trav = m - 200; s.townT = null; s.townCb = null; if (id === 'town') { s.trav = s.townX || TOWN_START; s.face = 1; } };
  // ---------- the town: the hero walks to a spot, then the callback opens the talk
  s.npcs = []; s.chapters = 0; s.walkTo = (x, cb) => { if (s.sid !== 'town') { if (cb) cb(); return; } x = cl(x, 24, TOWN_W - 24); if (s.reduce || Math.abs(x - s.trav) < 3) { s.trav = s.townX = x; s.townT = null; if (cb) cb(); return; } s.townT = x; s.townV = Math.max(105, Math.abs(x - s.trav) / 1.3); s.townCb = cb || null; };
  s.worldAt = (px) => s.cam + px * (s.cv.width / Math.max(1, s.cv.getBoundingClientRect().width)) / s.k;
  s.toScreen = (x) => (x - s.cam) * s.k * s.cv.clientWidth / Math.max(1, s.cv.width);
  s.groundCss = () => (GROUND_Y + s.oy) * s.k * s.cv.clientHeight / Math.max(1, s.cv.height); s.unit = () => s.k * s.cv.clientWidth / Math.max(1, s.cv.width);
  s.setLook = (l) => { s.look = l; for (const a of ['idle', 'walk', 'attack', 'hit']) s.warmHero(a); };
  s.warmHero = (a) => { const n = { idle: 6, walk: HERO_ANIMS.walk, attack: 10, hit: 4, cast: 8, skill: 10 }[a], l = s.look; for (let i = 0; i < n; i++) s.warm.push(() => heroFrame(l, a, (i + 0.1) / n)); };
  s.warmFoe = (o) => { const b = foeOpt(o, 0); for (const [a, n] of [['idle', 6], ['move', 8], ['attack', 8], ['death', 8], ['hurt', 3], ['cast', 8]]) for (let i = 0; i < n; i++) s.warm.push(() => foeFrame(o.id, a, (i + 0.1) / n, b)); };
  const foeOpt = (o, phase) => ({ boss: ENEMY[o.id].kind !== 'normal', phase: phase || 0, mut: o.mut || null, elite: !!o.elite });
  const pxOf = (boss) => cl((s.w * 0.70 - (boss ? 42 : 26)) / 6, 13, 27), sepOf = (d, boss) => (boss ? 42 : 26) + d / MU * pxOf(boss); // screen pixels per metre
  s.fx = (n, dur, at, o) => { o = o || {}; if (s.list.length > 60) return; s.list.push(Object.assign({ fn: n, t0: s.clock + (o.d || 0), dur, x: at[0] + (o.dx || 0), y: at[1], wx: s.cam, s: rnd() * 6.28, C: ELC[o.el] || o.C || ELC.phys }, o)); };
  s.shake = (a) => { if (!s.reduce) { s.shakeA = Math.max(s.shakeA, a); s.shakeT = 0.28; } };
  s.flash = (c, a) => { if (!s.reduce) s.fl = { c, a, t: 0.16 }; };
  s.word = (txt, at, col, big) => { if (!txt) return; let y = at[1] - 44; for (const w of s.words) if (Math.abs(w.x - at[0]) < 60 && Math.abs(w.y - y) < 9 && s.clock - w.t0 < 0.6) y -= 10; s.words.push({ txt, x: at[0], y, wx: s.cam, t0: s.clock, col: col || '#fff', big }); if (s.words.length > 12) s.words.shift(); };
  s.num = (n, side, col, big, pre) => { if (!s.showNum) return; const a = side === 'e' ? s.E : s.H; s.list.push({ fn: 'num', t0: s.clock, dur: big ? 0.95 : 0.75, x: a[0] + (rnd() - 0.5) * 24, y: a[1] - 16 - rnd() * 8, wx: s.cam, im: numSprite((pre || '') + n, col, big), vx: (rnd() - 0.5) * 16 }); };
  // ---------- simulation events
  s.events = (S, ev, T) => { // T: words supplied by the interface so that nothing here is language bound
    const R = S.run, f = R && R.f; place(S);
    for (const e of ev) switch (e.k) {
      case 'start': s.foe = { id: e.id, mut: e.mut, elite: e.elite }; if (ENEMY[e.id].kind !== 'normal') { s.shake(3); s.flash('#1a1030', 0.4); } break;
      case 'walk': if (R.next) s.warmFoe(R.next); break;
      case 'cast': { const k = SKILL[e.sk]; s.chargeC = ELC[k.el] || ELC.arcane; s.chargeT = s.clock; if (k.cost.mp) s.fx('rune', Math.max(0.4, e.dur / TPS), s.HF, { el: k.kind === 'heal' ? 'heal' : k.el, r: 22 }); break; }
      case 'release':
        if (e.side === 'h') { const k = e.sk && SKFX[e.sk]; if (k && k.R) k.R(s); if (e.summon) { for (let i = 0; i < e.summon; i++) s.proj.push({ sp: projSprite('imp'), t0: s.clock + 0.4 + i, dur: 0.42, from: 'pet', to: 'e', el: 'arcane', arc: 14 }); break; }
          if (k && k.pre === 'meteor') { s.fx('meteor', Math.max(0.12, (e.tv || 1) / TPS), s.E, { el: 'fire' }); break; } if (k && k.pre === 'chain') { s.list.push({ fn: 'chain', t0: s.clock, dur: 0.3, x: 0, y: 0, wx: s.cam, C: ELC.shock, s: 3 }); break; }
          if (e.tv) s.proj.push({ sp: e.style === 'bow' && !e.spell ? projSprite('arrow', e.ammo === 'silver' ? 'silver' : e.ammo === 'spectral' ? 'spectral' : 'steel') : projSprite(PJ[e.el] || 'arcane'), t0: s.clock, dur: Math.max(0.06, e.tv / TPS), from: 'h', to: 'e', el: e.el, big: !!e.sk }); }
        else if (e.tv) { const en = f && ENEMY[f.id]; s.proj.push({ sp: projSprite(en && en.r === 8 && e.el === 'arcane' ? 'ink' : PJ[e.el] || 'phys'), t0: s.clock, dur: Math.max(0.06, e.tv / TPS), from: 'e', to: 'h', el: e.el }); }
        if (e.side === 'e' && e.sp) { const el = e.el; if (e.sp === 'nova') s.fx('wave', 0.6, s.E, { el: el === 'phys' ? 'arcane' : el, r: 150 }); if (e.sp === 'heavy') { s.fx('crack', 0.8, s.HF, { el }); s.shake(4); } if (e.sp === 'leap') { s.fx('ring', 0.4, s.HF, { r: 44, el: 'phys' }); s.shake(3); } if (e.sp === 'silence') s.fx('wave', 0.7, s.E, { el: 'arcane', r: 110 }); if (e.sp === 'heal') s.fx('motes', 1, s.E, { el: 'heal', n: 16, plus: 1 }); if (e.sp === 'guard') s.fx('shield', 0.6, s.E, { el: 'holy' }); if (e.sp === 'reflect') s.fx('mirror', 0.6, s.E, { el: 'frost' }); }
        break;
      case 'hit': {
        const at = e.side === 'e' ? s.E : s.H, el = e.el || 'phys', big = e.crit || !!e.sk || (e.sp && e.sp !== 'basic');
        if (e.side === 'e') { s.hurtE = s.clock; const k = e.sk && SKFX[e.sk]; if (k && k.I) k.I(s); else if (s.look && s.look.style === 'blade' && !e.thorns && !e.echo && el !== 'arcane') s.fx('slash', 0.24, s.E, { r: 26, a0: rnd() < 0.5 ? -2.2 : 2, a1: rnd() < 0.5 ? 0.7 : -0.5, el: s.fxEl || 'phys', dx: -12 }); s.fx('hit', 0.28, s.E, { el, big: e.crit }); s.num(e.d, 'e', e.crit ? '#ffd257' : e.weak ? '#ffab6a' : e.res ? '#a8a4c0' : '#fff4e0', e.crit); if (e.crit) { s.word(T.crit, s.E, '#ffd257'); s.shake(2); } else if (e.weak && e.sk) s.word(T.weak, s.E, '#ffab6a'); }
        else { s.hurtH = s.clock; s.fx(e.blocked ? 'shield' : 'hit', e.blocked ? 0.35 : 0.28, s.H, { el: e.blocked ? 'holy' : el, big }); s.num(e.d, 'h', '#ff7a80', big && !e.blocked); if (e.blocked) s.word(T.block, s.H, '#ffe9b0'); else if (e.sp === 'pulse') s.fx('ring', 0.5, s.HF, { r: 40, el }); if (S.vit && f && R.D && e.d * MU > R.D.hp * MU * 0.18) s.shake(3); }
        break; }
      case 'miss': s.word(e.side === 'e' ? T.miss : e.far ? T.miss : T.dodge, e.side === 'e' ? s.E : s.H, '#c8d4f0'); if (e.side === 'h' && !e.far) s.fx('smoke', 0.4, s.HF, { el: 'phys' }); break;
      case 'dot': s.num(e.d, e.side, { bleed: '#ff7a80', burn: '#ff9a45', poison: '#a8e07a' }[e.st]); s.fx('burst', 0.4, e.side === 'e' ? s.E : s.H, { n: 5, el: { bleed: 'blood', burn: 'fire', poison: 'venom' }[e.st] }); break;
      case 'ward': s.fx('shield', 0.6, e.side === 'e' ? s.E : s.H, { el: 'frost' }); break;
      case 'wardbreak': s.fx('shards', 0.6, s.E, { el: 'frost' }); s.shake(2); break;
      case 'heal': s.num(e.d, e.side, '#8df0a0', e.src === 'potion' || e.src === 'skill', '+'); if (e.src === 'potion' || e.src === 'everlight' || e.side === 'e') s.fx('motes', 0.8, e.side === 'e' ? s.E : s.H, { el: 'heal', n: 10, plus: 1 }); break;
      case 'potion': s.fx('motes', 0.7, s.H, { C: e.id.includes('mp') ? ELC.frost : e.id.includes('hp') ? ELC.blood : ELC.heal, n: 9 }); break;
      case 'phase': s.fx('wave', 0.8, s.E, { el: 'blood', r: 170 }); s.fx('burst', 0.8, s.E, { n: 26, el: 'fire' }); s.shake(5); s.flash('#ffffff', 0.35); if (f) s.warmPhase(f, e.n); break;
      case 'pulse': s.fx('wave', 0.8, s.E, { el: e.st === 'shock' ? 'shock' : e.st === 'slow' ? 'frost' : e.st === 'burn' ? 'fire' : 'arcane', r: 160 }); break;
      case 'interrupt': s.word(T.broken, s.E, '#8fdcff', 1); s.fx('shards', 0.5, s.E, { el: 'arcane' }); break;
      case 'delay': s.word(T.delayed, s.E, '#c8a0ff'); break;
      case 'stagger': s.word(T.stagger, s.E, '#ffe07a', 1); s.stag = s.clock; break;
      case 'unbroken': s.word(T.unbroken, s.H, '#ffd257', 1); s.fx('pillar', 0.7, s.H, { el: 'holy', w: 18 }); break;
      case 'drain': s.fx('motes', 0.6, s.H, { el: 'arcane', n: 6 }); break;
      case 'kill': s.corpse = Object.assign({ t0: s.clock, wx: s.E[0] + s.cam, boss: ENEMY[e.id].kind !== 'normal', phase: f ? f.e.phase : 0 }, s.foe || { id: e.id }); s.foe = null; if (s.corpse.boss) { s.fx('wave', 1, s.E, { el: 'holy', r: 180 }); s.shake(6); s.flash('#fff3c0', 0.5); } s.proj = []; break;
      case 'reward': s.fx('coins', 1.1, [s.E[0], s.EF[1]], { n: 6 }); break;
      case 'level': s.fx('pillar', 0.9, s.H, { el: 'holy', w: 20 }); s.fx('ring', 0.8, s.HF, { r: 60, el: 'holy' }); s.word(T.level, s.H, '#ffd257', 1); break;
      case 'page': s.fx('pages', 1.6, s.H, {}); s.fx('pillar', 1, s.H, { el: 'holy', w: 14 }); break;
      case 'mastery': s.word(T.mastery, s.H, '#8fb0ff'); break;
      case 'defeat': s.proj = []; break;
    }
  };
  s.warmPhase = (f, p) => { const b = foeOpt(f.o, p); for (const a of ['idle', 'attack', 'cast']) for (let i = 0; i < 8; i++) s.warm.push(() => foeFrame(f.id, a, Math.min(0.99, (i + 0.1) / 8), b)); };
  // ---------- positions
  function place(S) {
    const R = S.run, f = R && R.f, boss = s.foe && ENEMY[s.foe.id].kind !== 'normal', gy = GROUND_Y + s.oy;
    s.HF = [s.hsx, gy]; s.H = [s.hsx, gy - 24]; const ex = s.hsx + s.sep; s.EF = [ex, gy]; s.E = [ex, gy - (boss ? 40 : 24)]; return f;
  }
  // ---------- frame. o: {dt real seconds, dts simulated seconds, frac 0..1 of the running tick}
  s.draw = (S, o) => {
    const dt = Math.min(0.1, o.dt), dts = Math.min(0.2, o.dts); s.real += dt; s.clock += dts || (o.freeze ? 0 : dt); s.frames++;
    const t0 = performance.now(); while (s.warm.length && performance.now() - t0 < 3) s.warm.shift()();
    const R = S && S.run, f = R && R.f, gy = GROUND_Y + s.oy, t = S ? S.tick + (o.frac || 0) : 0; if (!s.scene) return;
    // hero world position
    let hAnim = 'idle', hT = (s.real * 0.62) % 1, eAnim = 'idle', eT = (s.real * 0.7) % 1, foe = null, walking = false, sepT = s.sep, hAlpha = 1;
    if (f && (R.phase === 'fight' || R.phase === 'win' || R.phase === 'dead')) {
      const H = f.h, E = f.e, boss = f.boss; foe = Object.assign({ x: 0 }, f.o, { id: f.id }); const d = sepOf(E.x - H.x, boss); if (s.fid !== f.t0) { s.fid = f.t0; s.pHx = H.x; s.pEx = E.x; s.sep = d; s.owe = 0; s.mvE = 0; s.foe = { id: f.id, mut: f.o.mut, elite: f.o.elite }; s.hx0 = 0; }
      const spd = 1 - Math.exp(-dts * 14); s.sep += (d - s.sep) * spd; if (H.x !== s.pHx) { s.owe += (H.x - s.pHx) / MU * pxOf(boss); s.mvT = s.clock; } const go = s.owe * spd; s.owe -= go; s.trav += go; if (E.x !== s.pEx) { s.mvE = 1; s.mvET = s.clock; } s.pHx = H.x; s.pEx = E.x;
      if (R.phase === 'fight') {
        const a = H.act; if (a) { const w = a.w || 1, el = t - a.t0, q = el <= w ? el / w * 0.6 : 0.6 + 0.4 * (el - w) / Math.max(1, a.end - a.t0 - w); const sk = a.sk && SKILL[a.sk]; hAnim = sk ? (sk.cost.mp || !sk.m ? 'cast' : 'skill') : 'attack'; hT = cl(q, 0, 0.99); if (hAnim === 'skill' && s.look.style === 'bow') hAnim = 'attack'; if (el <= w && sk && s.q.part > 0.4) charge(sk, el / w); }
        else if (s.mvT && s.clock - s.mvT < 0.12) { hAnim = 'walk'; hT = wrap(s.trav / HERO_STRIDE); }
        if (s.clock - s.hurtH < 0.2 && (!a || (t - a.t0) / a.w < 0.4)) { hAnim = 'hit'; hT = (s.clock - s.hurtH) / 0.2; }
        const b = E.act; if (b && !b.idle) { const w = Math.max(1, b.hits[0] - b.t0), last = b.hits[b.hits.length - 1] - b.t0, el = t - b.t0; let q = el <= w ? el / w * 0.55 : el <= last ? 0.5 + 0.2 * (((el - w) / 5) % 1) : 0.62 + 0.38 * (el - last) / Math.max(1, b.end - b.t0 - last); const sp = b.sp && b.sp.t; eAnim = sp && !['heavy', 'multi', 'leap'].includes(sp) ? 'cast' : 'attack'; eT = cl(q, 0, 0.99); s.tele = sp && el <= w ? { sp, k: el / w } : null; }
        else { s.tele = null; if (s.mvET && s.clock - s.mvET < 0.12) { eAnim = 'move'; eT = s.eStride ? wrap(-(s.trav + s.sep) / Math.max(s.eStride, ENEMY[f.id].spd * pxOf(boss) / 3.2)) : (s.clock * 1.5) % 1; } }
        if (s.clock - s.hurtE < 0.14 && (!b || (t - b.t0) / b.w < 0.35)) { eAnim = 'hurt'; eT = (s.clock - s.hurtE) / 0.14; }
      } else if (R.phase === 'win') { hAnim = 'victory'; hT = cl(1 - (R.until - t) / (FLOW.victory * TPS), 0, 0.99); foe = null; s.tele = null; }
      else { hAnim = 'defeat'; const left = (R.until - t) / TPS, tot = FLOW.recovery; hT = cl((s.clock - (s.deadT || (s.deadT = s.clock))) / 0.9, 0, 0.99); s.tele = null; if (left < 1.1 && tot) { hAnim = 'defeat'; hT = cl(left / 1.1, 0, 0.99); } }
    } else if (R && R.phase === 'walk') {
      s.deadT = 0; const left = Math.max(0, (R.until - t) / TPS), nx = R.next, wk = left <= FLOW.walk + 0.05; s.tele = null; if (s.fid) { s.fid = 0; }
      if (wk && !o.freeze) { hAnim = 'walk'; walking = true; s.trav += dts * 52; hT = wrap(s.trav / HERO_STRIDE); } if (nx) { const boss = ENEMY[nx.id].kind !== 'normal'; foe = { ...nx, x: 0 }; s.foe = nx; s.sep = sepOf(MOVE.start * MU, boss) + Math.min(left, FLOW.walk) * 52 + (wk ? 0 : 400); }
    } else if (s.sid === 'town') {
      s.deadT = 0; s.foe = null; if (s.townT != null) { const d = s.townT - s.trav, m = dt * s.townV; s.face = d < 0 ? -1 : 1; if (Math.abs(d) <= m) { s.trav = s.townT; s.townT = null; const cb = s.townCb; s.townCb = null; s.face = 1; if (cb) setTimeout(cb, 0); } else { s.trav += Math.sign(d) * m; hAnim = 'walk'; hT = wrap(s.trav * s.face / HERO_STRIDE); } } s.townX = s.trav;
    } else if (R && R.phase === 'camp') { s.deadT = 0; s.foe = null; s.tele = null; s.fid = 0; hAnim = 'idle'; hT = (s.real * 0.4) % 1;
    } else { s.deadT = 0; if (!R) s.foe = null; if (R && R.phase === 'done' && R.wins) { hAnim = 'idle'; } if (R && R.phase === 'stop') hAnim = 'idle'; }
    if (hAnim !== 'defeat') s.deadT = hAnim === 'defeat' ? s.deadT : 0;
    // camera: fighters stay framed, the ground moves underneath
    const want = foe && R.phase !== 'walk' ? cl((s.w - s.sep) * 0.5 - 4, 36, s.w * 0.4) : R ? cl(s.w * 0.24, 44, 130) : s.w * 0.4;
    s.hsx += (want - s.hsx) * (1 - Math.exp(-dt * 3.4)); s.cam = s.trav - s.hsx; if (s.sid === 'town') { s.cam = s.w >= TOWN_W ? (TOWN_W - s.w) / 2 : cl(s.trav - s.w * 0.5, 0, TOWN_W - s.w); s.hsx = s.trav - s.cam; } place(S);
    // ---------- paint
    let ox = 0, oy = 0; if (s.shakeT > 0) { s.shakeT -= dt; ox = Math.round((rnd() - 0.5) * 2 * s.shakeA * (s.shakeT / 0.28)); oy = Math.round((rnd() - 0.5) * s.shakeA * (s.shakeT / 0.28)); if (s.shakeT <= 0) s.shakeA = 0; }
    L.setTransform(1, 0, 0, 1, 0, 0); if (s.oy > 0) { L.fillStyle = s.scene.top; L.fillRect(0, 0, s.w, s.oy + 1); } L.setTransform(1, 0, 0, 1, ox, oy);
    for (const l of s.scene.layers) { const c = Math.round(s.cam * l.k + (l.drift ? s.real * 1.6 : 0)); let q = -(((c % SCENE_W) + SCENE_W) % SCENE_W); for (; q < s.w; q += SCENE_W) L.drawImage(l.im, q, s.oy); }
    if (s.sid === 'town') street(gy);
    ambient(dt, false);
    const sh = (x, w) => { L.globalAlpha = 0.3; G.disc(x, gy + 1, w, w * 0.2 + 1, '#0c0818'); L.globalAlpha = 1; };
    const glows = [];
    if (s.corpse) { const c = s.corpse, k = (s.clock - c.t0) / 0.85, x = c.wx - s.cam; if (x < -90 || k > 6) s.corpse = null; else { const fr = foeFrame(c.id, 'death', Math.min(0.999, k), foeOpt(c, c.phase)); if (k > 1.6) L.globalAlpha = Math.max(0, 1 - (k - 1.6) / 1.4); G.img(fr.im, x - fr.gx, gy - fr.gy); L.globalAlpha = 1; } }
    if (foe) {
      const E = f && f.e, op = foeOpt(foe, E ? E.phase : 0), fr = foeFrame(foe.id, eAnim, eT, op), x = s.hsx + s.sep, big = op.boss, hv = ENEMY[foe.id].fly; s.eStride = fr.stride; if (x < s.w + 90) {
        sh(x, big ? 32 : 17); if (s.tele && f) telegraph(x, gy, big); if (f) back(E, x, gy, big, t); const px = floor(x - fr.gx), py = floor(gy - fr.gy); G.img(fr.im, px, py);
        if (s.clock - s.hurtE < 0.07 && !s.reduce) { L.globalAlpha = 0.55; L.globalCompositeOperation = 'lighter'; G.img(fr.im, px, py); L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; }
        if (foe.mut) aura(x, gy, MUT_TINT[foe.mut], big); if (f) front(E, x, gy, big, t, 'e'); for (const l of fr.lights) glows.push([px + l[0], py + l[1], l[2], l[3], l[4]]); } }
    if (s.look) { const H = f && f.h, fr = heroFrame(s.look, hAnim, hT), px = floor(s.hsx - 46), py = floor(gy - 82); s.heroAnim = hAnim; sh(s.hsx, 13); if (H && H.evT > t) { L.globalAlpha = 0.35; G.img(fr.im, px - 6, py); L.globalAlpha = 0.8; } if (s.sid === 'town' && s.face < 0) G.img(fr.im, floor(s.hsx - (fr.im.width - 46)), py, true); else G.img(fr.im, px, py); L.globalAlpha = 1; s.tip = fr.an && fr.an.tip ? [px + fr.an.tip[0], py + fr.an.tip[1]] : [s.hsx + 20, gy - 30]; s.hand = fr.an && fr.an.handF ? [px + fr.an.handF[0], py + fr.an.handF[1]] : s.tip; if (f && R.phase === 'fight') front(H, s.hsx, gy, false, t, 'h'); for (const l of fr.lights) glows.push([px + l[0], py + l[1], l[2], l[3], l[4]]); if (f && hasSummon(f, t)) { const im = projSprite('imp'); L.drawImage(im, floor(s.hsx - 34), floor(gy - 62 + Math.sin(s.real * 5) * 3)); } }
    if (R && R.phase === 'camp') { const x = s.hsx + 36, fr = fireFrame((s.real * 1.1) % 1); sh(x, 14); G.img(fr.im, floor(x - fr.gx), floor(gy + 3 - fr.gy)); glows.push([x, gy - 10, 34, '#ff9a3d', 1.4]); if (!s.reduce && s.clock - (s.campFx || 0) > 1.1) { s.campFx = s.clock; s.fx('motes', 1, s.H, { el: 'heal', n: 5, plus: 1 }); } }
    projectiles(); effects(); ambient(dt, true);
    if (s.q.light) { L.globalCompositeOperation = 'lighter'; for (const g of glows) glow(g[0], g[1], g[2] * 2.4, g[3], Math.min(0.3, 0.17 * g[4]) * s.q.light); L.globalCompositeOperation = 'source-over'; }
    if (s.fl) { s.fl.t -= dt; if (s.fl.t <= 0) s.fl = null; else { L.globalAlpha = s.fl.a * s.fl.t / 0.16; G.rect(-8, -8, s.w + 16, s.h + 16, s.fl.c); L.globalAlpha = 1; } }
    if (R && R.phase === 'dead') { L.globalAlpha = 0.42; G.rect(-8, -8, s.w + 16, s.h + 16, '#120a24'); L.globalAlpha = 1; }
    if (s.sceneFade > 0) { L.globalAlpha = cl(s.sceneFade, 0, 1); G.rect(-8, -8, s.w + 16, s.h + 16, '#0d0a18'); L.globalAlpha = 1; s.sceneFade -= dt * 2.6; }
    X.imageSmoothingEnabled = false; X.drawImage(lo, 0, 0, s.w * s.k, s.h * s.k); words();
  };
  function street(gy) { const T = townStrip(s.chapters), cx = Math.round(s.cam); L.drawImage(T.im, -cx, s.oy); if (s.q.light) { L.globalCompositeOperation = 'lighter'; for (const l of T.lights) { const x = l[0] - cx; if (x > -60 && x < s.w + 60) glow(x, l[1] + s.oy, l[2] * 1.5, l[3], Math.min(0.24, 0.13 * l[4]) * s.q.light * (0.92 + 0.08 * Math.sin(s.real * 5 + l[0]))); } L.globalCompositeOperation = 'source-over'; }
    s.npcs.forEach((n, i) => { const x = n.x - cx; if (x < -60 || x > s.w + 60) return; const fr = npcFrame(n.id, (s.real * 0.42 + i * 0.37) % 1); L.globalAlpha = 0.3; G.disc(x, gy - 2, 15, 4, '#0c0818'); L.globalAlpha = 1; G.img(fr.im, floor(x - fr.gx), floor(gy - 2 - fr.gy)); }); if (s.onTown) s.onTown(); }
  const hasSummon = (f, t) => f.q.some(p => p.who === 'h' && p.sk === 'A07' && p.at > t);
  const glows = new Map();
  function glow(x, y, r, c, a) { r = Math.max(2, Math.round(r)); const k = c + r; let im = glows.get(k); if (!im) { im = document.createElement('canvas'); im.width = im.height = r * 2; const q = im.getContext('2d'), g = q.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, c); g.addColorStop(0.4, c + '66'); g.addColorStop(1, c + '00'); q.fillStyle = g; q.fillRect(0, 0, r * 2, r * 2); if (glows.size > 300) glows.clear(); glows.set(k, im); } L.globalAlpha = Math.min(1, a); L.drawImage(im, floor(x - r), floor(y - r)); L.globalAlpha = 1; }
  function charge(sk, k) { const C = ELC[sk.kind === 'heal' ? 'heal' : sk.el] || ELC.phys, p = s.tip, n = 5; s.over = () => { for (let i = 0; i < n; i++) { const a = s.real * 7 + i * 1.257, r = 13 * (1 - k) + 3; G.dot(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, k > 0.6 ? 2 : 1, C[i % 3]); } }; }
  function telegraph(x, gy, big) { const T = s.tele, hot = { heavy: 'fire', multi: 'blood', leap: 'blood', nova: 'arcane', silence: 'arcane', guard: 'holy', reflect: 'frost', ward: 'frost', heal: 'heal' }[T.sp] || 'fire', C = ELC[hot], atk = ['heavy', 'multi', 'leap', 'nova'].includes(T.sp), cx = atk ? s.hsx : x, r = atk ? 30 : big ? 40 : 26; L.globalAlpha = 0.75; G.ring(cx, gy + 1, r, r * 0.24, C[2], 1); G.disc(cx, gy + 1, r * T.k, r * 0.24 * T.k, C[3]); G.ring(cx, gy + 1, r * T.k, r * 0.24 * T.k, C[1], 1); L.globalAlpha = 1; const y = gy - (big ? 108 : 66) - Math.sin(s.real * 9) * 1.5, k = floor(s.real * 8) % 2; G.rect(x - 2, y - 9, 4, 8, k ? C[1] : C[2]); G.rect(x - 2, y + 1, 4, 3, k ? C[1] : C[2]); }
  function back(E, x, gy, big, t) { if (E.guardT > t) { L.globalAlpha = 0.8; G.ring(x, gy - (big ? 40 : 22), big ? 46 : 27, big ? 46 : 27, '#ffe9b0', 1); L.globalAlpha = 1; } }
  function front(T, x, gy, big, t, side) {
    const r = big ? 50 : 28, cy = gy - (big ? 42 : 24), ward = side === 'e' ? T.ward > 0 : T.ward > 0 && T.wardT > t;
    if (ward) { const C = side === 'e' ? ELC.arcane : ELC.frost; L.globalAlpha = 0.16; G.disc(x, cy, r, r, C[2]); L.globalAlpha = 0.85; G.ring(x, cy, r, r, C[1], 1); G.ring(x, cy, r - 2, r - 2, C[2], 1, s.real % 6.28, s.real % 6.28 + 2.2); G.ring(x, cy, r - 1, r - 1, '#ffffff', 2, 3.7, 4.4); L.globalAlpha = 1; }
    if (side === 'e' && T.refT > t) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + s.real * 1.6; G.rect(x + Math.cos(a) * (r + 3) - 2, cy + Math.sin(a) * (r + 3) - 4, 4, 8, i % 2 ? '#dff8ff' : '#9fd8f0'); }
    const st = T.sts, n = s.q.part, w = big ? 30 : 15, on = (k) => st[k] && st[k].until > t;
    for (let i = 0; i < 4 * n + 1; i++) { const p = (s.real * 1.1 + i * 0.271) % 1, xx = x + Math.sin(i * 12.9 + floor(s.real * 1.1 + i * 0.271) * 3.1) * w;
      if (on('burn')) { G.dot(xx, gy - 6 - p * (big ? 74 : 44), p < 0.5 ? 3 : 2, p < 0.3 ? '#ffe07a' : p < 0.7 ? '#ff8a2c' : '#c23a1c'); } if (on('poison')) G.dot(xx + 4, gy - 10 - p * 40, p < 0.6 ? 2 : 1, i % 2 ? '#b8f07a' : '#6fc044'); if (on('bleed')) G.rect(xx - 3, gy - 34 + p * 32, 1, 3, '#d23f50'); if (on('slow')) { G.rect(xx, gy - 3 - (i * 7 % 9), 2, 3 + (i * 5 % 6), i % 2 ? '#e4f8ff' : '#9fdcf4'); } if (on('curse')) G.dot(xx - 2, cy - r * 0.6 + Math.sin(p * 6.28) * 5, 2, i % 2 ? '#b070d8' : '#5a2a7a'); }
    if (on('shock') && floor(s.real * 11) % 3 === 0) G.zig(x - w, cy - 8, x + w, cy + 10, '#fff39a', 1, floor(s.real * 11), 12);
    if (side === 'e' && s.stag && s.clock - s.stag < 0.8) for (let i = 0; i < 4; i++) { const a = s.real * 6 + i * 1.57; G.dot(x + Math.cos(a) * 14, gy - (big ? 92 : 58) + Math.sin(a) * 4, 3, '#ffe07a'); }
    if (side === 'h' && T.flowT > t) for (let i = 0; i < 3; i++) { const p = (s.real * 2 + i / 3) % 1; G.rect(x - 26 + p * 18, gy - 10 - i * 12, 8, 1, '#c8f0ff'); }
  }
  function aura(x, gy, c, big) { const w = big ? 32 : 18; for (let i = 0; i < 5; i++) { const p = (s.real * 0.7 + i * 0.2) % 1; G.dot(x + Math.sin(i * 7.7 + s.real) * w, gy - 4 - p * (big ? 80 : 46), p < 0.5 ? 2 : 1, c); } }
  function projectiles() {
    for (const p of s.proj) { const k = (s.clock - p.t0) / p.dur; if (k < 0) continue; const a = p.from === 'h' ? (s.look.style === 'staff' ? s.tip : [s.tip[0], s.H[1] - 4]) : p.from === 'pet' ? [s.hsx - 20, s.H[1] - 32] : [s.E[0] - 14, s.E[1]], b = p.to === 'e' ? [s.E[0] - 4, s.E[1]] : [s.H[0] + 4, s.H[1]], x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * (p.arc || 3), C = ELC[p.el] || ELC.phys, d = p.from === 'e' ? 1 : -1; if (k >= 1) { p.dead = 1; continue; }
      if (p.el !== 'phys' || p.big) for (let i = 1; i < 9; i++) G.dot(x + d * (6 + i * 3), y + Math.sin(i * 1.7 + s.real * 20) * (p.el === 'shock' ? 3 : 1.4), i < 4 ? 2 : 1, C[i < 3 ? 1 : i < 6 ? 2 : 3]); else G.rect(d < 0 ? x - 26 : x + 12, y, 12, 1, '#ffffff55'); G.img(p.sp, x - 17, y - 9, p.from === 'e'); if (s.q.light && p.el !== 'phys') { L.globalCompositeOperation = 'lighter'; glow(x, y, 20, C[2], 0.4); L.globalCompositeOperation = 'source-over'; } }
    s.proj = s.proj.filter(p => !p.dead); if (s.over) { s.over(); s.over = null; }
  }
  function effects() {
    for (const e of s.list) { const k = (s.clock - e.t0) / e.dur; if (k < 0) continue; if (k >= 1) { e.dead = 1; continue; } if (e.fn === 'num') { L.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; L.drawImage(e.im, floor(e.x + e.vx * k - e.im.width / 2), floor(e.y - 26 * (1 - Math.pow(1 - k, 2.4)))); L.globalAlpha = 1; } else if (e.fn === 'chain') { const q = floor(k * 7); G.zig(s.tip[0], s.tip[1], s.E[0], s.E[1], '#8a8af0', 3, q + 1, 22); G.zig(s.tip[0], s.tip[1], s.E[0], s.E[1], '#fff39a', 1, q + 4, 22); G.zig(s.tip[0], s.tip[1], s.E[0], s.E[1], '#ffffff', 1, q + 1, 22); } else { if (e.fn === 'pillar' || e.fn === 'wave') L.globalAlpha = 0.72; FX[e.fn](G, k, e.fn === 'pillar' ? Object.assign({}, e, { y: GROUND_Y + s.oy + 1 }) : e); L.globalAlpha = 1; } }
    if (s.list.length) s.list = s.list.filter(e => !e.dead);
  }
  // ---------- ambience
  const AMB = { leaf: 12, ash: 26, firefly: 14, snow: 44, storm: 46, dust: 18, glint: 14, page: 8 };
  function ambient(dt, front) {
    const k = s.scene.fx; if (!k) return; const n = Math.round((AMB[k] || 0) * s.q.part * (s.reduce ? 0.4 : 1) * s.w / 320); while (s.amb.length < n) s.amb.push({ x: rnd() * s.w, y: rnd() * s.h, v: 0.5 + rnd(), p: rnd() * 6.28, z: rnd() < 0.4 });
    if (s.amb.length > n) s.amb.length = n; const dc = front ? 0 : s.cam - (s.lastCam == null ? s.cam : s.lastCam); if (!front) s.lastCam = s.cam; const cold = s.scene.amb;
    for (const a of s.amb) { if (a.z !== front) { continue; } const z = a.z ? 1.1 : 0.7; a.x -= (s.ambD || 0) * z;
      switch (k) {
        case 'leaf': a.x -= dt * 14 * a.v; a.y += dt * 11 * a.v; { const w = Math.abs(Math.sin(s.real * 3 * a.v + a.p)) * 2 + 1; G.rect(a.x + Math.sin(s.real + a.p) * 5, a.y, w, 2, a.v > 1 ? '#c8a04a' : '#8fae5a'); } break;
        case 'ash': a.y -= dt * 13 * a.v; a.x += dt * 5 * Math.sin(s.real + a.p); G.dot(a.x, a.y, a.z ? 2 : 1, a.v > 1.1 ? '#ffb24a' : a.v > 0.8 ? '#ff7a2c' : '#8a7078'); break;
        case 'firefly': a.x += dt * 8 * Math.sin(s.real * 0.7 + a.p); a.y += dt * 6 * Math.cos(s.real * 0.9 + a.p * 2); if (Math.sin(s.real * 2 * a.v + a.p) > -0.2) { G.dot(a.x, a.y, 2, '#d8f07a'); if (s.q.light) { L.globalCompositeOperation = 'lighter'; glow(a.x + 1, a.y + 1, 7, '#a8d850', 0.35); L.globalCompositeOperation = 'source-over'; } } break;
        case 'snow': a.y += dt * 20 * a.v; a.x -= dt * 9 * a.v; G.dot(a.x + Math.sin(s.real + a.p) * 3, a.y, a.z ? 2 : 1, a.z ? '#ffffff' : '#cfe4f6'); break;
        case 'storm': a.y += dt * 230 * a.v; a.x -= dt * 70 * a.v; L.globalAlpha = 0.5; G.ln(a.x, a.y, a.x - 2, a.y + 7, a.z ? '#c8dcf8' : '#8a9ccc'); L.globalAlpha = 1; break;
        case 'dust': a.y -= dt * 3 * a.v; a.x += dt * 3 * Math.sin(s.real * 0.5 + a.p); if (Math.sin(s.real + a.p) > -0.4) G.dot(a.x, a.y, 1, a.v > 1 ? '#ffe8b0' : '#c8b8e8'); break;
        case 'glint': if (Math.sin(s.real * 1.6 * a.v + a.p) > 0.8) { G.rect(a.x - 1, a.y, 3, 1, '#ffffff'); G.rect(a.x, a.y - 1, 1, 3, '#ffffff'); } a.y += dt * 2; break;
        case 'page': a.x -= dt * 16 * a.v; a.y += dt * 7 * Math.sin(s.real * 1.4 + a.p); { const w = Math.abs(Math.sin(s.real * 2.2 * a.v + a.p)) * 5 + 1; G.rect(a.x, a.y, w, 6, '#d8cba4'); G.rect(a.x, a.y + 2, w * 0.6, 1, '#8a7a80'); } break;
      }
      if (a.y > s.h + 4) { a.y = -4; a.x = rnd() * s.w * 1.2; } if (a.y < -6) { a.y = s.h; a.x = rnd() * s.w; } if (a.x < -8) a.x += s.w + 14; if (a.x > s.w + 8) a.x -= s.w + 14; }
    if (!front) s.ambD = dc; else if (k === 'storm' && !s.reduce) { s.boltT -= dt; if (s.boltT < 0) { s.boltT = 6 + rnd() * 9; s.flash('#b8c8ff', 0.25); if (s.onThunder) s.onThunder(); } }
  }
  function words() { const k = s.k; X.textAlign = 'center'; X.textBaseline = 'alphabetic'; for (const w of s.words) { const q = (s.clock - w.t0) / 0.95; if (q >= 1) { w.dead = 1; continue; } const z = (w.big ? 10.5 : 8.5) * k * (q < 0.1 ? 0.7 + q * 3 : 1); X.font = '800 ' + Math.round(z) + 'px ' + FONT; X.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1; X.lineJoin = 'round'; X.lineWidth = Math.max(2, z * 0.28); X.strokeStyle = '#160e26'; const tw = X.measureText(w.txt).width / 2 + 4, x = cl(w.x * k, tw, cv.width - tw), y = Math.max(z, (w.y - 14 * q) * k); X.strokeText(w.txt, x, y); X.fillStyle = w.col; X.fillText(w.txt, x, y); X.globalAlpha = 1; } s.words = s.words.filter(w => !w.dead); }
  s.clear = () => { s.list = []; s.proj = []; s.words = []; s.corpse = null; s.foe = null; s.tele = null; s.fid = 0; };
  s.quality('high'); return s;
}
export const FONT = "system-ui,-apple-system,'Segoe UI',Roboto,'Noto Sans',sans-serif";
const PJ = { phys: 'phys', fire: 'fire', frost: 'frost', shock: 'shock', venom: 'venom', arcane: 'arcane' };
