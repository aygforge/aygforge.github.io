import { Art } from "../render/facade.js";
import { icon } from "./icons.js";
import { headshot, holoParcel, projector } from "../art/index.js";
import { drawBackdrop } from "./backdrop.js";
import { CHAPTERS, Oa, ot } from "../data/chapters.js";
import { EPISODES, Zs, da } from "../data/world.js";
import { _i } from "../data/orders.js";
import { Ei } from "../core/util.js";
import { SKINS, esc } from "../data/cosmetics.js";
import { ENEMIES, ht } from "../data/enemies.js";
import { Di, EQUIP_IDS, MILESTONES, Ot, qt } from "../data/progress.js";
import { EVO_LIST, SKILLS, SKILL_LIST, nt } from "../data/skills.js";
import { Save } from "../core/save.js";
import { View } from "../core/state.js";
import { Meta } from "../core/meta.js";
import { Ads } from "../core/platform.js";
import { Audio } from "../core/audio.js";
import { txt } from "../core/i18n.js";
import { Progression } from "../core/progression.js";
import { bar, button, fmt, stars } from "./widgets.js";
import { UI } from "./app.js";

const Hl = ["delivery", "combat", "boss", "garage", "skill", "endgame", "hidden"];
const Il = Object.keys(qt);
function ui(e, a) {
  return e.milestones.claimed[a.id] ? "claimed" : e.milestones.unlocked[a.id] ? "ready" : "locked";
}
function is(e, a) {
  const [s, i, o] = e.split(":");
  return s === "del" && i === "pkg"
    ? txt("tm_pkg", a, txt("pkg_" + o))
    : s === "del" && i === "mode"
      ? txt("tm_mode", a, txt("mode_" + o))
      : s === "del" && i === "ep"
        ? txt("tm_ep", a, da[o] ? da[o].name : o)
        : txt("tm_" + e, fmt(a));
}
function $l(e) {
  const [a, s] = (e.t || "").split(":"),
    i = (a === "daily" ? Ot : a === "weekly" ? Di : []).find((o) => o.id === s);
  return i
    ? `${txt(a === "daily" ? "dailyTasks" : "weeklyTasks")}: ${is(i.m, i.n)}`
    : s === "set"
      ? `${txt(a === "daily" ? "dailyTasks" : "weeklyTasks")}: ${txt("setBonus")}`
      : a === "event"
        ? `${txt("ev_" + s)}: ${txt("eventTier", +e.k.split(":").pop() + 1)}`
        : esc(e.k);
}
const ga = (e) => `${icon("coin")}${fmt(e)}`;
const Us = (e, a, s) =>
    `<div class="rp-chips mh-tabs">${e.map(([i, o]) => `<button class="rp-chip ${i === a ? "on" : ""}" data-a="${s}" data-v="${i}">${o}</button>`).join("")}</div>`;
/* Trophy art: district cups for champions, winged crests for grandmasters, horned skulls for nightmare clears. */
const TROPHY = { end_endless25: "endless10", end_endless50: "endless50", end_taGold: "time", end_daily7: "mode_daily", end_rushGrand: "rush", end_nmAll: "nightmare" };
const cupOf = (o) => (o.cat === "champion" ? "cup_" + o.ep : o.cat === "grandmaster" ? "gm_" + o.ep : o.cat === "nightmare" ? "nm_" + o.ep : TROPHY[o.id] || "trophy");
export function Ar(e) {
  const a = Meta.trophies(e),
    s = (i) => (i.cat === "endgame" ? txt("tr_" + i.id) : txt(i.cat === "champion" ? "tr_champ" : i.cat === "grandmaster" ? "tr_gm" : "tr_nm", da[i.ep].name));
  return ["champion", "grandmaster", "nightmare", "endgame"]
    .map(
      (i) =>
        `<div class="p-sec">${txt("tc_" + i)} ${a.filter((o) => o.cat === i && o.ok).length}/${a.filter((o) => o.cat === i).length}</div><div class="tro-grid">` +
        a
          .filter((o) => o.cat === i)
          .map(
            (o) =>
              `<div class="tro-cup ${o.ok ? "got" : ""}"><span>${o.ok ? icon(cupOf(o)) : icon("lock")}</span><small>${s(o)}</small>${o.badge ? `<i class="tro-badge">${txt("tr_badge")}</i>` : ""}</div>`,
          )
          .join("") +
        "</div>",
    )
    .join("");
}
export const MetaHubScene = {
    id: "MetaHub",
    hub: !0,
    navIndex: 3,
    canvas: null,
    enter(e, a = {}) {
      ((e.view = a.view || "main"),
        (e.msCat = "delivery"),
        (e.bkTab = "district"),
        Meta.tick(),
        (e.root.style.backgroundImage = `url(${drawBackdrop("ops", View.h)})`),
        this.render(e),
        e.on(e.root, "click", (s) => this.onClick(s, e)));
    },
    render(e) {
      const a = e.root.querySelector(".p-scroll"),
        s = a ? a.scrollTop : 0,
        i = {
          main: this.main,
          career: this.career,
          daily: this.period,
          weekly: this.period,
          event: this.event,
          board: this.board,
          milestones: this.milestones,
          book: this.book,
          trophies: this.trophies,
        };
      e.root.innerHTML = (i[e.view] || this.main).call(this, e);
      const on = e.root.querySelector(".mh-tabs .rp-chip.on");
      if (on) on.parentElement.scrollLeft = Math.max(0, on.offsetLeft - (on.parentElement.clientWidth - on.offsetWidth) / 2);
      const o = e.root.querySelector(".p-scroll");
      (o && e.keepScroll && (o.scrollTop = s), (e.keepScroll = !1));
    },
    main() {
      const e = Save.data,
        a = MILESTONES.filter((y) => e.milestones.unlocked[y.id]).length,
        s = MILESTONES.filter((y) => ui(e, y) === "ready").length,
        i = Meta.career(e),
        o = Meta.book(e),
        d = Meta.event(e),
        m = Meta.trophies(e).filter((y) => y.ok).length,
        R = Meta.contracts(e),
        v = R.filter((y) => y.ready).length + nt.filter((y) => Progression.questDone(e, y) && !e.quests.claimed[y.id]).length + e.meta.pending.length,
        f = (y, M) => {
          const t = Meta.tasks(y, e),
            l = Meta.setInfo(y, e),
            h = t.filter((b) => b.done && !b.claimed).length + (l.ready ? 1 : 0);
          return `<button class="mh-side ${y} p-card ${h ? "p-gold" : "p-navy"}" data-a="view" data-v="${y}"><div class="mh-side-h">${txt(y === "daily" ? "dailyTasks" : "weeklyTasks")}</div>
        <div class="mh-side-ic">${icon(M)}</div><div class="mh-side-n">${txt("tasksDone", t.filter((b) => b.claimed).length, t.length)}</div>${bar(t.length ? t.filter((b) => b.done).length / t.length : 0, "cyan")}
        ${h ? `<b class="mh-ready">${txt("claimableN", h)}</b>` : ""}</button>`;
        },
        S = d && d.claimed < 3 ? d.t[d.claimed] : d ? d.t[2] : 1;
      return `<div class="mh hub">
      <div class="mh-top">
        <button class="mh-book p-card p-blue" data-a="view" data-v="book"><span class="mh-term">${icon("book")}</span><b>${txt("courierBook")}</b><small>${txt("bookTotal", o.have, o.total)}</small></button>
        <button class="mh-event p-card p-violet ${d && d.ready ? "ready" : ""}" data-a="view" data-v="event"><b>${txt(d ? "ev_" + d.id : "specialEvents")}</b><span class="mh-ev-ic">${icon("event")}</span>
          ${d ? `<small>${txt("eventBonus", Math.round(d.bonus * 100))}</small>${bar(Math.min(1, d.v / S), "gold")}` : ""}</button>
      </div>
      <div class="mh-career">
        <button class="mh-rank p-card p-navy" data-a="view" data-v="career"><span class="mh-lv">${i.level}</span><span class="mh-rk"><b>${txt("rank_" + i.rankIdx)}</b>${bar(i.need ? i.xp / i.need : 1, "gold")}<small>${i.need ? `${fmt(i.xp)}/${fmt(i.need)} XP` : txt("careerMax")}</small></span></button>
        <button class="mh-tro p-card p-wood" data-a="view" data-v="trophies"><span>${icon("trophy")}</span><small>${txt("trophyN", m)}</small></button>
      </div>
      <div class="mh-station" data-a="view" data-v="milestones" role="button" aria-label="${txt("milestones")}">
        <div class="mh-plate">${txt("deliveryMilestones")}</div>
        <div class="mh-holo">${Art.img(projector())}<div class="mh-cube">${Art.img(holoParcel())}</div></div>
        <div class="mh-base"><div class="mh-pct">${txt("msProgress", a, MILESTONES.length)}</div>${bar(a / MILESTONES.length, "cyan")}
          ${s ? button(`${txt("collect")} <small>(${s})</small>`, 'data-a="collect"', "gold", "mh-collect") : button(txt("details"), 'data-a="view" data-v="milestones"', "blue", "mh-collect")}</div>
      </div>
      <div class="mh-bottom">
        ${f("daily", "clipboard")}
        <div class="mh-board p-card p-wood"><div class="mh-clip"></div><div class="mh-board-h">${txt("board")}</div>
          <div class="mh-board-map">${icon("box")}${icon("pin")}${icon("box")}</div>
          <div class="mh-board-s">${txt(
            "contractsDone",
            R.reduce((y, M) => y + M.tier, 0),
          )}${v ? ` · <b>${txt("claimableN", v)}</b>` : ""}</div>
          ${button(txt("openBoard"), 'data-a="view" data-v="board"', v ? "gold" : "blue", "sm")}</div>
        ${f("weekly", "calendar")}
      </div></div>`;
    },
    head(e) {
      return `<div class="p-subhead">${button(icon("back"), `data-a="close" aria-label="${txt("back")}"`, "steel", "icon")}<h1 class="p-title sm">${e}</h1></div>`;
    },
    career() {
      const e = Save.data,
        a = Meta.career(e),
        s = (R) => fmt((e.tele && e.tele[R]) || 0),
        i = Meta.book(e),
        o = e.meta,
        d = [
          ["st_del", s("del")],
          ["st_run", s("run")],
          ["st_fail", s("fail")],
          ["st_kill", s("kill")],
          ["st_elite", s("elite")],
          ["st_boss", s("boss")],
          ["st_stars", fmt(Object.values(e.stars).reduce((R, v) => R + v, 0) + e.nm.stars.reduce((R, v) => R + v, 0)) + "/720"],
          ["st_mastery", fmt(Object.keys(e.mastery2).length + Object.keys(e.nm.mastery2).length) + "/480"],
          ["st_evo", Object.keys(o.codex.evo).length + "/20"],
          ["st_coins", s("coinsRun")],
          ["st_runMax", fmt(o.runMax.kills) + " " + txt("st_kill")],
          ["st_book", i.have + "/" + i.total],
        ],
        m = [1, 10, 20, 35, 50, 75, 100]
          .map((R, v) => `<div class="cr-rk ${a.level >= R ? "on" : ""}"><b>${txt("rank_" + v)}</b><small>${txt("careerLvl", R, 100)}</small></div>`)
          .join("");
      return `<div class="mh sub">${this.head(txt("careerT"))}
      <div class="cr-top p-card p-navy"><img alt="" src="${Art.url(Art.courierPortrait(e.cosmetics.selected))}"><div><b>${txt("rank_" + a.rankIdx)}</b><span>${txt("careerLvl", a.level, a.max)}</span>
        ${bar(a.need ? a.xp / a.need : 1, "gold")}<small>${a.need ? `${fmt(a.xp)}/${fmt(a.need)} XP` : txt("careerMax")}${a.nextRank ? " · " + txt("careerNext", txt("rank_" + (a.rankIdx + 1)), a.nextAt) : ""}</small></div></div>
      <div class="p-scroll cr"><div class="p-note">${txt("careerNote")}</div><div class="cr-ranks">${m}</div>
        <div class="p-sec">${txt("profileStats")}</div><div class="cr-stats">${d.map(([R, v]) => `<div class="cr-st p-card p-navy"><small>${txt(R)}</small><b>${v}</b></div>`).join("")}</div></div></div>`;
    },
    period(e) {
      const a = Save.data,
        s = e.view,
        i = Meta.tasks(s, a),
        o = Meta.setInfo(s, a),
        d =
          i
            .map(
              (
                R,
              ) => `<div class="bd-q p-card ${R.claimed ? "p-steel" : R.done ? "p-gold" : "p-navy"}"><div class="bd-t">${icon(s === "daily" ? "clipboard" : "calendar")}<b>${is(R.m, R.n)}</b></div>
      <div class="bd-r">${bar(R.v / R.n, R.done ? "gold" : "cyan")}<span>${fmt(R.v)}/${fmt(R.n)}</span>
      ${R.claimed ? `<span class="ms-done">${txt("claimed")}</span>` : button(`${R.done ? txt("claim") : txt("inProgress")} ${ga(R.r)} <small>+${R.xp}XP</small>`, `data-a="claimt" data-k="${s}" data-id="${R.id}" ${R.done ? "" : "disabled"}`, R.done ? "gold" : "steel", "sm")}</div>
      ${s === "daily" && !R.done && !R.claimed && Meta.refreshLeft(a) ? `<div class="bd-x">${button(`${icon("retry")}${txt("refreshTask")} ${ga(ot.dailyRefresh.cost)}`, `data-a="refresh" data-id="${R.id}" ${a.coins >= ot.dailyRefresh.cost ? "" : "disabled"}`, "steel", "xs")}</div>` : ""}</div>`,
            )
            .join("") || `<div class="p-note">${txt("noTasks")}</div>`,
        m = `<div class="bd-q p-card ${o.claimed ? "p-steel" : o.ready ? "p-gold" : "p-navy"}"><div class="bd-t">${icon("gift")}<b>${txt("setBonus")}</b></div><div class="bd-r">${bar(o.of ? o.n / o.of : 0, "gold")}<span>${txt("setBonusN", o.n, o.of)}</span>
      ${o.claimed ? `<span class="ms-done">${txt("claimed")}</span>` : button(`${txt("claim")} ${ga(o.bonus)}`, `data-a="claimset" data-k="${s}" ${o.ready ? "" : "disabled"}`, o.ready ? "gold" : "steel", "sm")}</div></div>`;
      return `<div class="mh sub">${this.head(txt(s === "daily" ? "dailyTasks" : "weeklyTasks"))}<div class="p-note">${txt("resetIn", txt(s === "daily" ? "resetDaily" : "resetWeekly"))}</div>
      <div class="bd-list p-scroll">${s === "daily" && Ads.giftLeft() ? `<div class="bd-q p-card p-violet"><div class="bd-t">${icon("gift")}<b>${txt("ad_giftT")}</b></div><div class="bd-r"><span></span><span></span>${button(`${icon("ad")}${txt("ad_watch")} ${ga(Oa.daily_gift.coins)}`, 'data-a="adgift"', "teal", "sm")}</div></div>` : ""}${d}${m}${this.pendingList(a)}</div></div>`;
    },
    pendingList(e) {
      return e.meta.pending.length
        ? `<div class="p-sec">${txt("pendingT")}</div><div class="p-note">${txt("pendingNote")}</div>` +
            e.meta.pending
              .map(
                (
                  a,
                ) => `<div class="bd-q p-card p-gold"><div class="bd-t">${icon("gift")}<b>${$l(a)}</b><small class="pd-k">${esc(a.k.split(":")[1] || "")}</small></div>
      <div class="bd-r"><span></span><span>${a.xp ? "+" + a.xp + "XP" : ""}</span>${button(`${txt("claim")} ${ga(a.r)}`, `data-a="claimp" data-id="${esc(a.k)}"`, "gold", "sm")}</div></div>`,
              )
              .join("")
        : "";
    },
    event() {
      const e = Save.data,
        a = Meta.event(e);
      if (!a) return `<div class="mh sub">${this.head(txt("specialEvents"))}<div class="p-note">${txt("noTasks")}</div></div>`;
      const s = a.t
        .map((i, o) => {
          const d = o < a.claimed ? "claimed" : o === a.claimed && a.v >= i ? "ready" : "locked";
          return `<div class="ms-node ${d}">${o ? '<i class="ms-link"></i>' : ""}<div class="ms-ic">${icon(d === "claimed" ? "check" : d === "ready" ? "gift" : "lock")}</div>
        <div class="ms-tx"><b>${txt("eventTier", o + 1)}</b><small>${is(a.m, i)} · ${fmt(Math.min(a.v, i))}/${fmt(i)}</small></div>
        <div class="ms-rw">${d === "ready" ? button(`${txt("claim")} ${ga(a.r[o])}`, 'data-a="claimev"', "gold", "sm") : d === "claimed" ? `<span class="ms-done">${txt("claimed")}</span>` : `<span class="ms-rv">${ga(a.r[o])}</span>`}</div></div>`;
        })
        .join("");
      return `<div class="mh sub">${this.head(txt("ev_" + a.id))}
      <div class="ev-top p-card p-violet"><span class="mh-ev-ic">${icon("event")}</span><div><b>${txt("eventT")}</b><small>${txt("evd_" + a.id)} · ${txt("eventBonus", Math.round(a.bonus * 100))}</small><small>${txt("eventEnds", a.key)}</small></div></div>
      <div class="ms-list p-scroll"><div class="p-note">${txt("eventNote")}</div>${s}</div></div>`;
    },
    board() {
      const e = Save.data,
        a = Meta.contracts(e),
        s = a
          .map((o) => {
            const d = o.t[Math.min(4, o.tier)],
              m = Math.min(o.v, o.tier >= 5 ? o.t[4] : d);
            return `<div class="bd-q p-card ${o.tier >= 5 ? "p-steel" : o.ready ? "p-gold" : "p-navy"}"><div class="bd-t">${icon("clipboard")}<b>${txt("ct_" + o.id)}</b><span class="ct-dots">${[0, 1, 2, 3, 4].map((R) => `<i class="${R < o.tier ? "on" : ""}"></i>`).join("")}</span></div>
        <div class="bd-r">${bar(m / d, o.ready ? "gold" : "cyan")}<span>${fmt(m)}/${fmt(d)} <small>${txt("ctd_" + o.id)}</small></span>
        ${o.tier >= 5 ? `<span class="ms-done">${txt("claimed")}</span>` : button(`${o.ready ? txt("claim") : txt("contractTier", o.tier + 1)} ${ga(o.r[o.tier])}`, `data-a="claimc" data-id="${o.id}" ${o.ready ? "" : "disabled"}`, o.ready ? "gold" : "steel", "sm")}</div></div>`;
          })
          .join(""),
        i = nt
          .map((o) => {
            const d = Math.min(o.target, e.stats[o.stat] || 0),
              m = d >= o.target,
              R = !!e.quests.claimed[o.id];
            return `<div class="bd-q p-card ${R ? "p-steel" : m ? "p-gold" : "p-navy"}"><div class="bd-t">${icon("clipboard")}<b>${o.text}</b></div>
        <div class="bd-r">${bar(d / o.target, m ? "gold" : "cyan")}<span>${d}/${o.target}</span>
        ${R ? `<span class="ms-done">${txt("claimed")}</span>` : button(`${txt(m ? "claim" : "inProgress")} ${icon("coin")}${o.reward}`, `data-a="claimq" data-id="${o.id}" ${m ? "" : "disabled"}`, m ? "gold" : "steel", "sm")}</div></div>`;
          })
          .join("");
      return `<div class="mh sub">${this.head(txt("board"))}<div class="p-note">${txt(
        "contractsDone",
        a.reduce((o, d) => o + d.tier, 0),
      )}</div>
      <div class="bd-list p-scroll">${this.pendingList(e)}<div class="p-sec">${txt("contractsT")}</div>${s}<div class="p-sec">${txt("starterT")}</div>${i}</div></div>`;
    },
    milestones(e) {
      const a = Save.data,
        s = e.msCat,
        i = MILESTONES.filter((m) => m.cat === s),
        o = Us(
          Hl.map((m) => {
            const R = MILESTONES.filter((f) => f.cat === m),
              v = R.filter((f) => ui(a, f) === "ready").length;
            return [m, `${txt("mc_" + m)} ${R.filter((f) => a.milestones.unlocked[f.id]).length}/${R.length}${v ? " •" : ""}`];
          }),
          s,
          "mscat",
        ),
        d = i
          .map((m, R) => {
            const v = ui(a, m),
              f = m.hidden && v === "locked";
            return `<div class="ms-node ${v}">${R ? '<i class="ms-link"></i>' : ""}
        <div class="ms-ic">${v === "claimed" ? icon(m.icon) + `<i class="ms-ok">${icon("check")}</i>` : v === "ready" ? `${icon(m.icon)}` : icon("lock")}</div>
        <div class="ms-tx"><b>${f ? "???" : m.name}</b><small>${f ? txt("hiddenMs") : m.text}</small></div>
        <div class="ms-rw">${v === "ready" ? button(`${txt("claim")} ${ga(m.reward)}`, `data-a="claimm" data-id="${m.id}"`, "gold", "sm") : v === "claimed" ? `<span class="ms-done">${txt("claimed")}</span>` : `<span class="ms-rv">${ga(m.reward)}</span>`}</div></div>`;
          })
          .join("");
      return `<div class="mh sub">${this.head(txt("milestoneRewards"))}${o}<div class="ms-list p-scroll">${d}</div></div>`;
    },
    book(e) {
      const a = Save.data,
        s = Meta.book(a),
        i = e.bkTab,
        o = a.meta.codex,
        d = new Set(s.parts[i]),
        m = Us(
          Il.map((f) => [f, `${txt("bk_" + f)} ${s.counts[f][0]}/${s.counts[f][1]}`]),
          i,
          "bktab",
        ),
        R = (f, S, y, M, t = "") =>
          `<div class="bk-e p-card ${f ? "p-navy" : "p-steel hid"}">${f || /monster|skin|package/.test(i) ? S : `<span class="bk-ic">${icon("lock")}</span>`}<div><b>${f ? y : "???"}</b><small>${f ? M : txt("bk_unknown")}</small>${f ? t : ""}</div></div>`;
      let v = "";
      return (
        i === "district"
          ? (v = EPISODES
              .map((f) => {
                const S = da[f],
                  M = Zs(a, f)
                    ? CHAPTERS.filter((t) => t.ep === f)
                        .map((t) => {
                          const l = t.n - 1;
                          return `<div class="bk-ch"><span>${t.local}. ${esc(t.name)}</span>${stars(a.stars[l], 3, "xs")}<small>${a.bestTime[l] ? Ei(a.bestTime[l]) : "—"}</small></div>`;
                        })
                        .join("")
                    : `<small>${icon("lock")} ${txt("districtLocked", S.name, da[EPISODES[EPISODES.indexOf(f) - 1]].name)}</small>`;
                return `<div class="bk-d p-card ${d.has(f) ? "p-navy" : "p-steel"}"><b>${icon(S.icon)}${S.name}</b>${f === "COF" ? `<small>${txt("coffeeInfo")}</small>` : ""}${M}</div>`;
              })
              .join(""))
          : i === "monster"
            ? (v = ht
                .map((f) => {
                  const S = ENEMIES[f],
                    y = a.book[f],
                    M = o.bossBest[f];
                  return R(
                    y.seen,
                    `<span class="bk-ic">${Art.img(headshot(S.short, 48))}</span>`,
                    `${S.name}${S.role === "Elite" ? ` <span class="bk-elite">${txt("elite")}</span>` : ""}`,
                    `${txt("role")}: ${S.role} · ${txt("archetype")}: ${S.arch}`,
                    `<p>${S.desc}</p><small>${txt("encounters")}: ${y.enc} · ${txt("defeats")}: ${y.def}${M ? ` · ${txt("bk_bossBest")}: ${Ei(M)}` : ""}</small>`,
                  );
                })
                .join(""))
            : i === "upgrade"
              ? (v = EQUIP_IDS.map((f) =>
                  R(d.has(f), `<span class="bk-ic">${Art.img(Art.garageIcon(f, 48))}</span>`, txt("eq_" + f), txt("eqd_" + f), `<small>${txt("bk_level", a.garage[f])}</small>`),
                ).join(""))
              : i === "skill"
                ? (v = SKILL_LIST.map((f) => R(d.has(f.id), `<span class="bk-ic">${Art.img(Art.skillIcon(f.id, 48))}</span>`, esc(f.name), esc(f.desc || ""))).join(""))
                : i === "evo"
                  ? (v = EVO_LIST
                      .map((f) =>
                        R(
                          d.has(f.id),
                          `<span class="bk-ic">${Art.img(Art.skillIcon(f.id, 48))}</span>`,
                          esc(f.name),
                          `${esc(SKILLS[f.a] ? SKILLS[f.a].name : f.a)} + ${esc(SKILLS[f.b] ? SKILLS[f.b].name : f.b)}`,
                          `<p>${esc(f.desc)}</p>`,
                        ).replace(
                          `<small>${txt("bk_unknown")}</small>`,
                          `<small>${txt("bk_unknown")} · ${txt("bk_evoHint", esc(SKILLS[f.a] ? SKILLS[f.a].name : f.a))}</small>`,
                        ),
                      )
                      .join(""))
                  : i === "package"
                    ? (v = _i
                        .map((f) =>
                          R(
                            d.has(f),
                            `<span class="bk-ic">${Art.img(Art.pkgIcon(f, 44))}</span>`,
                            txt("pkg_" + f),
                            txt("bk_delivered"),
                            `<small>${fmt((a.tele && a.tele["del:pkg:" + f]) || 0)}×</small>`,
                          ),
                        )
                        .join(""))
                    : i === "skin" &&
                      (v = SKINS.map((f) => R(d.has(f.id), `<span class="bk-ic">${Art.img(Art.courierPortrait(f.id))}</span>`, esc(f.name), txt("bk_owned"))).join("")),
        `<div class="mh sub bkv">${this.head(txt("courierBook"))}<div class="p-note">${txt("bookTotal", s.have, s.total)}</div>${m}<div class="p-scroll bk">${v}</div></div>`
      );
    },
    trophies() {
      const e = Save.data,
        a = Meta.trophies(e).filter((s) => s.ok).length;
      return `<div class="mh sub">${this.head(txt("trophyRoom"))}<div class="p-note">${txt("trophyN", a)} · ${txt("trophyNote")}</div><div class="p-scroll tro-room">${Ar(e)}</div></div>`;
    },
    onClick(e, a) {
      const s = e.target.closest("[data-a]");
      if (!s || s.disabled) return;
      Audio.init();
      const i = s.dataset.a,
        o = (d) => {
          d && (Audio.play("coin"), (a.keepScroll = !0), this.render(a), UI.refreshChrome());
        };
      if (i === "view") (Audio.play("click"), (a.view = s.dataset.v), this.render(a));
      else if (i === "close") (Audio.play("click"), (a.view = "main"), this.render(a));
      else if (i === "mscat") (Audio.play("click"), (a.msCat = s.dataset.v), this.render(a));
      else if (i === "bktab") (Audio.play("click"), (a.bkTab = s.dataset.v), this.render(a));
      else if (i === "collect") {
        let d = 0,
          m = 0;
        (MILESTONES.forEach((R) => {
          ui(Save.data, R) === "ready" && Progression.claimMilestone(R.id) && (d++, (m += R.reward));
        }),
          d && (Audio.play("coin"), UI.toast(txt("collected", d, fmt(m)), "coin"), this.render(a), UI.refreshChrome()));
      } else
        i === "claimm"
          ? o(Progression.claimMilestone(s.dataset.id))
          : i === "claimq"
            ? o(Progression.claimQuest(s.dataset.id))
            : i === "claimt"
              ? o(Meta.claimTask(s.dataset.k, s.dataset.id))
              : i === "claimset"
                ? o(Meta.claimSet(s.dataset.k))
                : i === "claimp"
                  ? o(Meta.claimPending(s.dataset.id))
                  : i === "claimc"
                    ? o(Meta.claimContract(s.dataset.id))
                    : i === "claimev"
                      ? o(Meta.claimEvent())
                      : i === "refresh"
                        ? Meta.refreshTask(s.dataset.id) && (Audio.play("click"), (a.keepScroll = !0), this.render(a), UI.refreshChrome())
                        : i === "adgift" &&
                          ((s.disabled = !0),
                          Ads.dailyGift().then((d) => {
                            (d.ok ? (Audio.play("coin"), UI.toast(txt("ad_got", fmt(Oa.daily_gift.coins)), "coin")) : UI.toast(txt("ad_failed"), "warn"),
                              (a.keepScroll = !0),
                              this.render(a),
                              UI.refreshChrome());
                          }));
    },
    back(e) {
      return e.view !== "main" ? ((e.view = "main"), this.render(e), !0) : !1;
    },
    refresh(e) {
      (Meta.tick(), (e.keepScroll = !0), this.render(e));
    },
    exit() {},
  };
