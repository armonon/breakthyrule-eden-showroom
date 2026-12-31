// BREAKLINE part: the street's detail at body height (map-nuapple.js is the shape and the surfaces, map-life.js the models).
// Nu Apple's shop fronts as in nu-apple-life.js (same eight trades, names, neon colours and blade words as that file's
// SHOPS list; its awning stripes, neon-lit name board and lit windows) rebuilt in relief on the long walls and the bay
// mouths: a lit window with goods drawn for the trade, mullions, sill and a panelled bulkhead, a doorway with a frame, a
// lit pane and a brass handle, a striped awning on a slope with a valance, a neon name board with a row of bulbs, a
// bracket for the blade, and two lit upper windows. Then the dressing on the layout's own boxes: gas lamps against the
// walls, a fringe of striped cloth on the stalls, booths, carts and wagons, a news rack on each kiosk, finials and lamps
// on the gateway's posts.
// NOTHING HERE IS SOLID. Every piece is either flat on a wall, stands on or inside a box the layout already has, or stays
// within 0.25 m of a wall (a body keeps 0.3 m off it), so the layout's boxes still decide every step and shot (the map
// test and tools/breakline/map-moves.mjs prove it). Geometry goes into map-nuapple.js's merged bins; only three new
// draws are added (lit goods, neon names, striped cloth). No lights; the neon's glow is drawn into its texture.
// The thermal scope (ctx.heatKit / ctx.heatDraws): windows warm, neon and lamps hot, everything else is left cold.

// Nu Apple's trades, as in map-nuapple.js SHOPS (name, neon, ground) plus the awning's two stripe colours.
const TRADES = [['APPLE PAWN', '#ffcf7a', '#3a1d0b', '#7a3a34', '#d9cfb4'], ['NOODLE BAR', '#ff7b5c', '#2a0d08', '#9a2f26', '#e8dcc0'], ['RECORDS', '#7bd8ff', '#0b1d2a', '#2c5a78', '#d6dde0'], ['PENNY ARCADE', '#e47bff', '#1d0b2a', '#5a2f78', '#e0d4e6'],
  ['MADAME FORTUNE', '#ffd35c', '#2a1a08', '#6e2f55', '#e6d6a0'], ['ALL-NITE DINER', '#9dffb0', '#0b2a14', '#2c6a44', '#e2e8d4'], ['THE BIJOU', '#ffe066', '#1e1a08', '#8a2a2a', '#e8d9a8'], ['CAFE 1893', '#ffb877', '#2a1608', '#7a4a2a', '#e6d2b0']];

const CELL = 512;   // one trade's picture in the goods atlas (4 across, 2 down)

export function makeStreet(h) {
  const { THREE, add, mats, ctx, hooks } = h, std = o => new THREE.MeshStandardMaterial(o), flat = o => new THREE.MeshBasicMaterial(o);
  const canvas = (w, hh, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); return c; };
  const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  let seed = 5; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------------------------------------------------------------- the goods in each window, drawn once
  function goods(g, i, neon, bg) {
    g.save(); g.scale(2, 2);   // drawn in 256 x 256 units
    const W = 256, H = 206;
    const glow = g.createLinearGradient(0, 0, 0, H); glow.addColorStop(0, '#ffe2a8'); glow.addColorStop(.55, '#c88a4a'); glow.addColorStop(1, '#5a3a22'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.fillStyle = bg; g.globalAlpha = .45; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, H - 16, W, 16);   // the floor of the window
    const shelf = y => { g.fillStyle = '#3a2616'; g.fillRect(8, y, W - 16, 5); g.fillStyle = 'rgba(255,230,180,.25)'; g.fillRect(8, y, W - 16, 1.5); };
    const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const rect = (x, y, w, h2, c) => { g.fillStyle = c; g.fillRect(x, y, w, h2); };
    if (i === 0) {   // pawn: clocks, a guitar, lamps, watches
      shelf(70); shelf(132);
      for (const [x, y] of [[40, 40], [96, 52], [150, 36], [212, 48]]) { disc(x, y, 18, '#e9d9a8'); disc(x, y, 14, '#f4ecd0'); g.strokeStyle = '#2a1a10'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 10); g.moveTo(x, y); g.lineTo(x + 7, y + 2); g.stroke(); }
      disc(60, 172, 24, '#a85a2a'); disc(60, 150, 16, '#a85a2a'); rect(57, 100, 6, 52, '#5a3418'); disc(60, 170, 7, '#2a1608');
      for (const x of [120, 150, 180, 210]) { rect(x - 2, 112, 4, 20, '#d4b060'); disc(x, 110, 7, '#f2e2a8'); }
      for (const x of [110, 200]) { rect(x - 3, 150, 6, 30, '#6a4a2a'); g.fillStyle = '#ffd890'; g.beginPath(); g.moveTo(x - 16, 150); g.lineTo(x + 16, 150); g.lineTo(x + 9, 128); g.lineTo(x - 9, 128); g.fill(); }
    } else if (i === 1) {   // noodle bar: red lanterns, a counter of bowls, a menu board
      for (const x of [30, 78, 126, 174, 222]) { rect(x - 1, 0, 2, 20, '#2a1a10'); disc(x, 34, 17, '#d8402e'); rect(x - 8, 14, 16, 4, '#2a1a10'); rect(x - 8, 50, 16, 4, '#2a1a10'); disc(x - 5, 30, 5, 'rgba(255,200,150,.5)'); }
      rect(10, 96, 140, 30, '#f2e8d0'); g.fillStyle = '#c03a2a'; for (let k = 0; k < 7; k++) g.fillRect(14 + k * 20, 102, 12, 4); rect(160, 82, 86, 70, '#241210');
      g.fillStyle = '#ffd890'; for (let k = 0; k < 5; k++) g.fillRect(168, 92 + k * 12, 50 - (k % 2) * 14, 4);
      rect(6, 140, W - 12, 30, '#6a4226'); for (const x of [30, 78, 126, 174, 222]) { g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(x, 140, 16, 0, Math.PI); g.fill(); rect(x - 10, 132, 20, 5, '#d89a4a'); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 5, 128); g.quadraticCurveTo(x - 12, 112, x - 4, 100); g.stroke(); }
    } else if (i === 2) {   // records: rows of sleeves, a turntable
      const cols = ['#c0463a', '#3a6a9a', '#e0b84a', '#4a8a5a', '#8a4a9a', '#d8d0b8', '#2a2a30', '#d87a3a'];
      for (const y of [8, 74]) for (let k = 0; k < 10; k++) { rect(10 + k * 24, y, 21, 60, cols[(k * 3 + y) % 8]); disc(20 + k * 24, y + 30, 8, 'rgba(0,0,0,.55)'); rect(10 + k * 24, y, 21, 5, 'rgba(255,255,255,.25)'); }
      rect(14, 150, 120, 44, '#2a2018'); disc(60, 168, 18, '#0e0e10'); disc(60, 168, 6, '#d84a3a'); rect(100, 156, 30, 3, '#c8c8c8');
      rect(150, 144, 96, 56, '#1a1a22'); g.fillStyle = neon; for (let k = 0; k < 6; k++) g.fillRect(158 + k * 14, 188 - 10 - (k * 7) % 28, 8, 14 + (k * 7) % 28);
    } else if (i === 3) {   // arcade: cabinets with lit screens
      for (const [x, c] of [[14, '#40e0ff'], [94, '#ff5ad8'], [174, '#8aff5a']]) { rect(x, 26, 66, 172, '#201030'); rect(x + 6, 34, 54, 46, '#06060c'); const gr = g.createLinearGradient(x, 36, x, 78); gr.addColorStop(0, c); gr.addColorStop(1, '#15152a'); g.fillStyle = gr; g.fillRect(x + 9, 37, 48, 40);
        rect(x + 14, 46, 8, 6, '#fff'); rect(x + 34, 58, 10, 6, '#fff'); rect(x + 22, 66, 14, 4, '#ff4a4a'); rect(x + 8, 100, 50, 12, '#38205a'); disc(x + 20, 106, 4, '#ff3a3a'); disc(x + 38, 106, 3, '#fff'); disc(x + 48, 106, 3, '#fff'); rect(x, 26, 66, 5, c); }
      g.fillStyle = neon; g.globalAlpha = .18; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    } else if (i === 4) {   // fortune: curtains, a crystal ball, cards, stars
      rect(0, 0, W, H, '#3a1448'); g.fillStyle = '#5a1f6a'; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.quadraticCurveTo(k * 32 + 16, H / 2, k * 32, H); g.lineTo(k * 32 + 14, H); g.lineTo(k * 32 + 14, 0); g.fill(); }
      rect(50, 150, 156, 50, '#2a0c36'); rect(50, 150, 156, 4, '#d9a95a');
      const cb = g.createRadialGradient(124, 124, 4, 128, 128, 36); cb.addColorStop(0, '#fff'); cb.addColorStop(.5, '#9ad0ff'); cb.addColorStop(1, '#3a4ab0'); g.fillStyle = cb; g.beginPath(); g.arc(128, 128, 34, 0, 7); g.fill(); rect(104, 158, 48, 8, '#d9a95a');
      for (const [x, y, r] of [[36, 36, 8], [214, 44, 7], [70, 90, 5], [190, 100, 6]]) { g.fillStyle = '#ffd35c'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, rr = k % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
      for (const [x, a] of [[60, -.2], [180, .25]]) { g.save(); g.translate(x, 180); g.rotate(a); rect(-12, -18, 24, 36, '#efe2bd'); rect(-8, -14, 16, 28, '#7a2f55'); g.restore(); }
    } else if (i === 5) {   // diner: counter, stools, a pie case, chequer floor
      for (let k = 0; k < 16; k++) rect(k * 16, H - 16 + (k % 2) * 8, 16, 8, k % 2 ? '#e8e0d0' : '#2a2a2e');
      rect(10, 112, 236, 14, '#d8d2c4'); rect(10, 126, 236, 50, '#2c6a44'); for (const x of [44, 100, 156, 212]) { rect(x - 2, 176, 4, 22, '#bfbfc4'); disc(x, 172, 14, '#c8402e'); }
      rect(150, 56, 90, 50, 'rgba(255,255,255,.35)'); for (const x of [162, 190, 218]) { disc(x, 92, 11, '#e8b86a'); disc(x, 88, 8, '#f4d89a'); } rect(150, 104, 90, 4, '#bfbfc4');
      rect(16, 60, 70, 50, '#2a2420'); g.fillStyle = '#9dffb0'; g.fillRect(22, 68, 58, 5); g.fillRect(22, 80, 40, 4); g.fillRect(22, 90, 52, 4); disc(110, 100, 8, '#f4ecd8'); rect(105, 104, 10, 7, '#6a4226');
    } else if (i === 6) {   // bijou: film bills and marquee bulbs
      for (const [x, c] of [[16, '#7a2f28'], [96, '#1f4450'], [176, '#5a4320']]) { rect(x, 26, 66, 120, '#e6d6a8'); rect(x + 4, 30, 58, 112, c); disc(x + 33, 80, 22, '#e8d9ae'); disc(x + 33, 80, 16, c); g.fillStyle = '#e8d9ae'; g.fillRect(x + 12, 116, 42, 5); g.fillRect(x + 18, 126, 30, 4); }
      for (let k = 0; k < 20; k++) disc(8 + k * 12.5, 10, 4, '#fff3c0'); rect(0, 160, W, 46, '#3a1214'); rect(0, 160, W, 4, '#d9a95a'); rect(90, 168, 76, 34, '#e8d9ae'); rect(94, 172, 68, 26, '#2a1a10'); g.fillStyle = '#ffe066'; g.fillRect(100, 180, 56, 5);
    } else {   // cafe: cups, a cake stand, round tables
      shelf(64); shelf(120);
      for (const x of [26, 52, 78, 104, 130, 156, 182, 208, 232]) { rect(x - 8, 44, 14, 14, '#f2eadc'); rect(x - 8, 48, 14, 3, '#9a5a3a'); } for (const x of [30, 70, 110]) { rect(x, 100, 22, 18, '#d8c8a8'); rect(x + 2, 104, 18, 4, '#6a3a22'); }
      disc(190, 104, 22, '#f2eadc'); rect(184, 124, 12, 12, '#bfbfc4'); disc(190, 98, 16, '#d88aa0'); disc(190, 88, 6, '#c03a4a');
      for (const x of [56, 150, 220]) { disc(x, 170, 22, '#6a4226'); rect(x - 2, 180, 4, 22, '#2a1a10'); disc(x, 164, 7, '#f2eadc'); }
    }
    g.restore();
    // a soft lit edge, so the glass has a body
    const e = g.createLinearGradient(0, 0, 0, CELL * .4); e.addColorStop(0, 'rgba(255,240,200,.28)'); e.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = e; g.fillRect(0, 0, CELL, CELL * .4);
  }
  // The window as a camera sees it: the lamp's pool falling off into the corners, then the glass in front of it all, with
  // the street's bulbs and lamps mirrored in it out of focus, a sheen across the pane, wipe marks and dirt along the foot.
  function glass(g, i) {
    const W = CELL, H = CELL * .805; let s = 7 + i * 131; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.globalCompositeOperation = 'lighter'; { const p = g.createRadialGradient(W * .5, -H * .1, 10, W * .5, H * .1, H * .9); p.addColorStop(0, 'rgba(255,222,160,.26)'); p.addColorStop(1, 'rgba(255,222,160,0)'); g.fillStyle = p; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'source-over';
    for (const [x0, x1] of [[0, W * .22], [W, W * .78]]) { const v = g.createLinearGradient(x0, 0, x1, 0); v.addColorStop(0, 'rgba(14,8,5,.5)'); v.addColorStop(1, 'rgba(14,8,5,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
    { const v = g.createLinearGradient(0, H, 0, H * .62); v.addColorStop(0, 'rgba(14,8,5,.5)'); v.addColorStop(1, 'rgba(14,8,5,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
    // the street in the glass
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 9; k++) { const x = W * (.04 + k * .115) + r() * 14, y = H * (.1 + .07 * Math.sin(k * .8 + i)) + r() * 8, rr = 9 + r() * 9, b = g.createRadialGradient(x, y, 0, x, y, rr);
      b.addColorStop(0, 'rgba(255,226,170,.2)'); b.addColorStop(.6, 'rgba(255,214,150,.1)'); b.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = b; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (const [fx, fy, c] of [[.16 + r() * .1, .4, '160,200,255'], [.8 - r() * .1, .34, '255,150,200']]) { const x = W * fx, y = H * fy, rr = 46, b = g.createRadialGradient(x, y, 0, x, y, rr); b.addColorStop(0, `rgba(${c},.13)`); b.addColorStop(1, `rgba(${c},0)`); g.fillStyle = b; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    g.save(); g.translate(W * (.3 + r() * .3), 0); g.rotate(.42); for (const [o, w, a] of [[0, 46, .075], [70, 14, .05], [-120, 90, .035]]) { const b = g.createLinearGradient(o, 0, o + w, 0); b.addColorStop(0, 'rgba(235,240,255,0)'); b.addColorStop(.5, `rgba(235,240,255,${a})`); b.addColorStop(1, 'rgba(235,240,255,0)'); g.fillStyle = b; g.fillRect(o, -W, w, W * 3); } g.restore();
    g.globalCompositeOperation = 'source-over';
    // wipe marks, dust in the lower corners, dirt thrown up from the pavement
    g.lineCap = 'round'; for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(230,225,210,${.02 + r() * .025})`; g.lineWidth = 16 + r() * 22; g.beginPath(); const x = r() * W, y = H * (.25 + r() * .6); g.arc(x, y + 180, 200 + r() * 80, -2.1 + r() * .3, -1.1 + r() * .3); g.stroke(); }
    for (const x of [0, W]) { const b = g.createRadialGradient(x, H, 0, x, H, 120); b.addColorStop(0, 'rgba(196,178,150,.3)'); b.addColorStop(1, 'rgba(196,178,150,0)'); g.fillStyle = b; g.fillRect(0, 0, W, H); }
    { const b = g.createLinearGradient(0, H, 0, H - 44); b.addColorStop(0, 'rgba(150,132,108,.34)'); b.addColorStop(1, 'rgba(150,132,108,0)'); g.fillStyle = b; g.fillRect(0, H - 44, W, 44); }
    for (let k = 0; k < 260; k++) { const y = H - r() * r() * 70; g.fillStyle = `rgba(${r() < .5 ? '210,196,170' : '60,48,38'},${.08 + r() * .14})`; g.fillRect(r() * W, y, 1 + r() * 1.6, 1 + r() * 1.6); }
    g.restore();
  }
  const goodsTex = tex((h.grain || (c => c))(canvas(CELL * 4, CELL * 2, g => {
    TRADES.forEach(([, neon, bg], i) => {
      g.save(); g.translate((i % 4) * CELL, ((i / 4) | 0) * CELL); g.beginPath(); g.rect(0, 0, CELL, CELL); g.clip(); goods(g, i, neon, bg); glass(g, i);
      // below the window: a lit door pane (warm) and the upper floor's windows, curtained (warm) and dark
      const w1 = g.createLinearGradient(0, CELL * .83, 0, CELL); w1.addColorStop(0, '#ffe2a8'); w1.addColorStop(1, '#e0a45a'); g.fillStyle = w1; g.fillRect(0, CELL * .83, CELL * .5, CELL * .17);
      g.fillStyle = '#ffe9c0'; g.fillRect(CELL * .06, CELL * .87, CELL * .06, CELL * .1); g.fillRect(CELL * .38, CELL * .87, CELL * .06, CELL * .1);
      g.fillStyle = '#10121c'; g.fillRect(CELL * .5, CELL * .83, CELL * .5, CELL * .17); g.fillStyle = 'rgba(120,140,200,.25)'; g.fillRect(CELL * .52, CELL * .85, CELL * .2, CELL * .06);
      g.restore();
    });
  }), { speck: 8, ink: .1 }));
  // Neon name boards: eight rows, the glow drawn into the picture.
  const SIGN_H = 80, signsTex = tex(canvas(512, SIGN_H * 8, g => {
    TRADES.forEach(([name, neon, bg], i) => {
      const y = i * SIGN_H; g.fillStyle = bg; g.fillRect(0, y, 512, SIGN_H); g.strokeStyle = neon; g.lineWidth = 3; g.globalAlpha = .55; g.strokeRect(6, y + 6, 500, SIGN_H - 12); g.globalAlpha = 1;
      g.save(); g.font = '900 46px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = neon; g.shadowBlur = 18; g.fillStyle = neon; g.fillText(name, 256, y + SIGN_H / 2 + 2, 470); g.shadowBlur = 5; g.fillStyle = '#fff'; g.globalAlpha = .55; g.fillText(name, 256, y + SIGN_H / 2 + 2, 470); g.restore();
    });
  }), true);
  const clothTex = (() => { const t = tex(canvas(32, 128, g => { TRADES.forEach(([, , , a, b], i) => { g.fillStyle = a; g.fillRect(0, i * 16, 16, 16); g.fillStyle = b; g.fillRect(16, i * 16, 16, 16); }); })); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; })();
  mats.goods = flat({ map: goodsTex, color: 0xe6dccc });
  mats.signs = flat({ map: signsTex, toneMapped: false, color: 0xf0e8dc });
  mats.cloth = std({ map: clothTex, roughness: 1, side: THREE.DoubleSide, color: 0xd8d0c4 }); h.aged?.(mats.cloth, 'cloth');

  // ---------------------------------------------------------------- what is hot or warm for the thermal scope
  const warm = [], hot = [];
  const pos3 = g => { const c = g.clone(); for (const n of Object.keys(c.attributes)) if (n !== 'position') c.deleteAttribute(n); return c.index ? c.toNonIndexed() : c; };

  // ---------------------------------------------------------------- geometry on a face
  // A face of a building: its centre at the foot of the wall (cx, cz), its outward normal (nx, nz) into the street.
  const world = (f, u, o) => [f.cx - f.nz * u + f.nx * o, f.cz + f.nx * u + f.nz * o];
  function box(f, key, u0, u1, y0, y1, o0, o1) {
    const [ax, az] = world(f, u0, o0), [bx, bz] = world(f, u1, o1);
    h.cube(key, Math.min(ax, bx), Math.max(ax, bx), y0, y1, Math.min(az, bz), Math.max(az, bz), 2);
  }
  // A picture on the wall: centred at u, y, set out o; its part of an atlas.
  function pic(f, key, w, hh, u, y, o, u0, u1, v0, v1, heat) {
    const g = new h.THREE.PlaneGeometry(w, hh), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
    g.rotateY(Math.atan2(f.nx, f.nz)); const [x, z] = world(f, u, o); g.translate(x, y, z); add(key, g); if (heat) heat.push(pos3(g));
  }
  // A quad from four world points: bottom-left, bottom-right, top-left, top-right (as seen from the street), uv from corners.
  function quad(key, p, uvs) {
    const g = new h.THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs.flat(), 2));
    g.setIndex([0, 1, 2, 2, 1, 3]); g.computeVertexNormals(); add(key, g);
  }
  const P = (f, u, y, o) => { const [x, z] = world(f, u, o); return [x, y, z]; };
  // A sheet of nu by nt quads; at(a, t) gives [point, uv] for a and t in 0..1 (a along, t from the top down).
  function sheet(key, nu, nt, at) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= nu; i++) { const [p, q] = at(i / nu, j / nt); pos.push(...p); uv.push(...q); }
    for (let j = 0; j < nt; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(c, d, a, a, d, b); }
    const g = new h.THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); add(key, g);
  }

  const goodsCell = k => { const u0 = (k % 4) / 4, vb = k < 4 ? .5 : 0; return { u0, u1: u0 + .25, vTop: vb + .5, vb }; };
  // The goods window's picture covers the top 80% of a cell; the strip below is the door pane (left half warm), then dark.
  const winUV = k => { const c = goodsCell(k); return [c.u0, c.u1, c.vTop - .5 * .805, c.vTop]; };
  const paneUV = (k, lit) => { const c = goodsCell(k), a = c.u0 + (lit ? .008 : .135), b = c.u0 + (lit ? .115 : .242); return [a, b, c.vb + .035, c.vb + .08]; };

  // One shop front on a bay of width w centred on the wall at (cx, cz), facing (nx, nz); k picks the trade.
  function shopfront(cx, cz, nx, nz, w, k) {
    k %= 8; const f = { cx, cz, nx, nz }, [name, , , , ] = TRADES[k], L = -w / 2, R = w / 2;
    // The painted front under it is 4.5 m cells: window .094-.594, door .67-.91 of the width.
    const wu0 = L + w * .095, wu1 = L + w * .59, wy0 = .62, wy1 = 2.2, wm = (wu0 + wu1) / 2;
    // window: lit goods, frame, mullions, sill, panelled bulkhead
    const [a, b, c, d] = winUV(k); pic(f, 'goods', wu1 - wu0, wy1 - wy0, wm, (wy0 + wy1) / 2, .035, a, b, c, d, warm);
    for (const [u0, u1] of [[wu0 - .1, wu0], [wu1, wu1 + .1], [wm - .03, wm + .03]]) box(f, 'dark', u0, u1, wy0 - .06, wy1 + .08, .0, u0 === wm - .03 ? .09 : .11);
    box(f, 'dark', wu0 - .1, wu1 + .1, wy1, wy1 + .1, 0, .11); box(f, 'dark', wu0 - .1, wu1 + .1, wy0 - .08, wy0, 0, .11); box(f, 'dark', wu0, wu1, 1.7, 1.74, 0, .08);
    box(f, 'brass', wu0 - .16, wu1 + .16, wy0 - .12, wy0 - .08, 0, .2);
    box(f, 'wood', wu0 - .1, wu1 + .1, .06, wy0 - .12, 0, .06); for (let q = 1; q < 3; q++) { const u = wu0 + (wu1 - wu0) * q / 3; box(f, 'dark', u - .02, u + .02, .1, wy0 - .16, .06, .075); }
    // doorway: a frame, a lit pane, the leaf, a brass handle, a transom
    const du0 = L + w * .675, du1 = L + w * .905, dm = (du0 + du1) / 2;
    box(f, 'dark', du0 - .08, du0, 0, 2.3, 0, .13); box(f, 'dark', du1, du1 + .08, 0, 2.3, 0, .13); box(f, 'dark', du0 - .08, du1 + .08, 2.22, 2.3, 0, .13);
    box(f, 'wood', du0, du1, 0, 2.22, 0, .02);   // the leaf, sunk behind the frame
    { const [pa, pb, pc, pd] = paneUV(k, true); pic(f, 'goods', du1 - du0 - .3, 1.05, dm, 1.5, .04, pa, pb, pc, pd, warm); box(f, 'dark', du0 + .1, du1 - .1, 1.0, 1.04, .02, .06); box(f, 'dark', du0 + .1, du1 - .1, 2.04, 2.08, .02, .06); box(f, 'dark', du0 + .1, du0 + .14, 1.0, 2.08, .02, .06); box(f, 'dark', du1 - .14, du1 - .1, 1.0, 2.08, .02, .06); }
    box(f, 'wood', du0 + .12, du1 - .12, .12, .9, .03, .045);
    box(f, 'brass', du1 - .2, du1 - .16, .95, 1.15, .03, .12); box(f, 'brass', du0 - .02, du1 + .02, 0, .03, 0, .2);
    // awning: a slope, a valance and two rods; the cloth shows the trade's two stripes
    const ay0 = 2.62, ay1 = 2.98, ao = .85, au0 = L + .25, au1 = R - .25, v = (k + .5) / 8, st = (au1 - au0) / .42;
    // The cloth hangs: it bellies between the wall and the front rail and between its ribs (every 1.26 m, three stripes),
    // and the valance ends in scallops, one to a stripe, swung a little out of line.
    { const nu = Math.max(6, Math.round((au1 - au0) / .21)), rib = u => Math.abs(Math.sin((u - au0) / 1.26 * Math.PI));
      sheet('cloth', nu, 4, (a, t) => { const u = au0 + (au1 - au0) * a, sag = Math.sin(t * Math.PI) * (.035 + .075 * rib(u)); return [P(f, u, ay1 + (ay0 - ay1) * t - sag, ao * t), [st * a, v]]; });
      sheet('cloth', nu, 2, (a, t) => { const u = au0 + (au1 - au0) * a, sc = Math.abs(Math.sin(st * a * Math.PI)), drop = .17 + .09 * sc; return [P(f, u, ay0 - drop * t, ao + t * t * (.02 + .025 * Math.sin(u * 2.3 + k))), [st * a, v]]; });
      // cheeks: the cloth closing each end, wall to rail
      for (const u of [au0, au1]) quad('cloth', [P(f, u, ay0, ao), P(f, u, ay0, 0), P(f, u, ay0, ao), P(f, u, ay1, 0)], [[0, v], [.5, v], [0, v], [.5, v]]); }
    for (const u of [au0, au1]) box(f, 'dark', u - .015, u + .015, ay0 - .24, ay0, ao - .02, ao + .02);
    // the name board: neon on dark, a brass frame and a row of bulbs along its top
    const su0 = L + .2, su1 = R - .2, sy0 = 3.15, sy1 = 3.85, sm = (su0 + su1) / 2;
    pic(f, 'signs', su1 - su0 - .1, sy1 - sy0 - .1, sm, (sy0 + sy1) / 2, .07, 0, 1, 1 - (k + 1) * SIGN_H / (SIGN_H * 8), 1 - k * SIGN_H / (SIGN_H * 8), hot);
    box(f, 'brass', su0, su1, sy1 - .05, sy1, 0, .1); box(f, 'brass', su0, su1, sy0, sy0 + .05, 0, .1); box(f, 'brass', su0, su0 + .05, sy0, sy1, 0, .1); box(f, 'brass', su1 - .05, su1, sy0, sy1, 0, .1);
    for (let u = su0 + .2; u < su1; u += .5) box(f, 'bulbs', u - .035, u + .035, sy1 + .03, sy1 + .1, .03, .1);
    // the upper floor: two windows, lit or dark, each in a frame with a sill and a cornice cap (the Form look models
    // these as real windows, so they are kept apart for it: h.route)
    h.route?.('upper');
    for (const [q, u] of [[0, L + w * .3], [1, L + w * .7]]) {
      const lit = ((k * 7 + q * 3 + (cx | 0) + (cz | 0)) & 3) !== 0, [pa, pb, pc, pd] = paneUV(k, lit), y0 = 4.75, y1 = 6.05;
      pic(f, 'goods', .9, 1.3, u, (y0 + y1) / 2, .03, pa, pb, pc, pd, lit ? warm : null);
      box(f, 'dark', u - .5, u - .45, y0 - .05, y1 + .05, 0, .09); box(f, 'dark', u + .45, u + .5, y0 - .05, y1 + .05, 0, .09); box(f, 'dark', u - .5, u + .5, y1, y1 + .07, 0, .09); box(f, 'dark', u - .02, u + .02, y0, y1, .03, .07); box(f, 'dark', u - .45, u + .45, (y0 + y1) / 2, (y0 + y1) / 2 + .035, .03, .07);
      box(f, 'brass', u - .58, u + .58, y0 - .13, y0 - .05, 0, .2); box(f, 'plaster', u - .56, u + .56, y1 + .07, y1 + .16, 0, .14);
    }
    h.route?.(null);
    // a drainpipe up each seam, hung on the wall
    box(f, 'dark', R - .06, R + .06, 0, 6.9, 0, .1);
    // the bracket for a blade, and a lamp over the door
    box(f, 'dark', L + .02, L + .06, 5.95, 6.1, 0, .42);
  }

  // ---------------------------------------------------------------- dressing on the layout's own boxes
  const cyl = (key, rt, rb, hh, x, y, z, seg = 8) => { const g = new THREE.CylinderGeometry(rt, rb, hh, seg); g.translate(x, y, z); add(key, g); return g; };
  const lamps = [];   // gas lamps against the walls: [x, z, nx, nz]
  function lamp(x, z, nx, nz) {
    // standing within .22 m of the wall: iron pole, a base, a glass lantern lit warm, a brass cap
    const px = x + nx * .2, pz = z + nz * .2;
    h.route?.('lamps');   // the Form look has its own lamp here (lit in its bake)
    cyl('dark', .045, .07, 3.4, px, 1.7, pz, 6); cyl('dark', .1, .12, .3, px, .15, pz, 8); cyl('brass', .12, .1, .08, px, .34, pz, 8);
    const lanternY = 3.65; cyl('brass', .02, .17, .16, px, lanternY + .2, pz, 6); cyl('dark', .17, .12, .06, px, lanternY - .2, pz, 6);
    const bulb = new THREE.SphereGeometry(.12, 7, 5); bulb.translate(px, lanternY, pz); add('bulbs', bulb); hot.push(pos3(bulb));
    box({ cx: px, cz: pz, nx: 1, nz: 0 }, 'brass', -.1, .1, lanternY + .27, lanternY + .31, -.1, .1);
    h.route?.(null);
    lamps.push([px, lanternY, pz]);
  }
  // A fringe of striped cloth round the top edge of a stall, booth, cart or wagon (within its box's footprint, 0.04 m out).
  function fringe(b, drop = .22) {
    const v = ((b.minX * 3 + b.minZ * 5 | 0) & 7 + 8) % 8 / 8 + 1 / 16, y1 = b.maxY - .02, y0 = y1 - drop, o = .035;
    const side = (x0, z0, x1, z1) => quad('cloth', [[x0, y0, z0], [x1, y0, z1], [x0, y1, z0], [x1, y1, z1]], [[0, v], [Math.hypot(x1 - x0, z1 - z0) / .42, v], [0, v], [Math.hypot(x1 - x0, z1 - z0) / .42, v]]);
    side(b.minX, b.minZ - o, b.maxX, b.minZ - o); side(b.maxX, b.maxZ + o, b.minX, b.maxZ + o); side(b.maxX + o, b.minZ, b.maxX + o, b.maxZ); side(b.minX - o, b.maxZ, b.minX - o, b.minZ);
  }
  // A news rack on a kiosk: papers pinned on its two long faces, a header board on its rear edge, a lamp on a corner.
  function newsRack(b) {
    const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, w = b.maxX - b.minX, c = goodsCell(2), uv = [c.u0, c.u1, c.vTop - .5 * .805, c.vTop - .5 * .4];
    for (const s of [-1, 1]) pic({ cx, cz: s < 0 ? b.minZ : b.maxZ, nx: 0, nz: s }, 'goods', w - .2, .55, 0, b.maxY - .4, .03, ...uv);
    box({ cx, cz: b.maxZ - .08, nx: 0, nz: 1 }, 'wood', -(w / 2 - .12), w / 2 - .12, b.maxY, b.maxY + .4, -.04, .0);
    pic({ cx, cz: b.maxZ - .12, nx: 0, nz: -1 }, 'signs', w - .3, .3, 0, b.maxY + .2, .005, 0, 1, 1 - 3 / 8, 1 - 2 / 8, hot);
    const bulb = new THREE.SphereGeometry(.07, 6, 4); bulb.translate(b.minX + .12, b.maxY + .1, b.minZ + .12); add('bulbs', bulb); hot.push(pos3(bulb));
  }
  // Finials and a lantern on each gateway post (above head height; each stands on its post).
  function gatepost(b) {
    const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, y = b.maxY;
    cyl('brass', .32, .38, .12, cx, y + .06, cz, 8); cyl('dark', .26, .3, .5, cx, y + .37, cz, 8); const bulb = new THREE.SphereGeometry(.24, 8, 6); bulb.translate(cx, y + .95, cz); add('bulbs', bulb); hot.push(pos3(bulb));
    cyl('brass', .02, .3, .3, cx, y + 1.3, cz, 8); cyl('brass', .07, .02, .15, cx, y + 1.55, cz, 6);
  }

  function dressBox(b) {
    const t = b.tag;
    if (t === 'stall' || t === 'booth' || t === 'wagon' || t === 'cart' || t === 'counter') fringe(b, t === 'counter' ? .2 : .26);
    else if (t === 'kiosk') { fringe(b, .2); newsRack(b); }
    else if (t === 'gatepost') gatepost(b);
  }
  // The gas lamps: along both long walls, clear of the layout's boxes and the shop doors' middles (the bays' seams).
  function lamps8() { for (const [x, z] of [[-20.2, -1], [-3.9, -1], [4.3, -1], [20.2, -1]]) lamp(x, z * 17, 0, 1); for (const [x, z] of [[-20.2, 1], [-4.3, 1], [3.9, 1], [20.2, 1]]) lamp(x, z * 17, 0, -1); }

  // ---------------------------------------------------------------- heat: windows warm, neon and lamps hot, metal cold
  let heat = null;
  function setupHeat() {
    const kit = ctx.heatKit; if (heat || !kit || !warm.length) return;
    const merge = h.merge, mk = hv => new THREE.ShaderMaterial({ uniforms: { ...kit.shared, uHeat: { value: hv } }, side: THREE.DoubleSide,
      vertexShader: 'varying float vZ; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.); vZ = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `${kit.OCCLUDE} uniform float uHeat; void main() { if (behindWorld()) discard; gl_FragColor = vec4(uHeat, min(1., vZ / 48.), 0., 1.); }` });
    const scn = new THREE.Scene(), parts = [[warm, .5], [hot, .95]].map(([list, hv]) => { const m = new THREE.Mesh(merge(list), mk(hv)); m.frustumCulled = false; scn.add(m); return m; });
    scn.matrixAutoUpdate = false; heat = { scn, parts };
    (ctx.heatDraws ??= []).push(heat.draw = (renderer, camera) => { if (!h.root.visible) return; renderer.render(scn, camera); });
  }
  const off = hooks.on('frame', () => { if (!heat) setupHeat(); });
  const off2 = hooks.on('prewarm', () => { setupHeat(); try { if (heat) ctx.renderer.compile(heat.scn, ctx.camera); } catch { } });

  lamps8();
  return {
    shopfront, dressBox,
    dispose() {
      off(); off2(); const i = ctx.heatDraws?.indexOf(heat?.draw); if (i >= 0) ctx.heatDraws.splice(i, 1);
      heat?.scn.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
      for (const t of [goodsTex, signsTex, clothTex]) t.dispose();
    },
  };
}
