// BREAKLINE's movement: the game's own controller (player-movement.js + parkour.js through expedition-controller.js) over
// a layout's boxes, at the arena's pace. One place for the page and the server, so both build exactly the same body.
// `root` is `window` in the page and the vm scope on the server.
import { movementWorld, BOUNDS } from './arena.js?v=e40ea75b9dd1';
import { createWalker } from './sim-walk.js?v=e40ea75b9dd1';

export function installMovement(root) {
  root.parkourGrips = { grips: [], boxes: [] };
  root.createExpeditionConstraints = ({ layout: lay }) => next => { const [a, b, c, d] = lay.bounds; next.x = Math.max(a, Math.min(b, next.x)); next.z = Math.max(c, Math.min(d, next.z)); return next; };
}
// arcade: the shared parkour controller with the mode's kit on top (the earlier BREAKLINE). Without it, and on every map
// that does not ask for the arcade rules itself (L.rules.preset.sim === false), the body is the realistic one of sim-walk.js.
export const arcadeMap = L => L.rules?.preset?.sim === false || !!L.boxes.world;
export function makeMover(root, L, effect = () => { }, { arcade = false } = {}) {
  if (!arcade && !arcadeMap(L)) return createWalker(L, effect);
  const world = movementWorld(L.boxes);
  const next = root.createExpeditionController({ T: root.THREE, world, layout: { spawn: [-25, 0], bounds: [BOUNDS.minX + .4, BOUNDS.maxX - .4, BOUNDS.minZ + .4, BOUNDS.maxZ - .4] }, character: { height: 180, shoulders: 1 }, worldRevision: 'breakline-' + L.id + '-1', momentumEnabled: true, effect });
  if (world.follow) {   // a breakable building (shake-world.js) gives only the boxes near the body, and changes under it
    const reset = next.reset; next.reset = at => { world.held = true; try { reset(at); } finally { world.held = false; } }; world.follow(next.position); world.held = false;
  }
  // Arena pace: quicker than a stroll through the garden. `pace` is what a map makes of it (shake-sim.js footing).
  next.pace = 1; next.motion.speed = sprint => (sprint ? 7.1 : 4.6) * next.pace;
  return next;
}
