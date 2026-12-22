import { Art, TT } from "../render/facade.js";
import { icon } from "./icons.js";
import { drawBackdrop } from "./backdrop.js";
import { Oa } from "../data/chapters.js";
import { SKINS } from "../data/cosmetics.js";
import { EQUIP, EQUIP_IDS, ma, ms } from "../data/progress.js";
import { Save } from "../core/save.js";
import { View } from "../core/state.js";
import { Meta } from "../core/meta.js";
import { Ads } from "../core/platform.js";
import { Audio } from "../core/audio.js";
import { txt } from "../core/i18n.js";
import { ba } from "../core/fx.js";
import { Progression } from "../core/progression.js";
import { bar, button, fmt } from "./widgets.js";
import { Ar } from "./meta-hub.js";
import { UI } from "./app.js";

const Ul = { motor: "orange", helmet: "blue", jacket: "gold", pos: "teal", bag: "orange", tires: "steel", brakes: "blue", battery: "teal" };
function Fl(e) {
  const a = e.garage,
    s = Math.round(ba.hp * (1 + EQUIP.helmet.per * a.helmet));
  return [
    ["speed", txt("st_speed"), Math.round(ba.speed * (1 + EQUIP.motor.per * a.motor)), (EQUIP.motor.per * a.motor) / (EQUIP.motor.per * ma)],
    ["heart", txt("st_hp"), s, (EQUIP.helmet.per * a.helmet) / (EQUIP.helmet.per * ma)],
    ["shield", txt("st_dr"), Math.round(EQUIP.jacket.per * a.jacket * 100) + "%", a.jacket / ma],
    ["card", txt("st_dmg"), (ba.dmg * (1 + EQUIP.pos.per * a.pos)).toFixed(1), a.pos / ma],
    ["box", txt("st_pkg"), "+" + Math.round(EQUIP.bag.per * a.bag * 100) + "%", a.bag / ma],
    ["spill", txt("st_slip"), "-" + Math.round(EQUIP.tires.per * a.tires * 100) + "%", a.tires / ma],
    ["shield", txt("st_impact"), "-" + Math.round(EQUIP.brakes.per * a.brakes * 100) + "%", a.brakes / ma],
    ["bolt", txt("st_rate"), (1 / (ba.interval / (1 + EQUIP.battery.per * a.battery))).toFixed(2) + "/s", a.battery / ma],
  ];
}
export const GarageScene = {
    id: "Garage",
    hub: !0,
    navIndex: 1,
    canvas: null,
    enter(e, a = {}) {
      ((e.view = a.view || "main"),
        (e.preview = null),
        (e.root.style.backgroundImage = `url(${drawBackdrop("workshop", View.h)})`),
        this.render(e),
        e.on(e.root, "click", (s) => this.onClick(s, e)));
    },
    render(e) {
      const a = e.root.querySelector(".p-scroll"),
        s = a ? a.scrollTop : 0;
      e.root.innerHTML = e.view === "skins" ? this.skins(e) : e.view === "trophy" ? this.trophies(e) : this.main(e);
      const i = e.root.querySelector(".p-scroll");
      i && (i.scrollTop = s);
    },
    platform(e, a) {
      return `<div class="gr-plat"><div class="gr-glow"></div><div class="gr-disc"></div>
      <img class="gr-courier" alt="" src="${Art.url(Art.courier(e, 2, 0, !0, 0, !1))}">
      <div class="gr-plate">${a}</div></div>`;
    },
    main(e) {
      const a = Save.data,
        s = SKINS.find((m) => m.id === a.cosmetics.selected) || SKINS[0],
        i = EQUIP_IDS.map((m) => {
          const R = EQUIP[m],
            v = a.garage[m],
            f = v >= ma,
            S = f ? 0 : ms(m, v),
            y = !f && a.coins >= S;
          return `<div class="gr-eq p-card p-${Ul[m]}" data-eq="${m}">
        <div class="gr-eq-top"><img alt="" src="${Art.url(Art.garageIcon(m))}"><div><div class="gr-eq-n">${txt("eq_" + m)}</div><div class="gr-eq-l">${txt("lvShort", v, ma)}</div></div></div>
        ${bar(v / ma, "dark")}
        <div class="gr-eq-b">${R.fmt(R.per * v)}${f ? "" : ` <span class="gr-next">→ ${R.fmt(R.per * (v + 1))}</span>`}</div>
        ${f ? `<div class="gr-max">${txt("maxed")}</div>` : button(`${txt("upgrade")}<small>${icon("coin")}${fmt(S)}</small>`, `data-a="up" data-id="${m}" ${y ? "" : "disabled"}`, y ? "gold" : "steel", "sm gr-up")}
      </div>`;
        }).join(""),
        o = Meta.trophies(a).filter((m) => m.ok).length,
        d = Fl(a)
          .map(
            ([m, R, v, f]) =>
              `<div class="gr-stat"><span class="gr-stat-ic">${icon(m)}</span><div><div class="gr-stat-l">${R} <b>${v}</b></div>${bar(f, "blue thin")}</div></div>`,
          )
          .join("");
      return `<div class="gr">
      <h1 class="p-title">${txt("garage")}</h1>
      <div class="gr-left p-scroll">${i}</div>
      <button class="gr-door p-card p-steel" data-a="view" data-v="trophy"><span class="gr-door-ic">${icon("door")}</span><b>${txt("trophyRoom")}</b><small>${txt("trophyCount", o, 36)}</small></button>
      <div class="gr-center">${this.platform(s.id, `${txt("activeCourier")}<b>${s.name}</b>`)}</div>
      ${Ads.garageLeft() ? `<div class="gr-ad">${button(`▶ ${txt("ad_garage", fmt(Oa.garage_bonus.coins))} <small>(${Ads.garageLeft()})</small>`, 'data-a="adgarage"', "teal", "sm")}</div>` : ""}
      <div class="gr-stats p-card p-navy">${d}</div>
      <button class="gr-shop p-card p-violet" data-a="view" data-v="skins"><span class="gr-shop-ic">${icon("gift")}</span><b>${txt("skinShop")}</b><small>${txt("skinsOwned", a.cosmetics.owned.length, SKINS.length)}</small></button>
    </div>`;
    },
    skins(e) {
      const a = Save.data,
        s = e.preview || a.cosmetics.selected,
        i = SKINS.find((v) => v.id === s) || SKINS[0],
        o = a.cosmetics.owned.includes(i.id),
        m =
          a.cosmetics.selected === i.id
            ? button(txt("selected"), "disabled", "teal")
            : o
              ? button(txt("equip"), `data-a="equip" data-id="${i.id}"`, "blue")
              : button(
                  `${txt("buy")} ${icon("coin")}${fmt(i.price)}`,
                  `data-a="buy" data-id="${i.id}" ${a.coins >= i.price ? "" : "disabled"}`,
                  a.coins >= i.price ? "gold" : "steel",
                ),
        R = SKINS
          .map((v) => {
            const f = a.cosmetics.owned.includes(v.id),
              S = a.cosmetics.selected === v.id;
            return `<button class="sk-item p-card ${v.id === i.id ? "on" : ""} ${f ? "" : "notown"}" data-a="preview" data-id="${v.id}"><img alt="" src="${Art.url(Art.courierPortrait(v.id))}"><span class="sk-n">${v.name}</span><span class="sk-s">${S ? txt("selected") : f ? txt("owned") : `${icon("coin")}${fmt(v.price)}`}</span></button>`;
          })
          .join("");
      return `<div class="gr sub">
      <div class="p-subhead">${button(icon("back"), 'data-a="close" aria-label="' + txt("back") + '"', "steel", "icon")}<h1 class="p-title sm">${txt("skinShop")}</h1></div>
      <div class="sk-prev">${this.platform(i.id, `<b>${i.name}</b><small>${txt("skinNote")}</small>`)}</div>
      <div class="sk-act">${m}</div>
      <div class="sk-grid p-scroll">${R}</div></div>`;
    },
    trophies() {
      const e = Save.data,
        a = Meta.trophies(e).filter((s) => s.ok).length;
      return `<div class="gr sub">
      <div class="p-subhead">${button(icon("back"), 'data-a="close" aria-label="' + txt("back") + '"', "steel", "icon")}<h1 class="p-title sm">${txt("trophyRoom")}</h1></div>
      <div class="tr-sum">${icon("trophy")}<span>${txt("trophyCount", a, 36)}</span></div>
      <div class="p-scroll tro-room">${Ar(e)}</div>
      <div class="p-note">${txt("trophyNote")}</div></div>`;
    },
    onClick(e, a) {
      const s = e.target.closest("[data-a]");
      if (!s || s.disabled) return;
      if (s.dataset.a === "adgarage") {
        ((s.disabled = !0),
          Ads.garageBonus().then((o) => {
            (o.ok ? (Audio.play("coin"), UI.toast(txt("ad_got", fmt(Oa.garage_bonus.coins)))) : UI.toast(txt("ad_failed")), this.render(a), UI.refreshChrome());
          }));
        return;
      }
      const i = s.dataset.a;
      if ((Save.data, Audio.init(), i === "view")) (Audio.play("click"), (a.view = s.dataset.v), (a.preview = null), this.render(a));
      else if (i === "close") (Audio.play("click"), (a.view = "main"), this.render(a));
      else if (i === "up")
        if (Progression.buyUpgrade(s.dataset.id)) {
          (Audio.play("buy"), this.render(a), UI.refreshChrome());
          const o = a.root.querySelector(`[data-eq="${s.dataset.id}"]`);
          o && o.classList.add("pop");
        } else (Audio.play("error"), Save.ok || UI.saveFailedToast());
      else
        i === "preview"
          ? (Audio.play("click"), (a.preview = s.dataset.id), this.render(a))
          : i === "buy"
            ? Progression.buySkin(s.dataset.id)
              ? (Audio.play("buy"), this.render(a), UI.refreshChrome())
              : (Audio.play("error"), Save.ok || UI.saveFailedToast())
            : i === "equip" && (Progression.equipSkin(s.dataset.id) ? (Audio.play("buy"), this.render(a), UI.refreshChrome()) : (Audio.play("error"), UI.saveFailedToast()));
    },
    back(e) {
      return e.view !== "main" ? ((e.view = "main"), this.render(e), !0) : !1;
    },
    refresh(e) {
      this.render(e);
    },
    exit() {},
  };
export const Ze = 4;
export const Fs = new Map();
export const Kl = {
    [TT.FLOOR]: "#cfd9e8",
    [TT.WALL]: "#1c2a44",
    [TT.COUNTER]: "#7b5a3c",
    [TT.MACHINE]: "#3a4a66",
    [TT.TABLE]: "#8a6a44",
    [TT.BOX]: "#b5824c",
    [TT.PLANT]: "#3f8f4f",
    [TT.VENT]: "#5d6b82",
    [TT.SPILL]: "#8a5a2e",
    [TT.SAFE]: "#7fe3c8",
    [TT.GRATE]: "#8e99a8",
    [TT.DROP]: "#6ee06a",
  };
