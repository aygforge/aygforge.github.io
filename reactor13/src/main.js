import './styles/fonts.css';
import './styles/main.css';
import { version } from '../package.json';
import { App } from './ui/app.js';

const app = new App(version);
app.boot();
// Read-only hook for the automated UI smoke test; it exposes no commands.
Object.defineProperty(window, '__reactor13', { value: Object.freeze({ snapshot: () => structuredClone(app.state), screen: () => app.ui.screen, revealed: () => app.ui.revealed, frames: () => [...app.stage.frames], animating: () => app.stage.busy() }) });
