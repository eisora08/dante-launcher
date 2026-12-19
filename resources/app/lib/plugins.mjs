// ---------------------------------------------------------------------------
// Plugins — leitura, instalação e alternância dos plugins locais do LumaForge.
// ---------------------------------------------------------------------------
// O proxy carrega tudo que estiver em <LOCALAPPDATA>\LumaForge\plugins cujo
// manifest.json existir e cujo extension-config.json não estiver desligado.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { json, save } from './files.mjs';
import {
  githubRelease,
  downloadTo,
  extractZipTo,
  isNewer,
  readThirdpartyState,
  writeThirdpartyEntry,
  stampNow,
} from './tools.mjs';

// Catálogo mínimo: mesmo sem a pasta, a entrada aparece para poder instalar.
const KNOWN = [
  {
    id: 'steam-store-helper',
    dir: 'steam-store-helper',
    name: 'Steam Store Package Helper',
    description: 'Store detection, manifest downloads and library folder management.',
    owner: 'eisora08',
    repo: 'lumaforge-extensions',
    asset: { contains: 'steam-store-helper', ext: 'zip' },
  },
];

function pluginsDir() {
  if (process.env.LUMA_FORGE_PLUGINS_DIR) return process.env.LUMA_FORGE_PLUGINS_DIR;
  const local = process.env.LOCALAPPDATA;
  if (!local) throw new Error('LOCALAPPDATA não definido');
  return path.join(local, 'LumaForge', 'plugins');
}

function readJson(file) {
  try {
    return json(file, null);
  } catch (e) {
    return { __error: e.message };
  }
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

function findPluginRoot(dir) {
  if (fs.existsSync(path.join(dir, 'manifest.json'))) return dir;
  const walk = (base, depth) => {
    if (depth > 3) return null;
    let entries = [];
    try {
      entries = fs.readdirSync(base, { withFileTypes: true });
    } catch {
      return null;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const next = path.join(base, entry.name);
      if (fs.existsSync(path.join(next, 'manifest.json'))) return next;
      const found = walk(next, depth + 1);
      if (found) return found;
    }
    return null;
  };
  return walk(dir, 0);
}

function describe(dir) {
  const manifestFile = path.join(dir, 'manifest.json');
  const manifest = readJson(manifestFile);
  if (!manifest || manifest.__error) {
    return {
      dir: path.basename(dir),
      id: path.basename(dir),
      error: manifest?.__error || 'manifest.json ausente',
      broken: true,
      installed: true,
      enabled: false,
      active: false,
    };
  }
  const config = readJson(path.join(dir, 'extension-config.json')) || {};
  const featureValues = config.features && typeof config.features === 'object' ? config.features : {};
  const features = Array.isArray(manifest.features)
    ? manifest.features
      .filter((f) => f && typeof f.id === 'string' && f.id)
      .map((f) => ({
        id: f.id,
        label: f.label || f.id,
        description: f.description || '',
        enabled: featureValues[f.id] !== false && f.default !== false,
      }))
    : [];
  const activation = manifest.activation || {};
  const injectScript = activation.injectScript || 'inject.js';
  const hasInject = fs.existsSync(path.join(dir, injectScript));
  const backend = manifest.backend || {};
  const hasBackend = backend.script ? fs.existsSync(path.join(dir, backend.script)) : false;
  const enabled = config.enabled !== false && manifest.enabled !== false;
  const cef = activation.cefInjection === true || activation.cef_injection === true;
  let stat = null;
  try { stat = fs.statSync(manifestFile); } catch {}
  return {
    dir: path.basename(dir),
    id: String(manifest.id || path.basename(dir)),
    name: manifest.displayName || manifest.name || String(manifest.id || path.basename(dir)),
    version: manifest.version || '',
    description: manifest.description || '',
    summary: manifest.summary || '',
    author: manifest.author || '',
    license: manifest.license || '',
    enabled,
    cef,
    active: enabled && cef && hasInject,
    injectScript,
    hasInject,
    backend: backend.script ? { script: backend.script, type: backend.backendType || 'lua', hasScript: hasBackend } : null,
    targetUrl: activation.targetUrl || '',
    runtimeTargetUrl: activation.runtimeTargetUrl || '',
    permissions: Array.isArray(manifest.permissions) ? manifest.permissions.map((p) => p.id).filter(Boolean) : [],
    features,
    modified: stat ? stat.mtime.toISOString() : '',
    installed: true,
    broken: false,
  };
}

function placeholder(known) {
  return {
    id: known.id,
    dir: known.dir,
    name: known.name,
    description: known.description,
    version: '',
    enabled: false,
    active: false,
    cef: false,
    broken: false,
    installed: false,
    hasInject: false,
    backend: null,
    permissions: [],
    targetUrl: '',
    modified: '',
    features: [],
  };
}

export function createPlugins({ log = () => {} } = {}) {
  function root() {
    return pluginsDir();
  }

  async function list() {
    const dir = root();
    const found = new Map();
    if (fs.existsSync(dir)) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const full = path.join(dir, entry.name);
        if (!fs.existsSync(path.join(full, 'manifest.json'))) continue;
        try {
          const plugin = describe(full);
          found.set(full, plugin);
        } catch (e) {
          found.set(full, { dir: entry.name, id: entry.name, name: entry.name, broken: true, installed: true, error: e.message, enabled: false, active: false });
        }
      }
    }

    const out = [];
    for (const known of KNOWN) {
      const dirPath = path.join(dir, known.dir);
      const plugin = [...found.entries()].find(([full]) => path.resolve(full) === path.resolve(dirPath))?.[1];
      out.push(plugin || placeholder(known));
    }
    for (const [full, plugin] of found) {
      if (KNOWN.some((known) => path.resolve(path.join(dir, known.dir)) === path.resolve(full))) continue;
      out.push(plugin);
    }

    // Versão remota só para os conhecidos (um pedido por repo, com cache).
    for (const plugin of out) {
      const known = KNOWN.find((item) => item.id === plugin.id);
      if (!known) continue;
      const release = await githubRelease(known).catch(() => null);
      if (!release) continue;
      plugin.remoteVersion = release.tag || '';
      plugin.updateAvailable = !!(plugin.installed && plugin.version && plugin.remoteVersion &&
        isNewer(plugin.remoteVersion, plugin.version));
    }

    return out.sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }

  function findDir(id) {
    const dir = root();
    if (!fs.existsSync(dir)) throw new Error('Pasta de plugins não encontrada.');
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const full = path.join(dir, entry.name);
      const manifest = readJson(path.join(full, 'manifest.json'));
      if (manifest && !manifest.__error && String(manifest.id || entry.name) === String(id)) {
        return full;
      }
    }
    throw new Error('Plugin não encontrado.');
  }

  function setEnabled(id, enabled) {
    const target = findDir(id);
    const configPath = path.join(target, 'extension-config.json');
    const current = readJson(configPath) || {};
    if (current.__error) throw new Error('extension-config.json inválido: ' + current.__error);
    current.enabled = !!enabled;
    save(configPath, current);
    log('plugin ' + id + ' -> ' + (enabled ? 'ligado' : 'desligado'));
    return describe(target);
  }

  // Per-feature switch: writes `features.<featureId>` in extension-config.json.
  // Only ids declared in the plugin manifest are accepted.
  function setFeature(id, featureId, enabled) {
    const target = findDir(id);
    const manifest = readJson(path.join(target, 'manifest.json'));
    if (!manifest || manifest.__error) throw new Error('manifest.json inválido: ' + (manifest?.__error || 'ausente'));
    const known = Array.isArray(manifest.features)
      ? manifest.features.some((f) => f && String(f.id) === String(featureId))
      : false;
    if (!known) throw new Error('Feature desconhecida: ' + featureId);
    const configPath = path.join(target, 'extension-config.json');
    const current = readJson(configPath) || {};
    if (current.__error) throw new Error('extension-config.json inválido: ' + current.__error);
    if (!current.features || typeof current.features !== 'object') current.features = {};
    current.features[featureId] = !!enabled;
    save(configPath, current);
    log('plugin ' + id + ' feature ' + featureId + ' -> ' + (enabled ? 'ligada' : 'desligada'));
    return describe(target);
  }

  async function install(id) {
    const known = KNOWN.find((item) => item.id === id);
    if (!known) throw new Error('Plugin desconhecido.');
    const dir = root();
    const target = path.join(dir, known.dir);
    if (fs.existsSync(path.join(target, 'manifest.json'))) {
      return { ok: true, alreadyInstalled: true, plugin: describe(target), message: known.name + ' is already installed.' };
    }

    const release = await githubRelease(known, { force: true });
    if (!release.asset) {
      throw new Error('Sem release instalável para ' + known.name + ' (' + (release.error || 'sem asset') + ').');
    }

    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'dante-plugin-'));
    try {
      const archive = path.join(temp, release.asset.name);
      log('baixando plugin ' + known.id + ' ' + release.tag);
      await downloadTo(release.asset.url, archive);
      const extracted = path.join(temp, 'extracted');
      extractZipTo(archive, extracted);
      const base = findPluginRoot(extracted);
      if (!base) throw new Error('O arquivo não contém manifest.json.');

      fs.mkdirSync(dir, { recursive: true });
      // Keep the user's switches across updates: the release zip replaces the
      // whole folder, but extension-config.json holds enabled + features.
      const configPath = path.join(target, 'extension-config.json');
      const preserved = fs.existsSync(configPath) ? fs.readFileSync(configPath, 'utf8') : null;
      if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true });
      copyDir(base, target);

      if (preserved) {
        const nextPath = path.join(target, 'extension-config.json');
        try {
          const prev = JSON.parse(preserved) || {};
          const next = fs.existsSync(nextPath) ? JSON.parse(fs.readFileSync(nextPath, 'utf8')) || {} : {};
          if (prev.enabled !== undefined) next.enabled = prev.enabled;
          if (prev.features && typeof prev.features === 'object') {
            next.features = { ...(next.features || {}), ...prev.features };
          }
          fs.writeFileSync(nextPath, JSON.stringify(next, null, 2));
        } catch {
          fs.writeFileSync(nextPath, preserved);
        }
      }

      if (!fs.existsSync(path.join(target, 'manifest.json'))) {
        throw new Error('Instalação incompleta: manifest.json ausente.');
      }

      writeThirdpartyEntry(known.id, { version: release.tag, installed_at: stampNow(), enabled: true });
      log('plugin instalado ' + known.id + ' ' + release.tag);
      return { ok: true, plugin: describe(target), message: known.name + ' ' + release.tag + ' installed.' };
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  }

  async function uninstall(id) {
    const known = KNOWN.find((item) => item.id === id);
    if (!known) throw new Error('Plugin desconhecido.');
    const target = path.join(root(), known.dir);
    if (!fs.existsSync(target)) throw new Error(known.name + ' is not installed.');
    fs.rmSync(target, { recursive: true, force: true });
    writeThirdpartyEntry(known.id, null);
    log('plugin removido ' + known.id);
    return { ok: true, message: known.name + ' removed.' };
  }

  return { dir: root, list, setEnabled, setFeature, install, uninstall };
}
