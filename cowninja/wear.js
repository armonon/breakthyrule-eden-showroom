// What the staff wear, and the light they are seen by. The main game's people come mostly in black, which at night is a hole
// in the picture; here everyone wears the clothes of the job, so that who somebody is can be told at a glance:
//   guard   khaki jacket           worker  white coat          drover  orange vest with a pale band
//   gunner  slate blue jacket      police  blue with a yellow band      heavy  olive with a dark vest
// Drawn in the material from where a point lies on the body at rest (as the ninja's outfit is, cow.js): no pictures.
// `readable` is the light: a soft one from beside the camera and an edge of moonlight, worked out in the material, so no lamp
// is added to the scene and the night round them stays as dark as it was. `userData.threat` (0..1) on a body is a blow being
// drawn back: the edge of him flares.
import * as THREE from 'three/webgpu';
import { float, vec3, vec4, uniform, texture, uv, positionGeometry, normalView, positionView, smoothstep, max, mix, dot, mx_noise_float } from 'three/tsl';

export const READ = { fill: uniform(.11), edge: uniform(.13), threat: uniform(1) };   // live: cowNinja.READ.fill.value
const KEY = new THREE.Vector3(-.38, .5, .78).normalize();
export function readable(colour, { edge = [.5, .68, 1], fill = 1, threat = true } = {}) {
  const n = normalView, v = positionView.normalize().negate(), key = n.dot(vec3(KEY.x, KEY.y, KEY.z)).saturate(), rim = n.dot(v).saturate().oneMinus(), above = n.y.mul(.5).add(.5);
  let light = colour.mul(key.mul(.85).add(.15)).mul(READ.fill).mul(fill).mul(vec3(.94, .98, 1.06)).add(vec3(...edge).mul(rim.pow(3)).mul(above.mul(.8).add(.2)).mul(READ.edge));
  if (threat) { const t = uniform(0).onObjectUpdate(({ object }) => object.userData.threat || 0).mul(READ.threat); light = light.add(vec3(1.5, .34, .12).mul(rim.pow(1.6).mul(1.1).add(.05)).mul(t)).add(colour.mul(t).mul(.25)); }
  return light;
}

const CLOTH = {   // jacket, trousers, and what is worn over it: [low, high, colour] on the trunk, then a band of light cloth
  guard: { top: [.36, .27, .14], legs: [.13, .11, .085] },
  gunner: { top: [.13, .22, .34], legs: [.1, .105, .12] },
  worker: { top: [.6, .6, .56], legs: [.6, .6, .56], coat: .62 },
  drover: { top: [.26, .27, .27], legs: [.12, .14, .19], vest: [.8, .2, .025], band: [.85, .83, .7] },
  police: { top: [.07, .13, .34], legs: [.05, .07, .14], band: [.75, .82, .08] },
  heavy: { top: [.2, .24, .13], legs: [.14, .16, .1], vest: [.05, .055, .05], band: [.8, .32, .05] },
};
const made = new Map();
export function wear(m, role, size = 1) {
  const key = role + m.uuid + size; if (made.has(key)) return made.get(key);
  const hair = /opacity/i.test(m.name) || m.alphaTest > .05 || m.transparent, C = CLOTH[role] || CLOTH.guard;
  const n = new THREE.MeshStandardNodeMaterial({ map: m.map, normalMap: m.normalMap, roughness: Math.max(.75, m.roughness ?? .8), metalness: 0, side: m.side, transparent: m.transparent, alphaTest: m.alphaTest, depthWrite: m.depthWrite, color: m.color });
  n.name = m.name; if (m.normalScale) n.normalScale.copy(m.normalScale); n.envMapIntensity = m.envMapIntensity;
  const pic = m.map ? texture(m.map, uv()) : vec4(.4, .3, .22, 1);
  if (hair) { n.emissiveNode = readable(pic.rgb.add(.006), { fill: .8, edge: [.16, .2, .28] }); made.set(key, n); return n; }
  const p = positionGeometry.div(uniform(size)),   // a uniform, not a number: written into the shader every height would be a shader of its own, built in play
    x = p.x.abs(), y = p.y, step = (a, s, v) => smoothstep(float(a - s), float(a + s), v), between = (v, a, b, s = .006) => step(a, s, v).mul(step(b, s, v).oneMinus()), rgb = c => vec3(...c);
  const legs = step(.95, .012, y).oneMinus(), trunk = step(.21, .02, x).oneMinus(), collar = step(1.475, .008, y).oneMinus(), sleeve = step(.655, .006, x).oneMinus(), boots = step(.115, .01, y).oneMinus();
  const cloth = collar.mul(sleeve), folds = mx_noise_float(vec3(p.x.mul(8), y.mul(13), p.z.mul(8))).mul(.22).add(mx_noise_float(vec3(p.x.mul(24), y.mul(38), p.z.mul(24))).mul(.12)).add(1);
  let top = rgb(C.top), low = rgb(C.legs); const body = legs.oneMinus();
  if (C.vest) top = mix(top, rgb(C.vest), trunk.mul(between(y, 1.0, 1.46)));
  if (C.band) top = mix(top, rgb(C.band), max(between(y, 1.1, 1.145, .003).mul(trunk), between(x, .37, .41, .003)));
  let dress = mix(top, low, legs);
  // Sewing: the front edge, the pockets, the belt and the hem are a little darker.
  const front = step(.004, .003, p.x.sub(.012).abs()).oneMinus().mul(body).mul(trunk).mul(step(.03, .02, p.z)), hem = C.coat ? between(y, C.coat, C.coat + .012, .003) : between(y, .945, .985, .003).mul(trunk), pocket = between(y, 1.02, 1.032, .002).mul(between(x, .06, .15, .003)).mul(step(.03, .02, p.z)), cuff = between(x, .625, .635, .002);
  if (C.coat) dress = mix(dress, vec3(.17, .18, .2), step(C.coat, .006, y).oneMinus());   // the coat ends above the knee
  dress = dress.mul(folds).mul(max(max(front, hem), max(pocket, cuff)).mul(.6).oneMinus());
  const skin = pic.rgb.mul(1.35).add(.015), colour = mix(mix(skin, dress, cloth), vec3(.045, .04, .036), boots);
  n.colorNode = vec4(colour, 1); n.emissiveNode = readable(colour);
  made.set(key, n); return n;
}
