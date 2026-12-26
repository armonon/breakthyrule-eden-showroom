#!/usr/bin/env node
// Eden local game server: serves the site, accounts, characters, presence and chat, plus a live WebSocket feed.
//
//   node server/eden-server.mjs [--port 8777] [--host 127.0.0.1] [--data server/data]
//
// HTTP (same contract multiplayer.js already uses):  /api/social/{me,register,login,recover,logout,character,sync,
// chat,wave,leave,beyond,beyond-chat}, plus /api/social/{world,ladder,progress} for the garden's shared state (server/world.mjs).  Live: WebSocket /api/social/live?connectionId=… — the client sends {t:'pose',x,z,yaw} up to
// 15×/s and {t:'punch'} when it throws one (server/brawl.mjs decides hits and knockdowns); the server pushes sync-shaped snapshots ({t:'snapshot',selfId,user,people,messages}) ~20×/s while
// anything changes and at once on chat. Also serves the static site with caching off (server/static-files.mjs decides
// what may be served), the prop editor's PUT /assets/props/scene.json (off unless EDEN_PROP_EDITOR=1), and a local deployment.js that switches the client into live mode.
// No dependencies: the WebSocket framing (RFC 6455) is implemented below.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createArena} from './arena.mjs';
import {createBrawl} from './brawl.mjs';
import {createWorld} from './world.mjs';
import {createExpeditionService} from './expedition.mjs';
import {createOpenWorldService} from './open-world.mjs';
import {createRuins} from './ruins.mjs';
import {createHoops} from './hoops.mjs';
import {createBreakline} from './breakline.mjs';
import {createOpenWorldForts} from './open-world-fort.mjs';
import {createValleyMind} from './valley-mind.mjs';
import {createValleyRaids} from './valley-raids.mjs';
import {createValleyWorld} from './valley-world.mjs';
import {createNuAppleWorld} from './nu-apple-world.mjs';
import {createOneWorld} from './one-world.mjs';
import {normalizeCharacter} from './character.mjs';
import {createHandler as createLabHandler, labFromEnv} from './lab/api.mjs';
import {createAddressReader, isDirectLocal} from './client-address.mjs';
import {createStaticFiles, sendFile, requestUrl} from './static-files.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, i, all) => arg.startsWith('--') ? [...pairs, [arg.slice(2), all[i + 1]]] : pairs, []));
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;
const PORT = Number(args.port || env.PORT || 8777), HOST = args.host || env.EDEN_HOST || '127.0.0.1';
const DATA = path.resolve(args.data || env.EDEN_DATA_DIR || path.join(ROOT, 'server', 'data'));
// Public hosting. Setting the public HTTPS origin turns on production mode: Secure cookies, that origin accepted,
// the prop editor and the local Garment Lab store switched off, revalidating static caching and security headers.
// The visitor's address (rate limits are per visitor, server/client-address.mjs) comes from the last X-Forwarded-For
// hop when the direct peer is a proxy on this computer (Tailscale Funnel, Caddy...). A proxy on another machine, or in
// another container, has to be named: EDEN_TRUSTED_PROXIES=172.16.0.0/12 (addresses or CIDR ranges, comma-separated).
// EDEN_TRUST_PROXY=0 ignores forwarded headers altogether.
const PUBLIC_ORIGIN = String(args['public-origin'] || env.EDEN_PUBLIC_ORIGIN || '').replace(/\/+$/, '');
const PRODUCTION = !!PUBLIC_ORIGIN;
if (PRODUCTION && (!/^https:\/\//.test(PUBLIC_ORIGIN) || new URL(PUBLIC_ORIGIN).origin !== PUBLIC_ORIGIN)) throw Error('EDEN_PUBLIC_ORIGIN must be an exact https:// origin, e.g. https://play.example.com');
const TRUST_SETTING = String(args['trust-proxy'] || env.EDEN_TRUST_PROXY || ''), TRUSTED_PROXIES = String(env.EDEN_TRUSTED_PROXIES || '');
const BEHIND_PROXY = /^(1|true|yes)$/i.test(TRUST_SETTING); // the operator says there is one, wherever it runs
const clientIp = createAddressReader({trust: !/^(0|false|no)$/i.test(TRUST_SETTING), proxies: TRUSTED_PROXIES});
// The prop editor (?edit) writes assets/props/scene.json into this checkout for whoever can reach it, so it takes
// EDEN_PROP_EDITOR=1, never runs in production mode, and answers only a browser on this very computer that came
// straight to localhost: not the network, and not a tunnel or proxy, which also connect from this computer.
const PROP_EDITOR = !PRODUCTION && /^(1|true|yes)$/i.test(String(env.EDEN_PROP_EDITOR || ''));
const LAB_ON = !PRODUCTION || /^(1|true|yes)$/i.test(String(env.EDEN_ENABLE_LAB || ''));
if (!PRODUCTION && !/^(127\.|::1$|localhost$)/.test(HOST)) console.warn(`Warning: listening on ${HOST} without EDEN_PUBLIC_ORIGIN (no Secure cookies, no security headers). Only do this on a trusted network.`);
if (BEHIND_PROXY && !TRUSTED_PROXIES && !/^(127\.|::1$|localhost$)/.test(HOST)) console.warn('EDEN_TRUST_PROXY is on, but only a proxy on this computer is believed. If yours runs elsewhere (another container, the host\'s edge), name it in EDEN_TRUSTED_PROXIES, or everybody behind it shares one rate limit.');
fs.mkdirSync(DATA, {recursive: true});
// For caps on how much one visitor may hold at once: null (no cap) when everybody arrives through a proxy we cannot
// believe, as they would all count as one visitor.
const visitorOf = req => BEHIND_PROXY && req.headers['x-forwarded-for'] && !clientIp.trusts(req) ? null : clientIp(req);

// ---------- persistence ----------
const store = {users: {}, sessions: {}};
const STORE_FILE = path.join(DATA, 'accounts.json');
try { Object.assign(store, JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'))); } catch (error) {
  // A missing file is a fresh install. A file that exists but will not parse must never be silently replaced.
  if (error.code !== 'ENOENT') throw Error(`Could not read ${STORE_FILE} (${error.message}). Restore it from a backup before starting.`);
}
// Sessions are kept under a hash of their token: a copy of the file signs nobody in. Older files kept the token itself;
// those are hashed here once, and the cookies out there keep working.
const sessionKey = token => 'sha256:' + crypto.createHash('sha256').update(token).digest('hex');
let migrated = false;
for (const [key, session] of Object.entries(store.sessions)) if (/^[a-f0-9]{64}$/.test(key)) { delete store.sessions[key]; store.sessions[sessionKey(key)] = session; migrated = true; }
const SESSION_DAYS = 30;
function pruneSessions() { // the cookie expires after 30 days; drop the server side too
  const cutoff = Date.now() - SESSION_DAYS * 864e5; let dropped = 0;
  for (const [t, s] of Object.entries(store.sessions)) if (!(s.created > cutoff) || !store.users[s.userId]) { delete store.sessions[t]; dropped++; }
  if (dropped) save();
}
// Written at most SAVE_DELAY after the first change, however many follow, as a whole file or not at all.
const SAVE_DELAY = 250;
let saveTimer = null, unsaved = false;
function writeStore() {
  const tmp = STORE_FILE + '.tmp', fd = fs.openSync(tmp, 'w', 0o600);
  try { fs.writeFileSync(fd, JSON.stringify(store, null, 1)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  fs.renameSync(tmp, STORE_FILE); unsaved = false;
}
function save(delay = SAVE_DELAY) {
  unsaved = true;
  saveTimer ??= setTimeout(() => {
    saveTimer = null;
    try { writeStore(); } catch (error) { console.error('Could not save accounts, trying again:', error.message); save(5000); }
  }, delay);
}

// ---------- accounts ----------
const PALETTE = ['#c8553d', '#2f6690', '#7a9e7e', '#b388eb', '#e0a458', '#3a7d44', '#d16666', '#5b8e7d', '#8f6593', '#4f6d7a'];
const hash = (secret, salt) => crypto.scryptSync(secret, salt, 32).toString('hex');
const nameKey = name => name.toLowerCase();
const publicUser = u => u && {id: u.id, name: u.name, character: u.character || null, color: u.color, progress: u.progress || null, expeditionStats: u.expeditionStats || null};
function validName(name) { return typeof name === 'string' && /^[A-Za-z0-9 _.-]{3,24}$/.test(name.trim()); }
function newSession(user) {
  const token = crypto.randomBytes(32).toString('hex');
  store.sessions[sessionKey(token)] = {userId: user.id, created: Date.now()};
  save();
  return token;
}
function userFromRequest(req) {
  const token = /(?:^|;\s*)eden_session=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
  const key = token && sessionKey(token), session = key && store.sessions[key];
  if (session && !(session.created > Date.now() - SESSION_DAYS * 864e5)) return {user: null, key: null};
  return session ? {user: store.users[session.userId] || null, key} : {user: null, key: null};
}
const SECURE = PRODUCTION ? '; Secure' : '';
const sessionCookie = token => `eden_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * SESSION_DAYS}${SECURE}`;
const clearCookie = `eden_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${SECURE}`;

// A guest's connection id is their key to the live socket, so others only ever see a keyed hash of it.
const GUEST_KEY = crypto.randomBytes(32);
const guestId = connectionId => 'guest:' + crypto.createHmac('sha256', GUEST_KEY).update(String(connectionId)).digest('base64url').slice(0, 16);

// simple per-key rate limiter (spent buckets are dropped once a minute)
const buckets = new Map();
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k); }, 60_000).unref();
function allow(key, perWindow, windowMs) {
  const now = Date.now(), b = buckets.get(key) || {count: 0, reset: now + windowMs};
  if (now > b.reset) { b.count = 0; b.reset = now + windowMs; }
  b.count++; buckets.set(key, b);
  return b.count <= perWindow;
}

// ---------- room state ----------
const presence = new Map(); // connectionId -> {userId|null, guestName, pose:{x,z,yaw}, seen, wave}
const messages = []; let messageId = 0; const nonces = new Map();
// Beyond Eden has its own chat: one channel for everyone on the Beyond Eden page, kept apart from the garden's.
const beyondMessages = [], beyondNonces = new Map(), beyondSeen = new Map(); // seen: account id or guest key -> {at: last poll, visitor}
const PRESENCE_TTL = 15000, MAX_MESSAGES = 80;
// How much one visitor (one address: a home, a cafe) and everybody together may hold at once.
const MAX_BODIES = 1500, BODIES_EACH = 40, MAX_LIVE = 600, LIVE_EACH = 24, MAX_BEYOND = 5000, BEYOND_EACH = 40;
const heldBy = (entries, visitor) => { let n = 0; if (visitor) for (const e of entries) if (e.visitor === visitor) n++; return n; };
const roomFor = (map, visitor, most, each) => map.size < most && heldBy(map.values(), visitor) < each;
let version = 0; // bumps on any change; live clients get a snapshot when it moves
function touch() { version++; }
function guestName(connectionId) { return 'Ghost ' + connectionId.slice(0, 4).toUpperCase(); }
// What the body is doing besides standing somewhere: height off the ground, crouched, the parkour move it is in and
// where it looks. Relayed as-is to other visitors (looks only); everything is bounded and from a fixed list.
const MOVES = new Set(['vault', 'dive', 'roll', 'slide', 'dash', 'hang', 'climb', 'ladderExit', 'warp', 'scramble', 'wallclimb', 'wallrun', 'bar', 'pipe', 'rope', 'hangdrop']);
function bodyState(pose) {
  const n = (v, lo, hi, d = 2) => Number.isFinite(v) ? +Math.max(lo, Math.min(hi, v)).toFixed(d) : 0;
  return {air: n(pose.air, 0, 200), crouch: pose.crouch ? 1 : 0, move: MOVES.has(pose.move) ? pose.move : '', moveFor: n(pose.moveFor, 0, 5), side: pose.side > 0 ? 1 : pose.side < 0 ? -1 : 0, look: n(pose.look, -1.5, 1.5)};
}
function setPose(connectionId, user, pose, visitor = null) {
  let p = presence.get(connectionId);
  if (!p) { p = {userId: null, visitor, zone: 'garden', pose: {x: 0, z: 12, yaw: Math.PI}, seen: 0, wave: 0}; presence.set(connectionId, p); touch(); }
  if (p.userId !== (user?.id || null)) { p.userId = user?.id || null; touch(); }
  p.seen = Date.now();
  if (pose && [pose.x, pose.z, pose.yaw].every(Number.isFinite) && Math.abs(pose.x) < 500 && Math.abs(pose.z) < 500) {
    const zone = p.zone; arena.pose(p, pose);
    const leftArena = zone === 'arena' && p.zone !== 'arena', blockedEntry = pose.zone === 'arena' && p.zone !== 'arena';
    if (!blockedEntry && !(p.arena?.dead && p.zone === 'arena') && (pose.x !== p.pose.x || pose.z !== p.pose.z || pose.yaw !== p.pose.yaw)) { p.pose = {x: +pose.x.toFixed(3), z: +pose.z.toFixed(3), yaw: +pose.yaw.toFixed(3)}; p.poseAt = Date.now(); p.poseTs = Number.isFinite(pose.ts) && pose.ts > 0 ? Math.round(pose.ts) : 0; touch(); }
    { const b = bodyState(pose), o = p.body; if (!o || o.air !== b.air || o.crouch !== b.crouch || o.move !== b.move || o.side !== b.side || o.look !== b.look) { p.body = b; touch(); } }
    if (zone !== p.zone || leftArena || p.zone === 'arena') touch();
  }
  return p;
}
function leave(connectionId) { brawl.leave(connectionId); hoops.leave(connectionId); breakline.leave(connectionId); ruins.leave(connectionId); if (presence.delete(connectionId)) touch(); }
setInterval(() => { const now = Date.now(); for (const [id, p] of presence) if (now - p.seen > PRESENCE_TTL && !liveSockets.has(id)) { presence.delete(id); touch(); } }, 2000);
function people() {
  const seenUsers = new Set(), list = [];
  for (const [id, p] of presence) {
    const u = p.userId && store.users[p.userId];
    if (u && seenUsers.has(u.id)) continue; // one avatar per account even with two tabs
    if (u) seenUsers.add(u.id);
    list.push({id: u ? u.id : guestId(id), name: u ? u.name : guestName(id), color: u ? u.color : '#9aa5a0', ghost: !u?.character,
      character: u?.character || null, x: p.pose.x, z: p.pose.z, yaw: p.pose.yaw, at: p.poseAt || 0, ts: p.poseTs || 0, wave: p.wave, zone: p.zone || 'garden', body: p.body || null, arena: arena.publicState(p)});
  }
  return list;
}
function snapshotFor(connectionId, user) {
  return {selfId: user ? user.id : guestId(connectionId), user: publicUser(user), people: people(), messages};
}
function postMessage(user, kind, text, nonce) {
  if (nonce && nonces.has(nonce)) return nonces.get(nonce);
  const message = {id: ++messageId, userId: user.id, name: user.name, color: user.color, kind, text, time: Math.floor(Date.now() / 1000)};
  messages.push(message); if (messages.length > MAX_MESSAGES) messages.shift();
  if (nonce) { nonces.set(nonce, message); if (nonces.size > 500) nonces.delete(nonces.keys().next().value); }
  if (kind === 'wave') for (const p of presence.values()) if (p.userId === user.id) p.wave = message.time;
  touch(); broadcast(true);
  return message;
}
const cleanChat = value => String(value || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 280);
function postBeyond(user, text, nonce) {
  if (nonce && beyondNonces.has(nonce)) return beyondNonces.get(nonce);
  const message = {id: ++messageId, userId: user.id, name: user.name, color: user.color, kind: 'chat', text, time: Math.floor(Date.now() / 1000)};
  beyondMessages.push(message); if (beyondMessages.length > MAX_MESSAGES) beyondMessages.shift();
  if (nonce) { beyondNonces.set(nonce, message); if (beyondNonces.size > 500) beyondNonces.delete(beyondNonces.keys().next().value); }
  return message;
}
function seenBeyond(key, visitor) {
  if (!beyondSeen.has(key)) { beyondOnline(); if (!roomFor(beyondSeen, visitor, MAX_BEYOND, BEYOND_EACH)) return; } // too many to be people: not counted
  beyondSeen.set(key, {at: Date.now(), visitor});
}
function beyondOnline() { const now = Date.now(); let count = 0; for (const [key, seen] of beyondSeen) if (now - seen.at > PRESENCE_TTL) beyondSeen.delete(key); else count++; return count; }

// ---------- social API ----------
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
async function social(action, req, res, body) {
  const ip = clientIp(req);
  const {user, key: signedIn} = userFromRequest(req);
  const reply = (data, headers = {}) => send(res, 200, JSON.stringify(data), {'Content-Type': 'application/json', ...headers});
  switch (action) {
    case 'me': return reply({user: publicUser(user)});
    case 'register': {
      if (!allow('register:' + ip, 10, 3600e3)) throw new HttpError(429, 'Too many new accounts from here. Try again later.');
      const name = String(body.name || '').trim(), password = String(body.password || '');
      if (!validName(name)) throw new HttpError(400, 'Names are 3-24 letters, numbers, spaces, dots, dashes or underscores.');
      if (password.length < 8) throw new HttpError(400, 'Passwords need at least 8 characters.');
      if (Object.values(store.users).some(u => u.nameKey === nameKey(name))) throw new HttpError(409, 'That name is taken.');
      const salt = crypto.randomBytes(16).toString('hex'), recoveryCode = crypto.randomBytes(9).toString('base64url');
      const id = crypto.randomUUID(), color = PALETTE[Object.keys(store.users).length % PALETTE.length];
      const u = store.users[id] = {id, name, nameKey: nameKey(name), salt, passwordHash: hash(password, salt), recoveryHash: hash(recoveryCode, salt), character: null, color, created: Date.now()};
      save();
      return reply({user: publicUser(u), recoveryCode}, {'Set-Cookie': sessionCookie(newSession(u))});
    }
    case 'login': case 'recover': {
      if (!allow('login:' + ip, 20, 600e3)) throw new HttpError(429, 'Too many attempts. Wait a few minutes.');
      const name = String(body.name || '').trim(), u = Object.values(store.users).find(x => x.nameKey === nameKey(name));
      if (action === 'login') {
        if (!u || !crypto.timingSafeEqual(Buffer.from(hash(String(body.password || ''), u.salt), 'hex'), Buffer.from(u.passwordHash, 'hex'))) throw new HttpError(401, 'That name and password do not match.');
        return reply({user: publicUser(u)}, {'Set-Cookie': sessionCookie(newSession(u))});
      }
      const password = String(body.password || '');
      if (!u || !crypto.timingSafeEqual(Buffer.from(hash(String(body.recoveryCode || ''), u.salt), 'hex'), Buffer.from(u.recoveryHash, 'hex'))) throw new HttpError(401, 'That name and recovery code do not match.');
      if (password.length < 8) throw new HttpError(400, 'Passwords need at least 8 characters.');
      const recoveryCode = crypto.randomBytes(9).toString('base64url');
      u.passwordHash = hash(password, u.salt); u.recoveryHash = hash(recoveryCode, u.salt);
      for (const [t, s] of Object.entries(store.sessions)) if (s.userId === u.id) delete store.sessions[t];
      save();
      return reply({user: publicUser(u), recoveryCode}, {'Set-Cookie': sessionCookie(newSession(u))});
    }
    case 'logout': if (signedIn) { delete store.sessions[signedIn]; save(); } touch(); return reply({ok: true}, {'Set-Cookie': clearCookie});
    case 'delete': {
      if (!user) throw new HttpError(401, 'Sign in first.');
      if (!crypto.timingSafeEqual(Buffer.from(hash(String(body.password || ''), user.salt), 'hex'), Buffer.from(user.passwordHash, 'hex'))) throw new HttpError(401, 'That password is not right.');
      delete store.users[user.id]; world.forget(user.id);
      for (const [t, s] of Object.entries(store.sessions)) if (s.userId === user.id) delete store.sessions[t];
      for (let i = messages.length - 1; i >= 0; i--) if (messages[i].userId === user.id) messages.splice(i, 1);
      for (let i = beyondMessages.length - 1; i >= 0; i--) if (beyondMessages[i].userId === user.id) beyondMessages.splice(i, 1);
      beyondSeen.delete(user.id);
      save(); touch(); broadcast(true);
      return reply({ok: true}, {'Set-Cookie': clearCookie});
    }
    case 'character': {
      if (!user) throw new HttpError(401, 'Sign in to save a character.');
      if (!allow('character:' + user.id, 20, 60e3)) throw new HttpError(429, 'Slow down a little.');
      const json = JSON.stringify(body.character ?? null);
      if (!body.character || typeof body.character !== 'object' || json.length > 16000) throw new HttpError(400, 'That character could not be saved.');
      user.character = normalizeCharacter(body.character); save(); touch(); broadcast(true);
      return reply({user: publicUser(user)});
    }
    case 'sync': {
      const id = String(body.connectionId || ''), visitor = visitorOf(req);
      if (!/^[\w-]{1,64}$/.test(id)) throw new HttpError(400, 'Bad request.');
      if (!presence.has(id) && !roomFor(presence, visitor, MAX_BODIES, BODIES_EACH)) throw new HttpError(429, 'Too many visitors from here.');
      setPose(id, user, body.pose, visitor); return reply(snapshotFor(id, user));
    }
    case 'chat': case 'wave': {
      if (!user?.character) throw new HttpError(401, 'Create a character to chat.');
      if (!allow('chat:' + user.id, 8, 10e3)) throw new HttpError(429, 'Slow down a little.');
      // Control characters and invisible direction overrides could hide or reorder what others see: drop them.
      const text = action === 'wave' ? 'waves' : cleanChat(body.text);
      if (!text) throw new HttpError(400, 'Say something first.');
      return reply({message: postMessage(user, action, text, typeof body.nonce === 'string' ? body.nonce.slice(0, 64) : null)});
    }
    case 'leave': leave(String(body.connectionId || '')); return reply({ok: true});
    // Beyond Eden chat: the page polls 'beyond' (messages after an id, who is signed in, how many are here) and posts with 'beyond-chat'.
    case 'beyond': {
      const key = user ? user.id : 'guest:' + String(body.connectionId || '').slice(0, 64);
      if (key !== 'guest:') seenBeyond(key, visitorOf(req));
      const after = Number.isFinite(+body.after) ? +body.after : 0;
      return reply({user: publicUser(user), online: beyondOnline(), messages: beyondMessages.filter(m => m.id > after)});
    }
    case 'beyond-chat': {
      if (!user?.character) throw new HttpError(401, 'Create a character in Eden to chat.');
      if (!allow('beyond:' + user.id, 8, 10e3)) throw new HttpError(429, 'Slow down a little.');
      const text = cleanChat(body.text);
      if (!text) throw new HttpError(400, 'Say something first.');
      seenBeyond(user.id, visitorOf(req));
      return reply({message: postBeyond(user, text, typeof body.nonce === 'string' ? body.nonce.slice(0, 64) : null)});
    }
    case 'world': return reply(world.state());
    case 'ladder': return reply(world.ladder(user, body));
    case 'progress': return reply(world.progress(user, body));
    default: throw new HttpError(404, 'Unknown action.');
  }
}

// ---------- WebSocket (RFC 6455, server side, text frames only) ----------
const liveSockets = new Map(); // connectionId -> {socket, req, sentVersion}
function wsAccept(req, socket) {
  const key = req.headers['sec-websocket-key'];
  if (!key || req.headers.upgrade?.toLowerCase() !== 'websocket') { socket.destroy(); return; }
  const connectionId = (requestUrl(req).searchParams.get('connectionId') || '').slice(0, 64), visitor = visitorOf(req);
  if (!/^[A-Za-z0-9-]{8,64}$/.test(connectionId) || !sameOrigin(req)) return wsRefuse(socket, '403 Forbidden');
  const before = liveSockets.get(connectionId);
  if (!before && !roomFor(liveSockets, visitor, MAX_LIVE, LIVE_EACH) || !presence.has(connectionId) && !roomFor(presence, visitor, MAX_BODIES, BODIES_EACH)) return wsRefuse(socket, '503 Service Unavailable');
  if (socket.destroyed) return; // gone already: its 'close' has been and will not come again
  const client = {socket, req, visitor, sentVersion: -1, lastPose: 0, heard: Date.now()};
  client.close = () => { if (liveSockets.get(connectionId) === client) { liveSockets.delete(connectionId); leave(connectionId); } };
  socket.on('close', client.close); socket.on('error', client.close);
  wsHandshake(socket, key);
  before?.socket.destroy();
  liveSockets.set(connectionId, client);
  setPose(connectionId, userFromRequest(req).user, null, visitor);
  sendSnapshot(connectionId, client);
  wsPush(client, frame(Buffer.from(JSON.stringify(world.state()))));
  wsPush(client, frame(Buffer.from(JSON.stringify(ruins.state()))));
  wsRead(socket, client, 65536, text => { try { onLiveMessage(connectionId, client, text); } catch (error) { console.error('live message failed:', error); } });
}
// Before the handshake: say why and close, without waiting for the other side.
function wsRefuse(socket, status) { if (!socket.destroyed) { socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); socket.destroySoon(); } }
// A close frame, a moment for it to arrive, then the socket goes whatever the other side does.
function wsHangUp(client, reason = Buffer.alloc(0)) {
  if (client.ended || client.socket.destroyed) return; client.ended = true;
  client.socket.end(frame(reason, 0x8)); setTimeout(() => client.socket.destroy(), 2000).unref();
}
// Everything we send goes through here. Snapshots skip a client that is behind (WS_BEHIND); one that reads nothing at
// all while the rest piles up is let go.
const WS_BEHIND = 256e3, WS_FULL = 8e6;
function wsPush(client, data) {
  if (client.ended || client.socket.destroyed) return;
  if (client.socket.writableLength > WS_FULL) client.socket.destroy(); else client.socket.write(data);
}
// Tokens: `rate` a second, `burst` saved up at most. False when there is none left.
function bucket(rate, burst) {
  let tokens = burst, at = performance.now();
  return () => { const now = performance.now(); tokens = Math.min(burst, tokens + (now - at) / 1000 * rate); at = now; return tokens >= 1 && !!tokens--; };
}
function wsHandshake(socket, key) {
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.setNoDelay(true);
}
// Reads masked client frames; a frame over `max` bytes, an unmasked one or a fragmented message closes the socket.
function wsRead(socket, client, max, onText) {
  let buffer = Buffer.alloc(0);
  // Far above what any page sends, even the bunch after a stall (a BREAKLINE page sends 60 a second); browsers only
  // send control frames to answer our pings. Past either, the socket is dropped.
  const mayFrame = bucket(400, 2400), mayControl = bucket(5, 40);
  socket.on('end', () => socket.destroy()); // half-closed: nothing more can come
  socket.on('data', chunk => {
    if (client.ended) return;
    client.heard = Date.now();
    buffer = Buffer.concat([buffer, chunk]);
    if (buffer.length > max + 16) { socket.destroy(); return; }
    while (buffer.length >= 2) {
      const opcode = buffer[0] & 0x0f, masked = buffer[1] & 0x80; let length = buffer[1] & 0x7f, offset = 2;
      if (length === 126) { if (buffer.length < 4) return; length = buffer.readUInt16BE(2); offset = 4; }
      else if (length === 127) { socket.destroy(); return; } // never needed: client messages are tiny
      if (!masked || length > max || (opcode & 0x8 && length > 125)) { socket.destroy(); return; }
      if (buffer.length < offset + 4 + length) return;
      const mask = buffer.subarray(offset, offset + 4), payload = Buffer.from(buffer.subarray(offset + 4, offset + 4 + length));
      for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
      buffer = buffer.subarray(offset + 4 + length);
      if (opcode === 0x8) { wsHangUp(client); return; }
      if (!(opcode & 0x8 ? mayControl() : mayFrame())) { socket.destroy(); return; }
      if (opcode === 0x9) { if (socket.writableLength < WS_BEHIND) wsPush(client, frame(payload, 0xA)); continue; }
      if (opcode === 0x1 && socket.writable) onText(payload.toString('utf8'));
      if (client.ended || socket.destroyed) return;
    }
  });
}
function frame(payload, opcode = 0x1) {
  const head = payload.length < 126 ? Buffer.from([0x80 | opcode, payload.length])
    : payload.length < 65536 ? Buffer.from([0x80 | opcode, 126, payload.length >> 8, payload.length & 255])
    : (() => { const h = Buffer.alloc(10); h[0] = 0x80 | opcode; h[1] = 127; h.writeBigUInt64BE(BigInt(payload.length), 2); return h; })();
  return Buffer.concat([head, payload]);
}
function onLiveMessage(connectionId, client, text) {
  let message; try { message = JSON.parse(text); } catch { return; }
  if (message.t === 'pose') {
    const now = Date.now(); if (now - client.lastPose < 50) return; client.lastPose = now; // ≤20/s per client
    setPose(connectionId, userFromRequest(client.req).user, message);
  } else if (message.t === 'attack' || message.t === 'shoot') {
    const p = presence.get(connectionId); if (p) arena.action(connectionId, p, message);
  } else if (message.t === 'punch') {
    const p = presence.get(connectionId); if (p) brawl.punch(connectionId, p);
  } else if (message.t === 'ruin') {
    ruins.add(connectionId, message.blast, client.visitor);
  } else if (message.t === 'hoops') {
    hoops.message(connectionId, message);
  } else if (message.t === 'bl' && text.length <= 2048) {
    breakline.message(connectionId, message);
  }
}
function sendSnapshot(connectionId, client) {
  if (client.socket.writableLength > WS_BEHIND) return; // a slow client skips frames instead of buffering forever
  client.sentVersion = version;
  wsPush(client, frame(Buffer.from(JSON.stringify({t: 'snapshot', ...snapshotFor(connectionId, userFromRequest(client.req).user)}))));
}
function broadcast(force = false) { for (const [id, c] of liveSockets) if (force || c.sentVersion !== version) sendSnapshot(id, c); }
setInterval(broadcast, 50); // ~20 snapshots/s, only to clients that are behind
// Keep-alive: a player standing still sends nothing, and hosting proxies close sockets that are idle for about a
// minute. Browsers answer pings automatically; a socket silent for 75 s is dead (lost Wi-Fi, sleeping phone).
setInterval(() => {
  const now = Date.now();
  for (const c of [...liveSockets.values(), ...expeditionSockets]) { if (now - c.heard > 75e3 || c.socket.destroyed) { c.socket.destroy(); c.close(); } else wsPush(c, frame(Buffer.alloc(0), 0x9)); }
}, 25e3).unref();
if (migrated) save();
pruneSessions(); setInterval(pruneSessions, 6 * 3600e3).unref();

// Arena combat events go straight out to everyone in the arena (and the snapshot carries health/scores).
const arena = createArena({root: ROOT, presence, emit(events) {
  const payload = frame(Buffer.from(JSON.stringify({t: 'arena', events})));
  for (const [id, c] of liveSockets) if (presence.get(id)?.zone === 'arena') wsPush(c, payload);
  touch();
}});

// Brawl events (punches, knockdowns) go to everyone in the same zone.
const brawl = createBrawl({presence, emit(zone, events) {
  const payload = frame(Buffer.from(JSON.stringify({t: 'brawl', events})));
  for (const [id, c] of liveSockets) if ((presence.get(id)?.zone || 'garden') === zone) wsPush(c, payload);
}});

// Shared ruins (server/ruins.mjs): each blast at the landmarks goes to every other live client.
const ruins = createRuins({emit(payload, except) {
  const data = frame(Buffer.from(JSON.stringify(payload)));
  for (const [id, c] of liveSockets) if (id !== except) wsPush(c, data);
}});

// Online basketball at the Orchard Court (server/hoops.mjs): only the people in a game hear about it.
const hoops = createHoops({
  send(id, payload) { const c = liveSockets.get(id); if (c && c.socket.writableLength < WS_BEHIND) wsPush(c, frame(Buffer.from(JSON.stringify(payload)))); },
  who(id) { const u = store.users[presence.get(id)?.userId]; return u ? {name: u.name, character: u.character || null} : {name: guestName(id)}; }
});

// Online BREAKLINE (server/breakline.mjs): rooms of eight, bots in the empty seats; only the people in a room hear about it.
const breakline = createBreakline({
  send(id, payload) { const c = liveSockets.get(id); if (c && c.socket.writableLength < WS_BEHIND) wsPush(c, frame(Buffer.from(typeof payload === 'string' ? payload : JSON.stringify(payload)))); },
  who(id) { const u = store.users[presence.get(id)?.userId]; return u ? {name: u.name} : null; },
  visitor(id) { return liveSockets.get(id)?.visitor || null; }
});

// Shared garden state (the Fools' Ladder) goes to every live client.
const world = createWorld({store, save, allow, emit(payload) {
  const data = frame(Buffer.from(JSON.stringify(payload)));
  for (const c of liveSockets.values()) wsPush(c, data);
}});

const expedition = createExpeditionService({storageDir:args['expedition-memory']==='true'?null:path.join(DATA,'expedition'),onResult(userId, result) {
  const user=store.users[userId]; if(!user)return;
  const previous=user.expeditionStats || {};
  // Keep authoritative results separate from the client-editable garden progress payload.
  user.expeditionStats={runs:(previous.runs||0)+1, escapes:(previous.escapes||0)+(result.status==='escaped'?1:0), bestPages:Math.max(previous.bestPages||0,result.pages)};
  save();
}});
// The open world keeps only what players changed; the map itself comes from the seed (server/open-world.mjs).
const openWorld = createOpenWorldService({directory:path.join(DATA,'open-world')});
// Forts in the open world: one shared fort world per seed, built on that seed's own ground (server/open-world-fort.mjs).
const openForts = createOpenWorldForts({directory:path.join(DATA,'open-world'),runtime:openWorld.runtime,buildingBoxes:openWorld.buildingBoxes});
setInterval(()=>{try{openForts.tick();}catch(error){console.error('Open world fort tick failed:',error.message);}},100).unref();
// Beyond Eden's live socket (/api/expedition/live): snapshots down, poses up, instead of an ndjson stream and about
// eight HTTP POSTs a second. The cookie names the account; the expedition token comes in the first message, never the
// URL. Every message goes through expedition.connect(), which checks it like the HTTP path; this part only bounds
// what arrives: frames up to 16 KB (the HTTP body limit), at most 40 messages a second, a hello within 10 s.
const expeditionSockets = new Set();
function expeditionSocketAccept(req, socket) {
  const key = req.headers['sec-websocket-key'];
  if (!key || req.headers.upgrade?.toLowerCase() !== 'websocket') { socket.destroy(); return; }
  const visitor = visitorOf(req);
  if (!sameOrigin(req)) return wsRefuse(socket, '403 Forbidden');
  if (!roomFor(expeditionSockets, visitor, MAX_LIVE, LIVE_EACH)) return wsRefuse(socket, '503 Service Unavailable');
  if (socket.destroyed) return;
  wsHandshake(socket, key);
  const client = {socket, visitor, heard: Date.now()}, user = userFromRequest(req).user;
  let windowStart = Date.now(), count = 0, said = false;
  const send = value => { if (socket.writableLength < WS_BEHIND) wsPush(client, frame(Buffer.from(JSON.stringify(value)))); };
  const hangUp = () => wsHangUp(client, Buffer.from([0x03, 0xf0])); // 1008, policy
  const live = expedition.connect({user, ip: clientIp(req), send, close: hangUp, validate: () => !socket.destroyed && userFromRequest(req).user?.id === user?.id});
  expeditionSockets.add(client);
  const hello = setTimeout(() => { if (!said) hangUp(); }, 10e3);
  wsRead(socket, client, 16384, text => {
    const now = Date.now(); if (now - windowStart >= 1000) { windowStart = now; count = 0; }
    if (++count > 40) { hangUp(); return; }
    let message; try { message = JSON.parse(text); } catch { hangUp(); return; }
    try { if (!live.message(message)) hangUp(); else said = true; } catch (error) { console.error('expedition socket message failed:', error); hangUp(); }
  });
  client.close = () => { clearTimeout(hello); expeditionSockets.delete(client); live.close(); };
  socket.on('close', client.close); socket.on('error', client.close);
}
setInterval(()=>{try{expedition.tick();}catch(error){console.error('Expedition checkpoint failed; service stopped accepting commands:',error.message);}},1000/60).unref();

// ---------- HTTP ----------
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.wasm': 'application/wasm',
  '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json'};
// Production pages get the same headers netlify.toml sets for the static site.
const SECURITY_HEADERS = PRODUCTION ? {'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Content-Security-Policy': "frame-ancestors 'self'", 'Strict-Transport-Security': 'max-age=31536000'} : {};
// Static caching for a host far from its players (one round trip per file adds up over ~300 files):
// pages and data revalidate so a new deploy shows at once; files whose URL carries a content hash (?v=<16 hex>,
// written by tools/ship.sh) never change, so browsers keep them; other files are reused for an hour and refreshed
// in the background after that.
function cachePolicy(file, url) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.html' || ext === '.json' || ext === '.webmanifest') return 'no-cache';
  if (/^[0-9a-f]{16}$/.test(url.searchParams.get('v') || '')) return 'public, max-age=31536000, immutable';
  return 'public, max-age=3600, stale-while-revalidate=604800';
}
// Text, data and models compress well; images, audio and video are already compressed. Each file is compressed
// once per version and kept in memory (bounded).
const COMPRESSIBLE = /^(text\/|application\/(javascript|json|xml|wasm)|image\/svg|model\/gltf)/;
const packedCache = new Map(); let packedBytes = 0;
function compressed(file, etag, size, type, accept = '') {
  if (size < 1024 || size > 8e6 || !COMPRESSIBLE.test(type) || /\.(ktx2|basis|drc|mp4|webm|mp3|ogg|m4a|woff2?|zip|gz|br)$/i.test(file)) return null;
  const encoding = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
  if (!encoding) return null;
  const key = encoding + ' ' + file + ' ' + etag;
  let hit = packedCache.get(key);
  if (!hit) {
    const raw = fs.readFileSync(file);
    const body = encoding === 'br' ? zlib.brotliCompressSync(raw, {params: {[zlib.constants.BROTLI_PARAM_QUALITY]: 6, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length}}) : zlib.gzipSync(raw, {level: 6});
    hit = body.length < raw.length * 0.9 ? {encoding, body} : {encoding: null};
    packedCache.set(key, hit); packedBytes += hit.body?.length || 0;
    while (packedBytes > 256e6 && packedCache.size) { const [k, v] = packedCache.entries().next().value; packedCache.delete(k); packedBytes -= v.body?.length || 0; }
  }
  return hit.encoding ? hit : null;
}
function send(res, status, body, headers = {}) { res.writeHead(status, {'Cache-Control': 'no-store', ...SECURITY_HEADERS, ...headers}); res.end(body); }
const trustedOrigins=new Set((process.env.EDEN_ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean));
if(PRODUCTION)trustedOrigins.add(PUBLIC_ORIGIN);
for(const origin of trustedOrigins){const parsed=new URL(origin);if(!['http:','https:'].includes(parsed.protocol)||parsed.origin!==origin)throw Error('EDEN_ALLOWED_ORIGINS must contain exact HTTP(S) origins only.');}
function sameOrigin(req) { const origin = req.headers.origin; return !origin || origin === `http://${req.headers.host}` || trustedOrigins.has(origin); }
function readBody(req, limit = 65536) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new HttpError(413, 'Too large.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8'))); req.on('error', reject);
  });
}
const LOCAL_DEPLOYMENT = `'use strict';window.showroomDeployment=${JSON.stringify({mode: 'local', libraryApi:null, musicApi:null, socialApi: '/api/social/', realtime: '/api/social/live', expeditionRealtime: '/api/expedition/live'})};`;

// Garment Lab API (server/lab/): orders kept in server/data/lab unless LAB_DATA_DIR says otherwise.
const LAB_ENV = {...process.env, LAB_DATA_DIR: process.env.LAB_DATA_DIR || path.join(DATA, 'lab')};
const labHandle = createLabHandler(() => labFromEnv(LAB_ENV), LAB_ENV);
function readRaw(req, limit = 5 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new HttpError(413, 'Request too large.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8'))); req.on('error', reject);
  });
}

// Thy Valley: optional minds for the villagers, from the language model on this computer (server/valley-mind.mjs).
const valleyMind = createValleyMind();
// and raids between players' saved villages, each one played again here to check it (server/valley-raids.mjs).
const valleyRaids = createValleyRaids({dir:path.join(DATA,'valley')});
// and the one shared valley everybody can watch, lived here (server/valley-world.mjs).
const valleyWorld = createValleyWorld({dir:path.join(DATA,'valley')});
// Nu Apple's residents: one city lived here for everybody in the open match (server/nu-apple-world.mjs).
const CITY_ORIGINS = new Set(['https://breakthyrule.com','https://www.breakthyrule.com']);
const nuAppleWorld = createNuAppleWorld({dir:path.join(DATA,'nu-apple')});
// The One World: one land without an edge that everybody watches grow (server/one-world.mjs).
const oneWorld = createOneWorld({dir:path.join(DATA,'one-world'),valley:path.join(DATA,'valley','world.json')});

const findStatic = createStaticFiles({root: ROOT, privateDirs: [DATA, LAB_ENV.LAB_DATA_DIR]});
const server = http.createServer(async (req, res) => {
  try {
    const url = requestUrl(req); if (!url) throw new HttpError(400, 'Bad request.');
    if(url.pathname==='/api/expedition' || url.pathname==='/api/expedition/events') {
      if(!sameOrigin(req)) throw new HttpError(403,'Cross-site request refused.');
      if(req.method==='GET' && url.pathname==='/api/expedition') return send(res,200,JSON.stringify(expedition.available()),{'Content-Type':'application/json'});
      if(req.method!=='POST') throw new HttpError(405,'Method not allowed.');
      let body;try {body=JSON.parse(await readBody(req,16384));} catch(error) {if(error.status)throw error;throw new HttpError(400,'Bad request.');}
      const {user}=userFromRequest(req);
      if(url.pathname.endsWith('/events')) {
        if(!body || typeof body!=='object') throw new HttpError(400,'Bad request.');
        // One authenticated stream per membership. Never put capability tokens in URLs.
        let opened=false;
        const unsubscribe=expedition.subscribe(body.token,user,value=>{
          if(!opened){res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store','X-Accel-Buffering':'no'});opened=true;}
          if(res.destroyed)return;
          if(res.writableLength>256*1024){res.destroy();return;}
          res.write(JSON.stringify(value)+'\n');
        },()=>res.end(),()=>!user || userFromRequest(req).user?.id===user.id,body.generation,body.connectionEpoch);
        res.on('close',unsubscribe);return;
      }
      const result=expedition.command(body,{user,ip:clientIp(req)});
      return send(res,200,JSON.stringify(result),{'Content-Type':'application/json'});
    }
    if(url.pathname.startsWith('/api/valley/')) {
      // Raids come from the public site too, through its own address (netlify.toml): a village is owned by its secret, not by
      // a cookie, so another origin can do nothing a stranger could not. Everything else here stays same-origin.
      if(!sameOrigin(req) && !(url.pathname==='/api/valley/raids' && CITY_ORIGINS.has(req.headers.origin))) throw new HttpError(403,'Cross-site request refused.');
      if(await valleyMind.handle(req,res,url,{readBody,send,ip:clientIp(req)})) return;
      if(await valleyRaids.handle(req,res,url,{readBody,send,ip:clientIp(req)})) return;
      if(await valleyWorld.handle(req,res,url,{send,ip:clientIp(req)})) return;
      throw new HttpError(404,'Not found.');
    }
    if(url.pathname.startsWith('/api/nu-apple/')) {
      // The shop's own site (static, on Netlify) shows this same city: these two addresses, and only this API, may ask
      // from there. No cookies are allowed across, so a visitor from there has no account here.
      const fromShop=CITY_ORIGINS.has(req.headers.origin);res.setHeader('Vary','Origin');
      if(fromShop)res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
      if(req.method==='OPTIONS'&&fromShop)return send(res,204,'',{'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400'});
      if(req.method!=='GET' && !fromShop && !sameOrigin(req)) throw new HttpError(403,'Cross-site request refused.');
      if(await nuAppleWorld.handle(req,res,url,{readBody,send,ip:clientIp(req),name:userFromRequest(req).user?.name})) return;
      throw new HttpError(404,'Not found.');
    }
    if(url.pathname.startsWith('/api/one-world/')) {
      // read only and the same for everybody, so the shop's own site may ask too
      res.setHeader('Vary','Origin');if(CITY_ORIGINS.has(req.headers.origin))res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
      if(await oneWorld.handle(req,res,url,{send,ip:clientIp(req)})) return;
      throw new HttpError(404,'Not found.');
    }
    if(url.pathname.startsWith('/api/open-world/')) {
      if(req.method!=='GET' && !sameOrigin(req)) throw new HttpError(403,'Cross-site request refused.');
      if(/\/fort(\/events)?$/.test(url.pathname)) { if(!sameOrigin(req)) throw new HttpError(403,'Cross-site request refused.'); if(await openForts.handle(req,res,url,readBody,clientIp(req))) return; }
      if(await openWorld.handle(req,res,url,readBody,clientIp(req))) return;
      throw new HttpError(404,'Not found.');
    }
    if (url.pathname === '/healthz') return send(res, 200, JSON.stringify({ok: true, live: liveSockets.size, uptime: Math.round(process.uptime())}), {'Content-Type': 'application/json'});
    if (url.pathname.startsWith('/api/lab/')) {
      // Shop orders live in the Netlify function in production; a second store here would split customer data.
      if (!LAB_ON) throw new HttpError(404, 'The Garment Lab runs on the main site.');
      const raw = req.method === 'GET' || req.method === 'HEAD' ? '' : await readRaw(req);
      const local = new URL(url.pathname + url.search, `http://${req.headers.host || 'localhost'}`);
      const r = await labHandle({method: req.method, url: local, headers: req.headers, rawBody: raw});
      res.writeHead(r.status, r.headers); return res.end(r.body);
    }
    if (url.pathname.startsWith('/api/social/')) {
      if (!sameOrigin(req)) throw new HttpError(403, 'Cross-site request refused.');
      const raw = req.method === 'POST' ? await readBody(req) : '';
      let body = {}; if (raw) { try { body = JSON.parse(raw); } catch { throw new HttpError(400, 'Bad request.'); } }
      return await social(url.pathname.slice('/api/social/'.length), req, res, body);
    }
    if (url.pathname === '/deployment.js') return send(res, 200, LOCAL_DEPLOYMENT, {'Content-Type': TYPES['.js']});
    if (req.method === 'PUT' && url.pathname === '/assets/props/scene.json') {
      if (!PROP_EDITOR || !isDirectLocal(req)) throw new HttpError(404, 'The prop editor is off. Start the server with EDEN_PROP_EDITOR=1 and open it at localhost on the same computer.');
      if (!sameOrigin(req)) throw new HttpError(403, 'Cross-site request refused.');
      const data = JSON.parse(await readBody(req, 2e6));
      if (!Array.isArray(data.props) || !data.props.every(e => typeof e.url === 'string' && e.url.startsWith('/assets/props/') && Array.isArray(e.placements))) throw new HttpError(400, 'invalid scene');
      const target = path.join(ROOT, 'assets', 'props', 'scene.json'), stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
      if (fs.existsSync(target)) fs.copyFileSync(target, target + '.bak-' + stamp);
      fs.writeFileSync(target, JSON.stringify(data, null, 1) + '\n');
      return send(res, 204, '');
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed.');
    const found = findStatic(url.pathname); if (!found) throw new HttpError(404, 'Not found.');
    const {file, stat} = found, type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    if (!PRODUCTION) res.writeHead(200, {'Content-Type': type, 'Cache-Control': 'no-store', 'Content-Length': stat.size});
    else {
      const etag = `W/"${stat.size.toString(36)}-${Math.floor(stat.mtimeMs).toString(36)}"`, cache = cachePolicy(file, url);
      if (req.headers['if-none-match'] === etag) { res.writeHead(304, {ETag: etag, 'Cache-Control': cache, ...SECURITY_HEADERS}); return res.end(); }
      const packed = compressed(file, etag, stat.size, type, req.headers['accept-encoding']);
      res.writeHead(200, {'Content-Type': type, 'Cache-Control': cache, ETag: etag, Vary: 'Accept-Encoding', ...(packed ? {'Content-Encoding': packed.encoding, 'Content-Length': packed.body.length} : {'Content-Length': stat.size}), ...SECURITY_HEADERS});
      if (packed) return res.end(req.method === 'HEAD' ? undefined : packed.body);
    }
    if (req.method === 'HEAD') return res.end();
    sendFile(file, res);
  } catch (error) {
    const status = error.status || 500;
    if (status === 500) console.error(error);
    if (res.headersSent) { res.destroy(); return; } // too late to say anything: never throw from here
    send(res, status, JSON.stringify({error: status === 500 ? 'Server error.' : error.message}), {'Content-Type': 'application/json'});
  }
});
server.on('upgrade', (req, socket) => {
  socket.on('error', () => {}); // from here on the socket is ours: a reset at any moment must not end the process
  try {
    const pathname = requestUrl(req)?.pathname;
    if (pathname === '/api/social/live') wsAccept(req, socket);
    else if (pathname === '/api/expedition/live') expeditionSocketAccept(req, socket);
    else socket.destroy();
  } catch (error) { console.error('live connection failed:', error); socket.destroy(); }
});
server.listen(PORT, HOST, () => console.log(`Eden server: http://${HOST}:${server.address().port}/  (live multiplayer on, data in ${DATA}${PRODUCTION ? `, public at ${PUBLIC_ORIGIN}${BEHIND_PROXY ? ', behind a proxy' : ''}` : ''})`));
let stopping=false;
function shutdown(){if(stopping)return;stopping=true;
  valleyRaids.close();
  valleyWorld.close();
  nuAppleWorld.close();
  oneWorld.close();
  try{openForts.close();}catch(error){console.error('Open world forts did not close cleanly:',error.message);}
  try{expedition.close();}
  catch(error){console.error('Shutdown persistence failed:',error.message);process.exitCode=1;}
  try{clearTimeout(saveTimer);if(unsaved)writeStore();}
  catch(error){console.error('Shutdown persistence failed:',error.message);process.exitCode=1;}
  server.close();for(const client of [...liveSockets.values(), ...expeditionSockets])client.socket.destroy();
  setTimeout(()=>process.exit(process.exitCode||0),50);
}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
