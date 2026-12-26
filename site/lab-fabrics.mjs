// The Garment Lab's cloths. Each preset is a Form fabric record (the numbers a pattern is saved with), in units a mill
// would give: weight in g/m², thickness in mm, stretch in % (how far it gives lengthwise, across and on the bias),
// friction against skin (0-1) and `bend`, stiffness to the fold on Form's 0-1 scale (bendOf turns it into N·m).
// The first six keep Form's ids, so designs saved with them open unchanged.
export const FABRICS = [
  { id: 'jersey', name: 'Cotton jersey', color: '#759083', weight: 180, thickness: .48, stretchWarp: 18, stretchWeft: 42, stretchBias: 35, bend: .35, friction: .48, shrinkage: 5 },
  { id: 'heavy-cotton', name: 'Cotton heavyweight jersey', color: '#d6c9b7', weight: 280, thickness: .78, stretchWarp: 12, stretchWeft: 25, stretchBias: 24, bend: .56, friction: .55, shrinkage: 5 },
  { id: 'fleece', name: 'Cotton fleece', color: '#6d6966', weight: 380, thickness: 1.6, stretchWarp: 10, stretchWeft: 22, stretchBias: 22, bend: .72, friction: .62, shrinkage: 5 },
  { id: 'rib', name: 'Cotton rib knit', color: '#2f3d2c', weight: 240, thickness: .9, stretchWarp: 15, stretchWeft: 80, stretchBias: 50, bend: .3, friction: .6, shrinkage: 6 },
  { id: 'cotton-poplin', name: 'Cotton poplin', color: '#d6c9b7', weight: 120, thickness: .28, stretchWarp: 2, stretchWeft: 3, stretchBias: 8, bend: .64, friction: .55, shrinkage: 3 },
  { id: 'denim-12oz', name: '12 oz denim', color: '#415b79', weight: 407, thickness: .82, stretchWarp: 1, stretchWeft: 2, stretchBias: 4, bend: .9, friction: .7, shrinkage: 4 },
  { id: 'canvas', name: 'Cotton canvas', color: '#b9a27a', weight: 340, thickness: .7, stretchWarp: 1, stretchWeft: 1.5, stretchBias: 3, bend: 1, friction: .68, shrinkage: 4 },
  { id: 'silk-charmeuse', name: 'Silk charmeuse', color: '#b8a3c9', weight: 70, thickness: .16, stretchWarp: 1, stretchWeft: 2, stretchBias: 14, bend: .12, friction: .2, shrinkage: 2 },
  { id: 'nylon', name: 'Nylon ripstop', color: '#1b1a18', weight: 65, thickness: .1, stretchWarp: 1, stretchWeft: 1, stretchBias: 3, bend: .5, friction: .22, shrinkage: 0 },
  { id: 'wool-suiting', name: 'Wool suiting', color: '#6d6966', weight: 260, thickness: .62, stretchWarp: 2, stretchWeft: 4, stretchBias: 10, bend: .58, friction: .62, shrinkage: 3 },
  { id: 'soft-leather', name: 'Soft leather', color: '#76513e', weight: 620, thickness: 1.1, stretchWarp: 4, stretchWeft: 7, stretchBias: 8, bend: .84, friction: .76, shrinkage: 0 }
];
const num = (v, d) => Number.isFinite(v) ? v : d, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** Bending rigidity in N·m (per metre of cloth): 1.4e-6 for a silk satin, 5e-6 for a jersey, 8e-5 for a denim, 1.4e-4 for canvas. */
export const bendOf = f => 10 ** (-6.1 + 2.25 * clamp(num(f?.bend, .4), 0, 1));
/** Bending length in mm: how far a strip of the cloth stands out over a table's edge before it gives way to its own weight, by the usual cantilever test. */
export const bendingLength = f => 1000 * Math.cbrt(bendOf(f) / (clamp(num(f?.weight, 180), 30, 1500) / 1000 * 9.81));
/**
 * The numbers the cloth solver runs on. Stretch is measured at 1 N on each cm of width (100 N/m), so a cloth that
 * gives 42% there has 100 / .42 N/m of stiffness; past what it gives it locks.
 */
export function physicsOf(f = {}) {
  const LOAD = 100, share = (v, d) => clamp(num(v, d), .4, 120) / 100, warp = share(f.stretchWarp, 2), weft = share(f.stretchWeft, 3), bias = share(f.stretchBias, 8);
  return {
    density: clamp(num(f.weight, 180), 30, 1500) / 1000, bend: bendOf(f), friction: clamp(num(f.friction, .5), 0, 1), thickness: clamp(num(f.thickness, .5), .05, 4) / 1000,
    // On the bias a cloth gives by its threads turning (shear) and by their own stretch: what is left over is the shear.
    warp: LOAD / warp, weft: LOAD / weft, shear: clamp(LOAD / (4 * Math.max(.01, bias - (warp + weft) / 4)), 15, 2000), limitWarp: Math.max(.012, warp), limitWeft: Math.max(.012, weft)
  };
}
/** A line of facts about a cloth, for the fabric control. */
export const fabricFacts = f => `${Math.round(num(f?.weight, 180))} g/m² · gives ${num(f?.stretchWarp, 0)}% lengthwise, ${num(f?.stretchWeft, 0)}% across · bending length ${Math.round(bendingLength(f))} mm`;
