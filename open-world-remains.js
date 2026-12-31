'use strict';
// What the people of the dead city left behind (open-world.js makes it before the city's match, so pages, guns and paths
// are laid round it): carts, trunks, beds and wheelchairs out in the street, and newspaper everywhere. Old wood and iron
// from the workshop's own library (assets/world-props), each kind drawn once for all its copies. Places come from the
// seed: near a wall, with room to walk on every side, never at a door. They are walls of the district like any other
// (you vault them, they stop bullets, the lodge walks round them).
//   const r = createRemains({T, scene, walls, core, ground, seed, phone, keep:[[x,z,r]...]});  await r.ready;  r.group
(function(G){
 // file, how many, its box in metres [w,h,d], share lying on their side
 const KINDS=[
  ['ancient-wood-cart-v001',5,[1.23,1.70,2.60],0],['chipped-iron-wheelchair-v001',5,[.95,.98,.71],.4],
  ['chipped-iron-gurney-v001',3,[1.95,1.45,1.01],.34],['ancient-iron-gurney-v001',3,[1.90,1.70,.96],.34],
  ['chipped-iron-asylum-bed-v001',4,[1.26,1.47,2.00],.25],['ancient-wood-crate-v001',12,[.75,.80,.65],0],
  ['ancient-wood-barrel-v001',10,[.72,.84,.72],.5],['ancient-wood-filing-cabinet-v001',4,[.50,1.33,.47],.75],
  ['ancient-wood-signpost-v001',3,[1.67,2.30,.28],0],['ancient-wood-banquet-table-v001',3,[2.20,1.41,1.41],0],
  ['ancient-wood-bookcase-v002',3,[1.90,1.83,.99],0]];
 G.createRemains=function({T,scene,walls,core,ground,seed=7,phone=false,keep=[]}){
  let s=(seed^0x5eed)>>>0;const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  const group=new T.Group();group.name='Remains';scene.add(group);const mine=[],spots=[],PASS=1.5;
  const gap=(x,z,hw,hd)=>{let g=1e9;for(const [wx,wz,w,d] of walls){const dx=Math.max(Math.abs(x-wx)-w/2-hw,0),dz=Math.max(Math.abs(z-wz)-d/2-hd,0);g=Math.min(g,Math.hypot(dx,dz));if(g<PASS)break;}return g;};
  const level=(x,z,r)=>{const y=ground(x,z);for(const [a,b] of [[r,r],[-r,r],[r,-r],[-r,-r]])if(Math.abs(ground(x+a,z+b)-y)>.06)return null;return y;};
  for(const [file,count,[w,h,d],fall] of KINDS){const list=[];spots.push({file,list,size:[w,h,d]});
   for(let i=0,n=phone?Math.ceil(count*.6):count;i<n;i++)for(let k=0;k<90;k++){
    const x=core.minX+8+rnd()*(core.maxX-core.minX-16),z=core.minZ+8+rnd()*(core.maxZ-core.minZ-16),turn=(rnd()<.5?0:Math.PI/2)+(rnd()<.5?0:Math.PI)+(rnd()-.5)*.5,down=rnd()<fall;
    const bw=down?h:w,bh=down?w:h,c=Math.abs(Math.cos(turn)),q=Math.abs(Math.sin(turn)),fw=bw*c+d*q,fd=bw*q+d*c;
    if(keep.some(([a,b,r])=>Math.hypot(x-a,z-b)<r))continue;const g=gap(x,z,fw/2,fd/2);if(g<PASS||g>6)continue;const y=level(x,z,Math.max(fw,fd)/2);if(y===null)continue;
    list.push({x,y,z,turn,down,bh});const wall=[x,z,fw*.9,fd*.9,y+bh];walls.push(wall);mine.push(wall);break;}}
  // Newspaper: thick against the walls and round what was dropped, thin in the open.
  const N=phone?110:280,sheet=(()=>{const c=document.createElement('canvas');c.width=128;c.height=176;const q=c.getContext('2d');q.fillStyle='#b9ae92';q.fillRect(0,0,128,176);q.fillStyle='#3c352b';q.fillRect(9,9,110,14);q.globalAlpha=.7;for(const a of [9,48,87])for(let y=32;y<168;y+=4)if(!(a===48&&y<84))q.fillRect(a,y,32-(y*7%9),1.6);q.fillRect(48,32,32,46);q.globalAlpha=.22;q.fillStyle='#4a3a20';for(let i=0;i<14;i++){q.beginPath();q.arc(rnd()*128,rnd()*176,4+rnd()*22,0,7);q.fill();}
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;const g=new T.PlaneGeometry(.30,.42,3,3).rotateX(-Math.PI/2),a=g.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,.006+.05*Math.pow(Math.abs(a.getX(i)/.15),3)*(a.getZ(i)>0?1:.2));g.computeVertexNormals();
   const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({map,roughness:.95,metalness:0,side:T.DoubleSide,envMapIntensity:0}),N);m.name='Old newspaper';m.receiveShadow=true;m.raycast=()=>{};m.frustumCulled=false;
   const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),Z=new T.Vector3(1,1,1),tint=new T.Color();let n=0;const big=mine.slice();
   for(let k=0;n<N&&k<N*12;k++){let x,z;if(big.length&&rnd()<.4){const b=big[rnd()*big.length|0],t=rnd()*7,r=.7+rnd()*rnd()*3.5;x=b[0]+Math.sin(t)*r;z=b[1]+Math.cos(t)*r;}else{x=core.minX+4+rnd()*(core.maxX-core.minX-8);z=core.minZ+4+rnd()*(core.maxZ-core.minZ-8);}
    let near=1e9;for(const [wx,wz,w,d] of walls)near=Math.min(near,Math.hypot(Math.max(Math.abs(x-wx)-w/2,0),Math.max(Math.abs(z-wz)-d/2,0)));if(near<.25||near>2.2&&rnd()<.75)continue;const y=level(x,z,.3);if(y===null)continue;
    m.setMatrixAt(n,M.compose(P.set(x,y+.004+n%7*.0012,z),Q.setFromEuler(E.set((rnd()-.5)*.12,rnd()*7,(rnd()-.5)*.12)),Z));m.setColorAt(n,tint.setScalar(.6+rnd()*.4));n++;}
   m.count=n;group.add(m);return m;})();
  const ready=Promise.all(spots.filter(k=>k.list.length).map(async({file,list,size:[w,h]})=>{try{
   const src=(await G.showroomAssets.model('/assets/world-props/'+file+'.glb?v=1',{priority:'low'})).scene;if(phone)G.shrinkModelTextures?.(src,{maxTextureSize:256,detailSize:128});else G.shrinkModelTextures?.(src,{maxTextureSize:1024,detailSize:512});
   src.updateMatrixWorld(true);const box=new T.Box3().setFromObject(src),size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3()),k=h/size.y;
   const M=new T.Matrix4(),A=new T.Matrix4(),B=new T.Matrix4();
   src.traverse(o=>{if(!o.isMesh)return;const mat=o.material;mat.metalness=Math.min(mat.metalness,.55);mat.side=T.FrontSide;if(/wood/.test(file))mat.color.multiply(new T.Color(.34,.28,.22));/* years of rain */
    const m=new T.InstancedMesh(o.geometry,mat,list.length);m.name='Left behind: '+file;m.castShadow=!phone;m.receiveShadow=true;m.raycast=()=>{};
    list.forEach((p,i)=>{// centred on its own foot, laid on its side if it fell, then stood in its place
     A.makeScale(k,k,k).multiply(B.makeTranslation(-mid.x,-box.min.y,-mid.z));if(p.down){A.premultiply(B.makeTranslation(0,-h/2,0)).premultiply(B.makeRotationZ(Math.PI/2)).premultiply(B.makeTranslation(0,w/2,0));}
     m.setMatrixAt(i,M.makeRotationY(p.turn).setPosition(p.x,p.y-.01,p.z).multiply(A).multiply(o.matrixWorld));});
    m.computeBoundingSphere();group.add(m);});
  }catch(e){console.warn('Left behind, not loaded:',file,e?.message);}}));
  return {group,ready,walls:mine,sheet,inspect:()=>({kinds:spots.map(k=>[k.file,k.list.length]),papers:sheet.count,at:spots.flatMap(k=>k.list.map(p=>[k.file,+p.x.toFixed(1),+p.z.toFixed(1),p.down]))})};
 };
})(window);
