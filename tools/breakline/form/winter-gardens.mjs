// The Winter Gardens. Fluted copper and lit glass, built beyond the playable
// streets. Colours are prelit in linear space. No lights, textures or tick.
export function dressSkyline(THREE, root) {
  const pos=[], rgb=[], index=[], palette=new Map(), tau=Math.PI*2;
  const blue=0x20304b, slate=0x283044, bronze=0xb07b47, brass=0xffbe6a;
  const copper=0x468487, iron=0x1c2234, glass=0x78c0cc, light=0xffd294;
  function vertex(p,c,k) {
    if (!palette.has(c)) palette.set(c,new THREE.Color(c));
    const a=palette.get(c);
    rgb.push(a.r*k,a.g*k,a.b*k);
    return pos.push(...p)/3-1;
  }
  function face(a,b,c,d) { index.push(a,b,c,a,c,d); }
  // Each course shares its rim vertices. Quads wind outward and the
  // lanterns have an inner return so their overhanging cornices read below.
  function pavilion(x,z,scale,base,shade,N,main) {
    const step=tau/N;
    const at=(r,h,a)=>[x+r*scale*Math.cos(a),base+h*scale,z+r*scale*Math.sin(a)];
    const moon=a=>.58+.3*Math.cos(a-2.1)+.1*Math.sin(3*a);
    function band(r,y,R,Y,c,bottom,top,lit=false) {
      const start=pos.length/3;
      for(let i=0;i<N;i++) {
        const a=i*step, v=lit?1:moon(a);
        vertex(at(r,y,a),c,v*bottom); vertex(at(R,Y,a),c,v*top);
      }
      for(let i=0;i<N;i++) {
        const a=start+2*i,b=start+2*((i+1)%N);
        face(a,a+1,b+1,b);
      }
    }
    function strip(angle,r,h,R,H,width,c,k) {
      const a=width/(2*r),b=width/(2*R);
      face(vertex(at(r,h,angle-a),c,k),vertex(at(R,H,angle-b),c,k),
           vertex(at(R,H,angle+b),c,k),vertex(at(r,h,angle+a),c,k));
    }
    const low=(0-base)/scale;
    band(7,low,7,0,slate,.26,.95);
    band(7.35,-.8,7.35,-.18,bronze,.26,.96);
    band(7.35,-.18,7.35,0,light,.84,1.6,true);
    band(7,0,7,4.3,blue,1.35,.48);
    // Clerestory. Every bay has a recessed, individually shaded fanlight
    // and a mullion. Span the chord between columns, not a floating card.
    for(let i=0;i<N;i++) {
      const a=i*step, m=a+step/2;
      const warm=(i*7+N)%13, tint=warm<3 ? glass : shade;
      const power=(warm===0 ? .1 : .5+.3*Math.cos(i*7))*(main?1:.8);
      const point=(u,h,r=7.055)=>{
        const d=u*Math.sin(step/2), e=Math.cos(step/2);
        return [x+scale*r*(e*Math.cos(m)-d*Math.sin(m)),base+h*scale,z+scale*r*(e*Math.sin(m)+d*Math.cos(m))];
      };
      const pane=pos.length/3;
      for(let j=0;j<=6;j++) {
        const t=j*Math.PI/6, u=-.79*Math.cos(t);
        vertex(point(u,.34),tint,power*.34);
        vertex(point(u,2.94+.89*Math.sin(t)),tint,power*(1.45+.35*Math.sin(t)));
        if(j) { const e=pane+2*j; face(e-2,e-1,e+1,e); }
      }
      face(vertex(point(-.039,.31,7.09),iron,1),vertex(point(-.039,3.85,7.09),iron,1),
           vertex(point(.039,3.85,7.09),iron,1),vertex(point(.039,.31,7.09),iron,1));
      strip(a,7.12,0,7.12,4.25,.19,bronze,moon(a));
    }
    band(7,4.25,7.62,4.48,bronze,.18,.7);
    band(7.62,4.48,7.62,4.65,light,.88,1.42,true);
    band(7.62,4.65,6.72,5.19,copper,.93,.44);
    // Continuous onion profile, with narrow ribs following every meridian.
    const shell=[[6.72,5.19,.64],[6.6,6.35,1.14],[5.97,7.94,1.36],[4.86,9.21,1.03],
                 [3.22,10.28,.86],[1.95,11.14,.68],[1.54,11.86,.46]];
    for(let j=1;j<shell.length;j++) {
      const [r,y,k]=shell[j-1], [R,Y,K]=shell[j];
      band(r,y,R,Y,copper,k,K);
      for(let i=0;i<N;i++) {
        const a=step*i;
        strip(a,r+.053,y,R+.053,Y,.126,bronze,.77+moon(a)*.5);
      }
    }
    band(1.55,11.86,1.82,12.02,bronze,.7,1.1);
    band(1.82,12.02,1.82,12.24,brass,1.35,1.5,true);
    band(1.43,12.24,1.43,14.15,shade,.45,1.27,true);
    for(let i=0;i<N;i+=2) strip(i*step,1.49,12.24,1.49,14.15,.23,iron,1);
    band(1.43,14.15,1.93,14.25,bronze,.4,.85);
    band(1.93,14.25,1.25,14.9,copper,1.2,1.6);
    band(1.25,14.9,.24,16.83,copper,1.3,.34);
    band(.24,16.83,.095,18.21,bronze,.88,1.24);
    band(.09,18.2,.34,18.56,light,1.12,2,true);
    band(.34,18.56,.025,19.05,light,2,.72,true);
  }
  // Leave the wheel's silhouette and the tram corridor open. Lower satellite
  // lanterns break up the flat roof line along both long sides.
  pavilion(47,-16,1,11,light,24,true);
  pavilion(-47,16,.93,11,0xffb47e,24,true);
  pavilion(47,-6,.46,10,glass,12,false);
  pavilion(-47,6,.46,10,glass,12,false);
  for(const side of [-1,1]) {
    pavilion(12*side,43*side,.86,12,0xffbd82,20,true);
    pavilion(-19*side,44*side,.62,10,glass,16,false);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,fog:true}));
  mesh.name='nuapple Winter Gardens';
  mesh.matrixAutoUpdate=false;
  root.add(mesh);
  return mesh;
}
