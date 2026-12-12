// The fitting room's own animation library: only the idle clip the Lab's characters stand in (`kIdle`), cut from
// assets/anim/clips.json so the Lab does not download the game's whole library (1.9 MB) for one pose.
// Re-run after clips.json changes: node tools/lab/bake-lab-clips.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../../', import.meta.url), KEEP = ['kIdle'];
const j = JSON.parse(readFileSync(new URL('assets/anim/clips.json', root), 'utf8'));
const clips = Object.fromEntries(KEEP.map(id => [id, j.clips[id]]));
const sources = Object.fromEntries([...new Set(KEEP.map(id => clips[id].src))].map(s => [s, j.sources[s]]));
const out = { version: j.version, bones: j.bones, sources, clips, credits: j.credits };
writeFileSync(new URL('assets/anim/lab-clips.json', root), JSON.stringify(out));
console.log('assets/anim/lab-clips.json', JSON.stringify(out).length, 'bytes,', KEEP.join(', '));
