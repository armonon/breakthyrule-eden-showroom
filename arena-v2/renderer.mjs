import { arenaWorld as world } from "./world.mjs";
import * as T from "../assets/arena-v2/three.module.js";
export function createRenderer(canvas, settings) {
  if (!T)
    throw Error("The local Three.js renderer did not load. Reload to retry.");
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x15232a);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0x15232a, 0.012);
  const camera = new T.PerspectiveCamera(65, 1, 0.08, 160);
  camera.position.set(21, 18, 28);
  camera.lookAt(0, 0, -18);
  const ambient = new T.HemisphereLight(0xa0bed2, 0x3e3f2c, 1.8);
  scene.add(ambient);
  const moon = new T.DirectionalLight(0xbed9eb, 2.4);
  moon.position.set(-25, 40, 10);
  scene.add(moon);
  const geometries = new Set(),
    materials = new Set();
  function mat(color, extra = {}) {
    const m = new T.MeshStandardMaterial({ color, roughness: 0.92, ...extra });
    materials.add(m);
    return m;
  }
  const stone = mat("#aeb5a8"),
    roof = mat("#5b6f6a"),
    dark = mat("#243432"),
    brass = mat("#b39b62", { metalness: 0.6, roughness: 0.5 }),
    paper = mat("#f8dfa4", { emissive: "#dfac50", emissiveIntensity: 0.7 });
  const cube = new T.BoxGeometry(1, 1, 1),
    sphere = new T.SphereGeometry(1, 12, 8),
    cylinder = new T.CylinderGeometry(1, 1, 1, 8),
    cone = new T.ConeGeometry(1, 1, 6);
  [cube, sphere, cylinder, cone].forEach((g) => geometries.add(g));
  function mesh(g, m, x, y, z, sx = 1, sy = 1, sz = 1, parent = scene) {
    const obj = new T.Mesh(g, m);
    obj.position.set(x, y, z);
    obj.scale.set(sx, sy, sz);
    parent.add(obj);
    return obj;
  }
  mesh(cube, mat("#344c48"), 0, -0.16, -21, 74, 0.3, 84);
  // Shared physical boxes are drawn exactly. Decorative columns stay within their solid base.
  for (const b of world.boxes) {
    const site = world.landmarks.find((l) => l.id === b.site),
      m = site
        ? mat(site.color)
        : b.kind === "bridge"
          ? brass
          : b.kind === "stairs"
            ? roof
            : stone;
    mesh(
      cube,
      m,
      (b.minX + b.maxX) / 2,
      (b.minY + b.maxY) / 2,
      (b.minZ + b.maxZ) / 2,
      b.maxX - b.minX,
      b.maxY - b.minY,
      b.maxZ - b.minZ,
    );
    if (site) {
      for (const x of [site.x - site.w / 2 + 0.4, site.x + site.w / 2 - 0.4])
        for (const z of [site.z - site.d / 2 + 0.4, site.z + site.d / 2 - 0.4])
          mesh(cylinder, brass, x, site.h + 0.06, z, 0.22, 0.12, 0.22);
    }
  }
  // Repeated trees: one geometry, one material, no collision hidden by quality.
  const trunkMat = mat("#423e31"),
    leafMat = mat("#173f38");
  let seed = 732;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const trunks = new T.InstancedMesh(cylinder, trunkMat, 90),
    crowns = new T.InstancedMesh(cone, leafMat, 90);
  const dummy = new T.Object3D();
  for (let i = 0; i < 90; i++) {
    const edge = i % 2 === 0,
      x = edge
        ? (rand() > 0.5 ? 1 : -1) * (37 + rand() * 10)
        : -43 + rand() * 86,
      z = edge ? -64 + rand() * 87 : rand() > 0.5 ? 25 : -68,
      h = 5 + rand() * 7;
    dummy.position.set(x, h * 0.25, z);
    dummy.scale.set(0.18, h * 0.5, 0.18);
    dummy.rotation.set(0, rand() * 6, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.y = h * 0.65;
    dummy.scale.set(1.8 + rand(), h, 1.8 + rand());
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
  }
  scene.add(trunks, crowns);
  const pyramidGeo = new T.ConeGeometry(8, 10, 4);
  geometries.add(pyramidGeo);
  const pyramid = mesh(pyramidGeo, mat("#60736a"), 0, 5, -58);
  pyramid.rotation.y = Math.PI / 4;
  const gate = mesh(cube, brass, 0, 1.4, -53.2, 2.8, 2.8, 0.2),
    gateGlow = mesh(cube, paper, 0, 0.03, -53, 3, 0.04, 3);
  const bell = new T.Group();
  bell.position.copy(world.bell);
  scene.add(bell);
  mesh(cylinder, brass, 0, 1.35, 0, 0.45, 0.65, 0.45, bell);
  mesh(cube, stone, 0, 0.45, 0, 1, 0.9, 1, bell);
  const pages = new Map();
  for (const p of world.pages) {
    const group = new T.Group();
    group.position.set(p.x, p.y, p.z);
    scene.add(group);
    mesh(cylinder, dark, 0, 0.45, 0, 0.12, 0.9, 0.12, group);
    const sheet = mesh(cube, paper, 0, 1.2, 0, 0.42, 0.62, 0.06, group);
    pages.set(p.id, { group, sheet });
  }
  function avatar(color = "#d8cdb1", watcher = false) {
    const root = new T.Group(),
      body = new T.Group();
    root.add(body);
    const cloth = mat(color),
      skin = mat("#d6cdb7");
    const torso = mesh(cube, cloth, 0, 1.12, 0, 0.43, 0.65, 0.25, body);
    mesh(sphere, skin, 0, 1.65, 0, 0.17, 0.21, 0.17, body);
    const limbs = [];
    for (const side of [-1, 1]) {
      const arm = new T.Group();
      arm.position.set(side * 0.3, 1.4, 0);
      body.add(arm);
      mesh(cylinder, cloth, 0, -0.3, 0, 0.075, 0.6, 0.075, arm);
      const leg = new T.Group();
      leg.position.set(side * 0.13, 0.8, 0);
      body.add(leg);
      mesh(cylinder, cloth, 0, -0.37, 0, 0.09, 0.74, 0.09, leg);
      limbs.push(arm, leg);
    }
    if (watcher) {
      root.scale.set(1.25, 1.55, 1.25);
      torso.scale.y = 1.2;
    }
    scene.add(root);
    return { root, body, limbs, ownedMaterials: [cloth, skin] };
  }
  const watcher = avatar("#10191e", true),
    actors = new Map();
  watcher.root.visible = false;
  const raycaster = new T.Raycaster(),
    desired = new T.Vector3(),
    target = new T.Vector3(),
    look = new T.Vector3(),
    solidMeshes = scene.children.filter((o) => o.isMesh && o !== gateGlow);
  let disposed = false,
    lastNow = 0,
    frames = [],
    pulse = 0;
  function resize() {
    const ratio =
      settings.quality === "low"
        ? Math.min(devicePixelRatio, 1)
        : Math.min(devicePixelRatio, 1.6);
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  const eventAbort = new AbortController();
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      document.getElementById("error").textContent =
        "Graphics context lost. Reload to recover; your shared hunt continues on the server.";
      document.getElementById("welcome").hidden = false;
    },
    { signal: eventAbort.signal },
  );
  function animateAvatar(a, p, time, dt) {
    const before = a.root.position.distanceTo(new T.Vector3(p.x, p.y, p.z));
    a.root.position.lerp(new T.Vector3(p.x, p.y, p.z), Math.min(1, dt * 18));
    a.root.rotation.y = p.input?.yaw || 0;
    const walking = Math.hypot(p.input?.moveX || 0, p.input?.moveZ || 0) > 0.01;
    const crouch = p.height < 1.5;
    a.body.scale.y = crouch ? 0.65 : 1;
    if (p.mode === "ragdoll") {
      a.body.rotation.z = Math.sin(time * 7) * 0.5 + 1.1;
      a.body.rotation.x = Math.sin(time * 5) * 0.4;
      a.body.position.y = -0.35;
    } else {
      a.body.rotation.set(0, 0, 0);
      a.body.position.y = walking ? Math.sin(time * 14) * 0.025 : 0;
    }
    a.limbs.forEach((l, i) => {
      l.rotation.x = walking
        ? Math.sin(time * (p.input?.sprint ? 15 : 10) + (i < 2 ? 0 : Math.PI)) *
          0.65 *
          (i % 2 === 0 ? -1 : 1)
        : Math.sin(time * 1.8 + i) * 0.03;
      if (p.mode === "hang") l.rotation.x = i % 2 === 0 ? -Math.PI : 0.3;
      if (p.mode === "ragdoll") l.rotation.x = Math.sin(time * 7 + i) * 1.1;
    });
    return before;
  }
  function render(snapshot, selfId, input, dt, active) {
    if (disposed) return;
    const now = performance.now() / 1000;
    if (lastNow) frames.push((now - lastNow) * 1000);
    lastNow = now;
    if (frames.length > 600) frames.shift();
    pulse = Math.max(0, pulse - dt * 3);
    const time = snapshot?.time || now;
    const phase = snapshot?.phase || "exploration";
    if (snapshot) {
      const collected = snapshot.collected || snapshot.pages || [];
      for (const [id, { group, sheet }] of pages) {
        group.visible = !collected.includes(id);
        sheet.rotation.y = time * 0.5;
      }
      gate.visible = collected.length < 8;
      gateGlow.visible = collected.length === 8;
      watcher.root.visible = phase === "hunt";
      if (snapshot.watcher) {
        const w = snapshot.watcher;
        watcher.root.position.lerp(
          new T.Vector3(w.x, w.y, w.z),
          Math.min(1, dt * 12),
        );
        watcher.root.rotation.y = Math.sin(time * 0.5) * 0.1;
      }
      const liveIds = new Set(snapshot.players.map((p) => p.id));
      for (const [id, a] of actors)
        if (!liveIds.has(id)) {
          a.root.removeFromParent();
          for (const m of a.ownedMaterials) {
            m.dispose();
            materials.delete(m);
          }
          actors.delete(id);
        }
      for (const p of snapshot.players) {
        let a = actors.get(p.id);
        if (!a) {
          a = avatar(p.id === selfId ? "#c1cbb8" : "#b79b75");
          a.root.position.set(p.x, p.y, p.z);
          actors.set(p.id, a);
        }
        animateAvatar(a, p, time, dt);
        a.root.visible =
          p.status === "active" &&
          !(
            p.id === selfId &&
            settings.view === "first" &&
            p.mode !== "ragdoll"
          );
      }
      const self = snapshot.players.find((p) => p.id === selfId),
        follow =
          self?.status === "active"
            ? self
            : snapshot.players.find((p) => p.status === "active") || self;
      if (follow && active) {
        const first = settings.view === "first" && follow.mode !== "ragdoll";
        const y = follow.height < 1.5 ? 0.8 : 1.5;
        target.set(follow.x, follow.y + y, follow.z);
        const bob =
          settings.motion &&
          Math.hypot(follow.input?.moveX || 0, follow.input?.moveZ || 0) > 0.1
            ? Math.sin(time * 12) * 0.025
            : 0;
        target.y += bob;
        const aim = new T.Vector3(
          Math.sin(input.yaw) * Math.cos(input.pitch),
          Math.sin(input.pitch),
          Math.cos(input.yaw) * Math.cos(input.pitch),
        );
        look.copy(target).addScaledVector(aim, 10);
        if (first) desired.copy(target);
        else {
          desired.copy(target).addScaledVector(aim, -4.8);
          desired.y += 1;
          const offset = desired.clone().sub(target),
            len = offset.length();
          raycaster.set(target, offset.normalize());
          raycaster.far = len;
          const hit = raycaster.intersectObjects(solidMeshes, false)[0];
          if (hit)
            desired
              .copy(target)
              .addScaledVector(offset, Math.max(0.15, hit.distance - 0.2));
        }
        camera.position.lerp(desired, first ? 1 : Math.min(1, dt * 18));
        camera.lookAt(look);
        const fov = input.aiming
          ? 52
          : follow.input?.sprint && settings.motion
            ? 70
            : 65;
        if (Math.abs(camera.fov - fov) > 0.1) {
          camera.fov += Math.min(1, dt * 10) * (fov - camera.fov);
          camera.updateProjectionMatrix();
        }
      }
    }
    // Five-second atmosphere transition; visual darkness never starts the hunt.
    const night = active ? Math.min(1, (snapshot?.time || 0) / 5) : 0.7;
    scene.fog.color.setRGB(
      0.12 - night * 0.04,
      0.18 - night * 0.045,
      0.2 - night * 0.03,
    );
    renderer.setClearColor(scene.fog.color);
    ambient.intensity = 1.8 - night * 0.5;
    moon.intensity = 2.4 + pulse * 3;
    renderer.render(scene, camera);
  }
  return {
    render,
    resize,
    flash() {
      pulse = 1;
    },
    metrics() {
      const a = [...frames].sort((a, b) => a - b);
      return {
        p50: a[Math.floor(a.length * 0.5)] || 0,
        p99: a[Math.floor(a.length * 0.99)] || 0,
        calls: renderer.info.render.calls,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      };
    },
    dispose() {
      disposed = true;
      eventAbort.abort();
      window.removeEventListener("resize", resize);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      scene.clear();
    },
  };
}
