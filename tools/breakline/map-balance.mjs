// Plays bot matches on a map and reports balance:  node tools/breakline/map-balance.mjs [matches=10] [--map=nuapple]
// The LANCER pads are left out of the used-pickup test: by main.js's take(), a bot never takes a lancer (in either
// map). All eight are bots (the player's seat is handed to one). Fails when a side wins under 40% of rounds or a ground
// pickup is never used. Round lengths are reported (the plan asks for most in 40–110 s).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), root = process.env.BREAKLINE_ROOT || fileURLToPath(new URL('../../', import.meta.url));
const matches = +(args.find(a => !a.startsWith('--')) || 10), map = (args.find(a => a.startsWith('--map=')) || '--map=nuapple').slice(6);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const page = await openPage({ width: 640, height: 400 });
await page.goto(`http://127.0.0.1:${server.address().port}/breakline.html?map=${map}`);
for (let i = 0; i < 120; i++) { await sleep(500); if (await page.evaluate('!!window.breakline?.start').catch(() => false)) break; }
const rounds = [], used = {}; let minutes = 0;
for (let m = 0; m < matches; m++) {
  const r = await page.evaluate(`(async () => {
    const G = breakline, url = document.querySelector('script[type=module]').src.match(/\\?v=.*/)?.[0] || '';
    const { createBrain } = await import('/breakline/bots.js' + url);
    G.start({ size: 4, difficulty: 'normal' });
    const f = G.fighters[0]; f.bot = true; f.brain = createBrain(f, G); G.me = { ...f, id: -1, alive: false, fig: f.fig };
    const rounds = [], used = {}; let n = 0, was = G.phase, live = 0, score = [...G.score];
    while (G.phase !== 'over' && n++ < 108000) {
      G.tick();
      if (G.phase === 'live') { live += 1 / 60; for (const p of G.pickups) if (!p.dropped && !p.ready) used[p.kind + ' ' + p.x + ',' + p.z] = 1; }
      if (was === 'live' && G.phase !== 'live') { rounds.push({ secs: Math.round(live), winner: G.score[0] > score[0] ? 0 : G.score[1] > score[1] ? 1 : -1 }); live = 0; score = [...G.score]; }
      was = G.phase;
    }
    const all = G.layout().pickups.map(p => p.kind + ' ' + p.x + ',' + p.z + ' ' + (p.y || 0));
    return { rounds, used, all, minutes: n / 3600 };
  })()`);
  rounds.push(...r.rounds); minutes += r.minutes; for (const k in r.used) used[k] = (used[k] || 0) + 1; var all = r.all;
  await page.evaluate('location.reload()'); await sleep(300); for (let i = 0; i < 120; i++) { await sleep(300); if (await page.evaluate('!!window.breakline?.start').catch(() => false)) break; }
}
const wins = [0, 1].map(t => rounds.filter(r => r.winner === t).length), share = wins[0] / Math.max(1, wins[0] + wins[1]);
const secs = rounds.map(r => r.secs).sort((a, b) => a - b), q = p => secs[Math.floor(secs.length * p)], inBand = secs.filter(s => s >= 40 && s <= 110).length / secs.length;
const table = all.map(k => { const [kind, at, y] = k.split(' '); return { kind, at, y: +y, matches: used[kind + ' ' + at] || 0 }; });
console.log(JSON.stringify({ map, matches, rounds: rounds.length, wins, westShare: +share.toFixed(3), secs: { p10: q(.1), median: q(.5), p90: q(.9), in40to110: +inBand.toFixed(2) } }));
for (const p of table) console.log(`  ${p.kind.padEnd(9)} ${p.at.padEnd(10)} y${p.y}  used in ${p.matches}/${matches}`);
const errors = page.problems.filter(p => /^(EXC|error)/.test(p)); if (errors.length) console.log(errors.slice(0, 4));
const ok = share >= .4 && share <= .6 && table.every(p => p.matches || p.kind === 'lancer') && !errors.length;
console.log(ok ? 'balance ok' : 'balance FAIL'); await page.close(); server.close(); process.exit(ok ? 0 : 1);
