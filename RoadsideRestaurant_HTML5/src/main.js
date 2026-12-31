import { App } from './ui/app.js';

const app = new App(document.getElementById('app'), { dev: typeof __DEV__ !== 'undefined' && __DEV__ });
if (typeof __DEV__ !== 'undefined' && __DEV__) globalThis.__rr = app;
app.start();
