import { App } from './game/app.js';
new App({ host: globalThis.DeliveRogueNative || null }).boot();
