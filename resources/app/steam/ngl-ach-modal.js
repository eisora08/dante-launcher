async function wa(e,t){
  Vi(e);
  // Steam games: let Steam's own achievements page/modal open. Dante's modal
  // is only for games where Steam renders nothing (non-Steam shortcuts).
  // A Dante shortcut with a linked Steam app paints Steam's native wording
  // too (Virtual Cottage 2), so the text check alone must not skip: only
  // bail when there is no Dante achievements section on the page at all.
  let n=Tt(e);if(!n||String(t.metadata_appid||t.appid)!==n.steamAppId)return;
  try{if(!e.getElementById("gdl-achievements-section")&&[...e.querySelectorAll("span,div")].some(x=>!x.closest('[id^="gdl-"]')&&/You.ve unlocked \d+ \/ \d+|Pinned Achievements \(\d+\)|Has desbloqueado \d+ \/ \d+|Logros fijados \(\d+\)|Você desbloqueou \d+ \/ \d+|Vous avez débloqué \d+ \/ \d+|Du hast \d+ von \d+/i.test(x.textContent||"")))return;}catch(_){}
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
  const date24=sec=>{const d=new Date(sec*1000);if(isNaN(d.getTime()))return"";let mo="";try{mo=new Intl.DateTimeFormat(void 0,{month:"short"}).format(d).replace(/\.$/,"");}catch(_){mo=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()];}const p=n=>String(n).padStart(2,"0");return`${mo} ${d.getDate()}, ${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`;};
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
  const lang=String(typeof Ht==="function"?Ht():"english").toLowerCase();
  const rareWord=({spanish:"raro",latam:"raro",brazilian:"rara",french:"rare",german:"selten",italian:"raro",portuguese:"rara"}[lang]||"rare");
  const rareTxt=rareUnlocked?rareUnlocked+" "+rareWord:"";
  const pt=o.playtime||{},pfm=m=>{m=Math.max(0,Number(m)||0);return m>=60?(m/60).toFixed(1)+" h":m+" min";};
  const playTxt=pt.ok?E("Achievements_HeaderStats_Playtime_Label","Play time")+": "+pfm(pt.minutes_forever)+" · "+v("last_two_weeks","Last 2 weeks")+": "+pfm(pt.minutes_last_two_weeks):(o.minutes?E("Achievements_HeaderStats_Playtime_Label","Play time")+": "+pfm(o.minutes):"");
  let page=__TAIGA_ACH_T__.page
    .split("__TITLE__").join(esc(r.name||o.name||""))
    .split("__COVER__").join(esc(r.iconImage||r.headerImage||""))
    .split("__HERO__").join(esc(r.heroImage||r.headerImage||""))
    .split("__ACH_LABEL__").join(esc(E("AppDetails_Achievements","Achievements")+": "+o.unlocked+" / "+o.total))
    .split("__PLAYTIME__").join(esc(playTxt))
    .split("__UNLOCKED_LABEL__").join(esc(v("achievements_unlocked","{unlocked} of {total} achievements unlocked",{unlocked:o.unlocked,total:o.total}))+' <span data-taiga-unlocked-label="1" class="oDEFTUumdv8-" style="--text-color: var(--color-text-body-description);">('+pct+'%)</span>')
    .split("__RARE__").join(rareTxt?'<span class="RIS7imY3rYQ- oDEFTUumdv8- hyh2usV4JzY-" style="--white-space: nowrap;">'+esc(rareTxt)+'</span>':"")
    .split("__GRID__").join(o.unlocked+"fr "+Math.max(0,o.total-o.unlocked)+"fr")
    .split("__ROWS__").join(rows);
  const closeSvg='<svg version="1.1" xmlns="http://www.w3.org/2000/svg" class="SVGIcon_Button SVGIcon_X_Line" width="256" height="256" viewBox="0 0 256 256" fill="none"><line fill="none" stroke-width="45" stroke-miterlimit="10" x1="212" y1="212" x2="44" y2="44"></line><line fill="none" stroke-width="45" stroke-miterlimit="10" x1="44" y1="212" x2="212" y2="44"></line></svg>';
  u.innerHTML='<div class="VYkhSm5FPfE-">'+page+'<div class="gXgENsjUNSk-" role="button" aria-label="'+esc(E("Close","Close"))+'">'+closeSvg+'</div></div>';
  wrap.appendChild(u);e.body.appendChild(wrap);f();
  // Estado perfecto (100%) — clona la estructura nativa del header Steam:
  // wrapper hzuF9M5ShnE- con capa de fondo (mosaico NyqmifTXxEc- + estrellas
  // rTzSEwIOQwQ-) FUERA de la card F0eRwJLT4Nw-, y award como flex item a la
  // izquierda del texto. Sin estilos propios: todo lo pinta el CSS de Steam.
  if(o.total>0&&o.unlocked>=o.total){
   const labSpan=u.querySelector('span[data-taiga-unlocked-label="1"]');
   const card=labSpan?labSpan.closest(".F0eRwJLT4Nw-"):null;
   if(card&&card.parentElement){
    const starPath="M0.587033 11.2579L5.19606 9.85212C7.18647 9.24314 8.76501 7.75052 9.43443 5.83676L11.3101 0.476669C11.3336 0.404102 11.3734 0.344339 11.419 0.283155C11.4425 0.254698 11.4646 0.227663 11.494 0.199205C11.5632 0.138022 11.6426 0.0825266 11.7338 0.0498009C11.7617 0.0384177 11.797 0.0270346 11.8309 0.0227661C11.8824 0.0056914 11.9397 0 11.9971 0C12.0545 0 12.1118 0.0056914 12.1633 0.0227661C12.1972 0.0284577 12.2325 0.0398408 12.2604 0.0498009C12.3634 0.0882182 12.4488 0.143714 12.5179 0.214857C12.5517 0.241892 12.5752 0.27604 12.5988 0.308769C12.6326 0.35857 12.6621 0.414065 12.6841 0.473825L14.5598 5.83391C15.235 7.74771 16.8076 9.24187 18.8025 9.84928L23.4116 11.2551C23.7602 11.3604 24 11.6748 24 12.0291C24 12.3663 23.7823 12.6709 23.4571 12.7932L18.4185 14.6629C16.6458 15.3217 15.2557 16.6934 14.6098 18.4236L12.6944 23.529C12.6782 23.5717 12.6444 23.603 12.6209 23.6414C12.6061 23.6656 12.5929 23.6884 12.5752 23.7112C12.5458 23.7496 12.5164 23.7837 12.4781 23.815C12.4193 23.8677 12.3516 23.9132 12.2766 23.9445C12.231 23.9616 12.1854 23.9787 12.1398 23.9829L11.9912 24C11.9456 24 11.9 23.9943 11.8544 23.9829C11.8088 23.9772 11.7632 23.9602 11.7176 23.9445C11.6455 23.9132 11.5808 23.8691 11.5219 23.8179C11.4837 23.7851 11.4528 23.751 11.4219 23.7112C11.4013 23.6855 11.3866 23.6571 11.3704 23.6286C11.3498 23.5945 11.3204 23.5674 11.3071 23.529L9.39176 18.4236C8.74005 16.6919 7.34989 15.3204 5.57709 14.6629L0.53844 12.7932C0.211861 12.6709 6.89772e-06 12.3664 6.89772e-06 12.0291C-0.00146421 11.6777 0.232497 11.3618 0.587033 11.2579Z";
    // 1) Wrapper nativo alrededor de la card (el fondo vive aquí, no en la card).
    const wrapBg=e.createElement("div");
    wrapBg.className="_3HgSSqEdwS4- xtBr-L5Owus- hzuF9M5ShnE- q4Z2slQyh-4-";
    card.parentElement.insertBefore(wrapBg,card);
    wrapBg.appendChild(card);
    // 2) Capa de fondo nativa: mosaico de iconos (640x448) + 20 estrellas.
    const bg=e.createElement("div");
    bg.className="_3HgSSqEdwS4- xtBr-L5Owus- lr16tXpmDlY- pu307mR4Z4Y-";
    bg.setAttribute("aria-hidden","true");
    let bgHtml="";
    const icons=[...new Set(ach.filter(a=>a.icon).map(a=>a.icon))];
    if(icons.length){
     let imgs="";
     for(let ti=0;ti<70;ti++){
      const ic=icons[ti%icons.length];
      imgs+='<image href="'+esc(ic)+'" x="'+((ti%10)*64)+'" y="'+(Math.floor(ti/10)*64)+'" width="64" height="64"></image>';
     }
     bgHtml+='<div class="NyqmifTXxEc-" style="--tile-width: 640px;"><svg class="_8NZheMlrb54-" aria-hidden="true"><defs><pattern id="gdl-ach-icons" patternUnits="userSpaceOnUse" width="640" height="448">'+imgs+'</pattern></defs><rect width="100%" height="100%" fill="url(#gdl-ach-icons)"></rect></svg></div>';
    }
    const scales=[0.8947,0.7895,0.5789,0.9474,0.3684,0.3158,1,0.1579,0.7368,0.002,0.4737,0.2632,0.8421,0.4211,0.6842,0.1053,0.0526,0.6316,0.2105,0.5263];
    let stars="";
    for(let si=0;si<20;si++){
     const d=(0.025+0.05*si).toFixed(3);
     stars+='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="var(--color-blue-8)" class="yoUvp5GQFfU-" width="16" height="16" style="--delay: '+d+'; --scale: '+scales[si]+';"><path d="'+starPath+'"></path></svg>';
    }
    bgHtml+='<div class="_3HgSSqEdwS4- xtBr-L5Owus- rTzSEwIOQwQ-">'+stars+'</div>';
    bg.innerHTML=bgHtml;
    wrapBg.insertBefore(bg,card);
    // 3) Award nativo como flex item de la fila, antes de la columna de texto/barra.
    if(labSpan){
     const rowEl=labSpan.closest(".zJ6-t0HvtWA-");
     let textCol=labSpan;
     while(textCol&&textCol.parentElement&&textCol.parentElement!==rowEl)textCol=textCol.parentElement;
     if(rowEl&&textCol&&textCol.parentElement===rowEl){
      const awardSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 24" fill="none"><defs><linearGradient id="svgid_pg_rh5" x1="7.8579" y1="14.3641" x2="7.8579" y2="25.1901" gradientUnits="userSpaceOnUse"><stop offset="0.168269" stop-color="#1A9FFF"></stop><stop offset="1" stop-color="#1465CF"></stop></linearGradient></defs><g><path fill-rule="evenodd" clip-rule="evenodd" fill="url(#svgid_pg_rh5)" d="M13.48 23.2439V23.8926H2.23582V23.2439H13.48ZM12.637 22.3516H3.07869V23.2439H12.637V22.3516ZM9.24241 21.1553H11.0107L13.0475 16.1082H11.3176L9.24241 17.4056L9.24348 21.1553L9.24241 21.1553Z"></path><path fill="url(#svgid_pg_rh5)" d="M6.47385 21.1553H4.70556L2.66825 16.1082H4.80856L6.47385 17.4056V21.1553Z"></path><path fill-rule="evenodd" clip-rule="evenodd" fill="#1A9FFF" d="M10.0846 2.33648H13.3393V5.59121L15.5688 7.89135L13.3393 10.1915V13.4462H10.0846L7.78442 15.6758L5.48428 13.4462H2.22955V10.1915L0 7.89135L2.22955 5.59121V2.33648H5.48428L7.78442 0.106934L10.0846 2.33648ZM9.06155 4.80929C8.45205 4.55683 7.78095 4.49061 7.1339 4.61924C6.48675 4.74797 5.89221 5.066 5.42563 5.53257C4.95906 5.99914 4.64104 6.59368 4.51231 7.24084C4.38367 7.88789 4.4499 8.55898 4.70236 9.16848C4.95484 9.77777 5.38229 10.2985 5.93062 10.665C6.47925 11.0316 7.12458 11.2275 7.78442 11.2275C8.2228 11.2285 8.65743 11.1429 9.06263 10.9756C9.46772 10.8083 9.83546 10.5622 10.1454 10.2523C10.4553 9.94239 10.7013 9.57465 10.8686 9.16957C11.036 8.76436 11.1216 8.32974 11.1206 7.89135C11.1206 7.23152 10.9246 6.58619 10.558 6.03756C10.1916 5.48922 9.67084 5.06177 9.06155 4.80929Z"></path><defs><clipPath id="svgid_pg_rh7"><path fill-rule="evenodd" clip-rule="evenodd" d="M13.48 23.2439V23.8926H2.23582V23.2439H13.48ZM12.637 22.3516H3.07869V23.2439H12.637V22.3516ZM9.24241 21.1553H11.0107L13.0475 16.1082H11.3176L9.24241 17.4056L9.24348 21.1553L9.24241 21.1553Z"></path><path d="M6.47385 21.1553H4.70556L2.66825 16.1082H4.80856L6.47385 17.4056V21.1553Z"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M10.0846 2.33648H13.3393V5.59121L15.5688 7.89135L13.3393 10.1915V13.4462H10.0846L7.78442 15.6758L5.48428 13.4462H2.22955V10.1915L0 7.89135L2.22955 5.59121V2.33648H5.48428L7.78442 0.106934L10.0846 2.33648ZM9.06155 4.80929C8.45205 4.55683 7.78095 4.49061 7.1339 4.61924C6.48675 4.74797 5.89221 5.066 5.42563 5.53257C4.95906 5.99914 4.64104 6.59368 4.51231 7.24084C4.38367 7.88789 4.4499 8.55898 4.70236 9.16848C4.95484 9.77777 5.38229 10.2985 5.93062 10.665C6.47925 11.0316 7.12458 11.2275 7.78442 11.2275C8.2228 11.2285 8.65743 11.1429 9.06263 10.9756C9.46772 10.8083 9.83546 10.5622 10.1454 10.2523C10.4553 9.94239 10.7013 9.57465 10.8686 9.16957C11.036 8.76436 11.1216 8.32974 11.1206 7.89135C11.1206 7.23152 10.9246 6.58619 10.558 6.03756C10.1916 5.48922 9.67084 5.06177 9.06155 4.80929Z"></path></clipPath><linearGradient id="svgid_pg_rh8" gradientUnits="userSpaceOnUse" x1="-1.049258975546973" y1="2.8828153424753964" x2="49.04925897554698" y2="21.117184657524604"><stop offset="0.4" stop-color="white" stop-opacity="0"></stop><stop offset="0.5" stop-color="white"></stop><stop offset="0.6" stop-color="white" stop-opacity="0"></stop></linearGradient></defs><g clip-path="url(#svgid_pg_rh7)" pointer-events="none"><rect class="ljyoG-DmAzQ-" x="0" y="0" width="48" height="24" fill="url(#svgid_pg_rh8)"></rect></g></g></svg>';
      const sp=[[35,20,0,12],[80,60,.3,9],[55,85,.55,11],[95,15,.8,8]];
      let sparks="";
      for(const [sx,sy,sd,ss] of sp){
       sparks+='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="wupAQDRU0Oc-" style="--sparkle-x: '+sx+'%; --sparkle-y: '+sy+'%; --sparkle-delay: '+sd+'; --sparkle-size: '+ss+'px;"><path d="'+starPath+'"></path></svg>';
      }
      const awardWrap=e.createElement("div");
      awardWrap.setAttribute("aria-hidden","true");
      awardWrap.className="tAC3I9C0M5A- Bj8vGJI7AGo- oln6i1TGpO0- PmISXgz3FoQ-";
      awardWrap.setAttribute("style","--position: relative; --direction: row; --gap: var(--spacing-2);");
      awardWrap.innerHTML='<div class="_3HgSSqEdwS4- xtBr-L5Owus-"><div class="Bj8vGJI7AGo- rC6xro2ZWbk- oln6i1TGpO0- PmISXgz3FoQ-" style="--direction: row; --align: center; --gap: var(--spacing-0);"><span class="lZEi3h4e520-" style="--award-base: 40px;"><span class="DCmcOlBUfIY-" style="--shine-index: 0;">'+awardSvg+'</span><div class="JOlv77xMG8U-" aria-hidden="true">'+sparks+'</div></span></div></div>';
      rowEl.insertBefore(awardWrap,textCol);
     }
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
