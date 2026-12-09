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
    var hasUpdate=i===0&&data.installedTag&&rel.tag&&tag(rel.tag)!==tag(data.installedTag);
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
    more.addEventListener("click",function(ev){ev.preventDefault();ev.stopPropagation();location.href="steam://openurl/https://github.com/"+data.repo+"/releases";});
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

const PATCHES = [
  {
    name: 'native install button look',
    find: 'o&&(o.style.cssText="display:flex;align-items:stretch;height:52px;"),t.style.cssText="display:flex;align-items:center;gap:12px;padding:0 28px 0 22px;background:linear-gradient(to right,#47bfff 5%,#1a44c2 60%);color:#fff;font-size:22px;font-weight:500;letter-spacing:.03em;text-transform:uppercase;cursor:pointer;border-radius:2px 0 0 2px;";for(let s of Array.from(t.querySelectorAll(":scope > svg")))s.style.width="26px",s.style.height="26px",s.style.fill="currentColor";if(r){r.style.cssText="display:flex;align-items:center;justify-content:center;width:36px;background:#1a44c2;border-left:1px solid rgba(255,255,255,.25);cursor:pointer;border-radius:0 2px 2px 0;";let s=r.querySelector("svg");s&&(s.style.width="12px",s.style.height="12px")}',
    replace: 'o&&(o.style.cssText="display:flex;align-items:stretch;height:46px;overflow:hidden;"),t.style.cssText="display:flex;align-items:center;gap:0;cursor:pointer;";(()=>{const nat=e.previousElementSibling;if(!nat)return;const nc=nat.matches(\'[class*="PlayButtonContainer"]\')?nat:(nat.querySelector(\'[class*="PlayButtonContainer"]\')||nat),nb=nc.querySelector(\'[class*="PlayButton"]:not([class*="Container"])\')||nc.querySelector(\'[class*="PlayButton"]\');if(o){o.classList.remove("_1hhB2Wf7iExA15zh_lDQ_y");for(const c of nc.classList)o.classList.add(c);}if(nb)for(const c of nb.classList)t.classList.add(c);t.classList.add("PlayButton","ButtonChild");})();for(let s of Array.from(t.querySelectorAll(":scope > svg")))s.style.width="20px",s.style.height="20px",s.style.fill="currentColor",s.style.marginRight="6px";let lb=t.querySelector("._33cnXIqTRgRr49_FNXIHj6");lb&&(lb.style.fontSize="16px");if(r){r.style.cssText="display:flex;align-items:center;justify-content:center;width:34px;border-left:1px solid rgba(255,255,255,.22);cursor:pointer;background:transparent;color:inherit;";let s=r.querySelector("svg");s&&(s.style.width="12px",s.style.height="12px")}',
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
    replace: 'let d=rx(c.shortcutAppId);dx(c,d),d&&ux(c);__taigaRecompSection(e,c)}' + RECOMP_NEWS,
  },
  {
    // Uninstall feedback for steam-store-helper: exposes window.__taigaUninstallUI
    // so the extension can flip the Play button into an "Uninstalling…" state while
    // the files are being removed, then drop the cached install state and force a
    // re-render — the server now answers "none" and the button becomes Install.
    name: 'uninstall ui hook',
    find: 'ea.set(n,i),OL(t,n,i)}catch(t){k("Taiga instalar (página): "+t)}finally{j0=!1}}}',
    replace: 'ea.set(n,i),OL(t,n,i)}catch(t){k("Taiga instalar (página): "+t)}finally{j0=!1}}}\nwindow.__taigaUninstallUI=function(e,r,o){try{var i=Number(e)>>>0,a=Uf();if(!a)return;if(r==="uninstalling"){if(pe(a)!==i)return;ea.set(i,{state:"installing",phase:"uninstalling",percent:0,store:"epic",downloadedMiB:0,totalMiB:0,speedMiB:0,eta:""});OL(a,i,ea.get(i));var s=a.querySelector("[data-taiga-install]");if(s){s.style.pointerEvents="none";var lb=s.querySelector("[data-taiga-progress] > div");lb&&(lb.textContent=(o&&o.label)||"Uninstalling…")}}else{var f=a.querySelector(\'[data-luma-uninstalling]\');if(f){var h=f.getAttribute("data-luma-uninstalling-html");h!=null&&(f.innerHTML=h),f.removeAttribute("data-luma-uninstalling"),f.removeAttribute("data-luma-uninstalling-html"),f.style.opacity="",f.style.pointerEvents=""}Wf(a),ic.delete(i),ea.delete(i),qL().then(()=>Yf(!0))}}catch(_){}};',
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
