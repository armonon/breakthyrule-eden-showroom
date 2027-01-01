// Make-your-garment commission requests from the Garment Lab's Make studio (Form Studio patterns).
// A request carries the customer's Form garment project (pattern pieces, seams, fabric, placed graphics), a 3D
// preview and their contact details. Nothing is charged here: the studio reviews the pattern and quotes a price.
import crypto from 'node:crypto';

export const COMMISSION_STATUSES = ['new', 'reviewing', 'quoted', 'accepted', 'declined', 'in-production', 'shipped'];
const MAX_PROJECT_CHARS = 3_500_000, MAX_PREVIEW_CHARS = 900_000, MAX_PIECES = 40;
const KINDS = new Set(['tshirt', 'hoodie', 'shorts', 'dress', 'skirt', 'trousers', 'custom']);
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n);
const finite = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1e6;

export class CommissionError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
const bad = message => new CommissionError(400, 'bad_request', message);

/** Structural check of a Form garment project; the studio opens it in Form Studio for the real audit. */
export function validateCommissionProject(project) {
  if (!project || typeof project !== 'object' || project.version !== 1) throw bad('Send a Form garment project.');
  if (!KINDS.has(project.kind)) throw bad('Unknown garment type.');
  if (!Array.isArray(project.pieces) || !project.pieces.length || project.pieces.length > MAX_PIECES) throw bad('A garment needs 1–40 pattern pieces.');
  const ids = new Set();
  for (const piece of project.pieces) {
    if (!piece || typeof piece.id !== 'string' || piece.id.length > 100 || ids.has(piece.id) || !Array.isArray(piece.points) || piece.points.length < 3 || piece.points.length > 512) throw bad('A pattern piece is incomplete.');
    if (!piece.points.every(p => p && finite(p.x) && finite(p.y))) throw bad('A pattern piece has invalid points.');
    ids.add(piece.id);
  }
  if (!Array.isArray(project.seams) || project.seams.length > 400) throw bad('Invalid seams.');
  const count = new Map(project.pieces.map(p => [p.id, p.points.length]));
  const edge = x => Number.isInteger(x?.edgeIndex) && x.edgeIndex >= 0 && x.edgeIndex < count.get(x.pieceId);
  for (const s of project.seams) {
    if (!s || !ids.has(s.a?.pieceId) || !ids.has(s.b?.pieceId)) throw bad('A seam joins a missing piece.');
    if (!edge(s.a) || !edge(s.b)) throw bad('A seam joins an edge a piece does not have.');
  }
  for (const piece of project.pieces) {
    if (piece.curves != null && (!Array.isArray(piece.curves) || piece.curves.length > 512 || !piece.curves.every(c => c && Number.isInteger(c.edgeIndex) && c.edgeIndex >= 0 && c.edgeIndex < piece.points.length && [c.c1, c.c2].every(q => q && finite(q.x) && finite(q.y))))) throw bad('A pattern piece has an invalid curve.');
    if (piece.cutQuantity != null && !(Number.isInteger(piece.cutQuantity) && piece.cutQuantity >= 1 && piece.cutQuantity <= 10)) throw bad('A pattern piece is cut 1 to 10 times.');
    if (piece.role != null && (typeof piece.role !== 'string' || piece.role.length > 40)) throw bad('A pattern piece has an invalid role.');
    if (piece.mirror != null && typeof piece.mirror !== 'boolean') throw bad('A pattern piece has an invalid mirror flag.');
  }
  if (project.pieces.every(p => p.role === 'facing')) throw bad('A garment needs pieces that are not facings.');
  if (project.graphics != null) {
    if (!Array.isArray(project.graphics) || project.graphics.length > 32) throw bad('Up to 32 graphics.');
    for (const g of project.graphics) if (!g || !ids.has(g.pieceId) || typeof g.dataUrl !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(g.dataUrl)) throw bad('Graphics must be PNG images on a pattern piece.');
    for (const g of project.graphics) if (![g.x, g.y, g.width, g.height].every(finite) || ![g.opacity, g.rotation].every(v => v == null || finite(v))) throw bad('A graphic has an invalid position or size.');
  }
  return project;
}

export function createCommissions({ store, now = () => Date.now() }) {
  const randomId = () => 'MAKE-' + Array.from(crypto.randomBytes(8), b => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
  async function submit(body) {
    const email = clean(body?.email, 200).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad('Enter a valid email so the studio can send your quote.');
    const name = clean(body?.name, 80);
    if (!name) throw bad('Tell us your name.');
    const projectText = typeof body?.project === 'string' ? body.project : JSON.stringify(body?.project ?? null);
    if (projectText.length > MAX_PROJECT_CHARS) throw new CommissionError(413, 'too_large', 'This design is too large to send. Remove a graphic or use smaller images.');
    let project;
    try { project = JSON.parse(projectText); } catch { throw bad('The design could not be read.'); }
    validateCommissionProject(project);
    const preview = typeof body?.preview === 'string' ? body.preview : '';
    if (preview && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(preview) || preview.length > MAX_PREVIEW_CHARS)) throw bad('The preview image is invalid.');
    const id = randomId(), key = crypto.randomBytes(32).toString('hex');
    const record = {
      id, status: 'new', createdAt: new Date(now()).toISOString(),
      customer: { name, email, phone: clean(body?.phone, 40) },
      size: clean(body?.size, 20), note: clean(body?.note, 1500),
      model: clean(body?.model, 40), fabric: clean(project.fabric?.name, 80), color: clean(project.fabric?.color, 20),
      garment: { kind: project.kind, name: clean(project.name, 120), pieces: project.pieces.length, seams: project.seams.length, graphics: (project.graphics || []).length },
      keyHash: crypto.createHash('sha256').update(key).digest('hex'),
      history: [{ at: new Date(now()).toISOString(), status: 'new' }], notes: [], quote: null
    };
    await store.set('commissions/' + id, record, { ifNew: true });
    await store.set('commission-files/' + id, { project: projectText, preview });
    return { ok: true, id, key, status: record.status };
  }
  const summary = ({ keyHash, ...r }) => r;
  async function list() {
    const out = [];
    for (const k of await store.list('commissions/')) { const v = (await store.get(k))?.value; if (v) out.push(summary(v)); }
    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async function get(id) {
    const v = (await store.get('commissions/' + id))?.value;
    if (!v) throw new CommissionError(404, 'not_found', 'Commission not found.');
    const files = (await store.get('commission-files/' + id))?.value || {};
    return { ...summary(v), project: files.project || null, preview: files.preview || '' };
  }
  async function customerView(id, key) {
    const v = (await store.get('commissions/' + id))?.value;
    if (!v || typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key) || crypto.createHash('sha256').update(key).digest('hex') !== v.keyHash) throw new CommissionError(404, 'not_found', 'Commission not found.');
    return { id: v.id, status: v.status, createdAt: v.createdAt, garment: v.garment, size: v.size, quote: v.quote };
  }
  async function update(id, { status, note, quoteCents, quoteNote }, staffEmail = '') {
    const saved = await store.update('commissions/' + id, current => {
    if (!current) throw new CommissionError(404, 'not_found', 'Commission not found.');
    const next = { ...current, history: [...current.history], notes: [...current.notes] }, at = new Date(now()).toISOString();
    if (status != null) {
      if (!COMMISSION_STATUSES.includes(status)) throw bad('Unknown status.');
      next.status = status; next.history.push({ at, status, by: staffEmail });
    }
    if (quoteCents != null) {
      if (!Number.isInteger(quoteCents) || quoteCents < 0 || quoteCents > 10_000_00) throw bad('Quote must be a whole number of cents.');
      next.quote = { cents: quoteCents, note: clean(quoteNote, 600), at, by: staffEmail };
    }
    if (note) next.notes.push({ at, by: staffEmail, text: clean(note, 1500) });
    return next;
    });
    return summary(saved);
  }
  return { submit, list, get, customerView, update };
}

/**
 * Saved Make designs: a customer saves a pattern and gets a link (/lab#make=ID) that opens it on any device. The link
 * id is unguessable and read-only; the private key returned on the first save lets that customer update it.
 */
export function createDesigns({ store, now = () => Date.now() }) {
  const ID = /^D-[A-Z2-9]{12}$/;
  const randomId = () => 'D-' + Array.from(crypto.randomBytes(12), b => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
  const read = body => {
    const text = typeof body?.project === 'string' ? body.project : JSON.stringify(body?.project ?? null);
    if (text.length > MAX_PROJECT_CHARS) throw new CommissionError(413, 'too_large', 'This design is too large to save. Remove a graphic or use smaller images.');
    let project; try { project = JSON.parse(text); } catch { throw bad('The design could not be read.'); }
    validateCommissionProject(project);
    return { text, project };
  };
  async function save(body) {
    const { text, project } = read(body), id = randomId(), key = crypto.randomBytes(32).toString('hex'), at = new Date(now()).toISOString();
    await store.set('designs/' + id, { id, keyHash: crypto.createHash('sha256').update(key).digest('hex'), createdAt: at, updatedAt: at, kind: project.kind, name: clean(project.name, 120), project: text }, { ifNew: true });
    return { ok: true, id, key };
  }
  async function update(id, body) {
    if (!ID.test(String(id))) throw new CommissionError(404, 'not_found', 'Design not found.');
    const cur = (await store.get('designs/' + id))?.value, key = body?.key;
    if (!cur || typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key) || crypto.createHash('sha256').update(key).digest('hex') !== cur.keyHash) throw new CommissionError(404, 'not_found', 'Design not found.');
    const { text, project } = read(body);
    await store.set('designs/' + id, { ...cur, updatedAt: new Date(now()).toISOString(), kind: project.kind, name: clean(project.name, 120), project: text });
    return { ok: true, id };
  }
  async function get(id) {
    const v = ID.test(String(id)) ? (await store.get('designs/' + id))?.value : null;
    if (!v) throw new CommissionError(404, 'not_found', 'That design link has expired or was mistyped.');
    return { id: v.id, name: v.name, kind: v.kind, updatedAt: v.updatedAt, project: v.project };
  }
  /**
   * A read-only copy for an order: the customer can keep editing their design without changing what they paid for.
   * `design` is the exact version that was priced (from get). The copy's id comes from its contents, so retrying a
   * checkout finds the same copy instead of making a different order.
   */
  async function freeze(design) {
    const v = design, id = v.id;
    const copy = 'D-' + Array.from(crypto.createHash('sha256').update('order-copy\n' + id + '\n' + v.project).digest().subarray(0, 12), b => ID_ALPHABET[b % ID_ALPHABET.length]).join(''), at = new Date(now()).toISOString();
    await store.set('designs/' + copy, { id: copy, keyHash: '', frozenFrom: id, createdAt: at, updatedAt: at, kind: v.kind, name: v.name, project: v.project }, { ifNew: true });
    return copy;
  }
  return { save, update, get, freeze };
}
