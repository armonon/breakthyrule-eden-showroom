// BREAKLINE part: room sound that matches where you stand (docs/breakline/8-realism-plan.md, phase 4).
// Every game sound (combat-audio.js's bank: shots, hits, voices; footsteps.js's steps) goes through one bus: dry to the
// master, and into four convolution reverbs whose impulse responses are generated here (no audio files):
//   street   the canyon between the façades: early slaps off the far walls and a flutter between them, a warm tail
//   covered  under the arcade roof or the walkway: dense, short and boomy
//   tight    between booths, screens and in the bay mouths: a close, quick box
//   open     the launch decks and anything that sees over the roofs: a little air and one far slap
// What the space is comes from the map's own boxes, read four times a second round the listener: eight level rays and
// one up (rayBoxes, as the bullets use). Rays that get away mean open air; a roof close overhead means covered; walls
// close on every side mean tight; the rest is street. The four sends are crossfaded, so walking from the street under
// the arcade changes the sound smoothly. Phones get two reverbs (street, covered) and shorter tails.
// ?reverb=0 leaves it dry. Debug: breakline.reverb() (weights, space, rays).
import { rayBoxes } from './arena.js?v=48bba7dd6bf8';

const SPACES = {
  street: { decay: 1.5, wet: .2, tone: 4200, slaps: [[.052, .5], [.098, .42], [.146, .3], [.196, .22], [.246, .14]], density: .7 },
  covered: { decay: .85, wet: .24, tone: 2300, slaps: [[.012, .6], [.021, .5], [.033, .4]], density: 1 },
  tight: { decay: .38, wet: .17, tone: 3400, slaps: [[.007, .55], [.013, .45]], density: 1 },
  open: { decay: .7, wet: .08, tone: 5200, slaps: [[.11, .25]], density: .35 },
};

// Decaying stereo noise, darkened as it decays (air and soft surfaces), with a few discrete early reflections.
function impulse(ac, { decay, tone, slaps, density }, short = 1) {
  const len = Math.ceil(ac.sampleRate * decay * short), buf = ac.createBuffer(2, len, ac.sampleRate), k = Math.exp(-2 * Math.PI * tone / ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c); let seed = c ? 7919 : 104729, lp = 0;
    for (let i = 0; i < len; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0; const white = seed / 2147483648 - 1, t = i / len;
      lp = lp * k + white * (1 - k);
      // the tail builds over the first ~20 ms (reflections arriving), then falls away
      d[i] = lp * Math.min(1, i / (ac.sampleRate * .02)) * Math.pow(1 - t, 2) * Math.exp(-3.2 * t) * density;
    }
    for (const [at, g] of slaps) { const i = Math.floor((at + (c ? .0031 : 0)) * ac.sampleRate); if (i < len - 2) { d[i] += g; d[i + 1] -= g * .4; } }
  }
  return buf;
}

export function install(ctx) {
  const off = /[?&]reverb=0\b/.test(location.search);
  const phone = () => !!ctx.feel?.touch || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  const state = { space: 'street', weights: { street: 1, covered: 0, tight: 0, open: 0 }, rays: [], up: null, on: !off, bus: null };
  let rig = null;

  // The bus for this AudioContext; game sounds connect to its input instead of the master. Called by main.js once the
  // context exists.
  function attach(ac, master) {
    if (rig) return rig.input;
    const input = ac.createGain(); input.connect(master);
    rig = { ac, input, sends: {} };
    if (off) return input;
    const names = phone() ? ['street', 'covered'] : Object.keys(SPACES), short = phone() ? .7 : 1;
    for (const name of names) {
      const conv = ac.createConvolver(), wet = ac.createGain();
      conv.normalize = true; conv.buffer = impulse(ac, SPACES[name], short); wet.gain.value = 0;
      input.connect(conv); conv.connect(wet); wet.connect(master);
      rig.sends[name] = wet;
    }
    apply(true);
    // footsteps.js sends its steps to window.edenAcoustics.input(ctx) when there is one (Eden's own room sound); on
    // this page that is this bus, so steps take the room and the master volume like everything else.
    if (!window.edenAcoustics) window.edenAcoustics = { input: c => (c === ac ? input : c.destination), setSpace() {}, space: () => state.space, inspect: () => ({ breakline: true, ...state }) };
    return input;
  }

  function apply(now = false) {
    if (!rig || off) return;
    const t = rig.ac.currentTime, w = state.weights, sends = rig.sends;
    // Spaces a phone has no reverb for fold into the nearest it has.
    const folded = sends.tight ? w : { street: w.street + w.tight + w.open * .5, covered: w.covered };
    for (const [name, g] of Object.entries(sends)) {
      const v = (folded[name] || 0) * SPACES[name].wet;
      if (now) g.gain.value = v; else g.gain.setTargetAtTime(v, t, .25);
    }
  }

  // Reads the space round the listener from the map's boxes.
  const DIRS = Array.from({ length: 8 }, (_, i) => [Math.cos(i / 8 * Math.PI * 2), Math.sin(i / 8 * Math.PI * 2)]);
  const FAR = 24;
  function sense() {
    const cam = ctx.camera, L = ctx.L; if (!cam || !L?.boxes) return;
    const { x, y, z } = cam.position, boxes = L.boxes;
    const rays = DIRS.map(([dx, dz]) => rayBoxes(boxes, x, y, z, dx, 0, dz, FAR).t);
    const up = rayBoxes(boxes, x, y, z, 0, 1, 0, 8);
    const escaped = rays.filter(t => t >= FAR - 1e-3).length / rays.length;
    const sorted = [...rays].sort((a, b) => a - b), near = (sorted[2] + sorted[3] + sorted[4]) / 3;   // how close the walls are on most sides
    const covered = up.box && up.t < 5 ? 1 - Math.max(0, (up.t - 3) / 2) : 0;
    const tight = Math.max(0, Math.min(1, (4.5 - near) / 3));
    const w = { open: escaped * (1 - covered), covered };
    w.tight = tight * (1 - covered) * (1 - escaped);
    w.street = Math.max(0, 1 - w.open - w.covered - w.tight);
    state.weights = Object.fromEntries(Object.entries(w).map(([k, v]) => [k, +v.toFixed(2)]));
    state.space = Object.entries(w).sort((a, b) => b[1] - a[1])[0][0];
    state.rays = rays.map(t => +t.toFixed(1)); state.up = up.box ? +up.t.toFixed(1) : null;
    apply();
  }
  let acc = 0;
  ctx.hooks.on('frame', dt => { acc += dt; if (acc < .25) return; acc = 0; sense(); });

  ctx.reverb = { attach, sense, info: () => ({ ...state, sends: rig ? Object.keys(rig.sends) : [], wet: rig ? Object.fromEntries(Object.entries(rig.sends).map(([k, g]) => [k, +g.gain.value.toFixed(3)])) : null }) };
}
