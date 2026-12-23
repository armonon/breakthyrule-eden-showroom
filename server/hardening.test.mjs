// node --test server/hardening.test.mjs
// The game host stays up, keeps its files to itself and shares its limits fairly. Real servers run on free ports with
// data in temporary folders.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {plainAddress, visitorKey, createAddressReader, isDirectLocal} from './client-address.mjs';
import {createStaticFiles, isPrivatePath, requestUrl} from './static-files.mjs';
import {takeWriterLock, lockIsStale, processStart} from './writer-lock.mjs';
import {createOpenWorldService, loadOpenWorldRuntime} from './open-world.mjs';
import {createOpenWorldForts, fortCodeFor} from './open-world-fort.mjs';
import {createNuAppleWorld} from './nu-apple-world.mjs';
import {createBreakline, LIMITS} from './breakline.mjs';
import {createRuins, REBOOT_MS} from './ruins.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const temp = t => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eden-hard-')); t.after(() => fs.rmSync(dir, {recursive: true, force: true, maxRetries: 5})); return dir; };
async function until(check, ms = 8000) { const end = Date.now() + ms; for (;;) { const v = await check(); if (v) return v; if (Date.now() > end) throw Error('timed out waiting'); await sleep(40); } }
// Without the two simulated towns, which these tests do not need.
async function start(t, data, env = {}) {
  const child = spawn(process.execPath, ['server/eden-server.mjs', '--port', '0', '--data', data], {cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    env: {...process.env, EDEN_NU_APPLE: '0', EDEN_VALLEY_WORLD: '0', EDEN_VALLEY_MIND: '0', EDEN_PUBLIC_ORIGIN: '', EDEN_PROP_EDITOR: '', EDEN_TRUST_PROXY: '', EDEN_TRUSTED_PROXIES: '', ...env}});
  let out = '', err = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { err += d; });
  const stop = signal => new Promise(r => { if (child.exitCode !== null || child.signalCode !== null) return r(); child.once('exit', r); child.kill(signal || 'SIGTERM'); });
  t.after(() => stop('SIGKILL'));
  const base = await until(() => { if (child.exitCode !== null) throw Error('server exited: ' + err); return /http:\/\/127\.0\.0\.1:\d+/.exec(out)?.[0]; }, 30000);
  return {child, base, port: +new URL(base).port, stop, errors: () => err, alive: async () => (await fetch(base + '/healthz')).status === 200};
}
// A request written by hand, for what fetch() would tidy up first. Resolves with the status (0: closed without one).
const raw = (port, text) => new Promise(resolve => { const s = net.connect(port, '127.0.0.1', () => s.write(text)); let got = ''; s.on('data', d => { got += d; if (got.includes('\r\n')) s.destroy(); }); s.on('error', () => {}); s.on('close', () => resolve(+got.split(' ')[1] || 0)); });
const get = (port, target, headers = '') => raw(port, `GET ${target} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n${headers}Connection: close\r\n\r\n`);
async function post(base, route, body, headers = {}) { const r = await fetch(base + route, {method: 'POST', headers: {'Content-Type': 'application/json', ...headers}, body: JSON.stringify(body)}); return {status: r.status, data: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0]}; }
const register = (base, name) => post(base, '/api/social/register', {name, password: 'temporary-test-only'});
const upgrade = (port, id, extra = '') => `GET /api/social/live?connectionId=${id} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n${extra}\r\n`;
function live(port, id) { const s = net.connect({port, host: '127.0.0.1'}, () => s.write(upgrade(port, id))); s.on('error', () => {}); s.closed_ = new Promise(r => s.on('close', r)); s.open = new Promise(r => s.once('data', d => r(String(d.subarray(0, 12))))); return s; }
const clientFrame = (opcode, payload = Buffer.alloc(0)) => Buffer.concat([Buffer.from([0x80 | opcode, 0x80 | payload.length, 0, 0, 0, 0]), payload]);

test('static files: private areas stay private however they are spelled, everything the site loads is served', t => {
  for (const p of ['server/x.mjs', 'Server/data/accounts.json', 'SERVER', 'docs/a.html', 'Tools/a.js', 'node_modules/a.js', 'site/Node_Modules/a.js', '.git/config', 'site/.env', 'Package.json', 'package-LOCK.json', 'server./a.js', '\uff53erver/a.js', 'netlify/functions/lab.mjs', 'x/Accounts.json'])
    assert.equal(isPrivatePath(p), true, p);
  for (const p of ['', 'index.html', 'labkit/pricing.mjs', 'site/server-room.js', 'assets/tools.js']) assert.equal(isPrivatePath(p), false, p);

  // A disk that ignores case, played by links: another spelling leads to the same private folder.
  const root = temp(t), put = (f, s = 'x') => { fs.mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); fs.writeFileSync(path.join(root, f), s); };
  for (const f of ['index.html', 'a page.html', 'site/a.js', 'site/index.html', 'site/notes.md', 'site/a.js.bak-1', 'site/settings.toml', 'server/a.js', 'kept/accounts.js', 'package.json']) put(f);
  fs.symlinkSync(path.join(root, 'server'), path.join(root, 'elsewhere')); fs.symlinkSync(path.join(root, 'kept'), path.join(root, 'other'));
  fs.symlinkSync(os.tmpdir(), path.join(root, 'outside'));
  const find = createStaticFiles({root, privateDirs: [path.join(root, 'kept')]});
  for (const p of ['/', '/index', '/index.html', '/a%20page', '/site/a.js', '/site/', '/site']) assert.ok(find(p), p);
  for (const p of ['/elsewhere/a.js', '/kept/accounts.js', '/other/accounts.js', '/outside/x.js', '/server/a.js', '/%73erver/a.js', '/site/%2e%2e/server/a.js', '/site%2f..%2fserver/a.js', '/site/notes.md', '/site/a.js.bak-1', '/site/settings.toml', '/package.json', '/../index.html/..', '/nothing']) assert.equal(find(p), null, p);
  assert.throws(() => find('/%'), {status: 400}); assert.throws(() => find('/a%00.js'), {status: 400});

  // Every file in git outside the private areas is still served, except notes and settings.
  const listed = spawnSync('git', ['ls-files', '-z'], {cwd: ROOT, encoding: 'utf8', maxBuffer: 64e6}); if (listed.status !== 0) return;
  const site = createStaticFiles({root: ROOT}), refused = listed.stdout.split('\0').filter(f => f && !isPrivatePath(f) && fs.existsSync(path.join(ROOT, f)) && !site('/' + f.split('/').map(encodeURIComponent).join('/')));
  assert.deepEqual(refused.filter(f => !/\.(md|toml)$|^_(headers|redirects)$/.test(f)), []);
});

test('visitor addresses: forwarded headers only from a proxy we know, last hop only, IPv6 by /64', () => {
  assert.equal(plainAddress('::ffff:10.1.2.3'), '10.1.2.3'); assert.equal(plainAddress('nonsense'), '');
  assert.equal(visitorKey('2001:db8:1:2:aaaa::1'), visitorKey('2001:0db8:0001:0002::ffff')); assert.notEqual(visitorKey('2001:db8:1:2::1'), visitorKey('2001:db8:1:3::1'));
  assert.equal(visitorKey('2001:db8::5'), '2001:db8:0:0::/64');
  const req = (peer, xff, more = {}) => ({socket: {remoteAddress: peer}, headers: {host: 'localhost:8777', ...(xff ? {'x-forwarded-for': xff} : {}), ...more}});
  const of = createAddressReader();
  assert.equal(of(req('127.0.0.1', '9.9.9.9, 203.0.113.7')), '203.0.113.7'); assert.equal(of(req('::1', '203.0.113.7')), '203.0.113.7');
  assert.equal(of(req('198.51.100.4', '203.0.113.7')), '198.51.100.4', 'a visitor cannot name another address');
  assert.equal(of(req('127.0.0.1', '203.0.113.7, junk')), '127.0.0.1'); assert.equal(of(req('127.0.0.1')), '127.0.0.1');
  assert.equal(createAddressReader({trust: false})(req('127.0.0.1', '203.0.113.7')), '127.0.0.1');
  assert.equal(createAddressReader({proxies: '172.16.0.0/12'})(req('::ffff:172.18.0.2', '203.0.113.7')), '203.0.113.7');
  assert.throws(() => createAddressReader({proxies: 'everyone'}));
  assert.equal(isDirectLocal(req('127.0.0.1')), true);
  for (const r of [req('127.0.0.1', '203.0.113.7'), req('10.0.0.2'), req('127.0.0.1', null, {host: 'play.example.com'}), req('127.0.0.1', null, {'tailscale-user-login': 'x'})]) assert.equal(isDirectLocal(r), false);
});

test('a writer lock is taken over only from a process that is gone', t => {
  const dir = temp(t), file = path.join(dir, 'writer.lock'), write = v => fs.writeFileSync(file, typeof v === 'string' ? v : JSON.stringify(v));
  const mine = takeWriterLock(dir, 'Test'); assert.throws(() => takeWriterLock(dir, 'Test'), /locked/); mine.release(); assert.equal(fs.existsSync(file), false);
  const gone = spawnSync(process.execPath, ['-e', '']).pid, host = os.hostname();
  write({owner: 'a', pid: gone, host}); takeWriterLock(dir, 'Test').release();
  const child = spawn(process.execPath, ['-e', 'setInterval(()=>{},1e3)']); t.after(() => child.kill('SIGKILL'));
  for (const alive of [{owner: 'a', pid: child.pid, host}, {owner: 'a', pid: child.pid, host, started: processStart(child.pid)}, {owner: 'a', pid: gone, host: 'another-computer'}, 'half a lo']) { write(alive); assert.throws(() => takeWriterLock(dir, 'Test'), /locked/); }
  if (processStart(child.pid)) assert.equal(lockIsStale({owner: 'a', pid: child.pid, host, started: 'another time'}), true, 'the id now belongs to another process');
  assert.deepEqual(fs.readdirSync(dir), ['writer.lock']);
});

test('sign-in tokens are kept only as hashes, and an older file keeps its players signed in', async t => {
  const data = temp(t), file = path.join(data, 'accounts.json'), token = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(file, JSON.stringify({users: {u1: {id: 'u1', name: 'Old Friend', nameKey: 'old friend', color: '#fff', character: null}}, sessions: {[token]: {userId: 'u1', created: Date.now()}}, ladder: {}}));
  let s = await start(t, data); const me = async cookie => (await (await fetch(s.base + '/api/social/me', {headers: {cookie}})).json()).user?.name;
  assert.equal(await me('eden_session=' + token), 'Old Friend');
  await until(() => !fs.readFileSync(file, 'utf8').includes(token));
  const {cookie} = await register(s.base, 'New Friend'), fresh = cookie.split('=')[1];
  await until(() => fs.readFileSync(file, 'utf8').includes('New Friend')); assert.ok(!fs.readFileSync(file, 'utf8').includes(fresh));
  const stored = Object.keys(JSON.parse(fs.readFileSync(file, 'utf8')).sessions); assert.equal(stored.length, 2);
  assert.equal(await me('eden_session=' + stored[0].split(':')[1]), undefined, 'what is in the file signs nobody in');
  await s.stop(); s = await start(t, data);
  assert.equal(await me('eden_session=' + token), 'Old Friend'); assert.equal(await me(cookie), 'New Friend');
  await fetch(s.base + '/api/social/logout', {method: 'POST', headers: {cookie}}); assert.equal(await me(cookie), undefined);
});

test('odd requests are answered, resets are survived, and a killed server starts again', async t => {
  const data = temp(t); let s = await start(t, data);
  assert.equal(await get(s.port, '//'), 400); assert.equal(await get(s.port, '/%'), 400); assert.equal(await get(s.port, '/%73erver/eden-server.mjs'), 404);
  assert.equal(await get(s.port, '/AGENTS.md'), 404); assert.equal(await get(s.port, '/showroom.html'), 200); assert.equal(await get(s.port, '/labkit/pricing.mjs'), 200);
  await raw(s.port, upgrade(s.port, 'whatever1').replace('/api/social/live?', '//?')); assert.ok(await s.alive());
  // Refused, or reset at once, before and after the handshake.
  assert.equal(await raw(s.port, upgrade(s.port, 'abcdefgh', 'Origin: http://elsewhere.example\r\n')), 403);
  for (let i = 0; i < 30; i++) await new Promise(r => { const q = net.connect(s.port, '127.0.0.1', () => { q.write(upgrade(s.port, i % 3 ? 'reset-me-' + i : 'no')); setTimeout(() => { q.resetAndDestroy(); r(); }, i % 5); }); q.on('error', r); });
  assert.ok(await s.alive()); assert.equal((await until(async () => { const h = await (await fetch(s.base + '/healthz')).json(); return h.live === 0 && h; })).live, 0);
  await s.stop('SIGKILL'); assert.ok(fs.existsSync(path.join(data, 'expedition', 'writer.lock')));
  s = await start(t, data); assert.ok(await s.alive());
  const second = spawnSync(process.execPath, ['server/eden-server.mjs', '--port', '0', '--data', data], {cwd: ROOT, encoding: 'utf8', timeout: 30000, env: {...process.env, EDEN_NU_APPLE: '0', EDEN_VALLEY_WORLD: '0'}});
  assert.notEqual(second.status, 0); assert.match(second.stderr, /locked/); assert.ok(await s.alive());
});

test('downloads that are broken off close their files', {skip: process.platform !== 'linux'}, async t => {
  const s = await start(t, temp(t)), open = () => fs.readdirSync(`/proc/${s.child.pid}/fd`).filter(f => { try { return fs.readlinkSync(`/proc/${s.child.pid}/fd/${f}`).endsWith('bg-firefly-boom.mp4'); } catch { return false; } }).length;
  const file = '/bg-firefly-boom.mp4'; assert.ok(fs.statSync(path.join(ROOT, file)).size > 3e5);
  const some = Array.from({length: 15}, () => new Promise(r => { const q = http.get(s.base + file, res => { res.pause(); r(q); }); q.on('error', () => {}); }));
  for (const q of await Promise.all(some)) q.destroy();
  for (let i = 0; i < 5; i++) await fetch(s.base + file, {method: 'HEAD'});
  await until(() => open() === 0);
  assert.equal((await (await fetch(s.base + file)).arrayBuffer()).byteLength, fs.statSync(path.join(ROOT, file)).size);
});

test('live sockets: pings are answered, floods and half-closed sockets are dropped, one visitor holds a bounded number', async t => {
  const s = await start(t, temp(t)), count = async () => (await (await fetch(s.base + '/healthz')).json()).live;
  const a = live(s.port, 'visitor-a'); assert.match(await a.open, /101/);
  let pong = false; a.on('data', d => { if (d.includes(Buffer.from([0x8a, 2, 104, 105]))) pong = true; });
  a.write(clientFrame(9, Buffer.from('hi'))); await until(() => pong);
  a.write(Buffer.concat(Array(500).fill(clientFrame(9, Buffer.alloc(100))))); await a.closed_;
  const b = live(s.port, 'visitor-b'); await b.open; b.end(); await b.closed_;
  const c = live(s.port, 'visitor-c'); await c.open; c.write(clientFrame(8)); await c.closed_;
  await until(async () => await count() === 0);
  const many = []; for (let i = 0; i < 26; i++) { const q = live(s.port, 'crowd-' + String(i).padStart(4, '0')); many.push([q, await q.open]); }
  assert.equal(many.filter(([, r]) => r.includes('101')).length, 24); assert.equal(await count(), 24);
  // Passing visits over HTTP are bounded as well, and go by themselves.
  const statuses = []; for (let i = 0; i < 20; i++) statuses.push((await post(s.base, '/api/social/sync', {connectionId: 'guest-' + i, pose: null})).status);
  assert.deepEqual([...new Set(statuses)], [200, 429]); assert.equal(statuses.filter(v => v === 200).length, 16);
  assert.equal((await post(s.base, '/api/social/sync', {connectionId: 'guest-other', pose: null}, {'X-Forwarded-For': '203.0.113.9'})).status, 200, 'somebody else still gets in');
  for (const [q] of many) q.destroy();
});

test('the prop editor is off unless asked for, and then only for this computer', async t => {
  const put = (s, headers = {}) => fetch(s.base + '/assets/props/scene.json', {method: 'PUT', headers, body: '{"props":"none"}'}).then(r => r.status); // never a valid scene: nothing is written
  const off = await start(t, temp(t)); assert.equal(await put(off), 404); await off.stop();
  const on = await start(t, temp(t), {EDEN_PROP_EDITOR: '1'}); assert.equal(await put(on), 400, 'reached, and refused for its content');
  assert.equal(await put(on, {'X-Forwarded-For': '203.0.113.9'}), 404); assert.equal(await put(on, {'Tailscale-User-Login': 'somebody'}), 404); await on.stop();
  const live = await start(t, temp(t), {EDEN_PROP_EDITOR: '1', EDEN_PUBLIC_ORIGIN: 'https://play.example.com'}); assert.equal(await put(live), 404);
});

test('accounts are saved while changes keep coming, and character saves are limited', async t => {
  const data = temp(t), s = await start(t, data), file = path.join(data, 'accounts.json'), {cookie} = await register(s.base, 'Busy Dresser');
  const began = Date.now(), statuses = []; let savedDuring = false;
  while (Date.now() - began < 1500) { statuses.push((await post(s.base, '/api/social/character', {character: {version: 1, height: 160 + statuses.length % 20}}, {cookie})).status); savedDuring ||= fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes('"height"'); await sleep(statuses.length < 20 ? 60 : 5); }
  assert.ok(savedDuring, 'saved before the changes stopped'); assert.ok(statuses.includes(429)); assert.equal(statuses.filter(v => v === 200).length, 20);
  if (process.platform !== 'win32') assert.equal(fs.statSync(file).mode & 0o777, 0o600);
});

const runtime = loadOpenWorldRuntime();
const readBody = req => new Promise(r => { let b = ''; req.on('data', c => { b += c; }); req.on('end', () => r(b)); });
async function serve(t, handle) { const server = http.createServer(async (req, res) => { if (!await handle(req, res, new URL(req.url, 'http://local'))) { res.writeHead(404); res.end(); } }); await new Promise(r => server.listen(0, '127.0.0.1', r)); t.after(() => { server.closeAllConnections(); server.close(); }); return 'http://127.0.0.1:' + server.address().port; }

test('open world changes: work is bounded per request and per visitor, and the server keeps answering meanwhile', async t => {
  const g = runtime.generator(7), edits = {}; let n = 0;
  for (let x = -40; x < 40 && n < 40; x++) for (let z = -40; z < 40 && n < 40; z++) if (g.urban(x * 64 + 32, z * 64 + 32) > .9) { const b = g.chunk(x, z).buildings[0]; if (b) { edits[x + ',' + z] = {gone: [b.id]}; n++; } }
  assert.equal(n, 40, 'a town to knock down');
  let made = 0; const counting = {...runtime, generator: seed => { const real = runtime.generator(seed); return {...real, chunk: (...a) => { made++; return real.chunk(...a); }}; }};
  const service = createOpenWorldService({runtime: counting}), base = await serve(t, (req, res, url) => service.handle(req, res, url, readBody, req.headers['x-test'] || 'me')) + '/api/open-world/7';
  const put = (body, who = 'me') => fetch(base, {method: 'PUT', headers: {'x-test': who}, body: JSON.stringify({edits: body})});
  let worst = 0, last = performance.now(); const beat = setInterval(() => { const now = performance.now(); worst = Math.max(worst, now - last); last = now; }, 5); t.after(() => clearInterval(beat));
  const r = await put(edits); clearInterval(beat); assert.equal(r.status, 200); assert.equal(Object.keys((await r.json()).edits).length, 40); assert.equal(made, 40);
  assert.ok(worst < 40 * 15 / 2, `never held up for the whole request (${Math.round(worst)} ms at most)`);
  assert.equal((await put(edits)).status, 200); assert.equal(made, 40, 'nothing new: nothing to work out');
  const many = Object.fromEntries(Array.from({length: 301}, (_, i) => [i + ',0', {gone: ['1_1_1']}])); assert.equal((await put(many)).status, 413); assert.equal(made, 40);
  const fake = Object.fromEntries(Object.entries(many).slice(0, 280)); assert.equal((await put(fake)).status, 409); assert.equal((await put(fake)).status, 409); assert.equal((await put(fake)).status, 429);
  assert.equal((await put(fake, 'another')).status, 409); assert.ok(made <= 43, 'the first wrong building ends it');
  for (let i = 0; i < 200; i++) service.read(1000 + i); assert.ok(service.stats().worlds <= 64); assert.equal(Object.keys(service.read(7).edits).length, 40);
});

test('forts: looking starts nothing, and an empty world makes room for the next, saved', async t => {
  const directory = temp(t); let now = 1e6; const forts = createOpenWorldForts({directory, runtime, maxSeeds: 2, each: 2, clock: () => now});
  const base = await serve(t, (req, res, url) => forts.handle(req, res, url, readBody, req.headers['x-test'] || 'me')), at = seed => `${base}/api/open-world/${seed}/fort`;
  const send = async (seed, body, who = 'me') => { const r = await fetch(at(seed), {method: 'POST', headers: {'x-test': who}, body: JSON.stringify(body)}); return {status: r.status, data: await r.json()}; }, join = (seed, who) => send(seed, {action: 'join', code: fortCodeFor(seed)}, who);
  for (let i = 1; i < 9; i++) { const r = await fetch(at(i)); assert.equal(r.status, 200); const v = await r.json(); assert.equal(v.code, fortCodeFor(i)); assert.equal(v.available, true); assert.equal(v.durable, true); }
  assert.equal(forts.stats().length, 0); assert.equal((await send(3, {action: 'sync', token: 'x'})).status, 401);
  const one = (await join(1, 'a')).data; assert.equal((await join(2, 'b')).status, 200);
  assert.equal((await join(3, 'c')).status, 503, 'both are in use');
  assert.equal((await send(1, {action: 'leave', token: one.token}, 'a')).status, 200);
  assert.equal((await join(3, 'c')).status, 200); assert.deepEqual(forts.stats().map(s => s.seed).sort(), [2, 3]);
  assert.ok(fs.existsSync(path.join(directory, 'fort-1', fortCodeFor(1) + '.json'))); assert.equal(fs.existsSync(path.join(directory, 'fort-1', 'writer.lock')), false);
  now += 20e3; assert.equal((await join(1, 'a')).status, 200, 'and it can be opened again');
  forts.close(); assert.deepEqual(fs.readdirSync(directory).filter(d => fs.existsSync(path.join(directory, d, 'writer.lock'))), []);
});

test("the city's news names the account, never a name from the request", async t => {
  const dir = temp(t), city = createNuAppleWorld({dir, seed: 7, warm: 60, on: true}); t.after(async () => { city.close(); await sleep(300); });
  let name; const send = (res, status, body, headers = {}) => { res.writeHead(status, headers); res.end(body); };
  const base = await serve(t, (req, res, url) => city.handle(req, res, url, {send, readBody, ip: '203.0.113.1', name}));
  const look = async () => { const r = await fetch(base + '/api/nu-apple/world?full=-1&me=tester01'); return r.status === 200 ? r.json() : null; };
  const [, x, z] = (await until(async () => { const j = await look(); return j?.frame.p.length && j; }, 40000)).frame.p[0];
  const report = body => fetch(base + '/api/nu-apple/report', {method: 'POST', body: JSON.stringify({me: 'tester01', kind: 'kindness', x, z, ...body})}).then(r => r.status);
  assert.equal(await report({name: 'BUY THINGS'}), 200); await until(async () => (await look())?.you?.name === 'a stranger');
  name = 'Real Account'; assert.equal(await report({name: 'BUY THINGS'}), 200); await until(async () => (await look())?.you?.name === 'Real Account');
  assert.equal(await report({me: 'constructor'}), 400);
  let refused = 0; for (let i = 0; i < 70; i++) if (await report({me: 'player' + i}) === 429) refused++; assert.ok(refused >= 10, 'a new id each time does not get round the limit');
});

test('ruins: one visitor cannot use up the list for everybody', () => {
  let now = 5 * REBOOT_MS; const ruins = createRuins({now: () => now, emit() {}}), blast = {x: 0, y: 1, z: -50, r: 2, p: 100};
  const fire = (id, visitor, n) => { let ok = 0; for (let i = 0; i < n; i++) { now += 200; if (ruins.add(id, blast, visitor)) ok++; } return ok; };
  assert.equal(fire('a1', 'a', 150) + fire('a2', 'a', 150), 200);
  assert.equal(fire('b', 'b', 200), 200); assert.equal(fire('c', 'c', 200), 200); assert.equal(ruins.state().blasts.length, 600);
  assert.equal(fire('d', 'd', 5), 5); assert.equal(ruins.state().blasts.length, 600);
  now += REBOOT_MS; assert.equal(ruins.state().blasts.length, 0); assert.equal(fire('a1', 'a', 1), 1);
});

test('BREAKLINE: rooms are shared out, idle seats are given up when needed, and step credit follows real time', () => {
  let now = 1e6; const out = new Map(), last = id => { const m = out.get(id); return typeof m === 'string' ? JSON.parse(m) : m; };
  const bl = createBreakline({send: (id, m) => out.set(id, m), visitor: id => id.split('-')[0], now: () => now, timers: false});
  const join = (id, code) => bl.message(id, {a: 'join', code});
  for (let i = 0; i < 3; i++) join('a-' + i, 'AAA' + (i + 2)); assert.equal(bl.inspect().rooms.length, 2); assert.equal(last('a-2').k, 'full');
  for (const v of ['b', 'c']) for (let i = 0; i < 2; i++) join(`${v}-${i}`, v.toUpperCase() + 'AA' + (i + 2));
  assert.equal(bl.inspect().rooms.length, LIMITS.rooms); join('d-0', 'DDDD'); assert.equal(last('d-0').k, 'full');
  const seat = bl.seat('b-0'); assert.ok(seat);
  now += 5000; for (let i = 0; i < 6; i++) { now += 1000 / 60; bl.step(1 / 60); }
  assert.equal(seat.creditAt, now); assert.ok(seat.credit <= LIMITS.credit);
  { const before = seat.credit = 10; now += 1000 / 60; bl.step(1 / 60); assert.ok(seat.credit <= before + 1.01, 'one step of credit for one step of time'); }
  // Everybody only pings from here on: nobody is there, so the next to come gets a room.
  for (let s = 0; s < 190; s += 10) { now += 10e3; for (const id of ['a-0', 'a-1', 'b-0', 'b-1', 'c-0', 'c-1']) bl.message(id, {a: 'ping'}); }
  join('d-0', 'DDDD'); assert.ok(bl.room('d-0')); assert.equal(bl.seat('a-0'), null);
  bl.close();
});

test('request targets that are not paths have no URL', () => { for (const url of ['//', '//host/x', 'http://[']) assert.equal(requestUrl({url}), null); assert.equal(requestUrl({url: '/a?b=1'}).pathname, '/a'); });
