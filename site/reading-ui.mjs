// Small pieces the reading room shares: elements, icons, book covers, a toast, dialogs.
export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'data') Object.assign(element.dataset, value);
    else if (key === 'style') element.style.cssText = value;
    else if (key.startsWith('aria') || key === 'role' || key === 'for' || key === 'inert') element.setAttribute(key === 'for' ? 'for' : key.replace(/^aria([A-Z])/, (m, c) => 'aria-' + c.toLowerCase()), value === true ? '' : value);
    else element[key] = value;
  }
  element.append(...children.flat(3).filter(child => child != null && child !== false));
  return element;
}
const PATHS = {
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  search: 'M11 4a7 7 0 105 12l4 4M11 4a7 7 0 015 12', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', stop: 'M7 7h10v10H7z',
  mark: 'M7 4h10v16l-5-4-5 4z', type: 'M4 19l5-14 5 14M6 14h6M15 19l3-8 3 8M16 16.5h4', note: 'M5 5h14v10H10l-5 4z',
  quote: 'M5 17c3 0 4-2 4-5H6V7h5v5M13 17c3 0 4-2 4-5h-3V7h5v5', pen: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', copy: 'M9 9h10v11H9zM5 15V4h10',
  shirt: 'M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3c-1 2-7 2-8 0z', share: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6', dice: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01',
  star: 'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z',
  card: 'M3 6h18v12H3zM7 10h5M7 14h8M16 10h1', check: 'M5 12l5 5 9-10', down: 'M6 9l6 6 6-6', spark: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z',
  voice: 'M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3',
  sun: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M6 6L4.5 4.5M19.5 19.5L18 18M18 6l1.5-1.5M4.5 19.5L6 18M12 7a5 5 0 100 10 5 5 0 000-10z',
  book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13', people: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 19c0-3 3-5 6-5s6 2 6 5M17 11a2.5 2.5 0 100-5M17 14c2 0 4 2 4 5',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', out: 'M14 5h5v5M19 5l-8 8M11 6H5v13h13v-6'
};
export function icon(name, size = 18) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'rr-icon' })) svg.setAttribute(key, value);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', PATHS[name] || '');
  if (name === 'play' || name === 'stop') path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}
export function button(label, { icon: glyph, className = 'rr-btn', title, onclick, pressed, hideLabel } = {}) {
  const element = h('button', { type: 'button', className, title: title || (hideLabel ? label : undefined), onclick }, glyph && icon(glyph), h('span', { className: hideLabel ? 'rr-sr' : 'rr-btn-label', textContent: label }));
  if (pressed !== undefined) element.setAttribute('aria-pressed', String(pressed));
  return element;
}
// The book's real cover where there is one (entry.cover), else a cloth cover drawn from its own colour.
export function cover(entry, className = '') {
  const drawn = drawnCover(entry, className); if (!entry.cover) return drawn;
  const image = h('img', { className: 'rr-cover-real', alt: '', loading: 'lazy', decoding: 'async', src: entry.cover }); image.onerror = () => { image.remove(); drawn.classList.remove('is-real'); };
  drawn.classList.add('is-real'); drawn.append(image); return drawn;
}
function drawnCover(entry, className) {
  return h('span', { className: 'rr-cover ' + className, style: `--h:${entry.hue}`, ariaHidden: 'true' },
    h('span', { className: 'rr-cover-title', textContent: entry.title.split(/[:,;(]| or, | or the /)[0].trim() }),
    h('span', { className: 'rr-cover-rule' }),
    h('span', { className: 'rr-cover-author', textContent: entry.author }));
}
let toastTimer = 0;
export function toast(message, { action, onAction, ms = 3800 } = {}) {
  let box = document.getElementById('rr-toast');
  if (!box) { box = h('div', { id: 'rr-toast', className: 'rr-toast', role: 'status', ariaLive: 'polite' }); document.body.append(box); }
  box.replaceChildren(h('span', { textContent: message }));
  if (action) box.append(h('button', { type: 'button', textContent: action, onclick: () => { box.classList.remove('is-on'); onAction?.(); } }));
  // Inside an open dialog the toast must sit in the top layer with it.
  const top = [...document.querySelectorAll('dialog[open]')].at(-1);
  (top || document.body).append(box);
  requestAnimationFrame(() => box.classList.add('is-on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('is-on'), ms);
}
// A modal dialog with a title bar; closes on Esc, the X and a click on the backdrop. Returns the dialog and its body.
export function dialog(title, className = '') {
  const body = h('div', { className: 'rr-dialog-body' });
  const close = button('Close', { icon: 'close', className: 'rr-icon-btn', hideLabel: true });
  const box = h('dialog', { className: 'rr-dialog ' + className, ariaLabel: title }, h('header', { className: 'rr-dialog-head' }, h('h2', { textContent: title }), close), body);
  close.onclick = () => box.close();
  box.addEventListener('click', event => { if (event.target === box) box.close(); });
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  return { box, body, open() { box.showModal(); return box; } };
}
export const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const plural = (n, one, many = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : many}`;
export function ago(ms) {
  const days = Math.floor((Date.now() - ms) / 86400000);
  if (days < 1) return 'today';
  if (days < 2) return 'yesterday';
  if (days < 30) return days + ' days ago';
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
