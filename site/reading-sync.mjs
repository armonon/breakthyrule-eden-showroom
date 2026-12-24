// Your collection on another device. A code made here (100 random bits) is both the address of your record on our server
// and the key it is locked with, in this browser, before it is sent: the server keeps a block it cannot read
// (server/reading/sync.mjs). Anyone with the code can open the collection, so it is shown only when asked for.
// window.btrReadingSync: code(), start(), join(code), stop({ forget }), sync(), state().
import * as store from '/site/reading-store.mjs?v=rr597aca101a';
const KEY = 'btr-reading-code', LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', API = '/api/reading';
let etag = null, last = '', busy = null, timer = 0, note = { at: 0, error: '' };
const tell = () => document.dispatchEvent(new CustomEvent('btr:reading-sync'));
export function clean(value) { const code = String(value || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); return code.length === 20 && [...code].every(ch => LETTERS.includes(ch)) ? code : ''; }
export const pretty = value => value.match(/.{5}/g).join('-');
export function code() { try { return clean(localStorage.getItem(KEY)); } catch { return ''; } }
export const state = () => ({ on: Boolean(code()), ...note });
const bytes = text => new TextEncoder().encode(text);
const sha = async text => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes(text)));
const address = async value => [...await sha('btr-reading address ' + value)].map(n => n.toString(16).padStart(2, '0')).join('');
const lock = async value => crypto.subtle.importKey('raw', await sha('btr-reading key ' + value), 'AES-GCM', false, ['encrypt', 'decrypt']);
const pipe = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
export async function seal(value, record) {
  const small = 'CompressionStream' in globalThis, plain = bytes(JSON.stringify(record)), body = small ? await pipe(plain, new CompressionStream('gzip')) : plain;
  const iv = crypto.getRandomValues(new Uint8Array(12)), locked = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lock(value), body));
  const all = new Uint8Array(13 + locked.length); all[0] = small ? 1 : 0; all.set(iv, 1); all.set(locked, 13);
  let out = ''; for (let i = 0; i < all.length; i += 8192) out += String.fromCharCode(...all.subarray(i, i + 8192));
  return btoa(out);
}
export async function open(value, data) {
  const all = Uint8Array.from(atob(data), ch => ch.charCodeAt(0));
  let body = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(1, 13) }, await lock(value), all.slice(13)));
  if (all[0] === 1) body = await pipe(body, new DecompressionStream('gzip'));
  const record = JSON.parse(new TextDecoder().decode(body));
  if (record?.v !== 1 || typeof record.books !== 'object') throw new Error('This collection could not be read.');
  return record;
}
async function call(method, at, body) {
  let response;
  try { response = await fetch(API + '?at=' + at, { method, cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) }); }
  catch { throw new Error('No connection just now. Your collection is safe on this device.'); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok && ![404, 409].includes(response.status)) throw new Error(data.error || 'Your collection could not be reached. Try again in a moment.');
  return { status: response.status, ...data };
}
async function round(value, { mustExist = false } = {}) {
  const at = await address(value);
  for (let attempt = 0; attempt < 4; attempt++) {
    const found = await call('GET', at);
    if (mustExist && found.status === 404) throw new Error('No collection is kept under this code. Check it against your other device.');
    etag = found.status === 404 ? null : found.etag;
    if (found.data) {
      const merged = store.merge(store.reading(), await open(value, found.data));
      last = JSON.stringify(merged);
      if (last !== JSON.stringify(store.reading())) store.adopt(merged);
      if (JSON.stringify(await open(value, found.data)) === last) return;
    }
    const record = store.reading(), sent = JSON.stringify(record), saved = await call('PUT', at, { data: await seal(value, record), etag });
    if (saved.status === 409) continue;
    last = sent; etag = saved.etag; return;
  }
  throw new Error('Two devices are saving at once. It will try again.');
}
export function sync(options) {
  const value = options?.code || code();
  if (!value) return Promise.resolve(false);
  return busy ||= round(value, options).then(() => { note = { at: Date.now(), error: '' }; return true; }, error => { note = { ...note, error: error.message }; throw error; }).finally(() => { busy = null; tell(); });
}
export async function start() {
  const value = [...crypto.getRandomValues(new Uint8Array(20))].map(n => LETTERS[n % 32]).join('');
  await sync({ code: value });
  localStorage.setItem(KEY, value); tell();
  return value;
}
export async function join(typed) {
  const value = clean(typed);
  if (!value) throw new Error('A code has 20 letters and numbers, like 7K2MQ-0RXWB-9D4TN-HJ5VC.');
  await sync({ code: value, mustExist: true });
  localStorage.setItem(KEY, value); tell();
}
export async function stop({ forget = false } = {}) {
  const value = code();
  if (forget && value) await call('DELETE', await address(value));
  localStorage.removeItem(KEY); etag = null; last = ''; note = { at: 0, error: '' }; tell();
}
document.addEventListener('btr:reading-change', () => { if (!code() || JSON.stringify(store.reading()) === last) return; clearTimeout(timer); timer = setTimeout(() => sync().catch(() => {}), 9000); });
addEventListener('visibilitychange', () => { if (!code()) return; if (document.visibilityState === 'visible' ? Date.now() - note.at > 60000 : timer && JSON.stringify(store.reading()) !== last) { clearTimeout(timer); sync().catch(() => {}); } });
if (code()) setTimeout(() => sync().catch(() => {}), 1200);
window.btrReadingSync = { code, start, join, stop, sync, state };
