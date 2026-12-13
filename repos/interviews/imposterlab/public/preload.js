const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getJSON: (url) => ipcRenderer.invoke('net:getJSON', url),
});
