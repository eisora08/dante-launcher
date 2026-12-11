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

// Patch 7 - Recomp release history in the library activity column. The GDL
// layout already owns #taiga-extras (images, similar games, end of activity);
// this appends a "What's New" section fed by Taiga's own release cache, with
// an Update action for the newest release when it is newer than the build.
const RECOMP_NEWS = `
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
    var label=(Number.isFinite(ts)?new Date(ts).toLocaleDateString(void 0,{month:"long",day:"numeric",year:"numeric"}):"").toUpperCase()+(rel.prerelease?" · BETA":"");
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
     up.type="button";up.textContent="Update";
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
    more.type="button";more.textContent="View all releases";
    more.setAttribute("data-gdl-open-url","https://github.com/"+data.repo+"/releases");
    row.appendChild(more);
    frag.appendChild(row);
   }
   feed.insertBefore(frag,feed.firstChild);
  };
  var hit=cache[ctx.shortcutAppId];
  if(hit&&Date.now()-hit.at<300000){paint(hit.data);return;}
  (0,ve.callable)("dante_recomp_releases")({shortcut_app_id:ctx.shortcutAppId}).then(function(res){
   var data=null;
   try{data=JSON.parse(res||"{}");}catch(_){return;}
   if(!data||!data.releases||!data.releases.length)return;
   cache[ctx.shortcutAppId]={at:Date.now(),data:data};
   paint(data);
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
   btn.textContent="Updated";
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
tip.setAttribute("popover","manual");tip.style.width="384px";tip.style.boxSizing="border-box";tip.style.border="none";tip.style.padding="0";tip.style.background="transparent";tip.style.opacity="0";tip.style.setProperty("--icon-size","96px");
var bg="rgb(61, 68, 80)",el=slot;for(var i=0;el&&i<10;i++){var v="";try{v=doc.defaultView.getComputedStyle(el).getPropertyValue("--background")}catch(_){}if(v&&v.trim()){bg=v.trim();break}el=el.parentElement}
tip.style.setProperty("--background",bg);return tip}
function __taigaAchFill(doc,tip,slot){
 var img=slot.querySelector("img"),src=img?(img.getAttribute("src")||""):"";
 var name=slot.getAttribute("data-taiga-ach-name")||"",desc=slot.getAttribute("data-taiga-ach-desc")||"";
 var unlock=Number(slot.getAttribute("data-taiga-ach-unlock"))||0,pctRaw=slot.getAttribute("data-taiga-ach-pct"),pct=pctRaw===""||pctRaw==null?null:Number(pctRaw);
 tip.textContent="";
 var mk=function(tag,cls){var e=doc.createElement(tag);if(cls)e.className=cls;return e};
 var rare=pct!=null&&isFinite(pct)&&pct<10;
 var glowHtml='<div class="_1R1QQtfmrxNkfIGlKSdDqG RareAchievementIconGlowContainerRoot"><div class="kt0NXHlg2kFjVkiN_2eEL RareAchievementIconGlowContainer"><div class="_3vFmYitX2pXuOenxR0blk8 RareAchievementIconGlow"></div></div></div>';
 var iconWrap=function(withGlow,big){
  var w=mk("div","_1DmdUWkRKPlUYGtbBrrRtx AchievementIconWrapper"),im=mk("img","M5YgSyrfvCXXY_XYhYzcl Icon");im.setAttribute("loading","lazy");if(src)im.setAttribute("src",src);
  if(big){w.style.cssText="width:96px;height:96px;flex:0 0 auto;";im.style.cssText="width:100%;height:100%;object-fit:cover;display:block";}
  if(rare&&withGlow){var gh=doc.createElement("div");gh.innerHTML=glowHtml;var gc=gh.firstChild;if(gc)w.appendChild(gc);im.classList.add("_2BCoqu4wd4ehkJkelVhjb3","IconGlow");}
  w.appendChild(im);return w;
 };
 var body=mk("div","_1i6AhxSEgz1FAUyiEt1Xsk Background _3JCkAyd9cnB90tRcDLPp4W Direction qKGAkzRGZQ9oo5pqwWwPX AchievementTooltipBody _3nHL7awgK1Qei1XivGvHMK Flex");body.style.flexDirection="column";
 var leftBg=mk("div","_3KRFp3gRBC8QdMGGNoQKHx AchievementIconBackground");
 var blur=mk("div","kfmKQktUu9e4S7kOjdnxu BlurContainer");
 blur.appendChild(iconWrap(true));leftBg.appendChild(blur);body.appendChild(leftBg);
 var right=mk("div","_2Cp-F0qCW7cAQbmpJCHIuk p-3 _3AocqvUfA7f6sPEQVWiDCC MinWidth _3IiNa2WD-MUmLrad0-RzSC MaxWidth _3JCkAyd9cnB90tRcDLPp4W Direction ja5o2GZTopxfGJArsZgFh Gap _3nHL7awgK1Qei1XivGvHMK Flex");right.style.alignItems="flex-start";
 right.appendChild(iconWrap(true,true));
 var txt=mk("div","_1jkRBcprAG-KoLJ4aRxwVr FlexGrow _3JCkAyd9cnB90tRcDLPp4W Direction _12ampOcrpRamy1y301kEaK Justify ja5o2GZTopxfGJArsZgFh Gap _3nHL7awgK1Qei1XivGvHMK Flex");txt.style.flexDirection="column";
 var nm=mk("span","mGlMCg85s0ULA8kYCZzMB TextSize-4 f6hU22EA7Z8peFWZVBJU Text");nm.textContent=name;
 var ds=mk("span","f6hU22EA7Z8peFWZVBJU Text");ds.textContent=desc;
 txt.appendChild(nm);txt.appendChild(ds);right.appendChild(txt);body.appendChild(right);
 if(unlock>0||pct!=null&&isFinite(pct)){
  var foot=mk("div","_2Cp-F0qCW7cAQbmpJCHIuk p-3 _3JCkAyd9cnB90tRcDLPp4W Direction ja5o2GZTopxfGJArsZgFh Gap _2qChhX-1VNjV6TirqRTAT6 UnlockInfo _3nHL7awgK1Qei1XivGvHMK Flex");foot.style.flexDirection="column";
  if(unlock>0){var s1=mk("span","f6hU22EA7Z8peFWZVBJU Text");s1.textContent=v("unlocked","Unlocked")+" "+__taigaAchDate(unlock);foot.appendChild(s1);}
  if(pct!=null&&isFinite(pct)){var s2=mk("span","f6hU22EA7Z8peFWZVBJU Text");if(rare)s2.style.color="var(--color-amber-10,#ffd60a)";s2.textContent=pct.toFixed(1)+"% "+v("of_players_have_this_achievement","of players have this achievement");foot.appendChild(s2);}
  body.appendChild(foot);
 }
 tip.appendChild(body);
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
    if(visible)tip.style.opacity="0";
    var delay=visible?240:420;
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

const PATCHES = [
  {
    name: 'native install button look',
    find: 'o&&(o.style.cssText="display:flex;align-items:stretch;height:52px;"),t.style.cssText="display:flex;align-items:center;gap:12px;padding:0 28px 0 22px;background:linear-gradient(to right,#47bfff 5%,#1a44c2 60%);color:#fff;font-size:22px;font-weight:500;letter-spacing:.03em;text-transform:uppercase;cursor:pointer;border-radius:2px 0 0 2px;";for(let s of Array.from(t.querySelectorAll(":scope > svg")))s.style.width="26px",s.style.height="26px",s.style.fill="currentColor";if(r){r.style.cssText="display:flex;align-items:center;justify-content:center;width:36px;background:#1a44c2;border-left:1px solid rgba(255,255,255,.25);cursor:pointer;border-radius:0 2px 2px 0;";let s=r.querySelector("svg");s&&(s.style.width="12px",s.style.height="12px")}',
    replace: 'o&&(o.style.cssText="display:flex;align-items:stretch;height:52px;overflow:hidden;"),t.style.cssText="display:flex;align-items:center;gap:0;cursor:pointer;";(()=>{const nat=e.previousElementSibling;if(!nat)return;const nc=nat.matches(\'[class*="PlayButtonContainer"]\')?nat:(nat.querySelector(\'[class*="PlayButtonContainer"]\')||nat),nb=nc.querySelector(\'[class*="PlayButton"]:not([class*="Container"])\')||nc.querySelector(\'[class*="PlayButton"]\');if(o){o.classList.remove("_1hhB2Wf7iExA15zh_lDQ_y");for(const c of nc.classList)o.classList.add(c);}if(nb)for(const c of nb.classList)t.classList.add(c);t.classList.add("PlayButton","ButtonChild");})();for(let s of Array.from(t.querySelectorAll(":scope > svg")))s.style.width="20px",s.style.height="20px",s.style.fill="currentColor",s.style.marginRight="6px";let lb=t.querySelector("._33cnXIqTRgRr49_FNXIHj6");lb&&(lb.style.fontSize="20px");if(r){r.style.cssText="display:flex;align-items:center;justify-content:center;width:34px;border-left:1px solid rgba(255,255,255,.22);cursor:pointer;background:transparent;color:inherit;";let s=r.querySelector("svg");s&&(s.style.width="12px",s.style.height="12px")}',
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
    name: 'native achievements summary',
    pattern: /function Lg\(e,t=6,n\)\{[\s\S]*?\}(?=function b6\()/,
    replace: achSummary.trim(),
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
    replace: 'let d=rx(c.shortcutAppId);dx(c,d),d&&ux(c);__taigaRecompSection(e,c);__taigaAchHover(e)}' + RECOMP_NEWS + ACH_HOVER_JS,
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
    // Install button colour/size (measured live, no theme): the copied
    // neighbour is the hidden native PLAY section, whose container carries
    // the Green variant — that made our INSTALL green like Play. Native
    // INSTALL has no Green (blue gradient) and is 164x46 (container
    // min-width 164px, label 20px). Drop Green + its hash class, drop the
    // forced 52px height, and give the main button the native 164px width
    // (the chevron menu segment stays after it).
    name: 'install button drop green variant',
    find: 'for(const c of nc.classList)o.classList.add(c);',
    replace: 'for(const c of nc.classList)if(c!=="Green"&&c!=="_3cI5TXsFX3bvpR-7EBOtxq")o.classList.add(c);',
  },
  {
    name: 'install button native height',
    find: 'o.style.cssText="display:flex;align-items:stretch;height:52px;overflow:hidden;"',
    replace: 'o.style.cssText="display:flex;align-items:stretch;overflow:hidden;"',
  },
  {
    name: 'install button native width',
    find: 't.style.cssText="display:flex;align-items:center;gap:0;cursor:pointer;"',
    replace: 't.style.cssText="display:flex;align-items:center;gap:0;cursor:pointer;min-width:164px;"',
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
    replace: '[data-taiga-modal] ._3MJEANCb5PkduXTSJ6o3bq img{height:40px;display:block}',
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
    // Dante overlay (Custom): el bundle no debe mostrar además su toast
    // nativo; la tarjeta custom ya cubre el aviso. backend.mjs marca
    // dante_overlay_custom en el payload de logros.
    name: 'skip bundle toast when Dante overlay is custom',
    find: 'd.simulation_enabled!==!0&&g2(d,t,Math.floor(n/1e3))',
    replace: '!d.dante_overlay_custom&&d.simulation_enabled!==!0&&g2(d,t,Math.floor(n/1e3))',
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
