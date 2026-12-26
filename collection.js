'use strict';
window.showroomCollection=[
 {id:'01',name:'WAR / Witnesses Tee',chapter:'IV',price:'$78',tagline:'',description:'',images:['/products/war-tee-front.webp','/products/war-tee-back.webp'],imageAlt:'White tee with airbrushed soldiers and WAR text; reverse shows winged figures and watching eyes.'},
 {id:'02',name:'God Loves You Tee',chapter:'IV',price:'$64',tagline:'',description:'',images:['/products/god-loves-you-tee.webp'],imageAlt:'White tee with airbrushed doves, hearts, and GOD Loves YOU in blue serif.'},
 {id:'03',name:'Dance To Your Vibration Tee',chapter:'IV',price:'$64',tagline:'',description:'',images:['/products/dance-to-your-vibration-tee.webp'],imageAlt:'White tee with two airbrushed headphone figures and trailing music notes.'},
 {id:'04',name:'Cross Tee',chapter:'I',price:'$64',tagline:'',description:'',images:['/products/000-6B49F5B5-3F27-4F32-B604-01645A7AE0CD.webp','/products/001-6B49F5B5-3F27-4F32-B604-01645A7AE0CD.webp'],imageAlt:'White tee back panel with a large red ornate Gothic cross.'},
 {id:'05',name:'Jesus Star Tee',chapter:'I',price:'$64',tagline:'',description:'',images:['/products/002-8EA2387E-42C7-4655-8F1F-EC4335658CEE.webp'],imageAlt:'White tee with Jesus star in red cursive across the chest.'},
 {id:'06',name:'Blackmarket Baby Tee',chapter:'IV',price:'$64',tagline:'',description:'',images:['/products/003-black-market-baby.webp'],imageAlt:'White baby tee with blackmarket baby collage.'},
 {id:'07',name:'#Family Maxi Tank',chapter:'II',price:'$68',tagline:'',description:'',images:['/products/005-fm.webp'],imageAlt:'White ribbed maxi tank with airbrushed angel and flame figures.'},
 {id:'08',name:'Divide & Conquer Study',chapter:'Archive',price:'View',tagline:'',description:'',images:['/products/006-IMG_0063.webp','/products/007-IMG_0064.webp','/products/008-IMG_0065.webp'],imageAlt:'Break Thy Rule product photography study plate.'},
 {id:'09',name:'Chapter Artifact 0367',chapter:'Archive',price:'View',tagline:'',description:'',images:['/products/018-IMG_0367.webp','/products/019-IMG_0368.webp','/products/020-IMG_0369.webp'],imageAlt:'Break Thy Rule product photograph.'},
 {id:'10',name:'Chapter Artifact 0620',chapter:'Archive',price:'View',tagline:'',description:'',images:['/products/023-IMG_0620.webp','/products/026-IMG_0623.webp','/products/027-IMG_0624.webp'],imageAlt:'Break Thy Rule product photograph.'},
 {id:'11',name:'Chapter Artifact 1465',chapter:'Archive',price:'View',tagline:'',description:'',images:['/products/042-IMG_1465.webp','/products/043-IMG_1466.webp','/products/044-IMG_1467.webp'],imageAlt:'Break Thy Rule product photograph.'},
 {id:'12',name:'Chapter Artifact 1747',chapter:'Archive',price:'View',tagline:'',description:'',images:['/products/055-IMG_1747.webp','/products/056-IMG_1748.webp','/products/057-IMG_1749.webp'],imageAlt:'Break Thy Rule product photograph.'}
];

window.prepareCollectionModel=function(T,source){
 const box=new T.Box3().setFromObject(source),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 source.position.sub(center);const root=new T.Group();root.add(source);root.userData.size=size.toArray();return root;
};

// A garment as Eden shows it: remade from its photographs (site/recreations.mjs) where the catalogue names a piece, else its
// older model. size: the largest picture on it, for pieces that hang in the world; without it, everything at full size.
window.edenGarment=async function(T,item,size=0){
 if(item.remade)try{
  const remade=await import('/site/recreations.mjs?v=11'),source=await (size?remade.hanging(item.remade,size):remade.garment(item.remade));
  if(source.userData.backFirst)source.rotation.y=Math.PI;// printed on the back alone: that side faces you
  const model=window.prepareCollectionModel(T,source);model.userData.maps=source.userData.maps||[];
  // Sleeves reach out from the body, so a piece may take more of the rail before it is made smaller than its neighbours.
  model.userData.reach=.62;return model;
 }catch(error){console.warn('Garment '+item.remade+': the older model is shown.',error);}
 return window.prepareCollectionModel(T,(await window.showroomAssets.model(size&&item.rackModel||item.model)).scene);
};

window.createCollectionRack=function(T,scene,chrome,rod){
 const rack=new T.Group();rack.name='Break Thy Rule collection rack';
 rack.position.set(-13.12,0,.5);rack.rotation.y=Math.PI/2;scene.add(rack);
 const columns=10,rows=Math.ceil(window.showroomCollection.length/columns),height=2.67,half=3.1,pitch=Math.min(.74,2.4/rows);
 for(let row=0;row<rows;row++)rod(rack,[-half,height-row*pitch,0],[half,height-row*pitch,0],.018);
 for(const x of [-half,-1.04,1.04,half]){
  const plate=new T.Mesh(new T.BoxGeometry(.085,.28,.018),chrome);plate.position.set(x,height-.12,-.61);rack.add(plate);
  rod(rack,[x,height,-.61],[x,height,0],.014);
  rod(rack,[x,height-.26,-.61],[x,height,-.025],.011);
 }
 const slots=window.showroomCollection.map((item,i)=>{
  const slot=new T.Group();slot.position.set(-2.95+(i%columns)*5.9/(columns-1),height-.37-Math.floor(i/columns)*pitch,0);rack.add(slot);
  const hook=new T.Group();slot.add(hook);
  const curve=new T.CatmullRomCurve3([[.035,.35,0],[.02,.39,0],[-.025,.37,0],[-.025,.325,0],[0,.30,0],[0,.265,0]].map(p=>new T.Vector3(...p)));
  hook.add(new T.Mesh(new T.TubeGeometry(curve,24,.0035,8,false),chrome));
  rod(hook,[-.18,.20,0],[.18,.20,0],.004);
  rod(hook,[0,.265,0],[-.18,.20,0],.0035);rod(hook,[0,.265,0],[.18,.20,0],.0035);
  const label=document.createElement('canvas');label.width=512;label.height=128;
  const ctx=label.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,512,128);ctx.fillStyle='#202020';ctx.font='24px Arial';ctx.fillText(item.id+' / '+item.name.toUpperCase(),20,49,472);ctx.font='19px Arial';ctx.fillStyle=item.estimated?'#995434':'#707070';ctx.fillText(item.estimated?'UNVERIFIED / PLAIN ESTIMATE':item.qualityRevision==='tailored-v6'?'TAILORED / GHOST STUDIO':item.qualityRevision?.startsWith('sewn-')?'SEWN COTTON / GHOST STUDIO':item.qualitySample?'SEWN PANEL / QUALITY SAMPLE':item.price+' / GHOST STUDIO',20,90,472);
  const labelTexture=new T.CanvasTexture(label);labelTexture.colorSpace=T.SRGBColorSpace;
  const labelMesh=new T.Mesh(new T.PlaneGeometry(.52,.12),new T.MeshBasicMaterial({map:labelTexture,toneMapped:false}));
  labelMesh.position.set(0,-.30,.065);labelMesh.userData.collectionIndex=i;slot.add(labelMesh);
  return slot;
 });
 return {rack,slots,place(index,model){
  const slot=slots[index];if(!slot||slot.userData.model)return null;
  const copy=model.clone(true),size=model.userData.size,scale=Math.min((model.userData.reach||.48)/size[0],.46/size[1]);
  copy.scale.setScalar(scale);copy.position.set(0,0,.045);copy.rotation.y=.13;copy.traverse(n=>{if(n.isMesh){n.userData.collectionIndex=index;n.castShadow=true;n.receiveShadow=true;}});
  slot.add(copy);slot.userData.model=copy;return copy;
 }};
};
