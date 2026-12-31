// The Exposition planting plan. One opaque batch, no cutout cards, shadow
// passes, new lamps, physics bodies or animation work on the CPU.
export function plantGardens(T, boxes, wind, light=false, still=false) {
  // Bounded scratch buffers avoid growing four boxed arrays on map load.
  const capacity=light?68000:96000, vertices=new Float32Array(capacity*3);
  const colors=new Uint8Array(capacity*3),weights=new Uint8Array(capacity);
  const indices=new Uint32Array(capacity*2),palette=new Map();
  let count=0,offset=0;
  const channel=v=>Math.min(255,Math.round(v*255));
  let seed=1893;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const {cos,sin,PI}=Math, tau=2*PI;
  const green=[0x163d35,0x23543d,0x37673b,0x4e843f,0x82a653,0x386443];
  const violet=[0x74477e,0x9860a6,0xd58bbd,0xf7bfda,0xf9d2e3];
  const pick=a=>a[Math.floor(random()*a.length)];
  function point(x,y,z,c,k,w){
    if(!palette.has(c))palette.set(c,new T.Color(c));
    const v=palette.get(c);
    const i=count*3;
    vertices[i]=x;vertices[i+1]=y;vertices[i+2]=z;
    colors[i]=channel(v.r*k);colors[i+1]=channel(v.g*k);colors[i+2]=channel(v.b*k);
    weights[count]=channel(w);
    return count++;
  }
  function quad(a,b,c,d){
    indices[offset++]=a;indices[offset++]=b;indices[offset++]=c;
    indices[offset++]=a;indices[offset++]=c;indices[offset++]=d;
  }
  // A folded blade catches the cool sky above and amber bulbs below.
  function leaf(x,y,z,a,l,rise,w,c,k,weight){
    const dx=cos(a),dz=sin(a),j=point(x,y,z,c,k*.43,weight*.6);
    // Petals and distant silhouettes use a smaller mesh.
    if(l<.2 || y>5.2 || (light && l<.23)){
      const u=x+dx*l*.43,v=z+dz*l*.43,h=y+rise*.45+l*.14;
      point(u+dz*w,h,v-dx*w,c,k*.78,weight);
      point(x+dx*l,y+rise,z+dz*l,c,k*1.19,weight+.12);
      point(u-dz*w,h-w*.32,v+dx*w,c,k,weight);
      quad(j,j+1,j+2,j+3);
      return;
    }
    // The broad base tapers towards the tip. Let the far edge curl down.
    for(let i=0;i<2;i++){
      const t=i ? .71 : .32,u=x+dx*l*t,v=z+dz*l*t,h=y+rise*t+l*(i ? .134 : .102),r=w*(i ? .73 : 1);
      point(u+dz*r,h,v-dx*r,c,k*.75,weight);
      point(u-dz*r,h-r*.63,v+dx*r,c,k,weight);
    }
    point(x+dx*l,y+rise,z+dz*l,c,k*1.19,weight+.12);
    indices[offset++]=j;indices[offset++]=j+1;indices[offset++]=j+2;
    quad(j+1,j+3,j+4,j+2);
    indices[offset++]=j+3;indices[offset++]=j+5;indices[offset++]=j+4;
  }
  function stem(x,y,z,X,Y,Z,r,R,color,n=6){
    const start=count,angle=Math.atan2(Z-z,X-x),pitch=Math.atan2(Math.hypot(X-x,Z-z),Y-y);
    for(let j=0;j<n;j++){
      const t=tau*j/n,ax=cos(t)*cos(pitch)*cos(angle)-sin(t)*sin(angle),ay=-cos(t)*sin(pitch),az=cos(t)*cos(pitch)*sin(angle)+sin(t)*cos(angle);
      const gain=.43+.45*Math.max(0,ax*.6+az*.8);
      point(x+ax*r,y+ay*r,z+az*r,color,gain,0);
      point(X+ax*R,Y+ay*R,Z+az*R,color,gain*1.2,0);
      const i=start+j*2,b=start+((j+1)%n)*2;quad(i,b,b+1,i+1);
    }
  }
  function flower(x,y,z,l,k){
    for(let j=0;j<5;j++)leaf(x,y,z,j*tau/5,l,.55*l,l*.53,pick(violet),k,.5);
  }
  function crown(x,y,z,r,bloom){
    const sprays=r<.6?(light?5:8):bloom?(light?12:22):(light?8:12);
    for(let j=0;j<sprays;j++){
      const a=j*2.39996,d=random()**.5,h=(1-d)*.46+random()*.5;
      const X=x+r*d*cos(a)*.84,Z=z+r*d*sin(a)*.84,Y=y+r*(h-.43);
      const k=.4+.72*h+.13*random();
      for(let i=0;i<3;i++)leaf(X,Y,Z,a+i*2.09,r*(.31+.23*random()),r*(random()*.36-.17),r*.139,pick(green),k,.82);
      if(bloom&&j%7===0)flower(X,Y+.08*r,Z,r*.135,k);
    }
  }
  function tree(x,y,z,h,r,bloom){
    const bark=0x644638,lean=(random()-.5)*.38;
    stem(x,y,z,x+lean,y+h*.64,z,.105,.071,bark,8);
    for(let j=0;j<7;j++){
      const a=2.39996*j+x,joint=y+h*.64,reach=r*(j===6?.06:.73+.22*random());
      const X=x+lean+reach*cos(a),Z=z+reach*sin(a),Y=y+h+(j===6?.7:random()*.62-.38);
      const u=x+lean+(X-x-lean)*.54,v=z+(Z-z)*.54;
      stem(x+lean,joint,z,u,joint+.63,v,.057,.04,bark);
      stem(u,joint+.63,v,X,Y,Z,.041,.014,bark,5);
      crown(X,Y,Z,r*(.62+random()*.28),bloom);
    }
  }
  // Garlands hang from the cap and stay clear of the lettering below it.
  function vine(x,y,z,len,bloom=false){
    const bend=tau*random(),n=Math.ceil(len*8);
    for(let j=0;j<n;j++){
      const t=j/n,h=y-len*t,u=x+.048*sin(bend+t*5),v=z+.046*cos(bend+t*4);
      const l=(.14+.085*random())*(1-.57*t);
      for(let i=0;i<2;i++)leaf(u,h,v,i*PI+j,l,-l*(.42+random()*.48),l*.41,pick(green),.65+.42*random(),.15+.61*t);
      if(bloom&&j%4===0)flower(u,h+.035,v,.09,.94);
    }
  }
  for(const b of boxes){
    const w=b.maxX-b.minX,d=b.maxZ-b.minZ,x=(b.maxX+b.minX)/2,z=(b.maxZ+b.minZ)/2,y=b.maxY;
    if(b.tag==='planter'){
      // Bias trunks to the outside ends of existing beds, well away from
      // the central route. Keep a clear understory above the low bedding.
      tree(x+Math.sign(x)*.21,y,z+Math.sign(z)*.71,3.6,1.49,true);
      for(let j=0;j<11;j++){
        const Z=z+(d-.56)*((j+.5)/11-.5);
        for(const sign of [-1,1]){
          const X=x+sign*(w/2-.06);
          vine(X,y+.12,Z,.25+random()*.56,j%3===0);
          for(let i=0;i<5;i++)leaf(X,y,Z,random()*tau,.18+random()*.23,.09+random()*.23,.049,pick(green),1,.42);
        }
      }
    }
    if(b.tag==='bill'||b.tag==='screen'){
      const along=w>d;
      for(const s of [-1,1]){
        const u=x+s*(w/2+.072),v=z+s*(d/2+.072);
        vine(u,y+.11,v,.79+random()*.8,true);
        vine(u-s*(along?.24:0),y+.12,v-s*(along?0:.24),.64);
        crown(u,y+.18,v,.49,true);
        // Start from the lip on the opposite corner as well.
        vine(u,y+.13,2*z-v,.82,true);
        if(b.tag==='bill'){
          for(let j=1;j<5;j++){
            const seam=z+(j-2.5)*d/5;
            vine(x+s*(w/2+.065),y+.12,seam,.44+.58*random(),true);
            crown(x+s*w/2,y+.19,seam,.32,false);
          }
        }
      }
    }
    if(b.tag==='gatepost'||b.tag==='column'||b.tag==='tower'){
      for(const s of [-1,1]){
        const X=x+s*(w*.5+.08),Z=z-Math.sign(z)*(d*.5+.05);
        vine(X,y,Z,.65+random()*.94,true);
        vine(X-s*.13,y,Z,.35+random()*.45);
      }
    }
    if(b.tag==='arch'||b.tag==='arcade'||b.tag==='front'){
      const arch=b.tag==='arch',len=arch?d:w;
      for(let j=0;j<=Math.floor(len/.42);j++){
        const u=j*.42-len/2;
        if(arch&&Math.abs(u)<4.9)continue;
        const X=arch?x+Math.sign(u)*(w*.5+.08):x+u,Z=arch?z+u:z-Math.sign(z)*(d*.5+.12);
        const Y=b.tag==='front'?4.69:y+.16;
        crown(X,Y,Z,.33+random()*.13,j%2===0);
        if(j%2===0)vine(X,Y,Z,.24+random()*.6,j%4===0);
      }
    }
  }
  for(const s of [-1,1]){
    // Tree trunks behind the shop walls, crowns rising above the parapet.
    for(const u of [-18,-7,7,18])tree(u,5,s*18.25,3.45+random()*.9,1.65,false);
    for(const u of [-19.9,-11,-2.25,6.7,15.5]){
      for(let i=0;i<4;i++)vine(u+i*.28,4.63,s*16.5,.48+.68*random(),i%2===0);
    }
  }
  const g=new T.BufferGeometry();
  if(count>capacity||offset>indices.length)throw Error('Nu Apple planting exceeded the mesh budget');
  g.setIndex(new T.BufferAttribute(indices.subarray(0,offset),1));
  g.setAttribute('position',new T.BufferAttribute(vertices.subarray(0,count*3),3));
  g.setAttribute('color',new T.BufferAttribute(colors.subarray(0,count*3),3,true));
  g.setAttribute('bend',new T.BufferAttribute(weights.subarray(0,count),1,true));
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  if(!still){
    m.onBeforeCompile=sh=>{
      sh.uniforms.plantTime=wind;
      sh.vertexShader='uniform float plantTime; attribute float bend;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float gust=sin(position.x*.71+position.z*.38+plantTime*1.32);
      transformed.x+=bend*(.037*gust+.014*sin(position.y*3.2+plantTime*2.35));
      transformed.z+=bend*.024*gust;`);
    };
    m.customProgramCacheKey=()=> 'nuapple-garden-breeze';
  }
  const mesh=new T.Mesh(g,m);mesh.name='Nu Apple flowering canopy';mesh.matrixAutoUpdate=false;
  return mesh;
}
