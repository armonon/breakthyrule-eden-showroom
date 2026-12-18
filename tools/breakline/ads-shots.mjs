// Pictures of every gun at the hip and aimed down the sights, for checking the sight sits on the screen centre.
//   node tools/breakline/ads-shots.mjs <out folder> [--phone]
import fs from 'node:fs';
import path from 'node:path';
import { serve } from './serve.mjs';
const out = process.argv[2] || 'ads-shots', phone = process.argv.includes('--phone'); fs.mkdirSync(out, { recursive: true });
const { page, sleep, close } = await serve({ query: 'map=nuapple', phone });
const run = js => page.evaluate(`(async () => { ${js} })()`);
await run(`const G = breakline; G.start({ size: 4, flag: true, recharge: false, keys: {}, aimToggle: false, autoFire: false, replay: false }); G.pause(false); G.skip(0); G.tick();
  for (const f of G.fighters) if (f.bot) { f.brain.think = () => {}; f.brain.B.wantX = f.brain.B.wantZ = 0; }`);
for (const kind of ['warden', 'stinger', 'lancer', 'breach', 'halflight']) for (const aim of [false, true]) {
  await run(`const G = breakline, P = G.P, C = breaklineCtx; G.me.weapons[0].kind = '${kind}'; G.me.slot = 0; C.setViewGun?.('${kind}'); P.aim = ${aim}; P.look.pitch = 0;`);
  await sleep(1200);
  const info = await run(`return { zoom: breakline.P.zoom, fov: breaklineCtx.camera.fov }`);
  await page.shot(path.join(out, `${kind}-${aim ? 'aimed' : 'hip'}${phone ? '-phone' : ''}.jpg`)); console.log(kind, aim ? 'aimed' : 'hip', JSON.stringify(info));
}
await close(); process.exit(0);
