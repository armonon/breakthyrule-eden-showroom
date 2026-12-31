// BREAKLINE part: the air of a map at night (docs/breakline/8-realism-plan.md, phase 4). Three cheap things, no lights:
//   mist    a low ground mist folded into three.js's own fog: every built-in material's fog chunk also takes a mist
//           that is thick near the ground and thins with height, integrated along the view ray (so a long look down
//           the street gathers more of it than a look at the wall beside you) and stirred slowly. Its settings are one
//           shared uniform (MIST), zero unless a map turns it on, so the other maps and pages draw exactly as before.
//   shafts  the light of each strong lamp falling through the mist: a soft cone under it, drawn additively, fading at
//           its rim, towards the ground and close to the eye. All lamps in one draw.
//   motes   dust drifting in those cones (desktop only). One draw.
//   probes  the light in the air where a body stands (bl-ten wave 2): a small picture of baked light probes (Form's
//           bakeProbes: a grid in plan at two heights) that every lit, fogged material adds to its ambient light, so
//           fighters, guns on the floor and loose props take the warm pool of the lamp they stand under and the colour
//           of the neon they pass, with no lights. One texture fetch pair; off (zero gain) unless a map sets it.
//           A material that has its own baked light defines NO_PROBE.
// The mist must be in the fog chunks before the first shader is compiled, so this file patches them when it is first
// imported (map-nuapple.js imports it, and main.js imports the maps before it builds anything).
// Node imports the maps for tests (no page, no three): then there is nothing to patch.
const THREE = globalThis.THREE;
// x density, y the height it is thickest at, z how fast it thins (m), w the most it can cover. Shared by every material.
const MIST = new Float32Array(4);
// x time, y z w its colour (output space: the fog is applied after tone mapping).
const MIST2 = new Float32Array(4);

// Probes: x z of the grid's corner and 1 / its size in metres; how much of the scene's own ambient stays, the probes'
// gain, the lower layer's height and 1 / the step to the upper one.
const PROBE_BOX = new Float32Array(4), PROBE_K = new Float32Array(4);
let PROBE = null, probeData = null;
function probeTexture() {
  if (PROBE || !THREE) return PROBE;
  PROBE = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255, 0, 0, 0, 255]), 1, 2); PROBE.colorSpace = THREE.SRGBColorSpace; PROBE.magFilter = PROBE.minFilter = THREE.LinearFilter; PROBE.needsUpdate = true;
  PROBE.clone = () => PROBE;   // three clones a material's uniforms: every material must share this one picture
  return PROBE;
}

function patchFog() {
  const C = THREE?.ShaderChunk;
  if (!C || C.fog_fragment.includes('fogMist')) return;
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying vec3 vFogWorld;');
  // World position from the view-space one (the view matrix is a rotation and a move), so skinned, instanced and
  // morphed meshes all get it without each declaring a world position.
  C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n\tvFogWorld = transpose( mat3( viewMatrix ) ) * ( mvPosition.xyz - viewMatrix[ 3 ].xyz );');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying vec3 vFogWorld;\n\tuniform vec4 fogMist;\n\tuniform vec4 fogMist2;\n\tuniform sampler2D fogProbe;\n\tuniform vec4 fogProbeBox;\n\tuniform vec4 fogProbeK;');
  // The probes join the ambient light where three gathers it (ambient + hemisphere), for every material that is fogged.
  C.lights_fragment_begin += `
#if defined( RE_IndirectDiffuse ) && defined( USE_FOG ) && ! defined( NO_PROBE )
	if ( fogProbeK.y > 0.0 ) {
		vec2 fogPuv = clamp( ( vFogWorld.xz - fogProbeBox.xy ) * fogProbeBox.zw, 0.02, 0.98 );
		vec3 fogPa = texture2D( fogProbe, vec2( fogPuv.x, fogPuv.y * 0.5 ) ).rgb, fogPb = texture2D( fogProbe, vec2( fogPuv.x, 0.5 + fogPuv.y * 0.5 ) ).rgb;
		vec3 fogP = mix( fogPa, fogPb, clamp( ( vFogWorld.y - fogProbeK.z ) * fogProbeK.w, 0.0, 1.0 ) ) * fogProbeK.y;
		// right beside a lamp a probe is very bright: eased off, so a body there is lit, not bleached
		irradiance = irradiance * fogProbeK.x + fogP / ( 1.0 + dot( fogP, vec3( 0.045 ) ) );
	}
#endif`;
  C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `if ( fogMist.x > 0.0 ) {
		vec3 fogRay = vFogWorld - cameraPosition; float fogLen = length( fogRay );
		float fogH = fogMist.z, fogC = max( cameraPosition.y - fogMist.y, 0.0 ), fogP = max( vFogWorld.y - fogMist.y, 0.0 ), fogDy = fogP - fogC;
		// density a * exp(-h / H), integrated from the eye to the point along the ray
		float fogI = abs( fogDy ) > 0.01 ? fogH * ( exp( - fogC / fogH ) - exp( - fogP / fogH ) ) / fogDy * fogLen : exp( - fogC / fogH ) * fogLen;
		float fogStir = sin( vFogWorld.x * 0.31 + fogMist2.x * 0.13 ) * sin( vFogWorld.z * 0.27 - fogMist2.x * 0.09 + 1.7 );
		float fogM = min( 1.0 - exp( - fogMist.x * fogI * ( 0.8 + 0.2 * fogStir ) ), fogMist.w );
		gl_FragColor.rgb = mix( gl_FragColor.rgb, fogMist2.yzw, fogM );
	}
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );`);
  // The uniform in every built-in material: three copies UniformsLib.fog into each ShaderLib entry when it loads, so
  // it is added to each. A typed array is not cloned per material (UniformsUtils.cloneUniforms), so all share MIST.
  const add = u => { if (u && 'fogColor' in u && !u.fogMist) { u.fogMist = { value: MIST }; u.fogMist2 = { value: MIST2 }; u.fogProbe = { value: probeTexture() }; u.fogProbeBox = { value: PROBE_BOX }; u.fogProbeK = { value: PROBE_K }; } };
  add(THREE.UniformsLib.fog);
  for (const k of Object.keys(THREE.ShaderLib)) add(THREE.ShaderLib[k].uniforms);
}
patchFog();

// Turns the mist on (a map's settings) or off (null). Returns the shared arrays for the debug handle.
export function setMist(o) {
  if (!o) { MIST.fill(0); return { MIST, MIST2 }; }
  const hex = o.color ?? 0x3a2e34;   // the fog is mixed in after tone mapping, so the colour is taken as written (sRGB)
  MIST.set([o.density ?? .02, o.base ?? 0, o.falloff ?? 1.2, o.max ?? .3]); MIST2[1] = (hex >> 16 & 255) / 255; MIST2[2] = (hex >> 8 & 255) / 255; MIST2[3] = (hex & 255) / 255;
  return { MIST, MIST2 };
}

// Turns the probe light on: { pixels (RGBA bytes, sRGB, both layers stacked), width, height (of one layer), min: [x, z],
// cell, heights: [low, high], scale (what a full byte is worth), gain, keep (how much of the scene's own ambient stays) }.
// null turns it off. The picture's rows run along z, layer by layer.
export function setProbes(o) {
  const tex = probeTexture();
  if (!o || !tex) { PROBE_K.fill(0); probeData = null; return null; }
  const layers = o.heights.length > 1 ? 2 : 1, rows = o.height * 2, px = new Uint8Array(o.width * rows * 4);
  px.set(o.pixels.subarray(0, o.width * o.height * layers * 4)); if (layers === 1) px.copyWithin(o.width * o.height * 4, 0, o.width * o.height * 4);
  tex.image = { data: px, width: o.width, height: rows }; tex.needsUpdate = true;
  PROBE_BOX.set([o.min[0], o.min[1], 1 / (o.width * o.cell), 1 / (o.height * o.cell)]);
  PROBE_K.set([o.keep ?? .5, (o.gain ?? 1) * o.scale, o.heights[0], layers > 1 ? 1 / (o.heights[1] - o.heights[0]) : 0]);
  probeData = { ...o, px, rows };
  return probeData;
}
// Debug and tuning: the probes' gain and how much ambient stays.
export function tuneProbes(o = {}) { if (probeData) { if (o.gain !== undefined) { probeData.gain = o.gain; PROBE_K[1] = o.gain * probeData.scale; } if (o.keep !== undefined) PROBE_K[0] = o.keep; } return { on: !!probeData, keep: PROBE_K[0], gain: probeData ? PROBE_K[1] / probeData.scale : 0 }; }
// The probe light at a point, as the shader reads it (linear RGB, what is added to the ambient): for the gun in hand,
// whose own small scene has no fog and no world position (ctx.lightAt).
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
export function sampleProbes(x, y, z, out = [0, 0, 0]) {
  const d = probeData; if (!d) { out[0] = out[1] = out[2] = 0; return out; }
  const u = Math.min(.98, Math.max(.02, (x - PROBE_BOX[0]) * PROBE_BOX[2])) * d.width - .5, v = Math.min(.98, Math.max(.02, (z - PROBE_BOX[1]) * PROBE_BOX[3])) * d.height - .5;
  const i = Math.max(0, Math.min(d.width - 2, Math.floor(u))), j = Math.max(0, Math.min(d.height - 2, Math.floor(v))), a = Math.min(1, Math.max(0, u - i)), b = Math.min(1, Math.max(0, v - j));
  const k = Math.min(1, Math.max(0, (y - PROBE_K[2]) * PROBE_K[3]));
  for (let c = 0; c < 3; c++) {
    const at = (layer, ii, jj) => lin(d.px[((layer * d.height + jj) * d.width + ii) * 4 + c]);
    const row = layer => (at(layer, i, j) * (1 - a) + at(layer, i + 1, j) * a) * (1 - b) + (at(layer, i, j + 1) * (1 - a) + at(layer, i + 1, j + 1) * a) * b;
    out[c] = (row(0) * (1 - k) + row(1) * k) * PROBE_K[1];
  }
  const ease = 1 / (1 + (out[0] + out[1] + out[2]) * .045); out[0] *= ease; out[1] *= ease; out[2] *= ease;
  return out;
}

// Shafts and motes under the given lamps: [{ position: [x,y,z], color: [r,g,b] (linear), intensity }].
export function makeAtmos({ root, lamps, phone = false, hooks }) {
  const owned = [];
  const sides = phone ? 8 : 14, rings = 6;
  // One merged cone per lamp: apex just under the lantern, foot on the ground. Attributes: aT (0 at the lamp, 1 at the
  // ground), aColor (the lamp's colour times its strength).
  const pos = [], nor = [], tt = [], col = [], idx = [];
  for (const l of lamps) {
    const [x, y, z] = l.position, h = y - .1, top = .14, foot = Math.min(3.2, .55 * h + .4), k = Math.min(1.5, Math.sqrt(l.intensity / 9)) * (l.scale ?? 1);
    const base = pos.length / 3;
    for (let r = 0; r <= rings; r++) {
      const t = r / rings, rad = top + (foot - top) * t, yy = y - .12 - h * t;
      for (let i = 0; i <= sides; i++) {
        const a = i / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), slope = (foot - top) / h;
        pos.push(x + c * rad, yy, z + s * rad); const n = Math.hypot(1, slope); nor.push(c / n, slope / n, s / n); tt.push(t); col.push(l.color[0] * k, l.color[1] * k, l.color[2] * k);
      }
    }
    for (let r = 0; r < rings; r++) for (let i = 0; i < sides; i++) { const a = base + r * (sides + 1) + i, b = a + sides + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1)); g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const time = { value: 0 }, strength = { value: phone ? .4 : .45 };
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: { uTime: time, uStrength: strength },
    vertexShader: `attribute float aT; attribute vec3 aColor; varying float vT; varying vec3 vC; varying vec3 vN; varying vec3 vV; varying float vD; varying vec3 vW;
      void main() { vT = aT; vC = aColor; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime, uStrength; varying float vT; varying vec3 vC; varying vec3 vN; varying vec3 vV; varying float vD; varying vec3 vW;
      void main() {
        float rim = abs(dot(normalize(vN), normalize(vV)));          // seen face-on = through the middle of the cone
        float a = pow(rim, 1.1) * pow(1. - vT, .75) * smoothstep(1., .7, vT) * smoothstep(0., .08, vT);
        a *= smoothstep(.6, 2.4, vD);                                 // nothing flashes up as you walk through it
        a *= .8 + .2 * sin(vW.y * 1.7 - uTime * .6 + vW.x * .8) * sin(vW.z * 1.3 + uTime * .4);
        gl_FragColor = vec4(vC * a * uStrength, 1.);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const shafts = new THREE.Mesh(g, shaftMat); shafts.name = 'nuapple shafts'; shafts.renderOrder = 5; shafts.frustumCulled = false; shafts.matrixAutoUpdate = false; shafts.updateMatrix();
  root.add(shafts); owned.push(g, shaftMat);

  // Dust in the light: a few hundred points per scene, each living in one cone, rising and falling slowly.
  let motes = null;
  if (!phone && lamps.length) {
    let seed = 1907; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const n = Math.min(900, lamps.length * 70), p = new Float32Array(n * 3), s = new Float32Array(n), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const l = lamps[i % lamps.length], [x, y, z] = l.position, t = .1 + rand() * .75, h = y - .1, rad = (.14 + (Math.min(3.2, .55 * h + .4) - .14) * t) * Math.sqrt(rand()), a = rand() * 6.283;
      p.set([x + Math.cos(a) * rad, y - .12 - h * t, z + Math.sin(a) * rad], i * 3); s[i] = rand() * 100; c.set(l.color, i * 3);
    }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(p, 3)); mg.setAttribute('aSeed', new THREE.BufferAttribute(s, 1)); mg.setAttribute('aColor', new THREE.BufferAttribute(c, 3));
    const mm = new THREE.ShaderMaterial({
      uniforms: { uTime: time },
      vertexShader: `attribute float aSeed; attribute vec3 aColor; uniform float uTime; varying vec3 vC; varying float vA;
        void main() { vec3 q = position + vec3(sin(uTime * .21 + aSeed) * .25, sin(uTime * .13 + aSeed * 1.7) * .35, cos(uTime * .17 + aSeed * .6) * .25);
          vec4 mv = modelViewMatrix * vec4(q, 1.); float d = -mv.z; vC = aColor; vA = smoothstep(.8, 2.5, d) * smoothstep(22., 10., d) * (.55 + .45 * sin(uTime * .9 + aSeed * 3.1));
          gl_PointSize = clamp(55. / d, 1.2, 4.); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main() { vec2 q = gl_PointCoord - .5; float a = smoothstep(.5, .1, length(q)) * vA; gl_FragColor = vec4(vC * a * .55, 1.); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    });
    motes = new THREE.Points(mg, mm); motes.name = 'nuapple motes'; motes.frustumCulled = false; motes.renderOrder = 5; motes.matrixAutoUpdate = false; motes.updateMatrix();
    root.add(motes); owned.push(mg, mm);
  }
  const off = hooks?.on('frame', dt => { time.value += dt; MIST2[0] = time.value; });
  return {
    shafts, motes, strength,
    // Debug: tune({ shafts, mist: { density, max, color } }) tries other strengths live.
    tune(o = {}) { if (o.shafts !== undefined) strength.value = o.shafts; if (o.mist) setMist({ ...{ density: MIST[0], base: MIST[1], falloff: MIST[2], max: MIST[3] }, ...o.mist }); return { shafts: strength.value, mist: [...MIST] }; },
    info: () => ({ lamps: lamps.length, shaftTriangles: idx.length / 3, motes: motes ? motes.geometry.attributes.position.count : 0, mist: [...MIST], mistColor: [...MIST2.slice(1)] }),
    dispose() { off?.(); root.remove(shafts); if (motes) root.remove(motes); for (const o of owned) o.dispose(); },
  };
}
