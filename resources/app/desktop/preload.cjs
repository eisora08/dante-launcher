// Ponte mínima para a página: caminho de arquivos soltos na janela (arrastar e
// soltar jogos) e controles da barra de título própria.
const {contextBridge,ipcRenderer,webUtils}=require('electron');
contextBridge.exposeInMainWorld('taigaDesktop',{pathForFile:file=>{try{return webUtils.getPathForFile(file)||'';}catch{return '';}}});
contextBridge.exposeInMainWorld('danteWindow',{
  minimize:()=>ipcRenderer.send('win:minimize'),
  toggleMaximize:()=>ipcRenderer.send('win:toggle-maximize'),
  close:()=>ipcRenderer.send('win:close'),
  state:()=>ipcRenderer.invoke('win:state'),
  onState:callback=>{const listener=(_event,value)=>callback(value);ipcRenderer.on('win:state',listener);return()=>ipcRenderer.removeListener('win:state',listener);},
  openDataDir:()=>ipcRenderer.send('app:open-data'),
  openReadme:()=>ipcRenderer.send('app:open-readme'),
  about:()=>ipcRenderer.invoke('app:about'),
  setMaterial:(material)=>ipcRenderer.send('win:set-material',material),
  material:()=>ipcRenderer.invoke('win:material'),
});
