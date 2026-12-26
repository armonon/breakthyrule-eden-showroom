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

  // the armory: the same three steps as the other trades, but hung about with shields, spears and red cloth
  S.armory=t=>{const m=new Model(),RED='#a5462c',GOLD='#c9a24a',IRON='#7c7c86',SLATE='#8a4a34';
   const spear=(x,z,y=0,h=2.3,lean=0)=>{m.cyl(.035,.04,h,5,'wood',PALE,{at:[x,y+h/2,z],turn:[lean,0,0]});m.add(new T.ConeGeometry(.09,.36,4),'stone','#c4c4cc',{at:[x,y+h*Math.cos(lean)+.14,z+h/2*Math.sin(lean)]});};
   const rack=(x,z,n)=>{const w=n*.3+.2;for(const s of [-1,1])m.box(.1,1.25,.1,'wood',DARK,{at:[x+s*w/2,.62,z]});for(const y of [.55,1.15])m.box(w+.15,.09,.09,'wood',OAK,{at:[x,y,z]});for(let i=0;i<n;i++)spear(x-w/2+.25+i*.3,z+.12,0,2.25,-.09);};
   const shield=(x,y,z,c,yaw=0,r=.36)=>{const s=Math.sin(yaw),k=Math.cos(yaw);m.add(new T.CylinderGeometry(r,r,.09,14),'wood',c,{at:[x,y,z],turn:[PI/2,0,-yaw]});m.add(new T.TorusGeometry(r,.045,5,16),'stone',IRON,{at:[x+s*.05,y,z+k*.05],turn:[0,yaw,0]});m.add(new T.SphereGeometry(r*.28,8,6),'stone',GOLD,{at:[x+s*.07,y,z+k*.07]});};
   const banner=(x,z,h,c)=>{m.cyl(.055,.07,h,6,'wood',DARK,{at:[x,h/2,z]});m.box(.8,.07,.07,'wood',DARK,{at:[x+.34,h-.1,z]});m.add(new T.PlaneGeometry(.64,1.35,2,6),'cloth',c,{at:[x+.38,h-.82,z],own:[1,1]});m.add(new T.ConeGeometry(.09,.28,4),'stone',GOLD,{at:[x,h+.12,z]});};
   const dummy=(x,z)=>{m.cyl(.07,.09,1.7,6,'wood',OAK,{at:[x,.85,z]});m.box(1,.09,.09,'wood',OAK,{at:[x,1.3,z]});m.add(new T.CylinderGeometry(.22,.29,.72,8,3),'thatch',STRAW,{at:[x,1.08,z],own:[2,1],wobble:.1});m.add(new T.SphereGeometry(.21,8,6),'plaster','#cdb183',{at:[x,1.73,z],wobble:.05});m.add(new T.CylinderGeometry(.13,.13,.04,12),'wood',RED,{at:[x,1.15,z+.29],turn:[PI/2,0,0]});};
   const keg=(x,y,z)=>{m.lathe([[0,y],[.23,y],[.3,y+.3],[.23,y+.6],[0,y+.6]],10,'wood','#7a5636',{at:[x,0,z],own:[3,1]});for(const k of [.14,.46])m.add(new T.TorusGeometry(.28,.028,4,12),'stone','#2e2c30',{at:[x,y+k,z],turn:[PI/2,0,0]});};
   if(t===1){const w=4.4,d=2.2,h=2.15,z=-.7;for(const x of [-1,0,1])for(const q of [-1,1])m.cyl(.09,.11,h+(q>0?.55:0),6,'wood',OAK,{at:[x*w/2,(h+(q>0?.55:0))/2,z+q*d/2]});
    for(let i=0;i<5;i++)m.box(w,.34,.1,'wood',i%2?PALE:'#b58d62',{at:[0,.3+i*.4,z-d/2]});m.box(w+.3,.14,.14,'wood',DARK,{at:[0,h+.52,z+d/2]});
    for(let i=0;i<7;i++)m.box((w+.7)/7-.04,.1,d+.5,'wood',i%2?'#b07a55':'#c08a62',{at:[-(w+.7)/2+(i+.5)*(w+.7)/7,h+.34,z-.15],turn:[-.24,0,0]});
    for(let i=0;i<4;i++)shield(-1.5+i,1.45,z-d/2+.13,i%2?GOLD:RED,0,.4);
    rack(-1.35,1.05,5);dummy(1.35,1.3);m.box(1.3,.5,.55,'wood',DARK,{at:[1.2,.25,-.7]});banner(-2.55,.9,3.5,RED);for(const i of [-1,0,1])shield(i*1.25,h+.42,z+d/2+.12,i?RED:GOLD,0,.33);return m;}
   if(t===2){const w=4.6,d=2.9,h=2.35,z=-.45,f=z+d/2;m.box(w+.3,.7,d+.3,'wall','#c9c0b0',{at:[0,-.1,z]});
    m.box(w,1.25,.3,'wall',ROCK,{at:[0,.8,z-d/2+.15]});for(const s of [-1,1]){m.box(.3,1.25,d,'wall',ROCK,{at:[s*(w/2-.15),.8,z]});m.box(1.35,1.25,.3,'wall',ROCK,{at:[s*(w/2-.68),.8,f-.15]});}
    m.box(w-.1,h-1.2,d-.1,'wood','#a97f55',{at:[0,1.4+(h-1.2)/2,z]});posts(m,w,d,h,.12,.2,DARK);for(const q of [-1,1])m.box(w+.2,.16,.14,'wood',DARK,{at:[0,.2+h,z+q*(d/2+.02)]});
    m.box(1.3,1.75,.12,'wood','#2a1c12',{at:[0,1.05,f]});for(const s of [-1,1])m.box(.16,1.9,.18,'wood',DARK,{at:[s*.74,1.1,f+.02]});m.box(1.7,.18,.2,'wood',DARK,{at:[0,2.02,f+.02]});
    for(const s of [-1,1]){m.add(tri(d,1.6,.12),'wood','#8e6846',{at:[s*w/2-.06,.2+h,z],turn:[0,PI/2,0]});}
    const run=d/2+.5,up=1.6*run/(d/2),len=Math.hypot(run,up),ang=Math.atan2(up,run);for(const s of [-1,1])m.add(new T.BoxGeometry(w+.8,.2,len,8,1,6),'wood',SLATE,{at:[0,.2+h+1.6-up/2+.05,z+s*run/2],turn:[s*ang,0,0],wobble:.04});m.box(w+1,.2,.24,'wood',DARK,{at:[0,h+1.9,z]});
    for(const s of [-1,1]){shield(s*1.55,1.95,f+.08,s<0?RED:GOLD);shield(s*(w/2+.06),1.75,z,s<0?GOLD:RED,s*PI/2);}
    rack(-1.55,1.65,4);rack(1.45,1.65,3);banner(-2.75,1.2,4.2,RED);dummy(2.75,.9);barrel(m,-2.45,-.3);return m;}
   const w=4.9,d=3.4,h=2.7,x=-.55,z=-.4,f=z+d/2;m.box(w+.4,.8,d+.4,'wall','#c9c0b0',{at:[x,-.1,z]});
   m.box(w,h,.4,'wall',ROCK,{at:[x,.25+h/2,z-d/2+.2]});for(const s of [-1,1]){m.box(.4,h,d-.4,'wall',ROCK,{at:[x+s*(w/2-.2),.25+h/2,z]});m.box(w/2-.75,h,.4,'wall',ROCK,{at:[x+s*(w/4+.375),.25+h/2,f-.2]});}
   for(const a of [-1,1])for(const b of [-1,1])m.lathe([[.52,-.3],[.4,1],[.33,h+.3],[0,h+.3]],8,'wall','#c4bbaa',{at:[x+a*w/2,0,z+b*d/2],own:[3,2]});
   m.box(1.5,.5,.5,'wall','#c4bbaa',{at:[x,h-.1,f-.2]});m.box(1.5,h-.35,.1,'stone','#6a2c12',{at:[x,.25+(h-.35)/2,f-.55],glow:.8});for(let i=-2;i<=2;i++)m.box(.07,h-.45,.07,'stone','#2e2c30',{at:[x+i*.27,.2+(h-.45)/2,f-.08]});
   m.box(w+.25,.28,d+.25,'wall','#c4bbaa',{at:[x,h+.35,z]});m.box(w-.5,.12,d-.5,'wood','#5c4028',{at:[x,h+.52,z]});
   for(let i=0;i<6;i++)for(const q of [-1,1])m.box(.46,.55,.3,'wall',ROCK,{at:[x-w/2+.35+i*(w-.7)/5,h+.75,z+q*(d/2-.05)]});for(let i=1;i<4;i++)for(const s of [-1,1])m.box(.3,.55,.46,'wall',ROCK,{at:[x+s*(w/2-.05),h+.75,z-d/2+i*d/4]});
   chimney(m,x-1.3,z-.8,h+.4,h+1.9,true);m.add(new T.ConeGeometry(1.15,1.1,4),'wood',SLATE,{at:[x+.6,h+1.15,z-.35],turn:[0,PI/4,0]});
   for(const s of [-1,1]){m.add(new T.PlaneGeometry(.7,1.75,2,6),'cloth',s<0?RED:GOLD,{at:[x+s*1.2,1.95,f+.12],own:[1,1]});m.box(.85,.08,.1,'wood',DARK,{at:[x+s*1.2,2.86,f+.1]});shield(x+s*1.95,1.55,f+.06,s<0?GOLD:RED);}
   shield(x,h+.42,f+.18,RED,0,.42);shield(x-w/2-.06,1.6,z,RED,-PI/2);
   // powder under a lean-to, well away from the forge
   const lx=x+w/2+.85;for(const q of [-1,1])m.cyl(.09,.11,1.9,6,'wood',OAK,{at:[lx+.6,.95,z+q*1.3]});m.box(1.7,.12,3,'wood',SLATE,{at:[lx-.05,2.08,z],turn:[0,0,-.24]});
   for(const k of [-.9,-.3,.3,.9])keg(lx-.15,0,z+k);for(const k of [-.6,0,.6])keg(lx-.15,.6,z+k);keg(lx+.36,0,z+1.05);
   rack(x-1.55,f+.95,4);banner(x+w/2+.2,f+.75,4.6,RED);return m;};

  S.tower=t=>{const m=new Model();
   if(t===3){m.lathe([[2.05,-.6],[2,.5],[1.75,.7],[1.6,5.6],[1.95,6.2],[1.95,6.45]],22,'wall',ROCK,{own:[6,3.4]});m.lathe([[1.95,6.45],[0,6.46]],18,'wood',OAK);for(let i=0;i<9;i++){const a=i/9*6.283;m.box(.62,.7,.28,'wall','#c9c0b0',{at:[Math.sin(a)*1.82,6.8,Math.cos(a)*1.82],turn:[0,a,0]});}door(m,1.78,.8,1.5,.35);for(const [a,y] of [[.9,2.6],[-1,3.6],[2.6,3],[0,4.5]])m.box(.2,.7,.12,'plaster','#4a3018',{at:[Math.sin(a)*1.66,y,Math.cos(a)*1.66],turn:[0,a,0],glow:.9});
    m.lathe([[.1,6.46],[.12,7.1],[.42,7.4],[.46,7.55],[0,7.45]],10,'stone','#6a5a50');m.add(new T.IcosahedronGeometry(.32,0),'stone','#7a3a1a',{at:[0,7.6,0],glow:1});for(const s of [-1,1])m.add(new T.PlaneGeometry(.6,1.5,2,6),'cloth',s<0?'#c9a24a':'#a5462c',{at:[s*.8,5.4,1.72],own:[1,1]});return m;}
   const h=t===1?3.9:5.2,w=t===1?1.9:2.1,b=w+.9;if(t===2){m.box(b+.5,1.2,b+.5,'wall',ROCK,{at:[0,.2,0]});}
   for(const x of [-1,1])for(const z of [-1,1]){const l=Math.hypot(h,.64);m.cyl(.1,.14,l,6,'wood',OAK,{at:[x*(b+w)/4,h/2,z*(b+w)/4],turn:[-z*.45/h,0,x*.45/h]});}
   for(const y of t===1?[1.3,2.6]:[1.9,3.4])for(const s of [-1,1]){const r=b-(b-w)*y/h;m.box(r,.09,.09,'wood',PALE,{at:[0,y,s*r/2]});m.box(.09,.09,r,'wood',PALE,{at:[s*r/2,y,0]});m.box(.07,Math.hypot(r,1.2),.07,'wood',PALE,{at:[0,y-.6,s*r/2],turn:[0,0,s*Math.atan2(r,1.2)]});}
   m.box(w+.5,.14,w+.5,'wood',PALE,{at:[0,h,0]});rails(m,w+.35,h+.85);posts(m,w+.2,w+.2,2.1,.07,h);if(t===2){for(const s of [-1,1]){m.box(w+.4,.75,.07,'wood','#b58d62',{at:[0,h+.4,s*(w/2+.18)]});m.box(.07,.75,w+.4,'wood','#b58d62',{at:[s*(w/2+.18),h+.4,0]});}}
   m.add(new T.ConeGeometry(w*.98,1.25,4,3),'thatch',STRAW,{at:[0,h+2.6,0],turn:[0,PI/4,0],wobble:.1});ladder(m,0,b/2+.1,h,.1);m.cyl(.09,.13,.3,7,'stone','#6a5a50',{at:[w*.3,h+1,w*.45]});m.add(new T.IcosahedronGeometry(.15,0),'stone','#7a3a1a',{at:[w*.3,h+1.22,w*.45],glow:1});m.box(.04,.4,.04,'wood',DARK,{at:[-w*.35,h+1.4,w/2]});return m;};

  // a place for books: first a dry room open to the front, its shelves in sight; then a stone hall with a lantern on the roof
  S.library=t=>{const m=new Model(),INK=['#7a3a2a','#3f5a4a','#8a6a2a','#4a4a6a','#6a2f3f','#5a5140'];
   const shelf=(x,z,w,rows,y0,turn=0)=>{const c=Math.cos(turn),s=Math.sin(turn),o=(a,b,e)=>[x+a*c+e*s,y0+b,z-a*s+e*c];for(const k of [-1,1])m.box(.08,rows*.52+.1,.36,'wood',DARK,{at:o(k*w/2,rows*.26,0),turn:[0,turn,0]});for(let r=0;r<=rows;r++)m.box(w,.06,.36,'wood',OAK,{at:o(0,r*.52,0),turn:[0,turn,0]});
    for(let r=0;r<rows;r++){let a=-w/2+.1,k=r*5;while(a<w/2-.16){const b=.13+.05*(k*7%3),h=.3+.05*(k*5%3);if(k%9!==6)m.box(b,h,.24,'plaster',INK[k%INK.length],{at:o(a+b/2,r*.52+.03+h/2,.02),turn:[0,turn,k%11===4?.14:0]});a+=b+.02;k++;}}};
   const lectern=(x,z)=>{m.cyl(.06,.09,.95,6,'wood',DARK,{at:[x,.67,z]});m.box(.34,.08,.34,'wood',DARK,{at:[x,.24,z]});m.box(.72,.05,.5,'wood',OAK,{at:[x,1.18,z],turn:[.42,0,0]});for(const s of [-1,1])m.box(.28,.03,.36,'plaster','#f4ead0',{at:[x+s*.145,1.24,z],turn:[.42,0,s*.09]});};
   // the sign by the door: an open book on a board
   const sign=(x,z)=>{m.cyl(.06,.08,2.5,6,'wood',DARK,{at:[x,1.2,z]});m.box(.95,.07,.07,'wood',DARK,{at:[x-.36,2.36,z]});for(const k of [-.7,-.14])m.box(.02,.2,.02,'wood','#2a1c12',{at:[x+k,2.24,z]});m.box(.84,.6,.06,'wood',OAK,{at:[x-.42,1.86,z]});for(const f of [-1,1])for(const k of [-1,1])m.box(.29,.36,.03,'plaster','#f6eed8',{at:[x-.42+k*.15,1.86,z+f*.045],turn:[0,0,k*.1]});};
   const w=t===1?4.6:5.6,d=t===1?3.2:4.2,h=t===1?2.35:2.9;m.box(w+.5,.9,d+.5,'wall',ROCK,{at:[0,-.25,0]});m.box(w+.2,.06,d+.2,'wood',PALE,{at:[0,.21,0]});
   if(t===1){m.box(w,h,.14,'plaster',LIME,{at:[0,.22+h/2,-d/2]});for(const s of [-1,1])m.box(.14,h,d*.62,'plaster',LIME,{at:[s*w/2,.22+h/2,-d*.19]});posts(m,w,d,h,.11,.2);for(const z of [-1,1])m.box(w+.3,.15,.15,'wood',OAK,{at:[0,.2+h,z*d/2]});
    shelf(-.95,-d/2+.28,2.3,3,.28);shelf(1.42,-d/2+.28,1.5,3,.28);sign(2.75,d/2+.5);gables(m,w,d,h+.2,1.75,'wood','#b58d62');roof(m,w,d,h+.2,1.75,{colour:'#d8bb7c',over:.35});lectern(.5,.75);m.box(1.5,.1,.36,'wood',PALE,{at:[-1.2,.62,.85]});for(const s of [-1,1])m.box(.1,.4,.3,'wood',OAK,{at:[-1.2+s*.6,.4,.85]});m.box(.3,.09,.22,'plaster',INK[0],{at:[-1.5,.72,.85],turn:[0,.4,0]});
    m.box(.05,.5,.05,'wood',DARK,{at:[1.75,h-.1,d/2-.1]});m.add(new T.IcosahedronGeometry(.13,1),'plaster','#f0a050',{at:[1.75,h-.42,d/2-.1],glow:1});return m;}
   m.box(w,h,.3,'wall',ROCK,{at:[0,.2+h/2,-d/2+.15]});for(const s of [-1,1]){m.box(.3,h,d-.3,'wall',ROCK,{at:[s*(w/2-.15),.2+h/2,0]});m.box(w*.3,h,.3,'wall',ROCK,{at:[s*w*.35,.2+h/2,d/2-.15]});window_(m,[s*(w/2+.02),1.75,.5],s*PI/2);window_(m,[s*(w/2+.02),1.75,-.9],s*PI/2);window_(m,[s*w*.35,1.75,d/2+.03],0);}
   m.box(w*.42,.5,.34,'wall','#c9c0b0',{at:[0,.2+h-.25,d/2-.15]});for(const s of [-1,1])m.lathe([[.26,.1],[.2,.3],[.17,h-.62],[.25,h-.42]],12,'marble','#efe6d4',{at:[s*1.12,0,d/2+.36]});for(let i=0;i<2;i++)m.box(2.8-i*.5,.14,.5,'wall','#c9c0b0',{at:[0,.03+i*.12,d/2+.95-i*.28]});
   shelf(0,-d/2+.55,2.6,4,.28);lectern(0,.4);m.box(w*.3,h*.8,.04,'plaster','#f0a050',{at:[0,.2+h*.4,-d/2+.34],glow:.35});
   gables(m,w,d,h+.2,2.5,'wall',ROCK);roof(m,w,d,h+.2,2.5,{colour:'#cdb072'});m.box(1.2,.9,1.2,'wood','#b58d62',{at:[0,h+3,0]});for(const s of [-1,1]){m.box(.7,.45,.05,'plaster','#4a3018',{at:[0,h+3.1,s*.61],glow:1});m.box(.05,.45,.7,'plaster','#4a3018',{at:[s*.61,h+3.1,0],glow:1});}m.add(new T.ConeGeometry(1.15,.85,4),'thatch',STRAW,{at:[0,h+3.85,0],turn:[0,PI/4,0]});
   sign(2.5,d/2+1.2);return m;};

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
  // Defences. A piece of wall is 7.5 m along x with +z facing out; valley-build.js stretches and shears it from post to post.
  const LONG=7.5,stake=(m,x,h,r,c,z=0)=>{m.cyl(r*.9,r,h+.9,6,'wood',c,{at:[x,h/2-.45,z],turn:[.02*Math.sin(x*9),x*2,.025*Math.sin(x*5)]});m.add(new T.ConeGeometry(r*.92,.34,6),'wood','#d2b184',{at:[x,h+.16,z]});};
  S.wall=t=>{const m=new Model();
   if(t===1){const n=19;for(let i=0;i<n;i++){const x=(i+.5)/n*LONG-LONG/2;stake(m,x,2.05+.22*Math.sin(i*2.3),.19,i%3?PALE:'#9a774f');}for(const y of [.7,1.55])m.box(LONG,.13,.11,'wood',OAK,{at:[0,y,-.2]});for(const x of [-2.4,0,2.4])m.box(.12,1.9,.12,'wood',OAK,{at:[x,.85,-.62],turn:[.52,0,0]});return m;}
   if(t===2){m.box(LONG,1.5,.75,'wall',ROCK,{at:[0,.05,0]});const n=16;for(let i=0;i<n;i++){const x=(i+.5)/n*LONG-LONG/2;stake(m,x,2.95+.1*Math.sin(i*3.1),.22,i%2?'#a07a52':'#8e6846',.08);}for(const y of [1.2,2.4])m.box(LONG,.17,.14,'wood',DARK,{at:[0,y,.33]});m.box(LONG,.12,.85,'wood',PALE,{at:[0,1.75,-.5]});for(const x of [-3,-1,1,3]){m.box(.14,1.8,.14,'wood',OAK,{at:[x,.85,-.85]});}return m;}
   m.box(LONG,1.2,1.5,'wall','#c4bbaa',{at:[0,0,0]});for(const [y,k] of [[1.1,1.18],[2.05,1.1],[2.95,1.04]])m.box(LONG,.98,k,'wall',ROCK,{at:[0,y,0]});m.box(LONG,.14,1.5,'wall','#c4bbaa',{at:[0,3.48,0]});for(let i=0;i<6;i++)m.box(.72,.72,.36,'wall',ROCK,{at:[(i+.5)/6*LONG-LONG/2,3.9,.5]});m.box(LONG,.1,.7,'wood',OAK,{at:[0,2.6,-.85]});for(const x of [-2.8,0,2.8])m.box(.16,2.7,.16,'wood',OAK,{at:[x,1.2,-1.1]});for(const x of [-2.5,2.5])m.box(.14,.6,.08,'plaster','#2a2018',{at:[x,2.3,.56]});return m;};
  S.gate=t=>{const m=new Model(),w=1.75,h=t===1?2.9:t===2?3.5:4.2;// the opening, flanked by whatever the wall is made of
   if(t<3){for(const s of [-1,1]){for(let i=0;i<5;i++){const x=s*(w+.3+(i+.5)*(LONG/2-w-.3)/5);stake(m,x,(t===1?2.1:2.95)+.12*Math.sin(i*2),.2,i%2?PALE:'#9a774f');}if(t===2)m.box(LONG/2-w-.2,1.5,.75,'wall',ROCK,{at:[s*(LONG/4+w/2+.1),.05,0]});m.box(LONG/2-w,.13,.11,'wood',OAK,{at:[s*(LONG/4+w/2),1.4,-.2]});
     m.box(.36,h+.9,.36,'wood',DARK,{at:[s*(w+.1),h/2-.4,0]});}m.box(w*2+1.1,.34,.42,'wood',DARK,{at:[0,h,0]});for(const s of [-1,1])m.box(.2,1.1,.2,'wood',OAK,{at:[s*(w-.25),h-.45,0],turn:[0,0,-s*.8]});if(t===2){m.box(w*2+1.3,.1,1.5,'wood',PALE,{at:[0,h+.22,-.3]});m.add(new T.BoxGeometry(w*2+1.7,.2,2,6,1,4),'thatch',STRAW,{at:[0,h+1.25,-.2],turn:[.2,0,0],own:[3,1.2],wobble:.1});for(const x of [-1,1])for(const z of [-.9,.4])m.box(.1,1.1,.1,'wood',OAK,{at:[x*1.9,h+.7,z]});}}
   else{for(const s of [-1,1]){m.lathe([[1.22,-.6],[1.2,.4],[1.02,.6],[.98,4.5],[1.2,4.9],[1.2,5.1],[0,5.1]],14,'wall',ROCK,{at:[s*(w+.95),0,.1],own:[4,3]});for(let i=0;i<6;i++){const a=i/6*6.283;m.box(.5,.55,.24,'wall','#c9c0b0',{at:[s*(w+.95)+Math.sin(a)*1.05,5.35,.1+Math.cos(a)*1.05],turn:[0,a,0]});}m.box(1.1,3.4,1.1,'wall',ROCK,{at:[s*3.45,1.5,0]});}m.box(w*2,1,1.2,'wall',ROCK,{at:[0,h-.1,0]});for(let i=0;i<4;i++)m.box(.55,.5,.3,'wall','#c9c0b0',{at:[-1.2+i*.8,h+.65,.42]});m.add(new T.PlaneGeometry(.9,1.4,2,5),'cloth','#a5462c',{at:[0,h-.2,.66],own:[1,1]});}
   // leaves, standing open
   for(const s of [-1,1]){const a=s*1.25;for(let k=0;k<3;k++)m.box(.5,t===1?1.9:2.6,.09,'wood',k%2?PALE:'#a07a52',{at:[s*w-s*Math.cos(1.25)*(k+.5)*.5,(t===1?1.9:2.6)/2+.12,-Math.sin(1.25)*(k+.5)*.5],turn:[0,a,0]});}
   for(const s of [-1,1]){m.cyl(.05,.07,.5,6,'wood',DARK,{at:[s*(w+.1),h*.66,.34],turn:[.5,0,0]});m.add(new T.IcosahedronGeometry(.13,0),'stone','#7a3a1a',{at:[s*(w+.1),h*.66+.28,.47],glow:1});}return m;};
  S.trap=t=>{const m=new Model();for(let i=0;i<9;i++){const a=i/9*6.283;m.add(new T.IcosahedronGeometry(.26,0),'plaster','#7a5f40',{at:[Math.sin(a)*1.35,.04,Math.cos(a)*1.35],scale:[1.3,.6,1],turn:[0,a,0]});}m.cyl(1.2,1,.08,16,'plaster','#2a1e14',{at:[0,.03,0]});if(t===1){for(let i=0;i<9;i++)m.cyl(.025,.03,2.3,4,'wood',PALE,{at:[(i-4)*.26,.12,0],turn:[PI/2,0,.12*Math.sin(i*5)]});for(let i=0;i<12;i++)m.add(new T.PlaneGeometry(.7,.4),'thatch','#8f9a4c',{at:[Math.sin(i*2.4)*.8,.16+.01*i,Math.cos(i*2.4)*.8],turn:[-PI/2+.1,0,i]});}else{for(let i=0;i<13;i++){const a=i*2.4,r=.25+.07*i;m.add(new T.ConeGeometry(.09,.95,5),'wood','#cfae82',{at:[Math.sin(a)*r,.42,Math.cos(a)*r],turn:[Math.cos(a)*.3,0,-Math.sin(a)*.3]});}}return m;};
  // the bridge, across x from bank to bank; y0 and y1 are the banks' heights over its own middle, arch how far it rises
  S.bridge=(t,x0,x1,y)=>{const m=new Model(),n=26,w=2.7;if(t===2){for(let k=0;k<=2;k++){const x=x0+(x1-x0)*(.16+k*.34);m.box(1.5,4.4,w+.7,'wall',ROCK,{at:[x,y(x)-2.5,0]});}for(let i=0;i<14;i++){const x=x0+(i+.5)/14*(x1-x0);m.box((x1-x0)/14+.1,.62,w+.5,'wall',ROCK,{at:[x,y(x)-.3,0],turn:[0,0,Math.atan2(y(x+.3)-y(x-.3),.6)]});}for(let i=0;i<14;i++){const x=x0+(i+.5)/14*(x1-x0);for(const s of [-1,1])m.box((x1-x0)/14+.1,.75,.3,'wall','#c9c0b0',{at:[x,y(x)+.35,s*(w/2+.1)],turn:[0,0,Math.atan2(y(x+.3)-y(x-.3),.6)]});}return m;}
   for(let k=0;k<4;k++){const x=x0+(x1-x0)*(.14+k*.24);for(const s of [-1,1])m.cyl(.13,.16,5,7,'wood',DARK,{at:[x,y(x)-2.4,s*1.15]});m.box(.2,.2,w,'wood',DARK,{at:[x,y(x)-.2,0]});}for(let i=0;i<n;i++){const x=x0+(i+.5)/n*(x1-x0);m.box((x1-x0)/n-.05,.1,w+.12*Math.sin(i*3),'wood',i%3?PALE:'#a07a52',{at:[x,y(x)-.05,0],turn:[0,0,Math.atan2(y(x+.3)-y(x-.3),.6)]});}
   for(let i=0;i<7;i++){const x=x0+i/6*(x1-x0);for(const s of [-1,1])m.box(.13,1.1,.13,'wood',OAK,{at:[x,y(x)+.45,s*(w/2-.05)]});if(i<6){const x2=x0+(i+1)/6*(x1-x0),mx=(x+x2)/2;for(const s of [-1,1])m.box(Math.hypot(x2-x,y(x2)-y(x))+.1,.08,.08,'wood',PALE,{at:[mx,(y(x)+y(x2))/2+.92,s*(w/2-.05)],turn:[0,0,Math.atan2(y(x2)-y(x),x2-x)]});}}return m;};
  // what lies in the stock piles and on people's shoulders
  S.log=()=>new Model().cyl(.11,.13,1.7,7,'wood',PALE,{turn:[0,0,PI/2]});
  S.block=()=>new Model().box(.46,.32,.36,'marble','#b9b0a2',{wobble:.05});
  // an open book, and the trestle where somebody tries out what a book says
  S.openBook=()=>{const m=new Model();for(const s of [-1,1]){m.box(.27,.02,.36,'wood','#6a3524',{at:[s*.135,0,0],turn:[0,0,s*.16]});m.box(.25,.035,.33,'plaster','#f6eed8',{at:[s*.13,.03,0],turn:[0,0,s*.16]});for(let i=0;i<5;i++)m.box(.17,.006,.014,'wood','#54483a',{at:[s*.13,.053,-.11+i*.052],turn:[0,0,s*.16]});}return m;};
  S.bench=()=>{const m=new Model();for(const x of [-.75,.75])for(const z of [-1,1])m.box(.07,.86,.07,'wood',OAK,{at:[x,.42,z*.2],turn:[z*-.2,0,0]});m.box(1.9,.07,.62,'wood',PALE,{at:[0,.86,0]});
   const wheel=new T.TorusGeometry(.36,.035,6,22);m.add(wheel,'wood',OAK,{at:[.28,1.36,0]});for(let i=0;i<4;i++)m.box(.68,.03,.04,'wood',OAK,{at:[.28,1.36,0],turn:[0,0,i*PI/4]});for(const z of [-1,1])m.box(.06,.56,.05,'wood',DARK,{at:[.28,1.14,z*.1]});for(let i=0;i<6;i++){const a=i/6*6.283;m.add(new T.SphereGeometry(.05,7,5),'stone','#8a8a94',{at:[.28+Math.cos(a)*.36,1.36+Math.sin(a)*.36,.06]});}
   m.box(.05,.7,.05,'wood',DARK,{at:[-.5,1.24,0]});m.box(.62,.035,.035,'wood',OAK,{at:[-.5,1.56,0],turn:[0,0,.12]});for(const s of [-1,1]){m.box(.012,.26,.012,'wood','#54483a',{at:[-.5+s*.29,1.43+s*.035,0]});m.lathe([[.03,0],[.1,.05],[.11,.08],[.08,.06]],9,'plaster','#b9744a',{at:[-.5+s*.29,1.24+s*.035,0]});}m.cyl(.02,.02,.3,6,'wood',PALE,{at:[-.05,.92,.2],turn:[PI/2,0,.6]});return m;};
  S.sack=()=>new Model().add(new T.SphereGeometry(.26,9,7),'plaster','#cdb183',{scale:[1,.95,.82],wobble:.07}).cyl(.05,.09,.12,6,'plaster','#a98a5a',{at:[0,.26,0]});
  // ---- the society's buildings (valley-society.js)
  // a shack: scrap boards, a lean-to roof of odd planks, a sack for a door
  S.shack=()=>{const m=new Model(),w=2.2,d=1.8;for(let i=0;i<6;i++){const x=-w/2+(i+.5)*w/6,h=1.25+(i*7%3)*.08;m.box(w/6-.02,h,.08,'wood',i%2?'#8a6a4a':'#9c7a52',{at:[x,h/2,-d/2],turn:[0,0,(i%3-1)*.03]});}
   for(const s of [-1,1])for(let i=0;i<4;i++){const z=-d/2+(i+.5)*d/4,h=1.15-i*.07;m.box(.08,h,d/4-.02,'wood',i%2?'#7d5f40':'#977450',{at:[s*w/2,h/2,z]});}
   m.box(.6,.9,.08,'wood','#8a6a4a',{at:[-.55,.45,d/2]});m.box(.5,.75,.08,'wood','#9c7a52',{at:[.62,.38,d/2]});m.box(.62,1.05,.04,'plaster','#b59b72',{at:[.05,.55,d/2+.02]});
   for(let i=0;i<5;i++)m.box(w+.4,.07,.48,'wood',i%2?'#7a5c3e':'#8e6c49',{at:[0,1.32-i*.02+(i-2)*.0,-d/2+.2+i*.42],turn:[-.18,0,(i%3-1)*.04]});
   m.cyl(.05,.05,.7,5,'wood',DARK,{at:[w/2+.2,.35,d/2+.2]});m.add(new T.SphereGeometry(.22,7,5),'plaster','#a8916a',{at:[-w/2-.25,.16,.3],scale:[1,.7,.9]});return m;};
  // a cloister: a low stone house round a little square of grass, a walk under a roof on posts, a bell
  S.cloister=()=>{const m=new Model(),w=7,d=3.4,h=2.3;m.box(w+.5,.6,d+.5,'wall',ROCK,{at:[0,-.05,0]});m.box(w,h,d,'wall',LIME,{at:[0,.25+h/2,0]});frame(m,w,d,.25,h);
   gables(m,w,d,.25+h,1.9,'plaster',LIME);roof(m,w,d,.25+h,1.9,{colour:'#c9a96a'});door(m,d/2+.06,1,1.8,.25);for(const x of [-2.3,2.3])window_(m,[x,1.6,d/2+.06],0);
   // a small square of garden in front, inside a low stone wall, with a bench and a well
   const gz=d/2+2.4;for(const [x,z,a,l] of [[-3.3,gz,PI/2,4.2],[3.3,gz,PI/2,4.2],[-2.2,gz+2.1,0,2.2],[2.2,gz+2.1,0,2.2]])m.box(l,.55,.4,'stone','#cfc6b6',{at:[x,.27,z],turn:[0,a,0]});
   m.box(6.2,.04,4,'plaster','#7f9a52',{at:[0,.06,gz]});m.lathe([[.55,0],[.6,.55],[.5,.6],[0,.6]],12,'stone','#bdb4a4',{at:[1.6,0,gz+.4]});m.box(1.8,.12,.45,'wood',OAK,{at:[-1.6,.48,gz]});for(const x of [-2.3,-.9])m.box(.12,.42,.4,'wood',DARK,{at:[x,.21,gz]});
   // the bell, on a frame at the east end
   const bx=w/2+.9;for(const s2 of [-1,1])m.cyl(.1,.12,3.4,6,'wood',DARK,{at:[bx,1.7,s2*.6]});m.box(.24,.24,1.6,'wood',DARK,{at:[bx,3.35,0]});m.lathe([[0,0],[.32,0],[.27,.14],[.16,.46],[0,.5]],10,'stone','#b68a3a',{at:[bx,2.75,0]});return m;};
  // a water mill: a stone house on the bank and a wheel of paddles turned by the river
  S.mill=()=>{const m=new Model(),w=3.6,d=3.4,h=2.4;m.box(w+.3,.8,d+.3,'wall',ROCK,{at:[0,0,0]});m.box(w,h,d,'wall','#cdbfa6',{at:[0,.4+h/2,0]});frame(m,w,d,.4,h);gables(m,w,d,.4+h,1.7,'wood','#a97f55');roof(m,w,d,.4+h,1.7,{colour:'#cfae6e'});door(m,d/2+.06,1,1.75,.4);
   // the wheel at the back, away from the door: the side that faces the river
   const R=1.7,Z=-d/2-.75;m.cyl(.12,.12,1.3,8,'wood',DARK,{at:[0,1.6,Z+.3],turn:[PI/2,0,0]});for(const s2 of [-.3,.3])m.add(new T.TorusGeometry(R,.07,5,20),'wood',OAK,{at:[0,1.6,Z+s2]});
   for(let i=0;i<12;i++){const a=i/12*PI*2;m.box(.36,.06,.66,'wood',PALE,{at:[Math.cos(a)*R,1.6+Math.sin(a)*R,Z],turn:[0,0,a]});if(i<6)m.box(R*2,.06,.06,'wood',OAK,{at:[0,1.6,Z],turn:[0,0,a]});}
   sacks(m,-w/2-.7,1.2,3);return m;};
  return S;
 };
})(window);
