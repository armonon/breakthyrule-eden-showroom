// hy 3D inspection. Loaded only when a customer asks for it, so browsing and checkout never wait on three.js.
// Drag to turn, scroll or pinch to zoom, arrow keys to turn, Escape or the Close button to leave.
import * as THREE from '/vendor/three/three.module.js';
import { GLTFLoader } from '/vendor/three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '/vendor/three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from '/vendor/three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from '/vendor/three/addons/environments/RoomEnvironment.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export async function open(host, url, { label = '3D model', onClose } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `${label}. Drag or use the arrow keys to turn it; scroll to zoom.`); canvas.tabIndex = 0;
  host.replaceChildren(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(-2, 3, 2); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffffff', 1); rim.position.set(1, 2, -3); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(22, 1, 0.01, 50);
  const controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.enablePan = false; controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.2;
  controls.listenToKeyEvents(canvas);
  canvas.addEventListener('pointerdown', () => { controls.autoRotate = false; }, { once: true });

  const gltf = await loader.loadAsync(url), model = gltf.scene;
  model.traverse(n => { if (n.isMesh) for (const m of [].concat(n.material)) { m.side = THREE.DoubleSide; if (m.color && m.color.getHSL({}).l < 0.08) m.envMapIntensity = 1.6; } });
  scene.add(model);
  const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  const radius = size.length() / 2, distance = radius / Math.sin(THREE.MathUtils.degToRad(11));
  controls.target.copy(center); camera.position.copy(center).add(new THREE.Vector3(0, radius * 0.15, distance)); controls.minDistance = distance * 0.35; controls.maxDistance = distance * 1.6;

  const resize = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const observer = new ResizeObserver(resize); observer.observe(host); resize();
  let frame = 0, running = true;
  const tick = () => { if (!running) return; frame = requestAnimationFrame(tick); controls.update(); renderer.render(scene, camera); };
  tick(); canvas.focus({ preventScroll: true });
  const close = () => {
    running = false; cancelAnimationFrame(frame); observer.disconnect(); controls.dispose();
    model.traverse(n => { if (n.isMesh) { n.geometry.dispose(); for (const m of [].concat(n.material)) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } } });
    scene.environment.dispose(); pmrem.dispose(); renderer.dispose(); host.replaceChildren(); onClose?.();
  };
  canvas.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  return close;
}
