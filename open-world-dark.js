'use strict';
// The Free World's night: nothing in it gives light. No moon, no lamps, no lit windows; the only light is the torch in
// your hand (V, or the LIGHT button), and what it does not touch you do not see. open-world.js makes one of these unless
// the page says ?dark=0.
//
// How: the district's own lights, the baked light and the sky are switched off; anything that would shine by itself (signs,
// glows, beams of light over loot, flames, windows) is patched to show only where the torch falls. That patch works from
// the pixel's place on the screen and its depth, so it suits every unlit material whatever its shader.
// Guns still flash, explosions still light the street: tag a material or its object userData.selfLit to leave it alone.
(function(G){
G.createOpenWorldDark=function({T,scene,camera,renderer,lights=[],garden=null,phone=false,reduced=false,landMats=[]}){
 const BLACK=new T.Color(.0022,.0028,.0040),REACH=phone?46:58;
 /* -------------------------------------------------- everything else goes out */
 const out=light=>{light.intensity=0;Object.defineProperty(light,'visible',{configurable:true,get:()=>false,set(){}});};
 for(const l of lights)out(l);
 garden?.root.traverse(o=>{if(o.isLight)out(o);});for(const o of scene.children)if(o.isLight&&!lights.includes(o))out(o);
 G.edenBaked?.set({enabled:false});
 scene.background=BLACK.clone();
 // A whisper of light thrown back off the ground, so your own feet and the nearest wall are not cut out of black paper.
 // DimintorMan's streets are lined with trees and walls that hide the sky, so there it takes more to make out what you stand beside.
 const THROW=G.OpenWorldHunt?.16:.05;
 const FOG=G.OpenWorldHunt?.SIGHT||Infinity;// and the fog hides whatever the beam might reach (eden-post.js)
 const bounce=new T.HemisphereLight(0xffe9cc,0x8a7c68,0);bounce.name='Torch bounce';scene.add(bounce);

 /* ------------------------------------------------------------------ the torch */
 const torch=new T.SpotLight(0xffecd0,0,REACH,.47,.9,.9)/* falls off gently, so a door at arm's length is not a white disc */;torch.name='Torch';torch.userData.torch=true;
 if(!phone){torch.castShadow=true;torch.shadow.mapSize.set(1024,1024);torch.shadow.camera.near=.35;torch.shadow.bias=-.0006;torch.shadow.normalBias=.03;torch.shadow.radius=2.5;
  // What a cheap reflector throws: a hot middle, a dark ring, a bright ring, and smears.
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,256,256);
  const r=g.createRadialGradient(128,128,0,128,128,128);for(const [k,v] of [[0,255],[.18,244],[.34,196],[.46,168],[.55,172],[.66,132],[.80,72],[.92,26],[1,0]])r.addColorStop(k,`rgb(${v},${v},${Math.round(v*.96)})`);g.fillStyle=r;g.fillRect(0,0,256,256);
  let s=77;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;g.globalCompositeOperation='multiply';for(let i=0;i<26;i++){const a=rnd()*6.28,d=rnd()*96,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,q=8+rnd()*30,m=g.createRadialGradient(x,y,0,x,y,q),v=214+rnd()*30|0;m.addColorStop(0,`rgb(${v},${v},${v})`);m.addColorStop(1,'#fff');g.fillStyle=m;g.fillRect(x-q,y-q,q*2,q*2);}
  torch.map=new T.CanvasTexture(c);torch.map.colorSpace=T.SRGBColorSpace;}
 scene.add(torch,torch.target);
 const POWER=phone?92:135;let on=true,trouble=0,level=1,burst=0,dim=1,dead=0,stutter=0,clock=0,seed=1,cutUntil=0;
 const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 const held=new T.Quaternion(),spin=new T.Quaternion(),dir=new T.Vector3(0,0,-1),at=new T.Vector3(),off=new T.Vector3(),jitter=new T.Euler();let first=true,bob=0;
 const listeners=[];

 /* ------------------------------------------- unlit things are seen by the torch only */
 const U={edenBeamDir:{value:new T.Vector3(0,0,-1)},edenBeamLens:{value:new T.Vector4(1,1,1,1)},edenBeamPow:{value:new T.Vector4(1,Math.cos(.47),Math.cos(.47*.34),REACH)}};
 const HEAD=`uniform vec3 edenBeamDir;uniform vec4 edenBeamLens,edenBeamPow;
float edenBeam(){vec2 n=(gl_FragCoord.xy/edenBeamLens.zw*2.-1.)*edenBeamLens.xy;vec3 v=normalize(vec3(n,-1.));float d=1./max(1e-5,gl_FragCoord.w),k=clamp(1.-pow(d/edenBeamPow.w,2.),0.,1.);
 return edenBeamPow.x*smoothstep(edenBeamPow.y,edenBeamPow.z,dot(v,edenBeamDir))*k*k;}
`;
 const seen=new WeakSet(),plain=T.Material.prototype.customProgramCacheKey;let patched=0;
 function wrap(m,out){
  if(out){m.visible=false;patched++;return;}// a glow that gives no light is not worth drawing
  const before=m.onBeforeCompile,key=m.customProgramCacheKey,oldKey=key===plain?before.toString():null;
  m.onBeforeCompile=function(sh,r){before.call(this,sh,r);Object.assign(sh.uniforms,U);if(!/void\s+main\s*\(/.test(sh.fragmentShader))return;
   sh.fragmentShader=HEAD+sh.fragmentShader.replace(/void\s+main\s*\(\s*(void)?\s*\)/,'void edenUnlit()')+'\nvoid main(){edenUnlit();gl_FragColor.rgb*='+'edenBeam()'+';}';};
  m.customProgramCacheKey=function(){return (oldKey??key.call(this))+'|torch';};m.needsUpdate=true;patched++;
 }
 // The glow of a street lamp or a lit sign is a light too, and it is out: only what lies there to be found keeps its shine.
 function dress(m,found=false){
  if(!m||seen.has(m)||m.userData?.selfLit)return;seen.add(m);
  if(m.isMeshBasicMaterial||m.isPointsMaterial||m.isSpriteMaterial||m.isLineBasicMaterial||m.isShaderMaterial&&!m.isRawShaderMaterial&&m.glslVersion==null)wrap(m,!found&&m.blending===T.AdditiveBlending);
  else if(m.emissive){m.emissive.setRGB(0,0,0);m.emissiveIntensity=0;}
 }
 for(const m of landMats)dress(m);
 // New things keep arriving (streamed palaces, loot, rockets), so the scene is walked a little every frame.
 let stack=[];
 function walk(ms){const end=performance.now()+ms;
  while(performance.now()<end){for(let i=0;i<60;i++){const o=stack.pop();if(!o){stack=[scene];return true;}
    if(o.userData.selfLit)continue;if(o.name==='Arena'){o.traverse(n=>{if(!n.userData.selfLit&&n.material)for(const x of [].concat(n.material))dress(x,true);});continue;}const m=o.material;if(m){if(Array.isArray(m))m.forEach(dress);else dress(m);}
    for(const c of o.children)stack.push(c);}}
  return false;}
 const walkAll=()=>{stack=[scene];while(!walk(50)){}};

 /* ------------------------------------------------------- dust hanging in the beam */
 const DUST=phone?70:190,BOX=9,dust=(()=>{const p=new Float32Array(DUST*3);for(let i=0;i<p.length;i++)p[i]=(rnd()-.5)*BOX;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  const time={value:0},eye={value:new T.Vector3()},m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time,eye},
   vertexShader:`uniform float time;uniform vec3 eye;varying float a;void main(){vec3 p=position+vec3(sin(time*.13+position.y*3.),-.05*time+sin(time*.21+position.x*2.)*.3,cos(time*.11+position.z*3.))*.7;p=mod(p-eye+${(BOX/2).toFixed(1)},${BOX.toFixed(1)})-${(BOX/2).toFixed(1)}+eye;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(9./-v.z,1.,5.);a=smoothstep(.3,1.2,-v.z)*(1.-smoothstep(3.,4.5,-v.z));}`,
   fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.93,.8)*.34*a*smoothstep(.5,.1,d),1.);}'});
  const o=new T.Points(g,m);o.name='Dust in the torch';o.frustumCulled=false;o.raycast=()=>{};o.userData.noHit=true;scene.add(o);return {o,time,eye};})();

 /* ------------------------------------------- the beam itself, faint in the cold air */
 const shaft=(()=>{const L=15,g=new T.ConeGeometry(Math.tan(.36)*L,L,phone?18:36,1,true);g.translate(0,-L/2,0);g.rotateX(Math.PI/2);// its point at the lamp, opening along -z
  const u={k:{value:0},time:{value:0}},m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:u,
   vertexShader:'varying vec3 p,e,n;void main(){p=position;vec4 v=modelViewMatrix*vec4(position,1.);e=normalize(-v.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*v;}',
   fragmentShader:`uniform float k,time;varying vec3 p,e,n;float h(vec3 q){q=fract(q*.3183+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}float N(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float d=-p.z,edge=pow(abs(dot(normalize(n),normalize(e))),1.6),a=smoothstep(.6,2.6,d)*(1.-smoothstep(5.,14.,d)),s=.55+.75*N(p*.55+vec3(time*.10,-time*.05,time*.16));gl_FragColor=vec4(vec3(1.,.93,.80)*k*a*edge*s,1.);}`});
  m.userData.selfLit=true;const o=new T.Mesh(g,m);o.name='Torch beam';o.frustumCulled=false;o.raycast=()=>{};o.userData.noHit=o.userData.selfLit=true;o.renderOrder=4;scene.add(o);return {o,u};})();
 const size=new T.Vector2();
 function update(dt,{speed=0,airborne=false}={}){
  clock+=dt;
  // The hand follows the eyes a moment late, and the light swings with your step.
  if(first){first=false;held.copy(camera.quaternion);}else held.slerp(camera.quaternion,1-Math.exp(-dt*11));
  bob+=dt*Math.min(9,speed)*1.55;const sway=reduced?0:Math.min(1,speed/5)*(airborne?.3:1);
  jitter.set(Math.sin(bob*2)*.012*sway+Math.sin(clock*1.3)*.0025+(rnd()-.5)*.03*trouble,Math.sin(bob)*.02*sway+Math.sin(clock*.9)*.003+(rnd()-.5)*.03*trouble,0);
  spin.setFromEuler(jitter);const q=spin.premultiply(held);dir.set(0,0,-1).applyQuaternion(q);
  off.set(.24,-.27,-.12).applyQuaternion(camera.quaternion);at.copy(camera.position).add(off);
  torch.position.copy(at);torch.target.position.copy(camera.position).addScaledVector(dir,12);torch.target.updateMatrixWorld();torch.updateMatrixWorld();
  // Trouble (0..1, he is near): dips, stutters, and now and then a breath of nothing at all.
  if(stutter>0)stutter-=dt;else if(trouble>.02&&rnd()<dt*(1.2+trouble*16)){stutter=.03+rnd()*.09;dead=rnd()<.35+trouble*.3?.02:.25+rnd()*.4;}
  const want=!on||clock<cutUntil?0:stutter>0?dead:1-trouble*.28*(.5+.5*Math.sin(clock*31));level+=(want-level)*(1-Math.exp(-dt*(want<level?60:34)));
  burst=Math.max(0,burst-dt*(6+burst*9));torch.intensity=POWER*level*dim;bounce.intensity=.0035+THROW*level+burst*.9;// a shot or a blast shows the street for an instant
  // The same beam for unlit things, in view space.
  renderer.getDrawingBufferSize(size);const t=renderer.getRenderTarget();if(t)size.set(t.width,t.height);
  const h=Math.tan(camera.fov*Math.PI/360)/camera.zoom;U.edenBeamLens.value.set(h*camera.aspect,h,size.x,size.y);U.edenBeamDir.value.copy(dir).applyQuaternion(spin.copy(camera.quaternion).invert());U.edenBeamPow.value.x=level*1.1;
  dust.time.value=clock;dust.eye.value.copy(camera.position);dust.o.visible=level>.05;shaft.o.visible=level>.05;shaft.o.position.copy(at);shaft.o.quaternion.copy(q);shaft.u.k.value=.050*level*dim;shaft.u.time.value=clock;
  scene.background.copy(BLACK);if(scene.fog){scene.fog.color.copy(BLACK);scene.fog.density=.021;}if(garden)garden.sky.visible=false;
  walk(phone?.4:.8);
  if('lampUpdate' in renderer.shadowMap)renderer.shadowMap.lampUpdate=torch.castShadow&&level>.02;else if(torch.castShadow)renderer.shadowMap.needsUpdate=true;
 }
 const to=new T.Vector3();
 return {torch,beam:dir,update,dress,walkAll,wake(){walkAll();},
  // How brightly the torch falls on a point (0..1); walls are the caller's business.
  lit(p){if(level<.1)return 0;to.copy(p).sub(torch.position);const d=to.length();if(d>Math.min(REACH*.92,FOG))return 0;to.divideScalar(d||1);const c=to.dot(dir),a=Math.cos(torch.angle),b=Math.cos(torch.angle*.45);return Math.max(0,Math.min(1,(c-a)/(b-a)))*level*(1-(d/REACH)**3);},
  set trouble(v){trouble=Math.max(0,Math.min(1,v));},get trouble(){return trouble;},
  // A single soft dip, for something that is not him.
  shiver(k=.5){if(stutter<=0){stutter=.05+k*.09;dead=1-k*.55;}},
  flash(k=1){burst=Math.max(burst,reduced?k*.35:k);},get level(){return level;},set dim(v){dim=v;},
  // Out altogether for a moment, whatever the switch says (he can do that).
  cut(seconds){cutUntil=Math.max(cutUntil,clock+seconds);},get dark(){return level<.08;},
  toggle(v=!on){if(v===on)return on;on=v;for(const f of listeners)f(on);return on;},get on(){return on;},onToggle(f){listeners.push(f);},reach:REACH,inspect:()=>({on,level:+level.toFixed(2),trouble:+trouble.toFixed(2),patched})};
};
})(window);
