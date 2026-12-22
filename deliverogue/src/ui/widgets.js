import { icon } from "./icons.js";
import { EQUIP_IDS, ma, ms } from "../data/progress.js";
import { Save } from "../core/save.js";
import { Store } from "../core/platform.js";
import { txt } from "../core/i18n.js";
import { Progression } from "../core/progression.js";

export const fmt = (e) => Math.floor(e).toLocaleString("tr-TR");
const Tl = [1, 10, 20, 35, 50, 75, 100];
export function Cl(e) {
  let a = 0;
  return (
    Tl.forEach((s, i) => {
      e >= s && (a = i);
    }),
    a
  );
}
export const stars = (e, a = 3, s = "") => `<span class="p-stars ${s}">${Array.from({ length: a }, (i, o) => icon("star", o < e)).join("")}</span>`;
export const bar = (e, a = "") => `<span class="p-bar ${a}"><i style="width:${Math.max(0, Math.min(100, e * 100)).toFixed(1)}%"></i></span>`;
export const button = (e, a = "", s = "gold", i = "") => `<button class="p-btn p-${s} ${i}" ${a}><span>${e}</span></button>`;
export function $t(e, a, s, i, o, d, m = fmt) {
  if (!a) return;
  if (d || o <= 0) {
    a.textContent = m(i);
    return;
  }
  const R = performance.now(),
    v = () => {
      if (!e.alive) return;
      const f = Math.min(1, (performance.now() - R) / o),
        S = 1 - Math.pow(1 - f, 3);
      ((a.textContent = m(Math.round(s + (i - s) * S))), f < 1 && !a.dataset.skip ? requestAnimationFrame(v) : (a.textContent = m(i)));
    };
  requestAnimationFrame(v);
}
let _a = null;
let Tr = () => {};
let es = {};
let ii = "";
function as() {
  _a &&
    (_a.innerHTML = `<div class="st-box p-card p-navy" role="dialog" aria-label="${txt("store")}"><div class="st-h"><b>${txt("store")}</b>${button('<b style="font-size:22px;line-height:1">✕</b>', `data-st="close" aria-label="${txt("back")}"`, "steel", "icon")}</div>
    <p class="st-note">${txt("storeNote")}</p>
    ${Store.products
      .map((e) => {
        const a = e.type === "once" && Store.owned(e.id);
        return `<div class="st-p p-card ${a ? "p-steel" : "p-gold"}"><div><b>${txt("iap_" + e.id)}</b><small>${icon("coin")}${fmt(e.coins)}${e.badge ? " + " + txt("badge_" + e.badge) : ""}${e.type === "once" ? " · " + txt("iap_once") : ""}</small></div>
        ${a ? `<span class="ms-done">${txt("owned")}</span>` : button(es[e.id] || `$${e.usd.toFixed(2)}`, `data-st="buy" data-id="${e.id}"`, "teal", "sm")}</div>`;
      })
      .join("")}
    ${ii ? `<div class="st-msg">${ii}</div>` : ""}
    <div class="st-f">${button(txt("restore"), 'data-st="restore"', "steel", "sm")}</div></div>`);
}
async function Al(e) {
  const a = e.target.closest("[data-st]");
  if (!a) {
    e.target === _a && ts();
    return;
  }
  const s = a.dataset.st;
  if (s === "close") {
    ts();
    return;
  }
  if (!a.disabled) {
    if (((a.disabled = !0), s === "buy")) {
      const i = await Store.purchase(a.dataset.id);
      ii = txt("iapSt_" + i.status);
    } else if (s === "restore") {
      const i = await Store.restore();
      ii = i.ok ? txt("restored", i.n) : txt("iapSt_failed");
    }
    (as(), Tr());
  }
}
function ts() {
  _a && (_a.parentNode.removeChild(_a), (_a = null));
}
async function Pl(e) {
  ((Tr = e || (() => {})),
    (ii = ""),
    _a || ((_a = document.createElement("div")), (_a.className = "st-modal"), _a.addEventListener("click", Al), document.body.appendChild(_a)),
    as());
  try {
    es = await Store.prices();
  } catch {
    es = {};
  }
  as();
}
export const Ml = {
    open: Pl,
    close: ts,
    get isOpen() {
      return !!_a;
    },
  };
export const Dl = [
    { id: "MainMenu", icon: "home", key: "nav_home" },
    { id: "Garage", icon: "garage", key: "nav_garage" },
    { id: "RunPrep", icon: "runprep", key: "nav_runprep" },
    { id: "MetaHub", icon: "metahub", key: "nav_metahub" },
    { id: "Settings", icon: "settings", key: "nav_settings" },
  ];
export function Nl() {
  const e = Save.data;
  return { Garage: EQUIP_IDS.filter((s) => e.garage[s] < ma && e.coins >= ms(s, e.garage[s])).length, MetaHub: Progression.claimableCount() };
}
