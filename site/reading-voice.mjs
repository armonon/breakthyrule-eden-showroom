// Reading aloud (site/reader.mjs). Two ways to say a line:
//   natural   a voice made on this device by a free open model (site/voice/worker.mjs), fetched once when asked for;
//   browser   whatever voice the browser has, the most natural first; at once, and wherever the other cannot run.
// What is said comes from site/reading-speech.mjs a sentence or so at a time. Natural lines are made ahead of time and
// played through one <audio> element, so sound goes on with the screen locked and the lock screen has its buttons.
// Never a paid voice; nothing that is listened to leaves the device.
import { h, icon, button, toast } from '/site/reading-ui.mjs?v=rra6c0552fac';
import { linesOf, rankVoices, speakable } from '/site/reading-speech.mjs?v=rra6c0552fac';

export const RATES = [0.8, 0.9, 1, 1.15, 1.3, 1.5];
export const VOICES = [[2, 'Clara', 'Warm and expressive, unhurried'], [4, 'Edith', 'Low and even'], [1, 'Maud', 'Bright and lively'], [5, 'Walter', 'Lively, a storyteller’s pace'], [8, 'Hugh', 'Deep and measured'], [9, 'Silas', 'The deepest, and the slowest']];
const STORE = 'btr-voice-st3', RATE = 44100, AHEAD = 4, SIZE = 'about 100 MB';
const speech = 'speechSynthesis' in window ? window.speechSynthesis : null;
const able = () => typeof WebAssembly === 'object' && typeof Worker === 'function' && 'caches' in window && !(navigator.deviceMemory && navigator.deviceMemory < 3);
const thrifty = () => Boolean(navigator.connection?.saveData);

// ---------- the natural voice ----------
const natural = (() => {
  let worker = null, state = 'off', got = 0, info = null, waiting = null, id = 0; const jobs = new Map(), watchers = new Set();
  const tell = () => { for (const fn of watchers) fn(); };
  const fail = why => { state = 'off'; const w = waiting; waiting = null; worker?.terminate(); worker = null; for (const job of jobs.values()) job.no(new Error(why)); jobs.clear(); w?.no(new Error(why)); tell(); };
  function load() {
    if (state === 'ready') return Promise.resolve(); if (waiting) return waiting.promise;
    const it = {}; it.promise = new Promise((yes, no) => { it.yes = yes; it.no = no; }); waiting = it; state = 'fetching'; got = 0;
    try { worker = new Worker('/site/voice/worker.mjs?v=rra6c0552fac', { type: 'module' }); } catch { queueMicrotask(() => fail('no worker')); return it.promise; }
    worker.onerror = event => { event.preventDefault?.(); fail(event.message || 'worker'); };
    worker.onmessage = ({ data }) => {
      if (data.is === 'progress') { got = data.got / data.total; tell(); }
      else if (data.is === 'waking') { state = 'waking'; tell(); }
      else if (data.is === 'ready') { state = 'ready'; info = data; waiting = null; it.yes(); tell(); }
      else if (data.is === 'wave') { jobs.get(data.id)?.yes(data.pcm); jobs.delete(data.id); }
      else if (data.is === 'failed') { if (data.id) { jobs.get(data.id)?.no(new Error(data.why)); jobs.delete(data.id); } else fail(data.why); }
    };
    navigator.storage?.persist?.().catch(() => {}); worker.postMessage({ do: 'load' }); tell(); return it.promise;
  }
  return {
    load, watch: fn => (watchers.add(fn), () => watchers.delete(fn)), get state() { return state; }, get got() { return got; }, get info() { return info; },
    say(text, voice, speed, hurry = false) { const job = ++id; return new Promise((yes, no) => { jobs.set(job, { yes, no }); worker.postMessage({ do: 'say', id: job, text, voice, speed, hurry }); }); },
    forget() { worker?.postMessage({ do: 'drop', before: id + 1 }); for (const job of jobs.values()) job.no(new Error('dropped')); jobs.clear(); },
    sleep() { if (state === 'ready') { worker.terminate(); worker = null; state = 'off'; tell(); } },
    async kept() { try { const store = await caches.open(STORE); return (await store.keys()).length >= 6; } catch { return false; } },
    async remove() { fail('removed'); try { await caches.delete(STORE); } catch {} }
  };
})();
// Floats to a small WAV: silence at the ends cut to a breath, an even loudness, the pause after the line built in.
function wav(pcm, rest) {
  let from = 0, to = pcm.length; while (from < to && Math.abs(pcm[from]) < .006) from++; while (to > from && Math.abs(pcm[to - 1]) < .006) to--;
  from = Math.max(0, from - RATE * .025 | 0); to = Math.min(pcm.length, to + RATE * .07 | 0);
  let sum = 0, loud = 0, peak = 0; for (let i = from; i < to; i++) { const v = Math.abs(pcm[i]); if (v > .02) { sum += v * v; loud++; } if (v > peak) peak = v; }
  const gain = loud ? Math.min(.95 / peak, Math.max(.6, Math.min(1.9, .12 / Math.sqrt(sum / loud)))) : 1, n = to - from + Math.round(rest * RATE), out = new DataView(new ArrayBuffer(44 + n * 2)), edge = RATE * .012;
  const word = (at, text) => { for (let i = 0; i < 4; i++) out.setUint8(at + i, text.charCodeAt(i)); };
  word(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); word(8, 'WAVE'); word(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, RATE, true); out.setUint32(28, RATE * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); word(36, 'data'); out.setUint32(40, n * 2, true);
  for (let i = from; i < to; i++) { const fade = Math.min(1, (i - from) / edge, (to - i) / edge); out.setInt16(44 + (i - from) * 2, Math.max(-1, Math.min(1, pcm[i] * gain * fade)) * 32767, true); }
  return { url: URL.createObjectURL(new Blob([out.buffer], { type: 'audio/wav' })), said: (to - from) / RATE };
}

// hooks: title(), blocks(from) -> [[b, text, verse]…], show(parts), passing(share of the line said), clear(), nextChapter(),
//        about() -> { book, author, chapter, cover }, el (the player's box), prefs, save(), changed(), panel()
export function createVoice(hooks) {
  const { el, prefs, save } = hooks, audio = new Audio(); audio.preload = 'auto';
  let on = false, paused = false, lines = [], index = 0, token = 0, flat = 0, how = '', meanwhile = false, resting = 0, timer = 0, sleepAt = 0, sleepEnd = false, failed = false, made = new Map(), silence = '';
  const setHow = way => { how = way; };
  const browserVoice = () => { const list = rankVoices(speech?.getVoices() || []); return list.find(v => v.voiceURI === prefs.browserVoice) || list[0] || null; };
  const wants = () => prefs.voice === 'natural' && able();

  // ---------- natural lines, made ahead ----------
  const key = i => i + '|' + prefs.speaker + '|' + prefs.rate;
  function make(i, hurry = false) {
    if (i >= lines.length) return null; const name = key(i); if (made.has(name)) return made.get(name);
    const line = lines[i], job = natural.say(line.text, prefs.speaker, prefs.rate, hurry).then(pcm => wav(pcm, line.rest / Math.sqrt(prefs.rate))); job.then(() => { job.done = true; }, () => { if (made.get(name) === job) made.delete(name); }); made.set(name, job); return job;
  }
  // Forget what is still being made (all: and what is made already).
  function drop(all) { natural.forget(); for (const [name, job] of made) if (all || !job.done) { job.then(it => URL.revokeObjectURL(it.url)).catch(() => {}); made.delete(name); } }
  // A press is what lets a page play sound: a moment of silence through the element opens it for later.
  function unlock() { if (audio.dataset.open) return; silence ||= wav(new Float32Array(400), .05).url; audio.src = silence; audio.play().then(() => { audio.dataset.open = '1'; }).catch(() => {}); }

  async function sayNatural(my) {
    const i = index; let it; const slow = setTimeout(() => { if (my === token) el.classList.add('is-making'); }, 250);
    try { it = await make(i, true); } catch (error) { clearTimeout(slow); if (my !== token) return; if (error.message === 'dropped') return line(); natural.sleep(); how = 'browser'; toast('The natural voice stopped. Going on with this browser’s voice.'); draw(); return line(); }
    clearTimeout(slow); if (my !== token) return; el.classList.remove('is-making');
    for (let k = 1; k <= AHEAD; k++) make(i + k);
    for (const [name, job] of made) if (Number(name.split('|')[0]) < i - 2) { job.then(old => URL.revokeObjectURL(old.url)).catch(() => {}); made.delete(name); }
    audio.onended = () => { if (my === token) next(); }; audio.ontimeupdate = () => { if (my === token && it.said) hooks.passing(Math.min(1, audio.currentTime / it.said)); };
    audio.src = it.url; if (!paused) audio.play().catch(() => { if (my === token) { paused = true; draw(); } });
  }
  function sayBrowser(my) {
    if (!speech) { stop(); toast('This browser has no voice to read with.'); return; }
    const said = new SpeechSynthesisUtterance(lines[index].text), voice = browserVoice(), length = lines[index].text.length, began = performance.now(); if (voice) said.voice = voice; said.lang = voice?.lang || 'en'; said.rate = prefs.rate;
    said.onboundary = event => { if (my === token) hooks.passing(event.charIndex / Math.max(1, length)); };
    said.onerror = event => { if (my === token && on && !['interrupted', 'canceled'].includes(event.error)) { stop(); const other = able() && !failed; toast(failed ? 'The natural voice could not be fetched, and this browser has no voice of its own. Try again in a moment.' : other ? 'This browser’s voice did not answer. Try a natural voice.' : 'This browser could not read aloud just now.'); if (other) hooks.panel(true); } };
    // a voice that fails, or "finishes" lines at once, must not race through the book
    said.onend = () => { if (my !== token || !on || paused) return; flat = performance.now() - began < 60 ? flat + 1 : 0; if (flat >= 4) { stop(); toast('This browser has no voice to read with.'); return; } resting = setTimeout(() => { if (my === token) next(); }, lines[index].rest * 700 / prefs.rate); };
    speech.speak(said);
  }
  function hush() { token++; clearTimeout(resting); speech?.cancel(); audio.onended = audio.ontimeupdate = null; audio.pause(); el.classList.remove('is-making'); }
  function next() {
    if (sleepAt && Date.now() >= sleepAt) { sleepAt = 0; pause(); toast('Paused: the time you set is up.'); index++; draw(); return; }
    index++; line();
  }
  function line() {
    if (!on) return;
    if (index >= lines.length) { if (sleepEnd) { sleepEnd = false; stop(); toast('The end of the chapter. Good night.'); return; } hush(); const my = token; drop(true); if (hooks.nextChapter()) { if (my === token) begin(0, true); } else stop(); return; }
    if (meanwhile && natural.state === 'ready' && lines[index].fresh) { meanwhile = false; how = 'natural'; draw(); }
    hooks.show(lines[index].parts); const my = ++token; if (how === 'natural') sayNatural(my); else sayBrowser(my);
  }
  function begin(from, chapterTop, sentence) {
    // the first paragraph in shorter breaths, so that the voice is soon under way
    const blocks = hooks.blocks(from), rest = linesOf(blocks), first = blocks[0]?.[0]; lines = blocks[0]?.[2] ? rest : [...linesOf(blocks.slice(0, 1), 120), ...rest.filter(it => it.parts[0]?.[0] !== first)]; let last = null; for (const it of lines) { it.fresh = it.parts[0]?.[0] !== last; last = it.parts.at(-1)?.[0]; }
    if (chapterTop) lines.unshift({ parts: [], text: speakable(hooks.title()).replace(/[.\s]*$/, '.'), rest: .9 });
    index = sentence ? Math.max(0, lines.findIndex(it => it.parts.some(([b, s, e]) => b === sentence[0] && sentence[1] >= s && sentence[1] < e))) : 0; flat = 0; hush(); drop(true); line(); card(); draw();
  }
  // Ask once how it should sound; after that a press simply reads.
  function start(from = null, sentence = null) {
    if (able() && !prefs.voice && !thrifty()) { ask(() => go(from, sentence)); return; } go(from, sentence);
  }
  async function go(from, sentence) {
    on = true; paused = false; meanwhile = false; const place = from ?? hooks.top(); setHow('browser'); failed = false;
    if (wants()) {
      unlock(); how = 'natural';
      if (natural.state !== 'ready') {
        hush(); const my = token; draw();
        try { await natural.load(); } catch { if (!on) return; how = 'browser'; failed = true; if (my !== token) { meanwhile = false; draw(); return; } toast('The natural voice could not start here. Reading with this browser’s voice.'); }
        if (!on || my !== token) { draw(); return; }
      }
    }
    draw(); begin(place, sentence ? false : hooks.isTop(place), sentence);
  }
  function pause() {
    if (!on) return; paused = !paused;
    if (how === 'natural') { if (paused) audio.pause(); else if (audio.src && audio.src !== silence && !audio.ended && lines.length) audio.play().catch(() => {}); else line(); }
    else if (paused) hush(); else line(); draw();
  }
  function stop() {
    if (!on && !el.classList.contains('is-ask')) return; hush(); drop(true); on = paused = meanwhile = false; sleepAt = 0; sleepEnd = false; lines = []; hooks.clear(); draw(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
  }
  function skip(by) { if (!lines.length) return; hush(); index = by < 0 && how === 'natural' && audio.currentTime > 2.5 ? index : Math.max(0, Math.min(lines.length - 1, index + by)); paused = false; if (how === 'natural' && !made.get(key(index))?.done) drop(false); draw(); line(); }
  function again() { if (!on || !lines.length) return; hush(); drop(true); draw(); if (!paused) line(); }

  // ---------- the player ----------
  function ask(then) {
    el.hidden = false; el.className = 'rdr-player is-ask';
    const choose = way => () => { prefs.voice = way; save(); el.classList.remove('is-ask'); then(); };
    el.replaceChildren(h('div', { className: 'rdr-ask' }, h('strong', { textContent: 'How should it sound?' }), h('p', { textContent: `The natural voice is a computer voice that reads much like a person. It is made on your own device: ${SIZE}, fetched once, then kept.` }),
      h('div', { className: 'rdr-ask-row' }, button('Natural voice', { icon: 'voice', className: 'rdr-cta', onclick: choose('natural') }), speech && button('This browser’s voice', { className: 'rdr-ghost', onclick: choose('browser') }), hearButton(prefs.speaker, 'Hear it first'))),
      button('Not now', { icon: 'close', className: 'rdr-player-btn', hideLabel: true, onclick: () => { hush(); el.classList.remove('is-ask'); draw(); } }));
    el.querySelector('.rdr-cta').focus({ preventScroll: true });
  }
  const sample = new Audio();
  function hearButton(id, label) { const b = button(label, { icon: 'play', className: 'rdr-ghost rdr-hear', title: 'Hear ' + (VOICES.find(v => v[0] === id)?.[1] || 'this voice'), onclick: () => { const mine = sample.dataset.id === String(id) && !sample.paused; sample.pause(); if (mine) return; if (on && !paused) pause(); sample.dataset.id = id; sample.src = `/site/voice/samples/${id}.mp3`; sample.play().catch(() => toast('The sample could not be played.')); } }); return b; }
  function draw() {
    hooks.changed(on); if (el.classList.contains('is-ask') && !on) { return; } el.className = 'rdr-player' + (paused ? ' is-paused' : ''); el.hidden = !on; if (!on) return;
    const loading = how === 'natural' && natural.state !== 'ready', about = hooks.about();
    if (loading) {
      const share = Math.round(natural.got * 100), waking = natural.state === 'waking';
      el.replaceChildren(h('span', { className: 'rdr-player-what' }, h('strong', { textContent: waking || share >= 100 ? 'Waking the voice…' : 'Fetching the natural voice' }), h('i', { className: 'rdr-fetch', role: 'progressbar', ariaLabel: 'Fetching the voice', ariaValuenow: String(share), ariaValuemin: '0', ariaValuemax: '100' }, h('b', { style: `width:${waking ? 100 : share}%` })), h('span', { textContent: waking ? 'A few seconds' : `${share}% of ${SIZE.replace('about ', '')}, only this once` })),
        speech && !waking && button('Start now', { className: 'rdr-player-rate', title: 'Read with this browser’s voice until the natural one is here', onclick: () => { token++; meanwhile = true; how = 'browser'; draw(); begin(hooks.top(), hooks.isTop(hooks.top())); } }),
        button('Stop', { icon: 'close', className: 'rdr-player-btn', hideLabel: true, onclick: stop })); return;
    }
    const who = how === 'natural' ? VOICES.find(v => v[0] === prefs.speaker)?.[1] : meanwhile ? `Natural voice ${Math.round(natural.got * 100)}%` : 'Browser voice';
    el.replaceChildren(
      button(paused ? 'Go on' : 'Pause', { icon: paused ? 'play' : 'pause', className: 'rdr-player-btn rdr-player-main', hideLabel: true, title: paused ? 'Go on (P)' : 'Pause (P)', onclick: pause }),
      h('button', { type: 'button', className: 'rdr-player-what', title: 'Go to the sentence being read', onclick: () => hooks.back() }, h('strong', { textContent: hooks.away() ? 'Go to voice' : paused ? 'Paused' : about.chapter }), h('span', { textContent: [who, sleepEnd ? 'to the chapter’s end' : sleepAt ? `${Math.max(1, Math.ceil((sleepAt - Date.now()) / 60000))} min left` : ''].filter(Boolean).join(' · ') })),
      button('Back a sentence', { icon: 'back', className: 'rdr-player-btn', hideLabel: true, onclick: () => skip(-1) }),
      button('On a sentence', { icon: 'next', className: 'rdr-player-btn', hideLabel: true, onclick: () => skip(1) }),
      h('button', { type: 'button', className: 'rdr-player-rate', title: 'Reading speed', ariaLabel: `Reading speed ${prefs.rate} times`, onclick: () => { prefs.rate = RATES[(RATES.indexOf(prefs.rate) + 1) % RATES.length]; save(); again(); draw(); } }, prefs.rate + '×'),
      button('Voice', { icon: 'voice', className: 'rdr-player-btn', hideLabel: true, title: 'Choose the voice', onclick: () => hooks.panel() }),
      button('Stop', { icon: 'close', className: 'rdr-player-btn', hideLabel: true, onclick: stop }));
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = paused ? 'paused' : 'playing';
  }
  natural.watch(() => { if (on && (how === 'natural' && natural.state !== 'ready' || meanwhile)) { const bar = el.querySelector('.rdr-fetch b'), text = el.querySelector('.rdr-player-what>span'); if (bar && natural.state === 'fetching' && natural.got < 1) { const share = Math.round(natural.got * 100); bar.style.width = share + '%'; bar.parentElement.setAttribute('aria-valuenow', share); text.textContent = `${share}% of ${SIZE.replace('about ', '')}, only this once`; } else if (meanwhile && text) text.textContent = natural.state === 'fetching' ? `Natural voice ${Math.round(natural.got * 100)}%` : 'Natural voice waking'; else draw(); } if (redraw && natural.state !== 'fetching') redraw(); });
  function card() {
    if (!('mediaSession' in navigator)) return; const about = hooks.about(), session = navigator.mediaSession;
    try { session.metadata = new MediaMetadata({ title: about.chapter, artist: about.author, album: about.book, artwork: about.cover ? [{ src: new URL(about.cover, location.href).href }] : [] }); } catch {}
    for (const [name, act] of [['play', () => paused && pause()], ['pause', () => !paused && pause()], ['previoustrack', () => skip(-1)], ['nexttrack', () => skip(1)], ['stop', stop]]) try { session.setActionHandler(name, act); } catch {}
  }

  // ---------- the panel ----------
  let redraw = null;
  function panel(body) {
    const list = rankVoices(speech?.getVoices() || []).slice(0, 14), current = browserVoice(); redraw = () => { if (body.isConnected && body.querySelector('.rdr-voices')) panel(body); };
    const pick = (way, more = {}) => () => { const before = prefs.voice; Object.assign(prefs, { voice: way }, more); save(); panel(body); if (on) { if (way === 'natural' && natural.state !== 'ready') { const at = lines[index]?.parts[0]; hush(); go(at?.[0], at && [at[0], at[1]]); } else { meanwhile = false; how = way === 'natural' ? 'natural' : 'browser'; if (way === 'natural') unlock(); again(); } } else if (before !== way && way === 'natural') natural.kept().then(kept => { if (!kept) toast('Chosen. It is fetched the first time you press Listen.'); }); };
    const natureRows = VOICES.map(([id, name, what]) => { const chosen = prefs.voice === 'natural' && prefs.speaker === id; return h('div', { className: 'rdr-voice' + (chosen ? ' is-on' : '') }, h('button', { type: 'button', role: 'radio', ariaChecked: String(chosen), className: 'rdr-voice-pick', onclick: pick('natural', { speaker: id }) }, h('strong', { textContent: name }), h('span', { textContent: what })), hearButton(id, 'Hear')); });
    const slower = h('div', { className: 'rdr-rates', role: 'radiogroup', ariaLabel: 'Speed' }, ...RATES.map(rate => h('button', { type: 'button', role: 'radio', ariaChecked: String(prefs.rate === rate), textContent: rate + '×', onclick: () => { prefs.rate = rate; save(); if (on) again(); panel(body); } })));
    const sleep = [['Off', 0], ['15 min', 15], ['30 min', 30], ['45 min', 45], ['Chapter’s end', -1]], sleeping = sleepEnd ? -1 : sleepAt ? timer : 0;
    body.replaceChildren(
      ...(able() ? [h('h3', { textContent: 'Natural voices' }), h('div', { className: 'rdr-voices', role: 'radiogroup', ariaLabel: 'Natural voices' }, ...natureRows), h('p', { className: 'rdr-fine rdr-voice-note', textContent: natural.state === 'ready' ? natural.info?.slow ? 'This device makes the voice slowly, so there may be pauses between sentences.' : 'Ready, and kept on this device.' : natural.state === 'off' ? `Computer voices, made on your own device: ${SIZE}, fetched once.` : 'On its way…' })] : [h('p', { className: 'rdr-fine rdr-voices', textContent: 'The natural voices need a newer browser or a device with more memory.' })]),
      ...(list.length ? [h('h3', { textContent: 'This browser’s voices' }), h('label', { className: 'rdr-voice-list' }, h('span', { className: 'rr-sr', textContent: 'Browser voice' }), Object.assign(h('select', { onchange: event => pick('browser', { browserVoice: event.target.value })() }, ...(prefs.voice === 'browser' ? [] : [h('option', { value: '', textContent: 'Use one of these instead…' })]), ...list.map((v, i) => h('option', { value: v.voiceURI, textContent: v.name.replace(/^(?:Microsoft|Google)\s/, m => m) + (i ? '' : ' (best here)') }))), { value: prefs.voice === 'browser' ? current?.voiceURI || '' : '' }))] : []),
      h('h3', { textContent: 'Speed' }), slower,
      h('h3', { textContent: 'Stop by itself' }), h('div', { className: 'rdr-rates', role: 'radiogroup', ariaLabel: 'Stop by itself' }, ...sleep.map(([label, value]) => h('button', { type: 'button', role: 'radio', disabled: !on, ariaChecked: String(sleeping === value), textContent: label, onclick: () => { sleepEnd = value < 0; timer = value; sleepAt = value > 0 ? Date.now() + value * 60000 : 0; draw(); panel(body); } }))), ...(on ? [] : [h('p', { className: 'rdr-fine', textContent: 'Set this once it is reading.' })]),
      h('p', { className: 'rdr-fine', textContent: 'While it reads, press any sentence to hear it from there.' }),
      h('p', { className: 'rdr-fine' }, 'Voices by ', h('a', { href: '/site/voice/README.txt', target: '_blank', rel: 'noopener', textContent: 'Supertonic 3' }), ', a free open model.'));
    if (able()) natural.kept().then(kept => { const note = body.querySelector('.rdr-voice-note'); if (kept && note?.isConnected && !note.querySelector('button')) { if (natural.state === 'off') note.textContent = 'Kept on this device.'; note.append(' ', h('button', { type: 'button', className: 'rdr-link', textContent: 'Remove it', onclick: async () => { if (on && how === 'natural') stop(); await natural.remove(); if (prefs.voice === 'natural') { prefs.voice = ''; save(); } panel(body); toast('Removed from this device.'); } })); } });
  }
  speech?.addEventListener?.('voiceschanged', () => redraw?.());
  addEventListener('pagehide', () => { speech?.cancel(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on) draw(); });

  return { toggle() { if (el.classList.contains('is-ask')) { el.classList.remove('is-ask'); draw(); } else if (on) stop(); else start(); }, start, stop, pause, skip, panel, draw, from(b, at) { if (!on) { start(b, [b, at]); return; } paused = false; hush(); begin(b, false, [b, at]); }, warm() { if (wants() && natural.state === 'off') natural.kept().then(kept => { if (kept) natural.load().catch(() => {}); }); }, rest() { if (!on) natural.sleep(); },
    get on() { return on; }, state: () => ({ on, paused, index, queued: lines.length, how, natural: natural.state, got: natural.got, info: natural.info, can: Boolean(speech) || able(), line: lines[index]?.text, playing: !audio.paused, ready: made.size }) };
}
