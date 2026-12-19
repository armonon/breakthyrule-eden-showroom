// node tools/breakline/export-layout.mjs [map] [out.json]
// Writes a BREAKLINE map's layout (every box, the spawns, the landing spots, the pads and the pickups) as the plain JSON
// Form Studio imports as a locked blockout layer (Form: app/game-layout.ts, format "game-layout" v1). Metres, +Y up,
// the game's own axes, so whatever Form models over it lines up with the collision boxes without any transform.
// Default: the Nu Apple map into assets/breakline/form/nuapple-layout.json.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mapLayout } from '../../breakline/maps.js';
import { BOUNDS, BAY_X, PAD_X } from '../../breakline/arena.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const id = process.argv[2] || 'nuapple';
const out = resolve(root, process.argv[3] || `assets/breakline/form/${id}-layout.json`);
const L = mapLayout(id);
const r = v => +(+v).toFixed(4);

// A box's key is its bounds, so a reader (the game's loader, Form's surface table) can match boxes without trusting order.
const boxKey = b => [b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ].map(v => r(v).toFixed(3)).join(',');
export const layoutJson = () => ({
  format: 'game-layout', version: 1, game: 'BREAKLINE', id: L.id, name: id === 'nuapple' ? 'Nu Apple' : 'Proving Hall',
  units: 'm', up: 'y',
  bounds: { min: [BOUNDS.minX, 0, BOUNDS.minZ], max: [BOUNDS.maxX, 8, BOUNDS.maxZ] },
  boxes: L.boxes.map(b => ({ key: boxKey(b), min: [r(b.minX), r(b.minY || 0), r(b.minZ)], max: [r(b.maxX), r(b.maxY), r(b.maxZ)], kind: b.kind, tag: b.tag || b.kind })),
  markers: [
    ...L.spawns.flatMap((list, team) => list.map((s, i) => ({ kind: 'spawn', team, label: `spawn ${team}.${i}`, position: [r(s.x), r(s.y || 0), r(s.z)], yaw: r(s.yaw) }))),
    ...L.landings.flatMap((list, team) => list.map((s, i) => ({ kind: 'landing', team, label: `landing ${team}.${i}`, position: [r(s.x), 0, r(s.z)] }))),
    ...[-1, 1].map((s, team) => ({ kind: 'pad', team, label: `pad ${team}`, position: [s * PAD_X, 0, 0] })),
    ...L.pickups.map((p, i) => ({ kind: 'pickup', label: `${p.kind} ${i}`, item: p.kind, position: [r(p.x), r(p.y || 0), r(p.z)] })),
    { kind: 'flag', label: 'flag', position: [0, 0, 0] },
  ],
  // The lanes the bots and players use most, drawn in Form as guides: the main street, and the barrier lines of the bays.
  lanes: [
    { label: 'main street', points: [[-BAY_X, 0, 0], [BAY_X, 0, 0]] },
    ...[-1, 1].map(s => ({ label: s < 0 ? 'west barrier' : 'east barrier', points: [[s * BAY_X, 0, -4.6], [s * BAY_X, 0, 4.6]] })),
  ],
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = layoutJson();
  mkdirSync(dirname(out), { recursive: true });
  // One box or marker per line, numbers inline: readable in a diff when the layout changes.
  writeFileSync(out, JSON.stringify(json, null, 1).replace(/\[\s+([^\[\]{}]*?)\s+\]/g, (m, a) => '[' + a.replace(/\s+/g, ' ') + ']').replace(/\{\s+("(?:key|kind|label)"[^{}]*?)\s+\}/g, (m, a) => '{ ' + a.replace(/\s*\n\s*/g, ' ') + ' }') + '\n');
  console.log(`${json.boxes.length} boxes, ${json.markers.length} markers -> ${out}`);
}
