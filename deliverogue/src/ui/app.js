import { Art, EnemySprites } from "../render/facade.js";
import { Renderer } from "../render/renderer.js";
import { isWorker, serve, setWorkerSource } from "../render/forge.js";
import { loadFont } from "../art/index.js";
import { injectSkin } from "./skin.js";
import { fitIcons, icon } from "./icons.js";
import { CHAPTERS, Dr } from "../data/chapters.js";
import { CONFIG, Hr } from "../data/world.js";
import { PACKAGES, PACKAGE_ORDER, Ur, ir } from "../data/orders.js";
import { VIEW_W, clamp } from "../core/util.js";
import { ENEMIES } from "../data/enemies.js";
import { EVO_LIST, SKILLS, SKILL_LEVELS, SKILL_LIST } from "../data/skills.js";
import { Pa, Save } from "../core/save.js";
import { Bus, GS, View } from "../core/state.js";
import { Meta } from "../core/meta.js";
import { Modes } from "../core/modes.js";
import { Adapters, Ads, Store, kt } from "../core/platform.js";
import { Audio } from "../core/audio.js";
import { Input } from "../core/input.js";
import { txt } from "../core/i18n.js";
import { Nav } from "../core/nav.js";
import { MapBuilder } from "../core/world.js";
import { Progression } from "../core/progression.js";
import { SkillMgr } from "../core/skills.js";
import { Game } from "../core/game.js";
import { SceneManager } from "../core/scenes.js";
import { Shell } from "./shell.js";
import { Modal } from "./modal.js";
import { BootScene } from "./boot.js";
import { MainMenuScene } from "./main-menu.js";
import { MetaHubScene } from "./meta-hub.js";
import { GarageScene } from "./garage.js";
import { RunPrepScene } from "./run-prep.js";
import { FightScene } from "./fight.js";
import { RunSummaryScene } from "./run-summary.js";
import { SettingsScene } from "./settings.js";

const Ql = { menu: "MainMenu", prep: "RunPrep", garage: "Garage", meta: "MetaHub", settings: "Settings", game: "FightScene", summary: "RunSummary" };
export const UI = {
    state: { prepChapter: null },
    init() {
      const e = (s) => document.getElementById(s),
        a = e("ui");
      (Modal.init(e("modal"), e("toasts")),
        (Save.onError = () => UI.saveFailedToast()),
        Shell.init(e("topbar"), e("navbar"), (s) => {
          (Audio.init(), Audio.play("click"), UI.go(s));
        }),
        SceneManager.register(BootScene, MainMenuScene, GarageScene, MetaHubScene, RunPrepScene, FightScene, RunSummaryScene, SettingsScene),
        SceneManager.init(e("scenes"), e("xlock"), {
          reducedMotion: () => UI.reduced(),
          onSceneChange: (s) => {
            (Shell.show(s), (Main.scene = s.engine || s.id), (a.dataset.scene = s.id));
          },
        }),
        e("pauseBtn").addEventListener("click", (s) => {
          (s.stopPropagation(), Audio.init(), Audio.play("click"), UI.togglePause());
        }));
      try {
        (history.replaceState({ dr: 0 }, ""),
          history.pushState({ dr: 1 }, ""),
          window.addEventListener("popstate", () => {
            (UI.back(), history.pushState({ dr: 1 }, ""));
          }));
      } catch {}
      SceneManager.go("Boot", {
        onDone: () => {
          (UI.applyMotion(), UI.applyGraphics(), Audio.apply(), UI.go("MainMenu", {}, { kind: "boot" }));
        },
      });
    },
    go(e, a = {}, s = {}) {
      return SceneManager.go(Ql[e] || e, a, s);
    },
    back() {
      return Modal.back() ? !0 : SceneManager.back();
    },
    toast: (e, ic) => Modal.toast(e, ic),
    saveFailedToast() {
      const e = performance.now();
      (UI._sft == null || e - UI._sft > 2500) && ((UI._sft = e), Modal.toast(txt("s_saveFail"), "warn"));
    },
    refreshChrome() {
      Shell.visible && Shell.refresh();
    },
    reduced() {
      try {
        return !!Save.data.settings.reducedMotion;
      } catch {
        return !1;
      }
    },
    applyMotion() {
      document.getElementById("ui").classList.toggle("reduced", UI.reduced());
    },
    applyGraphics() {
      ((View.low = !!Save.data.settings.lowGfx || !!Main.autoLow), Main.resize && Main.resize());
    },
    togglePause() {
      SceneManager.current === "FightScene" && FightScene.togglePause();
    },
    showPause() {
      SceneManager.current === "FightScene" && FightScene.showPause();
    },
    closeModal() {
      Modal.close();
    },
    update(e) {
      (SceneManager.update(e), Shell.update(e, UI.reduced()));
    },
    get modalKind() {
      return Modal.kind;
    },
    get current() {
      return SceneManager.current;
    },
    get scenes() {
      return SceneManager;
    },
    get run() {
      return GS.run;
    },
    quitRun() {
      GS.run && !GS.run.ended && Game.quit();
    },
  };
const Main = (() => {
    let e,
      a,
      s,
      i = 0,
      o = 0,
      d = 0,
      m = 0;
    const R = { scene: "Boot", autoLow: !1 };
    function v() {
      const h = document.getElementById("wrap"),
        b = getComputedStyle(h),
        T = h.clientWidth - parseFloat(b.paddingLeft) - parseFloat(b.paddingRight),
        O = h.clientHeight - parseFloat(b.paddingTop) - parseFloat(b.paddingBottom),
        V = clamp((VIEW_W * O) / Math.max(1, T), 640, 800),
        Z = Math.min(T / VIEW_W, O / V);
      ((View.h = Math.round(V)),
        (View.scale = Z),

        (a.style.width = VIEW_W * Z + "px"),
        (a.style.height = View.h * Z + "px"),
        Renderer.resize(),
        (View.dpr = e.width / (VIEW_W * Z)),
        (s.style.transform = `scale(${Z})`),
        (s.style.height = View.h + "px"),
        s.classList.toggle("compact", View.h < 700));
    }
    function f(h, b) {
      const T = e.getBoundingClientRect();
      return { x: ((h - T.left) / T.width) * VIEW_W, y: ((b - T.top) / T.height) * View.h };
    }
    const S = 1 / 60,
      y = 4;
    let M = 0;
    function t(h) {
      let b = (h - i) / 1e3;
      ((i = h),
        b > 0 || (b = 0),
        (b = Math.min(b, 0.25)),
        !View.low && b > 0 && ((o += b), d++, (m += b), m > 3 && (o / d > 1 / 38 && ((View.low = !0), (R.autoLow = !0), v()), (o = 0), (d = 0), (m = 0))),
        (Input.enabled = R.scene === "game" && !!GS.run && GS.run.state === "play" && !GS.run.paused && !UI.modalKind));
      try {
        for (M = Math.min(M + b, S * y); M >= S; ) (R.scene === "game" && GS.run ? Game.update(S) : (GS.t += S), (M -= S));
        UI.update(b);
        const T = SceneManager.canvasModes;
        T.has("game") && GS.run && GS.world ? Renderer.frame(!0) : T.has("menu") && Renderer.frame(!1);
      } catch (T) {
        console.error(T);
      }
      requestAnimationFrame(t);
    }
    function l() {
      ((e = document.getElementById("cv")),
        (a = document.getElementById("frame")),
        (s = document.getElementById("ui")),
        Renderer.init(e),
        Input.attach(e, f),
        v(),
        UI.init(),
        window.addEventListener("resize", v),
        window.addEventListener("orientationchange", () => setTimeout(v, 200)),
        window.visualViewport && window.visualViewport.addEventListener("resize", v),
        document.addEventListener("visibilitychange", () => {
          document.hidden
            ? (Input.reset(),
              R.scene === "game" && GS.run && GS.run.state === "play" && !GS.run.paused && !UI.modalKind && (Game.pause(!0), UI.showPause()),
              Audio.suspend())
            : Audio.resume();
        }),
        (Input.onEscape = () => UI.back()),
        document.addEventListener("contextmenu", (h) => h.preventDefault()),
        document.addEventListener("gesturestart", (h) => h.preventDefault()),
        document.addEventListener(
          "touchmove",
          (h) => {
            h.target.closest(".scroll,.p-scroll") || h.preventDefault();
          },
          { passive: !1 },
        ),
        document.addEventListener("pointerdown", () => Audio.init(), { once: !0 }),
        (i = performance.now()),
        requestAnimationFrame(t),
        /[?&]debug=1\b/.test(location.search) &&
          (window.__DR = {
            STEP: S,
            Scenes: SceneManager,
            Bus: Bus,
            Data: { SKILLS: SKILL_LIST, EVOLUTIONS: EVO_LIST, SKILL_BY_ID: SKILLS, PACKAGES: PACKAGES, MYSTERY_POOL: PACKAGE_ORDER, FINAL_FORBIDDEN: ir, CONFIG: CONFIG },
            Art: Art,
            G: GS,
            Game: Game,
            Save: Save,
            UI: UI,
            Main: R,
            CHAPTERS: CHAPTERS,
            MapBuilder: MapBuilder,
            Nav: Nav,
            SkillMgr: SkillMgr,
            Progression: Progression,
            View: View,
            Input: Input,
            ENEMY_DB: ENEMIES,
            Goals: Hr,
            Modes: Modes,
            ModeData: Ur,
            Meta: Meta,
            MetaData: SKILL_LEVELS,
            Clock: Pa,
            Platform: Adapters,
            Ads: Ads,
            Store: Store,
            Sinks: kt,
            Econ: Dr,
            EnemySprites: EnemySprites,
          }));
    }
    return ((R.init = l), (R.resize = () => v()), R);
  })();
/* The same bundle also runs headless in a worker, where it only pre-draws sprite frames. */
if (isWorker) serve();
else {
  setWorkerSource(document.currentScript ? document.currentScript.textContent : null);
  loadFont();
  injectSkin();
  document.getElementById("pauseBtn").innerHTML = icon("pause");
  fitIcons(document.getElementById("wrap"));
  Main.init();
}
