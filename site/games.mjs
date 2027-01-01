/* The games page (showroom-start.html): the picked game's picture, words and PLAY, and the 3D apple that looks at it.
   Pointing at a Polaroid picks it and a press plays it; on a touch screen the first press picks and the second, or PLAY,
   plays. A press on the apple picks a game for you, a drag turns it. The apple's still stands until the model is in, and
   stays with Save-Data, reduced motion or no real graphics chip (?gl=full forces it). Debug: window.btrGames. */
const $ = id => document.getElementById(id);
const cards = [...document.querySelectorAll('.choice')], say = $('say'), play = $('play'), apple = $('apple'), view = document.querySelector('.view');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches;

// Options like ?night=1 go along to whichever game is picked. Netlify's clean links turn href="/showroom.html" into
// "/showroom", which is this page (netlify.toml), so the garden's real address is set here.
for (const a of [...cards, play]) {
  const own = a.getAttribute('href').replace(/^\/showroom(?:\.html)?(?=$|[?#])/, '/showroom.html');
  a.href = own + (location.search ? (own.includes('?') ? location.search.replace('?', '&') : location.search) : '');
}

let picked = $('multi'), turn = 0;
const about = new Map(cards.map(card => [card, [card.querySelector('.about').textContent, card.querySelector('.about.warn')?.textContent || '']]));
function write() {
  const [text, warn] = about.get(picked), [words, warning] = say.querySelectorAll('p');
  say.querySelector('strong').textContent = picked.querySelector('strong').textContent;
  words.textContent = text; warning.textContent = warn; warning.hidden = !warn;
  play.textContent = picked.id === 'character' ? 'MAKE' : 'PLAY'; play.href = picked.href;
}
async function pick(card) {
  if (card === picked) return;
  picked.removeAttribute('aria-current'); picked = card; card.setAttribute('aria-current', 'true');
  write(); look?.nudge();
  const mine = ++turn, next = new Image(); next.className = 'is-new'; next.alt = ''; next.src = card.dataset.picture;
  if (card.id === 'dimintorman') next.style.objectPosition = '54% 50%';
  try { await next.decode(); } catch { return; }
  if (mine !== turn) return;
  view.append(next); next.offsetWidth; next.className = '';
  setTimeout(() => { while (view.children.length > 1 && view.lastChild !== view.firstChild && next.isConnected && view.firstChild !== next) view.firstChild.remove(); }, reduce ? 0 : 380);
}
// The page a game opens on is asked for as soon as it is picked by hand, so the press finds it there.
const fetched = new Set();
function ahead(card) {
  const page = card.getAttribute('href'); if (fetched.has(page) || navigator.connection?.saveData) return; fetched.add(page);
  document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: page }));
}
let settle = 0;
for (const card of cards) {
  card.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { clearTimeout(settle); settle = setTimeout(() => { pick(card); ahead(card); }, 60); } });
  card.addEventListener('pointerleave', () => clearTimeout(settle));
  card.addEventListener('focus', () => { if (card.matches(':focus-visible')) pick(card); });
  let kind = '';
  card.addEventListener('pointerdown', event => { kind = event.pointerType; });
  card.addEventListener('click', event => {
    const fingers = kind === 'touch' || (touch && !kind); kind = '';
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    if (fingers && card !== picked) { event.preventDefault(); pick(card); ahead(card); return; }
    if (card.id === 'character') { event.preventDefault(); make(); }
  });
}
play.addEventListener('click', event => {
  if (picked.id === 'character' && !(event.metaKey || event.ctrlKey || event.shiftKey || event.button)) { event.preventDefault(); make(); }
});

// Create your character opens right here, over the page (the creator of the garden and the Lab, saved on this device).
// If it cannot load, the link's own address opens it in the garden instead.
const maker = $('character'), LAB = '/site/lab-character.mjs?v=maker-1';
let making = false, three = null;
const add = src => new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src, async: false, onload: ok, onerror: no }))); // async: false = side by side, but run in this order
// The creator needs three.js too, also where the apple stays a picture.
const engine = () => three ||= window.THREE ? Promise.resolve() : Promise.all([add('/assets/three.min.js?v=187'), add('/asset-loader.js?v=hung-1')]).catch(error => { three = null; throw error; });
const reach = () => { const first = engine(); return Promise.all([first, import(LAB).then(m => m.readyCreator())]).catch(() => {}); };
for (const e of ['pointerenter', 'pointerdown', 'focus']) maker.addEventListener(e, reach, { once: true, passive: true });
async function make() {
  if (making) return; making = true;
  const note = text => { about.get(maker)[0] = text; if (picked === maker) write(); }, was = about.get(maker)[0];
  pick(maker); note('Opening…'); maker.setAttribute('aria-busy', 'true');
  let saved = false;
  try {
    await engine(); const { openCreator } = await import(LAB);
    await openCreator({ wearLabel: 'Use this character', onSaved() { saved = true; note('Saved. Your character is ready to play.'); } });
    if (!saved) note(was);
  } catch (error) { console.warn('The creator could not open here', error); if (!$('character-dialog')?.open) location.href = maker.href; }
  finally { making = false; maker.removeAttribute('aria-busy'); }
}

// ---------- the apple ----------
let look = null, moved = false;
apple.addEventListener('click', () => {
  if (moved) { moved = false; return; }
  const games = cards.filter(card => card !== picked && card !== maker); pick(games[Math.floor(Math.random() * games.length)]); look?.wobble();
});
async function live() {
  if (reduce || navigator.connection?.saveData) return;
  await add('/site/gpu.js?v=1'); if (window.btrSoftwareGL?.()) return;
  await engine();
  const T = window.THREE, scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 100), canvas = apple.querySelector('canvas');
  const gltf = await window.showroomAssets.model('/models/apple/apple-light.glb?v=1');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.outputColorSpace = T.SRGBColorSpace;
  scene.add(new T.HemisphereLight(0xffffff, 0x655d50, 2.3));
  for (const [color, power, x, y, z] of [[0xfff4e3, 3.6, -3, 4, 5], [0xdce8ff, 2, 4, 1, -3]]) { const light = new T.DirectionalLight(color, power); light.position.set(x, y, z); scene.add(light); }
  const model = gltf.scene, body = new T.Group(); body.add(model); scene.add(body);
  model.updateMatrixWorld(true);
  const ball = new T.Box3().setFromObject(model).getBoundingSphere(new T.Sphere()), k = 1.5 / ball.radius;
  model.scale.multiplyScalar(k); model.position.sub(ball.center.clone()).multiplyScalar(k);
  camera.position.z = 4.5; model.updateMatrixWorld(true);
  // The leaves swing from their stem and the pupil slides over the eye: each hangs in a group placed in the apple's own space.
  const hang = (name, x, y, z) => { const part = model.getObjectByName(name); if (!part) return null; const group = new T.Group(), home = part.parent; group.position.set(x, y, z); home.add(group); group.updateMatrixWorld(true); group.attach(part); return group; };
  const leaves = hang('leaves', 0, .49, 0), pupil = hang('pupil', 0, 0, 0), tangent = new T.Vector3(Math.cos(.55), 0, -Math.sin(.55));

  let yaw = 0, pitch = 0, spin = 0, drag = 0, wobbled = 9, last = 0, frame = 0, seen = true, mouse = null, eyeX = 0, eyeY = 0, held = null;
  look = { nudge() { if (wobbled > .5) wobbled = .35; }, wobble() { wobbled = 0; spin += Math.PI * 2; } };
  const size = () => { const w = apple.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr); renderer.setSize(w, w, false); };
  function draw(now) {
    frame = 0; if (!seen || document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    // Towards the picked game, and a little towards the pointer.
    const box = apple.getBoundingClientRect(), card = picked.getBoundingClientRect(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    const clamp = v => Math.max(-1, Math.min(1, v));
    let dx = clamp((card.x + card.width / 2 - cx) / 420), dy = clamp((card.y + card.height / 2 - cy) / 420);
    if (mouse && mouse.over) { dx = dx * .35 + clamp((mouse.x - cx) / 420) * .65; dy = dy * .35 + clamp((mouse.y - cy) / 420) * .65; }
    const ease = 1 - Math.exp(-dt * 5), quick = 1 - Math.exp(-dt * 11);
    spin *= Math.exp(-dt * 3.2); if (!held) drag *= Math.exp(-dt * 1.4);
    yaw += (dx * .5 + Math.sin(now / 2100) * .07 - yaw) * ease; pitch += (dy * .24 + Math.sin(now / 1700) * .025 - pitch) * ease;
    body.rotation.set(pitch, yaw + drag - spin, 0); body.position.y = Math.sin(now / 1300) * .025;
    eyeX += (dx - eyeX) * quick; eyeY += (dy - eyeY) * quick;
    if (pupil) pupil.position.set(tangent.x * eyeX * .038, -eyeY * .02, tangent.z * eyeX * .038);
    wobbled += dt; const swing = Math.exp(-3.7 * wobbled);
    leaves?.rotation.set(.07 * swing * Math.sin(21 * wobbled), 0, .17 * swing * Math.sin(24 * wobbled) + .012 * Math.sin(now / 900));
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }
  const wake = () => { if (!frame && seen && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') mouse = { x: event.clientX, y: event.clientY, over: !event.target.closest?.('.choice') };
    if (held?.id === event.pointerId) { drag = held.drag + (event.clientX - held.x) * .01; if (Math.abs(event.clientX - held.x) > 6) moved = true; }
  }, { passive: true });
  apple.addEventListener('pointerdown', event => { moved = false; drag = Math.atan2(Math.sin(drag), Math.cos(drag)); held = { id: event.pointerId, x: event.clientX, drag }; apple.setPointerCapture(event.pointerId); });
  for (const e of ['pointerup', 'pointercancel']) apple.addEventListener(e, () => { if (held) drag = Math.atan2(Math.sin(drag), Math.cos(drag)); held = null; });
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }).observe(apple);
  document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake);
  canvas.addEventListener('webglcontextlost', () => apple.classList.remove('is-live'));
  new ResizeObserver(size).observe(apple); size();
  await window.btrWarm3D?.(renderer, body, camera, scene);
  wake(); requestAnimationFrame(() => requestAnimationFrame(() => apple.classList.add('is-live')));
}
write();
window.btrGames = { pick: id => pick($(id)), state: () => ({ picked: picked.id, live: apple.classList.contains('is-live') }) };
const begin = () => (window.requestIdleCallback || setTimeout)(() => live().catch(error => console.warn('The apple stays a picture', error)));
if (document.readyState === 'complete') begin(); else addEventListener('load', begin, { once: true });
