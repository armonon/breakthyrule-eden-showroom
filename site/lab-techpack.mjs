// The technical side of a Lab pattern, as a sample room and a factory read it: a graded spec with tolerances, the stitch
// on every seam and the order the garment is sewn in. Pure (no DOM, no engine), so the page, the studio and the tests share it.
// The spec is built from `finishedMeasurements` over every size (`gradedSet` in lab-blocks.mjs), passed in by the caller.
import { openingLine, buttonsOn } from './lab-pattern-marks.mjs?v=11';
import { zipPull, ZIP_PULLS, PULL_FINISHES } from '../labkit/made.mjs';

/** Points of measure: code, and the tolerance a finished garment may be off by, in mm (as a QC sheet gives it). */
export const POM = {
  chest: ['A', 10], length: ['B', 10], shoulder: ['C', 6], sleeve: ['D', 6], bicep: ['E', 5], neck: ['F', 5], band: ['G', 5], cuff: ['H', 3],
  waist: ['J', 10], hip: ['K', 10], hem: ['S', 10], thigh: ['L', 6], rise: ['M', 5], backrise: ['N', 5], inseam: ['P', 10], outseam: ['Q', 10], opening: ['R', 5]
};
const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

/**
 * A graded spec: `sets` is [{ size, project }] (gradedSet), `measure` is finishedMeasurements. Rows keep the measurements'
 * order; each has its code, tolerance, a value per size and the step from one size to the next (even steps mean a clean grade).
 */
export function specSheet(sets, measure) {
  const sizes = sets.map(s => s.size).sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b)), rows = new Map();
  for (const { size, project } of sets) for (const m of measure(project)) {
    if (!rows.has(m.key)) rows.set(m.key, { key: m.key, label: m.label, how: m.how, code: POM[m.key]?.[0] || '', tol: POM[m.key]?.[1] ?? 5, values: {} });
    rows.get(m.key).values[size] = m.mm;
  }
  const list = [...rows.values()].map(r => ({ ...r, steps: sizes.slice(1).map((z, i) => r.values[z] != null && r.values[sizes[i]] != null ? r.values[z] - r.values[sizes[i]] : null) }));
  return { sizes, rows: list };
}
const cm = mm => (mm / 10).toFixed(1);
/** The spec as CSV, in centimetres, for a spreadsheet or a factory's PLM. */
export function specCsv(spec, style = '') {
  const q = t => /[",\n]/.test(t) ? `"${String(t).replace(/"/g, '""')}"` : String(t);
  const head = ['POM', 'Measurement', 'How to measure', 'Tolerance +/- (cm)', ...spec.sizes.map(z => `${z} (cm)`), 'Grade (cm)'];
  const lines = spec.rows.map(r => [r.code, r.label, r.how, cm(r.tol), ...spec.sizes.map(z => r.values[z] != null ? cm(r.values[z]) : ''), r.steps.filter(v => v != null).map(cm).join(' / ')]);
  return [style ? [`Style: ${style}`] : null, head, ...lines].filter(Boolean).map(l => l.map(q).join(',')).join('\n') + '\n';
}

// ---------------------------------------------------------------- stitches
/** A cloth that stretches is sewn with stitches that stretch (overlock, coverstitch); a woven one with a lockstitch. */
export const isKnit = f => /jersey|fleece|rib/i.test(f?.id || '') || (f?.stretchWeft ?? 0) >= 15;
export const STITCHES = {
  '301': 'Lockstitch (ISO 301)', '401': 'Chainstitch (ISO 401)', '406': 'Two-needle coverstitch (ISO 406)', '504': 'Three-thread overlock (ISO 504)',
  '514': 'Four-thread overlock (ISO 514)', '516': 'Safety stitch, 401 + 504 (ISO 516)', '301+504': 'Lockstitch, edges finished with a three-thread overlock (ISO 301 + 504)'
};
const selfSeam = sm => sm.a.pieceId === sm.b.pieceId;
/** What kind of join a seam is, from its name and pieces. */
export function seamKind(project, sm) {
  const n = (sm.name || '').toLowerCase(), pa = project.pieces.find(p => p.id === sm.a.pieceId), pb = project.pieces.find(p => p.id === sm.b.pieceId);
  if (selfSeam(sm) && / ends$/.test(n)) return 'ring';
  // A piece sewn to itself is a dart or pleat, unless the seam is a join (a sleeve's own underarm, a tube).
  if (selfSeam(sm) && sm.kind !== 'join') return sm.type === 'pleat' || /pleat/i.test(pa?.edgeNames?.[sm.a.edgeIndex] || '') ? 'pleat' : 'dart';
  // A shirt collar is sewn as a woven collar is, on any cloth: stitched, turned, pressed and edgestitched.
  if ([pa, pb].some(p => p?.bank?.item === 'collar' || (p?.bank?.style === 'shirt' && p?.bank?.open))) return 'collar';
  const parts = [pa?.part, pb?.part].join(' ');
  if (/neckband|cuff|hemband|waistband|collar/.test(parts) || /rib|cuff|hem band|waistband|collar/.test(n)) return 'band';
  if (/hood/.test(n)) return 'hood';
  return 'seam';
}
/** The stitch for a seam: its own `stitch` if set, else by cloth and kind. { code, name, spi, note } */
export function stitchFor(project, sm) {
  const f = project.fabric || {}, knit = isKnit(f), leather = /leather/i.test(f.id || ''), kind = seamKind(project, sm);
  const pick = (code, spi, note = '') => ({ code, name: STITCHES[code] || code, spi, note });
  if (sm.stitch) return pick(sm.stitch, sm.spi || 11, sm.stitchNote || '');
  if (sm.gather) return pick(knit ? '514' : '301+504', 11, `gathered: two rows of long stitches (4 per inch) inside the allowance, pulled up to fit (${sm.gather}× in), sewn with the gathers on top`);
  if (leather) return pick('301', 7, kind === 'dart' ? 'glue and hammer flat' : 'long stitch, no overlock, topstitch to hold');
  if (kind === 'dart') return pick('301', 12, 'tie off at the point, no backtack');
  if (kind === 'pleat') return pick('301', 12, 'baste across the top within the allowance');
  if (kind === 'ring') return pick(knit ? '514' : '301', 12, knit ? '' : 'press open');
  if (kind === 'band') return pick(knit ? '514' : '301', 12, knit ? 'stretch the band to the edge; topstitch with 406 on the body side' : 'turn under and edgestitch 2 mm');
  if (kind === 'collar') return pick('301', 14, /collar to stand/i.test(sm.name || '') ? 'collar sandwiched in the stand, stitched, trimmed, turned and pressed; edgestitch 2 mm' : 'stand sewn to the neckline, inner stand turned under and edgestitched 2 mm to close it');
  if (kind === 'hood') return pick(knit ? '514' : '301+504', 11);
  return knit ? pick('514', 11) : pick('301+504', 11, 'press towards the back');
}
/** The hem of a piece that is not sewn to a band: how it is finished. */
export function hemFor(project) {
  const f = project.fabric || {};
  if (/leather/i.test(f.id || '')) return 'Raw edge, or turn 20 mm, glue and topstitch (301)';
  return isKnit(f) ? 'Turn 25 mm and coverstitch (ISO 406), 3 mm from the fold' : 'Turn 10 mm then 15 mm and lockstitch (ISO 301), 2 mm from the fold';
}

// ---------------------------------------------------------------- sewing order
const STAGES = [
  ['Darts and pleats', (k) => k === 'dart' || k === 'pleat'],
  ['Shoulders', (k, n) => /shoulder/.test(n)],
  ['Hood', (k, n) => /hood centre/.test(n)],
  ['Collar (leaf to stand, turned and pressed)', (k, n) => /collar to stand/.test(n)],
  ['Rib and band rings', (k) => k === 'ring'],
  ['Neckline', (k, n) => /neck|hood to neck|collar/.test(n)],
  ['Sleeves (set in flat)', (k, n) => /armhole/.test(n)],
  ['Side seams', (k, n) => /side|underarm/.test(n)],
  ['Waist seam (bodice to skirt)', (k, n) => /^waist, /.test(n)],
  ['Outseams', (k, n) => /outseam/.test(n)],
  ['Inseams', (k, n) => /inseam/.test(n)],
  ['Crotch (front and back rise)', (k, n) => /rise/.test(n)],
  ['Cuffs', (k, n) => /cuff/.test(n)],
  ['Waistband', (k, n) => /waistband/.test(n)],
  ['Hem band', (k, n) => /hem band/.test(n)],
  ['Other seams', () => true]
];
/**
 * The order a sampler sews the garment in, each step with its seams and their stitch: [{ step, title, lines: [] }].
 * Pockets go on first (flat pieces are easiest), hems last.
 */
export function sewingOrder(project) {
  const seams = (project.seams || []).filter(s => s.enabled !== false), groups = STAGES.map(([title]) => ({ title, lines: [] })), pieceName = id => project.pieces.find(p => p.id === id)?.name || 'a piece';
  const applied = project.pieces.filter(p => p.applied);
  const out = [];
  if (applied.length) out.push({ title: 'Pockets and flaps', lines: applied.map(p => `${p.name}: press the allowance under, topstitch onto the ${[...new Set([p.place?.host, ...(p.applied?.hosts || []).map(h => h.pieceId)].filter(Boolean).map(pieceName))].join(' and ') || 'panel'} 2 mm from the edge (ISO 301), bartack both ends of the opening`) });
  // A front that opens is finished while the fronts are still flat.
  const opens = project.pieces.filter(p => p.bank?.opening && openingLine(p)), line = opens[0] && openingLine(opens[0]), stand = project.pieces.some(p => p.bank?.style === 'shirt' && p.bank?.open);
  const buttons = line?.kind === 'button' ? opens.reduce((t, p, i) => t + buttonsOn(openingLine(p), i === 0 && stand).length, 0) : 0, along = opens.reduce((t, p) => t + openingLine(p).length, 0);
  if (line?.kind === 'button') out.push({ title: 'Front opening', lines: [`Fuse the front facings; sew each to its front's edge (18 mm button stand past the centre front), turn and press; understitch`] });
  if (line?.kind === 'zip') out.push({ title: 'Front opening', lines: [`Separating zip (${Math.ceil(along / 50) * 5} cm) between the right and left fronts on the centre front: edges turned under, topstitched 6 mm from the teeth`] });
  const seen = new Set();
  for (const sm of seams) {
    const kind = seamKind(project, sm), n = (sm.name || '').toLowerCase(), k = STAGES.findIndex(([, test]) => test(kind, n)), st = stitchFor(project, sm);
    const label = kind === 'ring' ? `${sm.name.replace(/ ends$/i, '')}: join the ends into a ring` : kind === 'dart' ? `Dart in ${pieceName(sm.a.pieceId)}` : kind === 'pleat' ? `Pleat in ${pieceName(sm.a.pieceId)}` : sm.name || `${pieceName(sm.a.pieceId)} to ${pieceName(sm.b.pieceId)}`;
    // Left and right of the same join are one line: "shoulders (both)".
    const plain = label.replace(/\s+\d+$/, '');
    const key = plain.replace(/\b(left|right)\b\s*/gi, '').trim().toLowerCase() + '|' + st.code;
    if (seen.has(key)) { const g = groups[k], i = g.lines.findIndex(l => l.key === key); if (i >= 0 && /\b(left|right)\b/i.test(label)) g.lines[i].both = true; continue; }
    seen.add(key); groups[k].lines.push({ key, label: plain.replace(/\b(left|right)\b\s*/gi, '').replace(/,\s*$/, ''), st, both: false });
  }
  for (const g of groups) if (g.lines.length) out.push({ title: g.title, lines: g.lines.map(l => `${l.label[0].toUpperCase() + l.label.slice(1)}${l.both ? ' (both sides)' : ''}: ${l.st.name}, ${l.st.spi} stitches per inch${l.st.note ? `; ${l.st.note}` : ''}`) });
  // Hems on pieces whose hem edge is not sewn to a band.
  const sewn = new Set(seams.flatMap(s => [`${s.a.pieceId}:${s.a.edgeIndex}`, `${s.b.pieceId}:${s.b.edgeIndex}`]));
  const hems = project.pieces.filter(p => !p.applied && p.role !== 'facing' && (p.edgeNames || []).some((n, i) => /^hem$/.test(n) && !sewn.has(`${p.id}:${i}`)));
  if (hems.length) out.push({ title: 'Hems', lines: [`${[...new Set(hems.map(p => p.name.replace(/^(left|right)\s+/i, '')))].map(t => t[0].toUpperCase() + t.slice(1)).join(', ')}: ${hemFor(project)}`] });
  if (buttons) out.push({ title: 'Buttons', lines: [`${buttons + (stand ? 1 : 0)} buttonholes, 13 mm: down the left front on the centre front (vertical)${stand ? ', and across the collar stand' : ''}; buttons to match on the right front`] });
  out.push({ title: 'Finish', lines: ['Trim threads, press, check every point of measure against the spec (within tolerance), fold and bag'] });
  return out.map((s, i) => ({ step: i + 1, ...s }));
}
/** Construction as plain lines, for the PDF and for a text file. */
export function constructionLines(project) {
  const f = project.fabric || {}, out = [`Cloth: ${f.name || 'self'}${f.weight ? `, ${f.weight} g/m2` : ''}${isKnit(f) ? ' (knit: stretch stitches throughout)' : ' (woven: seams finished against fraying)'}`, 'Thread: 100% polyester core-spun, Tex 27 (120) in the needle, Tex 18 textured in the loopers', ''];
  for (const s of sewingOrder(project)) { out.push(`${s.step}. ${s.title}`); for (const l of s.lines) out.push(`   - ${l}`); }
  return out;
}
/** The spec as lines of a table, for the PDF: fixed-width columns in centimetres. */
export function specLines(spec) {
  const w = [5, 14, ...spec.sizes.map(() => 7), 8];
  const row = cells => cells.map((c, i) => String(c).padEnd(w[i] ?? 8)).join('');
  return [row(['POM', 'Measurement', ...spec.sizes, '+/- cm']), ...spec.rows.map(r => row([r.code, r.label.slice(0, 13), ...spec.sizes.map(z => r.values[z] != null ? cm(r.values[z]) : '-'), cm(r.tol)])), '', 'All measurements in centimetres, garment laid flat unless noted. ' + spec.rows.map(r => `${r.code} ${r.label}: ${r.how || 'as drafted'}`).join('; ') + '.'];
}
/** The spec for a project: every size when it was begun from a block (`blocks` is lab-blocks.mjs), else the one size it is. */
export function specFor(project, blocks, size = project.size || 'base') {
  let sets = [{ size, project }];
  if (project.draft) try { sets = blocks.gradedSet(project); } catch { /* one size */ }
  return specSheet(sets, blocks.finishedMeasurements);
}
/** The sampler's pages for the pattern PDF: the graded spec and the construction. */
/**
 * The bill of materials: every material and trim the pattern itself calls for, and nothing it does not. `cloth` is the
 * marker's estimate in words (fabricNeeded in lab-pattern-marks.mjs), passed in by the caller.
 */
export function bom(project, { cloth = '' } = {}) {
  const f = project.fabric || {}, pieces = project.pieces || [], rows = [], add = (item, spec, qty, where) => rows.push({ item, spec, qty, where });
  const bandParts = new Set(['neckband', 'cuff', 'hemband', 'waistband']), bands = pieces.filter(p => bandParts.has(p.part) || bandParts.has(p.bank?.item));
  // A drafted pocket is cut as role 'facing' but sewn on top (`applied`): it is shell fabric, not a facing.
  const isFacing = p => p.role === 'facing' && !p.applied && !p.place && p.part !== 'pocket';
  const body = pieces.filter(p => !bands.includes(p) && !isFacing(p)), count = list => { const n = list.reduce((t, p) => t + (p.cutQuantity || 1) * (p.mirror ? 2 : 1), 0); return `${n} piece${n === 1 ? '' : 's'}`; };
  const knit = isKnit(f), cotton = /cotton/i.test(f.name || '');
  add('Shell fabric', [f.name || 'Fabric', f.weight && `${f.weight} g/m²`, cotton && '100% cotton', f.color && `colour ${f.color}`].filter(Boolean).join(', '), cloth || count(body), body.map(p => p.name).join(', '));
  // Bands of a knit are cut from a rib of the same colour, unless the shell is a rib already.
  if (bands.length) add(knit && !/rib/i.test(f.name || '') ? 'Rib trim' : 'Self fabric (bands)', knit && !/rib/i.test(f.name || '') ? `1x1 ${cotton ? 'cotton ' : ''}rib, matched to the shell` : 'as the shell', count(bands), bands.map(p => p.name).join(', '));
  // Shirt collars (stand and leaf) and the facings of a front that opens are interfaced too.
  // Every piece that opens down the centre front: a front, and a skirt front below a waist seam (a shirtdress).
  const opens = pieces.filter(p => p.bank?.opening && openingLine(p)), opened = opens[0], collar = pieces.filter(p => p.bank?.item === 'collar' || (p.bank?.style === 'shirt' && p.bank?.open));
  const facings = [...pieces.filter(isFacing), ...collar, ...(opened?.bank.opening.kind === 'button' ? opens.map(p => ({ name: /skirt/i.test(p.name) ? 'Skirt front facing' : 'Front facing', mirror: true })) : [])];
  if (opened) {
    const line = openingLine(opened), along = opens.reduce((t, p) => t + openingLine(p).length, 0);
    if (line && opened.bank.opening.kind === 'button') { const n = opens.reduce((t, p, i) => t + buttonsOn(openingLine(p), i === 0 && collar.length > 0).length, 0) + (collar.length ? 1 : 0) + 1; add('Buttons', '4-hole, 11.5 mm (18 L), colour matched', `${n} (1 spare)`, `centre front${collar.length ? ' and collar stand' : ''}`); }
    if (line && opened.bank.opening.kind === 'zip') add('Zip', `separating, #5, ${Math.ceil(along / 50) * 5} cm, colour matched`, '1', 'centre front');
    if (line && opened.bank.opening.kind === 'zip') { const pull = zipPull(opened.bank.opening.pull); add('Zip pull', pull.shape === 'tab' ? `plain tab, ${pull.size} mm, ${PULL_FINISHES[pull.finish].toLowerCase()}` : `${ZIP_PULLS[pull.shape].name.toLowerCase()}, cast ${pull.size} mm tall with a jump ring, ${PULL_FINISHES[pull.finish].toLowerCase()}${pull.shape === 'centaur' ? ' (the brand logo, site/data/zip-pulls.json)' : ''}`, '1', 'on the zip slider'); }
  }
  if (facings.length) add('Fusible interfacing', knit ? 'knit fusible, lightweight' : 'woven fusible, lightweight', count(facings), facings.map(p => p.name).join(', '));
  const codes = new Set((project.seams || []).filter(sm => sm.enabled !== false).map(sm => stitchFor(project, sm).code));
  const overlock = [...codes].some(c => /5\d\d/.test(c)), cover = knit || codes.has('406');
  add('Sewing thread', 'core-spun polyester, Tex 27 (needle), colour matched', 'as sewn', 'every seam');
  if (overlock) add('Overlock thread', 'textured polyester, Tex 18 (loopers), colour matched', 'as sewn', 'seam edges');
  if (cover) add('Coverstitch thread', 'textured polyester, Tex 18 (looper), colour matched', 'as sewn', 'hems');
  add('Main label', 'woven, Break Thy Rule', '1', 'centre back neck');
  add('Size label', 'woven', '1', 'under the main label');
  add('Care label', [cotton && '100% cotton', 'care symbols (ISO 3758)', 'country of origin'].filter(Boolean).join(', '), '1', 'left side seam, 8 cm above the hem');
  return rows;
}
export function bomLines(rows) {
  const out = ['Item | Specification | Quantity | Where', ''];
  for (const r of rows) out.push(`${r.item}: ${r.spec}`, `   quantity: ${r.qty}${r.where ? ' · ' + r.where : ''}`);
  return out;
}
export function bomCsv(rows, style = '') {
  const q = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  return [style ? `Style: ${q(style)}` : null, 'Item,Specification,Quantity,Where', ...rows.map(r => [r.item, r.spec, r.qty, r.where].map(q).join(','))].filter(x => x != null).join('\n') + '\n';
}
export function sheetsFor(project, blocks, size, { cloth = '' } = {}) {
  return [{ title: 'Spec sheet', lines: specLines(specFor(project, blocks, size)) }, { title: 'Bill of materials', lines: bomLines(bom(project, { cloth })) }, { title: 'Construction and sewing order', lines: constructionLines(project) }];
}
