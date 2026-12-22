import { Save } from "./save.js";

export const Audio = (() => {
    let e = null,
      a,
      s,
      i,
      o,
      d = null,
      m = 0,
      R = 0;
    const v = {},
      f = () => Save.data.settings;
    function S() {
      if (e) {
        e.state === "suspended" && e.resume().catch(() => {});
        return;
      }
      try {
        const Q = window.AudioContext || window.webkitAudioContext;
        if (!Q) return;
        ((e = new Q()), (a = e.createGain()), a.connect(e.destination), (s = e.createGain()), s.connect(a), (i = e.createGain()), i.connect(a));
        const ne = e.sampleRate * 0.6;
        o = e.createBuffer(1, ne, e.sampleRate);
        const le = o.getChannelData(0);
        for (let be = 0; be < ne; be++) le[be] = Math.random() * 2 - 1;
        (y(), Z());
      } catch {
        e = null;
      }
    }
    function y() {
      if (!e) return;
      const Q = f(),
        ne = e.currentTime;
      (a.gain.setTargetAtTime(Q.master ? 0.8 : 0, ne, 0.03),
        s.gain.setTargetAtTime(Q.sfx ? 0.9 : 0, ne, 0.03),
        i.gain.setTargetAtTime(Q.music ? 0.32 : 0, ne, 0.2));
    }
    function M(Q, ne, le, be, Ae, Pe = 0, Te = s) {
      const U = e.currentTime + Pe,
        H = e.createOscillator(),
        L = e.createGain();
      ((H.type = Q),
        H.frequency.setValueAtTime(ne, U),
        le !== ne && H.frequency.exponentialRampToValueAtTime(Math.max(20, le), U + be),
        L.gain.setValueAtTime(1e-4, U),
        L.gain.exponentialRampToValueAtTime(Ae, U + 0.008),
        L.gain.exponentialRampToValueAtTime(1e-4, U + be),
        H.connect(L),
        L.connect(Te),
        H.start(U),
        H.stop(U + be + 0.02));
    }
    function t(Q, ne, le, be, Ae = 0, Pe = 1, Te = s) {
      const U = e.currentTime + Ae,
        H = e.createBufferSource(),
        L = e.createBiquadFilter(),
        F = e.createGain();
      ((H.buffer = o),
        (L.type = le),
        (L.frequency.value = be),
        (L.Q.value = Pe),
        F.gain.setValueAtTime(1e-4, U),
        F.gain.exponentialRampToValueAtTime(ne, U + 0.01),
        F.gain.exponentialRampToValueAtTime(1e-4, U + Q),
        H.connect(L),
        L.connect(F),
        F.connect(Te),
        H.start(U),
        H.stop(U + Q + 0.02));
    }
    const l = {
      click: () => M("triangle", 660, 880, 0.07, 0.18),
      pickup: () => {
        (M("square", 523, 523, 0.08, 0.08), M("square", 784, 784, 0.12, 0.08, 0.08), M("triangle", 1046, 1046, 0.18, 0.12, 0.16));
      },
      fire: () => {
        M("square", 1500, 900, 0.05, 0.035);
      },
      hit: () => {
        (t(0.05, 0.12, "highpass", 2200), M("triangle", 420, 240, 0.06, 0.06));
      },
      crit: () => {
        (M("square", 1200, 600, 0.09, 0.07), t(0.07, 0.12, "highpass", 3e3));
      },
      hurt: () => {
        (M("sawtooth", 220, 90, 0.2, 0.16), t(0.12, 0.15, "lowpass", 900));
      },
      pkg: () => {
        (M("square", 300, 140, 0.16, 0.12), t(0.1, 0.12, "bandpass", 600, 0, 3));
      },
      kill: () => {
        (M("triangle", 520, 1040, 0.1, 0.12), t(0.12, 0.08, "highpass", 1500));
      },
      steam: () => {
        t(0.7, 0.07, "bandpass", 2400, 0, 0.7);
      },
      warn: () => {
        M("square", 880, 880, 0.05, 0.04);
      },
      checkpoint: () => {
        [523, 659, 784, 1046].forEach((Q, ne) => M("triangle", Q, Q, 0.2, 0.12, ne * 0.08));
      },
      skill: () => {
        (M("triangle", 784, 1568, 0.18, 0.12), M("sine", 1046, 1046, 0.25, 0.08, 0.06));
      },
      coin: () => {
        (M("square", 988, 988, 0.06, 0.06), M("square", 1318, 1318, 0.12, 0.06, 0.06));
      },
      win: () => {
        ([523, 659, 784, 1046, 1318].forEach((Q, ne) => M("triangle", Q, Q, 0.32, 0.13, ne * 0.1)), M("sine", 262, 262, 0.8, 0.1, 0.1));
      },
      fail: () => {
        [392, 330, 262, 196].forEach((Q, ne) => M("sawtooth", Q, Q * 0.97, 0.28, 0.08, ne * 0.16));
      },
      charge: () => {
        M("sawtooth", 110, 440, 0.7, 0.08);
      },
      slam: () => {
        (t(0.25, 0.2, "lowpass", 400), M("sine", 120, 50, 0.3, 0.2));
      },
      shield: () => {
        M("sine", 1200, 600, 0.2, 0.1);
      },
      heal: () => {
        [660, 880, 1100].forEach((Q, ne) => M("sine", Q, Q, 0.18, 0.1, ne * 0.06));
      },
      leap: () => {
        M("triangle", 300, 900, 0.25, 0.08);
      },
      zap: () => {
        (t(0.08, 0.1, "highpass", 4e3), M("square", 2e3, 300, 0.08, 0.04));
      },
      splash: () => {
        t(0.18, 0.1, "lowpass", 1200);
      },
      bump: () => {
        M("sine", 160, 70, 0.12, 0.14);
      },
      buy: () => {
        (M("triangle", 660, 660, 0.06, 0.1), M("triangle", 990, 990, 0.14, 0.1, 0.07));
      },
      error: () => {
        M("square", 200, 160, 0.14, 0.07);
      },
    };
    function h(Q, ne = 0.04) {
      if (!e || !f().master || !f().sfx) return;
      const le = e.currentTime;
      if (!(v[Q] && le - v[Q] < ne)) {
        v[Q] = le;
        try {
          l[Q] && l[Q]();
        } catch {}
      }
    }
    const b = [
        [60, 64, 67, 71],
        [57, 60, 64, 67],
        [62, 65, 69, 72],
        [55, 59, 62, 65],
      ],
      T = [76, -1, 74, 72, -1, 71, 72, -1, 69, -1, 72, 74, -1, 76, -1, -1, 77, -1, 76, 74, -1, 72, 74, -1, 71, -1, 67, 69, -1, 71, -1, -1],
      O = (Q) => 440 * Math.pow(2, (Q - 69) / 12);
    function V() {
      if (!e) return;
      const Q = 60 / 84 / 2;
      for (; m < e.currentTime + 0.35; ) {
        const ne = m - e.currentTime,
          le = Math.floor(R / 8) % 4,
          be = b[le];
        if (f().music && f().master) {
          (R % 8 === 0 && be.forEach((Pe, Te) => M("sine", O(Pe), O(Pe), 1.6, 0.05, ne + Te * 0.012, i)),
            (R % 8 === 0 || R % 8 === 5) && M("triangle", O(be[0] - 24), O(be[0] - 24), 0.45, 0.13, ne, i),
            R % 2 === 1 && t(0.04, 0.025, "highpass", 7e3, ne, 1, i),
            R % 8 === 4 && t(0.12, 0.05, "bandpass", 1800, ne, 1.2, i),
            R % 8 === 0 && M("sine", 90, 45, 0.18, 0.12, ne, i));
          const Ae = T[R % 32];
          Ae > 0 && Math.floor(R / 32) % 2 === 1 && M("triangle", O(Ae), O(Ae), 0.35, 0.045, ne, i);
        }
        ((m += Q), R++);
      }
    }
    function Z() {
      d || ((m = e.currentTime + 0.1), (d = setInterval(V, 120)));
    }
    function ee() {
      e && e.state === "running" && e.suspend().catch(() => {});
    }
    function ce() {
      e && e.state === "suspended" && e.resume().catch(() => {});
    }
    return {
      init: S,
      apply: y,
      play: h,
      suspend: ee,
      resume: ce,
      get ready() {
        return !!e;
      },
    };
  })();
