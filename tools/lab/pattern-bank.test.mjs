// Pattern bank (site/lab-pattern-bank.mjs): every item on every base garment it fits, then the garment is still a
// valid pattern (no piece crosses itself, every seam names real edges) and Form's cloth topology places every piece
// on the body (none left out, every particle near the fitting body). Run: node --test tools/lab/pattern-bank.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../node_modules/three/build/three.module.js';
globalThis.THREE = THREE; globalThis.window = globalThis;
const F = await import('../../site/form/form-fabric.mjs');
const B = await import('../../site/lab-pattern-bank.mjs');
const KINDS = ['tshirt', 'hoodie', 'dress', 'trousers', 'shorts', 'skirt'];

function valid(pr, label) {
  for (const p of pr.pieces) assert.doesNotThrow(() => F.updatePatternPiece(pr, p), `${label}: ${p.name} is a valid outline`);
  for (const s of pr.seams) for (const x of [s.a, s.b]) {
    const p = pr.pieces.find(q => q.id === x.pieceId);
    assert.ok(p && x.edgeIndex >= 0 && x.edgeIndex < p.points.length, `${label}: seam ${s.name} names a real edge`);
  }
}
function placed(pr, label) {
  const t = F.buildGarmentClothTopology(pr, 2, false, true, true);
  assert.deepEqual(t.unplaced, [], `${label}: every piece is placed`);
  const h = pr.avatar.height * .001;
  for (let i = 0; i < t.positions.length; i += 3) {
    const [x, y, z] = [t.positions[i], t.positions[i + 1], t.positions[i + 2]];
    assert.ok(Number.isFinite(x + y + z), `${label}: finite`);
    assert.ok(Math.abs(x) < .75 && Math.abs(y) < .5 && z > -h * .62 && z < h * .62, `${label}: particle ${i / 3} on the body (${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})`);
  }
  return t;
}

for (const kind of KINDS) test(`bank items on a ${kind}`, () => {
  const base = F.createGarmentTemplate(kind, 'M');
  let tried = 0;
  for (const it of B.ITEMS) {
    if (it.check(base)) continue;
    tried++;
    const { project } = it.apply(structuredClone(base), F);
    valid(project, `${kind} + ${it.id}`);
    placed(project, `${kind} + ${it.id}`);
  }
  assert.ok(tried > 3, `${kind}: ${tried} items fit`);
});

test('styles combine and swap: a sweatshirt with pockets, then back', () => {
  let pr = F.createGarmentTemplate('hoodie', 'M');
  for (const id of ['collar-neckband', 'band-cuffs', 'band-hem', 'pocket-kangaroo', 'sleeve-three-quarter', 'neck-v', 'body-boxy', 'collar-mock', 'sleeve-bell', 'collar-hood', 'body-fitted', 'sleeve-drop', 'sleeve-none', 'sleeve-long']) {
    const it = B.item(id), why = it.check(pr);
    assert.equal(why, null, `${id} fits (${why})`);
    pr = it.apply(pr, F).project; valid(pr, id);
    if (id === 'sleeve-bell') assert.equal(pr.pieces.filter(p => p.bank?.item === 'cuff').length, 2, 'cuffs follow a sleeve swap');
  }
  placed(pr, 'combined');
  assert.ok(pr.pieces.some(p => p.stockPlacement?.region === 'hood'), 'hood on');
  assert.equal(pr.pieces.filter(p => p.bank?.item === 'neckband').length, 0, 'the hood replaced the collar');
  assert.equal(pr.pieces.filter(p => p.bank?.item === 'cuff').length, 0, 'sleeveless took the cuffs off');
});

test('a waistband takes the waist and gives it back', () => {
  let pr = F.createGarmentTemplate('trousers', 'M');
  pr = B.item('band-waist').apply(pr, F).project;
  const band = pr.pieces.find(p => p.bank?.item === 'waistband');
  assert.ok(band.edgeNames.includes('waist'));
  assert.equal(pr.pieces.filter(p => p.edgeNames.includes('waist')).length, 1);
  const t = placed(pr, 'waistband');
  assert.ok(t.inverseMass.some(m => m === 0), 'the band top is held');
  pr = B.removeBankPiece(F, pr, band.id);
  assert.equal(pr.pieces.filter(p => p.edgeNames.includes('waist')).length, 4);
});

test('a pocket moves on its host and stays inside it', () => {
  let pr = F.createGarmentTemplate('tshirt', 'M');
  pr = B.item('pocket-patch').apply(pr, F).project;
  const p = pr.pieces.find(x => x.place);
  const at = B.patchAt(pr, p, { x: 9999, y: -9999 });
  assert.ok(at.u < 1 && at.v > 0);
  const o = B.patchOutline(pr, { ...p, place: { ...p.place, ...at } });
  const xs = o.host.points.map(q => q.x), ys = o.host.points.map(q => q.y);
  for (const q of o.points) assert.ok(q.x <= Math.max(...xs) && q.y >= Math.min(...ys));
});

test('a top drawn by hand, with armholes, takes sleeves, cuffs, collars and pockets', () => {
  const base = F.createGarmentTemplate('tshirt', 'M');
  const pts = [[-60, 330], [-200, 285], [-240, 100], [-260, -300], [260, -300], [240, 100], [200, 285], [60, 330], [0, 240]].map(([x, y]) => ({ x, y }));
  const names = r => ['shoulder-right', `attach-right-${r}`, 'side-right', 'hem', 'side-left', `attach-left-${r}`, 'shoulder-left', 'neck-0', 'neck-1'];
  const front = { id: 'f', name: 'Front', role: 'front', points: pts, edgeNames: names('front'), position: { x: 0, y: 0 }, grainAngle: 0 };
  const back = { ...structuredClone(front), id: 'b', name: 'Back', role: 'back', edgeNames: names('back'), position: { x: 700, y: 0 } };
  const seams = [0, 2, 4, 6].map(i => ({ id: 's' + i, name: 's' + i, a: { pieceId: 'f', edgeIndex: i }, b: { pieceId: 'b', edgeIndex: i }, type: 'plain', easeRatio: 1, enabled: true }));
  const drawn = { ...base, kind: 'custom', pieces: [front, back], seams, graphics: [] };
  placed(drawn, 'drawn top');
  const fits = B.ITEMS.filter(it => !it.check(drawn)).map(it => it.id);
  for (const id of fits) { const { project } = B.item(id).apply(structuredClone(drawn), F); valid(project, `drawn top + ${id}`); placed(project, `drawn top + ${id}`); }
  for (const id of ['sleeve-long', 'sleeve-short', 'pocket-patch', 'band-hem']) assert.ok(fits.includes(id), `${id} fits a drawn top (${B.item(id).check(drawn)})`);
  let pr = B.item('sleeve-long').apply(structuredClone(drawn), F).project;
  pr = B.item('band-cuffs').apply(pr, F).project;
  assert.equal(pr.pieces.filter(p => p.stockPlacement?.region === 'sleeve').length, 2, 'two sleeves');
  assert.equal(pr.pieces.filter(p => p.bank?.item === 'cuff').length, 2, 'two cuffs');
  const t = placed(pr, 'drawn top with sleeves and cuffs');
  // The sleeves hang along the arms: their particles reach out past the shoulders.
  let wide = 0; for (let i = 0; i < t.positions.length; i += 3) wide = Math.max(wide, Math.abs(t.positions[i]));
  assert.ok(wide > .35, `sleeves reach along the arms (${wide.toFixed(2)} m)`);
});

test('a garment drawn by hand takes pockets and whatever else fits it', () => {
  const base = F.createGarmentTemplate('tshirt', 'M');
  const pts = [[-80, 270], [-245, 230], [-260, 10], [-245, -560], [245, -560], [260, 10], [245, 230], [80, 270], [0, 205]].map(([x, y]) => ({ x, y }));
  const names = ['shoulder-right', 'side-right', 'side-right', 'hem', 'side-left', 'side-left', 'shoulder-left', 'neck-0', 'neck-1'];
  const front = { id: 'f', name: 'Front', role: 'front', points: pts, edgeNames: names, position: { x: 0, y: 0 }, grainAngle: 0 };
  const back = { ...structuredClone(front), id: 'b', name: 'Back', role: 'back', position: { x: 700, y: 0 } };
  const seams = [0, 1, 2, 4, 5, 6].map(i => ({ id: 's' + i, name: 's' + i, a: { pieceId: 'f', edgeIndex: i }, b: { pieceId: 'b', edgeIndex: i }, type: 'plain', easeRatio: 1, enabled: true }));
  const drawn = { ...base, kind: 'custom', pieces: [front, back], seams, graphics: [] };
  placed(drawn, 'drawn');
  let tried = 0;
  for (const it of B.ITEMS) {
    if (it.check(drawn)) continue;
    tried++;
    const { project } = it.apply(structuredClone(drawn), F);
    valid(project, `drawn + ${it.id}`); placed(project, `drawn + ${it.id}`);
  }
  assert.ok(B.item('pocket-patch').check(drawn) === null, 'a patch pocket fits a drawn front');
  assert.ok(tried >= 3, `${tried} items fit a drawn garment`);
});

test('every bank item on every drafted block is placed by the Lab launcher, pockets laid on the cloth', async () => {
  const Bl = await import('../../site/lab-blocks.mjs?v=1'), L = await import('../../site/lab-launch.mjs');
  for (const id of Bl.BLOCKS.map(b => b.id || b)) {
    const pr0 = Bl.draftBlock(id, { size: 'M' });
    for (const it of B.ITEMS) {
      if (it.check(pr0)) continue;
      const pr = it.apply(structuredClone(pr0), F).project, what = `${id} + ${it.id}`;
      valid(pr, what);
      assert.ok(L.canLaunch(pr), `${what}: every worn piece is one the launcher knows (${pr.pieces.filter(p => p.role !== 'facing' && !p.part).map(p => p.name)})`);
      for (const p of pr.pieces.filter(p => p.bank?.item === 'pocket')) assert.ok(p.role === 'facing' && p.applied?.hosts?.length, `${what}: ${p.name} is laid on its host`);
      const worn = { ...pr, pieces: pr.pieces.filter(p => p.role !== 'facing') }, ids = new Set(worn.pieces.map(p => p.id));
      worn.seams = pr.seams.filter(s => ids.has(s.a.pieceId) && ids.has(s.b.pieceId));
      const t = L.launchGarment(F, worn);
      assert.ok(t.positions.length && t.positions.every(Number.isFinite), `${what}: launched`);
    }
  }
});

test('on a drafted block the right sleeve is cut turned over like the drafted one, and a bishop sleeve is gathered into a cuff', async () => {
  const Bl = await import('../../site/lab-blocks.mjs?v=1'), tee = Bl.draftBlock('tshirt', { size: 'M' });
  // Which side of the sleeve its front edge runs to, from the top of the cap: + or -.
  const frontSide = s => { const i = s.edgeNames.findIndex(n => /^attach-\w+-front$/.test(n)), a = s.points[i], b = s.points[(i + 1) % s.points.length]; return Math.sign(a.y > b.y ? b.x : a.x); };
  const drafted = Object.fromEntries(tee.pieces.filter(p => p.part === 'sleeve').map(s => [s.stockPlacement.side, frontSide(s)]));
  assert.notEqual(drafted[1], drafted[-1], 'the drafted sleeves are mirror images');
  for (const id of ['sleeve-puff', 'sleeve-drop', 'sleeve-bishop', 'sleeve-bell']) {
    const pr = B.item(id).apply(structuredClone(tee), F).project;
    for (const s of pr.pieces.filter(p => p.part === 'sleeve')) assert.equal(frontSide(s), drafted[s.stockPlacement.side], `${id}: ${s.name} has its front edge where the drafted one does`);
  }
  let pr = B.item('sleeve-bishop').apply(structuredClone(tee), F).project;
  const cuffs = pr.pieces.filter(p => p.bank?.item === 'cuff');
  assert.equal(cuffs.length, 2, 'a bishop sleeve comes with its cuffs');
  for (const c of cuffs) { const sm = pr.seams.find(s => s.a.pieceId === c.id || s.b.pieceId === c.id); assert.ok(sm.stated < .7, `${c.name} gathers the sleeve (${sm.stated})`); }
  pr = B.item('sleeve-long').apply(pr, F).project;
  assert.equal(pr.pieces.filter(p => p.bank?.item === 'cuff').length, 0, 'the gathered cuffs go with the bishop sleeve');
});

test('on a drafted block bank bands are placed like the block\'s own (Form meshes them as finely), and a square neck is faced', async () => {
  const Bl = await import('../../site/lab-blocks.mjs?v=1'), tee = Bl.draftBlock('tshirt', { size: 'M' });
  let pr = B.item('neck-v').apply(structuredClone(tee), F).project;
  const rib = pr.pieces.find(p => p.part === 'neckband');
  assert.ok(rib?.bank, 'a V-neck keeps a rib, recut by the bank');
  assert.deepEqual(rib.stockPlacement, { region: 'torso' }, 'the rib is placed on the body, as the drafted one is');
  // Two separate neck edges a side, curved, as the drafted crew has.
  const front = pr.pieces.find(p => p.role === 'front' && p.part === 'front');
  assert.deepEqual(front.edgeNames.filter(n => /^neck-/.test(n)).sort(), ['neck-left', 'neck-right']);
  pr = B.item('sleeve-long').apply(pr, F).project; pr = B.item('band-cuffs').apply(pr, F).project;
  for (const c of pr.pieces.filter(p => p.part === 'cuff')) assert.equal(c.stockPlacement?.region, 'sleeve', `${c.name} is placed on its sleeve`);
  assert.deepEqual(pr.pieces.filter(p => p.part === 'cuff').map(c => c.stockPlacement.side).sort(), [-1, 1], 'one cuff a side');
  assert.equal(B.sleeves(pr).length, 2, 'cuffs are still not counted as sleeves');
  pr = B.item('neck-square').apply(pr, F).project;
  assert.equal(pr.pieces.filter(p => p.part === 'neckband').length, 0, 'a square neck is faced: the rib comes off');
  const r = B.item('collar-neckband').apply(pr, F);
  assert.equal(B.bodices(r.project)[0].bank?.neck, 'crew', 'a rib put on a square neck makes it a crew');
  assert.match(r.message, /square corner/);
});

test('sleeve lengths are measured from the shoulder, so a sleeve is as long on a T-shirt as on a cuffed crewneck', async () => {
  const Bl = await import('../../site/lab-blocks.mjs?v=1'), tee = Bl.draftBlock('tshirt', { size: 'M' }), crew = Bl.draftBlock('crewneck', { size: 'M' });
  const span = p => { const ys = p.points.map(q => q.y); return Math.max(...ys) - Math.min(...ys); };
  // Cap top to the end of the cuff, if there is one (a cuff is sewn on the sleeve's hem and adds its height).
  const length = pr => { const s = pr.pieces.find(p => p.part === 'sleeve'), c = pr.pieces.find(p => p.part === 'cuff' && p.stockPlacement?.side === s.stockPlacement?.side); return span(s) + (c ? span(c) : 0); };
  assert.ok(Math.abs(length(B.item('sleeve-short').apply(structuredClone(tee), F).project) - length(tee)) < 8, 'a short sleeve on a T-shirt is its drafted length');
  const arm = tee.avatar.armLength;
  for (const id of ['sleeve-elbow', 'sleeve-three-quarter', 'sleeve-long']) {
    const a = length(B.item(id).apply(structuredClone(tee), F).project), b = length(B.item(id).apply(structuredClone(crew), F).project);
    assert.ok(Math.abs(a - b) < arm * .04, `${id}: ${Math.round(a)} mm on the T-shirt, ${Math.round(b)} on the crewneck`);
  }
  const long = length(B.item('sleeve-long').apply(structuredClone(tee), F).project);
  assert.ok(long > arm * .9 && long < arm, `a long sleeve reaches the wrist (${Math.round(long)} of ${arm} mm)`);
});

test('a tapered or wide leg is shaped at the knee as well as the hem, and back again', async () => {
  const Bl = await import('../../site/lab-blocks.mjs?v=1'), tr = Bl.draftBlock('trousers', { size: 'M' });
  const knee = pr => { const p = pr.pieces.find(x => x.part === 'leg-front'), a = p.points[p.edgeNames.findIndex(e => /inseam-lower$/.test(e))], b = p.points[p.edgeNames.findIndex(e => /outseam-middle$/.test(e))]; return Math.abs(b.x - a.x); };
  const k0 = knee(tr), taper = B.item('leg-tapered').apply(structuredClone(tr), F).project, wide = B.item('leg-wide').apply(structuredClone(taper), F).project;
  assert.ok(knee(taper) < k0 * .9, 'tapered: narrower at the knee');
  assert.ok(knee(wide) > k0 * 1.15, 'wide (picked after tapered): wider at the knee than drafted');
  assert.ok(Math.abs(knee(B.item('leg-straight').apply(wide, F).project) - k0) < 1, 'straight puts the drafted knee back');
});

test('body shapes work on the drafted tops, move pockets and recut a drafted hem band; sleeveless cuts the armholes in', async () => {
  const Bl = await import('../../site/lab-blocks.mjs?v=1');
  const front = pr => pr.pieces.find(p => p.role === 'front' && p.part === 'front'), low = p => Math.min(...p.points.map(q => q.y)), wide = p => Math.max(...p.points.map(q => q.x)) - Math.min(...p.points.map(q => q.x));
  for (const k of ['tshirt', 'hoodie', 'crewneck', 'dress']) for (const id of ['body-boxy', 'body-fitted', 'body-swing', 'body-cropped', 'body-longline']) {
    const b = Bl.draftBlock(k, { size: 'M' }), it = B.item(id); if (k === 'dress' && /cropped|longline/.test(id)) continue;
    assert.equal(it.check(b), null, `${k}: ${id} is offered`);
    const pr = it.apply(structuredClone(b), F).project; valid(pr, `${k} ${id}`);
    for (const s of pr.seams.filter(s => /side/.test(s.name))) assert.ok(Math.abs(s.easeRatio - 1) < .01, `${k} ${id}: ${s.name} still matches`);
  }
  const tee = Bl.draftBlock('tshirt', { size: 'M' });
  assert.ok(wide(front(B.item('body-swing').apply(structuredClone(tee), F).project)) > wide(front(tee)) * 1.15, 'swing flares the hem');
  assert.ok(front(B.item('body-fitted').apply(structuredClone(tee), F).project).curves.some(c => /side/.test(front(tee).edgeNames[c.edgeIndex])), 'fitted draws the side in');
  const hood = Bl.draftBlock('hoodie', { size: 'M' }), cropped = B.item('body-cropped').apply(structuredClone(hood), F);
  assert.ok(low(front(cropped.project)) > low(front(hood)) + 200, 'cropped raises the hem');
  assert.equal(cropped.project.pieces.filter(p => p.part === 'pocket').length, 0, 'a kangaroo pocket with no room left comes off');
  assert.match(cropped.message, /pocket came off/);
  const band = cropped.project.pieces.find(p => p.part === 'hemband'); assert.ok(band?.bank, 'the hem band is cut again to the new hem');
  const long = B.item('body-longline').apply(structuredClone(hood), F).project, pk = p => p.pieces.find(x => x.part === 'pocket').applied.hosts[0].oy;
  assert.ok(Math.abs(pk(long) - (pk(hood) - 100)) < 1, 'a longer body takes the pocket down with the hem');
  const vest = B.item('sleeve-none').apply(structuredClone(tee), F).project;
  const tipX = p => Math.max(...p.points.filter((_, i) => /^shoulder-/.test(p.edgeNames[i]) || /^attach-/.test(p.edgeNames[i])).map(q => Math.abs(q.x)));
  assert.ok(Math.max(...front(vest).points.map(q => q.y > 400 ? Math.abs(q.x) : 0)) < Math.max(...front(tee).points.map(q => q.y > 400 ? Math.abs(q.x) : 0)) * .85, 'sleeveless narrows the shoulders');
  for (const s of vest.seams.filter(s => /shoulder/i.test(s.name))) assert.ok(Math.abs(s.easeRatio - 1) < .01, `${s.name} still matches`);
  const again = B.item('neck-v').apply(vest, F).project, sleeved = B.item('sleeve-short').apply(again, F).project;
  assert.equal(B.bodices(sleeved)[0].bank?.neck, 'v', 'sleeves set in again keep the V-neck picked meanwhile');
  assert.ok(Math.abs(tipX(front(sleeved)) - tipX(front(tee))) < 2, 'and the shoulders come back out for them');
});

test('the newer presets: wide and fitted sleeves, U and wide necks, funnel neck, pointed pocket, curved and high-low hems', async () => {
  const Bl = await import('../../site/lab-blocks.mjs?v=1');
  const tee = Bl.draftBlock('tshirt', { size: 'M' });
  for (const id of ['sleeve-wide', 'sleeve-fitted', 'neck-u', 'neck-wide', 'collar-funnel', 'pocket-pointed', 'hem-curved', 'hem-highlow']) {
    const it = B.item(id); assert.ok(it, id); assert.equal(it.check(tee), null, `${id} is offered on a T-shirt`);
    const r = it.apply(structuredClone(tee), F); valid(r.project, id); assert.ok(it.current?.(r.project) ?? true, `${id} reads as chosen`);
  }
  const hl = B.item('hem-highlow').apply(structuredClone(tee), F).project, dip = p => { const i = p.edgeNames.indexOf('hem'), c = p.curves?.find(x => x.edgeIndex === i); return c ? p.points[i].y - c.c1.y : 0; };
  const f = hl.pieces.find(p => p.role === 'front' && p.part === 'front'), b = hl.pieces.find(p => p.role === 'back' && p.part === 'back');
  assert.equal(dip(f), 0, 'high-low: the front stays level'); assert.ok(dip(b) > 100, 'and the back falls longer');
  for (const s of hl.seams.filter(s => /side/.test(s.name))) assert.ok(Math.abs(s.easeRatio - 1) < .01, 'side seams still match');
  const fitted = B.item('body-fitted').apply(hl, F).project; assert.ok(dip(fitted.pieces.find(p => p.role === 'back' && p.part === 'back')) > 100, 'a new body shape keeps the hem');
  assert.match(B.item('hem-curved').check(Bl.draftBlock('hoodie', { size: 'M' })) || '', /hem band/, 'a banded hem is not curved');
  const wide = B.item('sleeve-wide').apply(structuredClone(tee), F).project, hemW = p => { const i = p.edgeNames.indexOf('hem'); return Math.abs(p.points[i].x - p.points[(i + 1) % p.points.length].x); };
  assert.ok(hemW(wide.pieces.find(p => p.part === 'sleeve')) > hemW(tee.pieces.find(p => p.part === 'sleeve')) * 1.3, 'the wide sleeve opens out');
});
