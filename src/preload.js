const { contextBridge, ipcRenderer } = require('electron');

const api = {
  platform: process.platform,
  getState: () => ipcRenderer.invoke('office:get-state'),
  savePrefs: (prefs) => ipcRenderer.invoke('office:save-prefs', prefs),
  getRecents: () => ipcRenderer.invoke('office:get-recents'),
  removeRecent: (filePath) => ipcRenderer.invoke('office:remove-recent', filePath),
  getInitPayload: () => ipcRenderer.invoke('office:get-init-payload'),
  openLauncher: () => ipcRenderer.invoke('office:open-launcher'),
  launchApp: (payload) => ipcRenderer.invoke('office:launch-app', payload),
  openDialog: (opts) => ipcRenderer.invoke('office:open-dialog', opts),
  openPath: (filePath) => ipcRenderer.invoke('office:open-path', filePath),
  saveFile: (payload) => ipcRenderer.invoke('office:save-file', payload),
  exportPdf: (payload) => ipcRenderer.invoke('office:export-pdf', payload),
  print: () => ipcRenderer.invoke('office:print'),
  pickImage: () => ipcRenderer.invoke('office:pick-image'),
  setFullscreen: (flag) => ipcRenderer.invoke('office:set-fullscreen', flag),
  getFullscreen: () => ipcRenderer.invoke('office:get-fullscreen'),
  onFullscreenChanged: (cb) => {
    const handler = (_e, isFs) => cb(isFs);
    ipcRenderer.on('office:fullscreen-changed', handler);
    return () => ipcRenderer.removeListener('office:fullscreen-changed', handler);
  },
  onPrefsChanged: (cb) => {
    const handler = (_e, prefs) => cb(prefs);
    ipcRenderer.on('office:prefs-changed', handler);
    return () => ipcRenderer.removeListener('office:prefs-changed', handler);
  },
  onRecentsChanged: (cb) => {
    const handler = (_e, recents) => cb(recents);
    ipcRenderer.on('office:recents-changed', handler);
    return () => ipcRenderer.removeListener('office:recents-changed', handler);
  },
  onHandoff: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('office:handoff', handler);
    return () => ipcRenderer.removeListener('office:handoff', handler);
  },
  onMenuAction: (cb) => {
    const handler = (_e, action) => cb(action);
    ipcRenderer.on('office:menu-action', handler);
    return () => ipcRenderer.removeListener('office:menu-action', handler);
  }
};

contextBridge.exposeInMainWorld('office366API', api);
contextBridge.exposeInMainWorld('terdAPI', api);
