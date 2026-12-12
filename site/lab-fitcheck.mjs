// Fit check for the Garment Lab's fitting room: finds where the body shows through the garment.
// Renders the stage from several angles with flat colours (garment red, body green), once as is and once with the body
// pushed `margin` metres away from the camera in depth only. A pixel that is body in the first and garment in the
// second is body less than `margin` in front of the garment: a poke-through. Distant overlaps (a neck in front of the
// back of a collar, an arm in front of the torso) stay body in both and are not counted.
// Usage in the browser console on /lab: (await import('/site/lab-fitcheck.mjs')).clipCheck(btrMake.room)
export async function clipCheck(room, { views = 8, top = true, margin = .04, size = [360, 480], images = false, clothSide = 'outer', neutral = null } = {}) {
  const T = window.THREE, d = room.debug(), { renderer, scene, camera, turn, cloth } = d;
  if (!cloth) return { error: 'No garment on the stage.' };
  const [W, H] = size, target = new T.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4); target.texture.colorSpace = T.SRGBColorSpace;
  const saved = new Map(), push = { value: 0 };
  const bodyMat = (old, geo) => {
    const m = new T.MeshBasicMaterial({ color: 0x00ff00, side: old.side });
    m.onBeforeCompile = sh => {
      sh.uniforms.labPush = push;
      let v = sh.vertexShader;
      const key = old.customProgramCacheKey?.(), hides = key === 'lab-hair-hide' || key === 'lab-worn-cut';
      if (geo.attributes.labHide && hides) {
        v = 'attribute float labHide;\nvarying float vLabHide;\n' + v.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLabHide = labHide;');
        sh.fragmentShader = 'varying float vLabHide;\n' + sh.fragmentShader.replace('void main() {', `void main() {\nif (vLabHide > ${key === 'lab-worn-cut' ? '.5' : '.01'}) discard;`);
      } else if (geo.attributes.labHide) {
        // As the fitting room draws it: covered skin sinks 2.5 cm; labHide 2 (an ear under a hood) is cut out.
        v = 'attribute float labHide;\nvarying float vLabHide;\n' + v.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLabHide = labHide;\ntransformed -= normalize(objectNormal) * min(labHide, 1.0) * .025;');
        sh.fragmentShader = 'varying float vLabHide;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (vLabHide > 1.02) discard;');
      }
      // beginnormal is not in MeshBasicMaterial by default when unlit; make sure objectNormal exists.
      if (!/beginnormal_vertex/.test(v)) v = v.replace('#include <begin_vertex>', '#include <beginnormal_vertex>\n#include <begin_vertex>');
      v = 'uniform float labPush;\n' + v.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 pushed = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - labPush, 1.0); gl_Position.z = pushed.z / pushed.w * gl_Position.w; }');
      sh.vertexShader = v;
    };
    m.customProgramCacheKey = () => 'fitcheck-body-' + !!geo.attributes.labHide + (old.customProgramCacheKey?.() || '');
    return m;
  };
  // Which face of each pattern piece is its outside: panels are wound either way, so decide per draw group (piece) by
  // whether its normals point away from the body's vertical centre line. Only body in front of an outer face counts.
  const g = cloth.geometry, pos = g.attributes.position.array, nrm = g.attributes.normal.array, idx = g.index.array, outSign = new Float32Array(pos.length / 3);
  const bb = d.body?.box || box, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2;
  for (const grp of g.groups.length ? g.groups : [{ start: 0, count: idx.length }]) {
    let sum = 0; const verts = new Set(); for (let i = grp.start; i < grp.start + grp.count; i++) verts.add(idx[i]);
    for (const v of verts) sum += nrm[v * 3] * (pos[v * 3] - cx) + nrm[v * 3 + 1] * (pos[v * 3 + 1] - cy);
    for (const v of verts) outSign[v] = sum >= 0 ? 1 : -1;
  }
  g.setAttribute('labOut', new T.BufferAttribute(outSign, 1));
  const clothMat = new T.MeshBasicMaterial({ color: 0xff0000, side: T.DoubleSide });
  if (clothSide === 'outer') clothMat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float labOut;\nvarying float vOut;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOut = labOut;');
    sh.fragmentShader = 'varying float vOut;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif ((gl_FrontFacing ? 1.0 : -1.0) * vOut < 0.0) { gl_FragColor = vec4(0.0, 0.0, 1.0, 1.0); return; }');
  };
  const bg = scene.background;
  const camPos = camera.position.clone(), camQuat = camera.quaternion.clone(), aspect = camera.aspect, yaw = turn.rotation.z;
  const box = new T.Box3().setFromObject(cloth), centre = box.getCenter(new T.Vector3()), radius = box.getSize(new T.Vector3()).length() * 1.7;
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const place = a => { turn.rotation.z = yaw + a.yaw; turn.updateMatrixWorld(true); camera.position.set(centre.x, centre.y - radius * Math.cos(a.pitch), centre.z + radius * Math.sin(a.pitch)); camera.up.set(0, 0, 1); camera.lookAt(centre); };
  const read = () => { renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, W, H, px); renderer.setRenderTarget(null); return px.slice(); };
  const angles = [...Array(views).keys()].map(i => ({ yaw: i / views * Math.PI * 2, pitch: .08 })).concat(top ? [{ yaw: 0, pitch: 1.2 }] : []);
  // Normal renders first (for the overlay pictures), then the flat-colour passes.
  const shots = [];
  if (images) for (const a of angles) { place(a); shots.push(read()); }
  turn.traverse(n => {
    if (!n.isMesh || !n.visible) return;
    saved.set(n, n.material);
    if (neutral && neutral.test(n.material?.name || '')) { n.material = new T.MeshBasicMaterial({ color: 0x0000ff }); return; }
    if (n.userData.labWorn) { n.material = new T.MeshBasicMaterial({ color: 0x0000ff }); return; } // the starter top over legwear: correct layering, not counted
    n.material = n === cloth ? (Array.isArray(n.material) ? n.material.map(() => clothMat) : clothMat) : bodyMat(Array.isArray(n.material) ? n.material[0] : n.material, n.geometry);
  });
  scene.background = new T.Color(0x000000);
  const results = [];
  for (const a of angles) {
    place(a);
    push.value = 0; const near = read(); push.value = margin; const far = read();
    let clips = 0, garment = 0; const mask = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) {
      const g1 = near[i * 4 + 1] > 128 && near[i * 4] < 128, r2 = far[i * 4] > 128 && far[i * 4 + 1] < 128;
      if (near[i * 4] > 128 || r2) garment++;
      if (g1 && r2) { clips++; mask[i] = 1; }
    }
    results.push({ yaw: Math.round(a.yaw * 180 / Math.PI), pitch: Math.round(a.pitch * 180 / Math.PI), clips, garment, share: garment ? +(clips / garment * 100).toFixed(2) : 0, mask });
  }
  // Restore the stage.
  for (const [n, m] of saved) { if (Array.isArray(n.material)) { } n.material = m; }
  scene.background = bg; turn.rotation.z = yaw; camera.position.copy(camPos); camera.quaternion.copy(camQuat); camera.aspect = aspect; camera.updateProjectionMatrix(); target.dispose(); clothMat.dispose(); g.deleteAttribute('labOut');
  // Overlay pictures: the normal render with clipping pixels painted magenta (rows are bottom-up in WebGL).
  const pictures = shots.map((img, k) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d'), out = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const src = ((H - 1 - y) * W + x) * 4, dst = (y * W + x) * 4, hit = results[k].mask[(H - 1 - y) * W + x];
      out.data[dst] = hit ? 255 : img[src]; out.data[dst + 1] = hit ? 0 : img[src + 1]; out.data[dst + 2] = hit ? 255 : img[src + 2]; out.data[dst + 3] = 255; }
    ctx.putImageData(out, 0, 0); return c.toDataURL('image/png');
  });
  return { margin, views: results.map(({ mask, ...r }) => r), total: results.reduce((n, r) => n + r.clips, 0), pictures, size: [W, H] };
}
