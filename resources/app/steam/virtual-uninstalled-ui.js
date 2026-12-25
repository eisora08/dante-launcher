/* Dante Launcher: contraparte da biblioteca para os atalhos virtualmente não
   instalados. O estado visual vem do appStore (SharedJSContext); aqui só
   preservamos o duplo clique/Enter para que o jogo continue abrindo. */
(() => {
 'use strict';
 const KEY = '__TAIGA_VIRTUAL_UI__';
 const previous = window[KEY];
 if (previous && typeof previous.destroy === 'function') { try { previous.destroy(); } catch {} }
 const state = {ids: new Set(), byTitle: new Map(), timer: null, queued: 0};

 function readGames() {
  const games = Array.isArray(window.__TAIGA_GAMES__) ? window.__TAIGA_GAMES__ : [];
  const ids = new Set(), byTitle = new Map();
  for (const g of games) {
   const id = Number(g && g.appId) || 0;
   if (!id || g.demo || g.hidden || g.status !== 'NOT_INSTALLED') continue;
   ids.add(id);
   if (g.title) byTitle.set(String(g.title).trim().toLowerCase(), id);
  }
  const changed = ids.size !== state.ids.size || [...ids].some(id => !state.ids.has(id));
  state.ids = ids; state.byTitle = byTitle;
  if (changed) scheduleRefresh();
  return changed;
 }

 function scheduleRefresh() {
  clearTimeout(state.queued);
  state.queued = setTimeout(() => {
   // Força a lista virtualizada a redesenhar as linhas visíveis com o novo estado.
   try { window.dispatchEvent(new Event('resize')); } catch {}
   try {
    const grid = document.querySelector('.ReactVirtualized__Grid');
    if (grid) { const top = grid.scrollTop; grid.scrollTop = top + 1; requestAnimationFrame(() => { grid.scrollTop = top; }); }
   } catch {}
  }, 120);
 }

 function fiberOf(node) {
  for (const key of Object.keys(node || {})) if (key.startsWith('__reactFiber$')) return node[key];
  return null;
 }

 function appIdFromRow(target) {
  const element = target && target.nodeType === 1 ? target : target && target.parentElement;
  if (!element) return 0;
  const cell = element.closest('[role=gridcell]') || element.closest('.Focusable') || element;
  const nodes = [cell, ...cell.querySelectorAll('*')];
  for (const node of nodes) {
   let fiber = fiberOf(node);
   for (let i = 0; i < 14 && fiber; i++, fiber = fiber.return) {
    const props = fiber.memoizedProps;
    const item = props && (props.item || props.overview || props.app);
    const id = Number(item && item.appid) || 0;
    if (id) return id;
   }
  }
  const title = String(cell.innerText || '').split('\n')[0].trim().toLowerCase();
  return title ? state.byTitle.get(title) || 0 : 0;
 }

 function launch(id) {
  const apps = window.SteamClient && window.SteamClient.Apps;
  if (!apps) return false;
  try {
   let result = null;
   if (typeof apps.RunGame === 'function') result = apps.RunGame(Number(id) >>> 0, '', -1);
   else if (typeof apps.LaunchNonSteamApp === 'function') result = apps.LaunchNonSteamApp(Number(id) >>> 0);
   else return false;
   if (result && typeof result.catch === 'function') result.catch(() => {});
   return true;
  } catch { return false; }
 }

 function intercept(event, key) {
  if (!state.ids.size) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (key && target.closest('input,textarea,select,[contenteditable="true"]')) return;
  const cell = target.closest('[role=gridcell]');
  if (!cell) return;
  const id = appIdFromRow(cell);
  if (!id || !state.ids.has(id)) return;
  if (launch(id)) {
   event.preventDefault();
   event.stopImmediatePropagation();
   event.stopPropagation();
  }
 }

 const onDoubleClick = event => intercept(event, false);
 const onKeyDown = event => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  intercept(event, true);
 };
 document.addEventListener('dblclick', onDoubleClick, true);
 document.addEventListener('keydown', onKeyDown, true);

 const refresh = () => readGames();
 const interval = setInterval(refresh, 1500);
 window.__TAIGA_VIRTUAL_REFRESH__ = refresh;
 window[KEY] = {
  ids: () => [...state.ids],
  refresh,
  destroy() {
   clearInterval(interval); clearTimeout(state.queued);
   document.removeEventListener('dblclick', onDoubleClick, true);
   document.removeEventListener('keydown', onKeyDown, true);
   delete window[KEY];
  }
 };
 readGames();
})();
