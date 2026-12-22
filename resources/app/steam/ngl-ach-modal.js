async function wa(e,t){
  Vi(e);
  // Steam games: let Steam's own achievements page/modal open. Dante's modal
  // is only for games where Steam renders nothing (non-Steam shortcuts).
  // A Dante shortcut with a linked Steam app paints Steam's native wording
  // too (Virtual Cottage 2), so the text check alone must not skip: only
  // bail when there is no Dante achievements section on the page at all.
  let n=Tt(e);if(!n||String(t.metadata_appid||t.appid)!==n.steamAppId)return;
  try{if(!e.getElementById("gdl-achievements-section")&&[...e.querySelectorAll("span,div")].some(x=>!x.closest('[id^="gdl-"]')&&/You.ve unlocked \d+ \/ \d+|Pinned Achievements \(\d+\)/.test(x.textContent||"")))return;}catch(_){}
  let i={};Dr.set(e,i);xg.add(e);
  let a=()=>Dr.get(e)===i&&!!(e.body&&!e.defaultView?.closed)&&ci(e,n);
  const rm=()=>{const m=e.getElementById("gdl-local-achievement-modal");if(m)(m.parentElement&&m.parentElement.classList.contains("_94dqu89EqN0-")?m.parentElement:m).remove();};
  rm();
  let o=A2(t),r;
  try{r=await Zp(o.appid)}catch(F){throw Dr.get(e)===i&&Vi(e),F}
  if(!a()){Dr.get(e)===i&&Vi(e);return}
  rm();
  // Native Steam achievements overlay: _94dqu89EqN0- (TransitionGroup wrapper,
  // its direct child gets the native blurred/dimmed backdrop-filter) >
  // Zq-h9GbGs8Y- (overlay shell) > VYkhSm5FPfE- (frame) > captured native page
  // + gXgENsjUNSk- (close). Every visual property comes from Steam's CSS/theme.
  const wrap=e.createElement("div");wrap.className="_94dqu89EqN0-";wrap.style.position="fixed";wrap.style.inset="auto";wrap.style.zIndex="1000";
  const u=e.createElement("div");u.id="gdl-local-achievement-modal";u.dataset.nglBuild="v8";u.className="Zq-h9GbGs8Y-";
  const f=()=>{let F=d6(e);wrap.style.left=F.left+"px";wrap.style.top=F.top+"px";wrap.style.width=F.width+"px";wrap.style.height=F.height+"px";};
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
    const gpv=gpOf(g),pctTxt=gpv!=null&&gpKnown(g)?kn(gpv)+"%":"";
    h=h.replace('data-taiga-pct="">__PCT__</span>','data-taiga-pct="'+esc(pctTxt)+'">'+esc(pctTxt)+'</span>');
    // Native row progress: only for locked achievements, same classes as the client.
    const cur=Number(g.progress)||0,max=Number(g.max_progress)||0;
    if(max>0&&!g.earned){
      const pr=Math.max(0,Math.min(cur,max));
      const prog=`<div class="Bj8vGJI7AGo- rC6xro2ZWbk- oln6i1TGpO0- PmISXgz3FoQ-" style="--direction: column; --gap: var(--spacing-1); --align: end;"><span class="oDEFTUumdv8-">${pr} / ${max}</span><div class="HIX9b7ATPfU- EuYeqeoEgCU- X8EQ5tMtlHk-" style="--percent: ${pr/max};"></div></div>`;
      h=h.replace(/<span class="NQUG6IKBYxM- oDEFTUumdv8-"[^>]*>__DATE__<\/span>/,prog);
    }else{
      h=h.split("__DATE__").join(g.earned?esc(v("unlocked","Unlocked")+" "+date24(g.earned_time)):"");
    }
    // Native rare class paints the globe + percentage with --color-rare.
    if(rare(g))h=h.replace('class="Bj8vGJI7AGo- rC6xro2ZWbk- AwByPYmuf2E- _8bMU-c7g7HI- PmISXgz3FoQ-"','class="Bj8vGJI7AGo- rC6xro2ZWbk- AwByPYmuf2E- _8bMU-c7g7HI- _8i39kgRalrM- PmISXgz3FoQ-"');
    const q=esc(String((g.display_name||g.name||"")+" "+(g.description||"")).toLowerCase());
    // Hover nativo (mismo formato que el resumen): el listener delegado del bundle lee estos attrs.
    h=h.replace('data-taiga-icon-slot="1"','data-taiga-ach-icon="1" data-taiga-ach-name="'+esc(g.display_name||g.name||"")+'" data-taiga-ach-desc="'+esc(g.description||"")+'" data-taiga-ach-unlock="'+(g.earned?(g.earned_time||0):0)+'" data-taiga-ach-pct="'+(gpKnown(g)&&gpOf(g)!=null?gpOf(g):"")+'"'+(gpKnown(g)&&gpOf(g)!=null&&gpOf(g)<10?' data-taiga-rare="1"':''));
    return h.replace("<div ","<div data-taiga-earned=\""+(g.earned?"1":"0")+"\" data-taiga-search=\""+q+"\" ");
  };
  // Native section header: f$ + Yh (heavy description text, uppercase title).
  const head=(txt,n)=>`<div class="JI70sNXU-F0- el0rQTeK5JM-"><span class="onLSYXBtvEU- oDEFTUumdv8-" style="--text-weight: var(--font-weight-heavy); --text-color: var(--color-text-body-description);">${esc(String(txt).toUpperCase())} (${n})</span></div>`;
  const rows=(un.length?head(v("unlocked_achievements","Unlocked achievements"),un.length)+un.map(g=>fill(__TAIGA_ACH_T__.rowU,g,false)).join(""):"")+(lk.length?head(v("locked_achievements","Locked achievements"),lk.length)+lk.map(g=>fill(__TAIGA_ACH_T__.rowL,g,true)).join(""):"");
  const rareUnlocked=ach.filter(g=>g.earned&&rare(g)).length;
  const rareTxt=rareUnlocked?rareUnlocked+" rare":"";
  const pt=o.playtime||{},pfm=m=>{m=Math.max(0,Number(m)||0);return m>=60?(m/60).toFixed(1)+" h":m+" min";};
  const playTxt=pt.ok?E("Achievements_HeaderStats_Playtime_Label","Play time")+": "+pfm(pt.minutes_forever)+" · "+v("last_two_weeks","Last 2 weeks")+": "+pfm(pt.minutes_last_two_weeks):(o.minutes?E("Achievements_HeaderStats_Playtime_Label","Play time")+": "+pfm(o.minutes):"");
  let page=__TAIGA_ACH_T__.page
    .split("__TITLE__").join(esc(r.name||o.name||""))
    .split("__COVER__").join(esc(r.iconImage||r.headerImage||""))
    .split("__HERO__").join(esc(r.heroImage||r.headerImage||""))
    .split("__ACH_LABEL__").join(esc(E("AppDetails_Achievements","Achievements")+": "+o.unlocked+" / "+o.total))
    .split("__PLAYTIME__").join(esc(playTxt))
    .split("__UNLOCKED_LABEL__").join(esc(o.unlocked+"/"+o.total+" achievements unlocked")+' <span class="oDEFTUumdv8-" style="--text-color: var(--color-text-body-description);">('+pct+'%)</span>')
    .split("__RARE__").join(rareTxt?'<span class="RIS7imY3rYQ- oDEFTUumdv8- hyh2usV4JzY-" style="--white-space: nowrap;">'+esc(rareTxt)+'</span>':"")
    .split("__GRID__").join(o.unlocked+"fr "+Math.max(0,o.total-o.unlocked)+"fr")
    .split("__ROWS__").join(rows);
  const closeSvg='<svg version="1.1" xmlns="http://www.w3.org/2000/svg" class="SVGIcon_Button SVGIcon_X_Line" width="256" height="256" viewBox="0 0 256 256" fill="none"><line fill="none" stroke-width="45" stroke-miterlimit="10" x1="212" y1="212" x2="44" y2="44"></line><line fill="none" stroke-width="45" stroke-miterlimit="10" x1="44" y1="212" x2="212" y2="44"></line></svg>';
  u.innerHTML='<div class="VYkhSm5FPfE-">'+page+'<div class="gXgENsjUNSk-" role="button" aria-label="'+esc(E("Close","Close"))+'">'+closeSvg+'</div></div>';
  wrap.appendChild(u);e.body.appendChild(wrap);f();
  // Estado perfecto (100%) — SOLO en la barra del header del modal (la franja
  // con "X/Y achievements unlocked (100%)", raros y la barra de progreso):
  // fondo del juego difuminado + estrellas azules cayendo + trofeo azul junto
  // al texto, como el modal nativo. El resto del modal queda intacto; el
  // panel exterior no lleva nada de esto.
  if(o.total>0&&o.unlocked>=o.total){
   u.classList.add("gdl-ach-perfect");
   const pst=e.createElement("style");pst.id="gdl-ach-perfect-style";
   pst.textContent=".gdl-ach-perfect-strip{position:relative;overflow:hidden;border-radius:4px;padding:10px 12px}.gdl-ach-perfect-strip>*{position:relative;z-index:1}.gdl-ach-perfect-stars{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}.gdl-ach-star{position:absolute;top:-14px;background:linear-gradient(180deg,#d6ebff,#5ea0ff);clip-path:polygon(50% 0,62% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,38% 35%);animation:gdlAchFall linear infinite;opacity:0}@keyframes gdlAchFall{0%{transform:translateY(0) rotate(0deg);opacity:0}12%{opacity:.95}88%{opacity:.95}100%{transform:translateY(96px) rotate(240deg);opacity:0}}@media (prefers-reduced-motion:reduce){.gdl-ach-star{display:none}}";
   u.appendChild(pst);
   const labSpan=[...u.querySelectorAll("span")].find(s=>(s.textContent||"").includes("achievements unlocked"));
   let strip=null;if(labSpan){let el=labSpan;for(let k=0;k<3&&el;k++)el=el.parentElement;strip=el;}
   if(strip){
    const ab=window.__TAIGA_ART_BASE__||'http://127.0.0.1:48767';
    strip.classList.add("gdl-ach-perfect-strip");
    strip.style.backgroundImage="linear-gradient(90deg,rgba(8,12,20,.88),rgba(8,12,20,.62) 55%,rgba(8,12,20,.85)),url('"+ab+"/art-app/"+o.appid+"/hero')";
    strip.style.backgroundSize="cover";strip.style.backgroundPosition="center";
    let starsHtml="";for(let si=0;si<16;si++){const ss=8+(si*3)%7;starsHtml+='<span class="gdl-ach-star" style="left:'+((si*37+11)%96+2)+'%;width:'+ss+'px;height:'+ss+'px;animation-duration:'+(4+(si%3))+'s;animation-delay:-'+((si%5)*0.7).toFixed(1)+'s"></span>';}
    const ov=e.createElement("div");ov.className="gdl-ach-perfect-stars";ov.setAttribute("aria-hidden","true");ov.innerHTML=starsHtml;strip.appendChild(ov);
    if(labSpan.parentElement){
     const bd=e.createElement("span");bd.setAttribute("aria-hidden","true");
     bd.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" style="display:inline-block;vertical-align:-3px;margin-right:6px;filter:drop-shadow(0 1px 3px rgba(0,0,0,.7))"><path fill="#5ea0ff" d="M19 5h-2V3H7v2H5a2 2 0 0 0-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7a2 2 0 0 0-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>';
     labSpan.parentElement.insertBefore(bd,labSpan);
    }
   }
  }
  // Native rare-achievement glow (same markup Steam uses): gold shadow class
  // on the image + its shine overlay. Class-only, painted by Steam's stylesheet.
  u.querySelectorAll('[data-taiga-rare="1"]').forEach(W=>{const im=W.querySelector("img");if(im)im.classList.add("HTU-WDYrxMw-");if(!W.querySelector(".pZot2CAG0rQ-")){const ovg=e.createElement("div");ovg.className="pZot2CAG0rQ-";ovg.innerHTML='<div class="tzerkVXSWek-"><div class="rl2nPtOHt2k-"></div></div>';W.insertBefore(ovg,W.firstChild);}});
  const pc=u.querySelector('[style*="--gamepad-page-content-max-width"]'),pn=u.querySelector('[style*="--overflow: auto"]');
  // Native page root has max-height: calc(100% - 20px) !important; clear it so
  // the card fills the native VYkhSm5FPfE- frame exactly.
  pc&&pc.style.setProperty("max-height","none","important");
  const cv=u.querySelector('[style*="--grid-area: capsule"] img');
  const ART_BASE=window.__TAIGA_ART_BASE__||'http://127.0.0.1:48767';
  const swapArt=(el,kind,suffix)=>{if(!el)return;const orig=el.getAttribute('src')||'';const chain=[ART_BASE+'/art-app/'+o.appid+'/'+kind,'/customimages/'+o.appid+'_'+suffix+'.jpg',orig].filter(Boolean);let i=0;el.onerror=()=>{i++;if(i<chain.length)el.src=chain[i];else el.onerror=null;};el.src=chain[0];};
  swapArt(cv,'cover','library_600x900');
  {const him=u.querySelector('[class*="HeaderImage"] img')||u.querySelector('.LGdQvqwvKH0- img');if(him){const orig=him.getAttribute('src')||'';const chain=[ART_BASE+'/art-app/'+o.appid+'/hero',ART_BASE+'/art-app/'+o.appid+'/cover','/customimages/'+o.appid+'_hero.jpg',orig].filter(Boolean);let i=0;him.onerror=()=>{i++;if(i<chain.length)him.src=chain[i];else him.onerror=null;};him.src=chain[0];him.style.opacity=".85";him.style.filter="brightness(.75) saturate(1.15)";}}
  pn&&(pn.style.maxHeight="100%",pn.style.overflowY="auto");
  // Height chain: the captured page subtree relies on ancestors we did not
  // capture (flex column with a definite height), so the scroll panel
  // collapsed to a fraction of the page. Restore the chain explicitly.
  (function(){
    const zw=u.querySelector('[style*="--z-index: 1"]');
    zw&&(zw.style.display="flex",zw.style.flexDirection="column",zw.style.height="100%",zw.style.minHeight="0");
    const mid=pn&&pn.parentElement;
    mid&&(mid.style.display="flex",mid.style.flexDirection="column",mid.style.height="100%",mid.style.minHeight="0");
    pn&&(pn.style.flex="1 1 auto",pn.style.minHeight="0",pn.style.height="auto");
  })();
  const S=e.defaultView,resize=()=>{f();};
  S?.addEventListener("resize",resize);
  let ee=()=>{S?.removeEventListener("resize",resize);wrap.remove();Dr.get(e)===i&&(Dr.delete(e),xg.delete(e));};
  $d.set(e,ee);
  u.querySelector(".gXgENsjUNSk-")?.addEventListener("click",ee);
  u.addEventListener("click",F=>{F.target===u&&ee()});
  u.addEventListener("keydown",F=>{F.key==="Escape"&&ee()});
  const M=u.querySelector('input[type="text"]');
  let mode="all";
  const apply=()=>{const q=(M?.value||"").trim().toLowerCase();u.querySelectorAll("[data-taiga-search]").forEach(R=>{const ok=(!q||R.dataset.taigaSearch.includes(q))&&(mode==="all"||(mode==="un")===(R.dataset.taigaEarned==="1"));R.style.display=ok?"":"none"})};
  M&&M.addEventListener("input",apply);
  const makeMenu=(attr,names,onPick)=>{
    const menu=e.createElement("div");menu.setAttribute(attr,"1");menu.className="_9nmdNVdaIPc-";menu.style.display="none";
    const list=e.createElement("div");list.className="Jc04tpt1nbM-";menu.appendChild(list);
    names.forEach((nm,idx)=>{
      const it=e.createElement("div");it.className="Z-c0hmPI-Ps-";it.setAttribute("role","option");it.textContent=nm;
      it.addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();onPick(idx,nm);menu.style.display="none";});
      list.appendChild(it);
    });
    u.appendChild(menu);
    return menu;
  };
  const openMenu=(menu,cb,ev)=>{ev.preventDefault();ev.stopPropagation();if(menu.style.display!=="none"){menu.style.display="none";return;}const r=cb.getBoundingClientRect(),ur=u.getBoundingClientRect();menu.style.left=Math.round(r.left-ur.left)+"px";menu.style.top=Math.round(r.bottom-ur.top)+"px";menu.style.display="block";setTimeout(()=>e.addEventListener("click",()=>{menu.style.display="none";},{once:true}),0);};
  const cb=u.querySelector('[role="combobox"]');
  if(cb){
    const lab=cb.querySelector("span"),names=[E("Achievements_Filter_All","All Achievements"),E("Achievements_Filter_Unlocked","Unlocked Achievements"),E("Achievements_Filter_Locked","Locked Achievements")],modes=["all","un","lock"];
    const menu=makeMenu("data-taiga-ach-menu",names,(idx,nm)=>{mode=modes[idx];lab&&(lab.textContent=names[idx]);apply();});
    cb.addEventListener("click",ev=>openMenu(menu,cb,ev));
  }
  // Sort dropdown (second combobox): Unlock Date / Rarity, reordering rows
  // within their container. Native menu look, same open/close behaviour.
  const combos=[...u.querySelectorAll('[role="combobox"]')];
  const sortCb=combos[1];
  if(sortCb){
    const lab=sortCb.querySelector("span");
    const names=[E("Achievements_Sort_UnlockDate","Unlock Date"),E("Achievements_Sort_Rarity","Rarity")],modes=["date","rarity"];
    const sortRows=kind=>{
      const rows=[...u.querySelectorAll('[data-taiga-earned]')];
      if(!rows.length)return;
      const parent=rows[0].parentElement;
      const slotOf=R=>R.querySelector('[data-taiga-ach-icon]');
      const pctOf=R=>{const s=slotOf(R),a=s?s.getAttribute('data-taiga-ach-pct'):'';if(a!=null&&a!==""){const n=Number(a);if(isFinite(n))return n;}const p=R.querySelector('[data-taiga-pct]');const t=p?(p.textContent||'').trim():'';const n=parseFloat(t);return isFinite(n)?n:999;};
      const dateOf=R=>{const s=slotOf(R);return Number(s?s.getAttribute('data-taiga-ach-unlock'):0)||0;};
      const cmp=(a,b)=>kind==='date'?dateOf(b)-dateOf(a):pctOf(a)-pctOf(b);
      const sections=[];let cur=null;
      [...parent.children].forEach(ch=>{
        if(ch.matches('.JI70sNXU-F0-')){cur={head:ch,rows:[]};sections.push(cur);}
        else if(ch.matches('[data-taiga-earned]')){if(!cur){cur={head:null,rows:[]};sections.push(cur);}cur.rows.push(ch);}
      });
      sections.forEach(s=>{
        s.rows.sort(cmp);
        if(s.head)parent.appendChild(s.head);
        s.rows.forEach(R=>parent.appendChild(R));
      });
      stagger();
    };
    const menu=makeMenu("data-taiga-sort-menu",names,(idx,nm)=>{lab&&(lab.textContent=nm);sortRows(modes[idx]);});
    sortCb.addEventListener("click",ev=>openMenu(menu,sortCb,ev));
  }
  const secs=[...u.querySelectorAll('[class*="GlobalProgressSection"]:not([data-taiga-global-section])')];
  const tables=[...u.querySelectorAll('.mO--At6y9Bk-')];
  // Native "show global progress" state: eEtCL8zfSBU- on the table container
  // reveals globe+percentage through Steam's own max-width/opacity transitions.
  const applyGlobal=on=>{secs.forEach(R=>{R.style.display=on?"":"none"});tables.forEach(x=>x.classList.toggle("eEtCL8zfSBU-",!!on));};
  // Native stagger: reproduce Steam's nth-child --transition-delay sequence
  // (0s, 25ms, 50ms... capped at .5s) on each row.
  const stagger=()=>u.querySelectorAll('[data-taiga-earned]').forEach((R,i)=>R.style.setProperty("--transition-delay",(Math.min(500,i*25)/1000)+"s"));
  stagger();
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
