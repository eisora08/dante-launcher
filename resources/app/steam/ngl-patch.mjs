// Runtime patches for the Taiga bundle injected into Steam (steam/ngl.bundle.js).
//
// The bundle is minified vendor code. Instead of editing it by hand, each
// patch is an exact snippet swap applied when the file is read: the original
// stays untouched on disk, every patch is visible here, and a snippet that no
// longer matches (Taiga updated) is skipped with a loud log instead of
// corrupting the script.
//
// Patch 1 - install button: Taiga used to hide Steam's own play/install button
// and draw its own with a hardcoded blue gradient, so themes could not style
// it. The replacement keeps Taiga's behaviour (install, menu, progress) but
// gives its control Steam's real classes and lets Steam's stylesheet paint it.

// Patch 6 - achievements summary in the library details: Taiga draws its own
// old-style panel (gdl-la-*). Replace it with a renderer that emits Steam's
// current achievements markup, captured live from the client, so the section
// matches the native UI. The renderer source lives in ngl-ach-summary.js.

import fs from 'node:fs';

const achSummary = fs.readFileSync(new URL('./ngl-ach-summary.js', import.meta.url), 'utf8');
const achTemplate = JSON.parse(fs.readFileSync(new URL('./ach-page-template.json', import.meta.url), 'utf8'));
const achModal = fs.readFileSync(new URL('./ngl-ach-modal.js', import.meta.url), 'utf8');
const postGameJs = fs.readFileSync(new URL('./ngl-postgame.js', import.meta.url), 'utf8');
// Liston original del bundle (g6): PNG exacto del cliente empaquetado; el
// resumen lo referencia como __TAIGA_RIBBON__ y aqui se sustituye por el
// markup original para que sea pixel-identico al nativo.
const ribbonImg=(()=>{try{const src=fs.readFileSync(new URL('./ngl.bundle.js',import.meta.url),'utf8');const i=src.indexOf("var g6='");if(i<0)return"";let e=-1;for(let k=i+8;k<src.length;k++){if(src[k]==="\\")k++;else if(src[k]==="'"){e=k;break;}}return e>i?src.slice(i+8,e):"";}catch{return"";}})();
const achSummaryWithRibbon=ribbonImg?achSummary.split("__TAIGA_RIBBON__").join(ribbonImg):achSummary;

// Patch 7 - Recomp release history in the library activity column. The GDL
// layout already owns #taiga-extras (images, similar games, end of activity);
// this appends a "What's New" section fed by Taiga's own release cache, with
// an Update action for the newest release when it is newer than the build.
const RECOMP_NEWS = `
function __taigaRecompText(key){
 var l=String(typeof Ht==="function"?Ht():"english").toLowerCase();
 var d={
  update:{english:"Update",spanish:"Actualizar",latam:"Actualizar",brazilian:"Atualizar",french:"Mettre à jour",german:"Aktualisieren"},
  updated:{english:"Updated",spanish:"Actualizado",latam:"Actualizado",brazilian:"Atualizado",french:"À jour",german:"Aktualisiert"},
  all:{english:"View all releases",spanish:"Ver todas las versiones",latam:"Ver todas las versiones",brazilian:"Ver todos os lançamentos",french:"Voir toutes les versions",german:"Alle Versionen anzeigen"},
  beta:{english:"BETA",spanish:"BETA",latam:"BETA",brazilian:"BETA",french:"BÊTA",german:"BETA"}
 };
 return (d[key]&&d[key][l])||d[key].english;
}
function __taigaRecompSection(doc,ctx){
 try{
  if(!ctx||!ctx.shortcutAppId)return;
  var feed=doc.querySelector("#gdl-activity-feed");
  if(!feed)return;
  var cache=window.__taigaRecompNews=window.__taigaRecompNews||{};
  var paint=function(data){
   if(!feed.isConnected)return;
   var old=feed.querySelectorAll("[data-taiga-recomp-news]");
   for(var k=0;k<old.length;k++)old[k].remove();
   var p=oi();
   var cls=function(){return Array.prototype.filter.call(arguments,Boolean).join(" ");};
   var tag=function(v){return String(v||"").replace(/^v/i,"").toLowerCase();};
   var frag=doc.createDocumentFragment();
   var makeDay=function(label){
    var day=Ft(doc,"div",cls(p.AppActivityDay,"gdl-feed-day"));
    day.setAttribute("data-taiga-recomp-news","");
    var h=Ft(doc,"h4",cls(p.AppActivityDate,"gdl-feed-date"));
    if(label)h.appendChild(doc.createTextNode(label));
    h.appendChild(Ft(doc,"div",cls(p.Rule,"gdl-feed-rule")));
    day.appendChild(h);
    return day;
   };
   var list=data.releases.slice(0,5);
   for(var i=0;i<list.length;i++){
    var rel=list[i];
    var ts=Date.parse(rel.published||"");
    var label=(Number.isFinite(ts)?new Date(ts).toLocaleDateString(void 0,{month:"long",day:"numeric",year:"numeric"}):"").toUpperCase()+(rel.prerelease?" · "+__taigaRecompText("beta"):"");
    var day=makeDay(label);
    var card=Ft(doc,"div",cls(p.Event,p.PartnerEvent,"gdl-news-card","gdl-patch-note"));
    if(rel.url)card.setAttribute("data-gdl-open-url",rel.url);
    var layout=Ft(doc,"div","gdl-patch-layout");
    var icon=Ft(doc,"div","gdl-patch-icon");
    icon.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M39.7 7.2a16 16 0 0 0-18.9 20.5L5.9 42.6a5.2 5.2 0 0 0 0 7.4l8.1 8.1a5.2 5.2 0 0 0 7.4 0l14.9-14.9A16 16 0 0 0 56.8 24l-9.4 9.4-8.8-2-2-8.8 9.4-9.4a16 16 0 0 0-6.3-6zM19.2 50.8a4.2 4.2 0 1 1-6-6 4.2 4.2 0 0 1 6 6z"/></svg>';
    var copy=Ft(doc,"div","gdl-patch-copy");
    copy.appendChild(Ft(doc,"div","gdl-news-type",v("feed_patch_notes","Minor Update / Patch Notes").toUpperCase()));
    var title=Ft(doc,"div","gdl-news-title",rel.name||rel.tag||"");
    if(rel.tag)title.appendChild(Ft(doc,"span","gdl-news-type"," "+rel.tag));
    copy.appendChild(title);
    layout.appendChild(icon);layout.appendChild(copy);
    card.appendChild(layout);
    var body=Ft(doc,"div","");
    body.style.cssText="display:none;padding:0 14px 12px 70px;max-height:240px;overflow:auto";
    var text=Ft(doc,"div",p.EventBody||"");
    if(rel.html)text.innerHTML=rel.html;
    body.appendChild(text);
    var hasUpdate=i===0&&rel.tag&&(!data.installedTag||tag(rel.tag)!==tag(data.installedTag));
    if(hasUpdate){
     var up=Ft(doc,"button","gdl-load-more-activity");
     up.type="button";up.textContent=__taigaRecompText("update");
     up.addEventListener("click",function(ev){ev.preventDefault();ev.stopPropagation();__taigaRecompUpdate(up,ctx);});
     body.appendChild(up);
    }
    card.appendChild(body);
    card.addEventListener("click",function(ev){
     if(ev.target&&ev.target.closest&&ev.target.closest("button"))return;
     ev.preventDefault();ev.stopPropagation();
     var open=body.style.display==="none";
     body.style.display=open?"block":"none";
     card.style.height=open?"auto":"";
     card.style.maxHeight=open?"none":"";
    });
    day.appendChild(card);
    frag.appendChild(day);
   }
   if(data.repo){
    var row=Ft(doc,"div","gdl-load-more-row");
    row.setAttribute("data-taiga-recomp-news","");
    var more=Ft(doc,"button","gdl-load-more-activity");
    more.type="button";more.textContent=__taigaRecompText("all");
    more.setAttribute("data-gdl-open-url","https://github.com/"+data.repo+"/releases");
    row.appendChild(more);
    frag.appendChild(row);
   }
   feed.insertBefore(frag,feed.firstChild);
  };
  var idle=function(fn){if(typeof requestIdleCallback==="function")return requestIdleCallback(fn,{timeout:600});return setTimeout(fn,0);};
  var paintSoon=function(data){idle(function(){paint(data);});};
  var hit=cache[ctx.shortcutAppId];
  if(hit&&Date.now()-hit.at<300000){paintSoon(hit.data);return;}
  (0,ve.callable)("dante_recomp_releases")({shortcut_app_id:ctx.shortcutAppId}).then(function(res){
   var data=null;
   try{data=JSON.parse(res||"{}");}catch(_){return;}
   if(!data||!data.releases||!data.releases.length)return;
   cache[ctx.shortcutAppId]={at:Date.now(),data:data};
   paintSoon(data);
  }).catch(function(){});
 }catch(_){}
}
async function __taigaRecompUpdate(btn,ctx){
 if(!ctx||btn.disabled)return;
 btn.disabled=true;var label=btn.textContent;btn.textContent="…";
 try{
  await (0,ve.callable)("dante_recomp_update")({shortcut_app_id:ctx.shortcutAppId});
  var poll=async function(){
   var job=null;
   try{job=JSON.parse(await (0,ve.callable)("dante_recomp_job")({shortcut_app_id:ctx.shortcutAppId})||"{}");}catch(_){}
   if(job&&["resolving","downloading","extracting"].includes(job.status)){btn.textContent=job.percent?job.percent+"%":"…";setTimeout(poll,1500);return;}
   btn.textContent=__taigaRecompText("updated");
  };
  setTimeout(poll,1200);
 }catch(_){btn.disabled=false;btn.textContent=label;}
}
`;;

// Native achievement hover for the summary icons (port of the steam-store-helper
// profile tooltip): Steam's own popover classes and layout, metadata from the
// data-taiga-ach-* attributes the summary renderer stamps on each icon.
const ACH_HOVER_JS = `
function __taigaAchDate(sec){var d=new Date(sec*1000);if(isNaN(d.getTime()))return"";try{var f=new Intl.DateTimeFormat(void 0,{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"}).format(d);return f.replace(/\s*(AM|PM|a\.m\.|p\.m\.)$/i,"")}catch(_){return""}}
function __taigaAchTip(doc,slot){var tip=doc.getElementById("taiga-ach-tip");if(tip){if(!String(tip.className).includes("AchievementTooltip")){tip.className="_3vg1vYU7iTWqONciv9cuJN HoverPosition _1Ye_0niF2UqB8uQTbm8B6B Ready _3gaFkyJJveAf0h3zzI-l0C AchievementTooltip";tip.removeAttribute("popover");tip.setAttribute("popover","manual");tip.style.cssText="position:fixed;left:0;top:0;right:auto;bottom:auto;margin:0;outline:none;z-index:2147483647;display:none;";}}else{tip=doc.createElement("div");tip.id="taiga-ach-tip";tip.setAttribute("popover","manual");tip.className="_3vg1vYU7iTWqONciv9cuJN HoverPosition _1Ye_0niF2UqB8uQTbm8B6B Ready _3gaFkyJJveAf0h3zzI-l0C AchievementTooltip";tip.style.cssText="position:fixed;left:0;top:0;right:auto;bottom:auto;margin:0;outline:none;z-index:2147483647;display:none;";doc.body.appendChild(tip);}
// Native HoverPosition portal scope vars (measured: 384px card, 96px icon, tinted background).
tip.setAttribute("popover","manual");tip.style.width="384px";tip.style.boxSizing="border-box";tip.style.border="none";tip.style.padding="0";tip.style.background="transparent";tip.style.opacity="0";tip.style.transition="opacity .12s ease";tip.style.setProperty("--icon-size","96px");
var bg="rgb(61, 68, 80)",el=slot;for(var i=0;el&&i<10;i++){var v="";try{v=doc.defaultView.getComputedStyle(el).getPropertyValue("--background")}catch(_){}if(v&&v.trim()){bg=v.trim();break}el=el.parentElement}
tip.style.setProperty("--background",bg);return tip}
function __taigaAchFill(doc,tip,slot){
 var img=slot.querySelector("img"),src=img?(img.getAttribute("src")||""):"";
 var name=slot.getAttribute("data-taiga-ach-name")||"",desc=slot.getAttribute("data-taiga-ach-desc")||"";
 var unlock=Number(slot.getAttribute("data-taiga-ach-unlock"))||0,pctRaw=slot.getAttribute("data-taiga-ach-pct"),pct=pctRaw===""||pctRaw==null?null:Number(pctRaw);
 tip.textContent="";tip.style.pointerEvents="none";
 var mk=function(tag,cls){var e=doc.createElement(tag);if(cls)e.className=cls;return e};
 var rare=pct!=null&&isFinite(pct)&&pct<10;
 // Same structure Steam renders for its own achievement tooltip (captured
 // from this build): native classes paint it, no old Taiga tooltip markup.
 // Native rare glow, exactly the library markup: overlay before the image
 // plus Steam's class on the image. Explicit 96px box so the icon cannot
 // grow to its natural size and get clipped by the tooltip container.
 var icon=function(){
  var w=mk("div","dc7pWlMQLmU-");w.style.cssText="width:96px;height:96px;flex:0 0 auto;position:relative;";
  if(rare){var ov=mk("div","pZot2CAG0rQ-"),mid=mk("div","tzerkVxSWek-");mid.appendChild(mk("div","rl2nPtOHt2k-"));ov.appendChild(mid);w.appendChild(ov);}
  var im=mk("img","CK7wluN09Eo-"+(rare?" HTU-WDYrxMw-":""));im.setAttribute("loading","lazy");im.style.cssText="width:100%;height:100%;object-fit:cover;display:block";if(src)im.setAttribute("src",src);
  w.appendChild(im);return w;
 };
 var root=mk("div","GHgOdVtfrgI- Bj8vGJI7AGo- _2KGKjN-sgQI- PmISXgz3FoQ-");root.style.cssText="--background: var(--color-dull-8); --direction: column; --icon-size: 96px;";
 var row=mk("div","icJTR-r-wDw- BfBoDdNJ2hc- _6EO-B9227bY- Bj8vGJI7AGo- oln6i1TGpO0- PmISXgz3FoQ-");row.style.cssText="--min-width: calc(4 * var(--icon-size)); --max-width: calc(4 * var(--icon-size)); --direction: row; --gap: var(--spacing-3);";
 row.appendChild(icon());
 var txt=mk("div","xuzc3QDXAUA- Bj8vGJI7AGo- _2AVS3LuARvU- oln6i1TGpO0- PmISXgz3FoQ-");txt.style.cssText="--flex-grow: 1; --direction: column; --justify: start; --gap: var(--spacing-3);position:relative;z-index:1;";
 var nm=mk("span","RIS7imY3rYQ- oDEFTUumdv8-");nm.style.setProperty("--text-color","var(--color-text-body-title)");nm.textContent=name;
 var ds=mk("span","oDEFTUumdv8-");ds.style.setProperty("--text-color","var(--color-text-body-subtitle)");ds.textContent=desc;
 txt.appendChild(nm);txt.appendChild(ds);row.appendChild(txt);root.appendChild(row);
 if(unlock>0||pct!=null&&isFinite(pct)){
  var foot=mk("div","icJTR-r-wDw- Bj8vGJI7AGo- oln6i1TGpO0- okfAhWg-xsA- PmISXgz3FoQ-");foot.style.cssText="--direction: column; --gap: var(--spacing-2);position:relative;z-index:1;";
  if(unlock>0){var s1=mk("span","oDEFTUumdv8-");s1.style.setProperty("--text-color","var(--color-text-body-subtitle)");s1.textContent=v("unlocked_on","Unlocked {date}",{date:__taigaAchDate(unlock)});foot.appendChild(s1);}
  if(pct!=null&&isFinite(pct)){var s2=mk("span","oDEFTUumdv8-");s2.style.setProperty("--text-color","var(--color-text-body-subtitle)");if(rare)s2.style.setProperty("--text-color","var(--color-amber-10)");s2.textContent=pct.toFixed(1)+"% "+v("players_have_achievement","of players have this achievement");foot.appendChild(s2);}
  root.appendChild(foot);
 }
 tip.appendChild(root);
}
function __taigaAchShow(doc,tip,slot){var wasHidden=tip.style.display!=="block";tip.style.display="block";try{if(!tip.matches(":popover-open"))tip.showPopover()}catch(_){}var r=slot.getBoundingClientRect(),h=tip.getBoundingClientRect().height||160,w=tip.getBoundingClientRect().width||384,x=Math.round(r.left+r.width/2-w/2),y=Math.round(r.bottom+8);if(y+h>doc.documentElement.clientHeight-8)y=Math.round(r.top-h-8);if(y<8)y=8;if(x<8)x=8;var mx=doc.documentElement.clientWidth-w-8;if(x>mx)x=Math.max(8,mx);tip.style.transform="translate("+x+"px, "+y+"px)";if(wasHidden){tip.style.opacity="0";void tip.offsetWidth;tip.style.opacity="1"}else{tip.style.opacity="1"}}
function __taigaAchHide(tip){tip.style.opacity="0";try{tip.hidePopover()}catch(_){}tip.style.display="none"}
function __taigaAchHover(doc){
 try{
  if(!doc||!doc.body||doc.__taigaAchHoverWired)return;doc.__taigaAchHoverWired=true;
  var tip=null,active=null,pending=null,showTimer=null,hideTimer=null,lastX=0,lastY=0;
  var cancelShow=function(){if(showTimer){clearTimeout(showTimer);showTimer=null}pending=null};
  var cancelHide=function(){if(hideTimer){clearTimeout(hideTimer);hideTimer=null}};
  var doHide=function(){cancelShow();cancelHide();active=null;if(tip){var t=tip;__taigaAchHideFade(t);}};
  var scheduleHide=function(){cancelShow();cancelHide();hideTimer=setTimeout(function(){hideTimer=null;var over=false;try{over=!!doc.querySelector("[data-taiga-ach-icon]:hover")||(tip&&tip.matches(":hover"))}catch(_){}if(!over)doHide()},120)};
  var showNow=function(s){cancelHide();tip=__taigaAchTip(doc,s);active=s;__taigaAchFill(doc,tip,s);__taigaAchShow(doc,tip,s)};
  var onHover=function(ev){
   var t=ev.target;if(!t||!t.closest)return;lastX=ev.clientX||lastX;lastY=ev.clientY||lastY;
   if(tip&&tip.contains(t)){cancelShow();cancelHide();if(tip.style.display==="block")tip.style.opacity="1";return;}
   var s=t.closest("[data-taiga-ach-icon]");
   if(s&&doc.contains(s)){
    if(s===active&&tip&&tip.style.display==="block"){cancelShow();cancelHide();tip.style.opacity="1";return;}
    if(s===pending)return;
    cancelShow();cancelHide();pending=s;
    var visible=tip&&tip.style.display==="block"&&s!==active;
    // Moving between icons: fade the old one out, then fade the new one in,
    // like the native tooltip does.
    if(visible){cancelShow();tip.style.opacity="0";pending=s;showTimer=setTimeout(function(){showTimer=null;var ps=pending;pending=null;if(ps&&doc.contains(ps))showNow(ps)},180);return;}
    var delay=420;
    showTimer=setTimeout(function(){showTimer=null;var ps=pending;pending=null;if(ps&&!doc.contains(ps)){try{var el=doc.elementFromPoint(lastX,lastY);ps=el&&el.closest?el.closest("[data-taiga-ach-icon]"):null}catch(_){}}if(ps&&doc.contains(ps))showNow(ps)},delay);
    return;
   }
   scheduleHide();
  };
  doc.addEventListener("pointerover",onHover);
  doc.addEventListener("pointermove",onHover);
  doc.addEventListener("pointerout",function(ev){
   var rel=ev.relatedTarget;
   if(rel&&(tip&&tip.contains(rel)))return;
   if(rel&&rel.closest&&rel.closest("[data-taiga-ach-icon]")){cancelHide();return;}
   scheduleHide();
  });
  doc.addEventListener("pointerleave",function(){scheduleHide()});
  doc.addEventListener("scroll",function(){doHide()},true);
 }catch(_){}
}
function __taigaAchHideFade(tip){tip.style.opacity="0";setTimeout(function(){try{tip.hidePopover()}catch(_){}tip.style.display="none"},260)}
`;

// Layout-only styles for the GDL link bar. The bar itself now emits Steam's
// native links markup so themes can paint it; this only keeps the flex layout,
// overflow menu behaviour and the settled gate functional.
const PRIMARY_LINKS_CSS = `
		#gdl-link-bar:not([data-gdl-links-settled="1"]) {
			visibility: hidden !important;
			opacity: 0 !important;
			pointer-events: none !important;
		}
		#gdl-link-bar {
			margin: 11px 20px var(--gdl-native-links-bottom-gap, 36px) 20px !important;
			width: calc(100% - 40px) !important;
			box-sizing: border-box !important;
			position: relative !important;
			display: block !important;
			min-width: 0 !important;
			min-height: 0 !important;
			max-height: none !important;
			height: auto !important;
			padding: 0 !important;
			gap: 0 !important;
			overflow: visible !important;
			flex: 0 0 auto !important;
			container-type: inline-size !important;
			scrollbar-width: none !important;
		}
		#gdl-link-bar::-webkit-scrollbar { display: none !important; }
		#gdl-link-bar > .Panel,
		#gdl-link-bar .Links.Panel {
			display: flex !important;
			flex-wrap: wrap !important;
			align-items: center !important;
			gap: 8px !important;
			width: auto !important;
			min-width: 0 !important;
			box-sizing: border-box !important;
		}
		#gdl-link-bar .gdl-link-bar-fallback { display: contents !important; }
		#gdl-link-bar .gdl-primary-link {
			position: relative !important;
			left: auto !important;
			top: auto !important;
			display: inline-flex !important;
			align-items: center !important;
			min-width: 0 !important;
			cursor: pointer !important;
		}
		#gdl-link-bar .gdl-primary-link > [role="link"] {
			display: flex !important;
			align-items: center !important;
			justify-content: center !important;
			cursor: pointer !important;
			text-decoration: none !important;
			user-select: none !important;
		}
		#gdl-link-bar .gdl-primary-more { display:none;position:relative;margin-left:auto;flex:0 0 34px;min-width:34px;max-width:34px;z-index:4; }
		#gdl-link-bar .gdl-primary-more summary { list-style:none;display:flex;align-items:center;justify-content:center;width:34px;height:26px;font-size:18px;letter-spacing:1px;cursor:pointer;user-select:none; }
		#gdl-link-bar .gdl-primary-more summary::-webkit-details-marker { display:none; }
		#gdl-link-bar .gdl-primary-more-menu { position:fixed;inset:auto;margin:0;min-width:115px;padding:4px 0;background:#3d4450;border:0;border-radius:0;box-shadow:0 5px 12px rgba(0,0,0,.5);width:max-content;box-sizing:border-box; }
		#gdl-link-bar .gdl-primary-overflow-link { display:block;padding:8px 16px;color:#dcdedf;text-decoration:none;font-size:14px;line-height:18px;white-space:nowrap;box-sizing:border-box; }
		#gdl-link-bar .gdl-primary-overflow-link:hover,
		#gdl-link-bar .gdl-primary-overflow-link:focus-visible { color:#fff;background:#4b5361;outline:none; }
	`;

// Only the collapse/expand animation and the custom feature-row geometry are
// kept here. The game-info panel now always emits Steam's native game info
// classes, so Steam's own stylesheet and the active theme own its paint.
const INFO_PANEL_CSS = `
		[data-gdl-game-info-button="1"] { cursor:pointer;pointer-events:auto !important;position:relative !important;z-index:33 !important;display:flex !important;align-items:center !important;justify-content:center !important;visibility:visible !important;opacity:1 !important;flex:0 0 auto !important; }
		[data-gdl-game-info-button="1"] svg.SVGIcon_Arrow,
		[data-gdl-game-info-button="1"] .gdl-scroll-top-icon { width: 16px; height: 16px; }
		#gdl-game-info-panel {
			transition: height 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.28s ease-in-out, transform 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
			overflow: hidden !important;
			box-sizing: border-box !important;
		}
		#gdl-game-info-panel.gdl-info-collapsed {
			height: 0px !important;
			max-height: 0px !important;
			opacity: 0 !important;
			pointer-events: none !important;
			padding-top: 0 !important;
			padding-bottom: 0 !important;
			margin-top: 0 !important;
			margin-bottom: 0 !important;
		}
		#gdl-game-info-panel.gdl-info-collapsing {
			pointer-events: none !important;
			overflow: hidden !important;
		}
		#gdl-game-info-panel.gdl-info-expanded {
			opacity: 1;
			pointer-events: auto !important;
		}
		#gdl-game-info-panel .gdl-info-portrait { overflow: hidden; }
		#gdl-game-info-panel .gdl-info-portrait img { width: 100%; height: 100%; object-fit: cover; display: block; }
		#gdl-game-info-panel .gdl-info-associations { display: flex !important; flex-direction: column !important; gap: 8px !important; }
		#gdl-game-info-panel .gdl-info-feature { display: flex; flex-flow: row; height: 24px; align-items: center; width: 100%; }
		#gdl-game-info-panel .gdl-info-feature svg,
		#gdl-game-info-panel .gdl-info-feature img,
		#gdl-game-info-panel .gdl-info-feature .gdl-feature-icon { box-sizing: border-box; width: 32px; height: 32px; padding: 6px 0; opacity: .5; flex: 0 0 32px; object-fit: contain; }
		#gdl-game-info-panel .gdl-info-feature span { font-size: 13px; margin-inline-start: 5px; line-height: 24px; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
	`;

const qfReplacement = 'function qf(e){zt(e,"gdl-primary-links-styles",' + JSON.stringify(PRIMARY_LINKS_CSS) + ')}';
const ilReplacement = 'function IL(e){zt(e,"gdl-info-panel-styles",' + JSON.stringify(INFO_PANEL_CSS) + ')}';

const PATCHES = [
  {
    // Achievement hover tooltip: define it at module scope (this anchor is
    // top-level) so any nested code can call it, and expose it on window for
    // the modal, which opens long before the game-page update cycle runs.
    name: 'achievement hover tooltip',
    find: 'var FL=24;',
    replace: 'var FL=24;' + ACH_HOVER_JS + 'try{window.__taigaAchHover=__taigaAchHover}catch(_){}',
  },
  {
    name: 'native install button look',
    find: 'o&&(o.style.cssText="display:flex;align-items:stretch;height:52px;"),t.style.cssText="display:flex;align-items:center;gap:12px;padding:0 28px 0 22px;background:linear-gradient(to right,#47bfff 5%,#1a44c2 60%);color:#fff;font-size:22px;font-weight:500;letter-spacing:.03em;text-transform:uppercase;cursor:pointer;border-radius:2px 0 0 2px;";for(let s of Array.from(t.querySelectorAll(":scope > svg")))s.style.width="26px",s.style.height="26px",s.style.fill="currentColor";if(r){r.style.cssText="display:flex;align-items:center;justify-content:center;width:36px;background:#1a44c2;border-left:1px solid rgba(255,255,255,.25);cursor:pointer;border-radius:0 2px 2px 0;";let s=r.querySelector("svg");s&&(s.style.width="12px",s.style.height="12px")}',
    replace: 'o&&(o.className="-hiWGIFEsJs- _9gONNZuvStI- Panel",o.style.cssText="display:flex;align-items:stretch;");if(t.dataset.taigaAct==="start"||t.dataset.taigaAct==="pause"){var lb=t.querySelector("._33cnXIqTRgRr49_FNXIHj6"),ic=t.querySelector("svg"),txt=lb?lb.textContent:(t.dataset.taigaAct==="start"?Fe("install"):Fe("pause"));t.className="KdVXoRuMVqo- ucMtLnTJ6s4- Focusable";t.removeAttribute("style");t.style.minWidth="164px";t.style.flex="1 1 auto";t.innerHTML=(ic?ic.outerHTML:"")+\'<div class="YlC8r-Sh-6g-">\'+txt+\'</div>\';var sv=t.querySelector("svg");sv&&(sv.style.fill="currentColor");}if(r){r.className="HAmKIz4fv-I- ucMtLnTJ6s4- Focusable";r.style.cssText="display:flex;align-items:center;justify-content:center;align-self:stretch;border-left:1px solid rgba(0,0,0,.18)";let s=r.querySelector("svg");s&&(s.style.width="12px",s.style.height="12px")}',
  },
  {
    // The English table shipped a hashed class in place of the word
    // "Downloading", so the play bar read "Q-xJecbcT9g-". Replace only the
    // text entry, never the class of the same name.
    name: 'downloading label',
    find: 'downloading:"Q-xJecbcT9g-"',
    replace: 'downloading:"Downloading"',
  },
  {
    // Rebuilding the whole install block every 0.1% tears the button while it
    // repaints; one rebuild per whole percent is smooth and still exact for a
    // 4px bar.
    name: 'progress rebuild step',
    find: 'N=[n.state,n.phase,Math.round(p*10),n.store,n.error,n.errorCode,n.sizeBytes||0,Ht()].join("|")',
    replace: 'N=[n.state,n.phase,Math.round(p),n.store,n.error,n.errorCode,n.sizeBytes||0,Ht()].join("|")',
  },
  {
    // Community activity scraping for a Non-Steam shortcut can only fail (no
    // steamcommunity.com/app/<id> page exists). Skip it entirely when a
    // shortcutAppId is present, leaving the local backend activity path intact.
    name: 'skip community scrape for shortcuts',
    find: 'async function B8(e,t){try{let n=R8(),i=await N2(e,n);',
    replace: 'async function B8(e,t){try{if(on().getCurrentInjectedShortcutAppId())return[];let n=R8(),i=await N2(e,n);',
  },
  {
    // With no activity to show, the bundle retried the whole loader every 5 s
    // for the selected game, re-running the failed fetches forever. Use the
    // 5-minute cooldown instead (j_ default) - the local bridge still pushes
    // fresh activity when it exists.
    name: 'activity empty retry throttle',
    find: 'O_(t,5e3),k("Activity: no renderable events for "+t)',
    replace: 'O_(t),k("Activity: no renderable events for "+t)',
  },
  {
    // Linked-achievements refresh polled every 5 s and re-ran on every DOM
    // mutation (180 ms debounce), competing with Steam's React render right
    // after a game click. Both are background refreshes: slow them down.
    name: 'achievements refresh poll throttle',
    find: 'l.timer===null&&(l.timer=window.setInterval(()=>{m()},5e3)),m()',
    replace: 'l.timer===null&&(l.timer=window.setInterval(()=>{m()},15e3)),m()',
  },
  {
    name: 'achievements refresh debounce',
    find: 'l.syncTimer=window.setTimeout(()=>{l.syncTimer=null,g()},180)',
    replace: 'l.syncTimer=window.setTimeout(()=>{l.syncTimer=null,g()},600)',
  },
  {
    // size-on-disk (steam-store-helper) writes its own stat in the same
    // GameStatsSection. Those writes are not NGL's business: treating them as
    // external scheduled a bridge fetch + sidebar/playbar render every 180 ms,
    // which the extension's healer answered by rewriting the stat - an endless
    // loop that pegged the renderer. Ignore mutations inside that stat.
    name: 'ignore size-on-disk mutations',
    find: '[id^="gdl-"], [data-gdl-playbar-achievements], [data-gdl-cloud-status], [data-gdl-playtime], [data-gdl-game-info-button]',
    replace: '[id^="gdl-"], [data-gdl-playbar-achievements], [data-gdl-cloud-status], [data-gdl-playtime], [data-gdl-game-info-button], #luma-ssh-size-on-disk',
  },
  {
    // The old code bails out as soon as the control already has any background,
    // which is always true now that it carries Steam's generic button class, so
    // the native classes above would never be copied. Drop the guard.
    name: 'always mirror native classes',
    find: 'let i=n.getComputedStyle(t);if(i.backgroundImage!=="none"||i.backgroundColor&&i.backgroundColor!=="rgba(0, 0, 0, 0)"&&i.backgroundColor!=="transparent")return;let o=e.querySelector(".Panel"),r=e.querySelector(\'[data-taiga-act="menu"]\');',
    replace: 'let i=n.getComputedStyle(t);let o=e.querySelector(".Panel"),r=e.querySelector(\'[data-taiga-act="menu"]\');',
  },
  {
    // Install-options menu: Taiga drew a flat grey box. Use the same classes
    // Steam's own context menus use (verified against the live menu markup),
    // which are already styled by the client stylesheet.
    name: 'native install menu panel',
    find: 'min-width:240px;background:#3d4450;box-shadow:0 8px 24px rgba(0,0,0,.55);padding:4px 0;font-size:14px;color:#dcdedf;',
    replace: 'min-width:240px;background:rgba(16,19,30,.9);border:1px solid rgba(255,255,255,.1);border-radius:12px;box-shadow:rgba(0,0,0,.75) 0 30px 60px -22px;padding:4px;font-size:13px;color:#eef1f8;',
  },
  {
    name: 'native install menu items',
    find: 'class="Focusable" data-taiga-menu-act="${c}" style="padding:9px 16px;cursor:pointer;white-space:nowrap;"',
    replace: 'class="_2jXHP0742MyApMUVUM8IFn MenuItem _2uiDecKkKjAq7nimy3uLhG Item _1n7Wloe5jZ6fSuvV18NNWI contextMenuItem Focusable" data-taiga-menu-act="${c}" style="cursor:pointer;white-space:nowrap;"',
  },
  {
    name: 'install menu hover colours',
    find: 'c.style.background="#dcdedf",c.style.color="#3d4450"',
    replace: 'c.style.background="rgba(255,255,255,.08)",c.style.color="#fff"',
  },
  {
    // Legacy achievements modal stylesheet (hardcoded colors, backdrop blur,
    // fixed geometry). The modal now uses native Steam classes; stop injecting it.
    name: 'disable legacy achievements modal styles',
    pattern: /function yo\(e\)\{ol\(e,"gdl-achievement-modal-style",`[\s\S]*?`\)\}/,
    replace: 'function yo(e){}',
  },
  {
    name: 'native achievements summary',
    pattern: /function Lg\(e,t=6,n\)\{[\s\S]*?\}(?=function b6\()/,
    replace: achSummaryWithRibbon.trim(),
  },
  {
    // Measure the rendered native grid (ResizeObserver + computed
    // grid-template-columns) instead of the old fixed-width gdl-la-* rows.
    name: 'native achievements summary resize',
    find: 'function qd(e,t){let n=Od.get(e);n&&n(),Od.set(e,b6(e,t))}',
    replace: 'function qd(e,t){let n=Od.get(e);n&&n(),Od.set(e,__taigaAchFit(e))}',
  },
  {
    // Steam games already render their own native Achievements section.
    // Never draw Dante's clone on top of it - only paint where Steam has
    // nothing (non-Steam shortcuts), which is what Dante exists for.
    name: 'skip clone when native achievements section present',
    find: 'function Aa(e,t){if(!t||t.total<=0)return;let n=e.getElementById("gdl-achievements-section");if(!n)return;',
    replace: 'function Aa(e,t){try{var _pg=Tt(e);if(_pg&&_pg.shortcutAppId&&typeof __taigaPostGameSection==="function")__taigaPostGameSection(e,{doc:e,shortcutAppId:_pg.shortcutAppId,steamAppId:_pg.steamAppId});}catch(_){}if(!t||t.total<=0)return;try{if([...e.querySelectorAll("span,div")].some(x=>!x.closest(\'[id^="gdl-"]\')&&/You.ve unlocked \\d+ \\/ \\d+|Pinned Achievements \\(\\d+\\)|Has desbloqueado \\d+ \\/ \\d+|Logros fijados \\(\\d+\\)|Você desbloqueou \\d+ \\/ \\d+|Vous avez débloqué \\d+ \\/ \\d+|Du hast \\d+ von \\d+/i.test(x.textContent||""))){e.getElementById("gdl-achievements-section")?.remove();return;}}catch(_){}let n=e.getElementById("gdl-achievements-section");if(!n)return;',
  },
  {
    // Full achievements page: same idea for the modal opened by the summary.
    // The markup was captured from the client's own achievements page; the
    // modal keeps the existing data loading and lifecycle.
    name: 'native achievements page',
    pattern: /async function wa\(e,t\)\{[\s\S]*?(?=var U_=new WeakMap;)/,
    replace: 'const __TAIGA_ACH_T__=' + JSON.stringify(achTemplate) + ';\n' + achModal.trim(),
  },
  {
    // Recomp release history: runs after the extras sections are painted, so
    // the new section lands right before "End of activity".
    name: 'recomp release history',
    find: 'let d=rx(c.shortcutAppId);dx(c,d),d&&ux(c)}',
    replace: 'let d=rx(c.shortcutAppId);dx(c,d),d&&ux(c);__taigaRecompSection(e,c);__taigaAchHover(e);__taigaPostGameSection(e,c)}' + RECOMP_NEWS + postGameJs,
  },
  {
    // Uninstall feedback for steam-store-helper: exposes window.__taigaUninstallUI
    // so the extension can flip the Play button into an "Uninstalling…" state while
    // the files are being removed, then drop the cached install state and force a
    // re-render — the server now answers "none" and the button becomes Install.
    // Space-required stat: the bundle only renders it for Epic; recomp
    // placeholders carry diskBytes from the catalog, so show it there too.
    name: 'recomp space required label',
    find: 'n.store==="epic"?x:y(Fe("notInstalled"))',
    replace: '(n.store==="epic"||n.store==="recomp")?x:y(Fe("notInstalled"))',
  },
  {
    name: 'recomp lazy size fetch',
    find: '!w&&n.store==="epic"&&n.state==="none"',
    replace: '!w&&(n.store==="epic"||n.store==="recomp")&&n.state==="none"',
  },
  {
    // Install dialog: the bundle's DialogContent hash is from an older Steam
    // build; use the live class so Steam/theme CSS applies instead of the
    // hardcoded TN fallback forcing its own colors.
    name: 'install modal live dialog class',
    find: '_3wtPUBfilFITcl1s4u6A7T',
    replace: '_3wtPUBfiFITcl4u6A7T InstallRequestModal',
  },
  {
    name: 'install modal theme-aware fallback',
    find: '[data-taiga-modal] .DialogContent{background:radial-gradient(circle at top left,rgba(74,81,92,.4) 0%,rgba(75,81,92,0) 60%),#25282e;color:#dcdedf;padding:28px 30px 24px;',
    replace: '[data-taiga-modal] .DialogContent{background:var(--gd-glass,#25282e);color:#dcdedf;padding:24px;box-sizing:border-box;',
  },
  {
    // Always inject the fallback sheet (now var()-based) instead of only when
    // the live class misses every style — theme vars stay readable either way.
    name: 'install modal always themed style',
    find: '&&/rgba\\(0, 0, 0, 0\\)|transparent/.test(b.getComputedStyle(y).backgroundColor)&&b.getComputedStyle(y).backgroundImage==="none"',
    replace: '',
  },
  {
    // Install dialog gate: the bundle only opens the Steam-like install
    // window for Epic; recomp entries use the same dialog (drives/size come
    // from installInfo on the server).
    name: 'recomp install dialog gate',
    find: 'O==="start"&&n.store==="epic"&&n.method!=="launcher"',
    replace: 'O==="start"&&(n.store==="epic"||n.store==="recomp")&&n.method!=="launcher"',
  },
  {
    // Let the live DialogButton.Primary styles (and themes) win over TN's
    // hardcoded gradient.
    name: 'install modal native primary button',
    find: '[data-taiga-modal] .DialogButton.Primary{background:linear-gradient(to right,#47bfff 5%,#1a44c2 60%)}',
    replace: '',
  },
  {
    // Native FolderOption row (measured in Steam's own install dialog):
    // padding 12px 16px, margin 4px 0, ~46px tall — TN's 56px/20px font row
    // looked oversized next to it.
    name: 'install modal native drive row size',
    find: '[data-taiga-modal] .Oo5JPcEk_erKEYAzYp2nY{display:flex;align-items:center;gap:14px;padding:0 20px;height:56px;margin-top:6px;background:#3d4450;cursor:pointer;font-size:20px}',
    replace: '[data-taiga-modal] .Oo5JPcEk_erKEYAzYp2nY{display:flex;align-items:center;gap:14px;padding:12px 16px;margin:4px 0;background:#3d4450;cursor:pointer;font-size:16px}',
  },
  {
    // Native DialogButton (measured): 200x32, 14px Motiva Sans,
    // padding 0 12px, margin 2px 0 — TN's 250x40/16px was too big.
    name: 'install modal native button size',
    find: '[data-taiga-modal] .DialogButton{min-width:250px;height:40px;border:none;color:#fff;font-size:16px;background:#3d4450;cursor:pointer}',
    replace: '[data-taiga-modal] .DialogButton{min-width:200px;height:32px;border:none;color:#fff;font-size:14px;padding:0 12px;margin:2px 0;background:#3d4450;cursor:pointer}',
  },
  {
    // Shortcut checkboxes are unchecked by default in the native dialog;
    // TN pre-checked both.
    name: 'install modal shortcuts unchecked by default',
    find: 'r=!0,s=!0,',
    replace: 'r=!1,s=!1,',
  },
  {
    name: 'install modal themed selected drive',
    find: '[data-taiga-modal] .gkgG-dWgjpwS_aqlcMNTM{background:#1a9fff;color:#fff}',
    replace: '[data-taiga-modal] .gkgG-dWgjpwS_aqlcMNTM{background:var(--color-blue-9,#1a9fff);color:#fff}',
  },
  {
    // Stale "installed" cache deadlock: UL() short-circuits on ic's cached
    // value and never refetches, so a game uninstalled outside the page
    // (Manage menu on another surface, Recomp page, API) keeps showing the
    // native Play button forever. Expire an old "installed" entry so Yf
    // refetches the real state (gN has the same 2.5s TTL).
    name: 'stale installed cache refetch',
    find: 'let n=ic.get(t)?.value||ea.get(t);return n.state==="installed"?(Wf(e),0):(OL(e,t,n),t)',
    replace: 'let icE=ic.get(t);if(icE?.value?.state==="installed"&&Date.now()-icE.at>2500)return t;let n=icE?.value||ea.get(t);return n.state==="installed"?(Wf(e),0):(OL(e,t,n),t)',
  },
  {
    // The ids list (ea) that gates UL() only refreshed every 60s, so after
    // an uninstall the page kept the native Play button for up to a minute
    // (longer if a qL fetch failed). Refresh it every 5s instead: ids() is
    // a cheap local computation on the server.
    name: 'install ids refresh interval Yf',
    find: 'Date.now()-Jf>6e4&&await qL()',
    replace: 'Date.now()-Jf>5e3&&await qL()',
  },
  {
    name: 'install ids refresh interval tick',
    find: 'Date.now()-Jf>6e4)&&Yf()',
    replace: 'Date.now()-Jf>5e3)&&Yf()',
  },
  {
    // gc() formatted 0/undefined minutes as "1 min", so every never-played
    // game (Epic/Recomp included) showed a phantom minute of playtime.
    name: 'playtime zero formatter',
    find: 'if(!Number.isFinite(e)||e<=0)return v("playtime_minutes","{count} min",{count:1})',
    replace: 'if(!Number.isFinite(e)||e<=0)return v("playtime_minutes","{count} min",{count:0})',
  },
  {
    // yD() overwrites the native playbar label with gc(minutes): at 0 it
    // must show "-" like last-played, not a formatted minute count.
    name: 'playtime zero native label',
    find: 'o=gc(a),r=n.lastPlayedAt',
    replace: 'o=a>0?gc(a):"-",r=n.lastPlayedAt',
  },
  {
    // yD() own-stat creation: never create the playtime stat at 0 minutes.
    name: 'playtime zero own stat',
    find: 'f=!!r&&!m,S=!u;',
    replace: 'f=!!r&&!m,S=!u&&a>0;',
  },
  {
    name: 'uninstall ui hook',
    find: 'ea.set(n,i),OL(t,n,i)}catch(t){k("Taiga instalar (página): "+t)}finally{j0=!1}}}',
    replace: 'ea.set(n,i),OL(t,n,i)}catch(t){k("Taiga instalar (página): "+t)}finally{j0=!1}}}\nwindow.__taigaUninstallUI=function(e,r,o){try{var i=Number(e)>>>0,a=Uf();if(!a)return;if(r==="uninstalling"){if(pe(a)!==i)return;ea.set(i,{state:"installing",phase:"uninstalling",percent:0,store:"epic",downloadedMiB:0,totalMiB:0,speedMiB:0,eta:""});OL(a,i,ea.get(i));var s=a.querySelector("[data-taiga-install]");if(s){s.style.pointerEvents="none";var lb=s.querySelector("[data-taiga-progress] > div");lb&&(lb.textContent=(o&&o.label)||"Uninstalling…")}}else{var f=a.querySelector(\'[data-luma-uninstalling]\');if(f){var h=f.getAttribute("data-luma-uninstalling-html");h!=null&&(f.innerHTML=h),f.removeAttribute("data-luma-uninstalling"),f.removeAttribute("data-luma-uninstalling-html"),f.style.opacity="",f.style.pointerEvents=""}Wf(a),ic.delete(i),ea.delete(i),qL().then(()=>Yf(!0))}}catch(_){}};',
  },
  {
    // Install modal wrapper: TN hardcoded 684px; Steam's own dialog is
    // 548px wide (500px inner + 24px padding each side, measured live).
    name: 'install modal native width',
    find: 'width:684px;max-width:92vw',
    replace: 'width:548px;max-width:92vw',
  },
  {
    // TN fallback sheet sizes vs native (measured live in Steam's own
    // InstallRequestModal): header 22px/no underline, app row padding
    // 8px, cover 88x40, name 16px, size 12px.
    name: 'install modal sheet header size',
    find: '[data-taiga-modal] .DialogHeader{font-size:28px;font-weight:700;color:#fff;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,.12)}',
    replace: '[data-taiga-modal] .DialogHeader{font-size:22px;font-weight:700;color:#fff;padding-bottom:0;border-bottom:none}',
  },
  {
    name: 'install modal sheet app row',
    find: '[data-taiga-modal] ._3MJEANCb5PkduXTSJ6o3bq{display:flex;align-items:center;gap:20px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.12)}',
    replace: '[data-taiga-modal] ._3MJEANCb5PkduXTSJ6o3bq{display:flex;align-items:center;gap:20px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.12)}',
  },
  {
    name: 'install modal sheet cover size',
    find: '[data-taiga-modal] ._3MJEANCb5PkduXTSJ6o3bq img{height:50px;display:block}',
    // The cover wrapper carries an aspect-ratio class (padding-top:100%) and
    // collapses to 0px wide inside the flex row, so the game icon never
    // showed. Give it its intrinsic width and let the image size itself.
    replace: '[data-taiga-modal] ._3MJEANCb5PkduXTSJ6o3bq>div:first-child{width:auto!important;flex:0 0 auto!important;padding:0!important}[data-taiga-modal] ._3MJEANCb5PkduXTSJ6o3bq img{height:40px;width:auto;max-width:none;display:block;position:static!important}',
  },
  {
    name: 'install modal sheet app name size',
    find: '[data-taiga-modal] ._1_JaK7j-59AgDKQOOOJVBA{flex:1;font-size:20px;color:#dcdedf}',
    replace: '[data-taiga-modal] ._1_JaK7j-59AgDKQOOOJVBA{flex:1;font-size:16px;color:#dcdedf}',
  },
  {
    name: 'install modal sheet app size font',
    find: '[data-taiga-modal] .I_nktXyVJHrZEc6dPTTnU{font-weight:700;font-size:14px}',
    replace: '[data-taiga-modal] .I_nktXyVJHrZEc6dPTTnU{font-weight:700;font-size:12px}',
  },
  {
    // Shortcuts row: native is a tight flex row (gap 12, margin-top 12,
    // no vertical padding); TN padded it 18/26 and gapped 26.
    name: 'install modal sheet shortcuts row',
    find: '[data-taiga-modal] ._27EB_QZeH3i0zloLWPdw84{display:flex;gap:26px;padding:18px 0 26px}',
    replace: '[data-taiga-modal] ._27EB_QZeH3i0zloLWPdw84{display:flex;gap:12px;padding:0;margin-top:12px}',
  },
  {
    name: 'install modal sheet checkbox label size',
    find: '[data-taiga-modal] .DialogCheckbox_Container{display:flex;align-items:center;gap:12px;cursor:pointer;font-size:16px}',
    replace: '[data-taiga-modal] .DialogCheckbox_Container{display:flex;align-items:center;gap:12px;cursor:pointer;font-size:13px}',
  },
  {
    name: 'install modal sheet checkbox size',
    find: '[data-taiga-modal] .DialogCheckbox{width:26px;height:26px;background:#1d2128;border-radius:2px;display:flex;align-items:center;justify-content:center}[data-taiga-modal] .DialogCheckbox svg{width:22px;height:22px}',
    replace: '[data-taiga-modal] .DialogCheckbox{width:22px;height:22px;background:#1d2128;border-radius:2px;display:flex;align-items:center;justify-content:center}[data-taiga-modal] .DialogCheckbox svg{width:18px;height:18px}',
  },
  {
    name: 'install modal sheet folder header font',
    find: '[data-taiga-modal] .NtxG7ioEuQKxrtXEy57H5{display:flex;align-items:center;justify-content:space-between;text-transform:uppercase;font-weight:700;font-size:14px;margin-bottom:8px}',
    replace: '[data-taiga-modal] .NtxG7ioEuQKxrtXEy57H5{display:flex;align-items:center;justify-content:space-between;text-transform:uppercase;font-weight:700;font-size:12px;margin-bottom:8px}',
  },
  {
    name: 'install modal sheet gear button size',
    find: '[data-taiga-modal] .DialogButton._2pnPQKKjSPKgzPwlaXMqu_{min-width:0;width:38px;height:38px;padding:0;border:none;background:#3d4450;color:#fff;cursor:pointer}[data-taiga-modal] ._2pnPQKKjSPKgzPwlaXMqu_ svg{width:22px;height:22px}',
    replace: '[data-taiga-modal] .DialogButton._2pnPQKKjSPKgzPwlaXMqu_{min-width:0;width:30px;height:30px;padding:0;border:none;background:#3d4450;color:#fff;cursor:pointer}[data-taiga-modal] ._2pnPQKKjSPKgzPwlaXMqu_ svg{width:20px;height:24px}',
  },
  {
    // Footer: native buttons sit 6px below the body (DialogFooter
    // margin-top) with a 14px gap; TN pushed them down 40px.
    name: 'install modal sheet footer spacing',
    find: '[data-taiga-modal] .DialogTwoColLayout{display:flex;gap:18px;justify-content:flex-end;margin-top:40px}',
    replace: '[data-taiga-modal] .DialogFooter{margin-top:6px}[data-taiga-modal] .DialogTwoColLayout{display:flex;gap:14px;justify-content:flex-end;margin-top:0}',
  },
  {
    // Dante owns all achievement toasts now: native mode uses the shared.notify.js FIFO
    // queue (Steam NotificationStore) and custom mode uses the Dante overlay. Never let
    // the bundle queue a second notification.
    name: 'disable bundle achievement toast queue',
    find: 'd.simulation_enabled!==!0&&g2(d,t,Math.floor(n/1e3))',
    replace: '!1&&d.simulation_enabled!==!0&&g2(d,t,Math.floor(n/1e3))',
  },
  {
    name: 'disable bundle first-launch achievement replay',
    find: 'xd.get(t)!==c&&(f2(d,t),xd.set(t,c))',
    replace: 'xd.get(t)!==c&&(xd.set(t,c))',
  },
  {
    // Current Steam builds keep CClientNotificationAchievement private. shared.notify.js exposes
    // an identical wire encoder as __TAIGA_ACHIEVEMENT_PROTO__; use it when export lookup fails.
    name: 'achievement proto fallback lookup',
    find: 'return Sd||null}function ng(){if(vr&&(window.clearTimeout(vr),vr=null)',
    replace: 'return Sd||window.__TAIGA_ACHIEVEMENT_PROTO__||null}function ng(){if(vr&&(window.clearTimeout(vr),vr=null)',
  },
  {
    // Never render the bundle's fake DOM toast: native mode must use Steam's own NotificationStore
    // toast only (and custom mode is handled by Dante overlay via dante_overlay_custom).
    name: 'disable fake DOM achievement toast fallback',
    find: 'if(p2(e,t)){k(`Native achievement notification shown: ${e}/${t.name}`);return}pP();let a=await Zp(e);',
    replace: 'if(p2(e,t)){k(`Native achievement notification shown: ${e}/${t.name}`);return}return;let a=await Zp(e);',
  },
  {
    // Steam natively stacks up to 3 desktop toasts and queues the overflow. Do not expire a
    // still-queued toast just because another one arrives in the same burst.
    name: 'preserve queued native toast when next arrives',
    find: 'if(vr&&(window.clearTimeout(vr),vr=null),Tn&&(c2(Tn),h_(Tn),Tn=null),nl)',
    replace: 'if(vr&&(window.clearTimeout(vr),vr=null),Tn&&(c2(Tn),Tn=null),nl)',
  },
  {
    // Let Steam own each toast's lifetime; NGL's single 5s timer must not expire a queued toast
    // before Steam pops it from the overflow queue.
    name: 'do not expire latest toast on NGL timer',
    find: 'Tn?.notificationId===s&&(h_(Tn),c2(Tn),Tn=null),vr=null',
    replace: 'Tn?.notificationId===s&&(c2(Tn),Tn=null),vr=null',
  },
  {
    // Info button (show game details): the fallback was a 40x40 solid grey box.
    // Native (measured live) is a 32x32 icon button: padding 7, radius 4,
    // background rgba(172,178,201,.14), icon 18x18 at 50% white. Use the
    // native classes + wrapper + the client's own info glyph so the native
    // stylesheet owns it. Keeps the data attribute the GDL code relies on.
    name: 'info button pointer events',
    find: '[data-gdl-game-info-button="1"] { cursor:pointer;display:flex !important;',
    replace: '[data-gdl-game-info-button="1"] { cursor:pointer;pointer-events:auto !important;position:relative !important;z-index:33 !important;display:flex !important;',
  },
  {
    name: 'info button native look',
    find: 'S.className||(S.className=o.native?`${r.MenuButton||""}`:"gdl-info-button-fallback")',
    replace: 'S.className||(S.className=o.native?`${r.MenuButton||""}`:"_9bDYflwE-1c- Focusable")',
  },
  {
    name: 'info button native wrapper',
    find: 'S.innerHTML=`<div class="${o.native&&r.DotDotDot||""}">${J0()}</div>`',
    replace: 'S.innerHTML=`<div class="${o.native&&r.DotDotDot||"nGfNdi7nHMw-"}">${J0()}</div>`',
  },
  {
    name: 'info button native glyph',
    find: '<svg class="-eVfE6paXhA- SVGIcon_Information" viewBox="0 0 256 256" aria-hidden="true"><polyline class="I" points="86.883,110.957 152.894,110.957 152.894,181.406 177.117,181.406 177.117,202.485 86.883,202.485 86.883,181.775 109.441,181.775 109.441,130.372 86.883,130.372 "></polyline><circle class="I" cx="128.47" cy="67.607" r="25.517"></circle><circle fill="none" stroke="#000000" stroke-width="14" stroke-miterlimit="10" cx="128" cy="128" r="116.833"></circle></svg>',
    replace: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none" class="tMwH4OMRDHk-" style="width:18px;height:18px;display:block;color:rgba(255,255,255,.5)"><path fill-rule="evenodd" clip-rule="evenodd" d="M18 3C15.0333 3 12.1332 3.87973 9.66645 5.52796C7.19971 7.17618 5.27712 9.51886 4.14181 12.2597C3.00649 15.0006 2.70944 18.0166 3.28822 20.9264C3.867 23.8361 5.29561 26.5088 7.3934 28.6066C9.49119 30.7044 12.1639 32.133 15.0736 32.7118C17.9834 33.2906 20.9994 32.9935 23.7402 31.8582C26.4811 30.7229 28.8238 28.8003 30.472 26.3336C32.1203 23.8668 33 20.9667 33 18C33 16.0302 32.612 14.0796 31.8582 12.2597C31.1044 10.4399 29.9995 8.78628 28.6066 7.3934C27.2137 6.00052 25.5601 4.89563 23.7402 4.14181C21.9204 3.38799 19.9698 3 18 3ZM20.5 26H15.5V16H20.5V26ZM18 14C17.4067 14 16.8266 13.8241 16.3333 13.4944C15.8399 13.1648 15.4554 12.6962 15.2284 12.1481C15.0013 11.5999 14.9419 10.9967 15.0576 10.4147C15.1734 9.83279 15.4591 9.29824 15.8787 8.87868C16.2982 8.45912 16.8328 8.1734 17.4147 8.05764C17.9967 7.94189 18.5999 8.0013 19.148 8.22836C19.6962 8.45542 20.1648 8.83994 20.4944 9.33329C20.8241 9.82664 21 10.4067 21 11C21 11.7956 20.6839 12.5587 20.1213 13.1213C19.5587 13.6839 18.7956 14 18 14Z" fill="currentColor"></path></svg>',
  },
  {
    // Steam ESM (sem webpack): captureRuntime abandonava documentos explícitos
    // (popups) porque só havia fallback do Millennium para a janela do próprio
    // plugin. O registry ESM do host do Dante é a única fonte nesses realms.
    name: 'esm explicit-doc millennium fallback',
    find: 'if(t?.defaultView===i)return!1',
    replace: 'if(t?.defaultView===i)return this.captureMillenniumFallback(a)',
  },
  {
    name: 'esm taiga host registry guard',
    find: 'captureMillenniumFallback(t){if(t.document&&!this.ownsPluginRegistry(t.document.defaultView,t.document))return!1;',
    replace: 'captureMillenniumFallback(t){if(t.document&&!(typeof window<"u"&&window.__TAIGA_MILLENNIUM_API__?.__taigaHost)&&!this.ownsPluginRegistry(t.document.defaultView,t.document))return!1;',
  },
  {
    // React próprio injetado como global pelo server (steam/react*.js): os
    // documentos de popup não têm SP_REACT próprio, então Xe/Xu/Li aceitam o
    // par global do contexto compartilhado.
    name: 'esm react global fallback (Xe)',
    find: 'if($h(t.SP_REACT))return t.SP_REACT;',
    replace: 'if($h(t.SP_REACT))return t.SP_REACT;if($h(window.SP_REACT))return window.SP_REACT;',
  },
  {
    name: 'esm renderer global fallback (Xu)',
    find: 'if(t.SP_REACT===n){for(let o of[t.SP_REACTDOM,t.ReactDOM])if(i(o))return a(o)}',
    replace: 'if(t.SP_REACT===n||window.SP_REACT===n){for(let o of[t.SP_REACTDOM,t.ReactDOM,window.SP_REACTDOM])if(o&&i(o))return a(o)}',
  },
  {
    name: 'esm ui api global fallback (Li)',
    find: 'let n=t.SP_REACT===Xe(e)?t.MILLENNIUM_API:null',
    replace: 'let n=t.SP_REACT===Xe(e)||window.SP_REACT===Xe(e)?t.MILLENNIUM_API||window.MILLENNIUM_API:null',
  },
  {
    // Link bar: stop drawing a hardcoded copy and emit Steam's native links
    // markup (LinksSection > Links + LinkInner/Anchor/Link/Label) so the active
    // theme styles it like the rest of the client.
    name: 'primary links bar native classes',
    find: 'qf(e);let a=e.getElementById("gdl-link-bar"),o=a||e.createElement("div");a||(o.id="gdl-link-bar",o.className="gdl-link-bar-inner",o.dataset.gdlLinksSettled="0");',
    replace: 'qf(e);let kc=Ap()||{},ls=kc.LinksSection||"dK5e9X-GnA8-",lb=kc.LinksSectionBody||"vUFJxjNDCIM-",lk=kc.Links||"_7f4Zwi0wQiQ-",li=kc.LinkInner||"uvXRQ054wNo-",an=kc.Anchor||"BkYwzsc5k-w-",ln=kc.Link||"_3SZtknmYAk4-",tx=kc.Text||"ZoCZEWLduxk-",ld="gdl-link-bar-inner "+[ls,lb].filter(Boolean).join(" ");let a=e.getElementById("gdl-link-bar"),o=a||e.createElement("div");a||(o.id="gdl-link-bar",o.dataset.gdlLinksSettled="0");o.className=ld;',
  },
  {
    name: 'primary links native markup',
    find: 'let l=r.map(([d,u],m)=>`<a class="gdl-primary-link" data-gdl-primary-index="${m}" href="${C(u)}" data-gdl-open-url="${C(u)}">${C(d)}</a>`).join(""),c=',
    replace: 'let l=r.map(([d,u],m)=>`<div class="${li} gdl-primary-link" data-gdl-primary-index="${m}"><div role="link" tabindex="0" class="${an} Panel" data-gdl-open-url="${C(u)}" data-gdl-primary-index="${m}"><div class="${ln}"><span class="${tx}">${C(d)}</span></div></div></div>`).join(""),c=',
  },
  {
    name: 'primary links wrapped panel',
    find: 'o.innerHTML=`${l}<details class="gdl-primary-more"><summary aria-haspopup="menu" aria-expanded="false" aria-label="${C(v("more_links","More links"))}">•••</summary><div class="gdl-primary-more-menu" popover="manual" role="menu">${c}</div></details>`',
    replace: 'o.innerHTML=`<div class="${lk} Panel">${l}<details class="gdl-primary-more"><summary aria-haspopup="menu" aria-expanded="false" aria-label="${C(v("more_links","More links"))}">•••</summary><div class="gdl-primary-more-menu" popover="manual" role="menu">${c}</div></details></div>`',
  },
  {
    name: 'primary links styles minimal',
    pattern: /function qf\(e\)\{zt\(e,"gdl-primary-links-styles",`[\s\S]*?`\)\}/,
    replace: qfReplacement,
  },
  {
    name: 'primary links keyboard activation',
    find: 'o.addEventListener("scroll",l,!0);let g=0',
    replace: 'o.addEventListener("scroll",l,!0);let kb=h=>{if(h.key!=="Enter"&&h.key!==" ")return;let A=h.target?.closest?.("[data-gdl-open-url]");if(!A||!e.contains(A))return;h.preventDefault(),h.stopPropagation(),A.click()};o.addEventListener("keydown",kb,!0);let g=0',
  },
  {
    name: 'primary links keyboard cleanup',
    find: 'o.removeEventListener("scroll",l,!0),_?.disconnect()',
    replace: 'o.removeEventListener("scroll",l,!0),o.removeEventListener("keydown",kb,!0),_?.disconnect()',
  },
  {
    // Game info panel: always use the native Steam game-info classes even when
    // the live module lookup fails, so the active theme paints the panel.
    name: 'game info native layout forced',
    find: 'let s=jy(),l=Sp(),c=s.native&&l.native;',
    replace: 'let s=jy(),l=Sp(),c=!0;',
  },
  {
    name: 'game info native classes always',
    find: 'let s=o.dataset.gdlNativeLayout==="1"&&r.native,l=o.dataset.expanded==="1";',
    replace: 'let s=o.dataset.gdlNativeLayout==="1",l=o.dataset.expanded==="1";',
  },
  {
    name: 'game info styles minimal',
    pattern: /function IL\(e\)\{zt\(e,"gdl-info-panel-styles",`[\s\S]*?`\)\}/,
    replace: ilReplacement,
  },
  {
    // The details button was doubling as a Back-to-top button while the game
    // page scroller was down, so opening the panel needed several clicks.
    name: 'game info button always toggles',
    find: 'if(b.preventDefault(),b.stopPropagation(),h.dataset.gdlScrollTopActive==="1"){e7(e,void 0,a);return}',
    replace: 'b.preventDefault(),b.stopPropagation();',
  },
  {
    name: 'game info disable scroll top mode',
    find: 'M=(L?et(L,ke().InPage):!1)?!w&&b:b',
    replace: 'M=!1',
  },
  {
    name: 'game info button visible containers',
    find: 'd=g=>{if(!qe(e,g))return!1;let p=g.getBoundingClientRect();return p.bottom>0&&p.top<c&&p.right>0}',
    replace: 'd=g=>{if(!qe(e,g))return!1;let p=g.getBoundingClientRect(),v=g.ownerDocument.defaultView?.getComputedStyle(g);return p.width>0&&p.height>0&&p.bottom>0&&p.top<c&&p.right>0&&p.left<(g.ownerDocument.defaultView?.innerWidth||1e9)&&v&&v.display!=="none"&&v.visibility!=="hidden"&&v.opacity!=="0"}',
  },
  {
    name: 'game info visible buttons only',
    find: 'u=l.filter(d),m=u.length>0?u:l;for(let g of m){',
    replace: 'u=l.filter(d),m=u.length>0?u:l;for(let z of Array.from(e.querySelectorAll(\'[data-gdl-game-info-button="1"]\'))){if(!m.some(g=>g.contains(z))){let _=th.get(z);_&&z.removeEventListener("click",_.click),th.delete(z),z.remove()}}for(let g of m){',
  },
  {
    // Achievements tile had its own hardcoded stylesheet (blue fill, fixed icon
    // size). Clear it so the native Steam classes and the active theme own the
    // tile; keep the <style> tag so the old rules are removed from live docs.
    name: 'playbar achievements clear hardcoded styles',
    pattern: /function Dx\(e\)\{ol\(e,"gdl-achievement-playbar-style",`[\s\S]*?`\)\}/,
    replace: 'function Dx(e){ol(e,"gdl-achievement-playbar-style","")}',
  },
  {
    name: 'playbar achievements native root class',
    find: 'S.className=`${i.GameStat||""} ${i.MiniAchievements||i.Playtime||""} gdl-local-playbar`',
    replace: 'S.className=`${i.GameStat||""} ${i.MiniAchievements||i.Playtime||""}`',
  },
  {
    name: 'playbar achievements native icon wrapper',
    find: '<div class="${i.GameStatIcon||i.GameStatIconForced||""} gdl-lp-icon"></div>',
    replace: '<div class="${[i.GameStatIcon||i.GameStatIconForced||"",i.AchievementSVG||"_8UtT01H9PIw-","gdl-lp-icon"].filter(Boolean).join(" ")}"></div>',
  },
  {
    name: 'playbar achievements native right wrapper',
    find: '<div class="${i.GameStatRight||""} ${i.AchievementRight||""}">',
    replace: '<div class="${i.GameStatRight||""}">',
  },
  {
    name: 'playbar achievements native label',
    find: '<div class="${i.PlayBarLabel||""} ${i.AchievementLabel||""}">',
    replace: '<div class="${i.PlayBarLabel||""}">',
  },
  {
    name: 'playbar achievements native progress track',
    find: '<div class="gdl-lp-bar ${i.DetailsProgressContainer||""}">',
    replace: '<div role="progressbar" aria-valuenow="${a}" class="gdl-lp-bar ${i.DetailsProgressContainer||""}">',
  },
  {
    name: 'playbar achievements unrounded progress',
    find: 'let i=ke(),a=mr(t),o=t.unlocked>=t.total&&t.total>0',
    replace: 'let i=ke(),a=t.total>0?t.unlocked*100/t.total:0,o=t.unlocked>=t.total&&t.total>0',
  },
  {
    name: 'playbar achievements progress aria and width',
    find: 'let p=u.querySelector(".gdl-lp-fill")||Q(u,i.DetailsProgressBar)[0];return p&&p.style.width!==`${a}%`&&(p.style.width=`${a}%`),u.classList.contains("is-complete")!==o&&u.classList.toggle("is-complete",o),p6(u,i,o),m6(d,u),Cd(e),Ys(e),u}',
    replace: 'let p=u.querySelector(".gdl-lp-fill")||Q(u,i.DetailsProgressBar)[0],w=`${+a.toFixed(4)}%`,q=u.querySelector(".gdl-lp-bar")||Q(u,i.DetailsProgressContainer)[0];p&&p.style.width!==w&&(p.style.width=w),q&&(q.getAttribute("role")!=="progressbar"&&q.setAttribute("role","progressbar"),q.getAttribute("aria-valuenow")!==String(a)&&q.setAttribute("aria-valuenow",String(a)));return u.classList.contains("is-complete")!==o&&u.classList.toggle("is-complete",o),p6(u,i,o),m6(d,u),Cd(e),Ys(e),u}',
  },
  {
    // Native medal SVG: no class or inline styles. The wrapper carries the
    // AchievementSVG class so theme rules (Aika/PS5, glass-dawn) can target it.
    name: 'playbar achievements native svg',
    pattern: /function u6\(e="",t=!1\)\{[\s\S]*?\}(?=function m6\()/,
    replace: 'function u6(e="",t=!1){return t?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path stroke="url(#gdl-playbar-ribbon-grad)" fill="url(#gdl-playbar-ribbon-grad)" d="M10.1777 10.0258L10.3929 9.80693V9.49999V5.52777H14.2857H14.6001L14.8205 5.30358L18 2.06976L21.1795 5.30358L21.3999 5.52777H21.7143H21.7143H25.6071V9.50001V9.80696L25.8223 10.0258L28.5553 12.8055L25.8223 15.5853L25.6071 15.8041V16.1111V20.0833H21.7143H21.3999L21.1795 20.3075L18 23.5413L14.8205 20.3075L14.6001 20.0833H14.2857H10.3929V16.1111V15.8042L10.1777 15.5853L7.44464 12.8055L10.1777 10.0258ZM14.7399 28.0317L11.56 33.4221L9.85164 29.9469L9.6456 29.5278H9.17857H6.29474L8.68445 25.3611H12.1142L14.7399 28.0317ZM26.8214 29.5278H26.3544L26.1484 29.9469L24.44 33.4221L21.2601 28.0317L23.8858 25.3611H27.3155L29.7053 29.5278H26.8214Z" stroke-width="1.5"/><circle stroke="#FFAB2C" fill="#FFC82C" cx="18" cy="13" r="5.5"/><defs><linearGradient id="gdl-playbar-ribbon-grad" x1="7.08" y1="3.72" x2="33.6694" y2="25.0697" gradientUnits="userSpaceOnUse"><stop stop-color="#0056D6"/><stop offset="1" stop-color="#1A9FFF"/></linearGradient></defs></svg>`:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none" aria-hidden="true"><defs></defs><g fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M9.64304 9.49988L6.39294 12.8055L9.64304 16.1112V20.8333H14.2858L18.0001 24.6111L21.7143 20.8333H26.3573V16.111L29.6072 12.8055L26.3573 9.50012V4.77777H21.7143L18.0001 1L14.2858 4.77777H9.64304V9.49988ZM22.6432 12.8056C22.6432 15.4136 20.5645 17.5278 18.0004 17.5278C15.4362 17.5278 13.3575 15.4136 13.3575 12.8056C13.3575 10.1976 15.4362 8.08334 18.0004 8.08334C20.5645 8.08334 22.6432 10.1976 22.6432 12.8056Z"/><path d="M5 30.2778L8.25 24.6111H12.4286L15.6786 27.9167L11.5 35L9.17857 30.2778H5Z"/><path d="M30.9999 30.2778L27.7499 24.6111H23.5713L20.3213 27.9167L24.4999 35L26.8213 30.2778H30.9999Z"/></g></svg>`}',
  },
  {
    name: 'playbar achievements native medal wrapper',
    find: 'function p6(e,t,n){let i=Q(e,t.GameStatIcon)[0]||Q(e,t.GameStatIconForced)[0]||e.querySelector(".gdl-lp-icon")||e.querySelector("svg, img")?.parentElement||null;if(i){let a=n?"complete":"in-progress";if(i.dataset.gdlMedalStatus===a&&i.firstElementChild)return;i.dataset.gdlMedalStatus=a,i.innerHTML=u6(t.AchievementSVG||"",n)}}',
    replace: 'function p6(e,t,n){let i=Q(e,t.GameStatIcon)[0]||Q(e,t.GameStatIconForced)[0]||e.querySelector(".gdl-lp-icon")||e.querySelector("svg, img")?.parentElement||null;if(i){let a=n?"complete":"in-progress",s=t.AchievementSVG||"_8UtT01H9PIw-";i.classList.contains(s)||i.classList.add(s);if(i.dataset.gdlMedalStatus===a&&i.firstElementChild)return;i.dataset.gdlMedalStatus=a,i.innerHTML=u6(s,n)}}',
  },
  {
    name: 'playbar achievements native blueprint clean',
    find: 'a.dataset.gdlNativeBlueprint="1",a.classList.add("gdl-local-playbar"),a.style.cursor="pointer",a.title=',
    replace: 'a.dataset.gdlNativeBlueprint="1",a.title=',
  },
  {
    name: 'playbar achievements blueprint unrounded progress',
    find: 'let s=n>0?Math.round(100*t/n):0;',
    replace: 'let s=n>0?t*100/n:0;',
  },
  {
    name: 'playbar achievements blueprint progress aria',
    find: 'return d&&(d.style.width=`${s}%`),a.addEventListener("click",i),a}function n_',
    replace: 'return d&&(d.style.width=`${+s.toFixed(4)}%`,d.parentElement&&(d.parentElement.getAttribute("role")!=="progressbar"&&d.parentElement.setAttribute("role","progressbar"),d.parentElement.getAttribute("aria-valuenow")!==String(s)&&d.parentElement.setAttribute("aria-valuenow",String(s)))),a.addEventListener("click",i),a}function n_',
  },
  {
    // The library sentinel re-injected its own blue fill after the tile was
    // themed. Drop the sentinel stylesheet so only the theme/native CSS paints
    // the progress bar, and remove stale copies from already-loaded documents.
    name: 'playbar achievements clear sentinel styles',
    pattern: /function \$o\(e\)\{e\.getElementById\("gdl-library-style-sentinel"\)\|\|\(zt\(e,"gdl-library-style-sentinel",`[\s\S]*?`\),IL\(e\),qf\(e\),PL\(e\),ML\(e\),NL\(e\),RL\(e\),BL\(e\)\)\}/,
    replace: 'function $o(e){e.getElementById("gdl-library-style-sentinel")?.remove(),IL(e),qf(e),PL(e),ML(e),NL(e),RL(e),BL(e)}',
  },
  {
    // Play -> Install flash: Steam swaps the selected game by mutating the
    // existing play bar (attributes/text) rather than inserting the whole
    // container, so the childList observer never fired and the native Play
    // button stayed visible until the next 1s tick. Watch those mutations too.
    name: 'install observer game switch mutations',
    find: 'tc.observe(e.body,{childList:!0,subtree:!0})',
    replace: 'tc.observe(e.body,{childList:!0,subtree:!0,characterData:!0,attributes:!0,attributeFilter:["class","data-appid","data-app-id"]})',
  },
  {
    // Dante virtual AppIDs (1.9B-1.999B) are backed by the live Dante database, not Steam.
    // Do not serve the 90-day localStorage game metadata cache; otherwise edits and
    // converted shortcuts keep showing the stale name/description until the cache expires.
    name: 'skip local cache for virtual game metadata',
    find: 'delete qt[n]}let a=Ot(vA(e,t),_t.gameMetadata,pt.gameMetadata);',
    replace: 'delete qt[n]}if(Number(e)>=1900000000&&Number(e)<=1999999999)return null;let a=Ot(vA(e,t),_t.gameMetadata,pt.gameMetadata);',
  },
  {
    // Virtual news items are generated from game metadata. Clear their cached
    // events when the catalog refreshes so a renamed game does not keep the old title.
    name: 'clear virtual news cache on refresh',
    find: 'function gy(){for(let e of Object.keys(qt))delete qt[e];uy.clear(),my.clear(),py.clear()}',
    replace: 'function gy(){for(let e of Object.keys(qt))delete qt[e];uy.clear(),my.clear(),py.clear();let n=new Set;for(let i of Object.values(te)){let a=Number(i);a>=1900000000&&a<=1999999999&&n.add(String(a))}n.size&&Q2(n)}',
  },
  {
    // Do not reuse the local events cache for virtual AppIDs; their metadata
    // is live and the synthetic item must always be rebuilt from fresh data.
    name: 'skip local events cache for virtual games',
    find: 'function bo(e,t=Ae()||"english",n){let i=VP(e,t,n),a=X2(e,t,i),o=Ot(a,_t.news,pt.news),r=N_.peek(a),s=[...r||[],...o?.data||[]].filter(c=>R_(c,t));return{data:Id(e,t,rl(sl(e,s)),n),fresh:!!((o?.fresh||r!==null)&&s.length>0)}}',
    replace: 'function bo(e,t=Ae()||"english",n){if(Number(e)>=1900000000&&Number(e)<=1999999999)return{data:[],fresh:!1};let i=VP(e,t,n),a=X2(e,t,i),o=Ot(a,_t.news,pt.news),r=N_.peek(a),s=[...r||[],...o?.data||[]].filter(c=>R_(c,t));return{data:Id(e,t,rl(sl(e,s)),n),fresh:!!((o?.fresh||r!==null)&&s.length>0)}}',
  },
  {
    // Keep polling game extras while the server is still fetching IGDB data.
    // Previously this retried only once, so slow IGDB responses left Images and
    // "If you like this game" missing until Steam was restarted.
    name: 'retry pending game extras',
    find: 'i.data?.pending&&!i.retried&&(i.retried=!0,setTimeout(()=>{ox(e,!0)},2500))',
    replace: 'i.data?.pending&&(i.retries=(i.retries||0)+1)<8&&(i.retried=!0,setTimeout(()=>{ox(e,!0)},2500))',
  },
  {
    // Fallback for switches that do not touch the watched attributes.
    name: 'install tick 100ms fallback',
    find: '(ea.has(pe(e)||0)||Date.now()-Jf>5e3)&&Yf())},1e3)',
    replace: '(ea.has(pe(e)||0)||Date.now()-Jf>5e3)&&Yf())},100)',
  },
];

export function patchNgl(source) {
  let out = String(source || '');
  for (const patch of PATCHES) {
    if (patch.pattern) {
      const all = [...out.matchAll(new RegExp(patch.pattern.source, patch.pattern.flags.includes('g') ? patch.pattern.flags : patch.pattern.flags + 'g'))];
      if (!all.length) {
        console.error('[ngl-patch] skipped "' + patch.name + '": pattern not found (bundle changed?)');
        continue;
      }
      if (all.length > 1) {
        console.error('[ngl-patch] skipped "' + patch.name + '": pattern is not unique');
        continue;
      }
      const at = all[0].index;
      out = out.slice(0, at) + patch.replace + out.slice(at + all[0][0].length);
      continue;
    }
    const at = out.indexOf(patch.find);
    if (at < 0) {
      console.error('[ngl-patch] skipped "' + patch.name + '": snippet not found (bundle changed?)');
      continue;
    }
    if (out.indexOf(patch.find, at + 1) >= 0) {
      console.error('[ngl-patch] skipped "' + patch.name + '": snippet is not unique');
      continue;
    }
    out = out.slice(0, at) + patch.replace + out.slice(at + patch.find.length);
  }
  return out;
}
