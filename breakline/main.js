// BREAKLINE: round-based team elimination with a neutral flag. Original mode for Break Thy Rule.
// Rounds: everyone starts in a launch bay behind a light barrier, the pads throw both teams into the hall, one life
// each, shields do not come back. A round is won by wiping the other team or carrying the neutral flag (live after
// 25 s) onto their pad; at time the team with more left standing wins. First to five rounds.
// The player moves with the game's own movement (player-movement.js + parkour.js through expedition-controller.js:
// sprint, slide, vault and clamber), with this mode's kit on top: thrust, ground pound, a hover while aiming in the
// air and a sprinting shoulder charge. Bots press the same buttons through the same weapon code.
import { movementWorld, navGrid, rayBoxes, setBarrier, floorAt, TEAM, PAD_X, BOUNDS } from './arena.js?v=5c3953d2fda8';
import { WEAPONS, LOADOUT, PRESET, SIM, applyDamage, damageAt, makeFighter, arm, MEDALS, mods, attOf, ATT_NAME } from './rules.js?v=5c3953d2fda8';
import { createFigure, gunMesh } from './fighters.js?v=5c3953d2fda8';
import { createBrain, moveBot, DIFFICULTY } from './bots.js?v=5c3953d2fda8';
import { createSim, findHolds } from './sim.js?v=5c3953d2fda8';
import { installMovement, makeMover } from './sim-move.js?v=5c3953d2fda8';

import { createHooks } from './hooks.js?v=5c3953d2fda8';
import { install as installBodies } from './bodies.js?v=5c3953d2fda8';
import { install as installViewGuns } from './viewguns.js?v=5c3953d2fda8';
import { install as installMaps, mapId, mapLayout, buildMap, loadMap } from './maps.js?v=5c3953d2fda8';
import { install as installThermal } from './thermal.js?v=5c3953d2fda8';
import { install as installFeel } from './feel.js?v=5c3953d2fda8';
import { install as installImpacts } from './impacts.js?v=5c3953d2fda8';
import { install as installStyles } from './styles.js?v=5c3953d2fda8';
import { install as installPost, tierAtLoad, patchChunks } from './post.js?v=5c3953d2fda8';
import { install as installReverb } from './reverb.js?v=5c3953d2fda8';
import { install as installFx } from './fx.js?v=5c3953d2fda8';
import { install as installShake } from './shake-feel.js?v=5c3953d2fda8';
import { install as installCues } from './cues.js?v=5c3953d2fda8';
import { install as installReport } from './report.js?v=5c3953d2fda8';
import { install as installCoach } from './coach.js?v=5c3953d2fda8';
import { install as installOptions, applyPalette } from './options.js?v=5c3953d2fda8';
import { install as installBreach } from './breach-view.js?v=5c3953d2fda8';

const THREE = window.THREE;
// The parts' shared context: filled in before anything is played (see docs/breakline/README.md).
const hooks = createHooks();
const ctx = window.breaklineCtx = { THREE, hooks, createFigure, gunMesh, sightBlocked: null, drawWorld: null };
const $ = id => document.getElementById(id);
const DT = 1 / 60;
const NAMES = ['ASH', 'VEGA', 'ORRIN', 'KESTREL', 'MARLO', 'JUNO', 'REYES', 'SABLE', 'NOVAK', 'IDRIS', 'PIKE', 'WREN'];
const SETTINGS_KEY = 'breakline-settings-v1';
const settings = Object.assign({ map: 'nuapple', difficulty: 'normal', size: 4, recharge: false, flag: true, sens: 1, fov: 78, volume: .8, thermal: true, thermalColor: 'iron', look: 'form', style: 'none', move: 'real' }, (() => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch { return {}; } })());   // storage can be blocked, or hold something unreadable
const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* blocked or full: kept for this visit */ } };
applyPalette(settings, TEAM);   // the player's team colours (options.js), before anything is built in them
// Nu Apple's look (menu LOOK): 'form' (modelled in Form Studio, the default), 'splat' (the Gaussian splat over it, desktop only)
// or 'boxes' (the plain box look). ?splat= and ?form=0 in the address win over the setting. It is read while the map loads,
// so changing it reloads the page (see the LOOK select below).
const lookQuery = new URLSearchParams(location.search);
window.breaklineLook = lookQuery.get('form') === '0' ? 'boxes' : lookQuery.has('splat') ? (lookQuery.get('splat') === '0' ? 'form' : 'splat') : (['form', 'splat', 'boxes'].includes(settings.look) ? settings.look : 'form');

// ---------------------------------------------------------------- scene
patchChunks(THREE);   // post.js: before any shader is compiled
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: new URLSearchParams(location.search).get('aa') !== '0' && tierAtLoad(settings) === 'low', powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;   // r18x: PCFSoftShadowMap is gone (it warned and fell back to this); PCF is filtered softly now
renderer.info.autoReset = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35; renderer.autoClear = false;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080b); scene.fog = new THREE.Fog(0x0b0c10, 55, 120);
const camera = new THREE.PerspectiveCamera(settings.fov, 1, .05, 300);
scene.add(new THREE.HemisphereLight(0xe8edff, 0x4a4030, 1.9));
const sun = new THREE.DirectionalLight(0xfff0dc, 2.8); sun.position.set(-14, 26, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 20, bottom: -20, near: 1, far: 70 }); sun.shadow.bias = -.0004; scene.add(sun);
const fill = new THREE.DirectionalLight(0x9fc8ff, .8); fill.position.set(12, 10, -8); scene.add(fill);
// The map is chosen in the menu (or ?map= for one visit) and can be swapped between matches without a reload (setMap).
let visitMap = new URLSearchParams(location.search).get('map');
let L = mapLayout(visitMap || settings.map), arena = buildMap(scene, L);
let nav = navGrid(L.boxes);
// Places to hold behind cover, per team: the side of each block that faces that team's own bay.
let holds = findHolds(L, nav);

// The first-person weapon is drawn in its own little scene over the world.
const viewScene = new THREE.Scene(), viewCam = new THREE.PerspectiveCamera(60, 1, .01, 10);
viewScene.add(new THREE.HemisphereLight(0xffffff, 0x333333, 1.4)); const vl = new THREE.DirectionalLight(0xffffff, 1); vl.position.set(1, 2, 1); viewScene.add(vl);
// A cool edge on the receiver opposite the warm key. The world shadow pass is unchanged.
vl.color.setHex(0xffdfbe); vl.intensity = 1.35;
const edge = new THREE.DirectionalLight(0x95cdff, 2.35);
edge.position.set(-3, 2, -2); viewScene.add(edge);
const viewRig = new THREE.Group(); viewScene.add(viewRig);
// The gun and arms in it are drawn by viewguns.js.
function setViewGun(kind) { ctx.viewGun?.(kind); }

// ---------------------------------------------------------------- the player's movement
installMovement(window);
let controller = null;
// Movement (menu MOVEMENT, setting `move`): 'real' is the grounded body of sim-walk.js with the realistic gun rules
// (rules.sim), 'arcade' the earlier kit (thrust, slide, clamber, pads that throw you). Online is always 'real', as the
// server plays it. ?move=arcade|real for one visit.
{ const m = new URLSearchParams(location.search).get('move'); if (m === 'arcade' || m === 'real') settings.move = m; }
let arcadeBody = false, playingOnline = false;
let rehearsal = null, warmedFor = '';   // the match set up behind the menu (rehearse), and what it was set up for
function makeController() {
  arcadeBody = settings.move === 'arcade' && !playingOnline;
  try { return makeMover(window, L, onEffect, { arcade: arcadeBody }); }
  catch (e) { console.error('[breakline] movement unavailable', e); return null; }
}
controller = makeController();

// ---------------------------------------------------------------- audio
let actx = null, master = null, bank = null, steps = null, noiseBuf = null;
function startAudio() {
  if (actx) { actx.resume?.(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  actx = new A(); ctx.audioContext = actx; master = actx.createGain(); master.gain.value = settings.volume; master.connect(actx.destination);
  // Game sounds go through the room's reverb (reverb.js); the interface's tones stay dry on the master.
  let bus = master; try { bus = ctx.reverb?.attach(actx, master) || master; } catch { bus = master; }
  try { bank = window.createCombatAudio?.({ camera, T: THREE }); bank?.load(actx, bus); } catch { bank = null; }
  try { steps = window.createFootsteps?.(); } catch { steps = null; }
  noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const tmpV = new THREE.Vector3();
function snd(key, x, y, z, gain = 1, pitch = 1) { try { bank?.play(key, { pos: x === undefined ? null : tmpV.set(x, y, z).clone(), gain, pitch, optional: true }); } catch { } }
function tone(freq, dur, type = 'sine', gain = .15, slide = 0) {
  if (!actx) return; const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02);
}
function crackle(gain = .25, hp = 2400, dur = .35) {
  if (!actx) return; const t = actx.currentTime, s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur);
}
const STILL = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function onEffect(e) {
  if (ctx.footfall?.(e) || !steps) return;   // a map whose floors sound of what they are made of does its own (shake-feel.js)
  try { if (e.kind === 'footstep:step') steps.step('stone', e.args[1] ?? 4); else if (e.kind === 'footstep:land') steps.land('stone', e.args[1] ?? .6); else if (e.kind === 'footstep:slide') steps.slide('stone', .6); } catch { }
}

// ---------------------------------------------------------------- effects
// Everything here is made once and reused: no geometry, material or shader is created during play, so nothing
// stalls the frame the first time a gun fires or a grenade goes off. Pooled pieces wait far under the floor.
const PARK = -500;
const tracerGeo = new THREE.CylinderGeometry(.012, .012, 1, 5); tracerGeo.rotateX(Math.PI / 2); tracerGeo.translate(0, 0, .5);
const tracers = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(tracerGeo, new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.y = PARK; m.frustumCulled = false; scene.add(m); return { m, life: 0 }; });
let tracerAt = 0;
function tracer(x0, y0, z0, x1, y1, z1, color = 0xfff1c8) {
  const t = tracers[tracerAt++ % tracers.length], m = t.m;
  m.material.color.setHex(color); m.position.set(x0, y0, z0); m.lookAt(x1, y1, z1); m.scale.set(1, 1, Math.hypot(x1 - x0, y1 - y0, z1 - z0)); t.life = .07;
}
// One particle system for every spark, puff and shield burst: a ring buffer of points with their own colour.
const NP = 1500, pPos = new Float32Array(NP * 3).fill(PARK), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP), pMax = new Float32Array(NP), pBase = new Float32Array(NP * 3);
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .09, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
points.frustumCulled = false; scene.add(points);
let pAt = 0, pLiveCount = 0; const tmpC = new THREE.Color();
function burst(x, y, z, color = 0xffd9a0, n = 10, speed = 4, size = .06, life = .35) {
  tmpC.setHex(color); const gain = Math.min(1.6, size / .06);
  for (let i = 0; i < n; i++) {
    const k = pAt++ % NP, a = Math.random() * 6.28, b = Math.random() * 2 - 1, r = Math.sqrt(1 - b * b), sp = speed * (.4 + Math.random());
    pPos[k * 3] = x; pPos[k * 3 + 1] = y; pPos[k * 3 + 2] = z;
    pVel[k * 3] = Math.cos(a) * r * sp; pVel[k * 3 + 1] = b * sp + 1; pVel[k * 3 + 2] = Math.sin(a) * r * sp;
    pBase[k * 3] = tmpC.r * gain; pBase[k * 3 + 1] = tmpC.g * gain; pBase[k * 3 + 2] = tmpC.b * gain; pLife[k] = pMax[k] = life * (.7 + Math.random() * .3);
  }
  pLiveCount = NP;
}
const blasts = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.y = PARK; scene.add(m); return { m, life: 0, r: 1 }; });
let blastAt = 0;
function blast(x, y, z, r) {
  const b = blasts[blastAt++ % blasts.length]; b.m.position.set(x, y, z); b.life = .45; b.r = r;
  burst(x, y, z, 0xffc070, 40, 9, .12, .7); burst(x, y + .3, z, 0x555555, 24, 3, .1, 1.1);
}
const flashMat = new THREE.SpriteMaterial({ color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const flashes = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(flashMat); s.scale.setScalar(.35); s.position.y = PARK; scene.add(s); return { m: s, life: 0 }; });
let flashAt = 0;
function muzzle(x, y, z) { const f = flashes[flashAt++ % flashes.length]; f.m.position.set(x, y, z); f.life = .05; }
function stepFx(dt) {
  for (const t of tracers) if (t.life > 0) { t.life -= dt; t.m.material.opacity = Math.max(0, t.life / .07) * .9; if (t.life <= 0) t.m.position.y = PARK; }
  for (const b of blasts) if (b.life > 0) { b.life -= dt; const k = Math.max(0, b.life / .45); b.m.scale.setScalar(b.r * (1 - k * k) + .3); b.m.material.opacity = k * .8; if (b.life <= 0) b.m.position.y = PARK; }
  for (const f of flashes) if (f.life > 0) { f.life -= dt; if (f.life <= 0) f.m.position.y = PARK; }
  if (pLiveCount) {
    let live = 0;
    for (let k = 0; k < NP; k++) {
      if (pLife[k] <= 0) continue; pLife[k] -= dt; const i = k * 3;
      if (pLife[k] <= 0) { pPos[i + 1] = PARK; pCol[i] = pCol[i + 1] = pCol[i + 2] = 0; continue; }
      live++; pVel[i + 1] -= 9 * dt; pPos[i] += pVel[i] * dt; pPos[i + 1] = Math.max(.02, pPos[i + 1] + pVel[i + 1] * dt); pPos[i + 2] += pVel[i + 2] * dt;
      const f = pLife[k] / pMax[k]; pCol[i] = pBase[i] * f; pCol[i + 1] = pBase[i + 1] * f; pCol[i + 2] = pBase[i + 2] * f;
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true; pLiveCount = live ? NP : 0;
    if (!live) { pGeo.attributes.position.needsUpdate = true; }
  }
}

// ---------------------------------------------------------------- game state
// The simulation is sim.js (no drawing, no sound: the same file runs on the server). This file turns what it reports into
// pictures and sound (the "view events" below) and feeds it the player's keys.
const game = window.breakline = { holds };
const P = { look: { yaw: Math.PI / 2, pitch: 0 }, keys: new Set(), fireHeld: false, firePressed: false, aim: false, edges: 0, thrust: { cool: 0, t: 0, dx: 0, dz: 0 }, pound: null, hover: 0, charge: null, kick: 0, shake: 0, lastHurt: 0, hurtDirs: [], launched: null, spectate: 0, zoom: 1, bob: 0, recoilY: 0, meleeT: 0, swapT: 0, reloadShown: 0, interactHeld: 0, sprintBlock: 0, dead: false };
const sim = createSim({ game, L, nav, holds, hooks, settings, seed: (Math.random() * 4294967296) >>> 0, makeController: () => controller, sightBlocked: (...a) => ctx.sightBlocked?.(...a), quiet: () => !!ctx.feel?.replaying?.() });
const { los, sight } = game;
const rules = new Proxy({}, { get: (_, k) => game.rules[k] });
const eyeOf = sim.eyeOf, dirOf = sim.dirOf, trace = sim.trace, hitFighter = sim.hitFighter, damage = sim.damage, explode = sim.explode, throwFrag = sim.throwFrag, pushOut = sim.pushOut;
ctx.sim = sim; ctx.smoked = sim.smoked; ctx.sightBlocked = sim.sightBlocked; ctx.eyeOf = eyeOf; ctx.dirOf = dirOf;
// What a shot meets: the map's surface (Form id and hit kind) of a box at a point (hit effects read ctx.surfaceOf).
const plainSurface = (box, p) => ({ id: !box || box === 'floor' ? 'cobble' : 'plaster', hit: !box || box === 'floor' ? 'cobble' : 'plaster' });
ctx.surfaceOf = (box, p) => (arena.surfaceOf || plainSurface)(box, p);
// Debug: game.surface(x,y,z, dx,dy,dz) casts a ray against the boxes and names what it meets; game.form() says whether the
// Form look (assets/breakline/form/nuapple.glb) is on and what it draws.
game.surface = (x, y, z, dx, dy, dz) => {
  const n = Math.hypot(dx, dy, dz) || 1, r = rayBoxes(L.boxes, x, y, z, dx / n, dy / n, dz / n);
  if (!r.box) return null;
  const p = { x: x + dx / n * r.t, y: y + dy / n * r.t, z: z + dz / n * r.t };
  return { t: +r.t.toFixed(3), at: [p.x, p.y, p.z].map(v => +v.toFixed(3)), tag: r.box === 'floor' ? 'floor' : r.box.tag || r.box.kind, ...ctx.surfaceOf(r.box, p) };
};
game.form = () => arena.formInfo?.() || { loaded: false, shown: false };
// Debug: game.atmos() says what the map's air holds (atmos.js: mist settings, light shafts, motes).
game.atmos = o => arena.atmos?.(o) || null;   // atmos({ shafts: .5, mist: { density: .03 } }) tries other strengths
// Debug: game.reverb() says which room sound is on and why (reverb.js).
game.reverb = () => ctx.reverb?.info() || null;
game.formTune = gain => arena.formTune?.(gain);


// Swaps the arena between matches: the old one's GPU memory is freed, and everything made from the layout is remade.
function setMap(id, chosen = false) {
  if (chosen) visitMap = null;
  id = mapId(id);
  ctx.feel?.unswap?.();   // ends back as they were before anything is built or freed
  if (id !== L.id) {
    clearAll(); arena.dispose();
    L = mapLayout(id); arena = buildMap(scene, L); nav = navGrid(L.boxes); holds = findHolds(L, nav); controller = makeController();
    sim.setLayout(L, nav, holds); Object.assign(ctx, { L, arena, nav }); warmed = false;
  }
  waitForMap(id);
}
// PLAY waits until the map has what it loads.
function waitForMap(id) {
  const play = $('play'); if (!controller) return;
  play.disabled = true; game.mapReady = false; rehearsal = null; warmedFor = '';
  loadMap(id).catch(e => console.warn('[breakline] map scenery did not load', e)).then(() => { if (L.id !== id) return; arena.ready?.(renderer); return settle(); }).then(() => { if (L.id !== id) return; play.disabled = false; game.mapReady = true; maybeSplat(); rehearse(); });
}
// Shaders compile in the background (KHR_parallel_shader_compile) before anything new is drawn: while settle() runs,
// frames skip the draw and the canvas keeps its last picture, so the page never stalls on a first draw (the menu's
// first draws and the Form look's arrival took 130-200 ms). Textures go up and every mesh is drawn once (culling off)
// at the end, with the program cache warm, so that draw is short.
let settling = 0;
function settle() {
  settling++;
  const warm = s => { const out = []; s.traverse(o => { const m = o.material; if (!m) return; for (const x of Array.isArray(m) ? m : [m]) for (const k of ['map', 'lightMap', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) if (x[k]?.isTexture && !out.includes(x[k])) out.push(x[k]); }); return out; };
  // Programs differ by where they draw (the post chain's linear picture, or the screen): compile for the one in use.
  const bind = () => renderer.setRenderTarget(ctx.post?.target() || null);
  const both = () => (bind(), Promise.all([renderer.compileAsync ? renderer.compileAsync(scene, camera) : renderer.compile(scene, camera), renderer.compileAsync ? renderer.compileAsync(viewScene, viewCam) : renderer.compile(viewScene, viewCam)]));
  return both().catch(() => { }).then(() => {
    try { for (const t of warm(scene)) renderer.initTexture(t); } catch { }
    bind();
    const culled = []; scene.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    try { renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); } catch { }
    for (const o of culled) o.frustumCulled = true;
  }).finally(() => { renderer.setRenderTarget(null); settling--; });
}
// The body that matches the rules about to be played (a change of MOVEMENT on the menu, or going online and back).
function fitMover() {
  playingOnline = game.online = !!(net && (net.active || net.building));
  if ((settings.move === 'arcade' && !playingOnline) !== arcadeBody) controller = makeController();
}
function newMatch() {
  // The map is set again only when it changes: setting the one that stands would settle it, and rehearse, all over.
  if (mapId(visitMap || settings.map) === L.id) ctx.feel?.unswap?.(); else setMap(visitMap || settings.map);
  const botSeat = game.botSeat;
  fitMover();
  sim.newMatch({ size: settings.size, humans: [0], practice: ctx.practice || null });   // ctx.practice: the range (coach.js)
  if (controller) controller = game.me.ctl || controller;
  if (botSeat) { game.me.bot = true; game.me.brain = createBrain(game.me, game); }
  if (warmedFor !== warmKey()) prewarm(); else setViewGun(game.me.weapons[game.me.slot].kind);
}
// The dress rehearsal: once the map, the people and the crowd are in, a full match is set up behind the menu, its shaders
// compile in the background, everything is drawn once, and it is cleared away again. Done on the PLAY tap instead, this
// froze a phone for a third of a second, and people still arriving made the launch stutter.
const warmKey = () => L.id + '|' + (ctx.post?.target() ? 'post' : 'screen');
const nap = ms => new Promise(r => setTimeout(r, ms));
function rehearse() {
  return rehearsal ||= (async () => {
    const id = L.id, still = () => L.id === id && game.phase === 'menu' && !net?.active;
    await Promise.race([Promise.allSettled([window.breaklineBodies?.loading, ctx.crowdReady]), nap(9000)]);
    if (!still()) return;
    settling++; ctx.rehearsing = true; const undo = [];
    try {
      startAudio();   // opening the sound takes 0.1 s: opened here, silent, and let sound by the tap (startAudio again resumes it)
      sim.newMatch({ size: 4, humans: [0], practice: null }); game.phase = 'menu';
      for (const f of game.fighters) { f.fig.setGun(f.weapons[0].kind); f.fig.root.traverse(o => { if (!o.visible) { o.visible = true; undo.push(o); } }); }
      renderer.setRenderTarget(ctx.post?.target() || null);
      const jobs = renderer.compileAsync ? [renderer.compileAsync(scene, camera), renderer.compileAsync(viewScene, viewCam)] : [];
      renderer.setRenderTarget(null);
      await Promise.race([Promise.allSettled(jobs), nap(6000)]);
      for (const o of undo) o.visible = false;
      if (still()) { prewarm(); warmedFor = warmKey(); }
    } catch (e) { console.warn('[breakline] rehearsal skipped', e); }
    finally { settling--; ctx.rehearsing = false; if (still()) { clearAll(); game.phase = 'menu'; } }
  })();
}

// Compile every shader the match can use before it starts: all guns in hand and on the floor, the flag, grenades,
// tracers, sparks, blasts and shield shells, in both the world and the first-person view. Nothing compiles mid-fight.
let warmed = false;
function prewarm() {
  const undo = [];
  const show = o => { if (!o.visible) { o.visible = true; undo.push(o); } };
  for (const f of game.fighters) { for (const k of Object.keys(WEAPONS)) f.fig.setGun(k); f.fig.setGun('flag'); f.fig.setGun(f.weapons[0].kind); f.fig.root.traverse(show); }
  if (game.flag.mesh) show(game.flag.mesh);
  for (const k of [...Object.keys(WEAPONS), 'flag']) setViewGun(k);
  hooks.emit('prewarm', show);
  viewRig.traverse(show);
  renderer.setRenderTarget(ctx.post?.target() || null);   // the post chain's picture, when it is on: programs are compiled for where they draw
  try { renderer.compile(scene, camera); renderer.compile(viewScene, viewCam); } catch { }
  // One real draw too, so shadow programs and buffer uploads happen now rather than on the first frame of play.
  // Drawn once with culling off, so every mesh and shadow caster has its buffers on the GPU, not just what the camera sees.
  const culled = []; scene.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  try { renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); renderer.render(viewScene, viewCam); } catch { }
  renderer.setRenderTarget(null);
  for (const o of culled) o.frustumCulled = true; warmed = true;
  for (const o of undo) o.visible = false;
  setViewGun(game.me.weapons[game.me.slot].kind);
}

// ---------------------------------------------------------------- pickups, the flag, grenades: the pictures of sim.js's data
const fragGeo = new THREE.SphereGeometry(.1, 12, 10), fragMat = new THREE.MeshStandardMaterial({ color: 0x3a4030, roughness: .5, emissive: 0xff8a2a, emissiveIntensity: .15 });
const padGeo = new THREE.RingGeometry(.35, .45, 24), padMats = [0xfff1d6, 0xffd27a].map(color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: .7 }));
const canGeo = new THREE.CylinderGeometry(.09, .09, .28, 12), canMat = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: .4, metalness: .5, emissive: 0xdfe4ea, emissiveIntensity: .2 });
const shieldGeo = new THREE.IcosahedronGeometry(.26, 1), shieldMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 1.9, 2.6), wireframe: true, transparent: true, opacity: .9, toneMapped: false }), shieldCore = new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.1, 1.6), transparent: true, opacity: .35, depthWrite: false, toneMapped: false });
function makePickup(p) {
  const kind = p.kind, g = new THREE.Group();
  if (kind === 'shield') { g.add(new THREE.Mesh(shieldGeo, shieldMat)); const c = new THREE.Mesh(shieldGeo, shieldCore); c.scale.setScalar(.8); g.add(c); } else
  if (kind === 'frag') { for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(fragGeo, fragMat); s.position.x = i * .24 - .12; g.add(s); } }
  else if (kind === 'smoke') g.add(new THREE.Mesh(canGeo, canMat));
  else { const m = ctx.pickupGun?.(THREE, kind) || ctx.gunMesh(THREE, kind, 1.2); m.rotation.y = Math.PI / 2; g.add(m); }
  const pad = new THREE.Mesh(padGeo, padMats[WEAPONS[kind]?.power ? 1 : 0]);
  pad.rotation.x = -Math.PI / 2; pad.position.y = -.38; g.add(pad);
  g.position.set(p.x, p.y + .45, p.z); scene.add(g);
  p.mesh = g;
}
function ensureFlagMesh() {
  const F = game.flag; if (F.mesh) return;
  const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0xd8d4cb, metalness: .5, roughness: .3 }));
  pole.position.y = 1.1; g.add(pole);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.8, .5, 8, 4), new THREE.MeshStandardMaterial({ color: 0xfff1d6, side: THREE.DoubleSide, emissive: 0xfff1d6, emissiveIntensity: .5 })); cloth.position.set(.42, 1.9, 0); g.add(cloth);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 12, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 6; g.add(beam);
  g.userData.cloth = cloth; F.mesh = g; g.visible = false; scene.add(g);
}
const nadeGeo = new THREE.SphereGeometry(.09, 12, 10);
const nadePool = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(nadeGeo, new THREE.MeshStandardMaterial({ color: 0x3a4030, emissive: 0xff8a2a, emissiveIntensity: .6 })); m.position.y = PARK; scene.add(m); return m; });
const nades = game.grenades;
function drawNades() {
  for (let i = 0; i < nadePool.length; i++) {
    const m = nadePool[i], n = nades[i];
    if (!n) { if (m.position.y !== PARK) m.position.y = PARK; continue; }
    const p = n.m.position;
    if (n.rocket) {   // a rocket: stretched along its way, burning, a trail of smoke and a light that travels with it
      m.position.set(p.x, p.y, p.z); m.scale.set(.8, .8, 4.2); m.lookAt(p.x + (n.vx || 0), p.y + (n.vy || 0), p.z + (n.vz || 0)); m.material.emissive.setHex(0xffa040); m.material.emissiveIntensity = 4;
      if (n.vx !== undefined && ctx.fx) { const s = rules.rocket.speed; for (let j = 0; j < 2; j++) { const u = j * .5 / 60; ctx.fx.smoke(p.x - n.vx * u, p.y - n.vy * u, p.z - n.vz * u, -n.vx / s, .4, -n.vz / s, .28, 1.5, .75, .5); }
        ctx.fx.glow?.(p.x - n.vx / s * .4, p.y - n.vy / s * .4, p.z - n.vz / s * .4, n.vx / s, n.vy / s, n.vz / s, .34, 0xffb060, 3, .05); ctx.fx.light?.(p.x, p.y, p.z, 7, 0xffa050, 1.6, .06); }
      continue; }
    if (m.scale.z !== 1) { m.scale.set(1, 1, 1); m.rotation.set(0, 0, 0); }
    m.position.set(p.x, p.y, p.z); m.material.emissive.setHex(n.smoke ? 0xdfe4ea : TEAM[n.f.team].color); m.material.emissiveIntensity = (n.t * 6 % 1) < .5 ? 1.5 : .3;
  }
}


// ---------------------------------------------------------------- view events: what sim.js reports, as pictures and sound
// (the network client replays the server's events into the same hooks, so a match online looks and sounds the same)
const isMe = f => f === game.me;
hooks.on('figure', (kind, f, a, b) => {
  if (kind === 'make') { f.fig = ctx.createFigure(THREE, f.team, f); scene.add(f.fig.root); }
  else if (kind === 'remove') scene.remove(f.fig.root);
  else if (kind === 'revive') { f.fig.revive(); f.fig.root.visible = true; }
  else if (kind === 'hit') f.fig.hit(a, b);
  else if (kind === 'kill') { f.fig.kill(a, b); f.fig.root.visible = true; }
  else if (kind === 'blast' && isMe(f) && b?.down > 0 && !(f.down > 0)) f.down = b.down;   // online: the server's word that you are floored
});
hooks.on('pickupAdd', p => makePickup(p));
hooks.on('pickupGone', p => { if (p.mesh) { scene.remove(p.mesh); p.mesh = null; } });
hooks.on('pickups', () => { for (const p of game.pickups) if (p.mesh) { scene.remove(p.mesh); p.mesh = null; } });
hooks.on('pickup', (f, p) => { snd('loot-pickup', p.x, p.y + .5, p.z, .6); if (isMe(f)) toast(p.kind === 'frag' ? 'GRENADES' : p.kind === 'smoke' ? 'SMOKE' : p.kind === 'shield' ? 'SHIELD ON' : WEAPONS[p.kind].name); if (p.kind === 'shield') snd('power-up', p.x, p.y + 1, p.z, .7); });
hooks.on('snd', (key, x, y, z, g, pitch) => snd(key, x, y, z, g, pitch));
hooks.on('hurt', (o, by, hadShield, popped) => {
  if (popped) { burst(o.x, o.y + 1.2, o.z, TEAM[o.team].color, 26, 4, .07, .5); if (isMe(o) || isMe(by)) crackle(.2); }
  if (isMe(o)) {
    P.lastHurt = performance.now(); P.shake = Math.max(P.shake, .25);
    if (by && by !== o) P.hurtDirs.push({ a: Math.atan2(by.x - o.x, by.z - o.z), t: 1, shield: hadShield });
    // The head is knocked: tipped away from the side it came from, back from the front, and the knees give a little.
    { const rel = by && by !== o ? Math.atan2(by.x - o.x, by.z - o.z) - P.look.yaw : 0, k = (hadShield ? .55 : 1) * (popped ? 1.5 : 1) * (settings.shake ?? 1);
      P.hr = Math.max(-.11, Math.min(.11, (P.hr || 0) + Math.sin(rel) * .055 * k)); P.hp = Math.max(-.08, Math.min(.08, (P.hp || 0) + Math.cos(rel) * .03 * k)); P.dipV = (P.dipV || 0) - .28 * k; }
    if (popped) { tone(880, .12, 'square', .06); setTimeout(() => tone(660, .14, 'square', .06), 140); }
    else snd(hadShield ? 'electric-zap' : 'bullet-hit-flesh', undefined, 0, 0, .35);
  }
});
hooks.on('died', (o, by) => {
  snd(Math.random() < .5 ? 'death-m' : 'body-fall', o.x, o.y + 1, o.z, .8);
  if (isMe(o)) { P.dead = true; P.deathAt = performance.now(); P.killer = by; banner(rules.ffa ? 'YOU ARE DOWN' : 'YOU ARE OUT', by ? `${by.name} · ${rules.shield ? (by.shield > 0 ? 'SHIELDS ' + Math.ceil(by.shield) : 'NO SHIELDS') + ' · ' : ''}${Math.ceil(by.health)} HEALTH` : '', 2.2, 'dim'); }
});
// Free for all: back in after a fall (sim.js comeBack).
hooks.on('back', f => { if (!isMe(f)) return; P.look.yaw = f.yaw; P.look.pitch = 0; P.dead = false; P.killer = null; P.prevEye = null; P.hurtDirs.length = 0; P.aim = false; P.shake = 0; snd('power-up', undefined, 0, 0, .35); });
const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] || 'TH');
hooks.on('medal', (f, key) => { if (isMe(f)) medal(f, key); });
hooks.on('feed', (by, o, how, head) => feed(by, o, how, head));
hooks.on('announce', (text, who) => { if (!who || isMe(who)) announce(text); });
hooks.on('count', () => { snd('countdown-beep', undefined, 0, 0, .7); tone(660, .12, 'sine', .08); });
hooks.on('go', () => { snd('countdown-go', undefined, 0, 0, .8); tone(990, .3, 'sine', .1); });
hooks.on('flag', (kind, f) => { if (kind === 'grab') snd('power-up', f.x, f.y + 1, f.z, .8); else if (kind === 'live') snd('quest-new', undefined, 0, 0, .7); });
hooks.on('launch', f => snd('rocket-launch', f.x, 1, f.z, .5));
hooks.on('recharge', f => { if (isMe(f)) tone(520, .5, 'sine', .05, 1.8); });
hooks.on('reload', (f, w) => snd(WEAPONS[w.kind].perShell ? 'shell-drop' : 'reload-mag', f.x, f.y + 1, f.z, .6));
hooks.on('nade', (f, kind) => { const [x, y, z] = eyeOf(f);
  if (kind === 'rocket') { snd('whoosh-punch', x, y, z, 1.2); if (isMe(f)) crackle(.3, 900, .5); const [dx, dy, dz] = dirOf(f); ctx.fx?.smoke(x - dx * .6, y, z - dz * .6, -dx * 3, .5, -dz * 3, .5, 1.2, .8, .6); ctx.fx?.light?.(x, y, z, 6, 0xffb060, 2, .09); if (isMe(f)) { P.shake = Math.max(P.shake || 0, .45); P.hp = (P.hp || 0) + .05; } return; }
  snd('grenade-pin', x, y, z, .6); });
hooks.on('bounce', (x, y, z) => snd('grenade-bounce', x, y, z, .5));
hooks.on('melee', (f, best) => {
  snd('whoosh-punch', f.x, f.y + 1.3, f.z, .7);
  if (best) { snd('punch-hit', best.x, best.y + 1.3, best.z, 1); if (isMe(f)) P.shake = .3; }
});
hooks.on('kit', (f, kind, x, y, z) => {
  const me = isMe(f);
  if (kind === 'pound') { if (me) tone(220, .4, 'sawtooth', .05, 2.2); }
  else if (kind === 'poundHit') { if (me) P.shake = .6; burst(x, y + .1, z, 0xfff1d6, 30, 6, .08, .5); snd('land-hard', x, y, z, 1.3); }
  else if (kind === 'chargeHit') { snd('tackle', x, y, z, 1); if (me) P.shake = .45; }
  else if (kind === 'charge') snd('whoosh-axe', x, y, z, .8);
  else if (kind === 'thrust') { snd('whoosh-punch', x, y + 1, z, .6, .7); if (me) { tone(140, .25, 'sawtooth', .04, .5); P.kick -= .01; } }
  else if (kind === 'swap') { if (me) snd('weapon-switch', undefined, 0, 0, .5); }
  else if (kind === 'dry') { if (me) { const w = f.weapons[f.slot]; if (ctx.dryClick) ctx.dryClick(w.kind); else tone(180, .06, 'square', .05); } }
});
hooks.on('explode', (x, y, z, info) => {
  if (ctx.fx) ctx.fx.blast(x, y, z, info.radius * .7); else blast(x, y, z, info.radius * .7);   // fx.js draws blasts
  snd('explosion', x, y, z, 1.2);
  const me = game.me, md = Math.hypot(me.x - x, me.z - z); P.shake = Math.max(P.shake, Math.max(0, 1 - md / 18) * .9);
  // The blast shoves the head away from it: a stumble at a distance, harder the closer it was.
  { const k = Math.max(0, 1 - md / (info.radius * 1.6)) * (settings.shake ?? 1); if (k > 0 && me.alive) { const rel = Math.atan2(x - me.x, z - me.z) - P.look.yaw; P.hr = Math.max(-.2, Math.min(.2, (P.hr || 0) + Math.sin(rel) * .16 * k)); P.hp = Math.max(-.14, Math.min(.14, (P.hp || 0) + Math.cos(rel) * .1 * k)); P.dipV = (P.dipV || 0) - .5 * k; } }
});
hooks.on('shot', (f, ex, ey, ez, wall) => {
  const me = isMe(f), [ox, oy, oz] = eyeOf(f), [bx, , bz] = dirOf(f), rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw);
  const m = me ? [ox + bx * .6 - rx * .14, oy - .12, oz + bz * .6 - rz * .14] : f.fig.muzzle().toArray();
  if (mods(f.weapons[f.slot]?.att).trace) (ctx.fx?.tracer || tracer)(m[0], m[1], m[2], ex, ey, ez, f.team === 0 ? 0xffb070 : 0x8fe4ff);   // a suppressed shot leaves no streak
  if (wall && !ctx.hitFx) { burst(ex, ey, ez, 0xffe0b0, 5, 2.5, .05, .25); if (Math.random() < .2) snd('ricochet', ex, ey, ez, .35); }   // impacts.js draws hits by material
});
hooks.on('fire', (f, w, W) => {
  const me = isMe(f), [mx, my, mz] = eyeOf(f);
  if (!me && !ctx.feel.replaying() && !ctx.fx) muzzle(...f.fig.muzzle().toArray());   // fx.js draws flashes
  const M = mods(w.att);   // a suppressor takes most of the report and the flash, a brake adds to both
  snd(W.sound, mx, my, mz, (me ? .8 : 1) * M.loud, (W.pitch || 1) * (M.loud < 1 ? 1.22 : 1));
  if (W.hammer) return;
  if (me) P.kick += W.recoil;   // the gun jumps; feel.js moves the aim
  if (W.pump && w.mag) setTimeout(() => snd(W.pump, f.x, f.y + 1, f.z, .7), (W.pumpAt || .38) * 1000);
});
hooks.on('round', n => {
  if (net?.building) return;
  const me = game.me; P.look.yaw = me.yaw; P.look.pitch = 0; P.dead = false; P.spectate = 0; P.prevEye = null;
  const kit = me.weapons.map(w => WEAPONS[w.kind]?.name).filter(Boolean).join(' + ');
  if (rules.ffa) banner('FREE FOR ALL', `FIRST TO ${rules.toWin} · EVERYTHING BREAKS · SHIELDS ARE ON THE MAP`, 2.6);
  else banner(`ROUND ${n}`, (!rules.shield ? 'EVERYTHING BREAKS · SHIELDS ARE ON THE MAP' : 'ONE LIFE · HEALTH COMES BACK · A SHIELD IS ON THE MAP') + (kit ? ` · ${kit}` : ''), 2.6);
  hud.feed.innerHTML = '';
});
hooks.on('roundEnd', (winner, why) => {
  const mine = winner === game.me.team;
  if (rules.ffa) banner(mine ? 'YOU WIN' : `YOU CAME ${ordinal(game.ranking().indexOf(game.me) + 1)}`, why, rules.endTime - .3, mine ? 'win' : 'lose');
  else banner(winner < 0 ? 'ROUND DRAWN' : mine ? 'ROUND WON' : 'ROUND LOST', why, rules.endTime - .3, winner < 0 ? 'dim' : mine ? 'win' : 'lose');
  snd(winner < 0 ? 'ui-error' : mine ? 'quest-complete' : 'vice-stinger-fail', undefined, 0, 0, .8);
});
hooks.on('matchEnd', won => {
  document.exitPointerLock?.();
  snd(won ? 'victory' : 'defeat', undefined, 0, 0, .9);
  const at = rules.ffa ? game.ranking().indexOf(game.me) + 1 : 0;
  $('over-title').textContent = won ? 'VICTORY' : at ? `${ordinal(at)} OF ${game.fighters.length}` : 'DEFEAT';
  $('over-title').className = won ? 'win' : 'lose';
  $('over-score').textContent = at ? `${game.me.kills} KILLS · ${game.me.deaths} DEATHS` : `${game.score[0]} – ${game.score[1]}`;
  $('over-board').innerHTML = boardHTML();
  show('over');
});


// ---------------------------------------------------------------- the player's keys, as the sim's input
// Where everything was before this tick, so frames between ticks can be drawn in between (no 60 Hz stepping on a
// faster screen, no doubled or skipped steps when a frame lands just before or after a tick).
function feedInput(f) {
  const I = f.in, k = P.keys; if (!I) return;
  let held = 0;
  if (k.has('w')) held |= 1; if (k.has('s')) held |= 2; if (k.has('a')) held |= 4; if (k.has('d')) held |= 8; if (k.has('shift')) held |= 16; if (k.has(' ')) held |= 32; if (k.has('c')) held |= 64;
  const real = rules.sim;
  if (real) {   // lean and the slow walk; what the gun did to the aim since the last tick (sim.js kick, settle, flinch)
    if (k.has('q')) held |= 128; if (k.has('e')) held |= 256; if (k.has('z')) held |= 512;
    const K = f.k; if (K && (K.rcP || K.rcY)) { P.look.pitch = Math.max(-1.3, Math.min(1.3, P.look.pitch + K.rcP)); P.look.yaw += K.rcY; K.rcP = K.rcY = 0; }
  }
  I.held = held; I.edges |= P.edges; P.edges = 0;
  let yaw = P.look.yaw % (Math.PI * 2); if (yaw > Math.PI) yaw -= Math.PI * 2; if (yaw < -Math.PI) yaw += Math.PI * 2; P.look.yaw = yaw;
  I.yaw = yaw; I.pitch = Math.max(-1.3, Math.min(1.3, P.look.pitch));
  I.fire = P.fireHeld; if (P.firePressed) { P.firePressed = false; I.click = true; }
  I.aim = P.aim; I.assist = !!ctx.feel.magnet();
  if (P.swapWant !== undefined) { I.swap = P.swapWant; P.swapWant = undefined; }
  if (P.meleePressed) { P.meleePressed = false; I.melee = true; }
  if (P.fragPressed) { P.fragPressed = false; I.frag = true; }
  if (P.smokePressed) { P.smokePressed = false; I.smoke = true; }
  if (P.rocketPressed) { P.rocketPressed = false; I.rocket = true; }
  if (P.thrustPressed) { P.thrustPressed = false; I.thrust = !real; }
  if (P.reloadPressed) { P.reloadPressed = false; I.reload = true; }
  if (P.interactHeld === 1) I.interact = true;
  if (P.interactHeld) P.interactHeld++;
}
function tick() {
  if (game.phase === 'over' || game.phase === 'menu') return;   // a finished match never ticks on
  const f = game.me;
  if (controller) { const c = controller.position; P.prevEye = P.prevEye || [0, 0, 0]; P.prevEye[0] = c.x; P.prevEye[1] = c.y; P.prevEye[2] = c.z; }
  if (net?.active) { net.tick(); hooks.emit('tick', DT); stepFx(DT); return; }   // the parts' per-tick work (hit cues, recoil recovery, replay, sound cues) runs online too
  if (f && !f.bot && f.alive && f.ctl) feedInput(f);
  sim.tick(); stepFx(DT);
}
const me = () => game.me;


// ---------------------------------------------------------------- HUD
const hud = { rocket: $('rocket'), feed: $('feed'), medals: $('medals'), banner: $('banner'), toast: $('toast'), ret: $('reticle'), hit: $('hitmark'), shield: $('shield-fill'), health: $('health-fill'), wname: $('w-name'), wammo: $('w-ammo'), wres: $('w-res'), w2: $('w-second'), frags: $('frags'), timer: $('timer'), round: $('round'), sc0: $('score0'), sc1: $('score1'), alive0: $('alive0'), alive1: $('alive1'), flagMark: $('flagmark'), padMark: $('padmark'), dirs: $('dirs'), thrust: $('thrust'), scope: $('scope'), spec: $('spectate'), board: $('board'), prompt: $('prompt'), flash: $('flash'), reload: $('reload') };
hud.watt = Object.assign(document.createElement('div'), { id: 'watt' }); hud.watt.style.cssText = 'font-size:11px;opacity:.72;letter-spacing:.04em;white-space:nowrap'; hud.wname?.after(hud.watt);   // what is fitted to the gun in hand
function banner(title, sub = '', secs = 2.5, tone_ = '') {
  hud.banner.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}`; hud.banner.className = 'show ' + tone_;
  clearTimeout(banner.t); banner.t = setTimeout(() => hud.banner.className = '', secs * 1000);
}
function announce(text) { const d = document.createElement('div'); d.className = 'announce'; d.textContent = text; $('announces').append(d); setTimeout(() => d.remove(), 2600); }
function toast(text) { hud.toast.textContent = text; hud.toast.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(() => hud.toast.className = '', 1400); }
function medal(f, key) {
  if (f !== game.me) return;
  const d = document.createElement('div'); d.className = 'medal'; d.innerHTML = `<i></i>${MEDALS[key]}`; hud.medals.prepend(d);
  while (hud.medals.children.length > 4) hud.medals.lastChild.remove();
  setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3100);
  tone(key === 'head' ? 1320 : 880, .18, 'triangle', .07, 1.3);
}
function feed(by, o, how, head) {
  const icon = { warden: 'WARDEN', stinger: 'STINGER', lancer: 'LANCER', breach: 'BREACH', halflight: 'HALFLIGHT', melee: 'MELEE', back: 'BACKSTAB', pound: 'SLAM', charge: 'CHARGE', frag: 'FRAG' }[how] || WEAPONS[how]?.name || how.toUpperCase();
  const d = document.createElement('div');
  d.innerHTML = (by && by !== o ? `<b style="color:${TEAM[by.team].css}">${by.name}</b> ` : '') + `<em>${icon}${head ? ' ◉' : ''}</em> <b style="color:${TEAM[o.team].css}">${o.name}</b>`;
  hud.feed.prepend(d); while (hud.feed.children.length > 5) hud.feed.lastChild.remove(); setTimeout(() => d.remove(), 6000);
}
function boardHTML() {
  if (ctx.boardHTML) return ctx.boardHTML();   // report.js draws the full board
  return [0, 1].map(t => `<div class="team t${t}"><h3 style="color:${TEAM[t].css}">${TEAM[t].name} <span>${game.score[t]}</span></h3>${game.fighters.filter(f => f.team === t).sort((a, b) => b.kills - a.kills).map(f => `<div class="row${f === game.me ? ' me' : ''}${f.alive ? '' : ' dead'}"><span>${f.name}</span><span>${f.kills}</span><span>${f.deaths}</span><span>${Math.round(f.damage)}</span><span>${f.caps}</span></div>`).join('')}</div>`).join('') + '<p class="keys">KILLS · DEATHS · DAMAGE · FLAGS</p>';
}
const fmt = s => { s = Math.max(0, Math.ceil(s)); return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; };
const proj = new THREE.Vector3();
function place(el, x, y, z, label) {
  proj.set(x, y, z).project(camera);
  const behind = proj.z > 1; let sx = (proj.x * .5 + .5) * innerWidth, sy = (-proj.y * .5 + .5) * innerHeight;
  if (behind) { sx = innerWidth - sx; sy = innerHeight - 40; }
  sx = Math.max(30, Math.min(innerWidth - 30, sx)); sy = Math.max(40, Math.min(innerHeight - 40, sy));
  put(el, 'transform', `translate(${sx | 0}px,${sy | 0}px)`); if (label !== undefined) put(el.querySelector('span'), 'text', label);
}
// HUD writes only touch the page when a value actually changes (style and layout work every frame is what makes a
// browser game hitch, not the drawing).
function put(el, key, value) {
  const k = '_' + key; if (el[k] === value) return; el[k] = value;
  if (key === 'text') el.textContent = value; else if (key === 'html') el.innerHTML = value; else if (key === 'class') el.className = value;
  else if (key[0] === '-') el.style.setProperty(key, value); else el.style[key] = value;
}
let hurtWas = false;
// Free for all: your place and kills on the left, whoever you have to beat on the right (the leader, or the one behind you).
let ranked = [], rankKey = null;
function ffaScore(f) {
  let key = game.timeIn < 1 ? -1 : 0; for (const o of game.fighters) key = key * 31 + o.kills * 7 + o.deaths | 0; if (key !== rankKey) { rankKey = key; ranked = game.ranking(); }
  const at = ranked.indexOf(f), rival = ranked[at === 0 ? 1 : 0];
  put(hud.round, 'text', `FIRST TO ${rules.toWin}`);
  put(hud.sc0, 'html', `<b class="n">${f.kills}</b>`); put(hud.alive0, 'html', `<span class="who">YOU · ${ordinal(at + 1)}</span>`);
  if (rival) { put(hud.sc1, 'html', `<b class="n">${rival.kills}</b>`); put(hud.alive1, 'html', `<span class="who">${at === 0 ? 'NEXT' : 'LEADER'} · ${rival.name.split(' ')[0]}</span>`); }
}
function drawHud(dt) {
  const f = game.me, w = f.weapons[f.slot];
  const cap = rules.shield || rules.pickShield, sh = cap ? f.shield / cap : 0, hp = f.health / rules.health;
  put(hud.shield, 'transform', `scaleX(${sh.toFixed(3)})`); put(hud.health, 'transform', `scaleX(${hp.toFixed(3)})`);
  put(hud.shield.parentElement, 'opacity', sh > 0 ? '1' : '.22');
  const out = false; if (document.body.classList.contains('shield-out') !== out) document.body.classList.toggle('shield-out', out);
  put(hud.health.parentElement, 'class', hp < .5 ? 'bar health low' : 'bar health');
  if (w) {
    const W = WEAPONS[w.kind];
    put(hud.wname, 'text', f.flag ? 'FLAG' : W.name); put(hud.watt, 'text', f.flag || !w.att ? '' : Object.values(attOf(w.att)).filter(Boolean).map(n => ATT_NAME[n]).join(' · ')); put(hud.wammo, 'text', f.flag ? '—' : String(w.mag)); put(hud.wres, 'text', f.flag ? '' : String(w.reserve));
    put(hud.wammo, 'class', !f.flag && w.mag <= W.mag * .25 ? 'low' : '');
    const o = f.weapons[1 - f.slot]; put(hud.w2, 'text', o ? `${WEAPONS[o.kind].name}  ${o.mag}/${o.reserve}` : '');
    // The gap is the weapon's real cone on screen right now (hip or sights, plus bloom), as the main game draws it.
    const cone = ctx.feel.cone(f, w), px = Math.tan(cone) / Math.tan(camera.fov * Math.PI / 360) * innerHeight / 2;
    const shape = f.flag || (W.reticle === 'sniper' && !P.aim) ? 'dot' : W.pellets ? 'ring' : '';
    put(hud.ret, 'class', [shape, P.aim && !f.flag ? 'ads' : '', aimOnEnemy() ? 'on' : '', P.aim && !f.flag ? 'hide' : ''].filter(Boolean).join(' '));
    put(hud.ret, '--gap', Math.max(shape === 'ring' ? 10 : 3, Math.min(90, px + (P.aim ? 1 : 3))).toFixed(0) + 'px');
    put(hud.reload, 'opacity', w.reloading > 0 ? '1' : '0');
    put(hud.scope, 'class', scoped(f) && W.zoom >= 4 && !f.flag && f.alive ? 'on' : '');
  }
  put(hud.frags, 'text', '◆'.repeat(f.frags) + '◇'.repeat(Math.max(0, rules.frag.max - f.frags)));
  if (hud.rocket) { const left = Math.ceil(f.rocket || 0); put(hud.rocket, 'text', left > 0 ? 'ROCKET ' + left : 'ROCKET ▲'); put(hud.rocket, 'class', left > 0 ? 'wait' : ''); const tb = document.querySelector('#bl-touch .rocket'); if (tb) tb.classList.toggle('wait', left > 0); }
  if (rules.sim !== hud.real) { hud.real = rules.sim; document.body.classList.toggle('rules-real', hud.real); if (hud.real || hud.thrust.textContent === 'STAMINA') { hud.thrust.textContent = hud.real ? 'STAMINA' : 'THRUST'; hud.thrust.title = hud.real ? 'Stamina: sprinting, jumping, climbing and a held breath spend it' : 'Thrust (Q)'; } }
  if (rules.sim) { put(hud.thrust, '--k', ((f.stam ?? 100) / 100).toFixed(2)); put(hud.thrust, 'class', f.stam < 25 ? 'low' : ''); }
  else put(hud.thrust, '--k', Math.max(0, Math.min(1, 1 - (game.me.k ? game.me.k.thrust.cool : 0) / (rules.grounded ? 1.3 : 2.4))).toFixed(2));
  put(hud.timer, 'text', game.phase === 'intro' ? String(Math.max(1, Math.ceil(game.phaseT))) : game.overtime ? 'OT' : fmt(game.timer));
  put(hud.timer, 'class', game.phase === 'live' && (game.timer < 20 || game.overtime) ? 'urgent' : '');
  if (rules.ffa) ffaScore(f); else {
  put(hud.round, 'text', `ROUND ${game.round}`);
  const pips = n => Array.from({ length: rules.toWin }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
  put(hud.sc0, 'html', pips(game.score[0])); put(hud.sc1, 'html', pips(game.score[1]));
  let a0 = '', a1 = '';
  for (const x of game.fighters) { const c = `<i class="${x.alive ? 'on' : ''}${x === f ? ' me' : ''}${x.flag ? ' flag' : ''}"></i>`; if (x.team === 0) a0 += c; else a1 += c; }
  put(hud.alive0, 'html', a0); put(hud.alive1, 'html', a1);
  }
  // Flag and pad waypoints.
  const F = game.flag, showFlag = F.live && game.phase === 'live' && F.carrier !== f;
  put(hud.flagMark, 'display', showFlag ? 'block' : 'none');
  if (showFlag) { const d = Math.hypot(F.x - f.x, F.z - f.z); place(hud.flagMark, F.x, F.y + 2.6, F.z, F.carrier ? (F.carrier.team === f.team ? 'ESCORT' : 'KILL') + ` ${d | 0}m` : `${d | 0}m`); put(hud.flagMark, 'class', 'mark' + (F.carrier ? ' t' + F.carrier.team : '')); }
  put(hud.padMark, 'display', f.flag ? 'block' : 'none');
  if (f.flag) place(hud.padMark, game.side[1 - f.team] * PAD_X, 1, 0, `CAPTURE ${Math.hypot(game.side[1 - f.team] * PAD_X - f.x, f.z) | 0}m`);
  // Damage direction arcs.
  if (P.hurtDirs.length || hurtWas) {
    hud.dirs.innerHTML = P.hurtDirs.map(h => `<i class="${h.shield ? 'shield' : ''}" style="transform:rotate(${(-(h.a - P.look.yaw) * 180 / Math.PI).toFixed(0)}deg);opacity:${h.t.toFixed(2)}"></i>`).join('');
    P.hurtDirs = P.hurtDirs.filter(h => (h.t -= dt * .9) > 0); hurtWas = P.hurtDirs.length > 0 || !!hud.dirs.firstChild;
  }
  const hurt = Math.max(0, 1 - (performance.now() - P.lastHurt) / 450); put(hud.flash, 'opacity', (hurt * (f.shield > 0 ? .25 : .45)).toFixed(2));
  put(hud.flash, 'class', f.shield > 0 ? 'shield' : 'hurt');
  // What E would do here.
  let prompt = '';
  if (f.alive && game.phase === 'live') {
    // Realistic: E takes what is at your feet and leans anywhere else; dropping the flag stays on F, so a lean never loses it.
    const by = ctx.feel.input, use = `<kbd>${by === 'pad' ? 'X' : by === 'touch' ? 'USE' : ctx.feel.keyLabel(rules.sim && f.flag ? 'melee' : 'use')}</kbd>`, near = gunAt(f);
    if (f.flag) prompt = `${use} DROP FLAG`;
    else if (flagAt(f)) prompt = `${use} TAKE THE FLAG`;
    else if (near) prompt = `${use} ${f.weapons.some(w2 => w2.kind === near.kind) ? 'AMMO · ' : 'SWAP FOR '}${WEAPONS[near.kind].name}`;
  }
  put(hud.prompt, 'html', prompt); put(hud.prompt, 'opacity', prompt ? '1' : '0');
  const board = P.keys.has('tab') && game.phase !== 'menu';
  put(hud.board, 'display', board ? 'flex' : 'none'); document.body.classList.toggle('board-open', board); if (board) put(hud.board, 'html', boardHTML());
}
function aimOnEnemy() {
  const f = game.me; if (!f.alive) return false; const w = f.weapons[f.slot]; if (!w) return false;
  const [dx, dy, dz] = dirOf(f); const tr = trace(f, dx, dy, dz, WEAPONS[w.kind].range, .02), o = tr.best?.o;
  return !!o && (ctx.lensOpen || !ctx.sightBlocked?.(tr.ox, tr.oy, tr.oz, o.x, o.y + 1.1, o.z));   // the sights don't find people in smoke
}

// ---------------------------------------------------------------- camera and drawing
let last = performance.now(), acc = 0, paused = true;
// Frame timing for breakline.perf(): work done in each frame (ms) and the gap between frames.
const perfLog = { work: [], gap: [], last: 0, spikes: [] };
function frame(now) {
  requestAnimationFrame(frame);
  const w0 = performance.now(); if (perfLog.last) { perfLog.gap.push(now - perfLog.last); if (perfLog.gap.length > 600) perfLog.gap.shift(); } perfLog.last = now;
  frameBody(now);
  perfLog.work.push(performance.now() - w0); if (perfLog.work.length > 600) perfLog.work.shift();
}
// Adaptive resolution: holds the display's frame rate. The display's interval is learnt from the quickest steady
// frames; when frames run 12% over it for 1.5 s the picture drops a step (never below 1 pixel per CSS pixel, or 0.8
// on a plain screen), and it climbs back after 6 s of headroom. Changes are at least 3 s apart.
// Phones start near where they would settle and do not climb back in play: every change of size stops the picture for a
// moment while the graphics chip catches up.
const handheld = matchMedia('(pointer: coarse)').matches, topRatio = Math.min(devicePixelRatio, handheld ? 1.25 : 1.75);
const Q = { base: topRatio, ratio: topRatio, refresh: 16.7, gaps: [], good: 0, bad: 0, at: 0 };
Q.floor = Math.min(Q.base, Math.max(.8, devicePixelRatio >= 2 ? 1 : .8));
const adaptOff = new URLSearchParams(location.search).get('adapt') === '0';   // ?adapt=0 holds the resolution and the post chain as they are (measuring)
function adapt(now, gap) {
  if (adaptOff) return;
  if (paused || document.hidden || gap > 120 || game.phase === 'menu') { Q.gaps.length = 0; return; }
  Q.gaps.push(gap); if (Q.gaps.length < 90) return;
  const sorted = [...Q.gaps].sort((a, b) => a - b); Q.gaps.length = 0;
  Q.refresh = Math.min(Q.refresh * 1.02, Math.max(6, sorted[Math.floor(sorted.length * .2)]));   // drifts up only slowly
  const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  if (now - Q.at < 3000) return;
  // The post chain (post.js) is part of the cost: its ambient occlusion goes before the first resolution step, and at the
  // resolution's floor it gives up its sharpen and a bloom level; they come back last.
  const post = ctx.post, floor = Q.ratio <= Q.floor;
  if (avg > Q.refresh * 1.12 && (!floor || post?.shed(1, true))) { if (floor) { Q.good = Q.bad = 0; Q.at = now; perfLog.spikes.push({ shed: post.shedLevel() }); } else if (++Q.bad >= 2) { Q.good = Q.bad = 0; Q.at = now; if (post?.shed(1)) perfLog.spikes.push({ shed: post.shedLevel() }); else { Q.ratio = Math.max(Q.floor, Q.ratio * .85); resize(); perfLog.spikes.push({ resize: Q.ratio }); } } }
  else if (!handheld && avg < Q.refresh * 1.03 && (Q.ratio < Q.base || post?.shedLevel())) { Q.bad = 0; if (++Q.good >= 4) { Q.good = 0; Q.at = now; if (Q.ratio < Q.base) { Q.ratio = Math.min(Q.base, Q.ratio * 1.1); resize(); } else post.shed(-1); } }
  else Q.good = Q.bad = 0;
}
function frameBody(now) {
  renderer.info.reset();
  if (perfLog.gap.length) adapt(now, perfLog.gap[perfLog.gap.length - 1]);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  ctx.feel.pad?.(dt);
  const t0 = performance.now();
  if ((!paused || net?.active) && game.phase !== 'menu' && game.phase !== 'over') { acc += dt; let n = 0; while (acc >= DT && n++ < 6) { tick(); acc -= DT; } if (n >= 6) acc = 0; }
  const t1 = performance.now();
  if (paused || game.phase === 'menu' || game.phase === 'over') stepFx(dt);
  // Bodies.
  const alpha = paused ? 1 : Math.min(1, acc / DT), sees = ctx.arena.shake?.sees;   // in a building of storeys, whoever is behind a wall or a floor is not drawn
  for (const f of game.fighters) {
    const jump = f.px === undefined || Math.abs(f.x - f.px) + Math.abs(f.z - f.pz) > 2.5, k = jump ? 1 : alpha;
    let dy = f.yaw - (f.pyaw ?? f.yaw); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    f.fig.root.position.set(f.px + (f.x - f.px) * k || f.x, f.py + (f.y - f.py) * k || f.y, f.pz + (f.z - f.pz) * k || f.z); f.fig.root.rotation.y = f.yaw - dy * (1 - k);
    const sp = Math.hypot(f.vx, f.vz), side = -(f.vx * Math.cos(f.yaw) - f.vz * Math.sin(f.yaw)) / 6;
    f.fig.hidden = !!sees && f !== game.me && f.alive && !sees(f, f.x, f.y, f.z, camera, dt);
    if (f === game.me) { f.ownLegs = (!!ctx.ownLegs?.() || (!!f.slide && rules.sim)) && f.alive && !f.launch && !game.freeCam; if (f.ownLegs) { f.fig.root.position.x -= Math.sin(f.yaw) * .4; f.fig.root.position.z -= Math.cos(f.yaw) * .4; } }
    f.fig.setGun(f.flag ? 'flag' : f.weapons[f.slot]?.kind);
    if (f.alive) f.fig.update(dt, { speed: f.launch ? 0 : sp, crouch: f.crouch, pitch: f.pitch, swing: f.swing, air: f.launch || f.air ? 1 : 0, strafe: side });
    else f.fig.update(dt);
    f.fig.root.visible = !f.fig.hidden && (f !== game.me || !f.alive || !!f.launch || f.ownLegs);
  }
  // The flag on the floor waves; carried, it rides on the carrier's figure.
  const F = game.flag; if (F.mesh) { F.mesh.visible = F.live && !F.carrier; F.mesh.position.set(F.x, F.y, F.z); const cl = F.mesh.userData.cloth; cl.rotation.y = Math.sin(now / 300) * .3; }
  drawNades();
  for (const p of game.pickups) if (p.ready && p.mesh && (!sees || (p.mesh.visible = sees(p, p.x, p.y - .6, p.z, camera, dt)))) { p.mesh.rotation.y += dt * 1.2; p.mesh.position.y = p.y + .45 + Math.sin(now / 500 + p.x) * .05; }
  for (const [i, pd] of arena.pads.entries()) pd.disc.material.opacity = .1 + (game.flag.carrier && game.flag.carrier.team !== i ? .2 + Math.sin(now / 150) * .1 : 0);
  placeCamera(dt, now, alpha);
  hooks.emit('frame', dt, now, alpha);
  const t2 = performance.now(); const draw = !settling;   // also in a match begun before the look had settled (the launch bay waits a moment)
  // The picture: a visual style (styles.js) binds its own picture first; the post chain (post.js) draws the world and the
  // gun into its HDR picture and finishes the frame into whatever was bound (the screen, or the style's picture).
  const styled = draw && ctx.styleBegin?.(); if (draw) ctx.post?.begin();
  if (draw) { renderer.clear(); if (ctx.drawWorld) ctx.drawWorld(); else renderer.render(scene, camera); }
  if (draw && showViewModel()) { if (ctx.post) ctx.post.drawView(viewScene, viewCam); else { renderer.clearDepth(); renderer.render(viewScene, viewCam); } }
  if (draw) ctx.post?.end(now);
  if (styled) ctx.styleEnd(now);   // the style draws the finished picture to the screen
  const t3 = performance.now(); if (game.phase !== 'menu') drawHud(dt);
  const t4 = performance.now(); if (t4 - t0 > 12) { perfLog.spikes.push({ at: game.timeIn | 0, phase: game.phase, sim: +(t1 - t0).toFixed(1), pose: +(t2 - t1).toFixed(1), draw: +(t3 - t2).toFixed(1), hud: +(t4 - t3).toFixed(1), programs: renderer.info.programs?.length }); if (perfLog.spikes.length > 20) perfLog.spikes.shift(); }
}
const scoped = f => P.aim && (!rules.sim || f.ads > .9);   // the realistic rules: the scope is there once the rifle is up
function showViewModel() { const f = game.me; return f.alive && !f.launch && !game.freeCam && game.phase !== 'menu' && !ctx.lensOpen && !(scoped(f) && WEAPONS[f.weapons[f.slot]?.kind]?.zoom >= 4 && !f.flag); }

function placeCamera(dt, now, alpha = 1) {
  const f = game.me;
  P.kick *= Math.exp(-dt * 12); P.shake *= Math.exp(-dt * 5);
  const sh = P.shake * .06, jx = (Math.random() - .5) * sh, jy = (Math.random() - .5) * sh;
  let fov = settings.fov;
  // Debug: breakline.freeCam = [x, y, z, lookX, lookY, lookZ, fov?] holds the view there (screenshots from above).
  const fc = game.freeCam; if (fc) { camera.position.set(fc[0], fc[1], fc[2]); camera.lookAt(fc[3], fc[4], fc[5]); camera.fov = fc[6] || 60; camera.updateProjectionMatrix(); return; }
  if (game.phase === 'menu') { const a = now / 9000; const M = L.menuView || [20, 9, 13, 1, 60]; camera.position.set(Math.sin(a) * M[0], M[1], Math.cos(a) * M[2]); camera.lookAt(0, M[3], 0); camera.fov = M[4]; camera.updateProjectionMatrix(); return; }
  if (f.alive) {
    let ex, ey, ez;
    if (f.launch) { ex = f.x; ey = f.y + 1.62; ez = f.z; }
    else { const c = controller.position, e = P.prevEye, far = !e || Math.abs(c.x - e[0]) + Math.abs(c.z - e[2]) > 2.5, k = far ? 1 : alpha; ex = far ? c.x : e[0] + (c.x - e[0]) * k; ey = far ? c.y : e[1] + (c.y - e[1]) * k; ez = far ? c.z : e[2] + (c.z - e[2]) * k; }
    if (P.corr) { ex += P.corr[0]; ey += P.corr[1]; ez += P.corr[2]; }
    // The body under the view: a landing sinks the eyes for a moment by how fast you came down, and a strafe tips the
    // head a little into it (not while aiming). Small on purpose, and none of it with reduced motion.
    const real = rules.sim, y = P.look.yaw + (real ? f.sy || 0 : 0), p = P.look.pitch + jy + (real ? f.sp || 0 : 0);   // the sights' own wander (sim.js sway): the shot goes where the picture looks
    if (!STILL && dt > 0) {
      const vy = P.eyeY === undefined || f.launch ? 0 : Math.max(-25, Math.min(25, (ey - P.eyeY) / dt)); P.eyeY = ey;
      P.vyS = (P.vyS || 0) + (vy - (P.vyS || 0)) * Math.min(1, dt * 14);
      if (f.air) P.fallV = Math.min(P.fallV || 0, P.vyS); else { if (P.wasAir) P.dipV = (P.dipV || 0) - Math.max(0, Math.min(11, -(P.fallV || 0) - 3)) * .12; P.fallV = 0; }
      P.wasAir = !!f.air;
      { let v = P.dipV || 0, x = P.dip || 0; const n = Math.max(1, Math.ceil(Math.min(dt, .25) * 240)), h = Math.min(dt, .25) / n; for (let i = 0; i < n; i++) { v += (-150 * x - 16 * v) * h; x += v * h; } P.dipV = v; P.dip = Math.max(-.09, Math.min(.03, x)); }
      const side = (-f.vx * Math.cos(y) + f.vz * Math.sin(y)) / 8;
      P.roll = (P.roll || 0) + (Math.max(-1, Math.min(1, side)) * .011 * (P.aim ? .25 : 1) - (P.roll || 0)) * Math.min(1, dt * 7);
      ey += P.dip;
    }
    // A vault or a climb moves the head as the body goes: down to the hands and over, tipped towards the hand that is planted.
    // The gun is down for all of it, so no shot is moved by this.
    { let ap = 0, ar = 0, ad = 0;
      if (real && f.mk && !STILL) {
        const k = f.mp || 0, s = Math.sin(k * Math.PI), how = f.mv || 1, vr = f.mr | 0, mir = vr & 1 ? -1 : 1, amp = .8 + .16 * (vr >> 1);   // six ways of doing each: the head goes with them
        if (f.mk === 1) { ap = (how === 3 ? -.36 * s : how === 2 ? -.12 * s : -.24 * Math.sin(Math.min(1, k * 1.5) * Math.PI)) * amp; ar = (how === 3 ? .05 * mir : (how === 2 ? .2 : .08) * mir) * s; ad = (how === 1 ? -.3 : -.55) * s * amp; }
        else { const over = Math.max(0, (k - .5) / .5); ap = .2 * Math.sin(Math.min(1, k / .35) * Math.PI / 2) * (1 - Math.min(1, over * 2.5)) - .34 * Math.sin(over * Math.PI); ar = Math.sin(k * 15) * .035 * (1 - over); ad = -.22 * Math.sin(over * Math.PI); }
      }
      // A landing rolled out of: the head goes down and over and comes up running. A wall run tips it off the wall.
      if (real && f.roll > 0 && !STILL) { const k = 1 - f.roll / .5, s = Math.sin(k * Math.PI); ap -= .5 * s * (settings.shake ?? 1); ad -= .55 * s; ar += .1 * s; }
      P.wl = (P.wl || 0) + ((real && !STILL ? (f.wall | 0) + (f.air ? 0 : (f.brush | 0) * .22) : 0) - (P.wl || 0)) * Math.min(1, dt * 9);
      const e = Math.min(1, dt * 13); P.ap = (P.ap || 0) + (ap - (P.ap || 0)) * e; P.ar = (P.ar || 0) + (ar - (P.ar || 0)) * e; P.ad = (P.ad || 0) + (ad - (P.ad || 0)) * e;
      // The push of a jump: the knees give before the feet leave.
      if (real && !STILL && f.air && !P.airWas && !f.mk && (f.vy || 0) > 2) P.dipV = (P.dipV || 0) - .5;
      P.airWas = !!f.air; }
    ey += P.ad || 0;
    // Floored by a blast: the head goes down to the floor and over, and comes back up as you get to your feet.
    { const want = real && f.alive && f.down > 0 ? Math.min(1, f.down / .5) : 0; P.dn = (P.dn || 0) + (want - (P.dn || 0)) * Math.min(1, dt * (want > (P.dn || 0) ? 14 : 6)); ey -= .8 * P.dn; }
    // A slide: lower still, the head tipped over the hip on the floor, shaking with it.
    { P.sl = (P.sl || 0) + ((real && f.slide && f.alive ? 1 : 0) - (P.sl || 0)) * Math.min(1, dt * 10); ey -= .13 * P.sl; }
    camera.position.set(ex, ey, ez);
    // Knocked by a hit (springs back), and hurt: under half health the view sways and heaves with the breath.
    { P.hr = (P.hr || 0) * Math.exp(-dt * 7); P.hp = (P.hp || 0) * Math.exp(-dt * 8);
      const hw = real && f.alive && !STILL ? Math.max(0, Math.min(1, (.5 - f.health / rules.health) / .4)) * (settings.shake ?? 1) : 0; P.wound = (P.wound || 0) + (hw - (P.wound || 0)) * Math.min(1, dt * 3);
      const tt = performance.now() / 1000; P.wr = Math.sin(tt * 1.25) * .012 * P.wound; P.wp = Math.sin(tt * 4.6) * .006 * P.wound; }
    { const p2 = p + (P.ap || 0) + (P.hp || 0) + (P.wp || 0); camera.lookAt(ex + Math.sin(y + jx) * Math.cos(p2), ey + Math.sin(p2), ez + Math.cos(y + jx) * Math.cos(p2)); }
    if (P.ar || P.hr || P.wr || P.sl) camera.rotateZ((P.ar || 0) + (P.hr || 0) + (P.wr || 0) + (P.dn || 0) * .5 + (P.sl || 0) * (.055 + Math.sin(performance.now() / 23) * .004) * (settings.shake ?? 1));
    if (P.roll && !(settings.wobble > 0)) camera.rotateZ(-P.roll);
    if (P.wl) camera.rotateZ(P.wl * .15);
    if (real && f.lean) camera.rotateZ(-f.lean * SIM.lean.roll);   // leaning round a corner tips the head with the body   // with the wobble on (shake-feel.js) that leans the head instead
    const W = WEAPONS[f.weapons[f.slot]?.kind];
    const sprint = f.sprinting ? 1 : 0;
    // Sprint ends aiming: a fresh press of the sprint key (a push past the stick's ring, L3) lowers the gun.
    // (On a rifle made for it, under the realistic rules, the same key holds your breath while aimed.)
    const sKey = P.keys.has('shift'); if (sKey && !P.sKey && P.aim && !(real && W?.breath)) P.aim = false; P.sKey = sKey;
    if (real) P.zoom += (1 + ((W && !f.flag ? W.zoom * mods(f.weapons[f.slot].att).zoom : 1) - 1) * (f.ads || 0) - P.zoom) * Math.min(1, dt * 40);   // the sights come up in the gun's own time (f.ads)
    else P.zoom += ((P.aim && W && !f.flag ? W.zoom * mods(f.weapons[f.slot].att).zoom : 1) - P.zoom) * Math.min(1, dt * 16);
    fov = 2 * Math.atan(Math.tan(settings.fov * Math.PI / 360) / P.zoom) * 180 / Math.PI + sprint * 6;
    // The stride, for the gun in hand (viewguns.js).
    const sp = Math.hypot(f.vx, f.vz); P.bob += dt * sp * 1.9;
  } else {
    // Out: watch the killer for a moment, then a team mate.
    const mates = game.fighters.filter(o => o.team === f.team && o.alive);
    const since = (performance.now() - (P.deathAt || 0)) / 1000;
    const subject = since < (rules.ffa ? 9 : 2) && P.killer?.alive ? P.killer : mates[P.spectate % Math.max(1, mates.length)] || game.fighters.find(o => o.alive) || f;
    const back = 3.6, tx = subject.x - Math.sin(subject.yaw) * back, tz = subject.z - Math.cos(subject.yaw) * back;
    const [cx, cz] = pushOut(tx, tz, 1.2, .2);
    camera.position.lerp(tmpV.set(cx, subject.y + 2.3, cz), Math.min(1, dt * 6)); camera.lookAt(subject.x, subject.y + 1.4, subject.z);
    put(hud.spec, 'text', game.phase === 'live' ? rules.ffa ? `BACK IN ${Math.max(1, Math.ceil(rules.respawn - (f.downFor || 0)))}${subject === P.killer ? ` · ${subject.name} GOT YOU` : ''}` : `WATCHING ${subject.name}${subject === P.killer ? ' · YOUR KILLER' : ''}${mates.length > 1 ? ' · CLICK FOR NEXT' : ''}` : ''); put(hud.spec, 'opacity', game.phase === 'live' ? '1' : '0');
    fov = settings.fov;
  }
  if (f.alive) put(hud.spec, 'opacity', '0');
  // Momentum is felt: the view opens a little as it builds (not down the sights).
  if (f.alive && rules.sim) { P.moS = (P.moS || 0) + ((f.mo || 0) - (P.moS || 0)) * Math.min(1, dt * 4); fov += (5 * P.moS + 4 * (P.sl || 0)) * (1 - (f.ads || 0)); }
  if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

let sizedW = 0, sizedH = 0;   // setPixelRatio already resizes the canvas: do it once, not twice
function resize() { if (renderer.getPixelRatio() !== Q.ratio) renderer.setPixelRatio(Q.ratio); if (sizedW !== innerWidth || sizedH !== innerHeight) { sizedW = innerWidth; sizedH = innerHeight; renderer.setSize(innerWidth, innerHeight, false); } camera.aspect = viewCam.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); viewCam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- input
const canvas = $('view');
// What is within reach: the nearest gun on the ground (sim.js takes the same one), and the flag when nobody has it.
function gunAt(f) { let best = null, d = 1.6; for (const p of game.pickups) { if (!p.ready || !WEAPONS[p.kind] || Math.abs(p.y - f.y) >= 1.4) continue; const r = Math.hypot(p.x - f.x, p.z - f.z); if (r < d) { d = r; best = p; } } return best; }
function flagAt(f) { const F = game.flag; return F.live && !F.carrier && Math.hypot(F.x - f.x, F.z - f.z) < 1.6; }
const keyName = e => e.key === ' ' ? ' ' : e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
addEventListener('keydown', e => {
  if (game.phase === 'menu' || game.phase === 'over') return;
  const raw = keyName(e); if (raw === 'tab' || raw === ' ') e.preventDefault();
  const k = ctx.feel.mapKey(raw); if (!k) return;
  ctx.feel.input = 'mouse';
  if (k === 'control') { if (!P.keys.has('c')) P.edges |= 2; P.keys.add('c'); return; }
  if (e.repeat) return;
  if (k === ' ') P.edges |= 1; if (k === 'c') P.edges |= 2;
  const real = rules.sim;   // realistic: Q and E lean, F is use, V is melee, Z walks; E is use too with something at your feet
  if (real && k === 'e' && game.me?.alive && !game.me.flag && (flagAt(game.me) || gunAt(game.me))) { P.interactHeld = 1; return; }
  if (k === 'q' && !real) P.thrustPressed = true; if (real ? k === 'v' : k === 'f' || k === 'v') P.meleePressed = true; if (k === 'g') P.fragPressed = true; if (k === '3' || k === 'b') P.rocketPressed = true; if (k === 'r') P.reloadPressed = true; if (k === 'x') P.smokePressed = true;
  if (k === (real ? 'f' : 'e')) P.interactHeld = 1;
  if ((k === '1' || k === '2' || k === 'y') && !game.me.flag) swap(k === '1' ? 0 : k === '2' ? 1 : 1 - game.me.slot);
  if (k === 'shift' && P.keys.has('shift')) return;
  P.keys.add(k);
});
addEventListener('keyup', e => { const k = ctx.feel.mapKey(keyName(e)); if (!k) return; if (k === 'control') { P.keys.delete('c'); return; } P.keys.delete(k); if (k === 'e' || (rules.sim && k === 'f')) P.interactHeld = 0; });
function swap(i) { const f = game.me; if (!f?.alive) return; if (net?.active) { P.swapWant = i; return; } sim.swap(f, i); }   // online, the server swaps (the key goes in the next input)
// The wheel swaps guns. A trackpad pinch arrives as a wheel event with ctrlKey set (Chrome, Firefox, Edge) or as gesture
// events (Safari): pinch out aims down the sights, pinch in lets go, and the page itself never zooms while the game is up.
let pinch = 0, pinchAt = 0;
function pinchAim(v) { if (paused || !game.me?.alive || game.phase === 'menu') return; const now = performance.now(); if (now - pinchAt > 250) pinch = 0; pinchAt = now; pinch += v;
  if (pinch > 8 && !P.aim) { P.aim = true; ctx.feel.input = 'mouse'; pinch = 0; } else if (pinch < -8 && P.aim) { P.aim = false; pinch = 0; } }
addEventListener('wheel', e => {
  if (e.ctrlKey) { e.preventDefault(); pinchAim(-e.deltaY); return; }
  if (!paused && game.me?.alive && !game.me.flag) swap(1 - game.me.slot);
}, { passive: false });
let gestureScale = 1;
addEventListener('gesturestart', e => { e.preventDefault(); gestureScale = 1; });
addEventListener('gesturechange', e => { e.preventDefault(); pinchAim((e.scale - gestureScale) * 60); gestureScale = e.scale; });
addEventListener('gestureend', e => e.preventDefault());
canvas.addEventListener('mousedown', e => {
  if (paused) return;
  if (!game.me.alive && e.button === 0) { P.spectate++; return; }
  if (e.button === 0) { P.fireHeld = true; P.firePressed = true; } if (e.button === 2) ctx.feel.aim(true); ctx.feel.input = 'mouse'; if (e.button === 1 || e.button === 3) P.meleePressed = true; if (e.button === 4) P.fragPressed = true;
});
addEventListener('mouseup', e => { if (e.button === 0) P.fireHeld = false; if (e.button === 2) ctx.feel.aim(false); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (paused || document.pointerLockElement !== canvas) return;
  const zoomK = 1 / Math.max(1, P.zoom * .8), s = .0022 * settings.sens * zoomK * ctx.feel.lookScale(); ctx.feel.input = 'mouse';
  P.look.yaw -= e.movementX * s; P.look.pitch = Math.max(-1.3, Math.min(1.3, P.look.pitch - e.movementY * s * ctx.feel.pitchSign()));
});
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas && game.phase !== 'menu' && game.phase !== 'over') pause(true); });
function lock() { if (ctx.feel.touch) return; canvas.requestPointerLock?.()?.catch?.(() => { }); }

// ---------------------------------------------------------------- menus
function show(id) { for (const s of ['menu', 'pause', 'over', 'mp']) $(s).hidden = s !== id; document.body.classList.toggle('in-menu', !!id); }
function pause(on) {
  if (on) { if (game.phase === 'menu' || game.phase === 'over') return; paused = true; P.keys.clear(); P.fireHeld = false; P.aim = false; show('pause'); }
  else { paused = false; show(null); last = performance.now(); lock(); startAudio(); }
}
function readSettings() {
  for (const el of document.querySelectorAll('[data-set]')) {
    const k = el.dataset.set; if (el.type === 'checkbox') el.checked = !!settings[k]; else el.value = settings[k];
    el.onchange = el.oninput = () => { settings[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' || k === 'size' ? +el.value : el.value; if (k === 'volume' && master) master.gain.value = settings.volume; saveSettings(); for (const o of document.querySelectorAll(`[data-set="${k}"]`)) if (o !== el) { if (o.type === 'checkbox') o.checked = el.checked; else o.value = el.value; } };
  }
}
readSettings(); if ($('map')) $('map').value = L.id;
{ const show = () => document.body.classList.toggle('move-arcade', settings.move === 'arcade'); show(); for (const el of document.querySelectorAll('select[data-set="move"]')) el.addEventListener('change', show); }   // the controls card of the movement chosen
   // ?map= in the address: the menu names the map that is really there
// LOOK is read while the map loads: a change reloads the page without the address's own ?splat= / ?form= (the setting wins then).
for (const el of document.querySelectorAll('select[data-set="look"]')) el.addEventListener('change', () => setTimeout(() => {
  const q = new URLSearchParams(location.search); q.delete('splat'); q.delete('form'); const s = q.toString();
  location.replace(location.pathname + (s ? '?' + s : '') + location.hash);
}, 0));
// PLAY answers at once (sound and the mouse are taken in the tap itself, as browsers ask), then waits for the rehearsal if
// it is still going: the loading apple (#bl-loading) instead of a match that stutters in.
let starting = false;
$('play').onclick = async () => {
  if (starting) return; starting = true; const practice = ctx.practice; startAudio(); lock();
  try {
    const slow = setTimeout(() => { $('bl-loading').classList.add('on'); }, 120);
    await Promise.race([rehearse(), nap(12000)]); clearTimeout(slow);
    await new Promise(done => { requestAnimationFrame(() => done()); setTimeout(done, 100); });
    if (game.phase !== 'menu' || net?.active) return;
    ctx.practice = practice; try { newMatch(); } finally { ctx.practice = null; }   // the range (coach.js) asks only during its own tap
    show(null); paused = false; last = performance.now();
    if (document.pointerLockElement !== canvas) lock();
  } finally { starting = false; $('bl-loading').classList.remove('on'); }
};
$('resume').onclick = () => pause(false);
$('quit').onclick = () => { if (net?.active) { net.leave(); return; } game.phase = 'menu'; paused = true; show('menu'); clearAll(); };
$('again').onclick = () => { if (net?.active) return; newMatch(); show(null); paused = false; last = performance.now(); lock(); };
$('tomenu').onclick = () => { if (net?.active) { net.leave(); return; } game.phase = 'menu'; show('menu'); clearAll(); };
canvas.addEventListener('click', () => { if (!paused && document.pointerLockElement !== canvas) lock(); });
function clearAll() { for (const f of game.fighters) scene.remove(f.fig.root); game.fighters = []; hooks.emit('pickups'); game.pickups.length = 0; game.grenades.length = 0; Object.assign(game.flag, { live: false, carrier: null }); for (const c of game.clouds) c.on = false; }
if (!controller) { $('play').disabled = true; $('menu-note').textContent = 'The movement code did not load; reload the page.'; }
if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) $('menu-note').textContent = 'BREAKLINE needs a keyboard and mouse or a controller.';
Object.assign(ctx, { fitMover, setMap, renderer, scene, camera, viewScene, viewCam, viewRig, sun, settings, saveSettings, game, P, L, arena, nav, los, sight, hud, $, put, rules: () => rules, controller: () => controller,
  snd, tone, announce, banner, swap, pause, paused: () => paused, audio: () => ({ actx, master }), medal, toast, burst, tracer, blast, eyeOf, dirOf, hitFighter, trace, damage, explode, throwFrag, nades, crackle, setViewGun, floorAt, WEAPONS, TEAM, showViewModel });
for (const install of [installMaps, installFx, installBodies, installViewGuns, installThermal, installFeel, installImpacts, installShake, installStyles, installPost, installReverb, installCues, installReport, installCoach, installOptions, installBreach]) try { install(ctx); } catch (e) { console.error('[breakline] part failed to start', e); }
ensureFlagMesh();
// The splat (docs/breakline/10-splat-bake.md): Nu Apple drawn as a Gaussian splat over the Form look, on desktop only.
// Opt-in (?splat=1, menu LOOK): it holds 60 fps, but walls within 2 m smear where the Form look is crisp and phase 4's
// props merged into the Form materials go under it (docs/breakline/10-splat-bake.md, the verdict); SPLAT_BY_DEFAULT
// = true would make it the desktop default. Spark is fetched
// the first time Nu Apple is played on a desktop with it on; ?splat=0 and phones keep the Form look;
// ?splat=<url> draws a test file on any map (phase 1).
const SPLAT_BY_DEFAULT = false;
const splatQuery = new URLSearchParams(location.search).get('splat') ?? (window.breaklineLook === 'splat' ? '1' : null);
const phoneLike = () => !!ctx.feel?.touch || (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) || /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);
let splatStarted = false;
function maybeSplat() {
  if (splatStarted || splatQuery === '0' || (!splatQuery && !SPLAT_BY_DEFAULT)) return;
  if ((!splatQuery || splatQuery === '1') && (L.id !== 'nuapple' || phoneLike())) return;
  splatStarted = true;
  import('./splat.js?v=5c3953d2fda8').then(m => m.install(ctx)).catch(e => console.warn('[breakline] the splat did not start; the Form look stays', e));
}
maybeSplat();
// ---------------------------------------------------------------- online: net.js is fetched only when ONLINE is pressed
let net = null;
function onlineNote(text, bad = false) { for (const id of ['online-note', 'mp-note']) { const n = $(id); n.textContent = text; n.classList.toggle('bad', !!bad); } }
Object.assign(ctx, { feedInput, markEye() { if (controller) { const c = controller.position; P.prevEye = P.prevEye || [0, 0, 0]; P.prevEye[0] = c.x; P.prevEye[1] = c.y; P.prevEye[2] = c.z; } },
  online: {
    start() { startAudio(); show(null); paused = false; last = performance.now(); lock(); prewarm(); $('again').textContent = 'WAITING FOR THE NEXT MATCH…'; $('netstat').hidden = false; },
    stop(why, was) { game.phase = 'menu'; paused = true; show('menu'); clearAll(); $('again').textContent = 'PLAY AGAIN'; $('netstat').hidden = true; document.exitPointerLock?.(); onlineNote(why || '', !!why); for (const b of ['online', 'room-join']) $(b).disabled = false; },
  } });
async function goOnline(code) {
  startAudio(); onlineNote('Connecting…');
  for (const b of ['online', 'room-join']) $(b).disabled = true;
  try {
    if (!net) { const { createNet } = await import('./net.js?v=5c3953d2fda8'); net = createNet(ctx); window.breaklineNet = net; }
  } catch (e) { console.error(e); onlineNote('Online play did not load.', true); for (const b of ['online', 'room-join']) $(b).disabled = false; return; }
  net.join(code, { status: onlineNote, failed: () => { for (const b of ['online', 'room-join']) $(b).disabled = false; } });
}
// MULTIPLAYER (play-online.js, the same button in every game): a small screen with Quick join and a room code. Served by
// the game host, it joins here; on the static site it goes to this page on the host (/play-breakline) with
// ?online=quick|CODE, which joins on arrival, or says plainly that the host can't be reached and stays solo.
const mp = () => window.btrMultiplayer;
const onHost = () => !window.btrSolo && (!mp() || mp().online());   // btrSolo: online play is switched off (play-online.js)
function multiplayer(code) {
  if (onHost()) return goOnline(code);
  const q = new URLSearchParams(location.search); q.set('online', code || 'quick');
  mp().go('breakline', onlineNote, '?' + q);
}
$('multiplayer').onclick = () => { onlineNote(''); show('mp'); $('online').focus(); };
$('mp-back').onclick = () => { onlineNote(''); show('menu'); };
$('online').onclick = () => multiplayer('');
$('room-join').onclick = () => { const c = $('room-code').value.trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) { onlineNote('A room code is four letters or numbers.', true); return; } multiplayer(c); };
setInterval(() => { if (net?.active) $('netstat').textContent = `${net.ping} ms · ${net.kbps} kB/s`; }, 500);
waitForMap(L.id);
game.me = makeFighter({ id: 0, name: 'YOU', team: 0, bot: false, rules }); arm(game.me, LOADOUT); game.me.fig = ctx.createFigure(THREE, 0, game.me);
show('menu');
settle();   // the menu's own first picture, compiled before it is drawn
requestAnimationFrame(frame);
// Arriving from MULTIPLAYER on the static site (?online=quick|CODE): join straight away.
{ const ask = new URLSearchParams(location.search).get('online');
  if (ask && onHost()) { const code = /^[A-Z0-9]{4}$/i.test(ask) ? ask.toUpperCase() : ''; show('mp'); $('room-code').value = code; setTimeout(() => goOnline(code), 0); } }

// Debug handle.
Object.assign(game, {
  setMap, layout: () => L,
  state: () => ({ phase: game.phase, round: game.round, score: [...game.score], timer: +game.timer.toFixed(1), flag: { live: game.flag.live, carrier: game.flag.carrier?.name || null, x: +game.flag.x.toFixed(1), z: +game.flag.z.toFixed(1) }, fighters: game.fighters.map(f => ({ name: f.name, team: f.team, alive: f.alive, shield: +f.shield.toFixed(1), health: +f.health.toFixed(1), x: +f.x.toFixed(1), z: +f.z.toFixed(1), weapon: f.weapons[f.slot]?.kind, kills: f.kills })) }),
  start: (opts = {}) => { Object.assign(settings, opts); startAudio(); newMatch(); show(null); paused = false; last = performance.now(); },
  skip: s => { game.phaseT = Math.min(game.phaseT, s ?? 0); },
  autoplay: on => { game.botSeat = !!on; const f = game.me; if (on && !f.brain) f.brain = createBrain(f, game); f.bot = !!on; },   // the player's seat played by a bot (tools)
  tick, controller: () => controller, P, view: () => ({ viewRig, viewCam, ...ctx.viewState?.() }), nades: () => nades.map(n => [+n.m.position.x.toFixed(2), +n.m.position.y.toFixed(2), +n.m.position.z.toFixed(2), +n.t.toFixed(2)]), kill: i => { const f = game.fighters[i]; if (f?.alive) damage(f, 0, null, { kill: true }); },
  sim,
  look: (yaw, pitch = 0) => { P.look.yaw = yaw; P.look.pitch = pitch; },
  pause: on => on ? pause(true) : (paused = false, show(null)),
  perf: (reset = false) => { if (reset) { perfLog.work.length = 0; perfLog.gap.length = 0; perfLog.spikes.length = 0; return; } const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return +(b[Math.min(b.length - 1, Math.floor(b.length * p))] || 0).toFixed(2); };
    return { frames: perfLog.work.length, workAvg: +(perfLog.work.reduce((a, b) => a + b, 0) / Math.max(1, perfLog.work.length)).toFixed(2), work50: q(perfLog.work, .5), work95: q(perfLog.work, .95), workMax: q(perfLog.work, 1), gap50: q(perfLog.gap, .5), gap99: q(perfLog.gap, .99), gapMax: q(perfLog.gap, 1), over20: perfLog.gap.filter(g => g > 20).length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, programs: renderer.info.programs?.length, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, pixelRatio: renderer.getPixelRatio(), post: ctx.post?.stats(), spikes: perfLog.spikes }; },
  sim: (secs, input = {}) => { Object.assign(P, input); for (let i = 0; i < secs * 60; i++) tick(); return game.state(); },
});
