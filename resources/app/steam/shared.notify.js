/* Dante Launcher, notificação nativa de conquista no contexto principal da Steam (SharedJSContext).
   Mesma técnica do NativeGameLink for Steam (MIT): monta a mensagem protobuf CClientNotificationAchievement
   encontrada no webpack da Steam e entrega ao NotificationStore como uma notificação de conquista (tipo 5),
   com o som padrão. Se a Steam mudar e algo não for encontrado, devolve false e o Dante Launcher usa a
   notificação própria da página. */
(()=>{
 'use strict';
 const TYPE=5,DURATION=5000;let proto=null,storeRef=null,nextId=-7000,active=null;
 function webpackModules(){const chunk=window.webpackChunksteamui||window.webpackChunk;if(!chunk||typeof chunk.push!=='function')return [];let req=null;try{chunk.push([[Symbol('taiga-notify')],{},r=>{req=r;}]);}catch{return [];}const out=[];for(const id of Object.keys(req?.c||{})){const e=req.c[id]?.exports;if(!e)continue;out.push(e);if(typeof e==='object')for(const v of Object.values(e))if(v&&(typeof v==='object'||typeof v==='function'))out.push(v);}return out;}
 // Steam recent builds keep CClientNotificationAchievement module-private, so the class is no longer
 // reachable from webpack/ESM exports. Encode the exact same protobuf wire format here; the native
 // NotificationStore deserializes it with its own class and shows the real Steam toast.
 function protoFallback(){
  if(window.__TAIGA_ACHIEVEMENT_PROTO__)return window.__TAIGA_ACHIEVEMENT_PROTO__;
  const enc=new TextEncoder();
  const P={getClassName(){return 'CClientNotificationAchievement';},fromObject(o){
   o=o||{};const parts=[];
   const vi=n=>{n=Number(n);if(!Number.isFinite(n)||n<0)n=0;n=Math.floor(n);const out=[];do{let b=n%128;n=Math.floor(n/128);if(n)b+=128;out.push(b);}while(n);return out;};
   const tag=(f,w)=>vi((f<<3)|w);
   const str=(f,v)=>{const s=v==null?'':String(v);if(!s)return;const b=enc.encode(s);parts.push(...tag(f,2),...vi(b.length),...b);};
   const u32=(f,v)=>{const n=Number(v);parts.push(...tag(f,0),...vi(Number.isFinite(n)&&n>0?n>>>0:0));};
   const flt=(f,v)=>{const n=Number(v);const b=new Uint8Array(4);new DataView(b.buffer).setFloat32(0,Number.isFinite(n)?n:0,true);parts.push(...tag(f,5),...b);};
   str(1,o.achievement_id);u32(2,o.appid);str(3,o.name);str(4,o.description);str(5,o.image_url);u32(6,o.achieved?1:0);u32(7,o.rtime_unlocked);flt(8,o.min_progress);flt(9,o.current_progress);flt(10,o.max_progress);flt(11,o.global_achieved_pct);
   const out=new Uint8Array(parts.length);out.set(parts);return {serializeBinary(){return out;}};
  }};
  window.__TAIGA_ACHIEVEMENT_PROTO__=P;return P;
 }
 function findProto(){if(proto)return proto;for(const c of webpackModules()){try{if(typeof c?.fromObject==='function'&&typeof c?.prototype?.getClassName==='function'&&c.prototype.getClassName.call(c.prototype)==='CClientNotificationAchievement'){proto=c;break;}}catch{}}if(!proto){try{const api=window.__TAIGA_MILLENNIUM_API__;const c=api?.findModuleExport?.(e=>{try{return typeof e?.fromObject==='function'&&typeof e?.prototype?.getClassName==='function'&&e.prototype.getClassName.call(e.prototype)==='CClientNotificationAchievement';}catch{return false;}});if(typeof c?.fromObject==='function')proto=c;}catch{}}return proto||(proto=protoFallback());}
 protoFallback();
 function findStore(){if(storeRef)return storeRef;const ok=s=>typeof s?.OnNotification==='function'&&Array.isArray(s.m_rgNotificationToasts)&&Array.isArray(s.m_rgNotificationTray);if(ok(window.NotificationStore))return storeRef=window.NotificationStore;for(const c of webpackModules())if(ok(c))return storeRef=c;return null;}
 function retireTray(store,id){try{for(const group of [...store.m_rgNotificationTray]){const list=group.notifications||[];const i=list.findIndex(n=>n.notificationID===id);if(i<0)continue;list.splice(i,1);if(!list.length)store.m_rgNotificationTray.splice(store.m_rgNotificationTray.indexOf(group),1);}store.m_cbkNotificationTray?.Dispatch?.(store.m_rgNotificationTray);}catch{}}
 function sound(){try{const s=window.SteamClient?.Sounds;if(typeof s?.PlaySound==='function')s.PlaySound(5);else if(typeof s?.PlayNavSound==='function')s.PlayNavSound(5);}catch{}}
 window.__TAIGA_NOTIFY__=async payload=>{
  try{
   // Primeiro o caminho nativo do NativeGameLink (reconhece a janela do jogo, o Big Picture e a área de trabalho).
   try{const ngl=window.__TAIGA_NGL_NATIVE_TOAST__;if(typeof ngl==='function'&&ngl(payload.appid||0,{name:String(payload.id||''),display_name:String(payload.title||''),description:String(payload.description||''),icon:String(payload.icon||''),icon_gray:String(payload.icon||''),hidden:false,global_percent:Number(payload.globalPercent)||0,earned:true,earned_time:Math.floor((Date.parse(payload.date||'')||Date.now())/1000),progress:0,max_progress:0})){sound();return true;}}catch{}
   const P=findProto(),store=findStore();if(!P)return 'sem-proto';if(!store)return 'sem-store';
   const msg=P.fromObject({achievement_id:String(payload.id||''),appid:Number(payload.appid)||0,name:String(payload.title||''),description:String(payload.description||''),image_url:String(payload.icon||''),achieved:true,rtime_unlocked:Math.floor((Date.parse(payload.date||'')||Date.now())/1000),min_progress:0,current_progress:0,max_progress:0,global_achieved_pct:Number(payload.globalPercent)||0});
   const binary=msg?.serializeBinary?.();if(!binary)return 'sem-binario';
   const id=nextId--;
   if(active){try{store.ExpireToast?.(active);}catch{}active=null;}
   store.OnNotification(id,TYPE,binary);retireTray(store,id);
   const toast=store.m_rgNotificationToasts.find(n=>n.notificationID===id);if(!toast)return 'sem-toast';
   active=toast;setTimeout(()=>{if(active===toast){try{store.ExpireToast?.(toast);}catch{}active=null;}},DURATION);
   sound();return true;
  }catch(e){return 'erro: '+String(e&&e.message||e).slice(0,120);}
 };
})();
