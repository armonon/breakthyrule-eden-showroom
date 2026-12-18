// node tools/look/look-shots.mjs [showroomUrl] [outDir] [--phone]
// Screenshots of the Moon Temple area from fixed viewpoints, for before/after comparisons of the look pass
// (the look is on by default; add ?look=off for the plain district). Also reports frame times while the camera drifts and the draw-call count.
import fs from 'node:fs';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), phone = args.includes('--phone');
const [url = 'http://127.0.0.1:8832/showroom.html', out = '/tmp/look-shots'] = args.filter(a => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const views = { // [x, z, lookX, lookY, lookZ]
  approach: [-12, -27.5, -12, 4, -40],
  quarter: [-0.6, -27.4, -12, 4, -42],
  along: [-21.5, -28.6, -2, 3, -31],
  up: [-12, -27.8, -12, 8, -40],
  across: [-21, -29, -8, 3, -38],
  west: [-27, -30.5, -18, 4, -45],
  windows: [-24.5, -39, -20, 4.5, -44],
};
const p = await openPage(phone ? { width: 844, height: 390, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 720 });
const r = {};
try {
  await p.goto(url);
  for (let i = 0; i < 100 && !(await p.evaluate(`!!window.breakThyRuleShowroom`).catch(() => false)); i++) await sleep(300);
  await p.evaluate(`window.S = breakThyRuleShowroom; true`);
  // The open match (as players see the district): god mode, bots sent far off and hidden.
  for (let i = 0; i < 40 && !(await p.evaluate(`!!window.breakThyRuleShowroom?.battle?.()?.active?.()`).catch(() => false)); i++) { await p.evaluate(`window.S=breakThyRuleShowroom;document.getElementById('battle-launch').click();true`).catch(() => {}); await sleep(3000); }
  await p.evaluate(`new Promise(ok => { const t = performance.now(); (function w(){ if (S.battle().active() && !S.worlds().loading() || performance.now() - t > 300000) ok(true); else setTimeout(w, 400); })(); })`);
  await p.evaluate(`S.battle()._debug.god();for(const b of S.battle()._debug.bots){b.root.position.set(70,0,-110);b.root.visible=false;}true`);
  r.temple = await p.evaluate(`new Promise(ok => { const t = performance.now(); (function w(){ S.battle()._debug.place(-8,-22,-12,-38); if (S.garden().district.breaker?.site('temple')?.ready || performance.now() - t > 120000) ok(!!S.garden().district.breaker?.site('temple')?.ready); else setTimeout(w, 400); })(); })`);
  await p.evaluate(`new Promise(ok => { const t = performance.now(); (function w(){ const s = window.edenLookPilot?.state?.(); if (/look=off/.test(location.search) || s?.ready || performance.now() - t > 90000) ok(true); else setTimeout(w, 400); })(); })`);
  r.pilot = await p.evaluate(`window.edenLookPilot?.state?.() ?? null`);
  await sleep(4000);
  for (const [name, [x, z, lx, ly, lz]] of Object.entries(views)) {
    await p.evaluate(`(S.battle()._debug.place(${x}, ${z}, ${lx}, ${lz}), true)`);
    await sleep(2500);
    await p.shot(`${out}/${name}${phone ? '-phone' : ''}.jpg`);
  }
  const [x, z, lx, ly, lz] = views.approach;
  r.frames = await p.evaluate(`new Promise(ok => { const ft = [], t0 = performance.now(); let last = t0;
    (function f(now){ ft.push(now - last); last = now; const k = Math.sin((now - t0) / 900) * .4; S.battle()._debug.place(${x} + k, ${z}, ${lx} + k, ${lz});
      if (now - t0 < 6000) requestAnimationFrame(f); else { const s = ft.slice(10).sort((a, b) => a - b), q = v => +s[Math.min(s.length - 1, Math.floor(v * s.length))].toFixed(1);
        ok({ n: s.length, fps: +(1000 / (s.reduce((a, b) => a + b, 0) / s.length)).toFixed(1), p50: q(.5), p95: q(.95) }); } })(t0); })`);
  r.render = await p.evaluate(`(() => { const R = window.breakThyRuleShowroom?.renderer?.() || window.__edenRenderer; return R?.info ? { calls: R.info.render.calls, triangles: R.info.render.triangles, textures: R.info.memory.textures, geometries: R.info.memory.geometries } : null; })()`);
  r.problems = p.problems.filter(x => /^EXC/.test(x)).slice(0, 6);
  console.log(JSON.stringify(r));
} catch (e) { console.log(JSON.stringify(r)); console.error(e.message); process.exitCode = 1; }
finally { await p.close(); }
