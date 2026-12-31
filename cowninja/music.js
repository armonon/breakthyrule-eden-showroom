// The score, made here from a few synthesised instruments and never the same twice: a low drone, a plucked string on
// the in scale (a Karplus-Strong string, so it rings like a real one), a wood block and big drums. How tense the night
// is (0..1, set every frame) decides who plays, how often and how fast:
//   0 – .3    alone in the dark: the drone, a pluck now and then
//   .3 – .6   somebody suspects: a pulse under it, the block ticking
//   .6 – .85  the alarm: drums, the string in runs
//   .85 – 1   the way out: everything, a third faster
// Notes are booked a quarter of a second ahead on the audio clock, so a slow frame never trips the beat.
const SCALE = [0, 1, 5, 7, 8];                      // in: D, Eb, G, A, Bb
const hz = (step, octave = 0) => 73.42 * 2 ** (octave + (SCALE[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12);

export function createMusic() {
  let ctx = null, bus = null, level = .7, tension = 0, target = 0, step = 0, at = 0, timer = 0, drone = null, phrase = 7, seed = 41; const strings = new Map();
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function pluckBuffer(f) {   // one plucked string, worked out once per pitch
    const key = Math.round(f * 10); if (strings.has(key)) return strings.get(key);
    const sr = ctx.sampleRate, n = Math.floor(sr * 1.9), buf = ctx.createBuffer(1, n, sr), out = buf.getChannelData(0), N = Math.max(2, Math.round(sr / f)), line = new Float32Array(N);
    let low = 0; for (let i = 0; i < N; i++) { low += ((rnd() * 2 - 1) - low) * .55; line[i] = low; }
    for (let i = 0, p = 0; i < n; i++, p = (p + 1) % N) { const q = (p + 1) % N, y = line[p]; line[p] = (line[p] * .52 + line[q] * .48) * .9968; out[i] = y * Math.min(1, (n - i) / (sr * .2)); }
    strings.set(key, buf); return buf;
  }
  function start(context, destination) {
    if (ctx || !context) return; ctx = context;
    try {
      bus = ctx.createGain(); bus.gain.value = 0; const room = ctx.createDelay(.6), back = ctx.createGain(), damp = ctx.createBiquadFilter();
      room.delayTime.value = .31; back.gain.value = .32; damp.type = 'lowpass'; damp.frequency.value = 1600; bus.connect(destination); bus.connect(room); room.connect(damp).connect(back).connect(room); back.connect(destination);
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 180; f.connect(g).connect(bus);
      for (const [r, d, t] of [[1, 0, 'sawtooth'], [1, 7, 'sawtooth'], [1.5, -4, 'triangle']]) { const o = ctx.createOscillator(); o.type = t; o.frequency.value = 36.71 * r; o.detune.value = d; o.connect(f); o.start(); }
      drone = { g, f }; at = ctx.currentTime + .4; bus.gain.setTargetAtTime(level, ctx.currentTime, 1.5); timer = setInterval(book, 90);
    } catch (error) { console.warn('[cowninja] music off:', error?.message || error); ctx = null; }
  }
  function pluck(t, f, gain) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = pluckBuffer(f); g.gain.value = gain; s.connect(g).connect(bus); s.start(t); }
  function drum(t, gain, f = 58) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * 2.1, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + .55); o.connect(g).connect(bus); o.start(t); o.stop(t + .6);
  }
  function block(t, gain) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(1180, t); o.frequency.exponentialRampToValueAtTime(760, t + .03); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + .07); o.connect(g).connect(bus); o.start(t); o.stop(t + .08); }
  // One sixteenth at a time.
  function book() {
    if (!ctx || ctx.state !== 'running') return; const now = ctx.currentTime; if (at < now - .5) at = now + .05;
    while (at < now + .28) {
      tension += (target - tension) * .12; const T = tension, s = step % 16, bar = Math.floor(step / 16), sixteenth = 60 / (76 + T * 58) / 4;
      if (s === 0) { drone.g.gain.setTargetAtTime(.05 + T * .05, at, 1); drone.f.frequency.setTargetAtTime(150 + T * 420, at, 1.2); }
      if (T < .3) { if ((s === 0 && bar % 2 === 0) || (s === 6 && rnd() < .3) || (s === 10 && rnd() < .22)) { phrase += Math.round(rnd() * 4 - 2); phrase = Math.max(5, Math.min(13, phrase)); pluck(at, hz(phrase, 0), .13 + rnd() * .05); if (s === 0) pluck(at + .02, hz(0, 0), .1); } }
      else { const odds = T < .6 ? [.8, 0, 0, .35, 0, 0, .5, 0] : [.9, .1, .45, .5, .25, .15, .7, .35];
        if (rnd() < odds[s % 8]) { phrase += rnd() < .5 ? 1 : -1; if (phrase < 5 || phrase > 14) phrase = 9; pluck(at, hz(phrase, T > .85 && s % 8 === 0 ? 1 : 0), .1 + (s % 4 === 0 ? .06 : 0)); } }
      if (T >= .3 && (s === 0 || s === 8 || (T > .45 && s === 14))) drum(at, .16 + T * .2, 46);
      if (T >= .3 && s % 4 === 2) block(at, .035 + T * .03);
      if (T >= .6) { if ([0, 3, 6, 8, 11, 14].includes(s)) drum(at, s % 8 === 0 ? .42 : .22, s % 8 === 0 ? 52 : 78); if (T > .85 && s % 2 === 1 && rnd() < .5) drum(at, .1, 118); if (bar % 4 === 3 && s >= 12) drum(at, .16 + (s - 12) * .05, 92); }
      step++; at += sixteenth;
    }
  }
  return { start, set(v) { target = Math.max(0, Math.min(1, v)); }, volume(v) { level = Math.max(0, Math.min(1, v)); bus?.gain.setTargetAtTime(level, ctx.currentTime, .1); }, get tension() { return tension; }, stop() { clearInterval(timer); } };
}
