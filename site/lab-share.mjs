// Save & share in the Garment Lab: a picture, a turning video, the print files, and a link that opens a copy of the
// design (server/lab/looks.mjs). Everything but the link is made on this device and sent nowhere.
import { visible } from '/labkit/art-doc.mjs?v=1';
import { drawFlat } from '/site/art-studio.mjs?v=1';
import { dotsPerInch, fitForOrder, pngAt, printSide, zip } from '/site/art-render.mjs?v=1';
import { picture as storedPicture, toBlob } from '/site/art-store.mjs?v=1';
import { uploadArtworkFile } from './artwork-upload.mjs';

const h = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k.filter(Boolean)); return e; };
const canvas = (w, hh) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(hh) });
const save = (blob, name) => { const u = URL.createObjectURL(blob); h('a', { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 20000); };
const busyApple = el => window.btrApple?.(el);

/** The room the garment stands in, drawn once per size. */
function backdrop(c) {
  const x = c.getContext('2d'), g = x.createRadialGradient(c.width / 2, c.height * .46, 0, c.width / 2, c.height * .46, Math.max(c.width, c.height) * .72);
  g.addColorStop(0, '#59684c'); g.addColorStop(.55, '#2b3827'); g.addColorStop(1, '#10180f'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#e3dfc7'; x.font = `700 ${Math.round(Math.min(c.width, c.height) * .021)}px "Courier Prime","Courier New",monospace`; x.textAlign = 'center'; x.fillText('breakthyrule.com/lab', c.width / 2, c.height - Math.min(c.width, c.height) * .035);
}
/** draw(yaw) → a finished canvas of the design at this size; end() gives the stage back. */
async function studio(kit, w, hh) {
  const back = canvas(w, hh), out = canvas(w, hh), x = out.getContext('2d'); backdrop(back);
  if (kit.viewer) {
    const shot = kit.viewer.shoot(w, hh, 1.36);
    return { out, draw(yaw = 0, pitch = 0) { const frame = shot(yaw, pitch); x.drawImage(back, 0, 0); if (frame) x.drawImage(frame, 0, 0, w, hh); return out; }, end: () => kit.done() };
  }
  const f = kit.frame(kit.side), flat = canvas(900 * f.z / f.w, 900), k = Math.min(w * .8 / flat.width, hh * .84 / flat.height); await drawFlat(flat, visible(kit.art()[kit.side]), kit.garment, kit.side, kit.clothHex);
  return { out, draw() { x.drawImage(back, 0, 0); x.drawImage(flat, (w - flat.width * k) / 2, (hh - flat.height * k) / 2, flat.width * k, flat.height * k); return out; }, end() {} };
}
const facing = kit => visible(kit.art()[kit.side]).length ? kit.side : visible(kit.art().front).length ? 'front' : visible(kit.art().back).length ? 'back' : kit.side;
const yawOf = side => side === 'back' ? Math.PI : 0;

export async function makePicture(kit, w = 1080, hh = 1350, type = 'image/png', q) {
  const s = await studio(kit, w, hh); try { return await toBlob(s.draw(yawOf(facing(kit)) + (kit.viewer ? .22 : 0), .02), type, q); } finally { s.end(); }
}
const VIDEO = () => typeof MediaRecorder === 'undefined' || !canvas(2, 2).captureStream ? null : ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || null;
/** One turn in six seconds, recorded as it is drawn. */
export async function makeVideo(kit, onProgress, signal, seconds = 6) {
  const type = VIDEO(); if (!type) throw new Error('This browser cannot record video.');
  const s = await studio(kit, 1080, 1350), stream = s.out.captureStream(30), parts = [];
  try {
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 9e6 }), ended = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = () => no(new Error('The video could not be recorded.')); });
    rec.ondataavailable = e => e.data.size && parts.push(e.data); const from = yawOf(facing(kit)); s.draw(from); rec.start(500);
    const t0 = performance.now();
    await new Promise((ok, no) => { const step = () => { if (signal?.aborted) return no(new DOMException('Stopped', 'AbortError')); if (document.hidden) return no(new Error('The video stops when you leave the page. Stay here while it records.')); const t = (performance.now() - t0) / 1000 / seconds; if (t >= 1) { s.draw(from + Math.PI * 2); return ok(); } s.draw(from + t * Math.PI * 2); onProgress?.(t); requestAnimationFrame(step); }; requestAnimationFrame(step); });
    rec.stop(); await ended; const base = type.split(';')[0]; return new File([new Blob(parts, { type: base })], kit.garment + '-turning.' + (base.includes('mp4') ? 'mp4' : 'webm'), { type: base });
  } finally { stream.getTracks().forEach(t => t.stop()); s.end(); }
}
/** Print files the way a print shop takes them: one see-through PNG a side at up to 300 dots an inch, and a sheet that says how large and where. */
export async function printFiles(kit) {
  const files = [], lines = ['PRINT FILES', `${kit.garmentName}, cloth ${kit.color === 'custom' ? kit.customColor : kit.color} (${kit.clothHex})`, ''];
  for (const side of ['front', 'back']) {
    const layers = visible(kit.art()[side]), f = kit.frame(side), r = await printSide(layers, f, { dpi: 300 }); if (!r) continue;
    const name = `${side}-${r.widthIn.toFixed(1)}x${r.heightIn.toFixed(1)}in.png`; files.push({ name, blob: await pngAt(r.canvas, r.dpi) }); r.canvas.width = 1;
    const cm = v => (v * 2.54).toFixed(1) + ' cm', H = f.w * 2 / .0254, W = f.z * 2 / .0254, top = r.y * H - r.heightIn / 2, off = (r.x - .5) * W;
    lines.push(side.toUpperCase() + ': ' + name, `  Size: ${r.widthIn.toFixed(2)} x ${r.heightIn.toFixed(2)} in (${cm(r.widthIn)} x ${cm(r.heightIn)}), ${Math.round(r.dpi)} dots an inch`,
      `  Top of the print: ${top.toFixed(2)} in (${cm(top)}) below the highest point of the garment`, `  Middle of the print: ${Math.abs(off) < .05 ? 'on the centre line' : `${Math.abs(off).toFixed(2)} in (${cm(Math.abs(off))}) to the ${off < 0 ? 'left' : 'right'} of the centre line, as you look at it`}`);
    for (const l of layers) { const d = await dotsPerInch(l, f).catch(() => null); if (d && d < 150) lines.push(`  Note: "${l.name || 'a picture'}" has only ${Math.round(d)} dots an inch at this size and will look soft.`); }
    lines.push('');
  }
  if (!files.length) throw new Error('Add some artwork first.');
  lines.push('Measured on the size the 3D garment is drawn in. Printed at 100%, each file comes out at the size given.'); files.push({ name: 'placement.txt', blob: new Blob([lines.join('\r\n')], { type: 'text/plain' }) });
  return zip(files);
}
/** The link: pictures that live only on this device are sent along first. */
export async function makeLink(kit) {
  if (!visible(kit.art().front).length && !visible(kit.art().back).length) throw new Error('Add some artwork first.');
  const art = structuredClone(kit.art()), sent = new Map();
  for (const side of ['front', 'back']) for (const l of art[side]) if (l.src?.local) {
    if (!sent.has(l.src.local)) { const kept = await storedPicture(l.src.local); if (!kept) throw new Error(`"${l.name || 'A picture'}" is no longer on this device. Add it again.`);
      let file; if (kept.blob?.size <= 3e6 && /^image\/(png|jpeg|webp)$/.test(kept.blob.type) && (kept.width || 1) * (kept.height || 1) <= 23.5e6 && Math.max(kept.width || 0, kept.height || 0) <= 8192) file = new File([kept.blob], (l.name || 'picture') + '.' + kept.blob.type.split('/')[1], { type: kept.blob.type });
      else { const bmp = await createImageBitmap(kept.blob), c = canvas(bmp.width, bmp.height); c.getContext('2d').drawImage(bmp, 0, 0); bmp.close(); file = await fitForOrder(c, l.name || 'picture'); c.width = 1; }
      const { asset } = await uploadArtworkFile(file); kit.addUpload(asset); sent.set(l.src.local, asset.id); }
    l.src = { upload: sent.get(l.src.local) };
  }
  const used = new Set([...art.front, ...art.back].map(l => l.src?.upload).filter(Boolean)), shot = await makePicture(kit, 1200, 630, 'image/jpeg', .86);
  const dataUrl = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('The picture could not be made.')); r.readAsDataURL(shot); });
  const res = await fetch('/api/lab/looks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ garment: kit.garment, color: kit.color, customColor: kit.customColor, art, uploads: kit.uploads().filter(u => used.has(u.id)), picture: dataUrl }) }), out = await res.json().catch(() => ({}));
  if (!res.ok || !out.id) throw new Error(out.error || 'The link could not be made. Please try again.');
  return location.origin + '/lab?remix=' + out.id;
}

let made = { key: '', link: '' };
export async function openShare(kit) {
  const say = h('p', { role: 'status' }), shot = h('div', { className: 'share-shot' }), stop = new AbortController(), urls = [], d = h('dialog', { className: 'share-dialog', ariaLabel: 'Save & share' });
  const files = []; const show = (blob, video) => { const u = URL.createObjectURL(blob); urls.push(u); shot.replaceChildren(video ? h('video', { src: u, autoplay: true, loop: true, muted: true, playsInline: true, controls: true }) : h('img', { src: u, alt: 'Your design' })); };
  const canSend = file => { try { return !!navigator.canShare?.({ files: [file] }); } catch { return false; } }, send = data => navigator.share(data).catch(e => { if (e.name !== 'AbortError') say.textContent = 'It could not be shared from here. Save it instead.'; });
  const row = (name, note, ...buttons) => h('div', { className: 'share-row' }, h('div', {}, h('strong', { textContent: name }), h('p', { textContent: note })), h('div', {}, ...buttons));
  let running = false; const task = (label, wait, fn) => { const b = h('button', { type: 'button', textContent: label }); b.onclick = async () => { if (running) return; running = true; b.disabled = true; say.textContent = wait; busyApple(say); try { await fn(b); } catch (e) { if (e.name !== 'AbortError') say.textContent = e.message; } running = false; b.disabled = false; }; return b; };
  let photo = null; const key = () => JSON.stringify([kit.garment, kit.color, kit.customColor, kit.art()]);
  const linkBox = h('input', { className: 'share-link', readOnly: true, hidden: true, ariaLabel: 'Link to a copy of this design' }); linkBox.onfocus = () => linkBox.select();
  const getLink = async () => { if (made.key !== key()) made = { key: key(), link: await makeLink(kit) }; linkBox.value = made.link; linkBox.hidden = false; return made.link; };
  const phone = navigator.share && matchMedia('(pointer:coarse)').matches;
  const image = [task('Save', 'Making the picture…', async () => { save(photo ||= await makePicture(kit), kit.garment + '.png'); say.textContent = 'Picture saved.'; })];
  if (phone) image.push(task('Send', 'Making the picture…', async () => { const f = new File([photo ||= await makePicture(kit)], kit.garment + '.png', { type: 'image/png' }); say.textContent = ''; if (canSend(f)) await send({ files: [f] }); else save(f, f.name); }));
  let film = null; const video = [task('Record', 'Recording one turn…', async b => { film ||= await makeVideo(kit, t => { say.textContent = `Recording one turn… ${Math.round(t * 100)}%`; }, stop.signal); show(film, true); say.textContent = 'The video is ready.'; if (!files.length) { files.push(1); b.textContent = 'Record again'; b.addEventListener('click', () => { film = null; }, { capture: true }); b.after(h('button', { type: 'button', className: 'solid', textContent: phone && canSend(film) ? 'Send' : 'Save', onclick: () => phone && canSend(film) ? send({ files: [film] }) : save(film, film.name) })); } })];
  const link = [task('Copy link', 'Making the link…', async () => { const l = await getLink(); try { await navigator.clipboard.writeText(l); say.textContent = 'Link copied.'; } catch { linkBox.focus(); say.textContent = 'Copy the link from the box.'; } })];
  if (phone) link.push(task('Send', 'Making the link…', async () => { const l = await getLink(); say.textContent = ''; await send({ url: l }); }));
  const prints = task('Download', 'Making the print files…', async () => { save(await printFiles(kit), kit.garment + '-print-files.zip'); say.textContent = 'Print files saved.'; });
  d.append(h('header', {}, h('h2', { textContent: 'Save & share' }), h('button', { type: 'button', textContent: 'Close', onclick: () => d.close() })), shot, say, h('div', { className: 'share-rows' },
    row('Picture', 'A picture of your design, 1080 × 1350.', ...image), kit.viewer && VIDEO() ? row('Turning video', 'One full turn, six seconds.', ...video) : null,
    row('Remix link', 'Opens a copy anyone with the link can change. The pictures in it can be seen and used by them too.', ...link), linkBox,
    row('Print files', 'See-through PNGs at up to 300 dots an inch, with sizes and placement, in a ZIP.', prints)));
  d.onclose = () => { stop.abort(); urls.forEach(u => URL.revokeObjectURL(u)); kit.done(); d.remove(); }; document.body.append(d); d.showModal(); say.textContent = 'Making the picture…'; busyApple(say);
  try { await kit.ready(); photo = await makePicture(kit); show(photo); if (!running) say.textContent = ''; } catch (e) { say.textContent = e.message; }
}
