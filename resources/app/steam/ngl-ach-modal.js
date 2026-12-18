async function wa(e,t){
  Vi(e);
  // Steam games: let Steam's own achievements page/modal open. Dante's modal
  // is only for games where Steam renders nothing (non-Steam shortcuts).
  // Native detection is text-based: this build's classes are hashes, so we
  // look for the native panel wording outside our own gdl-* nodes.
  try{if([...e.querySelectorAll("span,div")].some(x=>!x.closest('[id^="gdl-"]')&&/You.ve unlocked \d+ \/ \d+|Pinned Achievements \(\d+\)/.test(x.textContent||"")))return;}catch(_){}
  let n=Tt(e);if(!n||String(t.metadata_appid||t.appid)!==n.steamAppId)return;
  let i={};Dr.set(e,i);xg.add(e);
  let a=()=>Dr.get(e)===i&&!!(e.body&&!e.defaultView?.closed)&&ci(e,n);
  yo(e),e.getElementById("gdl-local-achievement-modal")?.remove();
  let o=A2(t),r;
  try{r=await Zp(o.appid)}catch(F){throw Dr.get(e)===i&&Vi(e),F}
  if(!a()){Dr.get(e)===i&&Vi(e);return}
  yo(e),e.getElementById("gdl-local-achievement-modal")?.remove();
  const u=e.createElement("div");u.id="gdl-local-achievement-modal";u.dataset.nglBuild="v7";u.style.position="fixed";u.style.zIndex="1000";u.style.inset="auto";
  // Native card metrics: 1198 wide, up to 1114 tall, rounded corners, floating
  // inside the Steam content area (measured from Steam's own achievements page).
  // Solid base so the card is never see-through at its edges.
  // ONE card only: this shell is invisible (just a positioning box). The
  // captured native page is the card (background, radius and shadow are set
  // on it below). A legacy Dante stylesheet forces a translucent background +
  // backdrop blur on this id with !important, so it is countered inline.
  u.style.setProperty("background","transparent","important");
  u.style.setProperty("backdrop-filter","none","important");
  u.style.setProperty("-webkit-backdrop-filter","none","important");
  u.style.setProperty("box-shadow","none","important");
  // Legacy sheet also adds 56px top padding to this id (the empty strip above
  // the card). The shell must be exactly the card box.
  u.style.setProperty("padding","0","important");
  // Dark backdrop behind the card, also the "click outside closes" target.
  const ov=e.createElement("div");ov.id="gdl-ach-overlay";ov.style.position="fixed";ov.style.zIndex="999";ov.style.background="rgba(0,0,0,.45)";
  const f=()=>{let F=d6(e);const W=Math.min(F.width-40,1198),H=Math.min(F.height-40,1114);
    ov.style.left=F.left+"px";ov.style.top=F.top+"px";ov.style.width=F.width+"px";ov.style.height=F.height+"px";
    u.style.left=(F.left+(F.width-W)/2)+"px";u.style.top=(F.top+(F.height-H)/2)+"px";
    u.style.width=W+"px";u.style.height=H+"px";
    // Pin the card to the exact same box (no inherited margins/offsets).
    const c=u.querySelector('[style*="--gamepad-page-content-max-width"]');
    if(c){c.style.position="absolute";c.style.left="0";c.style.top="0";c.style.margin="0";c.style.width=W+"px";c.style.height=H+"px";}
  };
  const esc=x=>String(x??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\x22/g,"&quot;");
  const pct=mr(o),ach=o.achievements||[];
  const un=ach.filter(g=>g.earned).sort(al),lk=ach.filter(g=>!g.earned).sort(Ld);
  const gpOf=g=>{const p=g?.global_percent??g?.globalPercent;return p==null||Number.isNaN(Number(p))?null:Number(p);};
  const gpKnown=g=>g?.global_percent_known??gpOf(g)!=null;
  const rare=g=>{const p=gpOf(g);return p!=null&&gpKnown(g)&&p<10;};
  // Native row date: "Unlocked Dec 4, 2026, 01:31" (24h, zero-padded).
  const date24=sec=>{const d=new Date(sec*1000);if(isNaN(d.getTime()))return"";const mo=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()],p=n=>String(n).padStart(2,"0");return`${mo} ${d.getDate()}, ${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`;};
  const fill=(h,g,isL)=>{
    h=h.split("__TITLE__").join(esc(g.display_name||g.name||""));
    h=h.split("__DESC__").join(esc(g.description||""));
    h=h.split(isL?"__ICON_L__":"__ICON__").join(esc((isL?(g.icon_gray||g.icon):g.icon)||""));
    h=h.split("__DATE__").join(g.earned_time?esc(v("unlocked","Unlocked")+" "+date24(g.earned_time)):"");
    const gpv=gpOf(g),pctTxt=gpv!=null&&gpKnown(g)?kn(gpv)+"%":"";
    // Colour comes from Steam's own rare class (added after mount), not inline.
    h=h.replace('data-taiga-pct="">__PCT__</span>','data-taiga-pct="'+esc(pctTxt)+'" style="font-weight:700">'+esc(pctTxt)+'</span>');
    // The globe block always stays visible (native shows it too); only the
    // percentage text is empty when the source has no global data.
    const cur=Number(g.progress)||0,max=Number(g.max_progress)||0;
    if(max>0){const pr=Math.max(0,Math.min(cur,max));h=h.replace('<div data-taiga-global-section=',`<div style="display:flex;align-items:center;gap:8px;margin-right:10px;"><span style="font-size:11px;color:var(--color-text-body-description);white-space:nowrap;">${pr} / ${max}</span><div class="_1SYKvWwSL8VCFp-KXZyjXf ProgressRow" style="width:120px;"><div class="_2YzOLNBx6TonKU0Zmp20l4 Box _3A_c3YHYd4YIjA8Y-olnPl Reset _6MT2UJrz5bk1FX-saHB-i ProgressBar"><div class="_1u7tlq5OcUVR8p7-ic_ZVw Height _2RYinm9bxw0vanLueNM8f- Radius-lg _1i6AhxSEgz1FAUyiEt1Xsk Background _2TSlFWDDfIzDdGWNXFfeFV Overflow _16FZUyKiH6Z7trthKypJwf Columns _2IVd64AHN6R428cgcPqW7M Grid" style="--height: 8px; --background: var(--color-dull-1); --overflow: hidden; --grid-columns: ${pr}fr ${Math.max(0,max-pr)}fr;"><div class="_2YzOLNBx6TonKU0Zmp20l4 Box _3A_c3YHYd4YIjA8Y-olnPl Reset _3WOeX9PHv29FSw4EKlG77h Unlocked"></div><div class="_2YzOLNBx6TonKU0Zmp20l4 Box _3A_c3YHYd4YIjA8Y-olnPl Reset"></div></div></div></div></div><div data-taiga-global-section=`);}
    const q=esc(String((g.display_name||g.name||"")+" "+(g.description||"")).toLowerCase());
    // Hover nativo (mismo formato que el resumen): el listener delegado del bundle lee estos attrs.
    h=h.replace('data-taiga-icon-slot="1"','data-taiga-ach-icon="1" data-taiga-ach-name="'+esc(g.display_name||g.name||"")+'" data-taiga-ach-desc="'+esc(g.description||"")+'" data-taiga-ach-unlock="'+(g.earned?(g.earned_time||0):0)+'" data-taiga-ach-pct="'+(gpKnown(g)&&gpOf(g)!=null?gpOf(g):"")+'"'+(gpKnown(g)&&gpOf(g)!=null&&gpOf(g)<10?' data-taiga-rare="1"':''));
    return h.replace("<div ","<div data-taiga-earned=\""+(g.earned?"1":"0")+"\" data-taiga-search=\""+q+"\" ");
  };
  const head=(txt,n)=>`<div style="padding:16px 4px 6px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--color-text-body-subtitle);">${esc(txt)} (${n})</div>`;
  const rows=(un.length?head(v("unlocked_achievements","Unlocked achievements"),un.length)+un.map(g=>fill(__TAIGA_ACH_T__.rowU,g,false)).join(""):"")+(lk.length?head(v("locked_achievements","Locked achievements"),lk.length)+lk.map(g=>fill(__TAIGA_ACH_T__.rowL,g,true)).join(""):"");
  const rareCount=ach.filter(rare).length;
  const pt=o.playtime||{},pfm=m=>{m=Math.max(0,Number(m)||0);return m>=60?(m/60).toFixed(1)+" h":m+" min";};
  const playTxt=pt.ok?E("Achievements_HeaderStats_Playtime_Label","Play time")+": "+pfm(pt.minutes_forever)+" · "+v("last_two_weeks","Last 2 weeks")+": "+pfm(pt.minutes_last_two_weeks):(o.minutes?E("Achievements_HeaderStats_Playtime_Label","Play time")+": "+pfm(o.minutes):"");
  let page=__TAIGA_ACH_T__.page
    .split("__TITLE__").join(esc(r.name||o.name||""))
    .split("__COVER__").join(esc(r.iconImage||r.headerImage||""))
    .split("__HERO__").join(esc(r.heroImage||r.headerImage||""))
    .split("__ACH_LABEL__").join(esc(E("AppDetails_Achievements","Achievements")+": "+o.unlocked+" / "+o.total))
    .split("__PLAYTIME__").join(esc(playTxt))
    .split("__UNLOCKED_LABEL__").join(esc(o.unlocked+"/"+o.total+" achievements unlocked")+' <span style="color:var(--color-text-body-description)">('+pct+'%)</span>')
    .split("__RARE__").join(rareCount?esc(rareCount+" rare"):"")
    .split("__GRID__").join(o.unlocked+"fr "+Math.max(0,o.total-o.unlocked)+"fr")
    .split("__ROWS__").join(rows);
  u.innerHTML=page;e.body.appendChild(ov);e.body.appendChild(u);f();
  // Native rare-achievement glow (same markup steam-store-helper uses):
  // Steam's gold class on the image + its shine overlay, and the rare class
  // on the footer percentage. Class-only, painted by Steam's stylesheet.
  u.querySelectorAll('[data-taiga-rare="1"]').forEach(W=>{const im=W.querySelector("img");if(im)im.classList.add("HTU-WDYrxMw-");if(!W.querySelector(".pZot2CAG0rQ-")){const ovg=e.createElement("div");ovg.className="pZot2CAG0rQ-";ovg.innerHTML='<div class="tzerkVxSWek-"><div class="rl2nPtOHt2k-"></div></div>';W.insertBefore(ovg,W.firstChild);}});
  u.querySelectorAll('[data-taiga-pct]').forEach(P=>{const pn=parseFloat(P.textContent);if(isFinite(pn)&&pn<10){P.style.color="#FFD60A";P.style.textShadow="0 0 6px rgba(255,214,10,.45)";const sv=P.closest('[data-taiga-global-section]')?.querySelector('svg');if(sv)sv.style.color="#FFD60A";}});
  const st=e.createElement("style");
  st.textContent=`@keyframes taigaGlobalIn{from{opacity:0;transform:translateX(6px)}to{opacity:1;transform:none}}
#gdl-local-achievement-modal .CloseButton{position:absolute;top:0;right:0;width:50px;height:50px;border-radius:50%;background:#44444B;border:none;box-shadow:none;padding:8px;margin:0 0 8px;display:flex;align-items:center;justify-content:center;z-index:10;cursor:pointer;color:#fff;transition:background .15s;box-sizing:border-box;}
#gdl-local-achievement-modal .CloseButton svg{width:21px;height:21px;display:block;}
#gdl-local-achievement-modal .CloseButton svg line{stroke:#A9ADB4;}
#gdl-local-achievement-modal .CloseButton:hover{background:#44444B;}
#gdl-local-achievement-modal .CloseButton:hover svg line{stroke:#E8EAEC;}
/* Native row: "Unlocked <date>" right-aligned, never running under the globe group. */
#gdl-local-achievement-modal [data-taiga-search] .NQUG6IKBYxM-{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#gdl-local-achievement-modal [data-taiga-search] [data-taiga-global-section]{flex:0 0 auto;}
#gdl-local-achievement-modal [data-taiga-earned]{background:#1b212a;}
#gdl-local-achievement-modal [data-taiga-global-section]{display:flex;align-items:center;justify-content:flex-end;gap:6px;white-space:nowrap;flex:0 0 auto;min-width:max-content;}
  #gdl-local-achievement-modal [data-taiga-global-section] *{max-width:none!important;overflow:visible!important;}
  /* The globe wrapper ships with opacity:0 (it expects a parent state we do
     not reproduce) and the percentage inherits a 24px display size. Native
     shows a small globe next to the date with a regular-size number. */
  #gdl-local-achievement-modal [data-taiga-global-section]{margin-left:8px;}
  #gdl-local-achievement-modal [data-taiga-global-section] > div:first-child{opacity:1!important;width:20px!important;min-width:0!important;max-width:20px!important;height:20px!important;flex:0 0 auto!important;overflow:hidden!important;transform:none!important;}
  #gdl-local-achievement-modal [data-taiga-global-section] svg{width:20px!important;height:20px!important;display:block;overflow:hidden!important;}



#gdl-local-achievement-modal .HeaderImage img{filter:brightness(.55) saturate(.9);}
#gdl-local-achievement-modal [data-taiga-earned] svg{width:16px;height:16px;flex:0 0 auto;}
#gdl-local-achievement-modal [style*="--overflow: auto"]::-webkit-scrollbar{width:10px;}
#gdl-local-achievement-modal [style*="--overflow: auto"]::-webkit-scrollbar-thumb{background:rgba(255,255,255,.25);border-radius:5px;}
#gdl-local-achievement-modal [style*="--overflow: auto"]::-webkit-scrollbar-track{background:transparent;}`;
  u.appendChild(st);
  u.style.overflow="hidden";
  const pc=u.querySelector('[style*="--gamepad-page-content-max-width"]'),gp=u.querySelector(".GamepadPage"),pn=u.querySelector('[style*="--overflow: auto"]');
  // The native page IS the card and must fill the shell exactly (it used to
  // sit 56px lower with a 20px gap at the bottom): pin it to the shell box.
  // The native classes ship max-height: calc(100% - 20px), which left a 20px
  // see-through strip at the bottom of the card. Clear it so the card fills
  // the shell exactly.
  pc&&(pc.style.position="absolute",pc.style.inset="0",pc.style.margin="0",pc.style.width="100%",pc.style.height="100%",pc.style.minHeight="0");
  pc&&pc.style.setProperty("max-height","none","important");
  // Solid base, rounded corners, shadow: single opaque container.
  pc&&(pc.style.setProperty("background","#14171d","important"),pc.style.borderRadius="8px",pc.style.overflow="hidden",pc.style.boxShadow="0 18px 60px rgba(0,0,0,.6)");
  gp&&(gp.style.width="100%",gp.style.height="100%",gp.style.minHeight="0");
  const cv=u.querySelector('[style*="--grid-area: capsule"] img');cv&&(cv.style.objectFit="contain");
  const ART_BASE=window.__TAIGA_ART_BASE__||'http://127.0.0.1:48767';
  const swapArt=(el,kind,suffix)=>{if(!el)return;const orig=el.getAttribute('src')||'';const chain=[ART_BASE+'/art-app/'+o.appid+'/'+kind,'/customimages/'+o.appid+'_'+suffix+'.jpg',orig].filter(Boolean);let i=0;el.onerror=()=>{i++;if(i<chain.length)el.src=chain[i];else el.onerror=null;};el.src=chain[0];};
  swapArt(cv,'cover','library_600x900');
  swapArt(u.querySelector('[class*="HeaderImage"] img'),'hero','hero');
  pn&&(pn.style.maxHeight="100%",pn.style.overflowY="auto");
  // Height chain: the extracted page subtree relies on ancestors we did not
  // capture (flex column with a definite height), so the scroll panel
  // collapsed to a fraction of the page. Restore the chain explicitly.
  (function(){
    const zw=u.querySelector('[style*="--z-index: 1"]');
    zw&&(zw.style.display="flex",zw.style.flexDirection="column",zw.style.height="100%",zw.style.minHeight="0");
    const mid=pn&&pn.parentElement;
    mid&&(mid.style.display="flex",mid.style.flexDirection="column",mid.style.height="100%",mid.style.minHeight="0");
    pn&&(pn.style.flex="1 1 auto",pn.style.minHeight="0",pn.style.height="auto");
  })();
  if(!u.querySelector(".CloseButton")){const cb2=e.createElement("div");cb2.className="gXgENsjUNSk- CloseButton";cb2.innerHTML='<svg version="1.1" xmlns="http://www.w3.org/2000/svg" class="SVGIcon_Button SVGIcon_X_Line" viewBox="0 0 256 256"><line fill="none" stroke="#FFFFFF" stroke-width="45" stroke-miterlimit="10" x1="212" y1="212" x2="44" y2="44"></line><line fill="none" stroke="#FFFFFF" stroke-width="45" stroke-miterlimit="10" x1="44" y1="212" x2="212" y2="44"></line></svg>';u.appendChild(cb2);}
  // CloseButton's offsetParent is the page container, so pin it in THAT
  // coordinate space (the old code mixed u-relative and pc-relative rects).
  const placeClose=()=>{const c=u.querySelector(".CloseButton");if(!c)return;c.style.setProperty("top","0px","important");c.style.setProperty("right","0px","important");c.style.setProperty("left","auto","important");c.style.setProperty("bottom","auto","important");};
  placeClose();
  const S=e.defaultView,resize=()=>{f();placeClose();};
  S?.addEventListener("resize",resize);
  let ee=()=>{S?.removeEventListener("resize",resize);u.remove();ov.remove();Dr.get(e)===i&&(Dr.delete(e),xg.delete(e));};
  $d.set(e,ee);
  u.querySelector(".CloseButton")?.addEventListener("click",ee);
  ov.addEventListener("click",ee);
  u.addEventListener("click",F=>{F.target===u&&ee()});
  u.addEventListener("keydown",F=>{F.key==="Escape"&&ee()});
  const M=u.querySelector('input[type="text"]');
  let mode="all";
  const apply=()=>{const q=(M?.value||"").trim().toLowerCase();u.querySelectorAll("[data-taiga-search]").forEach(R=>{const ok=(!q||R.dataset.taigaSearch.includes(q))&&(mode==="all"||(mode==="un")===(R.dataset.taigaEarned==="1"));R.style.display=ok?"":"none"})};
  M&&M.addEventListener("input",apply);
  const cb=u.querySelector('[role="combobox"]');
  if(cb){
    const lab=cb.querySelector("span"),names=[E("Achievements_Filter_All","All Achievements"),E("Achievements_Filter_Unlocked","Unlocked Achievements"),E("Achievements_Filter_Locked","Locked Achievements")],modes=["all","un","lock"];
    const menu=e.createElement("div");menu.setAttribute("data-taiga-ach-menu","1");menu.style.cssText="position:absolute;display:none;z-index:1001;min-width:220px;padding:5px 0;border-radius:6px;background:rgba(62,70,82,.98);box-shadow:0 8px 28px rgba(0,0,0,.55);font-size:13px;font-weight:600;color:#fff;";
    names.forEach((nm,idx)=>{
      if(idx){const sep=e.createElement("div");sep.style.cssText="height:1px;margin:4px 8px;background:rgba(255,255,255,.18);";menu.appendChild(sep);}
      const it=e.createElement("div");it.textContent=nm;it.style.cssText="padding:8px 16px;cursor:pointer;white-space:nowrap;";
      it.addEventListener("mouseenter",()=>{it.style.background="rgba(255,255,255,.12)";});
      it.addEventListener("mouseleave",()=>{it.style.background="";});
      it.addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();mode=modes[idx];lab&&(lab.textContent=names[idx]);apply();menu.style.display="none";});
      menu.appendChild(it);
    });
    u.appendChild(menu);
    cb.addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();if(menu.style.display!=="none"){menu.style.display="none";return;}const r=cb.getBoundingClientRect(),ur=u.getBoundingClientRect();menu.style.left=Math.round(r.left-ur.left)+"px";menu.style.top=Math.round(r.bottom-ur.top+4)+"px";menu.style.display="block";setTimeout(()=>e.addEventListener("click",()=>{menu.style.display="none";},{once:true}),0);});
  }
  // Sort dropdown (second combobox): Unlock Date / Rarity, reordering rows
  // within their container. Native menu look, same open/close behaviour.
  const combos=[...u.querySelectorAll('[role="combobox"]')];
  const sortCb=combos[1];
  if(sortCb){
    const lab=sortCb.querySelector("span");
    const names=[E("Achievements_Sort_UnlockDate","Unlock Date"),E("Achievements_Sort_Rarity","Rarity")],modes=["date","rarity"];
    const menu=e.createElement("div");menu.setAttribute("data-taiga-sort-menu","1");menu.style.cssText="position:absolute;display:none;z-index:1001;min-width:180px;padding:5px 0;border-radius:6px;background:rgba(62,70,82,.98);box-shadow:0 8px 28px rgba(0,0,0,.55);font-size:13px;font-weight:600;color:#fff;";
    const sortRows=kind=>{
      const rows=[...u.querySelectorAll('[data-taiga-earned]')];
      if(!rows.length)return;
      const parent=rows[0].parentElement;
      const pctOf=R=>{const p=R.querySelector('[data-taiga-pct]');const t=p?(p.textContent||'').trim():'';const n=parseFloat(t);return isFinite(n)?n:999;};
      const dateOf=R=>Number(R.getAttribute('data-taiga-ach-unlock')||0)||0;
      const sorted=rows.slice().sort((a,b)=>{
        const ea=a.dataset.taigaEarned==='1',eb=b.dataset.taigaEarned==='1';
        if(ea!==eb)return ea?-1:1;
        return kind==='date'?dateOf(b)-dateOf(a):pctOf(a)-pctOf(b);
      });
      sorted.forEach(R=>parent.appendChild(R));
    };
    names.forEach((nm,idx)=>{
      if(idx){const sep=e.createElement("div");sep.style.cssText="height:1px;margin:4px 8px;background:rgba(255,255,255,.18);";menu.appendChild(sep);}
      const it=e.createElement("div");it.textContent=nm;it.style.cssText="padding:8px 16px;cursor:pointer;white-space:nowrap;";
      it.addEventListener("mouseenter",()=>{it.style.background="rgba(255,255,255,.12)";});
      it.addEventListener("mouseleave",()=>{it.style.background="";});
      it.addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();lab&&(lab.textContent=nm);sortRows(modes[idx]);menu.style.display="none";});
      menu.appendChild(it);
    });
    u.appendChild(menu);
    sortCb.addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();if(menu.style.display!=="none"){menu.style.display="none";return;}const r=sortCb.getBoundingClientRect(),ur=u.getBoundingClientRect();menu.style.left=Math.round(r.left-ur.left)+"px";menu.style.top=Math.round(r.bottom-ur.top+4)+"px";menu.style.display="block";setTimeout(()=>e.addEventListener("click",()=>{menu.style.display="none";},{once:true}),0);});
  }
  const secs=[...u.querySelectorAll('[class*="GlobalProgressSection"]:not([data-taiga-global-section])')];
  const rowSecs=[...u.querySelectorAll('[data-taiga-global-section]')];
  const applyGlobal=on=>{secs.forEach(R=>{R.style.display=on?"":"none"});rowSecs.forEach(R=>{R.style.display=on?"":"none";R.style.animation=on?"taigaGlobalIn .22s ease-out":"";});};
  const sws=[...u.querySelectorAll('[role="switch"]')];
  // No memory: the switch starts off every time, exactly like Steam, and only
  // the current session reflects the user's click.
  applyGlobal(sws[0]?.getAttribute("aria-checked")==="true");
  sws[0]&&sws[0].addEventListener("click",F=>{F.preventDefault();F.stopPropagation();const on=sws[0].getAttribute("aria-checked")!=="true";sws[0].setAttribute("aria-checked",on?"true":"false");applyGlobal(on)});
  sws[1]&&sws[1].addEventListener("click",F=>{F.preventDefault();F.stopPropagation();sws[1].setAttribute("aria-checked",sws[1].getAttribute("aria-checked")!=="true"?"true":"false")});
  u.setAttribute("tabindex","-1");u.focus();
  // Wire the native-looking hover tooltip now: the game page cycle that used
  // to install it may not have run yet when the modal opens.
  try{if(typeof __taigaAchHover==="function")__taigaAchHover(e);else if(window.__taigaAchHover)window.__taigaAchHover(e)}catch(_){}
}
