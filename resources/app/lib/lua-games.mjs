// ---------------------------------------------------------------------------
// Steam manifest Lua source
// ---------------------------------------------------------------------------
// LumaForge drops one <appid>.lua per manifest in <Steam>/config/lua. Taiga's
// Steam library tab only needs the appId to paint a card (and to write
// userdata/<account>/config/grid art), so these known appIds are merged into
// /api/steam-library. Titles are resolved from the public store API and cached.
import fs from 'node:fs';
import path from 'node:path';
import { atomic, json } from './files.mjs';

const TITLE_TTL = 7 * 24 * 60 * 60 * 1000;
const CONCURRENCY = 4;
// Retry soon when every lookup failed (network not ready on cold start),
// otherwise a failed title waits a few minutes before the next attempt.
const FAIL_RETRY = 60 * 1000;
const WARM_TTL = 10 * 60 * 1000;

export function parseLua(text) {
  const appids = new Set();
  const pins = new Set();
  for (const match of String(text || '').matchAll(/addappid\(\s*(\d+)/g)) appids.add(Number(match[1]));
  for (const match of String(text || '').matchAll(/setManifestid\(\s*(\d+)\s*,\s*["']?(\d+)/g)) {
    pins.add(Number(match[1]));
  }
  return { appids: [...appids], pins: [...pins] };
}

export function scanLua(steamDir) {
  if (!steamDir) return [];
  const dir = path.join(steamDir, 'config', 'lua');
  let list;
  try {
    list = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const out = [];
  for (const item of list) {
    if (!item.isFile() || !/^\d+\.lua$/i.test(item.name)) continue;
    const file = path.join(dir, item.name);
    try {
      const stat = fs.statSync(file);
      const parsed = parseLua(fs.readFileSync(file, 'utf8'));
      const appId = Number(item.name.replace(/\.lua$/i, ''));
      if (!Number.isSafeInteger(appId) || appId <= 0) continue;
      out.push({
        appId,
        file,
        mtime: stat.mtimeMs,
        depots: parsed.appids.filter((id) => id !== appId).length,
        pins: parsed.pins.length,
      });
    } catch {}
  }
  return out;
}

async function storeTitle(appId) {
  const url = 'https://store.steampowered.com/api/appdetails?' +
    new URLSearchParams({ appids: String(appId), filters: 'basic', l: 'english', cc: 'US' });
  let last = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'DanteLauncher/1.0' }, signal: AbortSignal.timeout(10000) });
      if (res.status === 429) throw new Error('rate limit');
      if (!res.ok) return null;
      const data = await res.json();
      const entry = data && data[appId];
      if (!entry || !entry.success || !entry.data || !entry.data.name) return null;
      return { name: String(entry.data.name).slice(0, 200), type: entry.data.type || '' };
    } catch (e) {
      last = e;
      if (attempt < 2) await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
    }
  }
  throw new Error(last?.cause?.code || last?.message || 'network');
}

export function createLuaGames({ dataDir, log = () => {} }) {
  const cacheFile = path.join(dataDir, 'cache', 'lua-apps.json');
  let cache = json(cacheFile, null);
  if (!cache || typeof cache !== 'object') cache = {};
  let inflight = null;
  let lastWarm = 0;
  let lastFailed = false;

  function persist() {
    atomic(cacheFile, JSON.stringify(cache));
  }

  function title(appId, mtime) {
    const hit = cache[appId];
    if (!hit || !hit.name) return '';
    if (hit.at && Date.now() - hit.at > TITLE_TTL) return '';
    if (mtime && hit.fileMtime && hit.fileMtime < mtime) return '';
    return hit.name;
  }

  async function fill(entries) {
    const queue = entries.slice();
    let next = 0;
    let done = 0;
    let failed = 0;
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
      while (next < queue.length) {
        const entry = queue[next++];
        try {
          const found = await storeTitle(entry.appId);
          cache[entry.appId] = {
            name: found ? found.name : '',
            type: found ? found.type : '',
            at: Date.now(),
            fileMtime: entry.mtime,
          };
        } catch (e) {
          failed += 1;
          if (failed <= 3) log('lua: appid ' + entry.appId + ' sem título (' + e.message + ')');
          cache[entry.appId] = { ...(cache[entry.appId] || {}), at: 0 };
        }
        done += 1;
        if (done % 20 === 0) persist();
      }
    }));
    persist();
    log('lua: ' + done + ' títulos verificados' + (failed ? ' (' + failed + ' falharam)' : ''));
    return { done, failed };
  }

  // Non-blocking: the tab paints immediately with "AppID n" and names appear
  // as soon as this finishes (cached for a week).
  function warm(steamDir, { force = false } = {}) {
    if (inflight) return inflight;
    if (!force && Date.now() - lastWarm < (lastFailed ? FAIL_RETRY : WARM_TTL)) return Promise.resolve();
    lastWarm = Date.now();
    const entries = scanLua(steamDir);
    if (!entries.length) return Promise.resolve();
    const missing = entries.filter((entry) => !title(entry.appId, entry.mtime));
    if (!missing.length) return Promise.resolve();
    inflight = fill(missing)
      .then((result) => {
        lastFailed = result.done > 0 && result.failed === result.done;
      })
      .finally(() => {
        inflight = null;
      });
    return inflight;
  }

  function games(steamDir) {
    const entries = scanLua(steamDir);
    const out = entries.map((entry) => ({
      appId: entry.appId,
      title: title(entry.appId, entry.mtime) || 'AppID ' + entry.appId,
      depots: entry.depots,
      pins: entry.pins,
      mtime: entry.mtime,
    }));
    const pending = entries.filter((entry) => !title(entry.appId, entry.mtime)).length;
    return { games: out, pending };
  }

  return { games, warm, title };
}
