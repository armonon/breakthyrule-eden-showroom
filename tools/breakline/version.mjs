// Stamps BREAKLINE's module versions so a browser never mixes new and old cached files: every import between the
// modules in breakline/ and the main.js tag in breakline.html carry ?v=<hash of all those modules, stamps left out>.
// Run when merging or shipping (tools/ship.sh runs it); not on feature branches, where the stamps only cause conflicts.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const dir = new URL('../../breakline/', import.meta.url), page = new URL('../../breakline.html', import.meta.url);
const files = readdirSync(dir).filter(f => f.endsWith('.js')).sort();
const IMPORT = /(from\s*|import\s*\(?\s*)'\.\/([\w-]+)\.js(?:\?v=[a-f0-9]+)?'/g;
const text = new Map(files.map(f => [f, readFileSync(new URL(f, dir), 'utf8')]));
const hash = createHash('sha256').update(files.map(f => f + '\n' + text.get(f).replace(IMPORT, "$1'./$2.js'")).join('\n')).digest('hex').slice(0, 12);
for (const [f, s] of text) { const next = s.replace(IMPORT, `$1'./$2.js?v=${hash}'`); if (next !== s) writeFileSync(new URL(f, dir), next); }
const html = readFileSync(page, 'utf8'), next = html.replace(/\/breakline\/main\.js(?:\?v=[a-f0-9]+)?"/, `/breakline/main.js?v=${hash}"`);
if (next !== html) writeFileSync(page, next);
console.log(`breakline ${files.length} modules, version ${hash}`);
