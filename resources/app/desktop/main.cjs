const {app,BrowserWindow,Menu,ipcMain,dialog,session,shell,nativeTheme,nativeImage,Tray,Notification,safeStorage,systemPreferences,desktopCapturer}=require('electron');
// Logins e chaves do config.json protegidos pelo Windows (DPAPI): só este usuário, neste PC, consegue ler.
const secretBox={available:()=>{try{return safeStorage.isEncryptionAvailable();}catch{return false;}},encrypt:s=>safeStorage.encryptString(s).toString('base64'),decrypt:b=>safeStorage.decryptString(Buffer.from(b,'base64'))};
const path=require('node:path');
const fs=require('node:fs');
const {conversionScript}=require('./image-conversion.cjs');
const {artNormalize:normalizeArtImage}=require('./art-normalize.cjs');
const dataDirPath=()=>{const base=process.env.LOCALAPPDATA||path.join(require('node:os').homedir(),'AppData','Local');return process.env.TAIGA_DATA||['Dante Launcher','Taiga Launcher'].map(n=>path.join(base,n)).find(p=>fs.existsSync(p))||path.join(base,'Dante Launcher');};
const desktopLocale=require('../locales/runtime.cjs').create((()=>{try{return JSON.parse(fs.readFileSync(path.join(dataDirPath(),'config.json'),'utf8').replace(/^\uFEFF/,'')).language||'en';}catch{return 'en';}})()),T=(key,params)=>desktopLocale.t(key,params);
const BASE=process.env.DANTE_DEV_URL||'http://127.0.0.1:48767';
// Dev only: lets the UI be inspected over CDP while working on the new frontend.
if(process.env.DANTE_DEV_URL)app.commandLine.appendSwitch('remote-debugging-port','9222');try{app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');}catch{}
let mainWindow,service,tray,quitting=false,overlayWindow=null,overlayQueued=[];
let backgroundOff=false,headlessSpawned=false;
// Integração com a Steam sem interface: um processo headless mantém o servidor e o injetor vivos
// mesmo quando a janela do launcher não está aberta (inclusive no autostart do Windows com --hidden).
const headlessPidFile=()=>path.join(dataDirPath(),'taiga-headless.pid');
function stopHeadless(){try{const f=headlessPidFile(),pid=Number(fs.readFileSync(f,'utf8'));if(pid&&pid!==process.pid){try{process.kill(pid,0);process.kill(pid);}catch{}}fs.unlinkSync(f);}catch{}}
function startHeadless(){if(backgroundOff||headlessSpawned)return;headlessSpawned=true;try{const child=require('node:child_process').spawn(process.execPath,[path.join(__dirname,'..','server.mjs'),'--headless'],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},detached:true,stdio:'ignore'});child.on('error',()=>{});child.unref();}catch{}}
// Abrir junto com o Windows: modo bandeja (completo) ou só integração em segundo plano. Regravado a cada abertura.
function applyStartup(on,mode){if(process.platform!=='win32'||process.defaultApp)return;try{app.setLoginItemSettings({openAtLogin:!!on,path:process.execPath,args:[mode==='integration'?'--hidden':'--tray'],name:'Dante.Launcher.App'});app.setLoginItemSettings({openAtLogin:false,path:process.execPath,args:[],name:'Dante.Launcher'});}catch{}}
const demoArg=args=>{const i=args.indexOf('--taiga-demo');return i>=0&&/^(?:demo|external)-[a-z0-9-]+$/.test(args[i+1]||'')?args[i+1]:null;};
let pendingDemo=demoArg(process.argv);
function showDemo(){if(!pendingDemo||!mainWindow||mainWindow.webContents.isLoading()||!mainWindow.webContents.getURL().startsWith(BASE))return;const id=pendingDemo;pendingDemo=null;mainWindow.webContents.executeJavaScript('window.taigaUI?.openDemo('+JSON.stringify(id)+')').catch(()=>{});}

app.setName('Dante Launcher');
const launchIndex=process.argv.indexOf('--taiga-launch');
if(launchIndex>=0){
 app.disableHardwareAcceleration();const temporary=fs.mkdtempSync(path.join(app.getPath('temp'),'taigasteam-launch-'));app.setPath('userData',temporary);
 app.whenReady().then(async()=>{const {standaloneLaunch}=await import('../lib/launch-engine.mjs');await standaloneLaunch(process.argv[launchIndex+1]);}).catch(error=>dialog.showErrorBox('Dante Launcher',error.message)).finally(()=>app.quit());
 app.on('will-quit',()=>{try{fs.rmSync(temporary,{recursive:true,force:true});}catch{}});
}else if(!app.requestSingleInstanceLock()){app.quit();}else{
 app.on('second-instance',(_event,args)=>{pendingDemo=demoArg(args)||pendingDemo;if(mainWindow){if(mainWindow.isMinimized())mainWindow.restore();mainWindow.show();mainWindow.focus();showDemo();}});
 app.whenReady().then(async()=>{
  // Iniciado pelo Windows (--hidden): sem janela nem bandeja; só a integração em segundo plano.
  if(process.argv.includes('--hidden')){quitting=true;app.quit();return;}
  stopHeadless();await new Promise(r=>setTimeout(r,400));
  // Ícone novo do programa: o Windows guarda o antigo em cache; depois de uma atualização, pede para ele recarregar.
  try{const fsx=require('fs'),px=require('path'),mark=px.join(app.getPath('userData'),'icon-version.txt'),ver=app.getVersion()+':'+fsx.statSync(px.join(__dirname,'icon.ico')).size;if(process.platform==='win32'&&(()=>{try{return fsx.readFileSync(mark,'utf8')!==ver;}catch{return true;}})()){require('child_process').spawn('ie4uinit.exe',['-show'],{detached:true,stdio:'ignore',windowsHide:true}).on('error',()=>{}).unref();fsx.writeFileSync(mark,ver);}}catch{}
  nativeTheme.themeSource='system';
  if(process.platform==='win32')app.setAppUserModelId(/electron\.exe$/i.test(process.execPath)?'Dante.Launcher.Dev':'Dante.Launcher.App');
  session.defaultSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  session.defaultSession.setPermissionCheckHandler(()=>false);
  const {createApp}=await import('../server.mjs');
  const picker=async kind=>{
   if(!['game','folder','steam','steam-folder','steam-file','scripts','emulator','launcher','core','art'].includes(kind))throw Error(desktopLocale.text('Seleção inválida.'));
   let folder=['folder','steam','steam-folder','scripts'].includes(kind);
   if(kind==='steam'){const result=await dialog.showMessageBox(mainWindow,{type:'question',message:T("ui.0440bdcb45cf"),buttons:[T("ui.0b198d775df7"),T("ui.8eb27b4800cb"),T("ui.c111e0ab9ddb")],defaultId:0,cancelId:2});if(result.response===2)return [];folder=result.response===0;}
   const options={title:folder?T("ui.7b13e3c76969"):/^steam/.test(kind)?T("ui.3a2e0774511a"):kind==='art'?T("ui.8ca64363dbe0"):kind==='emulator'?T("ui.45f6dc5af547"):T("ui.69c95504c015"),properties:folder?['openDirectory']:kind==='game'?['openFile','multiSelections']:['openFile']};
   if(!folder)options.filters=/^steam/.test(kind)?[{name:'Steam',extensions:['exe','lnk']}]:kind==='art'?[{name:T("ui.da624d01d788"),extensions:['png','jpg','jpeg','ico']}]:kind==='game'?[{name:T("set.games"),extensions:['exe','iso','cso','pbp','chd','cue','bin','m3u','gcm','rvz','wbfs','ciso','nes','sfc','smc','gb','gbc','gba','nds','3ds','z64','n64','v64','gen','md','sms','gg','wud','wux','wua','rpx','xex','cci','xci','nsp','nsz','xcz','xiso','cia','cxi','3dsx','gdi','cdi','zip','7z','pce','a26','a78','lnx','ws','wsc','ngp','ngc','smd','32x','sg','dsk','vpk','rom']}]:kind==='core'?[{name:T("ui.1e11c5a38372"),extensions:['dll']}]:kind==='emulator'?[{name:T("ui.24915949cc88"),extensions:['exe','lnk']}]:[{name:T("ui.24915949cc88"),extensions:['exe']}];
   // Jogos no Windows: seletor que não abre o destino dos atalhos. Atalho do Xbox aponta para shell:AppsFolder e o
   // seletor padrão falha nele ("Falha catastrófica"); o Dante Launcher resolve o atalho depois.
   if(kind==='game'&&process.platform==='win32')try{const {execFile}=require('child_process');const out=await new Promise((ok,no)=>execFile('powershell.exe',['-NoProfile','-STA','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'..','windows','pick.ps1'),'game'],{windowsHide:true,maxBuffer:4*1024*1024},(e,so)=>e?no(e):ok(String(so||''))));const list=JSON.parse(out.trim()||'[]');return Array.isArray(list)?list.filter(x=>typeof x==='string'):[];}catch{}
   const result=await dialog.showOpenDialog(mainWindow,options);return result.canceled?[]:result.filePaths;
  };
  // Login da Epic (como o SuccessStory/Heroic): página oficial numa janela separada; o código de autorização é lido
  // na página de retorno da própria Epic e a janela fecha sozinha.
  const epicLogin=async()=>{const {EPIC_LOGIN_URL,EPIC_REDIRECT,authorizationCode}=await import('../lib/epic-auth.mjs');return new Promise(resolve=>{
   const win=new BrowserWindow({width:520,height:760,parent:mainWindow||undefined,modal:false,autoHideMenuBar:true,title:'Epic Games',webPreferences:{partition:'persist:epic-login',contextIsolation:true,nodeIntegration:false,sandbox:true}});
   win.webContents.setUserAgent(win.webContents.getUserAgent().replace(/\s*(Electron|Dante Launcher|Taiga Launcher|taigasteam)\/\S+/gi,''));
   let done=false;const finish=code=>{if(done)return;done=true;resolve(code);if(!win.isDestroyed())win.close();};
   const check=async()=>{try{const url=win.webContents.getURL();if(!EPIC_REDIRECT.test(url))return;const text=await win.webContents.executeJavaScript('document.body?document.body.innerText:""');const code=authorizationCode(text);if(code)finish(code);}catch{}};
   win.webContents.on('did-finish-load',check);win.webContents.on('did-navigate',check);
   win.webContents.setWindowOpenHandler(({url})=>{if(/^https:\/\/([a-z0-9-]+\.)*epicgames\.com\//i.test(url))win.loadURL(url);return {action:'deny'};});
   // Já logado de uma vez anterior: a Epic pula direto para o retorno.
   win.on('closed',()=>finish(null));win.loadURL(EPIC_LOGIN_URL);
  });};
  // Login da Microsoft/Xbox (como o Playnite): página oficial; o token volta no endereço de retorno.
  // Página pública carregada numa janela invisível (sites que recusam pedidos fora de um navegador, ex.: Exophase).
  const pageFetch=(url,expect='trophies')=>new Promise((resolve,reject)=>{if(!/^https:\/\/(www|api)\.exophase\.com\//.test(String(url)))return reject(Error(desktopLocale.text('Endereço não permitido.')));const w=new BrowserWindow({show:false,width:1200,height:900,webPreferences:{offscreen:true,javascript:true,images:false,backgroundThrottling:false,partition:'persist:taiga-pages'}});try{w.webContents.setUserAgent(w.webContents.getUserAgent().replace(/\s*(Electron|taiga[\w-]*|TaigaLauncher)\/\S+/gi,''));}catch{}let done=false;const finish=(v,e)=>{if(done)return;done=true;clearTimeout(t);try{w.destroy();}catch{}e?reject(e):resolve(v);};const t=setTimeout(()=>finish(null,Error(desktopLocale.text('Tempo esgotado.'))),60000);
   let grabbing=false;const grab=async()=>{if(grabbing)return;grabbing=true;for(let i=0;i<50&&!done;i++){try{if(expect==='json'){const text=await w.webContents.executeJavaScript('document.body?document.body.innerText:""');if(/^\s*\{/.test(text))return finish(text);}else{const html=await w.webContents.executeJavaScript('document.documentElement.outerHTML');if(/<li\b[^>]*\bdata-average=|<ul\b[^>]*class="[^"]*\b(trophy|achievement)\b/i.test(html))return finish(html);}}catch{}await new Promise(r=>setTimeout(r,1000));}finish('');};
   w.webContents.on('did-finish-load',grab);w.webContents.setWindowOpenHandler(()=>({action:'deny'}));w.loadURL(url).catch(e=>finish(null,e));});
  // Conta PlayStation: login na página oficial da Sony; o cookie "npsso" da sessão é o que o programa precisa.
  const psnLogin=()=>new Promise(resolve=>{const part=session.fromPartition('persist:psn-login');const win=new BrowserWindow({width:520,height:760,parent:mainWindow||undefined,autoHideMenuBar:true,title:'PlayStation',webPreferences:{partition:'persist:psn-login',contextIsolation:true,nodeIntegration:false,sandbox:true}});
   let done=false;const finish=v=>{if(done)return;done=true;clearInterval(timer);resolve(v);if(!win.isDestroyed())win.close();};
   const timer=setInterval(async()=>{try{const list=await part.cookies.get({name:'npsso'});const c=list.find(x=>/sony\.com$/i.test(String(x.domain||'').replace(/^\./,''))&&/^[A-Za-z0-9]{40,128}$/.test(x.value));if(c)finish(c.value);}catch{}},1000);
   win.on('closed',()=>finish(null));win.webContents.setWindowOpenHandler(({url})=>{win.loadURL(url);return {action:'deny'};});win.loadURL('https://my.account.sony.com/');});
  const xboxLogin=async()=>{const {XBOX_LOGIN_URL,XBOX_REDIRECT_RE,tokenFromRedirect}=await import('../lib/xbox-auth.mjs');return new Promise(resolve=>{
   const win=new BrowserWindow({width:520,height:720,parent:mainWindow||undefined,modal:false,autoHideMenuBar:true,title:'Microsoft',webPreferences:{partition:'persist:xbox-login',contextIsolation:true,nodeIntegration:false,sandbox:true}});
   let done=false;const finish=v=>{if(done)return;done=true;resolve(v);if(!win.isDestroyed())win.close();};
   const check=url=>{if(XBOX_REDIRECT_RE.test(url||'')){const t=tokenFromRedirect(url);finish(t);}};
   win.webContents.on('will-redirect',(_e,url)=>check(url));win.webContents.on('did-navigate',(_e,url)=>check(url));win.webContents.on('did-redirect-navigation',(_e,url)=>check(url));
   win.webContents.setWindowOpenHandler(({url})=>{if(/^https:\/\/([a-z0-9-]+\.)*(live|microsoft|microsoftonline|xbox)\.com\//i.test(url))win.loadURL(url);return {action:'deny'};});
   win.on('closed',()=>finish(null));win.loadURL(XBOX_LOGIN_URL);
  });};
  // Miniaturas para a página da Comunidade (cartões e conquistas): JPEG reduzido, nunca maior que o original.
  const imageThumb=async(bytes,{width=460}={})=>{const img=nativeImage.createFromBuffer(bytes);if(img.isEmpty())return null;const size=img.getSize();const out=size.width>width?img.resize({width,quality:'best'}):img;return width<=128?out.toPNG():out.toJPEG(85);};
  // Fundo sem SteamGridDB: a capa reduzida a poucos pixels e ampliada de novo vira um degradê desfocado com as cores
  // do jogo (1920x620, no formato do fundo da Steam).
  // PNG grande e sem transparência (capa, fundo, banner) vira JPEG 90; largura máxima de 2560 px. Logos e ícones
  // (com transparência) continuam PNG. Só troca se ficar pelo menos 10% menor.
  const imageCompress=async bytes=>{if(!bytes||bytes.length<400*1024||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return bytes;const img=nativeImage.createFromBuffer(bytes);if(img.isEmpty())return bytes;const bmp=img.toBitmap();for(let i=3;i<bmp.length;i+=4)if(bmp[i]<250)return bytes;const {width}=img.getSize();const out=(width>2560?img.resize({width:2560,quality:'best'}):img).toJPEG(90);return out.length&&out.length<bytes.length*0.9?out:bytes;};
  const heroFromCover=async bytes=>{const img=nativeImage.createFromBuffer(bytes);if(img.isEmpty())return null;const s=img.getSize();const tiny=img.resize({width:10,height:Math.max(4,Math.round(10*s.height/s.width)),quality:'good'});const big=tiny.resize({width:1920,height:Math.round(1920*s.height/s.width),quality:'best'});const h=big.getSize().height;const crop=big.crop({x:0,y:Math.max(0,Math.round((h-620)/2)),width:1920,height:Math.min(620,h)});return crop.toJPEG(88);};
  const artNormalize=(bytes,kind)=>normalizeArtImage(nativeImage,bytes,kind);
  const positionOverlay=(pos,w,h)=>{try{if(!overlayWindow||overlayWindow.isDestroyed())return;const wa=require('electron').screen.getPrimaryDisplay().workArea;const W=Math.max(160,Number(w)||480),H=Math.max(90,Number(h)||300);const right=wa.x+wa.width-W-16,left=wa.x+16,center=wa.x+Math.round((wa.width-W)/2),top=wa.y+10,bottom=wa.y+wa.height-H-10;const p=['top-right','top-left','bottom-left','top-center','bottom-center'].includes(pos)?pos:'bottom-right';const x=p.includes('left')?left:p.includes('center')?center:right;const y=p.startsWith('top')?top:bottom;overlayWindow.setPosition(x,y);}catch{}};
  const presetSizeCache=new Map();
  const presetSize=p=>{const sc=Math.max(.6,Math.min(1.6,Number(p?.scale)||1));const slug=typeof p?.preset==='string'&&p.preset.startsWith('ref:')?p.preset.slice(4):null;if(!slug)return{w:Math.round(480*sc),h:Math.round(300*sc)};if(!presetSizeCache.has(slug)){let dims=null;try{const txt=require('fs').readFileSync(path.join(__dirname,'..','web','presets',slug,'index.html'),'utf8');const m=txt.match(/<meta[^>]*width="(\d+)"[^>]*height="(\d+)"/i)||txt.match(/<meta[^>]*height="(\d+)"[^>]*width="(\d+)"/i);if(m)dims={w:Number(m[1]),h:Number(m[2])};}catch{}presetSizeCache.set(slug,dims||{w:480,h:300});}const d=presetSizeCache.get(slug);return{w:Math.round(d.w*sc),h:Math.round(d.h*sc)};};
  const capturePrimary=async()=>{try{const disp=require('electron').screen.getPrimaryDisplay();const sources=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:640,height:360}});const src=sources.find(s=>String(s.display_id)===String(disp.id))||sources[0];if(!src||src.thumbnail.isEmpty())return '';return src.thumbnail.toDataURL();}catch{return '';}};
  let overlayPage='';
  let overlayBusyRef=false;
  let overlayRefTimer=null;
  const overlayDeferred=[];
  const clearOverlayRefTimer=()=>{if(overlayRefTimer){clearTimeout(overlayRefTimer);overlayRefTimer=null;}};
  const flushOverlayDeferred=()=>{try{if(overlayBusyRef||overlayQueued.length||!overlayDeferred.length)return;const p=overlayDeferred.shift();if(p)deliverOverlay(p);}catch{}};
  const finishOverlayRef=()=>{if(!overlayBusyRef)return;overlayBusyRef=false;clearOverlayRefTimer();try{pumpRefQueue();}catch{}if(!overlayBusyRef)flushOverlayDeferred();};
  try{ipcMain.on('overlay:hide',()=>{if(overlayQueued.length){finishOverlayRef();return;}try{overlayWindow?.hide();}catch{}stopOverlayTopWatch();overlayBusyRef=false;clearOverlayRefTimer();flushOverlayDeferred();});}catch{}
  function pumpRefQueue(){try{if(overlayBusyRef||!overlayWindow||overlayWindow.isDestroyed())return;const p=overlayQueued.shift();if(!p)return;overlayBusyRef=true;clearOverlayRefTimer();const slug=typeof p.preset==='string'&&p.preset.startsWith('ref:')?p.preset.slice(4):null;const target=slug?BASE+'/presets/'+slug+'/index.html':BASE+'/overlay.html';const{w,h}=presetSize(p);try{overlayWindow.setContentSize(w,h);}catch{}positionOverlay(p.position,w,h);const done=()=>{if(!overlayBusyRef)return;try{overlayWindow.showInactive();raiseOverlay();}catch{}try{overlayWindow.webContents.send('overlay:event',p);}catch{}clearOverlayRefTimer();overlayRefTimer=setTimeout(()=>{overlayRefTimer=null;if(overlayBusyRef){overlayBusyRef=false;try{pumpRefQueue();}catch{}if(!overlayBusyRef)flushOverlayDeferred();}},Math.max(16000,Number(p.duration||0)+4000));};if(overlayPage===target&&!overlayWindow.webContents.isLoading()){done();}else{overlayPage=target;overlayWindow.webContents.once('did-finish-load',done);overlayWindow.loadURL(target).catch(()=>{overlayBusyRef=false;clearOverlayRefTimer();try{pumpRefQueue();}catch{}});}}catch{overlayBusyRef=false;clearOverlayRefTimer();}}
  let overlayTopTimer=null;
function startOverlayTopWatch(){try{if(overlayTopTimer)return;overlayTopTimer=setInterval(()=>{try{if(overlayWindow&&!overlayWindow.isDestroyed()&&overlayWindow.isVisible()){overlayWindow.setAlwaysOnTop(true,'screen-saver');overlayWindow.moveTop();}}catch{}},4000);overlayTopTimer.unref?.();}catch{}}
function stopOverlayTopWatch(){try{if(overlayTopTimer)clearInterval(overlayTopTimer);}catch{}overlayTopTimer=null;}
function raiseOverlay(){try{overlayWindow.setAlwaysOnTop(true,'screen-saver');overlayWindow.moveTop();startOverlayTopWatch();}catch{}}
const deliverOverlay=p=>{try{if(!overlayWindow||overlayWindow.isDestroyed())return;if(typeof p.preset==='string'&&p.preset.startsWith('ref:')){overlayQueued.push(p);pumpRefQueue();return;}if(overlayBusyRef){overlayDeferred.push(p);return;}const{w,h}=presetSize(p);try{overlayWindow.setContentSize(w,h);}catch{}positionOverlay(p.position,w,h);const sendNow=()=>{try{overlayWindow.webContents.send('overlay:event',p);}catch{}try{overlayWindow.showInactive();raiseOverlay();}catch{}};if(overlayPage!==BASE+'/overlay.html'){overlayPage=BASE+'/overlay.html';overlayWindow.webContents.once('did-finish-load',sendNow);overlayWindow.loadURL(BASE+'/overlay.html').catch(()=>{});}else if(overlayWindow.webContents.isLoading()){overlayWindow.webContents.once('did-finish-load',sendNow);}else sendNow();}catch{}};
  const showOverlay=async payload=>{try{if(!payload)return false;if(payload.type==='achievement'&&payload.preset==='cinematic'){try{const shot=await capturePrimary();if(shot)payload={...payload,screenshot:shot};}catch{}}if(!overlayWindow||overlayWindow.isDestroyed()){const{w,h}=presetSize(payload);overlayWindow=new BrowserWindow({width:w,height:h,transparent:true,frame:false,alwaysOnTop:true,skipTaskbar:true,focusable:false,resizable:false,show:false,hasShadow:false,backgroundColor:'#00000000',webPreferences:{preload:path.join(__dirname,'preload-overlay.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});overlayWindow.setAlwaysOnTop(true,'screen-saver');try{overlayWindow.setIgnoreMouseEvents(true);}catch{}overlayWindow.on('closed',()=>{stopOverlayTopWatch();overlayWindow=null;overlayPage='';overlayQueued=[];overlayDeferred.length=0;});}deliverOverlay(payload);return true;}catch{return false;}};
   service=createApp({systemLanguages:(()=>{try{const l=app.getPreferredSystemLanguages();if(l&&l.length)return l;}catch{}try{return [app.getLocale()];}catch{return [];}})(),onStartupChange:(on,mode)=>applyStartup(on,mode),psnLogin,onApplyUpdate:script=>{const {spawn}=require('child_process');spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',script],{detached:true,stdio:'ignore',windowsHide:true}).unref();setTimeout(()=>{quitting=true;app.quit();},300);},secretBox,epicLogin,xboxLogin,pageFetch,imageThumb,imageCompress,heroFromCover,artNormalize,picker,fileIcon:async file=>{try{const img=await app.getFileIcon(file,{size:'large'});return img.isEmpty()?null:img.toPNG();}catch{return null;}},readShortcut:file=>{try{return process.platform==='win32'?shell.readShortcutLink(file).target:'';}catch{return '';}},startInjector:true,launcherExecutable:process.execPath,onLanguageChange:language=>{desktopLocale.setLanguage(language);},onOverlayEvent:payload=>showOverlay(payload),imageConvert:async bytes=>{if(!mainWindow||mainWindow.isDestroyed())throw Error(desktopLocale.text('Abra o programa para converter a logo.'));const encoded=await mainWindow.webContents.executeJavaScript(conversionScript(bytes.toString('base64')));const png=Buffer.from(encoded,'base64');if(png.length>12000000)throw Error(desktopLocale.text('Logo convertida muito grande. Escolha outra imagem.'));return png;},imageValidate:async bytes=>{if(nativeImage.createFromBuffer(bytes).isEmpty())throw Error(desktopLocale.text('A imagem não pôde ser aberta. Use PNG, JPG ou ICO válido.'));},iconResize:async bytes=>{const img=nativeImage.createFromBuffer(bytes);if(img.isEmpty())throw Error(desktopLocale.text('Ícone inválido.'));return img.resize({width:256,height:256,quality:'best'}).toPNG();},onOpenManager:()=>{if(mainWindow){if(mainWindow.isMinimized())mainWindow.restore();mainWindow.show();mainWindow.focus();}},onSteamNeedsIntegration:()=>{if(!Notification.isSupported())return;const n=new Notification({title:desktopLocale.t('inj.notifyTitle'),body:desktopLocale.t('inj.notifyBody')});n.on('click',()=>{if(mainWindow){if(mainWindow.isMinimized())mainWindow.restore();mainWindow.show();mainWindow.focus();}});n.show();}});
  await new Promise((resolve,reject)=>{service.server.once('error',reject);service.server.listen(48767,'127.0.0.1',resolve);});
  desktopLocale.setLanguage(service.getLanguage());
  mainWindow=new BrowserWindow({width:1360,height:910,minWidth:900,minHeight:650,show:false,title:'Dante Launcher',backgroundColor:'#0C1117',icon:path.join(__dirname,'icon.png'),frame:false,titleBarStyle:'hidden',autoHideMenuBar:true,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,preload:path.join(__dirname,'preload.cjs')}});
  // Sem menu nativo: a barra de título é a nossa (desktop/titlebar no frontend).
  Menu.setApplicationMenu(null);
  // Windows 11: Mica atrás da barra de título transparente (Fluent). Em versões
  // antigas o strip usa a cor do tema.
  const micaAvailable=process.platform==='win32'&&Number(String(process.getSystemVersion?.()||'').split('.')[2]||0)>=22000;
  let micaApplied=false;
  if(micaAvailable)try{mainWindow.setBackgroundMaterial('mica');mainWindow.setBackgroundColor('#00000000');micaApplied=true;}catch{}
  const winState=()=>mainWindow&&!mainWindow.isDestroyed()?{maximized:mainWindow.isMaximized(),fullscreen:mainWindow.isFullScreen(),mica:micaApplied}:{maximized:false,fullscreen:false,mica:false};
  const sendWinState=()=>{try{if(mainWindow&&!mainWindow.isDestroyed())mainWindow.webContents.send('win:state',winState());}catch{}};
  ipcMain.on('win:minimize',()=>{if(mainWindow&&!mainWindow.isDestroyed())mainWindow.minimize();});
  ipcMain.on('win:toggle-maximize',()=>{if(!mainWindow||mainWindow.isDestroyed())return;mainWindow.isMaximized()?mainWindow.unmaximize():mainWindow.maximize();});
  ipcMain.on('win:close',()=>{if(mainWindow&&!mainWindow.isDestroyed())mainWindow.close();});
  ipcMain.handle('win:state',()=>winState());
   ipcMain.on('win:set-material',(_e,m)=>{try{if(!mainWindow||mainWindow.isDestroyed())return;const mat=['mica','acrylic','none'].includes(m)?m:'none';mainWindow.setBackgroundMaterial(mat);mainWindow.setBackgroundColor(mat==='none'?'#0C1117':'#00000000');micaApplied=mat==='mica';try{nativeTheme.themeSource=mat==='none'?'system':'dark';}catch{}sendWinState();}catch{}});
   ipcMain.handle('win:material',()=>{let accent='';try{accent=systemPreferences.getAccentColor?.()||'';}catch{}return{mica:micaAvailable,acrylic:process.platform==='win32',accent};});
  ipcMain.on('app:open-data',()=>shell.openPath(service.dataDir));
  ipcMain.on('app:open-readme',()=>{const lang=String(desktopLocale.language||'en');const names=(lang&&lang!=='en'?['LEIA-ME.'+lang+'.txt']:[]).concat(['LEIA-ME.txt']);for(const dir of [path.dirname(process.execPath),path.join(__dirname,'..','..','..')]){for(const name of names){const file=path.join(dir,name);if(fs.existsSync(file)){shell.openPath(file);return;}}}shell.openPath(path.join(path.dirname(process.execPath),'LEIA-ME.txt'));});
  ipcMain.handle('app:about',async()=>{const options={type:'info',title:'Dante Launcher',message:'Dante Launcher · '+require('../package.json').version,detail:T('about.detail')};if(mainWindow&&!mainWindow.isDestroyed())await dialog.showMessageBox(mainWindow,options);else dialog.showMessageBoxSync(options);return true;});
  mainWindow.on('maximize',sendWinState);mainWindow.on('unmaximize',sendWinState);
  mainWindow.on('enter-full-screen',sendWinState);mainWindow.on('leave-full-screen',sendWinState);
  // Atalhos que viviam no menu nativo.
  mainWindow.webContents.on('before-input-event',(event,input)=>{if(input.type!=='keyDown')return;const ctrl=input.control||input.meta,key=String(input.key||'').toLowerCase();
   if(ctrl&&key==='o'){event.preventDefault();mainWindow.webContents.executeJavaScript("window.taigaUI?.addGame()");}
   else if(ctrl&&input.key===','){event.preventDefault();mainWindow.webContents.executeJavaScript("window.taigaUI?.settings()");}
   else if(key==='f11'){event.preventDefault();mainWindow.setFullScreen(!mainWindow.isFullScreen());}
   else if(ctrl&&key==='q'){event.preventDefault();quitting=true;app.quit();}
   else if(ctrl&&(input.key==='+'||input.key==='=')){event.preventDefault();mainWindow.webContents.setZoomLevel(Math.min(mainWindow.webContents.getZoomLevel()+.5,5));}
   else if(ctrl&&input.key==='-'){event.preventDefault();mainWindow.webContents.setZoomLevel(Math.max(mainWindow.webContents.getZoomLevel()-.5,-5));}
   else if(ctrl&&input.key==='0'){event.preventDefault();mainWindow.webContents.setZoomLevel(0);}
  });
  // Links do programa (Discord, perfis, cadastro) abrem no navegador; só https e só destes sites.
  mainWindow.webContents.setWindowOpenHandler(({url})=>{try{const u=new URL(url);if(u.protocol==='https:'&&/(^|\.)(discord\.gg|discord\.com|github\.com|steamcommunity\.com|retroachievements\.org|gog\.com|steamgriddb\.com)$/i.test(u.hostname))shell.openExternal(u.href);}catch{}return {action:'deny'};});
  mainWindow.webContents.on('will-navigate',(event,url)=>{if(url!==BASE&&url!==BASE+'/')event.preventDefault();});
  mainWindow.webContents.on('will-attach-webview',event=>event.preventDefault());
  mainWindow.webContents.on('page-title-updated',event=>event.preventDefault());
  mainWindow.webContents.on('will-prevent-unload',event=>{const response=dialog.showMessageBoxSync(mainWindow,{type:'question',buttons:[T("ui.8f6e4a6fa10c"),T("ui.1cba6871468a")],defaultId:0,cancelId:0,message:T("ui.e5ae7049a850"),detail:T("ui.5a785c8a4ac1")});if(response===1)event.preventDefault();});
  // Aberto pelo Windows ao ligar o PC: fica só na bandeja (--tray) ou só integração (--hidden); o usuário abre pelo ícone.
  const atLogin=process.argv.includes('--hidden')||process.argv.includes('--tray')||(()=>{try{return app.getLoginItemSettings().wasOpenedAtLogin;}catch{return false;}})();
  applyStartup(service.startWithWindows(),service.startWithWindowsMode());
  mainWindow.once('ready-to-show',()=>{if(!atLogin)mainWindow.show();});
  tray=new Tray(path.join(__dirname,'icon.ico'));tray.setToolTip('Dante Launcher · '+T('tray.active'));const show=()=>{if(mainWindow){mainWindow.show();mainWindow.focus();}};tray.on('double-click',show);tray.setContextMenu(Menu.buildFromTemplate([{label:T("ui.f6c1d76ee2f7"),click:show},{type:'separator'},{label:T("ui.8c80cf084687"),click:()=>app.quit()},{label:T("tray.quitBackground"),click:()=>{backgroundOff=true;stopHeadless();app.quit();}}]));
  mainWindow.on('close',event=>{if(!quitting){event.preventDefault();mainWindow.hide();}});
  mainWindow.on('closed',()=>{mainWindow=null;});
  // Janela fechada (programa só na bandeja): depois de 1 minuto a tela é descarregada e a memória dela volta para o
  // Windows (100 MB ou mais). O serviço, a Steam e as conquistas continuam funcionando; ao abrir de novo, a tela
  // recarrega na hora.
  let unloadTimer=null,unloaded=false;
  const unload=async()=>{if(!mainWindow||mainWindow.isDestroyed()||mainWindow.isVisible()||unloaded)return;let ok=true;try{ok=await mainWindow.webContents.executeJavaScript('window.taigaUI?.canUnload?.()!==false');}catch{}if(!ok){unloadTimer=setTimeout(unload,60000);return;}if(!mainWindow||mainWindow.isDestroyed()||mainWindow.isVisible())return;unloaded=true;mainWindow.webContents.loadURL('about:blank').catch(()=>{});};
  mainWindow.on('hide',()=>{clearTimeout(unloadTimer);unloadTimer=setTimeout(unload,60000);});
  mainWindow.on('show',()=>{clearTimeout(unloadTimer);if(unloaded){unloaded=false;mainWindow.loadURL(BASE).then(showDemo).catch(()=>{});}});
  try{mainWindow.setIcon(nativeImage.createFromPath(path.join(__dirname,'icon.png')));}catch{}
   await mainWindow.loadURL(BASE);showDemo();
  if(atLogin&&!mainWindow.isVisible()){unloadTimer=setTimeout(unload,30000);}
 }).catch(error=>{dialog.showErrorBox(T('start.failed'),error.code==='EADDRINUSE'?T('start.portInUse'):desktopLocale.text(error.message));app.quit();});
 app.on('before-quit',()=>{quitting=true;});
 app.on('window-all-closed',()=>app.quit());
 app.on('will-quit',()=>{try{overlayWindow?.close();}catch{}service?.server.close();service?.server.closeAllConnections();stopHeadless();startHeadless();});
}
