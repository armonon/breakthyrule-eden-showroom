// The bookcase on the Library page (#read): a walnut case in real 3D, with the PDFs facing out along the top and every
// other book standing spine out below. mountBookcase(host, rows, options) draws it; the bindings are site/bookcase-art.mjs.
// The picture is still, so its light is built up over many quick frames, each with the lamp and the room's light coming
// from a slightly different place: soft shadows, dark corners and smooth edges come out of the average. A book that moves
// is drawn on its own over that picture. With options.under it works behind the saved picture (site/bookcase-still.mjs)
// and says onReady when its own is finished; open() then hands it the buttons. Every book is also a real button over its place, for keyboards and readers.
import { PX, binding, jacketSpine, toneOf, wood, pages, plate, loadFonts, seeded } from '/site/bookcase-art.mjs?v=rr1ece77ee11';

const SIDE = 3.2, BOARD = 2.3, TOP = 2.6, FOOT = 4.4, DEEP = 25, FAR = 175;
const phoneLike = () => matchMedia('(pointer:coarse)').matches;
let engine = null;
export function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  return engine ||= new Promise((resolve, reject) => document.head.append(Object.assign(document.createElement('script'), { src: '/assets/three.min.js?v=187', onload: () => resolve(window.THREE), onerror: () => { engine = null; reject(new Error('3D')); } })));
}

// ---------- where everything stands (centimetres) ----------
export function layout(rows, wide) {
  const small = wide < 560, inside = small ? wide / 8.4 - SIDE * 2 : Math.max(74, Math.min(124, wide / 9.2)) - SIDE * 2, shelves = [];
  for (const row of rows) {
    if (row.kind === 'empty') { shelves.push({ label: '', placed: [], high: small ? 13 : 15, free: 0 }); continue; } // a bare shelf (the reader's own, in the Collection tab)
    if (!row.books.length) continue;
    if (row.kind === 'front') {
      const ratio = book => book.ratio || .69, gap = small ? 1 : 1.5;
      const across = small ? 3 : inside > 105 ? row.books.length : Math.ceil(row.books.length / 2);
      for (let i = 0; i < row.books.length; i += across) {
        const set = row.books.slice(i, i + across), high = Math.min(small ? 21 : 22, (inside - gap * (across + 1)) / (across * .705));
        const total = set.reduce((n, b) => n + high * ratio(b), 0), space = Math.min(gap * 2.4, (inside - total) / (set.length + 1)); let x = (inside - total - space * (set.length - 1)) / 2;
        const placed = set.map(book => { const w = high * ratio(book), at = { book, front: true, x, w, h: high, t: 1.5 + (book.sizeMB || 5) ** .3 * .5 }; x += w + space; return at; });
        shelves.push({ label: i ? '' : row.label, placed, high, free: 0 });
      }
      continue;
    }
    const size = book => { const random = seeded(book.key + 'size'); return { t: Math.max(small ? 3.5 : 3, Math.min(5.8, 2.5 + (book.words || 90000) / 52000)), h: (small ? 19.5 : 18.6) + Math.floor(random() * 5) * .95 }; };
    const all = row.books.map(book => ({ book, ...size(book) })), sum = all.reduce((n, b) => n + b.t + .12, 0), keep = row.keep || 0;
    const count = Math.max(1, Math.ceil(sum * .9 / (inside - keep))), lines = [[]]; let used = 0;
    for (const item of all) { if (lines.length < count && lines.at(-1).length && used + item.t > sum / count + 1.2) { lines.push([]); used = 0; } lines.at(-1).push(item); used += item.t + .12; }
    lines.forEach((line, n) => {
      const own = line.reduce((a, b) => a + b.t + .12, 0), grow = Math.max(.86, Math.min(1.16, (inside - keep - 1) / own)); let x = .5;
      const placed = line.map(item => { const t = item.t * grow, at = { ...item, t, x, w: t }; x += t + .12; return at; });
      let free = inside - x;
      // the last book leans on the others where there is room to
      const last = placed.at(-1), before = placed.at(-2);
      if (free > 6 && before) { const lean = Math.min(.17, free / 60), lift = Math.min(last.h, before.h); last.lean = lean; last.x += Math.tan(lean) * lift + .1; free -= Math.tan(lean) * lift + 1; }
      shelves.push({ label: n ? '' : row.label, placed, high: Math.max(...line.map(b => b.h)), free, end: inside - free });
    });
  }
  let y = TOP; for (const shelf of shelves) { shelf.top = y; shelf.floor = y + shelf.high + (small ? 2.4 : 2.8); y = shelf.floor + BOARD; }
  return { inside, wide: inside + SIDE * 2, high: y - BOARD + FOOT, shelves, small };
}

// ---------- a book: cloth or paper boards round a block of pages ----------
function bookShape(T, thick, high, deep, bulge) {
  const c = .26, half = thick / 2, line = [], strip = { back: [], spine: [], front: [] };
  const boards = side => [[side * (half - c), -deep], [side * (half - .03), -deep], [side * half, -deep + .06], [side * half, -deep * .5], [side * half, -1.15], [side * (half - .13), -.88], [side * (half - .16), -.72]];
  strip.back = boards(-1); strip.front = boards(1).reverse();
  for (let i = 0; i <= 14; i++) { const x = -1 + i / 7; strip.spine.push([x * (half - (Math.abs(x) === 1 ? .16 : .02 * Math.abs(x))), -.72 + (.72 - .05 + 0) * (1 - Math.abs(x) ** (bulge > .4 ? 2.4 : 5)) ** .55 + .05 * (1 - x * x)]); }
  const rings = [[.42, c, 0], [0, c, -1], [0, .07, -1], [.07, 0, -.2], [high * .5, 0, 0], [high - .07, 0, .2], [high, .07, 1], [high, c, 1], [high - .42, c, 0]];
  const position = [], normal = [], uv = [], index = [], groups = [];
  for (const [n, name] of ['spine', 'front', 'back'].entries()) {
    const points = strip[name], lengths = [0]; for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const base = position.length / 3, from = index.length;
    for (const [y, inset, up] of rings) points.forEach((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.hypot(dx, dz) || 1, nx = -dz / k, nz = dx / k, side = Math.sqrt(1 - up * up);
      position.push(p[0] - nx * inset, y, p[1] - nz * inset); normal.push(nx * side, up, nz * side); uv.push(lengths[i] / lengths.at(-1), y / high);
    });
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < points.length - 1; i++) { const a = base + r * points.length + i, b = a + points.length; index.push(a, a + 1, b, a + 1, b + 1, b); }
    groups.push([from, index.length - from, n]);
  }
  const shape = new T.BufferGeometry(); shape.setAttribute('position', new T.Float32BufferAttribute(position, 3)); shape.setAttribute('normal', new T.Float32BufferAttribute(normal, 3)); shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); shape.setIndex(index);
  for (const group of groups) shape.addGroup(...group);
  return shape;
}

export async function mountBookcase(host, rows, options = {}) {
  const T = await loadThree(); await loadFonts();
  if (!host.isConnected) return null;
  const still = options.reduced?.() ?? false, plan = layout(rows, options.wide || host.clientWidth), under = Boolean(options.under), touch = phoneLike();
  const renderer = new T.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'default' });
  if (!renderer.extensions.has('EXT_color_buffer_half_float') && !renderer.extensions.has('EXT_color_buffer_float')) { renderer.dispose(); throw new Error('no float pictures'); }
  const canvas = renderer.domElement; canvas.className = 'bc-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const ratio = Math.min(devicePixelRatio || 1, touch ? 2 : 2), W = host.clientWidth, H = Math.round(W * plan.high / plan.wide), scale = W / plan.wide;
  renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = true; renderer.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(2 * Math.atan(plan.high / 2 / FAR) * 180 / Math.PI, W / H, 40, FAR + DEEP + 20); camera.position.set(0, 0, FAR);
  const X = x => x - plan.inside / 2, Y = y => plan.high / 2 - y; // the plan counts down from the top left inside corner
  const trash = [], keep = thing => (trash.push(thing), thing);
  const picture = (source, color, repeat) => { const map = keep(new T.CanvasTexture(source)); map.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace; map.anisotropy = 8; if (repeat) { map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(...repeat); } return map; };

  // the room the gilt and the varnish reflect: a lamp above, a tall window to the left, warm walls
  const room = new T.Scene(), glow = (color, w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: '#1a120b', side: T.BackSide })));
  glow('#ffd29a', 7, 2.2, 0, 7, 9, 9); glow('#cfe0ff', 3.5, 9, -12, 3, 7, 3.4); glow('#ffb877', 3, 4, 12, 1, 6, 1.7); glow('#6b4427', 22, 5, 0, -8, 9, .8); glow('#ffdcb0', 1.6, 3, 4, 2, 14, 3);
  const pm = new T.PMREMGenerator(renderer), env = pm.fromScene(room, .02); scene.environment = env.texture; pm.dispose(); room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  // light from the room's picture is kept for reflections; its soft part is what the many samples below work out, corners included
  const surface = params => { const m = keep(new T.MeshStandardMaterial(params)); m.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined(USE_ENVMAP) && defined(RE_IndirectDiffuse)\niblIrradiance *= .12;\n#endif'); }; m.customProgramCacheKey = () => 'bookcase'; return m; };

  const SAMPLES = options.samples || (touch ? 72 : 112);
  let count = 0, have = false, looking = false, frame = 0, taken = null, dirty = true, fade = under ? 1 : 0, cost = 0, told = false;
  // ---------- the case ----------
  const grain = wood(), rail = (repeat, tone = '#ffffff') => surface({ map: picture(grain.color, true, repeat), bumpMap: picture(grain.relief, false, repeat), bumpScale: .6, roughness: .42, metalness: 0, color: tone });
  const lengthwise = rail([plan.wide / 90, .5]), upright = rail([1, 1]), backing = rail([1.4, 3], '#6d5d50'), box = (w, h, d, x, y, z, material, turn) => {
    const shape = keep(new T.BoxGeometry(w, h, d)); if (turn) { const uv = shape.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * h / 90, uv.getX(i) * .35); }
    const mesh = new T.Mesh(shape, material); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); return mesh;
  };
  backing.roughness = .8;
  box(plan.wide, plan.high, 1, 0, 0, -DEEP - .5, backing);
  for (const side of [-1, 1]) { const x = side * (plan.inside / 2 + SIDE / 2); box(SIDE, plan.high, DEEP + .6, x, 0, -DEEP / 2 + .3, upright, true); box(SIDE * .5, plan.high, .5, x, 0, .8, upright, true); }
  box(plan.inside, TOP, DEEP + .6, 0, Y(TOP / 2), -DEEP / 2 + .3, lengthwise); box(plan.inside, .9, .7, 0, Y(TOP - .45), .75, lengthwise);
  for (const [i, shelf] of plan.shelves.entries()) {
    const last = i === plan.shelves.length - 1, thick = last ? FOOT : BOARD;
    box(plan.inside, thick, DEEP - .4, 0, Y(shelf.floor + thick / 2), -DEEP / 2 - .1, lengthwise);
    const lip = new T.Mesh(keep(new T.CylinderGeometry(BOARD / 2, BOARD / 2, plan.inside, 20, 1, false)), lengthwise); { const uv = lip.geometry.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setXY(n, uv.getY(n), uv.getX(n)); } lip.geometry.rotateZ(Math.PI / 2); lip.scale.z = .55; lip.position.set(0, Y(shelf.floor + BOARD / 2), -.3); lip.castShadow = lip.receiveShadow = true; scene.add(lip);
    if (shelf.label) { const w = Math.min(plan.inside * .5, 4 + shelf.label.length * .56), brass = surface({ map: picture(plate(shelf.label, w, 1.6), true), metalness: .75, roughness: .42 }), tag = new T.Mesh(keep(new T.BoxGeometry(w, 1.6, .12)), brass); tag.position.set(0, Y(shelf.floor + BOARD / 2), .42); tag.castShadow = true; scene.add(tag); }
    // what stands where there are no books: a bronze jar, as on any old shelf
    if (shelf.free > 11) {
      const k = Math.min(1, shelf.free / 17, shelf.high / 17) * (.92), profile = [[0, 0], [3.1, 0], [3.3, .4], [2.5, 1], [2.7, 1.6], [4.6, 4], [5.5, 7], [5.1, 9.6], [3.6, 11.6], [2.3, 12.6], [2.1, 13.6], [2.9, 14.6], [3.2, 14.9], [2.9, 15], [2, 13.8], [0, 13.6]].map(([x, y]) => new T.Vector2(x * k, y * k));
      const jar = new T.Mesh(keep(new T.LatheGeometry(new T.SplineCurve(profile).getPoints(90), 56)), surface({ color: '#5a4630', metalness: .85, roughness: .34, bumpMap: picture(grain.relief, false, [3, 2]), bumpScale: .25 })); jar.position.set(X(plan.inside - shelf.free / 2 + (shelf.free > 24 ? shelf.free / 5 : .6)), Y(shelf.floor), -9); jar.castShadow = jar.receiveShadow = true; scene.add(jar);
    }
  }

  // ---------- the books ----------
  const leaves = surface({ map: picture(pages(), true), roughness: .95, metalness: 0 }), dot = Object.assign(document.createElement('canvas'), { width: 2, height: 2 }); { const c = dot.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 2, 2); }
  const cloth = color => surface({ color, map: picture(dot, true), roughnessMap: picture(dot, false), metalnessMap: picture(dot, false), bumpMap: picture(dot, false), bumpScale: 1.1, roughness: .86, metalness: 0 });
  const dress = (material, art) => { material.color.set('#ffffff'); material.roughness = material.metalness = 1; const map = picture(art.color, true), both = picture(art.surface, false), relief = picture(art.relief, false); material.map = map; material.roughnessMap = material.metalnessMap = both; material.bumpMap = relief; };
  const volumes = [], breathe = () => new Promise(done => setTimeout(done));
  let begun = performance.now(), gone = false;
  for (const shelf of plan.shelves) for (const at of shelf.placed) {
    const { book } = at, front = at.front, deep = front ? at.w : Math.min(at.h * .7, DEEP - 6), thick = at.t, boards = cloth(book.cloth), spine = cloth(book.cloth), cover = cloth(book.cloth);
    const body = new T.Group(), shape = keep(bookShape(T, thick, at.h, deep, front ? 0 : 1)), skin = new T.Mesh(shape, [spine, cover, boards]), block = new T.Mesh(keep(new T.BoxGeometry(thick - .5, at.h - .6, deep - 1)), leaves);
    block.position.set(0, at.h / 2, -deep / 2 - .15); skin.castShadow = skin.receiveShadow = block.castShadow = block.receiveShadow = true; body.add(skin, block);
    const random = seeded(book.key + 'place'), rest = front ? { x: X(at.x), y: Y(shelf.floor) + .02, z: -2.9, ry: -Math.PI / 2, rx: -.1, rz: 0 } : { x: X(at.x) + at.t / 2, y: Y(shelf.floor) + .02, z: -1.3 - random() * 1.3, ry: (random() - .5) * .012, rx: 0, rz: at.lean || 0 };
    if (at.lean) { rest.x = X(at.x) + at.t * Math.cos(at.lean) * .5 + .1; rest.y += Math.sin(at.lean) * at.t * .5 * 1; }
    const holder = new T.Group(); holder.add(body); scene.add(holder);
    const volume = { book, at, holder, body, rest, deep, thick, high: at.h, front, t: 0, to: 0, taken: 0, take: 0, cover, tilt: [0, 0] };
    pose(volume, false); volumes.push(volume);
    if (front) {
      volume.ready = new Promise(done => { const image = new Image(); image.onload = () => { if (!gone) { const map = picture(image, true); map.generateMipmaps = true; cover.map = map; cover.color.set('#fff'); cover.roughness = .5; cover.bumpScale = 0; const tone = toneOf(image); spine.map = picture(jacketSpine(book, thick, at.h, tone), true); spine.color.set('#fff'); spine.roughness = .55; boards.color.set(tone.dark); restart(); } done(); }; image.onerror = done; image.src = book.cover; });
    } else dress(spine, binding(book, 'spine', thick, at.h));
    if (performance.now() - begun > 14) { await breathe(); begun = performance.now(); if (!host.isConnected) { dispose(); return null; } }
  }
  function openCover(volume) { if (volume.front || volume.dressed) return; volume.dressed = true;
    const drawn = () => { if (!gone) dress(volume.cover, binding(volume.book, 'cover', volume.deep - .7, volume.high)); }; if (!volume.book.board) { drawn(); return; }
    // its real front board, photographed from a copy of the book; the drawn cloth if the picture does not come
    const image = new Image(); image.onload = () => { if (gone) return; const map = picture(image, true), skin = volume.cover; map.generateMipmaps = true; skin.map = map; skin.color.set('#fff'); skin.roughness = .62; skin.metalness = 0; skin.bumpScale = 0; skin.needsUpdate = true; restart(); }; image.onerror = () => { drawn(); restart(); }; image.src = volume.book.board; }

  // Where a book is: on its shelf, slid a little out (t), or in your hands (taken).
  function pose(volume, live) {
    const { holder, body, rest } = volume, t = live ? volume.t : 0, k = live ? volume.taken : 0, e = k * k * (3 - 2 * k), hand = volume.hand;
    let x = rest.x, y = rest.y + t * (volume.front ? .5 : .25), z = rest.z + t * (volume.front ? 4 : 3.4), rx = rest.rx * (1 - t * .5), ry = rest.ry, rz = rest.rz * (1 - t * .3);
    body.position.set(0, 0, 0);
    if (hand && e) {
      const mix = (a, b) => a + (b - a) * e, out = Math.sin(e * Math.PI) * 7;
      x = mix(x, hand.x - volume.deep / 2); y = mix(y, hand.y - volume.high / 2); z = mix(z, hand.z) + out; rx = mix(rx, volume.tilt[1]); ry = mix(ry, -Math.PI / 2 + .3 + volume.tilt[0]); rz = mix(rz, 0);
    }
    holder.position.set(x, y, z); holder.rotation.set(rx, 0, rz); body.rotation.set(0, ry, 0); holder.updateMatrixWorld(true);
  }

  // ---------- light ----------
  const lamp = new T.SpotLight('#ffcf98', 1, 0, .95, .75, 0), sky = new T.DirectionalLight('#fff', 1); scene.add(lamp, lamp.target, sky, sky.target);
  const reach = Math.hypot(plan.wide, plan.high) / 2 + 4, size = touch ? 1024 : 2048;
  lamp.castShadow = sky.castShadow = true; lamp.shadow.mapSize.set(size, size); sky.shadow.mapSize.set(size, size); lamp.shadow.bias = -.0006; lamp.shadow.normalBias = .06; sky.shadow.normalBias = .07; sky.shadow.bias = -.0004; lamp.shadow.radius = sky.shadow.radius = 1.4;
  Object.assign(sky.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 260 }); lamp.shadow.camera.near = 15; lamp.shadow.camera.far = 320;
  const near = new T.DirectionalLight('#ffcf98', 1), fill = new T.HemisphereLight('#dfe2ec', '#6a4a30', 1); scene.add(near, near.target, fill); near.visible = fill.visible = false;
  const lampAt = [plan.wide * .12, plan.high / 2 + 34, 84], LAMP = 5.4, SKY = 9.5;
  near.position.set(18, 60, 95); near.intensity = LAMP * .9; fill.intensity = 3.1;
  const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  function light(i) {
    const a = halton(i + 1, 2), b = halton(i + 1, 3), c = halton(i + 1, 5), d = halton(i + 1, 7);
    lamp.position.set(lampAt[0] + (a - .5) * Math.min(46, plan.wide * .5), lampAt[1] + (b - .5) * 9, lampAt[2] + (c - .5) * 12); lamp.target.position.set(0, -plan.high * .12, -4); lamp.target.updateMatrixWorld(); lamp.intensity = LAMP;
    // the room's own light, from all over the half that faces the case: cooler and brighter towards the window
    const z = .16 + .84 * c, turn = d * Math.PI * 2, flat = Math.sqrt(1 - z * z), x = Math.cos(turn) * flat, y = Math.sin(turn) * flat, window = Math.max(0, -x * .8 + y * .35) ** 1.5, low = Math.max(0, -y);
    sky.position.set(x * 120, y * 120, z * 120); sky.color.setRGB(1 - .22 * window + .1 * low, .9 - .06 * window - .06 * low, .76 + .3 * window - .22 * low); sky.intensity = SKY * (.55 + 1.5 * window - .3 * low);
  }

  // ---------- pictures: the still case (built up) and the book in motion ----------
  const target = (type, extra) => keep(new T.WebGLRenderTarget(W * ratio, H * ratio, { type, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...extra }));
  const full = renderer.extensions.has('EXT_color_buffer_float') && !touch ? T.FloatType : T.HalfFloatType;
  const shot = target(T.HalfFloatType), sums = [target(full, { depthBuffer: false }), target(full, { depthBuffer: false })], shown = target(T.HalfFloatType, { depthBuffer: false }), held = target(T.HalfFloatType, { samples: 4 });
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new T.Mesh(keep(new T.PlaneGeometry(2, 2))), stage = new T.Scene(); stage.add(sheet); sheet.frustumCulled = false;
  const pass = (fragment, uniforms) => keep(new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 at;' + fragment }));
  const adding = pass('uniform sampler2D a,b;uniform float k;void main(){gl_FragColor=vec4(mix(texture2D(a,at).rgb,min(texture2D(b,at).rgb,vec3(12.)),k),1.);}', { a: { value: null }, b: { value: shot.texture }, k: { value: 1 } });
  const finish = pass(`uniform sampler2D a,h;uniform float on,dim,fade;uniform vec2 px;
   vec3 film(vec3 v){v*=.92;const mat3 i=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=i*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(o*v,0.,1.);}
   float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   void main(){vec3 v=texture2D(a,at).rgb*mix(1.,.2,dim);vec4 b=texture2D(h,at)*on;v=v*(1.-b.a)+b.rgb;vec2 q=at-.5;v*=1.-dot(q,q)*.42;v=film(v)*fade;v=mix(v*12.92,1.055*pow(max(v,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,v));v+=(rnd(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(v,1.);}`, { a: { value: shown.texture }, h: { value: held.texture }, on: { value: 0 }, dim: { value: 0 }, fade: { value: 0 }, px: { value: null } });
  const hide = keep(new T.MeshBasicMaterial({ colorWrite: false }));
  const blit = (material, to) => { sheet.material = material; renderer.setRenderTarget(to); renderer.render(stage, flat); };
  function restart() { count = 0; wake(); }
  function sample() {
    for (const v of volumes) { pose(v, false); v.holder.visible = !v.take && v.taken < .02; }
    lamp.visible = sky.visible = true; near.visible = fill.visible = false; light(count);
    camera.setViewOffset(W * ratio, H * ratio, halton(count + 1, 2) - .5, halton(count + 1, 3) - .5, W * ratio, H * ratio);
    renderer.setRenderTarget(shot); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, camera); camera.clearViewOffset();
    adding.uniforms.a.value = sums[0].texture; adding.uniforms.k.value = 1 / (count + 1); blit(adding, sums[1]); sums.reverse(); count++;
    // a new picture (a book taken down or put back) only replaces the one on show once it is good
    if (!have || count >= 20) { adding.uniforms.k.value = 0; adding.uniforms.a.value = sums[0].texture; blit(adding, shown); have = have || count >= 20; }
  }
  function moving() {
    const live = volumes.filter(v => v.t > .001 || v.taken > .001);
    if (live.length) {
      lamp.visible = sky.visible = false; near.visible = fill.visible = true;
      for (const v of volumes) { v.holder.visible = !live.includes(v); if (v.holder.visible) pose(v, false); }
      renderer.setRenderTarget(held); renderer.setClearColor(0, 0); renderer.clear(); renderer.autoClear = false; scene.overrideMaterial = hide; const shadows = renderer.shadowMap.autoUpdate; renderer.render(scene, camera); scene.overrideMaterial = null;
      const others = scene.children.filter(o => o.visible && !o.isLight && !live.some(v => v.holder === o)); for (const o of others) o.visible = false;
      for (const v of live) { pose(v, true); v.holder.visible = true; } renderer.render(scene, camera); for (const o of others) o.visible = true; renderer.autoClear = true;
      renderer.shadowMap.autoUpdate = shadows;
    }
    finish.uniforms.on.value = live.length ? Math.min(1, Math.max(...live.map(v => Math.max(v.t * 2.6, v.taken * 8)))) : 0;
    finish.uniforms.dim.value = Math.max(0, ...volumes.map(v => v.taken));
    return live.length;
  }
  const near0 = (a, b) => Math.abs(a - b) < .002;
  let before = 0;
  function tick(now) {
    frame = 0; if (gone || !looking) return;
    const step = Math.min(.05, (now - before) / 1000 || .016); before = now; let busy = false;
    for (const v of volumes) {
      for (const [k, goal, speed] of [['t', v.to, 11], ['taken', v.take, 0]]) if (!near0(v[k], goal)) { v[k] = still ? goal : speed ? v[k] + (goal - v[k]) * (1 - Math.exp(-step * speed)) : goal > v[k] ? Math.min(goal, v[k] + step / .75) : Math.max(goal, v[k] - step / .6); busy = dirty = true; if (k === 'taken' && v.taken === 0 && goal === 0) restart(); } else if (v[k] !== goal) { v[k] = goal; dirty = true; }
      if (v.taken && v.aim) for (const i of [0, 1]) if (Math.abs(v.aim[i] - v.tilt[i]) > .002) { v.tilt[i] += (v.aim[i] - v.tilt[i]) * (1 - Math.exp(-step * 8)); busy = dirty = true; }
    }
    if (count < SAMPLES) { const from = performance.now(), most = busy || under && !told ? 1 : cost && cost < 5 ? 4 : 2; for (let i = 0; i < most && count < SAMPLES; i++) sample(); cost = (performance.now() - from) / most; dirty = true; }
    if (fade < 1 && (have || count >= Math.min(SAMPLES, 10))) { fade = still ? 1 : Math.min(1, fade + step / .7); dirty = busy = true; }
    if (dirty) { dirty = false; moving(); finish.uniforms.fade.value = fade; blit(finish, null); if (!told && fade && (!under || count >= SAMPLES)) { told = true; options.onReady?.(); } }
    if (busy || count < SAMPLES) wake();
  }
  function wake() { if (!frame && looking && !gone) frame = requestAnimationFrame(tick); }

  // ---------- the buttons over the books ----------
  const buttons = document.createElement('div'); buttons.className = 'bc-books'; buttons.setAttribute('role', 'group'); buttons.setAttribute('aria-label', options.label || 'The bookcase');
  const tip = Object.assign(document.createElement('div'), { className: 'bc-tip', hidden: true }); tip.setAttribute('aria-hidden', 'true');
  const corner = new T.Vector3(), bounds = new T.Box3();
  camera.updateMatrixWorld(true); // nothing has been drawn yet, so the camera's place has to be worked out for project() below
  for (const v of volumes) {
    pose(v, false); bounds.setFromObject(v.holder); let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) { corner.set(x, y, bounds.max.z).project(camera); const px = (corner.x + 1) / 2 * W, py = (1 - corner.y) / 2 * H; l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py); }
    v.box = { l, t, w: r - l, h: b - t };
    const button = v.button = Object.assign(document.createElement('button'), { type: 'button', className: 'bc-book' }); button.style.cssText = `left:${(l / W * 100).toFixed(3)}%;top:${(t / H * 100).toFixed(3)}%;width:${((r - l) / W * 100).toFixed(3)}%;height:${((b - t) / H * 100).toFixed(3)}%`; button.setAttribute('aria-label', v.book.say); button.dataset.key = v.book.key;
    const out = () => { if (taken) return; v.to = 1; tip.replaceChildren(Object.assign(document.createElement('strong'), { textContent: v.book.title }), Object.assign(document.createElement('span'), { textContent: v.book.line })); tip.hidden = false; const wide = tip.offsetWidth; tip.style.left = Math.max(4, Math.min(W - wide - 4, l + (r - l) / 2 - wide / 2)) + 'px'; tip.style.top = t > tip.offsetHeight + 16 ? t - tip.offsetHeight - 12 + 'px' : b + 10 + 'px'; (window.requestIdleCallback || setTimeout)(() => openCover(v)); wake(); };
    const back = () => { v.to = 0; tip.hidden = true; wake(); };
    button.onpointerenter = event => { if (event.pointerType === 'mouse') out(); }; button.onpointerleave = back; button.onfocus = () => { if (button.matches(':focus-visible')) out(); }; button.onblur = back; button.onclick = () => options.press ? options.press(v.book) : takeDown(v); // `press`: open the book at once instead of taking it down
    if (v.book.progress) { const mark = document.createElement('i'); mark.className = 'bc-mark' + (v.book.progress === 1 ? ' is-done' : ''); button.append(mark); }
    buttons.append(button);
  }

  // ---------- taking a book down ----------
  let card = null;
  function takeDown(v) {
    if (taken) return;
    openCover(v); tip.hidden = true; const view = host.getBoundingClientRect(), slim = W < 700, top = Math.max(0, slim ? Math.min(-view.top, H - Math.min(innerHeight, 720)) : -view.top), foot = slim ? H : Math.min(H, innerHeight - view.top), seen = Math.max(slim ? 420 : 380, Math.min(innerHeight, foot - top)); // a phone scrolls to the book, so it plans for a whole screen
    const roomHigh = slim ? Math.min(seen * .5, 330) : Math.min(seen * .8, 620), cy = slim ? top + 26 + roomHigh / 2 : top + seen / 2, cx = slim ? W / 2 : W * .29;
    const grown = Math.min(roomHigh / scale, (slim ? W * .6 : W * .38) / scale * v.high / v.deep), z = Math.max(8, FAR - v.high * FAR / grown), shrink = (FAR - z) / FAR;
    v.hand = { x: (cx / scale - plan.wide / 2) * shrink, y: (plan.high / 2 - cy / scale) * shrink, z }; v.take = 1; v.to = 0; v.tilt = [0, 0]; v.aim = [0, 0]; taken = v; restart();
    card = document.createElement('div'); card.className = 'bc-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', v.book.title); card.append(options.card(v.book, putBack));
    card.style.top = (slim ? cy + grown * scale / 2 + 14 : cy) + 'px'; host.classList.add('is-out'); buttons.inert = true; host.append(card);
    (card.querySelector('[data-first]') || card.querySelector('button'))?.focus({ preventScroll: true });
    if (slim) { const low = card.getBoundingClientRect().bottom - innerHeight + 12; if (low > 0) scrollBy({ top: low, behavior: still ? 'auto' : 'smooth' }); }
  }
  function putBack(focus = true) { if (!taken) return; const v = taken; taken = null; v.take = 0; v.aim = [0, 0]; card?.remove(); card = null; host.classList.remove('is-out'); buttons.inert = false; if (focus !== false) v.button.focus({ preventScroll: true }); wake(); }
  const onKey = event => { if (event.key === 'Escape' && taken) { event.stopPropagation(); putBack(); } };
  const onMove = event => { if (!taken || still) return; const r = host.getBoundingClientRect(); taken.aim = [((event.clientX - r.left) / r.width - .3) * .55, ((event.clientY - r.top - H / 2) / 900) * .3]; wake(); };
  const onClick = event => { if (taken && !event.target.closest('.bc-book') && !card?.contains(event.target)) putBack(); };
  host.addEventListener('keydown', onKey); host.addEventListener('pointermove', onMove); host.addEventListener('click', onClick);
  buttons.onkeydown = event => { // arrows walk along the shelf and between shelves
    const all = volumes.map(v => v.button), i = all.indexOf(document.activeElement); if (i < 0) return; let next = -1; const me = volumes[i].box;
    if (event.key === 'ArrowRight') next = i + 1; else if (event.key === 'ArrowLeft') next = i - 1;
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { const way = event.key === 'ArrowDown' ? 1 : -1; let best = 1e9; volumes.forEach((v, n) => { const dy = (v.box.t + v.box.h - me.t - me.h) * way; if (dy > 40) { const score = dy * 6 + Math.abs(v.box.l + v.box.w / 2 - me.l - me.w / 2); if (score < best) { best = score; next = n; } } }); } else return;
    if (all[next]) { event.preventDefault(); all[next].focus(); }
  };
  host.style.setProperty('--bc-ratio', `${W}/${H}`); buttons.hidden = under; host.append(canvas, buttons, tip);
  const eyes = new IntersectionObserver(([entry]) => { looking = entry.isIntersecting; if (looking) wake(); }, { rootMargin: '200px' }); eyes.observe(host);
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); if (!gone) { dispose(); options.onLost?.(); } });
  function dispose() { if (gone) return; gone = true; cancelAnimationFrame(frame); eyes?.disconnect(); host.removeEventListener('keydown', onKey); host.removeEventListener('pointermove', onMove); host.removeEventListener('click', onClick); for (const thing of trash) thing.dispose?.(); env.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); buttons.remove(); tip.remove(); card?.remove(); host.classList.remove('is-out'); }
  looking = true; wake();
  return { dispose, open: () => { buttons.hidden = false; }, boxes: () => Object.fromEntries(volumes.map(v => [v.book.key, [v.box.l / W, v.box.t / H, v.box.w / W, v.box.h / H].map(n => +(n * 100).toFixed(2))])), take: key => { const v = volumes.find(item => item.book.key === key); if (v) takeDown(v); }, putBack, state: () => ({ books: volumes.length, samples: count, of: SAMPLES, ready: fade === 1, taken: taken?.book.key || null, width: W, height: H, shelves: plan.shelves.length }) };
}
