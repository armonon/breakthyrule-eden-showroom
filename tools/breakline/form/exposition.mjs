// Nu Apple · Exposition Gardens. Offline scene construction, metres, Y up.
// No collision geometry is baked here. The real layout remains authoritative.
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {readFileSync,writeFileSync} from 'node:fs';
const dir=new URL('../../../assets/breakline/form/',import.meta.url);
const layout=JSON.parse(readFileSync(new URL('nuapple-layout.json',dir)));
const bins=['Foundry','Glass','Promenade','Garden'].map(name=>({name,v:[],n:[],c:[],i:[]}));
const [metal,lit,ground,leaves]=bins;
const brass=0xcb9051,iron=0x253439,jade=0x28605b,patina=0x47867b,ivory=0xf0d69a,amber=0xffb555,stone=0x847268;
let seed=9317;const random=()=> (seed=seed*16807%2147483647)/2147483647;
const {PI,sin,cos}=Math,TAU=PI*2;
const V=(...a)=>new T.Vector3(...a);
let frame=new T.Matrix4();
function at(x,y,z,a=0){frame.makeRotationY(a);frame.setPosition(x,y,z)}
function bake(g,color,b=metal){
 const p=g.attributes.position,n=g.attributes.normal,start=b.v.length/3;
 const c=new T.Color(color),v=V(),q=V();
 for(let j=0;j<p.count;j++){
  v.fromBufferAttribute(p,j).applyMatrix4(frame);q.fromBufferAttribute(n,j).transformDirection(frame);
  b.v.push(v.x,v.y,v.z);b.n.push(q.x,q.y,q.z);if(b===metal||b===leaves){
   // Bake cool skylight, warm lamps and a narrow rim into stationary props.
   // Evaluate in world space so the tint follows the curve of each rib.
   const up=Math.max(0,q.y),sun=Math.max(0,.36*q.x+.77*q.y+.52*q.z);
   const lamp=(.35+.65*Math.cos(v.x*.72+v.z*.85)**2)*(.65+.35*Math.sin(v.y*1.7));
   const sky=.13+.26*up+.31*sun,rim=.18*Math.max(0,-q.x*.78+q.y*.6)**8;
   const ao=Math.min(1,.53+.47*Math.max(v.y,0));
   b.c.push(Math.min(1,c.r*ao*(sky*.7+.39*lamp+rim)),Math.min(1,c.g*ao*(sky*.86+.29*lamp+rim)),Math.min(1,c.b*ao*(sky*1.28+.15*lamp+rim)));
  }else b.c.push(c.r,c.g,c.b);
 }
 for(const j of g.index?.array??Array.from({length:p.count},(_,j)=>j))b.i.push(start+j);
}
function box(x,y,z,w,h,d,c,b=metal,a=0){
 bake(new T.BoxGeometry(w,h,d).rotateY(a).translate(x,y,z),c,b);
}
function lathe(x,y,z,profile,c,n=12,b=metal){
 bake(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n).translate(x,y,z),c,b);
}
function pipe(points,r,c,b=metal,sides=5){
 const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
 bake(new T.TubeGeometry(path,Math.max(1,points.length-1),r,Math.min(sides,3),false),c,b);
}
function sheet(rows,c,b=metal){
 const g=new T.BufferGeometry(),idx=[],width=rows[0].length;
 for(let y=1;y<rows.length;y++)for(let x=1;x<width;x++){
  const i=y*width+x;idx.push(i-width-1,i-width,i,i-width-1,i,i-1);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));g.setIndex(idx);g.computeVertexNormals();bake(g,c,b);
}
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function finial(x,y,z,k=1){
 lathe(x,y,z,[[.12,0],[.14,.045],[.08,.08],[.055,.15],[.105,.23],[.078,.31],[.025,.36],[.001,.54]].map(([r,h])=>[r*k,h*k]),brass,6);
}
function globe(x,y,z,k=1){
 lathe(x,y,z,[[.025,-.14],[.092,-.09],[.118,0],[.093,.085],[.018,.125]].map(([r,h])=>[r*k,h*k]),ivory,10,lit);
}
// Curved copper valances and a fan of illuminated leaded glass over every poster.
function marquee(w,h,count){
 for(let j=0;j<count;j++){
  const x=w*((j+.5)/count-.5),r=w/count*.485;
  const bow=(s,y,z)=>seq(9,t=>[x+r*s*cos(t*PI),h+y+.46*s*sin(t*PI),z]);
  sheet([bow(.001,.015,.025),bow(1,.015,.025)],jade);
  pipe(bow(1,.015,.045),.036,brass);
  pipe(bow(.84,.015,.049),.019,amber,lit,4);
  for(let i=1;i<=5;i+=2){
   const a=i*PI/6;pipe([[x,h+.015,.052],[x+r*.8*cos(a),h+.015+.36*sin(a),.052]],.014,brass,metal,4);
  }
  for(const s of [-1,1]){
   const u=x+.606*s;
   box(u,h-1.35,.033,.038,2.42,.055,brass);
   box(u,h-1.35,.062,.012,2.35,.009,ivory);
  }
  box(x,h-2.55,.025,1.27,.06,.07,brass);
  // Cast relief on the dado, well below the paper.
  const leaf=seq(8,t=>[x+r*.81*cos(t*TAU),.88+.315*sin(t*TAU),.051]);
  pipe(leaf,.026,patina);
  for(let i=-1;i<=1;i++)pipe([[x,.57,.052],[x+i*r*.25,.89,.055],[x+i*r*.51,1.1-.1*Math.abs(i),.052]],.018,brass);
 }
 box(0,h-.025,.036,w+.12,.11,.115,iron);
 box(0,h+.038,.046,w+.15,.032,.135,brass);
 box(0,h-.064,.103,w+.08,.016,.015,amber,lit);
}
// A striped, quarter-round shop blind with a cut scallop hem.
function awning(w,h,shade){
 const n=Math.max(5,Math.round(w/.35)),step=w/n;
 for(let j=0;j<n;j++){
  const x=-w/2+j*step,c=j%2?ivory:shade;
  sheet(seq(6,t=>[[x,h+.45*cos(t*PI/2),.04+.62*sin(t*PI/2)],[x+step,h+.45*cos(t*PI/2),.04+.62*sin(t*PI/2)]]),c);
  sheet([seq(5,t=>[x+t*step,h,.66]),seq(5,t=>[x+t*step,h-.085-.09*sin(PI*t),.66])],c);
 }
 pipe([[-w/2,h-.018,.632],[w/2,h-.018,.632]],.027,brass);
}
for(const {tag,min:[x,y,z],max:[X,Y,Z]} of layout.boxes){
 const w=X-x,d=Z-z,cx=(x+X)/2,cz=(z+Z)/2,wide=w>d,sx=Math.sign(cx),sz=Math.sign(cz);
 const face=s=>at(cx+(wide?0:s*w/2),0,cz+(wide?s*d/2:0),wide?(s===1?0:PI):s*PI/2);
 if(['bill','screen'].includes(tag)){
  for(const s of [-1,1]){
   face(s);marquee(Math.max(w,d),Y,Math.max(1,Math.floor(Math.max(w,d)/1.6)));
   for(const k of [-1,1]){
    const u=k*(Math.max(w,d)/2-.046);
    lathe(u,0,0,[[.13,0],[.13,.25],[.096,.32],[.065,.46],[.063,Y-.3],[.11,Y-.22],[.13,Y]],jade,6);
    finial(u,Y,0,.86);
   }
  }
  at(cx,0,cz);
  const l=Math.max(w,d)/2,r=Math.min(w,d)/2;
  // Standing seam barrel canopy with rounded copper ribs.
  for(const s of [-1,1]) {
   if(wide)at(cx,0,cz,PI/2);
   const rail=u=>seq(7,t=>[s*(r+.065)*cos(t*PI/2),Y+.39*sin(t*PI/2),u]);
   sheet([rail(-l),rail(l)],s>0?jade:patina);
   for(let j=0;j<=Math.ceil(l*2);j++)pipe(rail(-l+2*l*j/Math.ceil(l*2)),.016,brass,metal,4);
  }
 }
 if(['tower','shed','stall'].includes(tag)){
  at(cx,Y,cz);
  const r=Math.min(w,d)*.49;
  lathe(0,0,0,[[r,0],[r,.09],[r*.8,.14],[r*.73,.35],[r*.55,.53],[r*.27,.68],[.035,.84]],patina,14);
  for(let i=0;i<10;i++){
   const a=TAU*i/10;
   pipe([[r*cos(a),.08,r*sin(a)],[r*.73*cos(a),.37,r*.73*sin(a)],[r*.52*cos(a),.565,r*.52*sin(a)],[0,.86,0]],.022,brass);
  }
  finial(0,.82,0);
  for(const s of [-1,1]){face(s);awning(Math.max(w,d),Y-.48,tag==='tower'?0x984338:jade)}
 }
 if(tag==='arch'){
  for(const s of [-1,1]){
   face(s);
   const span=(dy,dz)=>seq(24,t=>[(t-.5)*13.4,Y+dy+1.22*sin(t*PI),dz]);
   pipe(span(0,0),.087,jade);pipe(span(.11,.025),.034,brass);pipe(span(.05,.077),.021,ivory,lit);
   for(let i=1;i<18;i++){
    const u=(i/18-.5)*13.4,H=1.22*sin(PI*i/18);
    box(u,Y+H/2,0,.045,H,.048,brass);
   }
  }
  at(cx,Y+1.36,cz,PI/2);globe(0,.21,0,2.1);finial(0,.46,0,1.3);
 }
 if(['gatepost','pier','column','plinth'].includes(tag)){
  at(cx,y,cz);const r=Math.min(w,d)*.51,h=Y-y;
  for(const t of [.08,h-.24])lathe(0,t,0,[[r,0],[r*1.15,.04],[r*1.15,.09],[r,.15]],brass,8);
  if(tag==='gatepost'){finial(0,h,0,1.3);globe(0,h+.83,0,1.5)}
 }
 if(['booth','counter','kiosk','cart','wagon','bench','rail','parapet','planter','walkway','roofdeck','endsign','arcade'].includes(tag)){
  for(const s of [-1,1]){
   face(s);
   const l=Math.max(w,d);
   box(0,Y-.095,.032,l,.115,.08,jade);
   if(['booth','kiosk','counter','cart','wagon'].includes(tag)){
    box(0,.195,.028,l,.165,.073,iron);
    box(0,.29,.053,l,.026,.062,brass);
    for(let i=0;i<Math.floor(l/.7);i++){
     const u=(i+.5)*l/Math.floor(l/.7)-l/2;
     pipe(seq(10,t=>[u+.245*cos(TAU*t),.605+.22*sin(TAU*t),.052]),.019,brass);
    }
   }
   if(tag==='walkway'||tag==='arcade'||tag==='roofdeck'){
    box(0,Y-.056,.076,l,.028,.012,amber,lit);
    if(tag==='arcade' && s===-sz)awning(l,Y+.05,0x943e32);
   }else if(tag!=='endsign'){
    const n=Math.ceil(l/.45);
    for(let j=0;j<n;j++)box(l*((j+.5)/n-.5),(Y+y)/2,.042,.041,(Y-y)*.84,.034,brass);
   }
  }
 }
 if(tag==='stair'){
  at(cx,Y,cz);box(sx*.26,.006,0,.064,.014,d-.06,brass);
 }
 if(tag==='bill'||tag==='screen'){
  for(const side of [-1,1]){
   // Fluted end panels interrupt the blank slab on the short return.
   at(cx+(wide?side*w/2:0),0,cz+(wide?0:side*d/2),wide?side*PI/2:side===1?0:PI);
   const r=Math.min(w,d)*.37;
   for(const h of [.25,3.55])box(0,h,.034,2*r+.04,.115,.064,patina);
   for(let i=-2;i<=2;i++)box(i*r*.44,1.91,.022,.032,3.2,.052,i%2?jade:brass);
   for(const k of [-1,1])pipe([[0,1.2,.065],[k*r*.88,1.91,.067],[0,2.62,.065]],.033,brass);
  }
 }
 if(tag==='plinth'||tag==='gatepost'){
  for(let i=0;i<4;i++){
   at(cx,0,cz,PI*i/2);const r=w/2;
   for(const h of [.17,Y-.27]){
    box(0,h,r+.024,w+.13,.14,.079,iron);
    box(0,h+.058,r+.067,w+.14,.024,.025,brass);
   }
   for(const u of [-1,1])box(u*(r-.084),Y/2,r+.034,.068,Y-.55,.064,patina);
   const crest=seq(16,t=>[cos(TAU*t)*r*.58,1.56+sin(TAU*t)*.38,r+.035]);
   pipe(crest,.028,brass);
  }
 }
 if(tag==='front'){
  // Cast iron rainwater standpipes, collar bands and lit wall sconces
  // mark both ends of the spawn arcade.
  at(cx,0,sz*4.6,sz>0?PI:0);
  for(const s of [-1,1]){
   const u=1.87*s;
   lathe(u,0,.105,[[.115,0],[.12,.16],[.065,.27],[.065,6.85]],jade,8);
   for(const y of [.36,1.75,2.75,4.62,6.25])
    lathe(u,y,.105,[[.095,0],[.095,.06],[.07,.075]],brass,8);
   pipe([[u,3.87,.13],[u,4.25,.44],[u,4.16,.65],[u,4.02,.69]],.034,iron);
   globe(u,3.84,.69,1.45);
   lathe(u,3.93,.69,[[.208,0],[.23,.03],[.096,.108],[.01,.19]],jade,10);
  }
  awning(3.45,4.21,0x8f3f36);
 }
 if(tag==='edge'&&wide){
  const bays=10;
  for(let j=0;j<bays;j++){
   const u=(j-4.5)*4.44;
   at(u,0,sz*17,sz<0?0:PI);
   // Bowed wrought iron Juliet balconies, below the two windows in each bay.
   const rail=h=>seq(10,t=>[3.32*(t-.5),h,.05+.53*sin(t*PI)]);
   pipe(rail(4.53),.042,iron);pipe(rail(5.16),.031,brass);
   for(const [a,,b] of rail(0))box(a,4.845,b,.031,.63,.031,iron);
   if(j%3===0)awning(3.96,3.07,j%2?jade:0x983e39);
  }
 }
}
// Irregular wedge setts. A lowered perimeter catches the light without
// lifting the collision plane or hiding the objective decal at 3 cm.
function paving(x,z,inner,rings,step){
 at(x,0,z);
 for(let k=0;k<rings;k++){
  const r=inner+k*step,R=r+step-.01,n=Math.ceil(TAU*r/.31);
  for(let j=0;j<n;j++){
   const a=TAU*(j+.5*(k%2))/n,A=a+TAU/n-.009/r;
   const h=.011+.01*random(),p=(t,d,y)=>[sin(t)*d,y,cos(t)*d];
   const loop=(f,y)=>[p(a+f/r,r+f,y),p(a+f/r,R-f,y),p(A-f/r,R-f,y),p(A-f/r,r+f,y),p(a+f/r,r+f,y)];
   const c=k===0||k===rings-1?brass:([0x695654,0x746964,0x4e5354,0x545c65,0x928377])[Math.floor(random()*5)];
   const top=loop(.012,h);
   sheet([loop(0,.002),top],0x383841,ground);
   sheet([[top[0],top[1]],[top[3],top[2]]],c,ground);
  }
 }
}
paving(0,0,1.08,7,.184);
for(const s of [-1,1]){
 paving(s*15.1,0,.22,5,.16);
 // Brass storm drain covers, grating and cast concentric bands.
 at(s*15.1,0,0);
 lathe(0,0,0,[[.22,0],[.22,.014],[0,.014]],iron,24,ground);
 for(let i=-4;i<=4;i++)box(.04*i,.016,0,.021,.006,2*Math.sqrt(.04-(.04*i)**2),stone,ground);
 for(const side of [-1,1]){
  at(0,0,0);
  for(let j=0;j<19;j++){
   const x=s*(1.48+j*.86),z=side*3.24;
   box(x,.006,z,.84,.011,.225,0x343638,ground);
   for(let i=-3;i<=3;i++)box(x+i*.109,.014,z,.046,.008,.212,0x766759,ground,.23);
  }
 }
}
// Curled, two-tone leaves are folded along the midrib, avoiding flat cards.
for(const b of layout.boxes.filter(b=>b.tag==='planter')){
 const [x,,z]=b.min;
 for(let j=0;j<13;j++){
  const u=x+.18+random()*.84,v=z+.18+random()*3.64;
  for(let i=0;i<5;i++){
   at(u,1.08,v,random()*TAU);
   const h=.135+random()*.265,l=.16+random()*.23,w=.026+random()*.045;
   const c=[0x759144,0x3f755a,0x92a554,0x285448,0x48703c][i%5];
   sheet(seq(4,t=>{const y=h*sin(2.24*t),r=w*(sin(t*PI)+.01);return [[-r,y,l*t],[0,y+.42*r,l*t],[r,y,l*t]]}),c,leaves);
  }
  if(j%2===0){
   at(u,1.38,v);
   for(let i=0;i<4;i++)lathe(.053*cos(i*TAU/5),0,.053*sin(i*TAU/5),[[.006,0],[.046,.052],[.022,.076]],i%2?0xf1894d:0xffc76b,5,leaves);
  }
 }
}
for(let i=0;i<170;i++){
 const x=(random()-.5)*42,z=(i%2?1:-1)*(2.5+random()*11);
 at(x,.006,z,random()*TAU);
 const w=.025+random()*.044;
 sheet([[[-.01,0,0],[0,.006,0],[.01,0,0]],[[-w,.002,w],[0,.014,w],[w,0,w]],[[-.005,.018,w*2.6],[0,.02,w*2.6],[.005,.018,w*2.6]]],i%3===0?0xa34821:0xc08538,leaves);
}
import {dressSkyline} from './winter-gardens.mjs';
const scene=new T.Scene();scene.name='Exposition Gardens';
dressSkyline(T,scene);
for(const b of bins){
 if(![b.v,b.n,b.c].every(a=>a.every(Number.isFinite))||!b.i.every(i=>i>=0&&i<b.v.length/3))throw Error(b.name);
 const g=new T.BufferGeometry();g.setIndex(b.i);
 // Quantise normals and colours. All new street geometry costs four static batches.
 g.setAttribute('position',new T.Float32BufferAttribute(b.v,3));
 if(b===ground)g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
 g.setAttribute('color',new T.Uint8BufferAttribute(b.c.map(c=>Math.round(c*255)),3,true));
 if(b===ground){
  const uv=[];for(let i=0;i<b.v.length;i+=3)uv.push(b.v[i]/54+.5,.5-b.v[i+2]/34);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 }
 const m=b!==ground?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):
 new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.01,roughness:.51});
 m.name=b.name;const mesh=new T.Mesh(g,m);mesh.name=b.name;scene.add(mesh);
}
globalThis.FileReader=class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}};
const glb=await new GLTFExporter().parseAsync(scene,{binary:true});
writeFileSync(new URL('exposition.glb',dir),new Uint8Array(glb));
console.log(glb.byteLength,scene.children.map(m=>[m.name,m.geometry.index.count/3]));
