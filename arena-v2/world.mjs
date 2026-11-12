/** Versioned graybox district. Renderer and authority consume identical collision.
 * Deliberately separate from Eden's showroom assets. Units are metres.
 */
const boxes = [];
const landmarks = [
  {
    id: "temple",
    name: "Moon Temple",
    x: -12,
    z: -7,
    w: 10,
    d: 12,
    h: 3.2,
    color: "#b8c4ba",
  },
  {
    id: "playhouse",
    name: "Silent Playhouse",
    x: 2,
    z: -10,
    w: 10,
    d: 12,
    h: 3.2,
    color: "#a87e78",
  },
  {
    id: "hotel",
    name: "Hill Hotel",
    x: 16,
    z: -15,
    w: 10,
    d: 14,
    h: 4.8,
    color: "#b2b8ad",
  },
  {
    id: "observatory",
    name: "Observatory",
    x: 16,
    z: -35,
    w: 10,
    d: 10,
    h: 6.4,
    color: "#c2c3aa",
  },
  {
    id: "gardens",
    name: "Sunken Gardens",
    x: -14,
    z: -34,
    w: 14,
    d: 12,
    h: 1.2,
    color: "#94afa6",
  },
];
function box(id, x, y, z, w, h, d, kind = "stone", extra = {}) {
  const b = {
    id,
    minX: x - w / 2,
    maxX: x + w / 2,
    minY: y,
    maxY: y + h,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    kind,
    ...extra,
  };
  boxes.push(b);
  return b;
}
const navNodes = [
  { id: "spawn", x: 0, y: 0, z: 12 },
  { id: "bell", x: 0, y: 0, z: 5 },
  { id: "west", x: -25, y: 0, z: -18 },
  { id: "south", x: 0, y: 0, z: -27 },
  { id: "end", x: 0, y: 0, z: -47 },
  { id: "east", x: 30, y: 0, z: -20 },
  { id: "watcher", x: 0, y: 0, z: -40 },
];
const navLinks = [
  ["spawn", "bell"],
  ["bell", "west"],
  ["bell", "east"],
  ["west", "south"],
  ["east", "south"],
  ["south", "watcher"],
  ["watcher", "end"],
];
for (const s of landmarks) {
  box(s.id, s.x, 0, s.z, s.w, s.h, s.d, "building", { site: s.id });
  // Physical stair route on the south face; increments below the controller's step threshold.
  const steps = Math.round(s.h / 0.4),
    run = steps * 0.62;
  for (let i = 1; i <= steps; i++) {
    const z = s.z + s.d / 2 + run - (i - 0.5) * 0.62;
    box(`${s.id}-step-${i}`, s.x, 0, z, 2.8, i * 0.4, 0.64, "stairs");
    const id = `${s.id}-stair-${i}`;
    navNodes.push({ id, x: s.x, y: i * 0.4, z });
    if (i > 1) navLinks.push([`${s.id}-stair-${i - 1}`, id]);
  }
  const foot = `${s.id}-foot`,
    top = `${s.id}-roof`;
  navNodes.push(
    { id: foot, x: s.x, y: 0, z: s.z + s.d / 2 + run + 0.8 },
    { id: top, x: s.x, y: s.h, z: s.z },
  );
  navLinks.push([foot, `${s.id}-stair-1`], [`${s.id}-stair-${steps}`, top]);
  // Automatic visibility routing can supplement these authored elevation links.
}
// Three linked roofs with an easy bridge and a harder jump alternative.
box("temple-playhouse-bridge", -5, 2.95, -7, 4.2, 0.25, 2.4, "bridge");
box("playhouse-hotel-step", 8.4, 0, -9, 2, 4, 2.5, "stone");
box("practice-vault", -6, 0, 11, 3, 1, 1.2, "vault");
box("practice-ledge", -12, 0, 12, 3, 1.8, 3, "ledge");
box("low-ceiling", -12, 2.6, 12, 3, 0.25, 3, "ceiling");
box("garden-low-wall", -20, 0, -25, 7, 1.05, 0.65, "vault");
const pages = [
  { id: "threshold", title: "The First Threshold", x: -12, y: 3.2, z: -9 },
  { id: "attendant", title: "The Attendant", x: -25, y: 0, z: -9 },
  { id: "audience", title: "An Empty Audience", x: 2, y: 3.2, z: -12 },
  { id: "applause", title: "The Applause", x: 7, y: 0, z: -23 },
  { id: "reservation", title: "Your Reservation", x: 16, y: 4.8, z: -17 },
  { id: "sky", title: "A Borrowed Sky", x: 16, y: 6.4, z: -36 },
  { id: "water", title: "Still Water", x: -14, y: 1.2, z: -34 },
  { id: "guest", title: "The Eighth Guest", x: -25, y: 0, z: -44 },
];
export const arenaWorld = {
  version: 1,
  name: "The Night District",
  bounds: { minX: -36, maxX: 36, minZ: -62, maxZ: 20 },
  spawn: { x: 0, y: 0, z: 12 },
  bell: { x: 0, y: 0, z: 5 },
  exit: { x: 0, y: 0, z: -56 },
  watcherSpawn: { x: 0, y: 0, z: -40 },
  boxes,
  landmarks,
  pages,
  nav: { nodes: navNodes, links: navLinks },
};
export default arenaWorld;
