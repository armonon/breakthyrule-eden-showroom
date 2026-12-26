// How one piece gives way to the next in the opening preview (site/discovery-stage.mjs). Three ways, in turn:
//   balloon  it swells, loses its air, crumples and whizzes off; the next is blown up and wobbles
//   wring    it is wrung into a thread and snaps; the next unwinds
//   melt     it runs down into a puddle; the next rises out of it
// The bending happens in the vertex shader, in the piece's own standing space, so it works on anything the stage shows.
const BEND = `
uniform vec4 bendBy; // air lost (below 0: overfull), twist, melt, 1 while it moves
uniform vec2 bendSpan; // half the height, time
uniform mat4 bendRoot; uniform mat4 bendInverse;
vec3 bendPoint(vec3 p){
 float h=bendSpan.x,q=p.y/h,x=p.x/h,z=p.z/h,air=max(bendBy.x,0.),full=max(-bendBy.x,0.),melt=clamp(bendBy.z,0.,1.),up=min(bendBy.z,0.);
 p.xz*=1.+full*.75*(1.-.55*q*q);p.y*=1.+full*.12;
 float fold=sin(q*8.+x*6.+bendSpan.y*7.)*sin(z*7.-q*5.)+.5*sin(q*19.-x*15.);
 p.z*=1.-.9*air;p.x*=1.-.3*air;
 p+=vec3(fold*.09,sin(x*12.+q*6.)*.06,cos(q*13.+x*8.+bendSpan.y*5.)*.13)*h*air;
 p.y-=air*.3*h*(q+1.)*(.7+.3*sin(x*3.+1.));
 float run=smoothstep(0.,1.,clamp(melt*1.6-.6*(.5-.5*q)*(1.-melt),0.,1.));
 p.y=mix(p.y,h*(-1.+.05*(q+1.)+.035*sin(length(vec2(x,z))*14.-bendSpan.y*16.)),run)*(1.-up*.35);
 p.xz*=1.+run*(.45+.16*sin(atan(z,x+.0001)*5.+bendSpan.y*3.))+up*.3+sin(melt*3.1416)*.10*sin(q*10.+bendSpan.y*12.);
 float turn=bendBy.y*q,c=cos(turn),s=sin(turn);
 p.xz=mat2(c,-s,s,c)*p.xz*(1.-.93*smoothstep(0.,9.,abs(bendBy.y)));
 return p;
}
`;
const NORMAL = `
if(bendBy.w>.5){
 mat4 bendLocal=bendInverse*modelMatrix;vec3 bendAt=(bendLocal*vec4(transformed,1.)).xyz,bendN=normalize(mat3(bendLocal)*objectNormal);
 vec3 bendA=normalize(abs(bendN.y)<.9?cross(bendN,vec3(0.,1.,0.)):cross(bendN,vec3(1.,0.,0.))),bendB=cross(bendN,bendA),bendO=bendPoint(bendAt);
 vec3 bendM=cross(bendPoint(bendAt+bendA*.01)-bendO,bendPoint(bendAt+bendB*.01)-bendO);
 if(dot(bendM,bendM)>1e-14)vNormal=normalize(mat3(viewMatrix)*(mat3(bendRoot)*normalize(bendM)));
}
`;
const PLACE = `
if(bendBy.w>.5){
 mat4 bendLocal=bendInverse*modelMatrix;
 mvPosition=viewMatrix*(bendRoot*vec4(bendPoint((bendLocal*vec4(transformed,1.)).xyz),1.));gl_Position=projectionMatrix*mvPosition;
}
`;
const clamp = v => Math.max(0, Math.min(1, v)), ease = v => (v = clamp(v)) * v * (3 - 2 * v), part = (v, a, b) => clamp((v - a) / (b - a));
const ring = (v, damp, beat) => Math.exp(-damp * v) * Math.cos(beat * v); // a spring let go: 1, past 0, and settling

// u runs 0 to 1. air, twist, melt go to the shader; spin (turns a second on top of the usual), size, x, y, roll move the whole piece.
export const WAYS = [
  { name: 'balloon', out: .92, into: 1.5,
    leave(u) {
      const swell = Math.sin(part(u, 0, .3) * Math.PI) * .62, a = ease(part(u, .2, .78)), fly = part(u, .34, 1), f = fly * fly;
      return { air: a - swell * (1 - a), spin: 1.9 * f, x: Math.sin(fly * 13) * .5 * fly * (1 - .35 * fly), y: .12 * Math.sin(fly * 9) + .62 * f, roll: Math.sin(fly * 15) * .75 * fly, size: 1 - .98 * Math.pow(fly, 2.6) };
    },
    arrive(v) { return { air: v >= 1 ? 0 : ring(v, 5.2, 12) * (1 - ease(part(v, .8, 1))), spin: 1.1 * (1 - ease(v)), size: Math.max(.02, 1 - Math.pow(1 - clamp(v * 2.3), 3)), y: -.35 * Math.pow(1 - clamp(v * 1.8), 2) }; } },
  { name: 'wring', out: .78, into: 1.35,
    leave(u) { const k = u * u * u; return { twist: 10.5 * k, spin: 2.6 * u * u, stretch: 1 + .22 * k, size: 1 - .98 * ease(part(u, .86, 1)) }; },
    arrive(v) { return { twist: v >= 1 ? 0 : -10.5 * ring(v, 6, 9.5) * (1 - ease(part(v, .8, 1))), spin: 1.9 * Math.pow(1 - v, 2), stretch: 1 + .2 * (1 - ease(v * 1.6)), size: Math.max(.02, ease(v * 5)) }; } },
  { name: 'melt', out: .9, into: 1.55,
    leave(u) { const size = 1 - .98 * Math.pow(part(u, .74, 1), 2); return { melt: ease(part(u, 0, .84)), spin: .7 * u, y: -.9 * (1 - size), size }; },
    arrive(v) { const size = Math.max(.02, 1 - Math.pow(1 - clamp(v * 5), 3)); return { melt: v >= 1 ? 0 : ring(v, 4.2, 9.5) * (1 - ease(part(v, .8, 1))), spin: .8 * (1 - ease(v)), y: -.9 * (1 - size), size }; } }
];

export function createChange(T) {
  const uniforms = { bendBy: { value: new T.Vector4() }, bendSpan: { value: new T.Vector2(1, 0) }, bendRoot: { value: new T.Matrix4() }, bendInverse: { value: new T.Matrix4() } };
  const one = new T.Vector3(1, 1, 1), seen = new WeakMap();
  let turn = 0, act = null;
  // Adds the bending to a piece's materials, after whatever they already do to their shaders.
  function ready(root) {
    root.traverse(o => { for (const m of [].concat(o.material || [])) {
      if (!m.isMeshStandardMaterial && !m.isMeshBasicMaterial || seen.get(m) === m.onBeforeCompile) continue;
      const base = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
      const hook = function (shader, renderer) {
        base.call(m, shader, renderer); if (shader.vertexShader.includes('bendPoint')) return;
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = BEND + shader.vertexShader.replace('#include <project_vertex>', (m.isMeshStandardMaterial && !m.flatShading ? NORMAL : '') + '#include <project_vertex>' + PLACE);
      };
      m.onBeforeCompile = hook; seen.set(m, hook); const text = key(); m.customProgramCacheKey = () => text + '|bend-1'; m.needsUpdate = true;
    } });
  }
  const finish = () => { const done = act?.done; act = null; uniforms.bendBy.value.set(0, 0, 0, 0); done?.(); };
  return {
    ready,
    leave() { finish(); const way = WAYS[turn % WAYS.length]; return new Promise(done => { act = { pose: way.leave, long: way.out, t: 0, hold: true, done }; }); },
    arrive(first) { finish(); const way = first ? WAYS[0] : WAYS[turn++ % WAYS.length]; act = { pose: way.arrive, long: way.into, t: 0 }; },
    finish,
    moving: () => !!act,
    // Poses the piece for this frame; answers how many extra radians it turns.
    step(root, dt, halfHeight, size) {
      if (!act) { root.scale.setScalar(size); return 0; }
      act.t += dt; const u = clamp(act.t / act.long), p = act.pose(u);
      root.position.x = p.x || 0; root.position.y += p.y || 0; root.rotation.z += p.roll || 0; root.scale.setScalar(size);
      const small = p.size ?? 1, tall = small * (p.stretch || 1);
      root.updateMatrixWorld(true);
      const stand = uniforms.bendRoot.value.compose(root.position, root.quaternion, one); uniforms.bendInverse.value.copy(stand).invert();
      stand.scale(new T.Vector3(small, tall, small));
      uniforms.bendBy.value.set(p.air || 0, p.twist || 0, p.melt || 0, 1); uniforms.bendSpan.value.set(halfHeight, act.t);
      if (u >= 1) { const { done, hold } = act; if (hold) { act.done = null; done?.(); } else { act = null; uniforms.bendBy.value.w = 0; root.position.x = 0; } }
      return (p.spin || 0) * Math.PI * 2 * dt;
    }
  };
}
