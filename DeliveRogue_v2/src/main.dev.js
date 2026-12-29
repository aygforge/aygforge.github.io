// Development entry only: exposes the app for automated tests and a clearly labelled TEST ad/store stub.
import { App } from './game/app.js';
import { devHost } from './platform/devStub.js';
import { Bot } from '../tools/bot.js';
import { Rng } from './core/rng.js';
import { setPseudo, missing, CATALOG } from './i18n/index.js';
const app = new App({ host: location.hash.includes('nohost') ? null : devHost }); window.__DR = { app, devHost, Bot, Rng, setPseudo, missing, CATALOG }; app.boot();
