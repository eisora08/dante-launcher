import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {downloadRelease} from '../lib/updater.mjs';

const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'upd-'));
const payload = n => { const b = Buffer.alloc(n); b.writeUInt32LE(0x04034b50, 0); for (let i = 4; i < n; i++) b[i] = (i * 37 + 11) & 255; return b; };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const relOf = (buf, extra = {}) => ({version: '9.9.9', url: 'https://github.com/eisora08/dante-launcher/releases/download/v9.9.9/x.zip', size: buf.length, sha256: sha(buf), ...extra});
const headers = h => ({get: k => h[k.toLowerCase()] ?? null});
const chunkStream = (buf, {stallAfter = -1, signal} = {}) => new ReadableStream({
 start(c) {
  if (stallAfter >= 0) {
   c.enqueue(buf.subarray(0, stallAfter));
   signal?.addEventListener('abort', () => c.error(Object.assign(Error('aborted'), {name: 'AbortError'})));
   return;
  }
  for (let i = 0; i < buf.length; i += 16) c.enqueue(buf.subarray(i, i + 16));
  c.close();
 }
});
const cleanup = d => fs.rmSync(d, {recursive: true, force: true});

test('downloadRelease: retoma um .part existente com Range/206', async () => {
 const d = dir(), buf = payload(64), rel = relOf(buf), file = path.join(d, 'dante-launcher-9.9.9.zip'), part = file + '.part';
 fs.writeFileSync(part, buf.subarray(0, 20));
 let seen = null, max = 0;
 const fetchImpl = async (url, opt) => {
  seen = opt.headers.Range;
  assert.equal(opt.headers.Range, 'bytes=20-');
  return {status: 206, ok: true, headers: headers({'content-range': `bytes 20-63/${buf.length}`}), body: chunkStream(buf.subarray(20), {signal: opt.signal})};
 };
 const out = await downloadRelease(rel, d, {fetchImpl, onProgress: (g, t) => { max = Math.max(max, g); assert.equal(t, buf.length); }});
 assert.equal(out, file); assert.equal(seen, 'bytes=20-'); assert.ok(!fs.existsSync(part)); assert.deepEqual(fs.readFileSync(file), buf); assert.equal(max, buf.length);
 cleanup(d);
});

test('downloadRelease: se o servidor ignorar o Range (200), recomeça sem duplicar bytes', async () => {
 const d = dir(), buf = payload(48), rel = relOf(buf), file = path.join(d, 'dante-launcher-9.9.9.zip'), part = file + '.part';
 fs.writeFileSync(part, buf.subarray(0, 12));
 const fetchImpl = async (url, opt) => {
  assert.equal(opt.headers.Range, 'bytes=12-');
  return {status: 200, ok: true, headers: headers({}), body: chunkStream(buf, {signal: opt.signal})};
 };
 const out = await downloadRelease(rel, d, {fetchImpl});
 assert.equal(out, file); assert.deepEqual(fs.readFileSync(file), buf);
 cleanup(d);
});

test('downloadRelease: conexão parada é abortada e o download continua do byte salvo', async () => {
 const d = dir(), buf = payload(40), rel = relOf(buf), file = path.join(d, 'dante-launcher-9.9.9.zip');
 const ranges = [];
 const fetchImpl = async (url, opt) => {
  ranges.push(opt.headers.Range || '');
  if (ranges.length === 1) return {status: 200, ok: true, headers: headers({}), body: chunkStream(buf, {stallAfter: 10, signal: opt.signal})};
  assert.equal(opt.headers.Range, 'bytes=10-');
  return {status: 206, ok: true, headers: headers({'content-range': `bytes 10-39/${buf.length}`}), body: chunkStream(buf.subarray(10), {signal: opt.signal})};
 };
 const out = await downloadRelease(rel, d, {fetchImpl, idleTimeout: 80, retryDelay: 5});
 assert.equal(out, file); assert.deepEqual(fs.readFileSync(file), buf); assert.deepEqual(ranges, ['', 'bytes=10-']);
 cleanup(d);
});

test('downloadRelease: erro HTTP temporário tenta de novo; 404 falha na hora', async () => {
 const d = dir(), buf = payload(24), rel = relOf(buf);
 let calls = 0;
 const fetchImpl = async (url, opt) => {
  calls++;
  if (calls === 1) return {status: 503, ok: false, headers: headers({}), body: null};
  return {status: 200, ok: true, headers: headers({}), body: chunkStream(buf, {signal: opt.signal})};
 };
 const file = await downloadRelease(rel, d, {fetchImpl, retryDelay: 5});
 assert.equal(calls, 2); assert.deepEqual(fs.readFileSync(file), buf);
 cleanup(d);
 let n = 0;
 await assert.rejects(() => downloadRelease(rel, dir(), {fetchImpl: async () => { n++; return {status: 404, ok: false, headers: headers({}), body: null}; }, retryDelay: 5}), /HTTP 404/);
 assert.equal(n, 1);
});

test('downloadRelease: pacote com SHA inválido é descartado e baixado de novo', async () => {
 const d = dir(), buf = payload(32), rel = relOf(buf, {sha256: '0'.repeat(64)});
 let calls = 0, ranges = [];
 const fetchImpl = async (url, opt) => {
  calls++; ranges.push(opt.headers.Range || '');
  return {status: 200, ok: true, headers: headers({}), body: chunkStream(buf, {signal: opt.signal})};
 };
 await assert.rejects(() => downloadRelease(rel, d, {fetchImpl, retries: 1, retryDelay: 5}), /não confere/);
 assert.equal(calls, 2); assert.deepEqual(ranges, ['', '']); assert.ok(!fs.existsSync(path.join(d, 'dante-launcher-9.9.9.zip.part')));
 cleanup(d);
});
