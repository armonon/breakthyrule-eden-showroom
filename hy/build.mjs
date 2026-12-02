#!/usr/bin/env node
// Builds the hy storefront pages from the catalog into hy/public. Run after any catalog change:
//   node hy/build.mjs                 review build: every product, pages marked noindex
//   HY_SITE_MODE=live node hy/build.mjs   launch build: only products with "published": true
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)), out = join(root, 'public');
const read = name => JSON.parse(readFileSync(join(root, 'catalog', name), 'utf8'));
const catalog = read('products.json'), charts = read('size-charts.json'), business = read('business.json');
const live = process.env.HY_SITE_MODE === 'live';
// Where the garments are made, as approved by the owner. Shown only on cut-and-sewn garments.
const madeIn = business.madeIn?.text || '';
const SEWN = new Set(['tops', 'bottoms', 'outerwear']), isSewn = product => SEWN.has(product.section) || product.slug === 'underwear';
const products = catalog.products.filter(p => !live || p.published);
const esc = value => String(value ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const origin = business.domain ? `https://${business.domain}` : '';
const V = Date.now().toString(36);

const image = (product, color, view) => `/images/products/${product.slug}/${color}-${view}.${product.media.ext}`;
const small = (product, color, view) => product.media.ext === 'webp' ? image(product, color, view).replace(/\.webp$/, '-640.webp') : image(product, color, view);
const srcset = (product, color, view, sizes) => product.media.ext === 'webp' ? ` srcset="${small(product, color, view)} 640w, ${image(product, color, view)} 1600w" sizes="${sizes}"` : '';
const GRID_SIZES = '(max-width: 980px) 50vw, 25vw';
const mediaColors = product => product.media.colors || product.colors;
const cardView = product => product.media.views.includes('quarter') && ['boots', 'belt'].includes(product.slug) ? 'quarter' : product.media.views[0];
const viewLabel = { front: 'Front', back: 'Back', quarter: 'Three-quarter', side: 'Side', top: 'From above', pair: 'Pair', 'detail-top': 'Detail: top', 'detail-hem': 'Detail: lower edge', 'detail-mid': 'Detail: buckle', detail: 'Detail' };
const mediaNote = product => product.media.kind === 'flat' ? 'Design drawing' : product.readiness.design === 'study' ? 'Design study' : '3D render';
const title = value => value[0].toUpperCase() + value.slice(1);
const sectionName = id => catalog.sections.find(s => s.id === id).name;

const NAV = [['Shop', '/shop.html'], ...catalog.sections.map(s => [s.name, `/${s.id}.html`]), ['Bulk', '/bulk.html'], ['About', '/about.html']];
const wordmark = '<svg class="wordmark" viewBox="-2 -8 122 156" role="img" aria-label="hy"><path d="M10 0V100M10 70C10 52 19 41 31 41C43 41 52 52 52 70V100M108 140V40M108 70C108 88 99 99 87 99C75 99 66 88 66 70V40" fill="none" stroke="currentColor" stroke-width="15" stroke-linejoin="round"/></svg>';

function layout({ path, title, description, page, body, noindex = false, wide = false }) {
  const full = title ? `${title} — hy` : 'hy — plain clothing in black and white';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
${!live || noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
${origin ? `<link rel="canonical" href="${origin}${path === '/index.html' ? '/' : path}">` : ''}
<meta property="og:site_name" content="hy">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
${origin ? `<meta property="og:image" content="${origin}/brand/hy-social.png"><meta name="twitter:card" content="summary_large_image">` : ''}
<meta name="theme-color" content="#f6f5f2">
<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/hy.css?v=${V}">
<script type="module" src="/js/hy.js?v=${V}"></script>
</head>
<body data-page="${page}" data-build="${live ? 'live' : 'review'}">
<a class="skip" href="#main">Skip to content</a>
<div class="review-bar" id="review-bar" hidden>Review build. Products shown here are designs in development and are not for sale unless a price is shown.</div>
<header class="site-header">
  <a class="brand" href="/" aria-label="hy home">${wordmark}</a>
  <nav class="nav" aria-label="Main">${NAV.map(([name, href]) => `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav>
  <div class="tools">
    <form class="search" action="/shop.html" role="search"><label class="sr" for="q">Search products</label><input id="q" name="q" type="search" placeholder="Search" autocomplete="off"></form>
    <a class="bag-link" href="/bag.html">Bag <span id="bag-count" aria-label="items in bag">0</span></a>
    <details class="menu"><summary aria-label="Menu">Menu</summary><nav aria-label="Menu">${NAV.map(([name, href]) => `<a href="${href}">${name}</a>`).join('')}<a href="/fit.html">Fit and sizing</a><a href="/support.html">Support</a></nav></details>
  </div>
</header>
<main id="main"${wide ? ' class="wide"' : ''}>
${body}
</main>
<footer class="site-footer">
  <div class="foot-brand">${wordmark}<p>Plain clothing in black and white.<br>One piece or many.${madeIn ? '<br>Clothing cut and sewn in Los Angeles.' : ''}</p></div>
  <nav aria-label="Shop"><h2>Shop</h2><a href="/shop.html">All products</a><a href="/collections/black.html">All black</a><a href="/collections/white.html">All white</a>${catalog.sections.map(s => `<a href="/${s.id}.html">${s.name}</a>`).join('')}</nav>
  <nav aria-label="Help"><h2>Help</h2><a href="/fit.html">Fit and sizing</a><a href="/bulk.html">Bulk orders</a><a href="/support.html">Support</a><a href="/order.html">Order status</a></nav>
  <nav aria-label="Company"><h2>hy</h2><a href="/about.html">About</a><a href="/shipping.html">Shipping</a><a href="/returns.html">Returns</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a></nav>
</footer>
</body>
</html>
`;
}

const card = (product, only) => {
  const colors = only ? [only] : mediaColors(product), view = cardView(product);
  return `<a class="card" href="/product/${product.slug}.html" data-product="${product.id}" data-section="${product.section}" data-colors="${product.colors.join(' ')}" data-fits="${product.fits.map(f => f.name).join('|')}" data-sizes="${product.sizes.join('|')}" data-search="${esc([product.name, product.family, sectionName(product.section), product.summary, ...product.fits.map(f => f.name), ...product.colors].join(' ').toLowerCase())}">
  <span class="tile"><img src="${small(product, colors[0], view)}"${srcset(product, colors[0], view, GRID_SIZES)} alt="${esc(product.name)} in ${colors[0]}, ${viewLabel[view].toLowerCase()}" loading="lazy" width="800" height="1000">${colors[1] ? `<img class="alt" src="${small(product, colors[1], view)}"${srcset(product, colors[1], view, GRID_SIZES)} alt="" loading="lazy" width="800" height="1000">` : ''}</span>
  <span class="card-text"><span class="card-name">${esc(product.name)}</span><span class="card-meta">${product.fits.length ? product.fits.map(f => f.name).join(' · ') : esc(product.sizes.length > 1 ? `${product.sizes.length} sizes` : product.sizes[0])}</span><span class="card-state" data-state></span></span>
  <span class="swatches" aria-hidden="true">${product.colors.map(c => `<i class="sw sw-${c}"></i>`).join('')}</span>
</a>`;
};
const fitStrip = product => product.fitDrawings?.length ? `<div class="fit-compare">${product.fits.filter(f => product.fitDrawings.includes(f.name)).map(f => `<figure><span class="tile"><img src="/images/products/${product.slug}/fit-${f.name.toLowerCase()}.svg" alt="${esc(product.name)} — ${f.name}, front drawing" loading="lazy" width="800" height="1000"></span><figcaption><strong>${f.name}</strong>${f.status === 'source-recovered' ? 'The cut in the images' : f.status === 'study' ? 'Study' : 'Proposed'}</figcaption></figure>`).join('')}</div>` : '';
const grid = list => `<div class="grid" id="grid">${list.map(p => card(p)).join('\n')}</div>`;
const lead = (kicker, heading, text) => `<section class="lead">${kicker ? `<p class="kicker">${kicker}</p>` : ''}<h1>${heading}</h1>${text ? `<p class="lead-text">${text}</p>` : ''}</section>`;

const pages = {};
const pick = slug => products.find(p => p.slug === slug);

// ---------- Home ----------
{
  const heroes = [['hoodie', 'black', 'front'], ['tee', 'white', 'quarter'], ['boots', 'white', 'quarter']].filter(([s]) => pick(s));
  const highlights = ['tee', 'hoodie', 'sweatpants', 'boots'].map(pick).filter(Boolean);
  pages['/index.html'] = layout({ path: '/index.html', title: '', page: 'home', wide: true, description: 'hy makes plain, well-cut clothing in black and white, sold one piece at a time or in bulk.',
    body: `<section class="hero">
  <div class="hero-copy"><h1>Plain clothing,<br>cut properly.</h1><p>Black and white. Nothing printed on it.${madeIn ? ' Clothing cut and sewn in Los Angeles.' : ''} Buy one piece or a few hundred.</p><p class="actions"><a class="button" href="/shop.html">Shop all</a><a class="button ghost" href="/bulk.html">Bulk orders</a></p></div>
  <div class="hero-tiles">${heroes.map(([s, c, v]) => `<a class="tile" href="/product/${s}.html"><img src="${image(pick(s), c, v)}" alt="${esc(pick(s).name)} in ${c}" width="800" height="1000"${s === heroes[0][0] ? ' fetchpriority="high"' : ' loading="lazy"'}><span>${esc(pick(s).name)}</span></a>`).join('')}</div>
</section>
<section class="band"><h2>A small range, two colours.</h2><p>hy is a small range of everyday clothing: tops, bottoms, a jacket, boots and the things worn with them. Every piece comes in black or white, and each one is drawn to work with the rest.</p></section>
<section class="categories" aria-label="Categories">${catalog.sections.map(s => { const first = products.find(p => p.section === s.id); return first ? `<a class="category" href="/${s.id}.html"><span class="tile"><img src="${image(first, mediaColors(first)[0], cardView(first))}" alt="" loading="lazy" width="800" height="1000"></span><span class="category-name">${s.name}</span><span class="category-list">${products.filter(p => p.section === s.id).map(p => p.name).join(', ')}</span></a>` : ''; }).join('')}</section>
${products.length ? `<section class="colourways" aria-label="Shop by colour">${['black', 'white'].map(color => { const p = pick(color === 'black' ? 'hoodie' : 'tee') || products.find(x => x.colors.includes(color)); return p ? `<a class="colourway colourway-${color}" href="/collections/${color}.html"><span class="tile"><img src="${small(p, mediaColors(p).includes(color) ? color : mediaColors(p)[0], 'front')}" alt="" loading="lazy" width="800" height="1000"></span><span><strong>All ${color}</strong>Every piece in ${color}.</span></a>` : ''; }).join('')}</section>` : ''}
${highlights.length ? `<section class="section"><div class="section-head"><h2>Start here</h2><a href="/shop.html">See everything</a></div><div class="grid four">${highlights.map(p => card(p)).join('')}</div></section>` : ''}
<section class="story">
  ${products.length ? `<div class="tile"><img src="${pick('hoodie') ? image(pick('hoodie'), 'white', 'detail-top') : image(products[0], mediaColors(products[0])[0], cardView(products[0]))}" alt="${pick('hoodie') ? 'Hood and neckline of the white hoodie' : ''}" loading="lazy" width="800" height="1000"></div>` : ''}
  <div><h2>Fit is the design.</h2><p>With no graphics, the cut is all there is. Each piece is offered in named fits (Slim, Oversized, Loose) and each fit is its own pattern: where the shoulder sits, how wide the sleeve is, where the hem lands.</p><p>The fit pages say plainly which cut a picture shows and give the measurements we have confirmed.</p><p class="actions"><a class="button ghost" href="/fit.html">Fit and sizing</a></p></div>
</section>
<section class="band bulk-band"><h2>Buying for a team, a shop or a print run?</h2><p>Tell us the products, colours, sizes and quantities. We reply with availability and a quote.</p><p class="actions"><a class="button" href="/bulk.html">Start a bulk request</a></p></section>` });
}

// ---------- Shop and categories ----------
const filters = `<form class="filters" id="filters" aria-label="Filter products">
  <label>Search<input type="search" name="q" id="filter-q" placeholder="Tee, boots, black…"></label>
  <label>Category<select name="section"><option value="">All</option>${catalog.sections.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
  <label>Colour<select name="color"><option value="">Any</option><option value="black">Black</option><option value="white">White</option><option value="silver">Silver</option></select></label>
  <label>Fit<select name="fit"><option value="">Any</option><option>Slim</option><option>Oversized</option><option>Loose</option></select></label>
  <label>Size<select name="size"><option value="">Any</option>${[...new Set(products.flatMap(p => p.sizes))].map(s => `<option>${esc(s)}</option>`).join('')}</select></label>
  <label>Availability<select name="state"><option value="">Everything</option><option value="buy">Available to buy</option><option value="inquiry">By bulk request</option></select></label>
  <button type="reset" class="link">Clear</button>
</form>
<p class="result-count" id="result-count" aria-live="polite"></p>`;
const empty = '<p class="empty" id="empty" hidden>No products match those filters. <button type="button" class="link" id="empty-clear">Clear filters</button></p>';
pages['/shop.html'] = layout({ path: '/shop.html', title: 'Shop all', page: 'shop', wide: true, description: 'Every hy product: tops, bottoms, outerwear, footwear, accessories and essentials in black and white.', body: lead('', 'Shop all', products.length ? `${products.length} ${products.length === 1 ? 'product' : 'products'} in black and white.` : 'The first products are not on sale yet.') + filters + grid(products) + empty });
const sectionCopy = { tops: 'Tees, thermals, polos, crewnecks, hoodies and zip hoodies.', bottoms: 'Sweatpants, sweat shorts and waxed denim.', outerwear: 'The trucker jacket.', footwear: 'The boot.', accessories: 'Belts, chains and backpacks.', essentials: 'Underwear and socks.' };
for (const section of catalog.sections) {
  const list = products.filter(p => p.section === section.id);
  pages[`/${section.id}.html`] = layout({ path: `/${section.id}.html`, title: section.name, page: 'category', wide: true, description: `hy ${section.name.toLowerCase()}: ${sectionCopy[section.id]}`, body: lead('<a href="/shop.html">Shop</a>', section.name, sectionCopy[section.id]) + (list.length ? grid(list) : '<p class="empty">Nothing in this category is available yet.</p>') });
}

// ---------- Colour collections ----------
const COLLECTIONS = { black: 'Every piece offered in black.', white: 'Every piece offered in white.' };
for (const [color, text] of Object.entries(COLLECTIONS)) {
  const list = products.filter(p => p.colors.includes(color));
  pages[`/collections/${color}.html`] = layout({ path: `/collections/${color}.html`, title: title(color), page: 'category', wide: true, description: `hy in ${color}: ${list.map(p => p.name.toLowerCase()).join(', ')}.`, body: lead('<a href="/shop.html">Shop</a>', `All ${color}`, text) + (list.length ? `<div class="grid" id="grid">${list.map(p => card(p, mediaColors(p).includes(color) ? color : null)).join('\n')}</div>` : '<p class="empty">Nothing in this colour is available yet.</p>') });
}

// ---------- Product pages ----------
for (const product of products) {
  const colors = mediaColors(product), sizeLabel = { alpha: 'Size', waist: 'Waist (inches)', footwear: 'Size', belt: 'Size', length: 'Length', one: 'Size' }[product.sizeType];
  const gallery = colors.map(color => `<div class="gallery" data-gallery="${color}"${color === colors[0] ? '' : ' hidden'}>
    <div class="tile main"><img id="main-${color}" src="${image(product, color, product.media.views[0])}"${srcset(product, color, product.media.views[0], '(max-width: 980px) 100vw, 55vw')} alt="${esc(product.name)} in ${color}, ${viewLabel[product.media.views[0]].toLowerCase()}" width="800" height="1000"${color === colors[0] ? ' fetchpriority="high"' : ' loading="lazy"'}></div>
    <div class="thumbs" role="group" aria-label="${esc(product.name)} views, ${color}">${product.media.views.map((view, i) => `<button type="button" class="thumb" data-view="${view}" data-src="${image(product, color, view)}" data-srcset="${product.media.ext === 'webp' ? `${small(product, color, view)} 640w, ${image(product, color, view)} 1600w` : ''}" data-alt="${esc(product.name)} in ${color}, ${viewLabel[view].toLowerCase()}" aria-pressed="${i === 0}"><img src="${small(product, color, view)}" alt="${viewLabel[view]}" loading="lazy" width="160" height="200"></button>`).join('')}</div>
  </div>`).join('');
  const option = (name, legend, values, labels = v => v) => values.length ? `<fieldset class="option" data-option="${name}"><legend>${legend}</legend><div class="choices">${values.map((v, i) => `<label class="choice"><input type="radio" name="${name}" value="${esc(v)}"${values.length === 1 || (name !== 'size' && i === 0) ? ' checked' : ''}><span>${esc(labels(v))}</span></label>`).join('')}</div></fieldset>` : '';
  const jsonLd = live ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: `hy ${product.name}`, description: product.summary, brand: { '@type': 'Brand', name: 'hy' }, color: product.colors.join(', '), ...(origin ? { image: origin + image(product, colors[0], product.media.views[0]) } : {}) })}</script>` : '';
  pages[`/product/${product.slug}.html`] = layout({ path: `/product/${product.slug}.html`, title: product.name, page: 'product', wide: true, description: `hy ${product.name}. ${product.summary}`,
    body: `<article class="product" data-product="${product.id}">
  <div class="product-media">${gallery}${product.model ? `<div class="viewer tile" id="viewer" hidden><div class="viewer-stage" id="viewer-stage"></div><p class="viewer-help">Drag or use the arrow keys to turn. Scroll or pinch to zoom.</p><button type="button" class="button ghost viewer-close" id="viewer-close">Close 3D</button></div><p class="view3d-row"><button type="button" class="button ghost" id="view3d" data-model="${product.model.path}" data-model-colors="${product.model.colors.join(' ')}">Inspect in 3D</button></p>` : ''}<p class="media-note">${mediaNote(product)}${product.media.kind === 'flat' ? '. This product is still being designed; the drawing shows the intended shape.' : product.readiness.design === 'study' ? '. A study of the intended shape, not the finished product.' : '. Not a photograph of a finished garment.'}</p></div>
  <div class="product-info">
    <p class="kicker"><a href="/${product.section}.html">${sectionName(product.section)}</a></p>
    <h1>${esc(product.name)}</h1>
    <p class="price" id="price" aria-live="polite"></p>
    <p class="summary">${esc(product.summary)}</p>
    <form id="buy" class="buy" novalidate>
      ${option('fit', 'Fit', product.fits.map(f => f.name))}
      <p class="fit-note" id="fit-note"></p>
      ${option('color', 'Colour', product.colors, v => v[0].toUpperCase() + v.slice(1))}
      ${option('size', sizeLabel, product.sizes)}
      <p class="stock" id="stock" aria-live="polite"></p>
      <div class="buy-row"><label class="qty">Quantity<input type="number" name="quantity" id="quantity" min="1" max="10" value="1" inputmode="numeric"></label><button class="button" id="add" type="submit" disabled>Add to bag</button></div>
      <p class="buy-message" id="buy-message" role="status"></p>
    </form>
    <p class="bulk-link"><a href="/bulk.html?product=${product.id}">Need more than ten? Ask for a bulk quote.</a></p>
    <section class="detail"><h2>Details</h2><ul>${product.details.map(d => `<li>${esc(d)}</li>`).join('')}${madeIn && isSewn(product) ? `<li>${esc(madeIn)}</li>` : ''}</ul></section>
    ${product.fits.length ? `<section class="detail"><h2>Fits</h2><dl class="fits">${product.fits.map(f => `<dt>${esc(product.name)} — ${f.name}</dt><dd>${esc(f.note)}</dd>`).join('')}</dl>${product.fitDrawings?.length > 1 ? `<h3 class="compare-head">Compare fits</h3>${fitStrip(product)}` : ''}<p><a href="/fit.html#${product.slug}">Fit and sizing</a></p></section>` : `<section class="detail"><h2>Sizing</h2><p><a href="/fit.html#${product.slug}">Fit and sizing for the ${esc(product.name.toLowerCase())}</a></p></section>`}
    ${product.care?.length ? `<section class="detail"><h2>Care</h2><ul>${product.care.map(c => `<li>${esc(c)}</li>`).join('')}</ul></section>` : ''}
    <section class="detail" id="delivery" hidden><h2>Delivery and returns</h2><div id="delivery-text"></div></section>
  </div>
</article>
<script type="application/json" id="product-data">${JSON.stringify({ id: product.id, name: product.name, slug: product.slug, fits: product.fits, colors: product.colors, mediaColors: colors, sizes: product.sizes }).replace(/</g, '\\u003c')}</script>${jsonLd}` });
}

// ---------- Fit and sizing ----------
{
  const blocks = products.map(product => {
    const chart = product.source.sizeChartRef && charts.charts[product.source.sizeChartRef];
    const fits = product.fits.length ? `<dl class="fits">${product.fits.map(f => `<dt>${esc(product.name)} — ${f.name}</dt><dd>${esc(f.note)}</dd>`).join('')}</dl>` : `<p>Sizes: ${product.sizes.map(esc).join(', ')}.</p>`;
    // A supplier's chart is shown publicly only once the business confirms hy sells that exact garment.
    const table = chart && product.sizeChartConfirmed ? `<div class="table-wrap"><table><caption>${esc(product.name)}, measured flat, in inches</caption><thead><tr><th scope="col">Measure</th>${charts.sizes.map(s => `<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>${Object.entries(chart.rows).map(([row, values]) => `<tr><th scope="row">${row}</th>${values.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="pending" data-review-only>Measurements for this product are not confirmed yet.${chart ? ` A supplier reference chart exists (${esc(chart.name)}) and will be published once hy confirms it sells that garment.` : ''}</p>`;
    return `<section class="fit-block" id="${product.slug}"><h2><a href="/product/${product.slug}.html">${esc(product.name)}</a></h2>${fits}${fitStrip(product)}${table}</section>`;
  }).join('');
  pages['/fit.html'] = layout({ path: '/fit.html', title: 'Fit and sizing', page: 'fit', description: 'How hy cuts fit: Slim, Oversized and Loose explained, with measurements for each product.',
    body: lead('', 'Fit and sizing', 'Three named fits, each cut as its own pattern.') + `<section class="prose"><h2>The three fits</h2><dl class="fits"><dt>Slim</dt><dd>Follows the body. The shoulder seam sits on the shoulder, the sleeve is narrow, and the hem lands at the hip.</dd><dt>Oversized</dt><dd>The shoulder seam drops down the arm, the body and sleeve are wide, and the length stays short enough to keep its shape.</dd><dt>Loose</dt><dd>The shoulder sits where it normally would, with extra room through the body and leg.</dd></dl><h2>How we measure</h2><p>Garments are measured flat. Chest is across the front, 1 inch below the armhole. Length is from the highest point of the shoulder to the hem. Sleeve is from the shoulder seam to the cuff edge. Waist is across the relaxed waistband.</p></section>${blocks}` });
}

// ---------- Bulk ----------
pages['/bulk.html'] = layout({ path: '/bulk.html', title: 'Bulk orders', page: 'bulk', description: 'Request a quote for hy clothing in quantity: choose products, colours, sizes and quantities.',
  body: lead('', 'Bulk orders', 'For teams, shops, studios and print runs. List what you need and we reply with availability and a quote.') + `<form id="bulk" class="form" novalidate>
  <fieldset><legend>What you need</legend><div id="bulk-lines"></div><p><button type="button" class="button ghost" id="bulk-add">Add another line</button></p><p class="total" id="bulk-total" aria-live="polite"></p><p class="estimate" id="bulk-estimate" aria-live="polite"></p></fieldset>
  <fieldset><legend>Where and when</legend>
    <label>Ship to (city, region, country)<input name="destination" required autocomplete="off"></label>
    <label>When you need it<input name="timeline" placeholder="A date or a rough window"></label>
    <label>Anything else we should know<textarea name="notes" rows="4"></textarea></label>
  </fieldset>
  <fieldset><legend>Your details</legend>
    <label>Name<input name="name" required autocomplete="name"></label>
    <label>Email<input name="email" type="email" required autocomplete="email"></label>
    <label>Company or organisation (optional)<input name="company" autocomplete="organization"></label>
  </fieldset>
  <p class="form-error" id="bulk-error" role="alert"></p>
  <button class="button" type="submit">Send request</button>
</form>
<section id="bulk-done" class="done" hidden tabindex="-1"><h2>Request received</h2><p id="bulk-done-text"></p><p><a class="button ghost" href="/shop.html">Back to the shop</a></p></section>
<script type="application/json" id="bulk-data">${JSON.stringify(products.map(p => ({ id: p.id, name: p.name, fits: p.fits.map(f => f.name), colors: p.colors, sizes: p.sizes }))).replace(/</g, '\\u003c')}</script>` });

// ---------- About ----------
pages['/about.html'] = layout({ path: '/about.html', title: 'About', page: 'about', description: 'hy is a small range of plain clothing in black and white, designed around fit.',
  body: lead('', 'About hy', 'Clothing you do not have to think about.') + `<section class="prose">
<p>hy makes the plain things: a tee, a hoodie, sweatpants, a jacket, a pair of boots. Black or white. No graphics, no slogans, no logo on the outside.</p>
<p>That leaves the parts that decide whether you keep wearing something: how it fits, what it is made of, and how it is put together. We spend our time there.${madeIn ? ' Our clothing is cut and sewn in Los Angeles.' : ''} Each piece is offered in named fits, and each fit is its own pattern.</p>
<p>The range is small on purpose. A short list of product families that are meant to be worn together, so a choice here is quick: pick the piece, the fit, black or white, and your size.</p>
<p>The same garments are sold one at a time and in quantity. A studio can order two hundred tees for printing as easily as one person can order a hoodie.</p>
<h2>The mark</h2><p>The hy wordmark is two letters drawn from one shape: turn the h upside down and it becomes the y. It reads the same on a neck label whichever way the garment is hanging.</p>
<h2>hy and BreakThyRule</h2><p>BreakThyRule builds its printed collections on hy garments. hy is where to buy those garments plain.</p>
</section>` });

// ---------- Support and policies: only approved business facts are printed ----------
const fact = (value, text) => value ? text(value) : '';
const pendingNote = what => `<p class="pending" data-review-only>${what} has not been confirmed for launch yet.</p>`;
pages['/support.html'] = layout({ path: '/support.html', title: 'Support', page: 'support', description: 'Help with hy orders: contact, shipping, returns, care and order status.',
  body: lead('', 'Support', '') + `<section class="prose">
<h2>Order status</h2><p>The link in your order confirmation opens your order page, which shows payment, production and shipping status. <a href="/order.html">Open an order</a>.</p>
<h2>Contact</h2>${fact(business.supportEmail, v => `<p>Email <a href="mailto:${esc(v)}">${esc(v)}</a>.</p>`) || pendingNote('The support address')}
<h2>Bulk orders</h2><p>Use the <a href="/bulk.html">bulk request form</a>. It records the products, sizes and quantities so we can answer with a quote.</p>
<h2>Shipping</h2><p>See <a href="/shipping.html">shipping</a>.</p>
<h2>Returns</h2><p>See <a href="/returns.html">returns</a>.</p>
<h2>Care</h2><p>Care instructions are printed on each garment's label and listed on its product page once the fabric is confirmed.</p>
</section>` });
const policy = (path, title, description, value, what) => { pages[path] = layout({ path, title, page: 'policy', description, noindex: !value, body: lead('', title, '') + `<section class="prose">${value ? String(value).split(/\n\n+/).map(p => `<p>${esc(p)}</p>`).join('') : pendingNote(what)}</section>` }); };
policy('/shipping.html', 'Shipping', 'Where hy ships, what it costs and how long dispatch takes.', business.shipping.regions && business.shipping.rates && [business.shipping.regions, business.shipping.rates, business.shipping.dispatch, business.shipping.carrier].filter(Boolean).join('\n\n'), 'The shipping policy');
policy('/returns.html', 'Returns', 'How to return or exchange a hy order.', business.returns, 'The returns policy');
policy('/privacy.html', 'Privacy', 'How hy handles your information.', business.privacyPolicy, 'The privacy policy');
policy('/terms.html', 'Terms', 'Terms of sale for hy.', business.terms, 'The terms of sale');

// ---------- Bag, order, test payment, admin, 404 ----------
pages['/bag.html'] = layout({ path: '/bag.html', title: 'Bag', page: 'bag', noindex: true, description: 'Your hy bag.',
  body: lead('', 'Bag', '') + `<div id="bag-empty" class="empty" hidden><p>Your bag is empty.</p><p><a class="button" href="/shop.html">Shop all</a></p></div>
<div id="bag" class="bag" hidden>
  <ul id="bag-lines" class="bag-lines"></ul>
  <form id="checkout" class="summary-box" novalidate>
    <dl><dt>Subtotal</dt><dd id="bag-subtotal"></dd><dt>Shipping</dt><dd id="bag-shipping"></dd><dt class="grand">Total before tax</dt><dd class="grand" id="bag-total"></dd></dl>
    <fieldset id="region" hidden><legend>Ship to</legend><label class="choice"><input type="radio" name="shippingRegion" value="us" checked><span>United States</span></label><label class="choice"><input type="radio" name="shippingRegion" value="international"><span>International</span></label></fieldset>
    <label>Email for your order confirmation<input type="email" name="email" required autocomplete="email"></label>
    <label>Order note (optional)<textarea name="note" rows="2" maxlength="500"></textarea></label>
    <p class="form-error" id="checkout-error" role="alert"></p>
    <button class="button" id="checkout-button" type="submit">Checkout</button>
    <p class="fine">Payment is taken on our payment provider's page. Card details never pass through this site.</p>
  </form>
</div>` });
pages['/order.html'] = layout({ path: '/order.html', title: 'Order', page: 'order', noindex: true, description: 'hy order status.', body: lead('', 'Order', '') + `<div id="order" class="prose" aria-live="polite"><p>Open the link from your order confirmation to see your order here.</p></div>` });
pages['/pay-test.html'] = layout({ path: '/pay-test.html', title: 'Test payment', page: 'pay-test', noindex: true, description: 'Test payment page.', body: lead('', 'Test payment', 'This page stands in for the payment provider on test builds. No money moves.') + `<div class="actions" id="pay-actions"><button class="button" data-action="pay">Pay (test)</button><button class="button ghost" data-action="fail">Decline (test)</button><button class="button ghost" data-action="abandon">Cancel</button></div><p class="form-error" id="pay-error" role="alert"></p>` });
pages['/admin.html'] = layout({ path: '/admin.html', title: 'Admin', page: 'admin', noindex: true, wide: true, description: 'hy administration.', body: lead('', 'Admin', 'Offers, stock, orders and bulk requests.') + `<form id="admin-login" class="form"><label>Admin token<input type="password" name="token" autocomplete="off" required></label><button class="button" type="submit">Open</button><p class="form-error" id="admin-error" role="alert"></p></form><div id="admin" hidden></div>` });
pages['/404.html'] = layout({ path: '/404.html', title: 'Not found', page: 'missing', noindex: true, description: 'Page not found.', body: lead('', 'Nothing here', 'That page does not exist.') + '<p class="actions"><a class="button" href="/shop.html">Shop all</a></p>' });

// ---------- write ----------
for (const dir of ['product', 'collections']) rmSync(join(out, dir), { recursive: true, force: true });
for (const name of existsSync(out) ? readdirSync(out) : []) if (name.endsWith('.html')) rmSync(join(out, name));
for (const [path, html] of Object.entries(pages)) { const file = join(out, path); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, html); }
mkdirSync(join(out, 'data'), { recursive: true });
writeFileSync(join(out, 'data/catalog.json'), JSON.stringify({ currency: catalog.currency, sections: catalog.sections, products: products.map(({ id, slug, name, section, fits, colors, sizes, media, readiness }) => ({ id, slug, name, section, fits: fits.map(f => f.name), colors, sizes, image: small({ slug, media }, (media.colors || colors)[0], cardView({ slug, media })), design: readiness.design })) }));
writeFileSync(join(out, 'robots.txt'), live && origin ? `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
if (live && origin) writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/shop.html', '/collections/black.html', '/collections/white.html', ...catalog.sections.map(s => `/${s.id}.html`), ...products.map(p => `/product/${p.slug}.html`), '/fit.html', '/bulk.html', '/about.html', '/support.html'].map(u => `<url><loc>${origin}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`hy ${live ? 'live' : 'review'} build: ${Object.keys(pages).length} pages, ${products.length} products`);
