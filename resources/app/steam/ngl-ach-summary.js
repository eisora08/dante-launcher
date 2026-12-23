function Lg(e,t=6,n){
  if(e.total<=0)return"";
  const sig=wr(e), pct=mr(e), all=e.achievements||[];
  const earned=all.filter(g=>g.earned).sort(al), locked=all.filter(g=>!g.earned).sort(Ld);
  const name=g=>C(g.display_name||g.name||"");
  const desc=g=>C(g.description||"");
  // Native markup (captured from this build's library details) with the native
  // class names, so Steam's stylesheet owns every colour. Nothing is hardcoded
  // here except the structural custom properties the native markup also sets.
  // Hover card: same structure Steam renders for its own achievement tooltip
  // (captured live from this build), so the native stylesheet paints it.
  const isRare=g=>{const p=g?.global_percent??g?.globalPercent;return p!=null&&isFinite(Number(p))&&Number(p)<10;};
  // Native rare-achievement glow, exactly as Steam renders it in the library
  // (markup taken from the client): an overlay before the image plus a class
  // on the image. The stylesheet owns the look.
  const glow=g=>isRare(g)?`<div class="pZot2CAG0rQ-"><div class="tzerkVxSWek-"><div class="rl2nPtOHt2k-"></div></div></div>`:"";
  const iconCls=g=>`CK7wluN09Eo-${isRare(g)?" HTU-WDYrxMw-":""}`;
  // Estado perfecto (100%), panel exterior LIMPIO como el nativo: solo la
  // insignia azul nativa junto a la barra de progreso (no junto al texto),
  // sin padding extra y sin conteo de raros (eso va solo en el modal).
  // Sin fondo del juego ni estrellas aquí.
  const complete=e.total>0&&e.unlocked>=e.total;
  const pgBadge=complete?'<div class="Bj8vGJI7AGo- rC6xro2ZWbk- oln6i1TGpO0- PmISXgz3FoQ-" style="--direction: row; --align: center; --gap: var(--spacing-0);"><span class="lZEi3h4e520-" style="--award-base: 32px;"><span class="DCmcOlBUfIY-" style="--shine-index: 0;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 24" fill="none"><defs><linearGradient id="svgid_ssr_rgg" x1="7.8579" y1="14.3641" x2="7.8579" y2="25.1901" gradientUnits="userSpaceOnUse"><stop offset="0.168269" stop-color="#1A9FFF"></stop><stop offset="1" stop-color="#1465CF"></stop></linearGradient></defs><g><path fill-rule="evenodd" clip-rule="evenodd" fill="url(#svgid_ssr_rgg)" d="M13.48 23.2439V23.8926H2.23582V23.2439H13.48ZM12.637 22.3516H3.07869V23.2439H12.637V22.3516ZM9.24241 21.1553H11.0107L13.0475 16.1082H11.3176L9.24241 17.4056L9.24348 21.1553L9.24241 21.1553Z"></path><path fill="url(#svgid_ssr_rgg)" d="M6.47385 21.1553H4.70556L2.66825 16.1082H4.80856L6.47385 17.4056V21.1553Z"></path><path fill-rule="evenodd" clip-rule="evenodd" fill="#1A9FFF" d="M10.0846 2.33648H13.3393V5.59121L15.5688 7.89135L13.3393 10.1915V13.4462H10.0846L7.78442 15.6758L5.48428 13.4462H2.22955V10.1915L0 7.89135L2.22955 5.59121V2.33648H5.48428L7.78442 0.106934L10.0846 2.33648ZM9.06155 4.80929C8.45205 4.55683 7.78095 4.49061 7.1339 4.61924C6.48675 4.74797 5.89221 5.066 5.42563 5.53257C4.95906 5.99914 4.64104 6.59368 4.51231 7.24084C4.38367 7.88789 4.4499 8.55898 4.70236 9.16848C4.95484 9.77777 5.38229 10.2985 5.93062 10.665C6.47925 11.0316 7.12458 11.2275 7.78442 11.2275C8.2228 11.2285 8.65743 11.1429 9.06263 10.9756C9.46772 10.8083 9.83546 10.5622 10.1454 10.2523C10.4553 9.94239 10.7013 9.57465 10.8686 9.16957C11.036 8.76436 11.1216 8.32974 11.1206 7.89135C11.1206 7.23152 10.9246 6.58619 10.558 6.03756C10.1916 5.48922 9.67084 5.06177 9.06155 4.80929Z"></path></g></svg></span></span></div>':"";
  const pgHeadTxt=complete?C(v("all_achievements_unlocked","You've unlocked all {total} achievements! {unlocked}/{total}",{unlocked:e.unlocked,total:e.total})):C(v("achievements_unlocked","{unlocked} of {total} achievements unlocked",{unlocked:e.unlocked,total:e.total}));
  const tipbox=g=>{
    const gp=g.global_percent??g.globalPercent, known=g.global_percent_known??(gp!=null);
    const pctLine=known&&gp!=null?`<span class="oDEFTUumdv8-" style="--text-color: var(--color-text-body-subtitle);${isRare(g)?"color:#FFD60A;":""}">${C(v("players_have_achievement","{percent}% of players have this achievement",{percent:Number(gp).toFixed(1)}))}</span>`:"";
    const dateLine=g.earned&&g.earned_time?`<span class="oDEFTUumdv8-" style="--text-color: var(--color-text-body-subtitle);">${C(v("unlocked_on","Unlocked {date}",{date:(typeof __taigaAchDate==="function"?__taigaAchDate(g.earned_time):"")}))}</span>`:"";
    const iconHtml=`<div class="dc7pWlMQLmU-" style="width:96px;height:96px;flex:0 0 auto;position:relative">${glow(g)}<img class="${iconCls(g)}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block" src="${C(g.icon||"")}"></div>`;
    return`<div class="gdl-ach-tipbox"><div class="GHgOdVtfrgI- Bj8vGJI7AGo- _2KGKjN-sgQI- PmISXgz3FoQ-" style="--background: var(--color-dull-8); --direction: column; --icon-size: 96px;"><div class="icJTR-r-wDw- BfBoDdNJ2hc- _6EO-B9227bY- Bj8vGJI7AGo- oln6i1TGpO0- PmISXgz3FoQ-" style="--min-width: calc(4 * var(--icon-size)); --max-width: calc(4 * var(--icon-size)); --direction: row; --gap: var(--spacing-3);">${iconHtml}<div class="xuzc3QDXAUA- Bj8vGJI7AGo- _2AVS3LuARvU- oln6i1TGpO0- PmISXgz3FoQ-" style="--flex-grow: 1; --direction: column; --justify: start; --gap: var(--spacing-3);position:relative;z-index:1;"><span class="RIS7imY3rYQ- oDEFTUumdv8-" style="--text-color: var(--color-text-body-title);">${name(g)}</span><span class="oDEFTUumdv8-" style="--text-color: var(--color-text-body-subtitle);">${desc(g)}</span></div></div><div class="icJTR-r-wDw- Bj8vGJI7AGo- oln6i1TGpO0- okfAhWg-xsA- PmISXgz3FoQ-" style="--direction: column; --gap: var(--spacing-2);position:relative;z-index:1;">${dateLine}${pctLine}</div></div></div>`;
  };
  const icon=(g,isLocked,idx,len)=>{
    const src=isLocked?(g.icon_gray||g.icon):g.icon;if(!src)return"";
    const side=idx===0?" gdl-tip-left":(idx>=len-1?" gdl-tip-right":"");
    return`<div class="dc7pWlMQLmU- gOQB7sP1H2s- gdl-ach-tip${side}" data-gdl-ach-item="1">${!isLocked?glow(g):""}<img class="${isLocked?"CK7wluN09Eo-":iconCls(g)}" loading="lazy" alt="${name(g)}" src="${C(src)}">${tipbox(g)}</div>`;
  };
  const more=()=>`<div class="LXuyTO7ejPo- sa-yPhXDpWI- Yf-BDVYAocE- ZHwuNyPjFYY- _60WSfkXr2MM- uGLQ-lijlWA- Bj8vGJI7AGo- _2AVS3LuARvU- gOQB7sP1H2s- PmISXgz3FoQ-" data-gdl-ach-more="1" style="--width: var(--icon-size); --height: var(--icon-size); --flex-shrink: 0; --border-color: var(--color-dull-9); --text-align: center; --direction: column; --justify: space-around; display: none;"><span class="onLSYXBtvEU- RIS7imY3rYQ- oDEFTUumdv8-" data-gdl-ach-more-count="1" style="--text-weight: var(--font-weight-heavy); --text-color: var(--color-text-body-title);">+0</span></div>`;
  // Native Steam sizes this grid with columns: repeat(auto-fill, 48px) and
  // reads the resolved grid tracks through ResizeObserver (JWt/qWt). Render
  // every icon here; __taigaAchFit() then reveals only what fits and reserves
  // the last cell for the +N tile, exactly like the native summary.
  const row=(list,isLocked)=>{if(!list.length)return"";const items=list;
    return`<div class="_5Hx3QdjAWRs- n7tV1f0-oi8- Ptd-YqbMTf8- DpD67dmxucQ- ZwJja6fjHhk- gdl-ach-row" data-gdl-ach-row="1" style="--grid-columns: repeat(auto-fill, var(--icon-size)); --grid-rows: repeat(1, var(--icon-size)); --grid-gap: var(--spacing-1); --icon-size: 48px; overflow: hidden; max-height: var(--icon-size);">${items.map((g,i)=>icon(g,isLocked,i,items.length)).join("")}${more()}</div>`;};
  const first=earned[0]||null;
  const featured=first?`<div role="link" class="WDeStG3BNfE- _7mJocCW7zqE- bMKyi3s4qkA- Panel" tabindex="0"><div class="dc7pWlMQLmU- aRYsvwVJVEc- gdl-ach-tip gdl-tip-left">${glow(first)}<img class="${iconCls(first)}" loading="lazy" alt="${name(first)}" src="${C(first.icon||"")}">${tipbox(first)}</div><div class="_5uKxIzwAE-U-"><div class="wbX1SNFc-dk-">${name(first)}</div><div class="ZwALGlXkFIw-">${desc(first)}</div></div></div>`:"";
  const lockedBlock=locked.length?`<div class="H8XUB95CsZU- W-ZPULm0AOI-"><div class="mMpcOlH36Rc-">${C(v("locked_achievements","Locked Achievements"))}</div>${row(locked,true)}</div>`:"";
  const bar=`<div class="sa-yPhXDpWI- zANRA1HSa28- GHgOdVtfrgI- yMG3LQVyb4c- _5Hx3QdjAWRs- DpD67dmxucQ-" style="--height: 10px; --background: var(--color-dull-1); --overflow: hidden; --grid-columns: ${e.unlocked}fr ${Math.max(0,e.total-e.unlocked)}fr;"><div class="_3HgSSqEdwS4- xtBr-L5Owus- tfw018uk03s-"></div><div class="_3HgSSqEdwS4- xtBr-L5Owus-"></div></div>`;
  // Native hover feel: a short delay before showing, then a fade; leaving (or
  // moving to another icon) fades out immediately and the next one waits again.
  const tipCss=`<style id="gdl-la-tip-style">.gdl-ach-tip{position:relative}.gdl-ach-tip .gdl-ach-tipbox{position:absolute;left:50%;top:calc(100% + 8px);transform:translateX(-50%);z-index:10060;width:max-content;max-width:min(384px,80vw);pointer-events:none;text-align:left;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}.gdl-ach-tip:hover .gdl-ach-tipbox{opacity:1;visibility:visible;transition:opacity .18s ease .45s,visibility 0s linear .45s}.gdl-ach-tip.gdl-tip-left .gdl-ach-tipbox{left:0;transform:none}.gdl-ach-tip.gdl-tip-right .gdl-ach-tipbox{left:auto;right:0;transform:none}</style>`;
  // The native section card already wraps this injection point (verified on
  // Steam and non-Steam games), so only the inner header/body are emitted:
  // rendering another region+card produced a double container.
  return`${tipCss}<div class="gdl-la-summary${complete?" is-complete":""}" style="display:contents" data-gdl-local-ach="1" data-gdl-achievement-signature="${C(sig)}"><div class="xHIANR30EtQ- z6sl2O9fNqw-"><div class="XBJQJ9hzHpI-"><span>${pgHeadTxt}</span><span class="UUwtu-7VI8U-"> (${pct}%)</span></div>${complete?`<div style="display:flex;align-items:center;gap:10px;margin-top:6px">${pgBadge}<div class="_53OO-O0YPtI-" style="flex:1 1 auto;min-width:0"><div class="_3HgSSqEdwS4- xtBr-L5Owus- ESnJOFxgfPQ-">${bar}</div></div></div>`:`<div class="_53OO-O0YPtI-"><div class="_3HgSSqEdwS4- xtBr-L5Owus- ESnJOFxgfPQ-">${bar}</div></div>`}</div><div class="_7Ul8rpgfZss-">${featured}${row(earned.slice(first?1:0),false)}${lockedBlock}<button type="button" class="gdl-la-view d3J8HVSgp8Y- X7iFWcf0VTY- DialogButton _DialogLayout Secondary Focusable" role="button">${C(v("view_all_achievements","View all achievements"))}</button></div></div>`;
}
function __taigaAchFit(root){
  try{
    if(!root)return function(){};
    var doc=root.ownerDocument,win=doc&&doc.defaultView;
    if(!win)return function(){};
    var rows=Array.prototype.slice.call(root.querySelectorAll('[data-gdl-ach-row]'));
    if(!rows.length)return function(){};
    var fitRow=function(row){
      if(!row||!row.isConnected||!row.getClientRects().length||!row.clientWidth)return;
      var cs=win.getComputedStyle(row);
      if(!cs||cs.display==='none')return;
      var raw=cs.gridTemplateColumns||'';
      var cols=raw.split(/\s+/).filter(function(t){return /px$/.test(t);}).length;
      if(!cols)return;
      var items=row.querySelectorAll('[data-gdl-ach-item]');
      var count=items.length;
      var overflow=count>cols;
      var shown=overflow?Math.max(0,cols-1):count;
      for(var i=0;i<count;i++){
        var el=items[i];
        var hide=i>=shown;
        var next=hide?'none':'';
        if(el.style.display!==next)el.style.display=next;
        if(!hide&&el.classList){
          var isFirst=i===0;
          var isLast=shown>1&&i===shown-1;
          el.classList.toggle('gdl-tip-left',isFirst);
          el.classList.toggle('gdl-tip-right',!isFirst&&isLast);
        }
      }
      var more=row.querySelector('[data-gdl-ach-more]');
      if(more){
        var nextMore=overflow?'':'none';
        if(more.style.display!==nextMore)more.style.display=nextMore;
        if(overflow){
          var span=more.querySelector('[data-gdl-ach-more-count]');
          if(span)span.textContent='+'+(count-shown);
        }
      }
    };
    var runAll=function(){for(var i=0;i<rows.length;i++)fitRow(rows[i]);};
    var schedule=function(){try{if(typeof win.requestAnimationFrame==='function')win.requestAnimationFrame(runAll);else setTimeout(runAll,0);}catch(_){try{setTimeout(runAll,0);}catch(__){}}};
    if(typeof win.ResizeObserver==='function'){
      var ro=new win.ResizeObserver(runAll);
      for(var i=0;i<rows.length;i++)ro.observe(rows[i]);
      try{runAll();}catch(_){}
      schedule();
      return function(){try{ro.disconnect();}catch(_){}};
    }
    win.addEventListener('resize',runAll);
    try{runAll();}catch(_){}
    schedule();
    return function(){try{win.removeEventListener('resize',runAll);}catch(_){}};
  }catch(_){return function(){};}
}
