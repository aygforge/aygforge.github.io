import { icon } from "./icons.js";
import { drawBackdrop } from "./backdrop.js";
import { Save } from "../core/save.js";
import { View } from "../core/state.js";
import { Adapters } from "../core/platform.js";
import { Audio } from "../core/audio.js";
import { txt } from "../core/i18n.js";
import { button } from "./widgets.js";
import { Modal } from "./modal.js";
import { UI } from "./app.js";

const Vs = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const js = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export const SettingsScene = {
    id: "Settings",
    hub: !0,
    navIndex: 4,
    canvas: null,
    enter(e) {
      ((e.root.style.backgroundImage = `url(${drawBackdrop("control", View.h)})`),
        this.render(e),
        e.on(e.root, "click", (a) => this.onClick(a, e)),
        e.on(e.root, "change", (a) => this.onFile(a, e)),
        e.on(document, "fullscreenchange", () => this.render(e)));
    },
    render(e) {
      const a = Save.data.settings,
        s = !!navigator.vibrate,
        i = e.root.querySelector(".p-scroll"),
        o = i ? i.scrollTop : 0,
        d = (f, S = "") =>
          `<div class="st-row"><span>${txt("s_" + f)}${S ? ` <small>${S}</small>` : ""}</span><button class="tog ${a[f] ? "on" : ""}" data-a="tog" data-k="${f}" role="switch" aria-checked="${!!a[f]}" aria-label="${txt("s_" + f)}"></button></div>`,
        m = (f, S) =>
          `<div class="st-row"><span>${txt("s_" + f)}</span><span class="st-seg">${S.map(([y, M]) => `<button class="${Math.abs((a[f] || 1) - y) < 0.01 ? "on" : ""}" data-a="set" data-k="${f}" data-v="${y}">${/%$/.test(M) ? M : txt(M)}</button>`).join("")}</span></div>`,
        R = (f, S, y) => `<div class="st-g p-card p-navy"><div class="st-h">${icon(f)}<b>${S}</b></div>${y}</div>`;
      e.root.innerHTML = `<div class="st">
      <h1 class="p-title">${txt("settings")}</h1>
      <div class="p-scroll st-list">
        ${R("sound", txt("st_audio"), d("master") + d("music") + d("sfx"))}
        ${R(
          "gamepad",
          txt("st_play"),
          d("shake") +
            d("vibe", s ? "" : txt("s_noVibe")) +
            d("leftHanded") +
            m("joySize", [
              [0.85, "sz_S"],
              [1, "sz_M"],
              [1.2, "sz_L"],
            ]) +
            m("fireSize", [
              [0.85, "sz_S"],
              [1, "sz_M"],
              [1.2, "sz_L"],
            ]) +
            m("ctrlOpacity", [
              [0.5, "50%"],
              [0.75, "75%"],
              [1, "100%"],
            ]),
        )}
        ${R("monitor", txt("st_display"), d("reducedMotion") + d("lowGfx") + `<div class="st-row"><span>${txt("s_fullscreen")}${Vs() ? "" : ` <small>${txt("s_unsupported")}</small>`}</span>${button(js() ? txt("s_exitFs") : txt("s_enterFs"), `data-a="fs" ${Vs() ? "" : "disabled"}`, "blue", "sm")}</div>`)}
        ${R("globe", txt("st_lang"), `<div class="st-row"><span>Türkçe</span><span class="st-on">${icon("check")}</span></div><div class="st-row dis"><span>English · Deutsch · Français · Español · Português (BR) <small>${txt("s_langSoon")}</small></span></div>`)}
        ${R(
          "save",
          txt("st_data"),
          `<div class="st-btns">${button(txt("s_export"), 'data-a="export"', "blue", "sm")}${button(txt("s_import"), 'data-a="import"', "blue", "sm")}</div>
          <input type="file" accept="application/json,.json" data-file hidden>
          <div class="st-btns">${button(txt("s_tutReset"), 'data-a="tut"', "steel", "sm")}${button(txt("s_reset"), 'data-a="reset"', "red", "sm")}</div>
          <small class="st-note">${txt("s_dataNote")}</small>
          <small class="st-note">${txt("s_saveInfo", Save.meta.rev, (Save.meta.slot || "-").toUpperCase())}${Save.meta.source ? " · " + txt("s_saveSource", txt("src_" + Save.meta.source)) : ""}${Save.meta.gdevelopDetected ? " · " + txt("s_gdevDetected") : ""}${
            Object.keys(Save.data.legacy.refunded).length
              ? " · " +
                txt(
                  "s_legacyRefund",
                  Object.values(Save.data.legacy.refunded).reduce((f, S) => f + S, 0),
                )
              : ""
          }</small>`,
        )}
        ${R(
          "store",
          txt("st_purchases"),
          `<div class="st-row dis"><span>${txt("s_restore")} <small>${Adapters.billing.available ? "" : txt("s_billingNA")}</small></span></div>
          <div class="st-row dis"><span>${txt("s_privacy")} <small>${txt("s_privacyNote")}</small></span></div>`,
        )}
        <div class="st-foot">${txt("s_controlsInfo")}<br>DeliveRogue v0.3 · AYG FORGE</div>
      </div></div>`;
      const v = e.root.querySelector(".p-scroll");
      v && (v.scrollTop = o);
    },
    onClick(e, a) {
      const s = e.target.closest("[data-a]");
      if (!s || s.disabled) return;
      (Audio.init(), Audio.play("click"));
      const i = s.dataset.a;
      if (i === "tog") {
        const o = s.dataset.k,
          d = Modal.toggleSetting(o, s);
        (s.setAttribute("aria-checked", d), o === "reducedMotion" && UI.applyMotion(), o === "lowGfx" && UI.applyGraphics());
      } else if (i === "set") ((Save.data.settings[s.dataset.k] = +s.dataset.v), Save.write(), this.render(a));
      else if (i === "fs") {
        const o = document.documentElement;
        try {
          js() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (o.requestFullscreen || o.webkitRequestFullscreen).call(o);
        } catch {
          UI.toast(txt("s_unsupported"), "warn");
        }
      } else if (i === "export") {
        const o = Save.exportBundle(),
          d = new Blob([JSON.stringify(o, null, 1)], { type: "application/json" }),
          m = URL.createObjectURL(d),
          R = document.createElement("a");
        ((R.href = m),
          (R.download = "deliverogue_save_" + o.exportedAt.slice(0, 10) + ".json"),
          document.body.appendChild(R),
          R.click(),
          R.remove(),
          setTimeout(() => URL.revokeObjectURL(m), 2e3),
          UI.toast(txt("s_exported"), "save"));
      } else
        i === "import"
          ? a.root.querySelector("[data-file]").click()
          : i === "tut"
            ? Modal.confirm(
                txt("s_tutResetQ"),
                txt("s_tutReset"),
                () => {
                  ((Save.data.tutorial = {}), Save.write(), UI.toast(txt("s_tutResetDone"), "check"));
                },
                { danger: !1 },
              )
            : i === "reset" &&
              Modal.confirm(txt("s_resetQ"), txt("s_resetYes"), () => {
                (Save.reset(), Audio.apply(), UI.applyMotion(), UI.applyGraphics(), UI.toast(txt("s_resetDone"), "check"), UI.refreshChrome(), this.render(a));
              });
    },
    onFile(e, a) {
      const s = e.target.closest("[data-file]");
      if (!s || !s.files || !s.files[0]) return;
      const i = s.files[0];
      ((s.value = ""),
        i
          .text()
          .then((o) => {
            if (!a.alive) return;
            const d = Save.inspectBundle(o);
            if (!d.ok) {
              UI.toast(txt("s_importBad"), "warn");
              return;
            }
            const m = d.data;
            Modal.confirm(
              txt("s_importQ"),
              txt("s_import"),
              () => {
                Save.applyImport(m)
                  ? (Audio.apply(), UI.applyMotion(), UI.applyGraphics(), UI.refreshChrome(), this.render(a), UI.toast(txt("s_imported"), "save"))
                  : UI.toast(txt("s_saveFail"), "warn");
              },
              { danger: !0, sub: txt("s_importSum", m.level, m.coins, m.completed.filter(Boolean).length) + (d.checksumOk ? "" : " · " + txt("s_checksumWarn")) },
            );
          })
          .catch(() => UI.toast(txt("s_importBad"), "warn")));
    },
    refresh(e) {
      this.render(e);
    },
    exit() {},
  };
