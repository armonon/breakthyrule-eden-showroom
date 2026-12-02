// Every hy product image that is rendered from a recovered 3D source. `out` is relative to hy/.
// Sources and why each was chosen are recorded in hy/docs/asset-inventory.md.
const BLANK = name => `/models/blanks/${name}.glb`;
const garmentViews = ['front', 'back', 'quarter', 'side', 'detail-top', 'detail-hem'];
const jobs = [];
const add = (id, source, views, colors = ['black', 'white']) => { for (const color of colors) for (const view of views) jobs.push({ out: `public/images/products/${id}/${color}-${view}.webp`, color, view, ...source }); };

add('tee', { model: BLANK('tee') }, garmentViews);
add('crewneck', { model: BLANK('crewneck') }, garmentViews);
add('hoodie', { model: BLANK('hoodie') }, garmentViews);
add('sweatpants', { model: BLANK('pants') }, garmentViews);
// Thermal: the Core thermal's cloth with its BreakThyRule print and embroidery meshes left out.
for (const color of ['black', 'white']) for (const view of garmentViews.filter(v => v !== 'side')) jobs.push({ out: `public/images/products/thermal/${color}-${view}.webp`, model: `/core-collection/models/core-thermal-${color}.glb`, hide: 'eye print|logo|centaur|tagline|wordmark', color, view });
// Sweat shorts: study cut from the sweatpants blank at the Shaka short's outseam. A design reference, not a product model.
add('sweat-shorts', { model: BLANK('pants'), clipBelow: 0.52 }, ['front', 'back', 'quarter']);
// Boots: standalone build of the character creator's boots (tools/hy/procedural.mjs).
for (const color of ['white', 'black']) {
  for (const view of ['quarter', 'side', 'front', 'back', 'top']) jobs.push({ out: `public/images/products/boots/${color}-${view}.webp`, procedural: view === 'side' ? 'boot' : 'boots', color, view, camera: view === 'quarter' ? { yaw: -38, pitch: 12 } : view === 'side' ? { yaw: 90, pitch: 4 } : {}, margin: 1.5 });
  jobs.push({ out: `public/images/products/boots/${color}-detail-top.webp`, procedural: 'boot', color, view: 'detail-top', camera: { yaw: -40, pitch: 24, crop: [0.62, 1.02] } });
  jobs.push({ out: `public/images/products/boots/${color}-detail-hem.webp`, procedural: 'boot', color, view: 'detail-hem', camera: { yaw: 60, pitch: 8, crop: [0, 0.4] } });
}
// Belt: the shared BreakThyRule strap and clamp buckle with the per-design artwork mesh left out.
for (const color of ['black', 'white']) for (const [view, camera] of [['quarter', { yaw: -20, pitch: 28 }], ['front', { yaw: 0, pitch: 8 }], ['top', { yaw: 0, pitch: 62 }], ['detail-mid', { yaw: -8, pitch: 14, crop: [0, 1] }]])
  jobs.push({ out: `public/images/products/belt/${color}-${view}.webp`, model: '/btr-belts/models/blackout.glb', hide: 'Buckle_Artwork', color, view: 'front', camera, margin: view === 'detail-mid' ? 0.55 : 1.5 });
// Chain: the French cable chain from the pendant models with the pendant left out.
for (const [view, camera] of [['front', { yaw: 0, pitch: 0 }], ['quarter', { yaw: -30, pitch: 18 }], ['detail-hem', { yaw: 0, pitch: 6, crop: [0, 0.3] }]])
  jobs.push({ out: `public/images/products/chain/silver-${view}.webp`, model: '/pendant-collection/models/sara-la-kali-discovery.glb', hide: 'pendant', color: 'white', view: 'front', camera, margin: view === 'detail-hem' ? 1 : 1.4 });
// Standalone boot models for the 3D viewer (compressed afterwards by tools/hy/export-models.mjs).
for (const color of ['white', 'black']) jobs.push({ out: `public/models/boots-${color}.glb`, procedural: 'boots', color, export: true, title: 'hy Boots' });
// Checks that the exported hy models carry no BreakThyRule artwork (rendered as stored, no recolouring).
if (globalThis.location?.search.includes('verify')) for (const m of ['thermal-black', 'belt-white', 'chain-silver', 'tee-white']) jobs.push({ out: `_verify/${m}.webp`, model: `/hy/public/models/${m}.glb`, color: 'white', noTint: true, view: m.startsWith('belt') ? 'top' : 'front', margin: 1.4 });
export { jobs };
