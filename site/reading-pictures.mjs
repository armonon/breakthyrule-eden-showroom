import {pictureLink} from './archive-links.mjs';
// The pictures of a book, shown in their places in the reader (site/reader.mjs). Our own books carry theirs as `pics` in
// site/data/reading/<slug>.json (pictures in images/book-pictures/); an outside book's are asked for once its text is
// open (netlify/functions/book-pictures.mjs). A picture is drawn as ink on the page: the scan's paper turns clear and
// what was printed stays. Styles: `.rdr-fig`, `.rdr-large` in site/reading-room.css.
import { h, button, icon } from '/site/reading-ui.mjs?v=rrc14a3e7d22';
import { wearPicture } from '/site/quote-card.mjs?v=rrc14a3e7d22';
import { placePictures } from '/site/reading-places.mjs?v=rrc14a3e7d22';

export async function picturesOf(data) {
  if (data.pics || !data.outside) return data.pics || null;
  return data.picsAsked || (data.picsAsked = (async () => {
    for (const wait of [0, 6000]) { // the Archive can need a moment to find an old book
      if (wait) await new Promise(done => setTimeout(done, wait));
      try {
        const answer = await fetch('/api/book-pictures?' + (data.slug.startsWith('pg-') ? 'pg=' : 'ia=') + encodeURIComponent(data.slug.slice(3))); if (!answer.ok) { if (answer.status === 400) break; continue; }
        const { pics = [] } = await answer.json(), placed = placePictures(data.chapters, pics.filter(pic => /^(?:https:\/\/iiif\.archive\.org\/|\/api\/book-pictures\?)/.test(pic.src)));
        data.picsHide = placed.hide; return data.pics = placed.pics;
      } catch {}
    }
    return null;
  })());
}
// Black ink on paper: every point becomes ink of the strength it was printed with, so the page shows through. A colour
// plate stays as it is. Null when the browser may not read the picture.
function ink(img, pic, data) {
  const w = img.naturalWidth, ht = img.naturalHeight, canvas = h('canvas', { width: w, height: ht }), g = canvas.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  let shot; try { shot = g.getImageData(0, 0, w, ht); } catch { return null; }
  const d = shot.data, tones = new Uint32Array(256), step = Math.max(1, Math.round(w * ht / 40000)) * 4; let n = 0, r = 0, gr = 0, b = 0;
  for (let i = 0; i < d.length; i += step) { if (d[i + 3] < 128) return null; tones[(d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8]++; n++; }
  const level = part => { let sum = 0; for (let v = 0; v < 256; v++) if ((sum += tones[v]) >= n * part) return v; return 255; }, paper = level(.9), black = Math.min(level(.01), paper - 60);
  if (data?.outside && !pic.cap && (level(.985) < 70 || level(.004) > paper - 45)) return 'none'; // a cover, or a blank leaf the scanner took for a picture
  if (paper < 110) return null; // nearly all dark: a photograph with no paper to go by
  for (let i = 0, m = 0; i < d.length; i += step) if (((d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8) >= paper) { r += d[i]; gr += d[i + 1]; b += d[i + 2]; m++; if (m > 4000) break; }
  let odd = 0; const top = Math.max(r, gr, b, 1), pr = (r - gr) / top, pb = (gr - b) / top;
  for (let i = 0; i < d.length; i += step) { const light = Math.max(d[i], d[i + 1], d[i + 2]); if (Math.abs(d[i] - d[i + 1] - pr * light) + Math.abs(d[i + 1] - d[i + 2] - pb * light) > 42) odd++; }
  if (odd > n * .12) return null;
  const table = new Uint8Array(256), white = paper - 10; for (let v = 0; v < 256; v++) table[v] = v >= white ? 0 : Math.round(Math.min(1, (white - v) / Math.max(40, white - black)) * 236);
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; d[i] = 34; d[i + 1] = 25; d[i + 2] = 16; d[i + 3] = table[v]; }
  g.putImageData(shot, 0, 0); return canvas;
}
const made = new Map(); // address -> the inked copy, so turning back a chapter does not draw it again
function keep(src, url) { made.set(src, url); if (made.size > 60) { const [old, was] = made.entries().next().value; made.delete(old); setTimeout(() => URL.revokeObjectURL(was), 60000); } }
export function figure(pic, data) {
  const img = h('img', { alt: pic.cap || 'Picture from the printed book', width: pic.w, height: pic.h, decoding: 'async', loading: 'lazy' }), box = h('figure', { className: 'rdr-fig', style: `--s:${Math.max(.16, Math.min(1, pic.s || 1))};--r:${(pic.w / pic.h || 1).toFixed(4)}` });
  const open = h('button', { type: 'button', title: 'Look closer', ariaLabel: pic.cap ? 'Look closer: ' + pic.cap : 'Look closer at this picture', onclick: event => { event.stopPropagation(); enlarge(pic, data, open); } }, img);
  box.append(open); if (pic.cap) box.append(h('figcaption', { textContent: pic.cap }));
  let tries = 0; const ready = () => box.classList.add('is-in');
  img.addEventListener('load', () => {
    if (!pic.w || !pic.h) { pic.w = img.naturalWidth; pic.h = img.naturalHeight; box.style.setProperty('--r', (pic.w / pic.h).toFixed(4)); box.dispatchEvent(new CustomEvent('btr:figure-size', { bubbles: true })); }
    if (img.src.startsWith('blob:')) { box.classList.add('is-ink'); ready(); return; }
    let canvas = null; try { canvas = ink(img, pic, data); } catch {} if (canvas === 'none') { box.hidden = true; box.dispatchEvent(new CustomEvent('btr:figure-size', { bubbles: true })); return; } if (!canvas) { box.classList.add('is-plate'); ready(); return; }
    canvas.toBlob(blob => { if (!blob) { ready(); return; } const url = URL.createObjectURL(blob); keep(pic.src, url); img.src = url; });
  });
  img.addEventListener('error', () => { if (img.src.startsWith('blob:')) { made.delete(pic.src); img.src = pic.src; return; } if (tries++ < 2) { setTimeout(() => { img.src = pic.src + (pic.src.startsWith('/') ? (pic.src.includes('?') ? '&' : '?') + 'again=' + tries : ''); }, 1500 * tries); return; } open.remove(); box.classList.add('is-gone'); if (!pic.cap) box.hidden = true; });
  if (pic.src.startsWith('https:')) img.crossOrigin = 'anonymous';
  img.src = made.get(pic.src) || window.koPlates?.[pic.src] || pic.src; return box;
}
// One picture large, over the book.
function enlarge(pic, data, from) {
  const img = h('img', { src: pic.big || pic.src, alt: pic.cap || 'Picture from the printed book', width: pic.w, height: pic.h }); let turns = 0;
  img.addEventListener('error', () => { if (img.getAttribute('src') !== pic.src) img.src = pic.src; });
  const stage = h('div', { className: 'rdr-large-stage' }, img), page = pic.page || (/_(\d{4,5})\.\w+\//.exec(pic.big || '')?.[1]);
  const box = h('dialog', { className: 'rdr-large', ariaLabel: pic.cap || 'Picture' }, stage, h('div', { className: 'rdr-large-foot' }, h('p', {}, pic.cap && h('strong', { textContent: pic.cap }), h('span', { textContent: [data.title, data.author].filter(Boolean).join(', ') })),
    h('div', {}, button('Turn', { className: 'rdr-ghost', title: 'Turn the picture on its side', onclick: () => { turns = (turns + 1) % 4; stage.dataset.turn = turns; } }),
      ...(pictureLink((pic.full||pic.src||'').split('/').pop().split('.')[0]) ? [h('a', {className:'rdr-ghost',href:pictureLink((pic.full||pic.src||'').split('/').pop().split('.')[0]),title:'Shop the artwork',ariaLabel:'Shop the artwork in five cuts'},icon('shirt',17))] : []),
      button('Wear it', { icon: 'shirt', className: 'rdr-ghost', title: 'Take this picture to the Garment Lab as a print', onclick: () => wearPicture(pic.src, [pic.cap, data.title].filter(Boolean).join(', ').slice(0, 120)) }),
      button('Close', { icon: 'close', className: 'rdr-cta', onclick: () => box.close() }))));
  box.addEventListener('click', event => { if (event.target === box || event.target === stage) box.close(); });
  box.addEventListener('close', () => { box.remove(); if (from.isConnected) from.focus({ preventScroll: true }); });
  document.getElementById('btr-reader').append(box); box.showModal();
}
