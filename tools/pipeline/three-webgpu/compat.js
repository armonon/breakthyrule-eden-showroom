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
const skipped = new Set(), noop = () => {};
export function note(message) {
  if (skipped.has(message)) return;
  skipped.add(message); (window.edenWebGPUSkipped ??= []).push(message); console.info('[webgpu] ' + message);
}
// Where in the game a material was made (or patched): the first stack frame outside this bundle, as file:line.
function origin() {
  const lines = (new Error().stack || '').split('\n');
  for (const line of lines) { const m = line.match(/\/([\w.-]+\.js)(?:\?[^:]*)?:(\d+):\d+\)?$/); if (m && !/three\.webgpu\.min\.js/.test(m[1])) return m[1] + ':' + m[2]; }
  return '?';
}
const describe = m => `${m.type}${m.name ? ' "' + m.name + '"' : ''} from ${m.edenOrigin || '?'}`;
export function installMaterialCompat(W, TSL) {
  // Record where GLSL materials are made and where onBeforeCompile patches are attached (this bundle only).
  for (const name of ['ShaderMaterial', 'RawShaderMaterial']) {
    const Base = W[name];
    W[name] = class extends Base { constructor(parameters) { super(parameters); this.edenOrigin = origin(); } };
  }
  Object.defineProperty(W.Material.prototype, 'onBeforeCompile', { configurable: true,
    get() { return this._edenOnBeforeCompile || noop; },
    set(fn) { this._edenOnBeforeCompile = fn; if (fn && fn !== noop) this.edenOrigin = origin(); } });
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
      if (!node) { node = new W.NodeMaterial(); node.maskNode = TSL.bool(false); node.colorWrite = false; node.depthWrite = false; node.transparent = true; blank.set(material, node); } // every fragment discarded
      return node;
    }
    const node = from.call(this, material);
    if (node && typeof material.edenNodePatch === 'function') {
      try { material.edenNodePatch(node, TSL, W); } catch (error) { console.warn('[webgpu] patch failed for ' + describe(material), error); }
    } else if (node && material._edenOnBeforeCompile && material._edenOnBeforeCompile !== noop) {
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
// Small helpers for the game's TSL ports (window.edenTSL(TSL)):
//   u(holder)       a uniform node that follows a GLSL-style uniform object ({value}) every render
//   tex(holder, uv) a texture node that follows {value: texture|null} (a black pixel while null)
//   fromDisplay(c)  colour the GLSL wrote straight to the screen (display-referred, no tone mapping) turned into the
//                   linear light the WebGPU output pass expects (approximate inverse of sRGB + AgX at exposure 1.5)
export function edenTSL(W, L) {
  const black = new W.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  return {
    u: holder => L.uniform(holder.value).onRenderUpdate(() => holder.value),
    tex: (holder, uv) => L.texture(holder.value || black, uv).onRenderUpdate(() => holder.value || black),
    fromDisplay: c => { const l = L.pow(L.max(c, 0), 2.2); return l.mul(l.mul(.6).add(1)).div(1.5); }
  };
}
