// Light that is painted, not computed: a soft additive pool lying on the ground. Used for the police beacons and the
// searchlights, which come and go mid-game. A real light would change the scene's light list (every material is
// rebuilt: a hitch) and cost every pixel for as long as it exists; a pool costs one small transparent draw while it
// shows, and fades in and out by its opacity.
import * as THREE from 'three/webgpu';

let soft = null;
// A round falloff: full in the middle, gone at the rim.
export function glowTexture() {
  if (soft) return soft;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.7)'); r.addColorStop(.7, 'rgba(255,255,255,.22)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  soft = new THREE.CanvasTexture(c); soft.colorSpace = THREE.SRGBColorSpace; return soft;
}
const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
// A pool of light on the ground (x/z scaled to its size), hidden until its opacity is above zero.
export function groundGlow(color, { renderOrder = 2 } = {}) {
  const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ color, map: glowTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, fog: false }));
  m.renderOrder = renderOrder; m.visible = false; m.frustumCulled = true; return m;
}
// Set a pool's strength (0 hides it, so a dark pool is never drawn).
export function setGlow(m, opacity) { m.material.opacity = opacity; m.visible = opacity > .004; }
