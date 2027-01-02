import {parallel} from './orchard/parallel.mjs'
import {excerpt} from './orchard/atlas.mjs'
import {mapView,queryBox,scanURL,action,element,entities,bridge,pinMap,request} from './orchard/atlas.mjs'
import {adjacent} from './orchard/paths.mjs'
import {writeDesk} from './research-store.mjs'
import {onward,recordTrip,journeys} from './orchard/discovery.mjs'
let trip=null,opening=0
function historyData(){
 return {trip,trail:[...trail],cameFromPage,landing:at?.find?{slug:at.slug,c:at.c,b:focusBlock,find:at.find}:null}
}
const trail=[]
let focusBlock=null
import {reference,saveRef,desk} from './research-store.mjs'
// The reader: a whole book opened inside the Library page (archive.html). Address: #read/<book>[/<chapter>[/b<block>]].
// Text comes from site/data/reading/<book>.json (tools/site/build-reading-room.mjs). The pages hold what the printed book
// holds and nothing else (owner's choice): no sparks, claims, then-and-now cards or suggestions.
// Beside the text stand only readers' notes: your own, and the ones other readers shared (owner's choice).
// Select text for highlight / note / quote card / copy. Listen reads aloud sentence by sentence (site/reading-voice.mjs).
// The book's own pictures stand where they were printed (site/reading-pictures.mjs).
// The text lies in an open book whose pages turn (site/book-pages.mjs), or scrolls (Look & text > Pages).
// window.btrReader: open(slug, chapter, block), close(), state().
import { h, icon, button, cover, toast, reduced, plural } from '/site/reading-ui.mjs?v=rrd19adb065e';
import { anyPage, books, book, markNow, pageAt, placeNow, readingTime, searchBook, snippet } from '/site/reading-data.mjs?v=rrd19adb065e';
import { createBook } from '/site/book-pages.mjs?v=rrd19adb065e';
import { closedBook } from '/site/page-book.mjs?v=rrd19adb065e';
import { figure, picturesOf } from '/site/reading-pictures.mjs?v=rrd19adb065e';
import { createVoice, RATES, VOICES } from '/site/reading-voice.mjs?v=rrd19adb065e';
import * as store from '/site/reading-store.mjs?v=rrd19adb065e';
import { notesFor, shareNote } from '/site/reading-notes.mjs?v=rrd19adb065e';

const PREFS = 'btr-reader-prefs';
export const LOOKS = [['paper', 'Paper'], ['night', 'Night'], ['typewriter', 'Typewriter'], ['bitmap', 'Bitmap']];
const SIZES = [15, 17, 19, 21, 24, 27];
const canPaint = typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight === 'function';

function readPrefs() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(PREFS) || '{}') || {}; } catch {}
  return { pages: saved.pages === 'scroll' ? 'scroll' : 'book', look: LOOKS.some(l => l[0] === saved.look) ? saved.look : '', size: Number.isInteger(saved.size) && SIZES[saved.size] ? saved.size : 2, rate: RATES.includes(saved.rate) ? saved.rate : 1,
    voice: ['natural', 'browser'].includes(saved.voice) ? saved.voice : '', speaker: VOICES.some(v => v[0] === saved.speaker) ? saved.speaker : VOICES[0][0], browserVoice: typeof saved.browserVoice === 'string' ? saved.browserVoice : '' };
}
let prefs = readPrefs();
const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch {} };
const lookNow = () => prefs.look || (document.documentElement.dataset.archiveTheme === 'night' ? 'night' : 'paper');
export const currentLook = lookNow;

let root = null, ui = {}, at = null, cameFromPage = false, lastFocus = null, quoteDialog = null;
const wordsOf = chapter => chapter.w ?? (chapter.w = chapter.b.reduce((n, block) => n + (block[0] === 'p' ? block[1].split(/\s+/).length : 0), 0));
const chapterLabel = (data, c) => /^(chapter|letter|book|part|lecture|preface|introduction|contents|appendix|index)\b/i.test(data.chapters[c].t) ? data.chapters[c].t : `${c + 1}. ${data.chapters[c].t}`;
const shortChapter = (data, c) => { const t = data.chapters[c].t; return t.length > 46 ? t.slice(0, 44).replace(/\s+\S*$/, '') + '…' : t; };

function build() {
  ui.title = h('strong', { className: 'rdr-title' });
  ui.chapter = h('button', { type: 'button', className: 'rdr-chapter', title: 'Contents (T)', onclick: () => drawer('contents') }, h('span'), icon('down', 14));
  ui.listen = button('Listen', { icon: 'play', className: 'rdr-tool', title: 'Read aloud from here (L)', onclick: () => voice.toggle() });
  ui.mark = button('Bookmark', { icon: 'mark', className: 'rdr-tool', title: 'Bookmark this place (B)', pressed: false, hideLabel: true, onclick: bookmark });
  ui.progress = h('i');
  ui.words=button('Explore',{className:'rdr-tool rdr-words',title:'Tap a word to explore',pressed:false,onclick:()=>{
   const on=ui.words.getAttribute('aria-pressed')!=='true'
   ui.words.setAttribute('aria-pressed',String(on));root.classList.toggle('word-mode',on)
   drawer(null);ui.words.title=on?'Select a word in the text':'Tap a word to explore'
  }})
  ui.bar = h('header', { className: 'rdr-bar' },
    button('Back', { icon: 'back', className: 'rdr-tool rdr-back', title: 'Return to previous source or close (Esc)', onclick: retrace }),
    h('div', { className: 'rdr-where' }, ui.title, ui.chapter),
    h('div', { className: 'rdr-tools', role: 'toolbar', ariaLabel: 'Reading tools' },
      button('Search', { icon: 'search', className: 'rdr-tool', title: 'Search this book (/)', hideLabel: true, onclick: () => drawer('search') }),
      ui.listen, ui.mark,
      button('More', {icon:'down',className:'rdr-tool rdr-extra',hideLabel:true,onclick:()=>drawer('tools')}),
      button('Sources', { icon: 'book', className: 'rdr-tool rdr-links', title:'Related sources', onclick:()=>drawer('sources') }),
      ui.words,button('Notes', { icon: 'note', className: 'rdr-tool rdr-notes-toggle', title: 'Your bookmarks, highlights and notes (N)', hideLabel: true, onclick: () => drawer('notes') }),
      button('Text', { icon: 'type', className: 'rdr-tool rdr-text-toggle', title: 'Look and text size', hideLabel: true, onclick: () => drawer('type') })),
    h('div', { className: 'rdr-progress', role: 'progressbar', ariaLabel: 'Place in the book', ariaValuemin: '0', ariaValuemax: '100' }, ui.progress));
  ui.page = h('article', { className: 'rdr-page', tabIndex: -1 });
  ui.scroll = h('div', { className: 'rdr-scroll' });
  ui.book = createBook(ui.page, ui.scroll, { label: pageLabel, part: bookPart, moved: pageShown, cloned: lights, can: dir => at ? dir > 0 ? at.c < at.data.chapters.length - 1 : at.c >= 0 : false, over: dir => dir > 0 ? go(at.c + 1) : go(at.c - 1, 'end') });
  ui.scroll.append(ui.book.el);
  ui.slip = h('div', { className: 'rdr-pop bk-slip', hidden: true, role: 'dialog', ariaLabel: 'Notes on this passage' });
  ui.drawerBody = h('div', { className: 'rdr-drawer-body' });
  ui.drawerTitle = h('h2');
  ui.drawer = h('aside', { className: 'rdr-drawer', hidden: true, ariaLabel: 'Book panel' }, h('header', {}, ui.drawerTitle, button('Close panel', { icon: 'close', className: 'rr-icon-btn', hideLabel: true, onclick: () => drawer(null) })), ui.drawerBody);
  ui.sel = h('div', { className: 'rdr-sel', hidden: true, role: 'toolbar', ariaLabel: 'Passage tools' });
  ui.pop = h('div', { className: 'rdr-pop', hidden: true, role: 'dialog', ariaLabel: 'Note' });
  ui.player = h('div', { className: 'rdr-player', hidden: true, role: 'group', ariaLabel: 'Read aloud' });
  root = h('div', { id: 'btr-reader', className: 'rdr', role: 'dialog', ariaModal: 'true', hidden: true }, ui.bar, ui.scroll, ui.drawer, ui.sel, ui.slip, ui.pop, ui.player);
  ui.rail=h('aside',{className:'study-rail',ariaLabel:'Reading desk'})
  root.append(ui.rail)
  const grip=button('Resize panel',{className:'rdr-grip',hideLabel:true,title:'Resize panel'})
  ui.drawer.prepend(grip)
  let origin,dragged=false
  const snap=n=>{ui.drawer.dataset.size=n;grip.setAttribute('aria-label','Panel height '+n+'%, change height')}
  grip.onpointerdown=e=>{origin=e.clientY;dragged=false;grip.setPointerCapture(e.pointerId)}
  grip.onpointermove=e=>{
   if(!grip.hasPointerCapture(e.pointerId)||Math.abs(e.clientY-origin)<9)return
   dragged=true;const y=e.clientY/innerHeight
   snap(y>.57?32:y>.26?61:92)
  }
  grip.onclick=()=>{if(!dragged)snap(({32:61,61:92,92:32})[ui.drawer.dataset.size]||92);dragged=false}
  document.body.append(root); makeVoice();
  let settleSize = 0, sized = ''; new ResizeObserver(([entry]) => { const { width, height } = entry.contentRect, now = Math.round(width) + 'x' + Math.round(height); if (now === sized || !width) return; const known = sized; sized = now; if (!known && ui.book.fits()) return; clearTimeout(settleSize); settleSize = setTimeout(() => { if (at && !root.hidden) relay(); }, 70); }).observe(ui.scroll);
  document.fonts?.addEventListener?.('loadingdone', () => { if (at && !root.hidden && ui.book.on) relay(); });
  ui.page.addEventListener('btr:figure-size', () => { if (at && ui.book.on) relay(); });
  ui.page.addEventListener('toggle', () => { if (at && ui.book.on) relay(); }, true);
  let ticking = false;
  ui.scroll.addEventListener('scroll', () => { hideSel(); if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; track(); }); } }, { passive: true });
  // on the document: after a dialog or a hidden toolbar, focus can fall back to the body
  document.addEventListener('keydown', event => { if (!root.hidden && !document.querySelector('dialog[open]')) keys(event); });
  ui.page.addEventListener('pointerup', event => setTimeout(() => fromSelection(event), 0));
  // touch screens select with a long press and handles, which send no pointerup: follow the selection itself
  let settle = 0;
  document.addEventListener('selectionchange', () => { clearTimeout(settle); if (!root.hidden && at?.c >= 0 && matchMedia('(hover:none)').matches) settle = setTimeout(() => { if (ui.pop.hidden) fromSelection({ target: ui.page }); }, 450); });
  ui.page.addEventListener('keyup', event => { if (event.shiftKey || event.key === 'Shift') fromSelection(event); });
  ui.page.addEventListener('click', pageClick);
  document.addEventListener('pointerdown', event => { if (root.hidden || event.target.closest?.('.ll-parallel')) return; if (!ui.sel.hidden && !ui.sel.contains(event.target)) hideSel(); if (!ui.slip.hidden && !ui.slip.contains(event.target) && !event.target.closest?.('.bk-tag')) closeSlip(); if (!ui.drawer.hidden && !ui.drawer.contains(event.target) && !ui.bar.contains(event.target) && matchMedia('(max-width:900px)').matches) drawer(null); });
  document.addEventListener('btr:reading-change', () => { if (at && !root.hidden) { paint(); markState(); } });
}
function applyLook() {
  const look = lookNow();
  root.dataset.look = look; root.dataset.want = prefs.pages;
  root.style.setProperty('--rdr-size', SIZES[prefs.size] + 'px');
  if ((look === 'typewriter' || look === 'bitmap') && !document.querySelector('link[href^="/site/fonts/reader.css"]')) document.head.append(h('link', { rel: 'stylesheet', href: '/site/fonts/reader.css?v=1' }));
}
function keys(event) { if(document.querySelector('.ll-parallel[open]')) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    if (!ui.pop.hidden) { ui.pop.hidden = true; return; }
    if (!ui.slip.hidden) { closeSlip(true); return; }
    if (!ui.sel.hidden) { hideSel(); getSelection().removeAllRanges(); return; }
    if (!ui.drawer.hidden) { drawer(null); return; }
    close();
    return;
  }
  if (event.target.closest('input,textarea,select') || event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (ui.book.on && at && !event.target.closest('.rdr-drawer,.rdr-pop')) {
    const press = event.key === ' ' && event.target.closest('button,a,summary'), dir = ['ArrowRight', 'PageDown'].includes(event.key) || event.key === ' ' && !event.shiftKey ? 1 : ['ArrowLeft', 'PageUp'].includes(event.key) || event.key === ' ' ? -1 : 0;
    if (dir && !press && (!event.shiftKey || event.key === ' ')) { event.preventDefault(); ui.book.turn(dir); return; }
    if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); ui.book.goTo(event.key === 'Home' ? 0 : ui.book.count - 1); return; }
  }
  if (key === '/') { event.preventDefault(); drawer('search'); }
  else if (key === 't') drawer('contents');
  else if (key === 'n') drawer('notes');
  else if (key === 'b') bookmark();
  else if (key === 'r') randomPage();
  else if (key === 'l') voice.toggle();
  else if (key === 'p' && voice.on) voice.pause();
}

// ---------- opening, closing, the address ----------
export async function open(slug, c = null, b = 0, { find = '', fromPage = false, resumePage = false, via='', picture='' } = {}) {
  if (!root) build();
  const token=++opening, fresh = root.hidden; focusBlock=find?b:null;
  if (root.hidden) {
    lastFocus = document.activeElement; cameFromPage = fromPage;
    root.hidden = false; document.documentElement.classList.add('rdr-open');
    for (const node of document.body.children) if (node !== root && !node.matches('dialog,#rr-toast,script,style,link')) { node.dataset.rdrInert = node.inert ? 'was' : 'set'; node.inert = true; }
  }
  applyLook();
  voice.stop(); closeSlip(); ui.book.stop(); ui.book.off(); root.dataset.pages = 'scroll'; root.classList.add('is-blank'); at = null;
  let known = {}; try { known = JSON.parse(sessionStorage.getItem('btr-book-' + slug) || '{}'); } catch {}
  const waiting = setTimeout(() => token===opening && ui.page.replaceChildren(closedBook({ title: known.title || '', author: known.author }, 'Fetching the book…')), known.title ? 0 : 160); // a book already here opens before this is seen
  let data, list;
  try { [data, list] = await Promise.all([book(slug), books()]); clearTimeout(waiting); if(token!==opening)return; }
  catch {
    clearTimeout(waiting); if(token!==opening)return;
    ui.title.textContent = 'Book unavailable';
    const scan = /^ia-/.test(slug);
    ui.page.replaceChildren(h('div', { className: 'rdr-empty' }, h('h1', { textContent: scan ? 'The text of this scan is not open.' : 'This book could not be opened.' }), h('p', { textContent: scan ? 'Some scans are lending copies with no open text. Its scanned pages still open here.' : 'Check your connection and try again, or pick another book from the shelves.' }),
      scan && h('p', {}, button('See the scanned pages', { icon: 'book', className: 'rdr-cta', onclick: () => { let name = 'This book'; try { name = JSON.parse(sessionStorage.getItem('btr-book-' + slug) || '{}').title || name; } catch {} close(); window.btrBooks?.open({ title: name, url: 'https://archive.org/details/' + slug.slice(3) }); } })), h('p', {}, button('Try again', { className: 'rdr-cta', onclick: () => open(slug, c, b) }), button('Back to the shelves', { className: 'rdr-ghost', onclick: close }))));
    return;
  }
  const entry = list.find(item => item.slug === slug) || { slug, title: data.title, author: data.author, hue: data.hue, chapters: data.chapters.map(ch => ch.t) };
  const saved = store.place(slug);
  if (c === null) { c = -1; }
  c = Math.max(-1, Math.min(data.chapters.length - 1, c));
  at = { slug, data, entry, list, c, find, public: [], total: data.chapters.reduce((n, ch) => n + wordsOf(ch), 0), saved };
  root.setAttribute('aria-label', 'Reading ' + data.title);
  ui.title.textContent = data.title;
  const rail=element('section',null,'atlas')
  rail.append(element('small',trip?.subject||'Reading desk'),cover(entry,'rr-cover-s'),element('h3',data.title),element('small',[data.author,data.year].filter(Boolean).join(' · ')),
   researchButton(),action('Related sources ↗',()=>drawer('sources')),action('Research map ↗',showMap),action('Explore a word ↗',()=>exploreTerm('')))
  if(slug.startsWith('ll-pg-'))rail.append(h('a',{href:data.source,textContent:'Project Gutenberg ↗',target:'_blank',rel:'noopener'}))
  if(data.scan)rail.append(action('Original scan ↗',()=>scanPanel(topBlock())))
  if(trail.length)rail.append(action('← '+trail.at(-1).title,retrace))
  ui.rail.replaceChildren(rail)
  if(trip){
    if(!trip.seen.includes(slug))trip.seen.push(slug)
    recordTrip(trip.id,trip.subject,{slug,c,b,find,via,title:data.title,heading:data.chapters[c]?.t})
    rail.prepend(trailList())
    history.replaceState(historyData(),'')
  }
  store.visit(); root.classList.remove('is-blank');
  render(b, picture); if(resumePage)restoreLeaf(b);
  if(find && ui.book.on){
   const target=at
   // Initial pagination may settle after the cover, fonts or column layout.
   target.landing=performance.now()+600
   requestAnimationFrame(()=>{if(at===target&&ui.book.on&&!ui.book.turning)jump(b,true,true)})
  }
  ui.book.el.style.setProperty('--cloth', entry.cloth || `hsl(${entry.hue ?? 30} 30% 20%)`);
  setTimeout(() => { if (at && !root.hidden) voice.warm(); }, 2500);
  if (data.outside && !data.pics && !data.slug.startsWith("ll-pg-")) latePictures(data);
  if (fresh||trail.length) ui.book.openUp(cover(entry, 'bk-lid-cover'), entry.cloth || `hsl(${entry.hue ?? 30} 30% 20%)`);
}
export function close() {
  if (!root || root.hidden) return;
  const depth=trail.length
  ++opening;rememberLeaf();trail.length=0;trip=null;
  voice.stop(); drawer(null); hideSel(); closeSlip(); ui.book.stop(); ui.pop.hidden = true;
  root.hidden = true; document.documentElement.classList.remove('rdr-open');
  for (const node of document.body.children) if (node.dataset.rdrInert) { if (node.dataset.rdrInert === 'set') node.inert = false; delete node.dataset.rdrInert; }
  at = null; setTimeout(() => { if (!at) voice.rest(); }, 60000);
  if (location.hash.startsWith('#read/')) { if (cameFromPage && history.length > depth+1) history.go(-depth-1); else if(depth)history.go(-depth); else history.replaceState(null, '', new URL('#read',location.href).href); }
  document.dispatchEvent(new CustomEvent('btr:reader-closed'));
  (lastFocus?.isConnected ? lastFocus : document.getElementById('tab-read'))?.focus({ preventScroll: true });
}
function address(b = null) {
  const hash = '#read/' + at.slug + (at.c >= 0 ? '/' + (at.c + 1) + (b ? '/b' + b : '') : '');
  if (location.hash !== hash) history.replaceState(historyData(), '', new URL(hash,location.href).href);
}
export function route() {
  const match = /^#read\/([a-z0-9-]+|ia-[A-Za-z0-9][A-Za-z0-9._-]{0,99})(?:\/(\d+))?(?:\/b(\d+))?$/.exec(location.hash);
  if (!match) { if (root && !root.hidden) { const back = cameFromPage; cameFromPage = false; close(); cameFromPage = back; } return false; }
  const c = match[2] ? Number(match[2]) - 1 : null, b = match[3] ? Number(match[3]) : 0;
  if (at && !root.hidden && at.slug === match[1] && at.c === (c ?? -1)&&trail.length===(history.state?.trail?.length||0)) { if (b) jump(b, true); return true; }
  if(at)rememberLeaf()
  if(root)drawer(null)
  const state=history.state
  const previous=trip
  trip=state?.trip||null
  if(trip&&previous?.id===trip.id)trip.seen=[...new Set([...trip.seen,...previous.seen])]
  trail.splice(0,trail.length,...(state?.trail||[]))
  cameFromPage=!!state?.cameFromPage
  const mark=state?.landing
  open(match[1], c, b, { fromPage: cameFromPage,resumePage:true }).then(()=>{
    if(at&&mark?.slug===at.slug&&mark.c===at.c){
     focusBlock=mark.b;at.find=mark.find;paint()
    }
  });
  return true;
}
// From a link inside the page: the Back button then closes the book.
export function openFromPage(slug, c = null, b = 0, options = {}) {
  const hash = '#read/' + slug + (c !== null && c >= 0 ? '/' + (c + 1) + (b ? '/b' + b : '') : '');
  const active=root&&!root.hidden
  if(!active){
    cameFromPage=true
    trail.length=0
    const saved=options.resumePage&&journeys().find(t=>t.steps.some(s=>s.slug===slug))
    trip={id:options.tripId||saved?.id||Date.now().toString(36),subject:options.subject||saved?.subject||'',
      seen:[...(options.seen||saved?.steps.map(s=>s.slug)||[])]}
  }else if(at&&(at.slug!==slug||options.via&&hash!==location.hash)){
    trip??={id:Date.now().toString(36),subject:options.subject||'',seen:[at.slug]}
    const block=topBlock()
    rememberLeaf();address(block)
    trail.push({slug:at.slug,c:at.c,b:block,title:at.data.title})
    if(!trip.subject&&options.subject)trip.subject=options.subject
    drawer(null)
  }
  if(location.hash!==hash)history[active&&at?.slug===slug&&!options.via?'replaceState':'pushState'](historyData(),'',new URL(hash,location.href).href)
  return open(slug,c,b,{...options,fromPage:cameFromPage})
}

// ---------- the page ----------
function render(b = 0, picture = '') {
  const { data, c } = at;
  hideSel(); closeSlip(); ui.pop.hidden = true;
  ui.chapter.firstChild.textContent = c < 0 ? 'Cover & contents' : shortChapter(data, c);
  ui.page.replaceChildren(...(c < 0 ? coverPage() : chapterPage()).filter(Boolean), h('i', { className: 'bk-last' }));
  ui.page.dataset.kind = c < 0 ? 'cover' : 'chapter'; at.figures = null; const plate = c >= 0 && setPictures(picture);
  address(Number(b) || null);
  document.title = (c < 0 ? data.title : shortChapter(data, c) + ' · ' + data.title) + ' — Break Thy Rule';
  ui.scroll.scrollTop = 0; setPages();
  if (ui.book.on) ui.book.show(b === 'end' ? ui.book.count - 1 : 0, true);
  if (b === 'end') { if (c >= 0) { paint(); loadShared(); } b = 0; }
  else if (plate) {
    // An illustration can occupy the leaf after its source paragraph.
    paint(); loadShared();
    if (ui.book.on) {
      ui.book.show(ui.book.pagesOf(plate)[0]);
      at.plate = plate;
      at.platePage = ui.book.k;
    }
    else ui.scroll.scrollTop = Math.max(0, plate.offsetTop - ui.bar.offsetHeight - 20);
  }
  else if (c >= 0) { paint(); loadShared(); if (b||at.find) jump(b, Boolean(location.hash.includes('/b')) || Boolean(at.find), true); else store.setPlace(at.slug, c, 0, data.chapters.length); }
  markState(); if (ui.book.on) pageShown(); else track();
  ui.page.focus({ preventScroll: true });
  if (!ui.drawer.hidden && ui.drawer.dataset.mode === 'contents') drawer('contents', true);
}
// An outside book's pictures come a little after its text: they are set in without losing the reader's place.
async function latePictures(data) {
  const pics = await picturesOf(data); if (!pics?.length) return;
  while (at?.data === data && ui.book.turning) await new Promise(done => setTimeout(done, 200));
  if (at?.data !== data || root.hidden) return; if (at.c < 0) { const facts = ui.page.querySelector('.rdr-facts'); if (facts && !facts.querySelector('.rdr-pics-n')) facts.append(h('span', { className: 'rdr-pics-n', textContent: ` · ${plural(pics.length, 'picture')}` })); return; }
  if (!pics.some(pic => pic.c === at.c)) return; const b = topBlock(), start = ui.book.on ? ui.book.k === 0 : ui.scroll.scrollTop < 40; setPictures(); if (ui.book.on || !start) relay(start ? 0 : b); if (start && ui.book.on) ui.book.show(0);
}
// The pictures of the open chapter, each after its paragraph; the line that was its caption now stands under it.
function setPictures(picture) {
  let target;
  const { data, c, blocks } = at, pics = (data.pics || []).filter(pic => pic.c === c); if (!pics.length) return;
  for (const key of data.picsHide || []) { const [cc, b] = key.split(':').map(Number); if (cc !== c) continue; const row = blocks.get(b)?.row || at.captions.get(b); if (row && !row.querySelector('.rdr-note')) { row.remove(); blocks.delete(b); } }
  const after = new Map(), rows = [...ui.page.querySelectorAll('[data-b]')].map(row => [Number(row.dataset.b), row]);
  for (const pic of pics) { const place = after.get(pic.b) || rows.findLast(([b]) => b <= pic.b)?.[1] || ui.page.querySelector('.rdr-chapter-head'), box = figure(pic, data); if (!place) continue; place.after(box); after.set(pic.b, box); if (picture && pic.src === picture) target = box; }
  at.figures = [...ui.page.querySelectorAll('.rdr-fig')];
  return target;
}
// Pictures on the pages about to be turned to are fetched ahead; the browser alone would wait until they show.
function nearPictures() { if (at?.figures && ui.book.on) for (const box of at.figures) { const img = box.querySelector('img'); if (img?.loading !== 'lazy') continue; const [k] = ui.book.pagesOf(box); if (k >= ui.book.k - 2 && k < ui.book.k + ui.book.n + 4) img.loading = 'eager'; } }
function go(c, b = 0, resumePage=false) {
  const listening = voice.on && c >= 0 && b !== 'end'; voice.stop(); const change = () => { at.c = c; at.find = ''; render(b); if(resumePage)restoreLeaf(b); if (listening) voice.start(Number(b) || 0); };
  if (ui.book.on) ui.book.animate(c < at.c ? -1 : 1, change); else change();
}

// ---------- the open book ----------
function setPages() {
  root.dataset.pages = prefs.pages;
  if (prefs.pages !== 'book' || !ui.book.layout()) { root.dataset.pages = 'scroll'; ui.book.off(); return; }
  if (at.c >= 0 && at.blocks) at.prints = [...at.blocks.values()].filter(block => block.page).map(block => [block.page, { k: ui.book.pagesOf(block.row)[0] }]);
}
// the page was resized, the look or the text size changed: set it again and keep the place
function relay(b = topBlock()) {
  if(at.find&&focusBlock!==null&&performance.now()<at.landing)b=focusBlock
  const k = ui.book.k, was = ui.book.on; ui.book.stop(ui.book.fits()); setPages();
  if (was && ui.book.on && at.plate?.isConnected && k === at.platePage) {
    ui.book.show(ui.book.pagesOf(at.plate)[0]);
    at.platePage = ui.book.k;
  } else if (at.c >= 0 && b) jump(b, false, true); else if (ui.book.on) ui.book.show(was ? k : 0);
}
function bookPart(k, count) {
  const { data, c, total } = at; if (c < 0) return 0;
  return (data.chapters.slice(0, c).reduce((n, chapter) => n + wordsOf(chapter), 0) + Math.min(1, k / Math.max(1, count)) * wordsOf(data.chapters[c])) / Math.max(1, total);
}
function pageLabel(k, count) {
  const { data, c } = at; if (c < 0) return { end: ui.book.n === 2 && k === 0 };
  let print = '';
  if (at.prints) for (const [page, b] of at.prints) { if (b.k <= k) print = page; else break; }
  return { head: k % 2 || ui.book.n === 1 ? shortChapter(data, c) : data.title, foot: `${k + 1} of ${count}${print ? ' · p. ' + print + (ui.book.n === 1 ? '' : ' in print') : ''}${(k % 2 || ui.book.n === 1) && k < count - 2 ? ' · ' + readingTime(wordsOf(data.chapters[c]) * (1 - k / count)) + ' left' : ''}` };
}
function pageShown() {
  if (!at) return; hideSel(); closeSlip(); track(); markState(); strayed(); nearPictures();
  const { book: pages } = ui; if (at.c >= 0 && at.end && pages.pagesOf(at.end)[0] < pages.k + pages.n) chapterEnd();
}
function chapterEnd() {
  const { slug, c, data } = at;
  store.finishChapter(slug, c, data.chapters.length); // counted quietly: nothing comes up over the page
}
// In the book the notes on a passage are a slip of paper, taken out by its mark in the margin.
let slip = null;
function openSlip(block, mark) {
  if (slip?.block === block) { closeSlip(true); return; } closeSlip();
  slip = { block, mark }; for (const note of block.notes.children) note.open = true;
  ui.slip.replaceChildren(block.notes, button('Put it back', { className: 'rdr-ghost', onclick: () => closeSlip(true) })); ui.slip.hidden = false; mark.setAttribute('aria-expanded', 'true');
  place(ui.slip, mark.getBoundingClientRect()); ui.slip.querySelector('button:last-child').focus({ preventScroll: true });
}
function closeSlip(focus = false) {
  if (!slip) return; const { block, mark } = slip; slip = null; ui.slip.hidden = true; block.row.insertBefore(block.notes, block.text); mark.setAttribute('aria-expanded', 'false'); if (focus) mark.focus({ preventScroll: true });
}

function coverPage() {
  const { data, entry, saved, total } = at;
  const resume = saved && saved.c >= 0 && saved.c < data.chapters.length;
  const done = new Set(saved?.done || []);
  return [
    h('div', { className: 'bk-plate' }, h('div', { className: 'bk-exlibris' }, h('small', { textContent: 'Ex libris' }), h('strong', { textContent: 'Break Thy Rule' }), cover(entry, 'rr-cover-s'), h('span', { textContent: [data.author, data.year].filter(Boolean).join(', ') }))),
    h('header', { className: 'rdr-cover-head' },
      cover(entry, 'rr-cover-xl'),
      h('div', { className: 'rdr-cover-copy' },
        h('p', { className: 'rdr-eyebrow', textContent: [data.area, data.kind].filter(Boolean).join(' · ') }),
        h('h1', { textContent: data.title }),
        h('p', { className: 'rdr-byline', textContent: [data.author, data.year, data.credit].filter(Boolean).join(' · ') }),
        h('p', { className: 'rdr-facts', textContent: `${plural(data.chapters.length, data.outside ? 'part' : 'chapter')} · about ${readingTime(total)} of reading · ${data.outside ? 'the whole text, from ' + data.credit : 'public domain, the whole text'}${data.pics?.length ? ' · ' + plural(data.pics.length, 'picture') : ''}` }),
        h('p', { className: 'rdr-actions' },
          button(resume ? `Continue: ${shortChapter(data, saved.c)}` : 'Start reading', { icon: 'book', className: 'rdr-cta', onclick: () => resume ? go(saved.c, saved.b,true) : go(0) }),
          resume && button('Start over', { className: 'rdr-ghost', onclick: () => go(0) }),
          starButton(data)))),
    h('nav', { className: 'rdr-contents', ariaLabel: 'Contents' }, h('h2', { textContent: 'Contents' }), contentsList(done)),
    h('p', { className: 'rdr-source' },
      data.scan && h('a', { href: 'https://archive.org/details/' + data.scan, target: '_blank', rel: 'noopener', textContent: 'See the original scan ↗' }),
      data.outside ? (!data.scan && data.source && h('a', { href: data.source, target: '_blank', rel: 'noopener', textContent: 'Its page at ' + data.credit + ' ↗' })) : null),
    h('p', { className: 'rdr-fine', textContent: data.slug.startsWith('ll-pg-') ? data.credit : data.outside && !data.ocr ? 'The text comes from ' + data.credit + ', read here in our reader.' : `Scanned text${data.year ? ' (' + data.year + ')' : ''}: expect the odd misread word.` })
  ];
}
// Keep this book in your collection (the Collection tab).
function starButton(data) {
  const record = { slug: data.slug, title: data.title, author: data.author, source: data.outside ? data.credit : 'Read here in full', url: '/archive#read/' + data.slug };
  const control = button('', { icon: 'star', className: 'rdr-ghost rdr-star' });
  const draw = () => { const on = store.starred(record); control.setAttribute('aria-pressed', String(on)); control.querySelector('.rr-btn-label').textContent = on ? 'In your collection' : 'Save to your collection'; };
  control.onclick = () => { const on = store.toggleStar(record); draw(); toast(on ? 'Saved. It is in your Collection tab.' : 'Taken out of your collection.'); };
  draw();
  return control;
}
function contentsList(done = new Set(store.place(at.slug)?.done || [])) {
  const { data, c } = at;
  return h('ol', { className: 'rdr-toc' }, ...data.chapters.map((chapter, index) => h('li', { className: (done.has(index) ? 'is-done ' : '') + (index === c ? 'is-here' : '') },
    h('button', { type: 'button', ariaCurrent: index === c ? 'true' : null, onclick: () => { if (matchMedia('(max-width:900px)').matches) drawer(null); go(index); } },
      h('span', { className: 'rdr-toc-n', textContent: done.has(index) ? '✓' : '' }), h('span', { className: 'rdr-toc-t', textContent: chapter.t }), h('span', { className: 'rdr-toc-m', textContent: readingTime(wordsOf(chapter)) })))));
}

function noteCard(note) {
  const theirs = note.kind === 'reader', quote = theirs ? note.quote : note.q;
  const head = h('summary', {}, h('span', { className: 'rdr-note-kind', textContent: theirs ? note.name : 'Your note' }));
  const body = h('div', { className: 'rdr-note-body' }, quote && h('p', { className: 'rdr-note-quote', textContent: '“' + quote + '”' }), h('p', { textContent: theirs ? note.text || '(no comment)' : note.note }),
    theirs ? h('p', { className: 'rdr-note-src' }, h('a', { href: '#forum', textContent: note.replies ? plural(note.replies, 'reply', 'replies') + ' in the Forum »' : 'Reply in the Forum »' }))
      : h('p', { className: 'rdr-note-src' }, note.pub ? 'Shared with readers · ' : 'Only on this device · ', h('button', { type: 'button', className: 'rdr-link', textContent: 'Edit', onclick: () => noteEditor([{ b: note.b, s: note.s, e: note.e }], note) })));
  const box = h('details', { className: 'rdr-note rdr-note-' + (theirs ? 'reader' : 'mine') }, head, body);
  box.open = wide();
  return box;
}
const wide = () => matchMedia('(min-width:1180px)').matches;

// A tall first letter only where a sentence starts: not for "1.", "(c.)" or a chapter's contents set in capitals.
const plainStart = text => /^[“‘"]?\p{Lu}[\p{L}’]*[ ,]/u.test(text) && (text.slice(0, 44).match(/\p{Lu}/gu) || []).length < 20;
function chapterPage() {
  const { data, c, slug } = at, chapter = data.chapters[c];
  const out = [h('header', { className: 'rdr-chapter-head' }, h('h1', { textContent: chapter.t }))];
  let start = true;
  at.blocks = new Map(); at.captions = new Map(); at.prints = null;
  chapter.b.forEach((block, b) => {
    if (block[0] === 's') return; // the Knowledge Tree's, not the book's
    if (b===0 && block[0]==='h' && block[1]===chapter.t && slug.startsWith('ll-pg-')) return;
    if (block[0] === 'h') { out.push(h('h2', { className: 'rdr-h', data: { b }, textContent: block[1] })); start = true; return; }
    if (block[0] === 'x') return;
    if (block[0] === 'c') { const row = h('p', { className: 'rdr-cap', data: { b }, textContent: block[1] }); at.captions.set(b, row); out.push(row); return; }
    if (block[0] === 'f') { out.push(h('p', { className: 'rdr-fn', data: { b }, textContent: block[1] })); return; }
    if (block[0] === 'n') { out.push(h('details', { className: 'rdr-foot' }, h('summary', { textContent: `Footnotes from the printed pages (${block[1].length})` }), h('ol', {}, ...block[1].map(text => h('li', { textContent: text }))))); return; }
    const notes = h('aside', { className: 'rdr-notes', ariaLabel: 'Notes on this passage' });
    const text = h('p', { textContent: block[1] });
    const tag = h('button', { type: 'button', className: 'bk-tag', title: 'Notes on this passage', ariaLabel: 'Notes on this passage', ariaExpanded: 'false', onclick: event => { event.stopPropagation(); openSlip(at.blocks.get(b), tag); } }, icon('note', 15));
    const row = h('div', { className: 'rdr-blk' + (start ? ' is-start' : '') + (block[3] === 'v' ? ' is-verse' + (chapter.b.slice(0, b).findLast(other => other[0] !== 'x')?.[3] === 'v' && !block[4] ? '' : ' is-verse-1') : '') + (at.blocks.size || !plainStart(block[1]) ? '' : ' is-first'), data: { b } }, tag,
      block[2] && h('span', { className: 'rdr-pg', title: 'Page ' + block[2] + ' of the printed book', textContent: 'p. ' + block[2] }),
      h('button', { type: 'button', className: 'rdr-gut', title: 'Quote, note or highlight this paragraph', ariaLabel: 'Tools for this paragraph', onclick: event => { event.stopPropagation(); const node = text.firstChild; showSel([{ b, s: 0, e: node.length }], row.querySelector('.rdr-gut').getBoundingClientRect()); } }, icon('quote', 15)),
      notes, text);
    start = false; at.blocks.set(b, { row, text, notes, page: block[2], verse: block[3] === 'v' });
    out.push(row);
  });
  // the end of the chapter; the pages simply turn on to the next one, so only Scroll shows these two buttons
  const last = c === data.chapters.length - 1;
  at.end = h('footer', { className: 'rdr-end' },
    h('p', { className: 'rdr-end-mark', ariaHidden: 'true', textContent: '❦' }),
    h('div', { className: 'rdr-turn' },
      c > 0 ? button(shortChapter(data, c - 1), { icon: 'back', className: 'rdr-ghost', title: 'Previous chapter', onclick: () => go(c - 1) }) : button('Cover & contents', { icon: 'back', className: 'rdr-ghost', onclick: () => go(-1) }),
      last ? h('p', { className: 'rdr-finished' }, icon('check', 16), ' The end of the book.') : h('button', { type: 'button', className: 'rdr-cta rdr-next', onclick: () => go(c + 1) }, h('span', {}, h('small', { textContent: 'Next chapter' }), shortChapter(data, c + 1)), icon('next'))));

  out.push(at.end);
  if ('IntersectionObserver' in window) {
    at.endWatch?.disconnect();
    at.endWatch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && at && at.c === c && at.slug === slug && !ui.book.on) chapterEnd();
    }, { root: ui.scroll, threshold: .2 });
    at.endWatch.observe(at.end.querySelector('.rdr-turn'));
  }
  return out;
}
// ---------- place, progress, bookmarks ----------
function topBlock() {
  if (!at?.blocks || at.c < 0) return 0;
  if (ui.book.on) { // the first paragraph that starts on the open pages, else the one that runs through them
    const { k, n } = ui.book; let through = 0;
    for (const [b, { row }] of at.blocks) { const [from, to] = ui.book.pagesOf(row); if (from >= k) return from < k + n ? b : through; if (to >= k) through = b; }
    return through || [...at.blocks.keys()].at(-1) || 0;
  }
  const line = ui.scroll.getBoundingClientRect().top + ui.bar.offsetHeight + 24;
  for (const [b, { row }] of at.blocks) if (row.getBoundingClientRect().bottom > line) return b;
  return [...at.blocks.keys()].at(-1) || 0;
}
// A long paragraph can span multiple leaves. Use a leaf only when layout and block still match.
const leafLayout=()=>[innerWidth,innerHeight,prefs.size,lookNow(),ui.book.n,ui.book.count].join('/')
function rememberLeaf(){
 if(!at||at.c<0||root.hidden)return
 clearTimeout(saveTimer)
 const b=topBlock()
 store.setPlace(at.slug,at.c,b,at.data.chapters.length)
 try{localStorage.setItem('btr-leaf-'+at.slug,JSON.stringify(ui.book.on?{layout:leafLayout(),c:at.c,b,k:ui.book.k}:null))}catch{}
 if(at.data.outside)store.nameBook(at.slug,at.data)
}
function restoreLeaf(b){
 if(!ui.book.on)return
 try{
  const leaf=JSON.parse(localStorage.getItem('btr-leaf-'+at.slug))
  if(leaf?.layout===leafLayout()&&leaf.c===at.c&&leaf.b===b&&Number.isInteger(leaf.k))ui.book.show(leaf.k)
 }catch{}
}
addEventListener('pagehide',rememberLeaf)
let saveTimer = 0;
function track() {
  if (!at) return;
  const { data, c, total } = at;
  const before = c < 0 ? 0 : data.chapters.slice(0, c).reduce((n, ch) => n + wordsOf(ch), 0);
  const span = ui.scroll.scrollHeight - ui.scroll.clientHeight, part = ui.book.on ? ui.book.k / Math.max(1, ui.book.count - ui.book.n) : span > 0 ? ui.scroll.scrollTop / span : 0;
  const done = c < 0 ? 0 : Math.round((before + Math.min(1, part) * wordsOf(data.chapters[c])) / Math.max(1, total) * 100);
  ui.progress.style.width = done + '%';
  ui.progress.parentElement.setAttribute('aria-valuenow', String(done));
  ui.progress.parentElement.title = c < 0 ? 'Not started' : `${done}% of the book`;
  if (c < 0) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { if (at && at.c === c) { rememberLeaf(); markState(); } }, 500);
}
function markState() {
  if (!at) return;
  const on = at.c >= 0 && marksHere().some(mark => mark.b === topBlock());
  ui.mark.setAttribute('aria-pressed', String(on)); ui.book.ribbon.hidden = !on;
  ui.mark.disabled = at.c < 0;
  ui.mark.title = on ? 'Remove this bookmark (B)' : 'Bookmark this place (B)';
}
function bookmark() {
  if (!at || at.c < 0) return;
  const b = topBlock(), text = at.data.chapters[at.c].b[b]?.[1] || '';
  const added = store.toggleMark(at.slug, at.c, marksHere().find(mark => mark.b === b)?.was ?? b, text);
  toast(added ? 'Bookmarked. Find it under Notes.' : 'Bookmark removed.');
  markState();
}
function randomPage() {
  if (!at) return;
  const spot = anyPage(at.data, at.c >= 0 ? { c: at.c, b: topBlock() } : null), page = pageAt(at.data.chapters[spot.c], spot.b);
  go(spot.c, spot.b);
  toast(page ? 'Page ' + page : shortChapter(at.data, spot.c));
}
function jump(b, flash = false, quick = false) {
  const [now, into] = placeNow(at.data.chapters[at.c], b); b = now;
  const target = at.blocks?.get(b) || [...(at.blocks || [])].find(([key]) => key >= b)?.[1];
  if (!target) return;
  if (ui.book.on) { const word = at.find && findIn(Number(target.row.dataset.b))[0]?.getClientRects()[0]; const spot = word || into && rangeIn(b, into, into + 1)?.getClientRects()[0]; ui.book.goTo(spot ? ui.book.columnAt(spot.left) : ui.book.pagesOf(target.row)[0], quick); if (quick) ui.book.show(ui.book.k); }
  else ui.scroll.scrollTop = !flash && target === at.blocks.values().next().value ? 0 : Math.max(0, target.row.offsetTop - ui.bar.offsetHeight - 28);
  if (flash) { target.row.classList.remove('is-flash'); void target.row.offsetWidth; target.row.classList.add('is-flash'); }
  if (at.find) paint();
}

// ---------- highlights (CSS Custom Highlight API; a side rule on the paragraph where it is missing) ----------
function rangeIn(b, s, e, node = at.blocks.get(b)?.text.firstChild) {
  if (!node) return null;
  const range = document.createRange();
  range.setStart(node, Math.max(0, Math.min(s, node.length))); range.setEnd(node, Math.max(0, Math.min(e, node.length)));
  return range;
}
function paint() {
  if (!at?.blocks) return;
  const mine = mineHere();
  for (const { row } of at.blocks.values()) row.classList.remove('has-hl');
  for (const { notes } of at.blocks.values()) notes.querySelectorAll('.rdr-note-mine').forEach(node => node.remove());
  for (const item of mine) {
    const block = at.blocks.get(item.b);
    if (!block) continue;
    block.row.classList.add('has-hl');
    if (item.note) block.notes.append(noteCard(item));
  }
  lights();
}
const mineHere = () => store.highlights(at.slug, at.c).map(item => markNow(at.data.chapters[at.c], item)), marksHere = () => store.marks(at.slug).filter(mark => mark.c === at.c).map(mark => ({ ...mark, was: mark.b, b: placeNow(at.data.chapters[at.c], mark.b)[0] }));
function findIn(b, node) {
  if(focusBlock!==null&&b!==focusBlock)return []
  const term = at.find.replace(/^"|"$/g, '').toLowerCase(), lower = (at.blocks.get(b)?.text.textContent || '').toLowerCase(), out = []; if (!term.length) return out;
  for (let from = lower.indexOf(term); from >= 0 && out.length < 400; from = lower.indexOf(term, from + term.length)) { const range = rangeIn(b, from, from + term.length, node); if (range) out.push(range); }
  return out;
}
// Colour the marks on the text, and on the copies of it that lie on a page being turned.
function lights() {
  if (!canPaint || !at?.blocks || at.c < 0) return;
  sayLight(); const mine = mineHere(), found = [], ranges = mine.map(item => rangeIn(item.b, item.s, item.e)).filter(Boolean);
  if (at.find) for (const b of at.blocks.keys()) if (found.length < 400) found.push(...findIn(b));
  for (const row of ui.book.el.querySelectorAll('.bk-face .rdr-blk')) { const b = Number(row.dataset.b), node = row.querySelector(':scope>p')?.firstChild; if (!node || node.data !== at.blocks.get(b)?.text.firstChild?.data) continue; for (const item of mine) if (item.b === b) ranges.push(rangeIn(b, item.s, item.e, node)); if (at.find) found.push(...findIn(b, node)); }
  CSS.highlights.set('rdr-hl', new Highlight(...ranges)); CSS.highlights.set('rdr-find', new Highlight(...found));
}
async function loadShared() {
  if(document.body.classList.contains('ko-library'))return;
  const { slug, c } = at;
  let notes = [];
  try { notes = await notesFor(slug, c); } catch {}
  if (!at || at.slug !== slug || at.c !== c || !notes.length) return;
  at.public = notes;
  // a note you shared yourself already shows as yours
  const own = new Set(store.highlights(slug, c).filter(item => item.pub).map(item => item.b + '\n' + item.note));
  for (const note of notes) { const block = at.blocks.get(placeNow(at.data.chapters[c], note.b)[0]); if (block && !own.has(note.b + '\n' + note.text) && !block.notes.querySelector(`[data-id="${note.id}"]`)) { const card = noteCard({ kind: 'reader', ...note }); card.dataset.id = note.id; block.notes.append(card); block.row.classList.add('has-shared'); } }
}

// ---------- the passage toolbar ----------
function selectionParts() {
  const selection = getSelection();
  if (!selection.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (!ui.page.contains(range.commonAncestorContainer)) return null;
  const parts = [];
  for (const [b, { text }] of at.blocks || []) {
    const node = text.firstChild;
    if (!node || !range.intersectsNode(node)) continue;
    const s = range.startContainer === node ? range.startOffset : 0, e = range.endContainer === node ? range.endOffset : node.length;
    const raw = node.data.slice(s, e), lead = raw.length - raw.trimStart().length, tail = raw.length - raw.trimEnd().length;
    if (e - tail > s + lead) parts.push({ b, s: s + lead, e: e - tail });
  }
  return parts.length ? { parts, rect: range.getBoundingClientRect() } : null;
}
const partsText = parts => parts.map(part => at.blocks.get(part.b).text.firstChild.data.slice(part.s, part.e)).join(' ').replace(/\s+/g, ' ').trim();
function fromSelection(event) {
  if (!at || at.c < 0 || event.target.closest?.('.rdr-sel,.rdr-pop,.rdr-gut,.bk-tag,.rdr-notes')) return;
  const picked = selectionParts();
  if (picked) showSel(picked.parts, picked.rect);
}
function pageClick(event) {
  if (!at || at.c < 0 || !getSelection().isCollapsed) return;
  const row = event.target.closest('.rdr-blk');
  if (!row || event.target.closest('.rdr-notes,.rdr-gut,button,a')) return;
  // a tap on a highlight you made brings its tools back
  const b = Number(row.dataset.b), spot = document.caretPositionFromPoint?.(event.clientX, event.clientY) || (r => r && { offsetNode: r.startContainer, offset: r.startOffset })(document.caretRangeFromPoint?.(event.clientX, event.clientY));
  if(root.classList.contains('word-mode')&&spot?.offsetNode===at.blocks.get(b)?.text.firstChild){
   const text=spot.offsetNode.data
   for(const m of text.matchAll(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)){
    if(spot.offset>=m.index&&spot.offset<=m.index+m[0].length){
     focusBlock=b;at.find=m[0];paint();exploreTerm(m[0],b);return
    }
   }
  }
  const hit = spot && spot.offsetNode === at.blocks.get(b)?.text.firstChild && mineHere().find(item => item.b === b && spot.offset >= item.s && spot.offset <= item.e);
  if (!hit && voice.on && spot?.offsetNode === at.blocks.get(b)?.text.firstChild) { voice.from(b, spot.offset); return; }
  if (hit) { const range = rangeIn(b, hit.s, hit.e); showSel([{ b, s: hit.s, e: hit.e }], range.getBoundingClientRect(), hit); return; }
  // on touch screens a tap shows the paragraph's tools button
  if (matchMedia('(hover:none)').matches) { for (const { row: other } of at.blocks.values()) other.classList.toggle('is-picked', other === row && !row.classList.contains('is-picked')); }
}
function hideSel() { if (ui.sel) ui.sel.hidden = true; }
function showSel(parts, rect, existing = null) {
  const text = partsText(parts);
  const done = () => { hideSel(); getSelection().removeAllRanges(); };
  const cite = () => { const page = pageAt(at.data.chapters[at.c], parts[0].b); return `${at.data.author}, ${at.data.title}${at.data.year ? ' (' + at.data.year + ')' : ''}, ${at.data.chapters[at.c].t}${page ? ', p. ' + page : ''}`; };
  ui.sel.replaceChildren(
    button('Explore', {icon:'search',className:'rdr-sel-btn rdr-explore',onclick:()=>{done();exploreTerm(text,parts[0].b)}}),
    existing ? button('Remove', { icon: 'trash', className: 'rdr-sel-btn', onclick: () => { store.dropHighlight(existing.id); done(); toast('Highlight removed.'); } })
      : button('Highlight', { icon: 'pen', className: 'rdr-sel-btn', onclick: () => { keep(parts); done(); } }),
    button(existing?.note ? 'Edit note' : 'Note', { icon: 'note', className: 'rdr-sel-btn', onclick: () => { hideSel(); noteEditor(parts, existing, rect); } }),
    button('Listen', { icon: 'voice', className: 'rdr-sel-btn', title: 'Read aloud from here', onclick: () => { done(); voice.from(parts[0].b, parts[0].s); } }),
    (!at.data.outside||at.slug.startsWith('ll-pg-')) && button('Project', { icon:'book', className:'rdr-sel-btn', onclick:()=>{const b=parts[0].b;toast(saveRef(reference(at.data,at.c,b,text,pageAt(at.data.chapters[at.c],b))));done()} }),
    button('Quote card', { icon: 'image', className: 'rdr-sel-btn', onclick: () => { done(); quote(text, parts[0].b); } }),
    button('Copy', { icon: 'copy', className: 'rdr-sel-btn', onclick: async () => { try { await navigator.clipboard.writeText(`“${text}”\n— ${cite()}\nhttps://breakthyrule.com/archive#read/${at.slug}/${at.c + 1}/b${parts[0].b}`); toast('Copied with its source.'); } catch { toast('Copying is blocked in this browser.'); } done(); } }));
  const extra=[...ui.sel.children].slice(3)
  const more=button('More',{className:'rdr-sel-btn',onclick:()=>{more.remove();ui.sel.append(...extra);place(ui.sel,rect)}})
  extra.forEach(n=>n.remove());ui.sel.append(more)
  ui.sel.hidden = false;
  place(ui.sel, rect);
  if (!matchMedia('(hover:none)').matches && document.activeElement?.closest?.('.rdr-gut')) ui.sel.querySelector('button').focus();
}
function place(box, rect) {
  const bounds = root.getBoundingClientRect(), width = box.offsetWidth, height = box.offsetHeight, touch = matchMedia('(hover:none)').matches;
  let top = touch ? rect.bottom + 12 : rect.top - height - 10;
  if (top < ui.bar.offsetHeight + 6) top = rect.bottom + 12;
  if (top + height > bounds.height - 8) top = Math.max(ui.bar.offsetHeight + 6, rect.top - height - 10);
  box.style.top = Math.round(top) + 'px';
  box.style.left = Math.round(Math.max(8, Math.min(bounds.width - width - 8, rect.left + rect.width / 2 - width / 2))) + 'px';
}
function keep(parts, extra = {}) {
  const made = [];
  for (const part of parts) {
    // one highlight per stretch: a new one swallows any it overlaps
    for (const old of mineHere()) if (old.b === part.b && old.s < part.e && old.e > part.s && !old.note) store.dropHighlight(old.id);
    made.push(store.addHighlight({ slug: at.slug, c: at.c, b: part.b, s: part.s, e: part.e, q: at.blocks.get(part.b).text.firstChild.data.slice(part.s, part.e).slice(0, 300), ...extra }));
  }
  return made;
}
function noteEditor(parts, existing = null, rect = null) {
  closeSlip();
  const text = partsText(parts), part = parts[0];
  const area = h('textarea', { rows: 4, maxLength: 1200, placeholder: 'What did you notice here?', value: existing?.note || '' });
  const name = h('input', { type: 'text', maxLength: 40, placeholder: 'A name to sign with', value: store.readerName(), autocomplete: 'nickname' });
  const share = h('input', { type: 'checkbox', checked: false });
  const status = h('p', { className: 'rdr-pop-status', role: 'status' });
  const nameRow = h('label', { className: 'rdr-pop-name', hidden: true }, h('span', { textContent: 'Signed' }), name);
  share.onchange = () => { nameRow.hidden = !share.checked; save.querySelector('span').textContent = share.checked ? 'Save and share' : 'Save note'; if (share.checked && !name.value) name.focus(); };
  const save = button('Save note', { className: 'rdr-cta', onclick: async () => {
    const note = area.value.trim();
    if (!note) { status.textContent = 'Write a note first.'; area.focus(); return; }
    save.disabled = true;
    let pub = existing?.pub || false;
    if (share.checked) {
      status.textContent = 'Sharing with readers…';
      const signed = store.setReaderName(name.value);
      try { await shareNote({ slug: at.slug, c: at.c, b: part.b, quote: text, note, title: at.data.title, chapter: 'ch. ' + (at.c + 1), page: pageAt(at.data.chapters[at.c], part.b) }, signed); pub = true; }
      catch (error) { status.textContent = (error.message || 'The Forum could not be reached.') + ' Your note is saved on this device.'; }
    }
    if (existing) store.editHighlight(existing.id, { note, pub }); else keep([part], { note, pub });
    save.disabled = false;
    if (share.checked && !pub) return;
    ui.pop.hidden = true; getSelection().removeAllRanges();
    toast(pub && share.checked ? 'Note shared in the Forum’s Reading room and kept beside the page.' : 'Note kept beside the page.');
    if (pub) loadShared();
  } });
  ui.pop.replaceChildren(
    h('p', { className: 'rdr-pop-quote', textContent: '“' + (text.length > 180 ? text.slice(0, 178).replace(/\s+\S*$/, '') + '…' : text) + '”' }),
    h('label', { className: 'rr-sr', for: 'rdr-note-text', textContent: 'Your note' }), Object.assign(area, { id: 'rdr-note-text' }),
    !existing?.pub && h('label', { className: 'rdr-pop-share' }, share, h('span', {}, h('strong', { textContent: 'Share with other readers' }), ' Posts to the Forum’s Reading room and shows beside this page for everyone.')),
    nameRow, status,
    h('div', { className: 'rdr-pop-actions' }, existing?.note && button('Delete note', { className: 'rdr-ghost', onclick: () => { store.editHighlight(existing.id, { note: '' }); ui.pop.hidden = true; toast('Note deleted. The highlight stays.'); } }), button('Cancel', { className: 'rdr-ghost', onclick: () => { ui.pop.hidden = true; } }), save));
  ui.pop.hidden = false;
  place(ui.pop, rect || at.blocks.get(part.b).row.getBoundingClientRect());
  area.focus();
}
async function quote(text, b) {
  const { openQuoteCard } = await import('/site/quote-card.mjs?v=rrd19adb065e');
  store.count('cards');
  const { data, c, slug } = at;
  openQuoteCard({ quote: text, title: data.title, author: data.author, year: data.year, page: pageAt(data.chapters[c], b), look: lookNow(), link: `https://breakthyrule.com/archive#read/${slug}/${c + 1}/b${b}` });
}

// ---------- the side panel: contents, search, notes, text ----------
function drawer(mode, keepOpen = false) {
  if(mode)ui.drawer.dataset.size='61'
  if(mode!=='scan')ui.drawerBody.querySelector('iframe')?.remove()
  if (!mode || (!keepOpen && !ui.drawer.hidden && ui.drawer.dataset.mode === mode)) { ui.drawer.hidden = true; root.classList.remove('has-drawer'); return; }
  if (!at) return;
  ui.drawerBody.scrollTop=0;ui.drawer.dataset.mode = mode; ui.drawer.hidden = false; root.classList.add('has-drawer');
  const titles = { companion:'Notes, art & links',tools:'Reading tools',sources:'Related sources', contents: 'Contents', search: 'Search this book', notes: 'Your marks', type: 'Look & text', voice: 'Voice' };
  ui.drawerTitle.textContent = titles[mode];
  if (mode === 'contents') ui.drawerBody.replaceChildren(button('Cover & about the book', { className: 'rdr-ghost rdr-wide', onclick: () => { drawer(null); go(-1); } }), contentsList());
  else if(mode==='tools')ui.drawerBody.replaceChildren(researchButton(),button('Text & appearance',{className:'rdr-ghost rdr-wide',onclick:()=>drawer('type')}),button('Notes & bookmarks',{className:'rdr-ghost rdr-wide',onclick:()=>drawer('notes')}),...[ui.listen,ui.mark].map(control=>
    button(control===ui.listen?(voice.on?'Stop listening':'Listen'):control.title.replace(/ \([A-Z]\)$/,''),{className:'rdr-ghost rdr-wide',onclick:()=>{drawer(null);control.click()}})))
  else if(mode==='companion')companion(ui.drawerBody,at,(...args)=>{drawer(null);openFromPage(...args)},new Set(trip?.seen))
  else if(mode==='sources')sourcesPanel();
  else if (mode === 'search') searchPanel();
  else if (mode === 'notes') notesPanel();
  else if (mode === 'voice') voice.panel(ui.drawerBody);
  else typePanel();
  if (!keepOpen) (ui.drawerBody.querySelector('input,[aria-current],button') || ui.drawer.querySelector('button')).focus({ preventScroll: true });
  if (mode === 'contents') ui.drawerBody.querySelector('.is-here')?.scrollIntoView({ block: 'center' });
}
function retrace(){
 if(!trail.length)return close()
 rememberLeaf();drawer(null);history.back()
}
function researchPane(mode,label){
 ui.drawer.dataset.size=['map','scan'].includes(mode)?'92':'61'
 ui.drawer.hidden=false;root.classList.add('has-drawer')
 ui.drawer.dataset.mode=mode;ui.drawerTitle.textContent=label
 ui.drawerBody.replaceChildren()
 ui.drawerBody.scrollTop=0
}
function follow(slug,c,b,options){
 drawer(null)
 if(slug===at.slug&&(!options.via||c===at.c&&b===topBlock())){
  at.find=options.find||'';focusBlock=b;at.c=c;render(b);return
 }
 return openFromPage(slug,c,b,options)
}
function trailList(){
 const group=element('details',null,'ll-trail')
 const steps=journeys().find(t=>t.id===trip?.id)?.steps||[]
 group.append(element('summary',[trip?.subject||'Reading trail',steps.length+' books'].join(' · ')))
 for(const s of steps){
  const link=action([s.via&&s.via!==trip?.subject?'“'+s.via+'”':'',s.title].filter(Boolean).join(' → '),()=>follow(s.slug,s.c,s.b,{find:s.find,via:s.via,subject:trip?.subject}))
  if(s.slug===at.slug)link.setAttribute('aria-current','step')
  group.append(link)
 }
 group.append(action('Research map',showMap))
 return group
}
function exploreTerm(q,b=topBlock(),back=()=>drawer('sources',true)){
 const context=at.data.chapters[at.c]?.b[b]?.[1]||''
 researchPane('explore','Explore')
 if(q)ui.drawer.dataset.size='92'
 queryBox(ui.drawerBody,q,follow,{context:String(context),seen:trip?.seen||[at.slug],origin:at.data.title,back,subject:trip?.subject})
 if(trip)ui.drawerBody.append(trailList())
}
function showMap(){
 researchPane('map','Research map')
 const subject=trip?.subject||''
 const steps=journeys().find(t=>t.id===trip?.id)?.steps||[{slug:at.slug,c:at.c,b:topBlock(),title:at.data.title}]
 mapView(ui.drawerBody,{subject,steps,current:at.slug,open:follow,search:q=>exploreTerm(q,topBlock(),showMap),
  near:adjacent[subject]||[],topic:name=>showBranch(name),back:()=>drawer('sources',true),
  save:()=>{const d=desk();return pinMap(subject,steps,d.projects[d.current],()=>writeDesk(d))}})
}
function showBranch(name){
 researchPane('branch',name)

 mapView(ui.drawerBody,{subject:name,steps:[],open:(s,c,b,o)=>follow(s,c,b,{...o,via:name}),
  search:q=>exploreTerm(q),back:showMap})
}
function scanPanel(b){
 const d=at.data,ch=d.chapters[at.c],page=ch?pageAt(ch,b):''
 const x=reference(d,at.c,b,ch?.b[b]?.[1]||'',page)
 researchPane('scan','Original scan')
 const panel=element('section',null,'atlas'),link=element('a','Internet Archive ↗')
 link.href=scanURL(x);link.target='_blank';link.rel='noopener'
 const frame=element('iframe')
 frame.title=d.title+' · '+page;frame.src=scanURL(x,true)
 const flag=action('Flag transcription',()=>{flag.textContent=request(d.title+' · '+(x.heading||'')+' · '+(page?'p. '+page:'block '+b)+' · '+String(x.text).slice(0,110))?'Flagged locally':'Storage unavailable'})
 panel.append(action('← Sources',()=>drawer('sources',true)),element('p',[d.title,d.year,page?'Printed p. '+page:'Page number unavailable'].filter(Boolean).join(' · ')),link,element('small','OCR transcription · nearest page marker'),element('blockquote',String(x.text)),frame,flag)
 const pages=element('div',null,'at-actions')
 if(/^\d+$/.test(String(page))){
  let n=Number(page)
  const counter=element('span','p. '+n)
  function shift(delta){
   n=Math.max(1,n+delta);counter.textContent='p. '+n
   const next={...x,page:n}
   link.href=scanURL(next);frame.src=scanURL(next,true)
  }
  pages.append(action('← Page',()=>shift(-1)),counter,action('Page →',()=>shift(1)))
  frame.before(pages)
 }
 ui.drawerBody.append(panel)
}
import {companion} from './orchard/companion.mjs'
function researchButton(){if(!globalThis.llVolumes)return document.createTextNode('');return action('Notes, art & links',()=>drawer('companion'))}
function sourcesPanel(){
 const {slug,c,list,data}=at
 const subject=trip?.subject||''
 const focused=at.find&&focusBlock!=null&&at.blocks?.get(focusBlock)
 const visible=focused&&(ui.book.on?(()=>{
   const [a,z]=ui.book.pagesOf(focused.row)
   return a<ui.book.k+ui.book.n&&z>=ui.book.k
 })():focused.row.getBoundingClientRect().bottom>0&&focused.row.getBoundingClientRect().top<innerHeight)
 const start=visible?focusBlock:topBlock()
 let anchor=start,refs=onward({slug,c,b:start,seen:trip?.seen,literal:!!subject})
 const original=subject?onward({slug,c,b:start,subject,seen:trip?.seen}):[]
 if(!refs.length&&at.blocks){
  // A spread may contain several paragraphs. Only inspect visible rows.
  for(const [b,{row}] of at.blocks){
   if(b<start)continue
   if(ui.book.on?ui.book.pagesOf(row)[0]>=ui.book.k+ui.book.n:row.getBoundingClientRect().top>=innerHeight)break
   refs=onward({slug,c,b,seen:trip?.seen,literal:!!subject})
   if(refs.length){anchor=b;break}
  }
 }
 let nearby=false
 if(!refs.length&&!original.length&&c>=0){
  for(const offset of [1,-1,2,-2,3,-3]){
   const b=start+offset
   if(data.chapters[c]?.b[b]?.[0]!=='p')continue
   refs=onward({slug,c,b,seen:trip?.seen,literal:!!subject})
   if(refs.length){anchor=b;nearby=true;break}
  }
 }
 const source=String(data.chapters[c]?.b[anchor]?.[1]||'')
 const controls=element('div',null,'atlas at-actions')
 controls.append(researchButton(),action('Explore',()=>exploreTerm('',start)),action('Map',showMap))
 if(slug.startsWith('ll-pg-'))controls.append(h('a',{href:data.source,textContent:data.credit.split(' · ')[0]+' ↗',target:'_blank',rel:'noopener'}))
 if(data.scan)controls.append(action('Scan',()=>scanPanel(start)))
 if(c>=0&&data.chapters[c].b[start]?.[0]==='p')controls.append(action('Pin',e=>{
  const x=reference(data,c,start,data.chapters[c].b[start][1],pageAt(data.chapters[c],start))
  e.currentTarget.textContent=saveRef({...x,topic:subject,find:visible?at.find:''})
 }))
 const items=[controls]
 if(nearby)items.push(element('h3','Nearby passage','rdr-thread'),element('blockquote',excerpt(source,refs[0][4]||''),'rdr-fine'),action('Read nearby passage',()=>{drawer(null);jump(anchor,true)}))
 const d=desk(),project=d.projects[d.current],pins=project.items.filter(x=>x.slug!==slug)
 if(pins.length){
  const tabs=element('details',null,'atlas')
  tabs.append(element('summary',project.name+' · '+pins.length+' pinned'))
  for(const x of pins){
   const tab=action('',()=>follow(x.slug,x.c,x.b,{find:x.find||'',via:x.find||''}))
   tab.append(element('b',x.title),element('small',x.heading+(x.page?' · p. '+x.page:'')))
   tabs.append(tab)
  }
  items.push(tabs)
 }
 const via=journeys().find(t=>t.id===trip?.id)?.steps.find(s=>s.slug===slug)?.via
 if(via&&via!==subject)items.push(action('Explore “'+via+'”',()=>exploreTerm(via,start)))
 if(trip)items.push(trailList())
 if(trail.length)items.push(button('← '+trail.at(-1).title,{className:'rdr-ghost rdr-wide',onclick:retrace}))
 const sections=subject?[[subject,original],['This passage',refs.filter(r=>!original.some(o=>o[0]===r[0]))]]:[['This passage',refs]]
 for(const [section,rows] of sections){
 if(!nearby&&section!==subject&&rows.length)items.push(element('h3',section,'rdr-thread'))
 for(const [next,n,b,label,find=''] of rows){
  const entry=list.find(e=>e.slug===next)
  if(!entry)continue
  const target=h('button',{type:'button',className:'rdr-source-choice'+(subject&&section!==subject?' rdr-passage-link':''),onclick:()=>{
   openFromPage(next,n,b,{find,subject,via:section===subject?subject:find})
  }},cover(entry,'rr-cover-s'),h('span',{},h('small',{textContent:entry.chapters[n]}),h('strong',{textContent:entry.title}),h('small',{textContent:[entry.author,entry.year].filter(Boolean).join(' · ')})))
  const preview=h('span',{className:'rdr-cross-preview'})
  const relation=element('small',label,'rdr-relation')
  target.append(relation,preview)
  book(next).then(other=>{
   const passage=other.chapters[n]?.b[b]
   if(passage?.[0]!=='p'||!target.isConnected)return
   const year=other.year&&data.year?Number(other.year)-Number(data.year):null
   relation.textContent=[section===subject?'Subject · '+(find||subject):bridge(source,passage[1],label),year<0?'Earlier publication':year>0?'Later publication':''].filter(Boolean).join(' · ')
   const common=label.split(' · ').find(w=>source.toLowerCase().includes(w.toLowerCase())&&passage[1].toLowerCase().includes(w.toLowerCase()))
   {
    const evidence=element('details',null,'atlas source-evidence')
    evidence.append(element('summary','Compare passages'),element('small',[data.title,data.year,pageAt(data.chapters[c],anchor)].filter(Boolean).join(' · ')),element('p',excerpt(source,common||at.find)),element('small',[other.title,other.year,pageAt(other.chapters[n],b)].filter(Boolean).join(' · ')),element('p',excerpt(passage[1],common||find)))
    evidence.append(action('Side by side',()=>parallel([[data,c,anchor],[other,n,b]],[common])))
    target.after(evidence)
   }
   const offset=Math.max(0,passage[1].toLowerCase().indexOf(find.toLowerCase())-68)
   const s=offset?'…'+passage[1].slice(passage[1].lastIndexOf(' ',offset)+1):passage[1],cut=s.length>210?s.lastIndexOf(' ',210):s.length
   preview.textContent=cut>0&&cut<s.length?s.slice(0,cut)+'…':s
  }).catch(()=>{})
  items.push(target)
 }
 }
 const tags=element('section',null,'atlas at-actions')
 for(const name of [...new Set([...entities(source).map(a=>a.name),...(globalThis.llSpans?.[slug]||[]).filter(t=>source.includes(t))])].slice(0,8))tags.append(action(name,()=>exploreTerm(name,anchor)))
 if(tags.childElementCount)items.push(element('h3','In this passage','rdr-thread'),tags)
 if(!original.length&&!refs.length)items.push(element('p','No further indexed matches.','rdr-fine'))
 if(subject&&adjacent[subject]?.length){
  const links=element('div',null,'atlas at-actions')
  for(const name of adjacent[subject])links.append(action(name,()=>showBranch(name)))
  items.push(element('h3','Related subjects','rdr-thread'),links)
 }
 if(!subject)items.push(button('Random page',{icon:'dice',className:'rdr-ghost rdr-wide',onclick:()=>{drawer(null);randomPage()}}))
 if(trail.length)items.push(button('Close all books',{className:'rdr-ghost rdr-wide',onclick:close}))
 ui.drawerBody.replaceChildren(...items)
}
function searchPanel() {
  const input = h('input', { type: 'search', placeholder: 'A word or "an exact phrase"', maxLength: 80, value: at.find || '', ariaLabel: 'Search this book' });
  const status = h('p', { className: 'rdr-fine', role: 'status' }), list = h('ol', { className: 'rdr-hits' });
  const run = () => {
    const query = input.value.trim();
    if (query.length < 2) { list.replaceChildren(); status.textContent = query ? 'Type at least two letters.' : ''; return; }
    const hits = searchBook(at.data, query, 120);
    status.textContent = hits.length ? `${hits.length >= 120 ? 'First 120' : hits.length} ${hits.length === 1 ? 'passage' : 'passages'}` : 'Nothing in this book. Try another word, or search every book from the Read tab.';
    list.replaceChildren(...hits.map(hit => {
      const text = at.data.chapters[hit.c].b[hit.b][1], cut = snippet(text, hit.at, hit.length, 120);
      return h('li', {}, h('button', { type: 'button', onclick: () => { if (matchMedia('(max-width:900px)').matches) drawer(null); focusBlock=hit.b;at.find = query; if (hit.c === at.c) jump(hit.b, true); else { at.c = hit.c; render(hit.b); } } },
        h('span', { className: 'rdr-hit-where', textContent: `${at.data.chapters[hit.c].t}${pageAt(at.data.chapters[hit.c], hit.b) ? ' · p. ' + pageAt(at.data.chapters[hit.c], hit.b) : ''}` }), h('span', {}, cut.before, h('mark', { textContent: cut.hit }), cut.after)));
    }));
  };
  let timer = 0;
  input.oninput = () => { clearTimeout(timer); timer = setTimeout(run, 180); };
  ui.drawerBody.replaceChildren(input, status, list);
  if (input.value) run();
}
function notesPanel() {
  const { slug, data } = at, marks = store.marks(slug).sort((a, b) => a.c - b.c || a.b - b.b), lights = store.highlights(slug).sort((a, b) => a.c - b.c || a.b - b.b);
  const jumpTo = item => () => { if (matchMedia('(max-width:900px)').matches) drawer(null); if (item.c === at.c) jump(item.b, true); else { at.c = item.c; render(item.b); } };
  const where = item => `${data.chapters[item.c]?.t||''}${pageAt(data.chapters[item.c], item.b) ? ' · p. ' + pageAt(data.chapters[item.c], item.b) : ''}`;
  const row = (item, body, remove) => h('li', {}, h('button', { type: 'button', className: 'rdr-mark-go', onclick: jumpTo(item) }, h('span', { className: 'rdr-hit-where', textContent: where(item) }), body), button('Remove', { icon: 'trash', className: 'rr-icon-btn', hideLabel: true, onclick: () => { remove(); notesPanel(); } }));
  ui.drawerBody.replaceChildren(
    h('a',{href:'/knowledge/#projects',className:'rdr-ghost',textContent:'Projects · '+desk().projects[desk().current].name,onclick:e=>{
      if(document.getElementById('research')){e.preventDefault();close();setTimeout(()=>document.dispatchEvent(new Event('btr:projects')),120)}
    }}),
    h('h3', { textContent: `Bookmarks (${marks.length})` }),
    marks.length ? h('ul', { className: 'rdr-marks' }, ...marks.map(mark => row(mark, h('span', { textContent: mark.q + '…' }), () => store.toggleMark(slug, mark.c, mark.b, '')))) : h('p', { className: 'rdr-fine', textContent: 'None yet. The bookmark button keeps the place at the top of the page.' }),
    h('h3', { textContent: `Highlights & notes (${lights.length})` }),
    lights.length ? h('ul', { className: 'rdr-marks' }, ...lights.map(item => row(item, h('span', {}, h('span', { className: 'rdr-mark-q', textContent: '“' + item.q + (item.e - item.s > 300 ? '…' : '') + '”' }), item.note && h('span', { className: 'rdr-mark-note', textContent: item.note })), () => store.dropHighlight(item.id)))) : h('p', { className: 'rdr-fine', textContent: 'Select any words in the text to highlight them, add a note or make a quote card.' }),
    h('p', { className: 'rdr-fine', textContent: 'Kept in this browser. Notes you share also live in the Forum.' }));
}
function typePanel() {
  const looks = h('div', { className: 'rdr-looks', role: 'radiogroup', ariaLabel: 'Look' }, ...LOOKS.map(([id, label]) => {
    const b = h('button', { type: 'button', role: 'radio', className: 'rdr-look', data: { look: id }, ariaChecked: String(lookNow() === id), onclick: () => { prefs.look = id; savePrefs(); const b = topBlock(); applyLook(); relay(b); typePanel(); ui.drawerBody.querySelector(`[data-look="${id}"]`).focus(); } }, h('span', { className: 'rdr-look-swatch', textContent: 'Aa' }), h('span', { textContent: label }));
    return b;
  }));
  const size = delta => () => { prefs.size = Math.max(0, Math.min(SIZES.length - 1, prefs.size + delta)); savePrefs(); const b = topBlock(); applyLook(); relay(b); typePanel(); };
  const pages = h('div', { className: 'rdr-looks', role: 'radiogroup', ariaLabel: 'Pages' }, ...[['book', 'Open book', 'book'], ['scroll', 'Scroll', 'list']].map(([id, label, glyph]) => h('button', { type: 'button', role: 'radio', className: 'rdr-look', data: { way: id }, ariaChecked: String(prefs.pages === id), onclick: () => { const b = topBlock(); prefs.pages = id; savePrefs(); applyLook(); relay(b); typePanel(); ui.drawerBody.querySelector(`[data-way="${id}"]`).focus(); } }, icon(glyph, 22), h('span', { textContent: label }))));
  ui.drawerBody.replaceChildren(
    h('h3', { textContent: 'Pages' }), pages, ...(prefs.pages === 'book' && !ui.book.on ? [h('p', { className: 'rdr-fine', textContent: 'This screen is too low for the open book just now, so the text scrolls.' })] : []),
    h('h3', { textContent: 'Look' }), looks,
    h('h3', { textContent: 'Text size' }),
    h('div', { className: 'rdr-sizes' }, Object.assign(button('Smaller', { className: 'rdr-ghost', onclick: size(-1) }), { disabled: prefs.size === 0 }), h('span', { ariaLive: 'polite', textContent: `${prefs.size + 1} of ${SIZES.length}` }), Object.assign(button('Larger', { className: 'rdr-ghost', onclick: size(1) }), { disabled: prefs.size === SIZES.length - 1 })),
    h('p', { className: 'rdr-fine', textContent: 'Remembered in this browser for every book.' }));
}

// ---------- read aloud (site/reading-voice.mjs): the sentence lit as it is spoken, the page turning with it ----------
let voice = { toggle() {}, stop() {}, draw() {}, warm() {}, rest() {}, on: false, state: () => null };
let said = null; // { ranges, turns: [[share of the line, page]…], page the voice last opened }
function makeVoice() {
  const firstBlock = () => at?.blocks?.keys().next().value;
  voice = createVoice({
    el: ui.player, prefs, save: savePrefs, top: topBlock, title: () => at.data.chapters[at.c].t, isTop: b => !b || b === firstBlock() && (!ui.book.on || ui.book.k === 0),
    blocks: from => [...at.blocks].filter(([b]) => b >= from).map(([b, block]) => [b, block.text.firstChild.data, block.verse]),
    show(parts) {
      const ranges = parts.map(([b, s, e]) => rangeIn(b, s, e)).filter(Boolean), rows = new Set(parts.map(([b]) => at.blocks.get(b)?.row)), before = said; said = { ranges, turns: [], k: before?.k, own: before?.own }; sayLight();
      for (const { row } of at.blocks.values()) row.classList.toggle('is-said', rows.has(row));
      if (!ranges.length) return; const rects = ranges.flatMap(range => [...range.getClientRects()]).filter(rect => rect.width); if (!rects.length) return;
      if (ui.book.on) {
        const { book } = ui, pages = rects.map(rect => book.columnAt(rect.left)), first = pages[0], open = first >= book.k && first < book.k + book.n;
        pages.forEach((page, i) => { if (i && page > pages[i - 1]) said.turns.push([i / pages.length, page]); });
        if (open) said.own = false; else if (!said.own || book.k === said.k) { said.own = false; book.goTo(first); }
        if (!said.own) said.k = book.k; sayLight(); voice.draw();
      } else {
        const view = ui.scroll.getBoundingClientRect(), spot = rects[0], near = spot.top > view.top - view.height * .6 && spot.bottom < view.bottom + view.height * .6; said.own = Boolean(said.own && !near); if (said.own) { voice.draw(); return; }
        if (spot.top < view.top + ui.bar.offsetHeight + 10 || spot.bottom > view.bottom - 120) ui.scroll.scrollTo({ top: ui.scroll.scrollTop + spot.top - view.top - view.height * .3, behavior: reduced() ? 'auto' : 'smooth' });
      }
    },
    // a sentence that runs over the page: turn when the voice gets there
    passing(share) { if (!said?.turns.length || !ui.book.on) return; const [when, page] = said.turns[0]; if (share < when) return; said.turns.shift(); if (!said.own && page >= ui.book.k + ui.book.n) { ui.book.goTo(page); said.k = ui.book.k; } },
    clear() { said = null; if (canPaint) CSS.highlights.delete('rdr-say'); if (at?.blocks) for (const { row } of at.blocks.values()) row.classList.remove('is-said'); },
    nextChapter() { if (at.c >= at.data.chapters.length - 1) return false; chapterEnd(); said = null; const change = () => { at.c++; at.find = ''; render(0); }; if (ui.book.on) ui.book.animate(1, change); else change(); return true; },
    about: () => ({ book: at.data.title, author: at.data.author, chapter: shortChapter(at.data, at.c), cover: at.entry.cover }),
    away: () => Boolean(said?.own),
    back() { if (!said?.ranges.length) return; said.own = false; const rect = said.ranges[0].getClientRects()[0]; if (!rect) return; if (ui.book.on) { ui.book.goTo(ui.book.columnAt(rect.left)); said.k = ui.book.k; } else ui.scroll.scrollTo({ top: ui.scroll.scrollTop + rect.top - ui.scroll.getBoundingClientRect().top - ui.scroll.clientHeight * .3, behavior: reduced() ? 'auto' : 'smooth' }); voice.draw(); },
    changed(on) { ui.listen.replaceChildren(icon(on ? 'stop' : 'play'), h('span', { className: 'rr-btn-label', textContent: on ? 'Stop' : 'Listen' })); ui.listen.setAttribute('aria-pressed', String(on)); root.classList.toggle('is-listening', on); },
    panel: open => drawer('voice', open)
  });
}
// The sentence's light, on the text and on the copies of it on a page being turned.
function sayLight() {
  if (!canPaint) return; if (!said?.ranges.length) { CSS.highlights.delete('rdr-say'); return; } const ranges = [...said.ranges];
  for (const row of ui.book.el.querySelectorAll('.bk-face .rdr-blk.is-said')) { const node = row.querySelector(':scope>p')?.firstChild, b = Number(row.dataset.b); for (const range of said.ranges) if (node && range.startContainer === at.blocks.get(b)?.text.firstChild && range.endOffset <= node.length) { const twin = document.createRange(); twin.setStart(node, range.startOffset); twin.setEnd(node, range.endOffset); ranges.push(twin); } }
  CSS.highlights.set('rdr-say', new Highlight(...ranges));
}
// The reader turned away from the voice by hand: leave their page alone, and offer the way back.
function strayed() { if (!voice.on || !said?.ranges.length) return; const rect = said.ranges[0].getClientRects()[0]; if (!rect) return; const page = ui.book.columnAt(rect.left), last = said.ranges.at(-1).getClientRects(), end = ui.book.columnAt(last[last.length - 1].left), here = end >= ui.book.k && page < ui.book.k + ui.book.n; if (said.own === !here) return; said.own = !here; voice.draw(); }

addEventListener('hashchange', route);
window.btrReader = { open: openFromPage, close, route, state: () => at ? { slug: at.slug, chapter: at.c, block: topBlock(), look: lookNow(), pages: root.dataset.pages, page: ui.book.on ? [ui.book.k, ui.book.count, ui.book.n] : null, size: prefs.size, listening: voice.state(), shared: at.public.length, drawer: ui.drawer.hidden ? null : ui.drawer.dataset.mode } : null, get voice() { return voice; } };
