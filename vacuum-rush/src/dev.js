// Test build entry. Exposes the running app to automated browser checks; never part of the release file.
import { App } from './app.js';
import * as P from './meta/profile.js';
import { Bot } from './game/bot.js';
import { buildLevel } from './content/levels.js';
import { TEXT } from './ui/i18n.js';
const app = new App(document.getElementById('app'), { now: () => Date.now() + (window.__shift || 0) });
window.__vr = { app, P, Bot, buildLevel, TEXT, ready: app.boot() };
