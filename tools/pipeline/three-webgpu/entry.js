// Entry of assets/three.webgpu.min.js (built by tools/pipeline/build-three-webgpu-bundle.mjs). See that script.
import * as WEBGPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { WebGLRenderer, ShaderChunk, ShaderLib, UniformsLib, UniformsUtils, WebGLCubeRenderTarget, WebGLUtils } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { installMaterialCompat, adaptRenderer, edenTSL } from './compat.js';
let ktx2 = null;
class ShowroomGLTFLoader extends GLTFLoader {
  constructor(manager) { super(manager); this.setMeshoptDecoder(MeshoptDecoder); if (ktx2) this.setKTX2Loader(ktx2); }
}
window.THREE = Object.assign({}, WEBGPU, { WebGLRenderer, ShaderChunk, ShaderLib, UniformsLib, UniformsUtils, WebGLCubeRenderTarget, WebGLUtils });
window.THREE_TSL = TSL;
window.THREE_WEBGPU_BUNDLE = true;
window.ShowroomGLTFLoader = ShowroomGLTFLoader;
window.ShowroomBufferGeometryUtils = BufferGeometryUtils;
// A WebGPURenderer must be initialised (await renderer.init()) before this is called.
window.showroomEnableKTX2 = renderer => { if (!ktx2) ktx2 = new KTX2Loader().setTranscoderPath('/assets/basis/').setWorkerLimit(2).detectSupport(renderer); return ktx2; };
installMaterialCompat(window.THREE, TSL); // on the plain copy: it swaps in ShaderMaterial classes that remember where they were made
window.edenAdaptWebGPURenderer = renderer => adaptRenderer(renderer, WEBGPU);
import { createEdenPostWebGPU } from './eden-post.js';
window.createEdenPostWebGPU = (renderer, scene, camera, options) => createEdenPostWebGPU(WEBGPU, renderer, scene, camera, options);
window.edenTSL = L => edenTSL(WEBGPU, L || TSL);
