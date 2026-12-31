// BREAKLINE announcer: only takes that are already recorded (assets/audio/announcer). Moments with no fitting
// recording stay silent and are listed in docs/breakline/lines-to-record.md. Nothing here calls a recording service.
const BASE = '/assets/audio/announcer/';
// moment -> [line id, the takes of it that fit]
export const LINES = {
  go: ['hype.go', [0, 1, 2, 3, 4, 5, 6, 8]],
  roundWon: ['hype.finisher', [2]],
  roundLost: ['hype.death', [0, 1, 2, 4]],
  matchWon: ['hype.finisher', [1, 2]],
  matchLost: ['hype.death', [2, 5, 7]],
  matchPoint: null,   // no fitting takes yet: docs/breakline/lines-to-record.md
  lastStanding: null,
  flagTaken: null,
};

export function installVoice(ctx) {
  const { game, hooks, settings } = ctx;
  const buffers = new Map(), said = [];
  let files = null, loading = null, playing = null;

  const load = () => loading ||= fetch(BASE + 'manifest.json').then(r => r.json()).then(m => { files = m.files || {}; }).catch(() => { files = {}; });
  const takesOf = key => { const l = LINES[key]; return l ? l[1].map(i => files?.[l[0]]?.[i]).filter(Boolean) : []; };
  function buffer(name) {
    const a = ctx.audio().actx; if (!a) return null;
    if (!buffers.has(name)) buffers.set(name, fetch(BASE + name).then(r => r.arrayBuffer()).then(d => a.decodeAudioData(d)).catch(() => null));
    return buffers.get(name);
  }
  async function say(key, delay = 0, force = false) {
    said.push(key); if (said.length > 40) said.shift();
    if (!settings.announcer) return;
    await load();
    const takes = takesOf(key), { actx, master } = ctx.audio(); if (!takes.length || !actx) return;
    const buf = await buffer(takes[Math.random() * takes.length | 0]); if (!buf) return;
    if (playing) { if (!force) return; try { playing.stop(); } catch { } }
    const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = buf; g.gain.value = .9; s.connect(g).connect(master);
    s.onended = () => { if (playing === s) playing = null; }; playing = s; s.start(actx.currentTime + delay);
  }
  ctx.feel.said = said;

  // Decode at match start, so the first call does not wait for the network.
  hooks.on('match', () => load().then(() => { for (const key of Object.keys(LINES)) for (const t of takesOf(key)) buffer(t); }));
  let flagSaid = null, lastSaid = false;
  hooks.on('round', () => { flagSaid = null; lastSaid = false; if (ctx.feel.matchPoint) say('matchPoint', .4); });
  hooks.on('go', () => say('go', .15, true));
  hooks.on('tick', () => {
    const c = game.flag.carrier; if (c && c.team !== flagSaid) { flagSaid = c.team; say('flagTaken'); }
    if (!lastSaid && !ctx.rules().ffa && game.me.alive && game.phase === 'live' && game.fighters.length > 2) {
      let mates = 0; for (const f of game.fighters) if (f !== game.me && f.team === game.me.team && f.alive) mates++;
      if (!mates) { lastSaid = true; say('lastStanding'); }
    }
  });
  hooks.on('roundEnd', winner => { const R = ctx.rules(); if (!R.ffa && winner >= 0 && game.score[winner] < R.toWin) say(winner === game.me.team ? 'roundWon' : 'roundLost', .5, true); });
  hooks.on('matchEnd', won => say(won ? 'matchWon' : 'matchLost', .9, true));
}
