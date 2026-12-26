// The Garment Lab's ready-made fitting models: four people of the character generator, built once here instead of on
// every visitor's phone (about ten seconds of work there), with their measurements and the settled drape of each
// starting pattern. Everything in models/lab-people/ is written by tools/lab/build-ready-people.cjs.
// A person is an ordinary random model whose record also carries `person`, the id used here.
const FOLDER = '/models/lab-people/';
let index = null;
/** { people: [{ id, character, bodies: { bare|top: { key, file, height, measurements } }, drapes: [{ sign, shape, file }] }] }, or null. */
export const loadPeople = () => index ||= fetch(FOLDER + 'people.json?v=1').then(answer => answer.ok ? answer.json() : null).catch(() => { index = null; return null; });
export async function personOf(character) { return character?.person ? (await loadPeople())?.people.find(p => p.id === character.person) || null : null; }

const SEEN = 'btr-lab-people-seen';
/** The next ready-made person this browser has not met, or null when all have been worn. `head` was drawn by lab-product-entry.js, whose still is already on the page. */
export async function nextPerson(head = '') {
  const people = (await loadPeople())?.people || []; let seen = []; try { seen = JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch {}
  const left = people.filter(p => !seen.includes(p.id)), who = left.find(p => p.id === head) || left[Math.floor(Math.random() * left.length)]; if (!who) return null;
  try { localStorage.setItem(SEEN, JSON.stringify([...seen, who.id].slice(-20))); } catch {}
  return { ...who.character, person: who.id };
}

/**
 * What makes two patterns hang alike: `sign`, how they are made (pieces, seams, cloth), and `shape`, every point in
 * millimetres. The same block graded by another road ends up a millimetre away, so shapes within 2 mm count as one.
 */
export function patternOf(project) {
  const order = new Map(project.pieces.map((p, i) => [p.id, '#' + i])), shape = [], round = v => Math.round(v * 100) / 100 || 0;
  const point = q => q && shape.push(Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10), end = e => ({ ...e, pieceId: order.get(e?.pieceId) });
  const pieces = project.pieces.map(p => { p.points.forEach(point); for (const c of p.curves || []) { point(c.c1); point(c.c2); } return [p.role, p.points.length, (p.curves || []).map(c => c.edgeIndex), p.edgeNames, Object.values(p.rotation || {}).map(v => typeof v === 'number' ? round(v) : v), round(p.grainAngle || 0), p.stockPlacement?.region]; });
  const text = JSON.stringify([project.kind, pieces, project.seams.map(s => [end(s.a), end(s.b), s.type, s.enabled]), { ...project.fabric, color: 0, name: 0 }, project.hoodDown !== false]);
  let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return { sign: (h >>> 0).toString(36), shape };
}
const alike = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 2);
export const DRAPE_STEP = .0001; // metres: positions are kept as whole tenths of a millimetre
/** The settled cloth of this pattern on this person, or null (then it is draped as ever). */
export async function readyDrape(project, person) {
  const { sign, shape } = patternOf(project), file = person.drapes.find(d => d.sign === sign && alike(d.shape, shape))?.file; if (!file) return null;
  try { const answer = await fetch(FOLDER + file); if (!answer.ok) return null; const packed = new Int16Array(await answer.arrayBuffer()), out = new Float32Array(packed.length); for (let i = 0; i < out.length; i++) out[i] = packed[i] * DRAPE_STEP; return out; } catch { return null; }
}
/** Tells the character system where this person's bodies are, so it reads them instead of generating them. */
export function announce(person) { const ready = window.BTRAra?.ready; if (ready) for (const body of Object.values(person.bodies)) ready.set(body.key, { url: FOLDER + body.file, height: body.height }); }
