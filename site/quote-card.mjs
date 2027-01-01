// A passage as a picture: a typeset quote card to save or share, and the same words as a print for the Garment Lab.
// openQuoteCard({ quote, title, author, year, page, look, link }). Drawn on a canvas; nothing leaves the browser until
// the visitor saves, shares or sends it to the Lab (sessionStorage `btr-lab-print`, read by site/lab.js).
import { h, button, dialog, toast } from '/site/reading-ui.mjs?v=rr2d6d51c990';

const SHAPES = { portrait: [1080, 1350, 'Portrait'], square: [1080, 1080, 'Square'], story: [1080, 1920, 'Story'] };
const THEMES = {
  paper: { name: 'Paper', bg: '#f4eedd', ink: '#2a2924', soft: '#6d6a5c', accent: '#4c692f', font: 'Georgia, "Iowan Old Style", "Times New Roman", serif' },
  night: { name: 'Night', bg: '#151a11', ink: '#e6ead9', soft: '#9aa58b', accent: '#a5c581', font: 'Georgia, "Iowan Old Style", "Times New Roman", serif' },
  typewriter: { name: 'Typewriter', bg: '#efe9dc', ink: '#26241f', soft: '#6b665b', accent: '#8a2d1c', font: '"Special Elite", "Courier New", monospace', load: true },
  bitmap: { name: 'Bitmap', bg: '#ffffff', ink: '#000000', soft: '#000000', accent: '#000000', font: '"VT323", "Courier New", monospace', load: true, crisp: true }
};
const INKS = [['#111111', 'Black ink', '#e9e4d6'], ['#ffffff', 'White ink', '#16170f'], ['#8a2d1c', 'Red ink', '#e9e4d6']];
let apple = null;
const appleImage = () => apple || (apple = new Promise(resolve => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => resolve(null); image.src = '/assets/favicon-smooth-512.png'; }));
async function fontFor(theme) {
  if (!theme.load) return;
  if (!document.querySelector('link[href^="/site/fonts/reader.css"]')) await new Promise(resolve => { document.head.append(h('link', { rel: 'stylesheet', href: '/site/fonts/reader.css?v=1', onload: resolve, onerror: resolve })); setTimeout(resolve, 2500); });
  try { await Promise.race([document.fonts.load('40px ' + theme.font.split(',')[0]), new Promise(resolve => setTimeout(resolve, 2500))]); } catch {}
}
function wrap(ctx, text, width) {
  const lines = []; let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
// The largest size at which the words fit the box.
function fit(ctx, text, font, width, height, max, min, leading) {
  for (let size = max; size >= min; size -= 2) {
    ctx.font = `${size}px ${font}`;
    const lines = wrap(ctx, text, width);
    if (lines.length * size * leading <= height && lines.every(line => ctx.measureText(line).width <= width)) return { size, lines };
  }
  ctx.font = `${min}px ${font}`;
  const lines = wrap(ctx, text, width), keep = Math.max(1, Math.floor(height / (min * leading)));
  if (lines.length > keep) { lines.length = keep; lines[keep - 1] = lines[keep - 1].replace(/\s*\S*$/, '') + '…'; }
  return { size: min, lines };
}
// A passage lifted from the middle of a sentence says so.
const whole = text => { text = text.trim(); return (/^[a-z]/.test(text) ? '…' : '') + text + (/[.!?…”"’')\]]$/.test(text) ? '' : '…'); };
const clip = (text, max) => text.length > max ? text.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : text;
const credit = ({ title, year, page }) => [title + (year ? ' (' + year + ')' : ''), page ? 'p. ' + page : ''].filter(Boolean).join(', ');

export async function drawCard(canvas, { quote, title, author, year, page, look = 'paper', shape = 'portrait' }) {
  const theme = THEMES[look] || THEMES.paper, [W, H] = SHAPES[shape] || SHAPES.portrait;
  await fontFor(theme);
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'), pad = 96;
  ctx.fillStyle = theme.bg; ctx.fillRect(0, 0, W, H);
  if (look === 'paper' || look === 'typewriter') { // a little tooth in the paper
    ctx.globalAlpha = .035; ctx.fillStyle = '#000';
    for (let i = 0, seed = 7; i < 2600; i++) { seed = (seed * 16807) % 2147483647; const x = seed % W; seed = (seed * 16807) % 2147483647; ctx.fillRect(x, seed % H, 2, 2); }
    ctx.globalAlpha = 1;
  }
  ctx.textBaseline = 'alphabetic';
  // masthead
  ctx.fillStyle = theme.soft; ctx.font = `600 24px Arial, Helvetica, sans-serif`;
  try { ctx.letterSpacing = '5px'; } catch {}
  ctx.fillText('BREAK THY RULE  ·  THE ANONYMOUS ARCHIVE', pad, pad + 8);
  try { ctx.letterSpacing = '0px'; } catch {}
  ctx.fillStyle = theme.accent; ctx.fillRect(pad, pad + 34, W - pad * 2, 3);
  // footer: who said it
  const footTop = H - pad - 150;
  ctx.fillStyle = theme.accent; ctx.fillRect(pad, footTop, 84, 3);
  ctx.fillStyle = theme.ink; ctx.font = `700 40px ${theme.font}`;
  ctx.fillText(clip(author || 'Unknown', 44), pad, footTop + 62);
  ctx.fillStyle = theme.soft; ctx.font = `italic 30px ${theme.font}`;
  ctx.fillText(clip(credit({ title, year, page }), 62), pad, footTop + 108);
  ctx.font = `24px Arial, Helvetica, sans-serif`;
  ctx.fillText('breakthyrule.com/archive', pad, footTop + 152);
  const image = await appleImage();
  if (image) { ctx.imageSmoothingEnabled = !theme.crisp; ctx.drawImage(image, W - pad - 84, footTop + 70, 84, 84); }
  // the quote
  const top = pad + 150, box = footTop - 56 - top;
  ctx.fillStyle = theme.accent; ctx.font = `700 190px ${theme.font}`;
  ctx.fillText('“', pad - 10, top + 62);
  const text = clip(whole(quote), 900), set = fit(ctx, text, theme.font, W - pad * 2, box, look === 'bitmap' ? 96 : 78, 26, 1.34);
  ctx.fillStyle = theme.ink; ctx.font = `${set.size}px ${theme.font}`;
  const start = top + 70 + Math.max(0, (box - 70 - set.lines.length * set.size * 1.34) / 2) + set.size;
  set.lines.forEach((line, i) => ctx.fillText(line, pad, start + i * set.size * 1.34));
  if (theme.crisp) { // hard pixels: every dot fully black or white
    const data = ctx.getImageData(0, 0, W, H), px = data.data;
    for (let i = 0; i < px.length; i += 4) { const v = (px[i] * 3 + px[i + 1] * 6 + px[i + 2]) / 10 < 150 ? 0 : 255; px[i] = px[i + 1] = px[i + 2] = v; }
    ctx.putImageData(data, 0, 0);
  }
  return canvas;
}
// The same words alone on a clear ground, at print size.
export async function drawPrint(canvas, { quote, title, author, year, page, look = 'paper', ink = '#111111' }) {
  const theme = THEMES[look] || THEMES.paper, W = 2400, H = 3000, pad = 150;
  await fontFor(theme);
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic';
  ctx.font = `700 420px ${theme.font}`; ctx.fillText('“', pad - 20, pad + 330);
  const top = pad + 420, foot = H - pad - 250;
  const set = fit(ctx, clip(whole(quote), 700), theme.font, W - pad * 2, foot - top - 60, 190, 60, 1.32);
  ctx.font = `${set.size}px ${theme.font}`;
  set.lines.forEach((line, i) => ctx.fillText(line, pad, top + set.size + i * set.size * 1.32));
  const end = Math.min(foot, top + set.lines.length * set.size * 1.32 + 120);
  ctx.fillRect(pad, end, 220, 8);
  ctx.font = `700 92px ${theme.font}`; ctx.fillText(clip(author || '', 40), pad, end + 140);
  ctx.font = `italic 70px ${theme.font}`; ctx.fillText(clip(credit({ title, year, page }), 58), pad, end + 240);
  return canvas;
}
const toBlob = canvas => new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
const fileName = card => 'break-thy-rule-' + (card.title || 'page').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + (card.page ? '-p' + card.page : '') + '.png';

// Hand a picture to the Garment Lab: it reads this once on arrival and adds it as an uploaded graphic.
export function sendToLab(dataUrl, name) {
  try { sessionStorage.setItem('btr-lab-print', JSON.stringify({ name: name.slice(0, 80), dataUrl, at: Date.now() })); }
  catch { toast('This picture is too large to hand over. Save it and upload it in the Lab.'); return false; }
  location.href = '/lab?print=page';
  return true;
}

// Take a picture of the library to the Lab as a print.
export async function wearPicture(url, name) {
  toast('Fetching the picture for the Lab…');
  try {
    const answer = await fetch(url), blob = await answer.blob();
    if (!answer.ok || blob.size > 2.9e6) throw new Error('picture');
    sendToLab(await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); }), name);
  } catch { toast('This picture could not be fetched. Try again in a moment.'); }
}

export function openQuoteCard(card) {
  const state = { look: THEMES[card.look] ? card.look : 'paper', shape: 'portrait', ink: INKS[0][0], mode: 'card' };
  const { box, body, open } = dialog('Quote card', 'qc');
  const canvas = h('canvas', { className: 'qc-canvas', role: 'img', ariaLabel: `Quote card: “${clip(card.quote, 140)}” ${card.author}, ${card.title}` });
  const stage = h('div', { className: 'qc-stage' }, canvas);
  const controls = h('div', { className: 'qc-controls' });
  let drawing = 0;
  async function draw() {
    const my = ++drawing, target = document.createElement('canvas');
    if (state.mode === 'card') await drawCard(target, { ...card, ...state }); else await drawPrint(target, { ...card, ...state });
    if (my !== drawing) return;
    canvas.width = target.width; canvas.height = target.height; canvas.getContext('2d').drawImage(target, 0, 0);
    stage.dataset.mode = state.mode; stage.dataset.shape = state.mode === 'card' ? state.shape : 'print';
    stage.style.background = state.mode === 'wear' ? INKS.find(ink => ink[0] === state.ink)[2] : '';
  }
  // choosing redraws the controls: put the keyboard back on the choice just made
  const group = (label, items, current, pick) => h('div', { className: 'qc-group' }, h('h3', { textContent: label }), h('div', { className: 'qc-options', role: 'radiogroup', ariaLabel: label }, ...items.map(([id, name, swatch]) => h('button', { type: 'button', role: 'radio', className: 'qc-option', ariaChecked: String(id === current), data: swatch ? { swatch: id } : {}, style: swatch ? `--swatch:${swatch}` : '', onclick: () => { pick(id); render(); controls.querySelector(`[aria-label="${label}"] [aria-checked="true"]`)?.focus(); } }, name))));
  function render() {
    const wear = state.mode === 'wear';
    controls.replaceChildren(
      h('div', { className: 'qc-modes', role: 'tablist', ariaLabel: 'What to make' },
        ...[['card', 'Picture to share'], ['wear', 'Print to wear']].map(([id, label]) => h('button', { type: 'button', role: 'tab', ariaSelected: String(state.mode === id), className: 'qc-mode', onclick: () => { state.mode = id; render(); controls.querySelector('[aria-selected="true"]')?.focus(); } }, label))),
      wear ? group('Lettering', [['paper', 'Serif'], ['typewriter', 'Typewriter'], ['bitmap', 'Bitmap']], state.look === 'night' ? 'paper' : state.look, id => { state.look = id; })
        : group('Style', Object.entries(THEMES).map(([id, theme]) => [id, theme.name]), state.look, id => { state.look = id; }),
      wear ? group('Ink', INKS.map(([id, name]) => [id, name, id]), state.ink, id => { state.ink = id; })
        : group('Shape', Object.entries(SHAPES).map(([id, shape]) => [id, shape[2]]), state.shape, id => { state.shape = id; }),
      wear ? h('div', { className: 'qc-actions' },
        h('p', { className: 'qc-help', textContent: 'The words go to the Garment Lab as your own graphic. There you choose the garment, colour and where it prints.' }),
        button('Take it to the Garment Lab', { icon: 'shirt', className: 'rr-btn rr-btn-solid', onclick: () => sendToLab(canvas.toDataURL('image/png'), `${card.title}${card.page ? ' p. ' + card.page : ''}`) }))
        : h('div', { className: 'qc-actions' },
          button('Save picture', { icon: 'share', className: 'rr-btn rr-btn-solid', onclick: async () => { const blob = await toBlob(canvas); const url = URL.createObjectURL(blob); h('a', { href: url, download: fileName(card) }).click(); setTimeout(() => URL.revokeObjectURL(url), 4000); toast('Saved to your downloads.'); } }),
          navigator.canShare && button('Share…', { className: 'rr-btn', onclick: async () => { const file = new File([await toBlob(canvas)], fileName(card), { type: 'image/png' }); try { if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: card.title, text: card.link }); else await navigator.share({ title: card.title, text: `“${card.quote}” — ${card.author}`, url: card.link }); } catch {} } }),
          button('Copy link to the passage', { className: 'rr-btn', onclick: async () => { try { await navigator.clipboard.writeText(card.link); toast('Link copied.'); } catch { toast('Copying is blocked in this browser.'); } } })));
    draw();
    controls.querySelector('[aria-selected="true"]')?.setAttribute('tabindex', '0');
  }
  body.append(stage, controls);
  render();
  open();
  return box;
}
