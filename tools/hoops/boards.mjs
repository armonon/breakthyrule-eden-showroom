// Who wins the misses at the Orchard Court (hoops-sim.js "rebounds"): node tools/hoops/boards.mjs [games] [size]
// Per pairing: the offensive rebound rate of each side (basketball is about 20-30%), then per game how many boards were
// two-handed or one-handed, scrums, tips on (tip), tip-ins tried and made, and box-outs felt.
import '../../hoops-sim.js';
const H = globalThis.HoopsSim, N = +process.argv[2] || 30, sizes = process.argv[3] ? [+process.argv[3]] : [2, 3];
for (const size of sizes) for (const [A, B] of [['regular', 'regular'], ['legend', 'rookie'], ['rookie', 'legend']]) {
  const c = {}, add = (k, n = 1) => c[k] = (c[k] || 0) + n;
  for (let i = 0; i < N; i++) {
    const pl = []; for (const t of [0, 1]) for (let k = 0; k < size; k++) { const q = H.CAST[(i * 3 + t * size + k) % H.CAST.length]; pl.push({team: t, level: t ? B : A, rate: q.rate, name: q.name, form: q.form}); }
    const g = H.create({size, seed: i * 77 + 5, players: pl}); let n = 0;
    while (g.state.phase !== 'over' && n < 60 * 900) { g.step(); n++;
      for (const e of g.events) {
        if (e.e === 'rebound') { const t = g.byId(e.id).team, side = e.off ? t : 1 - t; add('side' + side); if (e.off) add('off' + side); }
        if (e.e === 'grab') add(e.hands === 2 ? 'two-hand' : 'one-hand'); if (e.e === 'tip' && e.board) add('tip on');
        if (['scrum', 'tipin', 'boxout'].includes(e.e)) add(e.e); if (e.e === 'score' && e.kind === 'tip') add('tip-in made');
      }
      g.events.length = 0; }
  }
  const pc = t => c['side' + t] ? Math.round(100 * (c['off' + t] || 0) / c['side' + t]) + '%' : '-';
  console.log(`${size}v${size} ${A} v ${B}: offensive boards ${A} ${pc(0)}, ${B} ${pc(1)} | ` + ['two-hand', 'one-hand', 'scrum', 'tip on', 'tipin', 'tip-in made', 'boxout'].map(k => k + ' ' + ((c[k] || 0) / N).toFixed(1)).join(', '));
}
