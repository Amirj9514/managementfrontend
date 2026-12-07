'use strict';
// Runs in an isolated context; exposes only two safe calls to the Angular UI.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  getApiUrl: () => ipcRenderer.invoke('config:get-api-url'),
  setApiUrl: (url) => ipcRenderer.invoke('config:set-api-url', url),
});
