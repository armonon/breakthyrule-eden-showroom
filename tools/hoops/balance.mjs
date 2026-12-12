// Bot against bot at the Orchard Court, many games at once, to see what a change to hoops-sim.js does to the game:
// node tools/hoops/balance.mjs [games] [brief]
// Per pairing: wins, length, margin, fouls called a game (foul-shot, -reach, -charge, -block below), how often each thing happens, then the shooting: how often each kind of shot fell,
// how it depended on the hand in the shooter's face (open < .25, some < .55, hard) and on the timing.
import '../../hoops-sim.js';
const H = globalThis.HoopsSim, N = +process.argv[2] || 60, brief = process.argv[3] === 'brief';
const pct = ([m, n]) => n ? Math.round(m / n * 100) + '% of ' + (n / N).toFixed(1) : '-';
for (const size of [2, 3]) for (const [A, B] of [['regular', 'regular'], ['legend', 'rookie']]) {
  const ev = {}, kind = {}, hand = {}, time = {}, win = [0, 0]; let len = 0, diff = 0, unfinished = 0, ticks = 0, fouls = 0; const t0 = Date.now();
  const count = (o, k, made) => { const q = o[k] ||= [0, 0]; q[1]++; if (made) q[0]++; };
  for (let i = 0; i < N; i++) {
    const pl = []; for (const t of [0, 1]) for (let k = 0; k < size; k++) { const c = H.CAST[(i * 3 + t * size + k) % H.CAST.length]; pl.push({team: t, level: t ? B : A, rate: c.rate, name: c.name, form: c.form}); }
    const g = H.create({size, seed: i * 77 + 5, players: pl}); let n = 0, shot = null;
    while (g.state.phase !== 'over' && n < 60 * 900) {
      g.step(); n++;
      for (const e of g.events) {
        const k = e.e + (e.e === 'whistle' ? '-' + e.why : e.e === 'foul' ? '-' + e.kind : e.e === 'pass' || e.e === 'dunk' && e.oop ? '-' + (e.k || 'oop') : ''); ev[k] = (ev[k] || 0) + 1;
        if (e.e === 'score' && e.assist) ev['assisted'] = (ev['assisted'] || 0) + 1; if (e.e === 'shot') shot = e; if (e.e === 'block') shot = null;
        if (shot && (e.e === 'score' || e.e === 'miss')) { const m = e.e === 'score', z = shot.pts === 2 ? '2pt ' : ''; count(kind, z + shot.type, m); count(hand, z + (shot.kind === 'layup' ? 'layup ' : '') + (shot.c < .25 ? 'open' : shot.c < .55 ? 'some' : 'hard'), m); count(time, shot.tag.replace(/.*-/, shot.tag.startsWith('bit') ? 'bit ' : shot.tag.startsWith('very') ? 'very ' : ''), m); shot = null; }
      }
      g.events.length = 0; for (const p of g.players) if (!Number.isFinite(p.x + p.z + p.y + p.yaw + g.ball.x + g.ball.y + g.ball.z)) throw Error('NaN at ' + n + ' seed ' + i);
    }
    fouls += g.state.fouls[0] + g.state.fouls[1]; ticks += n; len += n / 60; if (g.state.winner === null) unfinished++; else win[g.state.winner]++; diff += Math.abs(g.state.score[0] - g.state.score[1]);
  }
  const line = o => Object.entries(o).sort().map(([k, v]) => k + ' ' + pct(v)).join(' | ');
  console.log(`\n${size}v${size} ${A} ${B}: wins ${win}, unfinished ${unfinished}, ${(len / N).toFixed(0)} s a game, margin ${(diff / N).toFixed(1)}, fouls ${(fouls / N).toFixed(1)} a game, ${((Date.now() - t0) * 1000 / ticks).toFixed(1)} us a tick`);
  if (!brief) console.log('  ' + Object.entries(ev).filter(([k]) => !['bounce', 'catch', 'dribble', 'live', 'check', 'over', 'land', 'net'].includes(k)).sort().map(([k, v]) => k + ' ' + (v / N).toFixed(1)).join(' | '));
  console.log('  kind: ' + line(kind)); console.log('  hand: ' + line(hand)); console.log('  time: ' + line(time));
}
