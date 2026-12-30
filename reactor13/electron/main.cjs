// Electron shell. The renderer is sandboxed, has no Node access, and can only load, save and quit through preload.cjs.
const { app, BrowserWindow, ipcMain, session, Menu } = require('electron');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { createSaveFiles } = require('./saveFiles.cjs');

const GAME = path.join(__dirname, 'game.html');
const GAME_URL = pathToFileURL(GAME).href;
const isGame = (url) => { try { const u = new URL(url); u.hash = ''; u.search = ''; return u.href === GAME_URL; } catch { return false; } };

if (process.env.REACTOR13_USER_DATA && !app.isPackaged) app.setPath('userData', process.env.REACTOR13_USER_DATA); // automated smoke test only
// No update checks, dictionaries or telemetry-like background traffic from the Chromium side.
for (const f of ['disable-background-networking', 'disable-component-update', 'disable-domain-reliability', 'no-pings']) app.commandLine.appendSwitch(f);
if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 1024, minHeight: 640, useContentSize: true, show: false, backgroundColor: '#0B1218', title: 'REACTOR 13', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, webviewTag: false, devTools: !app.isPackaged, spellcheck: false },
  });
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { win = null; });
  win.loadFile(GAME);
}
app.on('web-contents-created', (_, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (e, url) => { if (!isGame(url)) e.preventDefault(); });
  contents.on('will-redirect', (e) => e.preventDefault());
  contents.on('will-attach-webview', (e) => e.preventDefault());
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const ses = session.defaultSession;
  ses.setSpellCheckerEnabled(false); ses.setSpellCheckerLanguages([]);
  ses.setPermissionRequestHandler((_, permission, done) => done(permission === 'fullscreen'));
  ses.setPermissionCheckHandler((_, permission) => permission === 'fullscreen');
  // The game is offline by design: nothing but its own file and in-memory data may load.
  ses.webRequest.onBeforeRequest((d, done) => done({ cancel: !(isGame(d.url) || /^(data|blob|devtools):/.test(d.url)) }));

  const files = createSaveFiles(app.getPath('userData'));
  const guard = (e) => { if (!win || e.sender !== win.webContents || !isGame(e.senderFrame?.url ?? '')) throw new Error('Rejected sender'); };
  ipcMain.handle('reactor:load', (e) => { guard(e); return files.load(); });
  ipcMain.handle('reactor:save', (e, text) => { guard(e); return files.save(text); });
  ipcMain.handle('reactor:quit', async (e) => { guard(e); await files.idle(); app.quit(); });
  createWindow();
});
