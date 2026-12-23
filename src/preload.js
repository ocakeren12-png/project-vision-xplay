const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('xplay', {
  platform: process.platform,
  getState: () => ipcRenderer.invoke('xplay:get-state'),
  saveState: (state) => ipcRenderer.invoke('xplay:save-state', state),
  detectPlatforms: () => ipcRenderer.invoke('xplay:detect-platforms'),
  connectAccount: (platform) => ipcRenderer.invoke('xplay:connect-account', platform),
  disconnectAccount: (platform) => ipcRenderer.invoke('xplay:disconnect-account', platform),
  launchGame: (game) => ipcRenderer.invoke('xplay:launch-game', game),
  checkOnline: (platform) => ipcRenderer.invoke('xplay:check-online', platform),
  openExternal: (url) => ipcRenderer.invoke('xplay:open-external', url)
});
