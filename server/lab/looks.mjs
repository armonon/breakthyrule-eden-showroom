// Shared Garment Lab designs ("looks"): the link behind Save & share. A look is a garment, its colour, its layers
// (labkit/art-doc.mjs) and a small picture for link previews. It never changes once saved, is listed nowhere, and
// everything in it came from a visitor: checked here, sent back only as JSON or as a JPEG.
import crypto from 'node:crypto';
import { artCount, cleanArt, cleanUploads } from '../../labkit/art-doc.mjs';
import { ARTWORK_POOL } from '../../labkit/artwork-pool.mjs';

const ID = /^K-[A-Z2-9]{12}$/, ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ', MAX_PICTURE = 400 * 1024;
const GARMENTS = ['tee', 'hoodie', 'crewneck', 'longsleeve', 'sweatpants', 'shorts'], ARCHIVE = new Set(ARTWORK_POOL.map(a => a.id));

/** checkUpload(ref): the stored picture's own record, or throws; checkJpeg(bytes): its size, or throws. */
export function createLooks({ store, now = () => Date.now(), LabError, checkUpload, checkJpeg }) {
  const bad = message => new LabError(400, 'bad_look', message);
  async function save(body) {
    if (!body || typeof body !== 'object' || !GARMENTS.includes(body.garment)) throw bad('Choose a garment first.');
    const color = ['black', 'white', 'custom'].includes(body.color) ? body.color : null, customColor = color === 'custom' ? String(body.customColor || '').toLowerCase() : '';
    if (!color || customColor && !/^#[0-9a-f]{6}$/.test(customColor) || color === 'custom' && !customColor) throw bad('Choose a colour first.');
    const sent = cleanUploads(body.uploads); if (!sent) throw bad('A picture in this design could not be read.');
    const art = cleanArt(body.art, { archive: ARCHIVE, uploads: new Set(sent.map(u => u.id)) });
    const asked = ['front', 'back'].reduce((n, side) => n + (Array.isArray(body.art?.[side]) ? body.art[side].length : 0), 0);
    if (!artCount(art)) throw bad('Add some artwork first.');
    if (artCount(art) !== asked) throw bad('A picture in this design is missing. Add it again.');
    const used = new Set([...art.front, ...art.back].map(l => l.src?.upload)), uploads = [];
    for (const ref of sent) if (used.has(ref.id)) uploads.push(await checkUpload(ref));
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof body.picture === 'string' && body.picture.length < MAX_PICTURE * 1.4 ? body.picture : ''), bytes = m && Buffer.from(m[1], 'base64');
    if (!bytes || bytes.length > MAX_PICTURE) throw bad('The picture of this design could not be read.');
    let size; try { size = checkJpeg(bytes); } catch { throw bad('The picture of this design could not be read.'); }
    if (size.width > 1600 || size.height > 1600) throw bad('The picture of this design is too large.');
    const id = 'K-' + Array.from(crypto.randomBytes(12), b => ALPHABET[b % ALPHABET.length]).join('');
    if (!await store.set('looks/' + id, { id, createdAt: new Date(now()).toISOString(), garment: body.garment, color, customColor, art, uploads, picture: bytes.toString('base64') }, { ifNew: true })) throw new LabError(503, 'busy', 'The link could not be made. Please try again.');
    return { ok: true, id };
  }
  async function find(id) { const v = ID.test(String(id)) ? (await store.get('looks/' + id))?.value : null; if (!v) throw new LabError(404, 'not_found', 'That design link was mistyped, or the design is no longer kept.'); return v; }
  const get = async id => { const { picture, ...look } = await find(id); return look; };
  const picture = async id => Buffer.from((await find(id)).picture, 'base64');
  return { save, get, picture };
}
