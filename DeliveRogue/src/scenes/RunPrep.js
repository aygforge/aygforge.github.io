// scenes/RunPrep.js — operations room (layout authority: reference/ui/88174.png).
// Mode > restaurant > chapter selection. Left: the reference's three stacked cards are used for chapter
// selection (previous / selected / next). Right: real route preview (built world, segments, hazards,
// pickup / checkpoint / drop), enemy threat, deliveries and reward preview. Below: obstacles, package
// rule, star goals + mastery, START RUN and loadout preview (active skin + real garage levels).
// No global Safe/Normal/Risky difficulty is added. Locked content always states its reason.
import { Save } from '../core/SaveManager.js';
import { Audio } from '../core/AudioManager.js';
import { Art } from '../core/Art.js';
import { T } from '../core/i18n.js';
import { View } from '../core/state.js';
import { clamp, esc } from '../core/util.js';
import { CHAPTERS, EPISODE_ORDER, epFirst, epOpen, xpBase } from '../data/chapters.js';
import { STAR_TIERS, chapterState, goalId, goalText } from '../data/goals.js';
import { Progression } from '../systems/Progression.js';
import { DISTRICTS, districtOf } from '../data/districts.js';
import { ENEMY_DB, ENEMY_SHORT } from '../data/enemies.js';
import { ENEMY_CATALOG } from '../data/enemyCatalog.js';
import { EPISODE_IDS } from '../data/ids.js';
import { MODES, MODIFIER_BY_ID, TIME_TRIALS, GRADES, BOSS_RUSH_TIERS, endlessCurve } from '../data/modes.js';
import { Modes } from '../systems/GameModeController.js';
import { SKILL_BY_ID, EVO_BY_ID } from '../data/skills.js';
import { PACKAGES, pkgOf } from '../data/packages.js';
import { chapterKey } from '../data/ids.js';
import { resolveMystery } from '../systems/PackageRules.js';
import { CONFIG } from '../data/config.js';
import { BOSSES } from '../data/bosses.js';
import { GARAGE_ORDER } from '../data/garage.js';
import { COSMETICS } from '../data/cosmetics.js';
import { icon } from '../ui/icons.js';
import { backdrop } from '../ui/SceneArt.js';
import { routeData, drawRoute } from '../ui/RoutePreview.js';
import { btn, fmtNum, stars } from '../ui/UITheme.js';
import { App } from '../ui/App.js';
import { Overlays } from '../ui/Overlays.js';

const DISTRICT_NAME = {}; ENEMY_CATALOG.forEach(e => { DISTRICT_NAME[e.districtCode] = e.districtName; });
const epDone = n => !!Save.data.bossClears[EPISODE_ORDER[n - 1]]; // mode unlocks: episode n boss beaten

function chapterEnemies(ch) {
  const m = new Map();
  ch.layout.forEach(([, en]) => en.split(/\s+/).filter(Boolean).forEach(sh => m.set(sh, (m.get(sh) || 0) + 1)));
  return [...m.entries()].map(([sh, n]) => ({ sh, n, d: ENEMY_DB[ENEMY_SHORT[sh]] }));
}

export const RunPrep = {
  id: 'RunPrep', hub: true, navIndex: 2, canvas: null,
  enter(ctx, params = {}) {
    const s = Save.data;
    // Phase 10: selected mode (locked modes fall back to the campaign)
    ctx.mode = params.mode || App.state.prepMode || 'campaign'; if (!Modes.unlocked(ctx.mode)) ctx.mode = 'campaign';
    const P = ctx.mode === 'nightmare' ? s.nm : s;
    ctx.sel = clamp(params.chapter || (ctx.mode === 'nightmare' ? App.state.nmChapter : App.state.prepChapter) || P.unlocked, 1, CHAPTERS.length);
    ctx.taEp = params.ep || App.state.taEp || 'COF';
    ctx.pan = 0; ctx.panDir = 1;
    ctx.root.style.backgroundImage = `url(${backdrop('prep', View.h)})`;
    this.render(ctx);
    ctx.on(ctx.root, 'click', e => this.onClick(e, ctx));
  },
  render(ctx) {
    const S0 = Save.data, nmMode = ctx.mode === 'nightmare', s = nmMode ? Object.assign({}, S0, S0.nm) : S0; // Nightmare: same screen over its own namespace
    App.state.prepMode = ctx.mode;
    const modes = MODES.map(m => {
      const unlocked = Modes.unlocked(m.id);
      const why = !m.implemented ? T('mode_soon') : unlocked ? '' : T('mode_lock', m.unlockEp);
      return `<button class="rp-chip ${m.id === ctx.mode ? 'on' : unlocked ? 'open' : 'off'}" data-a="mode" data-id="${m.id}" data-why="${esc(why)}">${unlocked ? '' : icon('lock')}${T('mode_' + m.id)}</button>`;
    }).join('');
    if (ctx.mode !== 'campaign' && !nmMode) { this.renderMode(ctx, modes); return; }
    const n = ctx.sel, ch = CHAPTERS[n - 1], locked = n > s.unlocked;
    if (nmMode) App.state.nmChapter = n; else App.state.prepChapter = n;
    const sc = ctx.root.querySelector('.rp-details'), st = sc ? sc.scrollTop : 0;
    // district chips: the 4 playable restaurants open in order (previous boss beaten); all 10 playable since Phase 08
    const eps = EPISODE_IDS.map((id, i) => {
      const D = DISTRICTS[id], open = !!D && epOpen(s, id), cur = id === ch.ep;
      const why = !D ? (i > 0 && !epDone(i) ? T('ep_lockPrev', DISTRICT_NAME[EPISODE_IDS[i - 1]]) : T('ep_soon')) : open ? '' : T('districtLocked', D.name, DISTRICTS[EPISODE_IDS[i - 1]].name);
      return `<button class="rp-chip ${cur ? 'on' : open ? 'open' : 'off'}" data-a="ep" data-ep="${id}" data-why="${esc(why)}">${open ? D.icon : icon('lock')}${DISTRICT_NAME[id]}</button>`;
    }).join('');
    const f0 = epFirst(ch.ep), f1 = f0 + 11, win = [n - 1, n, n + 1].map(k => clamp(k, f0, f1));
    if (n === f0) win.splice(0, 3, f0, f0 + 1, f0 + 2); if (n === f1) win.splice(0, 3, n - 2, n - 1, n);
    const cards = win.map(k => {
      const c = CHAPTERS[k - 1], lk = k > s.unlocked, done = s.completed[k - 1], on = k === n;
      const tone = lk ? 'locked' : on ? 'gold' : done ? 'teal' : 'blue';
      return `<button class="rp-card p-card p-${tone} ${on ? 'on' : ''}" data-a="sel" data-n="${k}">
        <div class="rp-card-h"><span class="rp-num">${lk ? icon('lock') : c.local}</span><span class="rp-cn">${esc(c.name)}</span></div>
        <div class="rp-card-m">${stars(s.stars[k - 1], 3, 'sm')}<span class="rp-pk" style="--pc:${pkgOf(c.pkg).color}">${c.boss ? districtOf(c.ep).icon + ' ' : ''}${T('pkgShort_' + c.pkg)}</span></div>
        <div class="rp-card-f">${lk ? T('lockedChapter') : on ? T('selectedRoute') : done ? T('chState_' + chapterState(s, c)) : T('tapToSelect')}</div></button>`;
    }).join('');
    const rd = routeData(ch), inf = rd.info, pk = pkgOf(ch.pkg);
    // Mystery: the rule is fixed per attempt in the save (re-opening RunPrep never rerolls it)
    let ruleId = pk.id;
    if (pk.rule === 'mystery' && !nmMode) { const key = chapterKey('campaign', ch.ep, ch.local); s.mysteries = s.mysteries || {}; if (!s.mysteries[key]) { s.mysteries[key] = { attempt: (s.mysteryAttempts = (s.mysteryAttempts || 0) + 1), rule: null }; s.mysteries[key].rule = resolveMystery(key, s.mysteries[key].attempt, ch); Save.write(); } ruleId = s.mysteries[key].rule; }
    const enemies = chapterEnemies(ch);
    const threat = enemies.map(e => `<span class="rp-en ${e.d.elite ? 'elite' : ''}" title="${esc(e.d.name)}"><img alt="" src="${Art.url(Art.portrait(e.sh))}"><b>×${e.n}</b></span>`).join('');
    const first = !s.completed[n - 1], rMul = nmMode ? CONFIG.modes.nightmare.reward : 1, firstBonus = (first ? Math.round(ch.coins * 0.5) : 0) + Math.round(ch.coins * (pk.reward - 1)) + (ch.boss && !s.bossClears[ch.ep] ? CONFIG.bossFirstClearCoins[ch.ep] : 0), xp = Math.round(xpBase(ch) * (first ? 1.5 : 1));
    const hz = districtOf(ch.ep).hazards;
    const obst = [
      inf.jets ? ['steam', T('ob_jets', inf.jets, T(hz.jet))] : null, inf.grates ? ['grate', T('ob_grates', inf.grates, T(hz.grate))] : null,
      inf.spill ? ['spill', T('ob_spill', T(hz.spill))] : null, inf.carts ? ['cart', T('ob_carts', inf.carts, T(hz.cart))] : null,
      inf.heals ? ['cross', T('ob_heal', inf.heals)] : null, inf.checkpoint ? ['flag', T('ob_check')] : null,
      inf.risky ? ['skull', T('ob_risky')] : null,
    ].filter(Boolean).map(([ic, t]) => `<div class="rp-li">${icon(ic)}<span>${t}</span></div>`).join('') || `<div class="rp-li muted">${T('ob_none')}</div>`;
    // Phase 09: star goals are bits (earned in any successful runs, never lost); a legacy count without bits shows as earned
    const mask = s.starMask[n - 1], legacyExtra = s.stars[n - 1] - [0, 1, 1, 2, 1, 2, 2, 3][mask];
    const goals = [[mask & 1, T('goal_1')], [mask & 2, goalText(ch, ch.starGoals[0])], [mask & 4, goalText(ch, ch.starGoals[1])]]
      .map(([ok, t]) => `<div class="rp-li ${ok ? 'ok' : ''}" data-goal>${icon('star', !!ok)}<span>${t}</span></div>`).join('') + (legacyExtra > 0 ? `<div class="rp-li muted">${T('legacyStars', legacyExtra)}</div>` : '');
    const mast = ch.masteryGoals.map(g => { const ok = !!s.mastery2[goalId(ch, g)]; return `<div class="rp-li ${ok ? 'ok' : ''}" data-mastery>${ok ? icon('check') : icon('trophy')}<span>${goalText(ch, g)} <em>+${CONFIG.masteryCoins}</em></span></div>`; }).join('')
      + `<div class="rp-li muted"><span>${T('chState')}: <b>${T('chState_' + chapterState(s, ch))}</b></span></div>`;
    // per-district star rewards 12 / 24 / 36, claim once
    const epStars = CHAPTERS.filter(c => c.ep === ch.ep).reduce((a, c) => a + s.stars[c.n - 1], 0);
    const tiers = STAR_TIERS.map(t => { const key = ch.ep + ':' + t, got = s.starClaims[key], ready = !got && epStars >= t;
      return `<button class="rp-tier ${got ? 'got' : ready ? 'ready' : ''}" data-a="startier" data-ep="${ch.ep}" data-t="${t}" ${ready ? '' : 'disabled'}>${icon('star', true)}${t}<small>${got ? T('claimed') : icon('coin') + fmtNum(CONFIG.starRewardCoins[t])}</small></button>`; }).join('');
    const tot = Modes.totals();
    const starBox = nmMode ? `<div class="rp-box p-card p-navy wide rp-nmtot"><div class="rp-bh">☠ ${T('nmTotals')}</div><div class="rp-li">${icon('star', true)}<span>${T('nmStarsN', tot.nmStars, 360)} · ${T('nmMasteryN', tot.nmMastery, 240)}</span></div><div class="rp-li muted"><span>${T('allTotals', tot.stars, tot.starsMax, tot.mastery, tot.masteryMax)}</span></div><div class="rp-li muted"><span>${T('nmRules')}</span></div></div>` : `<div class="rp-box p-card p-navy wide"><div class="rp-bh">${T('starRewards', districtOf(ch.ep).name)} <small>${epStars}/36${s.grandmaster[ch.ep] ? ' · 👑 ' + T('grandmaster') : ''}</small></div><div class="rp-tiers">${tiers}</div></div>`;
    const skin = COSMETICS.find(c => c.id === s.cosmetics.selected) || COSMETICS[0];
    const loadout = `<div class="rp-load"><span class="rp-load-l">${T('loadout')}</span><img class="rp-skin" alt="" src="${Art.url(Art.courierPortrait(skin.id))}">${GARAGE_ORDER.map(id => `<span class="rp-gear"><img alt="" src="${Art.url(Art.garageIcon(id))}"><b>${s.garage[id]}</b></span>`).join('')}</div>`;
    ctx.root.innerHTML = `<div class="rp">
      <div class="rp-sign"><span>${nmMode ? '☠ ' + T('mode_nightmare') : T('runprep')}</span></div>
      <div class="rp-chips">${modes}</div>
      <div class="rp-chips">${eps}</div>
      <div class="rp-main ${nmMode ? 'nm' : ''}">
        <div class="rp-cards">${btn(icon('up'), `data-a="step" data-d="-1" aria-label="${T('prev')}" ${n <= 1 ? 'disabled' : ''}`, 'steel', 'icon xs')}${cards}${btn(icon('down'), `data-a="step" data-d="1" aria-label="${T('next')}" ${n >= CHAPTERS.length ? 'disabled' : ''}`, 'steel', 'icon xs')}</div>
        <div class="rp-prev p-card p-navy">
          <div class="rp-prev-h"><small>${T('episodeN', districtOf(ch.ep).ep)} · ${districtOf(ch.ep).name} · ${T('chapter')} ${ch.local}</small><b>${esc(ch.name)}</b><em style="color:${pk.color}">${T('pkg_' + ch.pkg)}${ruleId !== pk.id ? ' → ' + T('pkg_' + ruleId) : ''}</em><i class="rp-type">${T('ctype_' + ch.type)}</i></div>
          <div class="rp-prev-b">
            <div class="rp-map"><canvas width="132" height="300"></canvas><div class="rp-map-k"><span class="k-start">${T('start')}</span><span class="k-drop">${T('drop')}</span></div></div>
            <div class="rp-info">
              <div class="rp-k">${T('threat')}</div><div class="rp-v warn">${T('diff')[ch.diff]} · ${ch.enemies}</div>
              <div class="rp-ens">${threat}</div>
              <div class="rp-k">${T('route')}</div><div class="rp-v">${T('routeSegs', inf.segs, inf.combatSegs)}</div>
              <div class="rp-k">${T('deliveries')}</div><div class="rp-v ok">0/${rd.info.drops}</div>
              ${ch.boss ? `<div class="rp-k">${T('bossFight')}</div><div class="rp-v warn">${districtOf(ch.ep).icon} ${ENEMY_DB[ch.boss].name} · ${T('secShort', BOSSES[ch.boss].time || CONFIG.bossArenaTime)}</div>` : ''}
              <div class="rp-k">${T('timer')}</div><div class="rp-v">${T('secShort', ch.timer)}</div>
              <div class="rp-k">${T('rewards')}</div><div class="rp-v gold">${icon('coin')}${fmtNum((ch.coins + firstBonus) * rMul)}${first ? ` <small>${T('firstClear')}</small>` : ''}</div>
              <div class="rp-v xp">${icon('xp')}${xp} XP</div>
            </div>
          </div>
        </div>
      </div>
      <div class="rp-details">
        <div class="rp-box p-card p-navy"><div class="rp-bh">${T('keyObstacles')}</div>${obst}</div>
        <div class="rp-box p-card p-navy"><div class="rp-bh">${T('packageRule')}</div><div class="rp-li">${`<img alt="" src="${Art.url(Art.pkgIcon(ch.pkg, 28))}">`}<span>${ruleId !== pk.id ? `<b>${T('mysteryRule')}: ${T('pkg_' + ruleId)}</b> — ${T('pkgd_' + ruleId)} (+%40)` : T('pkgd_' + ch.pkg)}</span></div>${ch.n === 12 && !nmMode && s.legacyFinalClear ? `<div class="rp-li muted">${T('legacyFinal')}</div>` : ''}${ch.source !== 'html5' ? `<div class="rp-li muted"><span>${T(ch.source === 'new_design' ? 'srcNew' : 'srcManifest')}</span></div>` : ''}<div class="rp-bh">${T('starGoals')}</div>${goals}</div>
        <div class="rp-box p-card p-navy wide"><div class="rp-bh">${T('mastery')} ${s.stars[n - 1] >= 3 ? '' : `<small>(${T('masteryHint')})</small>`}</div>${mast}${s.bestTime[n - 1] ? `<div class="rp-li">${icon('clock')}<span>${T('best')}: ${s.bestTime[n - 1].toFixed(1)} s</span></div>` : ''}</div>
        ${starBox}
      </div>
      <div class="rp-start">
        ${locked ? `<div class="p-locknote big">${icon('lock')}<span>${T('lockedChapter')}</span></div>` : btn(`${T('startRun')}${icon('arrow')}`, 'data-a="start"', 'orange', 'rp-go')}
        ${loadout}
      </div></div>`;
    const s2 = ctx.root.querySelector('.rp-details'); if (s2) s2.scrollTop = st;
    // keep the active district chip visible (horizontal chip row; scrollLeft only, never scrollIntoView on the frame)
    const on = ctx.root.querySelector('.rp-chip.on[data-ep]'); if (on && on.parentElement) on.parentElement.scrollLeft = Math.max(0, on.offsetLeft - (on.parentElement.clientWidth - on.offsetWidth) / 2);
    ctx.route = rd; ctx.cv = ctx.root.querySelector('.rp-map canvas'); ctx.pan = 0; ctx.hold = 1.2;
    drawRoute(ctx.cv, rd, 0);
  },
  update(dt, ctx) {
    if (!ctx.cv || App.reduced()) return;
    if (ctx.hold > 0) { ctx.hold -= dt; return; }
    ctx.pan += dt * ctx.panDir * 0.14;
    if (ctx.pan >= 1) { ctx.pan = 1; ctx.panDir = -1; ctx.hold = 1.4; } else if (ctx.pan <= 0) { ctx.pan = 0; ctx.panDir = 1; ctx.hold = 1.2; }
    drawRoute(ctx.cv, ctx.route, ctx.pan);
  },
  onClick(e, ctx) {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    Audio.init(); const a = b.dataset.a;
    if (a === 'sel') { Audio.play('click'); ctx.sel = +b.dataset.n; if (ctx.sel > this.ns(ctx).unlocked) Audio.play('error'); this.render(ctx); }
    else if (a === 'step') { Audio.play('click'); ctx.sel = clamp(ctx.sel + (+b.dataset.d), 1, CHAPTERS.length); this.render(ctx); }
    else if (a === 'ep' && !b.dataset.why && b.dataset.ep) {
      Audio.play('click');
      if (ctx.mode === 'timeAttack') { ctx.taEp = App.state.taEp = b.dataset.ep; this.render(ctx); return; }
      const f = epFirst(b.dataset.ep); ctx.sel = clamp(this.ns(ctx).unlocked, f, f + 11); this.render(ctx);
    }
    else if (a === 'mode' && !b.dataset.why) { Audio.play('click'); if (ctx.mode !== b.dataset.id) { ctx.mode = b.dataset.id; const P = this.ns(ctx); ctx.sel = clamp(ctx.mode === 'nightmare' ? (App.state.nmChapter || P.unlocked) : (App.state.prepChapter || P.unlocked), 1, CHAPTERS.length); ctx.root.scrollTop = 0; this.render(ctx); } }
    else if (a === 'mode' || a === 'ep') { if (b.dataset.why) { Audio.play('error'); App.toast(b.dataset.why); } else Audio.play('click'); }
    else if (a === 'mstart') { Audio.play('click'); const d = b.dataset; App.go('FightScene', d.mode === 'timeAttack' ? { mode: 'timeAttack', trial: d.trial } : d.mode === 'bossRush' ? { mode: 'bossRush', tier: d.tier, fresh: d.fresh === '1' } : { mode: d.mode, fresh: d.fresh === '1' }); }
    else if (a === 'echoice' || a === 'rchoice') { if ((a === 'echoice' ? Modes.endlessChoice : Modes.rushChoice)(b.dataset.k)) { Audio.play('skill'); App.toast(T('choice_' + b.dataset.k)); App.refreshChrome(); } else Audio.play('error'); this.render(ctx); }
    else if (a === 'mabandon') { Overlays.confirm(T('quitChainQ'), T('quitChain'), () => { if (ctx.mode === 'endless') { Modes.endlessEnd(); Save.write(); } else { Save.data.modes.rush.chain = null; Save.write(); } this.render(ctx); }); }
    else if (a === 'startier') { if (Progression.claimStarReward(b.dataset.ep, +b.dataset.t)) { Audio.play('coin'); App.toast(T('starRewardGot', fmtNum(CONFIG.starRewardCoins[+b.dataset.t]))); App.refreshChrome(); } else Audio.play('error'); this.render(ctx); }
    else if (a === 'start') { if (ctx.sel <= this.ns(ctx).unlocked) { Audio.play('click'); App.go('FightScene', ctx.mode === 'nightmare' ? { mode: 'nightmare', chapter: ctx.sel } : { chapter: ctx.sel }); } }
  },
  ns(ctx) { return ctx.mode === 'nightmare' ? Save.data.nm : Save.data; },
  /** Phase 10 mode panels: Time Attack / Daily / Endless / Boss Rush (Nightmare reuses the chapter screen). */
  renderMode(ctx, modes) {
    const s = Save.data, md = ctx.mode, M = s.modes; let body = '';
    const kv = (k, v, cls = '') => `<div class="rp-k">${k}</div><div class="rp-v ${cls}">${v}</div>`;
    const startBtn = (label, attrs) => btn(`${label}${icon('arrow')}`, `data-a="mstart" ${attrs}`, 'orange', 'rp-go');
    const choiceBox = (kind, heal) => `<div class="rp-box p-card p-navy wide rp-choice"><div class="rp-bh">${T('supportChoice')}</div><div class="rp-tiers">
      <button class="rp-tier ready" data-a="${kind}" data-k="heal">${icon('cross')}<small>${T('choiceHeal', heal)}</small></button>
      <button class="rp-tier ready" data-a="${kind}" data-k="skill">✦<small>${T('choiceSkill')}</small></button>
      ${kind === 'echoice' ? `<button class="rp-tier ready" data-a="echoice" data-k="coins">${icon('coin')}<small>+${CONFIG.modes.endless.coins}</small></button>` : ''}</div></div>`;
    const build = list => list.length ? list.map(id => SKILL_BY_ID[id] ? `<img class="rp-sk" alt="${esc(SKILL_BY_ID[id].name)}" title="${esc(SKILL_BY_ID[id].name)}" src="${Art.url(Art.skillIcon(id))}">` : EVO_BY_ID[id] ? `<span class="rp-evo">★ ${esc(EVO_BY_ID[id].name)}</span>` : '').join('') : `<span class="muted">—</span>`;
    let eps = '';
    if (md === 'timeAttack') {
      eps = `<div class="rp-chips">${EPISODE_ORDER.map((ep, i) => { const open = Modes.epDone(i); const D = DISTRICTS[ep];
        return `<button class="rp-chip ${ep === ctx.taEp ? 'on' : open ? 'open' : 'off'}" data-a="ep" data-ep="${ep}" data-why="${open ? '' : esc(T('districtLocked', D.name, i ? DISTRICTS[EPISODE_ORDER[i - 1]].name : D.name))}">${open ? D.icon : icon('lock')}${DISTRICT_NAME[ep]}</button>`; }).join('')}</div>`;
      const trials = TIME_TRIALS.filter(t => t.ep === ctx.taEp).map(t => {
        const ch = CHAPTERS[t.n - 1], open = Modes.trialOpen(t), best = M.ta.best[t.id], g = M.ta.grades[t.id];
        return `<div class="rp-box p-card p-navy wide rp-trial ${open ? '' : 'locked'}" data-trial="${t.id}">
          <div class="rp-bh">${T('trialN', t.k + 1)} · ${esc(ch.name)} <small>${T('pkg_' + ch.pkg)} · ✦ ${SKILL_BY_ID[t.skill].name}</small></div>
          <div class="rp-grades">${GRADES.map((gr, k) => `<span class="rp-grade g-${gr} ${g != null && g <= k ? 'got' : ''}"><b>${T('grade_' + gr)}</b>≤${t.t[k]}s<em>${g != null && g <= k ? icon('check') : icon('coin') + CONFIG.modes.timeAttack.coins[k]}</em></span>`).join('')}</div>
          <div class="rp-li">${icon('clock')}<span>${T('best')}: <b>${best ? best.toFixed(1) + ' s' : '—'}</b>${g != null ? ` · ${T('grade_' + GRADES[g])}` : ''}</span>
          ${open ? btn(`${T('startTrial')}${icon('arrow')}`, `data-a="mstart" data-mode="timeAttack" data-trial="${t.id}"`, 'orange', 'rp-go sm') : `<span class="p-locknote">${icon('lock')}${T('lockedChapter')}</span>`}</div></div>`;
      }).join('');
      body = `<div class="rp-box p-card p-navy wide"><div class="rp-bh">${T('modeDesc_timeAttack')}</div><div class="rp-li muted"><span>${T('taRules')}</span></div><div class="rp-li">${icon('trophy')}<span>${T('taRewardsN', Modes.taRewardsClaimed(), 120)}</span></div></div>${trials}`;
    } else if (md === 'daily') {
      const d = Modes.dailyInfo(), ch = CHAPTERS[d.n - 1];
      const mods = d.mods.length ? d.mods.map(id => `<div class="rp-li" data-mod="${id}">⚑<span><b>${T('mod_' + id)}</b> — ${T('modd_' + id)}</span></div>`).join('') : `<div class="rp-li muted"><span>${T('dailyNoMods')}</span></div>`;
      body = `<div class="rp-box p-card p-navy wide rp-daily"><div class="rp-bh">${T('dailyOf', d.date)} <small>${T('dailyPlayed', M.daily.played)} · 🎁 ${M.daily.tokens}</small></div>
        <div class="rp-info">${kv(T('route'), `${districtOf(ch.ep).icon} ${districtOf(ch.ep).name} · ${esc(ch.name)}`)}${kv(T('timer'), T('secShort', ch.timer))}${kv(T('dailyBest'), d.best || '—', 'gold')}
        ${kv(T('dailyReward'), d.claimed ? T('dailyClaimed') : `${icon('coin')}${CONFIG.modes.daily.coins}+`, d.claimed ? 'ok' : 'gold')}</div></div>
        <div class="rp-box p-card p-navy wide"><div class="rp-bh">${T('modifiers')} (${d.mods.length})</div>${mods}<div class="rp-li muted"><span>${T('dailyRules')}</span></div></div>
        <div class="rp-start">${startBtn(T('startRun'), 'data-mode="daily"')}</div>`;
    } else if (md === 'endless') {
      const e = M.endless, ch = e.chain, cur = endlessCurve(ch ? ch.idx + 1 : 1);
      body = `<div class="rp-box p-card p-navy wide"><div class="rp-bh">${T('modeDesc_endless')}</div><div class="rp-li muted"><span>${T('endlessRules')}</span></div>
        <div class="rp-info">${kv(T('recLongest'), e.best.deliveries, 'gold')}${kv(T('recScore'), fmtNum(e.best.score), 'gold')}${kv(T('recBosses'), e.best.bosses)}</div>
        <div class="rp-li"><span>${T('recBuild')}:</span>${build(e.best.build)}</div></div>
        ${ch ? `<div class="rp-box p-card p-navy wide rp-chain"><div class="rp-bh">${T('chainActive')} <small>${T('endlessDelivery', ch.idx + 1)}</small></div>
          <div class="rp-info">${kv(T('score'), fmtNum(ch.score))}${kv(T('recBosses'), ch.bosses)}${kv('HP', ch.carry ? Math.round(ch.carry.hpFrac * 100) + '%' : '100%')}${kv(T('endlessCurveK'), `${Math.round(cur.hp * 100)}% / ${Math.round(cur.dmg * 100)}%`, 'warn')}</div>
          <div class="rp-li"><span>${T('build')}:</span>${build(ch.carry ? ch.carry.skills.concat(ch.carry.evos) : [])}</div></div>${ch.pending ? choiceBox('echoice', Math.round(CONFIG.modes.endless.heal * 100)) : ''}` : ''}
        <div class="rp-start">${ch ? `${ch.pending ? '' : startBtn(T('resumeChain'), 'data-mode="endless"')}${btn(T('quitChain'), 'data-a="mabandon"', 'red', 'sm')}` : startBtn(T('newChain'), 'data-mode="endless" data-fresh="1"')}</div>`;
    } else if (md === 'bossRush') {
      const R = M.rush, ch = R.chain;
      const tiers = BOSS_RUSH_TIERS.map(t => { const c = CONFIG.modes.bossRush.tiers[t], open = Modes.rushUnlocked(t), list = Modes.beatenBosses().slice(0, c.n);
        return `<div class="rp-box p-card p-navy wide rp-rush ${open ? '' : 'locked'}" data-tier="${t}"><div class="rp-bh">${T('rush_' + t)} <small>${T('rushBosses', c.n)}${R.clears[t] ? ' · ✓' : ''}</small></div>
          <div class="rp-ens">${list.map(ep => { const b = CHAPTERS[epFirst(ep) + 10].boss; return `<span class="rp-en elite" title="${esc(ENEMY_DB[b].name)}"><img alt="" src="${Art.url(Art.portrait(ENEMY_DB[b].short))}"></span>`; }).join('')}</div>
          <div class="rp-li">${icon('clock')}<span>${T('best')}: <b>${R.best[t] ? R.best[t].toFixed(1) + ' s' : '—'}</b> · ${R.clears[t] ? T('claimed') : icon('coin') + fmtNum(c.coins)}</span>
          ${open ? btn(`${ch && ch.tier === t ? T('resumeChain') : T('startRun')}${icon('arrow')}`, `data-a="mstart" data-mode="bossRush" data-tier="${t}" data-fresh="${ch && ch.tier === t ? 0 : 1}" ${ch && ch.tier === t && ch.pending ? 'disabled' : ''}`, 'orange', 'rp-go sm') : `<span class="p-locknote">${icon('lock')}${T('mode_lock', c.ep)}</span>`}</div></div>`; }).join('');
      body = `<div class="rp-box p-card p-navy wide"><div class="rp-bh">${T('modeDesc_bossRush')}</div><div class="rp-li muted"><span>${T('rushRules')}</span></div></div>
        ${ch ? `<div class="rp-box p-card p-navy wide rp-chain"><div class="rp-bh">${T('chainActive')} <small>${T('rush_' + ch.tier)} · ${ch.idx}/${ch.list.length}</small></div><div class="rp-li"><span>HP ${ch.carry ? Math.round(ch.carry.hpFrac * 100) : 100}% · ${T('build')}:</span>${build(ch.carry ? ch.carry.skills.concat(ch.carry.evos) : [])}</div>
          <div class="rp-li">${btn(T('quitChain'), 'data-a="mabandon"', 'red', 'sm')}</div></div>${ch.pending ? choiceBox('rchoice', Math.round(CONFIG.modes.bossRush.heal * 100)) : ''}` : ''}${tiers}`;
    }
    ctx.root.innerHTML = `<div class="rp rp-mode" data-mode="${md}"><div class="rp-sign"><span>${T('mode_' + md)}</span></div><div class="rp-chips">${modes}</div>${eps}<div class="rp-mbody">${body}</div></div>`;
    ctx.cv = null;
  },
  refresh(ctx) { this.render(ctx); },
  exit() {},
};
