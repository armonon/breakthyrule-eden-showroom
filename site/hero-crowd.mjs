// The home hero's crowd: random Eden characters, dressed in the store's own tees, crewnecks and hoodies over jeans,
// cargos or trousers, live across the bottom of the hero, over the photos and under the title. Built with the game's
// character system (site/lab-character.mjs: random bodies, fitted store garments from character-wardrobe.js, bodies
// generated in a worker) and the game's clips (character-anim.js). Hover a character for who they are and what they
// wear; click to open that product.
//
// What happens:
//  - Passers-by walk, run, stop, dance and wave, across and in depth (from far back up to the front and away).
//  - They move in height too: jump on the spot, leap or flip over someone in their way, drop in from above and roll,
//    climb up over the front edge (the cursive wordmark on the live site).
//  - They collide: bodies never pass through each other. A bump trades momentum by weight; the one whose speed changes
//    most staggers, a hard hit knocks them down and they get up. Someone sitting is planted: you bounce off them.
//  - Villagers of Thy Valley carry crates, build them with a hammer, and sit on one to read a book aloud.
//  - The Beyond Eden arena: a fighter with a pistol holds off zombies that rise from the ground and shamble in; three
//    hits drop one, a zombie that reaches the fighter claws and shoves them.
//  - Talk: everything anyone says comes from the Knowledge Tree board's sparks, as spoken lines checked word by word
//    against them, with the book and page under each bubble (site/hero-crowd-knowledge.mjs, tools/hero-lines/). Two who
//    meet have a real exchange (a question, the answer, a reaction), or one says an old book's claim and the other what
//    is known now; readers read their book; runners shout. A bubble stays up at least as long as it takes to read.
// Off with ?crowd=0, for reduced motion, Save-Data, no WebGL; it sleeps while the hero is off screen or the tab hidden.
// Coming out soon: it starts as the page is read (not after every image), the first ones come in where they are seen
// at once (drop in, climb up, run in from just off the edge), and while the splash (the codex cover) is up it only
// builds, so people are ready the moment it closes. Each body takes seconds to generate, so the last few cast members
// are remembered (localStorage btr-crowd-cast): their bodies are already stored by the character system, and a
// returning visitor's first people are ready almost at once.
// Phones: fewer people (3 on stage, 1 zombie). Debug: window.btrHeroCrowd.state(), .meet(), .chase(), .battle(),
// .play('reader'|'builder'|'carrier'|'drop'|'climb'|'approach'|'dash'|'stroll'), .hold(true) to stop new arrivals.
import { loadCharacterSystem, randomCharacter } from '/site/lab-character.mjs';
import { NAMES, ROLES, VALLEY, ARENA, ZOMBIE } from '/site/hero-crowd-lore.mjs?v=2';
import { loadKnowledge, conversation, aside, reading, shout } from '/site/hero-crowd-knowledge.mjs?v=2';

// Nobody says anything, on any screen (owner's request, 1 January 2027); true brings the speech bubbles back. Quiet, none
// of the lines are fetched: blank ones only time how long two people stand together or a reader sits with the book.
const SPEAK = false;
const blank = { text: ' '.repeat(60), source: '' }, draws = value => ({ draw: () => value });
const QUIET = { lines: draws(null), shouts: draws(null), talks: draws({ lines: [blank, blank, blank] }), readings: draws({ book: '', lines: [blank, blank] }), size: 0 };

const HERO = document.getElementById('wearer-hero');
const params = new URLSearchParams(location.search);
// Baggy jeans only (owner's choice, 1 January 2027): blended into the film, slim trousers and cargos read as bare legs.
const BOTTOMS = ['baggy_jeans'], SHOES = ['sneakers', 'sneakers', 'shoes01', 'shoes02'];
// Bottom colours by cut: denim blues and black for jeans, olive, khaki, black and stone for cargos, greys and navy for trousers.
const BOTTOM_COLORS = { baggy_jeans: ['#3d5878', '#2b3d57', '#5d7896', '#1c1d21', '#8fa4b8'], cargo_pants: ['#4d5236', '#8a7b5c', '#1f2021', '#a89f8a', '#5b4636'], uniform_trousers: ['#2a2c31', '#6d6f73', '#1f2536', '#9a958a'] };
const KINDS = ['tee', 'crewneck', 'hoodie'];
const EMOTES = [['wave', 2.6], ['dance', 6], ['danceCool', 6], ['cheer', 2.8], ['clap', 2.6], ['lookAround', 3.2], ['foldArms', 3.4], ['nod', 2]];
const ZOMBIE_GAIT = { set: 'z', walk: 'zWalkF', jog: 'zRunF', sprint: 'zRunF', upper: 'zWalkF' };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const damp = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function allowed() {
  if (!HERO || params.get('crowd') === '0' || params.has('then')) return false;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return false;
  if (window.btrSoftwareGL?.()) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

async function start() {
  const T = window.THREE; if (!T) return;
  const phone = innerWidth < 720 || matchMedia('(pointer: coarse)').matches;
  const MAX_ON = phone ? 3 : 5, POOL = phone ? 4 : 8, ZOMBIES = phone ? 1 : 2;
  const [{ schema, R }, K] = await Promise.all([loadCharacterSystem(), SPEAK ? loadKnowledge() : QUIET]);
  const W = window.BTRWardrobe; await W.load(); await window.GardenAnim?.load?.();
  const A = window.GardenAnim, has = id => !!A?.has?.(id), len = (id, d) => (has(id) && A.duration?.(id)) || d;
  const garments = W.entries().filter(e => e.kind === 'garment' && e.wearable && ['tee', 'crewneck', 'hoodie', 'longsleeve'].includes(e.garment));
  if (!garments.length) return;

  // Stage: a see-through canvas between the photos and the title.
  const layer = document.createElement('div'); layer.className = 'hero-crowd'; layer.setAttribute('aria-hidden', 'true');
  const tag = document.createElement('div'); tag.className = 'hero-crowd-tag';
  HERO.querySelector('.wearer-shade')?.after(layer) ?? HERO.append(layer);
  const talkLayer = document.createElement('div'); talkLayer.className = 'hero-crowd-talk'; talkLayer.setAttribute('aria-live', 'off'); talkLayer.append(tag); HERO.append(talkLayer); // the card stays solid while the people themselves are see-through (people-looks.mjs)
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: !phone, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.AgXToneMapping; renderer.toneMappingExposure = 1.55;
  layer.prepend(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, .5, 80);
  scene.add(new T.HemisphereLight(0xfff0d2, 0x3a3020, 1.5));
  const key = new T.DirectionalLight(0xffe2b0, 2.4); key.position.set(-4, 6, 7); scene.add(key);
  const rim = new T.DirectionalLight(0x9fc4ff, 1.6); rim.position.set(3, 4, -6); scene.add(rim);
  const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat = new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .55 });
  const hitGeo = new T.CylinderGeometry(.32, .32, 1, 8).translate(0, .5, 0), hitMat = new T.MeshBasicMaterial({ visible: false });

  // Props, made here from simple shapes: a pistol, a hammer, a crate, an open book.
  const mat = c => new T.MeshStandardMaterial({ color: c, roughness: .7, metalness: 0 });
  const M = { steel: new T.MeshStandardMaterial({ color: 0x23252b, roughness: .38, metalness: .7 }), grip: mat(0x2b211a), wood: mat(0x9a6a3c), woodDark: mat(0x6b4526), page: mat(0xf2e6c8), cover: mat(0x6e1f1f) };
  const boxM = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
  function makeGun() { const g = new T.Group(); g.add(boxM(.032, .036, .19, M.steel, 0, .02, .06), boxM(.028, .1, .036, M.grip, 0, -.03, -.01), boxM(.012, .012, .03, M.steel, 0, .045, .14)); g.userData.muzzle = new T.Vector3(0, .02, .16); return g; }
  function makeHammer() { const g = new T.Group(); g.add(boxM(.028, .028, .3, M.woodDark, 0, 0, .12)); const h = boxM(.05, .05, .11, M.steel, 0, 0, .27); h.rotation.y = Math.PI / 2; g.add(h); return g; }
  function makeCrate() {
    const g = new T.Group(), w = .5, h = .4, d = .38;
    g.add(boxM(w, h, d, M.wood, 0, h / 2, 0));
    for (const y of [.06, h - .06]) for (const z of [-d / 2 - .004, d / 2 + .004]) g.add(boxM(w + .01, .05, .012, M.woodDark, 0, y, z));
    for (const x of [-w / 2 + .03, w / 2 - .03]) for (const z of [-d / 2 - .006, d / 2 + .006]) g.add(boxM(.05, h, .014, M.woodDark, x, h / 2, z));
    return g;
  }
  function makeBook() { const g = new T.Group(); for (const s of [-1, 1]) { const half = new T.Group(); half.add(boxM(.13, .006, .19, M.cover, s * .065, 0, 0), boxM(.12, .012, .18, M.page, s * .062, .008, 0)); half.rotation.z = -s * .28; g.add(half); } return g; }
  const flashMat = new T.SpriteMaterial({ color: 0xffd27a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.35, 'rgba(255,200,90,.9)'); r.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })() });
  const tracerMat = new T.LineBasicMaterial({ color: 0xffe0a0, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
  const effects = [];
  function shotFx(from, to) {
    const f = new T.Sprite(flashMat.clone()); f.position.copy(from); f.scale.setScalar(.28); scene.add(f);
    const line = new T.Line(new T.BufferGeometry().setFromPoints([from.clone(), to.clone()]), tracerMat.clone()); scene.add(line);
    effects.push({ o: f, t: 0, life: .07 }, { o: line, t: 0, life: .12 });
  }

  // Frame. The plain hero: a 1.7 m person at the front stands about 60% (phone 46%) of the hero tall, feet a little
  // above the bottom rule. The live site's cursive hero (html[data-btr-script=ballet], added at publish time by a
  // Netlify snippet) is taller than the screen with the wordmark raised into the film: there people stand just behind
  // the top of the wordmark, no taller than half the film above it.
  let halfW = 6, D = 10, viewH = 3;
  function resize() {
    const w = HERO.clientWidth, h = HERO.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.25 : 1.6)); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = w < 720, title = document.getElementById('wearer-title');
    let floorPx = h - (narrow ? 30 : 64), charPx = (narrow ? .46 : .6) * h;
    if (document.documentElement.dataset.btrScript === 'ballet' && title) {
      const t = title.getBoundingClientRect(), titleTop = t.top - HERO.getBoundingClientRect().top;
      // The wordmark sits raised into the film (site/hero-bottom.mjs) and the hero is the foot of the page, not its first
      // screen: people stand on the wordmark's top edge, their heads no higher than about the middle of the film (half the
      // space above the wordmark, at most 42% of the screen), so the row above stays clear of them.
      floorPx = Math.max(h * .45, Math.min(titleTop + t.height * .35, h - 20));
      charPx = Math.min((narrow ? .4 : .5) * floorPx, .42 * innerHeight);
    }
    viewH = 1.7 * h / charPx; const floorFromBottom = (h - floorPx) / h;
    D = viewH / 2 / Math.tan(T.MathUtils.degToRad(camera.fov / 2)); const cy = viewH / 2 - floorFromBottom * viewH;
    camera.position.set(0, cy + .45, D); camera.lookAt(0, cy, 0); camera.updateProjectionMatrix();
    halfW = viewH * camera.aspect / 2;
  }
  resize(); new ResizeObserver(resize).observe(HERO);
  // The cursive wordmark arrives after us (a deferred snippet): re-frame when it switches on or the title resizes.
  new MutationObserver(resize).observe(document.documentElement, { attributes: true, attributeFilter: ['data-btr-script'] });
  const titleEl = document.getElementById('wearer-title'); if (titleEl) new ResizeObserver(resize).observe(titleEl);
  // How far to each side the stage reaches at depth z (wider further back).
  const reach = z => halfW * (D - z) / D;
  const edge = (side, z = 0) => side * (reach(z) + 1.2);

  // Cast: a pool of dressed people (and a zombie or two), built one at a time in the worker, refreshed now and then.
  const pool = [], onStage = new Set();
  let building = false, made = 0;
  const CAST_KEY = 'btr-crowd-cast', CAST_KEEP = phone ? 3 : 5;
  const castRead = () => { try { const v = JSON.parse(localStorage.getItem(CAST_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const remembered = castRead().filter(x => x && x.c && garments.some(g => g.id === x.id));
  function castKeep(c, e, color) { try { const v = castRead().filter(x => x.id !== e.id || JSON.stringify(x.c) !== JSON.stringify(c)); v.unshift({ c, id: e.id, color }); localStorage.setItem(CAST_KEY, JSON.stringify(v.slice(0, CAST_KEEP))); } catch {} }
  const breath = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 250 }) : setTimeout(r, 30));
  async function build(zombie = false) {
    if (building) return; building = true;
    try {
      const again = !zombie && remembered.shift();
      let e, color, c;
      if (again) { e = garments.find(g => g.id === again.id); color = again.color; c = again.c; }
      else {
        const kind = pick(KINDS), list = garments.filter(g => g.garment === kind), colors = (e = pick(list.length ? list : garments), Object.keys(e.assets).filter(k => e.assets[k]));
        color = pick(colors); c = randomCharacter(schema, R);
        c.appearance.baseBottom = pick(BOTTOMS); c.appearance.baseBottomColor = pick(BOTTOM_COLORS[c.appearance.baseBottom]); c.appearance.baseShoes = pick(SHOES);
        c.outfit = { items: [{ slot: e.slot, config: W.defaultConfig(e, { color }) }] };
      }
      // Everything heavy is done ahead and in small steps, so nobody's scroll stops for a new face: the body is waited for
      // (no stand-in is built that nobody sees), its skin, eyes and cloth are worked out a piece at a time, and its
      // pictures and shaders are on the graphics chip before it walks on.
      if (window.BTRAra?.enabled()) {
        const { entry } = await window.BTRAra.prepare(T, { appearance: c.appearance, outfit: c.outfit, detail: c.detail });
        await breath(); await window.BTRLook?.warm?.(T, entry, breath);
      }
      const model = await new Promise((res, rej) => {
        const m = window.GardenCharacter.create(T, c); m.root.visible = false;
        if (m.characterId === 'ara3d') return res(m);
        const to = setTimeout(() => rej(Error('slow build')), 60000); m.onCharacterReady = x => { clearTimeout(to); res(x); };
      });
      const root = model.root; root.visible = false; scene.add(root);
      if (zombie && model.handle?.motion) model.handle.motion.gait = ZOMBIE_GAIT;
      const blob = new T.Mesh(blobGeo, blobMat); blob.scale.set(.9, 1, .6); scene.add(blob); blob.visible = false;
      const height = model.height || 1.7, hit = new T.Mesh(hitGeo, hitMat); hit.scale.y = height; root.add(hit);
      const taken = new Set(pool.map(p => p.name)), who = zombie ? pick(ZOMBIE) : pick(ROLES);
      const bubble = document.createElement('div'); bubble.className = 'hero-crowd-bubble'; talkLayer.append(bubble);
      // Weight from build: taller people carry more momentum into a bump.
      const mass = clamp(70 * (height / 1.72) ** 2 * rnd(.85, 1.25), 48, 110);
      const actor = { id: ++made, zombie, name: zombie ? 'Zombie' : pick(NAMES.filter(n => !taken.has(n))) || pick(NAMES), role: who.role, bio: who.bio, baseRole: who, bubble, saying: 0, model, root, blob, hit, entry: e, color, height, mass,
        x: 0, y: 0, z: 0, vx: 0, vz: 0, kx: 0, kz: 0, yaw: 0, want: 0, speed: 0, steps: [], step: null, t: 0, props: {}, born: performance.now() };
      // The sort only needs the middle of each part. Left to three.js it is worked out from every vertex through the bones, on the first frame.
      root.traverse(o => { if (o.isSkinnedMesh && !o.boundingSphere) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.boundingSphere = o.geometry.boundingSphere.clone(); } });
      dressBody(actor); await breath(); await window.btrWarm3D?.(renderer, root, camera, scene);
      hit.userData.actor = actor; pool.push(actor);
      if (!zombie) castKeep(c, e, color);
    } catch (err) { console.warn('Hero crowd:', err.message); }
    finally { building = false; }
  }
  function retire(a) {
    pool.splice(pool.indexOf(a), 1); a.blob.removeFromParent(); a.bubble.remove(); a.root.removeFromParent();
    for (const p of Object.values(a.props)) p.removeFromParent();
    window.GardenCharacterMotion?.bodies?.delete?.(a.model); window.GardenCharacter.dispose?.(a.model);
  }
  // Body materials, checked again while on stage (the real body arrives from the worker after the stand-in):
  //  - on a see-through canvas, blended hair cards (straight alpha) leave pale fringes where they meet the empty
  //    background: premultiplied blending writes the right alpha, so hair edges stay soft and dark;
  //  - a zombie is the same person gone grey-green and dim: its own copy of each material, the body's own shader
  //    kept, with the colour turned at the very end.
  const ZTINT = 'gl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11))),gl_FragColor.rgb,.35)*vec3(.66,.8,.6)*.85;';
  function zombieMaterial(m) {
    const n = m.clone(), base = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
    n.onBeforeCompile = (sh, r) => { base?.call(n, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + ZTINT); };
    n.customProgramCacheKey = () => (key ? key() : '') + '|crowd-zombie'; n.userData.crowdDone = true; return n;
  }
  //  - nothing may write a colour brighter than its alpha: the canvas is blended into the film (people-looks.mjs), and
  //    a browser's blend modes turn such dots (alpha-tested hair) into neon specks.
  function sealAlpha(m) {
    if (m.userData.crowdSealed) return; m.userData.crowdSealed = true;
    const base = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m), soft = m.alphaToCoverage,
      end = m.transparent ? 'gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(gl_FragColor.a));' : soft ? 'gl_FragColor.rgb*=gl_FragColor.a;' : 'gl_FragColor.a=1.;';
    if (m.blending === T.CustomBlending) { m.blendSrcAlpha = T.OneFactor; m.blendDstAlpha = T.ZeroFactor; } // short hair (character-look.js) keeps the canvas's alpha, which is empty here
    m.onBeforeCompile = function (sh, r) { base?.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace(/}\s*$/, end + '\n}'); };
    m.customProgramCacheKey = () => (key ? key() : '') + '|crowd-seal' + (m.transparent ? 1 : soft ? 2 : 0); m.needsUpdate = true;
  }
  function dressBody(a) {
    a.root.traverse(o => {
      if (!o.isMesh || o === a.hit || o === a.blob || o.userData.crowdDone === o.material) return;
      const list = [].concat(o.material || []).map(m => {
        if (m.transparent && !m.premultipliedAlpha) { m.premultipliedAlpha = true; m.needsUpdate = true; }
        const own = a.zombie && !m.userData.crowdDone ? zombieMaterial(m) : m; sealAlpha(own); return own;
      });
      if (a.zombie) o.material = Array.isArray(o.material) ? list : list[0];
      o.userData.crowdDone = o.material;
    });
  }
  const idle = (z = false) => pool.filter(a => !onStage.has(a) && a.zombie === z);
  const motion = a => a.model.handle?.motion;

  // Scripts. Each actor runs a list of steps:
  //  {to:[x,z], pace}                walk or run there (faces the way it goes)
  //  {face: 'camera'|actor|yaw}      turn
  //  {clip, dur, loop, mask, hold}   an authored animation for a while; do2 runs 60% of the way in
  //  {wait}, {meet} (wait for a partner), {leave}, {do: fn} (a one-off: props)
  //  {hop: height, land, dur, clip}  airborne arc (jump, leap, flip) to land:[x,z]
  //  {fall}                          drop from above under gravity, then land
  //  {climb}                         hang below the front edge, pull up over it
  //  {fight}, {hunt}                 the arena: shoot zombies / shamble at the fighter
  //  any step may carry say (a line from the board) and sayFor.
  const lanes = () => pick([-2.2, -1.2, -.5, 0, .3]);
  function enter(a, side, z, y = 0) {
    a.step = null; a.t = 0; a.steps = []; a.x = quick ? side * (reach(z) + .3) : edge(side, z); a.z = z; a.y = y; a.kx = a.kz = 0; a.vx = a.vz = 0; a.planted = a.down = a.dead = a.leaper = false;
    a.yaw = a.want = side < 0 ? Math.PI / 2 : -Math.PI / 2; a.speed = 0; a.role = a.baseRole.role; a.bio = a.baseRole.bio; a.root.visible = true; onStage.add(a); place(a);
  }
  const go = (x, z, pace, extra) => ({ to: [x, z], pace, ...extra });
  const say = line => line ? { say: line } : {};
  function emoteSteps() {
    const [id, dur] = pick(EMOTES), dance = id.startsWith('dance');
    return [{ face: 'camera' }, { clip: id, dur: dance ? rnd(4, 6.5) : Math.max(dur, 3.2), loop: dance || id === 'foldArms', ...(Math.random() < .7 ? say(aside(K)) : {}) }];
  }
  const jumpSteps = () => [{ face: 'camera' }, { clip: 'jumpStart', dur: .35 }, { hop: rnd(.45, .7), dur: .62, clip: 'jumpLoop', still: true }, { clip: 'jumpLand', dur: .5 }];

  // Passers-by.
  function stroll(a) {
    const side = Math.random() < .5 ? -1 : 1, z = lanes(), pace = rnd(1.15, 1.6); enter(a, side, z);
    const s = []; if (Math.random() < .7) s.push(go(rnd(-.55, .55) * reach(z), z, pace), ...(Math.random() < .3 ? jumpSteps() : emoteSteps()));
    s.push(go(edge(-side, z), z, pace)); a.steps = s;
  }
  function dash(a) {
    const side = Math.random() < .5 ? -1 : 1, z = pick([-.5, 0, .3]); enter(a, side, z); a.leaper = Math.random() < .6;
    const pace = rnd(3.6, 5.6), line = Math.random() < .6 ? shout(K) : null;
    a.steps = [go(edge(-side, z), z, pace, { ...say(line), sayFor: 2.8 })];
  }
  // Depth: in from far back, up to the front, a wave or a jump, then off to one side.
  function approach(a) {
    const z0 = -7, side = Math.random() < .5 ? -1 : 1; enter(a, side, z0);
    const zf = rnd(-.2, .4), xf = rnd(-.45, .45) * reach(zf), out = Math.random() < .5 ? -1 : 1;
    a.steps = [go(rnd(-.3, .3) * reach(-4), -4, rnd(1.3, 1.6)), go(xf, zf, rnd(1.2, 1.5)), ...(Math.random() < .5 ? jumpSteps() : emoteSteps()), go(edge(out, zf + .3), zf + .3, 1.4)];
  }
  // Height: drop in from above and roll out of it, or climb up over the front edge.
  function drop(a) {
    const z = rnd(-1.4, .1), x = rnd(-.45, .45) * reach(z), side = Math.random() < .5 ? -1 : 1;
    enter(a, 1, z, viewH + 2.5); a.x = x; a.yaw = a.want = side * Math.PI / 2;
    a.steps = [{ fall: true }, Math.random() < .5 ? { clip: 'roll', dur: len('roll', 1.4) * .95, roll: 1.6 } : { clip: 'jumpLand', dur: .9 }, ...emoteSteps(), go(edge(side, z), z, rnd(1.3, 3.8))];
  }
  function climb(a) {
    const z = .55, x = rnd(-.4, .4) * reach(z), side = Math.random() < .5 ? -1 : 1;
    enter(a, 1, z, -a.height * .95); a.x = x; a.yaw = a.want = Math.PI;
    a.steps = [{ climb: true }, { face: 'camera' }, ...emoteSteps(), go(edge(side, z - .2), z - .2, 1.4)];
  }
  // Two meet: walk in from both sides, stop face to face, talk one spark through in turns (the speaker talks
  // with their hands, the listener nods now and then), then a closing gesture and on their way.
  const sayTime = l => clamp(1.5 + l.text.length * .052, 2.6, 10);
  function meet(a, b) {
    const lines = conversation(K); if (!lines) return stroll(a);
    const z = pick([-1.2, -.5, 0]), mid = rnd(-.35, .35) * reach(z), sync = { need: 2, n: 0 };
    enter(a, -1, z); enter(b, 1, z + .05);
    const pace = rnd(1.2, 1.5);
    const end = pick([['cheer', 'cheer'], ['clap', 'cheer'], ['dance', 'danceCool'], ['nod', 'wave'], ['clap', 'clap']]);
    const sa = [go(mid - .5, z, pace), { meet: sync }, { face: b }], sb = [go(mid + .5, z + .05, pace), { meet: sync }, { face: a }];
    lines.forEach((line, i) => {
      const them = i % 2 ? sb : sa, listen = i % 2 ? sa : sb, dur = sayTime(line);
      them.push({ clip: pick(['talk', 'idleTalk', 'talk']), dur, loop: true, say: line, talk: true });
      listen.push(Math.random() < .4 ? { clip: 'nod', dur, talk: true } : { wait: dur, talk: true });
    });
    const close = id => ({ clip: id, dur: id.startsWith('dance') ? 4.5 : 2.6, loop: id.startsWith('dance') });
    sa.push(close(end[0]), go(edge(1, z), z, pace)); sb.push(close(end[1]), go(edge(-1, z), z + .05, pace));
    a.steps = sa; b.steps = sb;
  }
  // One runs after another; the leader stops, the chaser can't, and they collide (the bump does the rest).
  function chase(a, b) {
    const side = Math.random() < .5 ? -1 : 1, z = pick([-.5, 0]); enter(a, side, z); enter(b, side, z); b.x -= side * 1.8; place(b);
    const stop = rnd(-.2, .2) * reach(z);
    a.steps = [go(stop, z, 4.2, say(shout(K))), { face: 'camera' }, { clip: 'cheer', dur: 2.4 }, go(edge(-side, z), z, 1.4)];
    b.steps = [go(stop + side * .1, z, 5.6), { clip: 'lookAround', dur: 2.2, ...say(aside(K)) }, go(edge(-side, z), z, 1.5)];
  }

  // Thy Valley.
  function setProp(a, name, make, on) {
    let p = a.props[name];
    if (!p) { p = a.props[name] = make(); scene.add(p); }
    if (p) p.visible = !!on;
    return p;
  }
  const villager = (a, job) => { const r = pick(VALLEY[job]); a.role = r.role; a.bio = r.bio; };
  const carry = a => ({ do: () => motion(a)?.play('walkCarry', { mask: 'arms', loop: true, fade: .2 }) }), put = a => ({ do: () => motion(a)?.stop('walkCarry', .2) });
  function reader(a) {
    const side = Math.random() < .5 ? -1 : 1, z = pick([-1.6, -1, -.4]), spot = rnd(-.45, .45) * reach(z), book = reading(K);
    enter(a, side, z); villager(a, 'reader');
    const crate = setProp(a, 'crate', makeCrate, true); crate.userData.mode = 'carry';
    const s = [carry(a), go(spot, z, 1.15), { face: 'camera' }, put(a),
      { clip: 'pickup', dur: .8, do2: () => { crate.userData.mode = 'ground'; crate.userData.at = [a.x, a.z - .22]; } },
      { do: () => { a.planted = true; } }, { clip: 'sitEnter', dur: 1.2, sit: true, hold: true }, { do: () => setProp(a, 'book', makeBook, true) }];
    for (const line of book?.lines || []) s.push({ clip: 'sitIdle', dur: sayTime(line) + .4, loop: true, sit: true, say: line });
    s.push({ clip: 'sitIdle', dur: 1.2, loop: true, sit: true }, { do: () => setProp(a, 'book', makeBook, false) }, { clip: 'sitExit', dur: 1, sit: true },
      { do: () => { a.planted = false; motion(a)?.stop('sitEnter', .2); } }, { clip: 'pickup', dur: .8, do2: () => { crate.userData.mode = 'carry'; } },
      carry(a), go(edge(-side, z), z, 1.15), put(a));
    a.steps = s;
  }
  function builder(a) {
    const side = Math.random() < .5 ? -1 : 1, z = pick([-1.4, -.8, -.3]), spot = rnd(-.4, .4) * reach(z), turn = Math.PI * .12 * -side;
    enter(a, side, z); villager(a, 'builder');
    setProp(a, 'hammer', makeHammer, true);
    const crate = setProp(a, 'crate', makeCrate, false);
    const s = [go(spot, z, 1.25), { face: turn }, { do: () => { crate.visible = true; crate.userData.mode = 'build'; crate.userData.at = [a.x + Math.sin(turn) * .55, a.z + Math.cos(turn) * .55]; crate.userData.done = 0; crate.userData.yaw = turn; } }];
    const swings = 6, line = Math.random() < .6 ? aside(K) : null;
    for (let i = 0; i < swings; i++) s.push({ clip: 'swingA', dur: .5, do2: () => { crate.userData.done = (i + 1) / swings; }, ...(i === 1 && line ? { say: line, sayFor: sayTime(line) } : {}) }, { wait: .3 });
    s.push({ face: 'camera' }, { clip: 'cheer', dur: 2 }, { do: () => setProp(a, 'hammer', makeHammer, false) }, { face: turn },
      { clip: 'pickup', dur: .8, do2: () => { crate.userData.mode = 'carry'; } }, carry(a), go(edge(-side, z), z, 1.15), put(a));
    a.steps = s;
  }
  function carrier(a) {
    const z0 = -5, side = Math.random() < .5 ? -1 : 1, z1 = rnd(-.3, .3); enter(a, side, z0); villager(a, 'carrier');
    const crate = setProp(a, 'crate', makeCrate, true); crate.userData.mode = 'carry';
    a.steps = [carry(a), go(rnd(-.2, .2) * reach(-2), -2, 1.2), go(edge(-side, z1), z1, 1.2, Math.random() < .5 ? say(aside(K)) : {}), put(a)];
  }

  // The arena: a fighter holds the left, zombies rise on the right and shamble in.
  function battle(f, zs) {
    const z = pick([-1, -.5, 0]); enter(f, -1, z); const r = pick(ARENA); f.role = r.role; f.bio = r.bio;
    setProp(f, 'gun', makeGun, true);
    const armed = { do: () => motion(f)?.play('pistolIdle', { mask: 'arms', loop: true, fade: .2 }) };
    f.steps = [armed, go(-.42 * reach(z), z, 1.5), { fight: zs }, { do: () => motion(f)?.stop('pistolIdle', .3) }, { face: 'camera' }, { clip: 'cheer', dur: 2.2, ...(Math.random() < .6 ? say(aside(K)) : {}) }, armed, go(edge(-1, z), z, 1.6), { do: () => { motion(f)?.stop('pistolIdle', .2); setProp(f, 'gun', makeGun, false); } }];
    zs.forEach((zb, i) => {
      const zz = z + rnd(-.6, .6); enter(zb, 1, zz); zb.x = rnd(.15, .45) * reach(zz) + i * .6; zb.hp = 3; zb.yaw = zb.want = -Math.PI / 2; place(zb);
      zb.steps = [{ wait: i * .9 }, { clip: 'getUp', dur: len('getUp', 1.5) * .95, noBreak: true }, { hunt: f }];
    });
  }

  // The first few after the page opens (or the splash closes) come in where they're seen at once.
  let quick = false, quickLeft = 3;
  function cue() {
    const free = idle().sort(() => Math.random() - .5), zfree = idle(true); if (!free.length || onStage.size >= MAX_ON) return;
    if (quickLeft > 0) {
      quickLeft--; quick = true;
      try { pick([drop, climb, dash, stroll, drop, climb])(free[0]); } finally { quick = false; }
      return;
    }
    const room = MAX_ON - onStage.size, r = Math.random(), busyBattle = [...onStage].some(a => a.zombie);
    if (!busyBattle && zfree.length && room >= 2 && r < .2) return battle(free[0], zfree.slice(0, Math.min(zfree.length, room - 1, phone ? 1 : 2)));
    if (free.length >= 2 && room >= 2 && r < .4) return meet(free[0], free[1]);
    if (free.length >= 2 && room >= 2 && r < .47) return chase(free[0], free[1]);
    const solo = [[stroll, 3], [dash, 2], [approach, 1.5], [drop, 1], [climb, 1], [reader, 1.2], [builder, 1], [carrier, 1]];
    let w = Math.random() * solo.reduce((s, [, n]) => s + n, 0); for (const [fn, n] of solo) { if ((w -= n) <= 0) return fn(free[0]); }
    stroll(free[0]);
  }

  // Speech bubbles: the board's words, with the book and page underneath.
  function speak(a, line, dur) {
    if (!SPEAK) return;
    a.bubble.innerHTML = ''; const p = document.createElement('span'); p.textContent = line.text; const c = document.createElement('cite'); c.textContent = line.source;
    a.bubble.append(p, c); delete a.bubble.dataset.side; a.bubble.classList.add('on'); a.saying = clock + dur;
  }
  function hush(a) { a.saying = 0; a.bubble.classList.remove('on'); }
  function placeBubbles() {
    const w = HERO.clientWidth, h = HERO.clientHeight;
    for (const a of pool) {
      if (!a.saying) continue;
      if (clock > a.saying || !onStage.has(a)) { hush(a); continue; }
      // Over the real head, from the head bone, so someone sitting (or knocked down) gets the bubble over where the
      // head is now, not where it would be standing. Never higher than the standing head.
      const hb = a.model.byName?.head;
      const top = hb ? Math.min(a.y + a.height + .16, hb.getWorldPosition(headBone).y + .22) : a.y + a.height + .16;
      head.set(a.x, top, a.z).project(camera);
      // iMessage style: someone on the left half gets a grey bubble with its tail at the bottom left, someone on the
      // right a blue one with its tail at the bottom right; the side is fixed for the whole line. The tail sits over the head.
      const px = (head.x + 1) / 2 * w, bw = a.bubble.offsetWidth, py = Math.max(110, w * .13 + 80 + a.bubble.offsetHeight, (1 - head.y) / 2 * h);
      if (!a.bubble.dataset.side) a.bubble.dataset.side = px > w / 2 ? 'me' : 'them';
      const x = a.bubble.dataset.side === 'me' ? Math.max(8, Math.min(w - bw - 8, px - bw + 22)) : Math.max(8, Math.min(w - bw - 8, px - 22));
      a.bubble.style.transform = `translate(${x}px,${py}px) translate(0,-100%)`;
      // The turning piece has the middle to itself: nobody's words show behind it, and on a phone it fills the width.
      a.bubble.style.visibility = w < 720 || x + bw > w * .35 && x < w * .65 ? 'hidden' : '';
    }
  }
  function face(a, target) { a.want = target === 'camera' ? 0 : typeof target === 'number' ? target : Math.atan2(target.x - a.x, target.z - a.z); }

  // Collisions. Bodies are discs on the floor (radius by height). Overlap is always pushed apart by weight, so nobody
  // passes through anybody. A real impact trades momentum: the one whose speed changes most staggers, a hard one goes
  // down and gets up again. Planted people (sitting) don't move; airborne ones pass over.
  const R0 = .26;
  function collide() {
    const on = [...onStage].filter(a => a.root.visible && !a.dead && a.y > -.3 && a.y < .55);
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
      const a = on[i], b = on[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = R0 * (a.height + b.height) / 1.72;
      if (d >= min || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d, ma = a.planted ? 1e6 : a.mass, mb = b.planted ? 1e6 : b.mass, over = min - d;
      a.x -= nx * over * mb / (ma + mb); a.z -= nz * over * mb / (ma + mb); b.x += nx * over * ma / (ma + mb); b.z += nz * over * ma / (ma + mb);
      const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (closing < .55 || clock - (a.bumped || -9) < .6 && clock - (b.bumped || -9) < .6) continue;
      // Momentum exchange with a little bounce: each one's change of speed is set by the other's weight.
      const J = 1.35 * closing / (1 / ma + 1 / mb), dva = J / ma, dvb = J / mb;
      if (!a.planted) { a.kx -= nx * dva; a.kz -= nz * dva; } if (!b.planted) { b.kx += nx * dvb; b.kz += nz * dvb; }
      a.bumped = b.bumped = clock; bumps++;
      // Then they go round each other: each one's way on shifts sideways, away from the other, so a head-on pair
      // can't bump, recover and bump again forever.
      // Head-on along the street: one steps back a lane, the other forward. One behind the other: they spread apart.
      const shift = Math.abs(nx) > Math.abs(nz) ? .45 : .4 * Math.abs(nz) / (nz || 1);
      for (const [p, sgn] of [[a, -1], [b, 1]]) { const w = p.step?.to ? p.step : p.steps.find(t => t.to); if (w && !p.planted && !p.zombie) w.to = [w.to[0], clamp(w.to[1] + sgn * shift, -6, .6)]; }
      for (const [p, dv, o] of [[a, dva, b], [b, dvb, a]]) if (!p.planted && dv > .45) stagger(p, dv, o);
    }
  }
  const interruptible = s => !s || !!s.to || s.wait !== undefined || !!s.meet || !!s.hunt || !!s.fight || !!s.clip && !s.sit && !s.noBreak && !s.hop;
  function stagger(a, dv, other) {
    // Mid-conversation, a nudge doesn't break it off; only a real hit does.
    if (a.down || a.dead || !interruptible(a.step) || a.step?.talk && dv < 1.1) return;
    const s = a.step; if (s) { if (s.clip) { motion(a)?.stop(s.clip, .1); a.steps.unshift({ ...s, say: null, started: false, layer: null }); } else a.steps.unshift(s); }
    a.step = null; a.t = 0; hush(a);
    const hard = dv > (a.zombie ? 2.6 : 2);
    face(a, other);
    a.steps.unshift(...(hard ? [{ clip: has('death') ? 'death' : 'knockback', dur: 1.1, speed: 1.5, hold: true, noBreak: true, down: true }, { clip: 'getUp', dur: len('getUp', 1.5) * .9, noBreak: true, up: true }]
      : [{ clip: dv > 1 ? 'knockback' : 'hitChest', dur: dv > 1 ? .8 : .45, noBreak: true }]));
  }

  function place(a) {
    a.root.position.set(a.x, a.y, a.z); a.root.rotation.y = a.yaw;
    a.blob.position.set(a.x, .01, a.z); const lift = clamp(1 - a.y / 2.5, .15, 1); a.blob.scale.set(.9 * lift, 1, .6 * lift); a.blob.visible = a.root.visible && a.y > -.4;
  }

  // The arena's rules: shots (two in three hit), zombie hits and deaths, claws.
  const v1 = new T.Vector3(), v2 = new T.Vector3();
  function wristPos(a, side, out) { const b = a.model.byName?.['wrist.' + side]; if (b) return b.getWorldPosition(out); return out.set(a.x + Math.sin(a.yaw) * .3, a.y + a.height * .55, a.z + Math.cos(a.yaw) * .3); }
  function fire(f, zb) {
    const gun = f.props.gun; if (!gun) return;
    const muzzle = gun.localToWorld(gun.userData.muzzle.clone()), hitIt = Math.random() < .67;
    const target = v2.set(zb.x, zb.y + zb.height * rnd(.6, .8), zb.z); if (!hitIt) target.add(v1.set(rnd(-.5, .5), rnd(.3, .7), 0)).addScaledVector(target.clone().sub(muzzle).normalize(), 3);
    shotFx(muzzle, target); motion(f)?.play('pistolShoot', { mask: 'arms', fade: .05, weight: 1 }); shots++;
    if (!hitIt) return;
    zb.hp--; zb.kx += Math.sin(f.yaw) * .8; zb.kz += Math.cos(f.yaw) * .8;
    if (zb.hp > 0) { if (interruptible(zb.step)) { if (zb.step) zb.steps.unshift(zb.step); zb.step = { clip: 'hitChest', dur: .4, noBreak: true, started: true }; zb.t = 0; motion(zb)?.play('hitChest', { fade: .05, mask: 'full' }); } return; }
    zb.dead = true; hush(zb); kills++; zb.steps = [{ clip: 'death', dur: len('death', 2.4), hold: true, noBreak: true, down: true }, { wait: 1.6 }, { sink: true }];
    zb.step = null; zb.t = 0;
  }

  function tick(a, dt) {
    const m = motion(a);
    if (!a.step) {
      a.step = a.steps.shift() || { leave: true }; a.t = 0; const s = a.step;
      if (s.face !== undefined) face(a, s.face);
      if (s.do) s.do();
      if (s.clip && !s.hop && has(s.clip) && !s.started) s.layer = m?.play(s.clip, { fade: .2, loop: !!s.loop, mask: s.mask || 'full', weight: 1, speed: s.speed || 1, hold: !!s.hold });
      s.started = true;
      if (s.up) { m?.stop('death', .2); m?.stop('knockback', .2); }
      if (s.meet && !s.counted) { s.meet.n++; s.counted = true; }
      if (s.say) { speak(a, s.say, Math.max(s.sayFor || s.dur || 3, sayTime(s.say))); s.say = null; }
      if (s.down) a.down = true;
      if (s.hop) { s.from = [a.x, a.z]; s.dest = s.still ? [a.x, a.z] : s.land || [a.x + Math.sin(a.yaw) * 1.6, a.z + Math.cos(a.yaw) * 1.6]; m?.airborne?.(true); if (has(s.clip)) m?.play(s.clip, { fade: .08, loop: true, mask: 'full' }); }
      if (s.fall) { a.vy = 0; m?.airborne?.(true); if (has('kFall')) m?.play('kFall', { fade: .1, loop: true, mask: 'full' }); }
      if (s.climb) { s.y0 = a.y; s.z0 = a.z; if (has('pkHang')) m?.play('pkHang', { fade: .1, loop: true, mask: 'full' }); }
      if (s.fight) s.cool = .6;
    }
    const s = a.step; a.t += dt; let done = false;
    if (s.to) {
      const dx = s.to[0] - a.x, dz = s.to[1] - a.z, d = Math.hypot(dx, dz);
      if (d > .02) {
        a.want = Math.atan2(dx, dz); const slow = Math.min(1, d / Math.max(.6, s.pace * .45));
        a.speed = damp(a.speed, s.pace * slow, 3.2, dt); const step = Math.min(d, a.speed * dt); a.x += dx / d * step; a.z += dz / d * step;
        // Runners who can leap clear someone in their way instead of hitting them (over, or a flip over).
        if (a.leaper && a.speed > 3) for (const o of onStage) {
          if (o === a || !o.root.visible || o.y > .3 || o.y < -.3) continue; const ox = o.x - a.x, oz = o.z - a.z, ahead = (ox * dx + oz * dz) / d, off = Math.abs(ox * dz - oz * dx) / d;
          if (ahead > .5 && ahead < 1.5 && off < .45) { a.steps.unshift({ hop: 1.05, dur: .8, clip: Math.random() < .5 && has('flipLoop') ? 'flipLoop' : 'pkLeap', land: [a.x + dx / d * (ahead + 1.3), a.z + dz / d * (ahead + 1.3)] }, s); a.step = null; a.leaper = Math.random() < .5; leaps++; return; }
        }
      }
      done = d < .03;
    } else a.speed = damp(a.speed, 0, 6, dt);
    if (s.face !== undefined) done = a.t > .6;
    if (s.clip && !s.hop) done = a.t > s.dur;
    if (s.do2 && a.t > (s.dur || 0) * .6) { s.do2(); s.do2 = null; }
    if (s.up && done) a.down = false;
    if (s.wait !== undefined) done = a.t > s.wait;
    if (s.meet) done = s.meet.n >= s.meet.need || a.t > 12;
    if (s.do && !s.clip) done = true;
    if (s.roll) { a.x += Math.sin(a.yaw) * s.roll * dt / s.dur; a.z += Math.cos(a.yaw) * s.roll * dt / s.dur; }
    if (s.hop) {
      const p = clamp(a.t / s.dur, 0, 1); a.x = s.from[0] + (s.dest[0] - s.from[0]) * p; a.z = s.from[1] + (s.dest[1] - s.from[1]) * p; a.y = 4 * s.hop * p * (1 - p);
      if (p >= 1) { a.y = 0; done = true; m?.airborne?.(false); m?.stop(s.clip, .15); }
    }
    if (s.fall) { a.vy -= 9.8 * dt; a.y += a.vy * dt; if (a.y <= 0) { a.y = 0; done = true; m?.airborne?.(false); m?.stop('kFall', .1); } }
    if (s.climb) {
      const hang = .55, pull = len('pkClimb', 1.13) * 1.05;
      if (a.t > hang && !s.pulling) { s.pulling = true; m?.stop('pkHang', .1); m?.play(has('pkClimb') ? 'pkClimb' : 'climbUp', { fade: .1, mask: 'full' }); }
      const p = clamp((a.t - hang) / pull, 0, 1), e = p * p * (3 - 2 * p); a.y = s.y0 * (1 - e); a.z = s.z0 - .35 * e;
      if (p >= 1) { a.y = 0; done = true; }
    }
    if (s.fight) {
      const alive = s.fight.filter(z => onStage.has(z) && !z.dead);
      if (!alive.length) done = a.t > 1;
      else {
        const zb = alive.sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0], dist = Math.hypot(zb.x - a.x, zb.z - a.z);
        face(a, zb); s.cool -= dt;
        // Too close: back off while still facing them.
        if (dist < 1.1) { a.x -= (zb.x - a.x) / dist * .9 * dt; a.z -= (zb.z - a.z) / dist * .9 * dt; }
        if (s.cool <= 0 && Math.abs(wrap(a.want - a.yaw)) < .35 && zb.step?.clip !== 'getUp' && zb.step?.wait === undefined) { fire(a, zb); s.cool = rnd(.55, .95); }
        done = a.t > 30;
      }
    }
    if (s.hunt) {
      const f = s.hunt, dist = Math.hypot(f.x - a.x, f.z - a.z);
      if (!onStage.has(f) || !f.props.gun?.visible) { done = true; a.steps = [go(edge(1, a.z), a.z, .6)]; }
      else {
        face(a, f);
        if (dist > .72) { const sp = .55; a.x += (f.x - a.x) / dist * sp * dt; a.z += (f.z - a.z) / dist * sp * dt; a.speed = sp; }
        else if (!s.cool || clock > s.cool) {
          s.cool = clock + 2.6; a.steps.unshift(s); a.step = { clip: 'zScratch', dur: 1.5, noBreak: true, started: true }; a.t = 0; m?.play('zScratch', { fade: .1, mask: 'full' });
          f.kx += (f.x - a.x) / dist * 1.4; f.kz += (f.z - a.z) / dist * 1.4; stagger(f, 1.2, a); claws++; return;
        }
      }
    }
    if (s.sink) { a.y -= .7 * dt; done = a.y < -a.height; }
    if (s.leave) { leave(a); return; }
    if (done) { if (s.clip && !s.down && !(s.hold && s.sit)) m?.stop(s.clip, .3); a.step = null; }
    a.yaw += wrap(a.want - a.yaw) * (1 - Math.exp(-7 * dt));
  }
  function leave(a) {
    hush(a); a.root.visible = a.blob.visible = false; onStage.delete(a); const m = motion(a); m?.stop(null, .1); m?.airborne?.(false);
    for (const p of Object.values(a.props)) p.visible = false; a.y = 0; a.down = a.dead = a.planted = false;
  }

  // Props follow the hands every frame (not parented to bones, so there is no rig orientation to guess).
  const fwd = new T.Vector3(), wl = new T.Vector3(), wr = new T.Vector3();
  function placeProps(a) {
    fwd.set(Math.sin(a.yaw), 0, Math.cos(a.yaw));
    const { gun, hammer, crate, book } = a.props;
    if (gun?.visible) { wristPos(a, 'R', wr); gun.position.copy(wr).addScaledVector(fwd, .05); gun.rotation.set(0, a.yaw, 0); }
    if (hammer?.visible) {
      wristPos(a, 'R', wr); hammer.position.copy(wr); const el = a.model.byName?.['lowerarm01.R'];
      if (el) { el.getWorldPosition(v1); hammer.lookAt(v1.multiplyScalar(-1).addScaledVector(wr, 2)); hammer.rotateX(-Math.PI / 2); } else hammer.rotation.set(0, a.yaw, 0);
    }
    if (book?.visible) { wristPos(a, 'L', wl); wristPos(a, 'R', wr); book.position.copy(wl).add(wr).multiplyScalar(.5).addScaledVector(fwd, .06); book.position.y += .06; book.rotation.set(0, a.yaw, 0); book.rotateX(-.75); }
    if (crate?.visible) {
      const u = crate.userData;
      if (u.mode === 'carry') { wristPos(a, 'L', wl); wristPos(a, 'R', wr); crate.position.copy(wl).add(wr).multiplyScalar(.5).addScaledVector(fwd, .14); crate.position.y -= .2; crate.rotation.set(0, a.yaw, 0); crate.scale.setScalar(1); }
      else if (u.mode === 'ground') { crate.position.set(u.at[0], 0, u.at[1]); crate.rotation.set(0, 0, 0); crate.scale.setScalar(1); }
      else if (u.mode === 'build') { crate.position.set(u.at[0], 0, u.at[1]); crate.rotation.set(0, u.yaw + Math.PI / 2, 0); crate.scale.set(1, .12 + .88 * (u.done || 0), 1); }
    }
  }

  // Hover and click: who they are, what they wear, and the way to it.
  const ray = new T.Raycaster(), ndc = new T.Vector2(), head = new T.Vector3(); const headBone = new T.Vector3(); let hover = null;
  function hitTest(e) {
    if (e.target.closest?.('a,button,input,select')) return null;
    const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); const hits = ray.intersectObjects([...onStage].filter(a => a.root.visible).map(a => a.hit), false);
    return hits[0]?.object.userData.actor || null;
  }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const label = a => `<b>${esc(a.name)}</b> · ${esc(a.role)}<i>${esc(a.bio)}</i><span class="wears">Wearing ${esc(a.entry.name)}, ${a.color} <span aria-hidden="true">↗</span></span>`;
  HERO.addEventListener('pointermove', e => { const a = hitTest(e); if (a !== hover) { hover = a; HERO.classList.toggle('hero-crowd-hover', !!a); tag.innerHTML = a ? label(a) : ''; tag.classList.toggle('on', !!a); } });
  HERO.addEventListener('pointerleave', () => { hover = null; HERO.classList.remove('hero-crowd-hover'); tag.classList.remove('on'); });
  HERO.addEventListener('click', e => { const a = hitTest(e); if (!a) return; e.preventDefault(); location.href = `${a.entry.href}&color=${encodeURIComponent(a.color)}`; });
  function placeTag() {
    if (!hover || !onStage.has(hover)) { if (tag.classList.contains('on')) { hover = null; tag.classList.remove('on'); HERO.classList.remove('hero-crowd-hover'); } return; }
    head.set(hover.x, hover.y + hover.height + .18, hover.z).project(camera);
    tag.style.transform = `translate(${(head.x + 1) / 2 * HERO.clientWidth}px,${(1 - head.y) / 2 * HERO.clientHeight}px) translate(-50%,-100%)`;
  }

  // Loop: only while the hero is on screen and the tab visible.
  let visible = true, last = 0, clock = 0, nextCue = 0, nextBuild = 0, raf = 0, bumps = 0, leaps = 0, shots = 0, kills = 0, claws = 0;
  // While the splash covers the page, only build; when it closes, the ones ready come straight in.
  const coverUp = () => document.body.classList.contains('btr-cover-open');
  let wasCovered = coverUp();
  new MutationObserver(() => { const up = coverUp(); if (wasCovered && !up) { quickLeft = Math.max(quickLeft, 2); nextCue = clock; } wasCovered = up; wake(); })
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; wake(); }).observe(HERO);
  document.addEventListener('visibilitychange', wake);
  function wake() { if (visible && !document.hidden && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0; if (!visible || document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
    if (clock > nextBuild && !building) {
      const zombies = pool.filter(a => a.zombie).length, people = pool.length - zombies;
      if (people < POOL - ZOMBIES) build(false);
      else if (zombies < ZOMBIES) build(true);
      else { const old = idle().sort((p, q) => p.born - q.born)[0]; if (old && now - old.born > 45000) { retire(old); build(false); } }
      nextBuild = clock + (pool.length < POOL ? .5 : 8);
    }
    if (coverUp()) { raf = requestAnimationFrame(frame); return; }
    if (clock > nextCue) { cue(); nextCue = clock + (quickLeft > 0 && idle().length ? .7 : onStage.size ? rnd(1.2, 3.2) : .25); }
    for (const a of [...onStage]) {
      const px = a.x, pz = a.z;
      // One actor's bad step must never stop the whole crowd: it just leaves.
      try { tick(a, dt); } catch (err) { console.warn('Hero crowd:', err.message); leave(a); }
      if (!Number.isFinite(a.x + a.z + a.y)) { console.warn('Hero crowd: lost position', JSON.stringify({ step: a.step, kx: a.kx, speed: a.speed, px, pz }, (k, v) => k === 'layer' || k === 'meet' || k === 'fight' || k === 'hunt' ? undefined : v)); leave(a); }
      if (!onStage.has(a)) continue;
      // Knock: velocity from bumps, shots and claws, worn off by friction.
      a.x += a.kx * dt; a.z += a.kz * dt; const fr = Math.exp(-4.5 * dt); a.kx *= fr; a.kz *= fr;
      a.vx = dt ? (a.x - px) / dt : 0; a.vz = dt ? (a.z - pz) / dt : 0;
    }
    collide();
    for (const a of onStage) { place(a); a.model.animate(clock); placeProps(a); if (clock > (a.dressAt || 0)) { a.dressAt = clock + .7; dressBody(a); } }
    for (let i = effects.length - 1; i >= 0; i--) { const e = effects[i]; e.t += dt; e.o.material.opacity = 1 - e.t / e.life; if (e.t > e.life) { e.o.removeFromParent(); e.o.geometry?.dispose?.(); e.o.material.dispose(); effects.splice(i, 1); } }
    placeTag(); placeBubbles();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  wake();
  const scenes = { stroll, dash, approach, drop, climb, reader, builder, carrier };
  window.btrHeroCrowd = {
    meet: () => { const f = idle(); if (f.length >= 2) { meet(f[0], f[1]); return true; } return false; },
    chase: () => { const f = idle(); if (f.length >= 2) { chase(f[0], f[1]); return true; } return false; },
    battle: () => { const f = idle(), z = idle(true); if (f.length && z.length) { battle(f[0], z.slice(0, phone ? 1 : 2)); return true; } return false; },
    play: name => { const f = idle(); if (f.length && scenes[name]) { scenes[name](f[0]); return true; } return false; },
    hold: on => { nextCue = on ? 1e9 : clock; },
    // Someone stands in the middle; a runner comes through their lane and leaps over them (leap) or hits them.
    blocker: () => { const a = idle()[0]; if (!a) return false; enter(a, -1, 0); a.steps = [go(0, 0, 1.4), { face: 'camera' }, { clip: 'foldArms', dur: 9, loop: true }, go(edge(1, 0), 0, 1.4)]; return true; },
    runner: leap => { const a = idle()[0]; if (!a) return false; enter(a, 1, 0); a.leaper = !!leap; a.steps = [go(edge(-1, 0), 0, 5.2)]; return true; },
    debug: () => [...onStage].map(a => ({ name: a.name, x: +a.x.toFixed(2), z: +a.z.toFixed(2), t: +a.t.toFixed(1), step: JSON.stringify(a.step, (k, v) => ['layer', 'meet', 'fight', 'hunt', 'from', 'dest'].includes(k) ? undefined : v), next: a.steps.slice(0, 3).map(t => Object.keys(t).join('+')), planted: a.planted, down: a.down })),
    state: () => ({ pool: pool.length, zombies: pool.filter(a => a.zombie).length, knowledge: K.size, bumps, leaps, shots, kills, claws,
      onStage: [...onStage].map(a => ({ id: a.id, name: a.name, role: a.role, says: a.saying ? a.bubble.textContent : null, x: +a.x.toFixed(2), y: +a.y.toFixed(2), z: +a.z.toFixed(2), step: a.step && Object.keys(a.step)[0], hp: a.hp, dead: a.dead })), building, phone, hasBones: !!pool[0]?.model.byName?.['wrist.R'], hasHead: !!pool[0]?.model.byName?.head }),
  };
}

if (allowed()) {
  // As soon as the page is read, not after every photo: the body builder is what takes time.
  const run = () => (window.requestIdleCallback || setTimeout)(() => start().catch(e => console.warn('Hero crowd:', e.message)), { timeout: 700 });
  // They stand at the top of the products page, behind the turning piece: several MB of bodies and clips, so they are
  // fetched only once the page has loaded and the piece has had a moment to itself.
  const go = () => { if (document.readyState === 'complete') setTimeout(run, 1800); else addEventListener('load', () => setTimeout(run, 1800), { once: true }); };
  if (document.readyState !== 'loading') go(); else addEventListener('DOMContentLoaded', go, { once: true });
}
