// BREAKLINE: the mouldings on Nu Apple's big plastered blocks (hoardings, screens, the tower): corner strips, strips at
// the seams between the banners, a skirting, a rail and a course at the top. Shared by the Form authoring script
// (tools/breakline/form/author-nuapple.mjs), which builds them, and map-nuapple.js, which tells a bullet hole how far the
// drawn face stands out there. Collision stays the plain box; nothing is prouder than PROUD. Pure: no THREE, no DOM.
export const PROUD = .03;
const STYLE = {
  bill: { strip: .17, rail: 1.32, course: h => h - .19, cells: w => Math.max(1, Math.floor(w / 1.6)) },
  tower: { strip: .2, rail: .82, course: () => 2.82, cells: () => 1 },
};
STYLE.screen = STYLE.bill;
// The bars of one face, `w` wide, of a block `h` high: [from, to, bottom, top, 'plaster' | 'stone', skipped sides].
// `wrap`: how far the ends run past the corners (the long pair of faces closes the corner).
export function pierBars(tag, w, h, wrap = 0) {
  const k = STYLE[tag]; if (!k) return [];
  const { strip, rail } = k, course = k.course(h), n = k.cells(w), out = [], post = ['back', 'bottom', 'top'];
  out.push([-wrap, strip, .25, course, 'plaster', post], [w - strip, w + wrap, .25, course, 'plaster', post]);
  const seams = [strip]; for (let i = 1; i < n; i++) { const m = w * i / n; out.push([m - .11, m + .11, .25, course, 'plaster', post]); seams.push(m - .11, m + .11); } seams.push(w - strip);
  for (let i = 0; i < seams.length; i += 2) { const a = seams[i], b = seams[i + 1]; if (b - a < .25) continue; out.push([a, b, .25, .42, 'stone', ['back', 'bottom', 'ends']], [a, b, rail, rail + .09, 'stone', ['back', 'ends']]); }
  out.push([-wrap, w + wrap, course, course + .16, 'stone', ['back']]);
  return out;
}
// How far the drawn face stands out from box `b` at a point on it; `n` is the way that face looks. The bars are the same
// read from either end, so it does not matter which end a face is measured from.
export function pierProud(b, x, y, z, nx, nz) {
  if (!STYLE[b.tag] || !(nx || nz)) return 0;
  const s = nx ? z - b.minZ : x - b.minX, w = nx ? b.maxZ - b.minZ : b.maxX - b.minX;
  return pierBars(b.tag, w, b.maxY, PROUD).some(([a, c, lo, hi]) => s > a - .01 && s < c + .01 && y > lo && y < hi) ? PROUD : 0;
}
