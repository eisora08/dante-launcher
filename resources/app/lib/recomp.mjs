// ---------------------------------------------------------------------------
// Recomp catalog — data only, never code from RecompLauncher (GPL-3.0)
// ---------------------------------------------------------------------------
// The public JSON is fetched with If-None-Match, cached for 6 hours under
// <data>/cache/recomp, and pruned to the fields the UI actually paints.
import path from 'node:path';
import { atomic, json } from './files.mjs';

const URL = 'https://recomplauncher.com/pc-catalog.json';
// The website's own lighter catalog copy: a superset of the public export
// (2848 vs 2509 apps — it also carries the Forgejo-hosted builds and
// Android-only ones, with per-build download counts). Used add-only as
// the supplement source: ids not in pc-catalog.json, Windows builds only.
const SUPPLEMENT_URL = 'https://recomplauncher.com/pc-catalog-web.json';
const SCORES_URL = 'https://recomplauncher.com/api/play.php?a=scores';
const TRENDING_URL = 'https://recomplauncher.com/trending.json';
const TTL = 6 * 60 * 60 * 1000;

const FIELDS = [
  'id', 'name', 'game', 'origin', 'version', 'size', 'released', 'cover', 'hero', 'logo', 'icon',
  'blurb', 'tags', 'systems', 'features', 'author', 'license', 'downloads', 'stars', 'repo',
  'players', 'needs', 'genre', 'archived', 'soon', 'status', 'achievements_folder',
];

function pruneApp(app) {
  const out = {};
  for (const key of FIELDS) if (app[key] !== undefined) out[key] = app[key];
  // Some builds (the Forgejo-hosted ones) carry site-relative media paths
  // ("/media/..."); absolutize so Steam/Dante pages don't resolve them
  // against their own origin and 404.
  for (const key of ['cover', 'hero', 'logo', 'icon']) {
    if (typeof out[key] === 'string' && out[key].startsWith('/')) out[key] = 'https://recomplauncher.com' + out[key];
  }
  out.tags = Array.isArray(app.tags) ? app.tags.slice(0, 12) : [];
  out.systems = Array.isArray(app.systems) ? app.systems : [];
  return out;
}

// Console origin (catalog) -> Taiga platform key, used for search ranking and labels.
// Returns null when the origin has no native Taiga platform (mobile, CD-i, Amiga…).
const ORIGIN_PLATFORM = {
  xbox: 'xbox', x360: 'xbox360', xone: 'xbox', xseries: 'xbox',
  ps1: 'ps1', ps2: 'ps2', ps3: 'ps3', ps4: 'ps4', ps5: 'ps4',
  psp: 'psp', vita: 'vita', gc: 'gc', wii: 'wii', wiiu: 'wiiu',
  switch: 'switch', switch2: 'switch', '3ds': '3ds', ds: 'nds',
  gba: 'gba', gbc: 'gbc', gb: 'gb', n64: 'n64', snes: 'snes', nes: 'nes',
  vb: 'virtualboy', genesis: 'genesis', s32x: 'sega32x', gg: 'gamegear',
  saturn: 'saturn', dc: 'dreamcast', pce: 'pce', arcade: 'arcade', pc: 'pc',
};

export function originPlatform(origin) {
  return ORIGIN_PLATFORM[String(origin || '').toLowerCase()] || null;
}

export function normTitle(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Same game + same console origin = one entry with N versions, like RecompLauncher.
export function groupKey(app) {
  return String(app.origin || 'pc') + '|' + normTitle(app.game || app.name);
}

export function buildGroups(apps) {
  const map = new Map();
  for (const app of apps) {
    const key = groupKey(app);
    let group = map.get(key);
    if (!group) {
      group = { key, game: app.game || app.name, origin: app.origin || '', originPlatform: originPlatform(app.origin), versions: [] };
      map.set(key, group);
    }
    group.versions.push(app);
  }
  const groups = [];
  for (const group of map.values()) {
    group.versions.sort((a, b) => (Number(b.downloads) || 0) - (Number(a.downloads) || 0));
    const best = group.versions[0];
    groups.push({
      ...group,
      id: best.id,
      name: best.name,
      cover: group.versions.map((a) => a.cover).find(Boolean) || '',
      hero: group.versions.map((a) => a.hero).find(Boolean) || '',
      blurb: best.blurb || '',
      tags: best.tags || [],
      author: best.author || '',
      downloads: group.versions.reduce((sum, a) => sum + (Number(a.downloads) || 0), 0),
      archived: group.versions.every((a) => a.archived),
      soon: group.versions.every((a) => a.soon),
      count: group.versions.length,
    });
  }
  return groups;
}

function searchable(app) {
  return normTitle([app.name, app.game, app.author, app.genre || '', (app.tags || []).join(' '), (app.features || []).join(' ')].join(' '));
}

export function createRecomp({ dataDir, log = () => {}, server = '' }) {
  const dir = path.join(dataDir, 'cache', 'recomp');
  const catalogFile = path.join(dir, 'catalog.json');
  const metaFile = path.join(dir, 'catalog.meta.json');
  const mirror = String(server || '').replace(/\/+$/, '');

  let cached = null; // { at, updated, etag, apps, origins }
  let inflight = null;

  // Try the public origin first, then the Cloudflare mirror of the same file.
  // A 304 only makes sense against the origin, where our ETag came from.
  async function fetchJson(name, upstream, prev, etagKey, timeoutMs = 30000) {
    const urls = [upstream];
    if (mirror) urls.push(mirror + '/v1/recomp/' + name);
    let last = null;
    for (const url of urls) {
      try {
        const headers = { accept: 'application/json' };
        if (etagKey && url === upstream && prev?.[etagKey]) headers['If-None-Match'] = prev[etagKey];
        const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
        if (res.status === 304 && prev) return { notModified: true, etag: prev[etagKey] || '' };
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        return { data, etag: res.headers.get('etag') || '' };
      } catch (e) {
        last = e;
        log('recomp: ' + name + ' fallo (' + url + '): ' + e.message);
      }
    }
    throw last || new Error('sin respuesta');
  }

  function readDisk() {
    if (cached) return cached;
    try {
      const bundle = json(catalogFile, null);
      if (!bundle || !Array.isArray(bundle.apps)) return null;
      cached = bundle;
      return cached;
    } catch (e) {
      log('recomp: cache ilegible ' + e.message);
      return null;
    }
  }

  function writeDisk(bundle) {
    atomic(catalogFile, JSON.stringify(bundle));
    atomic(metaFile, JSON.stringify({ at: bundle.at, etag: bundle.etag, updated: bundle.updated, supEtag: bundle.supEtag || '' }));
  }

  // Public catalog + web-catalog supplement (add-only by id, Windows
  // builds only). Supplement apps with unknown origin ('pc') adopt the
  // main origin of their game in the public catalog (and its canonical
  // title), so they group with the existing versions on the Recomp pages
  // instead of forming a parallel "pc" group.
  function mergedApps(bundle) {
    if (!bundle) return [];
    const pc = Array.isArray(bundle.apps) ? bundle.apps : [];
    const ids = new Set(pc.map((a) => a.id));
    const cleanTitle = (s) => normTitle(s).replace(/^the /, '');
    const originByGame = new Map();
    const canonicalByGame = new Map();
    for (const a of pc) {
      const key = cleanTitle(a.game || a.name);
      if (!key) continue;
      const counts = originByGame.get(key) || new Map();
      counts.set(a.origin || 'pc', (counts.get(a.origin || 'pc') || 0) + 1);
      originByGame.set(key, counts);
      if (a.game && !canonicalByGame.has(key)) canonicalByGame.set(key, a.game);
    }
    const sup = (Array.isArray(bundle.supplement) ? bundle.supplement : [])
      .filter((a) => a.id && !ids.has(a.id) && (Array.isArray(a.systems) ? a.systems.includes('windows') : false))
      .map((a) => {
        const key = cleanTitle(a.game || a.name);
        const counts = originByGame.get(key);
        if (!counts || !counts.size) return a;
        let bestOrigin = '', bestCount = -1;
        for (const [origin, count] of counts) if (count > bestCount) { bestOrigin = origin; bestCount = count; }
        if (!bestOrigin) return a;
        // Adopt the catalog's canonical game title too: the scraped title
        // may differ trivially ("Legend of Zelda Ocarina of time" vs
        // "The Legend of Zelda: Ocarina of Time") and grouping keys on it.
        const canonical = canonicalByGame.get(key);
        return { ...a, origin: a.origin && a.origin !== 'pc' ? a.origin : bestOrigin, ...(canonical && canonical !== a.game ? { game: canonical } : {}) };
      });
    return [...pc, ...sup];
  }

  async function fetchSupplement(prev) {
    try {
      const r = await fetchJson('supplement', SUPPLEMENT_URL, prev, 'supEtag');
      if (r.notModified && prev?.supplement) return { apps: prev.supplement, etag: prev.supEtag || '' };
      const raw = r.data;
      const apps = (Array.isArray(raw?.apps) ? raw.apps : []).map(pruneApp).filter((a) => a.id && a.name);
      if (!apps.length && prev?.supplement?.length) return { apps: prev.supplement, etag: prev.supEtag || '' };
      if (prev?.supplement?.length && apps.length < prev.supplement.length * 0.5) return { apps: prev.supplement, etag: prev.supEtag || '' };
      return { apps, etag: r.etag };
    } catch (e) {
      log('recomp: suplemento falló (' + e.message + ')');
      return { apps: prev?.supplement || [], etag: prev?.supEtag || '' };
    }
  }

  // Community play scores per build ({id: {score, all, n}}), same public
  // endpoint the website's version rows read. Pruned to the headline score.
  async function fetchScores(prev) {
    try {
      const { data: j } = await fetchJson('scores', SCORES_URL, null, null);
      const out = {};
      for (const [id, s] of Object.entries(j?.pc || {})) {
        if (s && Number.isFinite(Number(s.score))) out[id] = { score: Number(s.score), all: Number(s.all) || 0, n: Number(s.n) || 0 };
      }
      const prevN = prev?.scores ? Object.keys(prev.scores).length : 0;
      if (!Object.keys(out).length || (prevN && Object.keys(out).length < prevN * 0.5)) return prev?.scores || null;
      return out;
    } catch (e) {
      log('recomp: scores falló (' + e.message + ')');
      return prev?.scores || null;
    }
  }

  // Weekly trending chart ({id: rank}); the best-ranked version of a game
  // is its "Recommended" pick, mirroring the website's version list.
  async function fetchTrending(prev) {
    try {
      const { data: j } = await fetchJson('trending', TRENDING_URL, null, null);
      const out = {};
      for (const e of (Array.isArray(j?.entries) ? j.entries : [])) {
        if (e && e.id && Number.isFinite(Number(e.rank))) out[e.id] = Number(e.rank);
      }
      const prevN = prev?.trending ? Object.keys(prev.trending).length : 0;
      if (!Object.keys(out).length || (prevN && Object.keys(out).length < prevN * 0.5)) return prev?.trending || null;
      return out;
    } catch (e) {
      log('recomp: trending falló (' + e.message + ')');
      return prev?.trending || null;
    }
  }

  async function download() {
    const prev = readDisk();
    const [cat, sup, scores, trending] = await Promise.all([
      fetchJson('catalog', URL, prev, 'etag', 60000),
      fetchSupplement(prev),
      fetchScores(prev),
      fetchTrending(prev),
    ]);
    if (cat.notModified && prev) {
      prev.at = Date.now();
      prev.supplement = sup.apps;
      prev.supEtag = sup.etag;
      prev.scores = scores;
      prev.trending = trending;
      writeDisk(prev);
      cached = prev;
      return prev;
    }
    const raw = cat.data;
    if (!raw || !Array.isArray(raw.apps)) throw new Error('Catálogo vacío');
    const origins = Array.isArray(raw.origins) ? raw.origins : [];
    const apps = (raw.apps || []).map(pruneApp).filter((a) => a.id && a.name);
    if (!apps.length) throw new Error('Catálogo vacío');
    if (prev?.apps?.length && apps.length < prev.apps.length * 0.5) {
      throw new Error('Catálogo truncado (' + apps.length + ' vs ' + prev.apps.length + ')');
    }
    const bundle = {
      at: Date.now(),
      etag: cat.etag || '',
      updated: raw.updated || '',
      origins,
      apps,
      supplement: sup.apps,
      supEtag: sup.etag,
      scores,
      trending,
    };
    writeDisk(bundle);
    cached = bundle;
    const supAdded = sup.apps.filter((a) => !apps.some((p) => p.id === a.id)).length;
    log('recomp: ' + apps.length + ' apps, ' + origins.length + ' origins, +' + supAdded + ' suplemento');
    return bundle;
  }

  async function ensure(force = false) {
    const prev = readDisk();
    const fresh = prev && Date.now() - prev.at < TTL;
    if (prev && fresh && !force) return prev;
    if (inflight) return inflight;
    inflight = (async () => {
      try {
        return await download();
      } catch (e) {
        log('recomp: descarga fallida ' + e.message);
        if (prev) return prev; // stale-while-error
        throw e;
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  }

  function originCounts(apps) {
    const counts = new Map();
    for (const a of apps) counts.set(a.origin, (counts.get(a.origin) || 0) + 1);
    const bundle = readDisk();
    return ((bundle && bundle.origins) || [])
      .map((o) => ({ id: o.id, name: o.name, count: counts.get(o.id) || 0 }))
      .filter((o) => o.count > 0);
  }

  // Cards are games; each card keeps every known version of that game.
  function browse({ q = '', origin = '', limit = 60, offset = 0, soon = false } = {}) {
    const bundle = readDisk();
    if (!bundle) return null;
    const needle = normTitle(q);
    const allApps = mergedApps(bundle);
    const scoped = origin ? allApps.filter((a) => a.origin === origin) : allApps;
    let groups = buildGroups(scoped);
    if (needle) groups = groups.filter((g) => g.versions.some((a) => searchable(a).includes(needle)));
    if (soon) groups = groups.filter((g) => g.soon);
    // Per-version play score + trending pick (Recommended), mirroring the
    // website's version list. Copies are made so the cache is not mutated.
    const scores = bundle.scores || null;
    const trending = bundle.trending || null;
    if (scores || trending) {
      for (const g of groups) {
        let recId = '';
        if (trending) {
          let bestRank = Infinity;
          for (const v of g.versions) {
            const rank = trending[v.id];
            if (rank != null && rank < bestRank) { bestRank = rank; recId = v.id; }
          }
        }
        g.versions = g.versions.map((v) => {
          const sc = scores && scores[v.id];
          return { ...v, ...(sc ? { score: sc.score, scoreAll: sc.all, scoreN: sc.n } : {}), ...(recId && v.id === recId ? { recommended: true } : {}) };
        });
        if (recId) g.recommendedId = recId;
      }
    }
    groups.sort((a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name));
    const from = Math.max(0, Number(offset) || 0);
    const size = Math.min(120, Math.max(1, Number(limit) || 60));
    return {
      updated: bundle.updated,
      cachedAt: bundle.at,
      total: groups.length,
      apps: groups.slice(from, from + size),
      origins: originCounts(allApps),
    };
  }

  function find(id) {
    const bundle = readDisk();
    if (!bundle) return null;
    return mergedApps(bundle).find((a) => a.id === id) || null;
  }

  return {
    ensure,
    browse,
    find,
    status() {
      const bundle = readDisk();
      if (!bundle) return null;
      return { apps: mergedApps(bundle).length, updated: bundle.updated, at: bundle.at };
    },
  };
}
