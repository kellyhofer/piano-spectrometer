const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('psHost', {
  readSettings: () => ipcRenderer.invoke('ps:readSettings'),
  writeSettings: text => ipcRenderer.invoke('ps:writeSettings', text),
  listPresets: () => ipcRenderer.invoke('ps:listPresets'),
  readPreset: name => ipcRenderer.invoke('ps:readPreset', name),
  writePreset: (name, text) => ipcRenderer.invoke('ps:writePreset', name, text),
  deletePreset: name => ipcRenderer.invoke('ps:deletePreset', name),
  openFolder: () => ipcRenderer.invoke('ps:openFolder'),
  exportFile: (name, text) => ipcRenderer.invoke('ps:exportFile', name, text),
  importFile: () => ipcRenderer.invoke('ps:importFile')
});
