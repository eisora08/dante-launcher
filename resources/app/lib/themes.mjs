// ---------------------------------------------------------------------------
// Themes — active.json (formato Millennium), leitura dos skin.json e IPC.
// ---------------------------------------------------------------------------
// O proxy LumaForge exporta o tema ativo lendo active.json; quando a Steam está
// aberta pedimos um re-export imediato pelo named pipe do proxy. Se o pipe não
// estiver lá, o disco basta: o proxy exporta no próximo arranque da Steam.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { atomic, json } from './files.mjs';
import { zipEntries, readZipEntry } from './zip.mjs';

function themesDir() {
  const local = process.env.LOCALAPPDATA;
  if (!local) throw new Error('LOCALAPPDATA não definido');
  return path.join(local, 'LumaForge', 'themes');
}

function readText(file) {
  const raw = fs.readFileSync(file, 'utf8');
  return raw.replace(/^\uFEFF/, '');
}

function readActiveDoc(dir) {
  try {
    return JSON.parse(readText(path.join(dir, 'active.json')));
  } catch {
    return {};
  }
}

function writeActiveDoc(dir, doc) {
  atomic(path.join(dir, 'active.json'), JSON.stringify(doc, null, 2));
}

function activeName(doc) {
  const name = doc?.themes?.activeTheme;
  if (typeof name === 'string') return name;
  if (typeof doc?.theme === 'string') return doc.theme;
  return '';
}

function setActiveName(dir, name) {
  const doc = readActiveDoc(dir);
  const root = doc && typeof doc === 'object' && !Array.isArray(doc) ? doc : {};
  if (!root.themes || typeof root.themes !== 'object' || Array.isArray(root.themes)) root.themes = {};
  root.themes.activeTheme = name;
  if (!root.themes.conditions || typeof root.themes.conditions !== 'object' || Array.isArray(root.themes.conditions)) {
    root.themes.conditions = {};
  }
  delete root.theme;
  writeActiveDoc(dir, root);
}

function readSelections(doc) {
  const out = {};
  const conditions = doc?.themes?.conditions;
  if (!conditions || typeof conditions !== 'object' || Array.isArray(conditions)) return out;
  for (const [theme, conds] of Object.entries(conditions)) {
    if (!conds || typeof conds !== 'object' || Array.isArray(conds)) continue;
    const map = {};
    for (const [key, value] of Object.entries(conds)) if (typeof value === 'string') map[key] = value;
    out[theme] = map;
  }
  return out;
}

function writeCondition(dir, themeId, key, value) {
  const doc = readActiveDoc(dir);
  const root = doc && typeof doc === 'object' && !Array.isArray(doc) ? doc : {};
  if (!root.themes || typeof root.themes !== 'object' || Array.isArray(root.themes)) root.themes = {};
  if (!root.themes.conditions || typeof root.themes.conditions !== 'object' || Array.isArray(root.themes.conditions)) {
    root.themes.conditions = {};
  }
  if (!root.themes.conditions[themeId] || typeof root.themes.conditions[themeId] !== 'object') root.themes.conditions[themeId] = {};
  if (value === undefined) delete root.themes.conditions[themeId][key];
  else root.themes.conditions[themeId][key] = value;
  writeActiveDoc(dir, root);
}

function skinStr(skin, keys) {
  for (const key of keys) {
    const value = skin[key];
    if (typeof value === 'string' && value) return value;
  }
  return '';
}

function resolvePreview(dir, skin) {
  for (const key of ['header_image', 'headerImage', 'splash_image', 'preview', 'PreviewImage']) {
    const value = skin[key];
    if (typeof value !== 'string' || !value || value.startsWith('http')) continue;
    const clean = value.startsWith('./') ? value.slice(2) : value;
    const file = path.join(dir, clean);
    try {
      if (fs.statSync(file).isFile()) return file;
    } catch {}
  }
  let names = [];
  try {
    names = fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile() && /\.(jpe?g|png|webp|gif)$/i.test(e.name))
      .map((e) => e.name);
  } catch {
    return null;
  }
  names.sort((a, b) => {
    const rank = (name) => {
      const n = name.toLowerCase();
      if (n.includes('header') || n.includes('banner') || n.includes('preview')) return 0;
      if (n.includes('splash') || n.includes('main') || n.includes('cover')) return 1;
      return 2;
    };
    const d = rank(a) - rank(b);
    return d !== 0 ? d : a.toLowerCase().localeCompare(b.toLowerCase());
  });
  return names.length ? path.join(dir, names[0]) : null;
}

function parseConditions(skin, selections) {
  const conditions = skin.Conditions || skin.conditions;
  if (!conditions || typeof conditions !== 'object' || Array.isArray(conditions)) return [];
  return Object.entries(conditions).map(([key, cond]) => {
    const valuesSource = cond?.values || cond?.Values;
    const values = valuesSource && typeof valuesSource === 'object' && !Array.isArray(valuesSource)
      ? Object.keys(valuesSource)
      : [];
    const sliderSource = cond?.slider || cond?.Slider;
    const slider = sliderSource ? {
      cssVariable: typeof sliderSource.cssVariable === 'string' ? sliderSource.cssVariable : '',
      min: Number.isFinite(sliderSource.min) ? sliderSource.min : 0,
      max: Number.isFinite(sliderSource.max) ? sliderSource.max : 100,
      step: Number.isFinite(sliderSource.step) ? sliderSource.step : 0,
      unit: typeof sliderSource.unit === 'string' ? sliderSource.unit : '',
    } : null;
    return {
      key,
      description: skinStr(cond || {}, ['description', 'Description']),
      tab: skinStr(cond || {}, ['tab', 'Tab']),
      section: skinStr(cond || {}, ['section', 'Section']),
      default: cond?.default ?? null,
      values,
      slider,
      selected: selections && typeof selections[key] === 'string' ? selections[key] : null,
    };
  });
}

function validateId(id) {
  if (!id || /[\\/]/.test(id) || id.includes('..')) throw new Error('Nome de tema inválido.');
}

function ipcSync() {
  if (process.platform !== 'win32') return Promise.resolve({ synced: false, error: 'IPC indisponível nesta plataforma.' });
  return new Promise((resolve) => {
    let fd = null;
    try {
      fd = fs.openSync('\\\\.\\pipe\\lumalite_core', fs.constants.O_RDWR);
      fs.writeSync(fd, Buffer.from('sync-theme'));
      const buffer = Buffer.alloc(1024);
      const read = fs.readSync(fd, buffer, 0, buffer.length, null);
      const text = buffer.subarray(0, read).toString('utf8');
      const ok = /"status"\s*:\s*"ok"/.test(text);
      resolve(ok ? { synced: true, response: text } : { synced: false, error: text || 'Resposta inesperada do proxy.' });
    } catch (e) {
      resolve({ synced: false, error: e.code === 'ENOENT' ? 'Proxy não está rodando.' : e.message });
    } finally {
      if (fd !== null) { try { fs.closeSync(fd); } catch {} }
    }
  });
}

export function createThemes({ log = () => {} } = {}) {
  const BUILTIN_CATALOG = [
    {
      id: 'glass-dawn',
      name: 'Glass Dawn',
      owner: 'eisora08',
      repo: 'glass-dawn',
      description: 'Fork of Glass Dusk by Yareli with better compatibility and faster game switching. Smoked glass over the art of the game you have open.',
      version: '2.0.17',
      tags: ['Dark', 'Glass', 'Dynamic', 'Big Picture'],
      download: 'https://github.com/eisora08/glass-dawn/archive/refs/heads/main.zip',
      preview: 'https://raw.githubusercontent.com/eisora08/glass-dawn/main/images/header.jpg',
      sourceUrl: 'https://github.com/eisora08/glass-dawn',
      builtin: true,
      recommended: true,
    },
  ];

  function withBuiltins(entries) {
    const list = Array.isArray(entries) ? entries : [];
    const builtinIds = new Set(BUILTIN_CATALOG.map((entry) => entry.id));
    return [
      ...BUILTIN_CATALOG.map((entry) => ({ ...entry })),
      ...list.filter((entry) => entry && !builtinIds.has(entry.id)),
    ];
  }

  function skinSourceUrl(skin) {
    const gh = skin && typeof skin === 'object' ? skin.github : null;
    const owner = gh && typeof gh.owner === 'string' ? gh.owner.trim() : '';
    const repo = gh && (typeof gh.repo_name === 'string' ? gh.repo_name : typeof gh.repo === 'string' ? gh.repo : '');
    if (owner && repo && validRepoRef(owner) && validRepoRef(repo)) return 'https://github.com/' + owner + '/' + repo;
    for (const key of ['source', 'sourceUrl', 'html_url', 'url', 'homepage']) {
      const value = skin && typeof skin[key] === 'string' ? skin[key].trim() : '';
      if (/^https:\/\/(www\.)?github\.com\/[^/\s]+\/[^/\s]+\/?$/i.test(value)) return value.replace(/\/$/, '');
    }
    return '';
  }

  function dir() {
    return themesDir();
  }

  function state() {
    const base = dir();
    const doc = readActiveDoc(base);
    const selections = readSelections(doc);
    const themes = [];
    const catalogCache = cachedCatalogEntries();
    let entries = [];
    try { entries = fs.readdirSync(base, { withFileTypes: true }); } catch {}
    for (const item of entries) {
      if (!item.isDirectory()) continue;
      const full = path.join(base, item.name);
      let skin;
      try {
        skin = JSON.parse(readText(path.join(full, 'skin.json')));
      } catch {
        continue;
      }
      if (!skin || typeof skin !== 'object') continue;
      const entry = catalogCache.find((row) => row && row.id === item.name);
      let preview = resolvePreview(full, skin);
      let previewSource = preview ? 'theme' : '';
      if (!preview && entry && entry.preview) {
        const file = previewFile(entry.preview);
        if (file) {
          preview = file;
          previewSource = 'catalog';
        }
      }
      let previewMtime = 0;
      if (preview) {
        try { previewMtime = fs.statSync(preview).mtimeMs; } catch {}
      }
      const entrySource = entry && (entry.sourceUrl || (entry.owner && entry.repo ? 'https://github.com/' + entry.owner + '/' + entry.repo : ''));
      themes.push({
        id: item.name,
        name: skinStr(skin, ['name', 'Name']) || item.name,
        author: skinStr(skin, ['author', 'Author']),
        description: skinStr(skin, ['description', 'Description']),
        version: skinStr(skin, ['version', 'Version']),
        tags: Array.isArray(skin.tags) ? skin.tags.filter((t) => typeof t === 'string') : [],
        sourceUrl: entrySource || skinSourceUrl(skin),
        recommended: !!(entry && entry.recommended),
        builtin: !!(entry && entry.builtin),
        hasPreview: !!preview,
        previewMtime,
        previewSource,
        conditions: parseConditions(skin, selections[item.name]),
      });
    }
    themes.sort((a, b) => a.id.toLowerCase().localeCompare(b.id.toLowerCase()));
    return { dir: base, active: activeName(doc), themes };
  }

  function validateTheme(id) {
    validateId(id);
    const base = dir();
    if (!fs.existsSync(path.join(base, id, 'skin.json'))) throw new Error('Tema "' + id + '" não instalado.');
  }

  async function activate(id) {
    validateTheme(id);
    setActiveName(dir(), id);
    const sync = await ipcSync();
    return { ok: true, active: id, ...sync };
  }

  async function deactivate() {
    setActiveName(dir(), '');
    const sync = await ipcSync();
    return { ok: true, active: '', ...sync };
  }

  async function setCondition(themeId, key, value) {
    validateTheme(themeId);
    if (!key) throw new Error('Condição inválida.');
    writeCondition(dir(), themeId, key, value);
    const sync = await ipcSync();
    return { ok: true, ...sync };
  }

  async function resetCondition(themeId, key) {
    validateTheme(themeId);
    if (!key) throw new Error('Condição inválida.');
    writeCondition(dir(), themeId, key, undefined);
    const sync = await ipcSync();
    return { ok: true, ...sync };
  }

  async function preview(themeId) {
    validateId(themeId);
    const base = dir();
    const full = path.join(base, themeId);
    let skin = null;
    try {
      skin = JSON.parse(readText(path.join(full, 'skin.json')));
    } catch {}
    if (!skin || typeof skin !== 'object') throw new Error('Tema "' + themeId + '" não instalado.');
    const file = resolvePreview(full, skin);
    if (file) {
      const rel = path.relative(base, file);
      if (rel.startsWith('..') || path.isAbsolute(rel)) throw new Error('Prévia fora da pasta de temas.');
      return file;
    }
    // Sem imagem local: usa a prévia do catálogo SteamBrew (mesmo cache do Browse).
    return catalogPreview(themeId);
  }

  function reload() {
    log('themes: ' + state().themes.length + ' instalados');
    return state();
  }

  // --- catalog --------------------------------------------------------------

  const CATALOG_API = 'https://steambrew.app/api/v2';
  const CATALOG_TTL = 30 * 60 * 1000;
  const UA = 'DanteLauncher/0.1 (+https://github.com/eisora08/dante-launcher)';
  const memory = { at: 0, entries: null };

  function baseDir() {
    return path.dirname(dir());
  }

  function catalogFile() {
    return path.join(baseDir(), 'theme-catalog.json');
  }

  function cachedCatalogEntries() {
    try {
      const rows = json(catalogFile(), null);
      return withBuiltins(Array.isArray(rows) ? rows : []);
    } catch {
      return withBuiltins([]);
    }
  }

  function previewsDir() {
    return path.join(baseDir(), 'theme-previews');
  }

  function slugify(value) {
    const out = String(value || '')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();
    return out || 'theme';
  }

  function validRepoRef(value) {
    return !!value && /^[A-Za-z0-9._-]+$/.test(value);
  }

  function rowGithub(row) {
    const owner = row?.data?.github?.owner;
    const repo = row?.data?.github?.repo;
    return typeof owner === 'string' && typeof repo === 'string' ? [owner, repo] : null;
  }

  function parseCatalog(rows) {
    if (!Array.isArray(rows)) throw new Error('Catálogo em formato inesperado.');
    const slugCounts = new Map();
    for (const row of rows) {
      const gh = rowGithub(row);
      if (!gh || !validRepoRef(gh[0]) || !validRepoRef(gh[1])) continue;
      const base = slugify(gh[1]);
      slugCounts.set(base, (slugCounts.get(base) || 0) + 1);
    }
    const entries = [];
    for (const row of rows) {
      const gh = rowGithub(row);
      if (!gh || !validRepoRef(gh[0]) || !validRepoRef(gh[1])) continue;
      const [owner, repo] = gh;
      const download = typeof row.download === 'string' ? row.download : '';
      if (!download.startsWith('https://github.com/' + owner + '/' + repo + '/archive/')) continue;
      const preview = ['splash_image', 'header_image']
        .map((key) => row[key])
        .find((url) => typeof url === 'string' && url.startsWith('https://')) || null;
      const base = slugify(repo);
      const id = (slugCounts.get(base) || 0) > 1 ? slugify(owner + '-' + repo) : base;
      const skin = row.skin_data || {};
      entries.push({
        id,
        name: (typeof row.name === 'string' && row.name) || (typeof skin.name === 'string' && skin.name) || repo,
        owner,
        repo,
        description: typeof row.description === 'string' ? row.description : '',
        version: typeof row.version === 'string' ? row.version : '',
        tags: Array.isArray(row.tags) ? row.tags.filter((t) => typeof t === 'string') : [],
        download,
        preview,
        sourceUrl: 'https://github.com/' + owner + '/' + repo,
      });
    }
    const seen = new Set();
    for (const entry of entries) {
      let candidate = entry.id;
      let n = 2;
      while (seen.has(candidate)) candidate = entry.id + '-' + n++;
      seen.add(candidate);
      entry.id = candidate;
    }
    return entries;
  }

  function fnv1a(value) {
    let hash = 0xcbf29ce484222325n;
    for (const byte of Buffer.from(value, 'utf8')) {
      hash ^= BigInt(byte);
      hash = BigInt.asUintN(64, hash * 0x100000001b3n);
    }
    return hash.toString(16).padStart(16, '0');
  }

  function previewFilename(url) {
    let parsed;
    try { parsed = new URL(url); } catch { return null; }
    if (parsed.protocol !== 'https:') return null;
    const match = /\.([A-Za-z0-9]+)$/.exec(parsed.pathname);
    if (!match) return null;
    const ext = match[1].toLowerCase();
    if (!['webp', 'png', 'jpg', 'jpeg', 'gif'].includes(ext)) return null;
    return fnv1a(url) + '.' + ext;
  }

  function previewAllowed(url) {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' &&
        (parsed.hostname === 'raw.githubusercontent.com' || parsed.hostname === 'i.imgur.com');
    } catch {
      return false;
    }
  }

  function previewFile(url) {
    if (!previewAllowed(url)) return null;
    const name = previewFilename(url);
    return name ? path.join(previewsDir(), name) : null;
  }

  function prunePreviews(entries) {
    const keep = new Set();
    for (const entry of entries) {
      if (!entry.preview) continue;
      const file = previewFile(entry.preview);
      if (file) keep.add(path.basename(file));
    }
    let names = [];
    try { names = fs.readdirSync(previewsDir()); } catch { return; }
    for (const name of names) {
      if (name.endsWith('.part') || keep.has(name)) continue;
      try { fs.unlinkSync(path.join(previewsDir(), name)); } catch {}
    }
  }

  async function loadCatalog(force) {
    if (!force && memory.entries && Date.now() - memory.at < CATALOG_TTL) {
      return { entries: memory.entries, source: 'live' };
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 30000);
      let res;
      try {
        res = await fetch(CATALOG_API, { headers: { 'User-Agent': UA }, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const rows = await res.json();
      const entries = withBuiltins(parseCatalog(rows));
      memory.at = Date.now();
      memory.entries = entries;
      try { atomic(catalogFile(), JSON.stringify(entries)); } catch (e) { log('catálogo: cache ' + e.message); }
      prunePreviews(entries);
      log('catálogo: ' + entries.length + ' temas');
      return { entries, source: 'live' };
    } catch (e) {
      log('catálogo: ' + e.message);
      try {
        const cached = json(catalogFile(), null);
        if (Array.isArray(cached)) return { entries: withBuiltins(cached), source: 'cache' };
      } catch {}
      memory.entries = null;
      return { entries: withBuiltins([]), source: 'empty' };
    }
  }

  async function catalog(force = false) {
    const loaded = await loadCatalog(force);
    for (const entry of loaded.entries) {
      if (!entry.builtin || !entry.preview) continue;
      const file = previewFile(entry.preview);
      if (file && !fs.existsSync(file)) {
        try { await catalogPreview(entry.id); } catch (e) { log('catálogo: prévia ' + entry.id + ': ' + e.message); }
      }
    }
    const installed = new Set(state().themes.map((t) => t.id));
    const entries = loaded.entries.map((entry) => {
      const file = entry.preview ? previewFile(entry.preview) : null;
      return { ...entry, installed: installed.has(entry.id), hasPreview: !!(file && fs.existsSync(file)) };
    });
    return { source: loaded.source, entries };
  }

  async function catalogPreview(id) {
    const loaded = await loadCatalog(false);
    const entry = loaded.entries.find((e) => e.id === id);
    if (!entry || !entry.preview) throw new Error('Tema sem prévia no catálogo.');
    const file = previewFile(entry.preview);
    if (!file) throw new Error('Prévia não permitida.');
    if (fs.existsSync(file)) return file;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    let res;
    try {
      res = await fetch(entry.preview, { headers: { 'User-Agent': UA }, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) throw new Error('Prévia: HTTP ' + res.status);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (!bytes.length) throw new Error('Prévia vazia.');
    fs.mkdirSync(previewsDir(), { recursive: true });
    atomic(file, bytes);
    return file;
  }

  function findThemeRoot(root) {
    const skinAt = (rel) => fs.existsSync(path.join(root, rel, 'skin.json'));
    if (skinAt('')) return root;
    const first = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
    if (first.length === 1 && skinAt(first[0])) return path.join(root, first[0]);
    const walk = (rel, depth) => {
      if (depth > 4) return null;
      const full = path.join(root, rel);
      let kids = [];
      try { kids = fs.readdirSync(full, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(); } catch { return null; }
      for (const kid of kids) {
        const next = rel ? path.join(rel, kid) : kid;
        if (skinAt(next)) return path.join(root, next);
        const found = walk(next, depth + 1);
        if (found) return found;
      }
      return null;
    };
    return walk('', 0);
  }

  function copyDir(source, target) {
    fs.mkdirSync(target, { recursive: true });
    for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
      const from = path.join(source, entry.name);
      const to = path.join(target, entry.name);
      if (entry.isDirectory()) copyDir(from, to);
      else if (entry.isFile()) fs.copyFileSync(from, to);
    }
  }

  async function install(id) {
    const loaded = await loadCatalog(false);
    const entry = loaded.entries.find((e) => e.id === id);
    if (!entry) throw new Error('Tema "' + id + '" não está no catálogo.');
    if (fs.existsSync(path.join(dir(), id, 'skin.json'))) {
      return { ok: true, alreadyInstalled: true, message: entry.name + ' is already installed.' };
    }
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'dante-theme-'));
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 120000);
      let res;
      try {
        res = await fetch(entry.download, { headers: { 'User-Agent': UA }, signal: controller.signal, redirect: 'follow' });
      } finally {
        clearTimeout(timer);
      }
      if (!res.ok) throw new Error('Download: HTTP ' + res.status);
      const zip = Buffer.from(await res.arrayBuffer());
      if (!zip.length) throw new Error('Download vazio.');
      const archive = path.join(temp, 'theme.zip');
      fs.writeFileSync(archive, zip);
      const extract = path.join(temp, 'extracted');
      fs.mkdirSync(extract, { recursive: true });
      for (const entry of zipEntries(archive)) {
        const rel = entry.name.replace(/\\/g, '/').replace(/^\/+/, '');
        const parts = rel.split('/').filter((part) => part && part !== '.');
        if (!parts.length || parts.some((part) => part === '..')) continue;
        const target = path.join(extract, ...parts);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, readZipEntry(archive, entry, 128 * 1024 * 1024));
      }
      const root = findThemeRoot(extract);
      if (!root) throw new Error('O arquivo não contém skin.json.');
      copyDir(root, path.join(dir(), id));
      if (!entry.builtin) {
        fetch(CATALOG_API + '/download', {
          method: 'POST',
          headers: { 'User-Agent': UA, 'Content-Type': 'application/json' },
          body: JSON.stringify({ owner: entry.owner, repo: entry.repo }),
          signal: AbortSignal.timeout(15000),
        }).catch(() => {});
      }
      log('tema instalado: ' + id);
      return { ok: true, message: entry.name + ' installed.' };
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  }

  function removeConditions(themeId) {
    const doc = readActiveDoc(dir());
    if (!doc?.themes?.conditions || typeof doc.themes.conditions !== 'object') return false;
    if (!(themeId in doc.themes.conditions)) return false;
    delete doc.themes.conditions[themeId];
    writeActiveDoc(dir(), doc);
    return true;
  }

  async function uninstall(id) {
    validateId(id);
    const target = path.join(dir(), id);
    if (!fs.existsSync(path.join(target, 'skin.json'))) throw new Error('Tema "' + id + '" não instalado.');
    const wasActive = activeName(readActiveDoc(dir())) === id;
    if (wasActive) setActiveName(dir(), '');
    const conditionsRemoved = removeConditions(id);
    fs.rmSync(target, { recursive: true, force: true });
    const needsSync = wasActive || conditionsRemoved;
    const sync = needsSync ? await ipcSync() : { synced: false };
    log('tema removido: ' + id);
    return { ok: true, needsSync, message: 'Theme ' + id + ' removed.', ...sync };
  }

  return { dir, state, activate, deactivate, setCondition, resetCondition, preview, reload, catalog, catalogPreview, install, uninstall };
}
