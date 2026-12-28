// Post-Game Summary nativo para jogos sem página na Steam: mismo markup que
// la Steam dibuja para sus propios juegos (bahuH5nU7yw-, _79OZ6noNYFA-,
// rXDx-8SNsfQ-, _47pMQffugz4-...) alimentado por los datos del Dante
// Launcher (sesiones, logros con fecha y capturas de la Steam). Los juegos
// oficiales de Steam conservan su resumen nativo: esto solo corre en el
// contexto del bundle NGL de atajos.
function __taigaPostGameSection(doc,ctx){
 try{
  if(!doc||!ctx||!ctx.shortcutAppId)return;
  var sid=String(ctx.shortcutAppId);
  var logPg=function(m){try{(0,ve.callable)("fe_log")({msg:"[pg] "+m});}catch(_){}};
  var sigData=function(data){try{var p=(data&&data.perfect)||{};var ss=(data&&data.sessions)||[];return ss.map(function(s){return String((s&&(s.id||s.startedAt||s.start))||"")+"@"+String((s&&(s.endedAt||s.end))||"")+"|"+((s&&s.achievements)||[]).map(function(a){return a.id+":"+a.earned_time;}).join(",")+"|"+((s&&s.screenshots)||[]).length+":"+((((s&&s.screenshots)||[])[0]||{}).url||"");}).join(";;")+"#"+(p.unlocked||0)+"/"+(p.total||0);}catch(_){return "";}};
  // Watcher: repinta el resumen cuando termina una sesión nueva sin reiniciar Steam.
  try{
   var oldW=doc.__taigaPostGameWatch;
   if(oldW&&oldW.sid!==sid){try{clearInterval(oldW.timer);}catch(_){}try{doc.defaultView&&doc.defaultView.removeEventListener("focus",oldW.onFocus);}catch(_){}try{doc.removeEventListener("visibilitychange",oldW.onVis);}catch(_){}doc.__taigaPostGameWatch=null;oldW=null;}
   if(!oldW){
    var w={sid:sid,inFlight:false,timer:0,onFocus:null,onVis:null};
    var tick=function(){
     try{
      if(w.inFlight||(doc.defaultView&&doc.defaultView.closed))return;
      var sec=doc.getElementById("gdl-achievements-section");
      if(!sec||String(sec.dataset.gdlShortcutAppId||"")!==sid)return;
      w.inFlight=true;
      (0,ve.callable)("dante_post_game_summary")({shortcut_app_id:sid,force:true}).then(function(res){
       var data=null;try{data=typeof res==="string"?JSON.parse(res||"{}"):res;}catch(_){return;}
       if(!data||data.ok===false||!data.sessions||!data.sessions.length)return;
       var sg=sigData(data);
       if(sg&&(doc.__taigaPgSig||"")===sg)return;
       var cc=window.__taigaPostGame=window.__taigaPostGame||{};cc[sid]={at:Date.now(),data:data};
       doc.querySelectorAll("[data-taiga-postgame]").forEach(function(x){x.remove();});
       logPg("watcher repaint sid="+sid);
       paint(data);
      }).catch(function(){}).finally(function(){w.inFlight=false;});
     }catch(_){try{w.inFlight=false;}catch(__){}}
    };
    w.onFocus=function(){tick();};
    w.onVis=function(){if(!doc.hidden)tick();};
    w.timer=doc.defaultView?doc.defaultView.setInterval(tick,15000):setInterval(tick,15000);
    try{doc.defaultView&&doc.defaultView.addEventListener("focus",w.onFocus);}catch(_){}
    try{doc.addEventListener("visibilitychange",w.onVis);}catch(_){}
    doc.__taigaPostGameWatch=w;
   }
  }catch(_){}
  var stale=doc.querySelectorAll("[data-taiga-postgame]");
  for(var i=0;i<stale.length;i++){if(stale[i].dataset.sid!==sid)stale[i].remove();else if(stale[i].isConnected)return;}
  var cache=window.__taigaPostGame=window.__taigaPostGame||{};
  var paint=function(data){
   try{
    if(!doc.contains(ctx.wrapper||doc)||!data||data.ok===false||!data.sessions||!data.sessions.length)return;
     var sigOf=function(s){return String((s&&(s.id||s.startedAt||s.start))||"");};
     var curSig=sigOf(data.sessions[0]);
     var dismissed=[];
     try{dismissed=JSON.parse(doc.defaultView.localStorage.getItem("gdl-pg-dismissed-"+sid)||"[]");}catch(_){}
      try{if(Array.isArray(data.dismissed))dismissed=dismissed.concat(data.dismissed);}catch(_){}
     if(curSig&&dismissed.indexOf(curSig)>=0)return;
     try{doc.__taigaPgSig=sigData(data);}catch(_){}
    var old=doc.querySelectorAll("[data-taiga-postgame]");
    for(var k=0;k<old.length;k++)old[k].remove();
    var esc=function(x){return typeof C==="function"?C(String(x==null?"":x)):String(x==null?"":x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");};
    var txt=function(key,fb){try{return typeof v==="function"?v(key,fb):fb;}catch(_){return fb;}};
    var title=fb=>{try{return typeof E==="function"?E("AppSpotlight_PostGameSummary",fb):fb;}catch(_){return fb;}};
    title=title("Post-Game Summary");
    // Agrupar por día local (como el resumen nativo: una cabecera por fecha).
    var nowD=new Date(),dayKey=t=>{var d=new Date(t*1000);return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
    var todayKey=dayKey(nowD.getTime()/1000),yKey=dayKey(nowD.getTime()/1000-86400);
    var groups=new Map();
    var seenAch=new Set(),seenShot=new Set();var addTo=function(ts,item,isShot){if(!isShot){var aid=String(item.id||item.name||item.display_name||"");if(aid){if(seenAch.has(aid))return;seenAch.add(aid);}}else{var su=String(item.url||"");if(su){if(seenShot.has(su))return;seenShot.add(su);}}var key=dayKey(ts);var g=groups.get(key);if(!g){g={ts:ts,ach:[],shots:[]};groups.set(key,g);}if(ts>g.ts)g.ts=ts;if(isShot)g.shots.push(item);else g.ach.push(item);};
    var anyShots=false;
    data.sessions.forEach(function(s){
     var sStart=typeof s.startedAt==="string"?Date.parse(s.startedAt)/1000:(Number(s.start)||0);
     (s.achievements||[]).forEach(function(a){addTo(a.earned_time||sStart,a,false);});
     (s.screenshots||[]).forEach(function(sh){anyShots=true;addTo(sh.ts||sStart,sh,true);});
    });
    if(!groups.size)return;
    var gList=[...groups.values()].sort((a,b)=>b.ts-a.ts);
    gList.forEach(function(g){g.ach.sort((x,y)=>(y.earned_time||0)-(x.earned_time||0));g.shots.sort((x,y)=>(y.ts||0)-(x.ts||0));});
    var dayLabel=function(ts){var key=dayKey(ts);if(key===todayKey)return txt("today","Today");if(key===yKey)return txt("yesterday","Yesterday");try{return new Date(ts*1000).toLocaleDateString(void 0,{month:"short",day:"numeric",year:"numeric"});}catch(_){return"";}};
    var rareOf=function(a){var p=a.global_percent!=null?a.global_percent:a.globalPercent;return a.global_percent_known!==false&&p!=null&&isFinite(Number(p))&&Number(p)<10;};
    var glowHtml='<div class="pZot2CAG0rQ-"><div class="tzerkVxSWek-"><div class="rl2nPtOHt2k-"></div></div></div>';
    var achCard=function(a){
     var nm=a.display_name||a.name||"",ds=a.description||"",pctTxt=a.global_percent_known&&a.global_percent!=null?Number(a.global_percent).toFixed(1)+"% "+txt("players_have_achievement","of players have this achievement"):"";
     var rare=rareOf(a);
     var meta=pctTxt?'<div class="xtOUdQCmAV8-">'+esc(pctTxt)+'</div>':"";
     return '<div role="link" tabindex="0" class="_47pMQffugz4- lYnYQQRYlyI- WDeStG3BNfE- Panel" data-gdl-pg-ach="1"><div class="hQnSW7-N0T8- Panel"><div class="Ii1w0bG4Pcc- aRYsvwVJVEc- UCZbKArifMI-" data-taiga-ach-icon="1" data-taiga-ach-name="'+esc(nm)+'" data-taiga-ach-desc="'+esc(ds)+'" data-taiga-ach-unlock="'+(a.earned_time||0)+'" data-taiga-ach-pct="'+esc(a.global_percent_known&&a.global_percent!=null?a.global_percent:"")+'"'+(rare?' data-taiga-rare="1"':"")+'>'+(rare?glowHtml:"")+(a.icon?'<img class="CpZizjFgqhQ-'+(rare?" HTU-WDYrxMw-":"")+'" loading="lazy" alt="'+esc(nm)+'" src="'+esc(a.icon)+'">':"")+'</div><div class="_5uKxIzwAE-U-"><div class="wbX1SNFc-dk-">'+esc(nm)+'</div>'+(ds?'<div class="ZwALGlXkFIw-">'+esc(ds)+'</div>':"")+meta+'</div></div></div>';
    };
    var shotTile=function(sh){
     return '<div role="link" tabindex="0" class="FV3dDf7c19g- gdl-pg-shot Panel" data-gdl-open-url="'+esc(sh.fullUrl||sh.url)+'" title="'+esc(dayLabel(sh.ts||0))+'"><img loading="lazy" alt="" src="'+esc(sh.url)+'"></div>';
    };
    var arrow='<svg version="1.1" xmlns="http://www.w3.org/2000/svg" class="SVGIcon_Button SVGIcon_DoubleArrow _6Yj8-lV-G6s-" width="256" height="256" viewBox="0 0 256 256" style="transform: rotate(0deg);"><polyline class="Arrow1" fill="none" stroke="#ffffff" stroke-width="23" stroke-linecap="round" stroke-miterlimit="10" points="135.65,21.667 30.081,127.235 137.18,234.333"></polyline></svg>';
    var arrowR='<svg version="1.1" xmlns="http://www.w3.org/2000/svg" class="SVGIcon_Button SVGIcon_DoubleArrow _6Yj8-lV-G6s-" width="256" height="256" viewBox="0 0 256 256" style="transform: rotate(180deg);"><polyline class="Arrow1" fill="none" stroke="#ffffff" stroke-width="23" stroke-linecap="round" stroke-miterlimit="10" points="135.65,21.667 30.081,127.235 137.18,234.333"></polyline></svg>';
    var hasPair=gList.some(function(g){return g.ach.length>1;});
     var bShort=!anyShots&&!hasPair;
     var groupsHtml=gList.map(function(g){
     var itemsHtml=[];
     var label=esc(dayLabel(g.ts));
     var first=true;
     var mkItem=function(inner){
      var dateHtml=first?label:'';
      first=false;
      return '<div role="listitem" class="rXDx-8SNsfQ- oQEAKGYfs-s-"'+(anyShots?' style="height:auto"':"")+'><div class="Xql-MC3dwk4-">'+dateHtml+'</div><div class="fxdxyNuDNhk-">'+inner+"</div></div>";
     };
     g.shots.forEach(function(sh){itemsHtml.push(mkItem('<div style="display:flex;gap:8px;flex-wrap:nowrap;">'+shotTile(sh)+"</div>"));});
     for(var ai=0;ai<g.ach.length;ai+=2){
      itemsHtml.push(mkItem('<div class="S5YEc6UpwOw- Panel"'+(bShort?"":' style="height:110px;grid-template-rows:51px 51px"')+'>'+g.ach.slice(ai,ai+2).map(achCard).join("")+"</div>"));
     }
     return itemsHtml.join('<div class="A0o-ufbEu6s- bXUzyOGKCl0-" data-carousel="ignore"></div>');
    }).join('<div class="A0o-ufbEu6s-"></div>');
    var carCls="l7OvWzL4elc- _79OZ6noNYFA-"+(bShort?" cPcKbjtdTSc-":"");
    var carStyle=anyShots?' style="height:auto"':"";
    var html='<div class="bahuH5nU7yw- Panel" style="margin-bottom:20px" data-taiga-postgame="1" data-sid="'+esc(sid)+'"><div class="eDGtQw63G7w- Panel"><div class="eKkZxjHwX84-" style="padding: 0px 8px 0px 0px;"><div class="_1ZDATBOMXwQ-">'+esc(title)+'</div><div class="SdyOJ8PQ040-"><div class="E7kPfHFmBhE-" role="button" tabindex="0" data-gdl-pg-prev="1" style="cursor:pointer">'+arrow+'</div><div class="L5GzBtvwZOw-" role="button" tabindex="0" data-gdl-pg-next="1" style="cursor:pointer">'+arrowR+'</div><div class="cH7s-P2mMQI- _5TYT8OSRgeo-" role="button" tabindex="0" data-gdl-pg-close="1" style="cursor:pointer" aria-label="'+esc(E("Close","Close"))+'"><svg version="1.1" id="Layer_2" xmlns="http://www.w3.org/2000/svg" class="SVGIcon_Button SVGIcon_X_Line" x="0px" y="0px" width="256px" height="256px" viewBox="0 0 256 256"><line fill="none" stroke="#FFFFFF" stroke-width="45" stroke-miterlimit="10" x1="212" y1="212" x2="44" y2="44"></line><line fill="none" stroke="#FFFFFF" stroke-width="45" stroke-miterlimit="10" x1="44" y1="212" x2="212" y2="44"></line></svg></div></div></div>'+'<div class="'+carCls+'"'+carStyle+'><div class="_2GDwall-nk8- hdJYYaKDDqU-" data-gdl-pg-scroll="1"><div class="_7-wn8gjolkM-" role="list" aria-label="'+esc(title)+'" style="display: contents;">'+groupsHtml+'<div class="uQE2-5aRJtg-" data-carousel="ignore"></div></div></div></div></div></div>';
    var host=Ft(doc,"div","");
    host.innerHTML=html;
    var el=host.firstElementChild;
    if(!el)return;
    var heading=doc.querySelector("h2.gdl-ui-activity-heading");
    var feed=doc.querySelector("#gdl-activity-feed");
    var anchorEl=heading||feed;
    if(anchorEl&&anchorEl.parentElement)anchorEl.parentElement.insertBefore(el,anchorEl);
    else if(ctx.wrapper)ctx.wrapper.appendChild(el);
    else return;
    var scroller=el.querySelector("[data-gdl-pg-scroll]");
    var prev=el.querySelector("[data-gdl-pg-prev]"),next=el.querySelector("[data-gdl-pg-next]");
    if(scroller&&prev)prev.addEventListener("click",function(ev){ev.preventDefault();ev.stopPropagation();scroller.scrollBy({left:-640,behavior:"smooth"});});
    if(scroller&&next)next.addEventListener("click",function(ev){ev.preventDefault();ev.stopPropagation();scroller.scrollBy({left:640,behavior:"smooth"});});
     var closeBtn=el.querySelector("[data-gdl-pg-close]");
     var doClose=function(ev){
      if(ev){ev.preventDefault();ev.stopPropagation();}
      try{
       var arr=[];
       try{arr=JSON.parse(doc.defaultView.localStorage.getItem("gdl-pg-dismissed-"+sid)||"[]");}catch(_){}
       if(curSig&&arr.indexOf(curSig)<0)arr.push(curSig);
       arr=arr.slice(-20);
       try{doc.defaultView.localStorage.setItem("gdl-pg-dismissed-"+sid,JSON.stringify(arr));}catch(_){}
        try{if(data&&curSig){data.dismissed=data.dismissed||[];if(data.dismissed.indexOf(curSig)<0)data.dismissed.push(curSig);cache[sid]={at:Date.now(),data:data};}}catch(_){}
        try{(0,ve.callable)("dante_post_game_dismiss")({shortcut_app_id:sid,sig:curSig});}catch(_){}
        logPg("dismissed sig="+curSig);
      }catch(_){}
      el.remove();
     };
     if(closeBtn){closeBtn.addEventListener("click",doClose);closeBtn.addEventListener("keydown",function(ev){if(ev.key==="Enter"||ev.key===" "||ev.key==="Spacebar")doClose(ev);});}
    el.querySelectorAll("[data-gdl-pg-ach]").forEach(function(card){
     card.addEventListener("click",function(ev){
      ev.preventDefault();ev.stopPropagation();
      try{
       var vb=doc.querySelector(".gdl-la-view");
       if(vb){logPg("card click via gdl-la-view");vb.click();return;}
       var t=null;try{t=Tt(doc);}catch(_){logPg("card click Tt err");}
       logPg("card click fallback t="+(t?String(t.steamAppId||""):"null")+" Zp="+(typeof Zp));
       if(!t)return;
       (function(){
         var openWith=function(d){
          logPg("openWith total="+(d?String(d.total):"null")+" appid="+(d?String(d.metadata_appid||d.appid||""):""));
          try{if(d&&d.total!=null)wa(doc,d);else wa(doc,{appid:t.steamAppId,metadata_appid:t.steamAppId});}catch(e){logPg("wa err "+String(e&&e.message||e));}
         };
         try{
          if(typeof Zp==="function"){
           Promise.resolve(Zp(t.steamAppId)).then(function(d){if(d&&d.total!=null)openWith(d);else throw 0;}).catch(function(){
            (0,ve.callable)("fetch_local_achievement_data")({steam_app_id:String(t.steamAppId),appid:String(t.steamAppId),state_app_id:sid,shortcut_app_id:sid}).then(function(r){var d2=null;try{d2=typeof r==="string"?JSON.parse(r||"{}"):r;}catch(_){ }openWith(d2);}).catch(function(){openWith(null);});
           });
           return;
          }
         }catch(_){}
         try{
          (0,ve.callable)("fetch_local_achievement_data")({steam_app_id:String(t.steamAppId),appid:String(t.steamAppId),state_app_id:sid,shortcut_app_id:sid}).then(function(r){var d2=null;try{d2=typeof r==="string"?JSON.parse(r||"{}"):r;}catch(_){ }openWith(d2);}).catch(function(){openWith(null);});
         }catch(_){openWith(null);}
        })();
      }catch(_){}
     });
    });
    try{if(typeof __taigaAchHover==="function")__taigaAchHover(doc);}catch(_){}
   }catch(_){}
  };
  var ensureStyle=function(){
   if(doc.getElementById("gdl-pg-style"))return;
   var st=doc.createElement("style");st.id="gdl-pg-style";
   st.textContent=".gdl-pg-star{position:absolute;top:-14px;pointer-events:none;background:linear-gradient(180deg,#d6ebff,#5ea0ff);clip-path:polygon(50% 0,62% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,38% 35%);animation:gdlPgFall linear infinite;opacity:0}.gdl-pg-shot{cursor:zoom-in;flex:0 0 auto}.gdl-pg-shot img{height:126px;width:auto;max-width:224px;object-fit:cover;border-radius:3px;display:block;box-shadow:0 2px 8px rgba(0,0,0,.45)}[data-taiga-postgame] .hdJYYaKDDqU-::-webkit-scrollbar{display:none}[data-taiga-postgame] .hdJYYaKDDqU-{scrollbar-width:none}@keyframes gdlPgFall{0%{transform:translateY(0) rotate(0deg);opacity:0}12%{opacity:.95}88%{opacity:.95}100%{transform:translateY(210px) rotate(240deg);opacity:0}}@media (prefers-reduced-motion:reduce){.gdl-pg-star{display:none}}";
   (doc.head||doc.body||doc.documentElement).appendChild(st);
  };
  ensureStyle();
  var idle=function(fn){if(typeof requestIdleCallback==="function")return requestIdleCallback(fn,{timeout:600});return setTimeout(fn,0);};
  var hit=cache[sid];
  if(hit&&Date.now()-hit.at<300000){idle(function(){paint(hit.data);});return;}
  (0,ve.callable)("dante_post_game_summary")({shortcut_app_id:sid}).then(function(res){
   var data=null;try{data=typeof res==="string"?JSON.parse(res||"{}"):res;}catch(_){return;}
   logPg("data sid="+sid+" ok="+(data&&data.ok)+" sessions="+((data&&data.sessions||[]).length)+" err="+((data&&data.error)||""));
   if(!data||!data.sessions||!data.sessions.length)return;
   cache[sid]={at:Date.now(),data:data};
   idle(function(){paint(data);});
  }).catch(function(e){logPg("callable err sid="+sid+" "+((e&&e.message)||e));});
 }catch(_){}
}
