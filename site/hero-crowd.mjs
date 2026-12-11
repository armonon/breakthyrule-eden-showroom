// The home hero's crowd: random Eden characters, dressed in the store's own tees, crewnecks and hoodies over jeans,
// cargos or trousers, walk, run, stop, dance, wave and meet each other across the bottom of the hero, over the photos
// and under the title. Built with the game's character system (site/lab-character.mjs: random bodies like the
// creator's Randomize, fitted store garments from character-wardrobe.js, bodies generated in a worker) and the game's
// clips (character-anim.js). Hover a character for what they wear; click to open that product.
// Off with ?crowd=0, for reduced motion, Save-Data, no WebGL; it sleeps while the hero is off screen or the tab hidden.
// Everyone has a name and a role from the game's world (site/hero-crowd-lore.mjs); when two meet they hold a short
// conversation in speech bubbles, strollers say a line to the viewer, runners shout as they pass.
// Debug: window.btrHeroCrowd.state()
import { loadCharacterSystem, randomCharacter } from '/site/lab-character.mjs';
import { NAMES, ROLES, TALKS, ASIDES, SHOUTS, fill } from '/site/hero-crowd-lore.mjs?v=1';

const HERO = document.getElementById('wearer-hero');
const params = new URLSearchParams(location.search);
const BOTTOMS = ['baggy_jeans', 'baggy_jeans', 'cargo_pants', 'uniform_trousers'], SHOES = ['sneakers', 'sneakers', 'shoes01', 'shoes02'];
// Bottom colours by cut: denim blues and black for jeans, olive, khaki, black and stone for cargos, greys and navy for trousers.
const BOTTOM_COLORS = { baggy_jeans: ['#3d5878', '#2b3d57', '#5d7896', '#1c1d21', '#8fa4b8'], cargo_pants: ['#4d5236', '#8a7b5c', '#1f2021', '#a89f8a', '#5b4636'], uniform_trousers: ['#2a2c31', '#6d6f73', '#1f2536', '#9a958a'] };
const KINDS = ['tee', 'crewneck', 'hoodie'];
const EMOTES = [['wave', 2.6], ['dance', 6], ['danceCool', 6], ['cheer', 2.8], ['clap', 2.6], ['lookAround', 3.2], ['foldArms', 3.4], ['nod', 2]];
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const damp = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function allowed() {
  if (!HERO || params.get('crowd') === '0') return false;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

async function start() {
  const T = window.THREE; if (!T) return;
  const phone = innerWidth < 720 || matchMedia('(pointer: coarse)').matches;
  const MAX_ON = phone ? 2 : 4, POOL = phone ? 3 : 6;
  const { schema, R } = await loadCharacterSystem();
  const W = window.BTRWardrobe; await W.load(); await window.GardenAnim?.load?.();
  const garments = W.entries().filter(e => e.kind === 'garment' && e.wearable && ['tee', 'crewneck', 'hoodie', 'longsleeve'].includes(e.garment));
  if (!garments.length) return;

  // Stage: a see-through canvas between the photos and the title.
  const layer = document.createElement('div'); layer.className = 'hero-crowd'; layer.setAttribute('aria-hidden', 'true');
  const tag = document.createElement('div'); tag.className = 'hero-crowd-tag'; layer.append(tag);
  HERO.querySelector('.wearer-shade')?.after(layer) ?? HERO.append(layer);
  const talkLayer = document.createElement('div'); talkLayer.className = 'hero-crowd-talk'; talkLayer.setAttribute('aria-live', 'off'); HERO.append(talkLayer);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: !phone, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.AgXToneMapping; renderer.toneMappingExposure = 1.55;
  layer.prepend(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, .5, 60);
  scene.add(new T.HemisphereLight(0xfff0d2, 0x3a3020, 1.5));
  const key = new T.DirectionalLight(0xffe2b0, 2.4); key.position.set(-4, 6, 7); scene.add(key);
  const rim = new T.DirectionalLight(0x9fc4ff, 1.6); rim.position.set(3, 4, -6); scene.add(rim);
  const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat = new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .55 });
  const hitGeo = new T.CylinderGeometry(.32, .32, 1, 8).translate(0, .5, 0), hitMat = new T.MeshBasicMaterial({ visible: false });

  // Frame. The plain hero: a 1.7 m person stands about 60% (phone 46%) of the hero tall, feet a little above the bottom
  // rule. The live site's cursive hero (html[data-btr-script=ballet], added at publish time by a Netlify snippet) is
  // taller than the screen with the wordmark across the foot of the first screen: there people stand just behind the
  // top of the wordmark, inside the first screen, sized to what is visible.
  let halfW = 6;
  function resize() {
    const w = HERO.clientWidth, h = HERO.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.25 : 1.6)); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = w < 720, title = document.getElementById('wearer-title');
    let floorPx = h - (narrow ? 30 : 64), charPx = (narrow ? .46 : .6) * h;
    if (document.documentElement.dataset.btrScript === 'ballet' && title) {
      const heroTop = HERO.getBoundingClientRect().top + scrollY, t = title.getBoundingClientRect(), titleTop = t.top + scrollY - heroTop;
      floorPx = Math.max(h * .45, Math.min(titleTop + t.height * .35, innerHeight - heroTop - 18, h - 20));
      charPx = (narrow ? .52 : .6) * floorPx;
    }
    const viewH = 1.7 * h / charPx, floorFromBottom = (h - floorPx) / h;
    const D = viewH / 2 / Math.tan(T.MathUtils.degToRad(camera.fov / 2)), cy = viewH / 2 - floorFromBottom * viewH;
    camera.position.set(0, cy + .45, D); camera.lookAt(0, cy, 0); camera.updateProjectionMatrix();
    halfW = viewH * camera.aspect / 2;
  }
  resize(); new ResizeObserver(resize).observe(HERO);
  // The cursive wordmark arrives after us (a deferred snippet): re-frame when it switches on or the title resizes.
  new MutationObserver(resize).observe(document.documentElement, { attributes: true, attributeFilter: ['data-btr-script'] });
  const titleEl = document.getElementById('wearer-title'); if (titleEl) new ResizeObserver(resize).observe(titleEl);

  // Cast: a pool of dressed people, built one at a time in the worker, refreshed now and then for new faces.
  const pool = [], onStage = new Set();
  let building = false, made = 0;
  async function build() {
    if (building) return; building = true;
    try {
      const kind = pick(KINDS), e = pick(garments.filter(g => g.garment === kind).length ? garments.filter(g => g.garment === kind) : garments), colors = Object.keys(e.assets).filter(c => e.assets[c]), color = pick(colors);
      const c = randomCharacter(schema, R);
      c.appearance.baseBottom = pick(BOTTOMS); c.appearance.baseBottomColor = pick(BOTTOM_COLORS[c.appearance.baseBottom]); c.appearance.baseShoes = pick(SHOES);
      c.outfit = { items: [{ slot: e.slot, config: W.defaultConfig(e, { color }) }] };
      const model = await new Promise((res, rej) => {
        const m = window.GardenCharacter.create(T, c); m.root.visible = false;
        if (m.characterId === 'ara3d') return res(m);
        const to = setTimeout(() => rej(Error('slow build')), 60000); m.onCharacterReady = x => { clearTimeout(to); res(x); };
      });
      const root = model.root; root.visible = false; scene.add(root);
      // On a see-through canvas, blended hair cards (straight alpha) leave pale fringes and specks where they meet the
      // empty background: premultiplied blending writes the right alpha, so hair edges stay soft and dark.
      root.traverse(o => { for (const m of [].concat(o.material || [])) if (m.transparent && !m.premultipliedAlpha) { m.premultipliedAlpha = true; m.needsUpdate = true; } });
      const blob = new T.Mesh(blobGeo, blobMat); blob.scale.set(.9, 1, .6); scene.add(blob); blob.visible = false;
      const hit = new T.Mesh(hitGeo, hitMat); hit.scale.y = model.height || 1.7; root.add(hit);
      const taken = new Set(pool.map(p => p.name)), who = pick(ROLES);
      const bubble = document.createElement('div'); bubble.className = 'hero-crowd-bubble'; talkLayer.append(bubble);
      const actor = { id: ++made, name: pick(NAMES.filter(n => !taken.has(n))) || pick(NAMES), role: who.role, bio: who.bio, bubble, saying: 0, model, root, blob, hit, entry: e, color, x: 0, z: 0, yaw: 0, want: 0, speed: 0, steps: [], step: null, t: 0, born: performance.now() };
      hit.userData.actor = actor; pool.push(actor);
    } catch (err) { console.warn('Hero crowd:', err.message); }
    finally { building = false; }
  }
  function retire(a) {
    pool.splice(pool.indexOf(a), 1); a.blob.removeFromParent(); a.bubble.remove();
    window.GardenCharacterMotion?.bodies?.delete?.(a.model); window.GardenCharacter.dispose?.(a.model);
  }
  const idle = () => pool.filter(a => !onStage.has(a));

  // Scripts. Each actor runs a list of steps: go (to x at a speed), face (a yaw, the camera or a partner),
  // clip (an authored animation for a while), wait, meet (wait for the partner to arrive), leave.
  const lane = () => pick([-1.4, -.7, 0, .5]);
  const edge = side => side * (halfW + 1.2);
  function enter(a, side, z) { a.step = null; a.t = 0; a.x = edge(side); a.z = z; a.yaw = a.want = side < 0 ? Math.PI / 2 : -Math.PI / 2; a.speed = 0; a.root.position.set(a.x, 0, a.z); a.root.rotation.y = a.yaw; a.root.visible = a.blob.visible = true; onStage.add(a); }
  function stroll(a) {
    const side = Math.random() < .5 ? -1 : 1, z = lane(), pace = rnd(1.15, 1.6); enter(a, side, z);
    const s = []; if (Math.random() < .7) { const [id, dur] = pick(EMOTES); s.push({ go: rnd(-.55, .55) * halfW, pace }, { face: 'camera' }, { clip: id, dur: id.startsWith('dance') ? rnd(4, 7) : Math.max(dur, 3.2), loop: id.startsWith('dance') || id === 'foldArms', say: Math.random() < .75 ? fill(pick(ASIDES), a) : null }); }
    s.push({ go: edge(-side), pace }); a.steps = s;
  }
  function dash(a) {
    const side = Math.random() < .5 ? -1 : 1, z = lane(); enter(a, side, z);
    const pace = rnd(3.2, 5.6), shout = Math.random() < .6 ? pick(SHOUTS) : null; a.steps = Math.random() < .35 ? [{ go: rnd(-.3, .3) * halfW, pace, say: shout }, { clip: 'cheer', dur: 2.4 }, { go: edge(-side), pace }] : [{ go: edge(-side), pace, say: shout, sayFor: 2.6 }];
  }
  // A meeting: walk in from both sides, stop face to face, talk in turns (the speaker talks with their hands, the
  // listener nods now and then), then a closing gesture and on their way.
  const sayTime = t => Math.min(5.5, Math.max(2.3, 1.5 + t.length * .055));
  function meet(a, b) {
    const z = lane(), at = rnd(-.35, .35) * halfW, sync = { need: 2, n: 0 };
    enter(a, -1, z); enter(b, 1, z + .05);
    const pace = rnd(1.2, 1.5), lines = pick(TALKS);
    const end = pick([['cheer', 'cheer'], ['clap', 'cheer'], ['dance', 'danceCool'], ['nod', 'wave'], ['clap', 'clap']]);
    const sa = [{ go: at - .5, pace }, { meet: sync }, { face: b }], sb = [{ go: at + .5, pace }, { meet: sync }, { face: a }];
    lines.forEach((raw, i) => {
      const them = i % 2 ? sb : sa, line = fill(raw, a, b), dur = sayTime(line), listen = i % 2 ? sa : sb;
      them.push({ clip: pick(['talk', 'idleTalk', 'talk']), dur, loop: true, say: line });
      listen.push(Math.random() < .4 ? { clip: 'nod', dur } : { wait: dur });
    });
    sa.push({ clip: end[0], dur: end[0].startsWith('dance') ? 4.5 : 2.6, loop: end[0].startsWith('dance') }, { go: edge(1), pace });
    sb.push({ clip: end[1], dur: end[1].startsWith('dance') ? 4.5 : 2.6, loop: end[1].startsWith('dance') }, { go: edge(-1), pace });
    a.steps = sa; b.steps = sb;
  }
  function chase(a, b) {
    const side = Math.random() < .5 ? -1 : 1, z = lane(); enter(a, side, z); enter(b, side, z + .3); b.x -= side * 1.6; b.root.position.x = b.x;
    const stop = rnd(-.25, .25) * halfW, sync = { need: 2, n: 0 };
    a.steps = [{ go: stop, pace: 4.4, say: pick(['Can’t catch me!', 'Race you to the tram!', 'Last one to Eden buys the hoodie!']), sayFor: 2.4 }, { meet: sync }, { face: 'camera' }, { clip: 'cheer', dur: 2.6, say: 'Undefeated.' }, { go: edge(-side), pace: 1.4 }];
    b.steps = [{ go: stop - side * .9, pace: 5.2 }, { meet: sync }, { face: a }, { clip: 'clap', dur: 2.6, say: pick(['Rematch at the Orchard Court.', 'You cheated. You wore the light one.', 'Okay, okay. Respect.']) }, { go: edge(-side), pace: 1.5 }];
  }
  function cue() {
    const free = idle().sort(() => Math.random() - .5); if (!free.length || onStage.size >= MAX_ON) return;
    const room = MAX_ON - onStage.size, r = Math.random();
    if (free.length >= 2 && room >= 2 && r < .3) meet(free[0], free[1]);
    else if (free.length >= 2 && room >= 2 && r < .45) chase(free[0], free[1]);
    else if (r < .75) stroll(free[0]); else dash(free[0]);
  }

  function speak(a, text, dur) { a.bubble.textContent = text; a.bubble.classList.add('on'); a.saying = clock + dur; }
  function hush(a) { a.saying = 0; a.bubble.classList.remove('on'); }
  function placeBubbles() {
    const w = HERO.clientWidth, h = HERO.clientHeight;
    for (const a of pool) {
      if (!a.saying) continue;
      if (clock > a.saying || !onStage.has(a)) { hush(a); continue; }
      head.set(a.x, (a.model.height || 1.7) + .16, a.z).project(camera);
      a.bubble.style.transform = `translate(${Math.max(90, Math.min(w - 90, (head.x + 1) / 2 * w))}px,${Math.max(80, (1 - head.y) / 2 * h)}px) translate(-50%,-100%)`;
    }
  }
  function face(a, target) { a.want = target === 'camera' ? 0 : typeof target === 'number' ? target : Math.atan2(target.x - a.x, target.z - a.z); }
  function tick(a, dt) {
    const m = a.model.handle?.motion;
    if (!a.step) { a.step = a.steps.shift() || { leave: true }; a.t = 0; const s = a.step;
      if (s.face !== undefined) face(a, s.face);
      if (s.clip && window.GardenAnim?.has?.(s.clip)) { s.layer = m?.play(s.clip, { fade: .3, loop: !!s.loop, mask: 'full', weight: 1 }); }
      if (s.meet) s.meet.n++;
      if (s.say) speak(a, s.say, s.sayFor || s.dur || 3);
    }
    const s = a.step; a.t += dt; let done = false;
    if (s.go !== undefined) {
      const d = s.go - a.x, dir = Math.sign(d) || 1; a.want = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      const slow = Math.min(1, Math.abs(d) / Math.max(.6, s.pace * .45));
      a.speed = damp(a.speed, s.pace * slow, 3.2, dt); a.x += dir * Math.min(Math.abs(d), a.speed * dt);
      done = Math.abs(s.go - a.x) < .03;
    } else { a.speed = damp(a.speed, 0, 6, dt); }
    if (s.face !== undefined) done = a.t > .7;
    if (s.clip) done = a.t > s.dur;
    if (s.wait !== undefined) done = a.t > s.wait;
    if (s.meet) done = s.meet.n >= s.meet.need || a.t > 12;
    if (s.leave) { hush(a); a.root.visible = a.blob.visible = false; onStage.delete(a); if (m) m.stop(null, .1); return; }
    if (done) { if (s.clip) m?.stop(s.clip, .35); a.step = null; }
    a.yaw += wrap(a.want - a.yaw) * (1 - Math.exp(-7 * dt));
    a.root.position.set(a.x, 0, a.z); a.root.rotation.y = a.yaw;
    a.blob.position.set(a.x, .01, a.z);
  }

  // Hover and click: what they wear, and the way to it.
  const ray = new T.Raycaster(), ndc = new T.Vector2(), head = new T.Vector3(); let hover = null;
  function hitTest(e) {
    if (e.target.closest?.('a,button,input,select')) return null;
    const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); const hits = ray.intersectObjects([...onStage].map(a => a.hit), false);
    return hits[0]?.object.userData.actor || null;
  }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const label = a => `<b>${esc(a.name)}</b> · ${esc(a.role)}<i>${esc(a.bio)}</i><span class="wears">Wearing ${esc(a.entry.name)}, ${a.color} <span aria-hidden="true">↗</span></span>`;
  HERO.addEventListener('pointermove', e => { const a = hitTest(e); if (a !== hover) { hover = a; HERO.classList.toggle('hero-crowd-hover', !!a); tag.innerHTML = a ? label(a) : ''; tag.classList.toggle('on', !!a); } });
  HERO.addEventListener('pointerleave', () => { hover = null; HERO.classList.remove('hero-crowd-hover'); tag.classList.remove('on'); });
  HERO.addEventListener('click', e => { const a = hitTest(e); if (!a) return; e.preventDefault(); location.href = `${a.entry.href}&color=${encodeURIComponent(a.color)}`; });
  function placeTag() {
    if (!hover || !onStage.has(hover)) { if (tag.classList.contains('on')) { hover = null; tag.classList.remove('on'); HERO.classList.remove('hero-crowd-hover'); } return; }
    head.set(hover.x, (hover.model.height || 1.7) + .18, hover.z).project(camera);
    tag.style.transform = `translate(${(head.x + 1) / 2 * HERO.clientWidth}px,${(1 - head.y) / 2 * HERO.clientHeight}px) translate(-50%,-100%)`;
  }

  // Loop: only while the hero is on screen and the tab visible.
  let visible = true, last = 0, clock = 0, nextCue = .5, nextBuild = 0, raf = 0;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; wake(); }).observe(HERO);
  document.addEventListener('visibilitychange', wake);
  function wake() { if (visible && !document.hidden && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0; if (!visible || document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
    if (clock > nextBuild && !building) {
      if (pool.length < POOL) build();
      else { const old = idle().sort((p, q) => p.born - q.born)[0]; if (old && now - old.born > 45000) { retire(old); build(); } }
      nextBuild = clock + (pool.length < POOL ? .5 : 8);
    }
    if (clock > nextCue) { cue(); nextCue = clock + rnd(1.2, 3.4); }
    for (const a of [...onStage]) { tick(a, dt); a.model.animate(clock); }
    placeTag(); placeBubbles();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  wake();
  window.btrHeroCrowd = { meet: () => { const f = idle(); if (f.length >= 2) { meet(f[0], f[1]); return true; } return false; }, debug: () => pool.map(a => ({ id: a.id, on: onStage.has(a), vis: a.root.visible, x: +a.x.toFixed(2), step: a.step && JSON.stringify(a.step, (k, v) => k === 'layer' ? undefined : v && v.root ? 'actor' + v.id : v), left: a.steps.length })), state: () => ({ pool: pool.length, onStage: [...onStage].map(a => ({ id: a.id, name: a.name, role: a.role, says: a.saying ? a.bubble.textContent : null, wears: a.entry.id, color: a.color, x: +a.x.toFixed(2), step: a.step && Object.keys(a.step)[0] })), building, phone }) };
}

if (allowed()) {
  const go = () => (window.requestIdleCallback || setTimeout)(() => start().catch(e => console.warn('Hero crowd:', e.message)), { timeout: 2500 });
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
}
