// scenes/RunSummary.js — separate result scene (layout authority: reference/ui/88172.png).
// Ornate title, XP bar, four result cards (kills, package, coins, time), two performance / mastery
// panels, stars, unlocks and rewards. All values come from the real run report (`run.stats`) and the
// settlement (`run.settled`), which Progression already committed exactly once BEFORE this scene shows;
// the animation is purely visual and skippable (tap). Re-entering never pays again.
import { Save } from '../core/SaveManager.js';
import { Audio } from '../core/AudioManager.js';
import { T } from '../core/i18n.js';
import { View } from '../core/state.js';
import { esc, fmtTime1 } from '../core/util.js';
import { CHAPTERS } from '../data/chapters.js';
import { goalId } from '../data/goals.js';
import { CONFIG } from '../data/config.js';
import { districtOf } from '../data/districts.js';
import { xpToNext } from '../data/quests.js';
import { icon } from '../ui/icons.js';
import { backdrop } from '../ui/SceneArt.js';
import { bar, btn, countUp, fmtNum, stars } from '../ui/UITheme.js';
import { App } from '../ui/App.js';
import { Modes } from '../systems/GameModeController.js';
import { GRADES, TRIAL_BY_ID } from '../data/modes.js';
import { ENEMY_DB } from '../data/enemies.js';
import { epFirst } from '../data/chapters.js';
import { Ads } from '../systems/Monetization.js';

/** Phase 12 rewarded double (native ads only; hidden in the browser build): + the chapter base once per run. */
const adRow = run => Ads.canDouble(run) ? `<div class="rs-ad">${btn(`▶ ${T('ad_double', fmtNum(Ads.doubleAmount(run)))}`, 'data-a="addouble"', 'teal', 'sm')}</div>` : (run.adDoubled ? `<div class="rs-ad"><span class="rs-b gold">${T('ad_doubled', fmtNum(run.adDoubled))}</span></div>` : '');
function adDouble(b, run) { b.disabled = true; Ads.delivery(run).then(r => { const box = b.closest('.rs-ad'); if (r.ok) { Audio.play('coin'); App.refreshChrome(); if (box) box.innerHTML = `<span class="rs-b gold">${T('ad_doubled', fmtNum(run.adDoubled))}</span>`; } else { App.toast(T('ad_failed')); b.disabled = !Ads.canDouble(run); } }); }

export const RunSummary = {
  id: 'RunSummary', hub: false, canvas: null,
  enter(ctx, params) {
    const run = ctx.run = params.run; ctx.root.style.backgroundImage = `url(${backdrop('ops', View.h)})`;
    if (!run) { App.go('RunPrep'); return; }
    if (run.mode && run.mode !== 'campaign') { this.enterMode(ctx, run, params.params || { mode: run.mode }); return; }
    const r = run.settled || {}, st = run.stats, ch = run.ch, s = Save.data, need = xpToNext(s.level), ok = run.success;
    const hasNext = ok && ch.n < CHAPTERS.length && s.unlocked >= ch.n + 1;
    const badges = [
      r.epComplete ? `<span class="rs-b gold">${T('epCompleteShort', districtOf(ch.ep).name)}</span>` : '', r.campaignComplete ? `<span class="rs-b gold">👑 ${T('rs_campaignDone')}</span>` : '', r.districtUnlocked ? `<span class="rs-b gold">${districtOf(r.districtUnlocked).icon} ${T('districtOpen', districtOf(r.districtUnlocked).name)}</span>` : '',
      r.first ? `<span class="rs-b">${T('firstBonus')} +${r.firstBonus}</span>` : '',
      r.perfBonus ? `<span class="rs-b">★ +${r.perfBonus}</span>` : '', r.pkgBonus ? `<span class="rs-b">${T('pkgBonus')} +${r.pkgBonus}</span>` : '', r.riskBonus ? `<span class="rs-b">${T('riskBonus')} +${r.riskBonus}</span>` : '', r.failStreak > 1 ? `<span class="rs-b">${T('failStreak', r.failStreak)}</span>` : '', r.bossFirst ? `<span class="rs-b gold">${districtOf(ch.ep).icon} ${T('bossFirstClear')} +${r.bossFirst}</span>` : '', r.skillBonus ? `<span class="rs-b">✦ +${r.skillBonus}</span>` : '', r.killBonus ? `<span class="rs-b">${T('killBonus')} +${r.killBonus}</span>` : '', r.eventBonus ? `<span class="rs-b gold">${T('rs_event', T('ev_' + r.eventId))} +${r.eventBonus}</span>` : '', r.levelCoins ? `<span class="rs-b">${T('rs_lvlCoins')} +${r.levelCoins}</span>` : '',
      r.unlockedNext ? `<span class="rs-b gold">${T('nextUnlocked')}</span>` : '', r.newBest ? `<span class="rs-b blue">${T('newBest')}</span>` : '',
      r.levelUps ? `<span class="rs-b gold">${T('levelUp', s.level)}</span>` : '',
      r.grandmaster ? `<span class="rs-b gold">👑 ${T('rs_grandmaster', districtOf(r.grandmaster).name)}</span>` : '',
      ...(r.starRewardsReady || []).map(t => `<span class="rs-b gold">${T('rs_starReward', t)}</span>`),
      ok && r.state != null && r.state !== r.prevState ? `<span class="rs-b blue">${T('chState_' + r.state)}</span>` : '',
    ].join('');
    const mastDone = ch.masteryGoals.filter(g => s.mastery2[goalId(ch, g)]).length;
    const row = (ic, label, valHtml, sub = '') => `<div class="rs-row p-card p-navy"><div class="rs-ic">${ic}</div><div class="rs-val"><small>${label}</small><b>${valHtml}</b>${sub ? `<em>${sub}</em>` : ''}</div></div>`;
    const pkgPct = Math.round((st.pkgPct || 0) * 100);
    ctx.root.innerHTML = `<div class="rs ${ok ? 'win' : 'lose'}">
      <div class="rs-banner"><div class="rs-gem l"></div><div class="rs-title">${ok ? T('deliveryComplete') : T('deliveryFailed')}</div><div class="rs-gem r"></div></div>
      <div class="rs-sub">${districtOf(ch.ep).name} · ${T('chapter')} ${ch.local} · ${esc(ch.name)}</div>
      ${ok ? `<div class="rs-stars">${stars(r.stars || 0, 3, 'big')}</div>` : `<div class="rs-reason">${T('fail_' + run.reason)}</div>`}
      <div class="rs-xp"><span class="rs-xpic">${icon('xp')}</span><div class="rs-xpb"><div class="rs-xpl">${T('level')} ${s.level}<span>+<b data-c="xp">0</b> XP</span></div>${bar(s.xp / need, 'cyan')}<small>${s.xp}/${need}</small></div></div>
      ${row(icon('skull'), T('kills'), `<span data-c="kills">0</span>${st.eliteKills ? ` <em class="rs-el">${st.eliteKills} ${T('elite')}</em>` : ''}`)}
      ${row(icon('box'), T('package'), `${Math.ceil(st.pkgHp)}/${st.pkgMax} <em>${pkgPct}%</em>`, ok ? '' : `${T('progressReached')} %${Math.round((st.progress || 0) * 100)}`)}
      ${row(icon('coin'), ok ? T('coins') : T('consolation'), `+<span data-c="coins">0</span>`)}
      ${row(icon('clock'), T('time'), `${fmtTime1(st.time)}${ok && r.totalStars != null ? ` <em>★ ${r.totalStars}/3</em>` : ''}`)}
      <div class="rs-pair">
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('trophy')}</div><div><small>${T('grade')}</small><b class="rs-grade ${ok ? '' : 'F'}">${ok ? r.grade : 'F'}</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('shield')}</div><div><small>${T('mastery')}</small><b>${mastDone}/${ch.masteryGoals.length}</b>${(r.mastery || []).length ? `<em>+${r.mastery.length * CONFIG.masteryCoins}</em>` : ''}</div></div>
      </div>
      <div class="rs-badges">${badges}</div>
      ${adRow(run)}<div class="rs-btns">
        ${hasNext ? btn(`${T('nextChapter')}${icon('arrow')}`, 'data-a="next"', 'orange', 'rs-main') : btn(`${T('cont')}${icon('arrow')}`, 'data-a="continue"', 'orange', 'rs-main')}
        <div class="rs-sec">${btn(`${icon('retry')}${ok ? T('replay') : T('retry')}`, 'data-a="replay"', 'blue')}${hasNext ? btn(T('cont'), 'data-a="continue"', 'steel') : btn(T('toMenu'), 'data-a="menu"', 'steel')}</div>
      </div></div>`;
    const red = App.reduced(), q = k => ctx.root.querySelector(`[data-c="${k}"]`);
    ctx.timeout(() => { countUp(ctx, q('kills'), 0, st.kills, 500, red); countUp(ctx, q('coins'), 0, r.coins || 0, 900, red); countUp(ctx, q('xp'), 0, r.xp || 0, 900, red); if (ok && (r.coins || 0) > 0) Audio.play('coin'); }, red ? 0 : 350);
    if (ok) Audio.play('win');
    const later = []; (r.milestones || []).forEach(m => later.push('🏆 ' + T('milestoneGot', m))); (r.quests || []).forEach(q2 => later.push('📋 ' + T('questReady', q2)));
    later.forEach((m, i) => ctx.timeout(() => App.toast(m), 900 + i * 900));
    ctx.on(ctx.root, 'click', e => this.onClick(e, ctx));
  },
  /** Phase 10: result screen for the five endgame modes (same layout family, mode-specific panel + actions). */
  enterMode(ctx, run, P) {
    const r = run.settled || {}, st = run.stats, ch = run.ch, s = Save.data, ok = run.success, md = run.mode;
    ctx.P = P;
    const row = (ic, label, valHtml, sub = '') => `<div class="rs-row p-card p-navy"><div class="rs-ic">${ic}</div><div class="rs-val"><small>${label}</small><b>${valHtml}</b>${sub ? `<em>${sub}</em>` : ''}</div></div>`;
    const b = (t, cls = '') => `<span class="rs-b ${cls}">${t}</span>`;
    let panel = '', badges = [], main = btn(`${T('cont')}${icon('arrow')}`, 'data-a="mcontinue"', 'orange', 'rs-main'), sec = btn(`${icon('retry')}${ok ? T('replay') : T('retry')}`, 'data-a="mreplay"', 'blue');
    if (md === 'nightmare') {
      const nm = s.nm, mast = ch.masteryGoals.filter(g => nm.mastery2[goalId(ch, g)]).length;
      panel = `<div class="rs-pair"><div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('star', true)}</div><div><small>${T('nmStars')}</small><b>${nm.stars[ch.n - 1]}/3</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('shield')}</div><div><small>${T('mastery')}</small><b>${mast}/${ch.masteryGoals.length}</b></div></div></div>`;
      badges = [r.first ? b(T('firstClear')) : '', r.bossFirst ? b(`${districtOf(ch.ep).icon} ${T('bossFirstClear')} +${r.bossFirst}`, 'gold') : '', r.unlockedNext ? b(T('nextUnlocked'), 'gold') : '', r.newBest ? b(T('newBest'), 'blue') : '',
        ...(r.mastery || []).map(m => b('🏅 ' + m, 'gold')), b(`☠ ×${CONFIG.modes.nightmare.reward} ${T('coins')}`)];
      if (ok && r.unlockedNext) main = btn(`${T('nextChapter')}${icon('arrow')}`, 'data-a="mnext"', 'orange', 'rs-main');
    } else if (md === 'timeAttack') {
      const t = TRIAL_BY_ID[run.ctx.trial], best = s.modes.ta.best[t.id];
      panel = `<div class="rs-ta p-card p-navy">${GRADES.map((g, k) => `<div class="rs-tag ${ok && r.grade >= 0 && k >= r.grade ? 'on' : ''} g-${g}"><b>${T('grade_' + g)}</b><span>≤ ${t.t[k]} s</span>${s.modes.ta.grades[t.id] != null && s.modes.ta.grades[t.id] <= k ? icon('check') : `<em>${icon('coin')}${CONFIG.modes.timeAttack.coins[k]}</em>`}</div>`).join('')}</div>
        <div class="rs-pair"><div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('trophy')}</div><div><small>${T('grade')}</small><b class="rs-grade">${ok && r.grade >= 0 ? T('grade_' + GRADES[r.grade]) : '—'}</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('clock')}</div><div><small>${T('best')}</small><b>${best ? best.toFixed(1) + ' s' : '—'}</b></div></div></div>`;
      badges = [r.newBest ? b(T('newBest'), 'blue') : '', ...(r.grades || []).map(k => b(`${T('grade_' + GRADES[k])} +${CONFIG.modes.timeAttack.coins[k]}`, 'gold')), !ok ? b(T('taNoRecord')) : ''];
    } else if (md === 'daily') {
      panel = `<div class="rs-pair"><div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('trophy')}</div><div><small>${T('dailyScore')}</small><b>${r.score || 0}</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('star', true)}</div><div><small>${T('dailyBest')}</small><b>${s.modes.daily.best[r.date] || 0}</b></div></div></div>
        <div class="rs-mods">${(r.mods || []).map(id => `<span class="rs-b">⚑ ${T('mod_' + id)}</span>`).join('') || `<span class="rs-b">${T('dailyNoMods')}</span>`}</div>`;
      badges = [r.special ? b('🎁 ' + T('dailyReward'), 'gold') : ok ? b(T('dailyClaimed')) : '', r.newBest ? b(T('newBest'), 'blue') : '', ...(r.goals || []).map(g => b('✓ ' + T('modGoal_' + g), 'blue'))];
    } else if (md === 'endless') {
      const ec = s.modes.endless.chain, alive = ok && ec && ec.pending;
      panel = `<div class="rs-pair"><div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('box')}</div><div><small>${T('endlessChain')}</small><b>${r.deliveries || 0}</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('trophy')}</div><div><small>${T('score')}</small><b>${r.score || 0}</b></div></div></div>
        ${alive ? `<div class="rs-choice"><div class="rs-ch-h">${T('supportChoice')}</div>
          <button class="btn mint" data-a="echoice" data-k="heal">${icon('cross')} ${T('choiceHeal', Math.round(CONFIG.modes.endless.heal * 100))}</button>
          <button class="btn blue" data-a="echoice" data-k="skill">✦ ${T('choiceSkill')}</button>
          <button class="btn gold" data-a="echoice" data-k="coins">${icon('coin')} +${CONFIG.modes.endless.coins}</button></div>` : ''}`;
      badges = [ok ? b(`${T('endlessDelivery', r.k)} ✓`, 'gold') : b(T('chainOver')), r.record ? b('👑 ' + T('newRecord'), 'gold') : '', r.pts ? b(`+${r.pts} ${T('score')}`, 'blue') : '', ec && ec.lastChoice && !ec.pending ? b(T('choice_' + ec.lastChoice)) : ''];
      main = alive ? btn(`${T('nextDelivery')}${icon('arrow')}`, 'data-a="enext" disabled', 'orange', 'rs-main') : btn(`${T('cont')}${icon('arrow')}`, 'data-a="mcontinue"', 'orange', 'rs-main');
      sec = ok ? '' : btn(`${icon('retry')}${T('newChain')}`, 'data-a="mnew"', 'blue');
    } else if (md === 'bossRush') {
      const rc = s.modes.rush.chain, alive = ok && rc && rc.pending, nextEp = alive ? rc.list[rc.idx] : null;
      panel = `<div class="rs-pair"><div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('skull')}</div><div><small>${T('rushProgress')}</small><b>${ok ? r.i + 1 : r.reached || r.i}/${r.of || '?'}</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon('clock')}</div><div><small>${T('best')}</small><b>${s.modes.rush.best[r.tier] ? s.modes.rush.best[r.tier].toFixed(1) + ' s' : '—'}</b></div></div></div>
        ${alive ? `<div class="rs-choice"><div class="rs-ch-h">${T('supportChoice')} · ${T('rushNext', ENEMY_DB[CHAPTERS[epFirst(nextEp) + 10].boss].name)}</div>
          <button class="btn mint" data-a="rchoice" data-k="heal">${icon('cross')} ${T('choiceHeal', Math.round(CONFIG.modes.bossRush.heal * 100))}</button>
          <button class="btn blue" data-a="rchoice" data-k="skill">✦ ${T('choiceSkill')}</button></div>` : ''}`;
      badges = [r.cleared ? b('🏆 ' + T('rushCleared', T('rush_' + r.tier)), 'gold') : '', r.tierReward ? b(`+${r.tierReward}`, 'gold') : '', r.newBest ? b(T('newBest'), 'blue') : '', !ok ? b(T('chainOver')) : ''];
      main = alive ? btn(`${T('nextArena')}${icon('arrow')}`, 'data-a="rnext" disabled', 'orange', 'rs-main') : btn(`${T('cont')}${icon('arrow')}`, 'data-a="mcontinue"', 'orange', 'rs-main');
      sec = alive ? '' : btn(`${icon('retry')}${T('newChain')}`, 'data-a="mnew"', 'blue');
    }
    // Phase 11: weekly event bonus / career level rewards / milestones from the canonical meta commit
    badges.push(r.eventBonus ? b(`${T('rs_event', T('ev_' + r.eventId))} +${r.eventBonus}`, 'gold') : '', r.levelCoins ? b(`${T('rs_lvlCoins')} +${r.levelCoins}`) : '', ...(r.milestones || []).map(m => b('🏆 ' + m, 'blue')));
    const pkgPct = Math.round((st.pkgPct || 0) * 100);
    ctx.root.innerHTML = `<div class="rs ${ok ? 'win' : 'lose'}" data-mode="${md}">
      <div class="rs-banner"><div class="rs-gem l"></div><div class="rs-title">${ok ? T('deliveryComplete') : T('deliveryFailed')}</div><div class="rs-gem r"></div></div>
      <div class="rs-sub"><b class="rs-mode">${T('mode_' + md)}</b> · ${districtOf(ch.ep).name} · ${esc(ch.name)}</div>
      ${ok ? (md === 'nightmare' ? `<div class="rs-stars">${stars(r.stars || 0, 3, 'big')}</div>` : '') : `<div class="rs-reason">${T('fail_' + run.reason)}</div>`}
      ${row(icon('skull'), T('kills'), `<span data-c="kills">0</span>${st.eliteKills ? ` <em class="rs-el">${st.eliteKills} ${T('elite')}</em>` : ''}`)}
      ${row(icon('box'), T('package'), `${Math.ceil(st.pkgHp)}/${st.pkgMax} <em>${pkgPct}%</em>`)}
      ${row(icon('coin'), T('coins'), `+<span data-c="coins">0</span>`)}
      ${row(icon('clock'), T('time'), fmtTime1(st.time))}
      ${panel}
      <div class="rs-badges">${badges.join('')}</div>
      ${adRow(run)}<div class="rs-btns">${main}<div class="rs-sec">${sec}${btn(T('toMenu'), 'data-a="menu"', 'steel')}</div></div></div>`;
    const red = App.reduced(), q = k => ctx.root.querySelector(`[data-c="${k}"]`);
    ctx.timeout(() => { countUp(ctx, q('kills'), 0, st.kills, 500, red); countUp(ctx, q('coins'), 0, r.coins || 0, 900, red); if (ok && (r.coins || 0) > 0) Audio.play('coin'); }, red ? 0 : 350);
    if (ok) Audio.play('win');
    ctx.on(ctx.root, 'click', e => this.onModeClick(e, ctx));
  },
  onModeClick(e, ctx) {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    Audio.init(); const a = b.dataset.a, run = ctx.run, P = ctx.P || { mode: run.mode };
    if (a === 'addouble') { adDouble(b, run); return; }
    if (a === 'echoice' || a === 'rchoice') {
      const ok = a === 'echoice' ? Modes.endlessChoice(b.dataset.k) : Modes.rushChoice(b.dataset.k);
      if (!ok) { Audio.play('error'); return; }
      Audio.play(b.dataset.k === 'coins' ? 'coin' : 'skill'); App.refreshChrome && App.refreshChrome();
      ctx.root.querySelectorAll('[data-a="echoice"],[data-a="rchoice"]').forEach(x => { x.disabled = true; x.classList.toggle('picked', x === b); });
      ctx.root.querySelectorAll('[data-a="enext"],[data-a="rnext"]').forEach(x => { x.disabled = false; });
      App.toast(T('choice_' + b.dataset.k)); return;
    }
    Audio.play('click');
    if (a === 'enext' || a === 'rnext') App.go('FightScene', { mode: run.mode });
    else if (a === 'mreplay') App.go('FightScene', Object.assign({}, P, { fresh: false }));
    else if (a === 'mnew') App.go('FightScene', run.mode === 'bossRush' ? { mode: 'bossRush', tier: run.ctx.tier, fresh: true } : { mode: run.mode, fresh: true });
    else if (a === 'mnext') App.go('FightScene', { mode: 'nightmare', chapter: run.n + 1 });
    else if (a === 'mcontinue') App.go('RunPrep', { mode: run.mode, chapter: run.mode === 'nightmare' ? Math.min(CHAPTERS.length, run.success ? Math.min(Save.data.nm.unlocked, run.n + 1) : run.n) : undefined });
    else if (a === 'menu') App.go('MainMenu');
  },
  onClick(e, ctx) {
    const b = e.target.closest('[data-a]');
    if (!b) { ctx.root.querySelectorAll('[data-c]').forEach(el => { el.dataset.skip = '1'; }); ctx.root.classList.add('skip'); return; } // tap = skip animation
    Audio.init(); Audio.play('click');
    const n = ctx.run.n, a = b.dataset.a;
    if (a === 'addouble') { adDouble(b, ctx.run); return; }
    if (a === 'next') App.go('FightScene', { chapter: n + 1 });
    else if (a === 'replay') App.go('FightScene', { chapter: n });
    else if (a === 'continue') App.go('RunPrep', { chapter: Math.min(CHAPTERS.length, ctx.run.success ? Math.min(Save.data.unlocked, n + 1) : n) });
    else if (a === 'menu') App.go('MainMenu');
  },
  back(ctx) { const r = ctx.run; App.go('RunPrep', r && r.mode && r.mode !== 'campaign' ? { mode: r.mode } : { chapter: r ? r.n : 1 }); return true; },
  exit() {},
};
