'use strict';
// The newer buildings of Thy Valley, as shapes (valley.html): cabins and great houses, stores, workshops, lookouts and
// towers, orchards, the long table, standing stones, and what lies in the stock piles. valley-build.js owns the material,
// the meshes and every frame; here each add() is one piece, in the order hands would put it up, because the shader drops
// the pieces into place one by one as the work goes on, and takes them away again when a building is replaced.
//   const shapes = valleyTown(THREE, {Model, door, window_}) -> {cabin(), great(), store(tier), ...} each a Model
(function(root){
 root.valleyTown=function(T,{Model,door,window_}){
  const PI=Math.PI,OAK='#8e6846',PALE='#b08a60',DARK='#5c4028',LIME='#eedab6',ROCK='#d9d2c4',STRAW='#e0c488';
  const tri=(w,h,d)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});};
  // a pitched roof whose ridge runs along x; y is the top of the wall
  function roof(m,w,d,y,rise,{over=.6,end=.55,layer='thatch',colour=STRAW,thick=.24,ridge=true}={}){const run=d/2+over,up=rise*(run/(d/2)),slope=Math.hypot(run,up),ang=Math.atan2(up,run);
   for(const s of [-1,1])m.add(new T.BoxGeometry(w+end*2,thick,slope,9,1,5),layer,colour,{at:[0,y+rise-up/2+.06,s*run/2],turn:[s*ang,0,0],own:layer==='thatch'?[w*.95,1.7]:null,wobble:layer==='thatch'?.14:.02});
   if(ridge)m.add(new T.CylinderGeometry(.2,.2,w+end*2+.1,7,6),layer,layer==='thatch'?'#b8995c':OAK,{at:[0,y+rise+.08,0],turn:[0,0,PI/2],own:[1,3],wobble:.07});}
  function gables(m,w,d,y,rise,layer='plaster',colour=LIME){for(const s of [-1,1])m.add(tri(d,rise,.12),layer,colour,{at:[s*w/2-.06,y,0],turn:[0,PI/2,0]});}
  function posts(m,w,d,h,r=.1,y=0,colour=OAK){for(const x of [-1,1])for(const z of [-1,1])m.cyl(r*.85,r,h,6,'wood',colour,{at:[x*w/2,y+h/2,z*d/2]});}
  function frame(m,w,d,y,h){for(const z of [-1,1])m.box(w+.16,.15,.14,'wood',OAK,{at:[0,y+h,z*(d/2+.02)]});for(const x of [-1,1])for(const z of [-1,1])m.box(.16,h,.16,'wood',OAK,{at:[x*w/2,y+h/2,z*d/2]});}
  function ladder(m,x,z,h,lean=.22){for(const s of [-1,1])m.box(.07,h,.07,'wood',PALE,{at:[x+s*.24,h/2,z+lean*h/2*.5],turn:[-lean*.5,0,0]});for(let i=1;i<h/.42;i++)m.box(.5,.05,.06,'wood',PALE,{at:[x,i*.42,z+lean*.5*(h-i*.42)]});}
  function sacks(m,x,z,n){for(let i=0;i<n;i++)m.add(new T.SphereGeometry(.27,8,6),'plaster','#cdb183',{at:[x+(i%3)*.42,.2+Math.floor(i/3)*.3,z+(i%2)*.1],scale:[1,.85,.8],wobble:.06});}
  function barrel(m,x,z,y=0){m.lathe([[.22,y],[.3,y+.3],[.22,y+.62],[0,y+.62]],10,'wood',PALE,{at:[x,0,z],own:[3,1]});}
  function chimney(m,x,z,y0,y1,lit){m.box(.75,y1-y0,.75,'wall',ROCK,{at:[x,(y0+y1)/2,z]});m.box(.95,.16,.95,'wall','#c4bbaa',{at:[x,y1,z]});m.box(.4,.1,.4,'stone','#2a1e1a',{at:[x,y1+.06,z],glow:lit?.1:0});}
  function rails(m,w,y){for(const s of [-1,1]){m.box(w,.08,.08,'wood',PALE,{at:[0,y,s*w/2]});m.box(.08,.08,w,'wood',PALE,{at:[s*w/2,y,0]});m.box(w,.06,.06,'wood',PALE,{at:[0,y-.38,s*w/2]});m.box(.06,.06,w,'wood',PALE,{at:[s*w/2,y-.38,0]});}}

  const S={};
  // a steep cabin: the roof is most of the house
  S.cabin=()=>{const m=new Model(),w=3.7,rise=3.5,d=4.1;m.box(w+.5,.7,d+.3,'wall',ROCK,{at:[0,-.12,0]});
   for(const s of [-1,1])m.add(tri(w,rise,.14),'wood','#b58d62',{at:[0,.2,s*d/2-.07]});for(const z of [-1,0,1])for(const s of [-1,1])m.box(.13,Math.hypot(w/2,rise)+.5,.13,'wood',DARK,{at:[s*w/4,.2+rise/2,z*d/2],turn:[0,0,s*Math.atan2(w/2,rise)]});
   const len=Math.hypot(w/2,rise)+.35,a=Math.atan2(w/2,rise);for(const s of [-1,1])m.add(new T.BoxGeometry(.24,len,d+.9,1,8,8),'thatch','#dcbf84',{at:[s*(w/4+.1),.24+rise/2,0],turn:[0,0,s*a],own:[2.6,2.4],wobble:.14});
   m.add(new T.CylinderGeometry(.19,.19,d+1,7,6),'thatch','#b8995c',{at:[0,rise+.28,0],turn:[PI/2,0,0],own:[1,3],wobble:.08});door(m,d/2+.08,.9,1.55,.1);window_(m,[0,2.35,d/2+.08],0);barrel(m,1.75,2.3);m.box(1.1,.5,.45,'wood',PALE,{at:[-1.75,.22,2.25],turn:[0,.4,0]});return m;};
  // stone below, timber above, jettied out
  S.great=()=>{const m=new Model(),w=5,d=3.9,h=2,w2=5.5,d2=4.4,h2=1.8;m.box(w+.3,.8,d+.3,'wall','#c9c0b0',{at:[0,-.1,0]});for(const s of [-1,1]){m.box(w,h,.3,'wall',ROCK,{at:[0,.25+h/2,s*(d/2-.15)]});m.box(.3,h,d-.6,'wall',ROCK,{at:[s*(w/2-.15),.25+h/2,0]});}
   for(let i=-3;i<=3;i++)m.box(.14,.16,d2+.16,'wood',DARK,{at:[i*.84,.25+h+.08,0]});const y=.4+h;m.box(w2,h2,d2,'plaster',LIME,{at:[0,y+h2/2,0]});frame(m,w2,d2,y,h2);for(const z of [-1,1])for(const x of [-1.4,0,1.4])m.box(.12,h2,.1,'wood',OAK,{at:[x,y+h2/2,z*(d2/2+.02)]});for(const s of [-1,1])m.box(.1,2.1,.1,'wood',OAK,{at:[s*2.05,y+h2/2,d2/2+.04],turn:[0,0,s*.62]});
   gables(m,w2,d2,y+h2,2.3);roof(m,w2,d2,y+h2,2.3,{colour:'#d2b273'});chimney(m,1.7,-1.1,y+h2+.4,y+h2+3,true);door(m,d/2+.06,1.1,1.75,.2);for(const x of [-1.6,1.6])window_(m,[x,1.35,d/2+.03],0);for(const x of [-.7,.7])window_(m,[x,y+.95,d2/2+.05],0);for(const s of [-1,1]){window_(m,[s*(w2/2+.04),y+.95,.6],s*PI/2);window_(m,[s*(w/2+.03),1.35,-.4],s*PI/2);}
   m.box(1.7,.16,.8,'wall','#c9c0b0',{at:[0,.1,d/2+.55]});barrel(m,-2.2,2.5);barrel(m,-1.7,2.65);return m;};

  S.store=t=>{const m=new Model();
   if(t===1){for(const x of [-1,1])for(const z of [-1,1]){m.lathe([[.28,-.4],[.2,.5],[.44,.56],[.4,.68],[0,.7]],9,'stone','#cfc6b6',{at:[x*1.15,0,z*1]});}m.box(3,.16,2.7,'wood',DARK,{at:[0,.78,0]});for(let k=0;k<4;k++){const y=1.05+k*.36;m.box(2.8,.34,.12,'wood',k%2?PALE:'#c09a6c',{at:[0,y,1.2]});m.box(2.8,.34,.12,'wood',k%2?PALE:'#c09a6c',{at:[0,y,-1.2]});for(const s of [-1,1])m.box(.12,.34,2.3,'wood',k%2?'#c09a6c':PALE,{at:[s*1.35,y,0]});}
    gables(m,2.8,2.5,2.3,1.35,'wood','#b58d62');roof(m,2.8,2.5,2.3,1.35,{over:.5,end:.4});m.box(.8,1.1,.08,'wood',DARK,{at:[0,1.45,1.3]});ladder(m,0,1.5,1.15,.5);sacks(m,1.5,1.9,4);return m;}
   const big=t===3,w=big?5.6:4.4,d=big?4.4:3.6,h=big?2.5:2;m.box(w+.3,1,d+.3,'wall',ROCK,{at:[0,0,0]});for(const s of [-1,1]){m.box(w,h,.16,'wood','#b58d62',{at:[0,.45+h/2,s*d/2]});m.box(.16,h,d,'wood','#b58d62',{at:[s*w/2,.45+h/2,0]});}frame(m,w,d,.4,h+.05);for(let i=0;i<(big?5:4);i++)for(const z of [-1,1])m.box(.1,h,.08,'wood',OAK,{at:[-w/2+(i+.5)*w/(big?5:4),.45+h/2,z*(d/2+.1)]});
   const y=.45+h;gables(m,w,d,y,big?2.5:2,'wood','#a97f55');roof(m,w,d,y,big?2.5:2,{colour:'#cfae6e'});const dh=big?2.2:1.7;for(const s of [-1,1]){m.box(.85,dh,.1,'wood',DARK,{at:[s*.45,.3+dh/2,d/2+.16]});m.box(.95,.1,.06,'wood',PALE,{at:[s*.45,.3+dh*.5,d/2+.22],turn:[0,0,s*.7]});}
   if(big){m.box(1.3,1.1,1.3,'wood','#b58d62',{at:[0,y+2.9,0]});m.add(new T.ConeGeometry(1.2,1,4),'thatch',STRAW,{at:[0,y+3.9,0],turn:[0,PI/4,0]});for(const s of [-1,1])m.box(.3,.3,.06,'wood','#2a1c12',{at:[s*.3,y+3,.66]});m.box(.1,.1,1.4,'wood',DARK,{at:[0,y+1.7,d/2+.6]});}
   sacks(m,w/2-.3,d/2+.7,6);barrel(m,-w/2+.2,d/2+.6);return m;};

  S.workshop=t=>{const m=new Model(),w=t===3?6:4.6,d=t===3?4.4:3.4,h=t===3?2.6:2.15;
   const anvil=(x,z)=>{m.cyl(.24,.3,.5,8,'wood',DARK,{at:[x,.25,z]});m.box(.6,.2,.24,'stone','#4a4a52',{at:[x,.6,z]});m.box(.24,.1,.16,'stone','#4a4a52',{at:[x+.38,.65,z]});};
   if(t===1){posts(m,w,d,h,.11);m.box(w+.3,.14,.14,'wood',OAK,{at:[0,h,d/2]});m.box(w+.3,.14,.14,'wood',OAK,{at:[0,h+.55,-d/2]});m.add(new T.BoxGeometry(w+.8,.2,d+1.1,8,1,6),'thatch',STRAW,{at:[0,h+.4,0],turn:[.16,0,0],own:[4,1.6],wobble:.14});m.box(w-.2,1.3,.1,'wood','#b58d62',{at:[0,.75,-d/2]});m.box(2.2,.12,.75,'wood',PALE,{at:[-.8,.85,-.6]});for(const x of [-1.7,.1])m.box(.12,.85,.6,'wood',OAK,{at:[x,.42,-.6]});for(let i=0;i<5;i++)m.cyl(.12,.13,2.2,7,'wood',PALE,{at:[1.5+(i%3)*.26,.14+Math.floor(i/3)*.22,-.3],turn:[PI/2,0,0]});anvil(.9,.9);barrel(m,-2,1.2);return m;}
   m.box(w+.3,.7,d+.3,'wall','#c9c0b0',{at:[0,-.1,0]});m.box(w,h,.3,'wall',ROCK,{at:[0,.2+h/2,-d/2]});for(const s of [-1,1])m.box(.3,t===3?h:h*.55,d,'wall',ROCK,{at:[s*w/2,.2+(t===3?h:h*.55)/2,0]});posts(m,w,d,h,.13,.2);for(const z of [-1,1])m.box(w+.3,.16,.16,'wood',OAK,{at:[0,.2+h,z*d/2]});
   if(t===3)for(const s of [-1,1])m.box(w*.28,h,.28,'wall',ROCK,{at:[s*w*.36,.2+h/2,d/2]});
   // the forge: a hooded hearth that glows
   m.box(1.5,.85,1.1,'wall','#a89c8c',{at:[w*.22,.6,-d/2+.75]});m.box(1.1,.12,.7,'stone','#5a2a18',{at:[w*.22,1.06,-d/2+.75],glow:1});m.add(new T.CylinderGeometry(.4,.85,.9,4,1),'wall','#a89c8c',{at:[w*.22,1.95,-d/2+.6],turn:[0,PI/4,0]});
   gables(m,w,d,h+.25,t===3?2.2:1.7,'wood','#b58d62');roof(m,w,d,h+.25,t===3?2.2:1.7,{colour:'#c8a868'});chimney(m,w*.22,-d/2+.55,h+.6,h+(t===3?3.7:2.9),true);if(t===3)chimney(m,-w*.28,-d/2+.6,h+.6,h+3.3,true);
   anvil(-.2,.5);if(t===3)anvil(-1.5,.2);m.box(1.7,.12,.6,'wood',PALE,{at:[-w*.25,1,-d/2+.5]});for(let i=0;i<4;i++)m.box(.06,.62,.1,'stone','#8a8a94',{at:[-w*.25-.6+i*.4,1.7,-d/2+.2]});barrel(m,w/2-.2,d/2+.5);m.box(.1,.1,1,'wood',DARK,{at:[-w/2+.5,h+.1,d/2+.4]});m.add(new T.PlaneGeometry(.6,.8,2,4),'cloth','#a5462c',{at:[-w/2+.5,h-.35,d/2+.8],own:[1,1]});return m;};

  S.tower=t=>{const m=new Model();
   if(t===3){m.lathe([[2.05,-.6],[2,.5],[1.75,.7],[1.6,5.6],[1.95,6.2],[1.95,6.45]],22,'wall',ROCK,{own:[6,3.4]});m.lathe([[1.95,6.45],[0,6.46]],18,'wood',OAK);for(let i=0;i<9;i++){const a=i/9*6.283;m.box(.62,.7,.28,'wall','#c9c0b0',{at:[Math.sin(a)*1.82,6.8,Math.cos(a)*1.82],turn:[0,a,0]});}door(m,1.78,.8,1.5,.35);for(const [a,y] of [[.9,2.6],[-1,3.6],[2.6,3],[0,4.5]])m.box(.2,.7,.12,'plaster','#4a3018',{at:[Math.sin(a)*1.66,y,Math.cos(a)*1.66],turn:[0,a,0],glow:.9});
    m.lathe([[.1,6.46],[.12,7.1],[.42,7.4],[.46,7.55],[0,7.45]],10,'stone','#6a5a50');m.add(new T.IcosahedronGeometry(.32,0),'stone','#7a3a1a',{at:[0,7.6,0],glow:1});for(const s of [-1,1])m.add(new T.PlaneGeometry(.6,1.5,2,6),'cloth',s<0?'#c9a24a':'#a5462c',{at:[s*.8,5.4,1.72],own:[1,1]});return m;}
   const h=t===1?3.9:5.2,w=t===1?1.9:2.1,b=w+.9;if(t===2){m.box(b+.5,1.2,b+.5,'wall',ROCK,{at:[0,.2,0]});}
   for(const x of [-1,1])for(const z of [-1,1]){const l=Math.hypot(h,.64);m.cyl(.1,.14,l,6,'wood',OAK,{at:[x*(b+w)/4,h/2,z*(b+w)/4],turn:[-z*.45/h,0,x*.45/h]});}
   for(const y of t===1?[1.3,2.6]:[1.9,3.4])for(const s of [-1,1]){const r=b-(b-w)*y/h;m.box(r,.09,.09,'wood',PALE,{at:[0,y,s*r/2]});m.box(.09,.09,r,'wood',PALE,{at:[s*r/2,y,0]});m.box(.07,Math.hypot(r,1.2),.07,'wood',PALE,{at:[0,y-.6,s*r/2],turn:[0,0,s*Math.atan2(r,1.2)]});}
   m.box(w+.5,.14,w+.5,'wood',PALE,{at:[0,h,0]});rails(m,w+.35,h+.85);posts(m,w+.2,w+.2,2.1,.07,h);if(t===2){for(const s of [-1,1]){m.box(w+.4,.75,.07,'wood','#b58d62',{at:[0,h+.4,s*(w/2+.18)]});m.box(.07,.75,w+.4,'wood','#b58d62',{at:[s*(w/2+.18),h+.4,0]});}}
   m.add(new T.ConeGeometry(w*.98,1.25,4,3),'thatch',STRAW,{at:[0,h+2.6,0],turn:[0,PI/4,0],wobble:.1});ladder(m,0,b/2+.1,h,.1);m.cyl(.09,.13,.3,7,'stone','#6a5a50',{at:[w*.3,h+1,w*.45]});m.add(new T.IcosahedronGeometry(.15,0),'stone','#7a3a1a',{at:[w*.3,h+1.22,w*.45],glow:1});m.box(.04,.4,.04,'wood',DARK,{at:[-w*.35,h+1.4,w/2]});return m;};

  // Six young trees. The fruit comes last, so it hangs there only when the crop is ripe.
  S.orchard=()=>{const m=new Model(),at=[[-2.6,-1.9],[0,-2.1],[2.6,-1.7],[-2.4,1.5],[.2,1.9],[2.5,1.6]];m.box(.12,.7,.12,'wood',OAK,{at:[-4,.3,3]});m.box(.12,.7,.12,'wood',OAK,{at:[4,.3,3]});
   at.forEach(([x,z],i)=>m.limb([[x,-.1,z,.16],[x+.08,.8,z+.05,.12],[x-.05+.1*(i%3),1.6,z,.08]],6,'wood','#8a7358'));at.forEach(([x,z],i)=>{const g=new T.IcosahedronGeometry(1.02+.12*(i%3),3),P=g.attributes.position;for(let k=0;k<P.count;k++){const a=P.getX(k),b=P.getY(k),c=P.getZ(k),q=1+.26*Math.sin(a*7+i)*Math.sin(b*8)*Math.sin(c*7+i*2)+.1*Math.sin(a*19+c*13+b*17);P.setXYZ(k,a*q,b*q,c*q);}g.computeVertexNormals();m.add(g,'plaster',['#5f7d2e','#547428','#6d8534'][i%3],{at:[x,2.25,z],scale:[1,.86,1]});});
   for(const [x,z] of [[-3.7,.2],[1.4,0]])m.add(new T.CylinderGeometry(.3,.22,.3,9),'wood',PALE,{at:[x,.15,z]});at.forEach(([x,z],i)=>{for(let k=0;k<9;k++){const a=k*2.4+i,u=-.55+k*.14,r=Math.sqrt(1-u*u)*1.08;m.add(new T.IcosahedronGeometry(.1,0),'plaster',i%2?'#c8371f':'#dd8a24',{at:[x+Math.sin(a)*r,2.25+u*.95,z+Math.cos(a)*r]});}});return m;};

  S.table=()=>{const m=new Model();for(const x of [-1.9,0,1.9]){m.box(.14,.75,.9,'wood',OAK,{at:[x,.37,0]});}for(const z of [-.3,0,.3])m.box(5,.09,.29,'wood',PALE,{at:[0,.8,z]});for(const s of [-1,1]){for(const x of [-1.8,1.8])m.box(.12,.42,.3,'wood',OAK,{at:[x,.2,s*.95]});m.box(4.7,.08,.36,'wood',PALE,{at:[0,.45,s*.95]});}
   m.box(4.2,.02,.4,'cloth','#a5462c',{at:[0,.86,0]});for(let i=0;i<7;i++)m.lathe([[.05,.86],[.15,.93],[.16,.97],[.12,.95]],9,'plaster',i%2?'#b9744a':'#d8c6a4',{at:[-2+i*.66,0,i%2?.26:-.26]});for(const x of [-1,1]){m.add(new T.SphereGeometry(.2,8,6),'plaster','#c98a48',{at:[x*1.1,.94,0],scale:[1.3,.7,.9]});}
   for(const s of [-1,1]){m.cyl(.06,.08,2.6,6,'wood',OAK,{at:[s*2.9,1.3,-.7]});m.box(.5,.06,.06,'wood',OAK,{at:[s*2.7,2.5,-.7]});m.add(new T.IcosahedronGeometry(.15,1),'plaster','#f0a050',{at:[s*2.48,2.3,-.7],glow:1});}return m;};

  S.monument=()=>{const m=new Model();m.lathe([[1.35,-.5],[1.3,.1],[1.2,.18],[0,.2]],18,'wall','#e6ddcc');const g=new T.CylinderGeometry(.34,.62,3.6,6,6);m.add(g,'marble','#cfc4ae',{at:[0,1.9,0],scale:[1.15,1,.72],wobble:.22});for(let i=0;i<5;i++){const a=PI+(i-2)*.42;m.box(.07,.5-.06*Math.abs(i-2),.06,'marble','#fff',{at:[-Math.sin(a)*.26,2.75+Math.cos(a)*-.3,.42],turn:[-.06,0,Math.sin(a)*.8],glow:-1});}m.add(new T.TorusGeometry(.16,.04,5,14),'marble','#fff',{at:[0,2.35,.47],glow:-1});
   for(let i=0;i<7;i++){const a=i/7*6.283+.2;m.add(new T.IcosahedronGeometry(.2+.05*(i%3),0),'stone','#b8afa0',{at:[Math.sin(a)*1.35,.08,Math.cos(a)*1.35],turn:[i,i*2,0]});}for(const s of [-1,1]){m.lathe([[.08,.2],[.17,.3],[.18,.36],[0,.32]],8,'plaster','#b9744a',{at:[s*.6,0,.75]});m.add(new T.IcosahedronGeometry(.07,0),'plaster','#f0a050',{at:[s*.6,.42,.75],glow:1});}return m;};

  // ditches of river water down both sides of a field, and the little sluice
  S.ditch=(FW,FD)=>{const m=new Model();for(const s of [-1,1]){m.box(.75,.16,FD+1,'wall','#b9af9e',{at:[s*(FW/2+.55),.08,0]});m.box(.42,.04,FD+.9,'marble','#4f87a0',{at:[s*(FW/2+.55),.175,0]});}m.box(FW+1.8,.16,.7,'wall','#b9af9e',{at:[0,.08,-FD/2-.55]});m.box(FW+1.6,.04,.4,'marble','#4f87a0',{at:[0,.175,-FD/2-.55]});for(const s of [-1,1])m.box(.1,1,.1,'wood',OAK,{at:[s*.4,.5,-FD/2-.55]});m.box(.9,.1,.12,'wood',OAK,{at:[0,1,-FD/2-.55]});m.box(.7,.55,.06,'wood',PALE,{at:[0,.5,-FD/2-.55]});return m;};
  // what lies in the stock piles and on people's shoulders
  S.log=()=>new Model().cyl(.11,.13,1.7,7,'wood',PALE,{turn:[0,0,PI/2]});
  S.block=()=>new Model().box(.46,.32,.36,'marble','#b9b0a2',{wobble:.05});
  S.sack=()=>new Model().add(new T.SphereGeometry(.26,9,7),'plaster','#cdb183',{scale:[1,.95,.82],wobble:.07}).cyl(.05,.09,.12,6,'plaster','#a98a5a',{at:[0,.26,0]});
  return S;
 };
})(window);
