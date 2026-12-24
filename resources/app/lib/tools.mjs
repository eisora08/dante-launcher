// ---------------------------------------------------------------------------
// Componentes de terceiros instalados na raiz da Steam.
// ---------------------------------------------------------------------------
// Estado/versão vêm do disco (arquivo ativo -> .bak) e do thirdparty-state.json.
// Instalar/desinstalar/alternar mexe na raiz da Steam — sempre com a Steam
// fechada, porque as DLLs ficam travadas enquanto ela roda.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { json, atomic } from './files.mjs';
import { detectSteam, running } from './windows.mjs';
import { zipEntries, readZipEntry } from './zip.mjs';

const TOOLS = [
  {
    id: 'cdp-proxy',
    name: 'CDP Proxy',
    description: 'wsock32 bootstrap loader + lumaforge DLLs — injects extensions into Steam.',
    owner: 'eisora08',
    repo: 'lumaforge-cdp-proxy',
    asset: { contains: 'windows-x64', ext: 'zip' },
    files: ['wsock32.dll', 'lumaforge'],
    toggle: ['wsock32.dll'],
    installed: ['lumaforge/lumaforge.dll', 'lumaforge/lumaforge_cef_hook.dll'],
  },
  {
    id: 'opensteamtool',
    name: 'OpenSteamTool',
    description: 'Open-source Steam unlocker with Lua scripting.',
    owner: 'eisora08',
    repo: 'OpenSteamTool',
    asset: { contains: 'Release', ext: 'zip' },
    selfUpdate: true,
    files: ['dwmapi.dll', 'xinput1_4.dll', 'OpenSteamTool.dll'],
    toggle: ['dwmapi.dll', 'xinput1_4.dll', 'OpenSteamTool.dll'],
    installed: ['dwmapi.dll', 'xinput1_4.dll', 'OpenSteamTool.dll'],
  },
  {
    id: 'cloud_redirect',
    name: 'CloudRedirect',
    description: 'Redirects Steam Cloud saves to Google Drive, OneDrive, S3, R2 or local.',
    owner: 'eisora08',
    repo: 'CloudRedirect',
    asset: { name: 'cloud_redirect.dll', ext: 'dll' },
    selfUpdate: true,
    files: ['cloud_redirect.dll'],
    toggle: ['cloud_redirect.dll'],
    installed: ['cloud_redirect.dll'],
  },
];

const UA = 'DanteLauncher/0.1 (+https://github.com/eisora08/dante-launcher)';

function dataDir() {
  const local = process.env.LOCALAPPDATA;
  if (!local) throw new Error('LOCALAPPDATA não definido');
  return path.join(local, 'LumaForge');
}

function stateFile() {
  return path.join(dataDir(), 'thirdparty', 'thirdparty-state.json');
}

function cacheFile() {
  return path.join(dataDir(), 'cache', 'dante-tools.json');
}

export function normalizeVersion(raw) {
  return String(raw || '').trim().replace(/^[vV]/, '');
}

export function isNewer(a, b) {
  const split = (v) => normalizeVersion(v).split(/[._-]/).filter(Boolean);
  const left = split(a);
  const right = split(b);
  const numeric = (list) => /^\d+$/.test(list[0] || '');
  if (!numeric(left) || !numeric(right)) return false;
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const ln = Number(left[i]);
    const rn = Number(right[i]);
    if (Number.isFinite(ln) && Number.isFinite(rn)) {
      if (ln !== rn) return ln > rn;
    } else {
      const ll = left[i].toLowerCase();
      const rl = right[i].toLowerCase();
      if (ll !== rl) return ll > rl;
    }
  }
  return left.length > right.length;
}

// A raiz da Steam muda com pouca frequência; guardar a consulta ao registro.
let rootCache = { at: 0, value: '' };

async function resolveRoot(force = false) {
  if (!force && Date.now() - rootCache.at < 5 * 60 * 1000) return rootCache.value;
  let value = '';
  const override = process.env.DANTE_STEAM_ROOT || '';
  if (override && fs.existsSync(override)) value = override;
  if (!value) {
    try {
      const detected = await detectSteam();
      if (detected && fs.existsSync(detected)) value = path.resolve(detected);
    } catch {}
  }
  rootCache = { at: Date.now(), value };
  return value;
}

function resolveRel(root, rel) {
  const direct = path.join(root, rel);
  if (fs.existsSync(direct) || fs.existsSync(direct + '.bak')) return direct;
  if (rel.includes('/')) {
    const flat = path.join(root, rel.split('/').pop());
    if (fs.existsSync(flat) || fs.existsSync(flat + '.bak')) return flat;
  }
  return direct;
}

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function sameTree(a, b) {
  if (!fs.existsSync(b)) return false;
  const list = (dir, base = dir) => {
    let out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(base, full).replace(/\\/g, '/');
      if (entry.isDirectory()) out = out.concat(list(full, base));
      else if (entry.isFile()) out.push(rel);
    }
    return out;
  };
  const files = list(a);
  return files.every((rel) => {
    const other = path.join(b, rel);
    return fs.existsSync(other) && fs.statSync(other).isFile() && sha256File(path.join(a, rel)) === sha256File(other);
  });
}

// Self-updating components rewrite their files on disk without touching
// thirdparty-state.json. Compare the installed files against the release asset
// (direct SHA-256 for a .dll, or entries inside the release zip) before claiming
// an update is available.
async function installedMatchesRelease(root, tool, release) {
  const asset = release.asset || {};
  const digest = String(asset.digest || '').replace(/^sha256:/i, '').toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(digest)) return null;
  const targets = tool.files.map((rel) => resolveRel(root, rel));
  if (targets.some((file) => !fs.existsSync(file))) return false;
  if (asset.ext !== 'zip') {
    try { return sha256File(targets[0]) === digest; } catch { return null; }
  }
  const published = Date.parse(release.published || '');
  if (Number.isFinite(published)) {
    try {
      if (targets.every((file) => fs.statSync(file).mtimeMs >= published - 60000)) return true;
    } catch {}
  }
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'dante-verify-'));
  try {
    const archive = path.join(temp, asset.name || 'release.zip');
    await downloadTo(asset.url, archive);
    if (sha256File(archive) !== digest) return null;
    const extracted = path.join(temp, 'extracted');
    extractZipTo(archive, extracted);
    const base = payloadRoot(extracted, tool);
    if (!base) return null;
    for (let i = 0; i < tool.files.length; i++) {
      const src = path.join(base, tool.files[i]);
      const dst = targets[i];
      if (!fs.existsSync(src)) return null;
      if (fs.statSync(src).isDirectory()) {
        if (!sameTree(src, dst)) return false;
      } else if (sha256File(src) !== sha256File(dst)) {
        return false;
      }
    }
    return true;
  } catch {
    return null;
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

// enabled = marcador ativo presente; disabled = só a cópia .bak; missing = nada.
function componentState(root, rels) {
  let live = 0;
  let backed = 0;
  for (const rel of rels) {
    const target = resolveRel(root, rel);
    if (fs.existsSync(target)) live++;
    else if (fs.existsSync(target + '.bak')) backed++;
  }
  if (live > 0) return 'enabled';
  if (backed > 0) return 'disabled';
  return 'missing';
}

function toolState(root, tool) {
  const missing = tool.installed.some((rel) => {
    const target = resolveRel(root, rel);
    return !fs.existsSync(target) && !fs.existsSync(target + '.bak');
  });
  if (missing) return 'missing';
  return componentState(root, tool.toggle);
}

function newestBackup(root, tool) {
  let newest = 0;
  const bump = (file) => {
    try {
      const stat = fs.statSync(file);
      if (stat.isFile()) newest = Math.max(newest, stat.mtimeMs);
    } catch {}
  };
  for (const rel of tool.files) {
    const target = resolveRel(root, rel);
    bump(target);
    const dir = path.dirname(target);
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      continue;
    }
    const base = path.basename(target);
    for (const name of entries) {
      if (name.startsWith(base + '.bak')) bump(path.join(dir, name));
    }
  }
  return newest ? new Date(newest).toISOString() : '';
}

export function readThirdpartyState() {
  try {
    return json(stateFile(), {}) || {};
  } catch {
    return {};
  }
}

export function writeThirdpartyEntry(id, value) {
  const doc = readThirdpartyState();
  if (value === null) delete doc[id];
  else doc[id] = value;
  atomic(stateFile(), JSON.stringify(doc, null, 2));
}

export function stampNow() {
  return new Date().toLocaleString('sv-SE').replace(' ', 'T');
}

function readCache() {
  try {
    return json(cacheFile(), {}) || {};
  } catch {
    return {};
  }
}

function explainError(message) {
  if (!message) return '';
  if (/^HTTP 404$/.test(message)) return 'repository not public';
  if (/^HTTP 403$/.test(message)) return 'GitHub rate limit';
  return message;
}

function assetExt(name) {
  const ext = path.extname(String(name || '')).toLowerCase().replace('.', '');
  return ext === 'dll' ? 'dll' : ext === 'so' ? 'so' : 'zip';
}

function pickAsset(tool, assets) {
  const list = (Array.isArray(assets) ? assets : []).filter((a) => a && a.name && a.browser_download_url);
  const wanted = tool.asset || {};
  if (wanted.name) {
    const exact = list.find((a) => a.name.toLowerCase() === wanted.name.toLowerCase());
    if (exact) return exact;
  }
  let pool = list;
  if (wanted.contains) {
    pool = pool.filter((a) => a.name.toLowerCase().includes(wanted.contains.toLowerCase()));
  }
  if (wanted.ext) {
    const ext = wanted.ext.toLowerCase();
    const byExt = pool.filter((a) => assetExt(a.name) === ext);
    if (byExt.length) pool = byExt;
  }
  return pool[0] || null;
}

// Consulta /releases (não /releases/latest) para conseguir a lista de assets.
export async function githubRelease(tool, { force = false } = {}) {
  const cache = readCache();
  const key = tool.owner + '/' + tool.repo;
  const hit = cache[key];
  const age = hit ? Date.now() - Date.parse(hit.at || 0) : Infinity;
  const minAge = force ? 60 * 1000 : 30 * 60 * 1000;
  const usable = hit && (hit.tag || hit.error) && age < minAge && (!tool.asset || hit.asset);
  if (usable) return hit;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  let value;
  try {
    const res = await fetch(`https://api.github.com/repos/${tool.owner}/${tool.repo}/releases?per_page=10`, {
      headers: { 'User-Agent': UA, Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const rows = await res.json();
    const release = (Array.isArray(rows) ? rows : []).find((r) => r && !r.draft && !r.prerelease);
    if (!release) throw new Error('no published release');
    const selected = pickAsset(tool, release.assets);
    if (!selected) throw new Error('release has no matching asset');
    value = {
      at: new Date().toISOString(),
      tag: release.tag_name || '',
      published: release.published_at || '',
      url: release.html_url || '',
      asset: {
        name: selected.name,
        url: selected.browser_download_url,
        digest: selected.digest || '',
        size: selected.size || 0,
        ext: assetExt(selected.name),
      },
    };
  } catch (e) {
    value = {
      at: new Date().toISOString(),
      tag: hit?.tag || '',
      published: hit?.published || '',
      url: hit?.url || '',
      asset: hit?.asset || null,
      error: explainError(e.message),
    };
  } finally {
    clearTimeout(timer);
  }
  cache[key] = value;
  try {
    atomic(cacheFile(), JSON.stringify(cache));
  } catch {}
  return value;
}

export async function downloadTo(url, dest) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 180000);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: controller.signal, redirect: 'follow' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (!bytes.length) throw new Error('Download vazio.');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, bytes);
    return bytes.length;
  } finally {
    clearTimeout(timer);
  }
}

// Extrai o zip para `dest` sem permitir caminhos fora dele.
export function extractZipTo(zipFile, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of zipEntries(zipFile)) {
    const rel = entry.name.replace(/\\/g, '/').replace(/^\/+/, '');
    const parts = rel.split('/').filter((part) => part && part !== '.');
    if (!parts.length || parts.some((part) => part === '..')) continue;
    const target = path.join(dest, ...parts);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, readZipEntry(zipFile, entry, 256 * 1024 * 1024));
  }
}

function hasAll(base, rels) {
  return rels.every((rel) => fs.existsSync(path.join(base, rel)));
}

// GitHub às vezes embrulha tudo numa pasta com versão, ou põe os arquivos numa
// subpasta (release/). Procura a primeira pasta que tenha todos os arquivos.
function payloadRoot(extracted, tool) {
  if (hasAll(extracted, tool.files)) return extracted;
  const walk = (dir, depth) => {
    if (depth > 3) return null;
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return null;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const next = path.join(dir, entry.name);
      if (hasAll(next, tool.files)) return next;
      const found = walk(next, depth + 1);
      if (found) return found;
    }
    return null;
  };
  return walk(extracted, 0);
}

function moveAside(target) {
  if (!fs.existsSync(target)) return;
  const backup = target + '.bak';
  try {
    if (fs.existsSync(backup)) fs.rmSync(backup, { recursive: true, force: true });
    fs.renameSync(target, backup);
  } catch {
    fs.rmSync(target, { recursive: true, force: true });
  }
}

function copyEntry(src, dst) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      copyEntry(path.join(src, entry.name), path.join(dst, entry.name));
    }
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

// Desfaz uma instalação parcial: restaura o .bak que moveAside criou.
function rollbackDeploy(root, rels) {
  for (let i = rels.length - 1; i >= 0; i--) {
    const live = path.join(root, rels[i]);
    const backup = live + '.bak';
    try {
      if (fs.existsSync(backup)) {
        removeAny(live);
        fs.renameSync(backup, live);
      } else {
        removeAny(live);
      }
    } catch {}
  }
}

function deployFile(src, dst) {
  moveAside(dst);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function deployDir(src, dst) {
  moveAside(dst);
  fs.mkdirSync(dst, { recursive: true });
  copyEntry(src, dst);
}

function removeAny(target) {
  if (!fs.existsSync(target)) return;
  fs.rmSync(target, { recursive: true, force: true });
}

// Remove o que o componente instalou: .orig (se existir) é restaurado, live e
// .bak são apagados.
function removeDeployed(root, rel) {
  const direct = path.join(root, rel);
  const flat = rel.includes('/') ? path.join(root, rel.split('/').pop()) : direct;
  for (const target of new Set([direct, flat])) {
    const orig = target + '.orig';
    if (fs.existsSync(orig)) {
      removeAny(target);
      fs.renameSync(orig, target);
    } else {
      removeAny(target);
    }
    removeAny(target + '.bak');
  }
}

function tomlDefault(pairs) {
  const sections = new Map();
  for (const { section, key, value } of pairs) {
    if (!sections.has(section)) sections.set(section, []);
    sections.get(section).push(key + ' = ' + value);
  }
  const out = [];
  for (const [section, lines] of sections) {
    if (out.length) out.push('');
    out.push('[' + section + ']');
    out.push(...lines);
  }
  return out.join('\n') + '\n';
}

function isHeader(line) {
  const t = line.trim();
  return t.startsWith('[') && !t.startsWith('[[') && t.endsWith(']') && !t.includes('.');
}

// Garante `section.key = value` sem tocar no resto do arquivo do usuário.
function forceToml(file, pairs) {
  const exists = fs.existsSync(file);
  let content = exists ? fs.readFileSync(file, 'utf8') : tomlDefault(pairs);
  const newline = content.includes('\r\n') ? '\r\n' : '\n';
  const lines = content.split('\n').map((line) => line.replace(/\r$/, ''));
  if (!lines.length || (lines.length === 1 && lines[0] === '')) lines.push('');

  let changed = false;
  for (const { section, key, value } of pairs) {
    const header = '[' + section + ']';
    const expected = key + ' = ' + value;
    let start = lines.findIndex((line) => isHeader(line) && line.trim().toLowerCase() === header.toLowerCase());
    if (start < 0) {
      if (lines.length && lines[lines.length - 1].trim() !== '') lines.push('');
      lines.push(header, expected);
      changed = true;
      continue;
    }
    let end = lines.findIndex((line, index) => index > start && isHeader(line));
    if (end < 0) end = lines.length;
    let found = -1;
    for (let i = start + 1; i < end; i++) {
      const t = lines[i].trim();
      const eq = t.indexOf('=');
      if (eq > 0 && t.slice(0, eq).trim().toLowerCase() === key.toLowerCase()) {
        found = i;
        break;
      }
    }
    if (found >= 0) {
      if (lines[found].trim() !== expected) {
        lines[found] = expected;
        changed = true;
      }
    } else {
      lines.splice(start + 1, 0, expected);
      changed = true;
    }
  }

  if (!changed && exists) return false;
  if (exists) {
    const backup = file + '.bak';
    if (!fs.existsSync(backup)) {
      try {
        fs.copyFileSync(file, backup);
      } catch {}
    }
  }
  fs.writeFileSync(file, lines.join(newline));
  return true;
}

function runPostInstall(tool, root) {
  if (tool.id === 'opensteamtool') {
    fs.mkdirSync(path.join(root, 'config', 'lua'), { recursive: true });
    forceToml(path.join(root, 'opensteamtool.toml'), [
      { section: 'cloud', key: 'enabled', value: 'true' },
      { section: 'manifest', key: 'url', value: '"manifestdex"' },
    ]);
  } else if (tool.id === 'cloud_redirect') {
    forceToml(path.join(root, 'opensteamtool.toml'), [
      { section: 'cloud', key: 'enabled', value: 'true' },
    ]);
  }
}

function findTool(id) {
  const tool = TOOLS.find((t) => t.id === id);
  if (!tool) throw new Error('Componente desconhecido.');
  return tool;
}

async function requireRoot() {
  const root = await resolveRoot(true);
  if (!root) throw new Error('Instalação da Steam não encontrada.');
  return root;
}

async function ensureSteamClosed(tool) {
  if (await running({ fresh: true }).catch(() => false)) {
    throw new Error('Feche a Steam antes de mexer em ' + tool.name + '.');
  }
}

export function createTools({ log = () => {} } = {}) {
  async function status({ force = false } = {}) {
    const root = await resolveRoot(force);
    if (!root) throw new Error('Instalação da Steam não encontrada.');
    const state = readThirdpartyState();
    const steamRunning = await running().catch(() => false);

    const tools = [];
    for (const tool of TOOLS) {
      const component = toolState(root, tool);
      const local = state[tool.id] || {};
      const release = await githubRelease(tool, { force });
      let localVersion = local.version || '';
      const remoteVersion = release.tag || '';
      let updateAvailable = !!(localVersion && remoteVersion && isNewer(remoteVersion, localVersion));
      if (updateAvailable && tool.selfUpdate && release.asset?.digest && component !== 'missing') {
        const matches = await installedMatchesRelease(root, tool, release);
        if (matches === true) {
          updateAvailable = false;
          localVersion = remoteVersion;
          try {
            writeThirdpartyEntry(tool.id, { ...local, version: remoteVersion, installed_at: local.installed_at || stampNow(), enabled: local.enabled !== false });
          } catch {}
        } else if (matches === null) {
          updateAvailable = false;
        }
      }
      tools.push({
        id: tool.id,
        name: tool.name,
        description: tool.description,
        repo: tool.owner + '/' + tool.repo,
        url: release.url || `https://github.com/${tool.owner}/${tool.repo}`,
        state: component,
        installed: component !== 'missing',
        localVersion,
        localInstalledAt: local.installed_at || '',
        remoteVersion,
        remotePublished: release.published || '',
        updateAvailable,
        selfUpdate: !!tool.selfUpdate,
        checkFailed: remoteVersion ? '' : explainError(release.error),
        modified: newestBackup(root, tool),
        canWrite: !steamRunning,
      });
    }

    return {
      dir: root,
      steamRunning,
      canWrite: !steamRunning,
      writeReason: steamRunning ? 'Close Steam to install, remove or toggle components.' : '',
      tools,
    };
  }

  async function install(id) {
    const tool = findTool(id);
    const root = await requireRoot();
    await ensureSteamClosed(tool);

    const release = await githubRelease(tool, { force: true });
    if (!release.asset) throw new Error('Sem release instalável para ' + tool.name + ' (' + (release.error || 'sem asset') + ').');

    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'dante-' + tool.id + '-'));
    const deployed = [];
    try {
      const archive = path.join(temp, release.asset.name);
      log('baixando ' + tool.id + ' ' + release.tag);
      await downloadTo(release.asset.url, archive);

      if (release.asset.ext === 'dll' || release.asset.ext === 'so') {
        const dst = path.join(root, tool.files[0]);
        moveAside(dst);
        deployed.push(tool.files[0]);
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        fs.copyFileSync(archive, dst);
      } else {
        const extracted = path.join(temp, 'extracted');
        extractZipTo(archive, extracted);
        const base = payloadRoot(extracted, tool);
        if (!base) throw new Error('O arquivo não contém os arquivos esperados (' + tool.files.join(', ') + ').');
        for (const rel of tool.files) {
          const src = path.join(base, rel);
          if (!fs.existsSync(src)) throw new Error('Release sem ' + rel + '.');
          const dst = path.join(root, rel);
          if (fs.statSync(src).isDirectory()) deployDir(src, dst);
          else deployFile(src, dst);
          deployed.push(rel);
        }
      }

      const missing = tool.installed.filter((rel) => !fs.existsSync(path.join(root, rel)));
      if (missing.length) throw new Error('Instalação incompleta: ' + missing.join(', '));

      runPostInstall(tool, root);
      writeThirdpartyEntry(tool.id, { version: release.tag, installed_at: stampNow(), enabled: true });
      log(tool.id + ' instalado ' + release.tag);
      return { ok: true, message: tool.name + ' ' + release.tag + ' installed.' };
    } catch (e) {
      rollbackDeploy(root, deployed);
      throw e;
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  }

  async function uninstall(id) {
    const tool = findTool(id);
    const root = await requireRoot();
    await ensureSteamClosed(tool);

    const rels = new Set([...tool.files, ...tool.toggle, ...tool.installed]);
    for (const rel of rels) removeDeployed(root, rel);
    writeThirdpartyEntry(tool.id, null);
    log(tool.id + ' removido');
    return { ok: true, message: tool.name + ' removed.' };
  }

  async function toggle(id, enabled) {
    const tool = findTool(id);
    const root = await requireRoot();
    if (await running({ fresh: true }).catch(() => false)) {
      throw new Error('Feche a Steam antes de alternar ' + tool.name + '.');
    }

    for (const rel of tool.toggle) {
      const live = path.join(root, rel);
      const backup = live + '.bak';
      if (enabled) {
        if (fs.existsSync(live)) continue;
        if (!fs.existsSync(backup)) throw new Error(tool.name + ' não está instalado.');
        fs.renameSync(backup, live);
      } else {
        if (!fs.existsSync(live)) continue;
        if (fs.existsSync(backup)) fs.rmSync(backup, { recursive: true, force: true });
        fs.renameSync(live, backup);
      }
    }

    if (enabled) runPostInstall(tool, root);
    const state = readThirdpartyState();
    const entry = state[tool.id] || { version: '', installed_at: stampNow() };
    writeThirdpartyEntry(tool.id, { ...entry, enabled: !!enabled });
    const component = componentState(root, tool.toggle);
    log(tool.id + ' -> ' + component);
    return { ok: true, state: component, message: tool.name + ' ' + (enabled ? 'enabled' : 'disabled') + '.' };
  }

  return { status, install, uninstall, toggle };
}
