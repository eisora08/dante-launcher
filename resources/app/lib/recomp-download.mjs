// ---------------------------------------------------------------------------
// Recomp downloads — GitHub release lookup, streaming download and ZIP extract
// ---------------------------------------------------------------------------
// RecompLauncher's catalog carries no download URL: each entry points at a
// GitHub repository. We resolve its latest release, install the Windows build
// under a configurable folder and let Dante Launcher import the executable.
import fs from 'node:fs';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createInflateRaw } from 'node:zlib';
import { execFile } from 'node:child_process';
import { atomic, json } from './files.mjs';
import { zipEntries } from './zip.mjs';

const UA = 'DanteLauncher/1.0 (+https://github.com/eisora08/dante-launcher)';
const RELEASE_TTL = 6 * 60 * 60 * 1000;
const RELEASE_FLOOR = 60 * 1000;

const IGNORE_EXE = /unins|setup|install|vcredist|vc_redist|directx|dxsetup|dotnet|crashpad|crashhandler|crashreport|crashuploader|updater|update|launcher_server|redist/i;
const IGNORE_DIR = /(^|[\\/])(_?commonredist|redist|directx|dotnet|vcredist|__installer)([\\/]|$)/i;

function explain(status) {
  if (status === 404) return 'repository not public or not found';
  if (status === 403 || status === 429) return 'GitHub rate limit';
  return 'GitHub HTTP ' + status;
}

function safeRel(name) {
  const rel = String(name || '').replace(/\\/g, '/').replace(/^\/+/, '');
  const parts = rel.split('/').filter((part) => part && part !== '.');
  if (!parts.length || parts.some((part) => part === '..') || /^[a-zA-Z]:/.test(rel)) return '';
  return parts.join('/');
}

export function pickWindowsAsset(assets) {
  const list = (assets || []).filter((a) => a && a.name && !/\.(sig|sha256|sha512|md5|txt)$/i.test(a.name));
  const zips = list.filter((a) => /\.zip$/i.test(a.name) && !/source|debug|symbols/i.test(a.name));
  const winZip = zips.filter((a) => /windows|win64|win32|win-x64|x64-win|_win\b|-win\b/i.test(a.name));
  if (winZip.length) return { asset: winZip.sort((a, b) => b.size - a.size)[0], kind: 'zip' };
  if (zips.length) return { asset: zips.sort((a, b) => b.size - a.size)[0], kind: 'zip' };
  const exes = list.filter((a) => /\.exe$/i.test(a.name));
  if (exes.length) {
    const win = exes.filter((a) => /windows|win64|win32|win-x64|x64-win|_win\b|-win\b/i.test(a.name));
    const asset = (win.length ? win : exes).sort((a, b) => b.size - a.size)[0];
    return { asset, kind: /setup|install/i.test(asset.name) ? 'installer' : 'exe' };
  }
  return { asset: null, kind: '' };
}

function pruneRelease(raw) {
  return {
    tag: raw.tag_name || '',
    name: raw.name || raw.tag_name || '',
    published: raw.published_at || '',
    body: String(raw.body || '').slice(0, 4000),
    assets: (raw.assets || []).map((a) => ({
      name: a.name,
      size: Number(a.size) || 0,
      url: a.browser_download_url,
    })),
  };
}

// Tiny, safe Markdown subset for GitHub release notes: paragraphs, lists,
// bold, inline code and https links. Everything is escaped first, so the
// result can be injected into the Steam page as trusted local HTML.
export function releaseNotesHtml(md, limit = 6000) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const inline = (s) =>
    esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
      .replace(/(^|[\s(])(https:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noreferrer">$2</a>');
  const out = [];
  let list = '';
  const closeList = () => {
    if (list) {
      out.push(list === 'ol' ? '</ol>' : '</ul>');
      list = '';
    }
  };
  let inCode = false, codeBuf = [], tableRows = null, quoteBuf = null;
  const flushTable = () => {
    if (!tableRows || !tableRows.length) return;
    const cols = Math.max(...tableRows.map((r) => r.length));
    const cell = (tag, txt) => '<' + tag + '>' + inline(txt || '') + '</' + tag + '>';
    let html = '<table>';
    tableRows.forEach((row, i) => {
      html += '<tr>' + Array.from({ length: cols }, (_, c) => cell(i === 0 ? 'th' : 'td', row[c] || '')).join('') + '</tr>';
    });
    out.push(html + '</table>');
    tableRows = null;
  };
  const flushQuote = () => {
    if (quoteBuf && quoteBuf.length) out.push('<blockquote><p>' + inline(quoteBuf.join(' ')) + '</p></blockquote>');
    quoteBuf = null;
  };
  for (const raw of String(md || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (/^```/.test(line)) {
      if (inCode) { out.push('<pre><code>' + esc(codeBuf.join('\n')) + '</code></pre>'); codeBuf = []; inCode = false; }
      else { closeList(); flushTable(); flushQuote(); inCode = true; }
      continue;
    }
    if (inCode) { codeBuf.push(raw); continue; }
    if (/^\|.*\|$/.test(line)) {
      closeList(); flushQuote();
      const cells = line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      (tableRows || (tableRows = [])).push(cells);
      continue;
    }
    flushTable();
    if (/^>/.test(line)) {
      closeList();
      (quoteBuf || (quoteBuf = [])).push(line.replace(/^>\s?/, ''));
      continue;
    }
    flushQuote();
    if (!line) {
      closeList();
      continue;
    }
    // HTML comments and image/badge lines carry no text worth showing.
    if (/^<!--/.test(line) || /^\[?!\[/.test(line)) continue;
    // Raw HTML and markdown images are common in release notes: keep the text
    // around them, drop the markup itself.
    const clean = line
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim();
    if (!clean) continue;
    if (/^#{1,6}\s+/.test(clean)) {
      closeList();
      out.push('<div class="rel-h">' + inline(clean.replace(/^#{1,6}\s+/, '')) + '</div>');
      continue;
    }
    if (/^[-*+]\s+/.test(clean)) {
      if (list !== 'ul') {
        closeList();
        out.push('<ul>');
        list = 'ul';
      }
      out.push('<li>' + inline(clean.replace(/^[-*+]\s+/, '')) + '</li>');
      continue;
    }
    if (/^\d+[.)]\s+/.test(clean)) {
      if (list !== 'ol') {
        closeList();
        out.push('<ol>');
        list = 'ol';
      }
      out.push('<li>' + inline(clean.replace(/^\d+[.)]\s+/, '')) + '</li>');
      continue;
    }
    closeList();
    out.push('<p>' + inline(clean) + '</p>');
  }
  closeList();
  flushTable();
  flushQuote();
  return out.join('').slice(0, limit);
}

// Some Recomp releases ship a Windows installer instead of a ZIP/portable exe
// (e.g. WiiCompiled-Setup.exe). Detect the installer family from markers in
// the binary and run it silently into the staging dir when a known silent
// convention exists; otherwise report manual instead of guessing.
async function runInstallerSilent(setupPath, destDir, signal) {
  let latin = '', utf16 = '', headBuf = null;
  try {
    const fd = fs.openSync(setupPath, 'r');
    const size = fs.fstatSync(fd).size;
    headBuf = Buffer.alloc(Math.min(size, 16 * 1024 * 1024));
    fs.readSync(fd, headBuf, 0, headBuf.length, 0);
    fs.closeSync(fd);
    latin = headBuf.toString('latin1');
    utf16 = headBuf.toString('utf16le');
  } catch {}
  const has = (s) => latin.includes(s) || utf16.includes(s);
  let args = null;
  if (has('Nullsoft')) args = ['/S', '/D=' + destDir];
  else if (has('Inno Setup')) args = ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/DIR=' + destDir];
  else if (has('--install-dir') && has('--game')) args = ['--silent', '--progress-json', '--install-dir', destDir];
  if (!args && headBuf && headBuf.length > 0x40) {
    // No family markers (compressed bundles hide them): a console-subsystem
    // installer is CLI-driven by design, so try the common silent convention
    // and surface whatever it answers instead of guessing GUI flags.
    try {
      const peOff = headBuf.readUInt32LE(0x3c);
      if (headBuf.readUInt16LE(peOff + 24 + 68) === 3) args = ['--silent', '--progress-json', '--install-dir', destDir];
    } catch {}
  }
  if (!args) return { ok: false, manual: true, tail: '' };
  try {
    const { stdout, stderr } = await new Promise((resolve, reject) => {
      execFile(setupPath, args, { windowsHide: true, signal, timeout: 20 * 60 * 1000, maxBuffer: 4 * 1024 * 1024 }, (e, stdout, stderr) => {
        if (e) { e.stdout = stdout; e.stderr = stderr; reject(e); } else resolve({ stdout, stderr });
      });
    });
    return { ok: true, manual: false, tail: String(stdout || stderr || '').trim().split(/\r?\n/).filter(Boolean).pop() || '' };
  } catch (e) {
    if (signal?.aborted) throw e;
    const fromOut = [String(e.stdout || ''), String(e.stderr || '')].join('\n').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    let tail = '';
    for (const l of fromOut) { try { const j = JSON.parse(l); const mm = j.error || j.message; if (mm) tail = String(mm); } catch {} }
    if (!tail) {
      const clean = fromOut.filter((s) => !/^at\s/.test(s) && !/\.cs:\d+/.test(s));
      const fromMsg = String(e.message || '').split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('Command failed'));
      const lines = clean.length ? clean : fromMsg;
      tail = (lines[lines.length - 1] || '').replace(/^error:\s*/i, '');
    }
    return { ok: false, manual: false, tail };
  }
}

export function createRecompDownloads({ dataDir, recomp, log = () => {} }) {
  const stateFile = path.join(dataDir, 'recomp.json');
  const cacheFile = path.join(dataDir, 'cache', 'recomp', 'releases.json');

  let state = json(stateFile, null);
  if (!state || typeof state !== 'object') state = { root: '', installed: {} };
  if (!state.installed || typeof state.installed !== 'object') state.installed = {};
  // Data-dir migration (Taiga Launcher -> Dante Launcher): a root saved as the
  // old default absolute path follows the folder, and installed records under
  // the old data dir are rebased. Custom roots elsewhere are untouched.
  if (path.basename(dataDir) === 'Dante Launcher') {
    const legacyBase = path.join(path.dirname(dataDir), 'Taiga Launcher');
    const legacyDefault = path.join(legacyBase, 'recomp', 'games');
    let rebasedAny = false;
    const rebase = (p) => {
      if (typeof p !== 'string' || !p) return p;
      const r = path.resolve(p);
      if (r === legacyBase || r.startsWith(legacyBase + path.sep)) { rebasedAny = true; return path.join(dataDir, path.relative(legacyBase, r)); }
      return p;
    };
    const rebaseDeep = (v) => {
      if (typeof v === 'string') return rebase(v);
      if (Array.isArray(v)) return v.map(rebaseDeep);
      if (v && typeof v === 'object') { for (const k of Object.keys(v)) v[k] = rebaseDeep(v[k]); }
      return v;
    };
    if (state.root && path.resolve(state.root) === path.resolve(legacyDefault)) { state.root = ''; rebasedAny = true; }
    for (const rec of Object.values(state.installed)) rebaseDeep(rec);
    if (rebasedAny) { try { persist(); } catch {} }
  }
  let releases = json(cacheFile, null);
  if (!releases || typeof releases !== 'object') releases = {};

  const jobs = new Map(); // appId -> job
  const controllers = new Map();

  function persist() {
    atomic(stateFile, JSON.stringify(state));
  }

  function defaultRoot() {
    return path.join(dataDir, 'recomp', 'games');
  }

  function root() {
    return state.root || defaultRoot();
  }

  function setRoot(value) {
    const dir = String(value || '').trim();
    if (!dir || !path.isAbsolute(dir)) throw new Error('Escolha uma pasta absoluta para as builds.');
    fs.mkdirSync(dir, { recursive: true });
    state.root = dir;
    persist();
    log('recomp: pasta ' + dir);
    return dir;
  }

  // Repo ref: GitHub is "<owner>/<repo>"; self-hosted Forgejo/Gitea builds
  // (Longshot, Hookshot, Rekarina, Triforce) use "<host>/<owner>/<repo>".
  // The forge releases API mirrors GitHub's shape (tag_name, assets with
  // browser_download_url), so both kinds share pruneRelease/pickWindowsAsset.
  function parseRepoRef(repo) {
    const parts = String(repo || '').trim().split('/').filter(Boolean);
    if (parts.length === 2 && /^[\w.-]+$/.test(parts[0]) && /^[\w.-]+$/.test(parts[1])) return { kind: 'github', owner: parts[0], repo: parts[1] };
    if (parts.length === 3 && /^[a-z0-9.-]+$/i.test(parts[0]) && parts[0].includes('.') && /^[\w.-]+$/.test(parts[1]) && /^[\w.-]+$/.test(parts[2])) return { kind: 'forge', host: parts[0], owner: parts[1], repo: parts[2] };
    return null;
  }

  async function release(app, { force = false } = {}) {
    const repo = String(app?.repo || '').trim();
    const ref = parseRepoRef(repo);
    if (!ref) throw new Error('Repositório Recomp inválido.');
    const cached = releases[repo];
    if (cached && !force && Date.now() - cached.at < RELEASE_TTL) return cached.release;
    if (cached && Date.now() - cached.at < RELEASE_FLOOR) return cached.release;
    try {
      let rawRelease = null;
      let etag = '';
      if (ref.kind === 'forge') {
        const res = await fetch(`https://${ref.host}/api/v1/repos/${ref.owner}/${ref.repo}/releases?limit=10`, {
          headers: { 'User-Agent': UA, ...(cached?.etag ? { 'If-None-Match': cached.etag } : {}) },
          signal: AbortSignal.timeout(20000),
        });
        if (res.status === 304 && cached) {
          cached.at = Date.now();
          atomic(cacheFile, JSON.stringify(releases));
          return cached.release;
        }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const list = await res.json();
        rawRelease = (Array.isArray(list) ? list : []).find((r) => r && !r.draft && !r.prerelease) || (Array.isArray(list) ? list[0] : null);
        etag = res.headers.get('etag') || '';
        if (!rawRelease) throw new Error('release has no downloadable assets');
      } else {
        // Their server-side proxy caches GitHub releases for everyone
        // (same as the official launcher reads): try it first, fall back
        // to api.github.com direct when it cannot be reached.
        let list = null;
        try {
          const px = await fetch('https://recomplauncher.com/api/gh.php?repo=' + encodeURIComponent(ref.owner + '/' + ref.repo), {
            headers: { 'User-Agent': UA, Accept: 'application/json', ...(cached?.etag ? { 'If-None-Match': cached.etag } : {}) },
            signal: AbortSignal.timeout(20000),
          });
          if (px.status === 304 && cached) {
            cached.at = Date.now();
            atomic(cacheFile, JSON.stringify(releases));
            return cached.release;
          }
          if (px.ok) {
            list = await px.json();
            etag = px.headers.get('etag') || '';
          }
        } catch (_) { /* fall through to direct GitHub */ }
        if (Array.isArray(list) && list.length) {
          rawRelease = list.find((r) => r && !r.draft && !r.prerelease) || list[0];
        } else {
          let res = null;
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              res = await fetch('https://api.github.com/repos/' + ref.owner + '/' + ref.repo + '/releases/latest', {
                headers: {
                  'User-Agent': UA,
                  Accept: 'application/vnd.github+json',
                  ...(cached?.etag ? { 'If-None-Match': cached.etag } : {}),
                },
                signal: AbortSignal.timeout(20000),
              });
              break;
            } catch (e) {
              if (attempt === 2) throw new Error('GitHub unreachable (' + (e.cause?.code || e.message) + ')');
              await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
            }
          }
          if (res.status === 304 && cached) {
            cached.at = Date.now();
            atomic(cacheFile, JSON.stringify(releases));
            return cached.release;
          }
          if (!res.ok) throw new Error(explain(res.status));
          rawRelease = await res.json();
          etag = res.headers.get('etag') || '';
        }
      }
      const release = pruneRelease(rawRelease);
      if (!release.assets.length) throw new Error('release has no downloadable assets');
      releases[repo] = { at: Date.now(), etag, release };
      atomic(cacheFile, JSON.stringify(releases));
      return release;
    } catch (e) {
      if (cached) {
        log('recomp: release em cache para ' + repo + ' (' + e.message + ')');
        return cached.release;
      }
      throw e;
    }
  }

  // Last N releases for the "What's New" history shown inside Steam.
  // Same ETag cache pattern as release(), stored under a "<repo>#history" key
  // so both lookups share the cache file without overwriting each other.
  async function history(app, limit = 5) {
    const repo = String(app?.repo || '').trim();
    const ref = parseRepoRef(repo);
    if (!ref) throw new Error('Repositório Recomp inválido.');
    const count = Math.max(1, Math.min(10, Number(limit) || 5));
    const key = repo + '#history';
    // The cached entries keep the raw body only: the HTML is derived on every
    // read, so tweaks to the converter apply without waiting for the TTL.
    const decorate = (list) => (list || []).map((r) => ({ ...r, html: releaseNotesHtml(r.body || '') }));
    const cached = releases[key];
    if (cached && Date.now() - cached.at < RELEASE_TTL) return decorate(cached.releases);
    if (cached && Date.now() - cached.at < RELEASE_FLOOR) return decorate(cached.releases);
    try {
      const url = ref.kind === 'forge'
        ? `https://${ref.host}/api/v1/repos/${ref.owner}/${ref.repo}/releases?limit=${count}`
        : 'https://api.github.com/repos/' + ref.owner + '/' + ref.repo + '/releases?per_page=' + count;
      let rawList = null;
      let etag = '';
      if (ref.kind === 'github') {
        // Server-side cached releases (same proxy as release()); the list
        // it returns is already the newest releases in GitHub's shape.
        try {
          const px = await fetch('https://recomplauncher.com/api/gh.php?repo=' + encodeURIComponent(ref.owner + '/' + ref.repo), {
            headers: { 'User-Agent': UA, Accept: 'application/json', ...(cached?.etag ? { 'If-None-Match': cached.etag } : {}) },
            signal: AbortSignal.timeout(20000),
          });
          if (px.status === 304 && cached) {
            cached.at = Date.now();
            atomic(cacheFile, JSON.stringify(releases));
            return decorate(cached.releases);
          }
          if (px.ok) {
            rawList = await px.json();
            etag = px.headers.get('etag') || '';
          }
        } catch (_) { /* fall through to direct GitHub */ }
      }
      if (!Array.isArray(rawList)) {
        let res = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            res = await fetch(url, {
              headers: {
                'User-Agent': UA,
                Accept: 'application/vnd.github+json',
                ...(cached?.etag ? { 'If-None-Match': cached.etag } : {}),
              },
              signal: AbortSignal.timeout(20000),
            });
            break;
          } catch (e) {
            if (attempt === 2) throw new Error('GitHub unreachable (' + (e.cause?.code || e.message) + ')');
            await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
          }
        }
        if (res.status === 304 && cached) {
          cached.at = Date.now();
          atomic(cacheFile, JSON.stringify(releases));
          return decorate(cached.releases);
        }
        if (!res.ok) throw new Error(explain(res.status));
        rawList = await res.json();
        etag = res.headers.get('etag') || '';
      }
      const list = (Array.isArray(rawList) ? rawList : [])
        .filter((r) => r && !r.draft)
        .slice(0, count)
        .map((r) => ({
          ...pruneRelease(r),
          url: r.html_url || '',
          prerelease: !!r.prerelease,
        }));
      releases[key] = { at: Date.now(), etag, releases: list };
      atomic(cacheFile, JSON.stringify(releases));
      return decorate(list);
    } catch (e) {
      if (cached) {
        log('recomp: histórico em cache para ' + repo + ' (' + e.message + ')');
        return decorate(cached.releases);
      }
      throw e;
    }
  }

  async function resolve(app) {
    const releaseInfo = await release(app);
    const picked = pickWindowsAsset(releaseInfo.assets);
    return {
      repo: app.repo,
      tag: releaseInfo.tag,
      name: releaseInfo.name,
      published: releaseInfo.published,
      body: releaseInfo.body,
      assets: releaseInfo.assets.map((a) => ({ name: a.name, size: a.size })),
      asset: picked.asset
        ? { name: picked.asset.name, size: picked.asset.size, kind: picked.kind, url: picked.asset.url }
        : null,
      message: picked.asset ? '' : 'This project has no Windows build in its latest release.',
    };
  }

  function publicJob(job) {
    return {
      appId: job.appId,
      status: job.status,
      phase: job.phase,
      percent: job.percent,
      received: job.received,
      total: job.total,
      message: job.message || '',
      error: job.error || '',
      asset: job.asset ? job.asset.name : '',
      dir: job.dir || '',
      exe: job.exe || '',
      exes: job.exes || [],
    };
  }

  function touch(job) {
    job.updatedAt = Date.now();
  }

  async function downloadFile(url, dest, job, signal, resume = false) {
    let last = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const existing = resume && fs.existsSync(dest) ? fs.statSync(dest).size : 0;
        const headers = { 'User-Agent': UA };
        if (existing > 0) headers.Range = 'bytes=' + existing + '-';
        const res = await fetch(url, { headers, redirect: 'follow', signal });
        if (res.status === 416 && existing > 0) return; // range already complete
        if (!res.ok) throw new Error('Download HTTP ' + res.status);
        if (!res.body) throw new Error('Download vazio.');
        const resumed = res.status === 206 && existing > 0;
        const total = (resumed ? existing : 0) + (Number(res.headers.get('content-length')) || 0) || job.total || 0;
        job.total = total;
        job.received = resumed ? existing : 0;
        job.percent = total ? Math.min(78, Math.round((job.received / total) * 78)) : 0;
        job.phase = 'downloading';
        touch(job);
        const counter = new Transform({
          transform(chunk, enc, cb) {
            job.received += chunk.length;
            job.percent = total ? Math.min(78, Math.round((job.received / total) * 78)) : 0;
            touch(job);
            cb(null, chunk);
          },
        });
        await pipeline(Readable.fromWeb(res.body), counter, fs.createWriteStream(dest, { flags: resumed ? 'a' : 'w' }), { signal });
        return;
      } catch (e) {
        if (signal.aborted) {
          try { job.received = fs.existsSync(dest) ? fs.statSync(dest).size : job.received; } catch {}
          throw new Error('cancelled');
        }
        last = e;
        if (attempt < 2) await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
      }
    }
    throw new Error('Download failed (' + (last?.cause?.code || last?.message || 'network') + ')');
  }

  async function extractZip(zipFile, dest, job, signal) {
    const entries = zipEntries(zipFile);
    job.phase = 'extracting';
    touch(job);
    let done = 0;
    for (const entry of entries) {
      if (signal.aborted) throw new Error('cancelled');
      const rel = safeRel(entry.name);
      if (!rel) continue;
      if (IGNORE_DIR.test(rel)) {
        done += 1;
        continue;
      }
      const target = path.join(dest, ...rel.split('/'));
      fs.mkdirSync(path.dirname(target), { recursive: true });
      const fd = fs.openSync(zipFile, 'r');
      let start;
      try {
        const head = Buffer.alloc(30);
        fs.readSync(fd, head, 0, 30, entry.local);
        if (head.readUInt32LE(0) !== 0x04034b50) throw new Error('ZIP inválido.');
        start = entry.local + 30 + head.readUInt16LE(26) + head.readUInt16LE(28);
      } finally {
        fs.closeSync(fd);
      }
      if (!entry.packed) {
        fs.writeFileSync(target, '');
      } else {
        const source = fs.createReadStream(zipFile, { start, end: start + entry.packed - 1 });
        const out = fs.createWriteStream(target);
        if (entry.method === 0) await pipeline(source, out, { signal });
        else if (entry.method === 8) await pipeline(source, createInflateRaw(), out, { signal });
        else throw new Error('Método de compressão ZIP não suportado.');
      }
      done += 1;
      job.percent = 78 + Math.round((done / entries.length) * 20);
      touch(job);
    }
  }

  function walkExes(rootDir) {
    const out = [];
    const walk = (dir, depth) => {
      if (depth > 5) return;
      let list;
      try {
        list = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const item of list) {
        const full = path.join(dir, item.name);
        if (item.isDirectory()) {
          if (/^(node_modules|\.git|__macosx)$/i.test(item.name)) continue;
          walk(full, depth + 1);
        } else if (/\.exe$/i.test(item.name) && !IGNORE_EXE.test(item.name)) {
          try {
            const size = fs.statSync(full).size;
            if (size > 20 * 1024) out.push({ path: full, size });
          } catch {}
        }
      }
    };
    walk(rootDir, 0);
    return out.sort((a, b) => b.size - a.size);
  }

  function chooseExe(exes, app) {
    if (!exes.length) return '';
    const words = [app?.game, app?.name].filter(Boolean).map((s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')).filter((s) => s.length > 4);
    const named = exes.find((exe) => {
      const base = path.basename(exe.path).toLowerCase().replace(/[^a-z0-9]/g, '');
      return words.some((word) => base.includes(word.slice(0, 12)) || word.includes(base.slice(0, 12)));
    });
    return (named || exes[0]).path;
  }

  function start(app, opts = {}) {
    if (!app?.id) throw new Error('Build Recomp inválida.');
    const running = jobs.get(app.id);
    if (running && ['resolving', 'downloading', 'extracting'].includes(running.status)) return publicJob(running);
    const wasPaused = running && running.status === 'paused';
    const job = {
      appId: app.id,
      status: 'resolving',
      phase: 'release',
      percent: 0,
      received: 0,
      total: 0,
      message: '',
      error: '',
      dir: '',
      exe: '',
      exes: [],
      asset: null,
      paused: false,
      updatedAt: Date.now(),
    };
    jobs.set(app.id, job);
    const controller = new AbortController();
    controllers.set(app.id, controller);
    const signal = controller.signal;
    const installRoot = opts.dir && path.isAbsolute(opts.dir) ? opts.dir : root();
    const target = path.join(installRoot, String(app.id).replace(/[^\w.-]+/g, '_'));

    (async () => {
      const work = path.join(path.dirname(target), '.' + path.basename(target) + '.download');
      // Kept on the job so cancel() can drop a paused download's partial files
      // (a paused job no longer has a controller to abort).
      job.work = work;
      let archive = '';
      try {
        const info = await resolve(app);
        if (signal.aborted) throw new Error('cancelled');
        if (!info.asset) throw new Error(info.message || 'No Windows build found.');
        job.asset = info.asset;
        job.total = info.asset.size || 0;
        job.message = info.tag ? 'Release ' + info.tag : '';
        job.status = 'downloading';
        touch(job);
        archive = path.join(work, info.asset.name.replace(/[^\w.-]+/g, '_'));
        const resumable = wasPaused && fs.existsSync(archive) && fs.statSync(archive).size > 0 && (!info.asset.size || fs.statSync(archive).size < info.asset.size);
        if (!resumable) fs.rmSync(work, { recursive: true, force: true });
        fs.mkdirSync(work, { recursive: true });
        if (resumable) { job.received = fs.statSync(archive).size; job.percent = job.total ? Math.min(78, Math.round((job.received / job.total) * 78)) : 0; }

        if (!info.asset.url) throw new Error('Download URL missing.');
        await downloadFile(info.asset.url, archive, job, signal, resumable);
        if (signal.aborted) throw new Error('cancelled');

        // Extract next to the old build and only swap once the new files are
        // complete: a failed update keeps the previous installation usable.
        const staging = path.join(work, 'extracted');
        fs.mkdirSync(staging, { recursive: true });
        if (info.asset.kind === 'installer') {
          const setupName = info.asset.name.replace(/[^\w.-]+/g, '_');
          const setupInStaging = path.join(staging, setupName);
          fs.copyFileSync(archive, setupInStaging);
          const run = await runInstallerSilent(setupInStaging, staging, signal);
          if (!run.ok) {
            try { fs.mkdirSync(target, { recursive: true }); fs.copyFileSync(setupInStaging, path.join(target, setupName)); } catch {}
            throw new Error(run.manual
              ? 'This release ships an installer (' + info.asset.name + ') with no known silent mode. It was left in ' + target + ' to run manually.'
              : 'The installer (' + info.asset.name + ') could not finish silently' + (run.tail ? ': ' + run.tail : '') + '. It was left in ' + target + ' to run manually.');
          }
        } else if (info.asset.kind === 'exe') {
          const out = path.join(staging, info.asset.name.replace(/[^\w.-]+/g, '_'));
          fs.copyFileSync(archive, out);
        } else {
          await extractZip(archive, staging, job, signal);
        }
        if (!chooseExe(walkExes(staging), app)) throw new Error('No executable found in the downloaded build.');

        const backup = path.join(work, 'previous');
        if (fs.existsSync(target)) fs.renameSync(target, backup);
        try {
          fs.renameSync(staging, target);
        } catch (e) {
          if (fs.existsSync(backup) && !fs.existsSync(target)) fs.renameSync(backup, target);
          throw e;
        }
        job.exes = walkExes(target);
        job.exe = chooseExe(job.exes, app);
        job.dir = path.dirname(job.exe);
        job.percent = 100;
        job.phase = 'done';
        job.status = 'done';
        state.installed[app.id] = {
          appId: app.id,
          name: app.name,
          game: app.game || '',
          version: (info.tag || '').replace(/^v/i, '') || app.version || '',
          dir: job.dir,
          root: target,
          exe: job.exe,
          exes: job.exes.map((e) => e.path),
          asset: info.asset.name,
          tag: info.tag || '',
          at: new Date().toISOString(),
        };
        persist();
        log('recomp: ' + app.id + ' instalado em ' + job.dir);
      } catch (e) {
        if (signal.aborted && job.paused) {
          job.status = 'paused';
          job.phase = 'paused';
          job.message = 'Paused.';
        } else if (signal.aborted || e.message === 'cancelled') {
          job.status = 'cancelled';
          job.phase = 'cancelled';
          job.message = 'Cancelled.';
        } else {
          job.status = 'error';
          job.phase = 'error';
          job.error = e.message;
        }
      } finally {
        controllers.delete(app.id);
        // The new build is staged inside `work` until it is complete, so a
        // cancel or error never removes the currently installed files.
        // A paused download keeps `work` so the next start can resume it.
        if (job.status !== 'paused') {
          try {
            fs.rmSync(work, { recursive: true, force: true });
          } catch {}
        }
        touch(job);
      }
    })();

    return publicJob(job);
  }

  function cancel(appId) {
    const job = jobs.get(appId);
    if (!job) return { cancelled: false };
    const wasPaused = job.status === 'paused';
    job.paused = false;
    const controller = controllers.get(appId);
    if (controller) { controller.abort(); return { cancelled: true }; }
    // A paused job was aborted when it paused and its controller is gone, so
    // there is nothing left to abort: mark it cancelled and drop the partial
    // download, otherwise "Cancel" from the paused state did nothing at all.
    if (wasPaused) {
      job.status = 'cancelled';
      job.phase = 'cancelled';
      job.message = 'Cancelled.';
      touch(job);
      if (job.work) { try { fs.rmSync(job.work, { recursive: true, force: true }); } catch {} }
      return { cancelled: true };
    }
    return { cancelled: false };
  }

  function pause(appId) {
    const job = jobs.get(appId);
    if (!job || !['resolving', 'downloading', 'extracting'].includes(job.status)) return job ? publicJob(job) : { paused: false };
    job.paused = true;
    const controller = controllers.get(appId);
    if (controller) controller.abort();
    return publicJob(job);
  }

  // The folder uninstall must delete: the install target
  // (<installRoot>/<appId>), NOT dirname(exe). Many ZIPs carry the exe in an
  // inner subfolder (e.g. <inner>\bin\game.exe), and deleting only that
  // subfolder left the rest of the build on disk while reporting success.
  // New records store the target as `root`; legacy records derive it by
  // walking up from the exe/dir to the ancestor named after the appId
  // (the same sanitized name the target folder was created with).
  function targetRootFor(record) {
    if (!record) return '';
    if (record.root) return path.resolve(record.root);
    const appId = String(record.appId || '').replace(/[^\w.-]+/g, '_');
    const starts = [record.exe ? path.dirname(record.exe) : '', record.dir || ''].filter(Boolean);
    for (const start of starts) {
      let cur = path.resolve(start);
      for (let i = 0; i < 8; i++) {
        if (appId && path.basename(cur) === appId) return cur;
        const parent = path.dirname(cur);
        if (parent === cur) break;
        cur = parent;
      }
    }
    return record.dir ? path.resolve(record.dir) : '';
  }

  // The user repointed the game's exe (Dante edit) to another executable
  // inside the same install folder: keep the record (repo/build identity,
  // tag, target root) and only move exe/dir to the new entry point.
  function repoint(appId, exe) {
    const record = state.installed[appId];
    if (!record || !exe) return false;
    const full = path.resolve(String(exe));
    const target = targetRootFor(record);
    try {
      const rel = path.relative(target, full);
      if (!rel || path.isAbsolute(rel) || rel.startsWith('..')) return false;
    } catch { return false; }
    if (String(record.exe || '').toLowerCase() === full.toLowerCase()) return true;
    record.exe = full;
    record.dir = path.dirname(full);
    record.exes = [full, ...(record.exes || []).filter((e) => String(e).toLowerCase() !== full.toLowerCase())];
    persist();
    log('recomp: ' + appId + ' exe recadastrado em ' + full);
    return true;
  }

  // Link a game the user already downloaded by hand to a catalog build:
  // creates the installed record pointing at the existing exe/folder so
  // release cards, update and installed state behave as if Dante had
  // downloaded it. `manual` records keep the user's chosen folder as root.
  function link(app, opts = {}) {
    if (!app?.id) throw new Error('Build Recomp inválida.');
    const exe = path.resolve(String(opts.exe || ''));
    if (!exe || !fs.existsSync(exe)) throw new Error('Executável do jogo não encontrado.');
    const rootDir = opts.root ? path.resolve(String(opts.root)) : path.dirname(exe);
    const tag = String(opts.tag || '').trim();
    const prev = state.installed[app.id];
    state.installed[app.id] = {
      appId: app.id,
      name: app.name || '',
      game: app.game || '',
      version: tag.replace(/^v/i, '') || app.version || '',
      dir: path.dirname(exe),
      root: rootDir,
      exe,
      exes: [exe, ...((prev?.exes || []).filter((e) => String(e).toLowerCase() !== exe.toLowerCase()))],
      asset: '',
      tag,
      at: new Date().toISOString(),
      manual: true,
    };
    persist();
    log('recomp: ' + app.id + ' vinculado manualmente em ' + exe);
    return state.installed[app.id];
  }

  function unlink(appId) {
    if (!state.installed[appId]) return false;
    delete state.installed[appId];
    persist();
    log('recomp: ' + appId + ' desvinculado (arquivos mantidos)');
    return true;
  }

  function uninstall(appId) {
    const record = state.installed[appId];
    if (!record) return { removed: false };
    const target = targetRootFor(record);
    const dirs = [...new Set([target, record.dir, record.exe ? path.dirname(record.exe) : ''].filter(Boolean).map((d) => path.resolve(d)))];
    const bases = [path.resolve(root()), path.resolve(defaultRoot()), ...dirs.map((d) => path.dirname(d))];
    let lastErr = '';
    for (const dir of dirs) {
      if (dir === path.resolve(root()) || dir === path.resolve(defaultRoot())) continue;
      if (path.parse(dir).root === dir) continue;
      if (!bases.some((base) => dir !== base && dir.startsWith(base + path.sep))) continue;
      try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 }); } catch (e) { lastErr = String(e?.message || e); }
    }
    // Locked files (game still running): keep the record so the uninstall
    // option stays available and the user can retry after closing the game.
    if (target && fs.existsSync(target)) return { removed: false, error: 'Arquivos em uso: ' + target + (lastErr ? ' (' + lastErr + ')' : '') };
    delete state.installed[appId];
    persist();
    return { removed: true };
  }

  // Latest GitHub release for an installed build (tag/name only), used by the
  // update check. Shares the release cache/ETag with the download resolver.
  async function latest(app) {
    const info = await release(app);
    return { tag: info.tag || '', name: info.name || '', published: info.published || '' };
  }

  function installed() {
    return Object.values(state.installed).map((r) => ({ ...r }));
  }

  return {
    root,
    setRoot,
    resolve,
    latest,
    history,
    start,
    cancel,
    pause,
    uninstall,
    link,
    unlink,
    repoint,
    targetRootFor,
    installed,
    job: (appId) => (jobs.has(appId) ? publicJob(jobs.get(appId)) : null),
    state() {
      return { root: root(), installed: installed(), jobs: [...jobs.values()].map(publicJob) };
    },
  };
}
