const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('diagramAPI', {
  save: (data, options) => ipcRenderer.invoke('dialog:save', data, options),
  backup: (data) => ipcRenderer.invoke('dialog:backup', data),
  open: () => ipcRenderer.invoke('dialog:open')
});
