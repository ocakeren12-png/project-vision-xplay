const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('xplay', {
  platform: process.platform,
  getState: () => ipcRenderer.invoke('xplay:get-state'),
  saveState: (state) => ipcRenderer.invoke('xplay:save-state', state),
  detectPlatforms: () => ipcRenderer.invoke('xplay:detect-platforms'),
  getLibrary: () => ipcRenderer.invoke('xplay:get-library'),
  openAccountPage: (platform) => ipcRenderer.invoke('xplay:open-account-page', platform),
  openStore: (platform) => ipcRenderer.invoke('xplay:open-store', platform),
  launchGame: (game) => ipcRenderer.invoke('xplay:launch-game', game)
});
