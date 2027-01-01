#!/usr/bin/env node
// Makes the public pages quick, in the Netlify build only (the files in git stay as people wrote them):
//   1. every `x.js?v=…`, `.mjs`, `.css` in the site is stamped with the first 16 hex of that file's SHA-256, a file
//      after the files it loads, so cache-headers.mjs (run next) can let browsers keep it for a year. Files that import
//      each other in a circle share no single hash: they keep the stamp they had and Netlify's default;
//   2. each public page's own stylesheets become one file, /site/bundles/<hash>.css, in the same order (@import of our
//      own files is written in place; Google font imports become links that don't hold up the page);
//   3. the modules a page's scripts import are announced at once (modulepreload) instead of being found one by one;
//   4. our own pages are fetched while someone points at a link to them (speculation rules, prefetch only: nothing runs
//      before the click; browsers without them ignore the tag).
// Everything is worked out first and written last, so an error leaves the site as it was. `--dry-run` reports only.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(process.argv.find(arg => arg.startsWith('--root='))?.slice(7) || fileURLToPath(new URL('../../', import.meta.url)));
const dry = process.argv.includes('--dry-run');
const SKIP = new Set(['.git', 'node_modules', 'server', 'tools', 'docs', 'reports', 'research_notes', 'sound-library', '.claude', '.anim-work', 'netlify']);
// Pages with their own loading (games, test rooms) or a strict policy (the studio): stamped, nothing else.
const PUBLIC = ['404', 'about', 'accessories', 'account', 'archive', 'belts', 'broadcast', 'core', 'discovery-product', 'gallery', 'index', 'lab', 'passport', 'product', 'size-guide', 'studio'];
const sha = text => crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);

const files = new Map();
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (!(dir === root && SKIP.has(entry.name))) walk(full); continue; }
    if (!/\.(?:html|m?js|css)$/.test(entry.name) || fs.statSync(full).size > 6e6) continue;
    files.set(path.relative(root, full).split(path.sep).join('/'), fs.readFileSync(full, 'utf8'));
  }
})(root);
const before = new Map(files);

const resolve = (ref, from) => {
  if (/^(?:[a-z]+:|\/\/)/i.test(ref)) return null;
  try { const url = new URL(ref, new URL(from, 'https://site.invalid/')); return url.host === 'site.invalid' ? decodeURIComponent(url.pathname).slice(1) : null; } catch { return null; }
};
// The same without a stamp, where it is plainly a load: a tag's address, an import.
const PLAIN = /(<(?:script|link)\b[^>]*?\s(?:src|href)=["']|\bfrom\s*["']|\bimport\s*\(?\s*["'])((?:\/(?!\/)|\.{1,2}\/|(?<=<[^>]*)[\w-])[^"'\s<>?#]*?\.(?:m?js|css))(?=["'])/g;
const STAMPED = /(["'`(])([^"'`()\s<>]*?\.(?:m?js|css))\?v=([0-9a-zA-Z_.-]+)(?=["'`)&#])/g;

// Only in the public site's own files: in a game's libraries a second address could load a module (three.js) twice.
const OWN = name => PUBLIC.includes(name.replace(/\.html$/, '')) || /^(?:site|labkit|btr-belts|[a-z]+-collection)\//.test(name);
for (const [name, text] of files) if (OWN(name)) files.set(name, text.replace(PLAIN, (whole, open, ref) => files.has(resolve(ref, name)) ? `${open}${ref}?v=0` : whole));

// ---------- 1. stamps, a file after everything it names (Tarjan's circles come out in that order) ----------
const names = new Map([...files].map(([name, text]) => [name, new Set([...text.matchAll(STAMPED)].map(m => resolve(m[2], name)).filter(file => files.has(file)))]));
const at = new Map(), low = new Map(), stack = [], on = new Set(), circles = [];
function visit(name) {
  at.set(name, at.size); low.set(name, at.get(name)); stack.push(name); on.add(name);
  for (const next of names.get(name)) {
    if (!at.has(next)) { visit(next); low.set(name, Math.min(low.get(name), low.get(next))); }
    else if (on.has(next)) low.set(name, Math.min(low.get(name), at.get(next)));
  }
  if (low.get(name) !== at.get(name)) return;
  const circle = []; let one;
  do { one = stack.pop(); on.delete(one); circle.push(one); } while (one !== name);
  circles.push(circle);
}
for (const name of files.keys()) if (!at.has(name)) visit(name);
const stamp = new Map(); let looped = 0;
for (const circle of circles) {
  const loop = circle.length > 1 || names.get(circle[0]).has(circle[0]);
  for (const name of circle) files.set(name, files.get(name).replace(STAMPED, (whole, open, ref) => { const mark = stamp.get(resolve(ref, name)); return mark ? `${open}${ref}?v=${mark}` : whole; }).replace(/\.(m?js|css)\?v=0(?=["'])/g, (whole, kind, index, all) => before.get(name).includes(all.slice(Math.max(0, index - 30), index) + whole) ? whole : '.' + kind));
  if (loop) looped += circle.length; else stamp.set(circle[0], sha(files.get(circle[0])));
}

// ---------- 2. one stylesheet a page ----------
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(1).find(value => value !== undefined);
const fontLink = url => `<link rel="stylesheet" href="${url.replace(/&(?!amp;)/g, '&amp;')}" media="print" onload="this.media='all'">`;
function css(name, fonts, seen = []) {
  if (seen.includes(name)) throw new Error('stylesheets import each other: ' + name);
  let text = files.get(name).replace(/^\uFEFF/, '').replace(/@charset\s+[^;]+;/gi, '');
  // A quoted address is taken whole, so what an embedded picture (data:image/svg+xml,… filter='url(%23n)') says inside itself is left alone.
  text = text.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')\s]+))\s*\)/gi, (whole, a, b, c) => { const ref = a ?? b ?? c; if (!ref || /^(?:data:|#|%23|[a-z][a-z\d+.-]*:|\/)/i.test(ref)) return whole; const url = new URL(ref, new URL(name, 'https://site.invalid/')), quote = a !== undefined ? '"' : b !== undefined ? "'" : ''; return `url(${quote}${url.pathname}${url.search}${url.hash}${quote})`; });
  text = text.replace(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+(?:;[\d,]+[^"')\s]*)*)["']?\s*\)?\s*([^;]*);/gi, (whole, ref, media) => {
    if (media.trim()) throw new Error(`@import with conditions in ${name}`);
    if (/^https:\/\/fonts\.googleapis\.com\//.test(ref)) { fonts.add(ref); return ''; }
    const file = resolve(ref, name); if (!files.has(file)) throw new Error(`${name} imports ${ref}, which is not here`);
    return css(file, fonts, [...seen, name]);
  });
  let depth = 0; for (const c of text.replace(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '')) depth += c === '{' ? 1 : c === '}' ? -1 : 0;
  if (depth) throw new Error(`${name} has unbalanced braces`);
  return `/* ${name} */\n${text.trim()}\n`;
}
const bundles = new Map(), report = [];
const RULES = JSON.stringify({
  prefetch: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: ['/api/*', '/.netlify/*', '/lab-admin*', '/account*', '/play*', '/library/*', '/images/*'] } }, { not: { selector_matches: '[target=_blank],[download]' } }] }, eagerness: 'moderate' }],
});
for (const page of PUBLIC) {
  const name = page + '.html'; if (!files.has(name)) continue;
  try {
    const html = files.get(name), end = html.search(/<\/head>/i); if (end < 0) throw new Error('no </head>');
    let head = html.slice(0, end); const fonts = new Set(), count = { sheets: 0, modules: 0 };
    // Comments, scripts, styles and noscript are kept whole; a <style> between two sheets ends a run, so the order holds.
    const parts = head.split(/(<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<noscript\b[\s\S]*?<\/noscript>|<link\b[^>]*>)/i);
    let run = [];
    const close = () => {
      if (run.length > 1) {
        const text = run.map(({ file }) => css(file, fonts)).join(''), id = sha(text); bundles.set(`site/bundles/${id}.css`, text);
        run.forEach(({ index }, i) => { parts[index] = i ? '' : `<link rel="stylesheet" href="/site/bundles/${id}.css">`; }); count.sheets += run.length;
      }
      run = [];
    };
    parts.forEach((part, index) => {
      if (/^<style/i.test(part)) return close();
      if (!/^<link/i.test(part) || attr(part, 'rel') !== 'stylesheet') return;
      const file = resolve((attr(part, 'href') || 'x:').replace(/&amp;/g, '&'), name);
      if (file === null || !files.has(file)) return void (/media="print"/.test(part) || close());
      if (/\s(?:media|id|data-[\w-]+|disabled|onload|title)(?=[\s=>])/i.test(part)) return close();
      run.push({ index, file });
    });
    close(); head = parts.join('').replace(/\n[ \t]*(?=\n)/g, '');
    // ---------- 3. the modules behind the page's own module scripts ----------
    const have = new Set(), links = [];
    const walk = file => {
      for (const m of files.get(file).matchAll(/(?:^|[;\n}])\s*(?:import|export)\b(?:[^"'`;()]*?\bfrom)?\s*["']([^"']+)["']/g)) {
        const next = resolve(m[1], file); if (!next || !files.has(next) || have.has(next)) continue;
        have.add(next); const url = new URL(m[1], new URL(file, 'https://site.invalid/')); links.push(`<link rel="modulepreload" href="${url.pathname}${url.search}" fetchpriority="low">`); walk(next);
      }
    };
    const own = [...head.matchAll(/<script\b[^>]*>/gi)].filter(([tag]) => attr(tag, 'type') === 'module' && attr(tag, 'src')).map(([tag]) => resolve(attr(tag, 'src'), name)).filter(file => files.has(file));
    own.forEach(file => have.add(file)); own.forEach(walk); count.modules = links.length;
    // The same for what site/later.js brings in after the page: a list for it, not links, so nothing is fetched early.
    const late = [...head.matchAll(/<script\b[^>]*>/gi)].filter(([tag]) => attr(tag, 'type') === 'text/x-later' && /\sdata-module\b/.test(tag)).map(([tag]) => resolve(attr(tag, 'src'), name)).filter(file => files.has(file)), after = links.length;
    late.forEach(file => have.add(file)); late.forEach(walk);
    if (late.length) head += `<script type="application/json" id="later-modules">${JSON.stringify(links.splice(after).map(link => link.match(/href="([^"]+)"/)[1]))}</script>\n`;
    head += [...[...fonts].filter(url => !head.includes(url.replace(/&(?!amp;)/g, '&amp;'))).map(fontLink), ...links, `<script type="speculationrules">${RULES}</script>`].join('\n') + '\n';
    files.set(name, head + html.slice(end)); report.push(`${page}: ${count.sheets} stylesheets in ${(head.match(/\/site\/bundles\//g) || []).length}, ${count.modules} modules announced`);
  } catch (error) { report.push(`${page}: left as it is (${error.message})`); }
}

const changed = [...files].filter(([name, text]) => before.get(name) !== text);
console.log(report.join('\n')); console.log(`${stamp.size} files hashed, ${looped} in circles, ${changed.length} rewritten, ${bundles.size} bundles`);
if (!dry) {
  fs.mkdirSync(path.join(root, 'site/bundles'), { recursive: true });
  for (const [name, text] of [...bundles, ...changed]) fs.writeFileSync(path.join(root, name), text);
}
