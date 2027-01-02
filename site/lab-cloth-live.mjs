// The Garment Lab's cloth, kept alive: one garment at a time hangs here, and stays, so a change to the pattern moves the
// cloth that is already on the body instead of dressing it again. Runs in lab-cloth-worker.mjs; the page runs it itself
// where module workers are missing, and node's tests run it directly.
//
// In:  { type: 'field', key, field }              a body's collision field, kept by name
//      { type: 'cut', run, cloth, fabric, body, fit, lift, collar, start }  a newly cut garment (clothOf). `start`:
//          'dress'  put on from the launch: on the fitting body (`fit`) first, which then turns into the wearer (`body`)
//          'worn'   launched on the wearer already (lab-launch.mjs): it only has to settle
//          'carry'  laid where the garment now hanging is, piece by piece on the flat pattern (`otherwise` if it cannot be)
//          'hung'   already settled where its positions say; nothing moves until something changes
//      { type: 'shape', run, piece, points, curves }  a piece of the garment has a new outline
//      { type: 'fabric', run, fabric }            the garment is made of something else
//      { type: 'back', buffers }                  the last frame has been drawn; its arrays for the next
//      { type: 'stop' }
// Out: { type: 'stage', run, stage: 'dress', share }, { type: 'frame', run, stage, share, sim, pos, nrm, outward, material?,
//      done, ms }, { type: 'recut', run, piece } (this outline needs a fresh cut), { type: 'failed', run, error }
import { makeKernel, hang, structure, resample, between, shaper, carry } from './lab-cloth.mjs?v=2';
import { makeLook } from './lab-cloth-look.mjs?v=1';

const DRESS = 50, MORPH = 50, REST = 110, SETTLE = 60, STILL = 8, KEEP = 4, SLIP = .015, SAG = .006, HOOD = 40;
const ease = t => t * t * (3 - 2 * t);

/** `post(message, transfer)` answers the page; `later(fn)` runs fn after waiting messages have been heard. */
export function createLiveCloth(post, later, { js = false, now = () => performance.now() } = {}) {
  const fields = new Map(); let K = null, G = null, job = null, look = null, queue = Promise.resolve(), busy = false, spare = [], waiting = 0; // frames on their way to the screen: two at most
  const load = key => { const f = fields.get(key); if (!f) throw new Error('The body is missing'); fields.delete(key); fields.set(key, f); return f; };
  async function cut(m) {
    K ||= await makeKernel({ js });
    let { start } = m; const cloth = m.cloth;
    if (start === 'carry') { const at = G && carry(G.cloth, G.out(), cloth, { redrawn: !!m.redrawn }); if (at) cloth.positions = at; else start = m.otherwise || 'dress'; }
    const body = load(m.body), fit = start === 'dress' && m.fit ? load(m.fit) : null, garment = hang(K, cloth, m.fabric);
    const J = { run: m.run, start, frame: 0, still: 0, shape: shaper(cloth), collar: m.collar, idle: start === 'hung', sent: 0, material: false, live: false, waist: !m.collar && cloth.held.some(Boolean), band: cloth.pieces.some(p => p.part === 'waistband') };
    J.body = garment.load(body); if (fit) { const a = resample(fit, body), on = values => garment.load({ ...body, values }); J.fit = on(a); J.mix = garment.morph([J.fit, ...between(a, body.values, body, 4).map(on), J.body]); }
    J.dress = start === 'dress' ? DRESS : 0; J.morph = start === 'dress' && fit ? MORPH : 0;
    garment.cling(start !== 'dress'); garment.body(J.fit || J.body);
    if (start !== 'dress') settleIn(garment, J);
    G = garment; job = J; look = makeLook(cloth, garment.s, m.lift); waiting = 0; spare = [];
    if (J.idle) post({ type: 'ready', run: J.run }); else run();
  }
  /** Where a top's shoulder seams meet its neckline: of the points a front and a back share near the top, the innermost of each side. */
  function shoulders(g) {
    const x = g.array('x'), of = new Map(); g.cloth.pieces.forEach(p => { if (p.region === 'torso' && /^(front|back)$/.test(p.role)) for (let i = p.offset; i < p.offset + p.count; i++) { const j = g.s.to[i]; of.has(j) ? of.get(j).add(p.role) : of.set(j, new Set([p.role])); } });
    const both = [...of].filter(([, l]) => l.size > 1).map(([i]) => i), top = Math.max(...both.map(i => x[i * 3 + 2]));
    return [-1, 1].flatMap(s => { const l = both.filter(i => x[i * 3] * s > 0 && x[i * 3 + 2] > top - .09).sort((a, b) => x[a * 3] * s - x[b * 3] * s); return l.slice(0, 1); });
  }
  /**
   * The garment is on its wearer: legwear stays held at the waist, and a top hangs from the shoulders by its own weight.
   * Its neck may settle by SLIP and no further: the wearer would pull it up again, where a narrow sleeve drags it down.
   */
  function settleIn(g, J) {
    // An elasticated waistband draws in round the waist by itself; it may sag by SAG, as if tied.
    if (J.waist && J.band) { J.waist = false; const x = g.array('x'), on = new Set(); g.cloth.pieces.forEach(p => { if (p.part === 'waistband') for (let i = p.offset; i < p.offset + p.count; i++) on.add(g.s.to[i]); }); J.belt = [...on].map(i => [i, x[i * 3 + 2]]); }
    if (!J.waist && !J.belt) { const x = g.array('x'); J.neck = shoulders(g).map(i => [i, x[i * 3], x[i * 3 + 1], x[i * 3 + 2]]); } g.body(J.body); g.cling(true); g.array('hold').fill(0); if (!J.waist) { g.held.fill(0); g.weigh(); } g.array('extra').set(g.s.rim.map(r => r ? .003 : 0)); J.hood = hoodOf(g); }
  /**
   * A hood lies back the way it was laid (lab-launch.mjs): left to itself its two halves slide over each other into a knot.
   * Every point is drawn towards its own place, which goes along with the neckline the hood is sewn to.
   */
  function hoodOf(g) {
    const on = new Set(), off = new Set(); g.cloth.pieces.forEach(p => { for (let i = p.offset; i < p.offset + p.count; i++) (p.region === 'hood' ? on : off).add(g.s.to[i]); });
    const seam = [...on].filter(i => off.has(i)), own = [...on].filter(i => !off.has(i)); if (!seam.length) return null;
    return { seam, own, home: Float32Array.from(g.array('x')), firm: HOOD };
  }
  function layHood(H) {
    const x = G.array('x'), a = G.array('anchor'), h = G.array('hold'), d = [0, 0, 0];
    for (const i of H.seam) for (let c = 0; c < 3; c++) d[c] += (x[i * 3 + c] - H.home[i * 3 + c]) / H.seam.length;
    for (const i of H.own) { for (let c = 0; c < 3; c++) a[i * 3 + c] = H.home[i * 3 + c] + d[c]; h[i] = H.firm; }
  }
  const snap = J => { if (J.waist) G.snap(.013); };
  function advance(J) {
    const i = J.frame++; let q;
    if (i < J.dress) {
      G.array('hold').fill(i < J.dress / 2 ? 20 * (1 - i / J.dress * 2) : 0); q = G.step({ drag: 20, calm: .2, most: 1.5, thick: .008 });
      if (i === J.dress - 1) { G.array('hold').fill(0); if (!J.morph) settleIn(G, J); } return 'dress';
    }
    if (i < J.dress + J.morph) {
      const t = ease((i - J.dress + 1) / J.morph); G.body(J.mix(t)); if (J.collar) G.snap(.018, { collar: true, neckZ: J.collar.neckZ }); else snap(J);
      G.step({ drag: 15, calm: .2, most: 1.5, thick: .008 + .0025 * t }); if (i === J.dress + J.morph - 1) settleIn(G, J); return 'morph';
    }
    snap(J);
    if (J.neck?.length) { const x = G.array('x'), a = G.array('anchor'), h = G.array('hold'); for (const [k, X, Y, Z] of J.neck) { const at = k * 3, dx = x[at] - X, dy = x[at + 1] - Y, dz = x[at + 2] - Z, l = Math.hypot(dx, dy, dz), m = l > SLIP ? SLIP / l : 1; a[at] = X + dx * m; a[at + 1] = Y + dy * m; a[at + 2] = Z + dz * m; h[k] = l > SLIP ? 60 : 0; } }
    if (J.belt) { const x = G.array('x'), a = G.array('anchor'), h = G.array('hold'); for (const [k, Z] of J.belt) { const at = k * 3, low = x[at + 2] < Z - SAG; if (low) { a[at] = x[at]; a[at + 1] = x[at + 1]; a[at + 2] = Z - SAG; } h[k] = low ? 60 : 0; } }
    if (J.hood) layHood(J.hood);
    q = G.step({ thick: .0105, closer: .02 });
    // At rest once all but one point in a hundred have stopped (a tight fold in an armhole can go on trembling).
    const v = G.array('v'); let moving = 0; for (let k = 0; k < v.length; k += 3) if (v[k] * v[k] + v[k + 1] * v[k + 1] + v[k + 2] * v[k + 2] > .0009) moving++;
    J.still = moving < G.n * .01 ? J.still + 1 : 0; return J.live ? 'live' : 'rest';
  }
  function send(J, stage, done, ms) {
    const sim = spare.pop() || new Float32Array(G.s.all * 3), pos = spare.pop() || new Float32Array(G.s.all * 3), nrm = spare.pop() || new Float32Array(G.s.all * 3);
    G.out(sim); const { outward } = look(sim, pos, nrm), out = { type: 'frame', run: J.run, stage, share: Math.min(1, J.frame / (J.dress + J.morph + (J.dress ? 40 : 20))), sim, pos, nrm, outward: outward.slice(), done, ms }, move = [sim.buffer, pos.buffer, nrm.buffer];
    if (J.material) { out.material = G.cloth.material.slice(); move.push(out.material.buffer); J.material = false; }
    waiting++; post(out, move);
  }
  function run() { if (busy) return; busy = true; later(turn); }
  function turn() {
    busy = false; const J = job; if (!J || J.idle) return;
    try {
      // One step a turn while somebody watches it fall, more while it is being dressed out of sight.
      const from = now(); let stage, steps = 0, most = J.dress + J.morph + (J.dress ? REST : SETTLE);
      do { stage = advance(J); steps++; } while (now() - from < (stage === 'dress' ? 40 : 9) && J.frame < most && J.still < STILL && (stage === 'dress' || steps < 3));
      const done = J.frame >= most || (J.still >= STILL && J.frame > J.dress + J.morph + 12);
      if (stage === 'dress' && !done) post({ type: 'stage', run: J.run, stage, share: J.frame / (J.dress + J.morph + 40) });
      else if (waiting < 2 || done) send(J, stage, done, (now() - from) / steps);
      if (done) { J.idle = true; J.live = false; return; }
    } catch (error) { J.idle = true; post({ type: 'failed', run: J.run, error: String(error?.message || error) }); return; }
    run();
  }
  /** Something about the hanging garment has changed: it moves on from where it is. */
  function wake(J) { J.idle = false; J.still = 0; if (J.frame > J.dress + J.morph) J.frame = J.dress + J.morph + 1; run(); }
  return m => {
    if (m.type === 'field') { fields.set(m.key, m.field); while (fields.size > KEEP) fields.delete(fields.keys().next().value); }
    else if (m.type === 'cut') queue = queue.then(() => cut(m)).catch(error => { console.warn('Lab cloth:', error); post({ type: 'failed', run: m.run, error: String(error?.message || error) }); });
    else if (m.type === 'back') { waiting = Math.max(0, waiting - 1); if (spare.length < 6) spare.push(...m.buffers.filter(b => b.length === (G?.s.all || 0) * 3)); }
    else if (m.type === 'stop') { queue = queue.then(() => { if (job) job.idle = true; }); }
    else queue = queue.then(() => {
      const J = job; if (!J || J.run !== m.run) return;
      if (m.type === 'fabric') { G.flat(m.fabric); J.live = true; return wake(J); }
      const how = J.shape(m.piece, m); if (how !== 'moved') post({ type: 'recut', run: J.run, piece: m.piece }); if (how === 'cut') return;
      if (J.hood && G.cloth.pieces.find(p => p.id === m.piece)?.region === 'hood') J.hood.firm = 4; // the hood itself is being reshaped
      G.flat(); J.material = true; J.live = true; wake(J);
    });
  };
}
