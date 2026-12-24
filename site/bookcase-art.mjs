// The bindings of the bookcase (site/bookcase.mjs): cloth, gilt ornament and lettering for every book, drawn on canvases.
// Each piece of art is drawn three times from one description: its colour, its surface (gilt is metal, cloth is not)
// and its relief (gilt is pressed in, cloth has a weave). Nothing here is random between visits: a book's binding comes
// from its own key.
export const PX = 44; // canvas pixels to a centimetre
export const seeded = text => { let n = [...String(text)].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261); return () => { n = (n + 0x6d2b79f5) >>> 0; let t = Math.imul(n ^ n >>> 15, n | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(4, Math.round(w)), height: Math.max(4, Math.round(h)) });
const TAU = Math.PI * 2;

// Victorian cloths, by family: a shelf runs from blue through green to brown and red, as old collections do.
export const CLOTHS = {
  blue: ['#16233f', '#1d2f55', '#223a5e', '#2b4668', '#1a2a3d', '#34506b'], slate: ['#2c3a3f', '#35474a', '#26323a', '#3d5052'], green: ['#173524', '#22452c', '#2f5134', '#3d5c37', '#1d3b33', '#4b6440'],
  olive: ['#4f522c', '#5d5a33', '#6a6238', '#454a2a'], ochre: ['#7c5a25', '#6b4a20', '#8a6a34', '#5e4524'], red: ['#5b1c1c', '#6b2622', '#4a1720', '#74302a'], dark: ['#211f1e', '#2b2623', '#1d2326', '#30282a']
};
export const GILT = '#f0c265';
const FONTS = [['Goudy Bookletter 1911', 1], ['Cinzel', .86], ['Almendra', 1.06], ['Metamorphous', .84], ['Uncial Antiqua', .92], ['Playfair Display SC', .94]];
let fonts = null;
export function loadFonts() {
  return fonts ||= Promise.all(FONTS.map(async ([name]) => { try { const face = new FontFace(name, `url(/site/fonts/bindings/${name.toLowerCase().replace(/ /g, '-')}.woff2)`); await face.load(); document.fonts.add(face); } catch {} }));
}

// ---------- ornament (drawn with whatever stroke and fill are set) ----------
function curl(c, x, y, r, turn, start, leafy) {
  c.beginPath();
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = start + turn * t * TAU * 1.35, k = r * (1 - t * .86); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); }
  c.stroke();
  const a = start + turn * TAU * 1.35; c.beginPath(); c.arc(x + Math.cos(a) * r * .14, y + Math.sin(a) * r * .14, r * .15, 0, TAU); c.fill();
  if (leafy) for (const t of [.08, .3, .52]) { const b = start + turn * t * TAU * 1.35, k = r * (1 - t * .86); leaf(c, x + Math.cos(b) * k, y + Math.sin(b) * k, r * .46, b + turn * .5); }
}
function leaf(c, x, y, size, angle) { c.save(); c.translate(x, y); c.rotate(angle); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(size * .45, -size * .38, size, 0); c.quadraticCurveTo(size * .45, size * .38, 0, 0); c.fill(); c.restore(); }
function vine(c, x, y, w, h, random) {
  const step = w * .82, n = Math.max(1, Math.round(h / step)), s = h / n, flip = random() < .5 ? 1 : -1;
  c.beginPath(); c.moveTo(x + w / 2, y + h);
  for (let i = 0; i < n; i++) { const side = (i % 2 ? 1 : -1) * flip; c.bezierCurveTo(x + w / 2 + side * w * .55, y + h - s * (i + .35), x + w / 2 + side * w * .55, y + h - s * (i + .65), x + w / 2, y + h - s * (i + 1)); }
  c.stroke();
  for (let i = 0; i < n; i++) { const side = (i % 2 ? 1 : -1) * flip, cy = y + h - s * (i + .5); curl(c, x + w / 2 - side * w * .12, cy, Math.min(w * .32, s * .4), side, side > 0 ? 0 : Math.PI, true); }
}
function lattice(c, x, y, w, h) {
  const n = Math.max(2, Math.round(w / (PX * .62))), s = w / n; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let j = 0; j <= Math.ceil(h / s); j++) for (let i = 0; i <= n; i++) { const px = x + i * s, py = y + j * s; for (const a of [0, 1, 2, 3]) leaf(c, px, py, s * .5, a * TAU / 4 + TAU / 8); c.beginPath(); c.arc(px + s / 2, py + s / 2, s * .09, 0, TAU); c.fill(); }
  c.restore();
}
function band(c, x, y, w, kind) {
  const u = PX * .1; c.fillRect(x, y, w, u * .8); c.fillRect(x, y + u * 6.2, w, u * .8);
  const n = Math.max(3, Math.round(w / (u * 6))), s = w / n;
  for (let i = 0; i < n; i++) { const cx = x + (i + .5) * s, cy = y + u * 3.5; if (kind === 0) { c.beginPath(); c.arc(cx, cy, u * 1.35, 0, TAU); c.fill(); } else if (kind === 1) { leaf(c, cx - s * .42, cy, s * .84, 0); } else { c.beginPath(); c.moveTo(cx - s * .4, cy + u * 1.8); c.lineTo(cx, cy - u * 1.8); c.lineTo(cx + s * .4, cy + u * 1.8); c.lineWidth = u * .7; c.stroke(); } }
}
const star = (c, x, y, r, n = 8, inner = .42) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - TAU / 4, k = i % 2 ? r * inner : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); c.fill(); };
const MOTIFS = {
  sun(c, r) { for (let i = 0; i < 16; i++) { c.save(); c.rotate(i * TAU / 16); c.beginPath(); c.moveTo(-r * .1, -r * .52); c.lineTo(0, -r * (i % 2 ? .82 : 1)); c.lineTo(r * .1, -r * .52); c.fill(); c.restore(); } c.beginPath(); c.arc(0, 0, r * .44, 0, TAU); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * .16, -r * .07, r * .055, 0, TAU); c.fill(); } c.beginPath(); c.arc(0, r * .06, r * .2, .3, Math.PI - .3); c.stroke(); },
  moon(c, r) { c.beginPath(); c.arc(0, 0, r * .72, .7, TAU - .7); c.quadraticCurveTo(-r * .3, 0, r * .55, r * .464); c.fill(); star(c, r * .42, -r * .02, r * .24, 5); star(c, r * .74, -r * .5, r * .13, 5); star(c, r * .66, r * .55, r * .1, 5); },
  star(c, r) { star(c, 0, 0, r, 8, .36); c.beginPath(); c.arc(0, 0, r * .74, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { const a = (i + .5) * TAU / 8; star(c, Math.cos(a) * r * .88, Math.sin(a) * r * .88, r * .1, 4); } },
  maze(c, r) { const w = r / 6; c.lineWidth = w * .62; for (let i = 1; i <= 6; i++) { const gap = (i % 2 ? -TAU / 4 : TAU / 4), g = w * .75 / (i * w); c.beginPath(); c.arc(0, 0, i * w, gap + g, gap - g + TAU); c.stroke(); } for (const [a, i] of [[0, 2], [Math.PI, 3], [TAU / 8, 4], [Math.PI * 1.25, 5]]) { c.beginPath(); c.moveTo(Math.cos(a) * i * w, Math.sin(a) * i * w); c.lineTo(Math.cos(a) * (i + 1) * w, Math.sin(a) * (i + 1) * w); c.stroke(); } },
  key(c, r) { c.beginPath(); c.arc(0, -r * .58, r * .3, 0, TAU); c.stroke(); for (const a of [0, 1, 2]) { c.beginPath(); c.arc(Math.cos(a * TAU / 3 - TAU / 4) * r * .3, -r * .58 + Math.sin(a * TAU / 3 - TAU / 4) * r * .3, r * .09, 0, TAU); c.fill(); } c.fillRect(-r * .06, -r * .3, r * .12, r * 1.25); c.fillRect(0, r * .5, r * .34, r * .12); c.fillRect(0, r * .74, r * .26, r * .12); },
  column(c, r) { c.fillRect(-r * .55, -r * .95, r * 1.1, r * .12); for (const s of [-1, 1]) curl(c, s * r * .38, -r * .68, r * .17, s, 0); for (let i = -2; i <= 2; i++) c.fillRect(i * r * .13 - r * .035, -r * .56, r * .07, r * 1.24); c.fillRect(-r * .46, r * .72, r * .92, r * .1); c.fillRect(-r * .58, r * .86, r * 1.16, r * .12); },
  wheat(c, r) { for (const s of [-1, 0, 1]) { c.save(); c.translate(0, r); c.rotate(s * .32); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * 1.9); c.stroke(); for (let i = 0; i < 6; i++) for (const t of [-1, 1]) leaf(c, 0, -r * (.9 + i * .17), r * .27, -TAU / 4 + t * .55); c.restore(); } },
  flame(c, r) { c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * .1, -r * .4, r * .7, -r * .2, r * .5, r * .4); c.bezierCurveTo(r * .4, r * .75, -r * .4, r * .75, -r * .5, r * .4); c.bezierCurveTo(-r * .62, 0, -r * .2, -r * .2, 0, -r); c.stroke(); leaf(c, 0, r * .55, r * .75, -TAU / 4); c.fillRect(-r * .6, r * .78, r * 1.2, r * .1); },
  eye(c, r) { c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * .85, r, 0); c.quadraticCurveTo(0, r * .85, -r, 0); c.stroke(); c.beginPath(); c.arc(0, 0, r * .3, 0, TAU); c.fill(); for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * r * .2, -r * .55); c.lineTo(i * r * .28, -r * .92); c.stroke(); } },
  bull(c, r) { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, r * .7); for (let i = 0; i < 5; i++) leaf(c, 0, r * .55, r * (1.35 - i * .1), -TAU / 4 + s * (.25 + i * .3)); } c.beginPath(); c.arc(0, r * .55, r * .2, 0, TAU); c.fill(); c.fillRect(-r * .7, r * .8, r * 1.4, r * .1); },
  cross(c, r) { c.fillRect(-r * .1, -r, r * .2, r * 2); c.fillRect(-r * .66, -r * .42, r * 1.32, r * .2); c.beginPath(); c.arc(0, -r * .32, r * .42, 0, TAU); c.stroke(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - TAU / 4; c.beginPath(); c.arc(Math.cos(a) * r * .15, -r * .32 + Math.sin(a) * r * .15, r * .1, 0, TAU); c.stroke(); } },
  rose(c, r) { for (const [n, k, s] of [[8, .62, .4], [6, .36, .3]]) for (let i = 0; i < n; i++) { const a = i * TAU / n; leaf(c, Math.cos(a) * r * (k - .3), Math.sin(a) * r * (k - .3), r * s * 1.7, a); } c.beginPath(); c.arc(0, 0, r * .12, 0, TAU); c.fill(); }
};
// the motif a book wears, by what its title is about
const ABOUT = [[/sun|solar/i, 'sun'], [/dream|night|moon|ghost|sleep|incubation/i, 'moon'], [/astronom|star|sky|heaven|zodiac/i, 'star'], [/maze|labyrinth/i, 'maze'], [/crypto|cipher|secret|mystery|mysteries|key/i, 'key'], [/architect|temple|ruin|england|build/i, 'column'], [/bread|agricult|garden|home|food|farm/i, 'wheat'], [/magic|alchem|fire|witch/i, 'flame'], [/delusion|psycho|attention|mind|vision/i, 'eye'], [/nineveh|assyria|egypt|babylon|khotan/i, 'bull'], [/christ|rosicruc|cross|saint|symbol/i, 'cross']];
export const motifFor = text => ABOUT.find(([test]) => test.test(text))?.[1] || 'rose';
function motif(c, name, x, y, r) { c.save(); c.translate(x, y); c.lineWidth = r * .085; c.lineCap = c.lineJoin = 'round'; MOTIFS[name](c, r); c.restore(); }

// ---------- lettering ----------
const spaced = (c, px) => { if ('letterSpacing' in c) c.letterSpacing = px + 'px'; };
function wrap(c, words, max) { const lines = ['']; for (const word of words) { const next = (lines.at(-1) + ' ' + word).trim(); if (c.measureText(next).width > max && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; } return lines; }
function fit(c, text, font, w, h, most, lead = 1.08, least = 8) { // the largest size at which the text fills a box, in as many lines as it needs
  for (let size = most; ; size *= .94) { c.font = `${size * font[1]}px "${font[0]}", Georgia, serif`; const lines = wrap(c, text.split(' '), w); if (size < least || (lines.length * size * lead <= h && lines.every(line => c.measureText(line).width <= w))) return { size, lines, lead }; }
}
const draw = (c, set, x, y) => { c.textAlign = 'center'; c.textBaseline = 'middle'; set.lines.forEach((line, i) => c.fillText(line, x, y + (i - (set.lines.length - 1) / 2) * set.size * set.lead)); };

// ---------- the pieces ----------
function spineArt(c, book, w, h) {
  const random = seeded(book.key + 'spine'), font = FONTS[Math.floor(random() * FONTS.length)], style = Math.floor(random() * 5), kind = Math.floor(random() * 3), m = PX * .28, inner = w - m * 2, u = PX * .07;
  c.lineCap = c.lineJoin = 'round'; c.lineWidth = PX * .055;
  const name = book.spine || book.title, last = book.author.split(/ and |,/)[0].trim().split(' ').at(-1);
  let top = PX * .5, foot = h - PX * .5;
  const rule = (y, k = 1) => c.fillRect(m * .4, y, w - m * .8, u * k);
  rule(top - PX * .18, 1.4); rule(foot + PX * .1, 1.4);
  if (style === 0) { vine(c, m * 1.2, top + u * 2, w - m * 2.4, h * .24, random); top += h * .24 + PX * .3; rule(top); band(c, m * .4, foot - PX * .72, w - m * .8, kind); foot -= PX * .9; }
  else if (style === 1) { band(c, m * .4, top, w - m * .8, kind); top += PX * .95; lattice(c, m * .4, foot - h * .2, w - m * .8, h * .2); foot -= h * .2 + PX * .12; rule(foot); foot -= PX * .1; }
  else if (style === 2) { const r = Math.min(inner * .46, PX * 1.5); motif(c, book.motif, w / 2, top + r + PX * .15, r); top += r * 2 + PX * .4; rule(top); band(c, m * .4, foot - PX * .72, w - m * .8, kind); foot -= PX * .9; }
  else if (style === 3) { band(c, m * .4, top, w - m * .8, kind); top += PX * .95; const r = Math.min(inner * .42, PX * 1.3); motif(c, book.motif, w / 2, foot - r - PX * .1, r); foot -= r * 2 + PX * .35; rule(foot); foot -= PX * .08; }
  else { vine(c, m * 1.3, foot - h * .3, w - m * 2.6, h * .3, random); foot -= h * .3 + PX * .2; rule(foot); rule(foot - u * 2.4, .6); foot -= PX * .22; motif(c, book.motif, w / 2, top + inner * .34, inner * .3); top += inner * .7; rule(top); }
  // the author across the foot of the panel, the title down it
  const by = fit(c, last.toUpperCase(), ['Goudy Bookletter 1911', 1], inner, PX * .8, PX * .62); draw(c, by, w / 2, foot - PX * .42); foot -= PX * .85; top += PX * .15;
  const words = name.split(' '), short = words.every(word => word.length <= 7) && words.length <= 4 && w > PX * 3.6;
  if (short) draw(c, fit(c, name.toUpperCase(), font, inner * .9, foot - top, PX * 1.3, 1.25), w / 2, (top + foot) / 2);
  else { c.save(); c.translate(w / 2, (top + foot) / 2); c.rotate(TAU / 4); spaced(c, PX * .03); draw(c, fit(c, name, font, (foot - top) * .95, inner * .86, PX * 1.8, 1.06), 0, 0); spaced(c, 0); c.restore(); }
}
function coverArt(c, book, w, h) {
  const random = seeded(book.key + 'cover'), font = FONTS[Math.floor(seeded(book.key + 'spine')() * FONTS.length)], m = PX * .7;
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = PX * .09; c.strokeRect(m, m, w - m * 2, h - m * 2); c.lineWidth = PX * .035; c.strokeRect(m * 1.28, m * 1.28, w - m * 2.56, h - m * 2.56);
  c.lineWidth = PX * .06; const side = PX * 1.5;
  vine(c, m * 1.5, m * 1.6, side, h - m * 3.2, random); c.save(); c.translate(w, 0); c.scale(-1, 1); vine(c, m * 1.5, m * 1.6, side, h - m * 3.2, seeded(book.key + 'cover')); c.restore();
  const x = m * 1.7 + side, room = w - x * 2; c.fillRect(x, m * 1.28, PX * .035, h - m * 2.56); c.fillRect(w - x, m * 1.28, PX * .035, h - m * 2.56);
  const title = fit(c, book.title.replace(/[:;(].*$/, '').slice(0, 90).trim(), font, room - PX * .5, h * .3, PX * 1.7, 1.12); draw(c, title, w / 2, h * .25);
  motif(c, book.motif, w / 2, h * .56, Math.min(room * .36, h * .14)); band(c, x + PX * .1, h * .74, room - PX * .2, Math.floor(random() * 3));
  draw(c, fit(c, book.author.toUpperCase(), ['Goudy Bookletter 1911', 1], room - PX * .6, h * .1, PX * .62), w / 2, h * .85);
}
function grain(random, size = 256) { // fine cloth weave, repeated
  const out = canvas(size, size), c = out.getContext('2d'), data = c.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const warp = Math.sin(x * TAU / 4 + (y >> 1) * Math.PI) * 20, weft = Math.sin(y * TAU / 4) * 16, v = 128 + warp + weft + (random() - .5) * 46, i = (y * size + x) * 4; data.data[i] = data.data[i + 1] = data.data[i + 2] = v; data.data[i + 3] = 255; }
  c.putImageData(data, 0, 0); return out;
}
let weave = null, blotch = null;
function blotches() { const out = canvas(256, 256), c = out.getContext('2d'), random = seeded('wear'); for (let i = 0; i < 260; i++) { const x = random() * 256, y = random() * 256, r = 6 + random() * 34, g = c.createRadialGradient(x, y, 0, x, y, r), light = random() < .5; g.addColorStop(0, light ? '#ffffff16' : '#00000020'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } return out; }
// Returns { color, surface, relief } canvases for a spine or a front board, w by h centimetres.
export function binding(book, part, wide, high) {
  weave ||= grain(seeded('weave')); blotch ||= blotches();
  const w = Math.round(wide * PX), h = Math.round(high * PX), art = part === 'spine' ? spineArt : coverArt, random = seeded(book.key + part);
  const color = canvas(w, h), surface = canvas(w, h), relief = canvas(w, h), c = color.getContext('2d'), s = surface.getContext('2d'), r = relief.getContext('2d');
  const paint = (x, style) => { x.fillStyle = x.strokeStyle = style; art(x, book, w, h); };
  c.fillStyle = book.cloth; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'overlay'; c.globalAlpha = .5; c.fillStyle = c.createPattern(weave, 'repeat'); c.fillRect(0, 0, w, h); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.drawImage(blotch, 0, 0, 256, 256, 0, 0, w, h);
  // the gilt has thinned in places, and the edges of the cloth have rubbed pale
  const gold = canvas(w, h), g = gold.getContext('2d'); paint(g, GILT); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w * h / 900; i++) { g.fillStyle = `rgba(0,0,0,${random() * .5})`; const x = random() * w, y = random() * h, k = random() * 3.4; g.fillRect(x, y, k, k * random() * 2); }
  c.save(); c.shadowColor = '#0009'; c.shadowBlur = 2; c.shadowOffsetY = -1; c.drawImage(gold, 0, 0); c.restore();
  const rub = (x0, y0, x1, y1, a, x, y, ww, hh) => { const k = c.createLinearGradient(x0, y0, x1, y1); k.addColorStop(0, `rgba(196,182,150,${a})`); k.addColorStop(1, 'rgba(196,182,150,0)'); c.fillStyle = k; c.fillRect(x, y, ww, hh); };
  rub(0, 0, 0, PX * .5, .42, 0, 0, w, PX * .5); rub(0, h, 0, h - PX * .4, .36, 0, h - PX * .4, w, PX * .4);
  if (part === 'spine') { rub(0, 0, PX * .35, 0, .22, 0, 0, PX * .35, h); rub(w, 0, w - PX * .35, 0, .22, w - PX * .35, 0, PX * .35, h); }
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(205,192,160,${random() * .22})`; const y = random() < .5 ? random() * PX * .35 : h - random() * PX * .3; c.fillRect(random() * w, y, 2 + random() * 9, 1 + random() * 3); }
  s.fillStyle = 'rgb(0,205,0)'; s.fillRect(0, 0, w, h); s.save(); s.drawImage(gold, 0, 0); s.globalCompositeOperation = 'source-in'; s.restore();
  const metal = canvas(w, h), k = metal.getContext('2d'); k.drawImage(gold, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = 'rgb(0,84,255)'; k.fillRect(0, 0, w, h); s.fillStyle = 'rgb(0,205,0)'; s.fillRect(0, 0, w, h); s.drawImage(metal, 0, 0);
  r.fillStyle = r.createPattern(weave, 'repeat'); r.fillRect(0, 0, w, h); const dent = canvas(w, h), d = dent.getContext('2d'); d.drawImage(gold, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#3a3a3a'; d.fillRect(0, 0, w, h); r.drawImage(dent, 0, 0);
  return { color, surface, relief };
}
// A printed book: its own cover picture on the front, a plain spine in the cover's colour.
export function jacketSpine(book, wide, high, tone) {
  const w = Math.round(wide * PX), h = Math.round(high * PX), color = canvas(w, h), c = color.getContext('2d');
  c.fillStyle = tone.dark; c.fillRect(0, 0, w, h); c.fillStyle = '#f2ead4'; c.save(); c.translate(w / 2, h / 2); c.rotate(TAU / 4); draw(c, fit(c, book.title, ['Goudy Bookletter 1911', 1], h * .84, w * .8, PX * 1.2, 1.05), 0, 0); c.restore();
  return color;
}
export function toneOf(image) { const small = canvas(8, 8), c = small.getContext('2d', { willReadFrequently: true }); c.drawImage(image, 0, 0, 8, 8); const d = c.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } r /= 64; g /= 64; b /= 64; return { dark: `rgb(${r * .5 | 0},${g * .5 | 0},${b * .5 | 0})` }; }

// ---------- wood, page edges and the brass label ----------
const lerp = (a, b, t) => a + (b - a) * t;
function noise(random, n = 64) { const grid = Float32Array.from({ length: n * n }, random), at = (x, y) => grid[((y % n + n) % n) * n + (x % n + n) % n]; return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b); }; }
export function wood(w = 1024, h = 256) { // walnut, grain along x; every texture repeats
  const color = canvas(w, h), relief = canvas(w, h), c = color.getContext('2d'), r = relief.getContext('2d'), a = c.createImageData(w, h), b = r.createImageData(w, h), n = noise(seeded('walnut'), 64), P = 64;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w * P, v = y / h * P, bend = n(u * .125 * 1, v * .125) * 7 + n(u * .25, v * .25 + 9) * 2, ring = .5 + .5 * Math.sin((v * .5 + bend) * 2.1), fine = n(u * .5, v * 4 % P + 3), pore = n(u, v * 8 + 20) > .8 ? .55 : 1, t = ring * .55 + fine * .45, i = (y * w + x) * 4;
    a.data[i] = lerp(46, 118, t) * pore; a.data[i + 1] = lerp(23, 66, t) * pore; a.data[i + 2] = lerp(13, 34, t) * pore; a.data[i + 3] = 255;
    const k = (pore < 1 ? 60 : 150) + fine * 60; b.data[i] = b.data[i + 1] = b.data[i + 2] = k; b.data[i + 3] = 255;
  }
  c.putImageData(a, 0, 0); r.putImageData(b, 0, 0); return { color, relief };
}
export function pages() { const out = canvas(256, 64), c = out.getContext('2d'), random = seeded('leaves'); c.fillStyle = '#cdbb93'; c.fillRect(0, 0, 256, 64); for (let x = 0; x < 256; x++) { c.fillStyle = random() < .5 ? `rgba(70,48,20,${random() * .4})` : `rgba(255,244,214,${random() * .35})`; c.fillRect(x, 0, 1, 64); } return out; }
export function plate(text, w, h) {
  const out = canvas(w * PX, h * PX), c = out.getContext('2d'), W = out.width, H = out.height, g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#b98f45'); g.addColorStop(.5, '#d3ab5d'); g.addColorStop(1, '#a87e39'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#4e3511'; c.lineWidth = 2; c.strokeRect(7, 7, W - 14, H - 14); c.fillStyle = '#241603'; spaced(c, 2); draw(c, fit(c, text, ['Goudy Bookletter 1911', 1], W - 60, H - 22, PX * .95), W / 2, H / 2 + 2); for (const x of [18, W - 18]) { c.beginPath(); c.arc(x, H / 2, 5, 0, TAU); c.fill(); }
  return out;
}
