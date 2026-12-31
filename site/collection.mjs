// The Collection tab of archive.html: what you are reading now (from any shelf: our books, outside texts, scans, PDFs),
// the books you starred with your place in them, your own shelves, and keeping it all on another device
// (site/reading-sync.mjs). Cards are the page's own (window.btrArchive.card); everything kept is site/reading-store.mjs.
import { h, icon, button, toast, dialog, ago, plural } from '/site/reading-ui.mjs?v=rrcfc0c08593';
import { books, hint } from '/site/reading-data.mjs?v=rrcfc0c08593';
import * as store from '/site/reading-store.mjs?v=rrcfc0c08593';
import { openFromPage } from '/site/reader.mjs?v=rrcfc0c08593';
import * as sync from '/site/reading-sync.mjs?v=rrcfc0c08593';

const $ = id => document.getElementById(id);
let list = [], pick = 'all', order = 'new', drawn = '';
const placeOf = record => { const way = window.btrBooks.how(record), text = way.slug && store.place(way.slug), scan = store.scan(way.kind === 'pdf' ? way.url.split('/').at(-1) : way.id || ''); return { way, text, scan }; };
// How far you are in a book, whichever way you read it.
export function progress(record) {
  const { way, text, scan } = placeOf(record), entry = list.find(item => item.slug === way.slug), total = entry?.chapters.length || text?.n || 0;
  const parts = [text && total ? Math.min(1, Math.max(text.done.length, text.c || 0) / total) : 0, scan ? scan.p / scan.n : 0];
  const at = Math.max(text?.at || 0, scan?.at || 0), fin = Boolean(text?.fin || scan?.fin);
  if (!at) return null;
  return { part: fin ? 1 : Math.min(.99, Math.max(...parts)), fin, at, where: scan && (scan.at || 0) >= (text?.at || 0) ? `Page ${scan.p} of ${scan.n}` : text && total ? `Chapter ${Math.min(total, Math.max(0, text.c) + 1)} of ${total}` : 'Started' };
}
// Everything started and not finished, newest first.
export function reading() {
  const { books: texts, scans = {} } = store.reading(), out = [];
  for (const [slug, at] of Object.entries(texts)) {
    if (at.fin || !(at.c >= 0)) continue;
    const entry = list.find(item => item.slug === slug), title = entry?.title || at.t;
    if (!title) continue;
    const total = entry?.chapters.length || at.n || 1;
    out.push({ title, author: entry?.author || at.a || '', at: at.at, part: Math.max(at.done.length, at.c) / total, where: `Chapter ${at.c + 1} of ${total}`, hue: entry?.hue, cover: !entry && slug.startsWith('ia-') ? 'https://archive.org/services/img/' + slug.slice(3) : '',
      open: () => { hint(slug, { title, author: at.a }); openFromPage(slug, at.c, at.b || 0); }, drop: () => store.forget(slug) });
  }
  for (const [id, at] of Object.entries(scans)) if (!at.fin && at.t && at.p > 1) out.push({ title: at.t, author: at.a, at: at.at, part: at.p / at.n, where: `Page ${at.p} of ${at.n}`, cover: at.cover, open: () => window.btrBooks.open({ title: at.t, author: at.a, cover: at.cover, url: at.url }), drop: () => store.forgetScan(id) });
  return out.sort((a, b) => b.at - a.at);
}
export function readingRow(items) {
  return h('ul', { className: 'rr-continue-row' }, ...items.map(item => h('li', { className: 'rr-continue-card' },
    h('button', { type: 'button', className: 'rr-continue-open', ariaLabel: `Continue ${item.title}, ${item.where}`, onclick: item.open },
      item.cover ? h('span', { className: 'rr-now-cover' }, h('img', { src: item.cover, alt: '', loading: 'lazy', decoding: 'async', onerror: event => event.target.remove() })) : h('span', { className: 'rr-now-cover is-cloth', style: `--h:${item.hue ?? 90}` }),
      h('span', { className: 'rr-continue-copy' }, h('strong', { textContent: item.title }), h('span', { textContent: `${item.where} · ${ago(item.at)}` }), h('span', { className: 'rr-meter', ariaHidden: 'true' }, h('i', { style: `width:${Math.max(3, Math.round(item.part * 100))}%` })), h('span', { className: 'rr-continue-go' }, 'Continue ', icon('next', 14)))),
    button('Take off this row', { icon: 'close', className: 'rr-icon-btn rr-continue-drop', hideLabel: true, title: `Take ${item.title} off this row`, onclick: () => { item.drop(); toast(`${item.title} is off the row.`); } }))));
}

function shelfMenu(star) {
  const { box, body, open } = dialog('Put it on a shelf', 'rr-shelf-dialog');
  const put = name => { store.shelve(star.key, name); box.close(); toast(name ? `On your “${name}” shelf.` : 'Off the shelf.'); };
  const name = h('input', { type: 'text', maxLength: 40, id: 'rr-shelf-name', placeholder: 'To read, Winter, For the studio…', autocomplete: 'off' });
  const names = [...new Set(['To read', ...store.shelves()])];
  body.replaceChildren(h('p', { className: 'rr-sub', textContent: star.title }),
    h('div', { className: 'rr-shelf-picks' }, ...names.map(label => h('button', { type: 'button', className: 'rr-btn', ariaPressed: String(star.shelf === label), textContent: label, onclick: () => put(star.shelf === label ? '' : label) }))),
    h('form', { className: 'rr-shelf-new', onsubmit: event => { event.preventDefault(); if (name.value.trim()) put(name.value.trim()); } }, h('label', { for: 'rr-shelf-name', textContent: 'A new shelf' }), h('div', { className: 'rr-search-row' }, name, h('button', { type: 'submit', className: 'rr-btn rr-btn-solid', textContent: 'Make it' }))),
    star.shelf && button(`Take it off “${star.shelf}”`, { className: 'rr-link', onclick: () => put('') }));
  open();
}

// ---------- another device ----------
export function openSync() {
  const { box, body, open } = dialog('Your collection on another device', 'rr-sync-dialog');
  const status = h('p', { className: 'rr-sync-status', role: 'status' });
  const run = async (button, work, done) => { button.disabled = true; status.textContent = 'One moment…'; window.btrApple?.(status); try { await work(); draw(); status.textContent = done; } catch (error) { status.textContent = error.message; } finally { button.disabled = false; } };
  const draw = () => {
    const code = sync.code();
    if (code) {
      body.replaceChildren(h('p', { textContent: 'This is your code. Type it into the Collection tab on your other device and both keep the same books, places, highlights and notes.' }),
        h('p', { className: 'rr-sync-code', textContent: sync.pretty(code) }),
        h('div', { className: 'rr-sync-actions' }, button('Copy the code', { icon: 'copy', className: 'rr-btn rr-btn-solid', onclick: async () => { try { await navigator.clipboard.writeText(sync.pretty(code)); status.textContent = 'Copied.'; } catch { status.textContent = 'Select the code above and copy it.'; } } }), button('Bring up to date now', { className: 'rr-btn', onclick: event => run(event.currentTarget, () => sync.sync(), 'Both are up to date.') })),
        h('p', { className: 'rr-sub', textContent: 'Anyone with this code can open your collection, so keep it like a key. It is locked with the code before it leaves this browser: we cannot read it, and we cannot recover a lost code.' }),
        h('div', { className: 'rr-sync-actions' }, button('Stop on this device', { className: 'rr-link', onclick: event => run(event.currentTarget, () => sync.stop(), 'This device keeps its own copy from now on.') }), button('Stop, and delete our copy', { className: 'rr-link', onclick: event => run(event.currentTarget, () => sync.stop({ forget: true }), 'Our copy is deleted. The books on this device stay.') })), status);
      return;
    }
    const typed = h('input', { type: 'text', id: 'rr-sync-code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, placeholder: 'XXXXX-XXXXX-XXXXX-XXXXX', maxLength: 40 });
    body.replaceChildren(h('p', { textContent: 'Your collection is kept in this browser. A code lets you open the same one on your phone or another computer. No account, no email.' }),
      button('Make a code', { icon: 'card', className: 'rr-btn rr-btn-solid', onclick: event => run(event.currentTarget, () => sync.start(), 'Your code is ready.') }),
      h('form', { className: 'rr-shelf-new', onsubmit: event => { event.preventDefault(); run(event.target.querySelector('button'), () => sync.join(typed.value), 'Joined. Both devices now keep the same collection.'); } }, h('label', { for: 'rr-sync-code', textContent: 'I have a code already' }), h('div', { className: 'rr-search-row' }, typed, h('button', { type: 'submit', className: 'rr-btn', textContent: 'Join' }))), status);
  };
  draw(); open();
}

// Nothing saved yet: the reader's own bookcase, with the one book it comes with, and two ways to find the next.
let own = null;
function emptyShelf() {
  const box = h('section', { className: 'rr-own', ariaLabel: 'Your shelf' }), ways = h('div', { className: 'rr-sync-actions' }, button('Browse the subjects', { className: 'rr-btn rr-btn-solid', onclick: () => window.btrArchive.show('library') }), button('Random subject', { icon: 'dice', className: 'rr-btn', onclick: () => { window.btrArchive.show('library'); window.btrArchive.randomSubject(); } }));
  if (own) box.append(own.host, ways); // kept as it stands when the rest of the tab is drawn again
  else { box.append(ways); import('/site/reading-room.mjs?v=rrcfc0c08593').then(room => { if (own || !box.isConnected) return; own = room.ownShelf(); box.prepend(own.host); }).catch(() => {}); }
  return box;
}
export const ownState = () => own?.state() || null;
function draw() {
  const mount = $('collection');
  if (!mount || $('panel-saved').hidden || !window.btrBooks || !window.btrArchive?.card) return;
  const stars = store.stars(), going = reading().slice(0, 6), rows = stars.map(star => ({ star, at: progress(star) }));
  const now = JSON.stringify([stars.map(star => [star.key, star.shelf]), going.map(item => [item.title, item.where]), rows.map(row => row.at?.part), pick, order, sync.state().on]);
  if (now === drawn && mount.childElementCount) return;
  drawn = now;
  const focused = mount.contains(document.activeElement) ? document.activeElement.dataset.pick : null;
  const tests = { all: () => true, unread: row => !row.at, reading: row => row.at && !row.at.fin, done: row => row.at?.fin }, shelves = store.shelves();
  if (!tests[pick] && !shelves.includes(pick.slice(2))) pick = 'all';
  const matches = key => rows.filter(tests[key] || (row => row.star.shelf === key.slice(2)));
  const chips = [['all', 'All'], ['unread', 'Not started'], ['reading', 'Reading'], ['done', 'Finished'], ...shelves.map(name => ['s:' + name, name])].map(([key, label]) => [key, label, matches(key).length]).filter(([key, , n]) => key === 'all' || n);
  const shown = matches(pick);
  if (order === 'title') shown.sort((a, b) => a.star.title.localeCompare(b.star.title)); else if (order === 'read') shown.sort((a, b) => (b.at?.at || 0) - (a.at?.at || 0));
  const sort = h('select', { id: 'collection-sort', onchange: () => { order = sort.value; draw(); } }, ...[['new', 'Newest saved'], ['read', 'Last read'], ['title', 'Title A–Z']].map(([value, textContent]) => h('option', { value, textContent, selected: value === order })));
  mount.replaceChildren(...[
    h('div', { className: 'library-section-head' }, h('div', {}, h('h2', { id: 'collection-title', textContent: 'Your collection' }), h('p', { textContent: stars.length ? `${plural(stars.length, 'book')} saved. Open one and you are back where you stopped.` : 'Books you star are kept here, with your place in them.' })),
      h('div', { className: 'rr-col-actions' }, button(sync.state().on ? 'On your devices' : 'Use on another device', { icon: sync.state().on ? 'check' : 'share', className: 'rr-btn', onclick: openSync }), button('Reader’s card', { icon: 'card', className: 'rr-btn', onclick: () => window.btrReading?.card() }))),
    ...(going.length ? [h('h3', { className: 'rr-h', textContent: 'Continue reading' }), readingRow(going)] : []),
    stars.length ? h('div', { className: 'rr-col-bar' }, h('div', { className: 'rr-col-chips', role: 'group', ariaLabel: 'Show' }, ...chips.map(([key, label, n]) => h('button', { type: 'button', className: 'rr-col-chip', data: { pick: key }, ariaPressed: String(key === pick), onclick: () => { pick = key; draw(); } }, label, h('span', { textContent: String(n) })))), h('label', { for: 'collection-sort' }, 'Sort ', sort)) : null,
    stars.length ? h('div', { id: 'collection-books', className: 'market-shelf' }, ...shown.map(({ star, at }) => {
      const card = window.btrArchive.card(star);
      card.append(h('div', { className: 'rr-col-foot' }, at ? h('span', { className: 'rr-col-place' }, h('span', { textContent: at.fin ? 'Finished' : `${at.where} · ${Math.max(1, Math.round(at.part * 100))}%` }), h('span', { className: 'rr-meter', ariaHidden: 'true' }, h('i', { style: `width:${Math.max(3, Math.round(at.part * 100))}%` }))) : h('span', { textContent: 'Not started' }), button(star.shelf || 'Add to a shelf', { className: 'rr-col-shelf', title: 'Put this book on one of your shelves', onclick: () => shelfMenu(star) })));
      return card;
    })) : emptyShelf()].filter(Boolean));
  if (stars.length && own) { own.dispose(); own = null; }
  if (focused) mount.querySelector(`[data-pick="${CSS.escape(focused)}"]`)?.focus();
}
for (const name of ['btr:reading-view', 'btr:reading-change', 'btr:reader-closed', 'btr:books-ready', 'btr:reading-sync']) document.addEventListener(name, () => draw());
books().then(all => { list = all; drawn = ''; draw(); }).catch(() => {});
draw();
