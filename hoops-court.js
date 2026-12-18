'use strict';
// The Orchard Court itself: painted floor, hoop, net, ironwork, lamps, bleachers and the players' shadows on the floor.
// Built once, in the garden's idle time, the first time somebody comes within sight of it (hoops.js).
window.createHoopsCourt=async function createHoopsCourt(host,C){
 const {T,scene,mobile}=host,S=window.HoopsSim,{COURT,HOOP,BOARD,BALL}=S,root=new T.Group();root.name='Orchard Court';root.position.set(C.x,0,C.z);root.userData.noHit=true;
 const R=C.rect,x0=R.x0-C.x,x1=R.x1-C.x,z0=R.z0-C.z,z1=R.z1-C.z,W=x1-x0,D=z1-z0,breathe=()=>new Promise(r=>setTimeout(r,0));
 const rand=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(90210);
 const std=(o)=>new T.MeshStandardMaterial({roughness:.75,metalness:0,...o});
 const add=(g,m,x=0,y=0,z=0,{cast=false,receive=true,parent=root}={})=>{const n=new T.Mesh(g,m);n.position.set(x,y,z);n.castShadow=cast;n.receiveShadow=receive;n.userData.noHit=true;n.raycast=()=>{};parent.add(n);return n;};

 // ------------------------------------------------------------------ the painted floor
 const px=mobile?1536:2048,cv=document.createElement('canvas');cv.width=px;cv.height=Math.round(px*D/W);const g=cv.getContext('2d'),k=px/W;
 const X=x=>(x-x0)*k,Y=z=>(z-z0)*k;// metres to pixels
 const CREAM='#efe3c8',OUT='#23483f',IN='#b5583c',KEY='#8e2f2a',GOLD='#d9a441';
 g.fillStyle=OUT;g.fillRect(0,0,cv.width,cv.height);g.fillStyle=IN;g.fillRect(X(-COURT.hw),Y(-COURT.len),COURT.hw*2*k,COURT.len*k);
 const arc=()=>{g.beginPath();g.moveTo(X(-COURT.corner),Y(0));g.lineTo(X(-COURT.corner),Y(S.cornerZ));const a=Math.asin((HOOP.z-S.cornerZ)/COURT.arc);g.arc(X(0),Y(HOOP.z),COURT.arc*k,Math.PI+a,-a);g.lineTo(X(COURT.corner),Y(0));};
 // Outside the arc the paint is a shade deeper, so a two reads from anywhere.
 g.save();g.beginPath();g.rect(X(-COURT.hw),Y(-COURT.len),COURT.hw*2*k,COURT.len*k);g.clip();g.fillStyle='rgba(60,18,20,.34)';g.fillRect(0,0,cv.width,cv.height);arc();g.closePath();g.fillStyle=IN;g.fill();g.restore();
 await breathe();
 // The serpent: one long body winding out from under the hoop, round the key to the top of the arc, its head by the apple.
 const snake=[];{for(let i=0;i<=260;i++){const t=i/260,a=-Math.PI*.04-t*Math.PI*.92,r=4.45+.42*Math.sin(t*Math.PI*9);snake.push([HOOP.x+Math.cos(a)*r,HOOP.z+Math.sin(a)*r,.3*Math.sin(Math.PI*Math.min(1,.12+t*1.05))**.6+.05]);}}
 const body=(color,grow)=>{g.fillStyle=color;g.beginPath();const L=[],Rr=[];snake.forEach(([x,z,w],i)=>{const [a,b]=[snake[Math.max(0,i-1)],snake[Math.min(snake.length-1,i+1)]],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,h=w/2+grow;L.push([x-dz/l*h,z+dx/l*h]);Rr.push([x+dz/l*h,z-dx/l*h]);});[...L,...Rr.reverse()].forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));g.closePath();g.fill();};
 g.globalAlpha=.9;body('#4b1719',.05);body('#2f6350',0);g.globalAlpha=1;
 for(let i=8;i<snake.length-8;i+=7){const [x,z,w]=snake[i];g.save();g.translate(X(x),Y(z));g.rotate(Math.atan2(snake[i+1][1]-z,snake[i+1][0]-x));g.fillStyle=i%14===1?GOLD:'#5d9a76';g.beginPath();g.moveTo(-.13*k,0);g.lineTo(0,-w*.36*k);g.lineTo(.13*k,0);g.lineTo(0,w*.36*k);g.closePath();g.fill();g.restore();}
 {const [x,z]=snake.at(-1),p=snake.at(-6);g.save();g.translate(X(x),Y(z));g.rotate(Math.atan2(z-p[1],x-p[0]));g.fillStyle='#2f6350';g.beginPath();g.ellipse(.16*k,0,.36*k,.21*k,0,0,7);g.fill();g.fillStyle=GOLD;for(const s of [-1,1]){g.beginPath();g.ellipse(.28*k,s*.1*k,.05*k,.035*k,0,0,7);g.fill();}g.strokeStyle='#c9302c';g.lineWidth=.035*k;g.beginPath();g.moveTo(.5*k,0);g.lineTo(.7*k,0);g.lineTo(.8*k,-.07*k);g.moveTo(.7*k,0);g.lineTo(.8*k,.07*k);g.stroke();g.restore();}
 // The key, the arc, the lines.
 g.fillStyle=KEY;g.fillRect(X(-2.45),Y(-5.8),4.9*k,5.8*k);
 g.strokeStyle=CREAM;g.lineWidth=.06*k;g.lineJoin='round';g.strokeRect(X(-COURT.hw),Y(-COURT.len),COURT.hw*2*k,COURT.len*k);g.strokeRect(X(-2.45),Y(-5.8),4.9*k,5.8*k);
 g.beginPath();g.arc(X(0),Y(-5.8),1.8*k,Math.PI,0);g.stroke();g.setLineDash([.32*k,.3*k]);g.beginPath();g.arc(X(0),Y(-5.8),1.8*k,0,Math.PI);g.stroke();g.setLineDash([]);
 g.lineWidth=.075*k;arc();g.stroke();g.lineWidth=.05*k;g.beginPath();g.arc(X(0),Y(HOOP.z),1.25*k,Math.PI,0);g.stroke();
 for(const s of [-1,1])for(const z of [-2.1,-2.95,-3.8,-4.65]){g.beginPath();g.moveTo(X(s*2.45),Y(z));g.lineTo(X(s*2.68),Y(z));g.stroke();}
 g.beginPath();g.arc(X(0),Y(-COURT.len),1.8*k,0,Math.PI);g.stroke();
 // The apple at the top of the key, one bite gone.
 const apple=(x,z,s,fill,bite)=>{g.save();g.translate(X(x),Y(z));g.scale(s*k,s*k);g.fillStyle=fill;g.beginPath();g.moveTo(0,-.62);g.bezierCurveTo(-.3,-.86,-.95,-.72,-.92,.02);g.bezierCurveTo(-.9,.6,-.5,1,-.22,.95);g.quadraticCurveTo(0,.86,.22,.95);g.bezierCurveTo(.5,1,.9,.6,.92,.02);g.bezierCurveTo(.95,-.72,.3,-.86,0,-.62);g.fill();g.fillStyle=bite;for(const [a,b,r] of [[1.02,-.02,.3],[.94,-.4,.2],[.95,.35,.2]]){g.beginPath();g.arc(a,b,r,0,7);g.fill();}g.strokeStyle=CREAM;g.lineWidth=.09;g.beginPath();g.moveTo(0,-.6);g.quadraticCurveTo(.02,-.95,.2,-1.12);g.stroke();g.fillStyle='#5d9a76';g.beginPath();g.ellipse(-.24,-1.02,.3,.13,.5,0,7);g.fill();g.restore();};
 g.save();g.translate(X(0),Y(-4.15));g.rotate(Math.PI);g.translate(-X(0),-Y(-4.15));apple(0,-4.15,.72,'#c9302c',KEY);g.restore();
 g.save();g.translate(X(0),Y(-9.75));g.rotate(Math.PI);/* read from the half line, where the game is watched from */g.fillStyle=CREAM;g.textAlign='center';g.textBaseline='middle';g.font=`600 ${.82*k}px "Cormorant Garamond",Georgia,serif`;try{g.letterSpacing=.16*k+'px';}catch{}g.fillText('THE ORCHARD',0,0);g.restore();
 await breathe();
 // Wear: sun-bleached patches, scuffs where everybody plants their feet, hairline cracks.
 for(let i=0;i<(mobile?120:260);i++){const x=x0+rand()*W,z=z0+rand()*D,r=(.3+rand()*1.6)*k;const gr=g.createRadialGradient(X(x),Y(z),0,X(x),Y(z),r);gr.addColorStop(0,rand()<.55?'rgba(255,236,205,.05)':'rgba(20,10,10,.055)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(X(x)-r,Y(z)-r,r*2,r*2);}
 g.lineCap='round';for(let i=0;i<(mobile?260:620);i++){const a=rand()*7,near=rand()<.7,x=near?Math.cos(a)*rand()*4:x0+rand()*W,z=near?-1-rand()*7:z0+rand()*D,l=.06+rand()*.26,b=rand()*7;g.strokeStyle=`rgba(${rand()<.5?'25,14,12':'240,220,190'},${.05+rand()*.1})`;g.lineWidth=(.012+rand()*.025)*k;g.beginPath();g.moveTo(X(x),Y(z));g.quadraticCurveTo(X(x+Math.cos(b)*l*.5),Y(z+Math.sin(b)*l*.6),X(x+Math.cos(b)*l),Y(z+Math.sin(b)*l));g.stroke();}
 for(let i=0;i<7;i++){let x=x0+rand()*W,z=z0+rand()*D,a=rand()*7;g.strokeStyle='rgba(24,14,14,.34)';g.lineWidth=Math.max(1,.011*k);g.beginPath();g.moveTo(X(x),Y(z));for(let j=0;j<9;j++){a+=(rand()-.5)*1.3;x+=Math.cos(a)*.28;z+=Math.sin(a)*.28;g.lineTo(X(x),Y(z));}g.stroke();}

 // A fine grain so the paint is not a flat sticker up close.
 const nc=document.createElement('canvas');nc.width=nc.height=128;{const q=nc.getContext('2d'),im=q.createImageData(128,128);for(let i=0;i<im.data.length;i+=4){const v=150+rand()*80;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}q.putImageData(im,0,0);}
 const grain=new T.CanvasTexture(nc);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(26,26);
 // Phones hold every texture to 512 pixels, which would blur the lines, so there the floor is laid in nine tiles.
 {const n=mobile?3:1;for(let i=0;i<n;i++)for(let j=0;j<n;j++){let c=cv;if(n>1){c=document.createElement('canvas');c.width=c.height=512;c.getContext('2d').drawImage(cv,i*cv.width/n,j*cv.height/n,cv.width/n,cv.height/n,0,0,512,512);}
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.minFilter=T.LinearMipmapLinearFilter;
   const floor=add(new T.PlaneGeometry(W/n,D/n,1,1).rotateX(-Math.PI/2),std({map,roughness:.82,bumpMap:mobile?null:grain,bumpScale:.35}),x0+W*(i+.5)/n,.002,z0+D*(j+.5)/n);floor.name='Court floor';}
  const curb=std({color:0xa99c86,roughness:.9});for(const [w,d,x,z] of [[W+.36,.18,(x0+x1)/2,z0-.09],[W+.36,.18,(x0+x1)/2,z1+.09],[.18,D,x0-.09,(z0+z1)/2],[.18,D,x1+.09,(z0+z1)/2]])add(new T.BoxGeometry(w,.16,d),curb,x,-.075,z);}
 await breathe();

 // ------------------------------------------------------------------ ironwork, merged into few draws
 const merge=list=>{const pos=[],nor=[],idx=[];let o=0;for(const q of list){const n=q.index?q:q.toNonIndexed(),p=n.attributes.position,m=n.attributes.normal;for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(m.getX(i),m.getY(i),m.getZ(i));}if(n.index)for(const i of n.index.array)idx.push(i+o);else for(let i=0;i<p.count;i++)idx.push(i+o);o+=p.count;q.dispose();}const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(pos,3));r.setAttribute('normal',new T.Float32BufferAttribute(nor,3));r.setIndex(idx);return r;};
 const rod=(a,b,r,r2=r,n=8)=>{const A=new T.Vector3(...a),Bv=new T.Vector3(...b),d=Bv.clone().sub(A),l=d.length(),q=new T.CylinderGeometry(r2,r,l,n,1);q.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));q.translate((A.x+Bv.x)/2,(A.y+Bv.y)/2,(A.z+Bv.z)/2);return q;};
 const ball=(x,y,z,r,n=12)=>{const q=new T.SphereGeometry(r,n,Math.ceil(n*.7));q.translate(x,y,z);return q;};
 const box=(w,h,d,x,y,z)=>{const q=new T.BoxGeometry(w,h,d);q.translate(x,y,z);return q;};
 const tube=(pts,r,n=20)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,7,false);
 const iron=std({color:0x1d2a27,roughness:.5,metalness:.55}),bronze=std({color:0x8a6a3a,roughness:.42,metalness:.75});
 // The stanchion grows out of the ground like a trunk and reaches over the baseline; a serpent climbs it.
 const post=[],PZ=.95;post.push(tube([[0,-.1,PZ],[0,1.2,PZ+.02],[0,2.6,PZ-.02],[0,3.45,PZ-.35],[0,3.62,BOARD.z+.35],[0,3.5,BOARD.z+.06]],.105,28),rod([0,3.0,PZ-.1],[0,3.12,BOARD.z+.06],.05),rod([0,0,PZ],[0,.34,PZ],.24,.13,14),box(.62,.12,.62,0,.06,PZ));
 for(const s of [-1,1])post.push(tube([[0,3.5,PZ-.45],[s*.35,3.62,BOARD.z+.6],[s*.62,3.75,BOARD.z+.06]],.035,12));
 add(merge(post),iron,0,0,0,{cast:true});
 const vine=[];for(let i=0;i<=46;i++){const t=i/46,a=t*17,r=.165;vine.push([Math.cos(a)*r,.3+t*2.35,PZ+Math.sin(a)*r]);}
 add(merge([tube(vine,.042,150),ball(vine.at(-1)[0],2.69,PZ+.12,.075)]),bronze,0,0,0,{cast:false});
 // Glass, framed in gold, with the apple where the square would be.
 const bc=document.createElement('canvas');bc.width=512;bc.height=Math.round(512*(BOARD.y1-BOARD.y0)/(BOARD.hw*2));{const q=bc.getContext('2d'),w=bc.width,h=bc.height;q.fillStyle='rgba(214,236,232,.17)';q.fillRect(0,0,w,h);const sh=q.createLinearGradient(0,0,w,h);sh.addColorStop(.2,'rgba(255,255,255,0)');sh.addColorStop(.42,'rgba(255,255,255,.14)');sh.addColorStop(.5,'rgba(255,255,255,.02)');sh.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=sh;q.fillRect(0,0,w,h);q.strokeStyle='#f4ead2';q.lineWidth=15;q.strokeRect(7,7,w-14,h-14);q.lineWidth=10;q.translate(w/2,h*.64);q.scale(66,66);q.lineWidth=.14;q.beginPath();q.moveTo(0,-.62);q.bezierCurveTo(-.3,-.86,-1.2,-.78,-1.18,.02);q.bezierCurveTo(-1.16,.7,-.6,1.02,-.22,.95);q.quadraticCurveTo(0,.86,.22,.95);q.bezierCurveTo(.6,1.02,1.16,.7,1.18,.02);q.bezierCurveTo(1.2,-.78,.3,-.86,0,-.62);q.stroke();}
 const bt=new T.CanvasTexture(bc);bt.colorSpace=T.SRGBColorSpace;bt.anisotropy=4;
 const glass=new T.MeshBasicMaterial({map:bt,transparent:true,depthWrite:false,side:T.DoubleSide});const pane=add(new T.PlaneGeometry(BOARD.hw*2,BOARD.y1-BOARD.y0),glass,0,(BOARD.y0+BOARD.y1)/2,BOARD.z,{receive:false});pane.rotation.y=Math.PI;pane.renderOrder=3;
 {const y0=BOARD.y0,y1=BOARD.y1,h=BOARD.hw,z=BOARD.z+.02;add(merge([box(h*2+.06,.05,.05,0,y0,z),box(h*2+.06,.05,.05,0,y1,z),box(.05,y1-y0,.05,-h,(y0+y1)/2,z),box(.05,y1-y0,.05,h,(y0+y1)/2,z)]),bronze,0,0,0,{cast:true});}
 const rimMat=std({color:0xc7331f,roughness:.35,metalness:.5}),rim=new T.Group();rim.position.set(HOOP.x,HOOP.y,BOARD.z);root.add(rim);
 {const ring=new T.TorusGeometry(HOOP.r+.009,.011,8,36).rotateX(Math.PI/2);ring.translate(0,0,HOOP.z-BOARD.z);add(merge([ring,box(.16,.12,.03,0,-.03,-.03),rod([-.06,-.02,0],[-.1,-.005,HOOP.z-BOARD.z+HOOP.r],.011),rod([.06,-.02,0],[.1,-.005,HOOP.z-BOARD.z+HOOP.r],.011)]),rimMat,0,0,0,{cast:true,parent:rim});}
 // The net: knotted cord as one cut-out sheet round a ring, moved by a few numbers.
 const NS=18,NR=7,netGeo=new T.CylinderGeometry(1,1,1,NS,NR,true),nt=document.createElement('canvas');nt.width=256;nt.height=128;{const q=nt.getContext('2d');q.strokeStyle='#fff';q.lineWidth=7;q.lineCap='round';const n=6,w=256/n,rows=4,h=128/rows;for(let r=0;r<rows;r++)for(let c=-1;c<=n;c++){const o=r%2?w/2:0,x=c*w+o;q.beginPath();q.moveTo(x,r*h);q.lineTo(x+w/2,(r+1)*h);q.lineTo(x+w,r*h);q.stroke();}}
 const netMap=new T.CanvasTexture(nt);netMap.wrapS=T.RepeatWrapping;netMap.repeat.set(2,1);netMap.anisotropy=4;
 const net=add(netGeo,std({color:0xf3ead6,alphaMap:netMap,alphaTest:.34,side:T.DoubleSide,roughness:.9}),HOOP.x,HOOP.y,HOOP.z,{receive:false});net.frustumCulled=false;
 const nets={bulge:0,bv:0,at:.5,swing:0,sv:0,flick:0,dirty:true};
 function shapeNet(){const p=netGeo.attributes.position;for(let r=0;r<=NR;r++){const t=r/NR,rad=HOOP.r*(1-.46*Math.pow(t,.8))+nets.bulge*.085*Math.exp(-(((t-nets.at)/.26)**2)),y=-.44*t*(1-.35*Math.max(0,nets.flick))-.04*Math.max(0,nets.bulge)*t,sx=nets.swing*t*t*.12;for(let c=0;c<=NS;c++){const a=c/NS*Math.PI*2,i=r*(NS+1)+c;p.setXYZ(i,Math.sin(a)*rad+sx,y,Math.cos(a)*rad);}}p.needsUpdate=true;}
 shapeNet();netGeo.computeVertexNormals();
 await breathe();

 // Fence: frames of iron with a woven mesh, along the far side and behind the hoop; the path side stays open.
 const FH=3.1,fx=x1+1.75,fz=z1+.35,fence=[],runs=[[[fx,z0+.2],[fx,fz]],[[fx,fz],[x0+2.2,fz]]];
 for(const [[ax,az],[bx,bz]] of runs){const L=Math.hypot(bx-ax,bz-az),n=Math.round(L/2.4);for(let i=0;i<=n;i++){const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;fence.push(rod([x,-.2,z],[x,FH+.12,z],.04,.04,6),ball(x,FH+.17,z,.06,7));}for(const y of [.18,FH*.5,FH])fence.push(rod([ax,y,az],[bx,y,bz],.022,.022,5));}
 add(merge(fence),iron,0,0,0,{cast:true});
 const fc=document.createElement('canvas');fc.width=fc.height=64;{const q=fc.getContext('2d');q.strokeStyle='#fff';q.lineWidth=5;q.beginPath();q.moveTo(0,32);q.lineTo(32,0);q.lineTo(64,32);q.lineTo(32,64);q.closePath();q.stroke();}
 for(const [[ax,az],[bx,bz]] of runs){const L=Math.hypot(bx-ax,bz-az),t=new T.CanvasTexture(fc);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(L/.17,FH/.17);t.anisotropy=4;const m=add(new T.PlaneGeometry(L,FH),new T.MeshLambertMaterial({color:0x31443e,alphaMap:t,transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide}),(ax+bx)/2,FH/2+.1,(az+bz)/2,{receive:false});m.rotation.y=-Math.atan2(bz-az,bx-ax);}
 // Bleachers on the far side: two steps of timber on iron.
 const wood=std({color:0x8a5f3c,roughness:.8}),planks=[],legs=[],bz0=z0+2.6,bz1=z1-3;
 for(const [x,y] of [[x1+.5,.42],[x1+1.12,.84]]){for(const o of [-.15,.03,.21])planks.push(box(.155,.045,bz1-bz0,x+o-.03,y,(bz0+bz1)/2));for(let z=bz0+.3;z<bz1;z+=1.9)legs.push(box(.5,.04,.05,x,y-.045,z),rod([x-.2,-.1,z],[x-.2,y-.04,z],.022,.022,5),rod([x+.2,-.1,z],[x+.2,y-.04,z],.022,.022,5));}
 add(merge(planks),wood,0,0,0,{cast:true});add(merge(legs),iron);
 // Lamps: two shepherd's crooks with an apple of light in each.
 const lamps=[],bulbs=[],LAMPS=[[x0-.55,z0+1.3,1],[fx-.1,z0+.6,-1],[x0+1.4,fz-.1,1]];
 for(const [x,z,s] of LAMPS){lamps.push(rod([x,-.1,z],[x,3.9,z],.06,.042),rod([x,-.1,z],[x,.3,z],.13,.07,10),tube([[x,3.85,z],[x+s*.06,4.5,z],[x+s*.62,4.72,z],[x+s*1.05,4.42,z],[x+s*1.02,4.2,z]],.035,22));bulbs.push(ball(x+s*1.02,4.03,z,.17,14));}
 add(merge(lamps),iron,0,0,0,{cast:true});const glow=new T.MeshBasicMaterial({color:new T.Color(1.9,1.25,.62)});add(merge(bulbs),glow,0,0,0,{receive:false});

 // ------------------------------------------------------------------ the ball
 const rc=document.createElement('canvas');rc.width=512;rc.height=256;{const q=rc.getContext('2d');q.fillStyle='#b3271c';q.fillRect(0,0,512,256);for(let i=0;i<5200;i++){q.fillStyle=rand()<.5?'rgba(80,8,6,.2)':'rgba(255,150,110,.14)';q.beginPath();q.arc(rand()*512,rand()*256,1.2,0,7);q.fill();}q.strokeStyle='#1d0d0c';q.lineWidth=6;q.beginPath();q.moveTo(0,128);q.lineTo(512,128);for(const x of [0,256,512]){q.moveTo(x,0);q.lineTo(x,256);}q.stroke();for(const s of [0,1]){q.beginPath();for(let i=0;i<=256;i+=4){const x=s*256+i,y=128+Math.sin(i/256*Math.PI)*74*(1);i?q.lineTo(x,y):q.moveTo(x,y);}q.stroke();q.beginPath();for(let i=0;i<=256;i+=4){const x=s*256+i,y=128-Math.sin(i/256*Math.PI)*74;i?q.lineTo(x,y):q.moveTo(x,y);}q.stroke();}q.fillStyle='#e7c46a';q.save();q.translate(128,104);q.rotate(.5);q.beginPath();q.ellipse(0,0,11,5,0,0,7);q.fill();q.restore();}
 const rt=new T.CanvasTexture(rc);rt.colorSpace=T.SRGBColorSpace;const sphere=add(new T.SphereGeometry(BALL,mobile?20:28,mobile?14:20),std({map:rt,roughness:.62}),0,BALL,-5,{receive:false});sphere.name='Court ball';
 const soft=document.createElement('canvas');soft.width=soft.height=64;{const q=soft.getContext('2d'),gr=q.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.62)');gr.addColorStop(.45,'rgba(0,0,0,.36)');gr.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=gr;q.fillRect(0,0,64,64);}
 const spot=add(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(soft),transparent:true,depthWrite:false,toneMapped:false}),0,.012,0,{receive:false});spot.renderOrder=1;

 // ------------------------------------------------------------------ players' shadows
 // The garden's sun shadow is a still picture, so moving people are drawn as silhouettes from the sun into a small
 // texture of their own and that is laid over the floor.
 const size=mobile?512:1024,target=new T.WebGLRenderTarget(size,size,{depthBuffer:false,stencilBuffer:false}),sunCam=new T.OrthographicCamera(-10.5,10.5,10.5,-10.5,1,70),flat=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,fog:false});target.texture.name='Court shadows';
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,uniforms:{tS:{value:target.texture},uM:{value:new T.Matrix4()},uPx:{value:1.4/size},uK:{value:.5}},
  vertexShader:'uniform mat4 uM;varying vec2 vS;void main(){vec4 w=modelMatrix*vec4(position,1.);vec4 s=uM*w;vS=s.xy*.5+.5;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform sampler2D tS;uniform float uPx,uK;varying vec2 vS;void main(){float a=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)a+=texture2D(tS,vS+vec2(float(i),float(j))*uPx).r;a/=9.;if(a<.004)discard;gl_FragColor=vec4(.02,.03,.06,a*uK);}'});
 const veil=add(new T.PlaneGeometry(W,D).rotateX(-Math.PI/2),shade,(x0+x1)/2,.008,(z0+z1)/2,{receive:false});veil.renderOrder=1;veil.visible=false;
 const shadowScene=new T.Scene();let sun=null;const sdir=new T.Vector3(),stmp=new T.Vector3(),scol=new T.Color(),moved=[],noop=()=>{};
 function findSun(){let best=null;scene.traverse(n=>{if(n.isDirectionalLight&&n.castShadow&&(!best||n.intensity>best.intensity))best=n;});return best;}
 function shadows(models){
  if(!models.length){veil.visible=false;return;}sun??=findSun();if(!sun){veil.visible=false;return;}
  sdir.copy(sun.getWorldPosition(sdir)).sub(sun.target.getWorldPosition(stmp)).normalize();if(sdir.y<.2){sdir.y=.2;sdir.normalize();}
  sunCam.position.set(C.x,0,C.z-6.4).addScaledVector(sdir,34);sunCam.lookAt(C.x,0,C.z-6.4);sunCam.updateMatrixWorld(true);shade.uniforms.uM.value.multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse);
  const r=host.renderer,old=r.getRenderTarget(),auto=r.autoClear,sm=r.shadowMap.autoUpdate,need=r.shadowMap.needsUpdate,col=scol,al=r.getClearAlpha();r.getClearColor(col);moved.length=0;
  // Drawn directly, skinned mesh by skinned mesh, with one flat material.
  r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.setRenderTarget(target);r.setClearColor(0,1);r.clear(true,false,false);r.autoClear=false;
  for(const m of models)for(const mesh of m){if(!mesh.visible||!mesh.parent)continue;moved.push([mesh,mesh.parent,mesh.material,mesh.onBeforeRender]);}
  const info=r.info.autoReset;
  for(const e of moved){const [mesh]=e;const kids=mesh.children;mesh.children=[];mesh.onBeforeRender=noop;mesh.material=flat;const auto2=shadowScene.matrixWorldAutoUpdate;shadowScene.matrixWorldAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;shadowScene.children.push(mesh);e.push(kids,auto2);}
  try{r.render(shadowScene,sunCam);}finally{
  for(const [mesh,,mat,obr,kids] of moved){mesh.children=kids;mesh.material=mat;mesh.onBeforeRender=obr;mesh.matrixWorldAutoUpdate=true;}shadowScene.children.length=0;
  r.setRenderTarget(old);r.setClearColor(col,al);r.autoClear=auto;r.shadowMap.autoUpdate=sm;r.shadowMap.needsUpdate=need;veil.visible=true;}
 }

 // A hedge outside the fence, two deep, so the court has an edge of its own.
 {const spots=[];for(const [row,d,s] of [[0,1.15,1.5],[1,3.1,2.1]]){const step=row?1.7:1.15;for(let x=x0+1;x<fx+d;x+=step)spots.push({x:x+rand()*.4,z:fz+d+rand()*.4,s:s*(.85+rand()*.35),a:rand()*6.28});for(let z=z0-1;z<fz+d;z+=step)spots.push({x:fx+d+rand()*.4,z:z+rand()*.4,s:s*(.85+rand()*.35),a:rand()*6.28});}host.flora?.()?.hedge?.(root,spots).then(()=>{root.updateMatrixWorld(true);host.requestDraw();}).catch(()=>{});}
 root.visible=false;root.updateMatrixWorld(true);scene.add(root);
 // Solid things a walker meets: the post and the lamps.
 const solid=[[C.x,C.z+PZ,.5],...LAMPS.map(([x,z])=>[C.x+x,C.z+z,.35])],last=new T.Vector3(),spin=new T.Quaternion(),axis=new T.Vector3();let rimV=0,rimX=0,still=0;
 return {root,sphere,net,bleachers:{x:x1+.5,rows:[[x1+.5,.44],[x1+1.12,.86]],z0:bz0,z1:bz1},fence:{x:fx,z:fz},
  show(on){root.visible=on;},
  blocks(p){if(p.y>4)return false;return solid.some(([x,z,r])=>Math.hypot(p.x-x,p.z-z)<r);},
  // Put the ball where the game says it is and roll it the way it travels.
  ball(b,dt){const x=b.x,y=b.y,z=b.z;axis.set(z-last.z,0,-(x-last.x));const l=axis.length();if(l>1e-5&&l<1.5)sphere.quaternion.premultiply(spin.setFromAxisAngle(axis.divideScalar(l),l/BALL*(b.mode==='shot'?-.28:b.owner?.45:.8)));last.set(x,y,z);sphere.position.set(x,y,z);const s=.3+.16*Math.min(4,y);spot.position.set(x,.012,z);spot.scale.set(s,1,s);spot.material.opacity=Math.max(.1,.95-.24*y);spot.visible=true;},
  swish(v,x=0){nets.bv+=9+v*1.4;nets.at=.12;nets.sv+=x*4+(Math.random()-.5)*2;nets.flickT=.16;still=0;},clang(v){rimV-=Math.min(.5,v*.06);nets.sv+=(Math.random()-.5)*v*.5;still=0;},
  shadows,
  update(time,dt,d){
   // Net and rim are springs; once they settle nothing is written.
   if(still<90){still++;nets.bv+=(-nets.bulge*320-nets.bv*13)*dt;nets.bulge+=nets.bv*dt;nets.at=Math.min(1,nets.at+dt*3.4);nets.sv+=(-nets.swing*70-nets.sv*3.2)*dt;nets.swing+=nets.sv*dt;if(nets.flickT>-1){nets.flickT-=dt;nets.flick=nets.flickT<0&&nets.flickT>-.3?Math.sin(-nets.flickT/.3*Math.PI):0;}rimV+=(-rimX*900-rimV*14)*dt;rimX+=rimV*dt;rim.rotation.x=-rimX*.9;shapeNet();}
  },
  dispose(){scene.remove(root);target.dispose();}};
};
