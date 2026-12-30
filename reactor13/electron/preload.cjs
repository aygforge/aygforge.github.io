// The whole desktop API. No paths, no channels and no Node objects reach the page.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('reactorDesktop', Object.freeze({
  load: () => ipcRenderer.invoke('reactor:load'),
  save: (text) => ipcRenderer.invoke('reactor:save', String(text)),
  quit: () => ipcRenderer.invoke('reactor:quit'),
}));
