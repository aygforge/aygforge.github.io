import { icon } from "./icons.js";
import { Art } from "../render/facade.js";
import { courierHero, customer, headshot } from "../art/index.js";
import { drawBackdrop } from "./backdrop.js";
import { CHAPTERS } from "../data/chapters.js";
import { CONFIG, Ja, themeOf, wa } from "../data/world.js";
import { At, Ri } from "../data/orders.js";
import { Ei } from "../core/util.js";
import { esc } from "../data/cosmetics.js";
import { ENEMIES } from "../data/enemies.js";
import { Zt } from "../data/skills.js";
import { Save } from "../core/save.js";
import { View } from "../core/state.js";
import { Modes } from "../core/modes.js";
import { Audio } from "../core/audio.js";
import { txt } from "../core/i18n.js";
import { $t, bar, button, stars } from "./widgets.js";
import { Ks, Ys } from "./fight.js";
import { UI } from "./app.js";

/* Result tableau: the rider with cheering customers, the beaten boss's portrait, or the crash. */
const hero = (run, win) => {
  const c = run.ch, boss = c.boss ? ENEMIES[c.boss].short : "", b = (cls) => (boss ? `<div class="rs-foe ${cls}">${Art.img(headshot(boss, 60, win ? 0 : 2))}${win ? icon("check") : ""}</div>` : ""), k = Save.data.cosmetics.selected;
  return `<div class="rs-hero"><div class="rs-rays"></div>${win ? Art.img(customer(c.ep, 1, 0, 1), "rs-c") : ""}${win && boss ? b("ko") : ""}${Art.img(courierHero(k, 3, win ? "success" : "defeat", win ? 3 : 6, View.h < 700 ? 1.3 : 1.6), "rs-me")}${win && !boss ? Art.img(customer(c.ep, 3, 1, 1), "rs-c d2") : ""}${win ? "" : b("rage")}</div>`;
};
export const RunSummaryScene = {
    id: "RunSummary",
    hub: !1,
    canvas: null,
    enter(e, a) {
      const s = (e.run = a.run);
      if (((e.root.style.backgroundImage = `url(${drawBackdrop("ops", View.h)})`), !s)) {
        UI.go("RunPrep");
        return;
      }
      if (s.mode && s.mode !== "campaign") {
        this.enterMode(e, s, a.params || { mode: s.mode });
        return;
      }
      const i = s.settled || {},
        o = s.stats,
        d = s.ch,
        m = Save.data,
        R = Zt(m.level),
        v = s.success,
        f = v && d.n < CHAPTERS.length && m.unlocked >= d.n + 1,
        S = [
          i.epComplete ? `<span class="rs-b gold">${txt("epCompleteShort", themeOf(d.ep).name)}</span>` : "",
          i.campaignComplete ? `<span class="rs-b gold">${icon("crown")}${txt("rs_campaignDone")}</span>` : "",
          i.districtUnlocked ? `<span class="rs-b gold">${icon(themeOf(i.districtUnlocked).icon)}${txt("districtOpen", themeOf(i.districtUnlocked).name)}</span>` : "",
          i.first ? `<span class="rs-b">${txt("firstBonus")} +${i.firstBonus}</span>` : "",
          i.perfBonus ? `<span class="rs-b">${icon("star")}+${i.perfBonus}</span>` : "",
          i.pkgBonus ? `<span class="rs-b">${txt("pkgBonus")} +${i.pkgBonus}</span>` : "",
          i.riskBonus ? `<span class="rs-b">${txt("riskBonus")} +${i.riskBonus}</span>` : "",
          i.failStreak > 1 ? `<span class="rs-b">${txt("failStreak", i.failStreak)}</span>` : "",
          i.bossFirst ? `<span class="rs-b gold">${icon("skull")}${txt("bossFirstClear")} +${i.bossFirst}</span>` : "",
          i.skillBonus ? `<span class="rs-b">${icon("spark")}+${i.skillBonus}</span>` : "",
          i.killBonus ? `<span class="rs-b">${txt("killBonus")} +${i.killBonus}</span>` : "",
          i.eventBonus ? `<span class="rs-b gold">${txt("rs_event", txt("ev_" + i.eventId))} +${i.eventBonus}</span>` : "",
          i.levelCoins ? `<span class="rs-b">${txt("rs_lvlCoins")} +${i.levelCoins}</span>` : "",
          i.unlockedNext ? `<span class="rs-b gold">${txt("nextUnlocked")}</span>` : "",
          i.newBest ? `<span class="rs-b blue">${txt("newBest")}</span>` : "",
          i.levelUps ? `<span class="rs-b gold">${txt("levelUp", m.level)}</span>` : "",
          i.grandmaster ? `<span class="rs-b gold">${icon("crown")}${txt("rs_grandmaster", themeOf(i.grandmaster).name)}</span>` : "",
          ...(i.starRewardsReady || []).map((T) => `<span class="rs-b gold">${txt("rs_starReward", T)}</span>`),
          v && i.state != null && i.state !== i.prevState ? `<span class="rs-b blue">${txt("chState_" + i.state)}</span>` : "",
        ].join(""),
        y = d.masteryGoals.filter((T) => m.mastery2[wa(d, T)]).length,
        M = (T, O, V, Z = "") =>
          `<div class="rs-row p-card p-navy"><div class="rs-ic">${T}</div><div class="rs-val"><small>${O}</small><b>${V}</b>${Z ? `<em>${Z}</em>` : ""}</div></div>`,
        t = Math.round((o.pkgPct || 0) * 100);
      e.root.innerHTML = `<div class="rs ${v ? "win" : "lose"}">
      ${hero(s, v)}
      <div class="rs-banner"><div class="rs-gem l"></div><div class="rs-title">${txt(v ? "deliveryComplete" : "deliveryFailed")}</div><div class="rs-gem r"></div></div>
      <div class="rs-sub">${themeOf(d.ep).name} · ${txt("chapter")} ${d.local} · ${esc(d.name)}</div>
      ${v ? `<div class="rs-stars">${stars(i.stars || 0, 3, "big")}</div>` : `<div class="rs-reason">${txt("fail_" + s.reason)}</div>`}
      <div class="rs-xp"><span class="rs-xpic">${icon("xp")}</span><div class="rs-xpb"><div class="rs-xpl">${txt("level")} ${m.level}<span>+<b data-c="xp">0</b> XP</span></div>${bar(m.xp / R, "cyan")}<small>${m.xp}/${R}</small></div></div>
      <div class="rs-rows">${M(icon("skull"), txt("kills"), `<span data-c="kills">0</span>${o.eliteKills ? ` <em class="rs-el">${o.eliteKills} ${txt("elite")}</em>` : ""}`)}
      ${M(icon("box"), txt("package"), `${Math.ceil(o.pkgHp)}/${o.pkgMax} <em>${t}%</em>`, v ? "" : `${txt("progressReached")} %${Math.round((o.progress || 0) * 100)}`)}
      ${M(icon("coin"), txt(v ? "coins" : "consolation"), '+<span data-c="coins">0</span>')}
      ${M(icon("clock"), txt("time"), `${Ei(o.time)}${v && i.totalStars != null ? ` <em>${icon("star")}${i.totalStars}/3</em>` : ""}`)}</div>
      <div class="rs-pair">
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("trophy")}</div><div><small>${txt("grade")}</small><b class="rs-grade ${v ? "" : "F"}">${v ? i.grade : "F"}</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("shield")}</div><div><small>${txt("mastery")}</small><b>${y}/${d.masteryGoals.length}</b>${(i.mastery || []).length ? `<em>+${i.mastery.length * CONFIG.masteryCoins}</em>` : ""}</div></div>
      </div>
      <div class="rs-badges">${S}</div>
      ${Ks(s)}<div class="rs-btns">
        ${f ? button(`${txt("nextChapter")}${icon("arrow")}`, 'data-a="next"', "orange", "rs-main") : button(`${txt("cont")}${icon("arrow")}`, 'data-a="continue"', "orange", "rs-main")}
        <div class="rs-sec">${button(`${icon("retry")}${txt(v ? "replay" : "retry")}`, 'data-a="replay"', "blue")}${f ? button(txt("cont"), 'data-a="continue"', "steel") : button(txt("toMenu"), 'data-a="menu"', "steel")}</div>
      </div></div>`;
      const l = UI.reduced(),
        h = (T) => e.root.querySelector(`[data-c="${T}"]`);
      (e.timeout(
        () => {
          ($t(e, h("kills"), 0, o.kills, 500, l),
            $t(e, h("coins"), 0, i.coins || 0, 900, l),
            $t(e, h("xp"), 0, i.xp || 0, 900, l),
            v && (i.coins || 0) > 0 && Audio.play("coin"));
        },
        l ? 0 : 350,
      ),
        v && Audio.play("win"));
      const b = [];
      ((i.milestones || []).forEach((T) => b.push(["trophy", txt("milestoneGot", T)])),
        (i.quests || []).forEach((T) => b.push(["clipboard", txt("questReady", T)])),
        b.forEach((T, O) => e.timeout(() => UI.toast(T[1], T[0]), 900 + O * 900)),
        e.on(e.root, "click", (T) => this.onClick(T, e)));
    },
    enterMode(e, a, s) {
      const i = a.settled || {},
        o = a.stats,
        d = a.ch,
        m = Save.data,
        R = a.success,
        v = a.mode;
      e.P = s;
      const f = (O, V, Z, ee = "") =>
          `<div class="rs-row p-card p-navy"><div class="rs-ic">${O}</div><div class="rs-val"><small>${V}</small><b>${Z}</b>${ee ? `<em>${ee}</em>` : ""}</div></div>`,
        S = (O, V = "") => `<span class="rs-b ${V}">${O}</span>`;
      let y = "",
        M = [],
        t = button(`${txt("cont")}${icon("arrow")}`, 'data-a="mcontinue"', "orange", "rs-main"),
        l = button(`${icon("retry")}${txt(R ? "replay" : "retry")}`, 'data-a="mreplay"', "blue");
      if (v === "nightmare") {
        const O = m.nm,
          V = d.masteryGoals.filter((Z) => O.mastery2[wa(d, Z)]).length;
        ((y = `<div class="rs-pair"><div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("star", !0)}</div><div><small>${txt("nmStars")}</small><b>${O.stars[d.n - 1]}/3</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("shield")}</div><div><small>${txt("mastery")}</small><b>${V}/${d.masteryGoals.length}</b></div></div></div>`),
          (M = [
            i.first ? S(txt("firstClear")) : "",
            i.bossFirst ? S(`${icon("skull")}${txt("bossFirstClear")} +${i.bossFirst}`, "gold") : "",
            i.unlockedNext ? S(txt("nextUnlocked"), "gold") : "",
            i.newBest ? S(txt("newBest"), "blue") : "",
            ...(i.mastery || []).map((Z) => S(icon("medal") + Z, "gold")),
            S(`${icon("skull")}×${CONFIG.modes.nightmare.reward} ${txt("coins")}`),
          ]),
          R && i.unlockedNext && (t = button(`${txt("nextChapter")}${icon("arrow")}`, 'data-a="mnext"', "orange", "rs-main")));
      } else if (v === "timeAttack") {
        const O = Ri[a.ctx.trial],
          V = m.modes.ta.best[O.id];
        ((y = `<div class="rs-ta p-card p-navy">${At.map((Z, ee) => `<div class="rs-tag ${R && i.grade >= 0 && ee >= i.grade ? "on" : ""} g-${Z}"><b>${txt("grade_" + Z)}</b><span>≤ ${O.t[ee]} s</span>${m.modes.ta.grades[O.id] != null && m.modes.ta.grades[O.id] <= ee ? icon("check") : `<em>${icon("coin")}${CONFIG.modes.timeAttack.coins[ee]}</em>`}</div>`).join("")}</div>
        <div class="rs-pair"><div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("trophy")}</div><div><small>${txt("grade")}</small><b class="rs-grade">${R && i.grade >= 0 ? txt("grade_" + At[i.grade]) : "—"}</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("clock")}</div><div><small>${txt("best")}</small><b>${V ? V.toFixed(1) + " s" : "—"}</b></div></div></div>`),
          (M = [
            i.newBest ? S(txt("newBest"), "blue") : "",
            ...(i.grades || []).map((Z) => S(`${txt("grade_" + At[Z])} +${CONFIG.modes.timeAttack.coins[Z]}`, "gold")),
            R ? "" : S(txt("taNoRecord")),
          ]));
      } else if (v === "daily")
        ((y = `<div class="rs-pair"><div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("trophy")}</div><div><small>${txt("dailyScore")}</small><b>${i.score || 0}</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("star", !0)}</div><div><small>${txt("dailyBest")}</small><b>${m.modes.daily.best[i.date] || 0}</b></div></div></div>
        <div class="rs-mods">${(i.mods || []).map((O) => `<span class="rs-b">${icon("mod")}${txt("mod_" + O)}</span>`).join("") || `<span class="rs-b">${txt("dailyNoMods")}</span>`}</div>`),
          (M = [
            i.special ? S(icon("gift") + txt("dailyReward"), "gold") : R ? S(txt("dailyClaimed")) : "",
            i.newBest ? S(txt("newBest"), "blue") : "",
            ...(i.goals || []).map((O) => S(icon("check") + txt("modGoal_" + O), "blue")),
          ]));
      else if (v === "endless") {
        const O = m.modes.endless.chain,
          V = R && O && O.pending;
        ((y = `<div class="rs-pair"><div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("box")}</div><div><small>${txt("endlessChain")}</small><b>${i.deliveries || 0}</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("trophy")}</div><div><small>${txt("score")}</small><b>${i.score || 0}</b></div></div></div>
        ${
          V
            ? `<div class="rs-choice"><div class="rs-ch-h">${txt("supportChoice")}</div>
          <button class="btn mint" data-a="echoice" data-k="heal">${icon("cross")} ${txt("choiceHeal", Math.round(CONFIG.modes.endless.heal * 100))}</button>
          <button class="btn blue" data-a="echoice" data-k="skill">${icon("spark")}${txt("choiceSkill")}</button>
          <button class="btn gold" data-a="echoice" data-k="coins">${icon("coin")} +${CONFIG.modes.endless.coins}</button></div>`
            : ""
        }`),
          (M = [
            R ? S(`${icon("check")}${txt("endlessDelivery", i.k)}`, "gold") : S(txt("chainOver")),
            i.record ? S(icon("crown") + txt("newRecord"), "gold") : "",
            i.pts ? S(`+${i.pts} ${txt("score")}`, "blue") : "",
            O && O.lastChoice && !O.pending ? S(txt("choice_" + O.lastChoice)) : "",
          ]),
          (t = V
            ? button(`${txt("nextDelivery")}${icon("arrow")}`, 'data-a="enext" disabled', "orange", "rs-main")
            : button(`${txt("cont")}${icon("arrow")}`, 'data-a="mcontinue"', "orange", "rs-main")),
          (l = R ? "" : button(`${icon("retry")}${txt("newChain")}`, 'data-a="mnew"', "blue")));
      } else if (v === "bossRush") {
        const O = m.modes.rush.chain,
          V = R && O && O.pending,
          Z = V ? O.list[O.idx] : null;
        ((y = `<div class="rs-pair"><div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("skull")}</div><div><small>${txt("rushProgress")}</small><b>${R ? i.i + 1 : i.reached || i.i}/${i.of || "?"}</b></div></div>
        <div class="rs-half p-card p-navy"><div class="rs-ic sm">${icon("clock")}</div><div><small>${txt("best")}</small><b>${m.modes.rush.best[i.tier] ? m.modes.rush.best[i.tier].toFixed(1) + " s" : "—"}</b></div></div></div>
        ${
          V
            ? `<div class="rs-choice"><div class="rs-ch-h">${txt("supportChoice")} · ${txt("rushNext", ENEMIES[CHAPTERS[Ja(Z) + 10].boss].name)}</div>
          <button class="btn mint" data-a="rchoice" data-k="heal">${icon("cross")} ${txt("choiceHeal", Math.round(CONFIG.modes.bossRush.heal * 100))}</button>
          <button class="btn blue" data-a="rchoice" data-k="skill">${icon("spark")}${txt("choiceSkill")}</button></div>`
            : ""
        }`),
          (M = [
            i.cleared ? S(icon("trophy") + txt("rushCleared", txt("rush_" + i.tier)), "gold") : "",
            i.tierReward ? S(`+${i.tierReward}`, "gold") : "",
            i.newBest ? S(txt("newBest"), "blue") : "",
            R ? "" : S(txt("chainOver")),
          ]),
          (t = V
            ? button(`${txt("nextArena")}${icon("arrow")}`, 'data-a="rnext" disabled', "orange", "rs-main")
            : button(`${txt("cont")}${icon("arrow")}`, 'data-a="mcontinue"', "orange", "rs-main")),
          (l = V ? "" : button(`${icon("retry")}${txt("newChain")}`, 'data-a="mnew"', "blue")));
      }
      M.push(
        i.eventBonus ? S(`${txt("rs_event", txt("ev_" + i.eventId))} +${i.eventBonus}`, "gold") : "",
        i.levelCoins ? S(`${txt("rs_lvlCoins")} +${i.levelCoins}`) : "",
        ...(i.milestones || []).map((O) => S(icon("trophy") + O, "blue")),
      );
      const h = Math.round((o.pkgPct || 0) * 100);
      e.root.innerHTML = `<div class="rs ${R ? "win" : "lose"}" data-mode="${v}">
      ${hero(a, R)}
      <div class="rs-banner"><div class="rs-gem l"></div><div class="rs-title">${txt(R ? "deliveryComplete" : "deliveryFailed")}</div><div class="rs-gem r"></div></div>
      <div class="rs-sub"><b class="rs-mode">${txt("mode_" + v)}</b> · ${themeOf(d.ep).name} · ${esc(d.name)}</div>
      ${R ? (v === "nightmare" ? `<div class="rs-stars">${stars(i.stars || 0, 3, "big")}</div>` : "") : `<div class="rs-reason">${txt("fail_" + a.reason)}</div>`}
      <div class="rs-rows">${f(icon("skull"), txt("kills"), `<span data-c="kills">0</span>${o.eliteKills ? ` <em class="rs-el">${o.eliteKills} ${txt("elite")}</em>` : ""}`)}
      ${f(icon("box"), txt("package"), `${Math.ceil(o.pkgHp)}/${o.pkgMax} <em>${h}%</em>`)}
      ${f(icon("coin"), txt("coins"), '+<span data-c="coins">0</span>')}
      ${f(icon("clock"), txt("time"), Ei(o.time))}</div>
      ${y}
      <div class="rs-badges">${M.join("")}</div>
      ${Ks(a)}<div class="rs-btns">${t}<div class="rs-sec">${l}${button(txt("toMenu"), 'data-a="menu"', "steel")}</div></div></div>`;
      const b = UI.reduced(),
        T = (O) => e.root.querySelector(`[data-c="${O}"]`);
      (e.timeout(
        () => {
          ($t(e, T("kills"), 0, o.kills, 500, b), $t(e, T("coins"), 0, i.coins || 0, 900, b), R && (i.coins || 0) > 0 && Audio.play("coin"));
        },
        b ? 0 : 350,
      ),
        R && Audio.play("win"),
        e.on(e.root, "click", (O) => this.onModeClick(O, e)));
    },
    onModeClick(e, a) {
      const s = e.target.closest("[data-a]");
      if (!s || s.disabled) return;
      Audio.init();
      const i = s.dataset.a,
        o = a.run,
        d = a.P || { mode: o.mode };
      if (i === "addouble") {
        Ys(s, o);
        return;
      }
      if (i === "echoice" || i === "rchoice") {
        if (!(i === "echoice" ? Modes.endlessChoice(s.dataset.k) : Modes.rushChoice(s.dataset.k))) {
          Audio.play("error");
          return;
        }
        (Audio.play(s.dataset.k === "coins" ? "coin" : "skill"),
          UI.refreshChrome && UI.refreshChrome(),
          a.root.querySelectorAll('[data-a="echoice"],[data-a="rchoice"]').forEach((R) => {
            ((R.disabled = !0), R.classList.toggle("picked", R === s));
          }),
          a.root.querySelectorAll('[data-a="enext"],[data-a="rnext"]').forEach((R) => {
            R.disabled = !1;
          }),
          UI.toast(txt("choice_" + s.dataset.k), "spark"));
        return;
      }
      (Audio.play("click"),
        i === "enext" || i === "rnext"
          ? UI.go("FightScene", { mode: o.mode })
          : i === "mreplay"
            ? UI.go("FightScene", Object.assign({}, d, { fresh: !1 }))
            : i === "mnew"
              ? UI.go("FightScene", o.mode === "bossRush" ? { mode: "bossRush", tier: o.ctx.tier, fresh: !0 } : { mode: o.mode, fresh: !0 })
              : i === "mnext"
                ? UI.go("FightScene", { mode: "nightmare", chapter: o.n + 1 })
                : i === "mcontinue"
                  ? UI.go("RunPrep", {
                      mode: o.mode,
                      chapter: o.mode === "nightmare" ? Math.min(CHAPTERS.length, o.success ? Math.min(Save.data.nm.unlocked, o.n + 1) : o.n) : void 0,
                    })
                  : i === "menu" && UI.go("MainMenu"));
    },
    onClick(e, a) {
      const s = e.target.closest("[data-a]");
      if (!s) {
        (a.root.querySelectorAll("[data-c]").forEach((d) => {
          d.dataset.skip = "1";
        }),
          a.root.classList.add("skip"));
        return;
      }
      (Audio.init(), Audio.play("click"));
      const i = a.run.n,
        o = s.dataset.a;
      if (o === "addouble") {
        Ys(s, a.run);
        return;
      }
      o === "next"
        ? UI.go("FightScene", { chapter: i + 1 })
        : o === "replay"
          ? UI.go("FightScene", { chapter: i })
          : o === "continue"
            ? UI.go("RunPrep", { chapter: Math.min(CHAPTERS.length, a.run.success ? Math.min(Save.data.unlocked, i + 1) : i) })
            : o === "menu" && UI.go("MainMenu");
    },
    back(e) {
      const a = e.run;
      return (UI.go("RunPrep", a && a.mode && a.mode !== "campaign" ? { mode: a.mode } : { chapter: a ? a.n : 1 }), !0);
    },
    exit() {},
  };
