import { scanRecord } from './archive-reader.mjs';
import {pictureLink} from './archive-links.mjs';
// The Gallery tab of the reading room (archive.html): a wall of pictures from old books. The pictures and captions are in
// site/data/old-pictures.json and images/old-pictures/ (tools/site/build-old-pictures.py); the plates of our own shelf join them here.
// A picture opens large (#gallery/<book>-<leaf>), and from there the book opens inside the site at that very page.
// window.btrGallery: open(id), theme(id), shuffle(), state().
import { books, plates } from '/site/reading-data.mjs?v=rrab0d4e74d3';
import { h, button, icon, toast } from '/site/reading-ui.mjs?v=rrab0d4e74d3';
import { openBook } from '/site/book-view.mjs?v=rrab0d4e74d3';
import { openFromPage } from '/site/reader.mjs?v=rrab0d4e74d3';
import { wearPicture } from '/site/quote-card.mjs?v=rrab0d4e74d3';

const mount = document.getElementById('gallery');
const phone = matchMedia('(max-width:700px)');
let themes = [], all = [], order = [], ready = null, limit = 0;
const want = { theme: '', book: '', query: '' };
const fold = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// ---------- the pictures ----------
async function load() {
  const data = await (await fetch('/site/data/old-pictures.json' + new URL(import.meta.url).search)).json();
  const [shelf, ours] = await Promise.all([books(), plates()]).catch(() => [[], { plates: [] }]);
  themes = data.themes;
  all = Object.entries(data.books).flatMap(([key, book]) => book.items.map(([leaf, cap, w, height, theme]) => {
    const id = `${key}-${String(leaf).padStart(4, '0')}`;
    return { id, key, cap, w, h: height, theme: theme || book.theme, title: book.title, author: book.author, year: book.year, scan: book.scan, leaf, thumb: `/images/old-pictures/${id}-s.webp`, full: `/images/old-pictures/${id}.webp` };
  }));
  for (const plate of ours.plates || []) {
    const book = shelf.find(entry => entry.slug === plate.s);
    if (book) all.push({ id: plate.full.split('/').at(-1).replace('.webp', ''), key: plate.s, source: plate.src, cap: plate.cap, w: plate.w, h: plate.h, theme: data.plates[plate.s] || 'life', title: book.title, author: book.author, year: book.year, slug: plate.s, c: plate.c, b: plate.b, thumb: plate.thumb, full: plate.full });
  }
  for (const item of all) item.text = fold([item.cap, item.title, item.author, item.year, themes.find(([id]) => id === item.theme)?.[1]].join(' '));
  mix(Math.floor(Date.now() / 86400000));
}
// A new hanging every day, the same for everyone; Shuffle makes one of your own.
function mix(seed) {
  let n = seed >>> 0 || 1;
  const next = () => { n = (n + 0x6d2b79f5) >>> 0; let t = Math.imul(n ^ n >>> 15, n | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  order = [...all];
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
}
function shown() {
  const words = fold(want.query).split(/\s+/).filter(Boolean);
  // one book is shown in the order of its pages
  return (want.book ? all : order).filter(item => (!want.theme || item.theme === want.theme) && (!want.book || item.key === want.book) && words.every(word => item.text.includes(word)));
}

// ---------- the wall ----------
let ui = null;
function build() {
  const chip = (id, label, count) => h('button', { type: 'button', className: 'gal-chip', data: { theme: id }, onclick: () => setTheme(id) }, label, h('span', { textContent: count }));
  const find = h('input', { type: 'search', placeholder: 'A dragon, a flower, Blake…', maxLength: 60, ariaLabel: 'Find a picture', enterKeyHint: 'search' });
  find.oninput = () => { want.query = find.value; want.book = ''; fresh(); };
  ui = {
    find, status: h('p', { className: 'gal-status', role: 'status' }), only: h('div', { className: 'gal-only', hidden: true }),
    chips: h('div', { className: 'gal-chips', role: 'group', ariaLabel: 'Themes' }, chip('', 'Everything', all.length), ...themes.map(([id, label]) => [id, label, all.filter(item => item.theme === id).length]).filter(row => row[2]).map(row => chip(...row))),
    wall: h('div', { className: 'gal-wall' }), more: button('Show more pictures', { className: 'rr-btn gal-more', onclick: () => { const from = limit; limit += step(); draw(from); } })
  };
  mount.replaceChildren(
    h('header', { className: 'gal-head' },
      h('div', {}, h('h2', { textContent: 'Gallery' }), h('p', { textContent: `${all.length} pictures out of ${new Set(all.map(item => item.key)).size} old books. Press one to see it large, open its book, or wear it.` })),
      h('div', { className: 'gal-tools' }, find, h('a',{className:'rr-btn',href:'/archive-01/',ariaLabel:'Archive Collection 01',title:'Archive Collection 01'},icon('shirt',17)), button('Shuffle', { icon: 'dice', className: 'rr-btn', title: 'Hang the pictures in a new order', onclick: shuffle }))),
    ui.chips, ui.only, ui.status, ui.wall, ui.more);
  fresh();
}
const step = () => phone.matches ? 30 : 48;
function fresh() { limit = step(); draw(0); }
function draw(from) {
  const set = shown();
  for (const chip of ui.chips.children) chip.setAttribute('aria-pressed', String(chip.dataset.theme === want.theme));
  const book = want.book && all.find(item => item.key === want.book);
  ui.only.hidden = !book;
  ui.only.replaceChildren(...(book ? [h('p', {}, 'From ', h('strong', { textContent: book.title }), `, ${book.author}, ${book.year}`), button('Show every book', { icon: 'close', className: 'rr-btn', onclick: () => { want.book = ''; fresh(); ui.find.focus({ preventScroll: true }); } })] : []));
  ui.status.textContent = set.length ? want.theme || want.query || want.book ? `${set.length} ${set.length === 1 ? 'picture' : 'pictures'}` : '' : 'No picture matches that. Try another word or another theme.';
  const hung = set.slice(from, limit).map(item => {
    const picture = h('button', { type: 'button', className: 'gal-pic', style: `--a:${(item.w / item.h).toFixed(3)}`, ariaLabel: `${item.cap}. ${item.title}`, data: { id: item.id }, onclick: () => open(item, set) },
      h('img', { src: item.thumb, alt: '', loading: 'lazy', decoding: 'async', width: item.w, height: item.h }),
      h('span', { className: 'gal-cap', ariaHidden: 'true' }, h('strong', { textContent: item.cap }), h('em', { textContent: item.title })));
    return picture;
  });
  if (from) { ui.wall.append(...hung); hung[0]?.focus({ preventScroll: true }); } else ui.wall.replaceChildren(...hung);
  ui.more.hidden = set.length <= limit;
}
function address(id) { const hash = '#gallery' + (id ? '/' + id : ''); if (document.body.dataset.readingView === 'gallery' && location.hash !== hash) history.replaceState(null, '', hash); }
function setTheme(id) { want.theme = id; want.book = ''; want.query = ui.find.value = ''; fresh(); address(id); }
function shuffle() { want.book = ''; mix(Math.random() * 4294967295); fresh(); }

// ---------- one picture ----------
let view = null;
function open(first, set) {
  view?.close();
  let index = Math.max(0, set.indexOf(first)), start = null, stay = true;
  const back = document.activeElement;
  const image = h('img', { alt: '', draggable: false }), sourceLink = h('a', { style: 'display:contents' }, image), stage = h('div', { className: 'gal-stage' }, sourceLink);
  const count = h('span', { className: 'gal-count' }), name = h('div', { className: 'gal-name', ariaLive: 'polite' }), actions = h('div', { className: 'gal-actions' });
  const prev = button('Previous picture', { icon: 'back', className: 'gal-step', hideLabel: true, onclick: () => go(-1) }), next = button('Next picture', { icon: 'next', className: 'gal-step', hideLabel: true, onclick: () => go(1) });
  const shut = button('Close', { icon: 'close', className: 'gal-step gal-shut', hideLabel: true, onclick: () => box.close() });
  const box = h('dialog', { className: 'gal-view', ariaLabel: 'Picture' }, stage, count, prev, next, shut, h('div', { className: 'gal-foot' }, name, actions));
  const zoom = event => {
    const big = !stage.classList.contains('is-big'), at = image.getBoundingClientRect();
    const x = event?.clientX ? (event.clientX - at.left) / at.width : .5, y = event?.clientY ? (event.clientY - at.top) / at.height : .5;
    image.style.width = big ? Math.round(Math.max(at.width * 2, Math.min(image.naturalWidth, at.width * 3))) + 'px' : '';
    stage.classList.toggle('is-big', big);
    if (big) { stage.scrollLeft = image.offsetWidth * x - stage.clientWidth / 2; stage.scrollTop = image.offsetHeight * y - stage.clientHeight / 2; }
    look.setAttribute('aria-pressed', String(big));
  };
  const look = button('Closer', { icon: 'search', className: 'gal-btn', pressed: false, onclick: () => zoom() });
  const show = () => {
    const item = set[index];
    stage.classList.remove('is-big'); look.setAttribute('aria-pressed', 'false');
    document.title = item.cap + " (" + item.year + ") | Break Thy Rule";
    image.style.width = ''; image.src = item.full; image.alt = item.cap;
    count.textContent = `${index + 1} of ${set.length}`;
    name.replaceChildren(h('strong', { textContent: item.cap }), h('span', { textContent: `${item.title}, ${item.author}, ${item.year}` }));
    const readSource = () => { if (item.slug) { box.close(); openFromPage(item.slug, item.c ?? null, item.b || 0); } else openBook({ title: item.title, author: item.author, url: 'https://archive.org/details/' + item.scan, page: item.leaf + 1 }); };
    sourceLink.href = item.source || 'https://archive.org/details/' + item.scan + '/page/n' + item.leaf + '/mode/1up';
    sourceLink.title = 'Read ' + item.title;
    sourceLink.setAttribute('aria-label', 'Read ' + item.title + ' — ' + item.cap);
    sourceLink.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (stage.classList.contains('is-big')) zoom(event);
      else readSource();
    };
    actions.replaceChildren(look,
      button('Open the book', { icon: 'book', className: 'gal-btn gal-main', title: 'Open the book here, at this page', onclick: readSource }),
      ...(pictureLink(item.id) ? [h('a', {className:'gal-btn',href:pictureLink(item.id),title:'Shop the artwork',ariaLabel:'Shop the artwork'},icon('shirt',17))] : []),
      button('Wear it', { icon: 'shirt', className: 'gal-btn', title: 'Take this picture to the Garment Lab as a print', onclick: () => wearPicture(item.full, `${item.cap}, ${item.title}`) }),
      want.book !== item.key && button('More from this book', { icon: 'image', className: 'gal-btn', onclick: () => { stay = false; want.book = item.key; want.theme = ''; want.query = ui.find.value = ''; box.close(); fresh(); } }),
      h('a', { className: 'gal-btn', href: '/images/archive-posters/' + item.id + '.jpg?v=plate90', target: '_blank', rel: 'noopener', textContent: 'View poster' }),
      button('Copy link', { icon: 'copy', className: 'gal-btn', onclick: async () => { try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}#gallery/${item.id}`); toast('Link copied.'); } catch { toast('The link is in the address bar.'); } } }));
    prev.disabled = index === 0; next.disabled = index === set.length - 1;
    address(item.id);
    if (set[index + 1]) new Image().src = set[index + 1].full;
  };
  function go(by) { const to = index + by; if (to < 0 || to >= set.length) return; index = to; show(); if (document.activeElement === document.body || document.activeElement?.disabled) (by > 0 ? prev : next).focus(); }
  image.style.cursor = 'pointer';
  image.onerror = () => { if (image.src.endsWith(set[index].full)) image.src = set[index].thumb; };
  box.addEventListener('keydown', event => { if (stage.classList.contains('is-big') && event.target === stage) return; if (event.key === 'ArrowRight') go(1); else if (event.key === 'ArrowLeft') go(-1); else return; event.preventDefault(); });
  stage.addEventListener('click', event => { if (event.target === stage && !stage.classList.contains('is-big')) box.close(); });
  stage.addEventListener('touchstart', event => { start = event.touches.length === 1 && !stage.classList.contains('is-big') ? [event.touches[0].clientX, event.touches[0].clientY] : null; }, { passive: true });
  stage.addEventListener('touchend', event => { if (!start) return; const x = event.changedTouches[0].clientX - start[0], y = event.changedTouches[0].clientY - start[1]; start = null; if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.4) go(x < 0 ? 1 : -1); });
  box.addEventListener('close', () => {
    box.remove(); document.documentElement.classList.remove('bkv-open'); if (view === box) view = null;
    if(document.body.dataset.readingView==='gallery' && !view) document.title='Break Thy Rule — Gallery';
    address(want.theme);
    if (!stay) { ui.only.querySelector('button')?.focus({ preventScroll: true }); mount.scrollIntoView({ block: 'start' }); return; }
    const spot = ui.wall.querySelector(`[data-id="${set[index].id}"]`) || (back?.isConnected ? back : null);
    spot?.focus({ preventScroll: true }); spot?.scrollIntoView?.({ block: 'nearest' });
  });
  document.body.append(box);
  view = box; document.documentElement.classList.add('bkv-open');
  show(); box.showModal(); next.disabled ? shut.focus() : next.focus();
}

// ---------- arriving ----------
async function arrive() {
  if (document.body.dataset.readingView !== 'gallery' || !mount) return;
  try { await (ready ||= load().then(build)); }
  catch { ready = null; mount.replaceChildren(h('div', { className: 'gal-fail' }, h('p', { textContent: 'The pictures could not be fetched.' }), button('Try again', { className: 'rr-btn', onclick: arrive }))); return; }
  const id = decodeURIComponent(location.hash.split('/')[1] || '');
  if (!location.hash.startsWith('#gallery')) return;
  if (themes.some(([theme]) => theme === id)) { if (want.theme !== id) setTheme(id); return; }
  const item = id && all.find(picture => picture.id === id);
  if (item && !view) {
    const url = new URL(location.href);
    const scan = url.searchParams.get('reader') === '1' && scanRecord(item);
    if (scan) {
      url.searchParams.delete('reader');
      history.replaceState(history.state, '', url);
    }
    const set = shown();
    open(item, set.includes(item) ? set : order);
    if (scan) openBook(scan);
  }
}
document.addEventListener('btr:reading-view', arrive);
arrive();
window.btrGallery = { open: id => { const item = all.find(picture => picture.id === id); if (item) open(item, shown().includes(item) ? shown() : order); }, theme: setTheme, shuffle, state: () => ({ pictures: all.length, shown: ui ? shown().length : 0, hung: ui?.wall.children.length || 0, open: Boolean(view), ...want }) };
