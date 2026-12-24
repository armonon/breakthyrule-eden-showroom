'use strict';
// A garment made in the Garment Lab, worn in the game: cloth cut from the wearer's own body (whoever they are), so it
// fits and bends with them. Colour, cut and prints come from what the Lab kept (site/shirts.mjs); eden-bag.js decides
// when it is on. Hems, cuffs and the neckline are cut in the shader, so they are clean lines at any detail.
(()=>{
 const CUTS={
  tee:{off:.013,sleeve:.74,hem:-.055},tshirt:{off:.013,sleeve:.74,hem:-.055},crop:{off:.013,sleeve:.74,hem:.1},
  longsleeve:{off:.013,sleeve:1.9,hem:-.055},crewneck:{off:.02,sleeve:1.9,hem:-.035,rib:.05},hoodie:{off:.026,sleeve:1.9,hem:-.035,rib:.055,hood:true,pocket:true},
  dress:{off:.02,sleeve:.6,hem:-.34},custom:{off:.013,sleeve:.74,hem:-.055},
  shorts:{legs:.92,off:.02},skirt:{legs:.8,off:.035},sweatpants:{legs:1.94,off:.018,rib:.05},trousers:{legs:1.96,off:.018}
 };
 const images=new Map(),blank=T=>images.get('')||images.set('',(()=>{const t=new T.DataTexture(new Uint8Array(4),1,1);t.needsUpdate=true;return t;})()).get('');
 function picture(T,src){if(!src||!/^data:image\/(webp|png|jpeg);/.test(src))return null;let t=images.get(src);if(!t){const i=new Image();t=new T.Texture(i);i.onload=()=>{t.needsUpdate=true;};i.src=src;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;images.set(src,t);}return t;}
 const HOUSE='#b9b0a2';
 function colourOf(c={}){if(c.color==='black')return '#17181b';if(c.color==='white')return '#eeeae0';const h=c.customColor||c.colour||c.fabricColor||(/^#/.test(c.color||'')?c.color:'');return /^#[0-9a-f]{6}$/i.test(h)?h:c.color==='random'?HOUSE:'#eeeae0';}

 function dress(T,model,shirt){
  const sk=model.skeleton,B=model.byName;if(!sk||!B?.neck01||!shirt)return null;
  const c=shirt.config||{},cut=CUTS[c.garment||c.kind]||CUTS.tee;
  const at=n=>{const i=sk.bones.indexOf(B[n]);return i<0?null:new T.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert());};
  const neck=at('neck01'),hip=at('upperleg01.L'),sides=['L','R'].map(s=>({s,x:Math.sign((at('upperarm01.'+s)?.x??0)-(neck?.x??0)),sh:at('upperarm01.'+s),el:at('lowerarm01.'+s),wr:at('wrist.'+s),th:at('upperleg01.'+s),kn:at('lowerleg01.'+s),an:at('foot.'+s)}));
  if(!neck||!hip||sides.some(a=>!a.sh||!a.el||!a.wr||!a.kn||!a.an))return null;
  const H=neck.y/1.47,mid=neck.x,made=[],kinds=sk.bones.map(b=>{const n=b.name;if(/upperarm|shoulder/.test(n))return 1;if(/lowerarm/.test(n))return 2;if(/upperleg/.test(n))return 3;if(/lowerleg/.test(n))return 4;if(/head|jaw|eye|tongue|levator|oculi|oris|risorius|temporalis|special/.test(n))return 6;if(/wrist|thumb|index|middle|ring|pinky|finger|metacarpal|hand/.test(n))return 7;if(/foot|toe/.test(n))return 8;if(/neck/.test(n))return 5;return 0;});
  // How far down a limb a point is, in limb lengths: 0 at the first joint, 1 at the second, 2 at the third.
  const p=new T.Vector3(),q=new T.Vector3(),ax=new T.Vector3();
  function along(a,b,d,pt){ax.subVectors(b,a);let t=q.subVectors(pt,a).dot(ax)/ax.lengthSq();if(t<=1)return [t,ax.length()];ax.subVectors(d,b);t=q.subVectors(pt,b).dot(ax)/ax.lengthSq();return [1+Math.max(0,t),ax.length()];}
  const waist=hip.y+.115*H,hemY=hip.y+(cut.hem||0)*H,collar=neck.y+(cut.hood?.022:.004)*H;
  const uniforms={uFront:{value:blank(T)},uBack:{value:blank(T)},uF:{value:new T.Vector4()},uB:{value:new T.Vector4()},uRib:{value:(cut.rib||0)*H},uPocket:{value:cut.pocket?new T.Vector4(mid,hip.y+.13*H,.125*H,.085*H):new T.Vector4()}};
  // Prints: where the Lab put them, measured from the collar down and the middle out.
  for(const [side,map,box] of [['front','uFront','uF'],['back','uBack','uB']]){const k=shirt.prints?.[side],t=k&&picture(T,k.image);if(!t)continue;uniforms[map].value=t;const w=Math.min(k.w,k.w>.23?.21:.168)*H;uniforms[box].value.set(mid+k.x*H,collar-k.drop*H*.94,w,w*k.h/k.w);}
  if(!shirt.prints&&c.product==='made'&&shirt.image&&!cut.legs){const t=picture(T,shirt.image);if(t){uniforms.uFront.value=t;uniforms.uF.value.set(mid,neck.y-.24*H,-.17*H,.2*H);}}// a pattern: the middle of its own photograph, faded into the cloth
  const material=new T.MeshStandardMaterial({color:colourOf(c),roughness:.93,metalness:0,side:T.DoubleSide,envMapIntensity:.55});material.name='Worn garment';
  material.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aCut;attribute vec4 aBind;varying float vCut;varying vec4 vBind;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCut=aCut;vBind=aBind;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vCut;varying vec4 vBind;uniform sampler2D uFront,uBack;uniform vec4 uF,uB,uPocket;uniform float uRib;\nvec4 wornPrint(sampler2D m,vec4 r,float flip){if(r.w<=0.)return vec4(0.);float whole=step(0.,r.z);vec2 d=vec2((vBind.x-r.x)*flip/abs(r.z),(vBind.y-r.y)/r.w);if(max(abs(d.x),abs(d.y))>1.)return vec4(0.);vec2 uv=whole>.5?d*.5+.5:vec2(.5,.56)+d*vec2(.17,.17);vec4 c=texture2D(m,uv);c.a*=1.-smoothstep(.975,.99,max(abs(d.x),abs(d.y)));if(whole<.5)c.a*=(1.-smoothstep(.6,1.,abs(d.x)))*(1.-smoothstep(.6,1.,abs(d.y)));return c;}')
    .replace('#include <color_fragment>',`#include <color_fragment>
     if(vCut<0.)discard;
     float knit=.965+.035*sin(vBind.y*2400.)*sin(vBind.x*2400.);diffuseColor.rgb*=knit;
     if(uRib>0.&&vCut<uRib){diffuseColor.rgb*=.9+.1*step(0.,sin((abs(vBind.x)+abs(vBind.z))*900.));diffuseColor.rgb*=1.-.3*(1.-smoothstep(0.,.0022,abs(vCut-uRib)));}
     else if(uRib<=0.)diffuseColor.rgb*=1.-.2*(1.-smoothstep(.0,.0014,abs(vCut-.017)));
     if(uPocket.z>0.&&vBind.w>0.){vec2 k=(vBind.xy-uPocket.xy)/uPocket.zw;float w=1.-max(0.,k.y+.1)*.34,e=max(abs(k.x)/w,abs(k.y));diffuseColor.rgb*=1.-.34*(1.-smoothstep(0.,.022,abs(e-1.)));}
     vec4 ink=vBind.w>0.?wornPrint(uFront,uF,1.):wornPrint(uBack,uB,-1.);diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,ink.a*(1.-.06*(1.-knit)*28.));`);};
  material.customProgramCacheKey=()=>'worn-garment-3';
  const sources=[];model.root.traverse(n=>{if(n.isSkinnedMesh&&!n.userData.worn&&n.skeleton===sk&&!/hair|brow|lash|eye|teeth|tongue|glasses/i.test(n.name+' '+[].concat(n.material).map(m=>m?.name).join(' ')))sources.push(n);});
  for(const src of sources){
   const g=src.geometry,P=g.attributes.position,N=g.attributes.normal,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;if(!P||!SI||!SW)continue;if(!N)g.computeVertexNormals();
   const n=P.count,cutAt=new Float32Array(n).fill(-9),nb=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(src.bindMatrix),pos=new Float32Array(n*3),bind=new Float32Array(n*4),inv=src.bindMatrix.clone().invert();
   for(let i=0;i<n;i++){
    const w=[0,0,0,0,0,0,0,0,0];for(let k=0;k<4;k++)w[kinds[SI.getComponent(i,k)]??0]+=SW.getComponent(i,k);
    p.fromBufferAttribute(P,i).applyMatrix4(src.bindMatrix);nb.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(nm).normalize();
    const S=(p.x-mid)*sides[0].x>=0?sides[0]:sides[1];let d;
    if(cut.legs){if(w[1]+w[2]+w[7]+w[6]>.4)d=-9;else{const [t,L]=along(S.th,S.kn,S.an,p);d=Math.min(waist-p.y,p.y>hip.y?9:(cut.legs-t)*L);if(w[8]>.5)d=-.02;}}
    else{const arm=w[1]+w[2]+w[7],up=collar-p.y-.3*Math.max(0,p.z-neck.z);
     const [t,L]=along(S.sh,S.el,S.wr,p),sleeve=(cut.sleeve-t)*L,body=Math.min(p.y-hemY,w[6]>.6?-.05:up);
     // Arms hang past the hem, so the hem does not cut them; the two rules meet at the shoulder.
     d=arm>.5?Math.min(sleeve,w[7]>.6?-.03:9):Math.min(body,arm>.08?Math.max(sleeve,0)+.02:9);if(w[4]+w[8]>.5)d=-9;}
    cutAt[i]=d;
    // Cloth stands off the body, a little looser towards the hem.
    const loose=cut.legs?0:.012*Math.max(0,Math.min(1,(neck.y-.3*H-p.y)/(.3*H)))*(w[0]+w[3]),o=(cut.off+loose)*H;
    bind.set([p.x,p.y,p.z,nb.z],i*4);p.addScaledVector(nb,o).applyMatrix4(inv);pos.set([p.x,p.y,p.z],i*3);
   }
   const idx=g.index,count=idx?idx.count:n,keep=[];for(let i=0;i<count;i+=3){const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,e=idx?idx.getX(i+2):i+2;if((cutAt[a]>0||cutAt[b]>0||cutAt[e]>0)&&Math.min(cutAt[a],cutAt[b],cutAt[e])>-.5*H)keep.push(a,b,e);}
   if(keep.length<30)continue;
   const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(pos,3));G.setAttribute('normal',g.attributes.normal.clone());G.setAttribute('skinIndex',SI);G.setAttribute('skinWeight',SW);G.setAttribute('aCut',new T.BufferAttribute(cutAt,1));G.setAttribute('aBind',new T.BufferAttribute(bind,4));G.setIndex(keep);
   const m=new T.SkinnedMesh(G,material);m.name='Worn garment';m.bind(sk,src.bindMatrix);m.bindMode=src.bindMode;m.frustumCulled=false;m.castShadow=src.castShadow;m.receiveShadow=true;m.userData.worn=m.userData.noHit=true;m.raycast=()=>{};m.position.copy(src.position);m.quaternion.copy(src.quaternion);m.scale.copy(src.scale);src.parent.add(m);made.push(m);
  }
  if(cut.hood&&made.length){const i=sk.bones.indexOf(B.neck01),g=new T.TorusGeometry(.083*H,.034*H,10,26,Math.PI*1.5);g.rotateZ(Math.PI*.75);g.scale(1,1.05,1.15);g.rotateX(-Math.PI/2-.32);g.translate(mid,neck.y+.004*H,neck.z-.026*H);const n=g.attributes.position.count;g.setAttribute('aCut',new T.BufferAttribute(new Float32Array(n).fill(.5),1));g.setAttribute('aBind',new T.BufferAttribute(new Float32Array(n*4),4));
   const bone=B.spine01||B.neck01,j=sk.bones.indexOf(bone),m=new T.Mesh(g,material);m.matrixAutoUpdate=false;m.matrix.copy(sk.boneInverses[j]);m.castShadow=true;m.userData.worn=m.userData.noHit=true;m.raycast=()=>{};bone.add(m);made.push(m);void i;}
  if(!made.length){material.dispose();return null;}
  return {bone:B.neck01,remove(){for(const m of made){m.parent?.remove(m);m.geometry.dispose();}material.dispose();}};
 }
 window.EdenShirt={dress,colourOf,can:c=>!!CUTS[c?.garment||c?.kind]};
})();
