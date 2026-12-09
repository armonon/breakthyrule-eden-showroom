// Eden's post-processing on WebGPURenderer (opt-in path; the WebGL chain is eden-post.js, untouched). eden-post.js
// hands over to this when its renderer is a WebGPURenderer, and this returns the same API.
// Ported so far (TSL): scene pass (4x MSAA in place of the temporal filter), bloom on highlights, the warm grade
// (warmth, saturation, contrast, vignette, done in linear light here). The chain is drawn as one full-screen quad
// through renderer.render, so the renderer's own output pass applies tone mapping (AgX, exposure) and sRGB, and
// anything drawn on the canvas afterwards (the weapon in hand, autoClear off) lands on top of the frame: three's
// RenderPipeline writes straight to the canvas, and the next canvas render would overwrite it. Not ported yet (docs/WEBGPU-PORT.md): ambient occlusion, light shafts, lens
// flare and glare, eye adaptation, haze, cloud shadows, wet ground, depth of field, motion blur, the body-camera
// sensor (lens bend, chroma, noise, blocks, flash clip, jolt), the weapon overlay pass and the visual styles.
import { pass, uniform, vec3, vec4, float, dot, mix, screenUV, smoothstep, length, max } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

export function createEdenPostWebGPU(W, renderer, scene, camera, { enabled = true } = {}) {
  const settings = { enabled, ao: .8, bloom: .26, bloomThreshold: .9, warmth: .025, saturation: 1.06, vignette: .22, contrast: .12, samples: 0, taa: true,
    exposure: 1, haze: .3, clouds: 0, wet: 0, dof: 0, motionBlur: 0, lens: 0, chroma: 0, air: 0, grade: 0, cones: 0, flare: .8, rays: .7, glare: .9, style: 0 };
  const scenePass = pass(scene, camera, { samples: 4 });
  const color = scenePass.getTextureNode('output');
  // The WebGL chain thresholds display-referred colour at .9; here the input is linear HDR before AgX at exposure 1.5.
  const bloomPass = bloom(color, settings.bloom, .45, 1.4);
  const u = { warmth: uniform(settings.warmth), saturation: uniform(settings.saturation), contrast: uniform(settings.contrast), vignette: uniform(settings.vignette), bloomOn: uniform(1) };
  let c = color.rgb.add(bloomPass.rgb.mul(u.bloomOn));
  const luma = dot(c, vec3(.2126, .7152, .0722));
  c = max(mix(vec3(luma), c, u.saturation), 0);
  c = c.mul(vec3(u.warmth.mul(1.6).add(1), u.warmth.mul(.5).add(1), u.warmth.mul(-1.6).add(1)));
  // contrast around a mid grey of .18, in log-ish space (pow), so highlights stay for the tone mapper
  c = c.div(.18).pow(u.contrast.mul(.8).add(1)).mul(.18);
  const edge = length(screenUV.sub(.5)).mul(1.41);
  c = c.mul(float(1).sub(smoothstep(.45, 1.1, edge).mul(u.vignette)));
  const material = new W.NodeMaterial(); material.name = 'Eden post (WebGPU)';
  material.fragmentNode = vec4(c, color.a); material.depthTest = false; material.depthWrite = false;
  const quad = new W.QuadMesh(material);
  function apply() {
    bloomPass.strength.value = settings.bloom; u.bloomOn.value = settings.bloom > 0 ? 1 : 0;
    u.warmth.value = settings.warmth; u.saturation.value = settings.saturation; u.contrast.value = settings.contrast; u.vignette.value = settings.vignette;
  }
  apply();
  let disposed = false;
  function render() {
    if (disposed) return;
    if (!settings.enabled) { renderer.info.autoReset = true; renderer.render(scene, camera); return; }
    renderer.info.autoReset = false; renderer.info.reset();
    quad.render(renderer);
  }
  return {
    render, webgpu: true,
    dispose() { if (disposed) return; disposed = true; material.dispose(); scenePass.dispose?.(); bloomPass.dispose?.(); },
    settling: () => false,
    set(next = {}) { Object.assign(settings, next); apply(); },
    setLights() {}, setOverlay() {}, get overlays() { return false; },
    cut() {}, flash() {}, jolt() {}, bend: () => 0, overlayMask: () => null, exposureState: () => null, night: () => 0,
    inspect: () => ({ ...settings, webgpu: true, backend: renderer.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2' }),
    // Development aid: average ms per frame for n full renders, GPU-finished (async: WebGPU has no glFinish).
    async bench(n = 60) {
      const done = () => renderer.backend?.device ? renderer.backend.device.queue.onSubmittedWorkDone() : (renderer.backend?.gl?.finish(), Promise.resolve());
      // passes re-render once per frame id, which only the renderer's own rAF advances: step it per render here
      const frame = () => { renderer._nodes?.nodeFrame?.update(); render(); };
      frame(); await done(); const t0 = performance.now(); for (let i = 0; i < n; i++) frame(); await done(); return +((performance.now() - t0) / n).toFixed(2);
    },
    profile() { render(); return { calls: renderer.info.render.calls, ktris: Math.round(renderer.info.render.triangles / 1e3), rows: [] }; },
    debug() {}
  };
}
