// Garments made from scratch in the Lab's "Make your garment" studio: the customer's own pattern (pieces, seams,
// fabric, placed graphics), saved as a design (/api/lab/designs) and bought through the same cart and checkout as
// everything else. Pure, shared by browser and server: the browser shows the price, the server reads the saved
// pattern again at checkout (resolveMadeItems in the storefront) and never trusts the facts a browser sends.
import { OFFERINGS, COLORS } from './catalog.mjs';

// Each Make block is made and priced as the house Cut & Sew garment closest to it (same capacity slot).
export const MADE_GARMENTS = {
  tshirt: { name: 'T-shirt', priced: 'tee', silhouette: 'tee' },
  hoodie: { name: 'Hoodie', priced: 'hoodie', silhouette: 'hoodie' },
  crewneck: { name: 'Crewneck', priced: 'crewneck', silhouette: 'crewneck' },
  cargo: { name: 'Cargo trousers', priced: 'sweatpants', silhouette: 'pants' },
  shorts: { name: 'Shorts', priced: 'shorts', silhouette: 'shorts' },
  trousers: { name: 'Trousers', priced: 'sweatpants', silhouette: 'pants' },
  skirt: { name: 'Skirt', priced: 'shorts', silhouette: 'shorts' },
  dress: { name: 'Dress', priced: 'hoodie', silhouette: 'longsleeve' },
  custom: { name: 'Your own pattern', priced: null, silhouette: 'tee' }
};
export const MADE_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const MADE_DESIGN_ID = /^D-[A-Z2-9]{12}$/;
export const MADE_THUMB_MAX = 60_000;
// Cut & Sew is always 100% cotton: patterns in silk, wool or leather go to the studio for a quote instead.
export const isCotton = fabric => /^cotton\b/i.test(String(fabric || '').trim());
// Black and white cloth cost nothing extra; any other colour is the catalog's custom colour.
export function colourCharge(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || ''); if (!m) return 0;
  const c = m.slice(1).map(x => parseInt(x, 16));
  return Math.max(...c) <= 0x30 || Math.min(...c) >= 0xe0 ? 0 : COLORS.custom.addCents;
}

// A pattern drawn on a blank page is priced by the cloth it takes (each piece's area times the copies cut,
// mirrored pairs counted twice): up to 0.8 m² as a tee, up to 1.4 m² as a crewneck, more as a heavyweight hoodie.
export function pricedAs(kind, areaM2) {
  const g = MADE_GARMENTS[kind];
  if (!g) return null;
  // The largest drafted T-shirt (XXL, relaxed, with its neck rib) takes 1.03 m², a crewneck 1.43, shorts 0.86 and a skirt 0.96. A pattern that has grown well past that
  // is a bigger garment, whatever it started from, and is priced by its cloth.
  if (g.priced === 'tee' && areaM2 > 1.05) return areaM2 <= 1.4 ? 'crewneck' : 'hoodie';
  if (g.priced === 'crewneck' && areaM2 > 1.6) return 'hoodie';
  if (g.priced === 'shorts' && areaM2 > 1.4) return 'hoodie';
  if (g.priced) return g.priced;
  return areaM2 <= 0.8 ? 'tee' : areaM2 <= 1.4 ? 'crewneck' : 'hoodie';
}

const area = pts => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y; } return Math.abs(s) / 2; };

const point = q => !!q && Number.isFinite(q.x) && Number.isFinite(q.y);
/** The cutting outline with its curved edges followed, so a curve can't hide cloth from the price. */
function outline(piece) {
  const pts = piece.points.filter(point), curves = new Map((Array.isArray(piece.curves) ? piece.curves : []).filter(c => point(c?.c1) && point(c?.c2)).map(c => [c.edgeIndex, c]));
  return pts.flatMap((a, i) => {
    const c = curves.get(i), b = pts[(i + 1) % pts.length]; if (!c) return [a];
    return Array.from({ length: 8 }, (_, k) => { const t = k / 8, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return { x: w[0] * a.x + w[1] * c.c1.x + w[2] * c.c2.x + w[3] * b.x, y: w[0] * a.y + w[1] * c.c1.y + w[2] * c.c2.y + w[3] * b.y }; });
  });
}
const side = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
/** An outline that crosses itself has no true area (its halves cancel out): count the cloth around it instead. */
function crosses(p) {
  const n = p.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = p[i], b = p[i + 1], c = p[j], d = p[(j + 1) % n];
    if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
  }
  return false;
}
/**
 * Where an outline touches itself (a point lying on another edge, or two points in one place) it closes a loop there,
 * and loops drawn in opposite directions would cancel each other's area. Each loop's cloth is counted on its own
 * (madeFacts uses it only when it is clearly more than the plain area, so an ordinary outline is priced as before).
 */
function loops(p) {
  const T = 1e-4, n = p.length, key = new Array(n), path = [];
  for (let k = 0; k < n; k++) { key[k] = k; for (let j = 0; j < k; j++) if (Math.abs(p[j].x - p[k].x) <= T && Math.abs(p[j].y - p[k].y) <= T) { key[k] = key[j]; break; } }
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n], ka = key[i], kb = key[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy, on = [];
    path.push([a, ka]);
    if (len2 <= T * T) continue;
    const x0 = Math.min(a.x, b.x) - T, x1 = Math.max(a.x, b.x) + T, y0 = Math.min(a.y, b.y) - T, y1 = Math.max(a.y, b.y) + T;
    for (let k = 0; k < n; k++) {
      const v = p[k]; if (v.x < x0 || v.x > x1 || v.y < y0 || v.y > y1 || key[k] === ka || key[k] === kb) continue;
      const t = ((v.x - a.x) * dx + (v.y - a.y) * dy) / len2, off = (v.x - a.x) * dy - (v.y - a.y) * dx;
      if (t > 0 && t < 1 && off * off <= T * T * len2) on.push([t, v, key[k]]);
    }
    for (const [, v, k] of on.sort((s, u) => s[0] - u[0])) path.push([v, k]);
  }
  const stack = [], at = new Map(); let sum = 0;
  for (const [q, k] of path) {
    if (at.has(k)) { const loop = stack.splice(at.get(k)); for (const [, gone] of loop) at.delete(gone); sum += area(loop.map(([pt]) => pt)); }
    at.set(k, stack.length); stack.push([q, k]);
  }
  return sum + area(stack.map(([pt]) => pt));
}
const box = p => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const q of p) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } return p.length ? (x1 - x0) * (y1 - y0) : 0; };
// Facings are small strips inside a garment and come free up to this much cloth in all.
const FREE_FACING_MM2 = 0.3e6;

// A crewneck and cargo trousers are drafted as Form's 'hoodie' and 'trousers' and say which block they are in `block`.
// A crewneck that has been given a hood is a hoodie again.
const BLOCK_OF = { crewneck: 'hoodie', cargo: 'trousers' };
function kindOf(project, pieces) {
  const kind = Object.hasOwn(MADE_GARMENTS, project?.kind) ? project.kind : 'custom', block = project?.block;
  if (typeof block !== 'string' || !Object.hasOwn(BLOCK_OF, block) || BLOCK_OF[block] !== kind) return Object.hasOwn(BLOCK_OF, kind) ? BLOCK_OF[kind] : kind;
  return block === 'crewneck' && pieces.some(p => p?.stockPlacement?.region === 'hood' || p?.part === 'hood' || /hood/i.test(String(p?.name || ''))) ? 'hoodie' : block;
}
// ---------------------------------------------------------------- trims: buttons, zips and the zip's pull
/** What trims cost (owner's choice, January 2027). A button is the button, its hole and sewing it on; a zip is the
 *  separating zip set into the front; the plain tab pull comes with the zip. A pendant pull (the brand's centaur, a ring)
 *  is cast to the height chosen: `cents` up to `freeMm`, then `perMm` for every millimetre above. */
export const TRIM_PRICES = { buttonCents: 200, zipCents: 1500 };
export const ZIP_PULLS = {
  tab: { name: 'Plain tab', cents: 0, freeMm: 30, perMm: 50, minMm: 20, maxMm: 60 },
  ring: { name: 'Ring', cents: 800, freeMm: 30, perMm: 50, minMm: 20, maxMm: 90 },
  centaur: { name: 'Centaur pendant', cents: 2000, freeMm: 40, perMm: 50, minMm: 30, maxMm: 120 }
};
export const PULL_FINISHES = { silver: 'Polished silver', gold: 'Gold', black: 'Black', red: 'Red enamel' };
/** The pull a zip front asks for, made safe: an unknown shape is the plain tab, the height kept within what is cast. */
export function zipPull(raw) {
  const shape = Object.hasOwn(ZIP_PULLS, raw?.shape) ? raw.shape : 'tab', t = ZIP_PULLS[shape];
  const size = Math.round(Math.min(t.maxMm, Math.max(t.minMm, Number(raw?.size) || t.freeMm)));
  return { shape, size, finish: Object.hasOwn(PULL_FINISHES, raw?.finish) ? raw.finish : 'silver' };
}
export const pullCents = pull => { const t = ZIP_PULLS[pull.shape]; return t.cents + Math.max(0, pull.size - t.freeMm) * t.perMm; };
/** How long the centre front runs down a piece that opens (from where the outline crosses x = 0). */
function openingLength(piece) {
  const line = outline(piece), ys = [];
  for (let i = 0; i < line.length; i++) { const a = line[i], b = line[(i + 1) % line.length]; if ((a.x <= 0) !== (b.x <= 0) && a.x !== b.x) ys.push(a.y + (b.y - a.y) * (0 - a.x) / (b.x - a.x)); else if (a.x === 0) ys.push(a.y); }
  return ys.length < 2 ? 0 : Math.max(...ys) - Math.min(...ys);
}
/** The trims a pattern carries, counted the way the cutting pattern places them (lab-pattern-marks.mjs buttonsOn): a
 *  button 15 mm below the neck (70 under a collar stand, which has its own), about every 95 mm, the last 90 mm above the hem. */
function trimsOf(pieces) {
  const opens = pieces.filter(p => Array.isArray(p?.points) && (p.bank?.opening?.kind === 'button' || p.bank?.opening?.kind === 'zip'));
  if (!opens.length) return null;
  const kind = opens[0].bank.opening.kind, stand = pieces.some(p => p?.bank?.style === 'shirt' && p?.bank?.open);
  if (kind === 'zip') return { zipCm: Math.ceil(opens.reduce((t, p) => t + openingLength(p), 0) / 50) * 5, pull: zipPull(opens[0].bank.opening.pull) };
  const buttons = opens.reduce((t, p, i) => { const L = openingLength(p), top = i === 0 && stand ? 70 : 15, run = L - top - 90; return t + (run <= 0 ? 1 : Math.max(1, Math.round(run / 95)) + 1); }, 0) + (stand ? 1 : 0);
  return { buttons: Math.min(40, buttons) };
}
/** What the studio needs to know about a Form project, worked out the same way on both sides. */
export function madeFacts(project) {
  const pieces = Array.isArray(project?.pieces) ? project.pieces : [];
  let mm2 = 0, facing = 0;
  for (const p of pieces) {
    if (!Array.isArray(p?.points)) continue;
    const line = outline(p), crossed = crosses(line), whole = crossed ? box(line) : area(line), apart = crossed ? 0 : Math.min(box(line), loops(line)), a = apart > whole * 1.02 + 2e4 ? apart : whole, copies = Math.min(100, Math.max(1, Math.ceil(Number(p.cutQuantity)) || 1));
    if (p.role === 'facing') facing += a * copies * (p.mirror ? 2 : 1); else mm2 += a * copies * (p.mirror ? 2 : 1);
  }
  // Free only up to a quarter of the rest of the garment's cloth: marking body pieces as facings does not make it cheaper.
  mm2 += Math.max(0, facing - Math.min(FREE_FACING_MM2, mm2 * .25));
  const clean = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
  const color = typeof project?.fabric?.color === 'string' && /^#[0-9a-f]{6}$/i.test(project.fabric.color) ? project.fabric.color.toLowerCase() : '#f2efe6';
  return {
    kind: kindOf(project, pieces),
    name: clean(project?.name, 80),
    pieces: pieces.length,
    seams: Array.isArray(project?.seams) ? project.seams.filter(s => s?.enabled !== false).length : 0,
    graphics: Array.isArray(project?.graphics) ? project.graphics.length : 0,
    areaM2: Math.round(mm2 / 1e4) / 100,
    fabric: clean(project?.fabric?.name, 60) || 'Cotton',
    color,
    ...(trimsOf(pieces) ? { trims: trimsOf(pieces) } : {})
  };
}

const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
/** Untrusted cart line → canonical item. */
export function normalizeMade(raw) {
  const errors = [];
  if (typeof raw.design !== 'string' || !MADE_DESIGN_ID.test(raw.design)) errors.push('Save your pattern before adding it to the cart.');
  if (!Object.hasOwn(MADE_GARMENTS, raw.kind)) errors.push('Unknown garment type.');
  if (!MADE_SIZES.includes(raw.size)) errors.push('Choose a size.');
  if (!int(raw.pieces, 1, 40)) errors.push('A garment needs 1–40 pattern pieces.');
  if (!int(raw.seams, 1, 400)) errors.push('Sew the pieces together first.');
  if (!int(raw.graphics ?? 0, 0, 32)) errors.push('Up to 32 graphics.');
  const areaM2 = Number(raw.areaM2);
  if (!(areaM2 > 0 && areaM2 < 20)) errors.push('The pattern pieces have no area.');
  if (!isCotton(raw.fabric)) errors.push('Cut & Sew is made in cotton: choose Cotton jersey or Cotton poplin, or send the pattern to the studio for a quote.');
  const quantity = raw.quantity == null ? 1 : raw.quantity;
  if (quantity !== 1) errors.push('Each made garment is one of one — add another for a second piece.');
  if (errors.length) return { ok: false, errors };
  const clean = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
  const thumb = typeof raw.thumb === 'string' && raw.thumb.length <= MADE_THUMB_MAX && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(raw.thumb) ? raw.thumb : '';
  const priced = pricedAs(raw.kind, areaM2);
  // Trims come from the saved pattern (the server reads the design again), only ever within what can be made.
  const t = raw.trims, trims = !t || typeof t !== 'object' ? null : int(t.buttons, 1, 40) ? { buttons: t.buttons } : int(t.zipCm, 5, 200) ? { zipCm: t.zipCm, pull: zipPull(t.pull) } : null;
  return { ok: true, item: {
    product: 'made', design: raw.design, kind: raw.kind, priced, name: clean(raw.name, 80), size: raw.size,
    pieces: raw.pieces, seams: raw.seams, graphics: raw.graphics ?? 0, areaM2: Math.round(areaM2 * 100) / 100,
    fabric: clean(raw.fabric, 60), color: typeof raw.color === 'string' && /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color.toLowerCase() : '#f2efe6',
    quantity: 1, ...(thumb ? { thumb } : {}), ...(trims ? { trims } : {})
  } };
}
export function priceMade(item) {
  const o = OFFERINGS['cut-sew'][item.priced];
  if (!o) throw new Error('Invalid made garment');
  const lines = [{ kind: 'garment', label: `Made to your pattern — priced as a Cut & Sew ${o.name.toLowerCase()}`, cents: o.priceCents }];
  const dye = colourCharge(item.color);
  if (dye) lines.push({ kind: 'color', label: `Custom colour ${item.color}`, cents: dye });
  const t = item.trims;
  if (t?.buttons) lines.push({ kind: 'trim', label: `${t.buttons} button${t.buttons > 1 ? 's' : ''}, sewn with their holes`, cents: t.buttons * TRIM_PRICES.buttonCents });
  if (t?.zipCm) {
    lines.push({ kind: 'trim', label: `Separating zip, ${t.zipCm} cm, set into the front`, cents: TRIM_PRICES.zipCents });
    const pull = zipPull(t.pull), cents = pullCents(pull);
    lines.push({ kind: 'trim', label: `Zip pull: ${ZIP_PULLS[pull.shape].name.toLowerCase()}, ${pull.size} mm, ${PULL_FINISHES[pull.finish].toLowerCase()}`, cents });
  }
  if (item.graphics) lines.push({ kind: 'artwork', label: `${item.graphics} graphic${item.graphics > 1 ? 's' : ''} printed where you placed ${item.graphics > 1 ? 'them' : 'it'}`, cents: 0 });
  const unitCents = lines.reduce((s, l) => s + l.cents, 0);
  return { unitCents, lines, totalCents: unitCents * item.quantity };
}
export function describeMade(item) {
  const g = MADE_GARMENTS[item.kind];
  return {
    title: `${g.name} — made to your pattern`,
    spec: [
      `Garment: ${g.name} · Cut & Sew, 100% cotton`,
      `Size: ${item.size}`,
      `Fabric: ${item.fabric} · ${colourCharge(item.color) ? 'custom colour ' : ''}${item.color}`,
      `Pattern: ${item.name ? '“' + item.name.replace(/\s+(XS|S|M|L|XL|XXL)$/, '') + '”, ' : ''}${item.pieces} piece${item.pieces > 1 ? 's' : ''}, ${item.seams} seam${item.seams > 1 ? 's' : ''}, ${item.areaM2.toFixed(2)} m² of cloth`,
      item.graphics ? `Graphics: ${item.graphics} placed on the pattern` : 'Graphics: none',
      ...(item.trims?.buttons ? [`Buttons: ${item.trims.buttons}, 4-hole 11.5 mm, colour matched`] : []),
      ...(item.trims?.zipCm ? [`Zip: separating #5, ${item.trims.zipCm} cm · pull: ${ZIP_PULLS[zipPull(item.trims.pull).shape].name}, ${zipPull(item.trims.pull).size} mm tall, ${PULL_FINISHES[zipPull(item.trims.pull).finish]}`] : []),
      `Pattern file: /lab#make=${item.design}`
    ],
    silhouette: g.silhouette
  };
}
