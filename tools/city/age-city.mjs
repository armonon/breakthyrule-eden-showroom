// Lives a Nu Apple city forward in Node and writes it where the game server keeps it, to look at a later age in the browser:
//   node tools/city/age-city.mjs <data dir> [days=8] [seed=7]
// then start eden-server with --data <data dir>. Stop the server first: it overwrites city.json on shutdown.
import fs from 'node:fs';import path from 'node:path';
await import('../../npc-brain.js');await import('../../nu-apple-works.js');await import('../../nu-apple-society.js');
const {NuAppleSociety:City}=globalThis;
const [dir,days=8,seed=7]=process.argv.slice(2);if(!dir){console.error('usage: node tools/city/age-city.mjs <data dir> [days] [seed]');process.exit(2);}
const walk=JSON.parse(fs.readFileSync('assets/city/nu-apple-walk.json','utf8')),layout=JSON.parse(fs.readFileSync('night-layout.json','utf8'));
const city=City.create({seed:+seed,walk,layout});const end=City.HOUR*24*+days;
for(let t=0;t<end;t+=.5){city.tick(.5);city.events.length=0;if(t%(City.HOUR*24)<.5)process.stdout.write(`day ${city.day()} era ${city.state.era} finds ${city.state.finds.join(',')||'-'}\n`);}
const f=city.full();console.log('era',f.eraName,'| finds',f.finds.join(', '),'| shops open',f.shops.filter(s=>s.open).map(s=>s.name).join(', '));
fs.mkdirSync(path.join(dir,'nu-apple'),{recursive:true});fs.writeFileSync(path.join(dir,'nu-apple','city.json'),city.save());console.log('wrote',path.join(dir,'nu-apple','city.json'));
