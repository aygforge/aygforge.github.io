import { VIEW_W } from "./util.js";
import { Xr } from "./save.js";

export const View = { w: VIEW_W, h: 640, scale: 1, dpr: 1, low: !1 };
export const Bus = Xr();
export const GS = {
    run: null,
    world: null,
    player: null,
    enemies: [],
    proj: [],
    eproj: [],
    lobs: [],
    puddles: [],
    zones: [],
    jets: [],
    grates: [],
    carts: [],
    parts: [],
    floats: [],
    bolts: [],
    cam: { y: 0, shake: 0, ox: 0, oy: 0 },
    enemyField: null,
    navT: 0,
    t: 0,
  };
