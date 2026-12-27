// BREAKLINE rules that run across a match: sides swap after the fourth round, match point and the deciding round are
// called, overtime is announced, and the end screen gets a best player and three moments worth remembering.
export function installStory(ctx) {
  const { game, hooks, $, TEAM } = ctx;

  // ---------------------------------------------------------------- sides
  // Teams keep their names and colours; the ends change hands. Every rule reads game.side[t] and the sim picks the
  // spawns, so turning the point-symmetric hall round is all the picture needs.
  let swapped = null;
  function turn(rec) {
    // The sides, spawns and holds are the match's own (sim.js `game.side`, `spawnTeam`); this turns the picture, and keeps
    // TEAM[].side as a page-only mirror of game.side for tools that read it (nothing in the simulation does).
    [TEAM[0].side, TEAM[1].side] = [TEAM[1].side, TEAM[0].side];
    const a = rec.arena;
    if (a.swap) a.swap();                                                     // a map that repaints itself
    else if (a.root) { a.root.rotation.y += Math.PI; a.root.updateMatrix(); a.root.updateMatrixWorld(true); }
  }
  const setSwapped = on => {
    if (on === !!swapped) return;
    if (on) { swapped = { L: ctx.L, arena: ctx.arena, holds: game.holds }; turn(swapped); }
    else { turn(swapped); swapped = null; }
  };
  ctx.feel.sidesSwapped = () => !!swapped;
  ctx.feel.unswap = () => setSwapped(false);
  hooks.on('beforeRound', round => setSwapped(round > ctx.rules().swapAfter));
  hooks.on('frame', () => { if (swapped && game.phase === 'menu') setSwapped(false); });

  // ---------------------------------------------------------------- calls
  hooks.on('round', round => {
    if (ctx.rules().ffa) { ctx.feel.matchPoint = false; return; }
    const R = ctx.rules(), [a, b] = game.score, last = R.toWin - 1;
    let call = '';
    if (a === last && b === last) call = 'DECIDING ROUND';
    else if (a === last || b === last) call = `MATCH POINT · ${TEAM[a === last ? 0 : 1].name}`;
    ctx.feel.matchPoint = !!call;
    if (round === R.swapAfter + 1) call = call ? `SIDES SWAPPED · ${call}` : 'SIDES SWAPPED';
    if (call) ctx.banner(`ROUND ${round}`, call, 3);
  });
  hooks.on('overtime', () => { ctx.banner('OVERTIME', 'THE ROUND LASTS WHILE THE FLAG IS CARRIED', 2.4); ctx.tone(520, .5, 'sawtooth', .06, 1.8); });

  // ---------------------------------------------------------------- the story of the match
  let moments = [], streak = new Map(), lone = null;
  const add = (score, who, text) => {
    const same = moments.find(m => m.who === who && m.kind === text.kind);
    const m = { score, who, kind: text.kind, text: text.say, round: game.round };
    if (!same) moments.push(m); else if (score > same.score) Object.assign(same, m);
  };
  hooks.on('match', () => { moments = []; });
  hooks.on('round', () => { streak = new Map(); lone = null; });
  hooks.on('died', (o, by, info) => {
    if (by && by !== o) {
      const d = Math.hypot(o.x - by.x, o.z - by.z), s = streak.get(by) || { n: 0, at: -9, all: 0 };
      s.n = by.clock - s.at < 4 ? s.n + 1 : 1; s.at = by.clock; s.all++; streak.set(by, s); if (ctx.rules().ffa) streak.delete(o);
      const size = game.fighters.length / 2;
      if (!ctx.rules().ffa && s.all === size && size > 2) add(95, by, { kind: 'ace', say: `${by.name} took down all ${size}` });
      else if (s.n >= 2) add(30 + 20 * s.n, by, { kind: 'multi', say: `${by.name} · ${['', '', 'two', 'three', 'four'][Math.min(4, s.n)]} in a row` });
      if ((info.weapon === 'halflight' || info.weapon === 'evensong') && d > 18) add(30 + d, by, { kind: 'long', say: `${by.name} · long shot from ${d | 0} m` });
      if (info.kind === 'back') add(52, by, { kind: 'back', say: `${by.name} caught ${o.name} from behind` });
      else if (info.kind === 'pound') add(58, by, { kind: 'pound', say: `${by.name} slammed ${o.name} from above` });
      else if (info.kind === 'charge') add(50, by, { kind: 'charge', say: `${by.name} ran ${o.name} down` });
      else if (info.kind === 'frag') add(42, by, { kind: 'frag', say: `${by.name} · grenade on ${o.name}` });
      if (o.flag) add(48, by, { kind: 'stop', say: `${by.name} stopped the flag run` });
      add(8 + game.round, by, { kind: 'pick', say: `${by.name} dropped ${o.name}` });
    }
    // Who is left alone against two or more (the fallen still counts as alive here: the hook fires before the fall).
    if (ctx.rules().ffa) return;
    const left = [0, 1].map(t => game.fighters.filter(f => f.team === t && f.alive && f !== o));
    for (const t of [0, 1]) if (!lone && left[t].length === 1 && left[1 - t].length >= 2) lone = { f: left[t][0], n: left[1 - t].length };
  });
  hooks.on('roundEnd', (winner, why) => {
    const c = game.flag.carrier;
    if (c && /FLAG HOME/.test(why)) add(75, c, { kind: 'flag', say: `${c.name} carried the flag home` });
    if (lone && lone.f.team === winner && lone.f.alive) add(70 + 10 * lone.n, lone.f, { kind: 'clutch', say: `${lone.f.name} won it alone against ${lone.n}` });
  });

  const best = () => [...game.fighters].sort((a, b) => worth(b) - worth(a))[0];
  const worth = f => f.kills * 100 + f.damage + f.caps * 150;
  ctx.feel.best = best;
  ctx.feel.moments = () => [...moments].sort((a, b) => b.score - a.score).slice(0, 3);
  let box = null;
  hooks.on('matchEnd', () => {
    if (!box) { box = document.createElement('div'); box.id = 'over-story'; $('over-board').before(box); $('again').textContent = 'REMATCH'; }
    const b = best(), css = f => TEAM[f.team].css;
    box.innerHTML = `<div class="best"><small>BEST PLAYER</small><b style="color:${css(b)}">${b.name}</b><span>${b.kills} kills · ${Math.round(b.damage)} damage${b.caps ? ` · ${b.caps} flag${b.caps > 1 ? 's' : ''}` : ''}</span></div>`
      + `<ol>${ctx.feel.moments().map(m => `<li><i style="background:${css(m.who)}"></i>${m.text}${ctx.rules().ffa ? '' : `<em>round ${m.round}</em>`}</li>`).join('')}</ol>`;
  });
}
