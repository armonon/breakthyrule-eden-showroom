// WebGPU compatibility for the classic-script game (only in assets/three.webgpu.min.js, never on the default WebGL path).
//
// 1. GLSL can't run on WebGPURenderer. Its node library turns each material into a node material when it first
//    builds it; this hook lets the game's own code take part:
//    - material.edenNodeMaterial = () => NodeMaterial   a TSL port of a ShaderMaterial (used instead of it)
//    - material.edenNodePatch = (nodeMaterial, TSL) => {} a TSL port of an onBeforeCompile patch, applied to the node
//      version of a built-in material (MeshStandardMaterial etc.)
//    - a ShaderMaterial with no port draws nothing (no colour, no depth) instead of the renderer's error and a white
//      mesh; an onBeforeCompile with no port is simply not run (the plain built-in material shows).
//    Every skip is listed once in window.edenWebGPUSkipped (and console.info), so docs/WEBGPU-PORT.md can be checked.
// 2. adaptRenderer gives a WebGPURenderer the few WebGLRenderer members the game reads (capabilities, properties,
//    a synchronous readRenderTargetPixels that throws, as callers already catch).
const skipped = new Set();
export function note(message) {
  if (skipped.has(message)) return;
  skipped.add(message); (window.edenWebGPUSkipped ??= []).push(message); console.info('[webgpu] ' + message);
}
const describe = m => `${m.type}${m.name ? ' "' + m.name + '"' : ''}`;
export function installMaterialCompat(W, TSL) {
  const base = Object.getPrototypeOf(W.StandardNodeLibrary.prototype), from = base.fromMaterial;
  const ported = new WeakMap(), blank = new WeakMap();
  const copy = (src, dst) => { for (const k of ['side', 'transparent', 'opacity', 'blending', 'depthTest', 'depthWrite', 'alphaTest', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'toneMapped', 'fog', 'name']) if (k in src && src[k] !== undefined) dst[k] = src[k]; };
  base.fromMaterial = function (material) {
    if (material.isNodeMaterial) return material;
    if (typeof material.edenNodeMaterial === 'function') {
      let node = ported.get(material);
      if (!node) {
        try { node = material.edenNodeMaterial(W, TSL); copy(material, node); ported.set(material, node); }
        catch (error) { console.warn('[webgpu] port failed for ' + describe(material), error); node = null; }
      }
      if (node) { node.visible = material.visible; return node; }
    }
    if (material.isShaderMaterial) {
      note('GLSL material drawn as nothing: ' + describe(material) + (material.edenPort ? ' (' + material.edenPort + ')' : ''));
      let node = blank.get(material);
      if (!node) { node = new W.NodeMaterial(); node.colorWrite = false; node.depthWrite = false; node.transparent = true; blank.set(material, node); }
      return node;
    }
    const node = from.call(this, material);
    if (node && typeof material.edenNodePatch === 'function') {
      try { material.edenNodePatch(node, TSL, W); } catch (error) { console.warn('[webgpu] patch failed for ' + describe(material), error); }
    } else if (node && material.onBeforeCompile && material.onBeforeCompile !== W.Material.prototype.onBeforeCompile) {
      note('onBeforeCompile not run: ' + describe(material) + (material.edenPort ? ' (' + material.edenPort + ')' : ''));
    }
    return node;
  };
}
export function adaptRenderer(renderer, W) {
  const device = renderer.backend?.device, limits = device?.limits;
  let maxTextureSize = limits?.maxTextureDimension2D || 8192;
  if (!renderer.capabilities) renderer.capabilities = {
    isWebGL2: true, precision: 'highp', logarithmicDepthBuffer: false,
    get maxTextureSize() { return maxTextureSize; }, set maxTextureSize(v) { maxTextureSize = v; },
    getMaxAnisotropy: () => renderer.getMaxAnisotropy?.() || 16,
    maxSamples: 4
  };
  // Code that asks whether a texture is on the GPU yet: WebGPURenderer keeps that elsewhere; claim it is, so warm-up
  // loops skip straight on (initTexture is still called by the ones that don't ask).
  if (!renderer.properties) renderer.properties = { get: () => ({ __webglInit: true }) };
  if (!renderer.readRenderTargetPixels) renderer.readRenderTargetPixels = () => { throw new Error('WebGPU: use readRenderTargetPixelsAsync'); };
  renderer.isEdenWebGPU = true;
  return renderer;
}
