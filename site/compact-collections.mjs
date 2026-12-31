import { finishOf, paint, paintBelt, paintCard } from './metal-color.mjs?v=colors-2';
import { preserveCollectionReturn } from './collection-return.mjs?v=1';

const home = document.body.dataset.page === 'home';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sections = new Map();
const definitions = [
  {id: 'products', title: 'Garments', grid: '#product-grid', more: '#collection-more'},
  {id: 'necklaces', title: 'Chains', grid: '#pendant-grid', more: '.pendant-more'},
  {id: 'belts', title: 'Belts', grid: '.belt-grid'}
];
const element = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  for (const child of children.flat()) if (child != null) node.append(child);
  return node;
};
const activePage = () => window.showroomPageActive?.() ?? !document.hidden;

function completeBeltGrid(section, grid) {
  const existing = new Set([...grid.querySelectorAll('.belt-card-image')].map(link => new URL(link.href).searchParams.get('item')));
  for (const item of window.BTR_BELTS || []) {
    if (existing.has(item.id)) continue;
    const href = '/product?item=' + encodeURIComponent(item.id);
    const image = element('img', {src: '/btr-belts/' + item.poster, alt: item.name + ', buckle and black strap', width: 800, height: 500, loading: 'lazy', decoding: 'async'});
    const price = new Intl.NumberFormat('en-US', {style: 'currency', currency: item.currency, maximumFractionDigits: 0}).format(item.price);
    grid.append(element('article', {className: 'belt-card'},
      element('a', {href, className: 'belt-card-image'}, image),
      element('div', {className: 'belt-card-copy'},
        element('h3', {}, element('a', {href, textContent: item.name})),
        element('p', {className: 'accessory-price', textContent: price + ' ' + item.currency + ' · complete belt'}),
        element('div', {className: 'belt-card-actions'}, element('a', {href, className: 'ghost', textContent: 'Explore ↗'})))));
  }
  const status = section.querySelector('.collection-browse-row > .fine');
  if (status) status.textContent = grid.children.length + ' belt designs';
}

function overviewItems(definition, grid) {
  if (definition.id === 'belts') return (window.BTR_BELTS || []).map(item => ({id:item.id,name:item.name,src:'/btr-belts/'+item.poster}));
  return [...grid.children].map(card => {
    const link = card.matches('a') ? card : card.querySelector('h3 a');
    const id = link && new URL(link.href).searchParams.get('item');
    const player = card.querySelector('transparent-spin');
    const src = player ? player.getAttribute('poster')?.replace('-close-poster.webp','-hung-poster.webp') : card.querySelector('img')?.getAttribute('src');
    return {id,name:card.querySelector('h3')?.textContent || definition.title,src};
  }).filter(item => item.id && item.src);
}

function mountOverview(slot, definition, grid) {
  const items = overviewItems(definition, grid);
  const columns = definition.id === 'products' ? 6 : 5;
  const mosaic = element('span', {className:'collection-compact-overview-grid'});
  mosaic.setAttribute('aria-hidden','true');
  mosaic.style.setProperty('--overview-columns',String(columns));
  mosaic.style.setProperty('--overview-rows',String(Math.max(1,Math.ceil(items.length/columns))));
  for (const item of items) {
    const image = element('img', {alt:'',width:128,height:128,loading:'lazy',decoding:'async'});
    image.dataset.overviewSrc = '/site/collection-overviews/'+(definition.id==='necklaces'?'chains':definition.id)+'/'+encodeURIComponent(item.id)+'.webp';
    image.addEventListener('error', () => { if (!image.dataset.overviewFallback) { image.dataset.overviewFallback='true'; image.src=item.src; } });
    const cell = element('span', {className:'collection-compact-overview-item',title:item.name}, image);
    cell.dataset.product = item.id; mosaic.append(cell);
  }
  slot.classList.add('collection-compact-overview');
  slot.dataset.overviewCount = String(items.length);
  slot.setAttribute('aria-label','Show all '+items.length+' '+(definition.id==='products'?'pieces':definition.title.toLowerCase()));
  slot.querySelector('[data-compact-name]').textContent='All '+items.length+' '+(definition.id==='products'?'pieces':definition.title.toLowerCase());
  slot.prepend(mosaic);
  // The contact sheet has no model loads and fetches its tiny posters only when visible.
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    for (const image of mosaic.querySelectorAll('img')) {
      const id = image.parentElement.dataset.product;
      if (definition.id === 'belts') paintBelt(image, id, finishOf(id));
      else {
        image.src=image.dataset.overviewSrc;
        if (definition.id === 'necklaces') paint(image, finishOf(id).metal);
      }
    }
    slot.dataset.overviewLoaded='true'; observer.disconnect();
  }, {threshold:.01});
  observer.observe(slot);
}

// Garments: a moving strip of every garment picture, each linked to its piece, like the witness photos below it
// (site/bitmap-witnesses.js drives both: same speed, pause on hover, drag, the same pause button).
function garmentStrip(definition, grid) {
  const strip = element('div', {className: 'witness-strip garment-strip', id: 'garment-strip'});
  strip.setAttribute('role', 'region'); strip.setAttribute('aria-label', 'Garments from the collection');
  for (const item of overviewItems(definition, grid)) {
    // Product photographs have 480 px copies in /products/thumb/ (the polaroids are about 200 px wide).
    const image = element('img', {src: item.src.replace(/^\/products\/web\//, '/products/thumb/'), alt: item.name, width: 420, height: 420, loading: 'lazy', decoding: 'async'});
    strip.append(element('a', {className: 'polaroid', href: '/product?item=' + encodeURIComponent(item.id), title: item.name}, image));
  }
  const button = element('button', {className: 'witness-motion garment-motion', id: 'garment-motion', type: 'button', hidden: true, textContent: 'Ⅱ'});
  button.setAttribute('aria-label', 'Pause garment movement'); button.setAttribute('aria-controls', strip.id);
  return {strip, button};
}

// Chains and belts share one row: their two sections side by side (on a phone, a row that scrolls sideways).
function pairMetal() {
  const chains = sections.get('necklaces')?.section, belts = sections.get('belts')?.section;
  if (!chains || !belts || chains.parentElement.classList.contains('metal-pair')) return;
  const pair = element('div', {className: 'metal-pair wrap'});
  pair.setAttribute('role', 'group'); pair.setAttribute('aria-label', 'Chains and belts');
  chains.before(pair); pair.append(chains, belts);
}

function mount(definition) {
  const section = document.getElementById(definition.id);
  const grid = section?.querySelector(definition.grid);
  const heading = section?.querySelector(':scope > .section-head');
  if (!section || !grid || !heading || sections.has(definition.id) || !grid.children.length) return;
  const title = heading.querySelector('h2');
  if (title) title.textContent = definition.title;
  const panel = element('div', {className: 'collection-compact-panel', id: definition.id + '-expanded', hidden: true});
  const garments = definition.id === 'products' ? garmentStrip(definition, grid) : null;
  const preview = garments ? element('div', {className: 'collection-compact-preview garment-slideshow'}, garments.strip) : element('div', {className: 'collection-compact-preview'});
  const slots = garments ? [] : Array.from({length: 2}, (_, index) => {
    const source = [...grid.querySelectorAll('img')][index];
    const player = [...grid.querySelectorAll('transparent-spin')][index];
    const slot = element('button', {className: 'collection-compact-slot', type: 'button', ariaLabel: 'Expand ' + definition.title.toLowerCase()});
    slot.dataset.compactSlot = String(index);
    slot.dataset.compactRole = index === 0 ? 'featured' : 'overview';
    slot.setAttribute('aria-controls', panel.id); slot.setAttribute('aria-expanded', 'false');
    const fallback = element('img', {src: source?.getAttribute('src') || player?.getAttribute('poster') || '', alt: '', loading: 'lazy', decoding: 'async', width: 480, height: 480}); // the slot's label and the name beside it say what it is
    fallback.dataset.compactFallback = '';
    const name = element('span', {className: 'collection-compact-name', textContent: [...grid.querySelectorAll('h3')][index]?.textContent || definition.title}); name.dataset.compactName = '';
    if (index === 0) slot.append(fallback);
    if (index === 0 && definition.id !== 'products') {
      const canvas = element('canvas', {width: 480, height: 480});
      canvas.dataset.compactMetal = definition.id; canvas.dataset.compactSlot = String(index); canvas.setAttribute('aria-hidden', 'true');
      slot.append(canvas);
    }
    slot.append(name); preview.append(slot); return slot;
  });
  const toggle = element('button', {className: 'collection-compact-toggle', type: 'button', textContent: '+'});
  toggle.setAttribute('aria-controls', panel.id);
  const row = garments ? element('div', {className: 'collection-compact-row'}, heading, garments.button, toggle, preview) : element('div', {className: 'collection-compact-row'}, heading, preview, toggle);
  for (const child of [...section.children]) if (child !== heading) panel.append(child);
  section.append(row, panel);
  section.dataset.compactCollection = definition.id;
  const state = {section, grid, preview, slots, toggle, panel, expanded: false, definition};
  sections.set(definition.id, state);
  const collapse = element('button', {className: 'collection-compact-close', type: 'button', textContent: 'Collapse ' + definition.title.toLowerCase() + ' ↑'});
  panel.append(collapse);
  const setExpanded = (expanded, save = true, focus = false) => {
    if (!expanded && panel.contains(document.activeElement)) toggle.focus({preventScroll: true});
    if (expanded && preview.contains(document.activeElement)) toggle.focus({preventScroll: true});
    state.expanded = expanded;
    if (expanded) {
      if (definition.id === 'belts') completeBeltGrid(section, grid);
      const more = definition.more && panel.querySelector(definition.more);
      if (more?.getAttribute('aria-expanded') === 'false') more.click();
      for (const card of grid.children) {
        card.hidden = false;
        if (!garments) {
          const link = card.querySelector('a[href*="item="]');
          const id = link && new URL(link.href).searchParams.get('item');
          if (id) paintCard(card, id, finishOf(id));
        }
      }
    }
    panel.hidden = !expanded; preview.hidden = expanded;
    // Stop video decoders and WebGL contexts as soon as a collection closes,
    // without waiting for the browser's next intersection-observer delivery.
    for (const player of grid.querySelectorAll('transparent-spin')) {
      if (expanded) player.resume?.(); else player.suspend?.();
    }
    section.dataset.collectionExpanded = String(expanded);
    toggle.textContent = expanded ? '−' : '+';
    toggle.setAttribute('aria-label', (expanded ? 'Collapse ' : 'Expand ') + definition.title.toLowerCase());
    toggle.setAttribute('aria-expanded', String(expanded));
    slots.forEach(slot => slot.setAttribute('aria-expanded', String(expanded)));
    if (save) history.replaceState({...history.state, btrCompactCollections: {...history.state?.btrCompactCollections, [definition.id]: expanded}}, '');
    state.photoMotion?.();
    document.dispatchEvent(new CustomEvent('btr:collection-toggle', {detail: {section: definition.id, element: section, expanded}}));
    if (focus && !expanded) section.scrollIntoView({block: 'start', behavior: reduced.matches ? 'instant' : 'smooth'});
  };
  state.setExpanded = setExpanded;
  toggle.addEventListener('click', () => setExpanded(!state.expanded));
  slots.forEach(slot => slot.addEventListener('click', () => setExpanded(true)));
  heading.addEventListener('click', event => { if (!event.target.closest('a,button')) setExpanded(!state.expanded); });
  collapse.addEventListener('click', () => setExpanded(false, true, true));
  setExpanded(history.state?.btrCompactCollections?.[definition.id] === true, false);
  if (slots[1]) mountOverview(slots[1], definition, grid);
  if (garments) { window.btrStrips = [...(window.btrStrips || []), {strip: garments.strip, button: garments.button, label: 'Garments from the collection', noun: 'garment'}]; document.dispatchEvent(new CustomEvent('btr:strip-ready')); }
  pairMetal();
  document.dispatchEvent(new CustomEvent('btr:collection-ready', {detail: {section: definition.id, element: section, slots}}));
}

if (home) {
  preserveCollectionReturn(sections, () => definitions.every(definition => sections.has(definition.id)));
  const scan = () => definitions.forEach(mount);
  const start = () => {
    scan();
    // Necklaces arrive asynchronously; mount before their intersection observers paint the full shelf.
    if (sections.size < definitions.length) {
      const observer = new MutationObserver(() => { scan(); if (sections.size === definitions.length) observer.disconnect(); });
      observer.observe(document.querySelector('main') || document.body, {subtree: true, childList: true});
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true}); else start();
  addEventListener('popstate', () => sections.forEach((state, id) => state.setExpanded(history.state?.btrCompactCollections?.[id] === true, false)));
}
