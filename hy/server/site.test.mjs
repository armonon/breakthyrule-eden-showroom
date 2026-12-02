// Checks the built site (run `node hy/build.mjs` first): every local link, image and script resolves, every product
// page carries its selection controls and data, and review-only text is marked so the live site drops it.
// node --test hy/server/site.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const pub = new URL('../public/', import.meta.url).pathname;
const catalog = JSON.parse(readFileSync(new URL('../catalog/products.json', import.meta.url), 'utf8'));
const pages = []; const walk = dir => { for (const name of readdirSync(dir)) { const full = join(dir, name); if (statSync(full).isDirectory()) walk(full); else if (name.endsWith('.html')) pages.push(full); } };
walk(pub);
const resolve = (from, ref) => { const clean = ref.split(/[?#]/)[0]; if (!clean) return null; return clean.startsWith('/') ? join(pub, clean) : join(from, '..', clean); };

test('every local href, src and srcset entry on every page exists', () => {
  const missing = [];
  for (const page of pages) {
    const html = readFileSync(page, 'utf8');
    const refs = [...html.matchAll(/\s(?:href|src|data-src)="([^"]+)"/g)].map(m => m[1]);
    for (const set of html.matchAll(/\s(?:srcset|data-srcset)="([^"]+)"/g)) refs.push(...set[1].split(',').map(part => part.trim().split(/\s+/)[0]).filter(Boolean));
    for (const ref of refs) {
      if (/^(https?:|mailto:|tel:|data:|#)/.test(ref) || ref.includes('{color}')) continue;
      const target = resolve(page, ref); if (!target) continue;
      if (!existsSync(target) && !existsSync(target + '.html')) missing.push(`${page.slice(pub.length)} → ${ref}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('every product has a page, images for every listed view and colour, and 3D models where declared', () => {
  for (const product of catalog.products) {
    const html = readFileSync(join(pub, 'product', `${product.slug}.html`), 'utf8');
    assert.match(html, /id="product-data"/); assert.match(html, /id="buy"/);
    for (const size of product.sizes) assert.ok(html.includes(`value="${size}"`), `${product.slug} size ${size}`);
    for (const color of product.media.colors || product.colors) for (const view of product.media.views) assert.ok(existsSync(join(pub, 'images/products', product.slug, `${color}-${view}.${product.media.ext}`)), `${product.slug} ${color} ${view}`);
    if (product.model) for (const color of product.model.colors) assert.ok(existsSync(join(pub, product.model.path.replace('{color}', color).slice(1))), `${product.slug} model ${color}`);
  }
});

test('pages that print unconfirmed business facts mark them as review-only', () => {
  const business = JSON.parse(readFileSync(new URL('../catalog/business.json', import.meta.url), 'utf8'));
  if (!business.supportEmail) assert.match(readFileSync(join(pub, 'support.html'), 'utf8'), /data-review-only/);
  for (const page of pages) assert.doesNotMatch(readFileSync(page, 'utf8'), /lorem ipsum|TODO|TBD/i, page);
});

test('no page loads the BreakThyRule game or any third-party script', () => {
  for (const page of pages) {
    const html = readFileSync(page, 'utf8');
    for (const [, src] of html.matchAll(/<script[^>]+src="([^"]+)"/g)) assert.match(src, /^\/js\//, `${page}: ${src}`);
    assert.doesNotMatch(html, /showroom|expedition|character-creator/i, page);
  }
});
