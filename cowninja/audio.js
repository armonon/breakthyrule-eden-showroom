// COWNinja sound. Recorded impacts and voices come from the main game's combat bank (combat-audio.js, CC0 layers);
// footfalls and hooves from its synthesised footsteps (footsteps.js). The rest is made here with oscillators and
// noise: night wind, the pickup's engine, the alarm, the line's bell, the whistle, and the cows (cowvoice.js), who
// are heard from where they stand. Nothing plays until start() is called from a click.
import * as THREE from 'three/webgpu';
import { cowVoice } from '/cowninja/cowvoice.js';

export function createAudio({ camera, music = null }) {
  let ctx = null, master = null, level = .9, held = false, bank = null, steps = null, engine = null, engineGain = null, sirenUntil = 0, noise = null; const voices = { call: [], low: [], distress: [] };
  const at = new THREE.Vector3();
  function start() {
    if (ctx) { if (!held) ctx.resume?.(); return; }
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); master = ctx.createGain(); master.gain.value = level; master.connect(ctx.destination);
      bank = window.createCombatAudio?.({ camera, T: THREE }); bank?.load(ctx, master);
      steps = window.createFootsteps?.();
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // Wind: low filtered noise that slowly breathes.
      const wind = ctx.createBufferSource(), low = ctx.createBiquadFilter(), wg = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      wind.buffer = noise; wind.loop = true; low.type = 'lowpass'; low.frequency.value = 320; wg.gain.value = .05; lfo.frequency.value = .11; lg.gain.value = .025;
      lfo.connect(lg).connect(wg.gain); wind.connect(low).connect(wg).connect(master); wind.start(); lfo.start();
      music?.start(ctx, master);
      // The herd's voices, a few of each kind, worked out one at a time while nothing else is happening.
      { const jobs = []; for (const kind of ['call', 'low', 'distress']) for (let i = 0; i < 4; i++) jobs.push([kind, i]);
        const next = () => { const j = jobs.shift(); if (!j || !ctx) return; const rate = Math.min(ctx.sampleRate, 24000), d = cowVoice(rate, { kind: j[0], seed: 3 + j[1] * 11, size: [1, .88, 1.12, .96][j[1]] }), b = ctx.createBuffer(1, d.length, rate); b.copyToChannel(d, 0); voices[j[0]].push(b); setTimeout(next, 30); }; next(); }
      // Engine: two detuned saws through a low-pass; pitch and level are set every frame from the truck.
      engine = ctx.createOscillator(); const second = ctx.createOscillator(), ef = ctx.createBiquadFilter(); engineGain = ctx.createGain();
      engine.type = second.type = 'sawtooth'; engine.frequency.value = 42; second.frequency.value = 63; ef.type = 'lowpass'; ef.frequency.value = 420; engineGain.gain.value = 0;
      engine.connect(ef); second.connect(ef); ef.connect(engineGain).connect(master); engine.start(); second.start(); engine.second = second;
    } catch (error) { console.warn('[cowninja] audio off:', error?.message || error); ctx = null; }
  }
  const pos = (x, y, z) => at.set(x, y, z);
  // A recorded one-shot from the combat bank: 'body', 'head', 'kill', 'metal', 'wood', 'stone', 'dirt', 'voice-a-pain'...
  function hit(group, x, z, gain = 1, pitch = 1) { try { bank?.play(group, { pos: pos(x, 1, z), gain, pitch }); } catch { /* bank not ready */ } }
  function hoof(surface, speed) { try { steps?.step(surface, speed); } catch { /* muted */ } }
  function land(surface, strength) { try { steps?.land(surface, strength); } catch { /* muted */ } }
  function tone(type, from, to, seconds, gain, filter = 0) {
    if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + seconds);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .05); g.gain.exponentialRampToValueAtTime(.0008, t + seconds);
    if (filter) { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filter; f.Q.value = 1.4; o.connect(f).connect(g); } else o.connect(g);
    g.connect(master); o.start(t); o.stop(t + seconds + .05);
  }
  // A cow, from where she is (or right beside you without a place). `kind`: call, low, distress. Quieter and duller with distance.
  const ear = new THREE.Vector3(), side = new THREE.Vector3();
  function moo(gain = .3, x = null, z = null, kind = 'call', size = 1) {
    if (!ctx) return; const set = voices[kind]?.length ? voices[kind] : voices.call; if (!set.length) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner?.(); s.buffer = set[Math.floor(Math.random() * set.length)]; s.playbackRate.value = (.95 + Math.random() * .1) / Math.sqrt(size); f.type = 'lowpass'; let d = 0;
    if (x != null) { camera.getWorldPosition(ear); ear.set(x - ear.x, 0, z - ear.z); d = ear.length(); side.set(1, 0, 0).transformDirection(camera.matrixWorld); if (p) p.pan.value = d > .5 ? Math.max(-.8, Math.min(.8, ear.normalize().dot(side))) : 0; }
    if (!Number.isFinite(d)) return; f.frequency.value = Math.max(500, 5200 / (1 + d * .05)); g.gain.value = gain * 1.1 / (1 + (d / 14) ** 1.6); if (!(g.gain.value >= .004)) return;
    s.connect(f).connect(g); p ? g.connect(p).connect(master) : g.connect(master); s.start();
  }
  // The bell on the kill floor: the line is ready for the next one.
  const bell = () => { for (const [k, v] of [[1, .07], [2.4, .035], [3.9, .015]]) tone('sine', 392 * k, 388 * k, 1.8 / Math.sqrt(k), v); };
  const whistle = () => { tone('sine', 1500, 2300, .22, .12); setTimeout(() => tone('sine', 2300, 1700, .3, .1), 190); };
  // The alarm: a two-tone klaxon for a few seconds.
  function siren(seconds = 5) { if (!ctx || ctx.currentTime < sirenUntil) return; sirenUntil = ctx.currentTime + seconds; for (let i = 0; i < seconds * 2; i++) setTimeout(() => tone('square', i % 2 ? 620 : 470, i % 2 ? 620 : 470, .46, .045), i * 500); }
  // Every frame: the truck's speed (m/s) and distance (m) from the listener; 0 gain when it is not running.
  function truck(speed, distance, running) {
    if (!ctx || !engine) return; const t = ctx.currentTime, level = running ? Math.min(.16, 2.2 / Math.max(6, distance)) : 0, hz = 38 + Math.abs(speed) * 5.5;
    engineGain.gain.setTargetAtTime(level, t, .15); engine.frequency.setTargetAtTime(hz, t, .1); engine.second.frequency.setTargetAtTime(hz * 1.5, t, .1);
  }
  // Settings volume (0..1, of the mix's own level) and the pause: the context stops, so every sound waits.
  function volume(v) { level = .9 * Math.max(0, Math.min(1, v)); if (master) master.gain.setTargetAtTime(level, ctx.currentTime, .05); }
  function pause(on) { held = !!on; if (!ctx) return; if (on) ctx.suspend?.(); else ctx.resume?.(); }
  // The narrator's recordings: fetched as they are wanted (the last few kept), played over the mix, not placed in it.
  let voiceGain = null, voiceLevel = 1; const takes = new Map();
  function voice(url) {
    if (!ctx) return null; let source = null, stopped = false, finish; const done = new Promise(r => { finish = r; });
    if (!voiceGain) { voiceGain = ctx.createGain(); voiceGain.gain.value = voiceLevel * 1.15; voiceGain.connect(master); }
    if (!takes.has(url)) { takes.set(url, fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b))); if (takes.size > 6) takes.delete(takes.keys().next().value); }
    const fade = ctx.createGain(); fade.connect(voiceGain);
    takes.get(url).then(buffer => { if (stopped) return; source = ctx.createBufferSource(); source.buffer = buffer; source.connect(fade); source.onended = () => finish(!stopped); source.start(); }, () => { takes.delete(url); finish(false); });
    return { done, stop() { stopped = true; if (source) { fade.gain.setTargetAtTime(0, ctx.currentTime, .05); source.stop(ctx.currentTime + .25); } } };
  }
  function voiceVolume(v) { voiceLevel = Math.max(0, Math.min(1, v)); if (voiceGain) voiceGain.gain.setTargetAtTime(voiceLevel * 1.15, ctx.currentTime, .05); }
  return { volume, voice, voiceVolume, pause, start, hit, hoof, land, moo, bell, whistle, siren, truck, get running() { return !!ctx; } };
}
