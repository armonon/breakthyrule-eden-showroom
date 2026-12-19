// Plays many bot-only BREAKLINE matches without drawing, in headless Chrome, and reports how the bots do: win share per
// side, round length, kills per weapon, flag rounds, share of time stuck, longest tick, decision cost, and that the
// harder setting beats the easier. Exits 1 if a target is missed.
//   node tools/breakline/bots-sim.mjs [--matches=40] [--rounds=500] [--only=nuapple,hall,walk,order] [--shots=<folder>] [--tune='{"normal":{"err":.1}}']
// Targets: median round 35–60 s with the flag live in most rounds and winning 15% or more; each difficulty takes 65–80%
// of rounds from the one below; sides within 42–58%; stuck under 0.5%.
// "walk" is a test layout: the Proving Hall with a 3 m walkway and its steps down one side of each half.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const MATCHES = +opt('matches', 40), ORDER = +opt('rounds', 500), only = opt('only', '').split(',').filter(Boolean), tune = opt('tune', ''), shots = opt('shots', '');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { const p = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0])));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const version = fs.readFileSync(path.join(root, 'breakline/main.js'), 'utf8').match(/arena\.js(\?v=\w+)?/)[1] || '';

// ---- in the page
const SETUP = `(async () => {
  window.AudioContext = window.webkitAudioContext = undefined;
  const g = breakline, c = breaklineCtx, DT = 1 / 60;
  const S = window.__sim = {};
  S.reset = () => Object.assign(S, { rounds: [0, 0], draws: 0, lengths: [], weapons: {}, flagRounds: 0, smokes: 0, moveTicks: 0, stuckTicks: 0, aliveTicks: 0, worst: 0, slow: 0, worstThink: 0, slowWith: 0, think: 0, liveTicks: 0, links: {}, states: {}, matches: 0, unfinished: 0, spots: [] });
  S.reset();
  c.hooks.on('smoke', () => S.smokes++);
  c.hooks.on('died', (o, by, i) => { const k = i.weapon || i.kind || 'none'; S.weapons[k] = (S.weapons[k] || 0) + 1; });
  c.hooks.on('roundEnd', (w, why) => { if (w < 0) S.draws++; else S.rounds[w]++; S.lengths.push(g.liveFor() || (g.timeIn - g.liveAt)); if (/FLAG/.test(why)) S.flagRounds++; S.lengths[S.lengths.length - 1] = g.timeIn - g.liveAt; });
  const watch = new Map();
  S.wrap = () => { for (const f of g.fighters) if (f.brain && !f.brain.timed) { f.brain.timed = true; const think = f.brain.think; f.brain.think = dt => { const t = performance.now(); think(dt); const took = performance.now() - t; S.think += took; S.worstThink = Math.max(S.worstThink, took); S.inTick += took; }; } };
  S.tick = () => {
    S.inTick = 0; const t = performance.now(); g.tick(); const took = performance.now() - t; if (took > S.worst) { S.worst = took; S.slowWith = S.inTick; } if (took > 8) S.slow++;
    if (g.phase !== 'live') { watch.clear(); return; }
    S.liveTicks++;
    // Messages on screen expire on timers, which never fire while a match runs flat out: clear them, or the page piles up
    // thousands and the player's hit marker (which forces a layout) makes ticks no real match would have.
    if (S.liveTicks % 60 === 0) for (const id of ['announces', 'medals', 'feed']) document.getElementById(id).textContent = '';
    for (const f of g.fighters) {
      if (!f.alive || f.launch || !f.brain) { watch.delete(f); continue; }
      const B = f.brain.B; let w = watch.get(f);
      if (!w) watch.set(f, w = { x: f.x, z: f.z, run: 0, ox: f.x, oz: f.z, n: 0, want: 0, link: null });
      S.aliveTicks++;
      if (f.link && w.link !== f.link) { w.link = f.link; S.links[f.link.type] = (S.links[f.link.type] || 0) + 1; }
      if (S.aliveTicks % 30 === 0) S.states[B.state] = (S.states[B.state] || 0) + 1;
      const wants = Math.hypot(B.wantX, B.wantZ) > 1.5 && !f.link && !f.dash;
      if (wants) S.moveTicks++;
      // Stuck: pushing to go and barely moving for half a second or more.
      if (wants && Math.hypot(f.x - w.x, f.z - w.z) < .3 * DT) { w.run++; if (w.run === 30) S.stuckTicks += 30; else if (w.run > 30) S.stuckTicks++; if (w.run === 45 && S.spots.length < 12) S.spots.push([+f.x.toFixed(1), +f.y.toFixed(1), +f.z.toFixed(1), B.state]); } else w.run = 0;
      // ...or jittering on the spot for three seconds on the way somewhere.
      if (wants) w.want++; w.n++;
      if (w.n === 180) { if (w.want > 160 && w.run < 30 && !/strafe|press|peek/.test(B.state) && Math.hypot(f.x - w.ox, f.z - w.oz) < .6) { S.stuckTicks += 180; if (S.spots.length < 12) S.spots.push([+f.x.toFixed(1), +f.y.toFixed(1), +f.z.toFixed(1), B.state, 'jitter']); } w.n = w.want = 0; w.ox = f.x; w.oz = f.z; }
      w.x = f.x; w.z = f.z;
    }
  };
  S.match = () => { g.start({ size: 4, volume: 0 }); S.wrap(); let n = 0; while (g.phase !== 'over' && n++ < 108000) S.tick(); S.matches++; if (g.phase !== 'over') S.unfinished++; };
  S.layout = async name => {
    const walk = name === 'walk', map = name === 'nuapple' ? 'nuapple' : 'hall'; if (c.L.id !== map || !S.base) { if (S.base) { c.L.boxes.length = 0; c.L.boxes.push(...S.base); } c.setMap(map, true); g.settings.map = map; S.base = null; }
    const A = await import('/breakline/arena.js${version}'), L = c.L;
    if (!S.base) S.base = L.boxes.slice();
    L.boxes.length = 0; L.boxes.push(...S.base);
    if (walk) {
      const half = [[-16, -2, 11.5, 15, 2.7, 3], [-19, -17.5, 11.5, 14, 0, 1], [-17.5, -16, 11.5, 14, 0, 2], [-2, -.5, 11.5, 14, 0, 2], [-.5, 1, 11.5, 14, 0, 1], [-10, -8.6, 10.2, 11.5, 0, 1.6]];
      const all = []; for (const [x0, x1, z0, z1, y0, y1] of half) { all.push([x0, x1, z0, z1, y0, y1], [-x1, -x0, -z1, -z0, y0, y1]); }
      for (let i = L.boxes.length - 1; i >= 0; i--) { const b = L.boxes[i]; if (b.kind === 'cover' && all.some(([x0, x1, z0, z1]) => b.maxX > x0 - .6 && b.minX < x1 + .6 && b.maxZ > z0 - .6 && b.minZ < z1 + .6)) L.boxes.splice(i, 1); }
      for (const [minX, maxX, minZ, maxZ, minY, maxY] of all) L.boxes.push({ minX, maxX, minZ, maxZ, minY, maxY, kind: 'cover' });
    }
    g.nav = c.nav = A.navGrid(L.boxes);
    g.holds = [0, 1].map(t => { const s = A.TEAM[t].side, out = []; for (const b of L.boxes) { if (b.kind !== 'cover' || b.maxY < 1 || b.minY > 1.9) continue; const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2; if (cx * s < 1 || cx * s > 19) continue; const x = s > 0 ? b.maxX + .75 : b.minX - .75; if (g.nav.free(x, cz)) out.push([x, cz]); } return out.sort((a, b) => a[1] - b[1]); });
    S.A = A;
    return { nodes: g.nav.nodes, high: g.nav.perches.length };
  };
  breakline.autoplay(true);
  return true;
})()`;

const page = await openPage({ width: 1280, height: 800 });
let failed = 0; const ok = (name, pass, note = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${note ? ' · ' + note : ''}`); if (!pass) failed++; };
await page.goto(`http://127.0.0.1:${server.address().port}/breakline.html`);
for (let i = 0; i < 100; i++) { await sleep(300); if (await page.evaluate('!!(window.breakline && window.breakline.start)').catch(() => false)) break; }
await page.evaluate(SETUP);
if (tune) await page.evaluate(`(async () => { const { DIFFICULTY } = await import('/breakline/bots.js${version}'); for (const [k, v] of Object.entries(${tune})) Object.assign(DIFFICULTY[k], v); })()`);
// A match that never comes back is a loop somewhere in the page: say where (the debugger can stop a running loop) and stop.
await page.send('Debugger.enable');
let pausedAt = null; page.on('Debugger.paused', p => pausedAt?.(p));
async function watched(work, what) {
  let timer; const late = new Promise(r => timer = setTimeout(r, 180000, 'late'));
  const first = await Promise.race([work, late]); clearTimeout(timer);
  if (first !== 'late') return first;
  console.log(`FAIL hung in ${what}`);
  const stack = new Promise(r => pausedAt = r); page.send('Debugger.pause');
  const p = await Promise.race([stack, sleep(20000)]);
  for (const f of p?.callFrames.slice(0, 8) || []) {
    console.log(`  at ${f.functionName || '(anon)'} ${f.url.split('/').pop().split('?')[0]}:${f.location.lineNumber + 1}:${f.location.columnNumber}`);
    for (const c of f.scopeChain.filter(c => c.type === 'local' || c.type === 'block').slice(0, 3)) {
      const r = await page.send('Runtime.getProperties', { objectId: c.object.objectId, ownProperties: true });
      console.log('     ' + r.result.map(v => `${v.name}=${v.value?.value ?? v.value?.description ?? v.value?.type}`).join(' ').slice(0, 400));
    }
  }
  process.exit(1);
}
async function run(matches, difficulty) {
  await page.evaluate(`__sim.reset(); breakline.teamDifficulty = ${JSON.stringify(difficulty)}; 1`);
  for (let i = 0; i < matches; i++) await watched(page.evaluate('__sim.match(); 1'), `match ${i + 1} with ${JSON.stringify(difficulty)}`);
  return page.evaluate('(({ A, base, wrap, tick, match, layout, reset, ...r }) => r)(__sim)');
}
function summary(name, r) {
  const n = r.rounds[0] + r.rounds[1], len = [...r.lengths].sort((a, b) => a - b), share = r.rounds[0] / Math.max(1, n), stuck = r.stuckTicks / Math.max(1, r.aliveTicks), cost = r.think / Math.max(1, r.liveTicks);
  console.log(`\n== ${name}: ${r.matches} matches, ${n} rounds (${r.draws} draws)`);
  console.log(`   side share EMBER ${(share * 100).toFixed(1)}% · round length median ${len[len.length >> 1]?.toFixed(0)} s (10th ${len[len.length * .1 | 0]?.toFixed(0)}, 90th ${len[len.length * .9 | 0]?.toFixed(0)}) · flag rounds ${r.flagRounds} · smokes ${r.smokes}`);
  console.log(`   kills ${Object.entries(r.weapons).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ')}`);
  console.log(`   links ${JSON.stringify(r.links)}\n   states ${JSON.stringify(r.states)}`);
  console.log(`   stuck ${(stuck * 100).toFixed(2)}% · longest tick ${r.worst.toFixed(1)} ms (${r.slowWith.toFixed(1)} of it deciding; ${r.slow} over 8 ms; longest single decision ${r.worstThink.toFixed(1)} ms) · decisions ${cost.toFixed(3)} ms a tick`);
  if (r.spots.length) console.log('   stuck at', JSON.stringify(r.spots.slice(0, 6)));
  const median = len[len.length >> 1] || 0, live = len.filter(t => t > 25).length / Math.max(1, len.length), flag = r.flagRounds / Math.max(1, n);
  console.log(`   flag live in ${(live * 100).toFixed(0)}% of rounds · flag wins ${(flag * 100).toFixed(1)}%`);
  // The shotgun pads hold BREACH or CLEAVER by round (rules.js PADS): count both.
  const breach = ((r.weapons.breach || 0) + (r.weapons.cleaver || 0)) / Math.max(1, Object.values(r.weapons).reduce((a, b) => a + b, 0));
  return { share, stuck, cost, median, live, flag, breach, unfinished: r.unfinished };
}
try {
  for (const map of ['nuapple', 'hall', 'walk']) {
    if (only.length && !only.includes(map)) continue;
    const info = await page.evaluate(`__sim.layout('${map}')`);
    const s = summary(`${map} (nav ${info.nodes} floors, ${info.high} perches)`, await run(MATCHES, null));
    ok(`${map}: every match ends`, !s.unfinished); ok(`${map}: sides within 42–58%`, s.share >= .42 && s.share <= .58, (s.share * 100).toFixed(1) + '%');
    ok(`${map}: stuck under 0.5%`, s.stuck < .005, (s.stuck * 100).toFixed(2) + '%'); ok(`${map}: median round 35–60 s`, s.median >= 35 && s.median <= 60, s.median.toFixed(0) + ' s'); ok(`${map}: flag live in most rounds`, s.live > .5, (s.live * 100).toFixed(0) + '%'); ok(`${map}: flag wins 15% or more`, s.flag >= .15, (s.flag * 100).toFixed(1) + '%');
    // Nu Apple is the map players see, so it is held tighter.
    if (map === 'nuapple') {
      ok('nuapple: sides within 45–55%', s.share >= .45 && s.share <= .55, (s.share * 100).toFixed(1) + '%'); ok('nuapple: stuck under 0.25%', s.stuck < .0025, (s.stuck * 100).toFixed(2) + '%'); ok('nuapple: median round 40–55 s', s.median >= 40 && s.median <= 55, s.median.toFixed(0) + ' s');
      ok('nuapple: flag wins 35–45%', s.flag >= .35 && s.flag <= .45, (s.flag * 100).toFixed(1) + '%'); ok('nuapple: BREACH + CLEAVER 12–20% of kills', s.breach >= .12 && s.breach <= .2, (s.breach * 100).toFixed(1) + '%');
    }
    ok(`${map}: decisions under 1 ms a tick`, s.cost < 1, s.cost.toFixed(3) + ' ms');
  }
  if (!only.length || only.includes('order')) {
    await page.evaluate('__sim.layout("nuapple")');
    console.log('');
    for (const [hi, lo] of [['normal', 'easy'], ['hard', 'normal'], ['expert', 'hard']]) {
      let won = 0, all = 0;   // at least ORDER rounds for each step, half of them from each end of the hall
      for (const side of [0, 1]) for (let got = 0; got < ORDER / 2;) { const r = await run(8, side ? [lo, hi] : [hi, lo]), n = r.rounds[0] + r.rounds[1]; got += n; won += r.rounds[side]; all += n; }
      ok(`${hi} beats ${lo} in 65–80%`, won / all >= .65 && won / all <= .8, `${(won / all * 100).toFixed(1)}% of ${all} rounds`);
    }
  }
  if (shots) {
    fs.mkdirSync(shots, { recursive: true });
    await page.evaluate(`(async () => { await __sim.layout('walk'); const c = breaklineCtx, S = __sim; breakline.teamDifficulty = null;
      for (const o of [...c.scene.children]) if (o.name === 'Proving Hall') c.scene.remove(o);
      S.A.buildArena(c.scene, { ...c.L, boxes: c.L.boxes.filter(b => !b.minY) }); c.viewRig.visible = false;
      for (const b of c.L.boxes) if (b.minY > 0) { const m = new c.THREE.Mesh(new c.THREE.BoxGeometry(b.maxX - b.minX, b.maxY - b.minY, b.maxZ - b.minZ), new c.THREE.MeshStandardMaterial({ color: 0xb9b6ae })); m.position.set((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, (b.minZ + b.maxZ) / 2); c.scene.add(m); }
      const cam = new c.THREE.PerspectiveCamera(55, 1.6, .1, 300); c.drawWorld = () => c.renderer.render(c.scene, cam);
      S.look = (x, y, z, tx, ty, tz) => { cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); };
      document.head.insertAdjacentHTML('beforeend', '<style>#hud,#pause,#menu,#over{display:none!important}</style>');
      breakline.start({ size: 4 }); breakline.pause(true);
    })()`);
    // Run the match on until the thing is happening, then look at it from the side.
    const scenes = {
      climb: `f => f.link && f.link.type !== 'drop' && f.link.type !== 'vault' && f.link.t > f.link.dur * .35 && f.link.y1 > 2.5`,
      escort: `f => /escort/.test(f.brain.B.state) && breakline.flag.carrier && Math.hypot(f.x - breakline.flag.carrier.x, f.z - breakline.flag.carrier.z) < 6`,
      peek: `f => f.brain.B.state === 'peek-in' && f.crouch > .5 && f.brain.B.target && f.brain.B.cover && Math.hypot(f.x - f.brain.B.cover[0], f.z - f.brain.B.cover[1]) < .3`,
    };
    for (const [name, test] of Object.entries(scenes)) {
      const note = await page.evaluate(`(() => { const test = ${test}, g = breakline;
        for (let n = 0; n < 200000; n++) {
          if (g.phase === 'over') g.start({ size: 4 }), g.pause(true);
          __sim.tick(); const f = g.fighters.find(o => o.alive && o.brain && o !== g.me && test(o));   // the player's own figure is never drawn
          if (f) { const o = '${name}' === 'escort' ? g.flag.carrier : '${name}' === 'peek' ? f.brain.B.target : f;
            const mx = (f.x + o.x) / 2, mz = (f.z + o.z) / 2, out = mz > 0 ? -1 : 1;
            __sim.look(mx - 4, 7, mz + out * 9, mx, 1.2, mz);
            if ('${name}' === 'peek') { const d = Math.hypot(o.x - f.x, o.z - f.z), ux = (o.x - f.x) / d, uz = (o.z - f.z) / d; __sim.look(f.x - ux * 2 - uz * 1.5, 8.5, f.z - uz * 2 + ux * 1.5, f.x + ux, .5, f.z + uz); }
            return { bot: f.name, team: f.team, state: f.brain.B.state, at: [+f.x.toFixed(1), +f.y.toFixed(1), +f.z.toFixed(1)], other: o === f ? undefined : [o.name, +o.x.toFixed(1), +o.z.toFixed(1)], link: f.link ? { type: f.link.type, up: +(f.link.y1 - f.link.y0).toFixed(1), secs: f.link.dur } : undefined, ticks: n }; }
        }
        return null; })()`);
      await sleep(700); await page.shot(path.join(shots, name + '.jpg')); ok('seen: ' + name, !!note, JSON.stringify(note));
    }
  }
  const errors = page.problems.filter(p => /^(EXC|error)/.test(p)); ok('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
} catch (e) { ok('no crash', false, e.message); }
await page.close(); server.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
