#!/usr/bin/env node
// hy design flats: front and back line drawings for product families that have no recovered 3D source.
// These are proposed designs for review and the production packet, not pictures of finished goods.
//   node tools/hy/flats.mjs      writes hy/public/images/products/<id>/<colour>-<view>.svg
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = resolve(dirname(fileURLToPath(import.meta.url)), '../../hy/public/images/products');
const INK = { black: { fill: '#1b1b1c', line: '#6d6d70', rib: '#2c2c2e', metal: '#b9bbc0' }, white: { fill: '#f3f2ee', line: '#1b1b1c', rib: '#e3e2dd', metal: '#8f9196' } };

// A drawing is built from the wearer's-right half (x < 400); `half` mirrors it across the centre line.
const mirror = d => `<g transform="translate(800 0) scale(-1 1)">${d}</g>`;
const both = d => d + mirror(d);
const shape = (d, c, extra = '') => `<path d="${d}" fill="${c.fill}" stroke="none" ${extra}/><path d="${d}" fill="none" stroke="${c.line}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
const part = (d, c, fill) => `<path d="${d}" fill="${fill || c.fill}" stroke="${c.line}" stroke-width="3" stroke-linejoin="round"/>`;
const line = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c.line}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const stitch = (d, c) => `<path d="${d}" fill="none" stroke="${c.line}" stroke-width="1.6" stroke-dasharray="5 4" stroke-linecap="round"/>`;
const dot = (x, y, c, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.metal}" stroke="${c.line}" stroke-width="1.5"/>`;
const ribs = (x0, x1, y0, y1, c, step = 9) => { let d = ''; for (let x = x0; x <= x1; x += step) d += `M${x} ${y0}V${y1}`; return `<path d="${d}" stroke="${c.line}" stroke-width="1" opacity=".45"/>`; };

const drawings = {
  polo: (c, view) => {
    const body = 'M400 170 L330 170 C300 172 262 186 222 206 L128 330 L196 388 L236 340 L236 800 L250 808 L400 808';
    const collarFront = 'M400 236 L352 168 L318 180 C330 214 356 246 388 262 Z', collarBack = 'M400 150 L330 162 C352 184 376 192 400 192';
    return both(shape(body, c)) + both(line('M196 388 L128 330 M139 322 L206 380', c)) + both(stitch('M250 792 H400', c)) + both(line('M236 760 L250 760', c)) +
      (view === 'front' ? both(part(collarFront, c)) + part('M382 250 H418 V420 H382 Z', c) + dot(400, 290, c) + dot(400, 340, c) + dot(400, 390, c) + stitch('M388 258 V412 M412 258 V412', c)
        : both(shape(collarBack, c)) + line('M330 196 C360 214 440 214 470 196', c));
  },
  'zip-hoodie': (c, view) => {
    const body = 'M400 190 L318 190 C286 196 240 214 208 236 L120 660 L128 722 L190 730 L200 668 L246 400 L246 760 L246 824 L400 824';
    const hood = view === 'front' ? 'M400 250 C356 244 324 220 318 190 C310 130 346 78 400 70' : 'M400 250 C340 246 312 216 316 176 C320 116 352 74 400 70';
    return both(shape(body, c)) + both(shape(hood, c)) + both(part('M246 768 H400 V824 H246 Z', c, c.rib)) + both(ribs(250, 400, 772, 820, c)) + both(part('M128 664 L200 672 L190 730 L122 722 Z', c, c.rib)) +
      (view === 'front' ? line('M400 250 V824', c, 4) + `<path d="M400 250V824" stroke="${c.metal}" stroke-width="1.5" stroke-dasharray="3 3"/>` + `<rect x="393" y="262" width="14" height="26" rx="4" fill="${c.metal}" stroke="${c.line}" stroke-width="1.5"/>` + both(line('M270 600 L330 560 L330 740 L270 768', c)) + both(line('M352 250 C356 300 352 330 350 356', c, 2.5)) + both(dot(382, 232, c, 4))
        : line('M400 70 V250', c) + line('M316 250 C360 270 440 270 484 250', c));
  },
  'trucker-jacket': (c, view) => {
    const body = 'M400 176 L326 176 C292 182 250 198 214 222 L132 640 L140 704 L204 712 L250 420 L250 720 L252 776 L400 776';
    return both(shape(body, c)) + both(part('M252 736 H400 V776 H252 Z', c)) + both(part('M134 652 L206 660 L204 712 L140 704 Z', c)) + both(dot(170, 684, c, 4)) +
      (view === 'front' ? both(part('M400 232 L360 170 L318 186 C332 220 362 252 392 268 Z', c)) + line('M400 240 V776', c) + stitch('M388 262 V736 M412 262 V736', c) + [300, 380, 460, 540, 620, 700].map(y => dot(400, y, c)).join('') + dot(400, 756, c) +
          both(part('M272 330 H360 V352 L316 372 L272 352 Z', c)) + both(dot(316, 352, c, 4)) + both(part('M276 372 H356 V440 H276 Z', c)) + both(line('M316 372 L296 736 M360 440 L372 736', c)) + both(stitch('M258 300 C300 318 350 320 384 300', c)) + both(line('M266 610 L300 590 L300 700', c))
        : both(shape('M400 152 L332 164 C356 188 378 196 400 196', c)) + both(line('M252 330 C300 346 360 350 400 350', c)) + both(line('M330 350 L318 736', c)) + both(part('M270 742 H316 V770 H270 Z', c)) + both(dot(306, 756, c, 4)));
  },
  'waxed-denim': (c, view) => {
    const leg = 'M400 150 L264 150 L256 196 L232 880 L370 880 L400 360';
    return both(shape(leg, c)) + both(part('M262 150 H400 V190 H258 Z', c)) + both(part('M296 142 H308 V198 H296 Z', c)) + both(stitch('M240 862 H368', c)) +
      (view === 'front' ? line('M400 190 V360', c) + stitch('M400 196 C420 260 420 300 400 340', c) + dot(400, 170, c, 7) + both(line('M266 196 C290 262 320 280 352 196', c)) + both(dot(286, 214, c, 3.5)) + line('M300 214 V262 H340', c) + both(stitch('M244 300 L238 860', c))
        : line('M400 150 V360', c) + both(line('M258 232 L400 268', c)) + both(part('M286 300 H366 V392 L326 414 L286 392 Z', c)) + both(stitch('M294 310 H358 V386 L326 404 L294 386 Z', c)) + part('M388 142 H412 V198 H388 Z', c) + part('M430 150 H486 V186 H430 Z', c, c.rib));
  },
  backpack: (c, view) => {
    const body = 'M400 170 L330 170 C276 174 244 214 240 276 L236 760 C238 800 262 826 304 830 L400 830';
    return both(shape(body, c)) + shape('M352 170 C352 104 448 104 448 170', c, 'fill-opacity="0"') + line('M366 170 C366 122 434 122 434 170', c) +
      (view === 'front' ? both(line('M246 300 C300 262 360 250 400 250', c, 3)) + `<path d="M260 292C310 262 490 262 540 292" fill="none" stroke="${c.metal}" stroke-width="1.5" stroke-dasharray="3 3"/>` + both(part('M400 470 L296 470 C280 472 272 484 272 500 L272 740 C274 760 286 772 304 774 L400 774', c)) + both(line('M280 520 H400', c, 3)) + dot(300, 520, c, 6) + both(part('M222 560 H238 V700 H222 Z', c, c.rib)) + both(stitch('M252 300 L248 760', c))
        : both(part('M296 196 C276 300 270 520 286 760 L332 760 C318 520 322 300 344 196 Z', c)) + both(stitch('M306 220 C290 320 286 520 298 744', c)) + both(part('M290 760 H330 V800 H290 Z', c, c.rib)) + both(dot(310, 780, c, 5)) + part('M320 420 H480 V690 H320 Z', c, c.rib) + line('M330 196 H470', c));
  },
  underwear: (c, view) => {
    const body = 'M400 250 L250 250 L244 300 L214 640 L362 660 L400 500';
    return both(shape(body, c)) + both(part('M248 250 H400 V306 H244 Z', c, c.rib)) + both(ribs(252, 400, 256, 300, c, 8)) + both(stitch('M218 622 L360 642', c)) +
      (view === 'front' ? both(line('M400 306 C366 330 352 420 372 520 L400 500', c)) + line('M400 306 V500', c) : line('M400 306 V500', c) + both(line('M244 330 C300 380 360 440 400 500', c)));
  },
  socks: (c) => {
    const sock = (dx, flip) => `<g transform="translate(${dx} 0)${flip ? ' translate(800 0) scale(-1 1)' : ''}">` + shape('M250 150 H380 V560 C384 620 420 660 480 676 C540 692 560 760 500 790 C440 814 330 800 286 740 C254 696 250 640 250 560 Z', c) + part('M250 150 H380 V250 H250 Z', c, c.rib) + ribs(256, 378, 156, 246, c, 8) + line('M380 560 C340 600 300 620 262 640', c) + line('M470 676 C440 720 446 770 480 796', c) + stitch('M256 262 H374', c) + '</g>';
    return sock(-110, false) + sock(170, false);
  }
};

const views = { socks: ['pair'], default: ['front', 'back'] };
let count = 0;
for (const [id, draw] of Object.entries(drawings)) for (const color of ['black', 'white']) for (const view of views[id] || views.default) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" role="img" aria-label="hy ${id.replace('-', ' ')}, ${color}, ${view} design drawing">${draw(INK[color], view)}</svg>\n`;
  const file = join(out, id, `${color}-${view}.svg`); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, svg); count++;
}
console.log(`wrote ${count} design flats`);
