// Which files of this checkout a visitor may have. A path is judged by the file it really leads to: macOS disks ignore
// letter case, so the requested spelling proves nothing. A file is served only if it lies inside the site, is of a kind
// the pages load, and neither it nor any folder above it is private. Used by eden-server.mjs and fort-server.mjs.
import fs from 'node:fs';
import path from 'node:path';
import {pipeline} from 'node:stream';

// What the static site hides (_redirects), the host's own code, and folders tools write to.
const PRIVATE_DIRS = new Set(['server', 'tools', 'docs', 'netlify', 'node_modules', 'reports', 'research_notes', 'sound-library']);
const PRIVATE_FILES = new Set(['package.json', 'package-lock.json', 'tsconfig.json', 'accounts.json', 'dockerfile']);
// Everything the pages, the game and the Knowledge Tree load. Notes (.md), settings (.toml), keys, backups and
// anything new stay private until added here.
const SERVED = new Set(('html js mjs css json map txt xml webmanifest wasm png jpg jpeg webp avif gif svg ico glb gltf bin fbx obj mtl hdr exr ktx ktx2 basis drc onnx ' +
  'pack rad splat spz ply cube pdf csv vtt srt mp4 webm mov m4v mp3 m4a wav ogg oga opus flac aac woff woff2 ttf otf eot').split(' ').map(e => '.' + e));
// One spelling for every way a disk might read a name: compatibility forms, case, and trailing dots or spaces.
const fold = name => name.normalize('NFKC').toLowerCase().replace(/[. ]+$/, '');

// rel: a path relative to the site's folder.
export function isPrivatePath(rel) {
  const parts = rel.split(/[\\/]+/).filter(Boolean);
  if (parts.some(p => p.startsWith('.') || fold(p) === '' || fold(p) === 'node_modules')) return true;
  if (!parts.length) return false;
  return PRIVATE_DIRS.has(fold(parts[0])) || PRIVATE_FILES.has(fold(parts.at(-1)));
}
const servedKind = file => SERVED.has(path.extname(file).toLowerCase()) || /(^|-)license$/i.test(path.basename(file));

// privateDirs: more folders never to serve (the data folder), wherever they are.
export function createStaticFiles({root, privateDirs = [], fsx = fs}) {
  const base = fsx.realpathSync.native(root), inside = (dir, file) => { const rel = path.relative(dir, file); return !rel || (rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel)); };
  const real = p => { try { return fsx.realpathSync.native(p); } catch { return null; } };
  const same = s => s.dev + ':' + s.ino;
  // Private folders by identity as well as by name, so no spelling of one gets past.
  function privateIds() {
    const ids = new Set();
    for (const dir of [...[...PRIVATE_DIRS].map(d => path.join(base, d)), ...privateDirs]) try { ids.add(same(fsx.statSync(dir))); } catch { /* not there */ }
    return ids;
  }
  function allowed(file) {
    if (!inside(base, file) || isPrivatePath(path.relative(base, file)) || privateDirs.some(d => { const at = real(d); return at && inside(at, file); })) return false;
    const ids = privateIds();
    for (let dir = path.dirname(file); dir !== base && inside(base, dir); dir = path.dirname(dir)) if (ids.has(same(fsx.statSync(dir)))) return false;
    return true;
  }
  // A URL's path -> {file, stat}, or null for "not found" (also for what is there but private). Throws status 400 for a
  // path that is not one.
  return function find(pathname) {
    let name; try { name = decodeURIComponent(pathname); } catch { throw Object.assign(new Error('Bad request.'), {status: 400}); }
    if (name.includes('\0')) throw Object.assign(new Error('Bad request.'), {status: 400});
    const asked = path.normalize(path.join(base, name));
    if (!inside(base, asked) || isPrivatePath(path.relative(base, asked))) return null;
    // Clean page URLs: a folder is its index.html, /gallery is gallery.html.
    const tries = [asked]; if (!path.extname(asked)) tries.push(asked + '.html');
    for (const attempt of tries) {
      let file = real(attempt); if (!file) continue;
      let stat = fsx.statSync(file);
      if (stat.isDirectory()) { file = real(path.join(file, 'index.html')); if (!file) return null; stat = fsx.statSync(file); }
      return stat.isFile() && servedKind(file) && allowed(file) ? {file, stat} : null;
    }
    return null;
  };
}
// Sends a file after the headers are written. The file is closed however the download ends.
export function sendFile(file, res) {
  if (res.destroyed) return;
  pipeline(fs.createReadStream(file), res, error => { if (error && error.code !== 'ERR_STREAM_PREMATURE_CLOSE' && error.code !== 'ECONNRESET' && error.code !== 'EPIPE') console.error('Could not send a file:', error.message); });
}
// The URL of a request, or null when it is not one ("//", for example): answer 400.
export function requestUrl(req) {
  if (typeof req.url !== 'string' || req.url.startsWith('//')) return null;
  try { return new URL(req.url, 'http://local'); } catch { return null; }
}
