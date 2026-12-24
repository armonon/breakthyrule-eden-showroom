// A cow's voice, worked out sample by sample: a rough glottal pulse whose pitch climbs, holds and falls, breath mixed
// in, pushed through three resonances that open from a closed "m" to a wide "oo-ah" and close again. No recording is
// used. `kind`: 'call' (long, to the others), 'low' (short and closed-mouthed), 'distress' (higher, harder, breaking).
export function cowVoice(rate, { kind = 'call', size = 1, seed = 1 } = {}) {
  let s = (seed * 7919 + 13) % 2147483647 || 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const K = { call: { T: 1.75 + rnd() * .5, f0: 118, peak: 1.42, open: 1, rough: .12, breath: .05 }, low: { T: .75 + rnd() * .35, f0: 96, peak: 1.14, open: .25, rough: .1, breath: .04 }, distress: { T: 1.25 + rnd() * .4, f0: 172, peak: 1.75, open: 1.15, rough: .34, breath: .09 } }[kind];
  const n = Math.floor(K.T * rate), out = new Float32Array(n), base = K.f0 / size * (.94 + rnd() * .12), smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  // Three resonators (two-pole), their centres moved every 64 samples.
  const F = [0, 1, 2].map(() => ({ a: 0, b: 0, g: 0, y1: 0, y2: 0 })); let phase = 0, jitter = 0, tilt = 0, hp = 0, last = 0, period = 0, sub = 1;
  const attackPitch = .3 + rnd() * .12, fall = .62 + rnd() * .12;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    if (i % 64 === 0) {
      const open = K.open * smooth(t / .26) * (1 - smooth((t - .72) / .28) * .75), mid = [230 + open * 420, 760 + open * 420, 2150 + open * 350], wide = [70 + open * 40, 110 + open * 50, 200];
      mid.forEach((c, k) => { const f = Math.min(rate * .45, c / Math.sqrt(size)), r = Math.exp(-Math.PI * wide[k] / rate); F[k].a = 2 * r * Math.cos(2 * Math.PI * f / rate); F[k].b = -r * r; F[k].g = (1 - r) * [1, .55 + open * .25, .22 + open * .16][k] * 2.2; });
      jitter += (rnd() - .5) * .02 - jitter * .08;
    }
    const pitch = base * (1 + (K.peak - 1) * smooth(t / attackPitch) * (1 - smooth((t - fall) / (1 - fall)) * .85)) * (1 + jitter + .012 * Math.sin(i / rate * 33));
    phase += pitch / rate; if (phase >= 1) { phase -= 1; period++; sub = 1 - (period % 2 ? K.rough : 0) - rnd() * K.rough * .6; }
    // The glottal pulse: opens slowly, shuts fast; every other one weaker, which is the roughness.
    const g = phase < .62 ? .5 - .5 * Math.cos(Math.PI * phase / .62) : phase < .78 ? Math.cos(Math.PI / 2 * (phase - .62) / .16) : 0;
    const src = (g - last) * 9 * sub + (rnd() * 2 - 1) * K.breath * (.35 + g); last = g;
    let v = 0; for (const f of F) { const y = src * f.g + f.a * f.y1 + f.b * f.y2; f.y2 = f.y1; f.y1 = y; v += y; }
    tilt += (v - tilt) * .62; hp += (tilt - hp) * .006;
    out[i] = Math.tanh((tilt - hp) * 1.4) * smooth(t / .07) * (1 - smooth((t - .74) / .26));
  }
  let top = 0; for (const v of out) top = Math.max(top, Math.abs(v)); if (top) for (let i = 0; i < n; i++) out[i] *= .9 / top;
  return out;
}
