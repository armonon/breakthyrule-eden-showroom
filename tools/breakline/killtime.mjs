// Kill times per weapon against a still, full-health target in the open, at the weapon's own range, in the real game.
// "held": the aim is put back on the target every tick (spread and rate of fire only). "loose": aimed once, then
// left to the recoil. Seeded random, so two builds can be compared.
//   node tools/breakline/killtime.mjs [--trials=200] [--only=warden,maul]
import { serve } from './serve.mjs';
const trials = +(process.argv.find(a => a.startsWith('--trials='))?.slice(9) || 200);
const { page, close } = await serve();
const out = await page.evaluate(`(async () => {
  const ctx = window.breaklineCtx, G = breakline;
  G.start({ size: 1, difficulty: 'normal', flag: false, recharge: false, aimAssist: 'off' });
  let seed = 1; const real = Math.random; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const me = G.me, foe = G.fighters[1]; foe.brain.think = () => {}; foe.brain.B.wantX = foe.brain.B.wantZ = 0;
  const res = {};
  const only = ${JSON.stringify(process.argv.find(a => a.startsWith('--only='))?.slice(7).split(',') || null)};
  for (const kind of only || Object.keys(ctx.WEAPONS)) {
    const d = ctx.WEAPONS[kind].botRange;
    // A clear straight line of that length.
    let spot = null;
    for (let z = -15; z <= 15 && !spot; z += .5) for (let x = -20; x + d <= 20; x += .5) if (ctx.los(x, 1.6, z, x + d, 1.1, z) && ctx.los(x, 1.6, z, x + d, 1.7, z) && ctx.nav.free(x, z) && ctx.nav.free(x + d, z)) { spot = [x, z]; break; }
    if (!spot) { res[kind] = 'no line'; continue; }
    for (const mode of ['held', 'loose']) {
      const times = []; let fails = 0, shots = 0;
      for (let n = 0; n < ${trials}; n++) {
        G.phase = 'live'; G.timer = 150; for (const b of ctx.L.barriers) b.up = false;
        for (const f of G.fighters) { f.alive = true; f.shield = 70; f.health = 30; f.launch = null; f.push = null; f.y = 0; f.vx = f.vz = 0; f.fig.revive(); }
        me.weapons = [{ kind, mag: ctx.WEAPONS[kind].mag, reserve: 100, cool: 0, reloading: 0, burstLeft: 0, burstCool: 0, bloom: 0 }]; me.slot = 0;
        foe.x = spot[0] + d; foe.z = spot[1]; foe.yaw = -Math.PI / 2; me.x = spot[0]; me.z = spot[1];
        G.controller().reset({ x: me.x, z: me.z, y: 0, yaw: Math.PI / 2, nextTick: G.controller().tick });
        ctx.P.meleePressed = ctx.P.fragPressed = false; ctx.P.keys.clear(); ctx.P.aim = false;
        const eye = G.controller().position.y, pitch = Math.atan2(1.1 - eye, d), aim = () => { ctx.P.look.yaw = Math.PI / 2; ctx.P.look.pitch = pitch; };
        aim(); for (let i = 0; i < 30; i++) G.tick();   // let any recoil settle
        foe.shield = 70; foe.health = 30; aim();
        let t = 0; const before = me.weapons[0].mag;
        while (foe.alive && t < 600) { if (mode === 'held') aim(); ctx.P.fireHeld = true; ctx.P.firePressed = true; G.tick(); t++; }
        ctx.P.fireHeld = false; ctx.P.firePressed = false; shots += before - me.weapons[0].mag;
        if (foe.alive) fails++; else times.push(t / 60);
      }
      times.sort((a, b) => a - b);
      res[kind + ' ' + mode] = { range: d, mean: +(times.reduce((a, b) => a + b, 0) / Math.max(1, times.length)).toFixed(3), median: times[times.length >> 1], fails, shots: +(shots / ${trials}).toFixed(1) };
    }
  }
  Math.random = real; return res;
})()`);
console.log(JSON.stringify(out, null, 1));
await close();
