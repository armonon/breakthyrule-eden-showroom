// Small animation libraries cut from assets/anim/clips.json, so a page does not download the game's whole library (1.9 MB):
//   lab-clips.json      the fitting room: the idle its characters stand in (`kIdle`)
//   creator-clips.json  the character creator where nothing else moves (site/lab-character.mjs readyCreator): idle, walk, crouch
//                       (kWalkL and kTurnL are there because character-motion.js looks for them before it uses the set)
// Re-run after clips.json changes: node tools/lab/bake-lab-clips.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../../', import.meta.url), j = JSON.parse(readFileSync(new URL('assets/anim/clips.json', root), 'utf8'));
for (const [file, KEEP] of [['lab-clips', ['kIdle']], ['creator-clips', ['kIdle', 'kWalkF', 'kWalkL', 'kTurnL', 'crouchIdle', 'crouchWalk']]]) {
  const clips = Object.fromEntries(KEEP.map(id => [id, j.clips[id]]));
  const sources = Object.fromEntries([...new Set(KEEP.map(id => clips[id].src))].map(s => [s, j.sources[s]]));
  const out = { version: j.version, bones: j.bones, sources, clips, credits: j.credits };
  writeFileSync(new URL(`assets/anim/${file}.json`, root), JSON.stringify(out));
  console.log(`assets/anim/${file}.json`, JSON.stringify(out).length, 'bytes,', KEEP.join(', '));
}
