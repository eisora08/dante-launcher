// ---------------------------------------------------------------------------
// Recomp catalog — data only, never code from RecompLauncher (GPL-3.0)
// ---------------------------------------------------------------------------
// The public JSON is fetched with If-None-Match, cached for 6 hours under
// <data>/cache/recomp, and pruned to the fields the UI actually paints.
import path from 'node:path';
import { atomic, json } from './files.mjs';

const URL = 'https://recomplauncher.com/pc-catalog.json';
const TTL = 6 * 60 * 60 * 1000;

const FIELDS = [
  'id', 'name', 'game', 'origin', 'version', 'size', 'released', 'cover', 'hero', 'logo', 'icon',
  'blurb', 'tags', 'systems', 'features', 'author', 'license', 'downloads', 'stars', 'repo',
  'players', 'needs', 'genre', 'archived', 'soon', 'status', 'achievements_folder',
];

function pruneApp(app) {
  const out = {};
  for (const key of FIELDS) if (app[key] !== undefined) out[key] = app[key];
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

export function createRecomp({ dataDir, log = () => {} }) {
  const dir = path.join(dataDir, 'cache', 'recomp');
  const catalogFile = path.join(dir, 'catalog.json');
  const metaFile = path.join(dir, 'catalog.meta.json');

  let cached = null; // { at, updated, etag, apps, origins }
  let inflight = null;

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
    atomic(metaFile, JSON.stringify({ at: bundle.at, etag: bundle.etag, updated: bundle.updated }));
  }

  async function download() {
    const prev = readDisk();
    const headers = {};
    if (prev?.etag) headers['If-None-Match'] = prev.etag;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const res = await fetch(URL, { headers, signal: controller.signal });
      if (res.status === 304 && prev) {
        prev.at = Date.now();
        writeDisk(prev);
        return prev;
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const raw = await res.json();
      const origins = Array.isArray(raw.origins) ? raw.origins : [];
      const apps = (raw.apps || []).map(pruneApp).filter((a) => a.id && a.name);
      const bundle = {
        at: Date.now(),
        etag: res.headers.get('etag') || '',
        updated: raw.updated || '',
        origins,
        apps,
      };
      writeDisk(bundle);
      cached = bundle;
      log('recomp: ' + apps.length + ' apps, ' + origins.length + ' origins');
      return bundle;
    } finally {
      clearTimeout(timer);
    }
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
    const scoped = origin ? bundle.apps.filter((a) => a.origin === origin) : bundle.apps;
    let groups = buildGroups(scoped);
    if (needle) groups = groups.filter((g) => g.versions.some((a) => searchable(a).includes(needle)));
    if (soon) groups = groups.filter((g) => g.soon);
    groups.sort((a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name));
    const from = Math.max(0, Number(offset) || 0);
    const size = Math.min(120, Math.max(1, Number(limit) || 60));
    return {
      updated: bundle.updated,
      cachedAt: bundle.at,
      total: groups.length,
      apps: groups.slice(from, from + size),
      origins: originCounts(bundle.apps),
    };
  }

  function find(id) {
    const bundle = readDisk();
    if (!bundle) return null;
    return bundle.apps.find((a) => a.id === id) || null;
  }

  return {
    ensure,
    browse,
    find,
    status() {
      const bundle = readDisk();
      if (!bundle) return null;
      return { apps: bundle.apps.length, updated: bundle.updated, at: bundle.at };
    },
  };
}
