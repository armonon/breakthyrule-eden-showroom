// BREAKLINE part: the air of a map at night (docs/breakline/8-realism-plan.md, phase 4). Three cheap things, no lights:
//   mist    a low ground mist folded into three.js's own fog: every built-in material's fog chunk also takes a mist
//           that is thick near the ground and thins with height, integrated along the view ray (so a long look down
//           the street gathers more of it than a look at the wall beside you) and stirred slowly. Its settings are one
//           shared uniform (MIST), zero unless a map turns it on, so the other maps and pages draw exactly as before.
//   shafts  the light of each strong lamp falling through the mist: a soft cone under it, drawn additively, fading at
//           its rim, towards the ground and close to the eye. All lamps in one draw.
//   motes   dust drifting in those cones (desktop only). One draw.
// The mist must be in the fog chunks before the first shader is compiled, so this file patches them when it is first
// imported (map-nuapple.js imports it, and main.js imports the maps before it builds anything).
// Node imports the maps for tests (no page, no three): then there is nothing to patch.
const THREE = globalThis.THREE;
// x density, y the height it is thickest at, z how fast it thins (m), w the most it can cover. Shared by every material.
const MIST = new Float32Array(4);
// x time, y z w its colour (output space: the fog is applied after tone mapping).
const MIST2 = new Float32Array(4);

function patchFog() {
  const C = THREE?.ShaderChunk;
  if (!C || C.fog_fragment.includes('fogMist')) return;
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying vec3 vFogWorld;');
  // World position from the view-space one (the view matrix is a rotation and a move), so skinned, instanced and
  // morphed meshes all get it without each declaring a world position.
  C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n\tvFogWorld = transpose( mat3( viewMatrix ) ) * ( mvPosition.xyz - viewMatrix[ 3 ].xyz );');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying vec3 vFogWorld;\n\tuniform vec4 fogMist;\n\tuniform vec4 fogMist2;');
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
  const add = u => { if (u && 'fogColor' in u && !u.fogMist) { u.fogMist = { value: MIST }; u.fogMist2 = { value: MIST2 }; } };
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
