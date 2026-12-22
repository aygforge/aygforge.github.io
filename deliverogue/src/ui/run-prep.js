import { Art, TT } from "../render/facade.js";
import { icon } from "./icons.js";
import { drawBackdrop } from "./backdrop.js";
import { CHAPTERS } from "../data/chapters.js";
import { BOSSES, CONFIG, Ct, EPISODES, Ja, Si, Xt, Zs, cs, da, fs, pt, themeOf, wa } from "../data/world.js";
import { At, Lt, Wt, getPackage } from "../data/orders.js";
import { COLS, TILE, clamp } from "../core/util.js";
import { SKINS, esc } from "../data/cosmetics.js";
import { ENEMIES, ENEMY_BY_SHORT } from "../data/enemies.js";
import { EQUIP_IDS } from "../data/progress.js";
import { EVOLUTIONS, SKILLS } from "../data/skills.js";
import { Save } from "../core/save.js";
import { View } from "../core/state.js";
import { Modes } from "../core/modes.js";
import { Audio } from "../core/audio.js";
import { Qi, txt } from "../core/i18n.js";
import { Ai, Jt } from "../core/fx.js";
import { MapBuilder } from "../core/world.js";
import { Progression } from "../core/progression.js";
import { button, fmt, stars } from "./widgets.js";
import { Modal } from "./modal.js";
import { CATALOG } from "./catalog.js";
import { Fs, Kl, Ze } from "./garage.js";
import { UI } from "./app.js";

function drawMinimap(e) {
  let a = Fs.get(e.id);
  if (a) return a;
  const s = MapBuilder.build(e),
    i = document.createElement("canvas");
  ((i.width = COLS * Ze * 2), (i.height = s.rows * Ze * 2));
  const o = i.getContext("2d");
  o.scale(2, 2);
  for (let v = 0; v < s.rows; v++) for (let f = 0; f < COLS; f++) ((o.fillStyle = Kl[s.tile[v * COLS + f]] || "#cfd9e8"), o.fillRect(f * Ze, v * Ze, Ze, Ze));
  const d = (v, f, S, y = 3.2) => {
    ((o.fillStyle = "#14203a"),
      o.beginPath(),
      o.arc((v / TILE) * Ze, (f / TILE) * Ze, y + 1.2, 0, 6.3),
      o.fill(),
      (o.fillStyle = S),
      o.beginPath(),
      o.arc((v / TILE) * Ze, (f / TILE) * Ze, y, 0, 6.3),
      o.fill());
  };
  (s.jets.forEach((v) => {
    ((o.fillStyle = "rgba(255,255,255,.75)"), o.fillRect((v.x0 / TILE) * Ze, (v.y / TILE) * Ze - 1, ((v.x1 - v.x0) / TILE) * Ze, 2));
  }),
    s.grates.forEach((v) => d(v.x, v.y, "#e7f6ff", 2.2)),
    s.carts.forEach((v) => d(v.x, v.y, "#ffd166", 2.2)),
    s.heals.forEach((v) => d(v.x, v.y, "#ef5350")),
    s.checkpoint && d(s.checkpoint.x, s.checkpoint.y, "#5fd3ff", 3.6),
    d(s.pickup.x, s.pickup.y, "#f2a541", 3.6),
    s.drops.forEach((v) => d(v.cx, v.cy, v.final ? "#6ee06a" : "#5fd3ff", v.final ? 4.2 : 3.4)),
    s.arena && ((o.fillStyle = "rgba(255,90,60,.35)"), o.fillRect(0, (s.arena.top / TILE) * Ze, COLS * Ze, ((s.arena.bottom - s.arena.top) / TILE) * Ze)),
    s.segs.forEach((v) => {
      v.enemies.length &&
        ((o.fillStyle = "rgba(239,83,80,.85)"), o.fillRect(0, v.r0 * Ze, 2, (v.r1 - v.r0) * Ze), o.fillRect(COLS * Ze - 2, v.r0 * Ze, 2, (v.r1 - v.r0) * Ze));
    }));
  let m = 0;
  for (let v = 0; v < s.tile.length; v++) s.tile[v] === TT.SPILL && m++;
  const R = {
    rows: s.rows,
    segs: s.segs.length,
    combatSegs: s.segs.filter((v) => v.enemies.length).length,
    jets: s.jets.length,
    grates: s.grates.length,
    carts: s.carts.length,
    heals: s.heals.length,
    checkpoint: !!s.checkpoint,
    spill: m,
    drops: s.drops.length,
    arena: !!s.arena,
    risky: s.flag.some((v) => v & 1),
    pathLen: s.pathLen,
  };
  return ((a = { img: i, info: R, h: s.rows * Ze, startY: (s.start.y / TILE) * Ze, dropY: (s.drop.cy / TILE) * Ze }), Fs.set(e.id, a), a);
}
function zs(e, a, s) {
  const i = e.getContext("2d"),
    o = e.width,
    d = e.height,
    m = o / (COLS * Ze * 2),
    R = d / m,
    v = a.startY * 2,
    f = a.dropY * 2,
    S = v + (f - v) * s,
    y = Math.max(0, Math.min(a.img.height - R, S - R / 2));
  (i.clearRect(0, 0, o, d), i.drawImage(a.img, 0, y, a.img.width, R, 0, 0, o, d));
}
const yi = {};
CATALOG.forEach((e) => {
  yi[e.districtCode] = e.districtName;
});
const Vl = (e) => !!Save.data.bossClears[EPISODES[e - 1]];
function jl(e) {
  const a = new Map();
  return (
    e.layout.forEach(([, s]) =>
      s
        .split(/\s+/)
        .filter(Boolean)
        .forEach((i) => a.set(i, (a.get(i) || 0) + 1)),
    ),
    [...a.entries()].map(([s, i]) => ({ sh: s, n: i, d: ENEMIES[ENEMY_BY_SHORT[s]] }))
  );
}
export const RunPrepScene = {
  id: "RunPrep",
  hub: !0,
  navIndex: 2,
  canvas: null,
  enter(e, a = {}) {
    const s = Save.data;
    ((e.mode = a.mode || UI.state.prepMode || "campaign"), Modes.unlocked(e.mode) || (e.mode = "campaign"));
    const i = e.mode === "nightmare" ? s.nm : s;
    ((e.sel = clamp(a.chapter || (e.mode === "nightmare" ? UI.state.nmChapter : UI.state.prepChapter) || i.unlocked, 1, CHAPTERS.length)),
      (e.taEp = a.ep || UI.state.taEp || "COF"),
      (e.pan = 0),
      (e.panDir = 1),
      (e.root.style.backgroundImage = `url(${drawBackdrop("prep", View.h)})`),
      this.render(e),
      e.on(e.root, "click", (o) => this.onClick(o, e)));
  },
  render(e) {
    const a = Save.data,
      s = e.mode === "nightmare",
      i = s ? Object.assign({}, a, a.nm) : a;
    UI.state.prepMode = e.mode;
    const o = cs
      .map((P) => {
        const B = Modes.unlocked(P.id),
          Y = P.implemented ? (B ? "" : txt("mode_lock", P.unlockEp)) : txt("mode_soon");
        return `<button class="rp-chip ${P.id === e.mode ? "on" : B ? "open" : "off"}" data-a="mode" data-id="${P.id}" data-why="${esc(Y)}">${B ? "" : icon("lock")}${txt("mode_" + P.id)}</button>`;
      })
      .join("");
    if (e.mode !== "campaign" && !s) {
      this.renderMode(e, o);
      return;
    }
    const d = e.sel,
      m = CHAPTERS[d - 1],
      R = d > i.unlocked;
    s ? (UI.state.nmChapter = d) : (UI.state.prepChapter = d);
    const v = e.root.querySelector(".rp-details"),
      f = v ? v.scrollTop : 0,
      S = Jt.map((P, B) => {
        const Y = da[P],
          te = !!Y && Zs(i, P),
          r = P === m.ep,
          D = Y ? (te ? "" : txt("districtLocked", Y.name, da[Jt[B - 1]].name)) : B > 0 && !Vl(B) ? txt("ep_lockPrev", yi[Jt[B - 1]]) : txt("ep_soon");
        return `<button class="rp-chip ${r ? "on" : te ? "open" : "off"}" data-a="ep" data-ep="${P}" data-why="${esc(D)}">${te ? Y.icon : icon("lock")}${yi[P]}</button>`;
      }).join(""),
      y = Ja(m.ep),
      M = y + 11,
      t = [d - 1, d, d + 1].map((P) => clamp(P, y, M));
    (d === y && t.splice(0, 3, y, y + 1, y + 2), d === M && t.splice(0, 3, d - 2, d - 1, d));
    const l = t
        .map((P) => {
          const B = CHAPTERS[P - 1],
            Y = P > i.unlocked,
            te = i.completed[P - 1],
            r = P === d;
          return `<button class="rp-card p-card p-${Y ? "locked" : r ? "gold" : te ? "teal" : "blue"} ${r ? "on" : ""}" data-a="sel" data-n="${P}">
        <div class="rp-card-h"><span class="rp-num">${Y ? icon("lock") : B.local}</span><span class="rp-cn">${esc(B.name)}</span></div>
        <div class="rp-card-m">${stars(i.stars[P - 1], 3, "sm")}<span class="rp-pk" style="--pc:${getPackage(B.pkg).color}">${B.boss ? themeOf(B.ep).icon + " " : ""}${txt("pkgShort_" + B.pkg)}</span></div>
        <div class="rp-card-f">${txt(Y ? "lockedChapter" : r ? "selectedRoute" : te ? "chState_" + pt(i, B) : "tapToSelect")}</div></button>`;
        })
        .join(""),
      h = drawMinimap(m),
      b = h.info,
      T = getPackage(m.pkg);
    let O = T.id;
    if (T.rule === "mystery" && !s) {
      const P = Ai("campaign", m.ep, m.local);
      ((i.mysteries = i.mysteries || {}),
        i.mysteries[P] ||
          ((i.mysteries[P] = { attempt: (i.mysteryAttempts = (i.mysteryAttempts || 0) + 1), rule: null }),
          (i.mysteries[P].rule = Qi(P, i.mysteries[P].attempt, m)),
          Save.write()),
        (O = i.mysteries[P].rule));
    }
    const Z = jl(m)
        .map((P) => `<span class="rp-en ${P.d.elite ? "elite" : ""}" title="${esc(P.d.name)}">${Art.portraitImg(P.sh)}<b>×${P.n}</b></span>`)
        .join(""),
      ee = !i.completed[d - 1],
      ce = s ? CONFIG.modes.nightmare.reward : 1,
      Q = (ee ? Math.round(m.coins * 0.5) : 0) + Math.round(m.coins * (T.reward - 1)) + (m.boss && !i.bossClears[m.ep] ? CONFIG.bossFirstClearCoins[m.ep] : 0),
      ne = Math.round(Si(m) * (ee ? 1.5 : 1)),
      le = themeOf(m.ep).hazards,
      be =
        [
          b.jets ? ["steam", txt("ob_jets", b.jets, txt(le.jet))] : null,
          b.grates ? ["grate", txt("ob_grates", b.grates, txt(le.grate))] : null,
          b.spill ? ["spill", txt("ob_spill", txt(le.spill))] : null,
          b.carts ? ["cart", txt("ob_carts", b.carts, txt(le.cart))] : null,
          b.heals ? ["cross", txt("ob_heal", b.heals)] : null,
          b.checkpoint ? ["flag", txt("ob_check")] : null,
          b.risky ? ["skull", txt("ob_risky")] : null,
        ]
          .filter(Boolean)
          .map(([P, B]) => `<div class="rp-li">${icon(P)}<span>${B}</span></div>`)
          .join("") || `<div class="rp-li muted">${txt("ob_none")}</div>`,
      Ae = i.starMask[d - 1],
      Pe = i.stars[d - 1] - [0, 1, 1, 2, 1, 2, 2, 3][Ae],
      Te =
        [
          [Ae & 1, txt("goal_1")],
          [Ae & 2, Ct(m, m.starGoals[0])],
          [Ae & 4, Ct(m, m.starGoals[1])],
        ]
          .map(([P, B]) => `<div class="rp-li ${P ? "ok" : ""}" data-goal>${icon("star", !!P)}<span>${B}</span></div>`)
          .join("") + (Pe > 0 ? `<div class="rp-li muted">${txt("legacyStars", Pe)}</div>` : ""),
      U =
        m.masteryGoals
          .map((P) => {
            const B = !!i.mastery2[wa(m, P)];
            return `<div class="rp-li ${B ? "ok" : ""}" data-mastery>${icon(B ? "check" : "trophy")}<span>${Ct(m, P)} <em>+${CONFIG.masteryCoins}</em></span></div>`;
          })
          .join("") + `<div class="rp-li muted"><span>${txt("chState")}: <b>${txt("chState_" + pt(i, m))}</b></span></div>`,
      H = CHAPTERS.filter((P) => P.ep === m.ep).reduce((P, B) => P + i.stars[B.n - 1], 0),
      L = Xt.map((P) => {
        const B = m.ep + ":" + P,
          Y = i.starClaims[B],
          te = !Y && H >= P;
        return `<button class="rp-tier ${Y ? "got" : te ? "ready" : ""}" data-a="startier" data-ep="${m.ep}" data-t="${P}" ${te ? "" : "disabled"}>${icon("star", !0)}${P}<small>${Y ? txt("claimed") : icon("coin") + fmt(CONFIG.starRewardCoins[P])}</small></button>`;
      }).join(""),
      F = Modes.totals(),
      x = s
        ? `<div class="rp-box p-card p-navy wide rp-nmtot"><div class="rp-bh">☠ ${txt("nmTotals")}</div><div class="rp-li">${icon("star", !0)}<span>${txt("nmStarsN", F.nmStars, 360)} · ${txt("nmMasteryN", F.nmMastery, 240)}</span></div><div class="rp-li muted"><span>${txt("allTotals", F.stars, F.starsMax, F.mastery, F.masteryMax)}</span></div><div class="rp-li muted"><span>${txt("nmRules")}</span></div></div>`
        : `<div class="rp-box p-card p-navy wide"><div class="rp-bh">${txt("starRewards", themeOf(m.ep).name)} <small>${H}/36${i.grandmaster[m.ep] ? " · 👑 " + txt("grandmaster") : ""}</small></div><div class="rp-tiers">${L}</div></div>`,
      J = SKINS.find((P) => P.id === i.cosmetics.selected) || SKINS[0],
      $ = `<div class="rp-load"><span class="rp-load-l">${txt("loadout")}</span><img class="rp-skin" alt="" src="${Art.url(Art.courierPortrait(J.id))}">${EQUIP_IDS.map((P) => `<span class="rp-gear"><img alt="" src="${Art.url(Art.garageIcon(P))}"><b>${i.garage[P]}</b></span>`).join("")}</div>`;
    e.root.innerHTML = `<div class="rp">
      <div class="rp-sign"><span>${s ? "☠ " + txt("mode_nightmare") : txt("runprep")}</span></div>
      <div class="rp-chips">${o}</div>
      <div class="rp-chips">${S}</div>
      <div class="rp-main ${s ? "nm" : ""}">
        <div class="rp-cards">${button(icon("up"), `data-a="step" data-d="-1" aria-label="${txt("prev")}" ${d <= 1 ? "disabled" : ""}`, "steel", "icon xs")}${l}${button(icon("down"), `data-a="step" data-d="1" aria-label="${txt("next")}" ${d >= CHAPTERS.length ? "disabled" : ""}`, "steel", "icon xs")}</div>
        <div class="rp-prev p-card p-navy">
          <div class="rp-prev-h"><small>${txt("episodeN", themeOf(m.ep).ep)} · ${themeOf(m.ep).name} · ${txt("chapter")} ${m.local}</small><b>${esc(m.name)}</b><em style="color:${T.color}">${txt("pkg_" + m.pkg)}${O !== T.id ? " → " + txt("pkg_" + O) : ""}</em><i class="rp-type">${txt("ctype_" + m.type)}</i></div>
          <div class="rp-prev-b">
            <div class="rp-map"><canvas width="132" height="300"></canvas><div class="rp-map-k"><span class="k-start">${txt("start")}</span><span class="k-drop">${txt("drop")}</span></div></div>
            <div class="rp-info">
              <div class="rp-k">${txt("threat")}</div><div class="rp-v warn">${txt("diff")[m.diff]} · ${m.enemies}</div>
              <div class="rp-ens">${Z}</div>
              <div class="rp-k">${txt("route")}</div><div class="rp-v">${txt("routeSegs", b.segs, b.combatSegs)}</div>
              <div class="rp-k">${txt("deliveries")}</div><div class="rp-v ok">0/${h.info.drops}</div>
              ${m.boss ? `<div class="rp-k">${txt("bossFight")}</div><div class="rp-v warn">${themeOf(m.ep).icon} ${ENEMIES[m.boss].name} · ${txt("secShort", BOSSES[m.boss].time || CONFIG.bossArenaTime)}</div>` : ""}
              <div class="rp-k">${txt("timer")}</div><div class="rp-v">${txt("secShort", m.timer)}</div>
              <div class="rp-k">${txt("rewards")}</div><div class="rp-v gold">${icon("coin")}${fmt((m.coins + Q) * ce)}${ee ? ` <small>${txt("firstClear")}</small>` : ""}</div>
              <div class="rp-v xp">${icon("xp")}${ne} XP</div>
            </div>
          </div>
        </div>
      </div>
      <div class="rp-details">
        <div class="rp-box p-card p-navy"><div class="rp-bh">${txt("keyObstacles")}</div>${be}</div>
        <div class="rp-box p-card p-navy"><div class="rp-bh">${txt("packageRule")}</div><div class="rp-li">${`<img alt="" src="${Art.url(Art.pkgIcon(m.pkg, 28))}">`}<span>${O !== T.id ? `<b>${txt("mysteryRule")}: ${txt("pkg_" + O)}</b> — ${txt("pkgd_" + O)} (+%40)` : txt("pkgd_" + m.pkg)}</span></div>${m.n === 12 && !s && i.legacyFinalClear ? `<div class="rp-li muted">${txt("legacyFinal")}</div>` : ""}${m.source !== "html5" ? `<div class="rp-li muted"><span>${txt(m.source === "new_design" ? "srcNew" : "srcManifest")}</span></div>` : ""}<div class="rp-bh">${txt("starGoals")}</div>${Te}</div>
        <div class="rp-box p-card p-navy wide"><div class="rp-bh">${txt("mastery")} ${i.stars[d - 1] >= 3 ? "" : `<small>(${txt("masteryHint")})</small>`}</div>${U}${i.bestTime[d - 1] ? `<div class="rp-li">${icon("clock")}<span>${txt("best")}: ${i.bestTime[d - 1].toFixed(1)} s</span></div>` : ""}</div>
        ${x}
      </div>
      <div class="rp-start">
        ${R ? `<div class="p-locknote big">${icon("lock")}<span>${txt("lockedChapter")}</span></div>` : button(`${txt("startRun")}${icon("arrow")}`, 'data-a="start"', "orange", "rp-go")}
        ${$}
      </div></div>`;
    const E = e.root.querySelector(".rp-details");
    E && (E.scrollTop = f);
    const _ = e.root.querySelector(".rp-chip.on[data-ep]");
    (_ && _.parentElement && (_.parentElement.scrollLeft = Math.max(0, _.offsetLeft - (_.parentElement.clientWidth - _.offsetWidth) / 2)),
      (e.route = h),
      (e.cv = e.root.querySelector(".rp-map canvas")),
      (e.pan = 0),
      (e.hold = 1.2),
      zs(e.cv, h, 0));
  },
  update(e, a) {
    if (!(!a.cv || UI.reduced())) {
      if (a.hold > 0) {
        a.hold -= e;
        return;
      }
      ((a.pan += e * a.panDir * 0.14),
        a.pan >= 1 ? ((a.pan = 1), (a.panDir = -1), (a.hold = 1.4)) : a.pan <= 0 && ((a.pan = 0), (a.panDir = 1), (a.hold = 1.2)),
        zs(a.cv, a.route, a.pan));
    }
  },
  onClick(e, a) {
    const s = e.target.closest("[data-a]");
    if (!s || s.disabled) return;
    Audio.init();
    const i = s.dataset.a;
    if (i === "sel") (Audio.play("click"), (a.sel = +s.dataset.n), a.sel > this.ns(a).unlocked && Audio.play("error"), this.render(a));
    else if (i === "step") (Audio.play("click"), (a.sel = clamp(a.sel + +s.dataset.d, 1, CHAPTERS.length)), this.render(a));
    else if (i === "ep" && !s.dataset.why && s.dataset.ep) {
      if ((Audio.play("click"), a.mode === "timeAttack")) {
        ((a.taEp = UI.state.taEp = s.dataset.ep), this.render(a));
        return;
      }
      const o = Ja(s.dataset.ep);
      ((a.sel = clamp(this.ns(a).unlocked, o, o + 11)), this.render(a));
    } else if (i === "mode" && !s.dataset.why) {
      if ((Audio.play("click"), a.mode !== s.dataset.id)) {
        a.mode = s.dataset.id;
        const o = this.ns(a);
        ((a.sel = clamp(a.mode === "nightmare" ? UI.state.nmChapter || o.unlocked : UI.state.prepChapter || o.unlocked, 1, CHAPTERS.length)),
          (a.root.scrollTop = 0),
          this.render(a));
      }
    } else if (i === "mode" || i === "ep") s.dataset.why ? (Audio.play("error"), UI.toast(s.dataset.why)) : Audio.play("click");
    else if (i === "mstart") {
      Audio.play("click");
      const o = s.dataset;
      UI.go(
        "FightScene",
        o.mode === "timeAttack"
          ? { mode: "timeAttack", trial: o.trial }
          : o.mode === "bossRush"
            ? { mode: "bossRush", tier: o.tier, fresh: o.fresh === "1" }
            : { mode: o.mode, fresh: o.fresh === "1" },
      );
    } else
      i === "echoice" || i === "rchoice"
        ? ((i === "echoice" ? Modes.endlessChoice : Modes.rushChoice)(s.dataset.k)
            ? (Audio.play("skill"), UI.toast(txt("choice_" + s.dataset.k)), UI.refreshChrome())
            : Audio.play("error"),
          this.render(a))
        : i === "mabandon"
          ? Modal.confirm(txt("quitChainQ"), txt("quitChain"), () => {
              (a.mode === "endless" ? (Modes.endlessEnd(), Save.write()) : ((Save.data.modes.rush.chain = null), Save.write()), this.render(a));
            })
          : i === "startier"
            ? (Progression.claimStarReward(s.dataset.ep, +s.dataset.t)
                ? (Audio.play("coin"), UI.toast(txt("starRewardGot", fmt(CONFIG.starRewardCoins[+s.dataset.t]))), UI.refreshChrome())
                : Audio.play("error"),
              this.render(a))
            : i === "start" &&
              a.sel <= this.ns(a).unlocked &&
              (Audio.play("click"), UI.go("FightScene", a.mode === "nightmare" ? { mode: "nightmare", chapter: a.sel } : { chapter: a.sel }));
  },
  ns(e) {
    return e.mode === "nightmare" ? Save.data.nm : Save.data;
  },
  renderMode(e, a) {
    const s = Save.data,
      i = e.mode,
      o = s.modes;
    let d = "";
    const m = (y, M, t = "") => `<div class="rp-k">${y}</div><div class="rp-v ${t}">${M}</div>`,
      R = (y, M) => button(`${y}${icon("arrow")}`, `data-a="mstart" ${M}`, "orange", "rp-go"),
      v = (y, M) => `<div class="rp-box p-card p-navy wide rp-choice"><div class="rp-bh">${txt("supportChoice")}</div><div class="rp-tiers">
      <button class="rp-tier ready" data-a="${y}" data-k="heal">${icon("cross")}<small>${txt("choiceHeal", M)}</small></button>
      <button class="rp-tier ready" data-a="${y}" data-k="skill">✦<small>${txt("choiceSkill")}</small></button>
      ${y === "echoice" ? `<button class="rp-tier ready" data-a="echoice" data-k="coins">${icon("coin")}<small>+${CONFIG.modes.endless.coins}</small></button>` : ""}</div></div>`,
      f = (y) =>
        y.length
          ? y
              .map((M) =>
                SKILLS[M]
                  ? `<img class="rp-sk" alt="${esc(SKILLS[M].name)}" title="${esc(SKILLS[M].name)}" src="${Art.url(Art.skillIcon(M))}">`
                  : EVOLUTIONS[M]
                    ? `<span class="rp-evo">★ ${esc(EVOLUTIONS[M].name)}</span>`
                    : "",
              )
              .join("")
          : '<span class="muted">—</span>';
    let S = "";
    if (i === "timeAttack") {
      S = `<div class="rp-chips">${EPISODES
        .map((M, t) => {
          const l = Modes.epDone(t),
            h = da[M];
          return `<button class="rp-chip ${M === e.taEp ? "on" : l ? "open" : "off"}" data-a="ep" data-ep="${M}" data-why="${l ? "" : esc(txt("districtLocked", h.name, t ? da[EPISODES[t - 1]].name : h.name))}">${l ? h.icon : icon("lock")}${yi[M]}</button>`;
        })
        .join("")}</div>`;
      const y = Lt.filter((M) => M.ep === e.taEp)
        .map((M) => {
          const t = CHAPTERS[M.n - 1],
            l = Modes.trialOpen(M),
            h = o.ta.best[M.id],
            b = o.ta.grades[M.id];
          return `<div class="rp-box p-card p-navy wide rp-trial ${l ? "" : "locked"}" data-trial="${M.id}">
          <div class="rp-bh">${txt("trialN", M.k + 1)} · ${esc(t.name)} <small>${txt("pkg_" + t.pkg)} · ✦ ${SKILLS[M.skill].name}</small></div>
          <div class="rp-grades">${At.map((T, O) => `<span class="rp-grade g-${T} ${b != null && b <= O ? "got" : ""}"><b>${txt("grade_" + T)}</b>≤${M.t[O]}s<em>${b != null && b <= O ? icon("check") : icon("coin") + CONFIG.modes.timeAttack.coins[O]}</em></span>`).join("")}</div>
          <div class="rp-li">${icon("clock")}<span>${txt("best")}: <b>${h ? h.toFixed(1) + " s" : "—"}</b>${b != null ? ` · ${txt("grade_" + At[b])}` : ""}</span>
          ${l ? button(`${txt("startTrial")}${icon("arrow")}`, `data-a="mstart" data-mode="timeAttack" data-trial="${M.id}"`, "orange", "rp-go sm") : `<span class="p-locknote">${icon("lock")}${txt("lockedChapter")}</span>`}</div></div>`;
        })
        .join("");
      d = `<div class="rp-box p-card p-navy wide"><div class="rp-bh">${txt("modeDesc_timeAttack")}</div><div class="rp-li muted"><span>${txt("taRules")}</span></div><div class="rp-li">${icon("trophy")}<span>${txt("taRewardsN", Modes.taRewardsClaimed(), 120)}</span></div></div>${y}`;
    } else if (i === "daily") {
      const y = Modes.dailyInfo(),
        M = CHAPTERS[y.n - 1],
        t = y.mods.length
          ? y.mods.map((l) => `<div class="rp-li" data-mod="${l}">⚑<span><b>${txt("mod_" + l)}</b> — ${txt("modd_" + l)}</span></div>`).join("")
          : `<div class="rp-li muted"><span>${txt("dailyNoMods")}</span></div>`;
      d = `<div class="rp-box p-card p-navy wide rp-daily"><div class="rp-bh">${txt("dailyOf", y.date)} <small>${txt("dailyPlayed", o.daily.played)} · 🎁 ${o.daily.tokens}</small></div>
        <div class="rp-info">${m(txt("route"), `${themeOf(M.ep).icon} ${themeOf(M.ep).name} · ${esc(M.name)}`)}${m(txt("timer"), txt("secShort", M.timer))}${m(txt("dailyBest"), y.best || "—", "gold")}
        ${m(txt("dailyReward"), y.claimed ? txt("dailyClaimed") : `${icon("coin")}${CONFIG.modes.daily.coins}+`, y.claimed ? "ok" : "gold")}</div></div>
        <div class="rp-box p-card p-navy wide"><div class="rp-bh">${txt("modifiers")} (${y.mods.length})</div>${t}<div class="rp-li muted"><span>${txt("dailyRules")}</span></div></div>
        <div class="rp-start">${R(txt("startRun"), 'data-mode="daily"')}</div>`;
    } else if (i === "endless") {
      const y = o.endless,
        M = y.chain,
        t = fs(M ? M.idx + 1 : 1);
      d = `<div class="rp-box p-card p-navy wide"><div class="rp-bh">${txt("modeDesc_endless")}</div><div class="rp-li muted"><span>${txt("endlessRules")}</span></div>
        <div class="rp-info">${m(txt("recLongest"), y.best.deliveries, "gold")}${m(txt("recScore"), fmt(y.best.score), "gold")}${m(txt("recBosses"), y.best.bosses)}</div>
        <div class="rp-li"><span>${txt("recBuild")}:</span>${f(y.best.build)}</div></div>
        ${
          M
            ? `<div class="rp-box p-card p-navy wide rp-chain"><div class="rp-bh">${txt("chainActive")} <small>${txt("endlessDelivery", M.idx + 1)}</small></div>
          <div class="rp-info">${m(txt("score"), fmt(M.score))}${m(txt("recBosses"), M.bosses)}${m("HP", M.carry ? Math.round(M.carry.hpFrac * 100) + "%" : "100%")}${m(txt("endlessCurveK"), `${Math.round(t.hp * 100)}% / ${Math.round(t.dmg * 100)}%`, "warn")}</div>
          <div class="rp-li"><span>${txt("build")}:</span>${f(M.carry ? M.carry.skills.concat(M.carry.evos) : [])}</div></div>${M.pending ? v("echoice", Math.round(CONFIG.modes.endless.heal * 100)) : ""}`
            : ""
        }
        <div class="rp-start">${M ? `${M.pending ? "" : R(txt("resumeChain"), 'data-mode="endless"')}${button(txt("quitChain"), 'data-a="mabandon"', "red", "sm")}` : R(txt("newChain"), 'data-mode="endless" data-fresh="1"')}</div>`;
    } else if (i === "bossRush") {
      const y = o.rush,
        M = y.chain,
        t = Wt.map((l) => {
          const h = CONFIG.modes.bossRush.tiers[l],
            b = Modes.rushUnlocked(l),
            T = Modes.beatenBosses().slice(0, h.n);
          return `<div class="rp-box p-card p-navy wide rp-rush ${b ? "" : "locked"}" data-tier="${l}"><div class="rp-bh">${txt("rush_" + l)} <small>${txt("rushBosses", h.n)}${y.clears[l] ? " · ✓" : ""}</small></div>
          <div class="rp-ens">${T.map((O) => {
            const V = CHAPTERS[Ja(O) + 10].boss;
            return `<span class="rp-en elite" title="${esc(ENEMIES[V].name)}"><img alt="" src="${Art.url(Art.portrait(ENEMIES[V].short))}"></span>`;
          }).join("")}</div>
          <div class="rp-li">${icon("clock")}<span>${txt("best")}: <b>${y.best[l] ? y.best[l].toFixed(1) + " s" : "—"}</b> · ${y.clears[l] ? txt("claimed") : icon("coin") + fmt(h.coins)}</span>
          ${b ? button(`${M && M.tier === l ? txt("resumeChain") : txt("startRun")}${icon("arrow")}`, `data-a="mstart" data-mode="bossRush" data-tier="${l}" data-fresh="${M && M.tier === l ? 0 : 1}" ${M && M.tier === l && M.pending ? "disabled" : ""}`, "orange", "rp-go sm") : `<span class="p-locknote">${icon("lock")}${txt("mode_lock", h.ep)}</span>`}</div></div>`;
        }).join("");
      d = `<div class="rp-box p-card p-navy wide"><div class="rp-bh">${txt("modeDesc_bossRush")}</div><div class="rp-li muted"><span>${txt("rushRules")}</span></div></div>
        ${
          M
            ? `<div class="rp-box p-card p-navy wide rp-chain"><div class="rp-bh">${txt("chainActive")} <small>${txt("rush_" + M.tier)} · ${M.idx}/${M.list.length}</small></div><div class="rp-li"><span>HP ${M.carry ? Math.round(M.carry.hpFrac * 100) : 100}% · ${txt("build")}:</span>${f(M.carry ? M.carry.skills.concat(M.carry.evos) : [])}</div>
          <div class="rp-li">${button(txt("quitChain"), 'data-a="mabandon"', "red", "sm")}</div></div>${M.pending ? v("rchoice", Math.round(CONFIG.modes.bossRush.heal * 100)) : ""}`
            : ""
        }${t}`;
    }
    ((e.root.innerHTML = `<div class="rp rp-mode" data-mode="${i}"><div class="rp-sign"><span>${txt("mode_" + i)}</span></div><div class="rp-chips">${a}</div>${S}<div class="rp-mbody">${d}</div></div>`),
      (e.cv = null));
  },
  refresh(e) {
    this.render(e);
  },
  exit() {},
};
