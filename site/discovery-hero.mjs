import { FW27_GRAPHICS } from '/labkit/fw27.mjs';
import { createSmoke } from './discovery-smoke.mjs?v=tab-loop-5';
import { buildDiscoveryCatalog, createDiscoveryScheduler, curatedDiscoveryPicks } from './discovery-catalog.mjs?v=names-3';
import { createDiscoveryStage } from './discovery-stage.mjs?v=change-1';
import { OFFERINGS, MYSTERY_PACKAGES } from '/labkit/catalog.mjs';
import { METAL_COLORS } from '/labkit/product-options.mjs';
import { secondPrintCents } from '/labkit/product-options.mjs';
import { nextFinish, finishLink, tintPreview, METAL_COLOR_ADD_CENTS } from './metal-color.mjs?v=colors-2';
import { normalizeItem, priceItem, sidesFor } from '/labkit/pricing.mjs';
import { newSeed, isSeed } from '/labkit/random.mjs';
import { ARTWORK_POOL } from '/labkit/artwork-pool.mjs';
import { createPrinter, BLANKS, preloadArt } from './discovery-print.mjs?v=1';

const $ = id => document.getElementById(id), say = (id, text) => { const e = $(id); if (e) e.textContent = text; }, section = $('photo-story'), mount = $('discovery-stage');
// On the home page the mystery box has its own section under the wardrobe, always open (owner's request).
const mysteryApart = !!(section && $('mystery') && !section.contains($('mystery')));
let boxSeen = !mysteryApart;
const standalone = document.body.dataset.discoveryProduct === 'true';
const mysteryPage = standalone && /^\/mystery-box(?:\.html)?\/?$/.test(location.pathname);
const pageParams = new URLSearchParams(location.search);
const pageGarment = ['tee', 'hoodie', 'crewneck'].includes(pageParams.get('g')) ? pageParams.get('g') : 'tee';
const pageActive = () => window.showroomPageActive?.() ?? !document.hidden;
let nearby = false, heroNear = false, looked = null; // looked: the piece further down the page the pointer rests on
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const artPool = ARTWORK_POOL.map(a => a.id);
const explicitArt = new Set(ARTWORK_POOL.filter(a => a.explicit).map(a => a.id));
const money = cents => '$' + (cents / 100).toFixed(cents % 100 ? 2 : 0);
const encode = value => btoa(unescape(encodeURIComponent(JSON.stringify(value)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function draw(garment, seed, legacy = false) {
  if (!legacy) {
    const chosenSeed = isSeed(seed) ? seed : newSeed();
    const raw = { product: 'garment', construction: 'canvas', garment, size: 'M', fit: 'blank', color: 'random', artwork: 'pick', picks: curatedDiscoveryPicks(chosenSeed, artPool), seed: chosenSeed, quantity: 1 };
    const normalized = normalizeItem(raw, { artworkPool: artPool });
    if (!normalized.ok) throw new Error('Could not prepare a featured Lab design.');
    return { raw, item: normalized.item, sides: sidesFor(normalized.item) };
  }
  // Previously shared seeded URLs keep their exact original designs.
  let result;
  for (let i = 0; i < 36; i++) {
    const raw = { product: 'garment', construction: 'canvas', garment, size: 'M', fit: 'blank', color: 'random', artwork: 'random-experimental', seed: i === 0 && isSeed(seed) ? seed : newSeed(), quantity: 1 };
    const normalized = normalizeItem(raw, { artworkPool: artPool });
    if (!normalized.ok) continue;
    const sides = sidesFor(normalized.item);
    if ([...sides.front, ...sides.back].some(id => explicitArt.has(id))) continue;
    result = { raw, item: normalized.item, sides };
    if (isSeed(seed) || result.sides.front.length && result.sides.back.length) break;
  }
  if (!result) throw new Error('Could not prepare a Lab design.');
  return result;
}
function labLink(piece) { const { size, ...design } = piece.raw; return '/lab?design=' + encode(design) + '#build'; }
function randomProductLink(piece) { return '/random-shirt?g=' + piece.raw.garment + '&seed=' + piece.raw.seed + (piece.raw.artwork === 'pick' ? '&art=curated-1' : ''); }
function generated({ sequence = 1, random = Math.random, garment = ['tee', 'tee', 'hoodie', 'crewneck'][Math.floor(random() * 4)], seed, legacy = false } = {}) {
  const piece = draw(garment, seed, legacy), priceCents = priceItem(piece.item).totalCents;
  return {
    id: 'lab-random-' + sequence + '-' + piece.raw.seed, origin: 'generated', category: 'generated', renderKind: 'generated',
    name: 'Random ' + OFFERINGS.canvas[garment].name, description: 'Random artwork and color.',
    priceCents, priceText: money(priceCents), currency: 'USD', href: standalone ? labLink(piece) : randomProductLink(piece), ctaText: standalone ? 'Choose size + customize' : 'View random piece',
    model: BLANKS[garment], rainbow: true, garment, piece,
    colorway: { kind: 'random', name: 'Rainbow / constantly changing' },
    mystery: { questionMarks: true, offerOnly: false }
  };
}
// The header says the piece's own name (owner's choice, 26 December 2026: the names are back).
const headline = name => name;
const lastFinish = new Map();
function prepareDescriptor(descriptor) {
  if (descriptor.origin === 'generated') return descriptor;
  if (descriptor.category === 'belt' || descriptor.category === 'necklace') {
    if (descriptor.metal) return descriptor;
    const finish = nextFinish(descriptor.category === 'belt', lastFinish.get(descriptor.category), lastFinish.get(descriptor.id));
    lastFinish.set(descriptor.category, finish);
    lastFinish.set(descriptor.id, finish);
    const {metal, strapColor} = finish, color = METAL_COLORS[metal].name;
    const priceCents = descriptor.priceCents + METAL_COLOR_ADD_CENTS;
    return { ...descriptor, id: descriptor.id + ':' + metal, ...finish,
      colorway: { ...descriptor.colorway, name: strapColor ? 'Strap ' + strapColor : color, value: strapColor || METAL_COLORS[metal].hex },
      name: headline(descriptor.name) + ' in ' + color, priceCents, priceText: money(priceCents), href: finishLink(descriptor.href, finish) };
  }
  if (descriptor.renderKind === 'core') {
    const graphic = FW27_GRAPHICS[Math.floor(Math.random() * FW27_GRAPHICS.length)];
    return { ...descriptor, model: `fw27:${descriptor.garment}:${graphic}`, href: '/product?item=' + descriptor.sourceId + '&art=' + graphic };
  }
  // A design remade in 3D also comes as a tee, a hoodie and a crewneck (the boxes on its product page): half the time one of those is shown.
  if (descriptor.remade && Math.random() < .5) {
    const kind = ['tee', 'hoodie', 'crewneck'][Math.floor(Math.random() * 3)], own = /hoodie/i.test(descriptor.name) ? 'hoodie' : /crewneck/i.test(descriptor.name) ? 'crewneck' : / tee$/i.test(descriptor.name) ? 'tee' : null;
    if (kind !== own) {
      const priceCents = OFFERINGS.canvas[kind].priceCents + secondPrintCents(new URLSearchParams(descriptor.href.split('?')[1]).get('item'), kind, 'blank');
      return { ...descriptor, id: descriptor.id + ':' + kind, model: 'remade:' + descriptor.remade + ':' + kind, priceCents, priceText: money(priceCents), href: descriptor.href + '&g=' + kind,
        name: descriptor.name.replace(/\s+(Maxi Tank|Tank|Tee|Crewneck|Hoodie|Longsleeve|Thermal|Crop|3\/4 Sleeve)$/i, ' ' + OFFERINGS.canvas[kind].name.replace('T-shirt', 'Tee')) };
    }
  }
  if (descriptor.mystery?.visualization === 'garment') {
    const garment = descriptor.mystery.garmentType;
    return { ...descriptor, renderKind: 'generated', rainbow: true, garment, piece: draw(garment), model: BLANKS[garment] };
  }
  return descriptor;
}
function printPlan(piece) { return { front: piece.sides.front.length ? { kind: 'refs', ids: piece.sides.front } : null, back: piece.sides.back.length ? { kind: 'big', ids: piece.sides.back } : null }; }
const categoryNames = { garment: 'Original / Garments', core: 'FW27 / Original artwork', accessory: 'Accessories / In rotation', belt: 'Metal / Belts', necklace: 'Metal / Necklaces', mystery: 'Mystery / House-picked', generated: 'Garment Lab / Random design' };
let stage, printer, scheduler, catalog, current, next, started = false, busy = false, artBusy = false;
let paused = reduced.matches, elapsed = 0, lastArt = 0, sequence = 0, revision = 0, keyboardFocus = false, disposed = false;
const history = []; let historyIndex = -1;
let firstLoadRetries = 0, retryTimer = 0, retryPending = false;
function retryFirstPiece() {
  if (disposed || current) return;
  if (firstLoadRetries >= 2) {
    retryPending = false;
    $('discovery-loading').textContent = '3D preview unavailable. Explore the collection below.';
    return;
  }
  retryPending = true;
  if (retryTimer || !nearby || !pageActive()) return;
  retryTimer = setTimeout(() => {
    retryTimer = 0;
    if (disposed || current || !retryPending || !nearby || !pageActive()) return;
    retryPending = false; firstLoadRetries++;
    void advance();
  }, 1500);
}
let mysteryOpen = false, selectedPackage = Object.hasOwn(MYSTERY_PACKAGES, pageParams.get('package')) ? pageParams.get('package') : 'one-tee', detailsHovered = false, boxPaused = reduced.matches;
let smoke = null, turnPending = false, switchTimer = 0;
function controls() {
  stage?.setAuto(!paused && !mysteryOpen && !detailsHovered && !keyboardFocus && !(standalone && busy) && !artBusy);
  if ($('discovery-random-shirt')?.tagName === 'BUTTON') $('discovery-random-shirt').disabled = !stage || busy || artBusy || disposed;
}

function labels(item, manual) {
  section.dataset.discoveryId = item.id;
  section.dataset.discoveryKind = item.renderKind;
  section.dataset.discoveryOrigin = item.origin;
  section.dataset.discoveryRainbow = String(!!item.rainbow);
  say('discovery-category', categoryNames[item.category] || 'The collection');
  say('discovery-number', String(++sequence).padStart(2, '0'));
  say('discovery-name', headline(item.name));
  say('discovery-description', item.description);
  say('discovery-price', item.priceText);
  say('discovery-price-note', item.priceRangeCents ? 'USD · Random to Cut & Sew' : Number.isFinite(item.priceCents) ? 'USD' : 'Explore available options');
  say('discovery-variation', item.rainbow ? '' : item.mystery ? item.mystery.countLabel : item.colorway?.name || '');
  const link = $('discovery-link'); link.href = item.href;
  if (!standalone) link.setAttribute('aria-label', 'View ' + item.name + ', ' + item.priceText); // the products page: the whole preview is the link
  else link.replaceChildren(document.createTextNode(item.ctaText || 'View piece'), Object.assign(document.createElement('span'), { textContent: '↗' }));
  if (standalone) link.lastElementChild.setAttribute('aria-hidden', 'true');
  say('discovery-footnote', item.mystery?.offerOnly ? 'Preview image. Contents and colors are chosen by us.' : item.origin === 'generated' ? 'Preview only. Your piece comes in one color, chosen by us.' : item.priceRangeCents ? 'Choose your base, size and artwork on the product page.' : item.priceCents == null ? 'Design preview. Visit the piece for customization and availability.' : 'Original design. Open the piece for details and available sizes.');
  if (standalone) mount.setAttribute('aria-label', item.name + ', ' + item.priceText + '. Rotating 3D preview. Drag or use the arrow keys to turn.');
  $('discovery-fallback').hidden = true;
  if (manual) $('discovery-status').textContent = item.name + ', ' + item.priceText;
  if (standalone) {
    document.title = 'BREAKTHYRULE — ' + item.name;
    // Keep a reload/share URL for this draw without adding an entry every animation frame.
    const url = new URL(randomProductLink(item.piece), location.origin);
    window.history.replaceState(window.history.state, '', url);
  }
}
async function print(piece) {
  return printer.apply({ kind: piece.raw.garment, plan: printPlan(piece), color: new window.THREE.Color('#b9d974'), backSize: 'full', print: piece.item.print });
}
function prepareNext() {
  if (standalone || disposed || !nearby || !pageActive() || next) return;
  next = prepareDescriptor(scheduler.next());
  void stage.preload(next);
  if (next.piece) void preloadArt([...next.piece.sides.front, ...next.piece.sides.back]);
}
async function show(item, { manual = false, append = true, historyTarget = null } = {}) {
  if (busy || artBusy || disposed) return false;
  busy = true; controls(); const my = ++revision;
  if (standalone || !current) { $('discovery-loading').hidden = false; $('discovery-loading').textContent = 'Loading…'; window.btrApple?.($('discovery-loading')); }
  section.querySelector('.discovery-details')?.setAttribute('aria-busy', 'true');
  try {
    const ready = await stage.show(item, { prepare: item.piece ? () => print(item.piece) : item.metal ? root => tintPreview(root, item) : undefined });
    if (!ready || my !== revision || disposed) return false;
    current = item; elapsed = lastArt = 0;
    clearTimeout(retryTimer); retryTimer = 0; retryPending = false; firstLoadRetries = 0;
    if (append) { history.splice(historyIndex + 1); history.push(item); if (history.length > 20) history.shift(); historyIndex = history.length - 1; }
    else if (historyTarget !== null) historyIndex = historyTarget;
    labels(item, manual);
    $('discovery-loading').hidden = true;
    return true;
  } catch (error) {
    console.warn('Discovery could not show this piece:', item.id, error);
    $('discovery-loading').textContent = 'This preview is unavailable. Another piece will appear shortly.';
    return false;
  } finally { busy = false; controls(); section.querySelector('.discovery-details')?.setAttribute('aria-busy', 'false'); }
}
async function advance(manual = false) {
  if (standalone) {
    if (stage && !busy && !artBusy && !disposed && !mysteryPage) {
      const seed = Number(pageParams.get('seed'));
      const ok = await show(generated({ garment: pageGarment, seed, legacy: isSeed(seed) && pageParams.get('art') !== 'curated-1' }), { manual });
      if (!ok && !current) retryFirstPiece();
    }
    return;
  }
  if (!scheduler || !stage || busy || artBusy || disposed) return;
  if (historyIndex < history.length - 1) { await show(history[historyIndex + 1], { manual, append: false, historyTarget: historyIndex + 1 }); return; }
  const item = next || prepareDescriptor(scheduler.next()); next = null;
  const ok = await show(item, { manual });
  if (!ok) elapsed = lastArt = 0;
  prepareNext();
  if (!ok && !current) { if (standalone) $('discovery-link').textContent = 'Explore the collection ↗'; retryFirstPiece(); }
}
async function randomShirt() {
  if (!stage || busy || artBusy || disposed || mysteryOpen) return;
  clearTimeout(switchTimer); switchTimer = 0; turnPending = false;
  smoke?.clear();
  try {
    await show(generated({ sequence: sequence + 1, garment: standalone ? pageGarment : 'tee' }), { manual: true });
    prepareNext();
  } catch (error) {
    console.warn('Could not prepare a random shirt:', error);
    $('discovery-status').textContent = 'Could not prepare a random shirt. Please try again.';
  }
}
function selectPackage(id) {
  const offer = MYSTERY_PACKAGES[id]; if (!offer) return;
  selectedPackage = id;
  for (const button of document.querySelectorAll('#mystery button[data-package]')) button.setAttribute('aria-pressed', String(button.dataset.package === id));
  $('mystery-stage').classList.toggle('relic', id === 'heavy-pack' || id === 'super-package');
  $('mystery-stage').dataset.package = id;
  $('box-label').textContent = offer.countLabel; $('box-name').textContent = offer.name;
  $('box-copy').textContent = offer.blurb;
  $('box-cta').href = '/lab?package=' + encodeURIComponent(id) + '#packages';
  $('box-cta').textContent = 'Choose ' + offer.name + ' ↗';
  if (mysteryPage) document.title = 'BREAKTHYRULE — Mystery ' + offer.name;
}
function updateBoxMotion() {
  $('mystery-stage').classList.toggle('paused', !(mysteryOpen || (mysteryApart && boxSeen)) || boxPaused || !pageActive());
  $('box-spin').setAttribute('aria-pressed', String(boxPaused));
  $('box-spin').textContent = boxPaused ? 'Resume rotation ↻' : 'Pause rotation Ⅱ';
}
function selectMode(mode, focus = false) {
  mysteryOpen = mode === 'mystery';
  clearTimeout(switchTimer); switchTimer = 0; turnPending = false; detailsHovered = keyboardFocus = false;
  smoke?.clear();
  $('discovery-chance').hidden = mysteryOpen;
  if (!mysteryApart) $('mystery').hidden = !mysteryOpen;
  if ($('discovery-open-mystery')?.tagName === 'BUTTON') $('discovery-open-mystery').setAttribute('aria-expanded', String(mysteryOpen));
  if (focus) $(mysteryOpen ? 'discovery-back-to-rotation' : 'discovery-open-mystery')?.focus({ preventScroll: true });
  section.dataset.discoveryMode = mysteryOpen ? 'mystery' : 'chance';
  stage?.setVisible(!mysteryOpen); controls(); updateBoxMotion();
  if (!mysteryOpen) { stage?.resume(); if (nearby && pageActive() && !started) void start(); }
}
function completeTurn() {
  if (standalone || looked || !current || busy || mysteryOpen || paused || disposed || !pageActive()) return;
  turnPending = true;
}
function finishTurn() {
  if (!turnPending || looked || switchTimer || busy || artBusy || detailsHovered || keyboardFocus || mysteryOpen || !nearby || !pageActive()) return;
  turnPending = false;
  switchTimer = setTimeout(() => {
    switchTimer = 0;
    if (disposed || mysteryOpen) return;
    if (looked || !pageActive() || !nearby || detailsHovered || keyboardFocus || paused || busy || artBusy) { turnPending = true; return; }
    void advance();
  }, 0);
}

async function changeArt() {
  if (!current?.rainbow || artBusy || busy) return;
  artBusy = true; controls(); const my = revision;
  try {
    const piece = draw(current.garment);
    await print(piece);
    if (my !== revision || disposed) return;
    current.piece = piece;
    stage.setRainbow(true);
    if (current.origin === 'generated') { current.href = standalone ? labLink(piece) : randomProductLink(piece); $('discovery-link').href = current.href; }
  } catch (error) { console.warn('Keeping the previous random artwork.', error); }
  finally { artBusy = false; controls(); }
}
function onFrame({ dt, auto, progress }) {
  if (!current || mysteryOpen || busy || !auto || paused) return;
  elapsed += dt;
  $('discovery-progress').style.transform = `scaleX(${progress / (Math.PI * 2)})`;
  finishTurn();
  if (!turnPending && !switchTimer && current.rainbow && elapsed - lastArt >= 3.8) { lastArt = elapsed; void changeArt(); }
}
// The first piece waits for the page to finish loading and a quiet moment, so the poster, the words and the
// photos come first and the 3D renderer never competes with them. Save-Data keeps the poster only.
const settled = new Promise(resolve => {
  const idle = () => (window.requestIdleCallback ? requestIdleCallback(() => resolve(), { timeout: 1500 }) : setTimeout(resolve, 300));
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
});
const saveData = !!navigator.connection?.saveData;
let stillOnly = false;
function keepPoster() {
  // Save-Data or WebGL drawn on the CPU: the poster stays, the words point to the collection below.
  if (stillOnly) return; stillOnly = true;
  $('discovery-fallback').hidden = false; $('discovery-loading').hidden = true;
  section.querySelector('.discovery-details')?.setAttribute('aria-busy', 'false');
  section.dataset.discoveryStill = 'true';
}
async function start() {
  if (started || disposed) return;
  if (saveData || window.btrSoftwareGL?.()) { keepPoster(); return; }
  started = true;
  try {
    await settled;
    if (disposed) return;
    catalog ||= standalone ? [] : await buildDiscoveryCatalog();
    if (disposed) return;
    if (!nearby || !pageActive() || mysteryOpen) { started = false; return; }
    smoke ||= createSmoke(mount, { colors: ['148,155,142', '179,185,174', '205,208,196'] });
    stage = createDiscoveryStage(mount, { onFrame, onTurn: completeTurn, onChange: () => smoke?.puff(), onInteraction: phase => { if (phase === 'end') { elapsed = 0; lastArt = 0; } } });
    stage.setVisible(!mysteryOpen); printer = createPrinter(stage); controls();
    if (!standalone) scheduler = createDiscoveryScheduler(catalog, { makeGenerated: generated });
    controls();
    // Optional isolated preview used to review a particular product; regular visits use the weighted shuffle.
    const choice = new URLSearchParams(location.search).get('discovery-preview');
    next = choice === 'generated' ? generated() : catalog.find(item => item.id === choice);
    if (next) next = prepareDescriptor(next);
    await advance();
  } catch (error) {
    console.warn('Discovery initialization:', error);
    $('discovery-loading').textContent = 'Explore the collection below.';
    say('discovery-price', '');
    section.querySelector('.discovery-details')?.setAttribute('aria-busy', 'false');
  }
}
// Point at a tee further down the page and the preview shows that very piece, turning (owner's request).
// While the preview's own place is on screen it changes there; otherwise the stage slides in as a panel on the side the pointer is not on.
// Mouse only: a finger has nothing to hover with. Chains and belts have a preview of their own beside them (site/compact-metal-previews.mjs).
const LOOKABLE = '.gw-shirt';
function lookAlong(wake) {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches || saveData) return;
  const home = mount.parentElement, dock = Object.assign(document.createElement('div'), { className: 'discovery-dock', hidden: true }), words = document.createElement('p');
  dock.setAttribute('aria-hidden', 'true'); dock.append(words); document.body.append(dock);
  let over = null, dwell = 0, away = 0, working = false;
  const itemAt = card => {
    const id = new URL(card.href || card.querySelector('a[href*="item="]')?.href || location.href, location.href).searchParams.get('item');
    const known = id && catalog?.find(i => i.id === id || i.sourceId === id || new URL(i.href, location.href).searchParams.get('item') === id);
    if (known) return known;
    const piece = /\/images\/remade\/([^/.]+)\.webp/.exec(card.querySelector('img')?.src || '')?.[1]; // an archive piece, not for sale
    return piece ? { id: 'archive-' + piece, name: '', category: 'garment', origin: 'original', renderKind: 'garment', model: 'remade:' + piece, remade: piece, priceText: '', href: '/gallery', archive: true } : null;
  };
  const inPlace = () => { const r = home.getBoundingClientRect(); return r.bottom > r.height * .55 && r.top < innerHeight - r.height * .45; };
  function open(card) {
    if (inPlace()) return close();
    const r = card.getBoundingClientRect(); dock.classList.toggle('is-left', r.left + r.width / 2 > innerWidth / 2);
    if (dock.hidden) { dock.prepend(mount); dock.hidden = false; void dock.offsetWidth; dock.classList.add('is-open'); stage?.resume(); }
  }
  function close() { if (dock.hidden) return; dock.classList.remove('is-open'); dock.hidden = true; home.prepend(mount); stage?.resume(); }
  async function work() { // the newest piece wins; one is loaded at a time
    if (working) return; working = true;
    try {
      while (looked && !disposed) {
        if (!stage || !catalog) { wake(); await new Promise(r => setTimeout(r, 150)); if (stillOnly) break; continue; }
        const card = over, item = card && itemAt(card); if (!item || mysteryOpen) break;
        open(card); words.textContent = [item.name, item.priceText].filter(Boolean).join(' · ');
        if (current?.id === item.id) break;
        if (busy || artBusy) { await new Promise(r => setTimeout(r, 60)); continue; }
        clearTimeout(switchTimer); switchTimer = 0; turnPending = false; smoke?.clear(); dock.classList.add('is-loading');
        const ok = item.archive ? await showArchive(item) : await show(item);
        dock.classList.remove('is-loading');
        if (ok) stage.view(stage.model()?.userData.backFirst ? 'back' : 'front'); // the printed side stands still a moment, then it turns
        if (over === card) break;
      }
    } finally { working = false; dock.classList.remove('is-loading'); }
  }
  // An archive piece has no page of its own, so it is only shown in the panel and never takes the preview's words.
  async function showArchive(item) {
    if (!dock.classList.contains('is-open')) return false;
    busy = true; controls();
    try { const ok = await stage.show(item); if (ok) current = item; return ok; } catch { return false; } finally { busy = false; controls(); }
  }
  function leave() {
    clearTimeout(dwell); over = null; clearTimeout(away);
    away = setTimeout(() => { if (over) return; looked = null; close(); nearby = heroNear; if (current?.archive && !busy) void advance(); else controls(); }, 420);
  }
  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;
    const card = event.target.closest?.(LOOKABLE); if (card === over) return;
    if (!card) { if (over) leave(); return; }
    over = card; clearTimeout(away); clearTimeout(dwell);
    dwell = setTimeout(() => { if (over !== card) return; looked = card; nearby = true; void work(); }, 130);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { if (over) leave(); });
  addEventListener('blur', () => { if (over) leave(); });
}
if (section && mount) {
  for (const button of document.querySelectorAll('#mystery button[data-package]')) {
    const offer = MYSTERY_PACKAGES[button.dataset.package];
    button.querySelector('.package-price').textContent = money(offer.priceCents);
    button.addEventListener('click', () => {
      if (mysteryPage && offer.id !== selectedPackage) location.assign('/mystery-box?package=' + encodeURIComponent(offer.id));
      else selectPackage(offer.id);
    });
  }
  selectPackage(selectedPackage);
  if (mysteryApart) {
    $('discovery-back-to-rotation')?.closest('.discovery-return')?.remove();
    new IntersectionObserver(entries => { boxSeen = entries.some(e => e.isIntersecting); updateBoxMotion(); }).observe($('mystery'));
    document.addEventListener('visibilitychange', updateBoxMotion);
  }
  $('box-spin').addEventListener('click', () => { boxPaused = !boxPaused; updateBoxMotion(); });
  if ($('discovery-random-shirt')?.tagName === 'BUTTON') $('discovery-random-shirt').addEventListener('click', randomShirt);
  selectMode(mysteryPage ? 'mystery' : 'chance');
  const details = section.querySelector('.discovery-details');
  details?.addEventListener('pointerenter', event => { detailsHovered = event.pointerType === 'mouse'; controls(); });
  details?.addEventListener('pointerleave', () => { detailsHovered = false; controls(); });
  controls();
  const maybeStart = () => {
    updateBoxMotion();
    if (disposed || !nearby || !pageActive() || mysteryOpen) { clearTimeout(retryTimer); retryTimer = 0; smoke?.clear(); return; }
    controls(); stage?.resume();
    if (retryPending) retryFirstPiece();
    if (!started) void start();
    else if (current && !busy && !artBusy && !next) prepareNext();
  };
  const observer = new IntersectionObserver(entries => { heroNear = entries.some(e => e.isIntersecting); nearby = heroNear || !!looked; maybeStart(); }, { rootMargin: '120px' }); observer.observe(section);
  // Off (owner's request, 26 December 2026): the corner box that came up for a garment pointed at in the wardrobe. Every shirt there
  // turns where it hangs now (site/garment-wall-shape.mjs). To bring it back: if (!standalone) lookAlong(maybeStart);
  void lookAlong;
  document.addEventListener('btr:page-visibility', maybeStart);
  document.addEventListener('visibilitychange', maybeStart);
  section.addEventListener('focusin', event => { keyboardFocus = !!event.target.closest('.discovery-details,.discovery-open') && event.target.matches(':focus-visible'); controls(); });
  section.addEventListener('focusout', () => queueMicrotask(() => { keyboardFocus = !!document.activeElement?.closest('#photo-story :is(.discovery-details,.discovery-open)') && document.activeElement.matches(':focus-visible'); controls(); }));
  section.addEventListener('pointerdown', () => { keyboardFocus = false; controls(); }, { passive: true });
  reduced.addEventListener('change', () => { paused = reduced.matches; boxPaused = reduced.matches; smoke?.clear(); controls(); updateBoxMotion(); });
  addEventListener('pageshow', maybeStart);
  section.addEventListener('pointercancel', () => { detailsHovered = keyboardFocus = false; controls(); stage?.resume(); });
  addEventListener('pagehide', event => { if (event.persisted) return; disposed = true; revision++; clearTimeout(switchTimer); smoke?.destroy(); clearTimeout(retryTimer); retryTimer = 0; observer.disconnect(); document.removeEventListener('btr:page-visibility', maybeStart); document.removeEventListener('visibilitychange', maybeStart); removeEventListener('pageshow', maybeStart); stage?.destroy(); });
}
