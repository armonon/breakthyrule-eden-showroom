// Cutting the background out of a picture: by itself, by colour, or by hand with an eraser. All on this device.
import { inkBox, keepPicture, picture, toBlob } from './art-store.mjs?v=1';
const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter(k => k != null)); return n; };
const canvas = (w, hh) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(hh)); return c; };
let worker = null;
function subject(pixels) {
  worker ||= new Worker('/site/cutout-worker.mjs?v=1', { type: 'module' });
  return new Promise((ok, no) => { const t = setTimeout(() => no(new Error('slow')), 90000), done = f => v => { clearTimeout(t); worker.onmessage = worker.onerror = null; f(v); }; worker.onmessage = e => e.data.mask ? done(ok)(e.data.mask) : done(no)(new Error(e.data.error)); worker.onerror = () => { worker = null; done(no)(new Error('The cut-out could not start.')); }; worker.postMessage({ pixels }, [pixels.buffer]); });
}
const box = (a, w, hh, r) => { // mean over a square, one line at a time
  const t = new Float32Array(a.length), o = new Float32Array(a.length);
  for (let y = 0; y < hh; y++) { let s = 0, n = 0, at = y * w; for (let x = 0; x < Math.min(r, w); x++) { s += a[at + x]; n++; } for (let x = 0; x < w; x++) { if (x + r < w) { s += a[at + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[at + x - r - 1]; n--; } t[at + x] = s / n; } }
  for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = 0; y < Math.min(r, hh); y++) { s += t[y * w + x]; n++; } for (let y = 0; y < hh; y++) { if (y + r < hh) { s += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n--; } o[y * w + x] = s / n; } }
  return o;
};
/** The rough shape follows the picture's own edges (guided filter). */
function follow(guide, mask, w, hh, r) {
  const mul = (a, b) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] * b[i]; return o; }, mi = box(guide, w, hh, r), mp = box(mask, w, hh, r), ii = box(mul(guide, guide), w, hh, r), ip = box(mul(guide, mask), w, hh, r), A = new Float32Array(w * hh), B = new Float32Array(w * hh);
  for (let i = 0; i < A.length; i++) { const v = ii[i] - mi[i] * mi[i]; A[i] = (ip[i] - mi[i] * mp[i]) / (v + 4e-4); B[i] = mp[i] - A[i] * mi[i]; }
  const a = box(A, w, hh, r), b = box(B, w, hh, r), o = new Float32Array(A.length); for (let i = 0; i < o.length; i++) o[i] = a[i] * guide[i] + b[i]; return o;
}
/** Everything of one colour, soft at its edge. from: pixel indexes to spread from, or null for the whole picture. mask: 0..255, lowered in place. */
export function dropColour(d, w, hh, mask, colour, reach, from) {
  const [r, g, b] = colour, near = reach * .7, far = reach * 1.25, gone = i => { const o = i * 4, dist = Math.hypot(d[o] - r, d[o + 1] - g, d[o + 2] - b); return dist <= near ? 0 : dist >= far ? 1 : (dist - near) / (far - near); };
  if (!from) { for (let i = 0; i < mask.length; i++) if (mask[i]) mask[i] = Math.min(mask[i], gone(i) * 255); return; }
  const seen = new Uint8Array(w * hh), stack = new Int32Array(w * hh + 4); let n = 0; for (const i of from) if (!seen[i]) { seen[i] = 1; stack[n++] = i; }
  while (n) { const i = stack[--n], k = d[i * 4 + 3] < 8 ? 0 : gone(i); if (k === 1) continue; mask[i] = Math.min(mask[i], k * 255); if (k > .5) continue; const x = i % w; if (x && !seen[i - 1]) { seen[i - 1] = 1; stack[n++] = i - 1; } if (x < w - 1 && !seen[i + 1]) { seen[i + 1] = 1; stack[n++] = i + 1; } if (i >= w && !seen[i - w]) { seen[i - w] = 1; stack[n++] = i - w; } if (i < w * (hh - 1) && !seen[i + w]) { seen[i + w] = 1; stack[n++] = i + w; } }
}
/** The one colour round the edge of a picture, or null when the edge has many. */
export function edgeColour(d, w, hh) {
  const at = [], step = Math.max(1, (w + hh) / 300 | 0); for (let x = 0; x < w; x += step) at.push(x, (hh - 1) * w + x); for (let y = 0; y < hh; y += step) at.push(y * w, y * w + w - 1);
  const mid = k => { const v = at.map(i => d[i * 4 + k]).sort((a, b) => a - b); return v[v.length >> 1]; }, c = [mid(0), mid(1), mid(2)], same = at.filter(i => d[i * 4 + 3] > 200 && Math.hypot(d[i * 4] - c[0], d[i * 4 + 1] - c[1], d[i * 4 + 2] - c[2]) < 30).length;
  return same > at.length * .86 ? { colour: c, from: at } : null;
}

/** Opens the cutter over the page. layer: an image layer. blobOf(): its whole picture. Resolves { id, width, height } of the new picture, or null. */
export async function openCutout({ blob, name = 'Picture' }) {
  const source = await createImageBitmap(blob), k = Math.min(1, (matchMedia('(pointer:coarse)').matches ? 1300 : 2000) / Math.max(source.width, source.height)), W = Math.round(source.width * k), H = Math.round(source.height * k);
  const small = canvas(W, H), sx = small.getContext('2d', { willReadFrequently: true }); sx.drawImage(source, 0, 0, W, H); const pixels = sx.getImageData(0, 0, W, H).data;
  let mask = new Uint8ClampedArray(W * H).fill(255), tool = 'colour', reach = 40, size = 40, spread = true, busy = false, view = { k: 1, x: 0, y: 0 }; const past = [];
  const maskC = canvas(W, H), mx = maskC.getContext('2d'), maskI = mx.createImageData(W, H), show = h('canvas', { className: 'cut-view', width: W, height: H }), vx = show.getContext('2d'), pane = h('div', { className: 'cut-pane' }, show), note = h('p', { className: 'cut-note', role: 'status', ariaLive: 'polite' });
  const button = (text, on, props = {}) => h('button', { type: 'button', textContent: text, onclick: on, ...props });
  const auto = button('Cut out by itself', () => byItself()), tools = { colour: button('Remove a colour', () => pick('colour')), erase: button('Erase', () => pick('erase')), restore: button('Bring back', () => pick('restore')) };
  const reachIn = h('input', { type: 'range', min: 5, max: 160, value: reach, ariaLabel: 'How close a colour has to be' }), sizeIn = h('input', { type: 'range', min: 6, max: 260, value: size, ariaLabel: 'Brush size' }), all = h('input', { type: 'checkbox' }), undo = button('Undo', () => { if (past.length) { mask = past.pop(); paint(); } }), zoomIn = h('input', { type: 'range', min: 1, max: 6, step: .1, value: 1, ariaLabel: 'Zoom' });
  const reachRow = h('label', {}, 'Closeness ', reachIn), allRow = h('label', {}, all, ' Everywhere in the picture'), sizeRow = h('label', {}, 'Brush ', sizeIn), done = button('Use this', () => finish(), { className: 'solid' }), cancel = button('Cancel', () => dialog.close());
  const dialog = h('dialog', { className: 'cut-dialog', ariaLabel: 'Cut out the background' }, h('header', {}, h('h2', { textContent: 'Cut out the background' }), cancel), h('div', { className: 'cut-tools' }, auto, ...Object.values(tools), undo), h('div', { className: 'cut-options' }, reachRow, allRow, sizeRow, h('label', {}, 'Zoom ', zoomIn)), pane, h('footer', {}, note, done));
  reachIn.oninput = () => { reach = +reachIn.value; }; sizeIn.oninput = () => { size = +sizeIn.value; }; all.onchange = () => { spread = !all.checked; };
  const lay = () => { const r = pane.getBoundingClientRect(), fit = Math.min((r.width - 12) / W, (r.height - 12) / H) || 1, z = fit * zoomIn.value; view.k = z; show.style.width = W * z + 'px'; show.style.height = H * z + 'px'; }; zoomIn.oninput = lay;
  function pick(t) { tool = t; for (const [key, b] of Object.entries(tools)) b.setAttribute('aria-pressed', String(key === t)); reachRow.hidden = allRow.hidden = t !== 'colour'; sizeRow.hidden = t === 'colour'; pane.dataset.tool = t; note.textContent = t === 'colour' ? 'Press the colour to take away.' : t === 'erase' ? 'Draw over what should go.' : 'Draw over what should come back.'; }
  const before = () => { past.push(mask.slice()); if (past.length > 12) past.shift(); };
  let queued = 0; function paint() { undo.disabled = !past.length; if (queued) return; queued = requestAnimationFrame(() => { queued = 0; const d = maskI.data; for (let i = 0; i < mask.length; i++) d[i * 4 + 3] = mask[i]; mx.putImageData(maskI, 0, 0); vx.globalCompositeOperation = 'copy'; vx.drawImage(small, 0, 0); vx.globalCompositeOperation = 'destination-in'; vx.drawImage(maskC, 0, 0); }); }
  async function byItself() {
    if (busy) return; busy = true; auto.disabled = done.disabled = true; before();
    try {
      const edge = edgeColour(pixels, W, H);
      if (edge) { dropColour(pixels, W, H, mask, edge.colour, Math.max(reach, 40), edge.from); note.textContent = 'The plain background is gone. Press any colour left inside to take it away too.'; }
      else {
        note.textContent = 'Looking for what stands in front… The first time takes a little longer.'; window.btrApple?.(note);
        const s = canvas(320, 320), x = s.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#808080'; x.fillRect(0, 0, 320, 320); x.drawImage(source, 0, 0, 320, 320); const m = await subject(x.getImageData(0, 0, 320, 320).data);
        const gk = Math.min(1, 900 / Math.max(W, H)), gw = Math.round(W * gk), gh = Math.round(H * gk), g = canvas(gw, gh), gx = g.getContext('2d', { willReadFrequently: true }); gx.drawImage(small, 0, 0, gw, gh); const gd = gx.getImageData(0, 0, gw, gh).data, guide = new Float32Array(gw * gh), rough = new Float32Array(gw * gh);
        for (let y = 0, i = 0; y < gh; y++) for (let q = 0; q < gw; q++, i++) { guide[i] = (gd[i * 4] * .3 + gd[i * 4 + 1] * .59 + gd[i * 4 + 2] * .11) / 255; const u = Math.min(318.99, q / gw * 320), v = Math.min(318.99, y / gh * 320), a = u | 0, b = v | 0, fu = u - a, fv = v - b; rough[i] = (m[b * 320 + a] * (1 - fu) + m[b * 320 + a + 1] * fu) * (1 - fv) + (m[(b + 1) * 320 + a] * (1 - fu) + m[(b + 1) * 320 + a + 1] * fu) * fv; }
        const fine = follow(guide, rough, gw, gh, Math.max(4, Math.round(Math.max(gw, gh) / 110))); let kept = 0;
        for (let y = 0, i = 0; y < H; y++) for (let q = 0; q < W; q++, i++) { const v = fine[Math.min(gh - 1, y * gk | 0) * gw + Math.min(gw - 1, q * gk | 0)], t = Math.max(0, Math.min(1, (v - .3) / .4)), a = t * t * (3 - 2 * t) * 255; if (a < mask[i]) mask[i] = a; if (mask[i] > 128) kept++; }
        if (kept < W * H * .004) { mask = past.pop(); note.textContent = 'Nothing clear stands in front in this picture. Remove a colour or use the eraser instead.'; } else note.textContent = 'Cut out. Tidy the edge with Erase and Bring back.';
      }
    } catch { mask = past.pop() || mask; note.textContent = 'It could not cut this out by itself here. Remove a colour or use the eraser instead.'; }
    busy = false; auto.disabled = done.disabled = false; paint();
  }
  const at = e => { const r = show.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }; let last = null;
  function dab([x, y]) { const r = size / view.k / 2, to = tool === 'erase' ? 0 : 255; const one = (cx, cy) => { for (let j = Math.max(0, cy - r | 0); j <= Math.min(H - 1, cy + r); j++) for (let i = Math.max(0, cx - r | 0); i <= Math.min(W - 1, cx + r); i++) { const q = Math.hypot(i - cx, j - cy) / r; if (q > 1) continue; const s = Math.min(1, (1 - q) * 4), o = j * W + i; mask[o] += (to - mask[o]) * s; } }; const n = last ? Math.max(1, Math.ceil(Math.hypot(x - last[0], y - last[1]) / (r * .4))) : 1; for (let i = 1; i <= n; i++) one(last ? last[0] + (x - last[0]) * i / n : x, last ? last[1] + (y - last[1]) * i / n : y); last = [x, y]; paint(); }
  show.addEventListener('pointerdown', e => { if (busy || e.button) return; e.preventDefault(); const p = at(e); before(); if (tool === 'colour') { const x = Math.min(W - 1, Math.max(0, p[0] | 0)), y = Math.min(H - 1, Math.max(0, p[1] | 0)), i = y * W + x; dropColour(pixels, W, H, mask, [pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]], reach, spread ? [i] : null); paint(); } else { show.setPointerCapture(e.pointerId); last = null; dab(p); } });
  show.addEventListener('pointermove', e => { if (tool !== 'colour' && show.hasPointerCapture(e.pointerId)) dab(at(e)); });
  let result = null; async function finish() {
    if (busy) return; busy = true; done.disabled = true; note.textContent = 'Saving…';
    const d = maskI.data; for (let i = 0; i < mask.length; i++) d[i * 4 + 3] = mask[i]; mx.putImageData(maskI, 0, 0);
    const c = canvas(source.width, source.height), x = c.getContext('2d'); x.drawImage(source, 0, 0); x.globalCompositeOperation = 'destination-in'; x.imageSmoothingQuality = 'high'; x.drawImage(maskC, 0, 0, c.width, c.height);
    const b = inkBox(c); if (!b) { busy = false; done.disabled = false; note.textContent = 'Nothing is left of the picture. Press Undo or Bring back.'; return; }
    const o = canvas(b.w, b.h); o.getContext('2d').drawImage(c, -b.x, -b.y); result = { id: await keepPicture({ blob: await toBlob(o), width: o.width, height: o.height, name }), width: o.width, height: o.height, box: { x: b.x / c.width, y: b.y / c.height, w: b.w / c.width, h: b.h / c.height } }; dialog.close();
  }
  document.body.append(dialog); dialog.showModal(); pick('colour'); lay(); paint(); addEventListener('resize', lay); byItself();
  return new Promise(ok => dialog.addEventListener('close', () => { removeEventListener('resize', lay); source.close?.(); dialog.remove(); ok(result); }, { once: true }));
}
