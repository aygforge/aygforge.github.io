// Ortak oyun açılışı (main.js ve main.artifact.js tarafından kullanılır).
import Phaser from 'phaser';
import { GAME_W, gameHeightFor } from './config/layout.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';
import { app } from './game/AppState.js';
import { DEBUG_TOOLS } from './debugFlag.js';
import { purchaseService } from './platform/PurchaseService.js';
import { buyProduct, syncPurchases } from './platform/StoreFlow.js';
import { adService } from './platform/AdService.js';

// Asset Preview exists only in debug builds (dead-code-eliminated from production).
async function debugScenes() {
  if (!DEBUG_TOOLS) return [];
  const { AssetPreviewScene } = await import('./scenes/AssetPreviewScene.js');
  return [AssetPreviewScene];
}
import { FONT_NAME } from './ui/widgets.js';

// Size settles once (fullscreen / system bars). Two equal reads 120 ms apart, at most ~900 ms.
async function stableSize(el) {
  let last = '';
  for (let i = 0; i < 8; i++) {
    const cur = `${el.clientWidth}x${el.clientHeight}`;
    if (cur === last) return;
    last = cur;
    await new Promise((r) => setTimeout(r, 120));
  }
}

// V1.2: if the screen's aspect changes later (rotation back, bars shown/hidden, split screen), resize the game to
// fill it again. The menu rebuilds at once; a running level keeps its layout and the new size applies on the
// next scene start (never restarts a run).
function watchResize(game, frame) {
  let timer = null;
  const apply = () => {
    const H = gameHeightFor(frame.clientWidth, frame.clientHeight);
    if (Math.abs(H - game.scale.height) < 4) return;
    const active = game.scene.getScenes(true)[0];
    if (active && active.scene.key === 'Game' && !active.ended) {
      game.__pendingHeight = H;
      return;
    }
    game.scale.setGameSize(GAME_W, H);
    if (active) active.scene.restart();
  };
  const onResize = () => {
    clearTimeout(timer);
    timer = setTimeout(apply, 200);
  };
  window.addEventListener('resize', onResize);
  game.events.on('pendingResize', () => {
    if (game.__pendingHeight) {
      game.scale.setGameSize(GAME_W, game.__pendingHeight);
      game.__pendingHeight = null;
    }
  });
}

export async function bootGame({ registerServiceWorker = false } = {}) {
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`20px ${FONT_NAME}`, 'Kepçe Ustası ğüşıöçİĞÜŞÖÇ'),
        document.fonts.load(`bold 20px ${FONT_NAME}`, 'Kepçe Ustası ğüşıöçİĞÜŞÖÇ'),
      ]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    /* fall back to monospace */
  }
  const frame = document.getElementById('frame');
  await stableSize(frame); // Android: wait until the system bars are gone and the WebView has its final size
  const H = gameHeightFor(frame.clientWidth, frame.clientHeight);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_W,
    height: H,
    backgroundColor: '#1e1a26',
    pixelArt: true,
    roundPixels: true,
    disableContextMenu: true,
    input: { activePointers: 2, touch: { capture: true } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    fps: { target: 60, forceSetTimeOut: false },
    audio: { disableWebAudio: false },
    scene: [BootScene, MenuScene, GameScene, ...(await debugScenes())],
  });
  document.getElementById('boot')?.remove();
  watchResize(game, frame);
  if (app.dev) window.__KEPCE__ = { game, app, ads: adService, billing: purchaseService, storeFlow: { buyProduct, syncPurchases } }; // test builds only: MOCK ad / billing bridges
  if (registerServiceWorker && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const reg = () => navigator.serviceWorker.register('./sw.js').catch(() => {});
    if (document.readyState === 'complete') reg();
    else window.addEventListener('load', reg);
  }
  return game;
}
