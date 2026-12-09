const { contextBridge, ipcRenderer } = require('electron');

/**
 * Hardened Preload Script
 * 
 * Exposes only specific, validated IPC channels to the renderer process
 * via contextBridge. This prevents the renderer from sending arbitrary
 * IPC messages or accessing sensitive Electron APIs.
 */
contextBridge.exposeInMainWorld('electron', {
  getCapitals: () => ipcRenderer.invoke('db:getCapitals'),
  getFactbook: (isoCode) => ipcRenderer.invoke('db:getFactbook', isoCode),
  getOrbatsByCountry: (isoCode) => ipcRenderer.invoke('db:getOrbatsByCountry', isoCode),
  getOrbatTree: (orbatId) => ipcRenderer.invoke('db:getOrbatTree', orbatId),
  getAllCountriesWithOrbats: () => ipcRenderer.invoke('db:getAllCountriesWithOrbats')
});
