'use strict';
// The Hollow Man: the tall faceless figure who shares the dark city with you (open-world.js, only with the torch night of
// open-world-dark.js). An original figure (tools/enemies/build-stalker.py). His body walks by motion matching over the
// people's clips (watcher-body.js); on top of that this file holds his arms still, follows you with his head and nothing
// else, reaches, leans, twitches, and unfolds the limbs on his back.
//
// The rules (o.pages() is how many of the eight pages you hold):
//   four or fewer   he only walks past, somewhere at the edge of the light. He does not look for you. He is no threat.
//   more than four  he comes. He stops before you and stands in your light a moment ('look'); step away in time and he has
//                   to come again, otherwise the screen flashes and he is gone: that is one. Get out of the
//                   neighbourhood (VICINITY metres) and he has lost you; stay, and he comes again: two. The third time
//                   he takes you. He never kills: o.caught() puts you before the lodge without your pages.
//   all eight       the same, but he gives you hardly any rest. You can always outrun him.
// Page only: uses Math.random and the clock.
(function(G){
const clamp=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2,rand=(a,b)=>a+Math.random()*(b-a),wrap=a=>a-Math.round(a/TAU)*TAU;
const HEIGHT=2.78;

/* ------------------------------------------------------------------ sound: his alone, in a city with none */
function voice(){
 let noiseBuf=null,ac=null,master,hiss,hum,humOsc,buffers={},asked=false,beatAt=0;
 const muted=()=>{try{return localStorage.getItem('eden-effects-muted')==='1';}catch{return false;}};
 function wake(){if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return ac;}
  try{ac=new (G.AudioContext||G.webkitAudioContext)();}catch{return null;}
  master=ac.createGain();master.gain.value=.8;const lim=ac.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=6;lim.ratio.value=8;lim.attack.value=.002;lim.release.value=.18;master.connect(lim).connect(ac.destination);// loud when it must be, never torn
  const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(Math.random()<.004?2.6:.6);
  noiseBuf=n;const s=ac.createBufferSource();s.buffer=n;s.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=.5;hiss=ac.createGain();hiss.gain.value=0;s.connect(f).connect(hiss).connect(master);s.start();
  hum=ac.createGain();hum.gain.value=0;humOsc=[41,43.6,61.5].map(h=>{const o=ac.createOscillator();o.type='sine';o.frequency.value=h;o.connect(hum);o.start();return o;});hum.connect(master);
  return ac;}
 for(const e of ['pointerdown','keydown','touchend'])addEventListener(e,ev=>{if(ev.isTrusted!==false)wake();},{passive:true});
 function fetchAll(){if(asked||!ac)return;asked=true;const url='/assets/audio/sfx/';fetch(url+'manifest.json').then(r=>r.json()).then(async m=>{for(const g of ['heartbeat','ghost-whisper','watcher-near','jump-scare','breath-heavy','bone-crack','step-stone','gate-creak','metal-clang'])for(const f of (m.groups?.[g]||[]).slice(0,2))try{(buffers[g]??=[]).push(await ac.decodeAudioData(await (await fetch(url+f)).arrayBuffer()));}catch{}}).catch(()=>{});}
 function play(g,{gain=.5,pan=0,rate=1,far=0,at=0}={}){if(!ac||ac.state!=='running'||muted())return;const list=buffers[g];if(!list?.length)return;const s=ac.createBufferSource(),v=ac.createGain(),p=ac.createStereoPanner?.();s.buffer=list[Math.random()*list.length|0];s.playbackRate.value=rate;v.gain.value=gain;if(p){p.pan.value=clamp(pan,-1,1);s.connect(v).connect(p);}else s.connect(v);let out=p||v;if(far){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=2600-1900*far;out=out.connect(f);}out.connect(master);s.start(ac.currentTime+at);}
 return {wake,play,update(noise,near,now){if(!ac||ac.state!=='running')return;fetchAll();const m=muted()?0:1,t=ac.currentTime;hiss.gain.setTargetAtTime(noise*noise*.16*m,t,.03);hum.gain.setTargetAtTime(near*near*.34*m,t,.35);humOsc[1].frequency.setTargetAtTime(43.6+near*5,t,.5);
   if(near>.35&&now>beatAt){beatAt=now+lerpBeat(near);play('heartbeat',{gain:near*.55});}},
  // Newspaper, moving a little in a wind you cannot feel: short dry grains, to the side where it lies.
  rustle({gain=.3,pan=0}={}){if(!ac||ac.state!=='running'||muted())return;const t0=ac.currentTime,p=ac.createStereoPanner?.(),out=ac.createGain();out.gain.value=gain*6.5;/* measured: anything less is under your own footsteps */if(p){p.pan.value=clamp(pan,-1,1);out.connect(p).connect(master);}else out.connect(master);
   for(let i=0,at=0;i<5+Math.random()*5;i++,at+=.025+Math.random()*.11){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),len=.03+Math.random()*.09,v=.25+Math.random()*.75;s.buffer=noiseBuf;f.type='bandpass';f.frequency.value=2200+Math.random()*4200;f.Q.value=.8;g.gain.setValueAtTime(.0001,t0+at);g.gain.exponentialRampToValueAtTime(v,t0+at+.006);g.gain.exponentialRampToValueAtTime(.0001,t0+at+len);s.connect(f).connect(g).connect(out);s.start(t0+at,Math.random()*1.6,len+.02);}},
  click(on){if(!wake()||muted()||ac.state!=='running')return;const t=ac.currentTime;for(const [at,f,v] of [[0,on?2400:1900,.12],[.018,on?3300:1500,.07]]){const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+at+.012);o.connect(g).connect(master);o.start(t+at);o.stop(t+at+.02);}},
  hush(){if(hiss){hiss.gain.setTargetAtTime(0,ac.currentTime,.02);hum.gain.setTargetAtTime(0,ac.currentTime,.05);}}};
}
const lerpBeat=k=>(1.25-.7*k)*1000;

/* --------------------------------------------------- the picture breaks up when he is close */
function staticScreen(reduced){
 const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d'),d=g.createImageData(192,192);for(let y=0;y<192;y++){const row=Math.random()<.12?1.6:1;for(let x=0;x<192;x++){const v=Math.random()**2.2*255*row,i=(y*192+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;}}g.putImageData(d,0,0);
 const el=document.createElement('div');el.id='hollow-static';el.setAttribute('aria-hidden','true');el.style.cssText=`position:fixed;inset:0;z-index:18;pointer-events:none;opacity:0;visibility:hidden;mix-blend-mode:screen;background:url(${c.toDataURL('image/png')});background-size:384px 288px;image-rendering:pixelated`;
 const black=document.createElement('div');black.id='hollow-black';black.setAttribute('aria-hidden','true');black.style.cssText='position:fixed;inset:0;z-index:19;pointer-events:none;background:#000;opacity:0;visibility:hidden';const white=document.createElement('div');white.id='hollow-flash';white.setAttribute('aria-hidden','true');white.style.cssText='position:fixed;inset:0;z-index:20;pointer-events:none;background:#f4f1ea;opacity:0;visibility:hidden';document.body.append(el,black,white);
 let shown=0;return {set(k){k*=reduced?.35:1;if(k<.02){if(shown){shown=0;el.style.visibility='hidden';}return;}shown=k;el.style.visibility='visible';el.style.opacity=(k*.62).toFixed(3);if(!reduced)el.style.backgroundPosition=`${Math.random()*384|0}px ${Math.random()*288|0}px`;},
  white(k){white.style.visibility=k>.01?'visible':'hidden';white.style.opacity=(k*(reduced?.3:.92)).toFixed(3);},
  black(k){black.style.visibility=k>.01?'visible':'hidden';black.style.opacity=k.toFixed(2);}};
}

/* ----------------------------------------------------------------------------- material and back limbs */
function cloth(T,phone,glow){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,envMapIntensity:0});m.userData.selfLit=true;
 // The model's alpha says what a vertex is: 1 cloth, .8 shirt, .6 tie, .4 leather, .2 skin.
 m.onBeforeCompile=sh=>{sh.uniforms.faceGlow=glow;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRest;uniform float faceGlow;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float hn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
float kind=vColor.a,isSkin=1.-smoothstep(.25,.3,kind),isCloth=smoothstep(.9,.95,kind),nearK=1.-smoothstep(1.5,7.,length(vViewPosition));
{float twill=.5+.5*sin((vRest.x+vRest.z)*760.+vRest.y*1050.);float lint=hn(vRest*95.);diffuseColor.rgb*=mix(1.,.13,isCloth)*mix(1.,.72+.42*twill,isCloth*nearK)*mix(1.,.75+.5*lint,isCloth);
 float blotch=hn(vRest*17.)*.6+hn(vRest*44.)*.4,vein=smoothstep(.055,.0,abs(hn(vRest*21.+3.)-.5))*.5+smoothstep(.04,.0,abs(hn(vRest*46.+9.)-.5))*.3;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(.84+.26*blotch)*mix(vec3(1.),vec3(.76,.78,.86),vein*.55),isSkin);}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*faceGlow*(.35+.65*clamp(normal.z,0.,1.));')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=isSkin>.5?.50+.16*hn(vRest*60.):kind<.5?.24:kind<.7?.46:.93;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=mix(1.,.1,isCloth);material.specularF90*=mix(1.,.15,isCloth);');// wool does not shine: its gloss was what read as grey
 };m.customProgramCacheKey=()=>'hollow-man-6';return m;
}
function backLimbs(T,parent,phone){
 const N=phone?4:6,g=new T.CylinderGeometry(.2,1,1,7,phone?26:44,true);g.translate(0,.5,0);
 const a=new Float32Array(N*4);for(let i=0;i<N;i++){const s=i%2?1:-1,r=(i>>1)/Math.max(1,(N>>1)-1);a.set([s,r,1.5+.55*Math.sin(i*2.4)+.4*r,i*1.7],i*4);}g.setAttribute('limb',new T.InstancedBufferAttribute(a,4));
 const u={grow:{value:0},clock:{value:0},reach:{value:0}},m=new T.MeshStandardMaterial({color:0x0b0a0c,roughness:.38,metalness:0,envMapIntensity:0,side:T.DoubleSide});m.userData.selfLit=true;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);const curve=`uniform float grow,clock,reach;attribute vec4 limb;
vec3 along(float s){float L=limb.z*grow,w=limb.w,t=clock;float lift=mix(1.05,.35,limb.y);vec3 p=vec3(limb.x*(.10+.62*s+.34*s*s),lift*s-.95*s*s*(1.-.5*limb.y)+.10*sin(s*5.+t*1.1+w)*s,-.16*sin(s*3.14)+(.15+reach*1.15)*s*s);
 p+=vec3(sin(s*7.-t*2.1+w),cos(s*6.-t*1.7+w*2.),sin(s*8.-t*2.6+w*3.))*.075*s;return p*L;}`;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+curve).replace('#include <beginnormal_vertex>',`float ls=position.y;vec3 c0=along(ls),tn=normalize(along(ls+.02)-c0+vec3(0.,1e-5,0.)),bx=normalize(cross(tn,vec3(.13,.2,.97))),bz=cross(tn,bx);vec3 objectNormal=normalize(bx*normal.x+bz*normal.z);
#ifdef USE_TANGENT
 vec3 objectTangent=vec3(tangent.xyz);
#endif`).replace('#include <begin_vertex>','float rad=.021*smoothstep(0.,.25,grow)*(1.+.12*sin(ls*70.+limb.w));vec3 transformed=c0+(bx*position.x+bz*position.z)*rad;');};
 m.customProgramCacheKey=()=>'hollow-limbs-1';
 const o=new T.InstancedMesh(g,m,N),I=new T.Matrix4();for(let i=0;i<N;i++)o.setMatrixAt(i,I);o.name='Back limbs';o.frustumCulled=false;o.raycast=()=>{};o.userData.noHit=true;o.position.set(0,HEIGHT*.735,-.10);o.visible=false;parent.add(o);
 return {o,u};
}

G.createHollowMan=function(o){
 const {T,world,dark,phone=false,reduced=false}=o,P=o.pos;
 const group=new T.Group();group.name='The Hollow Man';group.visible=false;world.add(group);
 const back=backLimbs(T,group,phone),glow={value:0},mat=cloth(T,phone,glow),sound=voice(),screen=staticScreen(reduced);
 const S={mode:'away',t:0,wait:o.first??24,strikes:0,anchor:null,flash:0,passes:0,glance:1,seen:0,unseen:0,look:0,speed:0,yaw:0,y:0,vx:0,vz:0,side:1,stuck:0,blinks:0,reach:0,limbs:0,tilt:0,lean:0,trouble:0,alive:0,noise:0,close:0,held:0,takes:0,met:0,roof:false,twitch:0,tw:0,lit:0,inView:false,los:false,d:1e9};
 const v=new T.Vector3(),w=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),ID=new T.Quaternion();
 const ARM={L:new T.Vector3(.42,-.907,0).normalize(),R:new T.Vector3(-.42,-.907,0).normalize()},HANG={L:new T.Quaternion(),R:new T.Quaternion()};
 for(const s of 'LR')HANG[s].setFromUnitVectors(ARM[s],new T.Vector3(s==='L'?.13:-.13,-.99,.035).normalize());
 const face=new T.Vector3();
 /* ----------------------------------------------------------------- his body, after the clips each frame */
 let head=null;
 function pose({bone,seen,dt,t}){
  head=bone('head');const neck=bone('neck01'),sp=bone('spine01'),sp2=bone('spine02'),walking=clamp(seen.speed/1.2,0,1),stillness=1-walking;
  // The trunk: upright, held; a slow lean, a stoop when he comes for you.
  const stoop=S.stoop=(S.stoop||0)+((S.mode==='come'?.16:S.mode==='look'?.22:S.mode==='take'?.34:0)-(S.stoop||0))*Math.min(1,dt*2.2);
  sp.quaternion.slerp(ID,.55);sp2.quaternion.slerp(ID,.55);sp2.quaternion.premultiply(q.setFromAxisAngle(X,stoop*.6)).premultiply(q.setFromAxisAngle(Z,S.lean*.5));sp.quaternion.premultiply(q.setFromAxisAngle(X,stoop*.5+Math.sin(t*.9)*.012));
  // Arms: hung like wet rope. The clips barely move them; the fingers never quite stop.
  for(const s of 'LR'){const up=bone('upperarm01.'+s),lo=bone('lowerarm01.'+s),wr=bone('wrist.'+s),sg=s==='L'?1:-1;bone('clavicle.'+s).quaternion.slerp(ID,.6);
   up.quaternion.slerp(HANG[s],.80);up.quaternion.premultiply(q.setFromAxisAngle(X,Math.sin(t*.8+sg)*.02));lo.quaternion.slerp(q.setFromAxisAngle(X,-.10-stoop*.5),.80);wr.quaternion.slerp(ID,.8);
   const mine=S.reach*(s===(S.hand||'R')?1:clamp(S.reach*2-1,0,1)*.9);
   if(mine>.01){up.parent.updateWorldMatrix(true,false);up.getWorldPosition(v);w.copy(o.eye()).sub(v);w.y-=.12;w.normalize();up.parent.getWorldQuaternion(q2).invert();w.applyQuaternion(q2);q.setFromUnitVectors(ARM[s],w);up.quaternion.slerp(q,mine);lo.quaternion.slerp(q.setFromAxisAngle(X,-.16+Math.sin(t*2.3)*.05),mine);wr.quaternion.slerp(q.setFromAxisAngle(X,-.25),mine);}
   for(let f=0;f<5;f++)for(let k=0;k<3;k++){const b=bone('f'+f+'abc'[k]+'.'+s);if(!b)continue;const curl=(.16+.10*k)*(1-mine*1.35)+.10*Math.sin(t*(1.1+.13*f)+f*1.4+k*.7+(s==='L'?2:0));// curls towards the palm, across the hand's own axis
     q.setFromAxisAngle(Z,-sg*curl*(f?1:.5));b.quaternion.copy(q);}}
  // The head follows you whatever the body does. It gets there a little too smoothly, and now and then it slips.
  group.getWorldQuaternion(q2).invert();neck.updateWorldMatrix(true,false);neck.getWorldPosition(v);w.copy(o.eye()).sub(v).applyQuaternion(q2);const yaw=clamp(Math.atan2(w.x,w.z),-1.45,1.45)*S.glance,pitch=clamp(-Math.atan2(w.y,Math.hypot(w.x,w.z)),-.7,.95)*S.glance,k=1-Math.exp(-dt*5);
  S.hy=(S.hy||0)+(yaw-(S.hy||0))*k;S.hp=(S.hp||0)+(pitch-stoop*1.1-(S.hp||0))*k;
  S.tilt+=((S.lit>.1&&S.mode!=='pass'?.40*S.side:Math.sin(t*.31)*.10)-S.tilt)*Math.min(1,dt*.8);
  if(S.tw>0)S.tw-=dt;else if(Math.random()<dt*(.12+S.trouble*2.2)){S.tw=.05+Math.random()*.08;S.twitch=rand(-.5,.5);}
  const slip=S.tw>0&&!reduced?S.twitch:0;neck.quaternion.slerp(ID,.85);head.quaternion.slerp(ID,.9);
  neck.quaternion.premultiply(q.setFromEuler(e.set(S.hp*.45,S.hy*.45+slip*.3,S.tilt*.35)));head.quaternion.premultiply(q.setFromEuler(e.set(S.hp*.55,S.hy*.55+slip,S.tilt*.65-slip*.6)));
 }
 G.EdenWatcherBody?.dress(T,group,{height:HEIGHT,slim:1,url:'/assets/enemies/hollow-man.glb?v=1',material(n){n.material=mat;n.receiveShadow=true;},pose,stride:true});

 /* ------------------------------------------------------------------ where he may stand, what he can see */
 const inWall=(x,z,y,m=.42)=>{for(const b of o.walls()){if(Math.abs(x-b[0])<b[2]/2+m&&Math.abs(z-b[1])<b[3]/2+m&&(b[4]??9)>y+.55&&(b[5]||0)<y+2.4)return true;}return false;};
 function clear(ax,ay,az,bx,by,bz){const dx=bx-ax,dy=by-ay,dz=bz-az;for(const b of o.walls()){let t0=0,t1=1;const lo=[b[0]-b[2]/2,b[5]||-4,b[1]-b[3]/2],hi=[b[0]+b[2]/2,b[4]??9,b[1]+b[3]/2],p=[ax,ay,az],d=[dx,dy,dz];let hit=true;
   for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-9){if(p[k]<lo[k]||p[k]>hi[k]){hit=false;break;}continue;}let a=(lo[k]-p[k])/d[k],c=(hi[k]-p[k])/d[k];if(a>c){const s=a;a=c;c=s;}if(a>t0)t0=a;if(c<t1)t1=c;if(t0>t1){hit=false;break;}}
   if(hit&&t1>0&&t0<.985)return false;}return true;}
 const looking=(x,z,y)=>{const a=wrap(Math.atan2(x-P.x,z-P.z)-o.yaw());return Math.abs(a)<(phone?.75:.82);};
 function sense(){S.d=Math.hypot(group.position.x-P.x,group.position.z-P.z);S.inView=looking(group.position.x,group.position.z);S.los=group.visible&&(clear(P.x,P.y,P.z,group.position.x,S.y+2.4,group.position.z)||clear(P.x,P.y,P.z,group.position.x,S.y+1.4,group.position.z));
  if(S.inView&&S.los){v.set(group.position.x-o.origin.x,S.y+1.9,group.position.z-o.origin.z);S.lit=dark.lit(v);w.copy(v).setY(S.y+.9);S.lit=Math.max(S.lit,dark.lit(w));}else S.lit=0;}
 // A place for him: how far, which way from where you look (0 ahead, π behind), and whether you could see him there.
 function place(near,far,from,spread,{see=null,roof=false,force=false}={}){
  let best=null,bs=-1e9;const roofs=roof?o.roofs?.()||[]:[];
  for(let i=0;i<(roof?roofs.length:30);i++){let x,z,y,score=Math.random();
   if(roof){const b=roofs[i];y=b[4];x=clamp(P.x,b[0]+.6,b[3]-.6);z=clamp(P.z,b[1]+.6,b[2]-.6);const d=Math.hypot(x-P.x,z-P.z),h=y-(P.y-1.75);if(d<near||d>far||h<3.5||h>15)continue;}
   else{const a=o.yaw()+from+rand(-spread,spread),d=rand(near,far);x=P.x+Math.sin(a)*d;z=P.z+Math.cos(a)*d;y=o.ground(x,z,P.y-1.75);if(Math.abs(y-(P.y-1.75))>7||inWall(x,z,y,.6))continue;
    // Beside something: a corner to stand at says he was always there.
    if(inWall(x,z,y,2.2))score+=.9;}
   const los=clear(P.x,P.y,P.z,x,y+2.4,z);if(see!==null&&los!==see)continue;v.set(x-o.origin.x,y+1.6,z-o.origin.z);if(!force&&los&&looking(x,z)&&dark.lit(v)>.03)continue;
   if(score>bs){bs=score;best={x,z,y};}}
  if(!best)return false;group.position.set(best.x,best.y,best.z);S.y=best.y;S.roof=roof;S.yaw=Math.atan2(P.x-best.x,P.z-best.z);group.rotation.y=S.yaw;S.vx=S.vz=0;group.visible=true;S.stuck=0;S.side=Math.random()<.5?-1:1;return true;}
 const go=(mode,t=0)=>{S.mode=mode;S.t=t;S.seen=S.unseen=S.look=S.held=0;};
 const vanish=(wait,cut=0)=>{if(cut)dark.cut(cut);group.visible=false;S.reach=0;S.blinks=0;S.wait=wait;go('away');};
 const pan=()=>{const a=wrap(Math.atan2(group.position.x-P.x,group.position.z-P.z)-o.yaw());return -Math.sin(a);};

 /* ----------------------------------------------------------------------------------------------- walking */
 function step(dt,tx,tz,speed){
  let ang=Math.atan2(tx-group.position.x,tz-group.position.z),free=false;const px=group.position.x,pz=group.position.z;
  if(speed>.05){S.offT=(S.offT||0)-dt;const keep=S.offT>0?[S.off||0]:[];for(const off of [...keep,0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3]){const a=ang+off*S.side;if(!inWall(px+Math.sin(a)*1.15,pz+Math.cos(a)*1.15,S.y,.32)){ang=a;free=true;if(off!==S.off){S.off=off;S.offT=off?.7:0;}break;}}if(!free)speed=0;}
  const k=1-Math.exp(-dt*(speed>.05?2.2:3.4));S.vx+=(Math.sin(ang)*speed-S.vx)*k;S.vz+=(Math.cos(ang)*speed-S.vz)*k;const nx=px+S.vx*dt,nz=pz+S.vz*dt;
  if(!inWall(nx,nz,S.y,.28)){group.position.x=nx;group.position.z=nz;S.stuck=Math.max(0,S.stuck-dt);}else{S.vx=S.vz=0;S.stuck+=dt;S.side*=Math.random()<dt*2?-1:1;}
  const going=Math.hypot(S.vx,S.vz),want=going>.35?Math.atan2(S.vx,S.vz):Math.atan2(P.x-group.position.x,P.z-group.position.z),turn=wrap(want-S.yaw);S.yaw+=clamp(turn,-dt*2.6,dt*(going>.35?1.9:2.4))*(Math.abs(turn)<.04?.2:1);group.rotation.y=S.yaw;
  if(!S.roof){const y=o.ground(group.position.x,group.position.z,S.y);S.y+=(y-S.y)*Math.min(1,dt*9);}group.position.y=S.y;S.speed=going;}

 // In the fog he is on you before you see him, so he comes closer before he stops, and crosses just ahead of you.
 const FOG=G.OpenWorldHunt?.SIGHT||0,VICINITY=48,LOOK=FOG?FOG*.8:4.9,held=()=>o.pages?.()||0;let senseAt=0,passTo=null;
 const outrun=()=>S.anchor&&Math.hypot(P.x-S.anchor.x,P.z-S.anchor.z)>VICINITY;
 const rest=n=>n>=8?rand(7,12):rand(24,40)-(n-5)*5;
 function lost(){const had=S.strikes;S.strikes=0;S.anchor=null;vanish(rest(held()));if(had)o.lost?.();}
 function reached(){
  S.strikes++;S.anchor={x:P.x,z:P.z};
  if(S.strikes>=3){go('take');S.takes++;S.hand=Math.random()<.5?'L':'R';o.hold(true);sound.play('jump-scare',{gain:2.2});sound.play('bone-crack',{gain:1.1,at:.5});dark.cut(.12);
   const a=o.yaw();group.position.set(P.x+Math.sin(a)*1.15,S.y=P.y-1.75,P.z+Math.cos(a)*1.15);S.yaw=a+Math.PI;group.rotation.y=S.yaw;return;}
  S.flash=1;sound.play('watcher-near',{gain:.75,pan:pan(),rate:.8});sound.play('jump-scare',{gain:1.1});vanish(3.2+rand(0,1.4),.55);o.flashed?.(S.strikes);}
 // The first four pages: nothing threatens you, and the city still lets you know. Each page you lift makes the torch dip
 // and something far off move, once, behind you. And now and then, when you stop walking, one step more is heard.
 const D={n:0,at:0,walk:0,echo:0,omens:0,echoes:0};
 function dread(dt,now,n){
  if(n>D.n&&n<=8)D.at=now+(n===5?700:rand(2200,4800));if(n!==D.n)D.n=n;
  if(o.safe?.()||S.mode==='take'){D.at=0;D.walk=0;return;}
  if(D.at&&now>D.at){D.at=0;D.omens++;const side=rand(.35,.85)*(Math.random()<.5?-1:1);
   if(n===5){dark.cut(.7);sound.play('watcher-near',{gain:1.1,rate:.55,far:.5});}
   else{dark.shiver?.(.55+n*.08);const [g,gain,rate]=[['metal-clang',.5,.7],['gate-creak',.6,.75],['ghost-whisper',.7,.8],['step-stone',1.2,.8]][clamp(n,1,4)-1];sound.play(g,{gain,rate,pan:side,far:n<3?.8:.35});if(n===4)for(let k=1;k<5;k++)sound.play('step-stone',{gain:1.2-.12*k,rate:.8,pan:side*(1-k*.12),far:.4,at:k*.62});}}
  const v=o.speed();if(v>1.6)D.walk+=dt;else{if(v<.5&&D.walk>5&&n>0&&now>D.echo&&Math.random()<.4){D.echo=now+rand(45000,80000);D.echoes++;const p=rand(-.6,.6);sound.play('step-stone',{gain:.9,rate:.82,pan:p,far:.3,at:.42});if(n>2)sound.play('step-stone',{gain:.75,rate:.8,pan:p,far:.35,at:1.05});}if(v<.5)D.walk=0;}
 }
 function update(dt,now){
  const n=held(),after=n>4;dread(dt,now,n);S.t+=dt;S.alive+=dt;S.speed=S.speed||0;
  const fx=group.position.x,fz=group.position.z;
  if(group.visible&&now>senseAt){senseAt=now+60;sense();}
  const watched=group.visible&&S.inView&&S.los,lit=watched&&S.lit>.1;if(lit)S.met++;
  const safe=!!o.safe?.();
  if(safe&&S.mode!=='take'){if(S.mode!=='away')vanish(rand(8,14));S.wait=Math.max(S.wait,S.t+4);if(S.strikes)lost();}
  if(!after&&S.mode==='come'){S.strikes=0;S.anchor=null;vanish(rand(20,34));}
  if(S.strikes&&S.mode!=='take'&&outrun())lost();
  S.glance+=((S.mode==='pass'?(S.t>4&&S.t<6.2?.9:.0):1)-S.glance)*Math.min(1,dt*2.4);
  switch(S.mode){
   case 'away':if(S.t<S.wait||safe)break;
    if(after){if(place(S.strikes?12:15,S.strikes?17:23,Math.PI,S.strikes?2.2:1.7,{})){if(!S.anchor)S.anchor={x:P.x,z:P.z};go('come');}else S.wait=S.t+1.5;}
    // A figure crossing the end of the street. It starts just outside the beam and walks through it.
    else{const sd=Math.random()<.5?-1:1;if(FOG?place(5.2,6.2,sd*1.02,.08,{see:true}):place(15,27,sd*.62,.16,{see:true})){const a=o.yaw()-sd*Math.PI/2+rand(-.25,.25)*(FOG?.3:1);passTo={x:group.position.x+Math.sin(a)*70,z:group.position.z+Math.cos(a)*70};S.yaw=a;group.rotation.y=a;S.glance=0;S.passes++;S.seen=0;go('pass');}else S.wait=S.t+1.2;}break;
   case 'pass':step(dt,passTo.x,passTo.z,1.3);if(lit)S.seen+=dt;
    if(S.d<(FOG?1.5:10))vanish(rand(30,52),.4);
    else if(S.t>19||S.stuck>1||S.seen>.6&&!watched&&S.t>4)vanish((S.seen>.5?rand(34,60):rand(9,16))*(1-n*.09));break;
   case 'come':{// Slower than you can run, and he does not stop.
    const sp=n>=8?4.15:3.0+(n-5)*.3;step(dt,P.x,P.z,Math.min(sp,1.6+S.t*1.1));S.reach+=(clamp((9-S.d)/4.5,0,1)-S.reach)*Math.min(1,dt*2);
    if(S.d<LOOK&&Math.abs(P.y-1.75-S.y)<3&&(S.los||S.d<2)){go('look');sound.play(S.inView?'watcher-near':'breath-heavy',{gain:S.inView?.3:.6,pan:pan(),rate:.8});break;}
    if(S.d>42||S.stuck>1.3||S.t>30&&!watched){if(S.strikes||n>=8){if(!place(14,21,Math.PI,2.4,{}))S.stuck=0;else S.t=1;}else lost();}}break;
   // He stands there. The torch steadies on him: you see exactly what he is. Behind you, he waits for you to turn round.
   case 'look':{step(dt,group.position.x,group.position.z,0);S.reach+=((S.held>.5?.45:.1)-S.reach)*Math.min(1,dt*1.6);if(lit)S.held+=dt;
    if(S.d>LOOK+3.4){S.reach=0;go('come');break;}
    if(S.held>1.35||S.t>3.6)reached();}break;
   case 'take':{S.vx=S.vz=0;S.speed=0;S.reach+=(.16-S.reach)*Math.min(1,dt*4);/* the arms open; nothing comes between his face and you */group.rotation.y=S.yaw;group.position.y=S.y;S.lit=1;S.d=1;S.los=S.inView=true;face.set(group.position.x,S.y+HEIGHT*.9,group.position.z);if(head){head.getWorldPosition(face);face.x+=o.origin.x;face.z+=o.origin.z;face.y+=.07;}o.face(face,dt);
     if(S.t>1.7){S.flash=1;screen.white(1);group.visible=false;S.reach=0;S.strikes=0;S.anchor=null;vanish(rand(45,70));o.caught();o.hold(false);S.fade=1;screen.black(1);}}break;}
  if(S.flash>0){S.flash=Math.max(0,S.flash-dt*(S.fade>0?1.1:1.9));screen.white(S.flash**1.5);}
  if(S.fade>0){S.fade=Math.max(0,S.fade-dt*.55);screen.black(Math.min(1,S.fade*1.3));}
  glow.value+=((S.mode==='take'?.55:S.mode==='look'&&lit?.03:0)-glow.value)*Math.min(1,dt*6);
  // What his nearness does to the light, the picture and the silence.
  // Walking past he disturbs nothing but a flicker when the light finds him.
  const passing=S.mode==='pass',near=group.visible?clamp(1-(S.d-3)/19,0,1):0,want=S.mode==='take'?.35:passing?(lit?.13:0):S.mode==='look'?(S.held>1?.5:.05):lit?.10+near*.26:near*.5;
  S.trouble+=(want-S.trouble)*(1-Math.exp(-dt*(want>S.trouble?6:2.2)));dark.trouble=S.trouble;dark.dim=S.mode==='take'?.35:1-.62*clamp((9-S.d)/5,0,1)*(group.visible&&lit&&!passing?1:0);/* close to, the beam would bleach the black out of his suit */screen.set(S.mode==='take'?.16+.16*Math.random():S.trouble>.4?(S.trouble-.4)*.62*(.6+.4*Math.random()):0);
  sound.update(S.trouble,passing?near*.25:near,now);
  const lw=S.mode==='take'||S.mode==='look'?1:S.mode==='come'?clamp((13-S.d)/8,0,1):0;S.limbs+=(lw-S.limbs)*Math.min(1,dt*(lw>S.limbs?1.6:3));back.o.visible=group.visible&&S.limbs>.02;back.u.grow.value=S.limbs;back.u.clock.value=now/1000;back.u.reach.value=S.reach;
 }
 return {group,update,sound,material:mat,
  // The warm-up (open-world.js) looks at him once before anyone plays.
  show(on){if(S.mode==='take')return;group.visible=!!on;back.o.visible=!!on;if(!on)go('away');},
  pose_at(x,z){group.position.set(x,o.ground(x,z,P.y-1.75),z);},
  hide(){if(S.mode!=='take')vanish(rand(20,34));},taking:()=>S.mode==='take',
  inspect:()=>({mode:S.mode,visible:group.visible,x:+group.position.x.toFixed(2),y:+S.y.toFixed(2),z:+group.position.z.toFixed(2),d:+S.d.toFixed(1),lit:+S.lit.toFixed(2),los:S.los,inView:S.inView,speed:+S.speed.toFixed(2),pages:held(),strikes:S.strikes,passes:S.passes,seen:+S.seen.toFixed(1),trouble:+S.trouble.toFixed(2),limbs:+S.limbs.toFixed(2),reach:+S.reach.toFixed(2),takes:S.takes,omens:D.omens,echoes:D.echoes,body:group.userData.watcherBody,motion:group.userData.watcherMotion?.()||null}),
  // For looking at him: put him somewhere in a mode.
  _debug:{at(x,z,mode='pass',t=0){S.y=o.ground(x,z,P.y-1.75);S.roof=false;group.position.set(x,S.y,z);S.yaw=Math.atan2(P.x-x,P.z-z);group.rotation.y=S.yaw;group.visible=true;S.vx=S.vz=0;passTo={x:x+40,z};go(mode,t);sense();},place,go,S}};
};
})(window);
