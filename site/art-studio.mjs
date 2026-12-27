// The Garment Lab's Design studio: garment, colour, layers of graphics, pictures and type, moved by hand on the 3D
// garment itself. The data is labkit/art-doc.mjs, the drawing site/art-render.mjs; site/lab.js holds the state and the order.
import { BLENDS, EFFECTS, FONTS, MAX_LAYERS, cleanArt, defaultText, layerId, moveArt, newLayer, placeAt, sizeOn } from '/labkit/art-doc.mjs?v=1';
import { layoutFrame } from '/labkit/graphic-layout.mjs';
import { ARTWORK_POOL, PICKER_TAGS, artworkThumb } from '/labkit/artwork-pool.mjs';
import { dotsPerInch, layerCanvas, loadFont, ratioOf, readySide, thumbOf } from './art-render.mjs?v=1';
import { ACCEPT, importPicture, picture } from './art-store.mjs?v=1';

const h = (tag, props = {}, ...kids) => { const { data, ...rest } = props, n = Object.assign(document.createElement(tag), rest); if (data) Object.assign(n.dataset, data); n.append(...kids.flat().filter(k => k != null && k !== false)); return n; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), copy = v => JSON.parse(JSON.stringify(v)), round = (v, k = 1e4) => Math.round(v * k) / k;
const PATHS = {
  graphics: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', picture: 'M12 16V4M7 9l5-5 5 5M4 15v5h16v-5', text: 'M5 5h14M12 5v15M9 20h6', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', shut: 'M2 12s4-7 10-7 10 7 10 7M4 4l16 16', lock: 'M6 11h12v9H6zM9 11V7a3 3 0 0 1 6 0v4', open: 'M6 11h12v9H6zM9 11V7a3 3 0 0 1 6 0',
  undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4', redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h4', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', copy: 'M8 8h12v12H8zM4 16V4h12', bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', flipx: 'M12 3v18M9 7L3 17h6zM15 7l6 10h-6z', flipy: 'M3 12h18M7 9L17 3v6zM7 15l10 6v-6z', side: 'M4 12h16M14 6l6 6-6 6', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', back: 'M20 12H4M10 6l-6 6 6 6', cut: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 8l12 10M8 16L20 6'
};
const icon = name => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATHS[name]); s.append(p); return s; };
export const GARMENTS = [['tee', 'T-shirt'], ['hoodie', 'Hoodie'], ['crewneck', 'Crewneck'], ['longsleeve', 'Long sleeve'], ['sweatpants', 'Sweatpants'], ['shorts', 'Shorts']];
export const CLOTHS = [['black', '#17171a', 'Black'], ['white', '#f3f1ea', 'White'], ['#8b8d90', '#8b8d90', 'Grey'], ['#5b1420', '#5b1420', 'Oxblood'], ['#b3202a', '#b3202a', 'Red'], ['#d9622b', '#d9622b', 'Orange'], ['#e2b93b', '#e2b93b', 'Yellow'], ['#44582f', '#44582f', 'Olive'], ['#1f5a43', '#1f5a43', 'Green'], ['#7fb2cf', '#7fb2cf', 'Sky blue'], ['#1d2c55', '#1d2c55', 'Navy'], ['#5a3a86', '#5a3a86', 'Purple'], ['#e59ab3', '#e59ab3', 'Pink'], ['#4a3226', '#4a3226', 'Brown'], ['#cdbb98', '#cdbb98', 'Sand']];
const BLEND_NAMES = { normal: 'Normal', multiply: 'Darken', screen: 'Lighten', overlay: 'Overlay', difference: 'Invert under' }, FX_NAMES = { none: 'As it is', ink: 'One ink', bitmap: 'Bitmap', halftone: 'Halftone', invert: 'Negative', faded: 'Worn' };
const typing = e => !!e.target?.closest?.('textarea,[contenteditable],select,input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color])');

/** host: the panel. stage: the frame round the 3D. api: { getArt, setArt(art, live), garment(), onGarment(id), color(), onColor(key), side(), onSide(side), viewer(), frame(side), busy(on), flat() } */
export function createArtStudio({ host, stage, api }) {
  let selected = null, pane = 'main', drag = null, before = null, drawFrame = 0, viewer = null, offFrame = null, renaming = null, guide = false, tidy = 0; const past = [], next = [];
  const art = () => api.getArt(), side = () => api.side(), layers = () => art()[side()], find = id => layers().find(l => l.id === id), current = () => selected && find(selected) || null;
  const frame = (which = side()) => { const f = api.frame(which); if (f) return f; const r = layoutFrame(api.garment(), which, 'all')?.rect; return r || { x: 0, y: 0, z: .36, w: .38 }; };
  const say = text => { status.textContent = text; };

  // ---------- changes, and taking them back ----------
  const begin = () => { before ||= JSON.stringify(art()); };
  function end() { if (before && before !== JSON.stringify(art())) { past.push(before); if (past.length > 80) past.shift(); next.length = 0; api.setArt(art(), false); } before = null; undoB.disabled = !past.length; redoB.disabled = !next.length; }
  const live = () => { api.setArt(art(), true); outlineSoon(); };
  function change(f, { list = true } = {}) { const own = !before; begin(); f(art()); live(); if (own) end(); if (list) render(); else syncControls(); }
  function step(from, to, word) { if (!from.length) return; to.push(JSON.stringify(art())); api.setArt(JSON.parse(from.pop()), false); if (!current()) selected = null; render(); outlineSoon(); undoB.disabled = !past.length; redoB.disabled = !next.length; say(word); }
  const undo = () => { end(); step(past, next, 'Undone.'); }, redo = () => step(next, past, 'Done again.');
  const undoB = h('button', { type: 'button', className: 'as-icon', title: 'Undo (Ctrl+Z)', ariaLabel: 'Undo', onclick: undo, disabled: true }, icon('undo')), redoB = h('button', { type: 'button', className: 'as-icon', title: 'Redo (Ctrl+Shift+Z)', ariaLabel: 'Redo', onclick: redo, disabled: true }, icon('redo'));

  function select(id, { show = false } = {}) { selected = id; if (id && show) { const w = ['front', 'back'].find(s => art()[s].some(l => l.id === id)); if (w && w !== side()) api.onSide(w); } render(); outlineSoon(); }
  async function add(layer, { place = 'chest', which = side() } = {}) {
    if (art()[which].length >= MAX_LAYERS) { say(`A side holds ${MAX_LAYERS} layers. Take one away first.`); return null; }
    layer.ratio = round(await ratioOf(layer)); const at = placeAt(place, api.garment(), which, layer.ratio), n = art()[which].length; Object.assign(layer, at); if (n && place === 'chest') layer.y = round(clamp(at.y + (n % 4) * .035, 0, 1));
    api.touch?.(); if (which !== side()) api.onSide(which); api.face?.(which); change(a => { a[which].push(layer); }); select(layer.id); return layer;
  }
  async function addGraphic(a) { say('Adding…'); try { await add(newLayer('image', { name: a.display || a.name || a.id, src: { archive: a.id } })); say(`${a.display || a.name} added. Drag it on the garment.`); } catch (e) { say(e.message); } }
  async function addText() { say('Adding…'); try { const text = defaultText(); if (api.lightCloth()) text.color = '#141414'; const l = await add(newLayer('text', { name: '', text })); if (l) { showPane('main'); const box = panel.querySelector('.as-words'); box?.focus({ preventScroll: true }); box?.select(); if (matchMedia('(max-width:900px)').matches) setTab('edit'); say('Type your words.'); } } catch (e) { say(e.message); } }
  async function addFiles(files) {
    const list = [...files].slice(0, 12); if (!list.length) return; api.busy(true);
    for (const file of list) { say(`Opening ${file.name || 'your picture'}…`); window.btrApple?.(status); try { const p = await importPicture(file); if (!await add(newLayer('image', { name: p.name, src: { local: p.id } }))) break; const rec = await picture(p.id); say(rec?.unsaved ? 'Added, but this browser keeps nothing: it will be gone when the page closes.' : `${p.name} added. It stays on this device until you share or order.`); } catch (e) { say(e.message || 'That file could not be opened.'); } }
    api.busy(false);
  }
  const file = h('input', { type: 'file', accept: ACCEPT, multiple: true, hidden: true, onchange: () => { addFiles(file.files); file.value = ''; } });

  // ---------- the panel ----------
  const status = h('p', { className: 'as-status', role: 'status', ariaLive: 'polite' });
  const garments = h('div', { className: 'as-garments', role: 'radiogroup', ariaLabel: 'Garment' }), cloths = h('div', { className: 'as-cloths', role: 'radiogroup', ariaLabel: 'Garment colour' });
  const pickCloth = h('input', { type: 'color', ariaLabel: 'Any colour', oninput: () => api.onColor(pickCloth.value) });
  const tools = h('div', { className: 'as-add' }, h('button', { type: 'button', onclick: () => showPane('library') }, icon('graphics'), 'Graphics'), h('button', { type: 'button', onclick: () => file.click(), title: 'PNG, JPEG, WebP, SVG or PDF. You can also drop or paste a picture anywhere.' }, icon('picture'), 'Your picture'), h('button', { type: 'button', onclick: addText }, icon('text'), 'Text'));
  const title = h('h2'), list = h('ol', { className: 'as-layers', ariaLabel: 'Layers, the top one first' }), edit = h('div', { className: 'as-edit' });
  const main = h('div', { className: 'as-main' }, h('section', { className: 'as-block', data: { tab: 'garment' } }, h('h2', { textContent: 'Garment' }), garments, cloths), h('section', { className: 'as-block', data: { tab: 'layers' } }, h('div', { className: 'as-head' }, title, undoB, redoB), tools, list), h('section', { className: 'as-block', data: { tab: 'edit' } }, edit));
  const library = h('div', { className: 'as-library', hidden: true }), panel = h('div', { className: 'as-panel' }, main, library);
  const tabs = h('div', { className: 'as-tabs', role: 'tablist', ariaLabel: 'Studio' }, ...[['garment', 'Garment'], ['layers', 'Artwork'], ['edit', 'Edit']].map(([k, n]) => h('button', { type: 'button', role: 'tab', textContent: n, data: { to: k }, onclick: () => setTab(k) })));
  host.replaceChildren(tabs, panel, status, file);
  function setTab(k) { host.dataset.tab = k; for (const b of tabs.children) b.setAttribute('aria-selected', String(b.dataset.to === k)); showPane('main'); }
  function showPane(name) { pane = name; main.hidden = name !== 'main'; library.hidden = name !== 'library'; if (name === 'library') { openLibrary(); if (host.dataset.tab !== 'layers') { host.dataset.tab = 'layers'; for (const b of tabs.children) b.setAttribute('aria-selected', String(b.dataset.to === 'layers')); } } }

  let shelf = null; function openLibrary() {
    if (!shelf) {
      const q = h('input', { type: 'search', placeholder: 'Search the graphics', ariaLabel: 'Search the graphics', autocomplete: 'off' }), cat = h('select', { ariaLabel: 'Kind of graphic' }, ...['All', ...PICKER_TAGS].map(t => h('option', { value: t, textContent: t }))), bold = h('input', { type: 'checkbox' }), grid = h('div', { className: 'as-grid' }), count = h('span', { className: 'as-count' });
      const fill = () => { const s = q.value.trim().toLowerCase(), all = ARTWORK_POOL.filter(a => (bold.checked || !a.explicit) && (cat.value === 'All' || a.tags?.includes(cat.value) || cat.value === 'From the collection' && a.collection) && (!s || (a.display || a.name || '').toLowerCase().includes(s) || a.tags?.some(t => t.toLowerCase().includes(s)))); count.textContent = `${all.length} graphics`; grid.replaceChildren(...(all.length ? all.map(a => { const b = h('button', { type: 'button', className: 'as-tile', title: a.display || a.name, onclick: () => addGraphic(a) }, h('img', { loading: 'lazy', decoding: 'async', alt: '', src: artworkThumb(a.id) }), h('span', { textContent: a.display || a.name })); return b; }) : [h('p', { textContent: 'Nothing matches. Try another word.' })])); grid.scrollTop = 0; };
      let t; q.oninput = () => { clearTimeout(t); t = setTimeout(fill, 120); }; cat.onchange = bold.onchange = fill;
      shelf = [h('div', { className: 'as-head' }, h('button', { type: 'button', className: 'as-icon', title: 'Back to the layers', ariaLabel: 'Back to the layers', onclick: () => showPane('main') }, icon('back')), h('h2', { textContent: 'Graphics' }), count), h('div', { className: 'as-search' }, q, cat), grid, h('label', { className: 'as-check' }, bold, ' Show explicit graphics')]; library.append(...shelf); fill();
    }
    library.querySelector('input')?.focus({ preventScroll: true });
  }

  const nameOf = l => l.name || (l.type === 'text' ? l.text.words.replace(/\s+/g, ' ').trim().slice(0, 40) || 'Text' : 'Picture');
  function thumb(l) { const box = h('span', { className: 'as-thumb' }), quick = thumbOf(l); if (quick && l.effect === 'none') box.append(h('img', { src: quick, alt: '' })); else layerCanvas(l).then(c => { const k = 72 / Math.max(c.width, c.height), t = h('canvas', { width: Math.max(1, c.width * k), height: Math.max(1, c.height * k) }); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); box.replaceChildren(t); }).catch(() => { box.textContent = '?'; box.title = 'This picture is missing on this device. Bring it in again.'; }); return box; }
  const move = (id, by) => change(a => { const L = a[side()], i = L.findIndex(l => l.id === id), j = clamp(i + by, 0, L.length - 1); if (i >= 0 && i !== j) L.splice(j, 0, ...L.splice(i, 1)); });
  function row(l) {
    const on = l.id === selected, name = renaming === l.id ? h('input', { className: 'as-rename', value: nameOf(l), maxLength: 80, ariaLabel: 'Layer name' }) : h('button', { type: 'button', className: 'as-name', textContent: nameOf(l), title: on ? 'Press again to rename' : nameOf(l), ariaPressed: String(on), onclick: () => { if (selected === l.id) { renaming = l.id; render(); list.querySelector('.as-rename')?.select(); } else { select(l.id); } } });
    if (renaming === l.id) { const done = keep => { if (renaming !== l.id) return; renaming = null; const v = name.value.trim(); if (keep && v !== nameOf(l)) change(a => { a[side()].find(x => x.id === l.id).name = v; }); else render(); }; name.onblur = () => done(true); name.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); done(true); } if (e.key === 'Escape') { e.stopPropagation(); done(false); } }; }
    const flip = (key, yes, no, a, b) => h('button', { type: 'button', className: 'as-icon', title: l[key] ? yes : no, ariaLabel: `${l[key] ? yes : no}: ${nameOf(l)}`, ariaPressed: String(l[key]), onclick: () => change(d => { const x = d[side()].find(q => q.id === l.id); x[key] = !x[key]; }) }, icon(l[key] ? a : b));
    const grip = h('span', { className: 'as-grip', title: 'Drag to reorder' }, icon('grip'));
    const li = h('li', { className: (on ? 'is-on ' : '') + (l.hidden ? 'is-hidden' : ''), data: { id: l.id } }, grip, thumb(l), name, flip('hidden', 'Show', 'Hide', 'shut', 'eye'), flip('locked', 'Unlock', 'Lock', 'lock', 'open'));
    grip.onpointerdown = e => { // dragging a row up and down
      e.preventDefault(); grip.setPointerCapture(e.pointerId); li.classList.add('is-moving'); let to = null;
      grip.onpointermove = m => { const rows = [...list.children]; let at = rows.findIndex(r => { const b = r.getBoundingClientRect(); return m.clientY < b.top + b.height / 2; }); if (at < 0) at = rows.length; to = at; rows.forEach((r, i) => r.classList.toggle('is-over', i === at)); list.classList.toggle('is-end', at === rows.length); };
      grip.onpointerup = grip.onpointercancel = u => { grip.onpointermove = grip.onpointerup = grip.onpointercancel = null; list.classList.remove('is-end'); if (u.type === 'pointerup' && to != null) { const n = layers().length, was = n - 1 - layers().findIndex(q => q.id === l.id), now = to > was ? to - 1 : to; if (now !== was) { move(l.id, was - now); return; } } render(); };
    };
    return li;
  }
  const inches = l => { const s = sizeOn(l, frame()); return s.w / .0254; };
  let controls = [];
  function slider(label, min, max, stepBy, get, set, show) { const input = h('input', { type: 'range', min, max, step: stepBy, ariaLabel: label }), out = h('output'); const sync = () => { const l = current(); if (!l) return; if (document.activeElement !== input || !before) input.value = get(l); out.textContent = show(l); }; input.oninput = () => { begin(); change(a => set(a[side()].find(x => x.id === selected), +input.value), { list: false }); }; input.onchange = () => { end(); render(); }; controls.push(sync); sync(); return h('label', { className: 'as-slider' }, h('span', { textContent: label }), input, out); }
  const colour = (label, get, set) => { const input = h('input', { type: 'color', value: get(current()), ariaLabel: label, oninput: () => { begin(); change(a => set(a[side()].find(x => x.id === selected), input.value), { list: false }); }, onchange: () => { end(); render(); } }); controls.push(() => { const l = current(); if (l) input.value = get(l); }); return h('label', { className: 'as-colour' }, input, h('span', { textContent: label })); };
  const chips = (label, options, get, set) => h('div', { className: 'as-chips', role: 'group', ariaLabel: label }, ...options.map(([v, n]) => h('button', { type: 'button', textContent: n, ariaPressed: String(get(current()) === v), onclick: () => change(a => set(a[side()].find(x => x.id === selected), v)) })));
  const open = new Set(['words']); const fold = (key, title, ...kids) => { const d = h('details', { open: open.has(key) }, h('summary', { textContent: title }), h('div', { className: 'as-fold' }, ...kids)); d.ontoggle = () => { d.open ? open.add(key) : open.delete(key); }; return d; };
  let reshaping = 0; function reshape(id) { const n = ++reshaping, l = art().front.concat(art().back).find(x => x.id === id); if (!l) return Promise.resolve(); return ratioOf(l).then(r => { if (n !== reshaping || !art().front.concat(art().back).includes(l) || !r) return; const f = frame(), was = sizeOn(l, f); l.ratio = round(r); const now = Math.min(2 * f.w, 2 * f.z / l.ratio); /* letters keep their height while words change */ l.scale = round(clamp(was.h / now, .01, 4)); live(); syncControls(); }).catch(e => say(e.message)); }
  const words = f => { const own = !before; begin(); const l = current(); f(l.text); reshape(l.id).then(() => { if (own) end(); }); };
  function editor() {
    controls = []; const l = current();
    if (!l) { edit.replaceChildren(h('p', { className: 'as-empty', textContent: layers().length ? 'Press a layer, or press the artwork on the garment, to change it.' : 'Nothing here yet. Add a graphic, a picture of your own or text.' })); return; }
    const act = (name, title, f, props = {}) => h('button', { type: 'button', className: 'as-icon', title, ariaLabel: title, onclick: f, ...props }, icon(name)), i = layers().indexOf(l), bits = [];
    bits.push(h('div', { className: 'as-head' }, h('h2', { textContent: nameOf(l) }), act('up', 'Bring forward ( ] )', () => move(l.id, 1), { disabled: i === layers().length - 1 }), act('down', 'Send backward ( [ )', () => move(l.id, -1), { disabled: i === 0 }), act('copy', 'Duplicate (Ctrl+D)', duplicate), act('side', side() === 'front' ? 'Move to the back' : 'Move to the front', toOther), act('bin', 'Remove (Delete)', remove)));
    if (l.locked) bits.push(h('p', { className: 'as-note' }, 'This layer is locked. ', h('button', { type: 'button', className: 'as-link', textContent: 'Unlock it', onclick: () => change(() => { current().locked = false; }) })));
    if (l.type === 'text') {
      const box = h('textarea', { className: 'as-words', rows: 2, maxLength: 160, value: l.text.words, ariaLabel: 'Your words', oninput: () => { begin(); const c = current(); c.text.words = box.value; const r = list.querySelector('.is-on .as-name'); if (r) r.textContent = nameOf(c); const t = edit.querySelector('.as-head h2'); if (t) t.textContent = nameOf(c); if (box.value.trim()) reshape(c.id); }, onblur: () => { if (!box.value.trim()) { box.value = 'YOUR WORDS'; current() && (current().text.words = box.value, reshape(selected)); } end(); } });
      const fonts = h('div', { className: 'as-fonts', role: 'group', ariaLabel: 'Type style' }, ...FONTS.map(([k, n]) => { const b = h('button', { type: 'button', textContent: n, ariaPressed: String(l.text.font === k), data: { font: k }, onclick: () => { words(t => { t.font = k; }); for (const x of fonts.children) x.setAttribute('aria-pressed', String(x.dataset.font === k)); } }); return b; }));
      const see = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { see.unobserve(e.target); loadFont(e.target.dataset.font).then(() => { e.target.style.setProperty('font-family', `"Lab ${e.target.dataset.font}"`, 'important'); }).catch(() => {}); } }), { root: fonts, rootMargin: '80px' }); [...fonts.children].forEach(b => see.observe(b));
      bits.push(box, fonts, h('div', { className: 'as-row' }, colour('Colour', x => x.text.color, (x, v) => { x.text.color = v; }), colour('Outline', x => x.text.outlineColor, (x, v) => { x.text.outlineColor = v; if (!x.text.outline) x.text.outline = .05; reshape(x.id); })));
      const t = (label, key, min, max, st, show) => { const s = slider(label, min, max, st, x => x.text[key], (x, v) => { x.text[key] = v; reshape(x.id); }, x => show(x.text[key])); return s; }, pct = v => Math.round(v * 100) + '%';
      bits.push(t('Curve', 'arc', -360, 360, 5, v => v + '°'), t('Spacing', 'spacing', -.15, .8, .01, pct), t('Outline', 'outline', 0, .25, .005, pct)); if (l.text.words.includes('\n')) bits.push(t('Line gap', 'line', .6, 1.8, .02, pct), chips('Line up', [['left', 'Left'], ['center', 'Middle'], ['right', 'Right']], x => x.text.align, (x, v) => { x.text.align = v; reshape(x.id); }));
    } else bits.push(h('button', { type: 'button', className: 'as-wide', onclick: cutOut }, icon('cut'), 'Cut out the background'));
    const most = Math.max(24, Math.ceil(frame().z * 2 / .0254 * 1.4));
    bits.push(slider('Size', 0, 100, .1, x => 100 * Math.log(inches(x) / .4) / Math.log(most / .4), (x, v) => { const want = .4 * (most / .4) ** (v / 100); x.scale = round(clamp(x.scale * want / inches(x), .01, 4)); }, x => { const s = sizeOn(x, frame()); return `${(s.w / .0254).toFixed(1)} × ${(s.h / .0254).toFixed(1)} in`; }), slider('Turn', -180, 180, 1, x => x.rotation, (x, v) => { x.rotation = v; }, x => Math.round(x.rotation) + '°'));
    bits.push(h('div', { className: 'as-chips', role: 'group', ariaLabel: 'Put it' }, ...[['chest', side() === 'front' ? 'Chest' : 'Back'], ['small', side() === 'front' ? 'Left chest' : 'Neck'], ['full', 'All over'], ['middle', 'Centre']].map(([k, n]) => h('button', { type: 'button', textContent: n, onclick: () => change(() => { const x = current(); if (k === 'middle') x.x = .5; else Object.assign(x, placeAt(k, api.garment(), side(), x.ratio), { rotation: 0 }); }) }))));
    const dpi = h('p', { className: 'as-note as-dpi' }); controls.push(() => { const x = current(); if (!x || x.type === 'text') { dpi.textContent = ''; return; } dotsPerInch(x, frame()).then(n => { if (!n || current() !== x) return; dpi.dataset.level = n >= 200 ? 'good' : n >= 110 ? 'fair' : 'low'; dpi.textContent = n >= 200 ? `Prints sharp at this size (${n} dots an inch).` : n >= 110 ? `Prints a little soft at this size (${n} dots an inch).` : `Will look blurry when printed this large (${n} dots an inch). Make it smaller or use a bigger picture.`; }).catch(() => {}); }); controls.at(-1)(); bits.push(dpi);
    bits.push(fold('look', 'Effects', chips('Effect', EFFECTS.map(k => [k, FX_NAMES[k]]), x => x.effect, (x, v) => { x.effect = v; }), /ink|bitmap|halftone/.test(l.effect) ? colour('Ink', x => x.ink, (x, v) => { x.ink = v; }) : null, l.type === 'image' && !/ink|bitmap|halftone/.test(l.effect) ? [slider('Colour shift', 0, 360, 1, x => x.hue, (x, v) => { x.hue = v; }, x => x.hue + '°'), slider('Colour strength', 0, 200, 1, x => x.saturation, (x, v) => { x.saturation = v; }, x => x.saturation + '%')] : null));
    bits.push(fold('mix', 'Blend, repeat and flip', slider('See-through', 0, 100, 1, x => 100 - x.opacity * 100, (x, v) => { x.opacity = round(1 - v / 100, 100); }, x => Math.round(100 - x.opacity * 100) + '%'), chips('Blend with the layers below', BLENDS.map(k => [k, BLEND_NAMES[k]]), x => x.blend, (x, v) => { x.blend = v; }), slider('Repeat', 0, 100, 1, x => x.repeat * 100, (x, v) => { x.repeat = v / 100; }, x => x.repeat ? 'on' : 'off'), h('div', { className: 'as-chips' }, h('button', { type: 'button', ariaPressed: String(l.flipX), onclick: () => change(() => { current().flipX = !current().flipX; }) }, icon('flipx'), 'Flip'), h('button', { type: 'button', ariaPressed: String(l.flipY), onclick: () => change(() => { current().flipY = !current().flipY; }) }, icon('flipy'), 'Upside down'))));
    edit.replaceChildren(...bits);
  }
  const syncControls = () => { for (const f of controls) f(); };
  function renderGarment() {
    const g = api.garment(), c = api.color();
    garments.replaceChildren(...GARMENTS.map(([k, n]) => h('button', { type: 'button', role: 'radio', ariaChecked: String(k === g), textContent: n, onpointerenter: () => api.warm?.(k), onclick: () => { if (k === api.garment()) return; const from = api.garment(); if (layoutFrame(from, 'front', 'all') && layoutFrame(k, 'front', 'all')) { const was = JSON.stringify(art()); api.setArt(moveArt(art(), from, k), true); if (was !== JSON.stringify(art())) { past.length = next.length = 0; undoB.disabled = redoB.disabled = true; } } api.onGarment(k); render(); outlineSoon(); } })));
    const known = CLOTHS.some(x => x[0] === c); cloths.replaceChildren(...CLOTHS.map(([k, hex, n]) => { const b = h('button', { type: 'button', role: 'radio', ariaChecked: String(k === c), title: n, ariaLabel: n, onclick: () => { api.onColor(k); renderGarment(); } }); b.style.setProperty('--c', hex); return b; }), h('label', { className: 'as-any' + (known ? '' : ' is-on'), title: 'Any colour' }, pickCloth)); if (/^#/.test(c)) pickCloth.value = c;
  }
  function render() {
    renderGarment(); if (selected && !current()) selected = null;
    title.textContent = side() === 'front' ? 'Front artwork' : 'Back artwork';
    const at = list.scrollTop; list.replaceChildren(...layers().slice().reverse().map(row)); list.scrollTop = at; const was = panel.scrollTop; editor(); panel.scrollTop = was;
  }
  // ---------- what can be done to a layer ----------
  const remove = () => { const l = current(); if (!l) return; if (l.locked) { say('This layer is locked.'); return; } change(a => { a[side()] = a[side()].filter(x => x.id !== l.id); }); selected = layers().at(-1)?.id || null; render(); outlineSoon(); say(`${nameOf(l)} removed. Undo brings it back.`); };
  const duplicate = () => { const l = current(); if (!l || layers().length >= MAX_LAYERS) return; const d = { ...copy(l), id: layerId(), x: round(l.x + .04), y: round(l.y + .04), locked: false }; change(a => { a[side()].splice(a[side()].indexOf(l) + 1, 0, d); }); select(d.id); };
  const toOther = () => { const l = current(), to = side() === 'front' ? 'back' : 'front'; if (!l) return; if (art()[to].length >= MAX_LAYERS) { say('That side is full.'); return; } change(a => { a[side()] = a[side()].filter(x => x !== l); a[to].push(l); }); api.onSide(to); select(l.id); };
  async function cutOut() {
    const l = current(); if (!l || l.type === 'text') return; const id = l.id, where = side();
    try {
      let blob; if (l.src.local) blob = (await picture(l.src.local))?.blob; else { const { archiveFull } = await import('./art-render.mjs?v=1'), url = l.src.upload ? api.uploadUrl(l.src.upload) : archiveFull(l.src.archive); blob = await (await fetch(url)).blob(); }
      if (!blob) throw new Error('This picture is no longer on this device. Bring it in again.');
      const { openCutout } = await import('./cutout.mjs?v=1'), r = await openCutout({ blob, name: nameOf(l) }); const now = art()[where].find(x => x.id === id); if (!r || !now) return;
      change(() => { // what is left stays exactly where it was on the cloth
        const f = frame(where), s = sizeOn(now, f), a = now.rotation * Math.PI / 180, sx = now.flipX ? -1 : 1, sy = now.flipY ? -1 : 1, dx = (r.box.x + r.box.w / 2 - .5) * s.w * sx, dy = (r.box.y + r.box.h / 2 - .5) * s.h * sy; now.x = round(now.x + (dx * Math.cos(a) - dy * Math.sin(a)) / (2 * f.z)); now.y = round(now.y + (dx * Math.sin(a) + dy * Math.cos(a)) / (2 * f.w)); if (!now.name) now.name = nameOf(now); now.src = { local: r.id }; now.ratio = round(r.width / r.height); now.scale = round(s.h * r.box.h / Math.min(2 * f.w, 2 * f.z / now.ratio));
      }); say('The background is gone. Undo brings the whole picture back.');
    } catch (e) { say(e.message || 'The background could not be cut out.'); }
  }

  // ---------- on the garment ----------
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), poly = document.createElementNS(NS, 'polygon'), stem = document.createElementNS(NS, 'line'), mid = document.createElementNS(NS, 'line'); svg.classList.add('as-outline'); svg.setAttribute('aria-hidden', 'true'); mid.classList.add('as-mid'); svg.append(mid, poly, stem);
  const knobs = ['scale', 'scale', 'scale', 'scale', 'turn'].map(k => { const c = document.createElementNS(NS, 'circle'), grab = document.createElementNS(NS, 'circle'); c.setAttribute('r', k === 'turn' ? 7 : 6); grab.setAttribute('r', matchMedia('(pointer:coarse)').matches ? 22 : 13); grab.classList.add('as-grab'); grab.dataset.knob = k; svg.append(c, grab); return [c, grab]; });
  let stageEl = null;
  /** From the side's own fractions to the screen, and back. */
  function toScreen(points, which = side()) {
    if (api.flat()) { const r = api.flat().getBoundingClientRect(), s = stageEl.getBoundingClientRect(); return points.map(([u, v]) => [r.left - s.left + u * r.width, r.top - s.top + v * r.height]); }
    const v = api.viewer(), f = api.frame3(which), cam = v?.graphicsCamera?.(), c = v?.graphicsCanvas, T = window.THREE; if (!f || !cam || !c || !v.model()) return null;
    const r = f.rect, n = new T.Vector3(0, 0, which === 'back' ? -1 : 1).transformDirection(f.root.matrixWorld), o = f.root.localToWorld(new T.Vector3(r.x, r.y, f.z)); if (n.dot(cam.position.clone().sub(o).normalize()) < .15) return null;
    const box = c.getBoundingClientRect(), s = stageEl.getBoundingClientRect(); return points.map(([u, w]) => { const p = f.root.localToWorld(new T.Vector3(r.x + (u - .5) * 2 * r.z * (which === 'back' ? -1 : 1), r.y + (.5 - w) * 2 * r.w, f.z)).project(cam); return [(p.x + 1) / 2 * box.width + box.left - s.left, (1 - p.y) / 2 * box.height + box.top - s.top]; });
  }
  function ray(x, y) { const v = api.viewer(), cam = v?.graphicsCamera?.(), c = v?.graphicsCanvas, T = window.THREE; if (!cam || !c || !v.model()) return null; const b = c.getBoundingClientRect(), r = new T.Raycaster(); cam.updateMatrixWorld(); r.setFromCamera(new T.Vector2((x - b.left) / b.width * 2 - 1, -(y - b.top) / b.height * 2 + 1), cam); return r; }
  function onPlane(x, y, which) { // the side is known: only the print's plane matters, not a hundred thousand triangles
    if (api.flat()) { const r = api.flat().getBoundingClientRect(); return { u: (x - r.left) / r.width, v: (y - r.top) / r.height, side: which }; }
    const r = ray(x, y), f = api.frame3(which), T = window.THREE; if (!r || !f) return null; f.root.updateMatrixWorld(true); r.ray.applyMatrix4(new T.Matrix4().copy(f.root.matrixWorld).invert()); const p = r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 0, 1), -f.z), new T.Vector3()); return p && { side: which, u: .5 + (which === 'back' ? f.rect.x - p.x : p.x - f.rect.x) / (2 * f.rect.z), v: .5 - (p.y - f.rect.y) / (2 * f.rect.w) };
  }
  function onCloth(x, y) {
    if (api.flat()) { const p = onPlane(x, y, side()); return p && p.u > -.05 && p.u < 1.05 && p.v > -.05 && p.v < 1.05 ? p : null; }
    const r = ray(x, y), T = window.THREE, f = api.frame3('front'); if (!r || !f) return null; const m = api.viewer().model(); m.updateMatrixWorld(true); const hit = r.intersectObject(m, true).find(i => i.object.isMesh && i.face); if (!hit) return null;
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).transformDirection(new T.Matrix4().copy(f.root.matrixWorld).invert()); if (Math.abs(n.z) < .12) return null; return onPlane(x, y, n.z >= 0 ? 'front' : 'back');
  }
  const corners = (l, which = side(), extra = 0) => { const f = frame(which), s = sizeOn(l, f), a = l.rotation * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), at = (x, y) => [l.x + (x * c - y * n) / (2 * f.z), l.y + (x * n + y * c) / (2 * f.w)], w = s.w / 2, k = s.h / 2; return [at(-w, -k), at(w, -k), at(w, k), at(-w, k), at(0, -k - extra), at(0, -k)]; };
  const small = new WeakMap(); async function alphaOf(l) { const c = await layerCanvas(l); if (!small.has(c)) { const k = 96 / Math.max(c.width, c.height), s = h('canvas', { width: Math.max(1, c.width * k), height: Math.max(1, c.height * k) }), x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, s.width, s.height); small.set(c, { w: s.width, h: s.height, d: x.getImageData(0, 0, s.width, s.height).data }); } return small.get(c); }
  const alphas = new Map(); const learn = () => { for (const l of layers()) if (!l.hidden) alphaOf(l).then(a => alphas.set(l.id, a)).catch(() => {}); };
  function under(p, which) { // the top layer with ink there; else the box of the one already chosen
    const f = frame(which), local = l => { const s = sizeOn(l, f), a = -l.rotation * Math.PI / 180, dx = (p.u - l.x) * 2 * f.z, dy = (p.v - l.y) * 2 * f.w; let x = (dx * Math.cos(a) - dy * Math.sin(a)) / s.w, y = (dx * Math.sin(a) + dy * Math.cos(a)) / s.h; const slack = .006; return Math.abs(x) <= .5 + slack / s.w && Math.abs(y) <= .5 + slack / s.h ? [(l.flipX ? -x : x) + .5, (l.flipY ? -y : y) + .5] : null; }, free = art()[which].filter(l => !l.hidden && !l.locked);
    for (const l of free.slice().reverse()) { const q = local(l); if (!q) continue; const a = alphas.get(l.id); if (!a) return l; const X = q[0] * a.w | 0, Y = q[1] * a.h | 0; for (let j = Y - 3; j <= Y + 3; j++) for (let i = X - 3; i <= X + 3; i++) if (i >= 0 && j >= 0 && i < a.w && j < a.h && a.d[(j * a.w + i) * 4 + 3] > 24) return l; }
    const cur = free.find(l => l.id === selected); return cur && local(cur) ? cur : null;
  }
  const outlineSoon = () => { drawFrame ||= requestAnimationFrame(() => { drawFrame = 0; outline(); }); };
  function outline() {
    const l = current(); if (!stageEl || !l || l.hidden || document.body.dataset.order === 'open' || api.viewer()?.isAuto?.()) { svg.style.display = 'none'; return; }
    const f = frame(), p = toScreen(corners(l, side(), .035)); if (!p) { svg.style.display = 'none'; return; } svg.style.display = 'block'; svg.classList.toggle('is-locked', l.locked);
    poly.setAttribute('points', p.slice(0, 4).map(q => q.map(n => n.toFixed(1)).join()).join(' ')); const line = (e, a, b) => { e.setAttribute('x1', a[0]); e.setAttribute('y1', a[1]); e.setAttribute('x2', b[0]); e.setAttribute('y2', b[1]); };
    let top = p[4]; { const d = Math.hypot(p[4][0] - p[5][0], p[4][1] - p[5][1]) || 1, k = 26 / d; top = [p[5][0] + (p[4][0] - p[5][0]) * k, p[5][1] + (p[4][1] - p[5][1]) * k]; if (top[1] < 8) top = [p[5][0] - (top[0] - p[5][0]), p[5][1] + 26]; } line(stem, p[5], top); [...p.slice(0, 4), top].forEach((q, i) => knobs[i].forEach(c => { c.setAttribute('cx', q[0]); c.setAttribute('cy', q[1]); }));
    mid.style.display = guide ? 'block' : 'none'; if (guide) { const m = toScreen([[.5, 0], [.5, 1]]); if (m) line(mid, ...m); }
  }
  const fingers = new Map(), centre = l => toScreen([[l.x, l.y]])?.[0], own = e => { const s = stageEl.getBoundingClientRect(); return [e.clientX - s.left, e.clientY - s.top]; };
  function pinch() { const [a, b] = [...fingers.values()], l = current(); if (!b || !l) return; drag = { kind: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]), m: onPlane((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, side()), was: copy(l) }; }
  function down(e) {
    if (document.body.dataset.order === 'open' || document.body.dataset.studio === 'pattern' || e.button || e.target.closest('button,a,input,select')) return; const knob = e.target.dataset?.knob, l = current();
    if (e.pointerType === 'touch' && drag && fingers.size === 1 && drag.kind !== 'pinch') { fingers.set(e.pointerId, [e.clientX, e.clientY]); hold(e); pinch(); return; }
    if (knob && l && !l.locked) { const c = centre(l), p = own(e); if (!c) return; begin(); drag = { kind: knob, c, d: Math.hypot(p[0] - c[0], p[1] - c[1]) || 1, a: Math.atan2(p[1] - c[1], p[0] - c[0]), was: copy(l) }; }
    else { const p = onCloth(e.clientX, e.clientY), hit = p && under(p, p.side); if (!hit) { if (selected && p) { tapEmpty = [e.clientX, e.clientY]; } return; } if (p.side !== side()) api.onSide(p.side, true); if (hit.id !== selected) select(hit.id); begin(); drag = { kind: 'move', p, x: e.clientX, y: e.clientY, was: copy(hit) }; }
    fingers.clear(); fingers.set(e.pointerId, [e.clientX, e.clientY]); api.viewer()?.setAuto?.(false); hold(e);
  }
  let tapEmpty = null; const hold = e => { e.preventDefault(); e.stopImmediatePropagation(); try { stageEl.setPointerCapture(e.pointerId); } catch {} stageEl.focus?.({ preventScroll: true }); };
  function moveTo(e) {
    if (!drag) { if (e.pointerType === 'mouse' && !e.buttons) hover(e); return; } if (!fingers.has(e.pointerId)) return; e.preventDefault(); e.stopImmediatePropagation(); fingers.set(e.pointerId, [e.clientX, e.clientY]); const l = current(); if (!l) return; const w = drag.was;
    if (drag.kind === 'move') { if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 3) return; drag.moved = true; const q = onPlane(e.clientX, e.clientY, side()); if (!q) return; l.x = round(clamp(w.x + q.u - drag.p.u, -.1, 1.1)); l.y = round(clamp(w.y + q.v - drag.p.v, -.1, 1.1)); guide = !e.altKey && Math.abs(l.x - .5) < .008; if (guide) l.x = .5; }
    else if (drag.kind === 'scale') { const p = own(e); l.scale = round(clamp(w.scale * Math.hypot(p[0] - drag.c[0], p[1] - drag.c[1]) / drag.d, .01, 4)); }
    else if (drag.kind === 'turn') { const p = own(e); turnTo(l, w.rotation + (Math.atan2(p[1] - drag.c[1], p[0] - drag.c[0]) - drag.a) * 180 / Math.PI, e); }
    else { const [a, b] = [...fingers.values()]; if (!b) return; l.scale = round(clamp(w.scale * Math.hypot(a[0] - b[0], a[1] - b[1]) / drag.d, .01, 4)); turnTo(l, w.rotation + (Math.atan2(b[1] - a[1], b[0] - a[0]) - drag.a) * 180 / Math.PI, e); const m = onPlane((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, side()); if (m && drag.m) { l.x = round(clamp(w.x + m.u - drag.m.u, -.1, 1.1)); l.y = round(clamp(w.y + m.v - drag.m.v, -.1, 1.1)); } }
    live(); syncControls();
  }
  function turnTo(l, a, e) { a = ((a + 180) % 360 + 360) % 360 - 180; if (e.shiftKey) a = Math.round(a / 15) * 15; else if (!e.altKey) { const n = Math.round(a / 90) * 90; if (Math.abs(a - n) < 3) a = n; } l.rotation = round(a, 10); }
  function up(e) {
    if (tapEmpty && !drag) { const still = Math.hypot(e.clientX - tapEmpty[0], e.clientY - tapEmpty[1]) < 4; tapEmpty = null; if (still) select(null); return; } tapEmpty = null;
    if (!drag || !fingers.has(e.pointerId)) return; e.preventDefault(); e.stopImmediatePropagation(); fingers.delete(e.pointerId); try { stageEl.releasePointerCapture(e.pointerId); } catch {}
    if (fingers.size) { const l = current(), [x, y] = [...fingers.values()][0]; drag = l && { kind: 'move', p: onPlane(x, y, side()) || { u: l.x, v: l.y }, x, y, was: copy(l), moved: true }; return; }
    drag = null; guide = false; end(); render(); outlineSoon();
  }
  let hoverFrame = 0; function hover(e) { if (hoverFrame) return; hoverFrame = requestAnimationFrame(() => { hoverFrame = 0; if (drag) return; if (e.target.dataset?.knob) { stageEl.style.cursor = ''; return; } const p = !api.viewer()?.isAuto?.() && onPlane(e.clientX, e.clientY, side()); stageEl.style.cursor = p && toScreen([[p.u, p.v]]) && under(p, side()) ? 'move' : ''; }); }
  function bind() {
    const v = api.viewer(), el = api.flat()?.parentElement || v?.graphicsCanvas?.parentElement; if (!el || el === stageEl) return; if (stageEl) for (const [n, f] of events) stageEl.removeEventListener(n, f, true); offFrame?.(); stageEl = el; el.append(svg); offFrame = v?.onGraphicsFrame?.(outline); for (const [n, f] of events) el.addEventListener(n, f, true);
  }
  const events = [['pointerdown', down], ['pointermove', moveTo], ['pointerup', up], ['pointercancel', up]];
  new ResizeObserver(outlineSoon).observe(stage);

  // ---------- keys, paste, drop ----------
  const mine = () => host.offsetParent && document.body.dataset.studio !== 'pattern' && !document.querySelector('dialog[open]');
  addEventListener('keydown', e => {
    if (!mine() || typing(e) || e.defaultPrevented) return; const k = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey;
    if (cmd && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; } if (cmd && k === 'y') { e.preventDefault(); redo(); return; } const l = current(); if (!l) return;
    if (cmd && k === 'd') { e.preventDefault(); duplicate(); return; } if (cmd || e.altKey) return;
    if (k === 'delete' || k === 'backspace') { e.preventDefault(); remove(); return; } if (k === 'escape') { select(null); return; } if (k === ']' || k === '[') { move(l.id, k === ']' ? 1 : -1); return; }
    const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (!d || l.locked || e.target.closest('[role=radiogroup],[role=tablist],input,.stage-model')) return; e.preventDefault(); e.stopImmediatePropagation(); begin(); const n = e.shiftKey ? .02 : .004; change(() => { l.x = round(clamp(l.x + d[0] * n, -.1, 1.1)); l.y = round(clamp(l.y + d[1] * n, -.1, 1.1)); }, { list: false }); clearTimeout(tidy); tidy = setTimeout(end, 500);
  }, true);
  addEventListener('paste', e => { if (!mine()) return; const files = [...(e.clipboardData?.files || [])].filter(f => /^image\//.test(f.type)); if (files.length) { e.preventDefault(); addFiles(files); } });
  let over = 0; const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragenter', e => { if (mine() && hasFiles(e)) { over++; stage.classList.add('is-drop'); } }); addEventListener('dragleave', e => { if (hasFiles(e) && --over <= 0) { over = 0; stage.classList.remove('is-drop'); } });
  addEventListener('dragover', e => { if (mine() && hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } }); addEventListener('drop', e => { if (!hasFiles(e)) return; over = 0; stage.classList.remove('is-drop'); if (mine()) { e.preventDefault(); addFiles(e.dataTransfer.files); } });
  setTab('layers'); render();
  return {
    render, refresh() { bind(); learn(); outlineSoon(); }, select, addFiles, addGraphic, addText, undo, redo, showPane, setTab, say, sideChanged() { selected = null; render(); outlineSoon(); }, outline: outlineSoon, selected: () => selected, settle: end,
    /** A whole other artwork (a link, a remix, a bag item): nothing to undo into. */
    replace(a, options) { api.setArt(cleanArt(a, options), false); past.length = next.length = 0; undoB.disabled = redoB.disabled = true; selected = null; render(); outlineSoon(); },
    get dragging() { return !!drag || !!before; }
  };
}
/** The flat front or back of something with no 3D body, or on a device with no 3D: the artwork over a plain outline. */
export async function drawFlat(canvas, layers, garment, side, cloth) {
  const x = canvas.getContext('2d'), W = canvas.width, H = canvas.height, draw = await readySide(layers), p = new Path2D(), pt = (a, b) => [a * W, b * H];
  const shape = garment === 'shorts' ? [[.14, .02], [.86, .02], [.99, .95], [.55, .97], [.5, .5], [.45, .97], [.01, .95]] : garment === 'sweatpants' ? [[.2, .01], [.8, .01], [.93, .97], [.6, .98], [.5, .36], [.4, .98], [.07, .97]] : /longsleeve|hoodie|crewneck/.test(garment) ? [[.38, .02], [.62, .02], [.76, .08], [.99, .88], [.88, .92], [.74, .4], [.73, .98], [.27, .98], [.26, .4], [.12, .92], [.01, .88], [.24, .08]] : [[.37, .02], [.63, .02], [.82, .08], [.99, .36], [.82, .44], [.77, .34], [.77, .98], [.23, .98], [.23, .34], [.18, .44], [.01, .36], [.18, .08]];
  shape.forEach((q, i) => i ? p.lineTo(...pt(...q)) : p.moveTo(...pt(...q))); p.closePath(); x.clearRect(0, 0, W, H); x.save(); x.fillStyle = cloth; x.fill(p); x.clip(p); draw(x, W, H); x.restore(); x.lineWidth = 3; x.strokeStyle = '#0006'; x.lineJoin = 'round'; x.stroke(p); if (/shorts|sweatpants/.test(garment)) { x.beginPath(); x.moveTo(...pt(.15, .1)); x.lineTo(...pt(.85, .1)); x.stroke(); }
  return draw;
}
