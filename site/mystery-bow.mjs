// A real 3D satin bow for the home page mystery box, built from CSS 3D panels inside the cube:
// four loops (each a curved band of short segments), a wrapped knot and two V-cut tails.
// shade(pitch, yaw) relights every panel for the box's current turn (diffuse + satin sheen).
const D = Math.PI / 180;
const LIGHT = norm([-0.45, -0.85, 0.55]);          // CSS axes: y points down, the viewer is at +z
const HALF = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
const BASE = [196, 14, 26];
function norm(v) { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }
const rx = (a, [x, y, z]) => { const c = Math.cos(a), s = Math.sin(a); return [x, c * y - s * z, s * y + c * z]; };
const rz = (a, [x, y, z]) => { const c = Math.cos(a), s = Math.sin(a); return [c * x - s * y, s * x + c * y, z]; };
const ry = (a, [x, y, z]) => { const c = Math.cos(a), s = Math.sin(a); return [c * x + s * z, y, -s * x + c * z]; };

export function buildBow(host, S) {
  host.textContent = '';
  const w = S * 0.13, panels = [];
  const add = (parent, cls, wpx, hpx, transform, normal) => {
    const el = document.createElement('i');
    el.className = cls;
    el.style.cssText = `width:${wpx.toFixed(2)}px;height:${hpx.toFixed(2)}px;margin:${(-hpx / 2).toFixed(2)}px 0 0 ${(-wpx / 2).toFixed(2)}px;transform:${transform}`;
    const p = { el, n: normal, last: '', last2: '' }; parent.appendChild(el); panels.push(p); return p;
  };
  const group = (yaw, cls = 'bow-part') => {
    const g = document.createElement('div'); g.className = cls;
    g.style.transform = `rotateY(${yaw}deg)`; host.appendChild(g); return g;
  };
  const knotR = w * 0.55;
  // loops: a teardrop in a vertical plane, pinched at the knot, tilted up and outward
  const loop = (yaw, L, b, tilt, lean, W) => {
    const g = group(yaw), N = 34, pts = [];
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2, k = (1 - Math.cos(t)) / 2;
      const u = L * k, v = b * Math.sin(t) * Math.sqrt(k) * 1.15;
      const U = u * Math.cos(tilt * D) - v * Math.sin(tilt * D), V = u * Math.sin(tilt * D) + v * Math.cos(tilt * D);
      pts.push([U, Math.min(-1.5, -V - knotR * 0.9)]);
    }
    const chain = [];
    for (let i = 0; i < N; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0) + 1.6;
      // the band twists a little along its length so the loop is never a flat cut-out
      const twist = Math.sin((i / N) * Math.PI * 2) * lean;
      const tm = ((i + 0.5) / N) * Math.PI * 2, wi = W * (0.42 + 0.58 * Math.sin(tm / 2));   // gathered at the knot
      const tr = `translate3d(${((x0 + x1) / 2).toFixed(2)}px,${((y0 + y1) / 2).toFixed(2)}px,0) rotateZ(${(a / D).toFixed(2)}deg) rotateX(${(90 + twist).toFixed(2)}deg)`;
      const n = ry(yaw * D, rz(a, rx((90 + twist) * D, [0, 0, 1])));
      chain.push(add(g, 'bow-band', len, wi, tr, n));
    }
    chain.forEach((p, i) => { p.next = chain[i + 1]; });   // each segment fades into the next: smooth satin
  };
  loop(-12, S * 0.4, S * 0.19, 22, 6, w * 1.5);
  loop(192, S * 0.4, S * 0.19, 22, 6, w * 1.5);
  // tails on the top face with a V-cut end
  for (const [yaw, len] of [[-62, S * 0.46], [-122, S * 0.42]]) {
    const g = group(yaw);
    add(g, 'bow-band bow-tail', len, w * 1.05, `translate3d(${(len / 2).toFixed(2)}px,-1.2px,0) rotateX(90deg)`, [0, -1, 0]);
  }
  // the knot: a short band wrapped round the pinch
  const knot = [], g = group(0), K = 14, arc = (2 * Math.PI * knotR) / K + 1.2;
  for (let k = 0; k < K; k++) {
    const phi = (k / K) * 360;
    const kp = add(g, 'bow-band bow-knot', w * 0.8, arc, `translateY(${(-knotR * 0.95).toFixed(2)}px) rotateX(${phi}deg) translateZ(${knotR.toFixed(2)}px)`, rx(phi * D, [0, 0, 1]));
    knot.push(kp);
  }
  knot.forEach((p, i) => { p.next = knot[(i + 1) % K]; });
  return {
    shade(pitch, yaw) {
      for (const p of panels) {
        let n = rx(pitch * D, ry(yaw * D, p.n));
        if (n[2] < 0) n = n.map(x => -x);                 // satin is lit on whichever side faces you
        const d = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
        const s = Math.pow(Math.max(0, n[0] * HALF[0] + n[1] * HALF[1] + n[2] * HALF[2]), 28);
        const c = BASE.map(v => Math.min(255, Math.round(v * (0.32 + 0.85 * d) + 255 * 0.75 * s)));
        p.css = `rgb(${c})`;
      }
      for (const p of panels) {
        const c2 = p.next ? p.next.css : p.css;
        if (p.css !== p.last) { p.el.style.setProperty('--c', p.css); p.last = p.css; }
        if (c2 !== p.last2) { p.el.style.setProperty('--c2', c2); p.last2 = c2; }
      }
    },
    count: panels.length
  };
}
