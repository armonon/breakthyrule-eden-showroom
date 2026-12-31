// End-to-end check of the Garment Lab studio's Pattern mode (the pattern editor).
//   node tools/lab/make-check.cjs <base-url> [out-dir]
// Runs Chromium against a running site (e.g. node server/eden-server.mjs --port 8791 --data /tmp/eden) and checks the
// production marks, typed measurements, darts, notches, mirror copies, Auto-sew, keyboard editing, the production
// check, the pattern files (SVG, DXF, PDF), saved links, opening a design file and Design → Make. Exit code 1 on failure.
// The pattern files are written to out-dir (default /tmp/make-check) for inspection.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const base = (process.argv[2] || 'http://127.0.0.1:8791').replace(/\/$/, ''), out = process.argv[3] || '/tmp/make-check';
fs.mkdirSync(out, { recursive: true });
let failed = 0; const ok = (cond, label, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${label}${extra ? ' · ' + extra : ''}`); if (!cond) failed++; };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const status = () => page.textContent('#make-status');
  // Pattern mode tucks rarer tools into the More tools menu and folds the piece panel: open them all before clicking.
  const openAll = () => page.evaluate(() => document.querySelectorAll('#make details').forEach(d => { d.open = true; }));
  const drapeDone = async (ms = 240000) => { const t = Date.now(); while (Date.now() - t < ms) { await page.waitForTimeout(500); const ok = await page.evaluate(() => { const r = window.btrMake?.room; const d = r?.debug(); return !!d?.cloth && !d.solving && /Draped/.test(document.getElementById('make-status').textContent); }); if (ok) return true; } return false; };
  await page.goto(base + '/lab#make');
  await page.waitForFunction(() => window.btrMake?.project?.pieces?.length, null, { timeout: 120000 });
  ok(await drapeDone(), 'the starting T-shirt drapes');

  // Marks on the pattern.
  const marks = await page.evaluate(() => ({ pieces: btrMake.project.pieces.length, cut: document.querySelectorAll('#make-svg .mk-cut').length, notches: document.querySelectorAll('#make-svg .mk-notch').length, grain: document.querySelectorAll('#make-svg .mk-grain').length }));
  ok(marks.cut === marks.pieces && marks.grain === marks.pieces, 'every piece shows its cutting line and grainline', JSON.stringify(marks));
  ok(marks.notches >= marks.pieces * 2, 'seams carry notches on both sides', marks.notches + ' notches');
  const check = await page.evaluate(() => btrMake.check());
  ok(!check.some(i => i.level === 'error'), 'the T-shirt block passes the production check', JSON.stringify(check.slice(0, 3)));
  ok(/Ready to cut/.test(await page.textContent('#make-check')), 'the production check reads ready to cut');

  // Typed measurements on the front piece.
  const front = await page.evaluate(() => btrMake.project.pieces.find(p => p.role === 'front' && p.stockPlacement?.region === 'torso').id);
  await page.evaluate(id => btrMake.select(id, 0), front);
  await openAll();
  const lenInput = page.locator('.mk-inspector input[aria-label="Edge length"]');
  const before = parseFloat(await lenInput.inputValue());
  await lenInput.fill(String((before + 1.5).toFixed(1))); await lenInput.press('Enter'); await lenInput.dispatchEvent('change'); await page.waitForTimeout(300);
  const after = await page.evaluate(id => { const p = btrMake.project.pieces.find(x => x.id === id); return btrMake.F.patternEdgeLength(p, 0) / 10; }, front);
  ok(Math.abs(after - (before + 1.5)) < .1, 'typing an edge length sets it', `${before} → ${after.toFixed(2)} cm`);
  await page.evaluate(() => btrMake.undo());
  // Seam allowance per edge.
  const sa = page.locator('.mk-inspector input[aria-label="Allowance"]'); await sa.fill('15'); await sa.dispatchEvent('change'); await page.waitForTimeout(200);
  ok(await page.evaluate(id => btrMake.project.pieces.find(x => x.id === id).edgeAllowance?.[0] === 15, front), 'an edge takes its own seam allowance');

  // Keyboard: [ ] step through points, arrows move the point 1 mm.
  await page.evaluate(id => btrMake.select(id, null), front); await page.focus('#make-svg');
  await page.keyboard.press(']'); const sp = await page.evaluate(() => btrMake.selPoint);
  const x0 = await page.evaluate(id => btrMake.project.pieces.find(x => x.id === id).points[0].x, front);
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(600);
  const x1 = await page.evaluate(id => btrMake.project.pieces.find(x => x.id === id).points[0].x, front);
  ok(sp === 0 && x1 === x0 - 1, 'keyboard selects a point and nudges it 1 mm', `point ${sp}, x ${x0} → ${x1}`);
  ok(/point 1 of/i.test(await status()), 'the selection is announced in the live status');

  // Dart into the front hem, sewn and draped.
  const dart = await page.evaluate(id => {
    // A bust dart in the side seam: the back's side edge is split to match and both parts are sewn again.
    const P = btrMake.project, p = P.pieces.find(x => x.id === id), side = p.edgeNames.findIndex(n => /^right-side/.test(n)), a = p.points[side], b = p.points[(side + 1) % p.points.length];
    const n0 = p.points.length, s0 = P.seams.length; btrMake.dartClick(id, side, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const q = btrMake.project.pieces.find(x => x.id === id), dartSeam = btrMake.project.seams.find(s => s.a.pieceId === id && s.b.pieceId === id);
    return { added: q.points.length - n0, seams: btrMake.project.seams.length - s0, dartSeam: !!dartSeam, status: document.getElementById('make-status').textContent };
  }, front);
  ok(dart.added === 3 && dart.seams === 2 && dart.dartSeam, 'the Dart tool cuts a side-seam dart, sews its legs and re-sews the split side seam', JSON.stringify(dart));
  ok(await page.evaluate(() => document.querySelectorAll('#make-svg .mk-drill').length === 1), 'the dart shows its drill hole');
  await page.click('#make-redrape'); ok(await drapeDone(), 'a garment with a dart drapes');
  await page.evaluate(() => btrMake.room.turnTo('front')); await page.waitForTimeout(300); await page.locator('#make-3d').screenshot({ path: path.join(out, 'dart.png') });
  await page.evaluate(() => btrMake.undo());

  // Notch tool.
  const notch = await page.evaluate(id => { const p = btrMake.project.pieces.find(x => x.id === id), had = p.notches?.length || 0, a = p.points[1], b = p.points[2]; btrMake.notchClick(id, 1, { x: (a.x * 3 + b.x) / 4, y: (a.y * 3 + b.y) / 4 }); const n = (btrMake.project.pieces.find(x => x.id === id).notches?.length || 0) - had; btrMake.notchClick(id, 1, { x: (a.x * 3 + b.x) / 4, y: (a.y * 3 + b.y) / 4 }); return [n, (btrMake.project.pieces.find(x => x.id === id).notches?.length || 0) - had]; }, front);
  ok(notch[0] === 1 && notch[1] === 0, 'the Notch tool adds and removes a notch', JSON.stringify(notch));

  // Artwork on the 3D garment: with the Artwork tool and a graphic chosen, a tap on the draped cloth prints it there.
  await drapeDone(); await page.click('[data-make-tool=art]'); await page.waitForSelector('#make-art .mk-art-item', { timeout: 30000 }); await page.click('#make-art .mk-art-item');
  await page.evaluate(() => btrMake.room.turnTo('front')); await page.waitForTimeout(400);
  const g0 = await page.evaluate(() => (btrMake.project.graphics || []).length), cbox = await page.locator('#make-3d canvas').boundingBox();
  await page.mouse.click(cbox.x + cbox.width / 2, cbox.y + cbox.height * .42); await page.waitForFunction(n => (btrMake.project.graphics || []).length > n, g0, { timeout: 15000 }).catch(() => {});
  const on3d = await page.evaluate(() => { const P = btrMake.project, g = (P.graphics || []).at(-1), p = g && P.pieces.find(x => x.id === g.pieceId), b = p && btrMake.F.patternGraphicBounds(p); return { n: (P.graphics || []).length, piece: p?.role, inside: !!b && g.x > b.minX && g.x < b.minX + b.width && g.y > b.minY && g.y < b.minY + b.height }; });
  ok(on3d.n === g0 + 1 && on3d.piece === 'front' && on3d.inside, 'a tap on the 3D garment prints the chosen artwork on that piece, at that spot', JSON.stringify(on3d));
  await page.evaluate(() => btrMake.undo()); await page.click('[data-make-tool=select]');

  const files = await page.evaluate(() => { const f = btrMake.files(); return { svg: f.svg, dxf: f.dxf, pdf: Array.from(f.pdf) }; });
  fs.writeFileSync(path.join(out, 'tshirt.svg'), files.svg); fs.writeFileSync(path.join(out, 'tshirt.dxf'), files.dxf); fs.writeFileSync(path.join(out, 'tshirt.pdf'), Buffer.from(files.pdf));
  ok(/id="cutting-line"/.test(files.svg) && /id="notches"/.test(files.svg) && /test-square/.test(files.svg), 'SVG has cutting line, notches and the test square');
  const blocks = (files.dxf.match(/\nBLOCK\n/g) || []).length;
  ok(files.dxf.startsWith('0\nSECTION') && files.dxf.trim().endsWith('EOF') && blocks === marks.pieces, 'DXF has one AAMA block per piece', blocks + ' blocks');
  const pdfText = Buffer.from(files.pdf).toString('latin1'), pages = Number(pdfText.match(/\/Type \/Pages \/Count (\d+)/)?.[1]);
  ok(pdfText.startsWith('%PDF-1.4') && pages >= 2 && /startxref/.test(pdfText), 'tiled PDF has a cover and pattern pages', pages + ' pages');

  // Blank page: draw a piece, mirror copy, Auto-sew, drape.
  await page.click('#make-bases button[data-kind=custom]'); await page.waitForFunction(() => btrMake.project.kind === 'custom', null, { timeout: 120000 }); await page.waitForTimeout(200);
  await page.locator('#make-svg').scrollIntoViewIfNeeded(); await page.evaluate(() => document.getElementById('make-svg').scrollIntoView({ block: 'center' })); await page.waitForTimeout(200);
  const box = await page.locator('#make-svg').boundingBox(), cx = box.x + box.width / 2 - 120, cy = box.y + box.height / 2;
  for (const [dx, dy] of [[-80, -110], [80, -110], [80, 110], [-80, 110], [-80, -110]]) { await page.mouse.click(cx + dx, cy + dy); await page.waitForTimeout(80); }
  await page.waitForTimeout(300);
  const drawn = await page.evaluate(() => btrMake.project.pieces.map(p => p.name));
  ok(drawn.length === 1 && drawn[0] === 'Front', 'a drawn first piece is named Front', JSON.stringify(drawn));
  await openAll(); await page.click('#make-autosew'); ok(/two or more pieces|Mirror copy/.test(await status()), 'Auto-sew with one piece explains what to do');
  await openAll(); await page.click('.mk-piece-row button:has-text("Mirror copy")'); await page.waitForTimeout(300);
  await page.evaluate(() => { const P = btrMake.project; P.pieces[1].role = 'back'; });
  await openAll(); await page.click('#make-autosew'); await page.waitForTimeout(300);
  const sewn = await page.evaluate(() => ({ pieces: btrMake.project.pieces.length, seams: btrMake.project.seams.length }));
  ok(sewn.pieces === 2 && sewn.seams === 2, 'Mirror copy adds the other side and Auto-sew joins the sides, leaving top and hem open', JSON.stringify(sewn));
  await page.click('#make-redrape'); ok(await drapeDone(), 'the hand-drawn garment drapes');
  await page.locator('#make-3d').screenshot({ path: path.join(out, 'drawn.png') }); await page.locator('.make-pattern').screenshot({ path: path.join(out, 'pattern.png') });

  // Keyboard only: a piece typed by size, mirror copy (Ctrl+M), an edge sewn with Enter, the drape described in words.
  await page.click('#make-bases button[data-kind=custom]'); await page.waitForFunction(() => btrMake.project.kind === 'custom' && !btrMake.project.pieces.length, null, { timeout: 120000 });
  await openAll(); await page.focus('#make-bysize'); await page.keyboard.press('Enter');
  const form = { w: '48', b: '56', h: '72' };
  for (const [name, v] of Object.entries(form)) await page.fill(`#make-newpiece input[name=${name}]`, v);
  await page.focus('#make-newpiece input[name=h]'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const typed = await page.evaluate(() => { const p = btrMake.project.pieces[0], xs = p?.points.map(q => q.x) || [], ys = p?.points.map(q => q.y) || []; return p && { name: p.name, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), edges: p.edgeNames.join('/') }; });
  ok(typed?.name === 'Front' && typed.w === 560 && typed.h === 720 && /top/.test(typed.edges) && /hem/.test(typed.edges), 'Piece by size makes a piece to the typed size', JSON.stringify(typed));
  await page.focus('#make-svg'); await page.keyboard.press('Control+M'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => btrMake.project.pieces.length) === 2, 'Ctrl+M makes a mirror copy');
  await page.keyboard.press('s');
  const stepTo = async edge => { for (let i = 0; i < 8; i++) { await page.keyboard.press(']'); if (await page.evaluate(e => { const id = document.querySelector('.mk-chip[aria-pressed=true]')?.textContent, p = btrMake.project.pieces.find(x => x.name === id); return p.edgeNames[btrMake.selPoint] === e; }, edge)) return true; } return false; };
  await page.keyboard.press('{'); await stepTo('side-left'); await page.keyboard.press('Enter');
  await page.keyboard.press('}'); await stepTo('side-right'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => btrMake.project.seams.length) === 1 && /Sewn/.test(await status()), 'Enter sews two edges picked from the keyboard', await status());
  await openAll(); await page.click('#make-autosew'); await page.waitForTimeout(300);
  ok(await drapeDone(), 'the typed garment drapes');
  await page.waitForFunction(() => /^.* draped on .*Fit: /.test(document.getElementById('make-3d-desc').textContent), null, { timeout: 60000 }).catch(() => {});
  const desc = await page.textContent('#make-3d-desc');
  ok(/draped on .*Fit: .*(Front|other side)/.test(desc), 'the drape is described in words for screen readers', desc);

  // Design file round trip and a saved link.
  const json = await page.evaluate(() => btrMake.F.serializeGarment(btrMake.project));
  await page.click('#make-bases button[data-kind=skirt]'); await page.waitForFunction(() => btrMake.project.kind === 'skirt', null, { timeout: 120000 }); await page.waitForTimeout(200);
  ok(await page.evaluate(j => btrMake.openDesign(j, 'Test'), json) && await page.evaluate(() => btrMake.project.pieces.length) === 2, 'a design file opens back');
  const saved = await page.evaluate(async j => { const r = await fetch('/api/lab/designs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ project: j }) }); return { status: r.status, body: await r.json() }; }, json);
  ok(saved.status === 201, 'the design saves online', saved.body.id || saved.body.error);
  if (saved.status === 201) {
    const p2 = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await p2.goto(base + '/lab#make=' + saved.body.id);
    await p2.waitForFunction(() => window.btrMake?.project?.pieces?.length === 2, null, { timeout: 120000 }).catch(() => {});
    ok(await p2.evaluate(() => btrMake.project.pieces.map(p => p.name).join(',')) === 'Front,Back', 'the saved link opens the same design on another page');
    await p2.close();
  }

  // Construction: a pleat folded into the skirt's waist from the keyboard, taken out again, a facing, the fabric estimate.
  await page.click('#make-bases button[data-kind=skirt]'); await page.waitForFunction(() => btrMake.project.kind === 'skirt', null, { timeout: 120000 }); await page.waitForTimeout(200);
  const pts0 = await page.evaluate(() => { const p = btrMake.project.pieces[0]; btrMake.select(p.id, p.edgeNames.findIndex(n => /waist/.test(n))); return p.points.length; });
  await page.focus('#make-svg'); await page.keyboard.press('l'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const pleated = await page.evaluate(() => { const P = btrMake.project, p = P.pieces[0], m = btrMake.files(); return { pts: p.points.length, pleatSeams: P.seams.filter(s => s.a.pieceId === p.id && s.b.pieceId === p.id).length, svg: /<g id="pleats"[^>]*><line/.test(m.svg), dxf: /LINE\n8\n8\n/.test(m.dxf), check: btrMake.check().filter(i => i.level === 'error').length }; });
  ok(pleated.pts === pts0 + 5 && pleated.pleatSeams === 1 && pleated.svg && pleated.dxf && !pleated.check, 'L + Enter folds a pleat (spread, sewn at the edge, lines in the SVG and on DXF layer 8)', JSON.stringify(pleated));
  await openAll(); await page.locator('.mk-darts:has-text("Pleats") button:has-text("Take out")').first().click(); await page.waitForTimeout(300);
  ok(await page.evaluate(() => btrMake.project.pieces[0].points.length) === pts0 + 2, 'a pleat comes out again (its spread closed)');
  await openAll();
  const hemRun = await page.$$eval('.mk-facing option', o => o.findIndex(x => /^hem/.test(x.textContent)));
  if (hemRun >= 0) await page.selectOption('.mk-facing select', String(hemRun));
  await page.click('.mk-facing button'); await page.waitForTimeout(300);
  const faced = await page.evaluate(() => { const P = btrMake.project, f = P.pieces.at(-1); return { role: f.role, name: f.name, sewn: P.seams.filter(s => s.a.pieceId === f.id || s.b.pieceId === f.id).length, need: document.querySelector('.mk-fabric-need')?.textContent || '' }; });
  ok(faced.role === 'facing' && faced.sewn >= 1 && /facing/.test(faced.name), 'a facing is cut to an opening and sewn to it', JSON.stringify(faced));
  ok(/about \d\.\d\d m of 150 cm wide cloth/.test(faced.need), 'the production check says how much cloth to buy', faced.need);

  // Pattern bank: a pocket and long sleeves from the bank on a T-shirt; the pocket is dragged on its host; an edge is
  // dragged into a curve; every piece is placed on the body (nothing dropped).
  await page.click('#make-bases button[data-kind=tshirt]'); await page.waitForFunction(() => btrMake.project.kind === 'tshirt', null, { timeout: 120000 }); await page.waitForTimeout(300);
  await page.click('#make-bank-cats button:has-text("Pockets")'); await page.click('[data-bank="pocket-patch"]'); await page.waitForTimeout(300);
  await page.click('#make-bank-cats button:has-text("Sleeves")'); await page.click('[data-bank="sleeve-long"]'); await page.waitForTimeout(300);
  const banked = await page.evaluate(() => { const P = btrMake.project, pk = P.pieces.find(p => p.place?.type === 'patch'), plan = btrMake.F.placementPlan(P);
    return { pocket: !!pk, u: pk?.place.u, long: P.pieces.filter(p => p.stockPlacement?.region === 'sleeve').every(p => p.bank?.style === 'long'), unplaced: [...plan.values()].filter(v => v.type === 'none').length, pressed: document.querySelector('[data-bank="sleeve-long"]').getAttribute('aria-pressed') }; });
  ok(banked.pocket && banked.long && !banked.unplaced && banked.pressed === 'true', 'the pattern bank adds a pocket and long sleeves, every piece placed on the body', JSON.stringify(banked));
  await page.click('[data-make-tool=select]');
  const ghost = page.locator('.mk-patch').first(); await ghost.scrollIntoViewIfNeeded(); const gb = await ghost.boundingBox();
  await page.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2); await page.mouse.down(); await page.mouse.move(gb.x + gb.width / 2 + 30, gb.y + gb.height / 2 + 10, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(300);
  const moved = await page.evaluate(() => btrMake.project.pieces.find(p => p.place?.type === 'patch')?.place.u);
  ok(moved > banked.u + .02, 'a pocket is dragged across its piece', `${banked.u?.toFixed(3)} → ${moved?.toFixed(3)}`);
  await page.evaluate(() => btrMake.select(btrMake.project.pieces.find(p => p.role === 'front').id)); await page.waitForTimeout(200);
  const bend = await page.evaluate(() => { const el = [...document.querySelectorAll('.mk-edge-bend')].find(e => e.dataset.piece === btrMake.project.pieces.find(p => p.role === 'front').id && btrMake.project.pieces.find(p => p.role === 'front').edgeNames[+e.dataset.bend] === 'hem'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, i: +el.dataset.bend }; });
  if (bend) { await page.mouse.move(bend.x, bend.y); await page.mouse.down(); await page.mouse.move(bend.x, bend.y + 25, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(300); }
  const curved = await page.evaluate(i => (btrMake.project.pieces.find(p => p.role === 'front').curves || []).some(c => c.edgeIndex === i), bend?.i);
  ok(!!bend && curved, 'dragging an edge curves it', JSON.stringify(bend));

  // Design your garment → Make: garment, colour and a print carried over.
  const handed = await page.evaluate(async () => {
    const { ARTWORK_POOL } = await import('/labkit/artwork-pool.mjs'), id = ARTWORK_POOL.find(a => !a.explicit).id;
    // The same module addresses the page uses (read from lab.js), or this would hand over to a second copy of Make.
    const src = await (await fetch(document.querySelector('script[src*="/site/lab.js"]').src)).text(), at = name => '/site/' + src.match(new RegExp(name + '\\.mjs\\?v=[\\w-]+'))[0];
    const { designAsProject } = await import(at('lab-onmodel')), make = await import(at('lab-make'));
    make.handOff(await designAsProject({ garment: 'tee', size: 'M', color: 'black', artwork: 'pick', picks: { front: [id], back: [] }, print: { x: 0, y: 0, scale: 1 } }));
    const P = btrMake.project; return { kind: P.kind, color: P.fabric.color, graphics: (P.graphics || []).length };
  });
  ok(handed.kind === 'tshirt' && handed.color === '#141414' && handed.graphics === 1, 'Design hands its garment, colour and print to Make', JSON.stringify(handed));

  const real = errors.filter(e => !/favicon|ERR_|Failed to load resource/.test(e));
  ok(!real.length, 'no page errors', real.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `${failed} check(s) failed` : 'All checks passed');
  process.exit(failed ? 1 : 0);
})().catch(err => { console.error(err); process.exit(1); });
