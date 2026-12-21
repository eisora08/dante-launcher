/* Dante Launcher, notificação nativa de conquista no contexto principal da Steam (SharedJSContext).
   Mesma técnica do NativeGameLink for Steam (MIT): monta a mensagem protobuf CClientNotificationAchievement
   encontrada no webpack da Steam e entrega ao NotificationStore como uma notificação de conquista (tipo 5).
   A própria Steam empilha até 3 toasts no desktop, mantém o excedente na fila nativa e cuida da duração e do
   som conforme as configurações do usuário. Se algo não for encontrado, devolve false. */
(()=>{
 'use strict';
 const TYPE=5,DEDUPE=8000,LIFT=24;let proto=null,storeRef=null,nextId=-7000;const seen=new Map();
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
 function showOne(payload){
  try{
   ensureLift();
   // Primeiro o caminho nativo do NativeGameLink (reconhece a janela do jogo, o Big Picture e a área de trabalho).
   try{const ngl=window.__TAIGA_NGL_NATIVE_TOAST__;if(typeof ngl==='function'&&ngl(payload.appid||0,{name:String(payload.id||''),display_name:String(payload.title||''),description:String(payload.description||''),icon:String(payload.icon||''),icon_gray:String(payload.icon||''),hidden:false,global_percent:Number(payload.globalPercent)||0,earned:true,earned_time:Math.floor((Date.parse(payload.date||'')||Date.now())/1000),progress:0,max_progress:0}))return true;}catch{}
   const P=findProto(),store=findStore();if(!P)return 'sem-proto';if(!store)return 'sem-store';
   const msg=P.fromObject({achievement_id:String(payload.id||''),appid:Number(payload.appid)||0,name:String(payload.title||''),description:String(payload.description||''),image_url:String(payload.icon||''),achieved:true,rtime_unlocked:Math.floor((Date.parse(payload.date||'')||Date.now())/1000),min_progress:0,current_progress:0,max_progress:0,global_achieved_pct:Number(payload.globalPercent)||0});
   const binary=msg?.serializeBinary?.();if(!binary)return 'sem-binario';
   const id=nextId--;
   // Sem ExpireToast/som manual: a NotificationStore empilha (até 3 no desktop), enfileira o excedente
   // e toca o som nativo conforme as preferências da Steam.
   store.OnNotification(id,TYPE,binary);retireTray(store,id);
   const toast=store.m_rgNotificationToasts.find(n=>n.notificationID===id);if(!toast)return 'sem-toast';
   return true;
  }catch(e){return 'erro: '+String(e&&e.message||e).slice(0,120);}
 }
 function pruneSeen(){const now=Date.now();for(const [k,t] of seen)if(now-t>DEDUPE)seen.delete(k);}
 window.__TAIGA_NOTIFY__=async payload=>{
  payload=payload||{};
  const key=String(payload.appid||0)+':'+String(payload.id||'');
  pruneSeen();
  if(seen.has(key))return true;
  seen.set(key,Date.now());
  const res=showOne(payload);
  if(res!==true)seen.delete(key);
  return res;
 };
 // Sobe um pouco os toasts nativos do desktop (verticalInset) sem tocar nas configurações/janelas da Steam.
 function findDesktopBvm(){
  try{
   const root=document.getElementById('root');if(!root)return null;
   const key=Object.keys(root).find(k=>k.startsWith('__reactContainer$'));if(!key)return null;
   const start=root[key]?.current||root[key];if(!start)return null;
   const seenNodes=new Set(),stack=[start];
   while(stack.length){
    const n=stack.pop();if(!n||seenNodes.has(n))continue;seenNodes.add(n);
    const v=n.memoizedProps&&n.memoizedProps.value;
    if(v&&typeof v.SetNotificationPosition==='function'&&v.params&&v.NotificationPosition&&Number(v.params.eWindowType)===5)return v;
    if(n.child)stack.push(n.child);if(n.sibling)stack.push(n.sibling);
   }
  }catch{}
  return null;
 }
 function liftNativeToasts(){
  try{
   const bvm=findDesktopBvm();if(!bvm)return false;
   let st=bvm.__taigaToastLiftState;
   if(!st){
    const pos=bvm.NotificationPosition||{};
    st=bvm.__taigaToastLiftState={position:Number.isFinite(Number(pos.position))?Number(pos.position):3,horizontalInset:Math.max(0,Number(pos.horizontalInset)||0),verticalInset:Math.max(0,Number(pos.verticalInset)||0),offset:LIFT};
    bvm.SetNotificationPosition(st.position,st.horizontalInset,st.verticalInset+st.offset);
   }else if(st.offset!==LIFT){
    st.offset=LIFT;
    bvm.SetNotificationPosition(st.position,st.horizontalInset,st.verticalInset+st.offset);
   }
   return true;
  }catch{return false;}
 }
 // Só aplica quando uma notificação nativa do Dante é pedida (modo custom não toca nas notificações da Steam).
 function ensureLift(){
  if(window.__TAIGA_TOAST_LIFT_DONE__)return;
  if(liftNativeToasts()){window.__TAIGA_TOAST_LIFT_DONE__=true;return;}
  if(!window.__TAIGA_TOAST_LIFT_TIMER__)window.__TAIGA_TOAST_LIFT_TIMER__=setInterval(()=>{if(liftNativeToasts()){window.__TAIGA_TOAST_LIFT_DONE__=true;clearInterval(window.__TAIGA_TOAST_LIFT_TIMER__);window.__TAIGA_TOAST_LIFT_TIMER__=null;}},500);
 }
})();
