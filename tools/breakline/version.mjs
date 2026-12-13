// Stamps BREAKLINE's module versions so a browser never mixes a new main.js with an old cached arena/bots/etc.:
// main.js imports the other modules with ?v=<hash of those modules>, and breakline.html loads main.js with
// ?v=<hash of every module>. Run after editing anything in breakline/ (tools/ship.sh runs it).
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const dir = new URL('../../breakline/', import.meta.url), page = new URL('../../breakline.html', import.meta.url);
const parts = ['arena.js', 'rules.js', 'fighters.js', 'bots.js'];
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 12);
const depHash = hash(parts.map(p => readFileSync(new URL(p, dir), 'utf8')).join('\n'));
let main = readFileSync(new URL('main.js', dir), 'utf8');
const stamped = main.replace(/from '\.\/(arena|rules|fighters|bots)\.js(?:\?v=[a-f0-9]+)?'/g, (_, n) => `from './${n}.js?v=${depHash}'`);
if (stamped !== main) writeFileSync(new URL('main.js', dir), main = stamped);
const mainHash = hash(main + depHash);
const html = readFileSync(page, 'utf8'), next = html.replace(/\/breakline\/main\.js(?:\?v=[a-f0-9]+)?"/, `/breakline/main.js?v=${mainHash}"`);
if (next !== html) writeFileSync(page, next);
console.log(`breakline modules ${depHash}, main ${mainHash}`);
