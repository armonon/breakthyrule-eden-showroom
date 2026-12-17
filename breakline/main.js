// BREAKLINE: round-based team elimination with a neutral flag. Original mode for Break Thy Rule.
// Rounds: everyone starts in a launch bay behind a light barrier, the pads throw both teams into the hall, one life
// each, shields do not come back. A round is won by wiping the other team or carrying the neutral flag (live after
// 25 s) onto their pad; at time the team with more left standing wins. First to five rounds.
// The player moves with the game's own movement (player-movement.js + parkour.js through expedition-controller.js:
// sprint, slide, vault and clamber), with this mode's kit on top: thrust, ground pound, a hover while aiming in the
// air and a sprinting shoulder charge. Bots press the same buttons through the same weapon code.
import { movementWorld, navGrid, rayBoxes, setBarrier, floorAt, TEAM, PAD_X, BOUNDS } from './arena.js?v=67161fc3532c';
import { WEAPONS, LOADOUT, PRESET, applyDamage, damageAt, makeFighter, arm, MEDALS } from './rules.js?v=67161fc3532c';
import { createFigure, gunMesh } from './fighters.js?v=67161fc3532c';
import { createBrain } from './bots.js?v=67161fc3532c';

import { createHooks } from './hooks.js?v=67161fc3532c';
import { install as installBodies } from './bodies.js?v=67161fc3532c';
import { install as installViewGuns } from './viewguns.js?v=67161fc3532c';
import { install as installMaps, mapId, mapLayout, buildMap, loadMap } from './maps.js?v=67161fc3532c';
import { install as installThermal } from './thermal.js?v=67161fc3532c';
import { install as installFeel } from './feel.js?v=67161fc3532c';

const THREE = window.THREE;
// The parts' shared context: filled in before anything is played (see docs/breakline/README.md).
const hooks = createHooks();
const ctx = window.breaklineCtx = { THREE, hooks, createFigure, gunMesh, sightBlocked: null, drawWorld: null };
const $ = id => document.getElementById(id);
const DT = 1 / 60;
const NAMES = ['ASH', 'VEGA', 'ORRIN', 'KESTREL', 'MARLO', 'JUNO', 'REYES', 'SABLE', 'NOVAK', 'IDRIS', 'PIKE', 'WREN'];
const SETTINGS_KEY = 'breakline-settings-v1';
const settings = Object.assign({ map: 'nuapple', difficulty: 'normal', size: 4, recharge: false, flag: true, sens: 1, fov: 78, volume: .8 }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

// ---------------------------------------------------------------- scene
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
function findHolds() { return [0, 1].map(t => { const s = TEAM[t].side, out = [];
  for (const b of L.boxes) { if (b.kind !== 'cover' || b.maxY < 1 || b.minY > 0) continue; const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2; if (cx * s < 1 || cx * s > 19) continue;
    const x = s > 0 ? b.maxX + .75 : b.minX - .75; if (nav.free(x, cz)) out.push([x, cz]); }
  return out.sort((a, b) => a[1] - b[1]); }); }
let holds = findHolds();

// The first-person weapon is drawn in its own little scene over the world.
const viewScene = new THREE.Scene(), viewCam = new THREE.PerspectiveCamera(60, 1, .01, 10);
viewScene.add(new THREE.HemisphereLight(0xffffff, 0x333333, 1.4)); const vl = new THREE.DirectionalLight(0xffffff, 1); vl.position.set(1, 2, 1); viewScene.add(vl);
const viewRig = new THREE.Group(); viewScene.add(viewRig);
const handMat = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .7 }), plateMat = new THREE.MeshStandardMaterial({ color: TEAM[0].color, roughness: .4, metalness: .3 });
let viewGun = null, viewKind = '';
const handR = new THREE.Mesh(new THREE.BoxGeometry(.042, .05, .1), handMat), handL = new THREE.Mesh(new THREE.BoxGeometry(.042, .042, .11), handMat);
const cuff = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .035), plateMat); handR.add(cuff); cuff.position.z = .06;
viewRig.add(handR, handL);
const viewGuns = new Map();
function setViewGun(kind) {
  if (kind === viewKind) return; viewKind = kind;
  if (viewGun) viewGun.visible = false; viewGun = null;
  if (viewGuns.has(kind)) { viewGun = viewGuns.get(kind); viewGun.visible = true; return; }
  if (kind === 'flag') { viewGun = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0xd8d4cb })); p.rotation.x = .9; p.position.set(0, .2, -.3); viewGun.add(p); }
  else if (kind) { viewGun = new THREE.Group(); const g = gunMesh(THREE, kind, .55); g.rotation.y = Math.PI; g.position.z = .04; viewGun.add(g); viewGun.userData.length = g.userData.length * .55; }
  if (viewGun) { viewRig.add(viewGun); viewGuns.set(kind, viewGun); }
}

// ---------------------------------------------------------------- the player's movement
window.parkourGrips = { grips: [], boxes: [] };
window.createExpeditionConstraints = ({ layout: lay }) => next => { const [a, b, c, d] = lay.bounds; next.x = Math.max(a, Math.min(b, next.x)); next.z = Math.max(c, Math.min(d, next.z)); return next; };
let controller = null;
function makeController() {
  try {
    const next = window.createExpeditionController({ T: THREE, world: movementWorld(L.boxes), layout: { spawn: [-25, 0], bounds: [BOUNDS.minX + .4, BOUNDS.maxX - .4, BOUNDS.minZ + .4, BOUNDS.maxZ - .4] }, character: { height: 180, shoulders: 1 }, worldRevision: 'breakline-' + L.id + '-1', momentumEnabled: true, effect: onEffect });
    // Arena pace: quicker than a stroll through the garden.
    next.motion.speed = sprint => sprint ? 7.1 : 4.6;
    return next;
  } catch (e) { console.error('[breakline] movement unavailable', e); return null; }
}
controller = makeController();

// ---------------------------------------------------------------- audio
let actx = null, master = null, bank = null, steps = null, noiseBuf = null;
function startAudio() {
  if (actx) { actx.resume?.(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  actx = new A(); master = actx.createGain(); master.gain.value = settings.volume; master.connect(actx.destination);
  try { bank = window.createCombatAudio?.({ camera, T: THREE }); bank?.load(actx, master); } catch { bank = null; }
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
function onEffect(e) {
  if (!steps) return;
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
const botWobble = { easy: .045, normal: .028, hard: .015 };
const sight = (ax, ay, az, bx, by, bz) => los(ax, ay, az, bx, by, bz) && !ctx.sightBlocked?.(ax, ay, az, bx, by, bz);
const game = { holds, settings, sight, fighters: [], pickups: [], flag: { live: false, x: 0, y: 0, z: 0, carrier: null, droppedAt: 0, mesh: null }, nav, los, round: 0, score: [0, 0], phase: 'menu', timer: 0, phaseT: 0, firstBlood: false, roundWins: [], killsBy: new Map() };
window.breakline = game;
game.liveFor = () => game.phase === 'live' ? (game.timeIn || 0) - (game.liveAt || 0) : 0;
let rules = { ...PRESET, recharge: settings.recharge };
const P = { look: { yaw: Math.PI / 2, pitch: 0 }, keys: new Set(), fireHeld: false, firePressed: false, aim: false, edges: 0, thrust: { cool: 0, t: 0, dx: 0, dz: 0 }, pound: null, hover: 0, charge: null, kick: 0, shake: 0, lastHurt: 0, hurtDirs: [], launched: null, spectate: 0, zoom: 1, bob: 0, recoilY: 0, meleeT: 0, swapT: 0, reloadShown: 0, interactHeld: 0, sprintBlock: 0, dead: false };

function los(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1;
  return rayBoxes(L.boxes, ax, ay, az, dx / d, dy / d, dz / d, d).t >= d - .05;
}

// Swaps the arena between matches: the old one's GPU memory is freed, and everything made from the layout is remade.
function setMap(id, chosen = false) {
  if (chosen) visitMap = null;
  id = mapId(id);
  if (id !== L.id) {
    clearAll(); arena.dispose();
    L = mapLayout(id); arena = buildMap(scene, L); nav = navGrid(L.boxes); holds = findHolds(); controller = makeController();
    Object.assign(game, { nav, holds }); Object.assign(ctx, { L, arena, nav }); warmed = false;
  }
  waitForMap(id);
}
// PLAY waits until the map has what it loads.
function waitForMap(id) {
  const play = $('play'); if (!controller) return;
  play.disabled = true;
  loadMap(id).catch(e => console.warn('[breakline] map scenery did not load', e)).then(() => { if (L.id !== id) return; arena.ready?.(renderer); play.disabled = false; game.mapReady = true; });
}

function newMatch() {
  setMap(visitMap || settings.map);
  for (const f of game.fighters) scene.remove(f.fig.root);
  game.fighters = []; game.score = [0, 0]; game.round = 0; game.roundWins = [];
  rules = { ...PRESET, recharge: settings.recharge };
  const n = Math.max(1, Math.min(4, settings.size | 0)); let k = 0;
  const names = [...NAMES].sort(() => Math.random() - .5);
  for (const team of [0, 1]) for (let i = 0; i < n; i++) {
    const me = team === 0 && i === 0;
    const f = makeFighter({ id: game.fighters.length, name: me ? 'YOU' : names[k++], team, bot: !me, rules });
    f.fig = ctx.createFigure(THREE, team, f); scene.add(f.fig.root); f.meleeCool = 0; f.slotIdx = i;
    if (f.bot) f.brain = createBrain(f, game);
    game.fighters.push(f);
  }
  game.me = game.fighters[0];
  hooks.emit('match');
  startRound();
  prewarm();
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
  try { renderer.compile(scene, camera); renderer.compile(viewScene, viewCam); } catch { }
  // One real draw too, so shadow programs and buffer uploads happen now rather than on the first frame of play.
  // Drawn once with culling off, so every mesh and shadow caster has its buffers on the GPU, not just what the camera sees.
  const culled = []; scene.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  try { renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); renderer.render(viewScene, viewCam); } catch { }
  for (const o of culled) o.frustumCulled = true; warmed = true;
  for (const o of undo) o.visible = false;
  setViewGun(game.me.weapons[0].kind);
}

function startRound() {
  game.round++; game.phase = 'intro'; game.phaseT = rules.introTime; game.timer = rules.roundTime; game.firstBlood = false;
  for (const b of L.barriers) setBarrier(b, true);
  // Pickups back on their pads; anything dropped last round is cleared.
  for (const p of game.pickups) scene.remove(p.mesh);
  game.pickups = L.pickups.map(p => makePickup(p.kind, p.x, p.y, p.z, null));
  resetFlag(false);
  for (const f of game.fighters) {
    const sp = L.spawns[f.team][f.slotIdx];
    Object.assign(f, { alive: true, shield: rules.shield, health: rules.health, x: sp.x, y: sp.y || 0, z: sp.z, yaw: sp.yaw, pitch: 0, vx: 0, vz: 0, vy: 0, flag: false, frags: rules.frag.count, roundKills: 0, multi: 0, multiAt: -9, launch: null, crouch: 0, meleeCool: 0, swing: 0, lastHurt: -99, hurtThisRound: false, firedAt: -9, killedBy: null });
    arm(f, LOADOUT); f.fig.revive(); f.fig.root.visible = true;
    if (f.brain) { f.brain.B.memory.clear(); f.brain.B.path = []; f.brain.B.goal = null; f.brain.B.target = null; }
  }
  const me = game.me; P.look.yaw = me.yaw; P.look.pitch = 0; P.dead = false; P.spectate = 0; P.pound = null; P.charge = null; P.thrust.cool = 0; P.thrust.t = 0;
  P.prevEye = null; controller?.reset({ x: me.x, z: me.z, y: me.y, yaw: me.yaw, nextTick: controller.tick });
  banner(`ROUND ${game.round}`, rules.recharge ? 'ONE LIFE · SHIELDS RECHARGE' : 'ONE LIFE · NO SHIELD RECHARGE', 2.6);
  hud.feed.innerHTML = '';
  hooks.emit('round', game.round);
}

const fragGeo = new THREE.SphereGeometry(.1, 12, 10), fragMat = new THREE.MeshStandardMaterial({ color: 0x3a4030, roughness: .5, emissive: 0xff8a2a, emissiveIntensity: .15 });
const padGeo = new THREE.RingGeometry(.35, .45, 24), padMats = [0xfff1d6, 0xffd27a].map(color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: .7 }));
function makePickup(kind, x, y, z, ammo) {
  const g = new THREE.Group();
  if (kind === 'frag') { for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(fragGeo, fragMat); s.position.x = i * .24 - .12; g.add(s); } }
  else { const m = ctx.gunMesh(THREE, kind, 1.2); m.rotation.y = Math.PI / 2; g.add(m); }
  const pad = new THREE.Mesh(padGeo, padMats[WEAPONS[kind]?.power ? 1 : 0]);
  pad.rotation.x = -Math.PI / 2; pad.position.y = -.38; g.add(pad);
  g.position.set(x, y + .45, z); scene.add(g);
  return { kind, x, y, z, ready: true, mesh: g, ammo, dropped: !!ammo };
}

function resetFlag(live) {
  const F = game.flag; F.live = live; F.carrier = null; F.x = 0; F.y = 0; F.z = 0; F.droppedAt = 0;
  if (!F.mesh) {
    const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0xd8d4cb, metalness: .5, roughness: .3 }));
    pole.position.y = 1.1; g.add(pole);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.8, .5, 8, 4), new THREE.MeshStandardMaterial({ color: 0xfff1d6, side: THREE.DoubleSide, emissive: 0xfff1d6, emissiveIntensity: .5 })); cloth.position.set(.42, 1.9, 0); g.add(cloth);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 12, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 6; g.add(beam);
    g.userData.cloth = cloth; F.mesh = g; scene.add(g);
  }
  F.mesh.visible = live;
}

// ---------------------------------------------------------------- weapons, shared by everyone
function eyeOf(f) { return f === game.me && controller && f.alive ? [controller.position.x, controller.position.y, controller.position.z] : [f.x, f.y + (f.crouch > .5 ? 1.15 : 1.62), f.z]; }
function dirOf(f) { const cp = Math.cos(f.pitch); return [Math.sin(f.yaw) * cp, Math.sin(f.pitch), Math.cos(f.yaw) * cp]; }
function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) { const px = ox - cx, py = oy - cy, pz = oz - cz, b = px * dx + py * dy + pz * dz, c = px * px + py * py + pz * pz - r * r, h = b * b - c; if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 0 ? t : Infinity; }
function rayCyl(ox, oy, oz, dx, dy, dz, cx, cz, r, y0, y1) {
  const px = ox - cx, pz = oz - cz, a = dx * dx + dz * dz; if (a < 1e-8) return Infinity;
  const b = 2 * (px * dx + pz * dz), c = px * px + pz * pz - r * r, h = b * b - 4 * a * c; if (h < 0) return Infinity;
  const t = (-b - Math.sqrt(h)) / (2 * a); if (t <= 0) return Infinity; const y = oy + dy * t; return y >= y0 && y <= y1 ? t : Infinity;
}
function hitFighter(o, ox, oy, oz, dx, dy, dz) {
  const cr = o.crouch > .5, headY = o.y + (cr ? 1.28 : 1.68);
  const th = raySphere(ox, oy, oz, dx, dy, dz, o.x, headY, o.z, .17), tb = rayCyl(ox, oy, oz, dx, dy, dz, o.x, o.z, .36, o.y + .05, o.y + (cr ? 1.15 : 1.52));
  return th < tb ? { t: th, head: true } : tb < Infinity ? { t: tb, head: false } : null;
}
function trace(f, dx, dy, dz, maxD, assist = 0) {
  const [ox, oy, oz] = eyeOf(f);
  const wall = rayBoxes(L.boxes, ox, oy, oz, dx, dy, dz, maxD);
  let best = null;
  for (const o of game.fighters) {
    if (o === f || !o.alive || o.team === f.team) continue;
    let h = hitFighter(o, ox, oy, oz, dx, dy, dz);
    if (!h && assist) {   // a touch of bullet magnetism for the player: a near miss on the body counts
      const tx = o.x - ox, ty = o.y + 1.1 - oy, tz = o.z - oz, d = Math.hypot(tx, ty, tz), along = tx * dx + ty * dy + tz * dz;
      if (d < 45 && along > 0 && Math.acos(Math.min(1, along / d)) < assist) h = { t: along, head: false };
    }
    if (h && h.t < wall.t && (!best || h.t < best.t)) best = { ...h, o };
  }
  return { ox, oy, oz, wall, best };
}

function fire(f, w) {
  const W = WEAPONS[w.kind], me = f === game.me;
  w.mag--; f.firedAt = f.clock;
  const spread = (me && P.aim ? W.adsSpread : (f.bot ? (W.adsSpread + W.spread) / 2 + botWobble[settings.difficulty] : W.spread)) + w.bloom;
  w.bloom = Math.min(W.bloom * 6, w.bloom + W.bloom);
  const [bx, by, bz] = dirOf(f), n = W.pellets || 1;
  const rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw);   // right vector
  let landed = false;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * spread;
    let dx = bx + rx * Math.cos(a) * r, dy = by + Math.sin(a) * r, dz = bz + rz * Math.cos(a) * r; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    const tr = trace(f, dx, dy, dz, W.range, me && !W.pellets ? .012 : 0);
    const end = tr.best ? tr.best.t : Math.min(tr.wall.t, W.range);
    const ex = tr.ox + dx * end, ey = tr.oy + dy * end, ez = tr.oz + dz * end;
    if (i < 4) { const m = me ? [tr.ox + bx * .6 + rx * .14, tr.oy - .12, tr.oz + bz * .6 + rz * .14] : f.fig.muzzle().toArray(); tracer(m[0], m[1], m[2], ex, ey, ez, TEAM[f.team].color === 0xff8a2a ? 0xffd2a0 : 0xbdf3ff); }
    if (tr.best) { damage(tr.best.o, damageAt(W, end), f, { head: tr.best.head, precision: W.precision, weapon: w.kind, dir: [dx, dz] }); landed = true; }
    else if (end < W.range) { burst(ex, ey, ez, 0xffe0b0, 5, 2.5, .05, .25); if (i === 0 && Math.random() < .25) snd('ricochet', ex, ey, ez, .35); }
  }
  const [mx, my, mz] = eyeOf(f);
  if (!me) muzzle(...f.fig.muzzle().toArray());
  snd(W.sound, mx, my, mz, me ? .8 : 1);
  hooks.emit('fire', f, w, W, landed);
  if (me) { P.kick += W.recoil; P.look.pitch = Math.min(1.3, P.look.pitch + W.recoil * .35); }
  if (W.pump && w.mag) setTimeout(() => snd(W.pump, f.x, f.y + 1, f.z, .7), 380);
}

function tickWeapon(f, dt, { held, pressed, reload, sprinting }) {
  const w = f.weapons[f.slot]; if (!w) return; const W = WEAPONS[w.kind];
  w.cool -= dt; w.burstCool -= dt; w.bloom = Math.max(0, w.bloom - dt * W.bloom * 8);
  if (w.reloading > 0) {
    w.reloading -= dt;
    if (w.reloading <= 0) {
      if (W.perShell) { if (w.reserve > 0 && w.mag < W.mag) { w.mag++; w.reserve--; if (w.mag < W.mag && w.reserve > 0) w.reloading = W.reload; } }
      else { const n = Math.min(W.mag - w.mag, w.reserve); w.mag += n; w.reserve -= n; }
    }
    if (pressed && W.perShell && w.mag > 0) w.reloading = 0;   // a shell reload can be cut short to shoot
    else return;
  }
  if ((reload || (w.mag === 0 && (held || pressed))) && w.mag < W.mag && w.reserve > 0 && w.reloading <= 0 && !w.burstLeft) { w.reloading = W.reload; snd(W.perShell ? 'shell-drop' : 'reload-mag', f.x, f.y + 1, f.z, .6); return; }
  if (w.burstLeft > 0) { if (w.burstCool <= 0 && w.mag > 0) { fire(f, w); w.burstLeft--; w.burstCool = W.burstGap; } if (!w.mag) w.burstLeft = 0; return; }
  if (sprinting || f.flag) return;
  if ((W.auto ? held : pressed) && w.cool <= 0 && w.mag > 0) {
    w.cool = W.rate;
    if (W.burst) { w.burstLeft = W.burst; w.burstCool = 0; fire(f, w); w.burstLeft--; w.burstCool = W.burstGap; }
    else fire(f, w);
  } else if (pressed && w.mag === 0 && w.reserve === 0) { if (f === game.me) tone(180, .06, 'square', .05); }
}

function damage(o, amount, by, { head = false, precision = false, weapon = '', dir = null, kill = false, kind = '' } = {}) {
  if (!o.alive || amount <= 0 && !kill) return;
  if (by && by.team === o.team && by !== o) return;   // no friendly fire
  const hadShield = o.shield > 0;
  const r = applyDamage(o, amount, { head, precision, kill });
  o.hurtThisRound = true; o.lastHurtBy = by;
  if (by) by.damage += amount;
  o.fig.hit(hadShield && !r.popped, { dir, head, amount, killed: r.killed });
  hooks.emit('hit', o, by, { amount, head, precision, weapon, dir, killed: r.killed, popped: r.popped, kind });
  if (r.popped) { burst(o.x, o.y + 1.2, o.z, TEAM[o.team].color, 26, 4, .07, .5); if (o === game.me || by === game.me) crackle(.2); }
  if (o === game.me) {
    P.lastHurt = performance.now(); P.shake = Math.max(P.shake, .25);
    if (by && by !== o) { const a = Math.atan2(by.x - o.x, by.z - o.z) - P.look.yaw; P.hurtDirs.push({ a, t: 1 }); }
    if (r.popped) { tone(880, .12, 'square', .06); setTimeout(() => tone(660, .14, 'square', .06), 140); }
    else snd(hadShield ? 'electric-zap' : 'bullet-hit-flesh', undefined, 0, 0, .35);
  }
  if (by === game.me && o !== by) { const kind = r.killed ? 'kill' : head && precision ? 'head' : 'hit'; if (kind !== 'hit' || !hitMarker.at || performance.now() - hitMarker.at > 40) hitMarker(kind); }
  if (r.killed) died(o, by, { head: r.head && precision, weapon, dir, kind });
}

function died(o, by, { head, weapon, dir, kind }) {
  o.alive = false; o.deaths++; o.killedBy = by;
  const fallBack = by ? ((o.x - by.x) * Math.sin(o.yaw) + (o.z - by.z) * Math.cos(o.yaw) < 0 ? 1 : -1) : 1;
  hooks.emit('died', o, by, { head, weapon, dir, kind });
  o.fig.kill(fallBack, { by, dir, head, weapon, kind }); o.fig.root.visible = true;
  snd(Math.random() < .5 ? 'death-m' : 'body-fall', o.x, o.y + 1, o.z, .8);
  // Drop the flag and the weapon in hand.
  if (o.flag) { o.flag = false; const F = game.flag; F.carrier = null; F.x = o.x; F.z = o.z; F.y = floorAt(L.boxes, o.x, o.z, o.y + .2); F.droppedAt = game.timeIn; if (by) medal(by, 'carrier'); announce('FLAG DROPPED'); }
  const w = o.weapons[o.slot]; if (w && (w.mag || w.reserve)) game.pickups.push(makePickup(w.kind, o.x + .3, floorAt(L.boxes, o.x, o.z, o.y + .2), o.z, { mag: w.mag, reserve: w.reserve }));
  if (by && by !== o) {
    by.kills++; by.roundKills++;
    if (!game.firstBlood) { game.firstBlood = true; medal(by, 'first'); }
    if (head) medal(by, 'head');
    if (kind === 'melee') medal(by, 'melee'); if (kind === 'back') medal(by, 'back'); if (kind === 'pound') medal(by, 'pound'); if (kind === 'charge') medal(by, 'charge'); if (kind === 'frag') medal(by, 'frag');
    if (weapon === 'halflight' && Math.hypot(o.x - by.x, o.z - by.z) > 25) medal(by, 'sniper');
    by.multi = by.clock - by.multiAt < 4 ? by.multi + 1 : 1; by.multiAt = by.clock;
    if (by.multi >= 2) medal(by, ['double', 'triple', 'quad', 'quad'][Math.min(3, by.multi - 2)]);
    if (by.roundKills === game.fighters.filter(x => x.team !== by.team).length && by.roundKills > 1) medal(by, 'ace');
  }
  feed(by, o, kind || weapon, head);
  if (o === game.me) { P.dead = true; P.deathAt = performance.now(); P.killer = by; banner('YOU ARE OUT', by ? `${by.name} · ${by.shield > 0 ? 'SHIELDS ' + Math.ceil(by.shield) : 'NO SHIELDS'} · ${Math.ceil(by.health)} HEALTH` : '', 2.2, 'dim'); }
  const left = [0, 1].map(t => game.fighters.filter(f => f.team === t && f.alive).length);
  if (left[0] === 1 && left[1] >= 1 && game.me.alive && game.me.team === 0) announce(`LAST ONE STANDING · 1 V ${left[1]}`);
}

function melee(f) {
  if (f.meleeCool > 0) return; f.meleeCool = rules.meleeRate; f.swing = 1;
  const [ox, oy, oz] = eyeOf(f), [dx, dy, dz] = dirOf(f);
  snd('whoosh-punch', f.x, f.y + 1.3, f.z, .7);
  let best = null, bd = 1e9;
  for (const o of game.fighters) {
    if (!o.alive || o.team === f.team) continue;
    const tx = o.x - ox, tz = o.z - oz, d = Math.hypot(tx, tz); if (d > rules.meleeRange + (f.flag ? .3 : 0)) continue;
    const ang = Math.acos(Math.max(-1, Math.min(1, (tx * dx + tz * dz) / (d * Math.hypot(dx, dz) || 1)))); if (ang > .75) continue;
    if (!los(ox, oy, oz, o.x, o.y + 1.1, o.z)) continue;
    if (d < bd) { bd = d; best = o; }
  }
  if (!best) return;
  // From behind is a kill; the flag is a heavy club.
  const back = Math.sin(best.yaw) * Math.sin(f.yaw) + Math.cos(best.yaw) * Math.cos(f.yaw) > .55;
  const kill = (rules.backKill && back) || f.flag;
  snd('punch-hit', best.x, best.y + 1.3, best.z, 1);
  damage(best, rules.melee, f, { kill, kind: back ? 'back' : 'melee', weapon: 'melee' });
  if (best.alive) { const k = 1.4 / (bd || 1); best.push = [(best.x - f.x) * k, (best.z - f.z) * k]; }
  if (f === game.me) P.shake = .3;
}

// Grenades: bounce off the blocks, then go off. Damage falls with distance and needs line of sight.
const nades = [], nadeGeo = new THREE.SphereGeometry(.09, 12, 10);
const nadePool = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(nadeGeo, new THREE.MeshStandardMaterial({ color: 0x3a4030, emissive: 0xff8a2a, emissiveIntensity: .6 })); m.position.y = PARK; scene.add(m); return m; });
function throwFrag(f, target = null) {
  if (f.frags <= 0 || !f.alive) return; f.frags--;
  const [ox, oy, oz] = eyeOf(f); let [dx, dy, dz] = dirOf(f);
  let speed = rules.frag.speed;
  if (target) { const tx = target[0] - ox, tz = target[2] - oz, d = Math.hypot(tx, tz); dx = tx / d; dz = tz / d; dy = .35; speed = Math.min(rules.frag.speed, Math.sqrt(d * 15 / Math.sin(2 * .5)) * .95); }
  const l = Math.hypot(dx, dy + .12, dz);
  const m = nadePool.find(n => !nades.some(x => x.m === n)) || nadePool[0]; m.material.emissive.setHex(TEAM[f.team].color);
  m.position.set(ox + dx * .5, oy - .1, oz + dz * .5);
  nades.push({ f, m, vx: dx / l * speed + f.vx * .3, vy: (dy + .12) / l * speed, vz: dz / l * speed + f.vz * .3, t: rules.frag.fuse, bounced: 0 });
  snd('grenade-pin', ox, oy, oz, .6); f.swing = .6;
}
function stepNades(dt) {
  for (let i = nades.length - 1; i >= 0; i--) {
    const n = nades[i], p = n.m.position; n.t -= dt; n.vy -= 15 * dt;
    const sx = n.vx * dt, sy = n.vy * dt, sz = n.vz * dt, d = Math.hypot(sx, sy, sz);
    if (d > 0) {
      const hit = rayBoxes(L.boxes, p.x, p.y, p.z, sx / d, sy / d, sz / d, d + .09);
      if (hit.t < d + .09) {
        // Reflect on the face we hit (the floor, or the box face nearest the contact).
        let nx = 0, ny = 0, nz = 0; const cx = p.x + sx / d * hit.t, cy = p.y + sy / d * hit.t, cz = p.z + sz / d * hit.t;
        if (hit.box === 'floor') ny = 1; else { const b = hit.box, ds = [[Math.abs(cx - b.minX), -1, 0, 0], [Math.abs(cx - b.maxX), 1, 0, 0], [Math.abs(cy - b.maxY), 0, 1, 0], [Math.abs(cy - b.minY), 0, -1, 0], [Math.abs(cz - b.minZ), 0, 0, -1], [Math.abs(cz - b.maxZ), 0, 0, 1]].sort((a, b) => a[0] - b[0])[0]; [, nx, ny, nz] = ds; }
        const dot = n.vx * nx + n.vy * ny + n.vz * nz; n.vx -= 2 * dot * nx; n.vy -= 2 * dot * ny; n.vz -= 2 * dot * nz;
        n.vx *= .55; n.vy *= .45; n.vz *= .55; if (Math.abs(n.vy) < .8 && ny) n.vy = 0;
        if (n.bounced++ < 4 && Math.abs(dot) > 2) snd('grenade-bounce', p.x, p.y, p.z, .5);
      } else p.set(p.x + sx, p.y + sy, p.z + sz);
    }
    if (p.y < .14 && n.vy <= .5) { p.y = Math.max(p.y, .09); if (n.vy < 0) n.vy = 0; const k = Math.exp(-dt * 5); n.vx *= k; n.vz *= k; }
    n.m.material.emissiveIntensity = (n.t * 6 % 1) < .5 ? 1.5 : .3;
    if (n.t <= 0) { const ax = p.x, ay = p.y, az = p.z; p.y = PARK; nades.splice(i, 1); explode(ax, ay + .1, az, n.f, rules.frag.dmg, rules.frag.radius, 'frag'); }
  }
}
function explode(x, y, z, by, max, radius, kind) {
  blast(x, y, z, radius * .7); snd('explosion', x, y, z, 1.2);
  hooks.emit('explode', x, y, z, { by, radius, kind });
  const me = game.me, md = Math.hypot(me.x - x, me.z - z); P.shake = Math.max(P.shake, Math.max(0, 1 - md / 18) * .9);
  for (const o of game.fighters) {
    if (!o.alive) continue; const d = Math.hypot(o.x - x, o.y + 1 - y, o.z - z); if (d > radius) continue;
    if (!los(x, y, z, o.x, o.y + 1, o.z) && !los(x, y, z, o.x, o.y + .3, o.z)) continue;
    if (o.team === by?.team && o !== by) continue;
    damage(o, max * (1 - (d / radius) ** 1.4), by, { kind, weapon: kind });
    if (o.alive) { const k = 3 * (1 - d / radius) / (d || 1); o.push = [(o.x - x) * k, (o.z - z) * k]; }
  }
}

// ---------------------------------------------------------------- the player's kit on top of the shared movement
function pushOut(px, pz, feet, R = .36) {
  for (const b of L.boxes) {
    if (b.kind === 'barrier' && !b.up) continue; if (b.maxY <= feet + .3 || b.minY > feet + 1.7) continue;
    const cx = Math.max(b.minX, Math.min(b.maxX, px)), cz = Math.max(b.minZ, Math.min(b.maxZ, pz)), dx = px - cx, dz = pz - cz, d = Math.hypot(dx, dz);
    if (d < R) { if (d > 1e-5) { px = cx + dx / d * R; pz = cz + dz / d * R; } else { const o = [[b.minX - R, pz, px - b.minX], [b.maxX + R, pz, b.maxX - px], [px, b.minZ - R, pz - b.minZ], [px, b.maxZ + R, b.maxZ - pz]].sort((a, c) => a[2] - c[2])[0]; px = o[0]; pz = o[1]; } }
  }
  return [Math.max(BOUNDS.minX + .4, Math.min(BOUNDS.maxX - .4, px)), Math.max(BOUNDS.minZ + .4, Math.min(BOUNDS.maxZ - .4, pz))];
}
function displace(dx, dz) {
  const c = controller, pose = c.readPose(); const [x, z] = pushOut(c.position.x + dx, c.position.z + dz, pose.y);
  const mx = x - c.position.x, mz = z - c.position.z; c.position.x = x; c.position.z = z; c.aim.x += mx; c.aim.z += mz;
}
function wishDir() {
  const k = P.keys, fw = (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0), st = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0);
  const y = P.look.yaw, fx = Math.sin(y), fz = Math.cos(y), rx = -Math.cos(y), rz = Math.sin(y);
  let dx = fx * fw + rx * st, dz = fz * fw + rz * st; const l = Math.hypot(dx, dz); if (l < .1) return [fx, fz]; return [dx / l, dz / l];
}

function playerTick() {
  const me = game.me, c = controller; if (!c) return;
  const pose0 = c.readPose(), m0 = c.motion.inspect(), floor0 = floorAt(L.boxes, pose0.x, pose0.z, pose0.y + .3);
  const airborne = m0.airborne, above = pose0.y - floor0;
  let edges = P.edges; P.edges = 0;
  // Ground pound: crouch high in the air.
  if (edges & 2 && airborne && above > 2 && !P.pound && !me.flag) { P.pound = { t: 0, slam: false }; edges &= ~2; tone(220, .4, 'sawtooth', .05, 2.2); }
  if (P.pound) {
    P.pound.t += DT;
    if (!P.pound.slam) { c.motion.set(Math.max(0, m0.height), 0); if (P.pound.t > .42) { P.pound.slam = true; c.motion.set(m0.height, -32); } }
    if (P.pound.slam && !c.motion.inspect().airborne) { const p = c.readPose(); P.pound = null; P.shake = .6; burst(p.x, p.y + .1, p.z, 0xfff1d6, 30, 6, .08, .5); snd('land-hard', p.x, p.y, p.z, 1.3); explodePound(p.x, p.y, p.z); }
  }
  // Hover: aiming while falling holds you up for a moment.
  if (airborne && P.aim && !P.pound && P.hover < 1.1 && m0.velocity < 0) { P.hover += DT; const h = c.motion.inspect(); c.motion.set(h.height, Math.max(h.velocity, -.5)); }
  if (!airborne) P.hover = 0;
  // Thrust: a short burst along where you push.
  P.thrust.cool -= DT;
  if (P.thrust.t > 0) { P.thrust.t -= DT; displace(P.thrust.dx * DT, P.thrust.dz * DT); if (airborne) { const h = c.motion.inspect(); c.motion.set(h.height, Math.max(h.velocity, 0)); } }
  // Shoulder charge.
  if (P.charge) {
    P.charge.t -= DT; displace(P.charge.dx * DT, P.charge.dz * DT);
    for (const o of game.fighters) if (o.alive && o.team !== me.team && Math.hypot(o.x - c.position.x, o.z - c.position.z) < 1.2) { snd('tackle', o.x, o.y + 1, o.z, 1); damage(o, rules.charge, me, { kind: 'charge', weapon: 'charge' }); if (o.alive) o.push = [P.charge.dx * .5, P.charge.dz * .5]; P.charge = null; P.shake = .45; break; }
    if (P.charge && P.charge.t <= 0) P.charge = null;
  }
  let held = 0; const k = P.keys;
  if (k.has('w')) held |= 1; if (k.has('s')) held |= 2; if (k.has('a')) held |= 4; if (k.has('d')) held |= 8;
  const sprintOK = !me.flag && P.sprintBlock <= 0 && !P.aim;
  if (k.has('shift') && sprintOK) held |= 16; if (k.has(' ')) held |= 32; if (k.has('c')) held |= 64;
  if (P.pound) edges &= ~2;
  let yaw = P.look.yaw % (Math.PI * 2); if (yaw > Math.PI) yaw -= Math.PI * 2; if (yaw < -Math.PI) yaw += Math.PI * 2; P.look.yaw = yaw;
  try { c.step({ heldMask: held, edges, yaw, pitch: Math.max(-1.3, Math.min(1.3, P.look.pitch)) }); } catch (e) { console.warn(e); }
  if (P.knock) { displace(P.knock[0] * DT, P.knock[1] * DT); P.knock[0] *= .9; P.knock[1] *= .9; if (Math.hypot(...P.knock) < .2) P.knock = null; }
  const p = c.readPose(), v = c.velocity;
  me.x = p.x; me.y = p.y; me.z = p.z; me.yaw = P.look.yaw; me.pitch = P.look.pitch; me.vx = v.x; me.vz = v.z;
  me.crouch = c.movement.crouchAmount ?? (p.movement === 'crouch' || p.movement === 'slide' ? 1 : 0);
  me.sprinting = (held & 16) && Math.hypot(v.x, v.z) > 5;
}
function explodePound(x, y, z) {
  const me = game.me;
  for (const o of game.fighters) { if (!o.alive || o.team === me.team) continue; const d = Math.hypot(o.x - x, o.z - z, (o.y - y) * 1.5); if (d < rules.poundRadius) damage(o, rules.pound * (1 - d / rules.poundRadius * .7), me, { kind: 'pound', weapon: 'pound' }); }
}

// ---------------------------------------------------------------- bots in the world
function botTick(f) {
  f.brain.think(DT);
  const B = f.brain.B; let vx = B.wantX, vz = B.wantZ;
  if (f.push) { vx += f.push[0] * 3; vz += f.push[1] * 3; f.push[0] *= .85; f.push[1] *= .85; if (Math.hypot(...f.push) < .1) f.push = null; }
  // Ease toward the wanted velocity: a little weight on the turn.
  f.vx += (vx - f.vx) * Math.min(1, DT * 9); f.vz += (vz - f.vz) * Math.min(1, DT * 9);
  let nx = f.x + f.vx * DT, nz = f.z + f.vz * DT;
  if (!nav.free(nx, nz)) { if (nav.free(nx, f.z)) nz = f.z; else if (nav.free(f.x, nz)) nx = f.x; else { nx = f.x; nz = f.z; f.vx *= .3; f.vz *= .3; } }
  const sol = pushOut(nx, nz, f.y); f.x = sol[0]; f.z = sol[1];
  // A bot's own small jump and crouch.
  if (f.wantJump && !f.vy && f.y <= .01) f.vy = 5.2;
  if (f.vy || f.y > 0) { f.vy -= 15 * DT; f.y = Math.max(0, f.y + f.vy * DT); if (f.y === 0) f.vy = 0; }
  f.crouch = f.wantCrouch ? 1 : Math.max(0, f.crouch - DT * 2);
  if (f.wantSlot !== undefined && f.wantSlot !== f.slot) { f.slot = f.wantSlot; f.weapons[f.slot].burstLeft = 0; } f.wantSlot = undefined;
  if (f.wantMelee) melee(f);
  if (f.wantFrag) throwFrag(f, f.wantFrag);
  tickWeapon(f, DT, { held: f.wantFire, pressed: f.wantFire, reload: f.wantReload, sprinting: false });
  // Weapons and grenades on the floor.
  // Swapping drops the old gun at its feet, so a bot takes one thing at a time and keeps a new gun for a while
  // (between two dropped guns it used to trade them back and forth for ever inside one tick).
  const near = game.pickups.find(p => p.ready && Math.hypot(p.x - f.x, p.z - f.z) < 1.1 && Math.abs(p.y - f.y) < 1 && (!p.dropped || f.clock > (f.swapAt || 0)));
  if (near) { const held = f.weapons[f.slot].kind; take(f, near); if (f.weapons[f.slot].kind !== held) f.swapAt = f.clock + 6; }
  // The flag.
  const F = game.flag; if (F.live && !F.carrier && Math.hypot(F.x - f.x, F.z - f.z) < 1.2 && Math.abs(F.y - f.y) < 1.2) grabFlag(f);
}

function take(f, p) {
  if (p.kind === 'frag') { if (f.frags >= rules.frag.max) return; f.frags = Math.min(rules.frag.max, f.frags + 2); }
  else {
    const W = WEAPONS[p.kind], have = f.weapons.find(w => w.kind === p.kind);
    if (have) { if (have.reserve >= W.reserve) return; have.reserve = Math.min(W.reserve * 1.5, have.reserve + (p.ammo ? p.ammo.mag + p.ammo.reserve : W.mag + W.reserve)); }
    else {
      if (f.bot && !W.power && !p.dropped) return;
      const slot = f.bot ? (f.weapons.findIndex(w => !WEAPONS[w.kind].power && w.kind !== 'warden') >= 0 ? f.weapons.findIndex(w => !WEAPONS[w.kind].power && w.kind !== 'warden') : f.slot) : f.slot;
      if (f.bot && WEAPONS[f.weapons[slot].kind].power) return;
      const old = f.weapons[slot];
      if (old && (old.mag || old.reserve)) game.pickups.push(makePickup(old.kind, f.x + .4, f.y, f.z + .3, { mag: old.mag, reserve: old.reserve }));
      f.weapons[slot] = { kind: p.kind, mag: p.ammo ? p.ammo.mag : W.mag, reserve: p.ammo ? p.ammo.reserve : W.reserve, cool: .3, reloading: 0, burstLeft: 0, burstCool: 0, bloom: 0 };
      f.slot = slot; old && (old.mag = 0);
    }
  }
  p.ready = false; scene.remove(p.mesh); snd('loot-pickup', p.x, p.y + .5, p.z, .6);
  if (f === game.me) toast(p.kind === 'frag' ? 'GRENADES' : WEAPONS[p.kind].name);
}
function grabFlag(f) { const F = game.flag; F.carrier = f; f.flag = true; f.weapons.forEach(w => w.burstLeft = 0); announce(`${TEAM[f.team].name} HAS THE FLAG`); snd('power-up', f.x, f.y + 1, f.z, .8); }
function dropFlag(f) { const F = game.flag; if (F.carrier !== f) return; f.flag = false; F.carrier = null; F.x = f.x + Math.sin(f.yaw) * .8; F.z = f.z + Math.cos(f.yaw) * .8; F.y = floorAt(L.boxes, F.x, F.z, f.y + .2); F.droppedAt = game.timeIn; }

// ---------------------------------------------------------------- the round
function launch(f, to) {
  const from = { x: f.x, y: f.y, z: f.z };
  f.launch = { t: 0, dur: 1.15, from, to };
  snd('rocket-launch', f.x, 1, f.z, .5);
}
function stepLaunch(f, dt) {
  const L2 = f.launch; L2.t += dt; const k = Math.min(1, L2.t / L2.dur);
  f.x = L2.from.x + (L2.to.x - L2.from.x) * k; f.z = L2.from.z + (L2.to.z - L2.from.z) * k; f.y = L2.from.y * (1 - k) + Math.sin(k * Math.PI) * 4.2;
  f.vx = (L2.to.x - L2.from.x) / L2.dur; f.vz = (L2.to.z - L2.from.z) / L2.dur;
  if (k >= 1) { f.launch = null; f.y = 0; if (f === game.me) controller.reset({ x: f.x, z: f.z, y: 0, yaw: P.look.yaw, nextTick: controller.tick }); }
}

// Where everything was before this tick, so frames between ticks can be drawn in between (no 60 Hz stepping on a
// faster screen, no doubled or skipped steps when a frame lands just before or after a tick).
function tick() {
  if (game.phase === 'over' || game.phase === 'menu') return;   // a finished match never ticks on
  for (const f of game.fighters) { f.px = f.x; f.py = f.y; f.pz = f.z; f.pyaw = f.yaw; }
  if (controller) { const c = controller.position; P.prevEye = P.prevEye || [0, 0, 0]; P.prevEye[0] = c.x; P.prevEye[1] = c.y; P.prevEye[2] = c.z; }
  tickInner(); stepFx(DT); hooks.emit('tick', DT);
}
function tickInner() {
  game.timeIn = (game.timeIn || 0) + DT;
  for (const f of game.fighters) { f.clock += DT; f.meleeCool -= DT; f.swing = Math.max(0, f.swing - DT * 3); }
  if (game.phase === 'intro') {
    const before = Math.ceil(game.phaseT); game.phaseT -= DT; const now = Math.ceil(game.phaseT);
    if (now !== before && now > 0 && now <= 3) { snd('countdown-beep', undefined, 0, 0, .7); tone(660, .12, 'sine', .08); }
    if (game.me.alive && controller) playerTick();
    if (game.phaseT <= 0) {
      game.phase = 'live'; game.liveAt = game.timeIn; snd('countdown-go', undefined, 0, 0, .8); tone(990, .3, 'sine', .1);
      for (const b of L.barriers) setBarrier(b, false);
      for (const f of game.fighters) { const pad = L.spawns[f.team][f.slotIdx], to = L.landings[f.team][f.slotIdx]; if (f === game.me) { f.x = controller.position.x; f.z = controller.position.z; } if (Math.abs(f.x - pad.x) < 1.2 && Math.abs(f.z - pad.z) < 1.2 || f.bot) { if (f.bot) { f.x = pad.x; f.z = pad.z; } launch(f, to); } }
      announce('GO'); hooks.emit('go');
    }
    return;
  }
  if (game.phase === 'live') {
    game.timer -= DT;
    const flagLive = settings.flag && rules.roundTime - game.timer >= rules.flagAt;
    if (flagLive && !game.flag.live) { resetFlag(true); announce('THE FLAG IS LIVE'); snd('quest-new', undefined, 0, 0, .7); }
    for (const f of game.fighters) {
      if (!f.alive) continue;
      if (f.launch) { stepLaunch(f, DT); continue; }
      if (f === game.me) {
        playerTick();
        if (P.interactHeld === 1) {
          const near = game.pickups.filter(p => p.ready && Math.hypot(p.x - f.x, p.z - f.z) < 1.6 && Math.abs(p.y - f.y) < 1.4).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0];
          const F = game.flag;
          if (F.live && !F.carrier && Math.hypot(F.x - f.x, F.z - f.z) < 1.6) grabFlag(f); else if (f.flag) dropFlag(f); else if (near) take(f, near);
        }
        if (P.interactHeld) P.interactHeld++;
        for (const p of game.pickups) if (p.ready && p.kind === 'frag' && Math.hypot(p.x - f.x, p.z - f.z) < 1 && Math.abs(p.y - f.y) < 1) take(f, p);
        const reloadPressed = P.reloadPressed; P.reloadPressed = false;
        const pressed = P.firePressed; P.firePressed = false;
        if ((pressed || P.fireHeld) && me().sprinting) P.sprintBlock = .35;
        P.sprintBlock -= DT;
        if (P.meleePressed) { P.meleePressed = false; if (f.sprinting && !P.charge && !f.flag) { const [dx, dz] = [Math.sin(P.look.yaw), Math.cos(P.look.yaw)]; P.charge = { t: .28, dx: dx * 11, dz: dz * 11 }; f.meleeCool = 1.1; f.swing = 1; snd('whoosh-axe', f.x, f.y + 1, f.z, .8); } else melee(f); }
        if (P.fragPressed) { P.fragPressed = false; if (!f.flag) throwFrag(f); }
        if (P.thrustPressed) { P.thrustPressed = false; if (P.thrust.cool <= 0 && !f.flag) { const [dx, dz] = wishDir(); P.thrust = { cool: 2.4, t: .2, dx: dx * 17, dz: dz * 17 }; snd('whoosh-punch', f.x, f.y + 1, f.z, .6, .7); tone(140, .25, 'sawtooth', .04, .5); P.kick -= .01; } }
        tickWeapon(f, DT, { held: P.fireHeld, pressed, reload: reloadPressed, sprinting: f.sprinting && !P.fireHeld });
      } else botTick(f);
      // Shields that come back, if the round is set up that way.
      if (rules.recharge && f.alive && f.clock - f.lastHurt > rules.rechargeDelay && f.shield < rules.shield) { if (f.shield <= 0 && f === game.me) tone(520, .5, 'sine', .05, 1.8); f.shield = Math.min(rules.shield, f.shield + rules.shield / rules.rechargeTime * DT); }
    }
    stepNades(DT);
    // The flag: carried, dropped (and back to the centre if left alone), or captured.
    const F = game.flag;
    if (F.live) {
      if (F.carrier) { const c = F.carrier; F.x = c.x; F.y = c.y; F.z = c.z; if (Math.hypot(c.x - TEAM[1 - c.team].side * PAD_X, c.z) < 1.9 && c.y < 1) { c.caps++; medal(c, 'flag'); endRound(c.team, `${TEAM[c.team].name} CARRIED THE FLAG HOME`); return; } }
      else if (F.droppedAt && game.timeIn - F.droppedAt > rules.flagReturn) { resetFlag(true); announce('THE FLAG HAS RESET'); }
    }
    const left = [0, 1].map(t => game.fighters.filter(f => f.team === t && f.alive).length);
    if (!left[0] || !left[1]) { const w = left[0] ? 0 : left[1] ? 1 : -1; endRound(w, w < 0 ? 'NOBODY LEFT STANDING' : `${TEAM[1 - w].name} ELIMINATED`); return; }
    if (game.timer <= 0) {
      const hp = t => game.fighters.filter(f => f.team === t && f.alive).reduce((s, f) => s + f.shield + f.health, 0);
      const w = left[0] !== left[1] ? (left[0] > left[1] ? 0 : 1) : hp(0) !== hp(1) ? (hp(0) > hp(1) ? 0 : 1) : -1;
      endRound(w, w < 0 ? 'TIME · A DRAW' : `TIME · ${TEAM[w].name} HAD ${left[w] !== left[1 - w] ? 'MORE STANDING' : 'MORE LEFT IN THEM'}`); return;
    }
    return;
  }
  if (game.phase === 'end') {
    game.phaseT -= DT;
    for (const f of game.fighters) if (f.alive && f.bot) { f.brain.B.wantX *= .9; f.brain.B.wantZ *= .9; }
    if (game.me.alive && controller) playerTick();
    if (game.phaseT <= 0) { if (game.score[0] >= rules.toWin || game.score[1] >= rules.toWin) matchOver(); else startRound(); }
  }
}
const me = () => game.me;

function endRound(winner, why) {
  game.phase = 'end'; game.phaseT = rules.endTime;
  if (winner >= 0) game.score[winner]++;
  game.roundWins.push(winner);
  hooks.emit('roundEnd', winner, why);
  const mine = winner === game.me.team;
  if (mine) {
    const myLeft = game.fighters.filter(f => f.team === winner && f.alive);
    if (myLeft.length === 1 && myLeft[0] === game.me) medal(game.me, 'clutch');
    if (game.me.alive && !game.me.hurtThisRound) medal(game.me, 'clean');
  }
  banner(winner < 0 ? 'ROUND DRAWN' : mine ? 'ROUND WON' : 'ROUND LOST', why, rules.endTime - .3, winner < 0 ? 'dim' : mine ? 'win' : 'lose');
  snd(winner < 0 ? 'ui-error' : mine ? 'quest-complete' : 'vice-stinger-fail', undefined, 0, 0, .8);
}

function matchOver() {
  game.phase = 'over'; document.exitPointerLock?.();
  const won = game.score[game.me.team] > game.score[1 - game.me.team];
  hooks.emit('matchEnd', won);
  snd(won ? 'victory' : 'defeat', undefined, 0, 0, .9);
  $('over-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('over-title').className = won ? 'win' : 'lose';
  $('over-score').textContent = `${game.score[0]} – ${game.score[1]}`;
  $('over-board').innerHTML = boardHTML();
  show('over');
}

// ---------------------------------------------------------------- HUD
const hud = { feed: $('feed'), medals: $('medals'), banner: $('banner'), toast: $('toast'), ret: $('reticle'), hit: $('hitmark'), shield: $('shield-fill'), health: $('health-fill'), wname: $('w-name'), wammo: $('w-ammo'), wres: $('w-res'), w2: $('w-second'), frags: $('frags'), timer: $('timer'), round: $('round'), sc0: $('score0'), sc1: $('score1'), alive0: $('alive0'), alive1: $('alive1'), flagMark: $('flagmark'), padMark: $('padmark'), dirs: $('dirs'), thrust: $('thrust'), scope: $('scope'), spec: $('spectate'), board: $('board'), prompt: $('prompt'), flash: $('flash'), reload: $('reload') };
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
  const icon = { warden: 'WARDEN', stinger: 'STINGER', lancer: 'LANCER', breach: 'BREACH', halflight: 'HALFLIGHT', melee: 'MELEE', back: 'BACKSTAB', pound: 'SLAM', charge: 'CHARGE', frag: 'FRAG' }[how] || how.toUpperCase();
  const d = document.createElement('div');
  d.innerHTML = (by && by !== o ? `<b style="color:${TEAM[by.team].css}">${by.name}</b> ` : '') + `<em>${icon}${head ? ' ◉' : ''}</em> <b style="color:${TEAM[o.team].css}">${o.name}</b>`;
  hud.feed.prepend(d); while (hud.feed.children.length > 5) hud.feed.lastChild.remove(); setTimeout(() => d.remove(), 6000);
}
// Hit markers as in the main game: restart the pop each time; the sound tells head and kill apart too.
function hitMarker(kind = 'hit') {
  hitMarker.at = performance.now(); const el = hud.hit; el.className = kind; void el.offsetWidth; el.className = kind + ' show';
  if (kind === 'kill') { tone(620, .09, 'triangle', .07, .7); tone(1240, .12, 'sine', .05); }
  else if (kind === 'head') { tone(1500, .05, 'triangle', .06); snd('bullet-hit-flesh', undefined, 0, 0, .15); }
  else { snd('bullet-hit-flesh', undefined, 0, 0, .12); tone(1800, .03, 'square', .025); }
}
function boardHTML() {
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
function drawHud(dt) {
  const f = game.me, w = f.weapons[f.slot];
  const sh = f.shield / rules.shield, hp = f.health / rules.health;
  put(hud.shield, 'transform', `scaleX(${sh.toFixed(3)})`); put(hud.health, 'transform', `scaleX(${hp.toFixed(3)})`);
  const out = f.alive && f.shield <= 0; if (document.body.classList.contains('shield-out') !== out) document.body.classList.toggle('shield-out', out);
  put(hud.health.parentElement, 'class', hp < .5 ? 'bar health low' : 'bar health');
  if (w) {
    const W = WEAPONS[w.kind];
    put(hud.wname, 'text', f.flag ? 'FLAG' : W.name); put(hud.wammo, 'text', f.flag ? '—' : String(w.mag)); put(hud.wres, 'text', f.flag ? '' : String(w.reserve));
    put(hud.wammo, 'class', !f.flag && w.mag <= W.mag * .25 ? 'low' : '');
    const o = f.weapons[1 - f.slot]; put(hud.w2, 'text', o ? `${WEAPONS[o.kind].name}  ${o.mag}/${o.reserve}` : '');
    // The gap is the weapon's real cone on screen right now (hip or sights, plus bloom), as the main game draws it.
    const cone = (P.aim ? W.adsSpread : W.spread) + w.bloom, px = Math.tan(cone) / Math.tan(camera.fov * Math.PI / 360) * innerHeight / 2;
    const shape = f.flag || (W.reticle === 'sniper' && !P.aim) ? 'dot' : W.pellets ? 'ring' : '';
    put(hud.ret, 'class', [shape, P.aim && !f.flag ? 'ads' : '', aimOnEnemy() ? 'on' : '', P.aim && W.zoom >= 4 && !f.flag ? 'hide' : ''].filter(Boolean).join(' '));
    put(hud.ret, '--gap', Math.max(shape === 'ring' ? 10 : 3, Math.min(90, px + (P.aim ? 1 : 3))).toFixed(0) + 'px');
    put(hud.reload, 'opacity', w.reloading > 0 ? '1' : '0');
    put(hud.scope, 'class', P.aim && W.zoom >= 4 && !f.flag && f.alive ? 'on' : '');
  }
  put(hud.frags, 'text', '◆'.repeat(f.frags) + '◇'.repeat(Math.max(0, rules.frag.max - f.frags)));
  put(hud.thrust, '--k', Math.max(0, Math.min(1, 1 - P.thrust.cool / 2.4)).toFixed(2));
  put(hud.timer, 'text', game.phase === 'intro' ? String(Math.max(1, Math.ceil(game.phaseT))) : fmt(game.timer));
  put(hud.timer, 'class', game.phase === 'live' && game.timer < 20 ? 'urgent' : '');
  put(hud.round, 'text', `ROUND ${game.round}`);
  const pips = n => Array.from({ length: rules.toWin }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
  put(hud.sc0, 'html', pips(game.score[0])); put(hud.sc1, 'html', pips(game.score[1]));
  let a0 = '', a1 = '';
  for (const x of game.fighters) { const c = `<i class="${x.alive ? 'on' : ''}${x === f ? ' me' : ''}${x.flag ? ' flag' : ''}"></i>`; if (x.team === 0) a0 += c; else a1 += c; }
  put(hud.alive0, 'html', a0); put(hud.alive1, 'html', a1);
  // Flag and pad waypoints.
  const F = game.flag, showFlag = F.live && game.phase === 'live' && F.carrier !== f;
  put(hud.flagMark, 'display', showFlag ? 'block' : 'none');
  if (showFlag) { const d = Math.hypot(F.x - f.x, F.z - f.z); place(hud.flagMark, F.x, F.y + 2.6, F.z, F.carrier ? (F.carrier.team === f.team ? 'ESCORT' : 'KILL') + ` ${d | 0}m` : `${d | 0}m`); put(hud.flagMark, 'class', 'mark' + (F.carrier ? ' t' + F.carrier.team : '')); }
  put(hud.padMark, 'display', f.flag ? 'block' : 'none');
  if (f.flag) place(hud.padMark, TEAM[1 - f.team].side * PAD_X, 1, 0, `CAPTURE ${Math.hypot(TEAM[1 - f.team].side * PAD_X - f.x, f.z) | 0}m`);
  // Damage direction arcs.
  if (P.hurtDirs.length || hurtWas) {
    hud.dirs.innerHTML = P.hurtDirs.map(h => `<i style="transform:rotate(${(-(h.a) * 180 / Math.PI).toFixed(0)}deg);opacity:${h.t.toFixed(2)}"></i>`).join('');
    P.hurtDirs = P.hurtDirs.filter(h => (h.t -= dt * .9) > 0); hurtWas = P.hurtDirs.length > 0 || !!hud.dirs.firstChild;
  }
  const hurt = Math.max(0, 1 - (performance.now() - P.lastHurt) / 450); put(hud.flash, 'opacity', (hurt * (f.shield > 0 ? .25 : .45)).toFixed(2));
  put(hud.flash, 'class', f.shield > 0 ? 'shield' : 'hurt');
  // What E would do here.
  let prompt = '';
  if (f.alive && game.phase === 'live') {
    if (f.flag) prompt = '<kbd>E</kbd> DROP FLAG';
    else if (F.live && !F.carrier && Math.hypot(F.x - f.x, F.z - f.z) < 1.6) prompt = '<kbd>E</kbd> TAKE THE FLAG';
    else { const near = game.pickups.find(p => p.ready && p.kind !== 'frag' && Math.hypot(p.x - f.x, p.z - f.z) < 1.6 && Math.abs(p.y - f.y) < 1.4); if (near) prompt = `<kbd>E</kbd> ${f.weapons.some(w2 => w2.kind === near.kind) ? 'AMMO · ' : 'SWAP FOR '}${WEAPONS[near.kind].name}`; }
  }
  put(hud.prompt, 'html', prompt); put(hud.prompt, 'opacity', prompt ? '1' : '0');
  const board = P.keys.has('tab') && game.phase !== 'menu';
  put(hud.board, 'display', board ? 'flex' : 'none'); if (board) put(hud.board, 'html', boardHTML());
}
function aimOnEnemy() {
  const f = game.me; if (!f.alive) return false; const w = f.weapons[f.slot]; if (!w) return false;
  const [dx, dy, dz] = dirOf(f); const tr = trace(f, dx, dy, dz, WEAPONS[w.kind].range, .02); return !!tr.best;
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
const Q = { base: Math.min(devicePixelRatio, 1.75), ratio: Math.min(devicePixelRatio, 1.75), refresh: 16.7, gaps: [], good: 0, bad: 0, at: 0 };
Q.floor = Math.min(Q.base, Math.max(.8, devicePixelRatio >= 2 ? 1 : .8));
function adapt(now, gap) {
  if (paused || document.hidden || gap > 120 || game.phase === 'menu') { Q.gaps.length = 0; return; }
  Q.gaps.push(gap); if (Q.gaps.length < 90) return;
  const sorted = [...Q.gaps].sort((a, b) => a - b); Q.gaps.length = 0;
  Q.refresh = Math.min(Q.refresh * 1.02, Math.max(6, sorted[Math.floor(sorted.length * .2)]));   // drifts up only slowly
  const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  if (now - Q.at < 3000) return;
  if (avg > Q.refresh * 1.12 && Q.ratio > Q.floor) { if (++Q.bad >= 2) { Q.ratio = Math.max(Q.floor, Q.ratio * .85); Q.good = Q.bad = 0; Q.at = now; resize(); perfLog.spikes.push({ resize: Q.ratio }); } }
  else if (avg < Q.refresh * 1.03 && Q.ratio < Q.base) { Q.bad = 0; if (++Q.good >= 4) { Q.ratio = Math.min(Q.base, Q.ratio * 1.1); Q.good = 0; Q.at = now; resize(); } }
  else Q.good = Q.bad = 0;
}
function frameBody(now) {
  renderer.info.reset();
  if (perfLog.gap.length) adapt(now, perfLog.gap[perfLog.gap.length - 1]);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  pollPad(dt);
  const t0 = performance.now();
  if (!paused && game.phase !== 'menu' && game.phase !== 'over') { acc += dt; let n = 0; while (acc >= DT && n++ < 6) { tick(); acc -= DT; } if (n >= 6) acc = 0; }
  const t1 = performance.now();
  if (paused || game.phase === 'menu' || game.phase === 'over') stepFx(dt);
  // Bodies.
  const alpha = paused ? 1 : Math.min(1, acc / DT);
  for (const f of game.fighters) {
    const jump = f.px === undefined || Math.abs(f.x - f.px) + Math.abs(f.z - f.pz) > 2.5, k = jump ? 1 : alpha;
    let dy = f.yaw - (f.pyaw ?? f.yaw); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    f.fig.root.position.set(f.px + (f.x - f.px) * k || f.x, f.py + (f.y - f.py) * k || f.y, f.pz + (f.z - f.pz) * k || f.z); f.fig.root.rotation.y = f.yaw - dy * (1 - k);
    const sp = Math.hypot(f.vx, f.vz), side = -(f.vx * Math.cos(f.yaw) - f.vz * Math.sin(f.yaw)) / 6;
    f.fig.setGun(f.flag ? 'flag' : f.weapons[f.slot]?.kind);
    if (f.alive) f.fig.update(dt, { speed: f.launch ? 0 : sp, crouch: f.crouch, pitch: f.pitch, swing: f.swing, air: f.launch || f.bot && f.y - floorAt(L.boxes, f.x, f.z, f.y + .3) > .3 ? 1 : 0, strafe: side });
    else f.fig.update(dt);
    f.fig.root.visible = f !== game.me || !f.alive || !!f.launch;
  }
  // The flag on the floor waves; carried, it rides on the carrier's figure.
  const F = game.flag; if (F.mesh) { F.mesh.visible = F.live && !F.carrier; F.mesh.position.set(F.x, F.y, F.z); const cl = F.mesh.userData.cloth; cl.rotation.y = Math.sin(now / 300) * .3; }
  for (const p of game.pickups) if (p.ready) { p.mesh.rotation.y += dt * 1.2; p.mesh.position.y = p.y + .45 + Math.sin(now / 500 + p.x) * .05; }
  for (const [i, pd] of arena.pads.entries()) pd.disc.material.opacity = .1 + (game.flag.carrier && game.flag.carrier.team !== i ? .2 + Math.sin(now / 150) * .1 : 0);
  placeCamera(dt, now, alpha);
  hooks.emit('frame', dt, now, alpha);
  const t2 = performance.now(); renderer.clear(); if (ctx.drawWorld) ctx.drawWorld(); else renderer.render(scene, camera);
  if (showViewModel()) { renderer.clearDepth(); renderer.render(viewScene, viewCam); }
  const t3 = performance.now(); if (game.phase !== 'menu') drawHud(dt);
  const t4 = performance.now(); if (t4 - t0 > 12) { perfLog.spikes.push({ at: game.timeIn | 0, phase: game.phase, sim: +(t1 - t0).toFixed(1), pose: +(t2 - t1).toFixed(1), draw: +(t3 - t2).toFixed(1), hud: +(t4 - t3).toFixed(1), programs: renderer.info.programs?.length }); if (perfLog.spikes.length > 20) perfLog.spikes.shift(); }
}
function showViewModel() { const f = game.me; return f.alive && !f.launch && game.phase !== 'menu' && !(P.aim && WEAPONS[f.weapons[f.slot]?.kind]?.zoom >= 4 && !f.flag); }

function placeCamera(dt, now, alpha = 1) {
  const f = game.me;
  P.kick *= Math.exp(-dt * 12); P.shake *= Math.exp(-dt * 5);
  const sh = P.shake * .06, jx = (Math.random() - .5) * sh, jy = (Math.random() - .5) * sh;
  let fov = settings.fov;
  if (game.phase === 'menu') { const a = now / 9000; camera.position.set(Math.sin(a) * 20, 9, Math.cos(a) * 13); camera.lookAt(0, 1, 0); camera.fov = 60; camera.updateProjectionMatrix(); return; }
  if (f.alive) {
    let ex, ey, ez;
    if (f.launch) { ex = f.x; ey = f.y + 1.62; ez = f.z; }
    else { const c = controller.position, e = P.prevEye, far = !e || Math.abs(c.x - e[0]) + Math.abs(c.z - e[2]) > 2.5, k = far ? 1 : alpha; ex = far ? c.x : e[0] + (c.x - e[0]) * k; ey = far ? c.y : e[1] + (c.y - e[1]) * k; ez = far ? c.z : e[2] + (c.z - e[2]) * k; }
    camera.position.set(ex, ey, ez);
    const y = P.look.yaw, p = P.look.pitch + P.kick + jy;
    camera.lookAt(ex + Math.sin(y + jx) * Math.cos(p), ey + Math.sin(p), ez + Math.cos(y + jx) * Math.cos(p));
    const W = WEAPONS[f.weapons[f.slot]?.kind];
    const sprint = f.sprinting ? 1 : 0;
    P.zoom += ((P.aim && W && !f.flag ? W.zoom : 1) - P.zoom) * Math.min(1, dt * 16);
    fov = 2 * Math.atan(Math.tan(settings.fov * Math.PI / 360) / P.zoom) * 180 / Math.PI + sprint * 6;
    // The gun in hand: bob with the stride, kick with each shot, dip to reload, swing to melee.
    const sp = Math.hypot(f.vx, f.vz); P.bob += dt * sp * 1.9;
    const w = f.weapons[f.slot], reloading = w?.reloading > 0 ? 1 : 0;
    setViewGun(f.flag ? 'flag' : w?.kind);
    const ads = P.aim && !f.flag ? 1 : 0, bobA = Math.min(1, sp / 6) * (ads ? .25 : 1);
    viewRig.position.set(.2 * (1 - ads) + Math.cos(P.bob) * .012 * bobA, -.19 + ads * .085 + Math.abs(Math.sin(P.bob)) * .012 * bobA - reloading * .1 - sprint * .04, -.5 + P.kick * 1.4 + Math.sin(f.swing * Math.PI) * -.2);
    viewRig.rotation.set(-reloading * .6 + P.kick * 3 + sprint * -.25, sprint * .5 + Math.sin(f.swing * Math.PI) * .7, sprint * .3);
    handR.position.set(0, -.07, -.01); handL.position.set(-.012, -.055, -(viewGun?.userData.length || .3) * .55);
  } else {
    // Out: watch the killer for a moment, then a team mate.
    const mates = game.fighters.filter(o => o.team === f.team && o.alive);
    const since = (performance.now() - (P.deathAt || 0)) / 1000;
    const subject = since < 2 && P.killer?.alive ? P.killer : mates[P.spectate % Math.max(1, mates.length)] || game.fighters.find(o => o.alive) || f;
    const back = 3.6, tx = subject.x - Math.sin(subject.yaw) * back, tz = subject.z - Math.cos(subject.yaw) * back;
    const [cx, cz] = pushOut(tx, tz, 1.2, .2);
    camera.position.lerp(tmpV.set(cx, subject.y + 2.3, cz), Math.min(1, dt * 6)); camera.lookAt(subject.x, subject.y + 1.4, subject.z);
    put(hud.spec, 'text', game.phase === 'live' ? `WATCHING ${subject.name}${subject === P.killer ? ' · YOUR KILLER' : ''}${mates.length > 1 ? ' · CLICK FOR NEXT' : ''}` : ''); put(hud.spec, 'opacity', game.phase === 'live' ? '1' : '0');
    fov = settings.fov;
  }
  if (f.alive) put(hud.spec, 'opacity', '0');
  if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

function resize() { renderer.setPixelRatio(Q.ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = viewCam.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); viewCam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- input
const canvas = $('view');
const keyName = e => e.key === ' ' ? ' ' : e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
addEventListener('keydown', e => {
  if (game.phase === 'menu' || game.phase === 'over') return;
  const k = keyName(e); if (k === 'tab' || k === ' ') e.preventDefault();
  if (k === 'control') { if (!P.keys.has('c')) P.edges |= 2; P.keys.add('c'); return; }
  if (e.repeat) return;
  if (k === ' ') P.edges |= 1; if (k === 'c') P.edges |= 2;
  if (k === 'q') P.thrustPressed = true; if (k === 'f' || k === 'v') P.meleePressed = true; if (k === 'g') P.fragPressed = true; if (k === 'r') P.reloadPressed = true;
  if (k === 'e') P.interactHeld = 1;
  if ((k === '1' || k === '2' || k === 'y') && !game.me.flag) swap(k === '1' ? 0 : k === '2' ? 1 : 1 - game.me.slot);
  if (k === 'shift' && P.keys.has('shift')) return;
  P.keys.add(k);
});
addEventListener('keyup', e => { const k = keyName(e); if (k === 'control') { P.keys.delete('c'); return; } P.keys.delete(k); if (k === 'e') P.interactHeld = 0; });
function swap(i) { const f = game.me; if (!f.weapons[i] || i === f.slot) return; f.weapons[f.slot].reloading = 0; f.weapons[f.slot].burstLeft = 0; f.slot = i; f.weapons[i].cool = Math.max(f.weapons[i].cool, .35); snd('weapon-switch', undefined, 0, 0, .5); }
addEventListener('wheel', e => { if (!paused && game.me?.alive && !game.me.flag) swap(1 - game.me.slot); }, { passive: true });
canvas.addEventListener('mousedown', e => {
  if (paused) return;
  if (!game.me.alive && e.button === 0) { P.spectate++; return; }
  if (e.button === 0) { P.fireHeld = true; P.firePressed = true; } if (e.button === 2) P.aim = true; if (e.button === 1 || e.button === 3) P.meleePressed = true; if (e.button === 4) P.fragPressed = true;
});
addEventListener('mouseup', e => { if (e.button === 0) P.fireHeld = false; if (e.button === 2) P.aim = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (paused || document.pointerLockElement !== canvas) return;
  const zoomK = 1 / Math.max(1, P.zoom * .8), s = .0022 * settings.sens * zoomK;
  P.look.yaw -= e.movementX * s; P.look.pitch = Math.max(-1.3, Math.min(1.3, P.look.pitch - e.movementY * s));
});
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas && game.phase !== 'menu' && game.phase !== 'over') pause(true); });
function lock() { canvas.requestPointerLock?.()?.catch?.(() => { }); }

// A controller: left stick moves, right stick looks, triggers aim and fire.
let padPrev = [];
function pollPad(dt) {
  const pad = navigator.getGamepads?.()[0] || [...(navigator.getGamepads?.() || [])].find(Boolean); if (!pad || paused) return;
  const b = i => !!pad.buttons[i]?.pressed, was = i => !!padPrev[i], down = i => b(i) && !was(i);
  const dz = v => Math.abs(v) < .18 ? 0 : (v - Math.sign(v) * .18) / .82;
  const lx = dz(pad.axes[0]), ly = dz(pad.axes[1]), rx = dz(pad.axes[2]), ry = dz(pad.axes[3]);
  for (const [k, on] of [['w', ly < -.3], ['s', ly > .3], ['a', lx < -.3], ['d', lx > .3]]) { if (on) P.keys.add(k); else if (P.padKeys?.has(k)) P.keys.delete(k); }
  P.padKeys = new Set(['w', 's', 'a', 'd'].filter(k => P.keys.has(k)));
  const zoomK = 1 / Math.max(1, P.zoom * .8);
  P.look.yaw -= Math.sign(rx) * rx * rx * 3.4 * dt * settings.sens * zoomK; P.look.pitch = Math.max(-1.3, Math.min(1.3, P.look.pitch - Math.sign(ry) * ry * ry * 2.4 * dt * settings.sens * zoomK));
  if (down(0)) { P.edges |= 1; P.keys.add(' '); } if (!b(0) && was(0)) P.keys.delete(' ');
  if (down(1)) { P.edges |= 2; P.keys.add('c'); } if (!b(1) && was(1)) P.keys.delete('c');
  if (down(2)) { P.reloadPressed = true; P.interactHeld = 1; } if (!b(2) && was(2)) P.interactHeld = 0;
  if (down(3) && !game.me.flag) swap(1 - game.me.slot);
  if (down(4)) P.thrustPressed = true; if (down(5)) P.fragPressed = true; if (down(11)) P.meleePressed = true;
  if (down(10)) P.keys.add('shift'); if (ly > -.5 && P.keys.has('shift') && !b(10)) P.keys.delete('shift');
  const rt = (pad.buttons[7]?.value || 0) > .4, lt = (pad.buttons[6]?.value || 0) > .4;
  if (rt && !P.padFire) { P.fireHeld = true; P.firePressed = true; } if (!rt && P.padFire) P.fireHeld = false; P.padFire = rt; P.aim = lt || (P.aim && !P.padAimed); P.padAimed = lt;
  if (down(9)) pause(true); if (down(8)) P.keys.add('tab'); if (!b(8) && was(8)) P.keys.delete('tab');
  if (!game.me.alive && down(0)) P.spectate++;
  padPrev = pad.buttons.map(x => x.pressed);
}

// ---------------------------------------------------------------- menus
function show(id) { for (const s of ['menu', 'pause', 'over']) $(s).hidden = s !== id; document.body.classList.toggle('in-menu', !!id); }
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
readSettings();
$('play').onclick = () => { startAudio(); newMatch(); show(null); paused = false; last = performance.now(); lock(); };
$('resume').onclick = () => pause(false);
$('quit').onclick = () => { game.phase = 'menu'; paused = true; show('menu'); clearAll(); };
$('again').onclick = () => { newMatch(); show(null); paused = false; last = performance.now(); lock(); };
$('tomenu').onclick = () => { game.phase = 'menu'; show('menu'); clearAll(); };
canvas.addEventListener('click', () => { if (!paused && document.pointerLockElement !== canvas) lock(); });
function clearAll() { for (const f of game.fighters) scene.remove(f.fig.root); game.fighters = []; for (const p of game.pickups) scene.remove(p.mesh); game.pickups = []; resetFlag(false); for (const n of nades) n.m.position.y = PARK; nades.length = 0; }
if (!controller) { $('play').disabled = true; $('menu-note').textContent = 'The movement code did not load; reload the page.'; }
if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) $('menu-note').textContent = 'BREAKLINE needs a keyboard and mouse or a controller.';
Object.assign(ctx, { setMap, renderer, scene, camera, viewScene, viewCam, viewRig, sun, settings, saveSettings, game, P, L, arena, nav, los, sight, hud, $, put, rules: () => rules, controller: () => controller,
  snd, tone, announce, banner, medal, toast, burst, tracer, blast, eyeOf, dirOf, hitFighter, trace, damage, explode, throwFrag, setViewGun, floorAt, WEAPONS, TEAM, showViewModel });
for (const install of [installMaps, installBodies, installViewGuns, installThermal, installFeel]) try { install(ctx); } catch (e) { console.error('[breakline] part failed to start', e); }
waitForMap(L.id);
game.me = makeFighter({ id: 0, name: 'YOU', team: 0, bot: false, rules }); arm(game.me, LOADOUT); game.me.fig = ctx.createFigure(THREE, 0, game.me);
show('menu');
requestAnimationFrame(frame);

// Debug handle.
Object.assign(game, {
  setMap, layout: () => L,
  state: () => ({ phase: game.phase, round: game.round, score: [...game.score], timer: +game.timer.toFixed(1), flag: { live: game.flag.live, carrier: game.flag.carrier?.name || null, x: +game.flag.x.toFixed(1), z: +game.flag.z.toFixed(1) }, fighters: game.fighters.map(f => ({ name: f.name, team: f.team, alive: f.alive, shield: +f.shield.toFixed(1), health: +f.health.toFixed(1), x: +f.x.toFixed(1), z: +f.z.toFixed(1), weapon: f.weapons[f.slot]?.kind, kills: f.kills })) }),
  start: (opts = {}) => { Object.assign(settings, opts); startAudio(); newMatch(); show(null); paused = false; last = performance.now(); },
  skip: s => { game.phaseT = Math.min(game.phaseT, s ?? 0); },
  tick, controller: () => controller, P, view: () => ({ viewRig, viewCam, viewGun, handL, handR }), nades: () => nades.map(n => [+n.m.position.x.toFixed(2), +n.m.position.y.toFixed(2), +n.m.position.z.toFixed(2), +n.t.toFixed(2)]), kill: i => { const f = game.fighters[i]; if (f?.alive) damage(f, 0, null, { kill: true }); },
  look: (yaw, pitch = 0) => { P.look.yaw = yaw; P.look.pitch = pitch; },
  pause: on => on ? pause(true) : (paused = false, show(null)),
  perf: (reset = false) => { if (reset) { perfLog.work.length = 0; perfLog.gap.length = 0; perfLog.spikes.length = 0; return; } const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return +(b[Math.min(b.length - 1, Math.floor(b.length * p))] || 0).toFixed(2); };
    return { frames: perfLog.work.length, workAvg: +(perfLog.work.reduce((a, b) => a + b, 0) / Math.max(1, perfLog.work.length)).toFixed(2), work95: q(perfLog.work, .95), workMax: q(perfLog.work, 1), gap50: q(perfLog.gap, .5), gap99: q(perfLog.gap, .99), gapMax: q(perfLog.gap, 1), over20: perfLog.gap.filter(g => g > 20).length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, programs: renderer.info.programs?.length, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, pixelRatio: renderer.getPixelRatio(), spikes: perfLog.spikes }; },
  sim: (secs, input = {}) => { Object.assign(P, input); for (let i = 0; i < secs * 60; i++) tick(); return game.state(); },
});
