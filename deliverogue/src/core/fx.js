import { TAU } from "./util.js";
import { Save } from "./save.js";
import { GS, View } from "./state.js";

export const Jt = ["COF", "BRG", "SUS", "DON", "DES", "PIZ", "VEG", "FSH", "KUM", "TAC"];
export const Ai = (e, a, s) => `${e}:${a}:C${String(s).replace(/^C/i, "").padStart(2, "0")}`;
export const ba = { hp: 100, dmg: 12, interval: 0.6, speed: 85, invuln: 0.6, range: 172, critChance: 0.05, critMul: 1.5 };
export const Er = {
    buzz(e) {
      try {
        Save.data.settings.vibe && navigator.vibrate && navigator.vibrate(e);
      } catch {}
    },
  };
export const Fx = {
    cap() {
      return View.low ? 110 : 220;
    },
    part(e) {
      (GS.parts.length >= Fx.cap() && GS.parts.shift(),
        GS.parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, life: 0.5, max: 0.5, size: 2, color: "#fff", grav: 0, kind: "circ", drag: 2 }, e)));
    },
    burst(e, a, s, i = 8, o = 80, d = 2, m = 0.45) {
      for (let R = 0; R < i; R++) {
        const v = Math.random() * TAU,
          f = o * (0.4 + Math.random() * 0.8);
        Fx.part({
          x: e,
          y: a,
          vx: Math.cos(v) * f,
          vy: Math.sin(v) * f,
          life: m * (0.6 + Math.random() * 0.6),
          max: m,
          size: d * (0.6 + Math.random() * 0.8),
          color: s,
          kind: Math.random() < 0.5 ? "sq" : "circ",
        });
      }
    },
    steam(e, a, s = 3, i = 10) {
      for (let o = 0; o < s; o++)
        Fx.part({
          x: e + (Math.random() - 0.5) * i,
          y: a + (Math.random() - 0.5) * i,
          vx: (Math.random() - 0.5) * 20,
          vy: -20 - Math.random() * 30,
          life: 0.7,
          max: 0.7,
          size: 4 + Math.random() * 4,
          color: "rgba(255,255,255,0.55)",
          kind: "steam",
          drag: 1,
        });
    },
    ring(e, a, s, i = 30, o = 0.45) {
      Fx.part({ x: e, y: a, life: o, max: o, size: i, color: s, kind: "ring" });
    },
    text(e, a, s, i = "#fff", o = 10, d = 0.8, m = null) {
      (GS.floats.length > 40 && GS.floats.shift(),
        GS.floats.push({ x: e + (Math.random() - 0.5) * 8, y: a, text: String(s), color: i, size: o, life: d, max: d, icon: m }));
    },
    bolt(e, a, s, i) {
      GS.bolts.push({ x1: e, y1: a, x2: s, y2: i, life: 0.18 });
    },
    shake(e) {
      Save.data.settings.shake && (GS.cam.shake = Math.max(GS.cam.shake, e));
    },
  };
