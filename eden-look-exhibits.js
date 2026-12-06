// Look pilot: exhibits drawn from The Daily Apple's Exposition Chronicle (the fairs PDF), for the landmark rooms.
// Loaded before eden-look-rooms.js, which places them. Everything here is procedural three.js and original (scale models
// are "in the spirit of" each fair's signature building, not replicas). Joins window.edenLookModels:
//   scaleModel(T,m,{kind})   a glazed exhibition case on a plinth holding a plaster model of the fair's building:
//                            crystal (glass palace), court (Court of Honor water axis), memorial (domed hall), rotunda
//                            (colonnaded rotunda by a lagoon), parthenon, nystate (temple-fronted state building),
//                            bandstand (octagonal marble bandstand), festival (domed hall over cascades), quadrangle (tiled
//                            dome and tower), geyser (basin and vista), gate (colonnade gate with a balloon), grandcourt
//                            (illuminated court with lagoon), mainbuilding (long hall with galleries)
//   banner, placard, chronicle, poster, vitrine, truss, festoon, balloon, teahouse, aquarium, arcade, lattice, icicleFountain,
//   monument, fairStatue, gallery (slab, joists, balustrade; used by the rooms for second storeys)
(function(){
 'use strict';
 const PI=Math.PI;
 const lathe=(T,pts,seg=16)=>new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),seg);
 function tex(T,w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
 const cache=new Map();const once=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k);};
 const SM=(T,o)=>new T.MeshStandardMaterial({alphaTest:1e-4,...o});
 const decal=(T,t,glow=0)=>SM(T,{map:t,roughness:.8,emissive:glow?0xffffff:0,emissiveMap:glow?t:null,emissiveIntensity:glow,side:T.DoubleSide});
 function kit(T,name){const g=new T.Group();g.name='Model '+name;
  const at=(o,x=0,y=0,z=0,rx=0,ry=0,rz=0,par=g)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);par.add(o);return o;};
  return {g,at,
   B:(m,x,y,z,w,h,d,rx=0,ry=0,rz=0,par)=>at(new T.Mesh(new T.BoxGeometry(w,h,d),m),x,y,z,rx,ry,rz,par),
   C:(m,x,y,z,r1,r2,h,seg=12,rx=0,ry=0,rz=0,par)=>at(new T.Mesh(new T.CylinderGeometry(r1,r2,h,seg),m),x,y,z,rx,ry,rz,par),
   L:(m,pts,x,y,z,seg=16,par)=>at(new T.Mesh(lathe(T,pts,seg),m),x,y,z,0,0,0,par),
   S:(m,x,y,z,r,sx=1,sy=1,sz=1,par)=>{const o=at(new T.Mesh(new T.SphereGeometry(r,12,9),m),x,y,z,0,0,0,par);o.scale.set(sx,sy,sz);return o;},
   P:(m,x,y,z,w,h,rx=0,ry=0,rz=0,par)=>at(new T.Mesh(new T.PlaneGeometry(w,h),m),x,y,z,rx,ry,rz,par),
   sub:(x=0,y=0,z=0,par=g)=>{const s=new T.Group();s.position.set(x,y,z);par.add(s);return s;}};}
 // newsprint-style type, as the Chronicle sets itself (serif on a newsprint page)
 const NEWS='#e6dcc2',INK='#2a2016';
 function wrap(g,text,x,y,maxW,lh){const words=text.split(' ');let line='';for(const w of words){const t=line?line+' '+w:w;if(g.measureText(t).width>maxW&&line){g.fillText(line,x,y);y+=lh;line=w;}else line=t;}if(line)g.fillText(line,x,y);return y;}
 // small drawings of each fair's building, used on placards (THEN and LATER VIEW panels) and posters
 function sketch(g,kind,x,y,w,h,{ink=INK,lit=false}={}){g.save();g.translate(x,y);g.strokeStyle=ink;g.fillStyle=ink;g.lineWidth=Math.max(1.5,w/160);const base=h*.86;
  const cols=(x0,x1,y0,y1,n)=>{for(let i=0;i<=n;i++){const cx=x0+(x1-x0)*i/n;g.fillRect(cx-w*.006,y0,w*.012,y1-y0);}};
  const dome=(cx,cy,r)=>{g.beginPath();g.arc(cx,cy,r,PI,0);g.stroke();g.beginPath();g.moveTo(cx,cy-r);g.lineTo(cx,cy-r-h*.06);g.stroke();};
  const ped=(x0,x1,y0)=>{g.beginPath();g.moveTo(x0,y0);g.lineTo((x0+x1)/2,y0-h*.12);g.lineTo(x1,y0);g.closePath();g.stroke();};
  g.beginPath();g.moveTo(0,base);g.lineTo(w,base);g.stroke();
  if(kind==='crystal'){g.strokeRect(w*.1,base-h*.35,w*.8,h*.35);for(let i=1;i<12;i++){g.beginPath();g.moveTo(w*.1+i*w*.8/12,base);g.lineTo(w*.1+i*w*.8/12,base-h*.35);g.stroke();}dome(w*.5,base-h*.35,w*.16);g.beginPath();g.arc(w*.5,base-h*.35,w*.38,PI*1.15,PI*1.85);g.stroke();}
  else if(kind==='court'){g.strokeRect(w*.05,base-h*.3,w*.3,h*.3);g.strokeRect(w*.65,base-h*.3,w*.3,h*.3);cols(w*.07,w*.33,base-h*.28,base-h*.02,8);cols(w*.67,w*.93,base-h*.28,base-h*.02,8);g.fillRect(w*.38,base-h*.04,w*.24,h*.04);g.fillRect(w*.49,base-h*.42,w*.02,h*.32);g.beginPath();g.arc(w*.5,base-h*.45,w*.025,0,7);g.fill();dome(w*.5,base-h*.5,w*.0);}
  else if(kind==='memorial'){g.strokeRect(w*.12,base-h*.3,w*.76,h*.3);for(let i=0;i<7;i++){g.beginPath();g.arc(w*.18+i*w*.107,base-h*.1,w*.03,PI,0);g.stroke();}dome(w*.5,base-h*.3,w*.12);g.strokeRect(w*.4,base-h*.42,w*.2,h*.12);}
  else if(kind==='rotunda'){dome(w*.42,base-h*.35,w*.13);cols(w*.3,w*.54,base-h*.35,base,5);for(const s of [-1,1])cols(w*.42+s*w*.18,w*.42+s*w*.4,base-h*.2,base,7);g.globalAlpha=.4;g.fillRect(0,base+2,w,h*.1);g.globalAlpha=1;}
  else if(kind==='parthenon'){g.fillRect(w*.12,base-h*.04,w*.76,h*.04);cols(w*.15,w*.85,base-h*.32,base-h*.04,8);g.fillRect(w*.12,base-h*.36,w*.76,h*.04);ped(w*.12,w*.88,base-h*.36);}
  else if(kind==='nystate'){g.strokeRect(w*.15,base-h*.32,w*.7,h*.32);cols(w*.38,w*.62,base-h*.32,base,5);ped(w*.35,w*.65,base-h*.32);g.globalAlpha=.35;g.fillRect(0,base+3,w,h*.1);g.globalAlpha=1;}
  else if(kind==='bandstand'){cols(w*.3,w*.7,base-h*.28,base-h*.04,6);g.fillRect(w*.25,base-h*.05,w*.5,h*.05);g.beginPath();g.moveTo(w*.24,base-h*.28);g.quadraticCurveTo(w*.5,base-h*.55,w*.76,base-h*.28);g.closePath();g.stroke();}
  else if(kind==='festival'){g.strokeRect(w*.2,base-h*.45,w*.6,h*.2);dome(w*.5,base-h*.45,w*.14);for(let i=0;i<6;i++)g.strokeRect(w*(.4-i*.03),base-h*.25+i*h*.04,w*(.2+i*.06),h*.04);}
  else if(kind==='quadrangle'){g.strokeRect(w*.15,base-h*.25,w*.55,h*.25);dome(w*.42,base-h*.25,w*.1);g.strokeRect(w*.72,base-h*.55,w*.1,h*.55);g.beginPath();g.arc(w*.77,base-h*.55,w*.05,PI,0);g.stroke();for(let i=0;i<5;i++){g.beginPath();g.arc(w*.2+i*w*.1,base-h*.06,w*.035,PI,0);g.stroke();}}
  else if(kind==='geyser'){g.beginPath();g.ellipse(w*.5,base-h*.04,w*.3,h*.05,0,0,7);g.stroke();g.beginPath();g.moveTo(w*.5,base-h*.05);g.lineTo(w*.48,base-h*.5);g.lineTo(w*.52,base-h*.5);g.closePath();g.stroke();g.beginPath();g.moveTo(w*.1,base-h*.6);g.lineTo(w*.3,base-h*.75);g.lineTo(w*.45,base-h*.62);g.stroke();}
  else if(kind==='gate'){cols(w*.15,w*.85,base-h*.3,base,10);g.fillRect(w*.12,base-h*.34,w*.76,h*.04);g.beginPath();g.arc(w*.8,base-h*.62,w*.06,0,7);g.stroke();g.beginPath();g.moveTo(w*.8,base-h*.56);g.lineTo(w*.8,base-h*.34);g.stroke();}
  else if(kind==='grandcourt'){for(const s of [0,1]){g.strokeRect(w*(.05+s*.6),base-h*.3,w*.3,h*.3);dome(w*(.2+s*.6),base-h*.3,w*.06);}g.globalAlpha=.4;g.fillRect(w*.36,base-h*.06,w*.28,h*.06);g.globalAlpha=1;if(lit){g.fillStyle='#ffd27d';for(let i=0;i<40;i++){g.beginPath();g.arc(w*.05+(i%20)*w*.045,base-h*(.3+(i>19?.0:.02)),w*.006,0,7);g.fill();}}}
  else if(kind==='mainbuilding'){g.strokeRect(w*.05,base-h*.3,w*.9,h*.3);g.beginPath();g.moveTo(w*.05,base-h*.15);g.lineTo(w*.95,base-h*.15);g.stroke();for(let i=0;i<16;i++){g.strokeRect(w*.08+i*w*.055,base-h*.28,w*.03,h*.1);}g.beginPath();g.moveTo(w*.05,base-h*.3);g.quadraticCurveTo(w*.5,base-h*.45,w*.95,base-h*.3);g.stroke();}
  g.restore();}

 const X={
  // ---- a glazed case on a plinth with a plaster model inside
  scaleModel(T,m,{kind='parthenon',label}={}){const k=kit(T,'scale model '+kind),pl=m.plaster,wd=m.darkwood,gl=once('caseGlass',()=>new T.MeshStandardMaterial({color:0xdfeef2,roughness:.04,metalness:.2,transparent:true,opacity:.16,depthWrite:false,alphaTest:1e-4,name:'exhibit case glass'}));
   k.B(wd,0,.45,0,1.5,.9,1.0);k.B(m.gold,0,.91,0,1.54,.03,1.04);k.B(wd,0,.06,0,1.56,.12,1.06);for(const sx of [-1,1])for(const sz of [-1,1])k.B(m.brass,sx*.74,1.22,sz*.49,.025,.62,.025);
   k.B(gl,0,1.22,0,1.48,.6,.98);k.B(m.brass,0,1.53,0,1.5,.02,1.0);const s=k.sub(0,.93,0),B=(x,y,z,w,h,d,mt=pl)=>k.B(mt,x,y,z,w,h,d,0,0,0,s),C=(x,y,z,r,h,seg=8,mt=pl)=>k.C(mt,x,y,z,r,r,h,seg,0,0,0,s);
   const cols=(x0,x1,z,y0,h,n,r=.012)=>{for(let i=0;i<=n;i++)C(x0+(x1-x0)*i/n,y0+h/2,z,r,h,6);};const dome=(x,y,z,r)=>{const d=k.at(new T.Mesh(new T.SphereGeometry(r,16,8,0,PI*2,0,PI/2),pl),x,y,z,0,0,0,s);return d;};
   const water=once('caseWater',()=>new T.MeshStandardMaterial({color:0x3a5a6a,metalness:.5,roughness:.1,alphaTest:1e-4,name:'model water'}));
   if(kind==='crystal'){B(0,.02,0,1.2,.04,.6);const gm=once('palaceGlass',()=>new T.MeshStandardMaterial({color:0xbfd8e0,metalness:.6,roughness:.15,transparent:true,opacity:.55,alphaTest:1e-4}));
    B(0,.12,0,1.1,.16,.22,gm);B(0,.12,0,.22,.16,.5,gm);k.at(new T.Mesh(new T.CylinderGeometry(.11,.11,1.1,16,1,true,0,PI),gm),0,.2,0,0,0,PI/2,s);k.at(new T.Mesh(new T.CylinderGeometry(.11,.11,.5,16,1,true,0,PI),gm),0,.2,0,PI/2,0,0,s);
    dome(0,.2,.14).material=gm;for(let i=0;i<12;i++)B(-.55+i*.1,.12,.112,.006,.16,.006,m.iron);C(.48,.25,.2,.012,.5,6,m.iron);}
   else if(kind==='court'){B(0,.01,0,1.3,.02,.8);B(0,.025,0,.9,.01,.22,water);for(const z of [-.22,.22]){B(0,.07,z*1.25,1.0,.12,.12);cols(-.48,.48,z*1.25+(z<0?.07:-.07),.02,.1,14,.007);}
    B(0,.06,-.38,.3,.1,.08);dome(0,.11,-.38,.06);C(0,.08,0,.02,.12);const f=k.at(new T.Mesh(new T.ConeGeometry(.018,.07,8),m.gold),0,.18,0,0,0,0,s);}
   else if(kind==='memorial'){B(0,.02,0,1.1,.04,.55);B(0,.14,0,1.0,.2,.45);for(let i=0;i<9;i++){B(-.44+i*.11,.12,.228,.05,.1,.01,m.darkwood);}B(0,.29,0,.32,.1,.32);dome(0,.34,0,.15);C(0,.52,0,.015,.06);B(-.42,.27,0,.12,.07,.4);B(.42,.27,0,.12,.07,.4);}
   else if(kind==='rotunda'){B(0,.005,0,1.3,.01,.8,water);B(.0,.03,-.15,1.3,.04,.5);C(-.2,.04,-.12,.16,.04,16);cols(-.33,-.07,-.0,.06,.16,6,.01);C(-.2,.25,-.12,.15,.06,16);dome(-.2,.28,-.12,.13);
    for(const s2 of [-1,1])for(let i=0;i<8;i++)C(-.2+s2*(.2+i*.05),.12,-.25+i*.01,.008,.16,5);B(.25,.21,-.25,.7,.02,.06);}
   else if(kind==='parthenon'){B(0,.02,0,1.0,.04,.48);B(0,.05,0,.94,.02,.42);for(let i=0;i<8;i++)for(const z of [-.19,.19])C(-.42+i*.12,.16,z,.018,.2,8);for(let i=1;i<7;i++)for(const x of [-.42,.42])C(x,.16,-.19+i*.0633,.018,.2,8);
    B(0,.28,0,.96,.04,.44);const ped=new T.Shape();ped.moveTo(-.23,0);ped.lineTo(.23,0);ped.lineTo(0,.08);ped.closePath();const pg=new T.ExtrudeGeometry(ped,{depth:.96,bevelEnabled:false});pg.translate(0,0,-.48);k.at(new T.Mesh(pg,pl),0,.3,0,0,PI/2,0,s);}
   else if(kind==='nystate'){B(0,.005,.25,1.3,.01,.3,water);B(0,.02,-.12,1.0,.04,.5);B(0,.14,-.15,.8,.2,.4);cols(-.15,.15,.08,.04,.2,5,.014);B(0,.26,.06,.36,.04,.1);const ped=new T.Shape();ped.moveTo(-.19,0);ped.lineTo(.19,0);ped.lineTo(0,.07);ped.closePath();k.at(new T.Mesh(new T.ExtrudeGeometry(ped,{depth:.1,bevelEnabled:false}),pl),0,.28,.01,0,0,0,s);}
   else if(kind==='bandstand'){C(0,.03,0,.3,.06,8);for(let i=0;i<8;i++){const a=i*PI/4;C(Math.cos(a)*.26,.18,Math.sin(a)*.26,.014,.24,6);}k.at(new T.Mesh(new T.ConeGeometry(.34,.14,8),pl),0,.37,0,0,PI/8,0,s);C(0,.31,0,.31,.03,8);}
   else if(kind==='festival'){for(let i=0;i<6;i++)B(0,.02+i*.03,.35-i*.07,.5-i*.03,.04+i*.06,.07);B(0,.005,.4,.6,.01,.2,water);B(0,.28,-.2,1.0,.2,.25);dome(0,.38,-.2,.16);for(const s2 of [-1,1]){B(s2*.5,.24,-.1,.08,.16,.45);}cols(-.45,.45,-.07,.18,.18,14,.008);}
   else if(kind==='quadrangle'){B(0,.02,0,1.0,.04,.6);B(-.1,.12,0,.6,.16,.4);const tile=once('domeTile',()=>new T.MeshStandardMaterial({color:0x2a5a8a,metalness:.3,roughness:.35,alphaTest:1e-4}));dome(-.1,.2,0,.14).material=tile;B(.35,.3,.1,.12,.56,.12);dome(.35,.58,.1,.06).material=tile;for(let i=0;i<5;i++)B(-.35+i*.13,.08,.205,.06,.08,.01,m.darkwood);}
   else if(kind==='geyser'){B(0,.01,0,1.3,.02,.8,once('caseLawn',()=>new T.MeshStandardMaterial({color:0x3d5a32,roughness:.9,alphaTest:1e-4})));C(0,.03,0,.18,.04,24);C(0,.05,0,.16,.01,24,water);k.at(new T.Mesh(new T.ConeGeometry(.02,.3,8),once('caseJet',()=>new T.MeshBasicMaterial({color:0xd8eef5,transparent:true,opacity:.6,alphaTest:1e-4}))),0,.2,0,0,0,0,s);
    B(0,.03,.3,.12,.02,.25);for(const sx of [-1,1])B(sx*.45,.12,-.2,.3,.2,.25);const mt=k.at(new T.Mesh(new T.ConeGeometry(.22,.3,5),once('caseMtn',()=>new T.MeshStandardMaterial({color:0xe8eef2,roughness:.6,alphaTest:1e-4}))),0,.18,-.36,0,0,0,s);}
   else if(kind==='gate'){B(0,.02,0,1.2,.04,.5);cols(-.5,.5,.12,.04,.2,12,.012);B(0,.26,.12,1.06,.04,.06);B(0,.14,-.05,1.1,.2,.2);const bal=k.at(new T.Mesh(new T.SphereGeometry(.09,14,10),once('caseBalloon',()=>new T.MeshStandardMaterial({color:0xc9b48a,roughness:.7,alphaTest:1e-4}))),.42,.45,.15,0,0,0,s);C(.42,.3,.15,.003,.2,4,m.iron);}
   else if(kind==='grandcourt'){B(0,.005,0,1.3,.01,.8,water);for(const sx of [-1,1]){B(sx*.42,.1,0,.35,.18,.6);dome(sx*.42,.19,0,.1);}B(0,.1,-.33,.4,.18,.12);dome(0,.19,-.33,.08);
    const bulbs=new T.InstancedMesh(new T.SphereGeometry(.006,4,3),m.lamp,60),o=new T.Object3D();for(let i=0;i<60;i++){const sx=i<30?-1:1,j=i%30;o.position.set(sx*(.25+(j%2)*.0),.2,-.28+j*.019);o.updateMatrix();bulbs.setMatrixAt(i,o.matrix);}bulbs.userData.keepSeparate=true;s.add(bulbs);}
   else if(kind==='mainbuilding'){B(0,.02,0,1.3,.04,.6);B(0,.13,0,1.24,.18,.42);k.at(new T.Mesh(new T.CylinderGeometry(.21,.21,1.24,16,1,false,0,PI),pl),0,.22,0,0,0,PI/2,s);for(let i=0;i<20;i++)B(-.59+i*.062,.13,.212,.035,.08,.006,m.darkwood);B(0,.2,.212,1.24,.006,.006,m.darkwood);}
   if(label){const t=tex(T,512,96,(g,w,h)=>{g.fillStyle='#1e1610';g.fillRect(0,0,w,h);g.fillStyle='#e9d4a0';g.font='bold 30px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText(label,w/2,h/2+2);});k.P(decal(T,t,.15),0,.6,.505,1.2,.22);}
   return k.g;},
  // ---- cloth banner on a rod, with a fringe; hangs flat on a wall (origin at the rod)
  banner(T,m,{text='',sub='',w=1.2,h=2.4,bg='#7a1a1e',fg='#efd9a0'}={}){const k=kit(T,'banner');const t=tex(T,256,512,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle=fg;g.lineWidth=6;g.strokeRect(12,12,W-24,H-60);
    g.fillStyle=fg;g.textAlign='center';g.font='bold 30px Georgia';let y=wrap(g,text.toUpperCase(),W/2,90,W-40,38);g.font='italic 22px Georgia';wrap(g,sub,W/2,y+46,W-44,28);
    g.beginPath();g.moveTo(12,H-48);g.lineTo(W/2,H-6);g.lineTo(W-12,H-48);g.closePath();g.fillStyle=bg;g.fill();g.stroke();});
   const mt=SM(T,{map:t,roughness:.95,side:T.DoubleSide,alphaTest:.5});const geo=new T.PlaneGeometry(w,h,1,6);const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin((p.getY(i)/h+.5)*PI*2)*.015);geo.computeVertexNormals();
   k.at(new T.Mesh(geo,mt),0,-h/2,.03);k.C(m.brass,0,0,.03,.015,.015,w+.16,6,0,0,PI/2);for(const s of [-1,1])k.S(m.brass,s*(w/2+.09),0,.03,.03);return k.g;},
  // ---- a wall placard (dark board, gilt type)
  placard(T,m,{text='',sub='',w=1.6,h=.5}={}){const k=kit(T,'placard');const t=tex(T,1024,Math.round(1024*h/w),(g,W,H)=>{g.fillStyle='#211812';g.fillRect(0,0,W,H);g.strokeStyle='#b18a45';g.lineWidth=8;g.strokeRect(10,10,W-20,H-20);g.fillStyle='#e9d4a0';g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+Math.round(H*(sub?.3:.42))+'px Georgia';g.fillText(text.toUpperCase(),W/2,H*(sub?.4:.53));if(sub){g.font='italic '+Math.round(H*.18)+'px Georgia';g.fillText(sub,W/2,H*.73);}});
   k.B(m.darkwood,0,0,0,w+.06,h+.06,.04);k.P(decal(T,t,.2),0,0,.022,w,h);return k.g;},
  // ---- the Chronicle placard on a stand: masthead, THEN and LATER VIEW drawings, a caption
  chronicle(T,m,{kind,title,then='THEN',later='LATER VIEW',caption=''}={}){const k=kit(T,'chronicle');const t=tex(T,768,1024,(g,W,H)=>{g.fillStyle=NEWS;g.fillRect(0,0,W,H);g.fillStyle=INK;g.textAlign='center';
    g.font='bold 40px Georgia';g.fillText('THE EXPOSITION CHRONICLE',W/2,64);g.fillRect(40,82,W-80,3);g.font='italic 20px Georgia';g.fillText('Read forward in time',W/2,110);g.font='bold 32px Georgia';wrap(g,title,W/2,168,W-80,38);
    for(const [i,lab] of [[0,then],[1,later]]){const y=250+i*330;g.fillStyle='#d4c8aa';g.fillRect(60,y,W-120,280);g.fillStyle=INK;g.font='bold 18px Georgia';g.textAlign='left';g.fillText(lab,72,y+26);g.textAlign='center';sketch(g,kind,80,y+30,W-160,240,{lit:i===0});if(i===1){g.globalAlpha=.25;g.fillRect(60,y,W-120,280);g.globalAlpha=1;}}
    g.font='18px Georgia';wrap(g,caption,W/2,H-90,W-100,24);});
   k.C(m.darkwood,0,.7,-.08,.03,.04,1.4,8,-.12,0,0);k.B(m.darkwood,0,.03,-.1,.5,.06,.4);k.B(m.darkwood,0,1.3,0,.82,1.08,.04,-.12,0,0);k.P(decal(T,t,.1),0,1.3,.024,.76,1.02,-.12,0,0);return k.g;},
  // ---- a framed lithograph poster (wall)
  poster(T,m,{title,sub='',bg='#1f3f5a',fg='#f1d58a',kind='gate'}={}){const k=kit(T,'poster');const t=tex(T,512,768,(g,W,H)=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,bg);gr.addColorStop(1,'#120c08');g.fillStyle=gr;g.fillRect(0,0,W,H);
    g.fillStyle=fg;g.textAlign='center';g.font='bold 52px Georgia';wrap(g,title.toUpperCase(),W/2,90,W-60,58);sketch(g,kind,50,260,W-100,320,{ink:fg,lit:true});g.font='italic 26px Georgia';wrap(g,sub,W/2,H-80,W-60,30);});
   k.B(m.gold,0,0,0,.86,1.24,.04);k.P(decal(T,t,.15),0,0,.022,.78,1.16);return k.g;},
  // ---- glass vitrine on legs with small exhibits (industry of all nations)
  vitrine(T,m,{w=1.3}={}){const k=kit(T,'vitrine');const gl=once('caseGlass',()=>new T.MeshStandardMaterial({color:0xdfeef2,roughness:.04,metalness:.2,transparent:true,opacity:.16,depthWrite:false,alphaTest:1e-4,name:'exhibit case glass'}));
   for(const sx of [-1,1])for(const sz of [-1,1])k.C(m.darkwood,sx*(w/2-.05),.4,sz*.25,.025,.02,.8,6);k.B(m.darkwood,0,.82,0,w,.06,.6);k.B(gl,0,1.08,0,w-.04,.46,.56);k.B(m.darkwood,0,1.32,0,w,.03,.6);
   const objs=[[m.brass,'gear'],[m.glassG,'bottle'],[m.gold,'medal'],[m.iron,'lock'],[m.paper,'book']];objs.forEach(([mt,kind],i)=>{const x=-w/2+.15+i*(w-.3)/4;
    if(kind==='gear'){k.at(new T.Mesh(new T.TorusGeometry(.06,.02,4,12),mt),x,.93,0,0,0,0);}else if(kind==='bottle')k.L(mt,[[0,0],[.04,0],[.045,.1],[.015,.15],[.015,.2],[0,.2]],x,.85,0,10);
    else if(kind==='medal'){k.C(mt,x,.92,0,.05,.05,.01,16,PI/2-.4,0,0);k.B(m.velvet,x,.86,-.05,.12,.02,.1);}else if(kind==='lock')k.B(mt,x,.9,0,.1,.1,.05);else k.B(mt,x,.87,0,.14,.04,.18,0,.3,0);});return k.g;},
  // ---- timber roof truss with iron tie rods (span across the hall; origin at its centre, bottom chord)
  truss(T,m,{span=12,rise=2.2}={}){const k=kit(T,'roof truss');const W=m.oak,half=span/2;k.B(W,0,0,0,span,.22,.22);const a=Math.atan2(rise,half),L=Math.hypot(half,rise);
   for(const s of [-1,1]){k.B(W,s*half/2,rise/2,0,L,.24,.22,0,0,-s*a);for(let i=1;i<4;i++){const x=s*half*i/4,y=rise*(1-i/4);k.C(m.iron,x,y/2,0,.018,.018,y,6);}k.B(W,s*half*.5,rise*.25,0,Math.hypot(half*.25,rise*.5)+.1,.14,.14,0,0,s*Math.atan2(rise*.5,half*.25));}
   k.C(m.iron,0,rise/2,0,.025,.025,rise,6);return k.g;},
  // ---- a festoon of bulbs between points (one instanced draw)
  festoon(T,m,{pts,sag=.4,per=12}={}){const pos=[];for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]];for(let j=0;j<per;j++){const u=j/per;pos.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-Math.sin(u*PI)*sag,a[2]+(b[2]-a[2])*u]);}}
   const g=new T.Group();g.name='Model festoon';const im=new T.InstancedMesh(new T.SphereGeometry(.045,6,4),m.lamp,pos.length),o=new T.Object3D();pos.forEach((p,i)=>{o.position.set(...p);o.updateMatrix();im.setMatrixAt(i,o.matrix);});g.add(im);
   const wire=[];for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],c=new T.QuadraticBezierCurve3(new T.Vector3(...a),new T.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2-sag*2,(a[2]+b[2])/2),new T.Vector3(...b));g.add(new T.Mesh(new T.TubeGeometry(c,12,.006,3),m.iron));}return g;},
  // ---- a gas balloon with net and basket (hangs from its top)
  balloon(T,m){const k=kit(T,'balloon');const env=SM(T,{color:0xc9b48a,roughness:.75,name:'balloon silk'});const stripes=tex(T,256,128,(g,w,h)=>{for(let i=0;i<12;i++){g.fillStyle=i%2?'#c9a24a':'#e8dcbc';g.fillRect(i*w/12,0,w/12,h);}});env.map=stripes;
   k.S(env,0,-1.3,0,1.2,1,1.15,1);k.at(new T.Mesh(new T.SphereGeometry(1.22,16,10,0,PI*2,0,PI*.62),SM(T,{color:0x3a3024,wireframe:true})),0,-1.3,0);
   for(let i=0;i<8;i++){const a=i*PI/4;k.C(m.iron,Math.cos(a)*.55,-2.95,Math.sin(a)*.55,.006,.006,1.2,3,Math.sin(a)*.38,0,-Math.cos(a)*.38);}k.C(m.iron,0,-2.35,0,.32,.32,.04,16);
   k.C(once('wicker',()=>SM(T,{color:0x8a6a3a,roughness:1})),0,-3.7,0,.4,.36,.5,12);k.C(m.oak,0,-3.45,0,.42,.42,.04,12);for(let i=0;i<5;i++)k.B(m.canvas,-.3+i*.15,-3.85,.41,.1,.18,.02);k.C(m.iron,0,0,0,.01,.01,.8,4).position.y=.3;return k.g;},
  // ---- a small Japanese tea pavilion (original design): raised floor, posts, hipped roof, lanterns
  teahouse(T,m){const k=kit(T,'teahouse');const W=m.redwood,roof=once('teaRoof',()=>SM(T,{color:0x2e2a28,roughness:.7}));k.B(m.stone,0,.12,0,2.6,.24,2.2);k.B(m.oak,0,.42,0,2.3,.08,1.9);
   for(const sx of [-1,1])for(const sz of [-1,1])k.B(W,sx*1.05,1.35,sz*.85,.12,1.9,.12);k.B(W,0,2.3,.85,2.3,.12,.12);k.B(W,0,2.3,-.85,2.3,.12,.12);
   const sh=new T.Shape();sh.moveTo(-1.6,0);sh.quadraticCurveTo(-1.0,.1,-.5,.7);sh.lineTo(.5,.7);sh.quadraticCurveTo(1.0,.1,1.6,0);sh.lineTo(1.6,-.08);sh.lineTo(-1.6,-.08);const rg=new T.ExtrudeGeometry(sh,{depth:2.6,bevelEnabled:false,curveSegments:8});rg.translate(0,0,-1.3);k.at(new T.Mesh(rg,roof),0,2.4,0);
   const paper=once('shoji',()=>SM(T,{color:0xf2ead6,emissive:0xffd9a0,emissiveIntensity:.25,roughness:.9,side:T.DoubleSide}));k.B(paper,0,1.3,-.85,1.9,1.5,.03);for(let i=0;i<5;i++)k.B(W,-.76+i*.38,1.3,-.83,.03,1.5,.04);
   for(const sx of [-1,1]){k.C(m.stone,sx*1.5,.5,1.2,.08,.1,1,6);k.B(m.stone,sx*1.5,1.1,1.2,.3,.25,.3);const l=k.S(m.lamp,sx*1.5,1.1,1.2,.08);l.name='Model tea lantern';k.C(m.stone,sx*1.5,1.32,1.2,.0,.24,.18,4,0,PI/4,0);}
   k.B(m.oak,0,.65,.3,.7,.04,.5);k.L(m.paper,[[0,0],[.05,0],[.06,.06],[.03,.08],[0,.08]],0,.67,.3,10);return k.g;},
  // ---- the Fish Commission's ornamental aquarium entrance: an arched frame with three tanks; fish swim
  aquarium(T,m){const k=kit(T,'aquarium');const water=once('tankWater',()=>new T.MeshStandardMaterial({color:0x2a6a7a,emissive:0x0e3a44,emissiveIntensity:.6,roughness:.05,transparent:true,opacity:.55,depthWrite:false,alphaTest:1e-4,name:'tank water'}));
   const arch=new T.Shape();arch.moveTo(-1.8,0);arch.lineTo(1.8,0);arch.lineTo(1.8,2.4);arch.absarc(0,2.4,1.8,0,PI,false);arch.closePath();const hole=new T.Path();hole.moveTo(-1.5,.2);hole.lineTo(1.5,.2);hole.lineTo(1.5,2.4);hole.absarc(0,2.4,1.5,0,PI,false);hole.closePath();arch.holes.push(hole);
   k.at(new T.Mesh(new T.ExtrudeGeometry(arch,{depth:.3,bevelEnabled:false,curveSegments:16}),m.stone),0,0,-.15);const fish=[];
   const fm=[0xd88a2a,0xc9c4b0,0x8a3a2a].map(c=>SM(T,{color:c,roughness:.4,metalness:.3}));
   for(let i=0;i<3;i++){const x=-1+i,t=k.sub(x,0,0);k.B(m.iron,0,.5,0,.85,1,.62,0,0,0,t);k.B(water,0,1.4,0,.8,.8,.56,0,0,0,t);k.B(m.iron,0,1.82,0,.85,.06,.62,0,0,0,t);k.B(m.sand,0,1.03,0,.78,.04,.54,0,0,0,t);
    for(let j=0;j<4;j++){const f=new T.Mesh(new T.ConeGeometry(.035,.12,5),fm[(i+j)%3]);f.rotation.z=PI/2;f.scale.set(1,1,.45);t.add(f);fish.push({f,i:i*4+j});}}
   k.P(decal(T,tex(T,512,96,(g,w,h)=>{g.fillStyle='#cfc8b8';g.fillRect(0,0,w,h);g.fillStyle='#3a2a1a';g.font='bold 40px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText('FISH COMMISSION',w/2,h/2+2);})),0,3.6,.16,1.8,.34);
   return {group:k.g,tick:t=>{for(const {f,i} of fish){const a=t*(.4+i%3*.13)+i;f.position.set(Math.sin(a)*.3,1.3+(i%4)*.12+Math.sin(a*1.7)*.04,Math.cos(a*.7)*.18);f.rotation.y=Math.cos(a)>0?0:PI;}}};},
  // ---- a stucco arcade of round arches with a tile band (El Prado), built along a wall
  arcade(T,m,{n=4,span=1.8,h=3}={}){const k=kit(T,'arcade');const st=m.plaster,w=n*span;const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(-w/2,h);s.closePath();
   for(let i=0;i<n;i++){const cx=-w/2+(i+.5)*span,r=span*.36,p=new T.Path();p.moveTo(cx-r,0);p.lineTo(cx-r,h-1.0-r*.2);p.absarc(cx,h-1.0-r*.2,r,PI,0,true);p.lineTo(cx+r,0);p.closePath();s.holes.push(p);}
   k.at(new T.Mesh(new T.ExtrudeGeometry(s,{depth:.35,bevelEnabled:false,curveSegments:12}),st),0,0,-.175);k.B(m.tile,0,h-.35,.19,w,.3,.02);k.B(m.terracotta,0,h+.06,0,w+.2,.12,.5);for(let i=0;i<n;i++)k.B(m.terracotta,-w/2+(i+.5)*span,.06,.2,span*.6,.12,.05);return k.g;},
  // ---- a lattice wireless tower (DeForest), slender, with a lamp on top
  lattice(T,m,{h=5}={}){const k=kit(T,'lattice tower');const b=.6,t=.12;for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const dx=(b-t)/2*sx,dz=(b-t)/2*sz;const leg=k.C(m.iron,sx*(b+t)/4,h/2,sz*(b+t)/4,.018,.018,h+.02,4);leg.rotation.set(-Math.atan2(dz,h),0,Math.atan2(dx,h));}
   for(let i=0;i<10;i++){const y=i*h/10+.2,s=b-(b-t)*y/h;k.B(m.iron,0,y,s/2,s,.015,.015);k.B(m.iron,0,y,-s/2,s,.015,.015);k.B(m.iron,s/2,y,0,.015,.015,s);k.B(m.iron,-s/2,y,0,.015,.015,s);k.B(m.iron,0,y+h/20,s/2,s*1.1,.01,.01,0,0,.5);}
   k.B(m.slate,0,.1,0,b+.2,.2,b+.2);const l=k.S(m.lamp,0,h+.1,0,.08);l.name='Model tower lamp';k.C(m.iron,0,h+.5,0,.008,.008,.8,4);return k.g;},
  // ---- the icicle fountain: a stone basin and two bowls hung with glass icicles
  icicleFountain(T,m){const k=kit(T,'icicle fountain');k.L(m.stone,[[1.3,0],[1.4,0],[1.4,.45],[1.25,.5],[1.2,.45],[1.2,.1],[0,.1]],0,0,0,28);k.C(m.water,0,.38,0,1.2,1.2,.02,28);
   k.L(m.stone,[[0,0],[.2,0],[.14,.3],[.1,.9],[.16,1.0],[.8,1.1],[.82,1.16],[.12,1.2],[.08,1.6],[.45,1.7],[.46,1.75],[.06,1.8],[.05,2.1],[0,2.15]],0,.1,0,18);
   const ice=once('ice',()=>new T.MeshStandardMaterial({color:0xe8f4ff,emissive:0x9fc6e0,emissiveIntensity:.35,roughness:.05,metalness:.1,transparent:true,opacity:.75,alphaTest:1e-4,name:'icicle glass'}));
   const geo=new T.ConeGeometry(.025,1,5);geo.translate(0,-.5,0);const n=48,im=new T.InstancedMesh(geo,ice,n),o=new T.Object3D();for(let i=0;i<n;i++){const top=i<32,a=i*PI*2/(top?32:16)+(top?0:.1),r=top?.8:.45,len=top?.25+((i*7)%5)*.08:.18+((i*3)%4)*.06;
    o.position.set(Math.cos(a)*r,top?1.18:1.76,Math.sin(a)*r);o.scale.set(1,len,1);o.updateMatrix();im.setMatrixAt(i,o.matrix);}k.g.add(im);return k.g;},
  // ---- the Louisiana Purchase Monument (an original reading): a column on a stepped base, a gilt figure on a globe
  monument(T,m){const k=kit(T,'monument');for(let i=0;i<3;i++)k.B(m.stone,0,.1+i*.2,0,1.4-i*.3,.2,1.4-i*.3);k.B(m.stone,0,.9,0,.6,.4,.6);k.C(m.stone,0,2.3,0,.16,.2,2.4,16);k.L(m.stone,[[.16,0],[.26,.08],[.28,.16],[0,.18]],0,3.5,0,12);
   k.S(m.gold,0,3.86,0,.16);const f=window.edenLookModels.figure(T,m,{mat:m.gold,dress:true,pose:'wave',hat:'none'});f.scale.setScalar(.3);f.position.y=4;k.g.add(f);return k.g;},
  // ---- the fair's statue: a gilded robed figure, arms raised, on a tall plinth
  fairStatue(T,m){const k=kit(T,'fair statue');k.B(m.stone,0,.6,0,1,1.2,1);k.B(m.stone,0,1.25,0,1.15,.1,1.15);const f=window.edenLookModels.figure(T,m,{mat:m.gold,dress:true,pose:'wave',hat:'veil'});f.scale.setScalar(1.25);f.position.y=1.3;k.g.add(f);return k.g;},
  // ---- a gallery slab for a second storey (w along x, d along z, top height); balustrade along the open edge (+z)
  gallery(T,m,{w,d,top,open=['front'],posts=2.6}={}){const k=kit(T,'gallery');const th=.24;k.B(m.oak,0,top-th/2,0,w,th,d);k.B(m.plaster,0,top-th-.01,0,w-.02,.02,d-.02);
   for(let x=-w/2+.4;x<w/2;x+=.6)k.B(m.darkwood,x,top-th-.09,0,.1,.16,d-.05);const rail=(x,z,len,ry)=>{const s=k.sub(x,top,z);s.rotation.y=ry;k.B(m.darkwood,0,.95,0,len,.07,.1,0,0,0,s);k.B(m.darkwood,0,.08,0,len,.08,.08,0,0,0,s);
    for(let u=-len/2+.12;u<len/2;u+=.16)k.C(m.darkwood,u,.5,0,.022,.028,.82,6,0,0,0,s);k.B(m.gold,0,-th/2,0,len,.05,.03,0,0,0,s);};
   const colAt=[];for(const e0 of open){const [e,a0,b0]=Array.isArray(e0)?e0:[e0,-w/2,w/2];if(e==='front'){rail((a0+b0)/2,d/2-.05,b0-a0,0);for(let x=a0+.3;x<=b0-.2;x+=posts)colAt.push([x,d/2-.2]);}
    if(e==='right'){rail(w/2-.05,0,d,PI/2);for(let z=-d/2+.3;z<=d/2-.2;z+=posts)colAt.push([w/2-.2,z]);}if(e==='left'){rail(-w/2+.05,0,d,PI/2);for(let z=-d/2+.3;z<=d/2-.2;z+=posts)colAt.push([-w/2+.2,z]);}
    if(e==='back'){rail(0,-d/2+.05,w,0);for(let x=-w/2+.3;x<=w/2-.2;x+=posts)colAt.push([x,-d/2+.2]);}}
   for(const [x,z] of colAt){k.L(m.darkwood,[[0,0],[.14,0],[.14,.1],[.09,.16],[.08,top-th-.3],[.13,top-th-.12],[.15,top-th],[0,top-th]],x,0,z,10);}
   return {group:k.g,cols:colAt};},
 };
 X.sketch=sketch;
 (function reg(){if(window.edenLookModels)Object.assign(window.edenLookModels,X);else setTimeout(reg,200);})();
})();
