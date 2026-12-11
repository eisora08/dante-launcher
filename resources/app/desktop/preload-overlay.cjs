// Ponte mínima para la ventana overlay: recibe eventos (logros / jugando ahora)
// y puede avisar al proceso principal que la tarjeta del preset ya terminó.
const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('danteOverlay', {
  onEvent: callback => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('overlay:event', listener);
    return () => ipcRenderer.removeListener('overlay:event', listener);
  },
  hide: () => ipcRenderer.send('overlay:hide'),
});
