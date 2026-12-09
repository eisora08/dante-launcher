async function wa(e,t){
  Vi(e);let n=Tt(e);if(!n||String(t.metadata_appid||t.appid)!==n.steamAppId)return;
  let i={};Dr.set(e,i);xg.add(e);
  let a=()=>Dr.get(e)===i&&!!(e.body&&!e.defaultView?.closed)&&ci(e,n);
  yo(e),e.getElementById("gdl-local-achievement-modal")?.remove();
  let o=A2(t),r;
  try{r=await Zp(o.appid)}catch(F){throw Dr.get(e)===i&&Vi(e),F}
  if(!a()){Dr.get(e)===i&&Vi(e);return}
  yo(e),e.getElementById("gdl-local-achievement-modal")?.remove();
  const u=e.createElement("div");u.id="gdl-local-achievement-modal";u.style.position="fixed";u.style.zIndex="1000";u.style.inset="auto";
  const f=()=>{let F=d6(e);u.style.left=F.left+"px";u.style.top=F.top+"px";u.style.width=F.width+"px";u.style.height=F.height+"px";};
  const esc=x=>String(x??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\x22/g,"&quot;");
  const pct=mr(o),ach=o.achievements||[];
  const un=ach.filter(g=>g.earned).sort(al),lk=ach.filter(g=>!g.earned).sort(Ld);
  const gpOf=g=>{const p=g?.global_percent??g?.globalPercent;return p==null||Number.isNaN(Number(p))?null:Number(p);};
  const gpKnown=g=>g?.global_percent_known??gpOf(g)!=null;
  const rare=g=>{const p=gpOf(g);return p!=null&&gpKnown(g)&&p<10;};
  const GLOW='<div class="_1R1QQtfmrxNkfIGlKSdDqG RareAchievementIconGlowContainerRoot"><div class="kt0NXHlg2kFjVkiN_2eEL RareAchievementIconGlowContainer"><div class="_3vFmYitX2pXuOenxR0blk8 RareAchievementIconGlow"></div></div></div>';
  const fill=(h,g,isL)=>{
    if(!rare(g))h=h.split(GLOW).join("").split(" _2BCoqu4wd4ehkJkelVhjb3 IconGlow").join("").split(" GlobalProgressBarRare").join("").split(" Rare").join("");
    else if(!h.includes("_1R1QQtfmrxNkfIGlKSdDqG")){h=h.replace('AchievementIconWrapper" style="flex-shrink: 0;"><img','AchievementIconWrapper" style="flex-shrink: 0;">'+GLOW+'<img');h=h.replace('class="M5YgSyrfvCXXY_XYhYzcl Icon"','class="M5YgSyrfvCXXY_XYhYzcl Icon _2BCoqu4wd4ehkJkelVhjb3 IconGlow"');}
    h=h.split("__TITLE__").join(esc(g.display_name||g.name||""));
    h=h.split("__DESC__").join(esc(g.description||""));
    h=h.split(isL?"__ICON_L__":"__ICON__").join(esc((isL?(g.icon_gray||g.icon):g.icon)||""));
    h=h.split("__DATE__").join(g.earned_time?esc(dd(g.earned_time)):"");
    const gpv=gpOf(g),pctTxt=gpv!=null&&gpKnown(g)?kn(gpv)+"%":"",pctColor=gpv!=null&&gpv<10?'var(--color-amber-10,#ffd60a)':'var(--color-text-body-title,#f1f2f3)';
    h=h.replace('<span class="e7973cA3wCnzPWJJJJ1Hn GlobalProgressText">__PCT__</span>','<span class="e7973cA3wCnzPWJJJJ1Hn GlobalProgressText" style="color:'+pctColor+';font-weight:700;" data-taiga-pct="'+esc(pctTxt)+'">'+esc(pctTxt)+'</span>');
    h=h.replace(/<div class="([^"]*GlobalProgressSection[^"]*)"/,'<div data-taiga-global-section="$1"');
    const cur=Number(g.progress)||0,max=Number(g.max_progress)||0;
    if(max>0){const pr=Math.max(0,Math.min(cur,max));h=h.replace('<div data-taiga-global-section=',`<div style="display:flex;align-items:center;gap:8px;margin-right:10px;"><span style="font-size:11px;color:var(--color-text-body-description);white-space:nowrap;">${pr} / ${max}</span><div class="_1SYKvWwSL8VCFp-KXZyjXf ProgressRow" style="width:120px;"><div class="_2YzOLNBx6TonKU0Zmp20l4 Box _3A_c3YHYd4YIjA8Y-olnPl Reset _6MT2UJrz5bk1FX-saHB-i ProgressBar"><div class="_1u7tlq5OcUVR8p7-ic_ZVw Height _2RYinm9bxw0vanLueNM8f- Radius-lg _1i6AhxSEgz1FAUyiEt1Xsk Background _2TSlFWDDfIzDdGWNXFfeFV Overflow _16FZUyKiH6Z7trthKypJwf Columns _2IVd64AHN6R428cgcPqW7M Grid" style="--height: 8px; --background: var(--color-dull-1); --overflow: hidden; --grid-columns: ${pr}fr ${Math.max(0,max-pr)}fr;"><div class="_2YzOLNBx6TonKU0Zmp20l4 Box _3A_c3YHYd4YIjA8Y-olnPl Reset _3WOeX9PHv29FSw4EKlG77h Unlocked"></div><div class="_2YzOLNBx6TonKU0Zmp20l4 Box _3A_c3YHYd4YIjA8Y-olnPl Reset"></div></div></div></div></div><div data-taiga-global-section=`);}
    const q=esc(String((g.display_name||g.name||"")+" "+(g.description||"")).toLowerCase());
    // Hover nativo (mismo formato que el resumen): el listener delegado del bundle lee estos attrs.
    h=h.replace('AchievementIconWrapper" style="flex-shrink: 0;"','AchievementIconWrapper" style="flex-shrink: 0;" data-taiga-ach-icon="1" data-taiga-ach-name="'+esc(g.display_name||g.name||"")+'" data-taiga-ach-desc="'+esc(g.description||"")+'" data-taiga-ach-unlock="'+(g.earned?(g.earned_time||0):0)+'" data-taiga-ach-pct="'+(gpKnown(g)&&gpOf(g)!=null?gpOf(g):"")+'"');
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
    .split("__UNLOCKED_LABEL__").join(esc(E("Achievements_HeaderStats_Earned_Label","%1$s of %2$s achievements earned").replace("%1$s",o.unlocked).replace("%2$s",o.total))+" <span> ("+pct+"%)</span>")
    .split("__RARE__").join(rareCount?esc(rareCount+" rare"):"")
    .split("__GRID__").join(o.unlocked+"fr "+Math.max(0,o.total-o.unlocked)+"fr")
    .split("__ROWS__").join(rows);
  u.innerHTML=page;e.body.appendChild(u);f();
  const st=e.createElement("style");
  st.textContent=`@keyframes taigaGlobalIn{from{opacity:0;transform:translateX(6px)}to{opacity:1;transform:none}}
#gdl-local-achievement-modal .CloseButton{position:absolute!important;top:14px!important;right:max(10px,calc((100% - 1200px)/2 - 20px))!important;left:auto!important;bottom:auto!important;width:32px!important;height:32px!important;min-width:32px!important;min-height:32px!important;padding:8px!important;border:1px solid rgba(255,255,255,.08)!important;border-radius:50%!important;background:#0c0d13!important;display:flex!important;align-items:center!important;justify-content:center!important;box-shadow:rgba(0,0,0,.8) 0 12px 30px -12px!important;z-index:10!important;cursor:pointer!important;color:#acb2b8!important;box-sizing:content-box!important;}
#gdl-local-achievement-modal .CloseButton:hover{background:linear-gradient(rgba(255,255,255,.08),rgba(255,255,255,.08)),#0c0d13!important;}
#gdl-local-achievement-modal .CloseButton svg{width:32px!important;height:32px!important;}
#gdl-local-achievement-modal .CloseButton svg line{stroke:#9e9ead!important;stroke-width:16!important;}
#gdl-local-achievement-modal .CloseButton:hover svg line{stroke:#fff!important;}
#gdl-local-achievement-modal [data-taiga-global-section]{display:flex;align-items:center;justify-content:flex-end;gap:2px;white-space:nowrap;}
#gdl-local-achievement-modal [data-taiga-global-section]>div{height:auto;min-height:0;}
#gdl-local-achievement-modal [data-taiga-global-section] svg{width:24px!important;height:24px!important;}
#gdl-local-achievement-modal [data-taiga-pct]{font-size:24px!important;}
#gdl-local-achievement-modal [data-taiga-earned]{background:#1b212a!important;}
#gdl-local-achievement-modal [role="combobox"]{font-weight:600!important;}`;
  u.appendChild(st);
  u.style.overflow="hidden";
  const pc=u.querySelector(".AchievementsPageContainer"),gp=u.querySelector(".GamepadPage"),pn=u.querySelector('[class*="DesktopPanel"]');
  pc&&(pc.style.width="100%",pc.style.maxWidth="1200px",pc.style.margin="0 auto",pc.style.height="100%",pc.style.minHeight="0",pc.style.overflow="hidden");
  gp&&(gp.style.width="100%",gp.style.height="100%",gp.style.minHeight="0");
  const cv=u.querySelector('[class*="PortraitImage"] img,[class*="Artwork"] img');cv&&(cv.style.objectFit="contain");
  const ART_BASE=window.__TAIGA_ART_BASE__||'http://127.0.0.1:48767';
  const swapArt=(el,kind,suffix)=>{if(!el)return;const orig=el.getAttribute('src')||'';const chain=[ART_BASE+'/art-app/'+o.appid+'/'+kind,'/customimages/'+o.appid+'_'+suffix+'.jpg',orig].filter(Boolean);let i=0;el.onerror=()=>{i++;if(i<chain.length)el.src=chain[i];else el.onerror=null;};el.src=chain[0];};
  swapArt(cv,'cover','library_600x900');
  swapArt(u.querySelector('[class*="HeaderImage"] img'),'hero','hero');
  pn&&(pn.style.maxHeight="100%",pn.style.overflowY="auto");
  const placeClose=()=>{const c=u.querySelector(".CloseButton"),pr=pc?.getBoundingClientRect(),ur=u.getBoundingClientRect();if(!c||!pr)return;c.style.setProperty("top",Math.round(pr.top-ur.top-10)+"px","important");c.style.setProperty("right",Math.round(ur.right-pr.right-10)+"px","important");};
  placeClose();
  const S=e.defaultView,resize=()=>{f();placeClose();};
  S?.addEventListener("resize",resize);
  let ee=()=>{S?.removeEventListener("resize",resize);u.remove();Dr.get(e)===i&&(Dr.delete(e),xg.delete(e));};
  $d.set(e,ee);
  u.querySelector(".CloseButton")?.addEventListener("click",ee);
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
  const secs=[...u.querySelectorAll('[class*="GlobalProgressSection"]:not([data-taiga-global-section])')];
  const rowSecs=[...u.querySelectorAll('[data-taiga-global-section]')];
  const applyGlobal=on=>{secs.forEach(R=>{R.style.display=on?"":"none"});rowSecs.forEach(R=>{R.style.display=on?"":"none";R.style.animation=on?"taigaGlobalIn .22s ease-out":"";});};
  const sws=[...u.querySelectorAll('[role="switch"]')];
  applyGlobal(sws[0]?.getAttribute("aria-checked")==="true");
  sws[0]&&sws[0].addEventListener("click",F=>{F.preventDefault();F.stopPropagation();const on=sws[0].getAttribute("aria-checked")!=="true";sws[0].setAttribute("aria-checked",on?"true":"false");applyGlobal(on)});
  sws[1]&&sws[1].addEventListener("click",F=>{F.preventDefault();F.stopPropagation();sws[1].setAttribute("aria-checked",sws[1].getAttribute("aria-checked")!=="true"?"true":"false")});
  u.setAttribute("tabindex","-1");u.focus();
}
