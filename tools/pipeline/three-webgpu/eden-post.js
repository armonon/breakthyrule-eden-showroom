// Eden's post-processing on WebGPURenderer (opt-in path; the WebGL chain is eden-post.js, untouched). eden-post.js
// hands over to this when its renderer is a WebGPURenderer, and this returns the same API.
// Ported so far, with three's RenderPipeline and TSL: scene pass (optionally multisampled), bloom on highlights,
// tone mapping + sRGB (the renderer's AgX and exposure), the warm grade (warmth, saturation, contrast, vignette), and
// FXAA in place of the temporal filter. Not ported yet (docs/WEBGPU-PORT.md): ambient occlusion, light shafts, lens
// flare and glare, eye adaptation, haze, cloud shadows, wet ground, depth of field, motion blur, the body-camera
// sensor (lens bend, chroma, noise, blocks, flash clip, jolt), the weapon overlay pass and the visual styles.
import { pass, renderOutput, uniform, vec3, vec4, float, dot, mix, screenUV, smoothstep, length } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';

export function createEdenPostWebGPU(W, renderer, scene, camera, { enabled = true } = {}) {
  const settings = { enabled, ao: .8, bloom: .26, bloomThreshold: .9, warmth: .025, saturation: 1.06, vignette: .22, contrast: .12, samples: 0, taa: true,
    exposure: 1, haze: .3, clouds: 0, wet: 0, dof: 0, motionBlur: 0, lens: 0, chroma: 0, air: 0, grade: 0, cones: 0, flare: .8, rays: .7, glare: .9, style: 0 };
  const pipeline = new W.RenderPipeline(renderer);
  pipeline.outputColorTransform = false; // tone mapping and sRGB happen in the chain, before the display-space grade
  const scenePass = pass(scene, camera);
  const color = scenePass.getTextureNode('output');
  const bloomPass = bloom(color, settings.bloom * 2.2, .45, settings.bloomThreshold);
  const u = { warmth: uniform(settings.warmth), saturation: uniform(settings.saturation), contrast: uniform(settings.contrast), vignette: uniform(settings.vignette), bloomOn: uniform(1) };
  const hdr = color.add(bloomPass.mul(u.bloomOn));
  const display = renderOutput(hdr); // renderer.toneMapping / toneMappingExposure, then sRGB
  let c = display.rgb;
  const luma = dot(c, vec3(.2126, .7152, .0722));
  c = mix(vec3(luma), c, u.saturation);
  c = c.add(vec3(u.warmth, u.warmth.mul(.35), u.warmth.negate()));
  c = mix(c, c.mul(c).mul(float(3).sub(c.mul(2))), u.contrast); // gentle S-curve
  const edge = length(screenUV.sub(.5)).mul(1.41);
  c = c.mul(float(1).sub(smoothstep(.45, 1.1, edge).mul(u.vignette)));
  const graded = vec4(c.clamp(0, 1), display.a);
  const withAA = fxaa(graded);
  let chain = '';
  function rebuild() {
    const key = [settings.taa ? 1 : 0].join();
    if (key === chain) return; chain = key;
    pipeline.outputNode = settings.taa ? withAA : graded; pipeline.needsUpdate = true;
  }
  let samples = -1;
  function apply() {
    const s = settings.samples | 0; if (s !== samples) { samples = s; scenePass.renderTarget.samples = s; scenePass.renderTarget.dispose(); }
    bloomPass.strength.value = settings.bloom * 2.2; bloomPass.threshold.value = settings.bloomThreshold; u.bloomOn.value = settings.bloom > 0 ? 1 : 0;
    u.warmth.value = settings.warmth; u.saturation.value = settings.saturation; u.contrast.value = settings.contrast; u.vignette.value = settings.vignette;
    rebuild();
  }
  apply();
  let disposed = false;
  function render() {
    if (disposed) return;
    if (!settings.enabled) { renderer.info.autoReset = true; renderer.render(scene, camera); return; }
    renderer.info.autoReset = false; renderer.info.reset();
    pipeline.render();
  }
  return {
    render, webgpu: true,
    dispose() { if (disposed) return; disposed = true; pipeline.dispose?.(); scenePass.dispose?.(); bloomPass.dispose?.(); },
    settling: () => false,
    set(next = {}) { Object.assign(settings, next); apply(); },
    setLights() {}, setOverlay() {}, get overlays() { return false; },
    cut() {}, flash() {}, jolt() {}, bend: () => 0, overlayMask: () => null, exposureState: () => null, night: () => 0,
    inspect: () => ({ ...settings, webgpu: true, backend: renderer.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2' }),
    bench(n = 60) { const t0 = performance.now(); for (let i = 0; i < n; i++) render(); return +((performance.now() - t0) / n).toFixed(2); },
    profile() { render(); return { calls: renderer.info.render.calls, ktris: Math.round(renderer.info.render.triangles / 1e3), rows: [] }; },
    debug() {}
  };
}
