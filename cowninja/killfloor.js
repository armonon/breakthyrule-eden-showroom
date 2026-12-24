// The kill floor, dressed and running. The building comes from the map (site.glb); this adds what makes the room
// work: white tiles as high as it splashes, a rail of hooks that keeps
// moving while the line runs, a hoist over each of the three places a cow is brought to, the lit clock over the bay (when the
// next one is due, how many have died tonight) and the board with every name on it, struck out one by one.
//
// Nothing here is solid: it hangs overhead or lies flat on what already is, so routes and climbs are unchanged. All of
// it is driven by slaughter.status(), so what you see is what is about to happen.
import * as THREE from 'three/webgpu';
import { mergeParts } from '/cowninja/merge.js';
import { groundGlow, setGlow } from '/cowninja/glow.js';
import { TUNE } from '/cowninja/config.js';

const FONT = "'Barlow Condensed','Arial Narrow',sans-serif";
function sheet(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

export function createKillFloor({ scene, assets, herd, fx }) {
  const root = new THREE.Group(); root.name = 'kill floor'; scene.add(root);
  const cube = new THREE.BoxGeometry(1, 1, 1), still = new THREE.Group(); root.add(still);
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d9496, roughness: .38, metalness: .85 }), iron = new THREE.MeshStandardMaterial({ color: 0x2b2d2e, roughness: .6, metalness: .7 });
  const box = (mat, x, y, z, sx, sy, sz, parent = still) => { const m = new THREE.Mesh(cube, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.receiveShadow = true; parent.add(m); return m; };

  // ---- tiles. One picture, a metre and a bit wide, repeated by the metre: glazed, grouted, and stained from below.
  const random = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
  const tiles = sheet(512, 512, (g, w, h) => {
    g.fillStyle = '#8f9088'; g.fillRect(0, 0, w, h); const nx = 8, ny = 14, tw = w / nx, th = h / ny;
    for (let y = 0; y < ny; y++) for (let x = -1; x < nx; x++) { const v = 205 + random() * 26, off = y % 2 ? tw / 2 : 0; g.fillStyle = `rgb(${v},${v},${v * .95})`; g.fillRect(x * tw + off + 1.5, y * th + 1.5, tw - 3, th - 3); }
    const wash = g.createLinearGradient(0, h, 0, h * .15); wash.addColorStop(0, 'rgba(96,30,20,.62)'); wash.addColorStop(.35, 'rgba(120,60,40,.25)'); wash.addColorStop(1, 'rgba(120,90,60,0)'); g.fillStyle = wash; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = random() * w, y = h * (.25 + random() * .5), l = 20 + random() * 150; const run = g.createLinearGradient(0, y, 0, y + l); run.addColorStop(0, `rgba(110,14,10,${.25 + random() * .4})`); run.addColorStop(1, 'rgba(110,14,10,0)'); g.fillStyle = run; g.fillRect(x, y, 1.5 + random() * 4, l); }
  });
  tiles.wrapS = THREE.RepeatWrapping;
  const glazed = new THREE.MeshStandardMaterial({ map: tiles, roughness: .22, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1 });
  function tiled(x, z, length, height, yaw) {   // centre of the run, facing `yaw`
    const geo = new THREE.PlaneGeometry(length, height), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * length / 1.6, uv.getY(i) * height / 2.1);
    const m = new THREE.Mesh(geo, glazed); m.position.set(x, .08 + height / 2, z); m.rotation.y = yaw; m.receiveShadow = true; still.add(m); }
  for (const [a, b, h] of [[.2, 10, 2.1], [10, 14, 1.2], [14, 18, 2.1], [18, 22, 1.2], [22, 28, 2.1], [30, 32.5, 2.1], [33.8, 35.8, 2.1]]) tiled(-25.885, (a + b) / 2, b - a, h, Math.PI / 2);
  tiled(-15, .115, 21.7, 2.1, 0); tiled(-20.2, 35.885, 11.3, 2.1, Math.PI); tiled(-8.5, 35.885, 4.9, 2.1, Math.PI);
  for (const [x, z, l, turn] of [[-15, .13, 21.7, 0], [-20.2, 35.87, 11.3, 0]]) box(steel, x, 2.2, z, l, .05, .05);

  // ---- the splitting platform: a rail round the back of it and a lit edge (its plate is in world.js)
  for (const z of [25.1, 29.9]) for (const x of [-16.9, -14.1]) box(steel, x, 2.3, z, .05, 1, .05); for (const y of [2.3, 2.78]) { box(steel, -15.5, y, 29.9, 2.85, .05, .05); box(steel, -15.5, y, 25.1, 2.85, .05, .05); box(steel, -16.9, y, 27.5, .05, .05, 4.85); }

  // ---- the bay: a beam over the three places, a hoist and a numbered square for each
  const stations = TUNE.line.stations, X = stations[0][0], z0 = stations[0][1], z1 = stations[stations.length - 1][1], TOP = 4.7;
  box(iron, X, TOP, (z0 + z1) / 2, .22, .34, z1 - z0 + 5); for (const z of [z0 - 2.2, (z0 + z1) / 2 - 2, (z0 + z1) / 2 + 2, z1 + 2.2]) box(iron, X, (TOP + 6.9) / 2, z, .05, 6.9 - TOP, .05);
  const chain = new THREE.CylinderGeometry(.022, .022, 1, 6), hoists = stations.map(([x, z], i) => {
    const plate = sheet(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(190,34,22,.92)'; g.lineWidth = 13; g.strokeRect(16, 16, 224, 224); g.fillStyle = 'rgba(190,34,22,.9)'; g.font = `700 150px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 128, 138); g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 420; k++) { g.globalAlpha = random() * .7; g.fillRect(random() * 256, random() * 256, 1 + random() * 9, 1 + random() * 3); } });
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: plate, transparent: true, roughness: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); mark.position.set(x, .062, z); mark.rotation.y = -Math.PI / 2; root.add(mark);
    box(iron, x, TOP - .33, z, .5, .34, .62); const link = new THREE.Mesh(chain, steel), hook = new THREE.Mesh(new THREE.TorusGeometry(.13, .026, 6, 14), steel); root.add(link, hook);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x200404, fog: false }), lamp = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), lampMat); lamp.position.set(x + .34, TOP - .33, z); root.add(lamp);
    const pool = groundGlow(0xff2010); pool.position.set(x, .075, z); pool.scale.set(8, 1, 8); root.add(pool);
    return { x, z, link, hook, lampMat, pool, drop: 0 };
  });

  // ---- the rail of hooks: a loop that keeps moving while the line runs, some hooks with something on them
  const RAIL = { x: -6.3, z0: 2.5, z1: 30.5, y: 4.35 }, span = RAIL.z1 - RAIL.z0, N = 12, hooks = [];
  box(iron, RAIL.x, RAIL.y + .1, (RAIL.z0 + RAIL.z1) / 2, .09, .14, span + 1); for (let z = RAIL.z0; z <= RAIL.z1; z += 7) box(iron, RAIL.x, (RAIL.y + 6.9) / 2, z, .04, 6.9 - RAIL.y, .04);
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(), full = i % 3 === 1, side = full ? assets.clone?.('modly:beef-half-carcass') || assets.clone?.('beef-half-carcass') : null;
    const parts = new THREE.Group(); box(iron, 0, 0, 0, .16, .1, .2, parts); box(steel, 0, -.3, 0, .025, .55, .025, parts); box(steel, 0, -.6, .06, .03, .03, .14, parts); mergeParts(parts); g.add(parts);
    if (side) { side.position.y = -.6; side.rotation.y = Math.PI / 2 + i; g.add(side); }
    g.position.set(RAIL.x, RAIL.y, 0); root.add(g); hooks.push({ g, at: i / N });
  }
  let speed = 0, travel = 0;

  // ---- the clock over the bay and the board of names
  const signCanvas = document.createElement('canvas'); signCanvas.width = 768; signCanvas.height = 256; const signTexture = new THREE.CanvasTexture(signCanvas); signTexture.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshBasicMaterial({ map: signTexture, fog: false }); box(iron, X, 5.65, z0 - 2.2, 3.9, 1.4, .16);
  for (const side of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.72, 1.24), signMat); m.position.set(X, 5.65, z0 - 2.2 + side * .09); m.rotation.y = side > 0 ? 0 : Math.PI; root.add(m); }
  let signText = '';
  function sign(text, value, dead, hot) {
    const key = text + value + dead + hot; if (key === signText) return; signText = key;
    const g = signCanvas.getContext('2d'); g.fillStyle = '#0a0606'; g.fillRect(0, 0, 768, 256); g.textBaseline = 'middle';
    g.fillStyle = hot ? '#ff5038' : '#c23322'; g.font = `600 56px ${FONT}`; g.textAlign = 'left'; g.fillText(text, 34, 58, 480); g.font = `700 150px ${FONT}`; g.fillText(value, 30, 166, 470);
    g.textAlign = 'right'; g.fillStyle = '#8d2a1e'; g.font = `600 44px ${FONT}`; g.fillText('TONIGHT', 736, 58); g.fillStyle = '#e8dfd0'; g.font = `700 150px ${FONT}`; g.fillText(String(dead), 736, 166);
    g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < 256; y += 5) g.fillRect(0, y, 768, 1.6); signTexture.needsUpdate = true;
  }
  const boardCanvas = document.createElement('canvas'); boardCanvas.width = 1024; boardCanvas.height = 640; const boardTexture = new THREE.CanvasTexture(boardCanvas); boardTexture.colorSpace = THREE.SRGBColorSpace; boardTexture.anisotropy = 4;
  const boardMat = new THREE.MeshStandardMaterial({ map: boardTexture, roughness: .85, emissive: 0xffffff, emissiveMap: boardTexture, emissiveIntensity: .32 });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.88), boardMat); m.position.set(-18.6, 2.35, 35.83); m.rotation.y = Math.PI; root.add(m); box(iron, -18.6, 2.35, 35.87, 4.75, 3.02, .05); }
  let boardKey = '';
  function board() {
    const key = herd.cows.map(c => c.state === 'lost' ? 'x' : c.state === 'saved' ? 's' : c.state === 'penned' ? 'p' : 'f').join(''); if (key === boardKey) return; boardKey = key;
    const g = boardCanvas.getContext('2d'); g.fillStyle = '#1c2320'; g.fillRect(0, 0, 1024, 640); g.fillStyle = 'rgba(230,230,215,.05)'; for (let i = 0; i < 9; i++) g.fillRect(0, i * 73 + 9, 1024, 26);
    g.fillStyle = '#e9e6d8'; g.textBaseline = 'middle'; g.font = `700 50px ${FONT}`; g.textAlign = 'left'; g.fillText('TONIGHT · 38 HEAD', 38, 46); g.fillRect(36, 80, 950, 3); g.font = `600 33px ${FONT}`;
    herd.cows.forEach((c, i) => { const col = Math.floor(i / 10), x = 40 + col * 245, y = 118 + (i % 10) * 51, state = key[i]; g.fillStyle = state === 'x' ? '#a24a3c' : state === 's' ? '#7fe0a0' : state === 'f' ? '#f0d58a' : '#dcd9cb'; g.fillText(c.name, x, y, 222);
      if (state === 'x') { g.fillStyle = '#c23322'; g.fillRect(x - 6, y - 2, Math.min(222, g.measureText(c.name).width) + 12, 4); } });
    boardTexture.needsUpdate = true;
  }
  mergeParts(still);

  const clockOf = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`; let steamAt = 0;
  function update(dt, time, { status, actor, eye = actor, lines = [] }) {
    const near = Math.abs(eye.x + 8) < 75 && Math.abs(eye.z - 20) < 85; root.visible = near; if (!near) return;
    const worst = status.roped.find(r => r.phase === 'hold'), running = !status.stopped;
    speed += ((running ? .55 : 0) - speed) * Math.min(1, dt * .8); travel += speed * dt;
    for (const h of hooks) { const k = (h.at + travel / span) % 1; h.g.position.z = RAIL.z0 + k * span; h.g.scale.setScalar(Math.min(1, Math.min(k, 1 - k) * 22 + .001)); h.g.rotation.x = Math.sin(time * 1.7 + h.at * 20) * .035 * (.4 + speed); }
    for (const h of hoists) {
      const held = lines.find(l => l.phase === 'hold' && l.station.x === h.x && l.station.z === h.z), want = held ? Math.min(1, 1.15 - held.left / TUNE.line.hold) : 0;
      h.drop += (want - h.drop) * Math.min(1, dt * (held ? 2.2 : 1.1)); const len = .35 + h.drop * 2.35, top = TOP - .5;
      h.link.scale.y = len; h.link.position.set(h.x, top - len / 2, h.z); h.hook.position.set(h.x, top - len - .12, h.z);
      const flash = held ? .55 + .45 * Math.sin(time * (7 + (1 - held.left / TUNE.line.hold) * 9)) : 0; h.lampMat.color.setRGB(.05 + flash * 1.6, .004 + flash * .03, .003 + flash * .015); setGlow(h.pool, flash * .5);
    }
    const dead = status.taken || 0;
    if (worst) sign(worst.cow.name, clockOf(worst.eta), dead, true); else if (status.stopped) sign('LINE', status.relief > 0 ? clockOf(status.relief) : 'STOP', dead, false); else if (status.idle) sign('LINE', 'EMPTY', dead, false); else sign('NEXT IN', clockOf(status.seconds), dead, status.seconds < 10);
    board();
    if (time > steamAt && Math.hypot(actor.x + 12, actor.z - 12) < 34) { steamAt = time + .5; fx.breath?.(-12 + (random() - .5), 1.15, random() < .5 ? 9.5 : 13.2, .1, 0); }
  }
  return { root, update, reset() { signText = boardKey = ''; for (const h of hoists) h.drop = 0; } };
}
