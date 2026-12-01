'use strict';
// Koi in the garden pond: one instanced draw, no model or texture to download. Each fish is a strip whose outline,
// koi markings (white, orange and black patches) and swimming bend are all made in the shader. They circle the pond
// on slow, overlapping loops, now and then darting, and read as just under the surface: the pond's water is opaque,
// so they sit a hair above it, partly transparent and tinted by it.
// Host: createEdenKoi(T, water, {mobile}) where water is garden.pond.water (an ellipse: scale.x and scale.y are its
// half-widths once it is laid flat).
window.createEdenKoi=function(T,water,{mobile=false}={}){
 if(!water?.parent)return null;
 const N=mobile?6:11,ax=water.scale.x*.72,az=water.scale.y*.72;
 const geo=new T.InstancedBufferGeometry();
 const strip=new T.PlaneGeometry(1,1,10,1);strip.rotateX(-Math.PI/2); // lies flat: x along the fish, z across it
 geo.index=strip.index;geo.setAttribute('position',strip.getAttribute('position'));geo.setAttribute('uv',strip.getAttribute('uv'));
 const seed=[],look=[];let s=91;const rnd=()=>((s=(s*1664525+1013904223)>>>0)/4294967296);
 for(let i=0;i<N;i++){seed.push(rnd()*6.283,.12+rnd()*.12,.55+rnd()*.45,rnd()<.5?1:-1);look.push(rnd(),rnd(),.62+rnd()*.3);}
 geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4));
 geo.setAttribute('look',new T.InstancedBufferAttribute(new Float32Array(look),3));
 geo.instanceCount=N;geo.boundingSphere=new T.Sphere(new T.Vector3(),Math.max(ax,az)+2);
 const time={value:0};
 const mat=new T.ShaderMaterial({uniforms:{time,radii:{value:new T.Vector2(ax,az)}},transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 seed;attribute vec3 look;uniform float time;uniform vec2 radii;varying vec2 vUv;varying vec3 vLook;
   // A loop round the pond: phase, speed, how far in, direction; a dart now and then.
   vec2 at(float t){float k=seed.w*(t*seed.y+seed.x+.35*sin(t*.23+seed.x*3.))+.6*smoothstep(.96,1.,sin(t*.11+seed.x*7.));float r=seed.z*(.82+.18*sin(t*.17+seed.x));
    return vec2(cos(k)*radii.x*r,sin(k)*radii.y*r);}
   void main(){vUv=uv;vLook=look;float t=time;vec2 p0=at(t),p1=at(t+.15);vec2 f=normalize(p1-p0+vec2(1e-5,0.)),side=vec2(-f.y,f.x);
    float len=look.z,u=uv.x; // 0 tail .. 1 head
    float wave=sin(t*7.+seed.x*5.-u*5.)*(1.-u)*.09*len; // the tail swings most
    vec2 c=p0+f*(position.x*len)+side*(position.z*len*.46+wave);
    vec4 w=modelMatrix*vec4(c.x,0.,c.y,1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 vUv;varying vec3 vLook;
   float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){float u=vUv.x,v=vUv.y*2.-1.;
    // Outline: a rounded body tapering to the tail, then a forked fin; small pectoral fins near the head.
    float body=.5*pow(sin(clamp((u-.18)/.82,0.,1.)*3.14159),.55);
    float tail=u<.22?(.14+ .55*(.22-u))*smoothstep(.0,.06,u)*(1.-.6*smoothstep(.3,0.,abs(abs(v)-.5)*(.22-u)*9.)):0.;
    float fin=step(.62,u)*step(u,.74)*.62;
    float edge=max(max(body,tail),fin*step(abs(v),.62)*step(.3,abs(v)));
    if(abs(v)>edge)discard;
    // Koi markings: white base, orange and black patches that differ fish to fish.
    vec2 q=vec2(u*3.2,v*1.3)+vLook.xy*20.;float o=smoothstep(.45,.55,n(q*1.6)),b=smoothstep(.72,.8,n(q*2.6+7.));
    vec3 col=mix(vec3(.93,.9,.84),vec3(.95,.42,.1),o*(.6+.4*vLook.x));col=mix(col,vec3(.08,.07,.07),b*step(.35,vLook.y));
    col*=.8+.2*(1.-abs(v));
    // Under the surface: tinted toward the pond and partly see-through, fins fainter.
    col=mix(col,vec3(.16,.27,.26),.22);float a=.9*(u<.22||fin>0.&&abs(v)>.3?.6:1.);
    gl_FragColor=vec4(col,a);
    #include <colorspace_fragment>
   }`});
 const fish=new T.Mesh(geo,mat);fish.name='Koi';fish.frustumCulled=true;fish.renderOrder=2;fish.raycast=()=>{};
 fish.position.set(water.position.x,water.position.y+.004,water.position.z);
 water.parent.add(fish);
 const t0=performance.now();
 fish.onBeforeRender=()=>{time.value=(performance.now()-t0)/1000;};
 return {mesh:fish,inspect:()=>({count:N,visible:fish.visible})};
};
