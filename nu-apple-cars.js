(function(){'use strict';
// Nu Apple's cars, modelled in code (no downloads): eight body styles of no real make, in real metres, front along +z,
// wheels on y = 0. Each is one body mesh plus four wheel meshes ('wheel-front-left' and so on, +x is left), all in one
// shared material kind, so a car stays five draws. city-life.js dresses its traffic in them (dressKit).
//
// The shell is a loft: a lower body whose sides open round the wheels, and a glasshouse on top. What is flat on a real
// car (shut lines, window frames, trim, grilles) is painted once per style into an atlas: R how much of it is paint,
// G glass, B brightness. What stands out (bumpers, lamps, mirrors, seats, wheels) is modelled and marked by aPart.
const PART={shell:0,chrome:1,trim:2,head:3,tail:4,amber:5,rubber:6,rim:7,redBar:8,blueBar:9,seat:10,paint:11,decal:12,sign:13,shadow:14};
// z runs from the back (-) to the front (+). glass: base of windscreen, front and back of the roof, foot of the back window.
const STYLES={
 sedan:{L:4.75,W:1.84,wb:1.4,r:.33,sill:.27,hood:.82,deck:.86,belt:.86,roof:1.4,g:[.98,.3,-1.02,-1.62],doors:[.86,-.16,-1.08],seat:[.38,.2,-.3]},
 taxi:{like:'sedan',sign:1},
 police:{like:'sedan',bar:1,push:1},
 suv:{L:4.7,W:1.9,wb:1.4,r:.37,sill:.36,hood:1.0,deck:1.06,belt:1.04,roof:1.74,g:[1.04,.5,-2.0,-2.3],doors:[.92,-.1,-1.04],rails:1,seat:[.4,.36,-.24]},
 'hatchback-sports':{L:4.15,W:1.78,wb:1.27,r:.32,sill:.25,hood:.78,deck:.88,belt:.86,roof:1.32,g:[.98,.22,-1.12,-1.9],doors:[.84,-.42],lip:1,seat:[.37,.14,-.34]},
 'sedan-sports':{L:4.6,W:1.9,wb:1.36,r:.34,sill:.22,hood:.74,deck:.82,belt:.8,roof:1.2,g:[.72,-.06,-.88,-1.72],doors:[.6,-.72],wing:1,scoop:1,seat:[.39,.05,-.52]},
 van:{L:5,W:1.96,wb:1.56,r:.36,sill:.3,hood:1.08,deck:1.16,belt:1.12,roof:2.08,g:[2.02,1.28,-2.36,-2.44],doors:[1.72,.72],panel:1,seat:[.42,.42,.86]},
 delivery:{like:'van',mark:'FAIR DELIVERY'},
 ambulance:{like:'van',mark:'AMBULANCE',bar:1,stripe:1}
};
for(const k in STYLES)if(STYLES[k].like)STYLES[k]={...STYLES[STYLES[k].like],...STYLES[k]};
const NAMES=Object.keys(STYLES),PLANS=['sedan','suv','hatchback-sports','sedan-sports','van'],planOf=n=>STYLES[n].like||n;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

/* ---------------------------------------------------------------- shape */
// half width along the car: a little barrel, corners tucked in
function halfWidth(s,z){const t=Math.abs(z)/(s.L/2);return s.W/2*(1-.03*t*t-.13*Math.pow(t,14));}
function topAt(s,z){const h=s.L/2,[a,,,d]=s.g;let y;if(z>a)y=lerp(s.belt,s.hood-.05,Math.pow(clamp((z-a)/(h-a),0,1),1.5));else if(z<d)y=lerp(s.belt,s.deck-.05,clamp((d-z)/(h+d),0,1));else y=s.belt;
 return y-.07*Math.pow(clamp((Math.abs(z)-(h-.16))/.16,0,1),2);}
const ARCH=.055;
function bottomAt(s,z){let y=s.sill+.07*Math.pow(clamp((Math.abs(z)-(s.L/2-.4))/.4,0,1),2);for(const w of [s.wb,-s.wb]){const d=Math.abs(z-w),R=s.r+ARCH;if(d<R)y=Math.max(y,s.r+Math.sqrt(R*R-d*d));}return y;}
// the flank: x at (y, z). Full below the shoulder line, tucked under at the sill, a crease two thirds up, flared round the wheels.
function flank(s,y,z){const top=topAt(s,z)-.05,k=clamp((y-s.sill)/(top-s.sill),0,1);
 let f=k<.62?lerp(.94,1,ease(k/.62)):lerp(1,.965,(k-.62)/.38);if(k>.6)f-=.008;
 let x=halfWidth(s,z)*f;for(const w of [s.wb,-s.wb]){const d=Math.hypot(z-w,y-s.r)-(s.r+ARCH);if(d>-.02)x+=.03*Math.exp(-Math.pow(d/.09,2));}return x;}
function cabinAt(s,z){const [a,b,c,d]=s.g;let y;if(z>=b)y=lerp(s.roof-.03,s.belt,(z-b)/(a-b));else if(z<=c)y=lerp(s.roof-.05,s.belt,(c-z)/(c-d));else{const t=(z-c)/(b-c);y=lerp(s.roof-.05,s.roof-.03,t)+.05*Math.sin(Math.PI*clamp(t,0,1));}return y;}
function cabinX(s,y,z){const k=clamp((y-s.belt)/(s.roof-s.belt),0,1),van=s.panel?.09:.2;return halfWidth(s,z)*.955-van*Math.pow(k,1.25)-.05*ease((Math.abs(z)-1.2)/1.4)*(s.panel?0:1);}

function builder(){const P=[],U=[],K=[],N=[];return {P,U,K,N,
 tri(a,b,c,ua,ub,uc,part,na,nb,nc){P.push(...a,...b,...c);U.push(...ua,...ub,...uc);K.push(part,part,part);N.push(...na,...nb,...nc);}};}
// a grid of points with smooth normals; uv(i,j,point) gives the atlas place; flip turns it round; split columns keep a crease
function sheet(B,pts,uv,part,flip,crease){const R=pts.length,C=pts[0].length,nn=pts.map(r=>r.map(()=>[[0,0,0],[0,0,0]]));
 const quad=(i,j,f)=>{const a=pts[i][j],b=pts[i+1][j],c=pts[i+1][j+1],d=pts[i][j+1];f(a,b,c,d);};
 const side=(j,right)=>crease&&crease.includes(j)?(right?1:0):0;
 for(let i=0;i<R-1;i++)for(let j=0;j<C-1;j++)quad(i,j,(a,b,c,d)=>{const u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],v=[d[0]-b[0],d[1]-b[1],d[2]-b[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(flip)n=n.map(x=>-x);
  for(const [p,q,rt] of [[i,j,1],[i+1,j,1],[i+1,j+1,0],[i,j+1,0]]){const m=nn[p][q][side(q,rt)];m[0]+=n[0];m[1]+=n[1];m[2]+=n[2];}});
 const nm=v=>{const l=Math.hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l];};
 for(let i=0;i<R-1;i++)for(let j=0;j<C-1;j++)quad(i,j,(a,b,c,d)=>{const A=nm(nn[i][j][side(j,1)]),Bn=nm(nn[i+1][j][side(j,1)]),Cn=nm(nn[i+1][j+1][side(j+1,0)]),D=nm(nn[i][j+1][side(j+1,0)]);
  const ua=uv(i,j,j,a),ub=uv(i+1,j,j,b),uc=uv(i+1,j+1,j,c),ud=uv(i,j+1,j,d);
  if(flip){B.tri(a,c,b,ua,uc,ub,part,A,Cn,Bn);B.tri(a,d,c,ua,ud,uc,part,A,D,Cn);}else{B.tri(a,b,c,ua,ub,uc,part,A,Bn,Cn);B.tri(a,c,d,ua,uc,ud,part,A,Cn,D);}});}

/* ---------------------------------------------------------------- the painted atlas */
// Per plan one 1024x512 field: the side (top half), the top from above (half a car, below it), front and back faces at the right foot.
const FW=1024,FH=512,SPAN=5.2,PX=FW/SPAN;// pixels a metre
const SIDE_H=2.3,TOP_Y=Math.ceil(1.42*PX);// a van's side is squeezed to fit: sy
function fields(){const out={};PLANS.forEach((n,i)=>{const s=STYLES[n],sy=Math.min(PX,(TOP_Y-6)/(s.roof+.06));out[n]={ox:(i%2)*FW,oy:(i>>1)*FH,sy};});return out;}
const F=fields(),AW=2048,AH=2048;
const uvSide=(n,z,y)=>{const f=F[n];return [(f.ox+FW/2+z*PX)/AW,1-(f.oy+TOP_Y-3-y*f.sy)/AH];};
const TX=.98,TPX=(FH-TOP_Y-6)/TX/1.0;// top: x 0..98 cm down the field
const uvTop=(n,z,x)=>{const f=F[n];return [(f.ox+FW/2+z*PX)/AW,1-(f.oy+TOP_Y+3+Math.abs(x)*TPX)/AH];};
// faces and lettering live in the sixth field: front/back of each plan in a row, words below
const FACE_W=200,FACE_H=170,FPX=190;const faceBox=(n,back)=>{const i=PLANS.indexOf(n);return [FW+i*FACE_W+2,FH*2+(back?FACE_H:0)+2];};
const uvFace=(n,back,x,y)=>{const [bx,by]=faceBox(n,back);return [(bx+3+Math.abs(x)*FPX)/AW,1-(by+FACE_H-8-(y-.2)*(FACE_H-14)/.96)/AH];};
const WORDS={police:[0,'POLICE'],delivery:[1,'FAIR DELIVERY'],ambulance:[2,'AMBULANCE'],taxi:[3,'NU APPLE CAB']};
const wordBox=i=>[FW+(i%2)*500+4,FH*2+2*FACE_H+12+(i>>1)*72,490,64];
function drawAtlas(){const c=document.createElement('canvas');c.width=AW;c.height=AH;const g=c.getContext('2d');
 const col=(r,gl,b)=>`rgb(${Math.round(r*255)},${Math.round(gl*255)},${Math.round(b*255)})`,PAINT=col(1,0,.62),GAP=col(.25,0,.03),GLASS=col(0,1,.05),RUB=col(0,0,.045),BRIGHT=col(0,0,.8),SOFT=col(1,0,.5),LITE=col(1,0,.74);
 g.fillStyle=PAINT;g.fillRect(0,0,AW,AH);
 for(const n of PLANS){const s=STYLES[n],f=F[n],X=z=>f.ox+FW/2+z*PX,Y=y=>f.oy+TOP_Y-3-y*f.sy,TY=x=>f.oy+TOP_Y+3+x*TPX;
  const poly=(pts,fill,line,w)=>{g.beginPath();pts.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));if(fill||line)g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(line){g.strokeStyle=line;g.lineWidth=w;g.lineJoin='round';g.stroke();}};
  const seg=(pts,line,w)=>{g.beginPath();pts.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.strokeStyle=line;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke();};
  g.save();g.beginPath();g.rect(f.ox,f.oy,FW,TOP_Y);g.clip();
  // ---- side: the road's dirt on the sill, a rubbing strip, the shut lines
  const gr=g.createLinearGradient(0,Y(s.sill),0,Y(s.sill+.22));gr.addColorStop(0,col(.45,0,.2));gr.addColorStop(1,PAINT);g.fillStyle=gr;g.fillRect(f.ox,Y(s.sill+.22),FW,Y(0)-Y(s.sill+.22));
  const mid=lerp(s.sill,s.belt,.44);seg([[X(-s.L/2+.1),Y(mid)],[X(s.L/2-.1),Y(mid)]],RUB,.05*f.sy);seg([[X(-s.L/2+.1),Y(mid+.028)],[X(s.L/2-.1),Y(mid+.028)]],BRIGHT,1.6);
  for(const w of [s.wb,-s.wb]){g.beginPath();g.ellipse(X(w),Y(s.r),(s.r+ARCH+.02)*PX,(s.r+ARCH+.02)*f.sy,0,0,7);g.strokeStyle=BRIGHT;g.lineWidth=5;g.stroke();}
  const [a,b,c2,d]=s.g,e=.05,roofLine=s.roof-.105,base=s.belt+.045;
  // the side glass as one shape inside the glasshouse, then the pillars over it
  const zAt=(y,p,q)=>lerp(p,q,(y-s.belt)/(s.roof-.03-s.belt));
  const front=y=>zAt(y,a,b)-.12,back=y=>zAt(y,d,c2)+(n==='suv'?.14:.16);
  const end=s.panel?.78:null,gl=[[front(base),base],[front(roofLine),roofLine],[end??back(roofLine),roofLine],[end??back(base),base]];
  poly(gl.map(([z,y])=>[X(z),Y(y)]),GLASS,RUB,7);poly(gl.map(([z,y])=>[X(z),Y(y)]),null,BRIGHT,2);
  if(!s.panel){g.save();g.beginPath();gl.forEach(([z,y],i)=>i?g.lineTo(X(z),Y(y)):g.moveTo(X(z),Y(y)));g.clip();const ds=s.doors.slice(1);for(const z of ds)if(z>back(base)+.3)seg([[X(z+.02),Y(base)],[X(z-.03),Y(roofLine)]],RUB,.075*PX);
   if(n==='suv')seg([[X(-1.5),Y(base)],[X(-1.5),Y(roofLine)]],RUB,.05*PX);g.restore();}
  // doors: down from the frame, along the sill, handles
  const low=s.sill+.09;for(let i=0;i<s.doors.length-1;i++){const p=s.doors[i],q=s.doors[i+1],arch=w=>Math.abs(q-w)<s.r+.14;
   const cut=q<0&&q-(-s.wb)<s.r+.16;// a back door cut away round the wheel
   seg([[X(p),Y(base)],[X(p+.015),Y(low+.1)],[X(p-.05),Y(low)],[X(cut?-s.wb+s.r+.2:q+.04),Y(low)],...(cut?[[X(-s.wb+s.r+.1),Y(s.r+.26)]]:[]),[X(q),Y(cut?s.r+.42:low+.05)],[X(q),Y(base)]],GAP,2.6);
   seg([[X(q+.1),Y(s.belt-.085)],[X(q+.27),Y(s.belt-.085)]],RUB,9);seg([[X(q+.11),Y(s.belt-.08)],[X(q+.26),Y(s.belt-.08)]],BRIGHT,4.5);}
  if(s.panel){seg([[X(.62),Y(low)],[X(.62),Y(s.roof-.14)],[X(-.66),Y(s.roof-.14)],[X(-.66),Y(low)],[X(.62),Y(low)]],GAP,2.6);seg([[X(-.6),Y(s.belt-.06)],[X(-2.2),Y(s.belt-.06)]],GAP,3);// a sliding door and its rail
   for(const z of [-1.1,-1.55,-2])seg([[X(z),Y(s.belt+.1)],[X(z),Y(s.roof-.2)]],SOFT,5);seg([[X(.42),Y(s.belt-.06)],[X(.56),Y(s.belt-.06)]],BRIGHT,5);}
  // fuel flap, side marker
  const fz=-s.L/2+.62;g.strokeStyle=GAP;g.lineWidth=2;g.strokeRect(X(fz),Y(s.belt-.09),.15*PX,.14*f.sy);
  // the shoulder's light line
  seg([[X(-s.L/2+.06),Y(s.belt-.035)],[X(s.L/2-.06),Y(Math.min(s.belt,s.hood)-.075)]],LITE,3);
  g.restore();g.save();g.beginPath();g.rect(f.ox,f.oy+TOP_Y,FW,FH-TOP_Y);g.clip();
  // ---- from above: bonnet, boot, screens, roof
  const hw=s.W/2,seam=(pts)=>seg(pts.map(([z,x])=>[X(z),TY(x)]),GAP,2.6);
  seam([[a+.05,hw*.87],[s.L/2-.1,hw*.83],[s.L/2-.1,0]]);seam([[a+.05,hw*.87],[a+.05,0]]);
  seg([[X(a+.2),TY(hw*.42)],[X(s.L/2-.2),TY(hw*.34)]],LITE,4);
  poly([[X(a+.12),TY(0)],[X(a+.12),TY(hw*.7)],[X(a-.02),TY(hw*.74)],[X(a-.02),TY(0)]],RUB);// the cowl
  if(!s.panel&&n!=='suv'){seam([[d-.04,hw*.8],[-s.L/2+.08,hw*.78],[-s.L/2+.08,0]]);seam([[d-.04,hw*.8],[d-.04,0]]);}
  const xg=hw*.955,roofX=xg-(s.panel?.09:.2);
  const ws=[[a-.05,0],[a-.05,xg-.09],[b+.05,roofX-.05],[b+.05,0]],rw=[[d+.05,0],[d+.05,xg-.12],[c2-.05,roofX-.06],[c2-.05,0]];
  poly(ws.map(([z,x])=>[X(z),TY(x)]),GLASS,RUB,8);if(!s.panel)poly(rw.map(([z,x])=>[X(z),TY(x)]),GLASS,RUB,8);
  seg([[X(a-.03),TY(.1)],[X(a-.1),TY(.56)]],RUB,4);// wipers
  if(n==='sedan-sports'||n==='hatchback-sports')for(let i=1;i<5&&n==='sedan-sports';i++)seg([[X(lerp(c2-.05,d+.05,i/5)),TY(0)],[X(lerp(c2-.05,d+.05,i/5)),TY(roofX)]],RUB,8);// slats over the back window
  seg([[X(b-.02),TY(roofX-.02)],[X(c2+.02),TY(roofX-.02)]],GAP,2.4);// rain gutters
  if(s.panel)for(let z=b-.3;z>c2+.2;z-=.36)seg([[X(z),TY(0)],[X(z),TY(roofX-.12)]],SOFT,6);
  g.restore();
  // ---- the two faces
  for(const bk of [0,1]){const [bx,by]=faceBox(n,bk),fx=x=>bx+3+x*FPX,fy=y=>by+FACE_H-8-(y-.2)*(FACE_H-14)/.96,top=(bk?s.deck:s.hood)-.12,lo=s.sill+.27;
   g.save();g.beginPath();g.rect(bx-2,by-2,FACE_W,FACE_H);g.clip();g.fillStyle=PAINT;g.fillRect(bx-2,by-2,FACE_W,FACE_H);
   if(!bk){g.fillStyle=RUB;g.fillRect(fx(0)-4,fy(top),fx(hw*.88)-fx(0)+4,fy(lo)-fy(top));g.fillStyle=col(0,0,.42);for(let y=lo+.02;y<top;y+=.035)g.fillRect(fx(0)-4,fy(y),fx(hw*.5)-fx(0)+4,2);g.strokeStyle=BRIGHT;g.lineWidth=3;g.strokeRect(fx(0)-8,fy(top),fx(hw*.5)-fx(0)+8,fy(lo)-fy(top));}
   else{g.fillStyle=RUB;{const q=s.panel||n==='suv'?.72:.36;g.fillRect(fx(hw*q),fy(top-.02),fx(hw*.93)-fx(hw*q),fy(lo)-fy(top-.02));}if(s.panel||n==='suv'){seg([[fx(.01),fy(.3)],[fx(.01),fy(1.2)]],GAP,2);}
    g.fillStyle=BRIGHT;g.fillRect(fx(0)-4,fy(top-.01),fx(hw*.34)-fx(0)+4,3);}
   g.fillStyle=RUB;g.fillRect(fx(0)-4,fy(.36),FACE_W,fy(.2)-fy(.36)+8);
   g.restore();}}
 // words
 g.fillStyle=RUB;g.fillRect(FW,FH*2+2*FACE_H+6,FW,160);
 for(const k in WORDS){const [i,t]=WORDS[k],[x,y,w,h]=wordBox(i);g.fillStyle=col(0,0,.8);g.font='700 52px "Oswald","Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+w/2,y+h/2+3,w-16);}
 // number plates: letters nobody holds
 {const [x,y]=[FW+4,FH*2+2*FACE_H+12+144];for(let i=0;i<4;i++){g.fillStyle=col(0,0,.74);g.fillRect(x+i*130,y,122,20+42);g.fillStyle=col(0,0,.06);g.font='700 40px "Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(['EDN 013','NAP 893','FIG 007','RIB 222'][i],x+i*130+61,y+34,112);}}
 return c;}
const plateUV=i=>{const x=FW+4+i*130,y=FH*2+2*FACE_H+12+144;return [x/AW,1-(y+62)/AH,(x+122)/AW,1-y/AH];};
const wordUV=i=>{const [x,y,w,h]=wordBox(i);return [x/AW,1-(y+h)/AH,(x+w)/AW,1-y/AH];};

/* ---------------------------------------------------------------- building one */
window.nuAppleCarModels=T=>{
 const v0=[0,0];
 function add(B,geo,part,m){const q=geo.index?geo.toNonIndexed():geo.clone();if(m)q.applyMatrix4(m);const p=q.attributes.position,n=q.attributes.normal,lamp=part===PART.head||part===PART.tail,o=lamp?(geo.computeBoundingBox(),geo.boundingBox):null,gp=lamp?(geo.index?geo.toNonIndexed():geo).attributes.position:null;
  for(let i=0;i<p.count;i++){B.P.push(p.getX(i),p.getY(i),p.getZ(i));B.N.push(n.getX(i),n.getY(i),n.getZ(i));if(lamp)B.U.push((gp.getX(i)-o.min.x)/(o.max.x-o.min.x),(gp.getY(i)-o.min.y)/(o.max.y-o.min.y));else B.U.push(0,0);B.K.push(part);}}// a lamp's own face, corner to corner
 const at=(x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
 const box=new T.BoxGeometry(1,1,1);
 // a block with softened edges: a rounded side view pushed across the car
 function soft(w,h,d,r=.03){if(r<.013)return new T.BoxGeometry(w,h,d);const s=new T.Shape(),a=h/2-r,b=d/2-r;s.absarc(b,a,r,0,Math.PI/2);s.absarc(-b,a,r,Math.PI/2,Math.PI);s.absarc(-b,-a,r,Math.PI,Math.PI*1.5);s.absarc(b,-a,r,Math.PI*1.5,Math.PI*2);const g=new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:false,curveSegments:r<.035?1:2});g.translate(0,0,-w/2);g.rotateY(-Math.PI/2);return g;}
 function toGeo(B){// the same corner is kept once
  const g=new T.BufferGeometry(),seen=new Map(),ix=[],P=[],N=[],U=[],K=[];for(let i=0;i<B.K.length;i++){const a=i*3,b=i*2,q=Math.round,key=q(B.P[a]*2e3)+','+q(B.P[a+1]*2e3)+','+q(B.P[a+2]*2e3)+','+q(B.N[a]*.2*2e3)+','+q(B.N[a+1]*.2*2e3)+','+q(B.N[a+2]*.2*2e3)+','+q(B.U[b]*2e3)+','+q(B.U[b+1]*2e3)+','+B.K[i];let k=seen.get(key);
   if(k===undefined){k=K.length;seen.set(key,k);P.push(B.P[a],B.P[a+1],B.P[a+2]);N.push(B.N[a],B.N[a+1],B.N[a+2]);U.push(B.U[b],B.U[b+1]);K.push(B.K[i]);}ix.push(k);}
  B={P,N,U,K};g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(B.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(B.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(B.U,2));g.setAttribute('aPart',new T.Float32BufferAttribute(B.K,1));g.computeBoundingSphere();return g;}
 function flat(B,pts,uv,part){// a quad, seen from the side its corners run anticlockwise on
  const [a,b,c,d]=pts,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];const n=new T.Vector3(...u).cross(new T.Vector3(...v)).normalize().toArray();
  B.tri(a,b,c,uv[0],uv[1],uv[2],part,n,n,n);B.tri(a,c,d,uv[0],uv[2],uv[3],part,n,n,n);}
 function wheelGeo(r,left,sport){const B=builder(),w=.105,pts=[];const lathe=(p,part,seg=22)=>{const g=new T.LatheGeometry(p.map(([a,b])=>new T.Vector2(a,b)),seg);g.rotateZ(left?-Math.PI/2:Math.PI/2);add(B,g,part);};
  const rr=r*.66;// tyre from the inner bead round the tread to the outer one, then the dish and the hub
  lathe([[rr,-w],[r-.03,-w-.012],[r-.006,-w+.02],[r,-w*.4],[r,w*.4],[r-.006,w-.02],[r-.03,w+.012],[rr,w]],PART.rubber,24);
  lathe([[rr+.006,w+.002],[rr-.012,w+.006],[rr-.03,w-.03],[rr*.62,w-.045],[rr*.4,w-.028],[.0001,w-.02]],sport?PART.trim:PART.rim,24);
  lathe([[.06,w-.03],[.055,w+.006],[.03,w+.016],[.0001,w+.018]],PART.chrome,10);
  lathe([[rr,-w],[rr*.6,-w+.03],[.0001,-w+.03]],PART.trim,12);
  const n=sport?5:10;for(let i=0;i<n;i++){const an=i/n*Math.PI*2,g=new T.BoxGeometry(.022,rr*(sport?.86:.3),sport?.055:.03);g.translate(0,rr*(sport?.5:.76),0);g.rotateX(an);g.translate(left?w-.02:-(w-.02),0,0);add(B,g,sport?PART.rim:PART.trim);}
  return toGeo(B);}
 function patch(s,z0,z1,y0,y1,left,uv,B,lift=.005,part=PART.decal){// something stuck on the flank, following its curve
  const pts=[],R=6,C=3;for(let i=0;i<=R;i++){const row=[];for(let j=0;j<=C;j++){const z=lerp(z0,z1,i/R),y=lerp(y0,y1,j/C),x=(flank(s,y,z)+lift)*(left?1:-1);row.push([x,y,z]);}pts.push(row);}
  // read from outside: on the left flank (+x) the words run towards the back
  sheet(B,pts,(i,j)=>[left?lerp(uv[2],uv[0],i/R):lerp(uv[0],uv[2],i/R),lerp(uv[1],uv[3],j/C)],part,!left);}
 function body(name){const s=STYLES[name],plan=planOf(name),B=builder(),h=s.L/2;
  // stations: even along the car, close together round the wheels and at both ends
  const zs=new Set([h,-h]);const put=z=>zs.add(+clamp(z,-h,h).toFixed(4));for(let z=-h;z<=h;z+=.26)put(z);for(const e of [.02,.05,.09,.13,.17])put(h-e),put(-h+e);
  for(const w of [s.wb,-s.wb]){const R=s.r+ARCH;for(let i=0;i<=12;i++){const a=i/12*Math.PI;put(w+Math.cos(a)*R);}put(w+R+.05);put(w-R-.05);put(w+R+.001);put(w-R-.001);}
  const Z=[...zs].sort((a,b)=>a-b).filter((z,i,l)=>!i||z-l[i-1]>.0008);
  const SV=7;// rings up the flank, then over the top
  for(const m of [1,-1]){
   const grid=Z.map(z=>{const row=[],top=topAt(s,z),sh=top-.05,bt=bottomAt(s,z);for(let j=0;j<=SV;j++){const y=lerp(bt,sh,j/SV);row.push([m*flank(s,y,z),y,z]);}
    const x0=flank(s,sh,z);for(const [fx,fy] of [[.985,.45],[.95,.78],[.88,.93],[.6,1],[.3,1.004],[0,1.006]])row.push([m*x0*fx,sh+(top-sh)*fy+(fx<.7&&Math.abs(z)>1?.012:0),z]);return row;});
   sheet(B,grid,(i,j,col,p)=>col<SV?uvSide(plan,p[2],p[1]):uvTop(plan,p[2],p[0]),PART.shell,m>0);
   // wheel wells: the arch pushed inwards, dark
   for(const w of [s.wb,-s.wb]){const R=s.r+ARCH,ring=[];for(let i=0;i<=14;i++){const a=i/14*Math.PI,z=w+Math.cos(a)*R,y=Math.max(s.sill,s.r+Math.sin(a)*R),x=flank(s,y,z);ring.push([[m*(x-.004),y,z],[m*(x-.36),y,z]]);}sheet(B,ring,()=>v0,PART.trim,m>0);sheet(B,ring,()=>v0,PART.trim,m<0);
    const wall=[];for(let i=0;i<=14;i++){const a=i/14*Math.PI,z=w+Math.cos(a)*R;wall.push([[m*(s.W/2-.36),.2,z],[m*(s.W/2-.36),s.r+Math.sin(a)*R,z]]);}sheet(B,wall,()=>v0,PART.trim,m<0);sheet(B,wall,()=>v0,PART.trim,m>0);}
  }
  // the two flat faces that close the loft
  for(const e of [1,-1]){const z=e*h,rows=[],top=topAt(s,z),bt=bottomAt(s,z);for(let j=0;j<=8;j++){const y=j<7?lerp(bt,top-.05,j/6):lerp(top-.05,top,j===7?.7:1),x=j<7?flank(s,y,z):flank(s,top-.05,z)*(j===7?.95:.88);rows.push([-1,-.5,0,.5,1].map(k=>[x*k,y,z]));}
   sheet(B,rows,(i,j,c,p)=>uvFace(plan,e<0,p[0],p[1]),PART.shell,e>0);}
  // the glasshouse
  const [a,b,c,d]=s.g,cz=new Set();for(let i=0;i<=10;i++){cz.add(+lerp(a,b,i/10).toFixed(4));cz.add(+lerp(c,d,i/10).toFixed(4));cz.add(+lerp(b,c,i/10).toFixed(4));}for(const q of [b,c])for(const e of [.03,.06])cz.add(q+e),cz.add(q-e);
  const CZ=[...cz].filter(z=>z<=a&&z>=d).sort((p,q)=>p-q),CS=6;
  for(const m of [1,-1]){const grid=CZ.map(z=>{const top=Math.max(s.belt+.0005,cabinAt(s,z)),cut=Math.min(.055,(top-s.belt)*.5),sh=top-cut,row=[];for(let j=0;j<=CS;j++){const y=lerp(s.belt-.03,sh,j/CS);row.push([m*cabinX(s,y,z),y,z]);}const x0=cabinX(s,sh,z);for(const [fx,fy] of [[.985,.5],[.95,.82],[.9,.95],[.5,1.12],[0,1.2]])row.push([m*x0*fx,sh+cut*fy,z]);return row;});
   sheet(B,grid,(i,j,col,p)=>col<CS?uvSide(plan,p[2],Math.max(p[1],s.belt+.002)):uvTop(plan,p[2],p[0]),PART.shell,m>0);}
  if(s.panel){// a van's flat back
   const rows=[];for(let j=0;j<=6;j++){const y=lerp(s.belt,s.roof-.06,j/6);rows.push([-1,0,1].map(k=>[k*cabinX(s,y,d)*.97,y,lerp(d,c,Math.max(0,j-1)/5)-.012]));}sheet(B,rows,()=>uvSide(plan,-1.3,s.belt+.02),PART.paint,false);
   for(const k of [-1,1])add(B,soft(.6,.44,.02,.008),PART.trim,at(k*.4,s.belt+.42,d+.015));}
  // inside: a floor, seats, a dashboard and wheel, seen through the glass
  add(B,box,PART.trim,at(0,s.sill+.06,0,s.W-.3,.05,s.L-1.2));const sy=s.seat[1]+.24,rowsZ=s.panel?[s.seat[2]-.02]:[s.seat[2]-.02,s.seat[2]-.8].slice(0,s.doors.length>2||name==='suv'?2:1);
  for(const z of rowsZ)for(const k of [-1,1]){const rear=z!==rowsZ[0]&&name!=='suv';add(B,soft(.5,.16,.5,.05),PART.seat,at(k*s.seat[0],sy,z));add(B,soft(rear?.6:.48,rear?.4:Math.min(.62,s.roof-sy-.3),.13,.05),PART.seat,at(k*s.seat[0],sy+(rear?.2:.32),z-.27,1,1,1,-.18));if(!rear)add(B,soft(.24,.15,.1,.04),PART.seat,at(k*s.seat[0],Math.min(sy+.68,s.roof-.17),z-.37));}
  add(B,soft(s.W-.3,.2,.32,.07),PART.trim,at(0,s.belt-.07,a-.26));{const g=new T.TorusGeometry(.17,.014,6,18);add(B,g,PART.trim,at(s.seat[0],s.belt-.01,a-.5,1,1,1,-.45));}
  // bumpers: a bright bar with a rubber strip, wrapped round the corners
  for(const e of [1,-1]){const y=s.sill+.17,w=halfWidth(s,h)*2;add(B,soft(w+.07,.13,.11,.035),PART.chrome,at(0,y,e*(h+.045)));add(B,soft(w-.1,.04,.03,.012),PART.rubber,at(0,y,e*(h+.103)));
   for(const k of [-1,1]){add(B,soft(.05,.13,.26,.03),PART.chrome,at(k*(flank(s,y,e*(h-.1))+.03),y,e*(h-.06),1,1,1,0,-e*k*.2));add(B,soft(.07,.17,.05,.02),PART.rubber,at(k*w*.24,y,e*(h+.1)));}}
  // lamps
  {const y=lerp(s.sill+.27,s.hood-.12,.55),w=halfWidth(s,h),hh=Math.min(.17,s.hood-.12-(s.sill+.27)-.02);for(const k of [-1,1]){
    if(s.panel||name==='suv'){const g=new T.CylinderGeometry(.095,.095,.03,20);g.rotateX(Math.PI/2);add(B,g,PART.head,at(k*w*.72,y,h+.004));const rg=new T.TorusGeometry(.1,.013,6,22);add(B,rg,PART.chrome,at(k*w*.72,y,h+.014));}
    else for(const q of [.62,.83]){add(B,soft(.15,hh,.03,.012),PART.head,at(k*w*q,y,h+.002));add(B,soft(.182,.012,.036,.005),PART.chrome,at(k*w*q,y+hh/2+.006,h+.004));add(B,soft(.182,.012,.036,.005),PART.chrome,at(k*w*q,y-hh/2-.006,h+.004));}
    add(B,soft(.12,.05,.02,.01),PART.amber,at(k*w*.72,s.sill+.17,h+.118));
    add(B,soft(.02,.05,.14,.008),PART.amber,at(k*(flank(s,s.sill+.34,h-.32)+.003),s.sill+.34,h-.32));add(B,soft(.02,.05,.14,.008),PART.tail,at(k*(flank(s,s.sill+.34,-h+.32)+.003),s.sill+.34,-h+.32));
    const ty=lerp(s.sill+.27,s.deck-.14,.55),th=Math.min(.16,s.deck-.14-s.sill-.29);if(s.panel||name==='suv')add(B,soft(.13,.34,.03,.012),PART.tail,at(k*w*.86,ty+.06,-h-.002));else{add(B,soft(.36,th,.03,.012),PART.tail,at(k*w*.7,ty,-h-.002));add(B,soft(.38,.012,.036,.005),PART.chrome,at(k*w*.7,ty,-h-.006));}}}
  // number plates
  const pi=NAMES.indexOf(name)%4,pu=plateUV(pi);for(const e of [1,-1]){const y=e>0?s.sill+.05:lerp(s.sill+.27,s.deck-.14,.5),z=e*(h+(e>0?.108:.006)),x=.16*e;add(B,box,PART.trim,at(0,y,z-e*.006,.35,.15,.008));flat(B,[[-x,y-.065,z],[x,y-.065,z],[x,y+.065,z],[-x,y+.065,z]],[[pu[0],pu[1]],[pu[2],pu[1]],[pu[2],pu[3]],[pu[0],pu[3]]],PART.decal);}
  // mirrors, exhaust, aerial
  for(const k of [-1,1]){const z=a-.3,y=s.belt+.1,x=cabinX(s,s.belt+.06,z);add(B,soft(.17,.115,.08,.03),PART.paint,at(k*(x+.12),y+.02,z));add(B,box,PART.trim,at(k*(x+.02),y-.03,z,.1,.03,.05));add(B,box,PART.chrome,at(k*(x+.12),y+.02,z-.042,.14,.085,.004));}
  {const g=new T.CylinderGeometry(.028,.028,.2,10);g.rotateX(Math.PI/2);for(const k of s.wing?[-1,1]:[-1])add(B,g,PART.chrome,at(k*.5,s.sill+.02,-h-.02));}
  add(B,new T.CylinderGeometry(.003,.004,.7,4),PART.chrome,at(-s.W/2+.2,s.belt+.32,a+.1,1,1,1,-.25));
  if(s.rails)for(const k of [-1,1])add(B,soft(.035,.035,1.9,.012),PART.chrome,at(k*(s.W/2-.3),s.roof+.015,-.75));
  if(s.scoop)add(B,soft(.62,.07,.6,.03),PART.paint,at(0,topAt(s,1.35)+.02,1.35,1,1,1,.05));
  if(s.wing){add(B,soft(s.W-.24,.035,.24,.015),PART.paint,at(0,s.deck+.17,-h+.2,1,1,1,.08));for(const k of [-1,1])add(B,soft(.03,.18,.16,.012),PART.paint,at(k*(s.W/2-.34),s.deck+.08,-h+.22));}
  if(s.lip)add(B,soft(s.W-.62,.03,.2,.012),PART.trim,at(0,s.roof-.02,s.g[2]-.1,1,1,1,.12));
  if(s.push){for(const k of [-1,1])add(B,soft(.05,.42,.06,.02),PART.rubber,at(k*.3,s.sill+.28,h+.15));add(B,soft(.66,.05,.05,.02),PART.rubber,at(0,s.sill+.44,h+.15));
   {const g=new T.CylinderGeometry(.07,.05,.12,14);g.rotateX(Math.PI/2);add(B,g,PART.chrome,at(s.W/2-.02,s.belt+.12,a-.1));}}
  if(s.bar){const y=s.roof+.075,z=s.panel?s.g[1]-.15:-.3;add(B,soft(1.2,.035,.2,.012),PART.chrome,at(0,y-.045,z));add(B,soft(.5,.1,.2,.04),PART.redBar,at(.33,y+.02,z));add(B,soft(.5,.1,.2,.04),PART.blueBar,at(-.33,y+.02,z));add(B,soft(.15,.09,.18,.03),PART.chrome,at(0,y+.015,z));}
  if(s.sign){const y=s.roof+.1,z=-.32;add(B,soft(.78,.03,.24,.012),PART.trim,at(0,y-.07,z));add(B,soft(.72,.15,.18,.03),PART.sign,at(0,y+.015,z));const w=wordUV(3);for(const e of [1,-1]){const x=.33*e,q=z+e*.0925;flat(B,[[-x,y-.045,q],[x,y-.045,q],[x,y+.075,q],[-x,y+.075,q]],[[w[0],w[1]],[w[2],w[1]],[w[2],w[3]],[w[0],w[3]]],PART.sign);}}
  // words on the doors
  const word=name==='police'?[-.86,.6,lerp(s.sill,s.belt,.56),s.belt-.13,0]:s.mark?[-2.1,-.8,lerp(s.sill,s.belt,.58),s.belt-.1,name==='delivery'?1:2]:null;
  if(word)for(const l of [true,false])patch(s,word[0],word[1],word[2],word[3],l,wordUV(word[4]),B);
  // the shade a car keeps under itself
  flat(B,[[-s.W/2-.3,.075,h+.3],[s.W/2+.3,.075,h+.3],[s.W/2+.3,.075,-h-.3],[-s.W/2-.3,.075,-h-.3]],[[0,1],[1,1],[1,0],[0,0]],PART.shadow);
  return toGeo(B);}
 const group=(name,g)=>{const m=new T.Mesh(g,stub);m.name=name;return m;};const stub=new T.MeshBasicMaterial();
 const out={};
 for(const name of NAMES){const s=STYLES[name],G=new T.Group();G.name=name;G.userData.own={L:s.L+.2,W:s.W,H:s.roof,yb:s.sill,wb:s.wb,r:s.r,van:!!s.panel,seat:s.seat};
  const sport=!!(s.wing||s.lip),L=wheelGeo(s.r,true,sport),R=wheelGeo(s.r,false,sport);let bodyGeo=null;
  // built when the first of its kind is wanted: eight bodies at once would be a noticeable wait
  G.userData.build=()=>{if(bodyGeo)return G;bodyGeo=body(name);G.add(group('body',bodyGeo));for(const [e,z] of [['front',s.wb],['back',-s.wb]])for(const [k,x,g] of [['left',1,L],['right',-1,R]]){const w=group('wheel-'+e+'-'+k,g);w.position.set(x*(s.W/2-.115),s.r,z);G.add(w);}return G;};
  out[name]=G;}
 // what comes off a shot-up car
 {const s=STYLES.sedan,B=builder();for(const lift of [0,-.05]){const pts=[];for(let i=0;i<=6;i++){const z=lerp(-.5,.5,i/6),row=[];for(let j=0;j<=5;j++){const y=lerp(s.sill+.05,s.belt-.05,j/5);row.push([flank(s,y,0)-s.W/2+lift,y-.55,z]);}pts.push(row);}sheet(B,pts,(i,j,c,p)=>uvSide('sedan',.35+p[2]*.98,p[1]+.55),lift?PART.trim:PART.paint,!lift);}
  const G=new T.Group();G.add(group('door',toGeo(B)));out['debris-door']=G;
  const C=builder();add(C,soft(1.7,.13,.11,.035),PART.chrome);add(C,soft(1.6,.04,.03,.012),PART.rubber,at(0,0,.058));const H=new T.Group();H.add(group('bumper',toGeo(C)));out['debris-bumper']=H;
  const W=new T.Group();W.add(group('tire',wheelGeo(.33,true,false)));out['debris-tire']=W;}

 /* -------------------------------------------------------------- finish */
 let map=null;const atlas=()=>{if(map)return map;map=new T.CanvasTexture(drawAtlas());map.colorSpace=T.NoColorSpace;map.anisotropy=4;return map;};
 // uTint/uOn paint, uDirt soot as it is shot, uLamp lamps on, uFlash the police bar's two halves, uTwo police: white doors
 function material(tint,{plain=false,two=false,stripe=false}={}){
  const m=new T.MeshStandardMaterial({map:atlas(),roughness:.3,metalness:.25,side:T.DoubleSide});
  const u=m.userData.u={uTint:{value:new T.Color(tint??0xd9d6cc)},uOn:{value:1},uDirt:{value:0},uLamp:{value:1},uFlash:{value:new T.Vector2(1,1)},uTwo:{value:two?1:stripe?2:0}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aPart;flat varying float vPart;varying vec3 vCarP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPart=aPart;vCarP=position;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uTint;uniform float uOn,uDirt,uLamp,uTwo;uniform vec2 uFlash;flat varying float vPart;varying vec3 vCarP;float kGlass=0.,kRough=.3,kMetal=.25,kPaint=0.;')
    .replace('#include <map_fragment>',`vec3 mk=texture2D(map,vMapUv).rgb;float pt=floor(vPart+.5);vec2 fc=floor(gl_FragCoord.xy);
    float bay=fract(dot(vec2(mod(fc.x,4.),mod(fc.y,4.)),vec2(.25,.5625))+.03);// an even 4x4 scatter
    vec3 paint=mix(vec3(.16),uTint,uOn);
    if(pt<.5){// the shell
     if(uTwo>.5&&uTwo<1.5&&abs(vCarP.x)>.7&&vCarP.z<.86&&vCarP.z>-1.08&&vCarP.y<.87)paint=mix(vec3(.16),vec3(.78),uOn);
     if(uTwo>1.5&&abs(vCarP.x)>.7&&abs(vCarP.y-.98)<.075)paint=mix(vec3(.16),vec3(.62,.05,.04),uOn);
     vec3 off=vec3(mk.b*mk.b);kPaint=mk.r;diffuseColor.rgb=mix(off,paint*(.12+1.42*mk.b),mk.r);
     kRough=mix(mk.b>.5?.2:.7,.27,mk.r);kMetal=mix(mk.b>.5?.95:.05,.25,mk.r);
     if(!gl_FrontFacing){diffuseColor.rgb=vec3(.035,.033,.03);kRough=.95;kMetal=0.;kPaint=0.;}
     if(mk.g>.5){kGlass=1.;if(mod(fc.x+fc.y,2.)<1.)discard;diffuseColor.rgb=vec3(.012,.016,.02);kRough=.05;kMetal=.1;}
    }else if(pt<1.5){diffuseColor.rgb=vec3(.62,.62,.6);kRough=.2;kMetal=.95;}
    else if(pt<2.5){diffuseColor.rgb=vec3(.022);kRough=.75;kMetal=.1;}
    else if(pt<3.5){vec2 lq=(vMapUv-.5)*2.;float core=exp(-dot(lq,lq)*2.2),rib=.8+.2*step(.35,fract(vMapUv.x*9.));diffuseColor.rgb=vec3(.42,.42,.4)*rib;kRough=.12;kMetal=.6;totalEmissiveRadiance+=vec3(1.,.86,.6)*(.5+3.4*core)*rib*uLamp;}
    else if(pt<4.5){diffuseColor.rgb=vec3(.3,.012,.01);kRough=.18;kMetal=.1;totalEmissiveRadiance+=vec3(1.,.035,.02)*uLamp*(.45+1.1*exp(-dot(vMapUv-.5,vMapUv-.5)*7.))*(.7+.3*step(.3,fract(vMapUv.y*4.)));}
    else if(pt<5.5){diffuseColor.rgb=vec3(.55,.2,.02);kRough=.2;kMetal=.1;totalEmissiveRadiance+=vec3(1.,.4,.04)*.35*uLamp;}
    else if(pt<6.5){diffuseColor.rgb=vec3(.02,.02,.021);kRough=.92;kMetal=0.;}
    else if(pt<7.5){diffuseColor.rgb=vec3(.42,.42,.41);kRough=.34;kMetal=.8;}
    else if(pt<8.5){diffuseColor.rgb=vec3(.4,.015,.01);kRough=.15;kMetal=.1;totalEmissiveRadiance+=vec3(1.,.04,.02)*1.5*uLamp*uFlash.x;}
    else if(pt<9.5){diffuseColor.rgb=vec3(.015,.05,.4);kRough=.15;kMetal=.1;totalEmissiveRadiance+=vec3(.06,.22,1.)*2.*uLamp*uFlash.y;}
    else if(pt<10.5){diffuseColor.rgb=vec3(.1,.055,.035);kRough=.8;kMetal=0.;}
    else if(pt<11.5){diffuseColor.rgb=paint*1.;kPaint=1.;}
    else if(pt<12.5){float ink=smoothstep(.3,.6,mk.b);diffuseColor.rgb=vec3(mk.b*mk.b);kRough=.45;kMetal=0.;
     if(abs(vCarP.x)>.5){if(ink<.5)discard;diffuseColor.rgb=uTwo<.5?vec3(.62,.56,.42):uTwo<1.5?vec3(.03):vec3(.5,.05,.04);}}
    else if(pt<13.5){diffuseColor.rgb=vec3(.02);float ink=vMapUv.x>0.?smoothstep(.3,.6,mk.b):0.;totalEmissiveRadiance+=mix(vec3(1.,.66,.2)*1.1,vec3(.03,.02,.01),ink)*(.12+.88*uLamp);}
    else{vec2 q=abs(vMapUv-.5)*2.;float a=(1.-smoothstep(.62,1.,q.x))*(1.-smoothstep(.8,1.,q.y))*.86;if(a<bay)discard;diffuseColor.rgb=vec3(.004);kRough=1.;kMetal=0.;}
    diffuseColor.rgb*=1.-uDirt;`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
 roughnessFactor=mix(kRough,.95,uDirt);metalnessFactor=kMetal*(1.-uDirt);`)
    // lacquer: the street's glow slides along the paint and the glass at a glancing look, warm from below, the sky's blue from above
    .replace('#include <opaque_fragment>',`{float fr=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),4.);vec3 rw=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 vec3 sky=mix(vec3(.16,.1,.05),vec3(.05,.07,.12),smoothstep(-.1,.45,rw.y));outgoingLight+=sky*fr*(kPaint*.55+kGlass*.9)*(1.-uDirt);}
#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'nuAppleCar';return m;}
 return {kit:out,material,PART,atlas};
};
})();
