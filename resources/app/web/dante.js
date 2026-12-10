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
  ];

  var current = null;      // active Dante section id
  var panel = null;        // panel element currently in the page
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
      btn.addEventListener('click', function () { openSection(section.id); });
      nav.appendChild(btn);
    });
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
    try { UI._focusQ = false; } catch (_) {}
    var page = pageRoot();
    if (page) page.classList.remove('dante-mode');
    var old = document.querySelector('.dante-panel');
    if (old) old.remove();
    clearActive();
  }

  function openSection(id) {
    var page = pageRoot();
    if (!page) return;
    if (current !== id || !panel) {
      if (panel) panel.remove();
      panel = el('div', 'dante-panel');
      current = id;
      renderSection(id);
    }
    markActive(id);
    page.classList.add('dante-mode');
    if (!page.contains(panel)) page.appendChild(panel);
    syncSearch();
  }

  // Any click on Taiga's own sidebar entries leaves the Dante layer.
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (target && target.closest && target.closest('nav.sb-nav button.sb-it') &&
        !target.closest('button.dante-nav')) {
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
    if (!current) { clearActive(); return; }
    markActive(current);
    var page = pageRoot();
    if (!page || !panel) return;
    if (!page.contains(panel)) {
      page.classList.add('dante-mode');
      page.appendChild(panel);
    }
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
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // --- sections -------------------------------------------------------------

  function renderSection(id) {
    if (id === 'recomp') return renderRecomp();
    if (id === 'themes') return renderThemes();
    if (id === 'plugins') return renderPlugins();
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
    var select = el('select', 'dp-select');
    select.appendChild(new Option(t('dante.recomp.allSystems', 'All systems'), ''));
    select.setAttribute('aria-label', t('dante.recomp.allSystems', 'All systems'));
    select.addEventListener('change', function () {
      recompState.origin = select.value;
      if (recompState.tab !== 'catalog') {
        recompState.tab = 'catalog';
        paintTabs();
        applySearch();
      }
      loadRecomp(true);
    });
    tools.appendChild(select);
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
      select.disabled = recompState.tab !== 'catalog';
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
      if (select.options.length > 1) return;
      list.forEach(function (o) {
        select.appendChild(new Option(o.name + ' (' + o.count + ')', o.id));
      });
      select.value = recompState.origin;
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
