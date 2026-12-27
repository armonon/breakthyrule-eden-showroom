// When the picture stops. A graphics card can be taken from the page (short of memory, a driver reset, a laptop
// changing cards) or refuse every frame, and three.js then quietly draws nothing for ever while the game runs on.
// This notices within a moment, keeps the run and loads the game again in a lighter form, where you were.
// It also remembers every long stop in play, for the report in the pause menu (COPY A REPORT).
const KEY = 'cowninja-rescue', KEEP = 3 * 864e5, AGAIN = 10 * 6e4, MOST = 3;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const write = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* private mode */ } };

// What an earlier visit found out, read before the renderer is made: `webgl` the older graphics interface,
// `lite` the small models and pictures, `run` a run to go straight back to (once).
export function rescued(now = Date.now()) {
  const r = read(); if (!r || now - r.at > KEEP) return { webgl: false, lite: false, run: null, why: '' };
  const run = r.run || null; if (run) write({ ...r, run: null });
  return { webgl: !!r.webgl, lite: !!r.lite, run, why: r.why };
}
// Which way back: after a script error the graphics are not to blame; after a lost or refusing card, WebGL and light.
export function planFor(why, before, now = Date.now()) {
  const recent = before && now - before.at < AGAIN ? before.n || 0 : 0, card = why !== 'script';
  return { at: now, n: recent + 1, why, webgl: card || !!before?.webgl, lite: card || !!before?.lite, give: recent >= MOST };
}

// Made as soon as the renderer is, since the card can go while the game still loads; main.js gives `run` later.
export function createRescue({ renderer, run = () => null, notice, reload = () => location.reload() }) {
  let gone = false, refused = 0, refusedAt = -1e9, refusedFrom = 0, frame = 0, refusedFrame = -1, thrown = 0, tag = '', last = 0; const stops = [], troubles = [];
  function recover(why, detail = '') {
    if (gone) return; gone = true; troubles.push(`${why}: ${detail}`.slice(0, 200));
    const plan = planFor(why, read()), { give, ...keep } = plan; write({ ...keep, run: self.run() }); notice(give); if (!give) setTimeout(reload, 900);
  }
  const lost = renderer.onDeviceLost, error = renderer.onError;
  renderer.onDeviceLost = info => { lost?.call(renderer, info); recover('lost', info?.message); };
  // One refused command is nothing; half a second of refused frames (three on a slow machine) is a picture that stands still.
  renderer.onError = info => { error?.call(renderer, info); if (troubles.length < 6) troubles.push(String(info?.message).slice(0, 160)); if (refusedFrame === frame) return; const now = performance.now(); if (now - refusedAt > 2500) { refused = 0; refusedFrom = now; } refusedAt = now; refusedFrame = frame; if (++refused >= 30 || (refused >= 5 && now - refusedFrom > 3000)) recover('refused', info?.message); };
  const self = {
    run, recover, get gone() { return gone; }, get stops() { return stops; }, mark(name) { tag = name; },
    // Once a frame, first thing: how long since the last one, in play.
    beat(real, playing, work) { frame++; const gap = last ? real - last : 0; last = real; if (playing && gap > 150 && gap < 60000 && !document.hidden) { stops.push({ s: Math.round(real / 1000), ms: Math.round(gap), page: Math.round(work), what: tag }); if (stops.length > 40) stops.shift(); } tag = ''; },
    ok() { thrown = 0; },
    threw(e) { if (++thrown === 1) { console.error(e); troubles.push(String(e?.stack || e).slice(0, 300)); } if (thrown >= 45) recover('script', e?.message); },
    report: extra => ['COWNinja report', navigator.userAgent, extra, `earlier: ${read()?.why || 'nothing'}`, `trouble: ${troubles.join(' | ') || 'none'}`, `stops (second, ms, page's own ms, cause): ${stops.map(s => `${s.s}/${s.ms}/${s.page}${s.what ? '/' + s.what : ''}`).join(', ') || 'none'}`].join('\n'),
    forget: () => write(null),
  };
  return self;
}
