/* ---------------------------------------------------------------------------
 * Dante layer — extra sections injected on top of Taiga's UI.
 * ---------------------------------------------------------------------------
 * Taiga's frontend is a compiled bundle with no readable source, so nothing
 * here touches app.js: we add three entries to the sidebar and own the panel
 * that replaces the page content while one of them is selected.
 */
(function () {
  'use strict';
  if (window.__danteLayer) return;
  window.__danteLayer = true;

  var token = (document.querySelector('meta[name="taiga-token"]') || {}).content || '';

  function api(route, body, signal) {
    return fetch('/api/' + route, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal,
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (_) { data = { error: text }; }
        if (!res.ok) throw new Error((data && data.error) || 'Request failed (' + res.status + ')');
        return data;
      });
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  // Taiga keeps the UI strings in locales/catalog.cjs; T() falls back to the
  // key itself, so every call carries the English text as the last resort.
  function t(key, fallback, params) {
    var value = key;
    try { value = params ? T(key, params) : T(key); } catch (_) { value = key; }
    return value === key ? (fallback || key) : value;
  }

  // Server messages arrive in Portuguese; TX() translates them with the same
  // catalog Taiga uses for its own API replies.
  function tx(value) {
    var text = String(value === undefined || value === null ? '' : value);
    if (!text) return '';
    try { return TX(text); } catch (_) { return text; }
  }

  // --- popover selects ------------------------------------------------------
  // Every native <select> in Dante/Taiga is wrapped in the same popover
  // widget as the Collection Sort and the Recomp origin filter. The native
  // select stays in the DOM (hidden) as the source of truth: forms, .value
  // reads and 'change' listeners in app.js keep working untouched.
  var SELECT_SEL = 'select.inp, select.dp-select, select.dp-ov-select';
  function findDesc(obj, prop) {
    var o = obj;
    while (o) {
      var d = Object.getOwnPropertyDescriptor(o, prop);
      if (d) return d;
      o = Object.getPrototypeOf(o);
    }
    return null;
  }
  function upgradeSelect(sel) {
    if (!sel || sel.dataset.dpPop || !sel.parentNode) return;
    sel.dataset.dpPop = '1';
    var wrap = el('span', 'sort-wrap dp-popwrap');
    var btnSel = el('button', 'dp-popbtn ' + (sel.className || ''));
    btnSel.type = 'button';
    btnSel.setAttribute('aria-haspopup', 'menu');
    if (sel.getAttribute('aria-label')) btnSel.setAttribute('aria-label', sel.getAttribute('aria-label'));
    if (sel.title) btnSel.title = sel.title;
    var pop = el('div', 'sort-pop dp-rc-originpop dp-pop');
    pop.setAttribute('role', 'menu');
    pop.hidden = true;
    // Portal: el pop vive en <body> con position:fixed para que ningun
    // overflow:hidden (cards) lo recorte ni empuje el scroll de la pagina.
    pop._sel = sel;
    pop._btn = btnSel;
    pop._wrap = wrap;
    if (document.body) document.body.appendChild(pop);
    var valDesc = findDesc(Object.getPrototypeOf(sel), 'value');
    var disDesc = findDesc(Object.getPrototypeOf(sel), 'disabled');
    var cur = sel.value;
    var curDis = !!sel.disabled;
    function labelOf(v) {
      var opts = sel.options;
      for (var i = 0; i < opts.length; i++) if (opts[i].value === v) return opts[i].text;
      return v || '';
    }
    function paintBtn() { btnSel.textContent = labelOf(cur) + ' ▾'; }
    function paintPop() {
      pop.innerHTML = '';
      var opts = sel.options;
      for (var i = 0; i < opts.length; i++) {
        (function (opt) {
          var b = el('button');
          b.type = 'button';
          b.setAttribute('role', 'menuitemradio');
          b.setAttribute('aria-checked', opt.value === cur ? 'true' : 'false');
          if (opt.value === cur) b.classList.add('on');
          b.appendChild(el('span', null, opt.text));
          if (opt.value === cur) b.appendChild(el('span', 'dp-rc-check', '✓'));
          b.addEventListener('click', function () {
            pop.hidden = true;
            btnSel.setAttribute('aria-expanded', 'false');
            if (opt.value !== cur) {
              setVal(opt.value);
              sel.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
          pop.appendChild(b);
        })(opts[i]);
      }
    }
    function setVal(v) {
      cur = String(v === undefined || v === null ? '' : v);
      if (valDesc && valDesc.set) { try { valDesc.set.call(sel, cur); } catch (_) {} }
      paintBtn();
      if (!pop.hidden) paintPop();
    }
    try {
      Object.defineProperty(sel, 'value', {
        configurable: true, enumerable: true,
        get: function () { return cur; },
        set: function (v) { setVal(v); },
      });
      Object.defineProperty(sel, 'disabled', {
        configurable: true, enumerable: true,
        get: function () { return curDis; },
        set: function (v) {
          curDis = !!v;
          if (disDesc && disDesc.set) { try { disDesc.set.call(sel, curDis); } catch (_) {} }
          btnSel.disabled = curDis;
          if (curDis) { pop.hidden = true; btnSel.setAttribute('aria-expanded', 'false'); }
        },
      });
    } catch (_) {}
    function positionPop() {
      var r = btnSel.getBoundingClientRect();
      var w = Math.max(250, r.width);
      var vw = window.innerWidth, vh = window.innerHeight;
      var left = Math.min(r.left, vw - w - 8);
      if (left < 8) left = 8;
      var spaceBelow = vh - r.bottom - 10;
      var spaceAbove = r.top - 10;
      var flip = spaceBelow < 200 && spaceAbove > spaceBelow;
      pop.style.width = w + 'px';
      pop.style.maxHeight = Math.min(340, Math.max(120, flip ? spaceAbove : spaceBelow)) + 'px';
      pop.style.left = left + 'px';
      pop.style.top = flip ? 'auto' : (r.bottom + 6) + 'px';
      pop.style.bottom = flip ? (vh - r.top + 6) + 'px' : 'auto';
    }
    function openPop() {
      if (!document.contains(sel)) return;
      // El portal vive en <body>; si un re-render de la app lo retiró antes de
      // que el panel se reinsertara, volver a conectarlo en vez de quedar mudo.
      if (!pop.isConnected && document.body) document.body.appendChild(pop);
      paintPop();
      pop.hidden = false;
      positionPop();
      btnSel.setAttribute('aria-expanded', 'true');
    }
    function closePop() {
      pop.hidden = true;
      btnSel.setAttribute('aria-expanded', 'false');
    }
    pop._close = closePop;
    btnSel.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (btnSel.disabled) return;
      if (pop.hidden) openPop();
      else closePop();
    });
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.style.display = 'none';
    wrap.appendChild(btnSel);
    btnSel.disabled = curDis;
    paintBtn();
  }
  function scanPopSelects(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches && root.matches(SELECT_SEL)) upgradeSelect(root);
    if (root.querySelectorAll) root.querySelectorAll(SELECT_SEL).forEach(upgradeSelect);
  }
  function startPopSelects() {
    if (!document.body || window.__dpPopStarted) return;
    window.__dpPopStarted = true;
    if (!window.__dpPopOutside) {
      window.__dpPopOutside = true;
      document.addEventListener('pointerdown', function (ev) {
        document.querySelectorAll('.dp-pop').forEach(function (p) {
          if (p.hidden) return;
          if ((p._wrap && p._wrap.contains(ev.target)) || p.contains(ev.target)) return;
          p.hidden = true;
          if (p._btn) p._btn.setAttribute('aria-expanded', 'false');
        });
      }, true);
      var closeAllPops = function (ev) {
        document.querySelectorAll('.dp-pop').forEach(function (p) {
          if (p.hidden || (ev && ev.target === p)) return;
          p.hidden = true;
          if (p._btn) p._btn.setAttribute('aria-expanded', 'false');
        });
      };
      document.addEventListener('scroll', closeAllPops, true);
      window.addEventListener('resize', closeAllPops);
    }
    var popObserver = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        for (var i = 0; i < m.addedNodes.length; i++) scanPopSelects(m.addedNodes[i]);
      });
      // Un render() destruye el widget: su pop (portal en body) se limpia.
      // Diferido: el panel de Dante puede reinsertarse en el mismo ciclo de
      // observers (render() reemplaza #app y luego nuestro observer lo repone).
      var stalePops = [];
      document.querySelectorAll('.dp-pop').forEach(function (p) {
        if (p._sel && !document.contains(p._sel)) stalePops.push(p);
      });
      if (stalePops.length) setTimeout(function () {
        stalePops.forEach(function (p) {
          if (p._sel && !document.contains(p._sel)) p.remove();
        });
      }, 0);
    });
    popObserver.observe(document.body, { childList: true, subtree: true });
    scanPopSelects(document.body);
  }
  if (document.body) startPopSelects();
  else document.addEventListener('DOMContentLoaded', startPopSelects);

  // Buttons use Taiga's own classes so height, radius and hover match the app.
  function btn(label, kind) {
    var node = el('button', 'btn ' + (kind || 'btn-ghost') + ' btn-sm', label);
    node.type = 'button';
    return node;
  }

  // --- global search --------------------------------------------------------
  // Taiga's topbar search belongs to the page view. Each Dante section borrows
  // it (placeholder + query) instead of rendering a second box, and the input
  // event is stopped in the capture phase so app.js does not re-render Taiga
  // behind the panel.
  var searchBindings = {};

  function bindSearch(id, placeholder, value, handler) {
    searchBindings[id] = { placeholder: placeholder, value: value || '', handler: handler };
    if (current === id) syncSearch();
  }

  function syncSearch() {
    var owner = current && searchBindings[current];
    var input = document.getElementById('q');
    if (!owner || !input) return;
    input.placeholder = owner.placeholder;
    input.setAttribute('aria-label', owner.placeholder);
    if (input.value !== owner.value) input.value = owner.value;
    input.disabled = false;
  }

  document.addEventListener('input', function (event) {
    var input = event.target;
    if (!current || !input || input.id !== 'q') return;
    var owner = searchBindings[current];
    if (!owner) return;
    event.stopPropagation();
    owner.value = input.value;
    if (owner.handler) owner.handler(input.value);
  }, true);

  var SECTIONS = [
    { id: 'recomp', label: 'Recomp' },
    { id: 'themes', label: 'Themes' },
    { id: 'plugins', label: 'Plugins' },
    { id: 'overlay', label: 'Overlay' },
  ];

  var current = null;      // active Dante section id
  var panel = null;        // panel element currently in the page
  var sectionView = null;  // native UI.view where the current section was opened
  var recompState = { q: '', origin: '', apps: [], origins: [], total: 0, offset: 0, loading: false, root: '', installed: {}, jobs: {}, updates: {} };
  var recompUpdatesAt = 0;
  var recompPendingImport = null; // { exe, at } — Recomp import waiting for Taiga to finish it.
  var pluginsState = {
    list: [], dir: '', loading: false, error: '', notice: '', tab: 'plugins', q: '',
    tools: [], toolsLoading: false, toolsError: '', toolsNotice: '',
    steamRunning: false, writeAllowed: false, writeReason: '', toolsDir: '',
    busy: {},
  };
  var themesState = {
    dir: '', active: '', themes: [], loading: false, error: '', notice: '',
    tab: 'installed', q: '', catalog: [], catalogLoading: false, catalogError: '', catalogSource: '',
    cdp: null,
  };
  // --- navigation -----------------------------------------------------------

  function navRoot() { return document.querySelector('nav.sb-nav'); }
  function pageRoot() {
    return document.querySelector('main.dante-mode') ||
      document.querySelector('main.page') ||
      document.querySelector('main.lib') ||
      document.querySelector('.main-col > main');
  }

  function injectNav() {
    var nav = navRoot();
    if (!nav || nav.querySelector('.dante-group')) return;
    var head = el('h6', 'dante-group');
    head.textContent = 'LumaForge';
    nav.appendChild(head);
    SECTIONS.forEach(function (section) {
      var btn = el('button', 'sb-it dante-nav');
      btn.setAttribute('data-dante', section.id);
      btn.appendChild(icon(section.id));
      btn.appendChild(el('span', null, section.label));
      if (section.id === 'plugins') {
        var badge = el('span', 'dante-nav-badge');
        badge.hidden = true;
        btn.appendChild(badge);
      }
      btn.addEventListener('click', function () { openSection(section.id); });
      nav.appendChild(btn);
    });
    refreshPluginBadge();
    if (!window.__dantePluginBadgeTimer) {
      window.__dantePluginBadgeTimer = setInterval(refreshPluginBadge, 600000);
      setTimeout(refreshPluginBadge, 3000);
    }
  }

  var pluginBadge = { plugins: 0, tools: 0 };

  function paintPluginBadge() {
    var badge = document.querySelector('button.dante-nav[data-dante="plugins"] .dante-nav-badge');
    if (!badge) return;
    var total = (pluginBadge.plugins || 0) + (pluginBadge.tools || 0);
    badge.textContent = String(total);
    badge.hidden = total <= 0;
  }

  function countUpdates(list) {
    return (Array.isArray(list) ? list : []).filter(function (item) { return item && item.updateAvailable; }).length;
  }

  function refreshPluginBadge() {
    api('dante-plugins').then(function (data) {
      pluginBadge.plugins = countUpdates(data && data.plugins);
      paintPluginBadge();
    }).catch(function () {});
    api('dante-tools').then(function (data) {
      pluginBadge.tools = countUpdates(data && data.tools);
      paintPluginBadge();
    }).catch(function () {});
  }

  function icon(id) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    var d = id === 'recomp'
      ? 'M4 7h16M4 12h16M4 17h10'
      : id === 'themes'
        ? 'M12 3a9 9 0 100 18h1.5a2.5 2.5 0 000-5H13a2 2 0 010-4h4a3 3 0 003-3 6 6 0 00-8-6z'
        : id === 'overlay'
          ? 'M4 5h16v11H4zM12 16v4M8 20h8'
          : 'M10 3v6l-5 9a2 2 0 001.7 3h10.6a2 2 0 001.7-3l-5-9V3M8 3h8';
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
    return svg;
  }

  function trashIcon() {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6');
    svg.appendChild(path);
    return svg;
  }

  // Botão de lixeira com confirmação em dois cliques (como o painel).
  function removeButton(label, disabled, disabledTitle, onConfirm) {
    var btn = el('button', 'dp-icon-btn');
    var removeLabel = t('dante.removeNamed', 'Remove {name}', { name: label });
    var armedLabel = t('dante.removeNamedConfirm', 'Click again to remove {name}', { name: label });
    btn.type = 'button';
    btn.setAttribute('aria-label', removeLabel);
    btn.title = disabled ? disabledTitle : removeLabel;
    btn.appendChild(trashIcon());
    btn.disabled = disabled;
    var armed = false;
    var timer = null;
    btn.addEventListener('click', function () {
      if (btn.disabled) return;
      if (!armed) {
        armed = true;
        btn.classList.add('armed');
        btn.title = armedLabel;
        timer = setTimeout(function () {
          armed = false;
          btn.classList.remove('armed');
          btn.title = removeLabel;
        }, 3000);
        return;
      }
      clearTimeout(timer);
      armed = false;
      btn.classList.remove('armed');
      btn.disabled = true;
      onConfirm().catch(function () { btn.disabled = false; });
    });
    return btn;
  }

  function clearActive() {
    Array.prototype.forEach.call(document.querySelectorAll('button.dante-nav.on'), function (b) {
      b.classList.remove('on');
      b.removeAttribute('aria-current');
    });
  }

  // One active entry for the whole sidebar: while a Dante section is open,
  // Taiga's own selection is turned off so they never light up together.
  function clearTaigaActive() {
    Array.prototype.forEach.call(document.querySelectorAll('nav.sb-nav button.sb-it.on:not(.dante-nav)'), function (b) {
      b.classList.remove('on');
      b.removeAttribute('aria-current');
    });
  }

  function markActive(id) {
    clearActive();
    clearTaigaActive();
    var btn = document.querySelector('button.dante-nav[data-dante="' + id + '"]');
    if (btn) {
      btn.classList.add('on');
      btn.setAttribute('aria-current', 'page');
    }
  }

  function exitDante() {
    current = null;
    panel = null;
    sectionView = null;
    try { UI._focusQ = false; } catch (_) {}
    Array.prototype.forEach.call(document.querySelectorAll('main.dante-mode'), function (page) {
      page.classList.remove('dante-mode');
      page.classList.remove('dante-modal-open');
    });
    var old = document.querySelector('.dante-panel');
    if (old) old.remove();
    clearActive();
  }

  function syncModalState() {
    var open = !!document.querySelector('#layer .scrim');
    Array.prototype.forEach.call(document.querySelectorAll('main'), function (page) {
      page.classList.toggle('dante-modal-open', open && page.classList.contains('dante-mode'));
    });
  }

  function openSection(id) {
    var page = pageRoot();
    if (!page) return;
    if (current !== id || !panel) {
      if (panel) panel.remove();
      panel = el('div', 'dante-panel');
      current = id;
      try { sectionView = UI.view; } catch (_) { sectionView = null; }
      renderSection(id);
    }
    markActive(id);
    page.classList.add('dante-mode');
    if (!page.contains(panel)) page.appendChild(panel);
    syncModalState();
    syncSearch();
  }

  // Any click on Taiga's own sidebar entries or navigation actions leaves the
  // Dante layer. This also catches programmatic views (promo cards, profile
  // buttons, etc.) that render without touching nav.sb-nav.
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    if (target.closest('[data-dante-open], button.dante-nav')) return;
    if (target.closest('nav.sb-nav button.sb-it') || target.closest('[data-act="go"]')) {
      exitDante();
    }
  }, true);

  // The app re-renders its shell on its own (promo carousel, background state
  // updates), which replaces the topbar input and detaches our panel. Keep both
  // alive: re-append the panel, re-mark the sidebar entry and re-apply the
  // section search binding. While our search is focused we set Taiga's own
  // UI._focusQ flag, so its render() restores the focus and caret for us.
  document.addEventListener('focusin', function (event) {
    if (event.target && event.target.id === 'q' && current) UI._focusQ = true;
  }, true);
  document.addEventListener('focusout', function (event) {
    if (event.target && event.target.id === 'q') UI._focusQ = false;
  }, true);

  var observer = new MutationObserver(function () {
    injectNav();
    injectRecompLinkButton();
    injectAchPathSuggestion();
    injectImportType();
    injectRepackFolders();
    injectAddLoadingCheck();
    syncModalState();
    if (!current) { clearActive(); return; }
    try {
      if (sectionView !== null && UI.view !== sectionView) { exitDante(); return; }
    } catch (_) {}
    markActive(current);
    var page = pageRoot();
    if (!page || !panel) return;
    if (!page.contains(panel)) {
      page.classList.add('dante-mode');
      page.appendChild(panel);
    }
    syncModalState();
    syncSearch();
  });

  // Featured recomp for the Collection promo carousel: rotates weekly
  // through the trending top 5 (by current players) instead of always
  // showing the all-time download leader. app.js reads
  // window.__danteFeaturedReco in promoSlides().
  function loadFeaturedReco() {
    api('recomp-catalog?limit=60&offset=0').then(function (data) {
      var apps = (data && data.apps) || [];
      var logoOf = function (x) { return x.logo || (((x.versions || [])[0] || {}).logo) || ''; };
      var playersOf = function (x) {
        var best = Number(x.players) || 0;
        (x.versions || []).forEach(function (v) { best = Math.max(best, Number(v.players) || 0); });
        return best;
      };
      var pool = apps.filter(function (x) { return x.hero; })
        .sort(function (a, b) { return playersOf(b) - playersOf(a) || (Number(b.downloads) || 0) - (Number(a.downloads) || 0); })
        .slice(0, 5);
      if (!pool.length) pool = apps.filter(function (x) { return x.hero; }).slice(0, 1);
      if (!pool.length) return;
      var weekIdx = Math.floor(Date.now() / 604800000);
      var a = pool[weekIdx % pool.length];
      if (!a) return;
      window.__danteFeaturedReco = {
        id: a.id || '', name: a.name || '', game: a.game || '',
        hero: a.hero || '', cover: a.cover || '', logo: logoOf(a), blurb: a.blurb || '',
      };
      try { if (typeof UI !== 'undefined' && UI.view === 'library' && typeof render === 'function') render(); } catch (_) {}
    }).catch(function () {});
  }

  // Promo card buttons that jump into a Dante section (e.g. the recommended
  // recomp card on Collection) carry data-dante-open (+ optional search q).
  document.addEventListener('click', function (event) {
    var t = event.target && event.target.closest ? event.target.closest('[data-dante-open]') : null;
    if (!t) return;
    var id = t.getAttribute('data-dante-open');
    var wasCurrent = current === id;
    if (id === 'recomp') { recompState.q = t.getAttribute('data-dante-q') || ''; recompState.offset = 0; }
    openSection(id);
    if (id === 'recomp' && wasCurrent && recompState.reload) recompState.reload();
  });

  function boot() {
    if (!navRoot() || !pageRoot()) return setTimeout(boot, 300);
    injectNav();
    loadFeaturedReco();
    startImportRecompWatch();
    wrapOpenDetailForImport();
    // Texto sobre el accent: si el color de acento (Windows en Fluent) es
    // oscuro, la letra va blanca; si es claro, oscura. Se recalcula al
    // cambiar el accent del sistema sin reiniciar.
    setInterval(function () {
      try {
        var raw = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
        if (window.__danteAccentRaw === raw) return;
        window.__danteAccentRaw = raw;
        var m = raw.match(/^#([0-9a-f]{6})$/i) || raw.match(/^#([0-9a-f]{3})$/i);
        var rgb = null;
        if (m) {
          var h = m[1].length === 3 ? m[1].split('').map(function (c) { return c + c; }).join('') : m[1];
          rgb = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
        } else {
          var mm = raw.match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
          if (mm) rgb = [Number(mm[1]), Number(mm[2]), Number(mm[3])];
        }
        if (!rgb) return;
        var lin = rgb.map(function (v) { var s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
        var lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
        document.documentElement.style.setProperty('--accent-ink', lum < 0.32 ? '#ffffff' : '#14161c');
      } catch (_) {}
    }, 3000);
    startAddLoadingWatch();
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // --- sections -------------------------------------------------------------

  function renderSection(id) {
    if (id === 'recomp') return renderRecomp();
    if (id === 'themes') return renderThemes();
    if (id === 'plugins') return renderPlugins();
    if (id === 'overlay') return renderOverlay();
  }

  function renderSoon(title, text) {
    panel.innerHTML = '';
    var head = el('div', 'dp-head');
    head.appendChild(el('h2', 'dp-title', title));
    panel.appendChild(head);
    panel.appendChild(el('div', 'dp-soon', text));
  }

  // --- recomp ---------------------------------------------------------------

  function renderRecomp() {
    panel.innerHTML = '';
    recompState.reload = function () { loadRecomp(true); };
    if (!recompState.tab) recompState.tab = 'catalog';

    // Taiga's library header (title row + tab bar) so the section reads as one
    // more view of the app instead of a separate panel.
    var head = el('div', 'lh2 dp-lh2');
    var row = el('div', 'lh2-row');
    row.appendChild(el('h2', null, 'Recomp'));
    var count = el('span', 'dp-count', '');
    row.appendChild(count);
    row.appendChild(el('div', 'grow'));

    var refresh = btn(t('dante.refresh', 'Refresh'));
    refresh.addEventListener('click', function () {
      refresh.disabled = true;
      refreshRecompState().then(function () {
        paintTabs();
        paint(true);
        return refreshRecompUpdates(true);
      }).catch(function () {}).then(function () {
        refresh.disabled = false;
      });
      if (recompState.tab === 'catalog') loadRecomp(true);
    });
    row.appendChild(refresh);
    head.appendChild(row);

    var lbar = el('div', 'lbar');
    var tabs = el('nav', 'ltabs');
    tabs.setAttribute('role', 'tablist');
    lbar.appendChild(tabs);

    var tools = el('div', 'ltools');
    // Filtro de sistemas: popover propio (mismas clases que el Sort de
    // Collection) — el <select> nativo abria el popup blanco del sistema.
    var originWrap = el('div', 'sort-wrap');
    var originBtn = el('button', 'dp-select dp-rc-originbtn', t('dante.recomp.allSystems', 'All systems') + ' ▾');
    originBtn.type = 'button';
    originBtn.setAttribute('aria-label', t('dante.recomp.allSystems', 'All systems'));
    originBtn.setAttribute('aria-haspopup', 'menu');
    var originPop = el('div', 'sort-pop dp-rc-originpop');
    originPop.setAttribute('role', 'menu');
    originPop.hidden = true;
    originWrap.appendChild(originBtn);
    originWrap.appendChild(originPop);
    originBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      originPop.hidden = !originPop.hidden;
    });
    var closeOriginPop = function (ev) {
      if (originPop.hidden) return;
      if (ev && originWrap.contains(ev.target)) return;
      originPop.hidden = true;
      originBtn.setAttribute('aria-expanded', 'false');
    };
    if (recompState._originClose) document.removeEventListener('pointerdown', recompState._originClose, true);
    recompState._originClose = closeOriginPop;
    document.addEventListener('pointerdown', closeOriginPop, true);
    function originLabel(id) {
      if (!id) return t('dante.recomp.allSystems', 'All systems');
      var list = recompState._origins || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name + ' (' + list[i].count + ')';
      return id;
    }
    function paintOriginPop() {
      originPop.innerHTML = '';
      originPop.appendChild(el('small', null, t('dante.recomp.platform', 'Platform')));
      var items = [['', t('dante.recomp.allSystems', 'All systems')]].concat((recompState._origins || []).map(function (o) { return [o.id, o.name + ' (' + o.count + ')']; }));
      items.forEach(function (it) {
        var b = el('button');
        b.type = 'button';
        b.setAttribute('role', 'menuitemradio');
        b.setAttribute('aria-checked', recompState.origin === it[0] ? 'true' : 'false');
        if (recompState.origin === it[0]) b.classList.add('on');
        b.appendChild(el('span', null, it[1]));
        if (recompState.origin === it[0]) b.appendChild(el('span', 'dp-rc-check', '✓'));
        b.addEventListener('click', function () {
          recompState.origin = it[0];
          originBtn.textContent = originLabel(it[0]) + ' ▾';
          originPop.hidden = true;
          paintOriginPop();
          if (recompState.tab !== 'catalog') {
            recompState.tab = 'catalog';
            paintTabs();
            applySearch();
          }
          loadRecomp(true);
        });
        originPop.appendChild(b);
      });
    }
    paintOriginPop();
    tools.appendChild(originWrap);
    lbar.appendChild(tools);
    head.appendChild(lbar);
    panel.appendChild(head);

    var grid = el('div', 'grid dp-rc-grid');
    panel.appendChild(grid);

    var more = el('div', 'dp-more');
    var sentinel = el('div', 'dp-sentinel');
    more.appendChild(sentinel);
    panel.appendChild(more);
    // Scroll infinito estilo Steam: al acercarse el final del grid se pide la
    // página siguiente; el contenedor se oculta mientras carga o al terminar.
    if (recompState._moreObs) { try { recompState._moreObs.disconnect(); } catch (_) {} }
    recompState._moreObs = new IntersectionObserver(function (entries) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      if (recompState.tab !== 'catalog' || recompState.loading) return;
      if (recompState.apps.length && recompState.apps.length < recompState.total) loadRecomp(false);
    }, { rootMargin: '700px' });
    recompState._moreObs.observe(sentinel);

    var timer = null;

    function installedGroups() {
      var needle = String(recompState.q || '').trim().toLowerCase();
      return Object.keys(recompState.installed)
        .map(function (id) { return recompState.installed[id]; })
        .filter(function (r) { return !!r; })
        .filter(function (r) {
          if (!needle) return true;
          return [r.title, r.game, r.name, r.appId].join(' ').toLowerCase().indexOf(needle) >= 0;
        })
        .map(function (r) {
          var version = {
            id: r.appId,
            name: r.name || r.title || r.appId,
            version: r.version || '',
            game: r.game || r.title || r.name || r.appId,
            cover: r.cover || '',
            hero: r.hero || '',
            origin: r.origin || '',
            repo: r.repo || '',
          };
          return {
            id: r.appId, game: version.game, name: version.name, origin: version.origin,
            cover: version.cover, hero: version.hero, count: 1, versions: [version],
          };
        })
        .sort(function (a, b) { return a.game.localeCompare(b.game); });
    }

    function visibleGroups() {
      if (recompState.tab === 'installed') return installedGroups();
      if (recompState.tab === 'updates') {
        return installedGroups().filter(function (g) { return recompState.updates[g.id]; });
      }
      return recompState.apps;
    }

    function paintTabs() {
      tabs.innerHTML = '';
      var installed = Object.keys(recompState.installed).filter(function (id) {
        return !recompState.installed[id].missing;
      }).length;
      var updates = Object.keys(recompState.updates || {}).length;
      var items = [
        { id: 'catalog', label: t('dante.recomp.catalog', 'Catalog'), count: recompState.total || recompState.apps.length },
        { id: 'installed', label: t('dante.recomp.installedTab', 'Installed'), count: installed },
        { id: 'updates', label: t('dante.recomp.updatesTab', 'Updates'), count: updates },
      ];
      items.forEach(function (item) {
        var button = el('button');
        button.type = 'button';
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-selected', recompState.tab === item.id ? 'true' : 'false');
        if (recompState.tab === item.id) button.classList.add('on');
        button.appendChild(document.createTextNode(item.label));
        button.appendChild(el('em', null, String(item.count)));
        button.addEventListener('click', function () {
          if (recompState.tab === item.id) return;
          recompState.tab = item.id;
          paintTabs();
          applySearch();
          paint(true);
        });
        tabs.appendChild(button);
      });
      originBtn.disabled = recompState.tab !== 'catalog';
      count.textContent = recompState.tab === 'catalog'
        ? (recompState.total ? recompState.total + ' ' + t('dante.recomp.games', 'games') : '')
        : '';
    }

    function applySearch() {
      var placeholder = recompState.tab === 'updates'
        ? t('dante.search.updates', 'Search updates')
        : recompState.tab === 'installed'
          ? t('dante.search.installed', 'Search installed builds')
          : t('dante.search.recomp', 'Search Recomp');
      bindSearch('recomp', placeholder, recompState.q, function (value) {
        recompState.q = value;
        if (recompState.tab === 'catalog') {
          clearTimeout(timer);
          timer = setTimeout(function () { loadRecomp(true); }, 250);
        } else {
          paint(true);
        }
      });
    }

    function emptyBox(text) {
      var box = el('div', 'dp-empty', text);
      box.style.gridColumn = '1 / -1';
      grid.appendChild(box);
    }

    var rendered = 0;
    function paint(reset) {
      if (recompState.tab !== 'catalog') {
        grid.innerHTML = '';
        var list = visibleGroups();
        if (!list.length) {
          emptyBox(recompState.tab === 'updates'
            ? t('dante.recomp.noUpdates', 'No updates available.')
            : t('dante.recomp.noInstalled', 'No builds installed yet.'));
          return;
        }
        list.forEach(function (group) { grid.appendChild(card(group)); });
        return;
      }
      if (reset) { grid.innerHTML = ''; rendered = 0; }
      if (!recompState.apps.length) {
        grid.innerHTML = '';
        emptyBox(recompState.loading
          ? t('dante.recomp.loading', 'Loading catalog…')
          : t('dante.recomp.none', 'No games match.'));
        rendered = 0;
        return;
      }
      for (var i = rendered; i < recompState.apps.length; i++) {
        grid.appendChild(card(recompState.apps[i]));
      }
      rendered = recompState.apps.length;
    }

    function fillOrigins(list) {
      recompState._origins = list;
      paintOriginPop();
      originBtn.textContent = originLabel(recompState.origin) + ' ▾';
    }

    var seq = 0;
    var inflight = null;

    function loadRecomp(reset) {
      if (recompState.tab !== 'catalog') {
        paint(true);
        return;
      }
      var mySeq = ++seq;
      if (reset) { recompState.offset = 0; recompState.apps = []; }
      if (inflight) { try { inflight.abort(); } catch (_) {} inflight = null; }
      recompState.loading = true;
      paint(reset);
      more.style.display = 'none';
      var controller = new AbortController();
      inflight = controller;
      var q = 'recomp-catalog?limit=60&offset=' + recompState.offset +
        (recompState.q ? '&q=' + encodeURIComponent(recompState.q) : '') +
        (recompState.origin ? '&origin=' + encodeURIComponent(recompState.origin) : '');
      api(q, undefined, controller.signal).then(function (data) {
        if (mySeq !== seq) return;
        inflight = null;
        recompState.loading = false;
        recompState.total = data.total || 0;
        var seen = {};
        recompState.apps.forEach(function (a) { seen[a.id] = true; });
        (data.apps || []).forEach(function (a) { if (!seen[a.id]) { seen[a.id] = true; recompState.apps.push(a); } });
        recompState.offset = recompState.apps.length;
        fillOrigins(data.origins || []);
        paintTabs();
        more.style.display = recompState.apps.length < recompState.total ? 'flex' : 'none';
        paint(reset);
      }).catch(function (err) {
        if (mySeq !== seq) return;
        inflight = null;
        recompState.loading = false;
        if (err && err.name === 'AbortError') return;
        grid.innerHTML = '';
        emptyBox(err.message);
      });
    }

    recompState.repaint = function () {
      if (current !== 'recomp' || !panel) return;
      paintTabs();
      paint(true);
    };
    paintTabs();
    applySearch();
    paint(true);
    refreshRecompState().then(function () {
      if (current !== 'recomp' || !panel) return;
      paintTabs();
      applySearch();
      paint(true);
      return refreshRecompUpdates();
    });
    if (recompState.tab === 'catalog') loadRecomp(true);
  }

  // --- themes ---------------------------------------------------------------

  function renderThemes() {
    panel.innerHTML = '';

    var head = el('div', 'lh2 dp-lh2');
    var row = el('div', 'lh2-row');
    row.appendChild(el('h2', null, 'Themes'));
    var count = el('span', 'dp-count', '');
    row.appendChild(count);
    row.appendChild(el('div', 'grow'));

    var disable = btn(t('dante.themes.disable', 'Disable theme'));
    disable.addEventListener('click', function () { setActiveTheme(''); });
    row.appendChild(disable);
    var refresh = btn(t('dante.refresh', 'Refresh'));
    refresh.addEventListener('click', function () { themesState.tab === 'catalog' ? loadCatalog(true) : loadThemes(); });
    row.appendChild(refresh);
    head.appendChild(row);

    var lbar = el('div', 'lbar');
    var tabs = el('nav', 'ltabs');
    tabs.setAttribute('role', 'tablist');
    lbar.appendChild(tabs);
    head.appendChild(lbar);
    panel.appendChild(head);

    var strip = el('div', 'dp-active-strip');
    panel.appendChild(strip);

    var noticeBox = el('div', 'dp-note');
    panel.appendChild(noticeBox);

    var cdpBanner = el('div', 'dp-note dp-banner');
    cdpBanner.style.display = 'none';
    panel.appendChild(cdpBanner);

    var grid = el('div', 'grid dp-theme-grid');
    panel.appendChild(grid);

    var searchTimer = null;

    function paintTabs() {
      tabs.innerHTML = '';
      var items = [
        { id: 'installed', label: t('dante.themes.installed', 'Installed'), count: themesState.themes.length },
        { id: 'catalog', label: t('dante.themes.catalog', 'Catalog'), count: themesState.catalog.length },
      ];
      items.forEach(function (item) {
        var button = el('button');
        button.type = 'button';
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-selected', themesState.tab === item.id ? 'true' : 'false');
        if (themesState.tab === item.id) button.classList.add('on');
        button.appendChild(document.createTextNode(item.label));
        button.appendChild(el('em', null, String(item.count)));
        button.addEventListener('click', function () {
          if (themesState.tab === item.id) return;
          themesState.tab = item.id;
          paintTabs();
          applySearch();
          paint();
          if (item.id === 'catalog' && !themesState.catalog.length) loadCatalog(false);
        });
        tabs.appendChild(button);
      });
      count.textContent = themesState.tab === 'catalog'
        ? (themesState.catalog.length ? themesState.catalog.length + ' ' + t('dante.themes.entries', 'themes') : '')
        : (themesState.themes.length ? themesState.themes.length + ' ' + t('dante.themes.entries', 'themes') : '');
      disable.disabled = cdpBlocked() || !themesState.active || themesState.tab === 'catalog';
    }

    function applySearch() {
      var placeholder = themesState.tab === 'catalog'
        ? t('dante.search.themes', 'Search the theme catalog')
        : t('dante.search.themesInstalled', 'Search installed themes');
      bindSearch('themes', placeholder, themesState.q, function (value) {
        themesState.q = value;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(paint, 180);
      });
    }

    function paint() {
      strip.innerHTML = '';
      noticeBox.textContent = tx(themesState.notice) || '';
      noticeBox.style.display = themesState.notice ? '' : 'none';
      var blocked = cdpBlocked();
      cdpBanner.style.display = blocked ? '' : 'none';
      if (blocked) {
        cdpBanner.textContent = t('dante.themes.cdpBlocked', 'The CDP Proxy is not available: theme changes cannot reach Steam. Install or enable it in Plugins → Steam components, then try again.');
      }
      disable.disabled = blocked || !themesState.active || themesState.tab === 'catalog';
      paintTabs();
      grid.innerHTML = '';
      grid.className = 'grid dp-theme-grid';

      var active = themesState.themes.find(function (t) { return t.id === themesState.active; });
      strip.style.display = themesState.tab === 'catalog' ? 'none' : 'flex';
      strip.appendChild(el('span', 'dp-active-label', active ? t('dante.themes.active', 'Active') : t('dante.themes.noneActive', 'No theme active')));
      strip.appendChild(el('span', 'dp-active-name', active ? active.name : t('dante.themes.steamDefault', 'Steam default')));
      strip.appendChild(el('span', 'dp-active-count', t('dante.themes.installedCount', '{count} installed', { count: themesState.themes.length })));

      if (themesState.tab === 'catalog') return paintCatalog();
      paintInstalled();
    }

    function paintInstalled() {
      if (themesState.error) {
        grid.appendChild(el('div', 'dp-empty', tx(themesState.error)));
        return;
      }
      if (themesState.loading && !themesState.themes.length) {
        grid.appendChild(el('div', 'dp-empty', t('dante.themes.reading', 'Reading themes…')));
        return;
      }
      var needle = String(themesState.q || '').trim().toLowerCase();
      var list = themesState.themes.filter(function (theme) {
        return !needle || (theme.name + ' ' + (theme.author || '')).toLowerCase().indexOf(needle) >= 0;
      });
      if (!list.length) {
        grid.appendChild(el('div', 'dp-empty', themesState.themes.length
          ? t('dante.themes.noMatch', 'No themes match.')
          : t('dante.themes.empty', 'No themes installed in the LumaForge themes folder.')));
        return;
      }
      list.forEach(function (theme) {
        grid.appendChild(themeCard(theme));
      });
    }

    function paintCatalog() {
      if (themesState.catalogError) {
        grid.appendChild(el('div', 'dp-empty', tx(themesState.catalogError)));
        return;
      }
      if (themesState.catalogLoading && !themesState.catalog.length) {
        grid.appendChild(el('div', 'dp-empty', t('dante.themes.loadingCatalog', 'Loading the theme catalog…')));
        return;
      }
      var needle = String(themesState.q || '').trim().toLowerCase();
      var entries = themesState.catalog.filter(function (entry) {
        if (!needle) return true;
        return (entry.name + ' ' + entry.owner + ' ' + (entry.description || '') + ' ' + (entry.tags || []).join(' '))
          .toLowerCase().indexOf(needle) >= 0;
      });
      if (!entries.length) {
        grid.appendChild(el('div', 'dp-empty', themesState.catalog.length
          ? t('dante.themes.noMatch', 'No themes match.')
          : t('dante.themes.catalogEmpty', 'The catalog is empty or unreachable.')));
        return;
      }
      entries.forEach(function (entry) {
        grid.appendChild(catalogCard(entry));
      });
    }

    function cdpBlocked() {
      return !!(themesState.cdp && themesState.cdp.state !== 'enabled');
    }

    function loadCdp() {
      api('dante-tools').then(function (data) {
        var list = data.tools || [];
        themesState.cdp = list.find(function (tool) { return tool.id === 'cdp-proxy'; }) || null;
        paint();
      }).catch(function () { /* detection failed: do not block */ });
    }

    function loadThemes() {
      themesState.loading = true;
      themesState.error = '';
      paint();
      api('dante-themes').then(function (data) {
        themesState.loading = false;
        themesState.dir = data.dir || '';
        themesState.active = data.active || '';
        themesState.themes = data.themes || [];
        paint();
      }).catch(function (err) {
        themesState.loading = false;
        themesState.error = err.message;
        paint();
      });
    }

    function loadCatalog(force) {
      themesState.catalogLoading = true;
      themesState.catalogError = '';
      paint();
      api('dante-theme-catalog' + (force ? '?refresh=1' : '')).then(function (data) {
        themesState.catalogLoading = false;
        themesState.catalog = data.entries || [];
        themesState.catalogSource = data.source || '';
        paint();
      }).catch(function (err) {
        themesState.catalogLoading = false;
        themesState.catalogError = err.message;
        paint();
      });
    }

    function setActiveTheme(id) {
      if (cdpBlocked()) {
        themesState.notice = t('dante.themes.cdpBlocked', 'The CDP Proxy is not available: theme changes cannot reach Steam. Install or enable it in Plugins → Steam components, then try again.');
        paint();
        return;
      }
      themesState.notice = '';
      var call = id ? api('dante-themes/activate', { id: id }) : api('dante-themes/deactivate', {});
      call.then(function (data) {
        themesState.active = data.active || '';
        themesState.notice = data.synced
          ? t('dante.themes.applied', 'Applied. The proxy re-exported the theme.')
          : t('dante.themes.savedNoProxy', 'Saved to active.json. {error} It applies on the next Steam start.', { error: tx(data.error) || t('dante.themes.proxyNotRunning', 'The proxy is not running.') });
        paint();
      }).catch(function (err) {
        themesState.notice = err.message;
        paint();
      });
    }

    function editCondition(theme, key, value, reset) {
      var body = reset ? { id: theme.id, key: key, reset: true } : { id: theme.id, key: key, value: value };
      return api('dante-themes/condition', body).then(function (data) {
        themesState.notice = data.synced
          ? t('dante.themes.conditionSaved', 'Condition saved. The proxy re-exported the theme.')
          : t('dante.themes.conditionSavedNoProxy', 'Condition saved to active.json. {error} It applies on the next Steam start.', { error: tx(data.error) || t('dante.themes.proxyNotRunning', 'The proxy is not running.') });
        loadThemes();
        return data;
      }).catch(function (err) {
        themesState.notice = err.message;
        paint();
        throw err;
      });
    }

    function installTheme(entry) {
      themesState.notice = '';
      return api('dante-theme-install', { id: entry.id }).then(function (data) {
        themesState.notice = tx(data.message) || t('dante.themes.installedNotice', 'Theme installed.');
        themesState.catalog = themesState.catalog.map(function (item) {
          return item.id === entry.id ? Object.assign({}, item, { installed: true }) : item;
        });
        loadThemes();
        paint();
        return data;
      }).catch(function (err) {
        themesState.notice = err.message;
        paint();
        throw err;
      });
    }

    function uninstallTheme(theme) {
      return api('dante-theme-uninstall', { id: theme.id }).then(function (data) {
        var text = tx(data.message) || t('dante.themes.removed', 'Theme removed.');
        if (data.needsSync) {
          text += ' ' + (data.synced
            ? t('dante.themes.applied', 'Applied. The proxy re-exported the theme.')
            : t('dante.themes.savedNoProxy', 'Saved to active.json. {error} It applies on the next Steam start.', { error: tx(data.error) || t('dante.themes.proxyNotRunning', 'The proxy is not running.') }));
        }
        themesState.notice = text;
        loadThemes();
        loadCatalog(false);
        paint();
        return data;
      }).catch(function (err) {
        themesState.notice = err.message;
        paint();
        throw err;
      });
    }

    paintTabs();
    applySearch();
    paint();
    loadThemes();
    loadCdp();
    if (themesState.tab === 'catalog') loadCatalog(false);

    window.__danteThemeActions = {
      setActiveTheme: setActiveTheme,
      editCondition: editCondition,
      installTheme: installTheme,
      uninstallTheme: uninstallTheme,
    };
  }

  function catalogPreviewUrl(entry) {
    return '/api/dante-theme-catalog-preview?id=' + encodeURIComponent(entry.id);
  }

  function sourceAnchor(url) {
    if (!url) return null;
    var a = el('a', 'btn btn-ghost btn-sm dp-source-link', t('dante.themes.viewSource', 'View source'));
    a.href = url;
    a.target = '_blank';
    a.rel = 'noreferrer';
    return a;
  }

  function catalogCard(entry) {
    var btn = el('button', 'card dp-theme' + (entry.installed ? ' installed' : ''));
    var art = el('div', 'cover dp-theme-art');
    if (entry.hasPreview) {
      var img = el('img');
      img.loading = 'eager';
      img.src = catalogPreviewUrl(entry);
      img.onerror = function () { img.remove(); art.appendChild(el('div', 'dp-theme-placeholder', entry.name.slice(0, 1).toUpperCase())); };
      img.alt = '';
      art.appendChild(img);
    } else {
      art.appendChild(el('div', 'dp-theme-placeholder', entry.name.slice(0, 1).toUpperCase()));
    }
    if (entry.installed) art.appendChild(el('span', 'dp-theme-badge', t('dante.recomp.installed', 'Installed')));
    if (entry.recommended) art.appendChild(el('span', 'dp-theme-badge dp-theme-rec', t('dante.themes.recommended', 'Recommended')));
    btn.appendChild(art);
    btn.appendChild(el('div', 'card-t', entry.name));
    var meta = el('div', 'card-s');
    meta.textContent = [entry.owner, entry.version && 'v' + entry.version].filter(Boolean).join(' \u00b7 ');
    btn.appendChild(meta);
    btn.addEventListener('click', function () { openCatalogTheme(entry); });
    return btn;
  }

  function openCatalogTheme(entry) {
    var sheet = el('div', 'dp-sheet');
    var scrim = el('div', 'dp-sheet-scrim');
    var body = el('div', 'dp-sheet-body dp-theme-sheet');

    var hero = el('div', 'dp-sheet-hero');
    if (entry.hasPreview) {
      var heroImg = el('img');
      heroImg.src = catalogPreviewUrl(entry);
      heroImg.alt = '';
      hero.appendChild(heroImg);
    }
    var close = el('button', 'dp-sheet-close', '✕');
    close.addEventListener('click', function () { sheet.remove(); });
    hero.appendChild(close);
    body.appendChild(hero);
    scrim.addEventListener('click', function () { sheet.remove(); });

    var inner = el('div', 'dp-sheet-inner');
    inner.appendChild(el('h2', 'dp-sheet-name', entry.name));
    var byline = [entry.owner && t('dante.themes.by', 'by {owner}', { owner: entry.owner }), entry.version && 'v' + entry.version].filter(Boolean).join(' \u00b7 ');
    if (byline) inner.appendChild(el('p', 'dp-sheet-game', byline));
    if (entry.recommended) inner.appendChild(el('div', 'dp-theme-rec-note', t('dante.themes.recommendedNote', 'Recommended \u00b7 fork with better compatibility')));
    if (entry.description) inner.appendChild(el('p', 'dp-sheet-blurb', entry.description));

    var tags = el('div', 'dp-tags');
    (entry.tags || []).forEach(function (tag) { tags.appendChild(el('span', 'dp-tag', tag)); });
    if (tags.children.length) inner.appendChild(tags);

    var status = el('div', 'dp-note dp-sheet-status');
    var actions = el('div', 'dp-actions');
    var installBtn = btn(entry.installed ? t('dante.recomp.installed', 'Installed') : t('dante.themes.install', 'Install theme'), 'btn-primary');
    installBtn.disabled = !!entry.installed;
    installBtn.addEventListener('click', function () {
      installBtn.disabled = true;
      installBtn.textContent = t('dante.themes.installing', 'Installing…');
      status.textContent = t('dante.themes.downloading', 'Downloading and unpacking…');
      window.__danteThemeActions.installTheme(entry).then(function () {
        installBtn.textContent = t('dante.recomp.installed', 'Installed');
        status.textContent = tx(themesState.notice);
      }).catch(function (err) {
        installBtn.disabled = false;
        installBtn.textContent = t('dante.themes.install', 'Install theme');
        status.textContent = tx(err.message);
      });
    });
    actions.appendChild(installBtn);
    var catalogSource = entry.sourceUrl || (entry.owner && entry.repo ? 'https://github.com/' + entry.owner + '/' + entry.repo : '');
    var catalogSourceLink = sourceAnchor(catalogSource);
    if (catalogSourceLink) actions.appendChild(catalogSourceLink);
    inner.appendChild(actions);
    inner.appendChild(status);
    body.appendChild(inner);
    sheet.appendChild(scrim);
    sheet.appendChild(body);
    document.body.appendChild(sheet);
  }

  function previewUrl(theme) {
    return '/api/dante-theme-preview?id=' + encodeURIComponent(theme.id) +
      (theme.previewMtime ? '&v=' + Math.round(theme.previewMtime) : '');
  }

  function themeCard(theme, repaint) {
    var btn = el('button', 'card dp-theme' + (theme.id === themesState.active ? ' active' : ''));
    var art = el('div', 'cover dp-theme-art');
    var placeholder = function () {
      var box = el('div', 'dp-theme-placeholder', theme.name.slice(0, 1).toUpperCase());
      art.insertBefore(box, art.firstChild);
    };
    if (theme.hasPreview) {
      var img = el('img');
      img.loading = 'lazy';
      img.src = previewUrl(theme);
      img.alt = '';
      img.addEventListener('error', function () {
        img.remove();
        placeholder();
      });
      art.appendChild(img);
    } else {
      placeholder();
    }
    if (theme.id === themesState.active) art.appendChild(el('span', 'dp-theme-badge', t('dante.themes.active', 'Active')));
    if (theme.recommended) art.appendChild(el('span', 'dp-theme-badge dp-theme-rec', t('dante.themes.recommended', 'Recommended')));
    btn.appendChild(art);

    btn.appendChild(el('div', 'card-t', theme.name));
    var meta = el('div', 'card-s');
    meta.textContent = [
      theme.author,
      theme.version && 'v' + theme.version,
      theme.conditions.length && t('dante.themes.options', '{count} options', { count: theme.conditions.length }),
    ].filter(Boolean).join(' \u00b7 ');
    btn.appendChild(meta);
    btn.addEventListener('click', function () { openTheme(theme); });
    return btn;
  }

  function openTheme(theme) {
    var sheet = el('div', 'dp-sheet');
    var scrim = el('div', 'dp-sheet-scrim');
    var body = el('div', 'dp-sheet-body dp-theme-sheet');

    var hero = el('div', 'dp-sheet-hero');
    if (theme.hasPreview) {
      var heroImg = el('img');
      heroImg.src = previewUrl(theme);
      heroImg.alt = '';
      heroImg.addEventListener('error', function () { heroImg.remove(); });
      hero.appendChild(heroImg);
    }
    var close = el('button', 'dp-sheet-close', '✕');
    close.addEventListener('click', function () { sheet.remove(); });
    hero.appendChild(close);
    body.appendChild(hero);
    scrim.addEventListener('click', function () { sheet.remove(); });

    var inner = el('div', 'dp-sheet-inner');
    inner.appendChild(el('h2', 'dp-sheet-name', theme.name));
    var byline = [theme.author && t('dante.themes.by', 'by {owner}', { owner: theme.author }), theme.version && 'v' + theme.version].filter(Boolean).join(' \u00b7 ');
    if (byline) inner.appendChild(el('p', 'dp-sheet-game', byline));
    if (theme.recommended) inner.appendChild(el('div', 'dp-theme-rec-note', t('dante.themes.recommendedNote', 'Recommended \u00b7 fork with better compatibility')));
    if (theme.description) inner.appendChild(el('p', 'dp-sheet-blurb', theme.description));

    var tags = el('div', 'dp-tags');
    theme.tags.forEach(function (tag) { tags.appendChild(el('span', 'dp-tag', tag)); });
    if (tags.children.length) inner.appendChild(tags);

    var actions = el('div', 'dp-actions');
    var blocked = !!(themesState.cdp && themesState.cdp.state !== 'enabled');
    var apply = btn(theme.id === themesState.active ? t('dante.themes.active', 'Active') : t('dante.themes.apply', 'Apply theme'), 'btn-primary');
    apply.disabled = blocked || theme.id === themesState.active;
    if (blocked) {
      apply.title = t('dante.themes.cdpBlockedShort', 'The CDP Proxy is not available. Enable it in Plugins → Steam components first.');
    }
    apply.addEventListener('click', function () {
      if (blocked) return;
      apply.disabled = true;
      window.__danteThemeActions.setActiveTheme(theme.id);
      setTimeout(function () {
        sheet.remove();
      }, 700);
    });
    actions.appendChild(apply);
    if (theme.id === themesState.active) {
      var off = btn(t('dante.themes.disableShort', 'Disable'));
      off.addEventListener('click', function () {
        window.__danteThemeActions.setActiveTheme('');
        off.disabled = true;
        apply.disabled = false;
        apply.textContent = t('dante.themes.apply', 'Apply theme');
      });
      actions.appendChild(off);
    }
    var themeSourceLink = sourceAnchor(theme.sourceUrl);
    if (themeSourceLink) actions.appendChild(themeSourceLink);
    inner.appendChild(actions);

    var status = el('div', 'dp-note dp-sheet-status');
    if (blocked) {
      status.textContent = t('dante.themes.readOnly', 'Read-only until the CDP Proxy is enabled in Plugins → Steam components.');
    }
    inner.appendChild(status);

    if (theme.conditions.length) {
      inner.appendChild(el('h3', 'dp-section-title', t('dante.themes.optionsTitle', 'Options')));
      var groups = groupConditions(theme.conditions);
      groups.forEach(function (group) {
        if (group.title) inner.appendChild(el('div', 'dp-cond-group', group.title));
        group.items.forEach(function (cond) {
          inner.appendChild(conditionRow(theme, cond, status));
        });
      });
    }

    var remove = el('button', 'dp-linkbtn danger', t('dante.themes.uninstall', 'Uninstall theme'));
    var armed = false;
    remove.addEventListener('click', function () {
      if (!armed) {
        armed = true;
        remove.textContent = t('dante.themes.uninstallConfirm', 'Click again to remove from disk');
        return;
      }
      remove.disabled = true;
      window.__danteThemeActions.uninstallTheme(theme).then(function () {
        sheet.remove();
      }).catch(function (err) {
        remove.disabled = false;
        status.textContent = tx(err.message);
      });
    });
    inner.appendChild(remove);

    body.appendChild(inner);
    sheet.appendChild(scrim);
    sheet.appendChild(body);
    document.body.appendChild(sheet);
  }

  function groupConditions(conditions) {
    var order = [];
    var map = {};
    conditions.forEach(function (cond) {
      var title = cond.tab || cond.section || '';
      if (!map[title]) { map[title] = []; order.push(title); }
      map[title].push(cond);
    });
    return order.map(function (title) { return { title: title, items: map[title] }; });
  }

  function conditionRow(theme, cond, status) {
    var blocked = !!(themesState.cdp && themesState.cdp.state !== 'enabled');
    var row = el('div', 'dp-cond' + (blocked ? ' dp-cond-blocked' : ''));
    var label = el('div', 'dp-cond-label');
    label.appendChild(el('span', 'dp-cond-name', cond.key));
    if (cond.description) label.appendChild(el('span', 'dp-cond-desc', cond.description));
    row.appendChild(label);

    var control = el('div', 'dp-cond-control');
    var chosen = cond.selected !== null && cond.selected !== undefined ? String(cond.selected) : '';

    if (cond.slider) {
      var wrap = el('div', 'dp-slider');
      var min = cond.slider.min;
      var max = cond.slider.max;
      var step = cond.slider.step > 0 ? cond.slider.step : 1;
      var range = el('input');
      range.type = 'range';
      range.disabled = blocked;
      range.min = String(min);
      range.max = String(max);
      range.step = String(step);
      var fallback = cond.default !== null && cond.default !== undefined ? String(cond.default) : String(min);
      range.value = chosen || fallback;
      var readout = el('span', 'dp-slider-value', range.value + (cond.slider.unit || ''));
      range.addEventListener('input', function () {
        readout.textContent = range.value + (cond.slider.unit || '');
      });
      var timer = null;
      range.addEventListener('change', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          window.__danteThemeActions.editCondition(theme, cond.key, range.value, false)
            .then(function () { reset.disabled = false; if (status) status.textContent = themesState.notice; })
            .catch(function () { if (status) status.textContent = themesState.notice; });
        }, 150);
      });
      wrap.appendChild(range);
      wrap.appendChild(readout);
      control.appendChild(wrap);
    } else if (cond.values && cond.values.length) {
      var select = el('select', 'dp-select');
      select.disabled = blocked;
      select.appendChild(new Option(t('dante.themes.themeDefault', 'Theme default'), ''));
      cond.values.forEach(function (value) {
        select.appendChild(new Option(value, value));
      });
      select.value = chosen;
      select.addEventListener('change', function () {
        reset.disabled = select.value === '';
        window.__danteThemeActions
          .editCondition(theme, cond.key, select.value, select.value === '')
          .then(function () { if (status) status.textContent = themesState.notice; })
          .catch(function () { if (status) status.textContent = themesState.notice; });
      });
      control.appendChild(select);
    } else {
      control.appendChild(el('span', 'dp-cond-value', chosen || (cond.default !== null && cond.default !== undefined ? String(cond.default) : '—')));
    }

    var reset = el('button', 'dp-linkbtn', t('dante.themes.reset', 'Reset'));
    reset.disabled = chosen === '' || blocked;
    reset.addEventListener('click', function () {
      reset.disabled = true;
      window.__danteThemeActions.editCondition(theme, cond.key, '', true)
        .then(function () {
          if (status) status.textContent = themesState.notice;
          if (select) select.value = '';
          if (range) {
            var def = cond.default !== null && cond.default !== undefined ? String(cond.default) : String(cond.slider.min);
            range.value = def;
            if (readout) readout.textContent = def + (cond.slider.unit || '');
          }
        })
        .catch(function () { if (status) status.textContent = themesState.notice; });
    });
    control.appendChild(reset);

    row.appendChild(control);
    return row;
  }

  // --- plugins --------------------------------------------------------------

    // --- overlay ---
  // --- overlay --------------------------------------------------------------
  // General + una sección colapsable por fuente/categoría (Steam, raros, platino,
  // PlayStation, Xbox, RetroAchievements, Repacker/Tenoki, Ports), cada una con
  // preset/sonido/posición/escala propios (vacío = usar lo general) y su prueba.
  function renderOverlay() {
    panel.innerHTML = '';
    var head = el('div', 'lh2 dp-lh2');
    var row = el('div', 'lh2-row');
    row.appendChild(el('h2', null, 'Overlay'));
    row.appendChild(el('div', 'grow'));
    head.appendChild(row);
    panel.appendChild(head);

    var note = el('div', 'dp-note', t('dante.overlay.hint', 'Native shows the Steam toast. Custom shows Dante\'s own overlay window for achievement unlocks and a now-playing card when a game starts.'));
    panel.appendChild(note);

    var box = el('div', 'dp-overlay');
    panel.appendChild(box);

    var S = {
      mode: 'native', nowPlaying: true, duration: 5000, position: 'bottom-right', scale: 1,
      preset: 'compact', sound: 'chime', volume: 55, categories: {}, _open: {},
    };

    var POSITIONS = [
      ['bottom-right', 'Bottom right'], ['bottom-left', 'Bottom left'],
      ['top-right', 'Top right'], ['top-left', 'Top left'],
      ['bottom-center', 'Bottom center'], ['top-center', 'Top center'],
    ];
    var PRESETS = [['compact', 'Compact'], ['cinematic', 'Cinematic'], ['minimal', 'Minimal'], ['ref:armsofgod', "ArmsofGod"], ['ref:batman', "Batman"], ['ref:clean', "Clean"], ['ref:default', "Default"], ['ref:epic-games', "Epic Games"], ['ref:game-cover', "Game Cover"], ['ref:laz0rbox', "LAZ0RBOX"], ['ref:modern', "Modern"], ['ref:mudoss', "mudoss"], ['ref:neon-future', "Neon Future"], ['ref:ps4', "PS4"], ['ref:ps5-enhanced', "PS5 Enhanced"], ['ref:ps5-steam', "PS5 Steam"], ['ref:raposo', "Raposo"], ['ref:smooth-pop', "Smooth Pop"], ['ref:steam', "Steam"], ['ref:tigerdx-award', "TigerDX Award"], ['ref:xbox-360', "Xbox 360"], ['ref:xbox-360-v2', "Xbox 360 v2"], ['ref:xbox-series', "Xbox Series"], ['ref:xbox-series-platinum', "Xbox Series Platinum"], ['ref:xbox-series-purple', "Xbox Series Purple"], ['ref:xbox-series-rare', "Xbox Series Rare"], ['ref:xbox-series-rare-purple', "Xbox Series Rare Purple"], ['ref:xqjan', "xqjan"]];
    var SOUNDS = [['chime', 'Chime'], ['pop', 'Pop'], ['steam', 'Steam'], ['arkham', 'Arkham'], ['epic-games', 'Epic Games'], ['gog-galaxy', 'GOG Galaxy'], ['indiana', 'Indiana'], ['notify', 'Notify'], ['playstation', 'PlayStation'], ['playstation5', 'PlayStation 5'], ['platinum', 'Platinum'], ['ps5-platinum', 'PS5 Platinum'], ['popcorn', 'Popcorn'], ['steam-deck', 'Steam Deck'], ['windows-10', 'Windows 10'], ['windows-8', 'Windows 8'], ['xbox', 'Xbox'], ['xbox-mythic', 'Xbox Mythic'], ['xbox-rare', 'Xbox Rare'], ['xbox-rare-v1', 'Xbox Rare v1'], ['xbox-v1', 'Xbox v1'], ['none', 'Off']];
    var SOUND_FILES = {steam: '/sounds/steam.wav', arkham: '/sounds/Arkham.wav', 'epic-games': '/sounds/Epic Games.wav', 'gog-galaxy': '/sounds/GOG Galaxy.wav', indiana: '/sounds/Indiana.wav', notify: '/sounds/notify.wav', playstation: '/sounds/playstation.wav', playstation5: '/sounds/Playstation5.wav', platinum: '/sounds/platinum.wav', 'ps5-platinum': '/sounds/Playstation5 Platinum.wav', popcorn: '/sounds/Popcorn.wav', 'steam-deck': '/sounds/Steam Deck.wav', 'windows-10': '/sounds/Windows 10.wav', 'windows-8': '/sounds/Windows 8.wav', xbox: '/sounds/xbox.wav', 'xbox-mythic': '/sounds/Xbox Mythic.wav', 'xbox-rare': '/sounds/Xbox Rare.wav', 'xbox-rare-v1': '/sounds/Xbox Rare.v1.wav', 'xbox-v1': '/sounds/Xbox.v1.wav'};
    var previewActx = null;
    function previewSound(kind, volPct) {
      if (!kind || kind === 'none') return;
      var vg = Math.max(0, Math.min(1, (volPct === undefined ? 55 : Number(volPct) || 0) / 100));
      var file = SOUND_FILES[kind];
      if (file) {
        try {
          var au = new Audio(file);
          au.volume = Math.max(.02, vg * .9);
          au.play().catch(function () { previewSound('chime', volPct); });
          return;
        } catch (_) {}
      }
      try {
        previewActx = previewActx || new (window.AudioContext || window.webkitAudioContext)();
        if (previewActx.state === 'suspended') previewActx.resume().catch(function () {});
        var t0 = previewActx.currentTime;
        var tone = function (freq, at, dur, vol) {
          var o = previewActx.createOscillator(), g = previewActx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(freq, at);
          g.gain.setValueAtTime(0.0001, at);
          g.gain.exponentialRampToValueAtTime(vol * vg, at + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
          o.connect(g).connect(previewActx.destination);
          o.start(at); o.stop(at + dur + 0.05);
        };
        if (kind === 'pop') {
          var o2 = previewActx.createOscillator(), g2 = previewActx.createGain();
          o2.type = 'triangle';
          o2.frequency.setValueAtTime(540, t0);
          o2.frequency.exponentialRampToValueAtTime(170, t0 + 0.14);
          g2.gain.setValueAtTime(0.16 * vg, t0);
          g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
          o2.connect(g2).connect(previewActx.destination);
          o2.start(t0); o2.stop(t0 + 0.2);
        } else {
          tone(1318.5, t0, 0.55, 0.11);
          tone(1760, t0 + 0.09, 0.7, 0.09);
          tone(2637, t0 + 0.09, 0.35, 0.03);
        }
      } catch (_) {}
    }
    var CATS = [
      ['steam', 'Achievement Notification'],
      ['rare', 'Rare Notification'],
      ['platinum', 'Platinum Notification'],
      ['rpcs3', 'RPCS3 Notification'],
      ['shadps4', 'ShadPS4 Notification'],
      ['vita3k', 'Vita3K Notification'],
      ['xbox', 'Xbox Notification'],
      ['retro', 'RetroAchievements Notification'],
      ['repacker', 'Repacker & Tenoki Notification'],
      ['port', 'Ports & Recompilations Notification'],
    ];

    function labelOf(list, v, dflt) {
      for (var i = 0; i < list.length; i++) if (list[i][0] === v) return list[i][1];
      return dflt || v || '';
    }

    var ui = { genSummary: null, catSummary: {}, modeBtns: [], hint: null };

    function syncUi() {
      if (ui.genSummary) ui.genSummary.textContent = labelOf(POSITIONS, S.position);
      CATS.forEach(function (c) {
        var ov = S.categories[c[0]] || {}, node = ui.catSummary[c[0]];
        if (node) node.textContent = labelOf(PRESETS, ov.preset || S.preset) + ' · ' + labelOf(SOUNDS, ov.sound || S.sound);
      });
      ui.modeBtns.forEach(function (pair) {
        var active = S.mode === pair[0];
        pair[1].className = 'btn ' + (active ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
        pair[1].classList.toggle('on', active);
      });
      if (ui.hint) ui.hint.style.display = S.mode === 'custom' ? 'none' : '';
    }

    function save() {
      syncUi();
      return api('dante-overlay', {
        overlayMode: S.mode, overlayNowPlaying: S.nowPlaying, overlayDuration: S.duration,
        overlayPosition: S.position, overlayScale: S.scale,
        overlayPreset: S.preset, overlaySound: S.sound, overlayVolume: S.volume,
        overlayCategories: S.categories,
      }).then(function (data) {
        S.mode = data.overlayMode; S.nowPlaying = data.overlayNowPlaying; S.duration = data.overlayDuration;
        S.position = data.overlayPosition; S.scale = data.overlayScale;
        S.preset = data.overlayPreset; S.sound = data.overlaySound; S.volume = data.overlayVolume !== undefined ? data.overlayVolume : S.volume;
        S.categories = data.overlayCategories || {};
        syncUi();
        return data;
      });
    }

    function select(options, value, onChange, disabled) {
      var s = el('select', 'dp-ov-select');
      options.forEach(function (o) {
        var op = document.createElement('option');
        op.value = o[0];
        op.textContent = o[1];
        if (String(o[0]) === String(value)) op.selected = true;
        s.appendChild(op);
      });
      void disabled; // siempre editable: se configura aunque el modo sea Native
      s.addEventListener('change', function () { onChange(s.value); });
      return s;
    }

    function field(label, control) {
      var f = el('div', 'dp-ov-field');
      f.appendChild(el('label', null, label));
      f.appendChild(control);
      return f;
    }

    function section(key, title, summaryText, open) {
      var d = el('details', 'dp-ov-sec');
      if (S._open[key] !== undefined ? S._open[key] : open) d.open = true;
      d.addEventListener('toggle', function () { S._open[key] = d.open; });
      var sum = el('summary');
      sum.appendChild(el('span', null, title));
      if (summaryText) sum.appendChild(el('span', 'dp-ov-sum', summaryText));
      d.appendChild(sum);
      var body = el('div', 'dp-ov-body');
      body._summary = sum;
      d.appendChild(body);
      box.appendChild(d);
      return body;
    }

    function withGeneral(list) {
      return [['', 'General']].concat(list);
    }

    function categoryBody(cat, title) {
      var ov = S.categories[cat] || {};
      var isSteam = cat === 'steam';
      var body = section(cat, title, '', cat === 'steam');
      var curPreset = ov.preset || '';
      var curSound = ov.sound || '';
      var sumNode = el('span', 'dp-ov-sum', labelOf(PRESETS, curPreset || S.preset) + ' · ' + labelOf(SOUNDS, curSound || S.sound));
      body._summary.appendChild(sumNode);
      ui.catSummary[cat] = sumNode;
      body.appendChild(field(t('dante.overlay.preset', 'Card preset'), select(
        withGeneral(PRESETS), curPreset,
        function (v) {
          S.categories[cat] = S.categories[cat] || {}; S.categories[cat].preset = v;
          save().catch(function () {});
        }, S.mode !== 'custom')));
      var soundRow = el('div', 'dp-ov-soundrow');
      var soundSel = select(
        withGeneral(SOUNDS), curSound,
        function (v) {
          S.categories[cat] = S.categories[cat] || {}; S.categories[cat].sound = v;
          save().catch(function () {});
        });
      soundRow.appendChild(soundSel);
      var curVol = ov.volume !== undefined ? ov.volume : (S.volume !== undefined ? S.volume : 55);
      var volRange = document.createElement('input');
      volRange.type = 'range';
      volRange.className = 'dp-ov-range dp-ov-vol';
      volRange.min = '0'; volRange.max = '100'; volRange.step = '5';
      volRange.value = curVol;
      var volVal = el('span', 'dp-ov-val', curVol + '%');
      volRange.addEventListener('input', function () { volVal.textContent = volRange.value + '%'; });
      volRange.addEventListener('change', function () {
        S.categories[cat] = S.categories[cat] || {}; S.categories[cat].volume = Number(volRange.value);
        save().catch(function () {});
      });
      soundRow.appendChild(volRange);
      soundRow.appendChild(volVal);
      var playBtn = el('button', 'dp-ov-play', '▶');
      playBtn.type = 'button';
      playBtn.title = t('dante.overlay.preview', 'Preview sound');
      playBtn.setAttribute('aria-label', t('dante.overlay.preview', 'Preview sound'));
      playBtn.addEventListener('click', function () {
        var kind = soundSel.value || S.sound || 'chime';
        previewSound(kind, Number(volRange.value));
      });
      soundRow.appendChild(playBtn);
      body.appendChild(field(t('dante.overlay.sound', 'Sound'), soundRow));
      body.appendChild(field(t('dante.overlay.position', 'Position'), select(
        withGeneral(POSITIONS), ov.position || '',
        function (v) {
          S.categories[cat] = S.categories[cat] || {};
          S.categories[cat].position = v;
          save().catch(function () {});
        }, S.mode !== 'custom')));
      body.appendChild(field(t('dante.overlay.scale', 'Scale'), select(
        [['', 'General'], ['0.8', '80%'], ['1', '100%'], ['1.2', '120%'], ['1.4', '140%']], ov.scale !== undefined ? String(ov.scale) : '',
        function (v) {
          S.categories[cat] = S.categories[cat] || {};
          S.categories[cat].scale = v;
          save().catch(function () {});
        }, S.mode !== 'custom')));
      var test = btn(t('dante.overlay.testCat', 'Test notification'), 'dp-ov-test');
      test.addEventListener('click', function () {
        api('dante-overlay-test', {kind: 'achievement', category: cat}).catch(function () {});
      });
      body.appendChild(test);
      return body;
    }

    function paint() {
      box.innerHTML = '';
      ui.genSummary = null; ui.catSummary = {}; ui.modeBtns = []; ui.hint = null;

      var gen = section('general', t('dante.overlay.general', 'General'), labelOf(POSITIONS, S.position), true);
      ui.genSummary = gen._summary.querySelector('.dp-ov-sum');
      gen.appendChild(field(t('dante.overlay.mode', 'Notifications'), (function () {
        var r = el('div', 'dp-overlay-row');
        [['native', 'Native (Steam)'], ['custom', 'Custom (Dante)']].forEach(function (pair) {
          var b = btn(pair[1], S.mode === pair[0] ? 'btn-primary' : 'btn-ghost');
          if (S.mode === pair[0]) b.classList.add('on');
          b.addEventListener('click', function () { S.mode = pair[0]; save().catch(function () {}); });
          r.appendChild(b);
          ui.modeBtns.push([pair[0], b]);
        });
        return r;
      })()));

      var npLabel = el('label', 'dp-overlay-check');
      var npBox = document.createElement('input');
      npBox.type = 'checkbox';
      npBox.checked = !!S.nowPlaying;
      npBox.addEventListener('change', function () {
        S.nowPlaying = npBox.checked;
        save().catch(function () {});
      });
      npLabel.appendChild(npBox);
      npLabel.appendChild(el('span', null, t('dante.overlay.nowPlaying', 'Session cards (started / finished with playtime)')));
      gen.appendChild(npLabel);

      gen.appendChild(field(t('dante.overlay.position', 'Position'), select(POSITIONS, S.position, function (v) {
        S.position = v;
        save().catch(function () {});
      }, S.mode !== 'custom')));

      var scaleField = el('div', 'dp-ov-field');
      scaleField.appendChild(el('label', null, t('dante.overlay.scale', 'Scale')));
      var scaleRange = document.createElement('input');
      scaleRange.type = 'range';
      scaleRange.className = 'dp-ov-range';
      scaleRange.min = '60'; scaleRange.max = '160'; scaleRange.step = '5';
      scaleRange.value = Math.round((Number(S.scale) || 1) * 100);
      var scaleVal = el('span', 'dp-ov-val', scaleRange.value + '%');
      scaleRange.addEventListener('input', function () { scaleVal.textContent = scaleRange.value + '%'; });
      scaleRange.addEventListener('change', function () {
        S.scale = Number(scaleRange.value) / 100;
        save().catch(function () {});
      });
      scaleField.appendChild(scaleRange);
      scaleField.appendChild(scaleVal);
      gen.appendChild(scaleField);

      var durField = el('div', 'dp-ov-field');
      durField.appendChild(el('label', null, t('dante.overlay.duration', 'Card duration')));
      var durRange = document.createElement('input');
      durRange.type = 'range';
      durRange.className = 'dp-ov-range';
      durRange.min = '3'; durRange.max = '12'; durRange.step = '1';
      durRange.value = Math.round((Number(S.duration) || 5000) / 1000);
      var durVal = el('span', 'dp-ov-val', durRange.value + 's');
      durRange.addEventListener('input', function () { durVal.textContent = durRange.value + 's'; });
      durRange.addEventListener('change', function () {
        S.duration = Number(durRange.value) * 1000;
        save().catch(function () {});
      });
      durField.appendChild(durRange);
      durField.appendChild(durVal);
      gen.appendChild(durField);

      var testRow = el('div', 'dp-overlay-row');
      var testNow = btn(t('dante.overlay.testNow', 'Test now-playing card'));
      testNow.addEventListener('click', function () {
        api('dante-overlay-test', {kind: 'nowplaying'}).catch(function () {});
      });
      var testEnd = btn(t('dante.overlay.testEnd', 'Test session-end card'));
      testEnd.addEventListener('click', function () {
        api('dante-overlay-test', {kind: 'sessionend'}).catch(function () {});
      });
      testRow.appendChild(testNow);
      testRow.appendChild(testEnd);
      gen.appendChild(testRow);

      var testHint = el('div', 'dp-note', t('dante.overlay.testHint', 'Test cards always open the overlay window. Switch to Custom so real unlocks use it instead of the Steam toast.'));
      testHint.style.display = S.mode === 'custom' ? 'none' : '';
      gen.appendChild(testHint);
      ui.hint = testHint;

      CATS.forEach(function (c) { categoryBody(c[0], c[1]); });
    }

    api('state').then(function (data) {
      var s = (data && data.settings) || {};
      S.mode = s.overlayMode === 'custom' ? 'custom' : 'native';
      S.nowPlaying = s.overlayNowPlaying !== false;
      S.duration = s.overlayDuration || 5000;
      S.position = s.overlayPosition || 'bottom-right';
      S.scale = s.overlayScale || 1;
      S.preset = s.overlayPreset || 'compact';
      S.sound = s.overlaySound || 'chime';
      S.volume = s.overlayVolume !== undefined ? s.overlayVolume : 55;
      S.categories = s.overlayCategories || {};
      paint();
    }).catch(function () { paint(); });
  }

  function renderPlugins() {
    panel.innerHTML = '';
    if (!pluginsState.tab) pluginsState.tab = 'plugins';

    var head = el('div', 'lh2 dp-lh2');
    var row = el('div', 'lh2-row');
    row.appendChild(el('h2', null, 'Plugins'));
    var count = el('span', 'dp-count', '');
    row.appendChild(count);
    row.appendChild(el('div', 'grow'));

    var refresh = btn(t('dante.refresh', 'Refresh'));
    refresh.addEventListener('click', function () { loadAll(true); });
    row.appendChild(refresh);
    head.appendChild(row);

    var lbar = el('div', 'lbar');
    var tabs = el('nav', 'ltabs');
    tabs.setAttribute('role', 'tablist');
    lbar.appendChild(tabs);
    head.appendChild(lbar);
    panel.appendChild(head);

    var pathBox = el('div', 'dp-path', pluginsState.dir || '');
    panel.appendChild(pathBox);

    var noticeBox = el('div', 'dp-note');
    panel.appendChild(noticeBox);

    var listBox = el('div', 'dp-plugins');
    panel.appendChild(listBox);

    var componentsHead = el('div', 'dp-components-head');
    componentsHead.appendChild(el('h3', 'dp-section-title', t('dante.plugins.components', 'Steam components')));
    var componentsHint = el('p', 'dp-sub', '');
    componentsHead.appendChild(componentsHint);
    panel.appendChild(componentsHead);

    var componentsNote = el('div', 'dp-note');
    panel.appendChild(componentsNote);

    var componentsBox = el('div', 'dp-plugins dp-tools');
    panel.appendChild(componentsBox);

    function paintTabs() {
      tabs.innerHTML = '';
      var items = [
        { id: 'plugins', label: t('dante.plugins.extensions', 'Extensions'), count: pluginsState.list.length },
        { id: 'components', label: t('dante.plugins.components', 'Steam components'), count: pluginsState.tools.length },
      ];
      items.forEach(function (item) {
        var button = el('button');
        button.type = 'button';
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-selected', pluginsState.tab === item.id ? 'true' : 'false');
        if (pluginsState.tab === item.id) button.classList.add('on');
        button.appendChild(document.createTextNode(item.label));
        button.appendChild(el('em', null, String(item.count)));
        button.addEventListener('click', function () {
          if (pluginsState.tab === item.id) return;
          pluginsState.tab = item.id;
          paint();
        });
        tabs.appendChild(button);
      });
      count.textContent = pluginsState.tab === 'plugins'
        ? (pluginsState.list.length ? pluginsState.list.length + ' ' + t('dante.plugins.entries', 'plugins') : '')
        : (pluginsState.tools.length ? pluginsState.tools.length + ' ' + t('dante.plugins.entries', 'plugins') : '');
    }

    function applySearch() {
      bindSearch('plugins', t('dante.search.plugins', 'Search plugins'), pluginsState.q, function (value) {
        pluginsState.q = value;
        paint();
      });
    }

    function matches(value) {
      var needle = String(pluginsState.q || '').trim().toLowerCase();
      return !needle || String(value || '').toLowerCase().indexOf(needle) >= 0;
    }

    function paint() {
      paintTabs();
      pathBox.style.display = pluginsState.tab === 'plugins' ? '' : 'none';
      if (pluginsState.tab === 'components') noticeBox.style.display = 'none';
      componentsHead.style.display = pluginsState.tab === 'components' ? '' : 'none';
      componentsNote.style.display = 'none';
      componentsBox.style.display = pluginsState.tab === 'components' ? '' : 'none';
      listBox.style.display = pluginsState.tab === 'plugins' ? '' : 'none';
      if (pluginsState.tab === 'components') paintTools();
      else paintPlugins();
    }

    function paintPlugins() {
      listBox.innerHTML = '';
      pathBox.textContent = pluginsState.dir || '';
      noticeBox.textContent = tx(pluginsState.notice) || '';
      noticeBox.style.display = pluginsState.notice ? '' : 'none';
      if (pluginsState.error) {
        listBox.appendChild(el('div', 'dp-empty', tx(pluginsState.error)));
        return;
      }
      if (pluginsState.loading && !pluginsState.list.length) {
        listBox.appendChild(el('div', 'dp-empty', t('dante.plugins.reading', 'Reading plugins…')));
        return;
      }
      var list = pluginsState.list.filter(function (plugin) {
        return matches(plugin.name + ' ' + (plugin.description || '') + ' ' + (plugin.targetUrl || ''));
      });
      if (!list.length) {
        listBox.appendChild(el('div', 'dp-empty', pluginsState.list.length
          ? t('dante.plugins.noMatch', 'No plugins match.')
          : t('dante.plugins.empty', 'No plugins installed in this folder.')));
        return;
      }
      list.forEach(function (plugin) { listBox.appendChild(pluginRow(plugin, actions)); });
    }

    function paintTools() {
      componentsBox.innerHTML = '';
      componentsHint.textContent = pluginsState.toolsDir
        ? t('dante.plugins.componentDir', 'Component files live in {dir}.', { dir: pluginsState.toolsDir })
        : '';
      componentsNote.textContent = tx(pluginsState.toolsNotice || pluginsState.writeReason) || '';
      componentsNote.style.display = componentsNote.textContent ? '' : 'none';

      if (pluginsState.toolsError) {
        componentsBox.appendChild(el('div', 'dp-empty', tx(pluginsState.toolsError)));
        return;
      }
      if (pluginsState.toolsLoading && !pluginsState.tools.length) {
        componentsBox.appendChild(el('div', 'dp-empty', t('dante.plugins.readingComponents', 'Reading Steam components…')));
        return;
      }
      if (!pluginsState.tools.length) {
        componentsBox.appendChild(el('div', 'dp-empty', t('dante.plugins.noSteam', 'No Steam installation detected.')));
        return;
      }
      pluginsState.tools.forEach(function (tool) {
        componentsBox.appendChild(toolRow(tool, actions));
      });
    }

    function loadPlugins() {
      pluginsState.loading = true;
      pluginsState.error = '';
      paint();
      api('dante-plugins').then(function (data) {
        pluginsState.loading = false;
        pluginsState.list = data.plugins || [];
        pluginsState.dir = data.dir || '';
        pluginBadge.plugins = countUpdates(pluginsState.list);
        paintPluginBadge();
        paint();
      }).catch(function (err) {
        pluginsState.loading = false;
        pluginsState.error = err.message;
        paint();
      });
    }

    function loadTools(force) {
      pluginsState.toolsLoading = true;
      pluginsState.toolsError = '';
      pluginsState.toolsNotice = '';
      paint();
      api('dante-tools' + (force ? '?refresh=1' : '')).then(function (data) {
        pluginsState.toolsLoading = false;
        pluginsState.tools = data.tools || [];
        pluginsState.toolsDir = data.dir || '';
        pluginsState.steamRunning = !!data.steamRunning;
        pluginsState.writeAllowed = data.canWrite !== undefined ? !!data.canWrite : !data.steamRunning;
        pluginsState.writeReason = data.writeReason || '';
        pluginBadge.tools = countUpdates(pluginsState.tools);
        paintPluginBadge();
        paint();
      }).catch(function (err) {
        pluginsState.toolsLoading = false;
        pluginsState.toolsError = err.message;
        paint();
      });
    }

    function loadAll(force) {
      loadPlugins();
      loadTools(force);
    }

    function runAction(key, promise) {
      pluginsState.busy[key] = true;
      pluginsState.notice = '';
      paint();
      return promise.then(function (data) {
        delete pluginsState.busy[key];
        pluginsState.notice = (data && data.message) || t('dante.done', 'Done.');
        loadPlugins();
        loadTools(false);
        return data;
      }).catch(function (err) {
        delete pluginsState.busy[key];
        pluginsState.notice = err.message;
        paint();
        throw err;
      });
    }

    var actions = {
      busy: function (key) { return !!pluginsState.busy[key]; },
      refresh: paint,
      canWrite: function () { return !!pluginsState.writeAllowed && !pluginsState.steamRunning; },
      installPlugin: function (plugin) {
        return runAction('plugin:' + plugin.id, api('dante-plugins/install', { id: plugin.id }));
      },
      uninstallPlugin: function (plugin) {
        return runAction('plugin:' + plugin.id, api('dante-plugins/uninstall', { id: plugin.id }));
      },
      installTool: function (tool) {
        return runAction('tool:' + tool.id, api('dante-tools/install', { id: tool.id }));
      },
      uninstallTool: function (tool) {
        return runAction('tool:' + tool.id, api('dante-tools/uninstall', { id: tool.id }));
      },
      toggleTool: function (tool, enabled) {
        return runAction('tool:' + tool.id, api('dante-tools/toggle', { id: tool.id, enabled: enabled }));
      },
    };

    applySearch();
    paint();
    loadAll(false);
  }

  function toolRow(tool, actions) {
    var key = 'tool:' + tool.id;
    var busy = actions.busy(key);
    var canWrite = actions.canWrite();
    var row = el('div', 'dp-plugin dp-tool dp-tool-' + tool.state + (busy ? ' dp-busy' : ''));
    var main = el('div', 'dp-plugin-main');

    var title = el('div', 'dp-plugin-title');
    title.appendChild(el('span', 'dp-plugin-name', tool.name));
    var version = tool.localVersion || t('dante.plugins.unknownVersion', 'unknown version');
    title.appendChild(el('span', 'dp-plugin-version', version));
    var stateTag = tool.state === 'enabled' ? t('dante.plugins.enabled', 'enabled')
      : tool.state === 'disabled' ? t('dante.plugins.disabled', 'disabled')
      : t('dante.plugins.notInstalled', 'not installed');
    title.appendChild(el('span', 'dp-tag ' + (tool.state === 'enabled' ? 'ok' : tool.state === 'missing' ? 'warn' : 'muted'), stateTag));
    if (tool.updateAvailable) title.appendChild(el('span', 'dp-tag accent', t('dante.plugins.updateTag', 'update {version}', { version: tool.remoteVersion })));
    else if (tool.checkFailed) title.appendChild(el('span', 'dp-tag muted', t('dante.plugins.checkFailed', 'release check: {error}', { error: tool.checkFailed })));
    main.appendChild(title);

    main.appendChild(el('div', 'dp-plugin-desc', tool.description));

    var meta = el('div', 'dp-plugin-meta');
    if (tool.localInstalledAt) meta.appendChild(el('span', 'dp-tag muted', t('dante.plugins.installedAt', 'installed {date}', { date: tool.localInstalledAt.slice(0, 10) })));
    if (tool.remoteVersion && !tool.updateAvailable) meta.appendChild(el('span', 'dp-tag muted', t('dante.plugins.latest', 'latest {version}', { version: tool.remoteVersion })));
    if (tool.modified) meta.appendChild(el('span', 'dp-tag muted', t('dante.plugins.filesAt', 'files {date}', { date: tool.modified.slice(0, 10) })));
    meta.appendChild(el('span', 'dp-tag muted', tool.repo));
    main.appendChild(meta);

    row.appendChild(main);

    var side = el('div', 'dp-plugin-actions');
    if (busy) {
      side.appendChild(el('span', 'dp-tag muted', t('dante.working', 'Working…')));
    } else if (tool.state === 'missing') {
      var install = btn(t('dante.install', 'Install'), 'btn-primary');
      install.disabled = !canWrite;
      install.title = canWrite
        ? t('dante.plugins.installToolTitle', 'Download and deploy {version} into the Steam folder.', { version: tool.remoteVersion || t('dante.plugins.latestRelease', 'the latest release') })
        : t('dante.plugins.closeSteam', 'Close Steam before changing files in its folder.');
      install.addEventListener('click', function () { actions.installTool(tool); });
      side.appendChild(install);
    } else {
      if (tool.updateAvailable && !tool.selfUpdate) {
        var update = btn(t('dante.update', 'Update'));
        update.disabled = !canWrite;
        update.title = canWrite
          ? t('dante.plugins.replaceFiles', 'Replace files with {version}.', { version: tool.remoteVersion })
          : t('dante.plugins.closeSteamShort', 'Close Steam first.');
        update.addEventListener('click', function () { actions.installTool(tool); });
        side.appendChild(update);
      }

      side.appendChild(removeButton(tool.name, !canWrite,
        t('dante.plugins.closeSteamRemove', 'Close Steam before removing component files.'),
        function () { return actions.uninstallTool(tool); }));

      var switchWrap = el('label', 'dp-switch');
      var input = el('input');
      input.type = 'checkbox';
      input.checked = tool.state === 'enabled';
      input.disabled = !canWrite;
      switchWrap.title = canWrite
        ? (tool.state === 'enabled'
          ? t('dante.plugins.switchOff', 'Rename the file to file.bak to disable it.')
          : t('dante.plugins.switchOn', 'Rename the file back to enable it.'))
        : t('dante.plugins.closeSteamToggle', 'Close Steam before toggling component files.');
      var track = el('span', 'dp-switch-track');
      switchWrap.appendChild(input);
      switchWrap.appendChild(track);
      input.addEventListener('change', function () {
        var wanted = input.checked;
        input.disabled = true;
        actions.toggleTool(tool, wanted).catch(function () {
          input.disabled = false;
          input.checked = !wanted;
        });
      });
      side.appendChild(switchWrap);
    }
    row.appendChild(side);

    return row;
  }

  // One switch per feature declared by the plugin manifest. Saves immediately
  // and keeps the panel open (no list repaint) so several can be flipped.
  function featureRow(plugin, feature) {
    var wrap = el('div', 'dp-feature');
    var text = el('div', 'dp-feature-text');
    text.appendChild(el('span', 'dp-feature-label',
      t('dante.plugins.feature.' + feature.id, feature.label || feature.id)));
    if (feature.description) text.appendChild(el('small', 'dp-feature-desc', feature.description));
    wrap.appendChild(text);

    var sw = el('label', 'dp-switch');
    var input = el('input');
    input.type = 'checkbox';
    input.checked = feature.enabled !== false;
    var track = el('span', 'dp-switch-track');
    sw.appendChild(input);
    sw.appendChild(track);
    wrap.appendChild(sw);

    var note = el('small', 'dp-feature-note');
    note.hidden = true;
    wrap.appendChild(note);

    input.addEventListener('change', function () {
      var wanted = input.checked;
      input.disabled = true;
      note.hidden = true;
      api('dante-plugins/feature', { id: plugin.id, feature: feature.id, enabled: wanted }).then(function (data) {
        input.disabled = false;
        feature.enabled = wanted;
        var index = pluginsState.list.findIndex(function (p) { return p.id === plugin.id; });
        if (index >= 0 && data.plugin) pluginsState.list[index] = data.plugin;
        note.textContent = t('dante.plugins.featureSaved', 'Saved. Applies on the next Steam start or page reload.');
        note.hidden = false;
      }).catch(function (err) {
        input.disabled = false;
        input.checked = !wanted;
        note.textContent = err.message;
        note.hidden = false;
      });
    });
    return wrap;
  }

  function pluginRow(plugin, actions) {
    var key = 'plugin:' + plugin.id;
    var busy = actions.busy(key);
    var row = el('div', 'dp-plugin' + (plugin.broken ? ' broken' : '') + (busy ? ' dp-busy' : ''));
    var main = el('div', 'dp-plugin-main');

    var title = el('div', 'dp-plugin-title');
    title.appendChild(el('span', 'dp-plugin-name', plugin.name));
    if (plugin.version) title.appendChild(el('span', 'dp-plugin-version', 'v' + plugin.version));
    if (plugin.broken) title.appendChild(el('span', 'dp-tag warn', t('dante.plugins.broken', 'broken')));
    else if (!plugin.installed) title.appendChild(el('span', 'dp-tag muted', t('dante.plugins.notInstalled', 'not installed')));
    if (plugin.updateAvailable) title.appendChild(el('span', 'dp-tag accent', t('dante.plugins.updateTag', 'update {version}', { version: plugin.remoteVersion })));
    main.appendChild(title);

    if (plugin.description) main.appendChild(el('div', 'dp-plugin-desc', plugin.description));

    var meta = el('div', 'dp-plugin-meta');
    if (plugin.cef) meta.appendChild(el('span', 'dp-tag', t('dante.plugins.steamInjection', 'Steam injection')));
    if (plugin.backend) meta.appendChild(el('span', 'dp-tag', plugin.backend.type === 'lua' ? t('dante.plugins.luaBackend', 'Lua backend') : t('dante.plugins.backend', 'Backend')));
    if (!plugin.hasInject && plugin.cef) meta.appendChild(el('span', 'dp-tag warn', t('dante.plugins.injectMissing', 'inject script missing')));
    if (plugin.remoteVersion && !plugin.updateAvailable) meta.appendChild(el('span', 'dp-tag muted', t('dante.plugins.latest', 'latest {version}', { version: plugin.remoteVersion })));
    if (plugin.targetUrl) meta.appendChild(el('span', 'dp-tag muted', plugin.targetUrl));
    if (plugin.permissions.length) meta.appendChild(el('span', 'dp-tag muted', plugin.permissions.join(', ')));
    if (meta.children.length) main.appendChild(meta);

    var features = Array.isArray(plugin.features) ? plugin.features : [];
    var featurePanel = null;
    if (features.length) {
      featurePanel = el('div', 'dp-features');
      featurePanel.hidden = true;
      features.forEach(function (feature) { featurePanel.appendChild(featureRow(plugin, feature)); });
      main.appendChild(featurePanel);
    }

    row.appendChild(main);

    var side = el('div', 'dp-plugin-actions');
    if (busy) {
      side.appendChild(el('span', 'dp-tag muted', t('dante.working', 'Working…')));
      row.appendChild(side);
      return row;
    }

    if (!plugin.installed) {
      var install = btn(t('dante.install', 'Install'), 'btn-primary');
      install.disabled = !plugin.remoteVersion;
      install.title = plugin.remoteVersion
        ? t('dante.plugins.installPluginTitle', 'Download and extract {version} into the plugins folder.', { version: plugin.remoteVersion })
        : t('dante.plugins.noRelease', 'No installable release was found.');
      install.addEventListener('click', function () { actions.installPlugin(plugin); });
      side.appendChild(install);
      row.appendChild(side);
      return row;
    }

    if (plugin.updateAvailable) {
      var update = btn(t('dante.update', 'Update'));
      update.addEventListener('click', function () { actions.installPlugin(plugin); });
      side.appendChild(update);
    }

    if (plugin.installed) {
      side.appendChild(removeButton(plugin.name, false, '',
        function () { return actions.uninstallPlugin(plugin); }));
    }

    if (!plugin.broken) {
      if (featurePanel) {
        var cfgBtn = btn(t('dante.plugins.config', 'Config'));
        cfgBtn.title = t('dante.plugins.configTitle', 'Enable or disable individual features of this plugin.');
        cfgBtn.addEventListener('click', function () { featurePanel.hidden = !featurePanel.hidden; });
        side.appendChild(cfgBtn);
      }
      var switchWrap = el('label', 'dp-switch');
      var input = el('input');
      input.type = 'checkbox';
      input.checked = plugin.enabled;
      input.title = plugin.enabled ? t('dante.plugins.enabled', 'enabled') : t('dante.plugins.disabled', 'disabled');
      var track = el('span', 'dp-switch-track');
      switchWrap.appendChild(input);
      switchWrap.appendChild(track);
      input.addEventListener('change', function () {
        var wanted = input.checked;
        input.disabled = true;
        api('dante-plugins/toggle', { id: plugin.id, enabled: wanted }).then(function (data) {
          var index = pluginsState.list.findIndex(function (p) { return p.id === plugin.id; });
          if (index >= 0 && data.plugin) pluginsState.list[index] = data.plugin;
          pluginsState.notice = t('dante.plugins.saved', 'Saved. The proxy picks it up on the next Steam start or new page.');
          actions.refresh();
        }).catch(function (err) {
          input.disabled = false;
          input.checked = !wanted;
          pluginsState.notice = err.message;
          actions.refresh();
        });
      });
      side.appendChild(switchWrap);
    }
    row.appendChild(side);

    return row;
  }

  function refreshRecompState() {
    return api('dante-recomp-state').then(function (data) {
      recompState.root = data.root || '';
      var installed = {};
      (data.installed || []).forEach(function (item) { if (item && item.appId) installed[item.appId] = item; });
      recompState.installed = installed;
      var jobs = {};
      (data.jobs || []).forEach(function (job) { if (job && job.appId) jobs[job.appId] = job; });
      recompState.jobs = jobs;
      return data;
    }).catch(function () { return null; });
  }

  // GitHub release check for the installed builds: only the ones with files on
  // disk, at most once a minute from the UI (the server caches releases for 6 h).
  function refreshRecompUpdates(force) {
    if (!force && Date.now() - recompUpdatesAt < 60000) return Promise.resolve(recompState.updates);
    recompUpdatesAt = Date.now();
    return api('dante-recomp-updates', {}).then(function (data) {
      var updates = {};
      (data && data.items ? data.items : []).forEach(function (item) {
        if (item && item.appId && item.update) updates[item.appId] = item;
      });
      recompState.updates = updates;
      if (typeof recompState.repaint === 'function') recompState.repaint();
      return updates;
    }).catch(function () { return null; });
  }

  function recompBadge(text, cls) {
    return el('span', 'dp-rc-badge' + (cls ? ' ' + cls : ''), text);
  }

  function card(group) {
    var node = el('div', 'card dp-rc-card');
    node.setAttribute('role', 'button');
    node.setAttribute('tabindex', '0');
    node.setAttribute('aria-label', group.game || group.name);

    var cover = el('div', 'cover');
    var src = group.cover || group.hero;
    if (src) {
      var img = el('img');
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.src = src;
      img.alt = '';
      cover.appendChild(img);
    }
    var badges = el('div', 'dp-rc-badges');
    if (group.count > 1) badges.appendChild(recompBadge(t('dante.recomp.versions', '{count} versions', { count: group.count }), 'count'));
    var records = group.versions.map(function (v) { return recompState.installed[v.id]; }).filter(Boolean);
    var valid = records.filter(function (r) { return !r.missing; });
    var stale = records.filter(function (r) { return r.missing; });
    if (valid.length) badges.appendChild(recompBadge(t('dante.recomp.installed', 'Installed'), 'ok'));
    else if (stale.length) badges.appendChild(recompBadge(t('dante.recomp.missing', 'Files missing'), 'warn'));
    if (group.versions.some(function (v) { return recompState.updates[v.id]; })) badges.appendChild(recompBadge(t('dante.recomp.update', 'Update'), 'update'));
    if (badges.children.length) cover.appendChild(badges);
    node.appendChild(cover);

    if (records.length) {
      var remove = el('button', 'dp-rc-uninstall', t('dante.recomp.uninstall', 'Uninstall'));
      remove.type = 'button';
      remove.title = t('dante.recomp.uninstallTitle', 'Remove the downloaded files');
      remove.setAttribute('aria-label', t('dante.recomp.uninstallTitle', 'Remove the downloaded files') + ': ' + (group.game || group.name));
      remove.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (!window.confirm(t('dante.recomp.uninstallConfirm', 'Remove the downloaded files for {name}?', { name: group.game || group.name }))) return;
        var ids = group.versions.filter(function (v) { return recompState.installed[v.id]; }).map(function (v) { return v.id; });
        Promise.all(ids.map(function (id) { return api('dante-recomp-uninstall', { id: id }); }))
          .then(function () { return refreshRecompState(); })
          .then(function () { if (typeof recompState.reload === 'function') recompState.reload(); })
          .catch(function (e) { window.alert(e.message); });
      });
      cover.appendChild(remove);
    }

    node.appendChild(el('div', 'card-t', group.game || group.name));
    var sub = el('div', 'card-s');
    sub.textContent = [
      group.origin ? String(group.origin).toUpperCase() : '',
      group.count > 1
        ? t('dante.recomp.versions', '{count} versions', { count: group.count })
        : 'v' + ((group.versions[0] && group.versions[0].version) || '?'),
    ].filter(Boolean).join(' \u00b7 ');
    node.appendChild(sub);

    function open() { openApp(group); }
    node.addEventListener('click', open);
    node.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
    });
    return node;
  }

  function setImg(id, src) {
    var box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = '';
    if (!src) return;
    var img = el('img');
    img.src = src;
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    box.appendChild(img);
  }

  function downloadError(message) {
    toast(message || t('dante.recomp.downloadFailed', 'Download failed.'), true);
  }

  function openApp(group) {
    if (typeof window.modal !== 'function') return;
    var ctx = { group: group, version: null, timer: null };
    var versions = group.versions || [];
    var options = versions.map(function (v, index) {
      return '<option value="' + index + '">' + esc(v.name + ' \u2014 v' + (v.version || '?')) + '</option>';
    }).join('');

    window.modal(
      '<div class="sheet det dp-rc" id="rc-sheet" role="dialog" aria-modal="true" aria-label="' + esc(group.game || group.name) + '">' +
        '<button class="icon-btn close" data-act="close" aria-label="Close">\u2715</button>' +
        '<div class="d-bg" id="rc-bg"></div>' +
        '<div class="d-body dp-rc-body">' +
          '<div class="d-cover" id="rc-cover"></div>' +
          '<div class="d-info">' +
            '<div class="dp-rc-chips" id="rc-chips"></div>' +
            '<h2 class="d-title">' + esc(group.game || group.name) + '</h2>' +
            '<p class="d-desc" id="rc-blurb"></p>' +
            '<div class="facts" id="rc-facts"></div>' +
            '<p class="dp-rc-note" id="rc-note" hidden></p>' +
            '<div class="dp-rc-version">' +
              '<label>' + esc(t('dante.recomp.version', 'Version')) + '<select class="inp" id="rc-ver">' + options + '</select></label>' +
              '<div class="dp-rc-ver-meta" id="rc-ver-meta"></div>' +
            '</div>' +
            '<div class="d-actions dp-rc-actions" id="rc-actions"></div>' +
            '<div class="dp-rc-progress" id="rc-progress" hidden></div>' +
            '<div class="dp-rc-folder">' +
              '<span>' + esc(t('dante.recomp.buildsFolder', 'Builds folder')) + '</span><code id="rc-root"></code>' +
              '<button type="button" class="btn btn-ghost btn-sm" id="rc-change-root">' + esc(t('dante.change', 'Change')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>',
      'recomp:' + group.id
    );

    var rootLabel = document.getElementById('rc-root');
    if (rootLabel) rootLabel.textContent = recompState.root || '';

    function currentIndex() {
      var select = document.getElementById('rc-ver');
      return select ? Math.max(0, Math.min(versions.length - 1, Number(select.value) || 0)) : 0;
    }

    function renderProgress(job) {
      var box = document.getElementById('rc-progress');
      if (!box) return;
      if (!job || !job.status || job.status === 'done') { box.hidden = true; box.innerHTML = ''; return; }
      var percent = Math.max(0, Math.min(100, Number(job.percent) || 0));
      var text;
      if (job.status === 'error') text = tx(job.error) || t('dante.recomp.downloadFailed', 'Download failed.');
      else if (job.status === 'cancelled') text = t('dante.recomp.cancelled', 'Cancelled.');
      else if (job.phase === 'resolving') text = t('dante.recomp.resolving', 'Resolving GitHub release…');
      else if (job.phase === 'extracting') text = t('dante.recomp.extracting', 'Extracting · {percent}%', { percent: percent });
      else text = t('dante.recomp.downloading', 'Downloading · {percent}% · {received}{total}', {
        percent: percent,
        received: fmtBytes(job.received),
        total: job.total ? ' / ' + fmtBytes(job.total) : '',
      });
      box.hidden = false;
      box.className = 'dp-rc-progress' + (job.status === 'error' ? ' error' : '');
      box.innerHTML = '<div class="dp-rc-bar"><i style="width:' + percent + '%"></i></div><p>' + esc(text) + '</p>';
    }

    function makeButton(label, cls, handler) {
      var button = el('button', 'btn ' + cls + ' btn-lg', label);
      button.type = 'button';
      button.addEventListener('click', handler);
      return button;
    }

    function recompNorm(value) {
      return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    }

    // RecompLauncher names the game in `game`; `name` is the build title. Some
    // entries pack several games into a comma list, so fall back to the first.
    function recompQuery(version) {
      var raw = String((version && version.game) || '').trim();
      if (raw) {
        if (raw.length > 90 || raw.split(',').length > 3) {
          var first = raw.split(',').map(function (s) { return s.trim(); }).filter(Boolean)[0];
          if (first && first.length >= 3) return first;
        }
        return raw;
      }
      return String((version && version.name) || '').trim();
    }

    // Taiga guesses the title from the .exe name; replace it with the catalog's
    // real game name before the metadata picker searches.
    function applyRecompIdentity(version) {
      var query = recompQuery(version);
      var input = document.getElementById('identify-query');
      if (!query || !input) return null;
      var g = null;
      try { g = (typeof IM !== 'undefined' && IM && IM.queue) ? IM.queue[IM.index] : null; } catch (_) { g = null; }
      if (!g) return null;
      g.title = query;
      input.value = query;
      delete g.choice;
      delete g.suggestionQuery;
      delete g.suggestions;
      var steam = document.getElementById('identify-steam');
      if (steam) steam.innerHTML = '';
      var choice = document.getElementById('identify-platform-choice');
      if (choice) choice.innerHTML = '';
      if (typeof window.searchIdentification !== 'function') return null;
      return window.searchIdentification().then(function () {
        preselectRecomp(version, query);
      });
    }

    // Mark the exact normalized-title result as chosen without dispatching a
    // click (a click auto-advances in PC mode, which we must avoid here).
    function preselectRecomp(version, query) {
      var g = null;
      try { g = (typeof IM !== 'undefined' && IM && IM.queue) ? IM.queue[IM.index] : null; } catch (_) { return; }
      if (!g || !document.getElementById('identify-query')) return;
      var matches = IM.matches || [];
      var target = recompNorm(query);
      if (!target) return;
      var exact = -1;
      for (var i = 0; i < matches.length; i++) {
        if (recompNorm(matches[i].name) === target) { exact = i; break; }
      }
      if (exact < 0) return;
      var item = matches[exact];
      g.choice = item.key;
      g.title = item.name;
      var buttons = document.querySelectorAll('#identify-results [data-identity]');
      for (var j = 0; j < buttons.length; j++) {
        buttons[j].classList.toggle('selected', Number(buttons[j].getAttribute('data-identity')) === exact);
      }
    }

    function addToLibrary(version, exe) {
      if (!exe) { downloadError(t('dante.recomp.noExe', 'No executable found in this build.')); return; }
      var task = window.task, importGames = window.importGames;
      if (typeof task !== 'function' || typeof importGames !== 'function') {
        downloadError(t('dante.recomp.importUnavailable', 'Taiga import is not available.'));
        return;
      }
      try { window.closeModal(true); } catch (_) {}
      task(function () {
        return Promise.resolve(importGames('game', [exe])).then(function () {
          watchRecompImport(exe);
          return applyRecompIdentity(version);
        });
      });
    }

    // Taiga opens the detail sheet as soon as the import is confirmed, but the
    // Steam shortcut and the remaining metadata arrive in the background
    // (import-finish). Watch the new game and refresh the open sheet once the
    // background work is done, so it stops showing the empty state.
    function watchRecompImport(exe) {
      var target = String(exe || '').toLowerCase();
      if (!target) return;
      var deadline = Date.now() + 120000;
      function findGame(games) {
        for (var i = 0; i < games.length; i++) {
          if (String(games[i].path || '').toLowerCase() === target) return games[i];
        }
        return null;
      }
      var lastMark = '';
      function tick() {
        if (Date.now() > deadline) return;
        api('state').then(function (st) {
          var game = findGame((st && st.games) || []);
          if (!game) return setTimeout(tick, 1500);
          // "En Steam" para la UI = appId + shortcut encontrado. Mirar el appId
          // solo no basta: el atajo se escribe después y steamFound tarda un tick.
          var ready = !!(game.steamLinkDisabled || (game.appId && game.steamFound !== false));
          var hasData = !!(game.art && game.art.cover && game.metadata && game.metadata.summary);
          if (!ready || !hasData) return setTimeout(tick, 1500);
          var mark = [game.appId || '', game.steamFound !== false ? 1 : 0, game.syncNeeded ? 1 : 0,
            Object.keys(game.art || {}).sort().join(','), game.metadata && game.metadata.summary ? 1 : 0].join('|');
          if (mark === lastMark) return setTimeout(tick, 2500);
          lastMark = mark;
          var key = 'detail:' + game.id;
          if (UI.modalKey && UI.modalKey !== key && UI.modalKey !== 'steam-link') return setTimeout(tick, 1500);
          window.reload().then(function () {
            if (UI.modalKey === 'steam-link' || UI.modalKey === key) {
              try { window.closeModal(true); } catch (_) {}
              window.openDetail(game.id);
            }
            setTimeout(tick, 2500);
          }).catch(function () { setTimeout(tick, 1500); });
        }).catch(function () { setTimeout(tick, 1500); });
      }
      setTimeout(tick, 1500);
    }

    function renderActions(version) {
      var actions = document.getElementById('rc-actions');
      if (!actions) return;
      actions.innerHTML = '';
      var job = recompState.jobs ? recompState.jobs[version.id] : null;
      var record = recompState.installed[version.id];
      var upd = recompState.updates ? recompState.updates[version.id] : null;
      var missing = !!(record && record.missing);
      var note = document.getElementById('rc-note');
      if (note) {
        note.hidden = !missing;
        note.textContent = missing ? t('dante.recomp.missingNote', 'The downloaded files for this build are missing from disk.') : '';
      }
      if (job && ['resolving', 'downloading', 'extracting'].includes(job.status)) {
        actions.appendChild(makeButton(t('dante.cancel', 'Cancel'), 'btn-ghost', function () {
          api('dante-recomp-cancel', { id: version.id }).catch(function (e) { downloadError(e.message); });
        }));
        renderProgress(job);
        poll(version);
        return;
      }
      renderProgress(null);
      function openInLibrary(id) {
        try { window.closeModal(true); } catch (_) {}
        window.reload().then(function () { window.openDetail(id); }).catch(function () { window.openDetail(id); });
      }
      function removeFiles() {
        if (!window.confirm(t('dante.recomp.uninstallConfirm', 'Remove the downloaded files for {name}?', { name: version.name || 'this build' }))) return;
        api('dante-recomp-uninstall', { id: version.id }).then(function () {
          delete recompState.updates[version.id];
          return refreshRecompState();
        }).then(function () { renderActions(version); }).catch(function (e) { downloadError(e.message); });
      }
      if (record && missing) {
        actions.appendChild(makeButton(t('dante.recomp.downloadAgain', 'Download again'), 'btn-primary', function () { startDownload(version); }));
        if (record.gameId) actions.appendChild(makeButton(t('dante.recomp.openInLibrary', 'Open in library'), 'btn-ghost', function () { openInLibrary(record.gameId); }));
        actions.appendChild(makeButton(t('dante.recomp.removeEntry', 'Remove entry'), 'btn-ghost', removeFiles));
        if (record.gameId) actions.appendChild(makeButton(t('dante.recomp.removeFromLibrary', 'Remove from library'), 'btn-ghost', function () {
          if (!window.confirm(t('dante.recomp.removeFromLibraryConfirm', 'Remove {name} from the Taiga collection and Steam?', { name: record.title || version.name }))) return;
          api('remove-games', { ids: [record.gameId] }).then(function () {
            return api('dante-recomp-uninstall', { id: version.id });
          }).then(function () {
            return refreshRecompState();
          }).then(function () {
            try { window.closeModal(true); } catch (_) {}
            return window.reload();
          }).catch(function (e) { downloadError(e.message); });
        }));
        return;
      }
      if (record && upd) {
        actions.appendChild(makeButton(t('dante.recomp.updateTo', 'Update to {tag}', { tag: upd.latestTag || 'latest' }), 'btn-primary', function () {
          startDownload(version);
        }));
        if (record.gameId) actions.appendChild(makeButton(t('dante.recomp.openInLibrary', 'Open in library'), 'btn-ghost', function () { openInLibrary(record.gameId); }));
        actions.appendChild(makeButton(t('dante.recomp.openFolder', 'Open folder'), 'btn-ghost', function () {
          api('dante-recomp-open', { id: version.id }).catch(function (e) { downloadError(e.message); });
        }));
        actions.appendChild(makeButton(t('dante.recomp.removeFiles', 'Remove files'), 'btn-ghost', removeFiles));
        return;
      }
      if (record && record.gameId) {
        actions.appendChild(makeButton(t('dante.recomp.openInLibrary', 'Open in library'), 'btn-primary', function () { openInLibrary(record.gameId); }));
        actions.appendChild(makeButton(t('dante.recomp.openFolder', 'Open folder'), 'btn-ghost', function () {
          api('dante-recomp-open', { id: version.id }).catch(function (e) { downloadError(e.message); });
        }));
        actions.appendChild(makeButton(t('dante.recomp.removeFiles', 'Remove files'), 'btn-ghost', removeFiles));
        return;
      }
      if (record && record.exe) {
        actions.appendChild(makeButton(t('dante.recomp.addToLibrary', 'Add to library'), 'btn-primary', function () { addToLibrary(version, record.exe); }));
        actions.appendChild(makeButton(t('dante.recomp.openFolder', 'Open folder'), 'btn-ghost', function () {
          api('dante-recomp-open', { id: version.id }).catch(function (e) { downloadError(e.message); });
        }));
        actions.appendChild(makeButton(t('dante.recomp.removeFiles', 'Remove files'), 'btn-ghost', removeFiles));
        return;
      }
      actions.appendChild(makeButton(t('dante.recomp.downloadAndAdd', 'Download & add'), 'btn-primary', function () {
        startDownload(version);
      }));
    }

    function poll(version) {
      if (!document.getElementById('rc-sheet')) return;
      api('dante-recomp-job?id=' + encodeURIComponent(version.id)).then(function (job) {
        if (!document.getElementById('rc-sheet')) return;
        if (job && job.appId) recompState.jobs[version.id] = job;
        if (!job || !job.status) { schedule(); return; }
        renderProgress(job);
        if (job.status === 'done') {
          var previous = recompState.installed[version.id];
          var wasLinked = !!(previous && previous.gameId);
          var previousId = previous && previous.gameId;
          refreshRecompState().then(function () {
            if (!document.getElementById('rc-sheet')) return;
            renderActions(version);
            if (!wasLinked) { addToLibrary(version, job.exe); return; }
            var record = recompState.installed[version.id];
            if (!record || !record.gameId) {
              // The new build moved/renamed the executable: repoint the game that
              // is already in the collection instead of importing it again.
              api('edit', { id: previousId, path: job.exe }).then(function () {
                return refreshRecompState();
              }).then(function () {
                delete recompState.updates[version.id];
                return refreshRecompUpdates(true);
              }).then(function () {
                if (document.getElementById('rc-sheet')) renderActions(version);
                toast(t('dante.recomp.buildUpdated', 'Build updated.'));
              }).catch(function (e) { downloadError(e.message); });
              return;
            }
            delete recompState.updates[version.id];
            refreshRecompUpdates(true).then(function () {
              if (document.getElementById('rc-sheet')) renderActions(version);
            });
            toast(t('dante.recomp.buildUpdated', 'Build updated.'));
          });
          return;
        }
        if (job.status === 'error') { renderActions(version); downloadError(job.error); return; }
        if (job.status === 'cancelled') { renderActions(version); return; }
        schedule();
      }).catch(function () { schedule(); });
      function schedule() { ctx.timer = setTimeout(function () { poll(version); }, 900); }
    }

    function startDownload(version) {
      api('dante-recomp-download', { id: version.id }).then(function (job) {
        if (job && job.error) { downloadError(job.error); return; }
        recompState.jobs[version.id] = job || { appId: version.id, status: 'resolving', phase: 'release', percent: 0 };
        renderActions(version);
      }).catch(function (e) { downloadError(e.message); });
    }

    function paintVersion(index) {
      var version = versions[index];
      if (!version) return;
      ctx.version = version;
      var hero = version.hero || version.cover || group.hero || group.cover;
      setImg('rc-bg', hero);
      setImg('rc-cover', version.cover || group.cover);
      var chips = document.getElementById('rc-chips');
      if (chips) {
        chips.innerHTML = '';
        if (group.origin) chips.appendChild(el('span', 'dp-rc-chip', String(group.origin).toUpperCase()));
        if (versions.length > 1) chips.appendChild(el('span', 'dp-rc-chip', t('dante.recomp.versions', '{count} versions', { count: versions.length })));
        var upd = recompState.updates ? recompState.updates[version.id] : null;
        if (upd) chips.appendChild(el('span', 'dp-rc-chip update', t('dante.recomp.updateTag', 'Update {tag}', { tag: upd.latestTag || '' })));
        if (version.archived) chips.appendChild(el('span', 'dp-rc-chip warn', t('dante.recomp.archived', 'Archived')));
        if (version.soon) chips.appendChild(el('span', 'dp-rc-chip warn', t('dante.recomp.soon', 'Coming soon')));
      }
      var blurb = document.getElementById('rc-blurb');
      if (blurb) blurb.textContent = version.blurb || group.blurb || '';
      var facts = document.getElementById('rc-facts');
      if (facts) {
        var rows = [
          [t('dante.recomp.version', 'Version'), version.version ? 'v' + version.version : ''],
          [t('dante.recomp.released', 'Released'), version.released || ''],
          [t('dante.recomp.size', 'Size'), version.size || ''],
          [t('dante.recomp.author', 'Author'), version.author || ''],
          [t('dante.recomp.license', 'License'), version.license || ''],
          [t('dante.recomp.systems', 'Systems'), (version.systems || []).join(', ')],
          [t('dante.recomp.downloads', 'Downloads'), version.downloads ? Number(version.downloads).toLocaleString() : ''],
        ].filter(function (row) { return row[1]; });
        facts.innerHTML = rows.map(function (row) {
          return '<div class="fact"><small>' + esc(row[0]) + '</small><b>' + esc(row[1]) + '</b></div>';
        }).join('');
      }
      var meta = document.getElementById('rc-ver-meta');
      if (meta) {
        meta.textContent = [version.name, version.size, version.repo].filter(Boolean).join(' \u00b7 ');
      }
      renderActions(version);
    }

    var select = document.getElementById('rc-ver');
    if (select) select.addEventListener('change', function () { paintVersion(currentIndex()); });
    var changeRoot = document.getElementById('rc-change-root');
    if (changeRoot) {
      changeRoot.addEventListener('click', function () {
        api('pick', { kind: 'folder' }).then(function (picked) {
          var dir = picked && picked.paths && picked.paths[0];
          if (!dir) return null;
          return api('dante-recomp-root', { dir: dir });
        }).then(function (result) {
          if (!result) return;
          recompState.root = result.root || '';
          if (rootLabel) rootLabel.textContent = recompState.root;
          toast(t('dante.recomp.rootUpdated', 'Builds folder updated.'));
        }).catch(function (e) { downloadError(e.message); });
      });
    }
    paintVersion(0);
    // The Recomp panel caches installed records; re-read them so a game imported
    // in this session shows "Open in library"/"Update in Steam" instead of
    // "Add to library" while the sheet is open.
    refreshRecompState().then(function () {
      if (!document.getElementById('rc-sheet')) return;
      paintVersion(currentIndex());
      return refreshRecompUpdates();
    }).then(function () {
      if (!document.getElementById('rc-sheet')) return;
      paintVersion(currentIndex());
    });
  }


  // --- Link as Recomp (game-options menu) -------------------------------------
  // A game downloaded by hand (exe already in the collection) can be linked
  // to a catalog build from the gear menu, next to "Link Steam game": the
  // server stamps the store marker and creates the installed record, so
  // release cards, update and the Recomp installed state light up as if
  // Dante had downloaded it. Linked games get "Unlink Recomp game" instead,
  // which removes the link without touching files.
  // Modal de fuente de logros (#achievement-config): si el juego tiene AppID
  // y en disco ya existe una carpeta de repacker/emulador para ese AppID
  // (CODEX, GSE/Goldberg, RUNE... vía el índice), se auto-rellena el path
  // local en vez de obligar a buscar la carpeta a mano.
  // --- import type ----------------------------------------------------------
  // Chips de tipo al abrir el modal de identificación (Steam/Repack, Recomp,
  // Local) con sugerencia por evidencia. Al crear el juego, una reconciliación
  // ligera deja el vínculo correcto: Steam con link si hay AppID, Recomp con
  // su link, Local sin link forzado (salvo clic explícito en el strip).
  var importPending = null, importWatchTimer = null;
  function currentImportItem() {
    try { return (typeof IM !== 'undefined' && IM.queue && IM.queue[IM.index]) || null; } catch (_) { return null; }
  }
  // Registro persistente del vínculo Recomp elegido en el import: sobrevive
  // a la destrucción del modal y a las carreras de armado del pending.
  function startImportRecompWatch() {
    if (window.__danteRecompWatch) return;
    window.__danteRecompWatch = setInterval(function () {
      var rec = null;
      try { rec = JSON.parse(localStorage.getItem('dante-import-recomp') || 'null'); } catch (_) {}
      if (!rec || !rec.appId) return;
      if (Date.now() - rec.at > 180000) { try { localStorage.removeItem('dante-import-recomp'); } catch (_) {} return; }
      api('state').then(function (st) {
        var games = (st && st.games) || [];
        var g = null;
        for (var i = 0; i < games.length; i++) {
          if (games[i].path && rec.path && games[i].path.toLowerCase() === rec.path.toLowerCase() && !games[i].hidden) { g = games[i]; break; }
        }
        if (!g) return;
        var linked = !!(g.store && g.store.name === 'recomp');
        if (!linked && (rec.tries || 0) < 4 && Date.now() - (rec.triedAt || 0) > 6000) {
          rec.tries = (rec.tries || 0) + 1;
          rec.triedAt = Date.now();
          try { localStorage.setItem('dante-import-recomp', JSON.stringify(rec)); } catch (_) {}
          var p = Promise.resolve();
          if (g.steamLink) p = p.then(function () { return api('steam-unlink', { id: g.id }).catch(function () {}); });
          p.then(function () { return api('recomp-link', { id: g.id, appId: rec.appId }); })
            .then(function () { linked = true; rec.linkDone = true; try { localStorage.setItem('dante-import-recomp', JSON.stringify(rec)); } catch (_) {} try { return reload(); } catch (_) {} })
            .catch(function (err) {
              if (rec.tries >= 4) { try { toast(tx(String((err && err.message) || err)), true); } catch (_) {} try { localStorage.removeItem('dante-import-recomp'); } catch (_) {} }
            });
          return;
        }
        var hasArt = !!(g.art && (g.art.cover || g.art.wide));
        var hasInfo = !!(g.metadata && g.metadata.summary) || !!(g.art && g.art.hero);
        if ((linked || rec.linkDone) && hasArt && hasInfo && !rec.reopened) {
          rec.reopened = true;
          try { localStorage.setItem('dante-import-recomp', JSON.stringify(rec)); } catch (_) {}
          Promise.resolve().then(function () { return api('achievements?id=' + encodeURIComponent(g.id)).catch(function () {}); }).then(function () { try { return reload(); } catch (_) {} }).then(function () {
            setTimeout(function () {
              try {
                var sheet = document.querySelector('.sheet.dlg');
                if (sheet && typeof openDetail === 'function' && g.title && sheet.textContent.indexOf(g.title) >= 0) { window.__danteSuppressNextDetail = false; closeModal(true); openDetail(g.id); }
              } catch (_) {}
              try { localStorage.removeItem('dante-import-recomp'); } catch (_) {}
            }, 300);
          }).catch(function () {});
        }
      }).catch(function () {});
    }, 2500);
  }

  // finishImport abre el detalle una sola vez con la foto previa al import
  // (arte/link se aplican en segundo plano): esa primera apertura automática
  // se suprime y el watcher la reabre cuando el juego ya está completo.
  function wrapOpenDetailForImport() {
    if (window.__danteOpenDetailWrapped) return;
    window.__danteOpenDetailWrapped = true;
    var orig = window.openDetail;
    if (typeof orig !== 'function') return;
    window.openDetail = function (id) {
      if (window.__danteSuppressNextDetail) {
        window.__danteSuppressNextDetail = false;
        try {
          var g = null;
          try { g = G(id); } catch (_) {}
          var title = (g && g.title) || '';
          document.body.classList.add('dante-add-loading-on');
          modal('<div class="sheet dlg dante-adding" role="dialog" aria-modal="true"><button class="icon-btn close" data-act="close" aria-label="Close">✕</button><div class="dante-adding-in"><div class="dante-spin"></div><h3>' + esc(title) + '</h3><p>' + esc(t('dante.adding', 'Adding your game…')) + '</p></div></div>', 'dante-adding');
          setTimeout(function () {
            try { if (document.querySelector('.sheet.dlg.dante-adding')) closeModal(true); } catch (_) {}
          }, 25000);
        } catch (_) {}
        return;
      }
      return orig.apply(this, arguments);
    };
  }

  // Al elegir fuente en "Add games" (.sheet.add3s), cubrir ese modal con la
  // misma carga premium hasta que abra la identificación/instalados.
  var addLoadingTimer = null;
  function showAddLoading() {
    if (document.getElementById('dante-add-loading')) return;
    var ov = el('div', 'dante-add-loading');
    ov.id = 'dante-add-loading';
    ov.innerHTML = '<div class="dante-add-loading-card"><div class="dante-spin"></div><h3>' + esc(t('dante.addingGames', 'Finding your games…')) + '</h3><p>' + esc(t('dante.addingGamesHint', 'Scanning files and matching artwork/metadata.')) + '</p></div>';
    document.body.appendChild(ov);
    document.body.classList.add('dante-add-loading-on');
    clearTimeout(addLoadingTimer);
    addLoadingTimer = setTimeout(hideAddLoading, 30000);
  }
  function hideAddLoading() {
    var ov = document.getElementById('dante-add-loading');
    if (ov) ov.remove();
    clearTimeout(addLoadingTimer);
    if (!document.querySelector('.dante-adding')) document.body.classList.remove('dante-add-loading-on');
  }
  function injectAddLoadingCheck() {
    if (document.getElementById('dante-add-loading')) {
      if (document.querySelector('.sheet.import-identify') || document.querySelector('.sheet.dlg.inst') || !document.querySelector('.sheet.add3s')) hideAddLoading();
      return;
    }
    if (!document.querySelector('.dante-adding')) document.body.classList.remove('dante-add-loading-on');
  }
  function startAddLoadingWatch() {
    if (window.__danteAddLoadingWatch) return;
    window.__danteAddLoadingWatch = true;
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-act="import-discover"], [data-act="import-folder"], [data-act="import-files"], [data-act="installed"]');
      if (b && document.querySelector('.sheet.add3s')) showAddLoading();
    }, true);
    document.addEventListener('drop', function () { showAddLoading(); }, true);
  }

  function armImportPending(type, recompAppId, byPath) {
    api('state').then(function (st) {
      var before = new Set(((st && st.games) || []).map(function (g) { return g.id; }));
      importPending = {
        type: type, recompAppId: recompAppId || (importPending && importPending.recompAppId) || '',
        beforeIds: (importPending && importPending.beforeIds && importPending.beforeIds.size ? importPending.beforeIds : before), byPath: byPath || '', at: Date.now(),
        steamClicked: !!(importPending && importPending.steamClicked),
      };
      if (!importWatchTimer) importWatchTimer = setInterval(watchImportPending, 2500);
    }).catch(function () {});
  }
  function watchImportPending() {
    if (!importPending) return;
    if (Date.now() - importPending.at > 150000) { importPending = null; return; }
    api('state').then(function (st) {
      if (!importPending) return;
      var games = (st && st.games) || [];
      var done = importPending;
      var applyLinkTo = function (curGame) {
        var p = Promise.resolve();
        if (done.type === 'recomp' && done.recompAppId) {
          p = p.then(function () { if (curGame.steamLink) return api('steam-unlink', { id: curGame.id }).catch(function () {}); })
            .then(function () { return api('recomp-link', { id: curGame.id, appId: done.recompAppId }); });
        } else if (done.type === 'steam') {
          var appId = (curGame.steamLink && curGame.steamLink.appId) || curGame.metadataSteamAppId || 0;
          if (!curGame.steamLink && appId) p = p.then(function () { return api('steam-link', { id: curGame.id, appId: Number(appId) }); });
          else if (!curGame.steamLink) p = p.then(function () {
            // Repack sin evidencia local de AppID: resolver por búsqueda/guess.
            return api('guess-game', { path: curGame.path, name: curGame.title }).then(function (r) {
              var c = r && r.candidates && r.candidates[0];
              if (c && Number(c.score) >= .7) return api('steam-link', { id: curGame.id, appId: Number(c.appId) });
            });
          });
        } else if (done.type === 'local') {
          if (curGame.steamLink && !done.steamClicked) p = p.then(function () { return api('steam-unlink', { id: curGame.id }); });
        }
        return p;
      };
      if (!done.gameId) {
        var fresh = games.filter(function (g) { return !done.beforeIds.has(g.id) && !g.hidden; });
        if (!fresh.length && done.byPath) {
          fresh = games.filter(function (g) { return g.path && g.path.toLowerCase() === done.byPath.toLowerCase(); });
        }
        if (!fresh.length) return;
        fresh.sort(function (a, b) { return String(b.addedAt || '').localeCompare(String(a.addedAt || '')); });
        var g = fresh[0];
        done.gameId = g.id;
        done.foundAt = Date.now();
        done.linkAttempts = (done.linkAttempts || 0) + 1;
        done.linkTriedAt = Date.now();
        applyLinkTo(g).then(function () { try { return reload(); } catch (_) {} }).catch(function (err) {
          done.linkError = String((err && err.message) || err);
        });
        return;
      }
      // Fase 2: el arte/metadata se aplican en segundo plano tras el import;
      // se espera a que el juego tenga arte (o timeout) antes de reabrir.
      var cur = null;
      for (var i = 0; i < games.length; i++) if (games[i].id === done.gameId) { cur = games[i]; break; }
      if (!cur) return;
      // Reintento del link si quedó pendiente (errores visibles al agotar).
      if (done.type === 'recomp' && done.recompAppId && !(cur.store && cur.store.name === 'recomp') && (done.linkAttempts || 0) < 4 && Date.now() - (done.linkTriedAt || 0) > 8000) {
        done.linkAttempts = (done.linkAttempts || 0) + 1;
        done.linkTriedAt = Date.now();
        applyLinkTo(cur).catch(function (err) {
          done.linkError = String((err && err.message) || err);
          if (done.linkAttempts >= 4) { try { toast(tx(done.linkError), true); } catch (_) {} }
        });
      }
      var hasArt = !!(cur.art && (cur.art.cover || cur.art.wide));
      var hasInfo = !!(cur.metadata && cur.metadata.summary) || !!(cur.art && cur.art.hero);
      var waited = Date.now() - (done.foundAt || done.at);
      if (!((hasArt && hasInfo) || waited > 20000)) return;
      importPending = null;
      Promise.resolve().then(function () { return api('achievements?id=' + encodeURIComponent(cur.id)).catch(function () {}); }).then(function () { try { return reload(); } catch (_) {} }).then(function () {
        setTimeout(function () {
          try {
            var sheet = document.querySelector('.sheet.dlg');
            if (sheet && typeof openDetail === 'function' && cur.title && sheet.textContent.indexOf(cur.title) >= 0) {
              window.__danteSuppressNextDetail = false;
              closeModal(true);
              openDetail(cur.id);
            }
          } catch (_) {}
        }, 300);
      }).catch(function () {});
    }).catch(function () {});
  }

  function cleanImportQueryIn(sheet) {
    var qi = sheet.querySelector('#identify-query');
    if (!qi) return;
    if (sheet.dataset.danteQVal === qi.value) return;
    sheet.dataset.danteQVal = qi.value;
    var cleaned = String(qi.value || '')
      .replace(/[\s_+\-]*x\s*86\s*64[\s_+\-]*$/i, '')
      .replace(/[\s_+\-]*\b(x64|win64|amd64|windows|microsoft\s*windows|portable|repack|build|setup)\b[\s_+\-]*.*$/i, '')
      .replace(/\s{2,}/g, ' ').trim();
    if (cleaned.length >= 2 && cleaned !== qi.value) {
      qi.value = cleaned;
      sheet.dataset.danteQVal = cleaned;
      var form = sheet.querySelector('#identify-search');
      if (form) form.dispatchEvent(new Event('submit', {cancelable: true, bubbles: true}));
    }
  }

  function autoSelectIdentCard(sheet) {
    if (!sheet || sheet.dataset.danteAutoSel) return;
    var qi = sheet.querySelector('#identify-query');
    var want = (qi && qi.value || '').trim();
    if (want.length < 2) return;
    var norm = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
    var wantN = norm(want);
    sheet.dataset.danteAutoSel = want;
    var tries = 0;
    function attempt() {
      var matches = [];
      try { matches = IM.matches || []; } catch (_) {}
      var idx = -1;
      for (var i = 0; i < matches.length; i++) {
        var n = norm(matches[i] && matches[i].name);
        if (n && (n === wantN || n.includes(wantN) || wantN.includes(n))) { idx = i; break; }
      }
      if (idx >= 0) {
        var it = matches[idx], cur = null;
        try { cur = IM.queue[IM.index]; } catch (_) {}
        if (cur) { cur.choice = it.key; cur.title = it.name; }
        var q2 = sheet.querySelector('#identify-query');
        if (q2) q2.value = it.name;
        sheet.querySelectorAll('[data-identity]').forEach(function (b) { b.classList.toggle('selected', Number(b.dataset.identity) === idx); });
        return;
      }
      if (++tries < 24) setTimeout(attempt, 350);
    }
    attempt();
  }

  // Seleccionar una card en "Select the game" no debe crear el juego al
  // instante: app.js avanza solo ($('#identify-next').click()) tras el click
  // de la card. Si el click fue del usuario real, frenamos ese avance
  // programatico (isTrusted=false) hasta que pulse "Add to collection";
  // asi puede cambiar de card o cancelar. Los clicks artificiales propios
  // (flujo Recomp, strip de Steam >=.95) no se ven afectados.
  var identifyBlockOnce = false;
  function guardIdentifyAutoAdvance() {
    if (window.__danteIdGuard) return;
    window.__danteIdGuard = true;
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (ev.isTrusted && t.closest('.dp-import-chip, [data-steam-app]')) identifyBlockOnce = false;
      if (t.closest('.sheet.import-identify [data-identity]')) {
        if (ev.isTrusted) identifyBlockOnce = true;
        return;
      }
      if (t.closest('#identify-next')) {
        if (identifyBlockOnce && !ev.isTrusted) {
          identifyBlockOnce = false;
          ev.stopPropagation();
          ev.preventDefault();
          var nx = document.getElementById('identify-next');
          if (nx) nx.focus();
        } else if (ev.isTrusted) {
          identifyBlockOnce = false;
        }
      }
    }, true);
  }

  function injectImportType() {
    guardIdentifyAutoAdvance();
    var sheet = document.querySelector('.sheet.import-identify');
    if (!sheet) return;
    if (sheet.querySelector('[data-dante-import-type]')) { cleanImportQueryIn(sheet); autoSelectIdentCard(sheet); return; }
    var item = currentImportItem();
    var guess = item && item.guess;
    var suggested = 'local';
    if (guess && guess.port) suggested = 'recomp';
    else if (guess && guess.candidates && guess.candidates.length && Number(guess.candidates[0].score) >= .7) suggested = 'steam';
    var chosen = suggested;

    var bar = el('div', 'dp-import-types');
    bar.setAttribute('data-dante-import-type', '1');
    var types = [
      ['steam', t('dante.importType.steam', 'Steam / Repack')],
      ['recomp', t('dante.importType.recomp', 'Recomp')],
      ['local', t('dante.importType.local', 'Local')],
    ];
    var chipEls = {};
    types.forEach(function (tp) {
      var b = btn(tp[1], tp[0] === chosen ? 'btn-primary' : 'btn-ghost');
      b.classList.add('dp-import-chip');
      if (tp[0] === chosen) b.classList.add('on');
      b.dataset.type = tp[0];
      b.addEventListener('click', function () { selectType(tp[0]); });
      chipEls[tp[0]] = b;
      bar.appendChild(b);
    });
    var anchor = sheet.querySelector('#identify-search') || sheet.querySelector('.id-file');
    if (anchor && anchor.parentNode === sheet) sheet.insertBefore(bar, anchor);
    else sheet.appendChild(bar);
    var hintEl = el('p', 'note dante-import-hint');
    bar.parentNode.insertBefore(hintEl, bar.nextSibling);
    var HINTS = {
      steam: t('dante.importType.hintSteam', 'Links to Steam: store page, artwork and Steam achievements; local/repack progress is auto-detected.'),
      recomp: t('dante.importType.hintRecomp', 'Pick the build: real title, platform and artwork are applied automatically.'),
      local: t('dante.importType.hintLocal', 'Optional metadata/artwork only — no Steam link.'),
    };
    hintEl.textContent = HINTS[suggested] || '';

    var panel = el('div', 'dp-import-recomp');
    panel.hidden = true;
    var inp = el('input', 'inp');
    inp.placeholder = t('dante.importType.recompSearch', 'Search the Recomp catalog…');
    inp.setAttribute('maxlength', '200');
    panel.appendChild(inp);
    var res = el('div', 'sa-results');
    panel.appendChild(res);
    var hint = el('p', 'note', t('dante.importType.recompHint', 'Pick a build, then press Add — the Recomp link is applied when the game is created.'));
    panel.appendChild(hint);
    var resultsBox = sheet.querySelector('#identify-results');
    if (resultsBox && resultsBox.parentNode === sheet) sheet.insertBefore(panel, resultsBox);
    else sheet.appendChild(panel);

    var recompTimer = null;
    function searchRecomp() {
      var q = (inp.value || '').trim();
      if (q.length < 2) { res.innerHTML = ''; return; }
      api('recomp-catalog?q=' + encodeURIComponent(q) + '&limit=8').then(function (data) {
        res.innerHTML = '';
        var apps = (data && data.apps) || [];
        apps.slice(0, 8).forEach(function (grp) {
          (grp.versions || []).slice(0, 3).forEach(function (v) {
            var row = el('button', 'sa-item');
            row.type = 'button';
            var cover = v.cover || grp.cover || '';
            row.innerHTML = (cover ? '<img src="' + esc(cover) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '')
              + '<span><b></b><small></small></span>';
            row.querySelector('b').textContent = v.name || v.id;
            row.querySelector('small').textContent = (v.game || grp.game || '') + (v.repo ? ' · ' + v.repo : '');
            row.addEventListener('click', function () {
              res.querySelectorAll('.sa-item').forEach(function (r) { r.classList.remove('on'); });
              row.classList.add('on');
              res.querySelectorAll('.dp-rc-checkmark').forEach(function (c) { c.remove(); });
              row.appendChild(el('span', 'dp-rc-checkmark', '✓'));
              if (importPending) importPending.recompAppId = v.id;
              else armImportPending('recomp', v.id, item && item.path);
              try { localStorage.setItem('dante-import-recomp', JSON.stringify({ appId: v.id, path: item && item.path || '', at: Date.now(), tries: 0 })); } catch (_) {}
              startImportRecompWatch();
              hint.textContent = t('dante.importType.recompPicked', 'Selected: ') + (v.name || v.id) + ' — ' + t('dante.importType.recompHint2', 'press Add to finish.');
              applyRecompMetadata(v, grp);
            });
            res.appendChild(row);
          });
        });
        if (!res.children.length) res.innerHTML = '<p class="note">' + esc(t('dante.importType.recompNone', 'No Recomp builds match that search.')) + '</p>';
      }).catch(function () {});
    }
    inp.addEventListener('input', function () {
      clearTimeout(recompTimer);
      recompTimer = setTimeout(searchRecomp, 300);
    });

    // Al elegir la versión Recomp: título real del juego, plataforma del
    // origen y metadata auto-seleccionada (match exacto en el grid oculto).
    function applyRecompMetadata(v, grp) {
      var gameTitle = v.game || (grp && grp.game) || '';
      var origin = v.origin || (grp && grp.origin) || '';
      var qi = sheet.querySelector('#identify-query');
      if (gameTitle && qi) qi.value = gameTitle;
      var plat = sheet.querySelector('#identify-platform-key');
      var platSet = false;
      if (plat && origin) {
        for (var i = 0; i < plat.options.length; i++) {
          if (plat.options[i].value === origin) { plat.value = origin; platSet = true; break; }
        }
      }
      var norm = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
      var want = norm(gameTitle);
      var prevProfile = item && item.profile;
      function restoreProfile() {
        if (!prevProfile || prevProfile === 'shadps4' || prevProfile === 'rpcs3' || prevProfile === 'vita3k') return;
        var profSel = sheet.querySelector('#identify-profile');
        if (profSel) {
          for (var pi = 0; pi < profSel.options.length; pi++) {
            if (profSel.options[pi].value === prevProfile) { profSel.value = prevProfile; break; }
          }
        }
        if (item) item.profile = prevProfile;
      }
      var tries = 0;
      // Marcar la metadata SIN clickear la card: un click dispara el avance
      // automatico de app.js y crea el juego al instante. La creacion queda
      // para el boton "Add to collection" (asi se puede cambiar de version).
      function markMatch(list, idx) {
        restoreProfile();
        var it = list[idx], curItem = null;
        try { curItem = IM.queue[IM.index]; } catch (_) {}
        if (curItem && it) { curItem.choice = it.key; curItem.title = it.name; }
        if (qi && it) qi.value = it.name;
        sheet.querySelectorAll('[data-identity]').forEach(function (b) { b.classList.toggle('selected', Number(b.dataset.identity) === idx); });
      }
      function attempt() {
        var matches = [];
        try { matches = IM.matches || []; } catch (_) {}
        var idx = -1;
        for (var i = 0; i < matches.length; i++) {
          var n = norm(matches[i] && matches[i].name);
          if (want && n && (n === want || n.includes(want) || want.includes(n))) { idx = i; break; }
        }
        if (idx >= 0) { markMatch(matches, idx); return; }
        // Respaldo: buscar la tarjeta por su texto visible.
        var cards = sheet.querySelectorAll('#identify-results [data-identity]');
        for (var j = 0; j < cards.length; j++) {
          var cn = norm(cards[j].textContent);
          if (want && (cn.includes(want) || want.includes(cn.replace(/[^a-z0-9 ]/g, '')))) {
            var fIdx = Number(cards[j].dataset.identity);
            markMatch(matches, isNaN(fIdx) ? j : fIdx);
            return;
          }
        }
        if (++tries < 40) setTimeout(attempt, 350);
      }
      if (platSet) {
        plat.dispatchEvent(new Event('change', {bubbles: true}));
        // El cambio de plataforma puede voltear el perfil al emulador de esa
        // consola (ej. PS4 -> shadPS4): un Recomp corre como PC, se restaura.
        restoreProfile();
      }
      else {
        var form = sheet.querySelector('#identify-search');
        if (form) form.dispatchEvent(new Event('submit', {cancelable: true, bubbles: true}));
      }
      attempt();
    }

    function setGridVisible(vis) {
      ['#identify-steam', '#identify-results', '#identify-platform-choice'].forEach(function (sel) {
        var n = sheet.querySelector(sel);
        if (n) n.style.display = vis ? '' : 'none';
      });
    }
    function selectType(tp) {
      chosen = tp;
      hintEl.textContent = HINTS[tp] || '';
      Object.keys(chipEls).forEach(function (k) {
        chipEls[k].className = 'btn btn-sm ' + (k === tp ? 'btn-primary on' : 'btn-ghost');
      });
      if (tp === 'recomp') {
        setGridVisible(false);
        var isf = sheet.querySelector('#identify-search');
        if (isf) isf.style.display = 'none';
        panel.hidden = false;
        armImportPending('recomp', '', item && item.path);
        if (!inp.value && item && item.title) inp.value = item.title;
        searchRecomp();
        try { inp.focus(); } catch (_) {}
      } else {
        panel.hidden = true;
        var isf2 = sheet.querySelector('#identify-search');
        if (isf2) isf2.style.display = '';
        setGridVisible(true);
        armImportPending(tp, '', item && item.path);
        if (tp === 'steam') {
          var top = guess && guess.candidates && guess.candidates[0];
          if (top && Number(top.score) >= .95) {
            var sb = sheet.querySelector('[data-steam-app]');
            if (sb) sb.click();
          }
        }
      }
    }

    sheet.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-steam-app]')) {
        if (importPending) importPending.steamClicked = true;
      }
      if (e.target.closest && e.target.closest('#identify-next')) {
        window.__danteSuppressNextDetail = true;
        armImportPending(chosen, importPending && importPending.recompAppId, item && item.path);
      }
    }, true);

    if (suggested === 'recomp') selectType('recomp');
    else if (suggested === 'steam') armImportPending('steam', '', item && item.path);
    cleanImportQueryIn(sheet);
    if (suggested !== 'recomp') autoSelectIdentCard(sheet);
  }
  // Settings -> Achievements -> Advanced: lista de rutas repacker
  // auto-detectadas (estilo referencia), con las que faltan marcadas.
  function injectRepackFolders() {
    var anchorInput = document.querySelector('input[name="achievementRoot"]');
    if (!anchorInput) return;
    var row = anchorInput.closest('label') || anchorInput.parentElement;
    if (!row || !row.parentNode || row.parentNode.querySelector('.dante-repack-folders')) return;
    var sec = el('div', 'dante-repack-folders');
    var head = el('div', 'dante-repack-head');
    head.appendChild(el('h4', null, t('dante.repackFolders', 'Repack folders (auto-detect achievements)')));
    var rescan = btn(t('dante.refresh', 'Rescan'));
    head.appendChild(rescan);
    sec.appendChild(head);
    var list = el('div', 'dante-repack-list');
    list.innerHTML = '<p class="note">' + esc(t('dante.repackFoldersHint', 'Loading…')) + '</p>';
    sec.appendChild(list);
    sec.appendChild(el('p', 'note', t('dante.repackFoldersNote', 'Progress is read from these roots by AppID (Goldberg/GSE, CODEX, RUNE, OnlineFix…) even without a Steam link; the folder found is saved on the game.')));
    row.parentNode.insertBefore(sec, row.nextSibling);
    function load() {
      api('dante-repacker-roots').then(function (r) {
        list.innerHTML = '';
        ((r && r.roots) || []).forEach(function (x) {
          var d = el('div', 'dante-repack-row' + (x.exists ? '' : ' missing'));
          d.appendChild(el('code', null, x.root));
          var m = el('span', 'dante-repack-meta');
          if (!x.exists) m.innerHTML = '<em>(Missing)</em>';
          else m.textContent = x.apps ? (x.withFiles + ' with progress / ' + x.apps + ' games') : 'Empty';
          d.appendChild(m);
          list.appendChild(d);
        });
        if (!list.children.length) list.innerHTML = '<p class="note">' + esc(t('dante.repackFoldersNone', 'No repack roots detected on this system.')) + '</p>';
      }).catch(function () {});
    }
    rescan.addEventListener('click', load);
    load();
  }

  function injectAchPathSuggestion() {
    var form = document.querySelector('#achievement-config');
    if (!form || form.dataset.danteAchWatch) return;
    form.dataset.danteAchWatch = '1';
    var pathIn = form.elements.path, appIn = form.elements.steamAppId;
    if (!pathIn || !appIn) return;
    // Fuentes repack explícitas en el dropdown (además del auto): para que el
    // usuario pueda marcarlas a mano si la autodetección falla.
    var prov = form.elements.provider;
    if (prov && !prov.querySelector('option[value="repacker"]')) {
      var noneOpt = prov.querySelector('option[value="none"]');
      [['goldberg', 'Goldberg / GSE'], ['codex', 'CODEX'], ['onlinefix', 'OnlineFix'], ['tenoki', 'Tenoki'], ['repacker', 'Repacker (other)']].forEach(function (o) {
        var op = document.createElement('option');
        op.value = o[0];
        op.textContent = o[1];
        if (noneOpt) prov.insertBefore(op, noneOpt);
        else prov.appendChild(op);
      });
      var titleEl = form.parentElement && form.parentElement.querySelector('p');
      var gameTitle = titleEl ? titleEl.textContent.trim() : '';
      if (gameTitle) {
        api('state').then(function (st) {
          var gg = ((st && st.games) || []).find(function (x) { return x.title === gameTitle; });
          var pv = gg && gg.achievementSettings && gg.achievementSettings.provider;
          if (pv && prov.querySelector('option[value="' + pv + '"]')) prov.value = pv;
          syncAchFields();
        }).catch(function () {});
      }
      // Campos condicionales: AppID solo para fuentes con definiciones de
      // Steam; trophy set solo para consolas PS. El resto no los usa.
      var appField = appIn.closest('label');
      var trophyIn = form.elements.trophySet;
      var trophyField = trophyIn && trophyIn.closest('label');
      function syncAchFields() {
        var v = prov.value || 'auto';
        if (appField) appField.style.display = ['', 'auto', 'local', 'steam', 'repacker', 'goldberg', 'codex', 'onlinefix', 'tenoki'].indexOf(v) >= 0 ? '' : 'none';
        if (trophyField) trophyField.style.display = ['rpcs3', 'shadps4', 'vita3k'].indexOf(v) >= 0 ? '' : 'none';
      }
      prov.addEventListener('change', syncAchFields);
      syncAchFields();
    }
    var autoFilled = '';
    function suggest() {
      var appid = (appIn.value || '').trim();
      if (!appid || !/^\d+$/.test(appid)) return;
      if (pathIn.value && pathIn.value !== autoFilled) return;
      api('dante-repacker-path?appid=' + encodeURIComponent(appid)).then(function (r) {
        if (r && r.path && (appIn.value || '').trim() === appid && (!pathIn.value || pathIn.value === autoFilled)) {
          autoFilled = r.path;
          pathIn.value = r.path;
          pathIn.title = 'Auto: ' + (r.file || r.path);
          pathIn.dataset.danteAuto = '1';
        }
      }).catch(function () {});
    }
    appIn.addEventListener('change', function () { autoFilled = ''; suggest(); });
    suggest();
  }

  function injectRecompLinkButton() {
    // Both menus with the game options: the detail gear menu and the
    // right-click card menu (#card-menu), same item in both.
    ['#game-options-menu', '#card-menu'].forEach(function (sel) {
      var menu = document.querySelector(sel);
      if (!menu || menu.querySelector('[data-dante-recomp-link]')) return;
      var idNode = menu.querySelector('[data-id]');
      var gameId = idNode && idNode.getAttribute('data-id');
      if (!gameId) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-ghost btn-sm';
      b.setAttribute('data-dante-recomp-link', gameId);
      b.textContent = t('dante.recompLink.title', 'Link as Recomp');
      b.addEventListener('click', function () {
        menu.hidden = true;
        try { closeCardMenu(); } catch (_) { var cm = document.getElementById('card-menu'); if (cm) cm.remove(); }
        onRecompLinkMenu(gameId);
      });
      var anchor = menu.querySelector('[data-act="steam-link"]');
      if (anchor && anchor.nextSibling) menu.insertBefore(b, anchor.nextSibling);
      else menu.appendChild(b);
      var ggMain = null;
      try { ggMain = G(gameId); } catch (_) {}
      var steamLinked = !!(ggMain && ggMain.steamLink && ggMain.steamLink.appId);
      // Con el link de Steam activo no se muestra "Link Steam game" (queda su
      // Unlink abajo) y "Link as Recomp" se oculta salvo que ya esté vinculado
      // como Recomp (ahí queda solo "Unlink Recomp game", abajo).
      var recompLinked = !!(ggMain && ggMain.store && ggMain.store.name === 'recomp');
      if (steamLinked || recompLinked) {
        if (anchor) anchor.style.display = 'none';
      }
      if (steamLinked && !recompLinked) b.style.display = 'none';
      // Link de Steam activo en un juego local (repack puesto como juego de
      // Steam): desvincular con un clic, igual que Unlink Recomp. La ruta ya
      // existe (/api/steam-unlink): borra el vínculo y la metadata de Steam;
      // el progreso local (Tenoki/repacker) sigue leyéndose de disco.
      if (!menu.querySelector('[data-dante-steam-unlink]')) {
        if (steamLinked) {
          var u = document.createElement('button');
          u.type = 'button';
          u.className = 'btn btn-ghost btn-sm';
          u.setAttribute('data-dante-steam-unlink', gameId);
          u.textContent = t('dante.steamUnlink', 'Unlink Steam game');
          u.addEventListener('click', function () {
            menu.hidden = true;
            try { closeCardMenu(); } catch (_) { var cm = document.getElementById('card-menu'); if (cm) cm.remove(); }
            api('steam-unlink', { id: gameId }).then(function () {
              toast(t('dante.steamUnlinked', 'Steam link removed. The game stays as a local/repack copy.'));
              try { closeModal(true); } catch (_) {}
            }).catch(function (err) { toast(tx(err.message), true); });
          });
          if (b.nextSibling) menu.insertBefore(u, b.nextSibling);
          else menu.appendChild(u);
        }
      }
      api('store-state?id=' + encodeURIComponent(gameId)).then(function (st) {
        if (st && st.store === 'recomp') { b.textContent = t('dante.recompLink.unlink', 'Unlink Recomp game'); b.style.display = ''; if (anchor) anchor.style.display = 'none'; }
      }).catch(function () {});
    });
  }

  function onRecompLinkMenu(gameId) {
    api('store-state?id=' + encodeURIComponent(gameId)).then(function (st) {
      if (st && st.store === 'recomp') {
        api('recomp-unlink', { id: gameId }).then(function () {
          toast(t('dante.recompLink.unlinked', 'Recomp link removed. Files kept.'));
          try { closeModal(true); } catch (_) {}
        }).catch(function (err) { toast(tx(err.message), true); });
        return;
      }
      try { closeModal(true); } catch (_) {}
      openRecompLinkPicker(gameId, st || {});
    }).catch(function (err) { toast(tx(err.message), true); });
  }

  function openRecompLinkPicker(gameId, st) {
    var title = st.title || '';
    var lead = t('dante.recompLink.lead', 'Choose the Recomp build this game came from. Release cards, updates and uninstall will work as if it had been downloaded from Recomp.');
    var html = '<div class="sheet dlg recomp-link" role="dialog" aria-modal="true" aria-labelledby="rl-t">'
      + '<button class="icon-btn close" data-act="close" aria-label="' + esc(t('dante.recompLink.close', 'Close')) + '">\u2715</button>'
      + '<h2 id="rl-t">' + esc(t('dante.recompLink.title', 'Link as Recomp')) + '</h2>'
      + '<p class="sa-lead">' + esc(title ? title + ' \u2014 ' : '') + esc(lead) + '</p>'
      + '<form id="rl-form" class="idsearch"><input class="inp" name="q" value="' + esc(title) + '" maxlength="160" placeholder="' + esc(t('dante.recompLink.search', 'Search the Recomp catalog\u2026')) + '" autocomplete="off"><button class="btn btn-primary btn-sm" type="submit">' + esc(t('dante.recompLink.searchBtn', 'Search')) + '</button></form>'
      + '<div id="rl-results" class="sa-results"></div>'
      + '<div style="margin-top:14px;display:grid;gap:10px;">'
      + '<label style="display:grid;gap:6px;font-size:12px;">' + esc(t('dante.recompLink.folderLabel', 'Game folder')) + '<input class="inp" id="rl-folder" style="width:100%;" placeholder="' + esc(t('dante.recompLink.folder', 'Default: the exe folder')) + '" autocomplete="off"></label>'
      + '<div><button type="button" class="btn btn-ghost btn-sm" id="rl-browse">' + esc(t('dante.recompLink.browse', 'Browse folder')) + '</button></div>'
      + '<label style="display:grid;gap:6px;font-size:12px;">' + esc(t('dante.recompLink.versionLabel', 'Installed version (optional)')) + '<input class="inp" id="rl-version" style="width:100%;" placeholder="v0.9.7" autocomplete="off"></label>'
      + '</div>'
      + '<p class="note">' + esc(t('dante.recompLink.hint', 'This folder is what Uninstall deletes. If the exe sits in a subfolder (like bin), choose the parent game folder.')) + '</p>'
      + '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;"><button type="button" class="btn btn-ghost" data-act="close">' + esc(t('dante.recompLink.cancel', 'Cancel')) + '</button><button type="button" class="btn btn-primary" id="rl-link" disabled>' + esc(t('dante.recompLink.link', 'Link as Recomp')) + '</button></div>'
      + '</div>';
    modal(html, 'recomp-link');
    var results = document.getElementById('rl-results');
    var linkBtn = document.getElementById('rl-link');
    var selectedId = '';
    function runSearch(q) {
      if (!results) return;
      results.innerHTML = '<p class="note">' + esc(t('dante.recompLink.searching', 'Searching\u2026')) + '</p>';
      api('recomp-catalog?q=' + encodeURIComponent(q) + '&limit=20').then(function (data) {
        if (!document.getElementById('rl-results')) return;
        results.innerHTML = '';
        var apps = (data && data.apps) || [];
        if (!apps.length) { results.innerHTML = '<p class="note">' + esc(t('dante.recompLink.none', 'No builds found.')) + '</p>'; return; }
        apps.forEach(function (a) {
          // One row per version: a group can hold several builds (e.g. the
          // Switch 2 Ocarina group), and the user searched for a specific one.
          (a.versions && a.versions.length ? a.versions : [a]).forEach(function (v) {
            var repo = v.repo || a.repo || '';
            var sub = [v.name && a.versions && a.versions.length > 1 ? v.name : '', repo, v.size || a.size || ''].filter(Boolean).join(' \u00b7 ');
            var item = document.createElement('button');
            item.type = 'button';
            item.className = 'sa-item';
            var span = document.createElement('span');
            span.appendChild(el('b', null, a.game || a.name));
            if (sub) span.appendChild(el('small', null, sub));
            item.appendChild(span);
            item.addEventListener('click', function () {
              selectedId = v.id || a.id;
              linkBtn.disabled = false;
              Array.prototype.forEach.call(results.querySelectorAll('.sa-item'), function (c) { c.style.outline = ''; });
              item.style.outline = '1px solid rgba(102,192,244,.8)';
            });
            results.appendChild(item);
          });
        });
      }).catch(function (err) { if (results) results.innerHTML = '<p class="note">' + esc(tx(err.message)) + '</p>'; });
    }
    var form = document.getElementById('rl-form');
    if (form) form.onsubmit = function (ev) { ev.preventDefault(); runSearch(ev.target.elements.q.value.trim()); };
    var browse = document.getElementById('rl-browse');
    if (browse) browse.addEventListener('click', function () {
      api('pick', { kind: 'folder' }).then(function (picked) {
        var dir = picked && picked.paths && picked.paths[0];
        var folder = document.getElementById('rl-folder');
        if (dir && folder) folder.value = dir;
      }).catch(function (err) { toast(tx(err.message), true); });
    });
    if (linkBtn) linkBtn.addEventListener('click', function () {
      if (!selectedId) return;
      linkBtn.disabled = true;
      var folder = document.getElementById('rl-folder');
      var version = document.getElementById('rl-version');
      api('recomp-link', { id: gameId, appId: selectedId, dir: folder && folder.value.trim() ? folder.value.trim() : undefined, tag: version && version.value.trim() ? version.value.trim() : undefined }).then(function () {
        try { closeModal(true); } catch (_) {}
        toast(t('dante.recompLink.done', 'Linked as Recomp. Reopen the game page to see its releases.'));
      }).catch(function (err) { linkBtn.disabled = false; toast(tx(err.message), true); });
    });
    runSearch(title);
  }

  // Custom titlebar: window controls over IPC, maximize state and Fluent/Mica
  // integration. Only exists in the Electron shell (window.danteWindow).
  function initTitlebar() {
    var bar = document.getElementById('dante-titlebar');
    if (!bar || !window.danteWindow) return;
    var api = window.danteWindow;
    bar.hidden = false;
    document.documentElement.classList.add('has-titlebar');
    var maxBtn = bar.querySelector('[data-win="maximize"]');
    function refreshLabels() {
      var minBtn = bar.querySelector('[data-win="minimize"]'), closeBtn = bar.querySelector('[data-win="close"]');
      if (minBtn) { minBtn.title = t('ui.29bd1ffce463', 'Minimize'); minBtn.setAttribute('aria-label', minBtn.title); }
      if (closeBtn) { closeBtn.title = t('ui.7b2006fd7af8', 'Close'); closeBtn.setAttribute('aria-label', closeBtn.title); }
      if (!maxBtn) return;
      var label = bar.classList.contains('maximized') ? t('chrome.restore', 'Restore') : t('chrome.maximize', 'Maximize');
      maxBtn.title = label;
      maxBtn.setAttribute('aria-label', label);
    }
    function setState(value) {
      value = value || {};
      bar.classList.toggle('maximized', !!value.maximized);
      document.documentElement.classList.toggle('mica', !!value.mica);
      document.documentElement.classList.toggle('win-fullscreen', !!value.fullscreen);
      refreshLabels();
    }
    api.state().then(setState).catch(function () {});
    api.onState(setState);
    // reload() sets the language after the first paint: refresh the labels too.
    new MutationObserver(refreshLabels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    refreshLabels();
    bar.addEventListener('click', function (event) {
      var button = event.target.closest('[data-win]');
      if (!button) return;
      var action = button.getAttribute('data-win');
      if (action === 'minimize') api.minimize();
      else if (action === 'maximize') api.toggleMaximize();
      else if (action === 'close') api.close();
    });
    bar.addEventListener('dblclick', function (event) {
      if (event.target.closest('[data-win]')) return;
      api.toggleMaximize();
    });
  }

  initTitlebar();
  boot();
})();
