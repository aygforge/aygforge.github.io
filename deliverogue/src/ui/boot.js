import { Art } from "../render/facade.js";
import { courierHero, forgeLogo } from "../art/index.js";
import { drawBackdrop } from "./backdrop.js";
import { PACKAGES } from "../data/orders.js";
import { SKINS } from "../data/cosmetics.js";
import { ENEMIES } from "../data/enemies.js";
import { EQUIP_IDS } from "../data/progress.js";
import { SKILL_LIST } from "../data/skills.js";
import { Save } from "../core/save.js";
import { View } from "../core/state.js";
import { txt } from "../core/i18n.js";
import { validateCatalog } from "./catalog.js";

const gl = 900;
export const BootScene = {
    id: "Boot",
    hub: !1,
    canvas: null,
    enter(e, a) {
      e.root.innerHTML = `<div class="boot">
      <div class="forge">${Art.img(forgeLogo())}<div class="forge-sub">${txt("boot_presents")}</div></div>
      <div class="boot-load"><div class="boot-step" data-step></div><div class="p-bar boot-bar"><i data-bar style="width:0%"></i></div></div></div>`;
      const s = e.root.querySelector("[data-step]"),
        i = e.root.querySelector("[data-bar]"),
        o = performance.now(),
        d = [];
      (SKINS.forEach((t) => {
        d.push(() => Art.courierPortrait(t.id), () => courierHero(t.id, 3, "idle", 0, View.h < 700 ? 1.6 : 2.2));
        for (let l = 0; l < 4; l++) d.push(() => Art.courier(t.id, l, 0, !0, 0, !1));
      }),
        Object.values(ENEMIES).forEach((t) => d.push(() => Art.portrait(t.short))),
        SKILL_LIST.forEach((t) => d.push(() => Art.skillIcon(t.id))),
        EQUIP_IDS.forEach((t) => d.push(() => Art.garageIcon(t))),
        Object.keys(PACKAGES).forEach((t) => d.push(() => Art.pkgIcon(t, 28))),
        ["ops", "prep", "workshop", "control", "city"].forEach((t) => d.push(() => drawBackdrop(t, View.h))));
      const m = 2 + d.length;
      let R = 0;
      const v = () => {
          i.style.width = ((R / m) * 100).toFixed(1) + "%";
        },
        f = { save: null, data: null },
        S = [
          () => {
            ((s.textContent = txt("boot_save")), Save.load(), (f.save = Save.loadStatus), R++);
          },
          () => {
            s.textContent = txt("boot_data");
            const t = validateCatalog();
            ((f.data = t), t.errors.length && console.error("[Boot] data validation errors", t.errors), R++);
          },
        ];
      let y = 0;
      const M = () => {
        if (!e.alive) return;
        const t = performance.now() + 10;
        for (; performance.now() < t; )
          if (y < S.length) S[y++]();
          else if (d.length) (y === S.length && ((s.textContent = txt("boot_assets")), y++), d.shift()(), R++);
          else break;
        if ((v(), y >= S.length && !d.length)) {
          ((s.textContent =
            f.save === "recovered"
              ? txt("boot_recovered")
              : f.save === "unavailable"
                ? txt("boot_noStorage")
                : f.save === "migrated"
                  ? txt("boot_migrated", txt("src_" + (Save.meta.source || "html5_v1")))
                  : txt("boot_ready")),
            (BootScene.report = f));
          const l = Math.max(0, gl - (performance.now() - o)) + (f.save === "recovered" || f.save === "unavailable" || f.save === "migrated" ? 1600 : 0);
          e.timeout(() => a.onDone && a.onDone(f), l);
          return;
        }
        requestAnimationFrame(M);
      };
      requestAnimationFrame(M);
    },
    exit() {},
    report: null,
  };
