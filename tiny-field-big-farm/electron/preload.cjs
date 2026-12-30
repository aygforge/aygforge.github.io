const { contextBridge, ipcRenderer } = require('electron');
const SLOTS = new Set(['main', 'backup', 'previous', 'damaged']);
// Two narrow functions, nothing else. Synchronous so the last save completes before the window closes.
contextBridge.exposeInMainWorld('farmBridge', {
  read: (slot) => (SLOTS.has(slot) ? ipcRenderer.sendSync('save:read', slot) : null),
  write: (slot, text) => (SLOTS.has(slot) && typeof text === 'string' ? ipcRenderer.sendSync('save:write', slot, text) : false),
});
