// Every body/face control must change the generated body: builds each at its minimum and maximum (others at their
// defaults, plus a mixed body) and reports the largest vertex movement in millimetres. Fails under 1.5 mm.
import { ara, library, recipe } from './ara-node.ts';
const { lib } = await library();
const { schema, R } = await recipe();
const { DEFAULT_PARAMS } = await ara('src/core/params.ts');
const { applyTargets, targetWeights } = await ara('src/core/morph.ts');
const sliders = new Map(lib.catalog.sliders.flatMap((g: any) => g.sliders.map((s: any) => [s.id, s])));
const ids = new Set(sliders.keys());
const coordsOf = async (a: any) => { const p = { ...DEFAULT_PARAMS, ...R.toAra(schema, a) }; for (const id of Object.keys(p.modifiers)) if (!ids.has(id)) throw Error('Unknown ara3d modifier ' + id); const w = targetWeights(p, sliders); await lib.loadTargets([...w.keys()]); return applyTargets(lib, w) as Float32Array; };
const base = R.defaults(schema); let bad = 0; const rows: string[] = [];
for (const [key, s] of Object.entries<any>(schema.numbers)) {
  if (s.to.every(([k]: string[]) => k === 'ancestry')) continue;
  const own = s.needs ? Object.fromEntries(Object.entries<any>(s.needs).map(([k, [l]]) => [k, l])) : {};
  for (const context of [{ ...base, ...own }, { ...base, ...R.BODY_RANGE.mixed_extreme, ...own }]) {
    const lo = await coordsOf({ ...context, [key]: s.min }), hi = await coordsOf({ ...context, [key]: s.max });
    let max = 0; for (let i = 0; i < lo.length; i += 3) max = Math.max(max, Math.hypot(lo[i] - hi[i], lo[i + 1] - hi[i + 1], lo[i + 2] - hi[i + 2]));
    const mm = max * 100; if (mm < 1.5) bad++;
    rows.push(`${key.padEnd(16)} ${context === base ? 'default' : 'mixed  '} ${mm.toFixed(1).padStart(7)} mm${mm < 1.5 ? '  NO EFFECT' : ''}`);
  }
}
console.log(rows.join('\n'));
const anc = await coordsOf({ ...base, african: 1, asian: 0, caucasian: 0 }), anc2 = await coordsOf({ ...base, african: 0, asian: 0, caucasian: 1 });
let m = 0; for (let i = 0; i < anc.length; i += 3) m = Math.max(m, Math.hypot(anc[i] - anc2[i], anc[i + 1] - anc2[i + 1], anc[i + 2] - anc2[i + 2]));
console.log('heritage african vs european', (m * 100).toFixed(1), 'mm');
if (bad) { console.error(bad, 'control settings without effect'); process.exit(1); }
