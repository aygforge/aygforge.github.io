import { icon } from "./icons.js";
import { Art } from "../render/facade.js";
import { gameLogo } from "../art/index.js";
import { View } from "../core/state.js";
import { CHAPTERS } from "../data/chapters.js";
import { EPISODES, EP_SLUG, Ja, themeOf } from "../data/world.js";
import { esc } from "../data/cosmetics.js";
import { Save } from "../core/save.js";
import { txt } from "../core/i18n.js";
import { Jt } from "../core/fx.js";
import { bar, button, stars } from "./widgets.js";
import { UI } from "./app.js";

export const MainMenuScene = {
    id: "MainMenu",
    hub: !0,
    navIndex: 0,
    canvas: "menu",
    enter(e) {
      (this.render(e), e.on(e.root, "click", (a) => this.onClick(a, e)));
    },
    render(e) {
      const a = Save.data,
        s = Math.min(CHAPTERS.length, a.unlocked),
        i = CHAPTERS[s - 1],
        o = themeOf(i.ep),
        d = Ja(i.ep) - 1,
        m = a.completed.slice(d, d + 12).filter(Boolean).length,
        R = a.stars.slice(d, d + 12).reduce((y, M) => y + M, 0),
        v = a.stats.runs > 0 || a.completed.some(Boolean),
        f = EPISODES.every((y) => a.episodes[EP_SLUG[y]]),
        S = Jt.length - 1 - EPISODES.indexOf(i.ep);
      e.root.innerHTML = `<div class="mm">
      <div class="mm-logo">${Art.img(gameLogo(View.h < 700))}<div class="mm-s">${txt("subtitle")}</div></div>
      <div class="mm-ep p-panel p-steel">
        <div class="mm-ep-h"><span class="mm-ep-ic">${icon(o.icon)}</span><div><div class="mm-ep-k">${txt("episodeN", o.ep)}</div><div class="mm-ep-n">${o.name}</div></div>${stars(Math.min(3, Math.floor(R / 12)), 3, "sm")}</div>
        <div class="mm-ep-rows"><div><div class="mm-ep-row"><span>${txt("chapters")}</span><b>${m}/12</b></div>${bar(m / 12, "gold")}</div>
        <div><div class="mm-ep-row"><span>${txt("stars")}</span><b>${R}/36</b></div>${bar(R / 36, "blue")}</div></div>
        ${f ? `<div class="mm-ep-more">${icon("crown")}<span>${txt("mm_campaignDone")}</span></div>` : S > 0 ? `<div class="mm-ep-more">${icon("lock")}<span>${txt("mm_moreEpisodes", S)}</span></div>` : ""}
      </div>
      <div class="mm-cta">
        ${button(`${icon("play")}<span class="mm-cta-l">${txt(v ? "continue" : "play")}</span>`, 'data-a="play"', "orange", "mm-play")}
        <div class="mm-next">${f ? txt("mm_allDone") : `${txt("chapter")} ${i.local} · ${esc(i.name)}`}</div>
      </div>
      <div class="mm-ver">v0.3 · AYG FORGE</div></div>`;
    },
    onClick(e, a) {
      const s = e.target.closest("[data-a]");
      s && s.dataset.a === "play" && UI.go("RunPrep", { chapter: Math.min(CHAPTERS.length, Save.data.unlocked) });
    },
    refresh(e) {
      this.render(e);
    },
    exit() {},
  };
