/* Dante Launcher: presenta atalhos não instalados como jogos não instalados na
   biblioteca da Steam. Nada aqui apaga ou altera atalhos: só o estado em memória
   que a interface usa para pintar a linha e para os filtros. */
(() => {
 'use strict';
 const KEY = '__TAIGA_VIRTUAL_UNINSTALLED__';
 const previous = window[KEY];
 if (previous && typeof previous.destroy === 'function') { try { previous.destroy(); } catch {} }
 const state = {ids: new Set(), originals: new Map(), timer: null};
 const idOf = value => Number(value) || 0;

 function apply() {
  const store = window.appStore;
  if (!store || typeof store.GetAppOverviewByAppID !== 'function') return;
  // Reaplica a cada ciclo: a Steam recria os objetos quando atualiza o catálogo.
  for (const id of state.ids) {
   let overview = null;
   try { overview = store.GetAppOverviewByAppID(id); } catch {}
   if (!overview) continue;
   for (const field of ['most_available_per_client_data', 'local_per_client_data']) {
    const data = overview[field];
    if (!data) continue;
    const key = id + ':' + field;
    const saved = state.originals.get(key);
    if (!saved || saved.data !== data) {
     state.originals.set(key, {data, installed: data.installed});
    }
    if (data.installed !== false) {
     try { data.installed = false; } catch {}
    }
   }
  }
  for (const [key, saved] of state.originals) {
   const id = Number(key.split(':')[0]);
   if (state.ids.has(id)) continue;
   try { if (saved.data.installed === false) saved.data.installed = saved.installed; } catch {}
   state.originals.delete(key);
  }
 }

 function set(ids) {
  state.ids = new Set((Array.isArray(ids) ? ids : []).map(idOf).filter(Boolean));
  apply();
  return state.ids.size;
 }

 window.__TAIGA_SET_VIRTUAL_UNINSTALLED__ = set;
 window[KEY] = {
  set,
  get ids() { return [...state.ids]; },
  refresh: apply,
  destroy() { clearInterval(state.timer); set([]); delete window[KEY]; }
 };
 set(window.__TAIGA_VIRTUAL_UNINSTALLED_IDS__ || []);
 state.timer = setInterval(apply, 1000);
})();
