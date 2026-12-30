// Desktop shell. Loads only the bundled offline page; no remote content, no Node in the page.
const { app, BrowserWindow, ipcMain, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const PAGE = path.join(__dirname, '..', 'dist', 'TinyFieldBigFarm_Standalone.html');
const SLOTS = { main: 'farm.json', backup: 'farm.backup.json', previous: 'farm.previous.json', damaged: 'farm.damaged.json' };
const MAX_BYTES = 1_000_000;
let win = null;

if (process.env.TFBF_USER_DATA) app.setPath('userData', process.env.TFBF_USER_DATA); // isolated profile for tests
// The game is offline. No host name resolves and no proxy is used, so Chromium's own services (such as spelling dictionaries) cannot connect either.
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND');
app.commandLine.appendSwitch('no-proxy-server');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

const fromGame = (e) => win && e.sender === win.webContents && e.senderFrame === win.webContents.mainFrame;
const slotFile = (slot) => (typeof slot === 'string' && Object.hasOwn(SLOTS, slot) ? path.join(app.getPath('userData'), 'saves', SLOTS[slot]) : null);

function readSlot(slot) {
  const file = slotFile(slot); if (!file) return null;
  try { return fs.statSync(file).size <= MAX_BYTES ? fs.readFileSync(file, 'utf8') : null; } catch { return null; } // no save yet
}
/** Atomic: write a temp file, flush it, keep the previous file as .bak, then rename over it. */
function writeSlot(slot, text) {
  const file = slotFile(slot); if (!file || typeof text !== 'string' || Buffer.byteLength(text) > MAX_BYTES) return false;
  const tmp = `${file}.tmp`;
  try {
    if (slot !== 'damaged') JSON.parse(text);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const fd = fs.openSync(tmp, 'w'); try { fs.writeFileSync(fd, text, 'utf8'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.bak`);
    fs.renameSync(tmp, file); return true;
  } catch (err) { console.error('Save refused:', err.message); try { fs.unlinkSync(tmp); } catch { /* nothing to clean */ } return false; }
}
// returnValue answers the page on its FIRST assignment, so it must be set exactly once.
ipcMain.on('save:read', (e, slot) => { e.returnValue = fromGame(e) ? readSlot(slot) : null; });
ipcMain.on('save:write', (e, slot, text) => { e.returnValue = fromGame(e) ? writeSlot(slot, text) : false; });

app.whenReady().then(() => {
  if (process.platform !== 'darwin') session.defaultSession.setSpellCheckerLanguages([]);
  session.defaultSession.setSpellCheckerEnabled(false);
  session.defaultSession.setPermissionRequestHandler((_wc, permission, done) => done(permission === 'fullscreen' || permission === 'clipboard-sanitized-write'));
  session.defaultSession.webRequest.onBeforeRequest((d, done) => done({ cancel: !/^(file|data|blob|devtools):/.test(d.url) }));
  win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 1024, minHeight: 600, useContentSize: true, show: false, autoHideMenuBar: true, backgroundColor: '#86ad5c', title: 'Tiny Field, Big Farm',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, spellcheck: false, devTools: !app.isPackaged },
  });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.on('will-attach-webview', (e) => e.preventDefault());
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { win = null; });
  win.loadFile(PAGE, process.env.TFBF_USER_DATA ? { hash: 'qa' } : undefined);
});
app.on('window-all-closed', () => app.quit());
