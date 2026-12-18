// node tools/site/build-icons.mjs
// Writes assets/lucide-eden.js: the icon library's own drawing code with only the icons the game pages can name.
// A name is kept when it appears as a quoted word in a page that loads icons or in any script at the root (a generous
// superset, so icons named in code are kept too). If a page ever asks for an icon that isn't kept, the slim copy
// loads the full library (assets/lucide.min.js) once and draws it from there, so nothing goes missing.
// Rerun after adding an icon; tools/ship.sh does it.
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../../', import.meta.url), read = p => fs.readFileSync(new URL(p, root), 'utf8');
const lib = read('assets/lucide.min.js');

// The library's drawing code, cut from the bundle: defaults, element builder, name rules and the replacer.
const a = lib.indexOf('const n={xmlns'), b = lib.indexOf('return t.parentNode?.replaceChild(Qu,t)}');
const c = lib.indexOf('const Uu='), d = lib.indexOf(';a.AArrowDown=', c);
if (a < 0 || b < 0 || c < 0 || d < 0) throw new Error('lucide.min.js changed shape; update tools/site/build-icons.mjs');
const runtime = lib.slice(a, b + 'return t.parentNode?.replaceChild(Qu,t)}'.length), create = lib.slice(c, d);

// Every icon, by its PascalCase name, from the full library.
const box = { document: {} }; box.globalThis = box; box.self = box; vm.runInNewContext(lib, box);
const all = box.lucide.icons, pascal = s => s.replace(/^([A-Z])|[\s-_]+(\w)/g, (m, x, y) => y ? y.toUpperCase() : x.toLowerCase()).replace(/^./, m => m.toUpperCase());

const pages = ['showroom.html', 'expedition.html', 'shirt-study.html'].filter(p => fs.existsSync(new URL(p, root)));
const sources = [...pages, ...fs.readdirSync(root).filter(p => p.endsWith('.js') && p !== 'lucide-eden.js')];
const used = new Set();
for (const file of sources) for (const m of read(file).matchAll(/["'`]([a-z][a-z0-9]*(?:-[a-z0-9]+)*)["'`]/g)) if (all[pascal(m[1])]) used.add(pascal(m[1]));
const icons = Object.fromEntries([...used].sort().map(k => [k, all[k]]));

const out = `/* lucide v1.8.0 (ISC licence, https://lucide.dev), cut to the icons these pages use by tools/site/build-icons.mjs. Do not edit. */
(function(){"use strict";${runtime};const Tu=${JSON.stringify(icons)};${create};
let full=null;const draw=o=>{Uu(o);const root=o&&o.root||document;if(full||!root.querySelector||!root.querySelector('[data-lucide]:not(svg)'))return;
full=new Promise(r=>{const s=document.createElement('script');s.src='/assets/lucide.min.js';s.onload=r;s.onerror=r;document.head.appendChild(s);}).then(()=>{const L=window.lucide;if(L&&L.createIcons&&L!==api){window.lucide=Object.assign(api,L);L.createIcons();}});};
const api={icons:Tu,createElement:ka,createIcons:draw};Object.assign(api,Tu);window.lucide=api;})();
`;
fs.writeFileSync(new URL('assets/lucide-eden.js', root), out);
console.log(JSON.stringify({ icons: used.size, bytes: out.length, was: lib.length }));
