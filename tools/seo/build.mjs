#!/usr/bin/env node
// Writes the guide pages people find through a search engine, as plain HTML that needs no script:
//   /clothing/…  the shop by garment and by subject      /library/…  84 subjects of free books, and the old pictures
//   /make/…      designing clothes and pattern making    /games/…    a page per game and per kind of game
// and sitemap.xml (these, the site's own pages, every product, the Knowledge Tree). Words: tools/seo/content.mjs.
// Runs in the Netlify build (netlify.toml); what it writes is not in git (.gitignore), so run it to look locally:
//   node tools/seo/build.mjs            write       --check   build and test everything, write nothing
//   node tools/seo/build.mjs --keywords  also write docs/seo/keywords.csv and docs/seo/pages.csv
import {books as livingBooks, edition, existingPages} from './living-library.mjs';
import {catalog,shapes} from '../../site/fw27-prints.mjs';
import {offer} from '../../netlify/edge-lib/fw27-store.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { READING, CLOTHING, MAKE_GARMENTS, PATTERNS, GUIDES, GAMES, GENRES } from './content.mjs';
import products from '../../netlify/edge-lib/product-pages.mjs';
import { PRODUCT_DESIGNS, STUDIO_PRODUCTS, SECOND_PRINT_CENTS } from '../../labkit/product-options.mjs';
import { OFFERINGS, RANDOM_OFFERINGS, BACK_SIZES } from '../../labkit/catalog.mjs';
import { SHAKA_CHARTS, GARMENT_CHART_IDS } from '../../labkit/sizing.mjs';
import { designPrices } from '../site/design-prices.mjs';
import { ARTWORK_POOL } from '../../labkit/artwork-pool.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
export const SITE = 'https://breakthyrule.com';
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), json = f => JSON.parse(read(f)), has = f => fs.existsSync(path.join(root, f.split('?')[0].replace(/^\//, '')));
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const usd = c => '$' + (c / 100).toLocaleString('en-US'), num = n => n.toLocaleString('en-US');
const inch = mm => { const q = Math.round(mm / 25.4 * 4) / 4, w = Math.floor(q); return (w || '') + ({ .25: '¼', .5: '½', .75: '¾' }[q - w] || '') || '0'; };
const clip = (s, n) => { s = String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; s = s.slice(0, n); return s.slice(0, s.lastIndexOf(' ')).replace(/[,;:.]$/, '') + '…'; };

export const pages = new Map();   // address -> { html, title, description, h1, kw, images }
const SECTION = { clothing: 'Clothing', library: 'Library', make: 'Make your own', games: 'Games' };
const crumbLd = trail => ({ '@type': 'BreadcrumbList', itemListElement: trail.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })) });
function page(url, { title, description, h1, body, image = '/assets/og-default.jpg', ld = [], trail = [], kw = [], images = [], preload = '' }) {
  if (pages.has(url)) throw new Error('two pages at ' + url);
  const full = title + ' | Break Thy Rule', section = url.split('/')[1], crumbs = [['Break Thy Rule', '/'], ...(url === `/${section}/` ? [] : [[SECTION[section], `/${section}/`]]), ...trail, [h1, url]];
  description = clip(description, 158);
  const graph = JSON.stringify({ '@context': 'https://schema.org', '@graph': [crumbLd(crumbs), ...ld] }).replace(/</g, '\\u003c');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website"><meta property="og:site_name" content="Break Thy Rule"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:image" content="${SITE}${esc(image)}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/centaur-icon-32.png?v=1"><link rel="apple-touch-icon" href="/assets/centaur-icon-180.png?v=1">
<link rel="preload" href="/fonts/ballet-latin.woff2" as="font" type="font/woff2" crossorigin>${preload}
<link rel="stylesheet" href="/site/fonts/house.css?v=1"><link rel="stylesheet" href="/site/shared-header.css?v=1"><link rel="stylesheet" href="/site/shared-header-layout.css?v=1"><link rel="stylesheet" href="/site/brand-logo.css?v=1"><link rel="stylesheet" href="/site/guide.css?v=1">
<script defer src="/site/shared-header.js?v=1"></script>
<script type="application/ld+json">${graph}</script>
</head>
<body class="guide" data-header-reserve data-page="guide">
<a class="skip" href="#guide">Skip to the page</a>
<main id="guide">
<nav class="crumbs" aria-label="Where you are">${crumbs.slice(0, -1).map(([n, u]) => `<a href="${u === '/' ? '/?nocover=1' : u}">${esc(n)}</a>`).join(' / ')}</nav>
<h1${/[A-Z]{4}/.test(h1) ? ' class="typed"' : ''}>${esc(h1)}</h1>
${body}
<footer class="guide-foot"><nav aria-label="More of the site"><a href="/returns/">Shipping, returns &amp; contact</a><a href="/clothing/">Clothing</a><a href="/library/">Library</a><a href="/make/">Make your own</a><a href="/games/">Games</a><a href="/knowledge/">Knowledge Tree</a><a href="/size-guide">Size guide</a><a href="/about">About</a></nav></footer>
</main>
</body>
</html>
`;
  pages.set(url, { html, title: full, description, h1, kw, images });
}
const links = list => `<ul class="links">${list.map(([url, name, note]) => `<li><a href="${url}">${esc(name)}</a>${note ? ` <small>${esc(note)}</small>` : ''}</li>`).join('')}</ul>`;
const card = ({ url, img, name, note, w = 600, h = 600, alt = name }, i) => `<li><a href="${esc(url)}"><img ${i > 3 ? 'loading="lazy" ' : ''}decoding="async" width="${w}" height="${h}" alt="${esc(alt)}" src="${esc(img)}"><strong>${esc(name)}</strong>${note ? `<span>${esc(note)}</span>` : ''}</a></li>`;
const cards = (list, wide) => `<ul class="cards${wide ? ' wide' : ''}">${list.map(card).join('')}</ul>`;
const listLd = (name, url, list) => ({ '@type': 'CollectionPage', name, url: SITE + url, mainEntity: { '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: SITE + c.url })) } });

// ---------- clothing ----------
const NOUN = { tee: 'Tee', hoodie: 'Hoodie', crewneck: 'Crewneck' };
const bare = name => name.replace(/\s+(?:Tee|Tank|Maxi Tank|Crop|Crewneck|Hoodie|Longsleeve|Thermal|3\/4 Sleeve)$/i, '').replace(/\s+Maxi$/, '');
// The address of a page is told by its product id; belts and pendants also have a short id that opens the same piece.
export const items = Object.keys(products).filter(id => !Object.hasOwn(products, 'belt-' + id));
function piece(id) {
  const p = products[id]; if (!p) return null;
  const name = STUDIO_PRODUCTS[id]?.name || p.name, d = PRODUCT_DESIGNS[id];
  let img = p.image;
  if (/^accessory-trucker/.test(id) && has(`/accessory-collection/posters/${id.slice(10)}.webp`)) img = `/accessory-collection/posters/${id.slice(10)}.webp`;
  if (d?.remade && has(`/images/remade/${d.remade}.webp`)) img = `/images/remade/${d.remade}.webp`;
  const own = d && designPrices(id), price = own ? (own.low === own.high ? '' : 'from ') + usd(own.low) : p.price;
  return { url: '/product?item=' + id, img, name, note: price, id };
}
const designs = Object.values(PRODUCT_DESIGNS).filter(d => d.available !== false && products[d.id]);
const versions = kind => designs.filter(d => d.remade && has(`/images/remade/${d.remade}--${kind}.webp`)).map(d => { const name = d.garment === kind && !d.archiveShape ? products[d.id].name : `${bare(products[d.id].name)} ${NOUN[kind]}`; return { url: `/product?item=${d.id}&g=${kind}`, img: `/images/remade/${d.remade}--${kind}.webp`, name, note: 'from ' + usd(designPrices(d.id, kind).low), w: 600, h: 680, alt: name + ', front' }; });
const orderTable = garments => `<h2>How they are made</h2><div class="scroll"><table><thead><tr><th scope="col">Garment</th><th scope="col">Random</th><th scope="col">Blank</th><th scope="col">Cut &amp; Sew</th></tr></thead><tbody>${garments.map(g => `<tr><th scope="row">${esc(OFFERINGS.canvas[g].name)}</th><td>${RANDOM_OFFERINGS[g] ? usd(RANDOM_OFFERINGS[g].priceCents) : 'Not offered'}</td><td>${usd(OFFERINGS.canvas[g].priceCents)}</td><td>${usd(OFFERINGS['cut-sew'][g].priceCents)}</td></tr>`).join('')}</tbody></table></div>
<div class="prose"><ul><li><b>Random</b>: you choose the design, garment and size. We choose the base and its color.</li><li><b>Blank</b>: you choose the color, on a vintage or new blank.</li><li><b>Cut &amp; Sew</b>: a new garment, cut and sewn by us in 100% cotton.</li></ul><p>${garments.includes('tee') ? `A tee printed on the front and the back is ${usd(SECOND_PRINT_CENTS)} more. ` : ''}Everything is printed in house in Los Angeles. Sizes and flat measurements are in the <a href="/size-guide">size guide</a>.</p></div>`;
const topics = json('site/data/topics.json'), topicOf = new Map(topics.topics.map(t => [t.id, t])), counts = json('site/data/shelves/index.json').topics;
const editions=catalog();
const shelfEditions = slug => editions.filter(p=>slug==='fall-winter-27'||shapes[p.kind][2]===slug);
function printShelf(slug) {
  const groups=Object.entries(shapes).filter(([kind,[,,section]])=>section===slug || slug==='fall-winter-27');
  return groups.map(([kind,[style]])=>{
    const rows=editions.filter(p=>p.kind===kind);
    return '<details><summary>'+esc(style)+' · '+rows.length+' prints</summary>'+
      cards(rows.map(p=>({url:p.path,img:p.image,name:p.name,w:1024,h:1280,note:'$'+offer(p).price+' as shown'})))+'</details>';
  }).join('');
}
const clothingCards = [];
for (const c of CLOTHING) {
  const url = `/clothing/${c.slug}/`;
  const list = [...(c.fw || []).map(piece), ...(c.kind ? versions(c.kind) : c.match ? items.filter(id => c.match.test(id)).map(piece) : c.pick.map(piece))].filter(Boolean);
  if (c.pick && list.length !== c.pick.length) console.warn('clothing/' + c.slug + ': not in the shop: ' + c.pick.filter(id => !products[id]).join(', '));
  const prices = list.map(x => Number((x.note.match(/\$([\d,]+)/) || [])[1]?.replace(/,/g, ''))).filter(Boolean), lo = Math.min(...prices), hi = Math.max(...prices);
  const garment = { 't-shirts': ['tee'], hoodies: ['hoodie'], crewnecks: ['crewneck'], 'long-sleeves-thermals': ['longsleeve'], 'fall-winter-27': ['tee', 'hoodie', 'crewneck', 'longsleeve', 'polo'] }[c.slug] || (c.group === 'By subject' ? ['tee', 'hoodie', 'crewneck'] : null);
  const lede = `${list.length} ${c.kind ? 'designs' : 'pieces'}, ${list.some(x => /^from/.test(x.note)) ? 'from ' + usd(lo * 100) : lo === hi ? usd(lo * 100) : `${usd(lo * 100)} to ${usd(hi * 100)}`}. ${garment ? 'Printed in house in Los Angeles.' : c.slug === 'belts' ? 'Buckle and strap included.' : c.slug === 'necklaces' ? 'Pendant and chain included.' : ''}`.trim();
  const extra = c.slug === 'belts' || c.slug === 'necklaces' ? '<h2>Metal</h2><p>Silver, or the whole metal in one solid color for $100 more.</p>' : '';
  const reading = c.read ? `<h2>Read about it</h2>${links(c.read.filter(t => topicOf.has(t)).map(t => [`/library/${t}/`, topicOf.get(t).title, num(counts[t]) + ' free books']))}` : '';
  const near = CLOTHING.filter(x => x !== c);
  page(url, { title: c.title, h1: c.name, kw: c.kw, image: list[0].img.split('?')[0], description: `${c.title}: ${lede} See every piece in 3D. ${list.slice(0, 3).map(x => x.name).join(', ')} and more.`,
    body: `<p class="lede">${esc(lede)}</p>${c.note ? `<p>${c.note}</p>` : ''}${cards(list)}${printShelf(c.slug)}${extra}${garment ? orderTable(garment) : ''}${reading}<h2>More clothing</h2>${links(near.map(x => [`/clothing/${x.slug}/`, x.name]))}<p><a href="/make/">Design your own instead</a></p>`,
    ld: [listLd(c.name, url, list)], images: [...list.map(x => [x.img, x.name]), ...shelfEditions(c.slug).map(p=>[p.image,p.name])] });
  clothingCards.push({ url, img: list[{ esoteric: 1, spiritual: 2, hoodies: 8, crewnecks: 9, 'fall-winter-27': 2, hats: 3 }[c.slug] || 0].img, name: c.name, note: lede.split('. ')[0].replace(/\.$/, ''), group: c.group });
}
page('/clothing/', { title: 'Esoteric, Avant-Garde & Streetwear Clothing', h1: 'Clothing', kw: ['esoteric clothing brand', 'creative clothing brand', 'cool clothing brands', 'unique clothing store', 'fun clothing store', 'trendy clothing store', 'graphic clothing', 'alternative clothing', 'artist made clothing', 'weird clothes', 'cool clothes online'],
  description: `Shop graphic tees, hoodies, crewnecks, belts, necklaces, hats and masks by garment or by subject: esoteric, spiritual, avant-garde and streetwear. Printed in Los Angeles.`,
  body: `<p class="lede">Every piece we sell, by garment and by subject. Printed in house in Los Angeles.</p><p><a href="/gallery">See the garment gallery</a> · <a href="/library/illustrations/">Browse historic book illustrations</a></p>` + ['Garments', 'Accessories', 'By subject', 'Collections'].map(g => `<h2>${g}</h2>${cards(clothingCards.filter(c => c.group === g))}`).join('') + `<h2>Ordering</h2><div class="prose"><ul><li>Shipping is $10 within the United States and $25 to other countries.</li><li>Pieces printed on a blank leave first. Cut &amp; Sew pieces are made from the start and take longer.</li><li>Every piece can be turned in 3D on its own page.</li></ul></div>`,
  ld: [listLd('Clothing', '/clothing/', clothingCards)] });

// ---------- library ----------
const shelfBooks = json('site/data/reading/index.json').books, sparks = json('knowledge/sparks.json'), pictures = json('site/data/old-pictures.json'), plates = json('site/data/reading/plates.json').plates;
const groupOf = new Map(topics.groups.flatMap(g => g.ids.map(id => [id, g])));
const treeArea = new Map(fs.readdirSync(path.join(root, 'knowledge/areas')).map(a => [a, 1]));
const STOP = new Set(['history', 'ancient', 'books', 'traditions', 'historical', 'systems', 'early', 'accounts', 'traditional', 'design', 'research', 'secret', 'old', 'lost', 'art', 'study', 'studies']);
const words = t => [...new Set([t.title, ...(t.keywords || [])].flatMap(k => k.toLowerCase().split(/[^a-z']+/)).filter(w => w.length > 3 && !STOP.has(w)).map(w => w.replace(/(?:ies|es|s)$/, '')))].filter(w => w.length > 3);
const rowsOf = id => json(`site/data/shelves/${id}.json`);
const tidy = s => String(s || '').replace(/\s+/g, ' ').replace(/\s*[/:;,]\s*$/, '').trim();
const era = y => y < 1800 ? 'Before 1800' : y < 1850 ? '1800 to 1849' : y < 1900 ? '1850 to 1899' : '1900 to 1930';
const bookCard = b => ({ url: `/knowledge/books/${b.slug}/`, img: `/images/book-covers/${b.slug}.webp`, name: b.title, note: `${b.author}, ${b.year}` });
const ownBooks = title => shelfBooks.filter(b => b.area === title);
let totalBooks = 0; const every = new Set();
for (const t of topics.topics) {
  const url = `/library/${t.id}/`, group = groupOf.get(t.id), rows = rowsOf(t.id).filter(r => r[0] && r[1]); for (const r of rows) every.add(r[0]); totalBooks = every.size; // a book can stand on two shelves
  const years = rows.map(r => r[3]).filter(y => y > 1000), from = Math.min(...years), to = Math.max(...years);
  const byEra = Map.groupBy ? Map.groupBy(rows, r => era(r[3])) : rows.reduce((m, r) => (m.set(era(r[3]), [...(m.get(era(r[3])) || []), r]), m), new Map());
  const authors = [...rows.reduce((m, r) => (r[2] && !/^(?:unknown|anonymous|various|united states|great britain)/i.test(r[2]) && m.set(tidy(r[2]), (m.get(tidy(r[2])) || 0) + 1), m), new Map())].filter(a => a[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const own = ownBooks(group.title), ws = words(t), ownTitles = own.map(b => b.title.toLowerCase());
  const found = sparks.map(s => { const text = (s.t + ' ' + s.h).toLowerCase(); let score = ws.filter(w => new RegExp(`\\b${w}`).test(text)).length * 2; if (score && ownTitles.some(x => x.startsWith(s.b.toLowerCase()) || s.b.toLowerCase().startsWith(x.split(/[,:]/)[0]))) score += 1; return [score, s]; }).filter(x => x[0] >= 2).sort((a, b) => b[0] - a[0]).slice(0, 6).map(x => x[1]);
  const others = group.ids.filter(id => id !== t.id);
  const list = r => `<li><a href="/archive#read/ia-${esc(r[0])}">${esc(tidy(r[1]))}</a><small>${esc([tidy(r[2]), r[3]].filter(Boolean).join(', '))}</small></li>`;
  const oldest = [...rows].filter(r => r[3] > 1000).sort((a, b) => a[3] - b[3])[0];
  const body = `<p class="lede">${esc(t.blurb)}</p>
<p>${num(rows.length)} scanned books, printed from ${from} to ${to}, free to read here. ${oldest ? `The oldest is <i>${esc(clip(tidy(oldest[1]), 110))}</i> (${oldest[3]}).` : ''}</p>
<p><a class="go" href="/archive#library/${t.id}">Open this shelf</a></p>
${found.length ? `<h2>From the books</h2><dl class="sparks">${found.map(s => `<div><dt>${esc(s.t)}</dt><dd>${esc(s.h)} <a href="/knowledge/${esc(s.u)}">${esc(s.b)}</a></dd></div>`).join('')}</dl>` : ''}
${own.length ? `<h2>Whole books, typeset</h2>${links(own.map(b => [`/knowledge/books/${b.slug}/`, b.title, `${b.author}, ${b.year}`]))}` : ''}
<h2>The books</h2>${['Before 1800', '1800 to 1849', '1850 to 1899', '1900 to 1930'].filter(e => byEra.get(e)?.length).map(e => `<h3>${e}</h3><ul class="books">${byEra.get(e).map(list).join('')}</ul>`).join('')}
${authors.length ? `<h2>Authors with the most books here</h2><p>${authors.map(([a, n]) => `${esc(a)} (${n})`).join(' · ')}</p>` : ''}
<h2>${esc(group.title)}</h2>${links([[`/library/${group.id}/`, 'All of ' + group.title], ...others.map(id => [`/library/${id}/`, topicOf.get(id).title, num(counts[id])])])}`;
  page(url, { title: `${t.title}: ${num(rows.length)} Free Books Online`, h1: t.title, description: `${t.blurb} ${num(rows.length)} scanned books from ${from} to ${to}, free to read online.`, body, trail: [[group.title, `/library/${group.id}/`]],
    kw: [t.title.toLowerCase(), ...t.keywords.map(k => k.toLowerCase())].filter((k, i, a) => a.indexOf(k) === i).flatMap((k, i) => i < 5 ? [k + ' books', 'free ' + k + ' books'] : [k + ' books']).concat([`${t.title.toLowerCase()} books pdf`, `old books about ${t.title.toLowerCase()}`, `best ${t.title.toLowerCase()} books`]),
    ld: [{ '@type': 'CollectionPage', name: t.title, url: SITE + url, about: t.title, isPartOf: { '@type': 'WebSite', name: 'Break Thy Rule', url: SITE + '/' }, mainEntity: { '@type': 'ItemList', numberOfItems: rows.length, itemListElement: rows.slice(0, 20).map((r, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Book', name: tidy(r[1]), ...(tidy(r[2]) ? { author: { '@type': 'Person', name: tidy(r[2]) } } : {}), ...(r[3] ? { datePublished: String(r[3]) } : {}), isAccessibleForFree: true } })) } }] });
}
for (const g of topics.groups) {
  const url = `/library/${g.id}/`, own = ownBooks(g.title), n = g.ids.reduce((s, id) => s + (counts[id] || 0), 0);
  const area = own[0]?.areaId;
  page(url, { title: `${g.title}: Free Books by Subject`, h1: g.title, description: `${g.ids.length} subjects and ${num(n)} free scanned books: ${g.ids.map(id => topicOf.get(id).title).join(', ')}.`,
    kw: [g.title.toLowerCase() + ' books', 'free ' + g.title.toLowerCase() + ' library', g.title.toLowerCase() + ' reading list'],
    body: `<p class="lede">${g.ids.length} subjects, ${num(n)} free books.</p><dl class="sparks">${g.ids.map(id => `<div><dt><a href="/library/${id}/">${esc(topicOf.get(id).title)}</a></dt><dd>${esc(topicOf.get(id).blurb)} ${num(counts[id])} books.</dd></div>`).join('')}</dl>${own.length ? `<h2>Whole books, typeset</h2><dl class="sparks">${own.map(b => `<div><dt><a href="/knowledge/books/${b.slug}/">${esc(b.title)}</a></dt><dd>${esc(b.author)}, ${b.year}. ${esc(b.lede)}</dd></div>`).join('')}</dl>` : ''}${area && treeArea.has(area) ? `<p><a href="/knowledge/areas/${area}/">${esc(g.title)} on the Knowledge Tree</a></p>` : ''}`,
    ld: [listLd(g.title, url, g.ids.map(id => ({ name: topicOf.get(id).title, url: `/library/${id}/` })))] });
}
// Old pictures, by theme.
const PIC_KW = { pattern: 'vintage patterns', nature: 'vintage nature illustrations', sky: 'vintage astronomy prints', magic: 'alchemy illustrations', visions: 'emblem book illustrations', ancient: 'ancient world engravings', places: 'antique architecture prints', fair: 'worlds fair pictures', life: 'victorian illustrations' };
import {illustrations} from '../../netlify/edge-lib/illustrations.mjs';
const themeCards = [];
for (const [key, name] of pictures.themes) {
  const url = `/library/pictures-${key}/`, figs = [];
  for (const [k, b] of Object.entries(pictures.books)) for (const it of b.items) {
    if ((it[4] || b.theme) !== key) continue;
    const src = `/images/old-pictures/${k}-${String(it[0]).padStart(4, '0')}-s.webp`; if (!has(src)) continue;
    figs.push({ src, full: `/archive?picture=${k}-${String(it[0]).padStart(4,'0')}&nosplash=1`, cap: it[1], by: `${b.title}, ${b.author}, ${b.year}`, w: it[2], h: it[3] });
  }
  for (const p of plates) if ((pictures.plates[p.s] || 'life') === key && has(p.thumb)) { const b = shelfBooks.find(x => x.slug === p.s); figs.push({ src: p.thumb, full: '/archive?picture='+p.full.split('/').pop().split('.')[0]+'&nosplash=1', cap: p.cap, by: b ? `${b.title}, ${b.author}, ${b.year}` : '', w: p.w, h: p.h }); }
  if (figs.length < 4) { console.warn('pictures: too few for', key); continue; }
  const sources = [...new Set(figs.map(f => f.by))].filter(Boolean);
  page(url, { title: `${name}: Public Domain Pictures from Old Books`, h1: name, image: figs[0].src, trail: [['Old pictures', '/library/pictures/']], description: `${figs.length} public domain pictures from ${sources.length} old books: ${figs.slice(0, 3).map(f => f.cap).join('; ')}.`,
    kw: [PIC_KW[key], 'public domain ' + PIC_KW[key], 'free ' + PIC_KW[key], PIC_KW[key] + ' free download'],
    body: `<p class="lede">${figs.length} pictures from ${sources.length} old books. All are in the public domain.</p><div class="pics">${figs.map((f, i) => `<figure><a href="${esc(f.full)}"><img ${i > 5 ? 'loading="lazy" ' : ''}decoding="async" width="${f.w}" height="${f.h}" alt="${esc(f.cap)}" src="${esc(f.src)}"></a><figcaption>${esc(f.cap)}</figcaption></figure>`).join('')}</div><h2>Where they come from</h2><div class="prose"><ul>${sources.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div><p>Any of them can be printed on a garment: open a picture, then choose Wear it.</p>`,
    images: figs.map(f => [f.src, f.cap]), ld: [{ '@type': 'ImageGallery', name, url: SITE + url }] });
  themeCards.push({ url, img: figs[0].src, name, note: figs.length + ' pictures', w: 600, h: 600 });
}
import {archiveProducts,shirt,writeArchive} from './archive-products.mjs';
const prints = [...illustrations.values()];
const printBooks = [...new Set(prints.map(p=>p.title))].sort();
const opening = ['haeckel-0046','jones-0136','flamsteed-0096','blackwell-0215','fludd-0191','haeckel-0490','job-0014','jones-0034','stukeley-0086','hermeticum-0370'];
const wall = [...opening.map(id=>illustrations.get(id)).filter(Boolean),...prints.filter(p=>!opening.includes(p.id))];
page('/library/illustrations/', {
  title:'Graphic Archive of Historical Book Illustrations', h1:'Graphic Archive',
  description:`Browse ${prints.length} illustrations from ${printBooks.length} books. Search by artist, subject or date and read the source volumes behind the prints.`,
  images:wall.map(p=>[p.poster,p.caption]),
  image:wall[0].poster,ld:[{'@type':'ImageGallery',name:'Graphic Archive',url:SITE+'/library/illustrations/',
    image:wall.map(p=>({'@type':'ImageObject',contentUrl:SITE+p.src,thumbnailUrl:SITE+p.poster,url:SITE+p.url,caption:p.caption,isPartOf:{'@type':'Book',name:p.title,url:p.original}}))}],
  body:`<style>${fs.readFileSync(path.join(root,'tools/seo/graphic-archive.css'),'utf8')}</style>
  <div class="folio"><span>${printBooks.length} books &nbsp; / &nbsp; ${prints.length} plates</span><img width="72" height="72" src="/site/eden-apple-red-bitmap.png" alt=""><span>Break Thy Rule &nbsp; / &nbsp; Los Angeles</span></div>
  <div class="print-controls">
  <label class="finder"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l7 7"/></svg><input id="find-print" type="search" aria-label="Search the archive" placeholder="Search a title, artist or year"></label>
  <select id="print-book" aria-label="Filter by book"><option value="">All ${printBooks.length} books</option>${printBooks.map(b=>'<option>'+esc(b)+'</option>').join('')}</select>
  <select id="print-topic" aria-label="Filter by subject"><option value="">All subjects</option>${pictures.themes.map(([,t])=>'<option>'+esc(t)+'</option>').join('')}</select>
  <button id="shuffle-print" type="button">Shuffle ↝</button><button id="print-size" type="button" aria-pressed="false">Larger prints</button></div>
  <div class="print-note"><output id="print-total">${prints.length} prints</output><span>Choose a print to open its book.</span><button id="print-reset" type="button">Reset</button></div>
  <div class="print-grid">${wall.map((p,i)=>`<figure data-book="${esc(p.title)}" data-topic="${esc(p.subject)}">
  <a class="plate" href="${p.url}&amp;nosplash=1"><img ${i<6?'':'loading="lazy"'} decoding="async" src="${p.poster}" alt="${esc(p.caption)} — ${esc(p.title)} (${esc(p.year)})"></a>
  <figcaption><div><span>${esc(p.subject)}</span><time>${esc(p.year)}</time></div>
  <a class="print-name" href="${p.url}&amp;nosplash=1">${esc(p.caption)}</a>
  <small>${esc(p.title)} · ${esc(p.author)}</small>
  <a href="${p.url}&amp;nosplash=1">Open print ↗</a> <a href="${esc(p.original)}">Original scan ↗</a> ${shirt(p.id)}</figcaption></figure>`).join('')}</div>
  <p id="empty-print" hidden>No matching prints. Try another word or reset the filters.</p>
  <script>{
    const el=id=>document.getElementById(id), search=el('find-print'),book=el('print-book'),topic=el('print-topic'),wall=document.querySelector('.print-grid'), cards=[...wall.children];
    function filterPrints(){let n=0;for(const card of cards){card.hidden=!!((book.value&&book.value!==card.dataset.book)||(topic.value&&topic.value!==card.dataset.topic)||!card.textContent.toLowerCase().includes(search.value.trim().toLowerCase()));if(!card.hidden)n++}el('print-total').textContent=n+(n===1?' print':' prints');el('empty-print').hidden=n!==0}
    search.oninput=book.onchange=topic.onchange=filterPrints;
    el('print-reset').onclick=()=>{search.value=book.value=topic.value='';wall.append(...cards);filterPrints()};
    el('shuffle-print').onclick=()=>{const order=cards.slice();for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}wall.append(...order)};
    el('print-size').onclick=function(){const big=wall.classList.toggle('large');this.setAttribute('aria-pressed',String(big));this.textContent=big?'Smaller prints':'Larger prints'};
    filterPrints()
  }</script>`
});
const picTotal = themeCards.reduce((s, c) => s + parseInt(c.note), 0);
page('/library/pictures/', { title: 'Public Domain Pictures from Old Books', h1: 'Old pictures', description: `${picTotal} public domain pictures from old books: ornament, stars, alchemy, emblems, ancient ruins and world’s fairs. Free to look at large.`, kw: ['public domain pictures', 'public domain illustrations', 'vintage illustrations free', 'old book illustrations', 'antique engravings free', 'free vintage art'], body: `<p class="lede">${picTotal} pictures by theme, all in the public domain.</p>${cards(themeCards)}<p><a class="go" href="/archive#gallery">Open the picture wall</a> · <a href="/library/illustrations/">Browse all illustrated prints</a></p>`, ld: [listLd('Old pictures', '/library/pictures/', themeCards)] });
// What the reading room does, a page for each thing people look for.
const fillIn = t => t.replaceAll('{books}', shelfBooks.length).replaceAll('{words}', (json('site/data/reading/index.json').books.reduce((n, b) => n + b.words, 0) / 1e6).toFixed(1));
for (const g of READING) {
  const url = `/library/${g.slug}/`, name = fillIn(g.name);
  page(url, { title: fillIn(g.title), h1: name, kw: g.kw, description: fillIn(g.about),
    body: `<p class="lede">${esc(fillIn(g.about))}</p><p><a class="go" href="${g.go[0]}">${esc(g.go[1])}</a></p>${g.body.map(([h, ps]) => `<h2>${esc(h)}</h2><div class="prose">${ps.map(p => fillIn(p).startsWith('<ul') ? fillIn(p) : `<p>${fillIn(p)}</p>`).join('')}</div>`).join('')}<h2>Books to start with</h2>${links(shelfBooks.filter((_, i) => i % 4 === READING.indexOf(g) % 4).map(b => [`/knowledge/books/${b.slug}/`, b.title, `${b.author}, ${b.year}`]))}<h2>More of the library</h2>${links([...READING.filter(o => o !== g).map(o => [`/library/${o.slug}/`, fillIn(o.name)]), ['/library/', 'All subjects']])}`,
    ld: g.slug === 'book-reader' ? [{ '@type': 'WebApplication', name: 'The Break Thy Rule book reader', url: SITE + '/archive', applicationCategory: 'BookApplication', operatingSystem: 'Any, in a web browser', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }] : [] });
}
page('/library/', { title: 'Free Esoteric Library: Hidden Knowledge Books', h1: 'The library', kw: ['esoteric library', 'free esoteric library', 'esoteric library online', 'hidden knowledge library', 'hidden knowledge books', 'deep knowledge library', 'occult library free', 'esoteric books free', 'forbidden knowledge books', 'ancient knowledge library', 'free occult books', 'public domain esoteric books', 'esoteric knowledge', 'secret knowledge books', 'hidden library', 'secret library online', 'hidden books library', 'online library of strange books'],
  description: `A free esoteric library: ${topics.topics.length} subjects and ${num(totalBooks)} scanned books on secret societies, alchemy, lost cities, dreams, symbols and hidden history.`,
  body: `<p class="lede">${topics.topics.length} subjects and ${num(totalBooks)} free scanned books, most of them older than 1931. They open here, with no account.</p><p><a class="go" href="/archive">Open the reading room</a><a class="go" href="/knowledge/">The Knowledge Tree</a></p>${topics.groups.map(g => `<h2><a href="/library/${g.id}/">${esc(g.title)}</a></h2>${links(g.ids.map(id => [`/library/${id}/`, topicOf.get(id).title, num(counts[id])]))}`).join('')}<h2>Whole books, typeset</h2><p>${livingBooks.length} books you can read, search, mark and listen to.</p>${links(livingBooks.map(b => [b.url, b.name, [b.author,b.year].filter(Boolean).join(", ")]))}<h2>The reading room</h2>${links(READING.map(g => [`/library/${g.slug}/`, fillIn(g.name)]))}<h2>Old pictures</h2>${links(themeCards.map(c => [c.url, c.name, c.note]))}`,
  ld: [{ '@type': 'Library', name: 'The Break Thy Rule library', url: SITE + '/library/', isAccessibleForFree: true }] });

// ---------- make ----------
const chartById = new Map(SHAKA_CHARTS.map(c => [c.id, c])), blocks = json('site/data/pattern-blocks.json');
const STILL = { tee: '/images/remade/jesus-star-tee--tee.webp', hoodie: '/images/remade/illuminati-crewneck--hoodie.webp', crewneck: '/images/remade/divide-conquer-crewneck--crewneck.webp', longsleeve: '/images/remade/warlord-longsleeve.webp', sweatpants: '/models/blanks/pants.webp' };
const chart = g => (GARMENT_CHART_IDS[g] || []).map(id => chartById.get(id)).filter(Boolean).map(c => `<h3>${esc(c.title)}</h3><div class="scroll"><table><thead><tr><th scope="col">Inches, laid flat</th>${c.sizes.map(s => `<th scope="col">${esc(s)}</th>`).join('')}</tr></thead><tbody>${c.rows.map(r => `<tr><th scope="row">${esc(r.label)}</th>${r.values.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
const makeNear = url => links([...MAKE_GARMENTS, ...PATTERNS, ...GUIDES].map(x => [`/make/${x.slug}/`, x.name]).filter(x => x[0] !== url));
const howto = (name, about, steps) => ({ '@type': 'HowTo', name, description: about, step: steps.map(([n, t], i) => ({ '@type': 'HowToStep', position: i + 1, name: n, text: clip(t, 400) })) });
for (const g of MAKE_GARMENTS) {
  const url = `/make/${g.slug}/`, canvas = OFFERINGS.canvas[g.id].priceCents, sewn = OFFERINGS['cut-sew'][g.id].priceCents, top = !['sweatpants', 'shorts'].includes(g.id);
  page(url, { title: `${g.name} Online in 3D`, h1: g.name, kw: g.kw, image: STILL[g.id] || undefined, description: `${g.name} in 3D: ${num(ARTWORK_POOL.length)} graphics or your own image, front and back. One piece from ${usd(canvas)}, no minimum. Printed in Los Angeles.`,
    body: `<p class="lede">One ${esc(g.one)}, from ${usd(canvas)}. No minimum. Printed in house in Los Angeles.</p><p><a class="go" href="/lab">Open the Garment Lab</a></p>${STILL[g.id] ? `<p><img class="shot" style="max-width:420px" width="600" height="680" alt="${esc(OFFERINGS.canvas[g.id].name)} with a printed graphic" src="${STILL[g.id]}"></p>` : ''}
<h2>How it works</h2><ol class="steps"><li><strong>Choose the ${esc(g.one)}</strong>On a blank (${usd(canvas)}), or cut and sewn from new 100% cotton (${usd(sewn)}).</li><li><strong>Choose the color</strong>Black and white cost nothing extra. Any other color is $40.</li><li><strong>Add graphics</strong>Pick from ${num(ARTWORK_POOL.length)} in the archive, bring your own picture or type words. Each is a layer: up to 24 on the front and 24 on the back. See the <a href="/make/clothing-graphic-editor/">graphic editor</a>.</li><li><strong>Place them</strong>Drag, turn and scale each one on the 3D garment, or see it on a model with your own build.</li><li><strong>Choose a size and order</strong>We print it and send it.</li></ol>
<h2>Print sizes</h2><div class="prose"><ul><li>Full back: ${BACK_SIZES.full.w} × ${BACK_SIZES.full.h} in</li><li>Medium back: ${BACK_SIZES.medium.w} × ${BACK_SIZES.medium.h} in</li>${top ? '<li>Edge to edge: the whole panel, same price</li>' : ''}<li>Whole garment: everything seen from that side${top ? ', sleeves included' : ', both legs'}, same price</li></ul></div>
${chart(g.id) ? `<h2>Sizes of the blank</h2>${chart(g.id)}` : ''}<h2>Shape it yourself</h2><p>To change the cut and not only the print, open the <a href="/make/sewing-pattern-maker/">pattern maker</a>${{ tee: ' or read about the <a href="/make/t-shirt-pattern/">T-shirt pattern</a>', hoodie: ' or read about the <a href="/make/hoodie-pattern/">hoodie pattern</a>', shorts: ' or read about the <a href="/make/shorts-pattern/">shorts pattern</a>', sweatpants: ' or read about the <a href="/make/trousers-pattern/">trousers pattern</a>' }[g.id] || ''}.</p><h2>More to make</h2>${makeNear(url)}` });
}
const PIECE = n => n.replace(/^(Right|Left) (.*)$/, (_, s, r) => r[0].toUpperCase() + r.slice(1));
for (const p of PATTERNS) {
  const url = `/make/${p.slug}/`, b = blocks.blocks[p.kind], img = `/images/patterns/${p.kind}.svg`, same = new Map();
  for (const q of b.pieces) { const k = PIECE(q.name); const s = same.get(k); if (s) s.n += q.cut; else same.set(k, { ...q, n: q.cut }); }
  page(url, { title: `${p.name}: Free Pieces, Sizes & Sewing Order`, h1: p.name, kw: p.kw, description: `A free ${p.one} sewing pattern: ${b.pieces.length} pieces with measurements, cloth needed by size and sewing order. Change it online and download a PDF.`,
    body: `<p class="lede">${b.pieces.length} pieces, ${esc(b.fabric.M.split(' wide')[0].replace(' cm', ' cm wide'))} cloth in size M. Free to change and download.</p><p><a class="go" href="/lab#make">Open the pattern maker</a></p>
<div class="pattern"><img width="1255" height="1083" alt="The pieces of the ${esc(p.one)} pattern in size M, with cutting lines, sewing lines and notches" src="${img}"></div>
<h2>The pieces, size M</h2><div class="scroll"><table><thead><tr><th scope="col">Piece</th><th scope="col">Cut</th><th scope="col">Widest</th><th scope="col">Longest</th></tr></thead><tbody>${[...same].map(([n, q]) => `<tr><th scope="row">${esc(n)}</th><td>${q.n}${q.n === 2 ? ', mirrored' : ''}</td><td>${(q.w / 10).toFixed(1)} cm (${inch(q.w)} in)</td><td>${(q.h / 10).toFixed(1)} cm (${inch(q.h)} in)</td></tr>`).join('')}</tbody></table></div><p class="fine">Without seam allowance. The files add 10 mm on seams and 25 mm on hems.</p>
<h2>Cloth to buy</h2><div class="scroll"><table><thead><tr>${Object.keys(b.fabric).map(s => `<th scope="col">${esc(s)}</th>`).join('')}</tr></thead><tbody><tr>${Object.values(b.fabric).map(f => `<td>${esc((f || '').match(/^[\d.]+ m/)?.[0] || '')}</td>`).join('')}</tr></tbody></table></div><p class="fine">Length of cloth 150 cm (59 in) wide. Buy a little more to match stripes or allow for shrinking.</p>
<h2>Sewing order</h2><ol class="steps">${p.sew.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
<h2>Changes to try</h2><div class="prose"><ul>${p.change.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
<h2>Before you cut</h2><p><a href="/make/how-to-measure-yourself/">Measure yourself</a>, <a href="/make/how-to-print-a-sewing-pattern/">print the pattern at full size</a>, and look up any mark you do not know in the <a href="/make/sewing-pattern-symbols/">symbols list</a>.</p><h2>More to make</h2>${makeNear(url)}`,
    ld: [howto('How to sew a ' + p.one, p.name, p.sew.map(s => [clip(s, 60), s]))], images: [[img, p.name]] });
}
const sizeTable = () => { const keys = [['bust', 'Chest'], ['waist', 'Waist'], ['hip', 'Hips'], ['neck', 'Neck'], ['shoulder', 'Shoulder'], ['armLength', 'Arm'], ['inseam', 'Inseam'], ['height', 'Height']], sizes = Object.keys(blocks.sizes); return `<h2>Body sizes our patterns are cut to</h2><div class="scroll"><table><thead><tr><th scope="col">cm (in)</th>${sizes.map(s => `<th scope="col">${esc(s)}</th>`).join('')}</tr></thead><tbody>${keys.map(([k, n]) => `<tr><th scope="row">${n}</th>${sizes.map(s => `<td>${Math.round(blocks.sizes[s][k] / 10)} (${inch(blocks.sizes[s][k])})</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="fine">These are for the pattern maker. Printed blanks have their own <a href="/size-guide">size guide</a>.</p>`; };
for (const g of GUIDES) {
  const url = `/make/${g.slug}/`;
  const body = `<p class="lede">${esc(g.about)}</p>${g.slug === 'sewing-pattern-maker' ? `<p><a class="go" href="/lab#make">Open the pattern maker</a></p><div class="pattern"><img width="1255" height="1083" alt="A hoodie pattern drawn by the pattern maker" src="/images/patterns/hoodie.svg"></div>` : ''}${g.go ? `<p><a class="go" href="${g.go[0]}">${esc(g.go[1])}</a></p>` : ''}${(g.body || []).map(([h, ps]) => `<h2>${esc(h)}</h2><div class="prose">${ps.map(p => p.startsWith('<ul') ? p : `<p>${p}</p>`).join('')}</div>`).join('')}${g.steps ? `<ol class="steps">${g.steps.map(([n, t]) => `<li><strong>${esc(n)}</strong>${t}</li>`).join('')}</ol>` : ''}${g.table ? `<div class="scroll"><table class="pair"><tbody>${g.table.map(([n, t]) => `<tr><th scope="row">${esc(n)}</th><td>${esc(t)}</td></tr>`).join('')}</tbody></table></div><div class="pattern" style="margin-top:28px"><img loading="lazy" width="1255" height="1083" alt="A T-shirt pattern showing cutting lines, sewing lines, notches and grainlines" src="/images/patterns/tshirt.svg"></div>` : ''}${g.sizes ? sizeTable() : ''}<h2>Patterns to start from</h2>${links(PATTERNS.map(p => [`/make/${p.slug}/`, p.name]))}<h2>More guides</h2>${links([...GUIDES, ...MAKE_GARMENTS].filter(x => x !== g).map(x => [`/make/${x.slug}/`, x.name]))}`;
  page(url, { title: g.title, h1: g.name, kw: g.kw, description: g.about, body, ld: [...(g.howto ? [howto(g.name, g.about, g.steps)] : []), ...(g.slug === 'clothing-graphic-editor' ? [{ '@type': 'WebApplication', name: 'The Garment Lab', url: SITE + '/lab', applicationCategory: 'DesignApplication', operatingSystem: 'Any, in a web browser', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }] : []), ...(g.slug === 'sewing-pattern-maker' ? [{ '@type': 'WebApplication', name: 'The Garment Lab pattern maker', url: SITE + '/lab', applicationCategory: 'DesignApplication', operatingSystem: 'Any, in a web browser', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }] : [])] });
}
page('/make/', { title: 'Make Your Own Clothes: Design Online or Draft a Pattern', h1: 'Make your own clothes', kw: ['make your own clothes', 'design your own clothes', 'build your own clothes', 'create your own clothing', 'custom clothing maker', 'design clothes online free', 'online clothing designer', 'clothing design app free', 'make custom clothes online', 'design your own outfit', '3d clothing designer', 'custom clothes no minimum'],
  description: 'Design your own clothes in 3D and have one made, or draft your own sewing pattern and download it free. T-shirts, hoodies, trousers, skirts and dresses.',
  body: `<p class="lede">Two ways: put graphics on a garment and have us make one, or draw the pattern yourself and sew it at home.</p><p><a class="go" href="/lab">Design a garment</a><a class="go" href="/lab#make">Draw a pattern</a></p><h2>Design one and we make it</h2>${links(MAKE_GARMENTS.map(x => [`/make/${x.slug}/`, x.name, 'from ' + usd(OFFERINGS.canvas[x.id].priceCents)]))}<h2>Patterns to change and sew</h2>${cards(PATTERNS.map(p => ({ url: `/make/${p.slug}/`, img: `/images/patterns/${p.kind}.svg`, name: p.name, note: blocks.blocks[p.kind].pieces.length + ' pieces' })), true).replaceAll('<img ', '<img style="background:#f7f4ec;object-fit:contain" ')}<h2>Learn pattern making</h2>${links(GUIDES.map(x => [`/make/${x.slug}/`, x.name]))}` });

// ---------- games ----------
const gameLd = g => ({ '@type': 'VideoGame', '@id': SITE + '/games/' + g.slug + '/#game',
  inLanguage: 'en', screenshot: SITE + '/images/games/' + g.img + '.webp',
  potentialAction: { '@type': 'PlayAction', target: SITE + g.play }, name: g.name, url: SITE + `/games/${g.slug}/`, description: g.about, image: `${SITE}/images/games/${g.img}.webp`, genre: g.genre, gamePlatform: 'Web browser', operatingSystem: 'Any, in a web browser', applicationCategory: 'Game', playMode: 'SinglePlayer', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'Break Thy Rule', url: SITE + '/' } });
const gameCard = g => ({ url: `/games/${g.slug}/`, img: `/images/games/${g.img}.webp`, name: g.name, note: g.about.split('. ')[0].replace(/\.$/, '') + '.', w: 720, h: 450 });
for (const g of GAMES) {
  const near = GAMES.filter(x => x !== g).sort((a, b) => b.in.filter(k => g.in.includes(k)).length - a.in.filter(k => g.in.includes(k)).length).slice(0, 3);
  page(`/games/${g.slug}/`, { title: g.title, h1: g.name, kw: g.kw, image: `/images/games/${g.img}.webp`, description: g.summary, preload: `<meta property="og:image:alt" content="${esc(g.alt)}"><meta name="twitter:image:alt" content="${esc(g.alt)}">`, ld: [gameLd(g)], images: [[`/images/games/${g.img}.webp`, g.name]],
    body: `<p class="lede">${esc(g.about)}</p><p><a class="go" href="${esc(g.play)}">Play ${esc(g.name)}</a></p><img class="shot" width="${g.slug === 'dimintorman' ? 1200 : 720}" height="${g.slug === 'dimintorman' ? 420 : 450}" fetchpriority="high" alt="${esc(g.alt)}" src="/images/games/${g.img}.webp">${g.warn ? `<p><b>${esc(g.warn)}</b></p>` : ''}
<h2>Getting started in ${esc(g.name)}</h2><p>${esc(g.tip)}</p>
${g.slug === 'breakline' ? '<p><a href="/breakline.html?map=nuapple">Play the Nu Apple map in BREAKLINE</a> or explore the city in the separate <a href="/games/nu-apple/">Nu Apple parkour game</a>.</p>' : ''}
<h2>In the game</h2><div class="prose"><ul>${g.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>
<h2>Controls</h2><div class="scroll"><table class="pair"><tbody>${g.keys.map(([k, t]) => `<tr><th scope="row"><kbd>${esc(k)}</kbd></th><td>${esc(t)}</td></tr>`).join('')}</tbody></table></div><p>On a phone the buttons are on the screen.</p>
<h2>What you need</h2><p>A web browser on a computer or a phone. It is free, there is nothing to install and no account to make. ${g.slug === 'one-world' ? 'Everyone can watch the same world develop. You can also enter your own village.' : 'Play solo or against computer-controlled opponents, depending on the mode.'}</p>
<h2>Play next</h2>${cards(near.map(gameCard), true)}<h2>By kind</h2>${links(GENRES.map(x => [`/games/${x.slug}/`, x.name]))}` });
}
for (const k of GENRES) {
  const list = GAMES.filter(g => g.in.includes(k.slug)), url = `/games/${k.slug}/`;
  page(url, { title: k.title, h1: k.name, kw: k.kw, image: `/images/games/${list[0].img}.webp`, description: `${k.about} ${list.map(g => g.name).join(', ')}.`, ld: [listLd(k.name, url, list.map(gameCard))],
    body: `<p class="lede">${esc(k.about)}</p>${cards(list.map(gameCard), true)}${list.map(g => `<h2>${esc(g.name)}</h2><p>${esc(g.about)}</p><div class="prose"><ul>${g.facts.slice(0, 3).map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>${g.warn ? `<p class="fine">${esc(g.warn)}</p>` : ''}<p><a class="go" href="${esc(g.play)}">Play ${esc(g.name)}</a></p>`).join('')}<h2>Other games</h2>${links([...GENRES.filter(x => x !== k).map(x => [`/games/${x.slug}/`, x.name]), ['/games/', 'All games']])}` });
}
page('/games/', { title: 'Free Browser Games: Shooters, Horror, Parkour & More', h1: 'Free browser games', kw: ['free games', 'free browser games', 'fun games online', 'fun free games', 'games no download', '3d browser games', 'free online games to play', 'games to play when bored', 'free pc games no download', 'cool browser games', 'indie browser games', 'free games on phone browser', 'single player browser games'],
  description: `${GAMES.length} free 3D games that run in your browser: a team shooter, horror, stealth, parkour, basketball and a living world. No download and no account.`,
  body: `<p class="lede">${GAMES.length} games made by Break Thy Rule. Free, in 3D, on a computer or a phone. Nothing to download.</p>${cards(GAMES.map(gameCard), true)}<h2>By kind</h2>${links(GENRES.map(x => [`/games/${x.slug}/`, x.name]))}`, ld: [listLd('Free browser games', '/games/', GAMES.map(gameCard))] });

for (const b of livingBooks.filter(b=>b.added)) pages.set(b.url, edition(b));
// ---------- sitemap ----------
const FIXED = ['/', '/returns/', '/clothing/', '/library/', '/make/', '/games/', '/lab', '/gallery', '/archive', '/about', '/core.html', '/accessories.html', '/belts.html', '/size-guide', '/showroom-start.html', '/cowninja.html', '/breakline.html', '/valley.html', '/one-world.html', '/showroom.html'];
// The Knowledge Tree: all of it but the second, frank reading of the same branches, and its search page.
export function knowledge(dir = 'knowledge', out = []) {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    if (e.isDirectory()) { if (!/^(?:assets|adult)$/.test(e.name)) knowledge(dir + '/' + e.name, out); }
    else if (e.name.endsWith('.html') && e.name !== 'search.html') out.push('/' + dir + '/' + (e.name === 'index.html' ? '' : e.name));
  }
  return out;
}
// Read only the JSON literals used on /gallery, including the owner's exclusions.
const wallScript = read('site/gallery-wall.js').replaceAll('\r\n','\n');
function literal(start, end) {
  const offset=wallScript.indexOf(start), from=offset+start.length, to=wallScript.indexOf(end,from);
  if(offset<0 || to<0) throw Error('Gallery data changed: '+start);
  return JSON.parse(wallScript.slice(from,to));
}
const excludedPhotos = new Set([...literal('const excluded=new Set(',');'),...literal('const removedGalleryImages=new Set(',');')]);
const photos = literal('const gallery=',';\n');
const restored = literal('const restoredGarments=',';gallery.items.splice');
const byPhoto=new Map(items.map(id=>[products[id].image.split('?')[0],'/product?item='+id]));
for(const item of json('site/data/garment-wall.json').items)
  if(item.href && items.includes(item.href.split('=')[1])) byPhoto.set(item.src,item.href);
const activePhotos=photos.items.filter(p=>!excludedPhotos.has(p.id));
activePhotos.splice(2,0,...restored.filter(p=>!excludedPhotos.has(p.id)));
export const galleryPhotos=[...new Map(activePhotos.map(p=>[p.src,p])).values()];
export function galleryHTML(source){
  const graph={'@context':'https://schema.org','@type':'ImageGallery',name:'Break Thy Rule — Worn in real life',url:SITE+'/gallery',
    image:galleryPhotos.map(p=>({'@type':'ImageObject',contentUrl:SITE+p.src,caption:p.alt,
      ...(byPhoto.has(p.src)?{about:{'@type':'Thing',url:SITE+byPhoto.get(p.src)}}:{})}))};
  const fallback=galleryPhotos.map(p=>`<a href="${esc(byPhoto.get(p.src)||p.src)}"><img loading="lazy" width="240" src="${esc(p.src)}" alt="${esc(p.alt)}"></a>`).join('');
  return source.replace(/<!--gallery-index-->[\s\S]*?<!--end-gallery-index-->/g,'')
    .replace('</main>',()=>`<!--gallery-index--><script type="application/ld+json">${JSON.stringify(graph).replace(/</g,'\\u003c')}</script><noscript>${fallback}</noscript><!--end-gallery-index--></main>`);
}
export const addresses = () => [...new Set([...FIXED, ...archiveProducts.map(p=>p.path), ...prints.map(p=>p.url), ...pages.keys(), ...items.map(id => '/product?item=' + id), ...editions.map(p=>p.path), ...knowledge()])];
export const booksSitemap = () => sitemap(livingBooks.map(b=>b.url));
export function sitemap(urls=addresses()) {
  const pic = ([src, cap]) => `<image:image><image:loc>${esc(SITE + src.split('?')[0])}</image:loc></image:image>`;
  const own = new Map(items.map(id => ['/product?item=' + id, [[products[id].image, '']]]));
  for(const p of archiveProducts) own.set(p.path,[[p.image,'']]);
  own.set('/gallery',galleryPhotos.map(p=>[p.src,p.alt]));
  for(const p of prints) own.set(p.url,[[p.src,p.caption],[p.poster,p.caption]]);
  for(const p of editions) own.set(p.path,[[p.image,p.name]]);
  for(const b of livingBooks) if(b.cover?.startsWith('/images/') && has(b.cover)) own.set(b.url,[[b.cover,b.title]]);
  // No lastmod: every build would claim that every page is new, and Google stops believing dates like that.
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map(u => `<url><loc>${esc(SITE + u)}</loc>${(pages.get(u)?.images || own.get(u) || []).slice(0, 1000).map(pic).join('')}</url>`).join('\n')}\n</urlset>\n`;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const library = existingPages();
  if (!process.argv.includes('--check')) {
    writeArchive();
    fs.writeFileSync(path.join(root,'gallery.html'),galleryHTML(read('gallery.html')));
    for (const [url, html] of library) fs.writeFileSync(path.join(root,url,url.endsWith('/')?'index.html':''),html);
    for (const [url, p] of pages) { const dir = path.join(root, url); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), p.html); }
    fs.writeFileSync(path.join(root, 'sitemap.xml'), sitemap());
    fs.writeFileSync(path.join(root, 'sitemap-books.xml'), booksSitemap());
  }
  console.log(`guide pages: ${pages.size}; sitemap: ${addresses().length} addresses, ${num(totalBooks)} books listed`);
  if (process.argv.includes('--keywords')) import('./keywords.mjs').then(k => k.write()); // not awaited: it imports this file
}
