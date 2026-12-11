// Índice AppID -> arquivo de progresso dos emuladores de Steam usados por
// repacks (CODEX, RUNE, Goldberg/GSE, OnlineFix, EMPRESS, SKIDROW, LSX...).
// As raízes são os locais públicos onde esses emuladores gravam saves: cada
// subpasta é nomeada pelo AppID do jogo, então dá para saber na hora, ao
// mudar um arquivo, qual jogo é e onde ler o progresso — sem varrer a
// coleção inteira a cada 8 s (o poll continua como reserva no servidor).
import fs from 'node:fs';
import path from 'node:path';

// Raízes observadas (mesmas pastas que a referência lista na tela de
// "Folders (auto-detect achievements)" e que o Hydra documenta).
export function repackerRoots(env = process.env) {
  const pub = env.PUBLIC || (env.SystemDrive ? path.join(env.SystemDrive + '\\', 'Users', 'Public') : '');
  const docs = env.USERPROFILE ? path.join(env.USERPROFILE, 'Documents') : '';
  const spec = [
    [pub, ['Documents', 'Steam', 'CODEX'], 'CODEX'],
    [pub, ['Documents', 'Steam', 'RUNE'], 'RUNE'],
    [pub, ['Documents', 'OnlineFix'], 'OnlineFix'],
    [pub, ['Documents', 'EMPRESS'], 'EMPRESS'],
    [env.APPDATA, ['Goldberg SteamEmu Saves'], 'Goldberg'],
    [env.APPDATA, ['Goldberg UplayEmu Saves'], 'Goldberg Uplay'],
    [env.APPDATA, ['R1 UplayEmu Saves'], 'R1 Uplay'],
    [env.APPDATA, ['GSE Saves'], 'GSE'],
    [env.APPDATA, ['EMPRESS'], 'EMPRESS'],
    [env.APPDATA, ['NemirtingasEpicEmu'], 'Nemirtingas Epic'],
    [env.LOCALAPPDATA, ['anadius', 'LSX emu', 'achievement_watcher'], 'LSX'],
    [env.LOCALAPPDATA, ['anadius', 'LSX emu'], 'LSX'],
    [env.APPDATA, ['Steam', 'CODEX'], 'CODEX (AppData)'],
    [env.APPDATA, ['SmartSteamEmu'], 'SmartSteamEmu'],
    [env.LOCALAPPDATA, ['SKIDROW'], 'SKIDROW'],
    [env.LOCALAPPDATA, ['UniverseLAN'], 'UniverseLAN'],
    [env.APPDATA, ['CreamAPI'], 'CreamAPI'],
    [env.PROGRAMDATA, ['Steam', 'RLD!'], 'RLD!'],
    [env.PROGRAMDATA, ['RLD!'], 'RLD!'],
    [env.PROGRAMDATA, ['Steam', 'Player'], 'Player'],
    [env.PROGRAMDATA, ['Steam', 'dodi'], 'dodi'],
    [docs, ['SKIDROW'], 'SKIDROW (Documents)'],
    [docs, ['Player'], 'Player (Documents)'],
  ];
  const out = [], seen = new Set();
  for (const [base, seg, source] of spec) {
    if (!base) continue;
    const root = path.resolve(base, ...seg), key = root.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({root, source});
  }
  return out;
}

// Arquivos de progresso conhecidos dentro de <raiz>/<appid>/ (mesmos nomes
// que findLocalProgress já lê por jogo; aqui só servem para indexar).
export const REPACKER_PROGRESS_FILES = ['achievements.json', 'achievements.ini', 'Achievements.ini', 'user_stats.ini', 'achiev.ini', 'CreamAPI.Achievements.cfg', 'achievement', 'stats/achievements.json', 'stats/achievements.ini', 'Stats/Achievements.ini', 'SteamData/user_stats.ini', 'SteamEmu/UserStats/achievements.ini', 'User/achievements.ini'];

const isFile = f => { try { return fs.statSync(f).isFile(); } catch { return false; } };

// Mapa appid (string) -> arquivos de progresso existentes. Leitura de
// 1 nível por raiz: as subpastas são AppIDs.
export function buildRepackerIndex(env = process.env, roots = repackerRoots(env)) {
  const index = new Map();
  for (const {root} of roots) {
    let entries;
    try { entries = fs.readdirSync(root, {withFileTypes: true}); } catch { continue; }
    for (const e of entries) {
      if (!e.isDirectory() || !/^\d+$/.test(e.name)) continue;
      const dir = path.join(root, e.name), files = [];
      for (const name of REPACKER_PROGRESS_FILES) {
        const f = path.join(dir, ...name.split('/'));
        if (isFile(f)) files.push(f);
      }
      if (files.length) {
        const list = index.get(e.name) || [];
        list.push(...files);
        const seen = new Set();
        index.set(e.name, list.filter(f => { const k = path.resolve(f).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }));
      }
    }
  }
  return index;
}

export function appIdFromChangedPath(root, file) {
  if (!file) return null;
  const rel = path.relative(root, path.resolve(root, String(file)));
  const first = rel.split(path.sep)[0];
  return /^\d+$/.test(first || '') ? first : null;
}

export class RepackerWatcher {
  constructor({onChange, env = process.env, debounceMs = 300, rescanMs = 60000, log = null} = {}) {
    Object.assign(this, {onChange, env, debounceMs, rescanMs, log});
    this.watchers = new Map();
    this.timers = new Map();
    this.roots = repackerRoots(env);
    this._index = null;
    this._rescan = null;
    this.started = false;
  }
  index() { return this._index ||= buildRepackerIndex(this.env, this.roots); }
  refreshIndex() { this._index = buildRepackerIndex(this.env, this.roots); return this._index; }
  start() {
    if (this.started) return;
    this.started = true;
    this._attachAll();
    const idx = this.index();
    let files = 0;
    for (const list of idx.values()) files += list.length;
    try { this.log?.(`repacker: índice com ${idx.size} AppID(s), ${files} arquivo(s) de progresso.`); } catch {}
    if (this.rescanMs > 0) {
      this._rescan = setInterval(() => { this._attachAll(); this.refreshIndex(); }, this.rescanMs);
      this._rescan.unref?.();
    }
  }
  _attachAll() {
    for (const {root, source} of this.roots) {
      const key = root.toLowerCase();
      if (this.watchers.has(key)) continue;
      let st;
      try { st = fs.statSync(root); } catch { continue; }
      if (!st.isDirectory()) continue;
      try {
        const w = fs.watch(root, {recursive: process.platform === 'win32'}, (_ev, file) => this._changed(root, file));
        w.unref?.();
        w.on('error', () => { try { w.close(); } catch {} this.watchers.delete(key); });
        this.watchers.set(key, w);
      } catch { /* raiz sem permissão/temporária: o rescan tenta de novo */ }
    }
  }
  _changed(root, file) {
    const appid = appIdFromChangedPath(root, file);
    if (!appid) return;
    const key = root + '|' + appid;
    clearTimeout(this.timers.get(key));
    const timer = setTimeout(() => {
      this.timers.delete(key);
      this.refreshIndex();
      try { this.onChange?.(appid, file ? path.resolve(root, String(file)) : null); } catch {}
    }, this.debounceMs);
    timer.unref?.();
    this.timers.set(key, timer);
  }
  close() {
    this.started = false;
    if (this._rescan) clearInterval(this._rescan);
    this._rescan = null;
    for (const w of this.watchers.values()) { try { w.close(); } catch {} }
    this.watchers.clear();
    for (const t of this.timers.values()) clearTimeout(t);
    this.timers.clear();
  }
}

// Watch directo de archivos de progreso ya conocidos (p. ej. el
// user_stats.ini de un Tenoki dentro del árbol del juego, que no vive en
// ninguna raíz fija por AppID). Observa la carpeta padre de cada archivo;
// al cambiar, avisa con debounce corto para re-leer ese juego al instante.
export class ProgressFileWatcher {
  constructor({onFile, debounceMs = 300, log = null} = {}) {
    Object.assign(this, {onFile, debounceMs, log});
    this.files = new Set();
    this.dirWatchers = new Map();
    this.timers = new Map();
  }
  setFiles(files) {
    const next = new Set([...files].filter(Boolean).map(f => path.resolve(f)));
    const dirs = new Set([...next].map(f => path.dirname(f)));
    for (const [dir, w] of [...this.dirWatchers]) {
      if (!dirs.has(dir)) { try { w.close(); } catch {} this.dirWatchers.delete(dir); }
    }
    for (const dir of dirs) {
      if (this.dirWatchers.has(dir)) continue;
      try {
        const w = fs.watch(dir, (_ev, file) => this._changed(dir, file));
        w.unref?.();
        w.on('error', () => { try { w.close(); } catch {} this.dirWatchers.delete(dir); });
        this.dirWatchers.set(dir, w);
      } catch {}
    }
    this.files = next;
  }
  _changed(dir, file) {
    if (!file) return;
    const full = path.resolve(dir, String(file));
    if (!this.files.has(full)) return;
    clearTimeout(this.timers.get(full));
    const timer = setTimeout(() => {
      this.timers.delete(full);
      try { this.onFile?.(full); } catch {}
    }, this.debounceMs);
    timer.unref?.();
    this.timers.set(full, timer);
  }
  close() {
    for (const w of this.dirWatchers.values()) { try { w.close(); } catch {} }
    this.dirWatchers.clear();
    for (const t of this.timers.values()) clearTimeout(t);
    this.timers.clear();
  }
}
