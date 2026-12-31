// Desktop wrapper: one local page, no node access from the page, no navigation, no new windows, no network.
const { app, BrowserWindow, session } = require('electron'); const path = require('node:path');
const page = path.join(__dirname, '..', 'www', 'index.html');
if (!app.requestSingleInstanceLock()) app.quit();
app.commandLine.appendSwitch('disable-component-update');
app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest((d, done) => done({ cancel: !/^(file|data|blob|devtools):/.test(d.url) }));
  session.defaultSession.setPermissionRequestHandler((w, p, done) => done(p === 'fullscreen'));
  const win = new BrowserWindow({ width: 1280, height: 720, minWidth: 740, minHeight: 360, backgroundColor: '#0A0F18', autoHideMenuBar: true, show: false, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false } });
  win.removeMenu(); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') win.setFullScreen(!win.isFullScreen()); });
  win.once('ready-to-show', () => win.show()); win.loadFile(page);
});
app.on('window-all-closed', () => app.quit());
