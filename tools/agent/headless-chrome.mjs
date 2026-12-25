// Minimal headless Chrome driver over the DevTools Protocol, real GPU via Metal (no Puppeteer download).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { tempDir } from './chrome-profile.mjs';
const CHROME = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function openPage({ width = 1280, height = 800, deviceScaleFactor = 1, mobile = false, headless = true, flags = [] } = {}) {
  // EDEN_CDP=PORT: use a Chrome that is already running (started once with the same flags) and open a fresh tab in it.
  // Starting Chrome launches half a dozen programs, and when macOS is slow to vet new programs that takes a minute.
  let page, profile, port = +process.env.EDEN_CDP || 0;
  if (port) { page = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const id = page.id; profile = { remove: () => fetch(`http://127.0.0.1:${port}/json/close/${id}`).catch(() => {}) }; }
  else {
  port = 11000 + Math.floor(Math.random() * 4000); profile = tempDir('eden-cdp-');
  const chrome = profile.adopt(spawn(CHROME, [...(headless?['--headless=new']:[]), ...flags, `--remote-debugging-port=${port}`, `--user-data-dir=${profile.dir}`, `--window-size=${width},${height}`, '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' }));
  // Never leave the browser or its ~200 MB profile behind: if this script is stopped (Ctrl-C, SIGTERM, SIGHUP) or
  // crashes before close(), tempDir kills its Chrome and deletes the profile (orphans kept drawing for days and
  // slowed every other measurement on the machine; left profiles filled the disk).
  for (let i = 0; i < 450 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {} await sleep(200); }
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r, { once: true }));
  let nextId = 1; const pending = new Map(), problems = [], listeners=new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); const p = pending.get(m.id);
    if (p) { pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); return; }
    for(const fn of listeners.get(m.method)||[])fn(m.params);
    if (m.method === 'Runtime.exceptionThrown') problems.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 500));
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) problems.push(m.params.type + ' ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 500));
  });
  const send = (method, params = {}) => { const id = nextId++; ws.send(JSON.stringify({ id, method, params })); return new Promise((resolve, reject) => pending.set(id, { resolve, reject })); };
  const evaluate = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || JSON.stringify(r.exceptionDetails)).slice(0, 800)); return r.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
  if(mobile)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  // Modules imported without a version stamp would otherwise come from this browser's cache after an edit.
  if (process.env.EDEN_CDP) { await send('Network.enable').catch(() => {}); await send('Network.setCacheDisabled', { cacheDisabled: true }).catch(() => {}); }
  if (process.env.EDEN_CDP) await send('Storage.clearDataForOrigin', { origin: process.env.EDEN_ORIGIN || 'http://127.0.0.1:8882', storageTypes: 'local_storage,indexeddb,cache_storage,service_workers' }).catch(() => {});
  const shot = async file => { const r = await Promise.race([send('Page.captureScreenshot', { format: 'jpeg', quality: 88, fromSurface: true }), sleep(20000).then(() => null)]); if (r) fs.writeFileSync(file, Buffer.from(r.data, 'base64')); return !!r; };
  const ready = () => evaluate(`new Promise((res,rej)=>{const t=performance.now();(function w(){const s=window.breakThyRuleShowroom?.getState?.();if(s?.ready)res(true);else if(performance.now()-t>180000)rej(Error('never ready'));else setTimeout(w,250);})();})`);
  const close = () => profile.remove();
  return { on(method,fn){if(!listeners.has(method))listeners.set(method,[]);listeners.get(method).push(fn);},send, evaluate, shot, ready, close, problems, goto: url => send('Page.navigate', { url }) };
}
