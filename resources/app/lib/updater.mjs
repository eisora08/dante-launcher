// Atualização automática pelas Releases do GitHub: confere a versão mais nova, baixa o .zip do programa e, ao
// aplicar, um script do PowerShell espera o programa fechar, copia os arquivos novos por cima (sem tocar em
// chaves.json nem na pasta de dados) e abre o programa de novo.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const parseVersion = v => String(v || '').replace(/^v/i, '').split(/[.-]/).slice(0, 3).map(n => Number.parseInt(n, 10) || 0);
export const newer = (a, b) => { const x = parseVersion(a), y = parseVersion(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

export async function latestRelease(repo, {fetchImpl = (...a) => fetch(...a)} = {}) {
 if (!/^[\w.-]+\/[\w.-]+$/.test(String(repo || ''))) return null;
 const res = await fetchImpl(`https://api.github.com/repos/${repo}/releases/latest`, {headers: {Accept: 'application/vnd.github+json', 'User-Agent': 'DanteLauncher'}, signal: AbortSignal.timeout(15000)});
 if (!res.ok) throw Error('GitHub respondeu HTTP ' + res.status + '.');
 const r = await res.json();
 const asset = (r.assets || []).find(a => /\.zip$/i.test(a.name) && /dante/i.test(a.name) && !/atualiza|update|patch/i.test(a.name)) || (r.assets || []).find(a => /\.zip$/i.test(a.name));
 if (!r.tag_name || !asset) return null;
 return {version: String(r.tag_name).replace(/^v/i, ''), notes: String(r.body || '').slice(0, 4000), url: asset.browser_download_url, size: Number(asset.size) || 0, sha256: /^sha256:[0-9a-f]{64}$/i.test(String(asset.digest || '')) ? String(asset.digest).slice(7).toLowerCase() : '', name: asset.name, page: r.html_url || ''};
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

function fail(message, extra = {}) { return Object.assign(Error(message), extra); }

// Confere tamanho, assinatura de ZIP e (quando o GitHub informa) o SHA-256 do pacote.
function validPackage(file, rel) {
 const stat = fs.statSync(file);
 if (rel.size && stat.size !== rel.size) throw fail('Download da atualização incompleto.', {corrupt: true});
 if (stat.size < 4) throw fail('O arquivo baixado não é um .zip válido.', {corrupt: true});
 const head = Buffer.alloc(4); const fd = fs.openSync(file, 'r');
 try { fs.readSync(fd, head, 0, 4, 0); } finally { fs.closeSync(fd); }
 if (head.readUInt32LE(0) !== 0x04034b50) throw fail('O arquivo baixado não é um .zip válido.', {corrupt: true});
 // O GitHub publica o SHA-256 de cada arquivo da Release: o pacote baixado precisa bater com ele.
 if (rel.sha256) { const h = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); if (h !== rel.sha256) throw fail('A atualização baixada não confere com a publicada no GitHub.', {corrupt: true}); }
}

export async function downloadRelease(rel, dir, {fetchImpl = (...a) => fetch(...a), onProgress = () => {}, idleTimeout = 45000, retries = 6, retryDelay = 1500} = {}) {
 if (!/^https:\/\/(github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)\//.test(rel.url)) throw Error('Endereço de atualização não permitido.');
 fs.mkdirSync(dir, {recursive: true});
 const file = path.join(dir, 'dante-launcher-' + rel.version.replace(/[^\d.]/g, '') + '.zip'), part = file + '.part';
 if (fs.existsSync(file)) {
  try { validPackage(file, rel); return file; } catch { try { fs.rmSync(file); } catch {} }
 }
 let lastErr = null;
 for (let attempt = 0; attempt <= retries; attempt++) {
  if (attempt) await sleep(retryDelay * Math.min(attempt, 4));
  let have = fs.existsSync(part) ? fs.statSync(part).size : 0;
  if (rel.size && have > rel.size) { try { fs.rmSync(part); } catch {} have = 0; }
  if (have > 0) {
   try {
    if (rel.size && have < rel.size) throw fail('', {incomplete: true});
    validPackage(part, rel);
    fs.renameSync(part, file);
    return file;
   } catch (e) {
    if (e.corrupt) { try { fs.rmSync(part); } catch {} have = 0; }
   }
  }
  const ctl = new AbortController();
  let stalled = false, out = null;
  let timer = setTimeout(() => { stalled = true; ctl.abort(); }, idleTimeout);
  const arm = () => { clearTimeout(timer); timer = setTimeout(() => { stalled = true; ctl.abort(); }, idleTimeout); };
  try {
   const headers = {'User-Agent': 'DanteLauncher'};
   if (have > 0) headers.Range = 'bytes=' + have + '-';
   const res = await fetchImpl(rel.url, {headers, redirect: 'follow', signal: ctl.signal});
   if (have > 0 && res.status === 416) {
    try { await res.body?.cancel?.(); } catch {}
    let ok = false;
    try { if (rel.size && have === rel.size) { validPackage(part, rel); ok = true; } } catch (e) { if (e.corrupt) { try { fs.rmSync(part); } catch {} } }
    if (ok) { fs.renameSync(part, file); return file; }
    if (!ok) { try { fs.rmSync(part); } catch {} }
    throw fail('Download da atualização incompleto.');
   }
   let append = false;
   if (have > 0 && res.status === 206) {
    const range = String(res.headers?.get?.('content-range') || '');
    const m = /^bytes\s+(\d+)-/i.exec(range);
    if (m && Number(m[1]) !== have) { try { await res.body?.cancel?.(); } catch {} try { fs.rmSync(part); } catch {} throw fail('Download da atualização incompleto.'); }
    append = true;
   } else if (res.status === 200) {
    append = false; have = 0; // o servidor ignorou o Range: recomeça do zero
   } else if (!res.ok) {
    try { await res.body?.cancel?.(); } catch {}
    const fatal = res.status >= 400 && res.status < 500 && ![408, 416, 429].includes(res.status);
    throw fail('Download da atualização falhou (HTTP ' + res.status + ').', {fatal});
   }
   if (!res.body || typeof res.body.getReader !== 'function') throw fail('Download da atualização falhou (sem corpo).');
   out = fs.createWriteStream(part, {flags: append ? 'a' : 'w'});
   const reader = res.body.getReader();
   let got = have;
   arm();
   try {
    while (true) {
     const {done, value} = await reader.read();
     if (done) break;
     if (!value || !value.length) continue;
     arm();
     got += value.length;
     if (rel.size && got > rel.size) {
      try { await reader.cancel(); } catch {}
      throw fail('Download da atualização incompleto.', {corrupt: true});
     }
     if (!out.write(value)) await new Promise((resolve, reject) => { out.once('drain', resolve); out.once('error', reject); });
     onProgress(got, rel.size);
    }
   } finally {
    clearTimeout(timer);
    await new Promise(resolve => { out.once('error', resolve); out.end(resolve); });
    try { reader.releaseLock?.(); } catch {}
   }
   if (rel.size && got !== rel.size) throw fail('Download da atualização incompleto.');
   validPackage(part, rel);
   fs.renameSync(part, file);
   return file;
  } catch (e) {
   clearTimeout(timer);
   lastErr = stalled ? fail('O download da atualização parou de responder.') : e;
   if (e.corrupt || e.reset) { try { fs.rmSync(part); } catch {} }
   if (stalled && out && !out.writableEnded) { try { out.destroy(); } catch {} }
   if (e.fatal) throw e;
  }
 }
 throw lastErr || fail('Download da atualização falhou.');
}

// Script que aplica a atualização depois que o programa fecha.
export function updateScript({zip, installDir, pid, exeName = 'Dante Launcher.exe'}) {
 const q = s => "'" + String(s).replace(/'/g, "''") + "'";
 return `$ErrorActionPreference = 'Stop'
$zip = ${q(zip)}; $dest = ${q(installDir)}; $procId = ${Number(pid) || 0}
$log = Join-Path $env:TEMP 'dante-launcher-update.log'
function Note($m) { try { Add-Content -Path $log -Value ("$(Get-Date -Format s) $m") } catch {} }
try {
  Note "Iniciando atualizacao (pid $procId) de $zip"
  if ($procId -gt 0) { try { Wait-Process -Id $procId -Timeout 60 -ErrorAction SilentlyContinue } catch {} }
  Start-Sleep -Seconds 2
  Get-Process -Name 'Dante Launcher','Dante Launcher Helper' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep -Milliseconds 500
  $tmp = Join-Path $env:TEMP ('dante-launcher-update-' + [guid]::NewGuid().ToString('N'))
  Expand-Archive -LiteralPath $zip -DestinationPath $tmp -Force
  $src = Join-Path $tmp 'Dante Launcher'; if (-not (Test-Path -LiteralPath $src)) { $src = Join-Path $tmp 'Taiga Launcher' }; if (-not (Test-Path -LiteralPath $src)) { $src = $tmp }
  robocopy $src $dest /E /XF chaves.json /R:5 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
  $code = $LASTEXITCODE
  Note "robocopy terminou com codigo $code"
  if ($code -ge 8) { throw "robocopy falhou ($code)" }
  $new = Join-Path $dest ${q(exeName)}; $old = Join-Path $dest 'TaigaPSP.exe'
  if ((Test-Path -LiteralPath $new) -and (Test-Path -LiteralPath $old)) { Remove-Item -LiteralPath $old -Force -ErrorAction SilentlyContinue }
  $prev = Join-Path $dest 'Taiga Launcher.exe'
  if ((Test-Path -LiteralPath $new) -and (Test-Path -LiteralPath $prev) -and ($prev -ne $new)) { Remove-Item -LiteralPath $prev -Force -ErrorAction SilentlyContinue }
  Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue
  Note "Atualizado a partir de $zip"
  Start-Process -FilePath $new -WorkingDirectory $dest
} catch {
  Note ("Falhou: " + $_)
  $exe = Join-Path $dest ${q(exeName)}; if (-not (Test-Path -LiteralPath $exe)) { $exe = Join-Path $dest 'Dante Launcher.exe' }; if (-not (Test-Path -LiteralPath $exe)) { $exe = Join-Path $dest 'Taiga Launcher.exe' }; if (-not (Test-Path -LiteralPath $exe)) { $exe = Join-Path $dest 'TaigaPSP.exe' }
  if (Test-Path -LiteralPath $exe) { Start-Process -FilePath $exe -WorkingDirectory $dest }
}
`;
}
