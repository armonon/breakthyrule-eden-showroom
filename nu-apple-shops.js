'use strict';
// Nu Apple's shop fronts, drawn once onto two small atlases (nu-apple-life.js places them, one instanced draw for all):
//  front  the joinery (pilasters, sign band, awning, bulkhead, door) and the goods standing in the window. Its alpha says
//         where it is clear glass.
//  room   the back wall of each shop. The shader looks through the glass into a real box behind it (interior mapping), so
//         the room moves behind the goods as you walk past, lit by a lamp under its own ceiling.
// Every trade is one line in TRADES: what stands in the window, what is on the wall, the wall's colour and the lamp's.
window.nuAppleShopArt=function(T,SHOPS,{cols=6,cell=384,shut=SHOPS.length-1}={}){
 let seed=1;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;},pick=a=>a[(rnd()*a.length)|0];
 const CLOTH=['#7d2f2a','#2f4a63','#5a5136','#3d5a43','#6b4a2c','#4a3557','#8a7a5c'],BRASS='#b58a3c',WOOD='#5b3a20',DARK='#17140f';
 const shade=(hex,k)=>{const c=new T.Color(hex);const f=v=>Math.max(0,Math.min(255,Math.round(v*k*255)));const o={};c.getRGB(o,T.SRGBColorSpace);return `rgb(${f(o.r)},${f(o.g)},${f(o.b)})`;};
 // a turned or boxed thing: lit from above and a little left, dark at its right edge
 const round=(g,x,w,c)=>{const l=g.createLinearGradient(x-w/2,0,x+w/2,0);l.addColorStop(0,shade(c,.62));l.addColorStop(.32,shade(c,1.25));l.addColorStop(.6,c);l.addColorStop(1,shade(c,.38));return l;};
 const box=(g,x,y,w,h,c)=>{const l=g.createLinearGradient(0,y-h,0,y);l.addColorStop(0,shade(c,1.18));l.addColorStop(1,shade(c,.6));g.fillStyle=l;g.fillRect(x-w/2,y-h,w,h);g.fillStyle='rgba(255,240,210,.28)';g.fillRect(x-w/2,y-h,w,Math.max(.7,h*.03));g.fillStyle='rgba(0,0,0,.3)';{const e=Math.min(w*.08,4);g.fillRect(x+w/2-e,y-h,e,h);}};
 const oval=(g,x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,6.2832);g.fill();};
 const path=(g,c,...p)=>{g.fillStyle=c;g.beginPath();p.forEach((q,i)=>q.length===2?(i?g.lineTo(...q):g.moveTo(...q)):q.length===4?g.quadraticCurveTo(...q):g.bezierCurveTo(...q));g.closePath();g.fill();};
 const glow=(g,x,y,r,c,a=.5)=>{const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,c);l.addColorStop(1,'rgba(0,0,0,0)');g.save();g.globalAlpha=a;g.globalCompositeOperation='lighter';g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2);g.restore();};
 // Goods: each stands on the line y, h tall, and says how wide it is.
 const G={
  bottle:[.34,(g,x,y,h,n)=>{const c=pick(['#2f6b3a','#7a4a18','#8f2b22','#3b6a86','#c9b98a']),w=h*.28;path(g,round(g,x,w,c),[x-w/2,y],[x-w/2,y-h*.55],[x-w/2,y-h*.68,x-w*.17,y-h*.72],[x-w*.17,y-h],[x+w*.17,y-h],[x+w*.17,y-h*.72],[x+w/2,y-h*.68,x+w/2,y-h*.55],[x+w/2,y]);g.fillStyle='#d8caa6';g.fillRect(x-w*.42,y-h*.46,w*.84,h*.24);}],
  jar:[.6,(g,x,y,h)=>{const w=h*.55,c=pick(['#b8863a','#7a3b2a','#4f6b3a','#8aa0a8','#a34a55']);g.fillStyle=round(g,x,w,c);g.fillRect(x-w/2,y-h*.8,w,h*.8);g.fillStyle='rgba(220,235,235,.25)';g.fillRect(x-w*.36,y-h*.78,w*.14,h*.72);box(g,x,y-h*.8,w*.86,h*.17,'#8b8374');}],
  book:[.18,(g,x,y,h)=>{const w=h*.17,k=.8+rnd()*.2,c=pick(CLOTH);g.fillStyle=round(g,x,w,c);g.fillRect(x-w/2,y-h*k,w,h*k);g.fillStyle=BRASS;g.fillRect(x-w*.36,y-h*k*.82,w*.72,h*.03);g.fillRect(x-w*.36,y-h*k*.3,w*.72,h*.03);}],
  record:[.95,(g,x,y,h)=>{const s=h*.86,c=pick(['#a33c2a','#2c5a78','#c79a3a','#47315e','#2f6a58','#c9b9a0']);oval(g,x+s*.24,y-s/2,s*.45,s*.45,'#0c0c0d');box(g,x-s*.08,y,s*.9,s,c);oval(g,x-s*.08,y-s*.55,s*.22,s*.22,shade(c,pick([.45,1.6])));g.fillStyle='#e8dcc0';g.fillRect(x-s*.44,y-s*.16,s*.5,s*.05);}],
  form:[.62,(g,x,y,h)=>{const c=pick(['#2b2f3a','#4a3a2c','#3a4238','#50252a']),w=h*.42,t=y-h*.94;g.fillStyle='#6b5230';g.fillRect(x-h*.014,y-h*.36,h*.028,h*.34);oval(g,x,y-h*.015,h*.12,h*.022,'#3a2a18');
   path(g,round(g,x,w,c),[x-w*.13,t+h*.05],[x-w*.52,t+h*.1,x-w*.5,t+h*.2],[x-w*.32,t+h*.42],[x-w*.44,y-h*.24],[x+w*.44,y-h*.24],[x+w*.32,t+h*.42],[x+w*.5,t+h*.2],[x+w*.52,t+h*.1,x+w*.13,t+h*.05]);
   path(g,'#e6dfcf',[x-w*.12,t+h*.05],[x,t+h*.32],[x+w*.12,t+h*.05]);path(g,pick(['#8f2b22','#b58a3c','#2f4a63']),[x-w*.04,t+h*.07],[x-w*.05,t+h*.24],[x,t+h*.31],[x+w*.05,t+h*.24],[x+w*.04,t+h*.07]);path(g,shade(c,.55),[x-w*.13,t+h*.05],[x-w*.2,t+h*.17],[x,t+h*.36],[x-w*.1,t+h*.17]);path(g,shade(c,.45),[x+w*.13,t+h*.05],[x+w*.2,t+h*.17],[x,t+h*.36],[x+w*.1,t+h*.17]);oval(g,x,t+h*.02,w*.1,h*.04,'#c8b48c');}],
  tee:[.95,(g,x,y,h)=>{const c=pick(['#16161a','#e4ded0','#7a1f1c','#33404a']),w=h*.8,t=y-h;path(g,round(g,x,w,c),[x-w*.16,t+h*.05],[x-w*.5,t+h*.2],[x-w*.4,t+h*.42],[x-w*.28,t+h*.35],[x-w*.3,y-h*.05],[x+w*.3,y-h*.05],[x+w*.28,t+h*.35],[x+w*.4,t+h*.42],[x+w*.5,t+h*.2],[x+w*.16,t+h*.05],[x,t+h*.16,x-w*.16,t+h*.05]);const r='#a8221f',k=c==='#7a1f1c'?'#e4ded0':r;oval(g,x-h*.035,t+h*.44,h*.06,h*.075,k);oval(g,x+h*.035,t+h*.44,h*.06,h*.075,k);g.fillStyle=k;g.fillRect(x-h*.008,t+h*.32,h*.016,h*.06);}],
  screen:[1.15,(g,x,y,h)=>{const w=h*1.05;g.fillStyle='#2a1a10';g.fillRect(x-w*.32,y-h*.16,w*.05,h*.16);g.fillRect(x+w*.27,y-h*.16,w*.05,h*.16);box(g,x,y-h*.14,w,h*.82,'#6a4324');const c=pick(['#7fb0d8','#9fc4c0','#b8b2d0']),l=g.createRadialGradient(x-w*.1,y-h*.58,0,x-w*.1,y-h*.55,w*.42);l.addColorStop(0,'#e6f2f6');l.addColorStop(.5,c);l.addColorStop(1,shade(c,.3));g.fillStyle=l;g.beginPath();g.roundRect(x-w*.43,y-h*.86,w*.66,h*.62,h*.08);g.fill();oval(g,x+w*.36,y-h*.72,w*.06,w*.06,BRASS);oval(g,x+w*.36,y-h*.54,w*.06,w*.06,BRASS);glow(g,x-w*.1,y-h*.55,h*.8,c,.25);}],
  computer:[1.1,(g,x,y,h)=>{const w=h;box(g,x,y,w,h*.2,'#b3a98f');box(g,x,y-h*.22,w*.86,h*.76,'#c4baa0');const c=pick(['#58e08a','#ffb347','#7fc4ff']);g.fillStyle='#0a120d';g.beginPath();g.roundRect(x-w*.34,y-h*.88,w*.68,h*.5,h*.05);g.fill();g.fillStyle=c;for(let k=0;k<5;k++)g.fillRect(x-w*.28,y-h*(.8-k*.085),w*(.15+rnd()*.38),h*.03);glow(g,x,y-h*.62,h*.6,c,.22);}],
  arcade:[.62,(g,x,y,h)=>{const w=h*.46,c=pick(['#7a1f3a','#1f3f7a','#2a6a4a','#7a5a1a']);box(g,x,y,w,h,shade(c,.7));const s=pick(['#ff5cc8','#5cd8ff','#ffe05c','#7dff8a']);g.fillStyle=s;g.fillRect(x-w*.42,y-h*.97,w*.84,h*.11);g.fillStyle='#07080c';g.fillRect(x-w*.38,y-h*.8,w*.76,h*.3);g.fillStyle=s;for(let k=0;k<9;k++)g.fillRect(x-w*.32+rnd()*w*.58,y-h*(.77-rnd()*.22),w*.07,h*.02);path(g,'#24242a',[x-w*.5,y-h*.46],[x+w*.5,y-h*.46],[x+w*.56,y-h*.38],[x-w*.56,y-h*.38]);oval(g,x-w*.2,y-h*.44,w*.06,h*.02,'#d33');oval(g,x+w*.2,y-h*.43,w*.05,h*.014,'#fc4');glow(g,x,y-h*.7,h*.4,s,.32);}],
  guitar:[.42,(g,x,y,h)=>{const c=pick(['#9a5a22','#7a2a18','#c08a3a']);g.fillStyle='#2a1a10';g.fillRect(x-h*.022,y-h*.92,h*.044,h*.55);g.fillRect(x-h*.036,y-h,h*.072,h*.1);oval(g,x,y-h*.17,h*.18,h*.17,round(g,x,h*.36,c));oval(g,x,y-h*.37,h*.135,h*.12,round(g,x,h*.27,c));oval(g,x,y-h*.32,h*.05,h*.05,'#150c06');g.fillStyle='#e0d6bc';g.fillRect(x-h*.008,y-h*.9,h*.004,h*.78);g.fillRect(x+h*.006,y-h*.9,h*.004,h*.78);}],
  clock:[.72,(g,x,y,h)=>{path(g,round(g,x,h*.6,WOOD),[x-h*.36,y],[x-h*.28,y-h*.2],[x-h*.3,y-h*.98,x,y-h],[x+h*.3,y-h*.98,x+h*.28,y-h*.2],[x+h*.36,y]);oval(g,x,y-h*.6,h*.23,h*.23,BRASS);oval(g,x,y-h*.6,h*.2,h*.2,'#efe6cf');g.strokeStyle='#1a1510';g.lineWidth=h*.03;g.beginPath();g.moveTo(x,y-h*.76);g.lineTo(x,y-h*.6);g.lineTo(x+h*.1,y-h*.55);g.stroke();}],
  horn:[.95,(g,x,y,h)=>{box(g,x,y,h*.6,h*.24,WOOD);g.strokeStyle=BRASS;g.lineWidth=h*.05;g.beginPath();g.moveTo(x+h*.2,y-h*.26);g.quadraticCurveTo(x+h*.3,y-h*.5,x,y-h*.62);g.stroke();oval(g,x-h*.08,y-h*.7,h*.36,h*.28,round(g,x-h*.08,h*.7,'#c0913f'));oval(g,x-h*.1,y-h*.71,h*.26,h*.19,'#5a3c14');oval(g,x-h*.1,y-h*.71,h*.09,h*.07,'#1e1206');}],
  ring:[.6,(g,x,y,h)=>{box(g,x,y,h*.55,h*.34,'#4a1a26');g.strokeStyle='#e6c262';g.lineWidth=h*.06;g.beginPath();g.ellipse(x,y-h*.5,h*.15,h*.17,0,0,6.2832);g.stroke();path(g,'#dff2ff',[x-h*.09,y-h*.76],[x+h*.09,y-h*.76],[x,y-h*.63]);}],
  flowers:[.72,(g,x,y,h)=>{const c=pick(['#d8577f','#e6c24a','#e8e0d8','#b8433a','#8a62c0','#e8894a']);path(g,round(g,x,h*.34,'#7b8a86'),[x-h*.12,y],[x-h*.18,y-h*.36],[x+h*.18,y-h*.36],[x+h*.12,y]);for(let k=0;k<16;k++){const a=rnd()*6.28,r=rnd()*.26,px=x+Math.cos(a)*r*h,py=y-h*.62+Math.sin(a)*r*h*.85;oval(g,px,py+h*.03,h*.08,h*.05,pick(['#2f5a2c','#406e35','#23451f']));}for(let k=0;k<15;k++){const a=rnd()*6.28,r=Math.sqrt(rnd())*.27,px=x+Math.cos(a)*r*h,py=y-h*.67+Math.sin(a)*r*h*.85,s=h*(.055+rnd()*.025);oval(g,px,py,s,s*.9,shade(c,.7));oval(g,px-s*.15,py-s*.2,s*.7,s*.6,c);oval(g,px,py,s*.25,s*.22,shade(c,.5));}}],
  plant:[.7,(g,x,y,h)=>{path(g,round(g,x,h*.32,'#94502c'),[x-h*.11,y],[x-h*.16,y-h*.3],[x+h*.16,y-h*.3],[x+h*.11,y]);for(let k=0;k<11;k++){const a=-2.8+k*.25,l=h*(.45+rnd()*.25);g.strokeStyle=pick(['#3f6e38','#2e5429','#5a8a48']);g.lineWidth=h*.045;g.beginPath();g.moveTo(x,y-h*.3);g.quadraticCurveTo(x+Math.cos(a)*l*.4,y-h*.45+Math.sin(a)*l*.9,x+Math.cos(a)*l*.72,y-h*.3+Math.sin(a)*l*.85);g.stroke();}}],
  pole:[.3,(g,x,y,h)=>{const w=h*.15;g.save();g.beginPath();g.rect(x-w/2,y-h*.86,w,h*.7);g.clip();g.fillStyle='#efe9dc';g.fillRect(x-w,y-h,w*2,h);for(let k=-1;k<9;k++){path(g,k%2?'#a8262a':'#2a4a8a',[x-w/2,y-h*.1-k*h*.1],[x+w/2,y-h*.2-k*h*.1],[x+w/2,y-h*.25-k*h*.1],[x-w/2,y-h*.15-k*h*.1]);}g.restore();box(g,x,y,w*1.4,h*.16,'#b9bcc0');box(g,x,y-h*.86,w*1.3,h*.08,'#b9bcc0');oval(g,x,y-h*.95,w*.55,w*.5,round(g,x,w,'#d8dade'));}],
  bowl:[1.05,(g,x,y,h)=>{path(g,round(g,x,h*.9,pick(['#9a2a20','#d8cfb8','#2a4660'])),[x-h*.2,y],[x-h*.46,y-h*.16,x-h*.47,y-h*.44],[x+h*.47,y-h*.44],[x+h*.46,y-h*.16,x+h*.2,y]);oval(g,x,y-h*.44,h*.46,h*.1,'#c98a3a');g.strokeStyle='#f0d9a0';g.lineWidth=h*.03;for(let k=0;k<5;k++){g.beginPath();g.ellipse(x-h*.2+k*h*.1,y-h*.45,h*.12,h*.05,0,3.1,6.3);g.stroke();}g.strokeStyle='#5a2f18';g.lineWidth=h*.035;g.beginPath();g.moveTo(x+h*.1,y-h*.44);g.lineTo(x+h*.42,y-h*.85);g.moveTo(x+h*.18,y-h*.43);g.lineTo(x+h*.5,y-h*.8);g.stroke();glow(g,x-h*.05,y-h*.75,h*.35,'#c8b8a0',.18);}],
  cup:[.95,(g,x,y,h)=>{oval(g,x,y-h*.05,h*.45,h*.07,'#cfc6b2');path(g,round(g,x,h*.55,'#e2dac8'),[x-h*.14,y-h*.06],[x-h*.28,y-h*.18,x-h*.28,y-h*.5],[x+h*.28,y-h*.5],[x+h*.28,y-h*.18,x+h*.14,y-h*.06]);g.strokeStyle='#cfc6b2';g.lineWidth=h*.05;g.beginPath();g.ellipse(x+h*.32,y-h*.35,h*.09,h*.1,0,0,6.28);g.stroke();oval(g,x,y-h*.5,h*.27,h*.05,'#4a2a14');}],
  cake:[1,(g,x,y,h)=>{oval(g,x,y-h*.03,h*.34,h*.05,'#a8a294');g.fillStyle='#8e887a';g.fillRect(x-h*.03,y-h*.3,h*.06,h*.28);oval(g,x,y-h*.32,h*.45,h*.06,'#cfc8b8');const c=pick(['#6b3a20','#d8b98a','#c9697a']);g.fillStyle=round(g,x,h*.68,c);g.fillRect(x-h*.34,y-h*.68,h*.68,h*.34);oval(g,x,y-h*.68,h*.34,h*.07,shade(c,1.35));for(let k=0;k<6;k++)oval(g,x-h*.26+k*h*.105,y-h*.71,h*.03,h*.03,'#a8221f');}],
  machine:[1.35,(g,x,y,h)=>{const w=h*1.2;box(g,x,y,w,h*.14,'#6b6e72');box(g,x,y-h*.4,w,h*.42,'#a9aeb3');g.fillStyle='#33363a';g.fillRect(x-w*.46,y-h*.41,w*.92,h*.28);for(const k of [-.26,.02]){g.fillStyle='#1c1512';g.fillRect(x+w*k,y-h*.36,w*.14,h*.07);oval(g,x+w*(k+.07),y-h*.2,w*.06,h*.05,'#e2dac8');}path(g,round(g,x,h*.4,BRASS),[x-h*.18,y-h*.82],[x-h*.16,y-h*1,x,y-h],[x+h*.16,y-h,x+h*.18,y-h*.82]);oval(g,x+w*.34,y-h*.62,h*.08,h*.08,'#efe6cf');}],
  washer:[.86,(g,x,y,h)=>{const w=h*.8;box(g,x,y,w,h,'#c4ccd0');g.fillStyle='#59666c';g.fillRect(x-w*.42,y-h*.95,w*.84,h*.12);oval(g,x+w*.28,y-h*.89,w*.05,w*.05,'#ffd27a');oval(g,x,y-h*.44,w*.34,w*.34,'#7d888e');oval(g,x,y-h*.44,w*.27,w*.27,'#12202a');g.save();g.beginPath();g.ellipse(x,y-h*.44,w*.27,w*.27,0,0,6.3);g.clip();oval(g,x-w*.06,y-h*.3,w*.17,w*.1,pick(CLOTH));oval(g,x+w*.12,y-h*.34,w*.12,w*.1,pick(CLOTH));g.restore();g.strokeStyle='rgba(220,240,250,.6)';g.lineWidth=w*.03;g.beginPath();g.arc(x,y-h*.44,w*.2,3.5,4.6);g.stroke();}],
  car:[2.5,(g,x,y,h)=>{const w=h*2.35,c=pick(['#7a1f1c','#1f3f5a','#c2b48c']);oval(g,x,y-h*.02,w*.5,h*.06,'rgba(0,0,0,.5)');path(g,shade(c,.9),[x-w*.49,y-h*.2],[x-w*.49,y-h*.5,x-w*.24,y-h*.55],[x-w*.16,y-h*.95,x,y-h*.96],[x+w*.16,y-h*.96,x+w*.2,y-h*.58],[x+w*.48,y-h*.54,x+w*.49,y-h*.2]);path(g,shade(c,1.5),[x-w*.47,y-h*.42],[x-w*.4,y-h*.52,x-w*.22,y-h*.54],[x+w*.3,y-h*.53],[x+w*.46,y-h*.45],[x+w*.2,y-h*.48,x-w*.47,y-h*.42]);path(g,'#1b262c',[x-w*.17,y-h*.58],[x-w*.12,y-h*.86,x,y-h*.88],[x+w*.12,y-h*.88,x+w*.15,y-h*.59]);g.fillStyle='#d4d8da';g.fillRect(x-w*.49,y-h*.27,w*.98,h*.045);for(const k of [-.29,.3]){oval(g,x+w*k,y-h*.17,h*.19,h*.19,'#0d0d0e');oval(g,x+w*k,y-h*.17,h*.1,h*.1,'#c4c8ca');}oval(g,x-w*.46,y-h*.4,h*.06,h*.08,'#fff1c4');}],
  radio:[1.1,(g,x,y,h)=>{const w=h*.98;path(g,round(g,x,w,'#7a4a24'),[x-w/2,y],[x-w/2,y-h*.55],[x-w/2,y-h*.92,x,y-h*.92],[x+w/2,y-h*.92,x+w/2,y-h*.55],[x+w/2,y]);oval(g,x,y-h*.56,w*.3,h*.22,'#c2a468');g.fillStyle='#4a2c14';for(let k=-2;k<3;k++)g.fillRect(x+k*w*.1-w*.015,y-h*.77,w*.03,h*.42);g.fillStyle='#ffcf7a';g.fillRect(x-w*.2,y-h*.27,w*.4,h*.09);oval(g,x-w*.3,y-h*.13,w*.05,w*.05,BRASS);oval(g,x+w*.3,y-h*.13,w*.05,w*.05,BRASS);}],
  speaker:[.62,(g,x,y,h)=>{const w=h*.52;box(g,x,y,w,h,'#3a2616');g.fillStyle='#16130f';g.fillRect(x-w*.42,y-h*.95,w*.84,h*.9);for(const [k,r] of [[.32,.34],[.72,.2]]){oval(g,x,y-h*k,w*r,w*r,'#3c3a37');oval(g,x,y-h*k,w*r*.82,w*r*.82,'#191817');oval(g,x,y-h*k,w*r*.3,w*r*.3,'#6e6a62');}}],
  synth:[1.9,(g,x,y,h)=>{const w=h*1.75;g.strokeStyle='#4c4f55';g.lineWidth=h*.05;g.beginPath();g.moveTo(x-w*.3,y);g.lineTo(x+w*.3,y-h*.55);g.moveTo(x+w*.3,y);g.lineTo(x-w*.3,y-h*.55);g.stroke();box(g,x,y-h*.52,w,h*.4,'#26282e');g.fillStyle='#e8e2d2';g.fillRect(x-w*.46,y-h*.7,w*.92,h*.16);g.fillStyle='#111';for(let k=0;k<17;k++)if(k%7!==2&&k%7!==6)g.fillRect(x-w*.45+k*w*.054,y-h*.7,w*.026,h*.09);for(let k=0;k<11;k++)oval(g,x-w*.4+k*w*.08,y-h*.82,h*.024,h*.024,pick(['#ff5c5c','#ffd25c','#8affc0','#c46bff']));}],
  phone:[.8,(g,x,y,h)=>{const c=pick(['#1a1a1c','#7a1f1c','#c4b48a','#2f5a58']);path(g,round(g,x,h*.75,c),[x-h*.38,y],[x-h*.24,y-h*.5],[x+h*.24,y-h*.5],[x+h*.38,y]);oval(g,x,y-h*.24,h*.17,h*.16,'#c9c2b2');oval(g,x,y-h*.24,h*.07,h*.065,c);for(let k=0;k<8;k++)oval(g,x+Math.cos(k*.75)*h*.12,y-h*.24+Math.sin(k*.75)*h*.11,h*.02,h*.02,'#222');path(g,shade(c,1.3),[x-h*.42,y-h*.5],[x-h*.4,y-h*.76,x,y-h*.76],[x+h*.4,y-h*.76,x+h*.42,y-h*.5],[x+h*.22,y-h*.5],[x+h*.2,y-h*.63,x,y-h*.63],[x-h*.2,y-h*.63,x-h*.22,y-h*.5]);}],
  camera:[.9,(g,x,y,h)=>{g.strokeStyle='#6b5230';g.lineWidth=h*.03;g.beginPath();for(const k of [-.25,0,.25]){g.moveTo(x,y-h*.6);g.lineTo(x+k*h,y);}g.stroke();box(g,x,y-h*.58,h*.5,h*.34,'#3a2414');oval(g,x,y-h*.75,h*.13,h*.13,BRASS);oval(g,x,y-h*.75,h*.09,h*.09,'#121a22');oval(g,x-h*.03,y-h*.78,h*.025,h*.025,'#cfe4f0');}],
  frame:[.85,(g,x,y,h)=>{const w=h*.74;box(g,x,y,w,h*.95,BRASS);const l=g.createLinearGradient(0,y-h*.9,0,y);l.addColorStop(0,pick(['#6a7a86','#8a7250','#7a4a3a']));l.addColorStop(1,'#1f1a15');g.fillStyle=l;g.fillRect(x-w*.38,y-h*.86,w*.76,h*.76);oval(g,x,y-h*.52,w*.12,h*.1,'#c9a684');path(g,'#26211c',[x-w*.28,y-h*.1],[x-w*.26,y-h*.4,x,y-h*.4],[x+w*.26,y-h*.4,x+w*.28,y-h*.1]);}],
  flash:[.8,(g,x,y,h)=>{const w=h*.72;box(g,x,y,w,h*.95,'#d8c9a4');const c=pick(['#8f2b22','#23344a','#2f5a3a']);g.strokeStyle=c;g.fillStyle=c;g.lineWidth=h*.035;const k=(rnd()*4)|0,cy=y-h*.48;if(k===0){path(g,c,[x,cy+h*.25],[x-w*.5,cy-h*.05,x-w*.2,cy-h*.2],[x,cy-h*.2,x,cy-h*.08],[x,cy-h*.2,x+w*.2,cy-h*.2],[x+w*.5,cy-h*.05,x,cy+h*.25]);}else if(k===1){g.beginPath();g.moveTo(x,cy-h*.25);g.lineTo(x,cy+h*.26);g.moveTo(x-w*.2,cy-h*.12);g.lineTo(x+w*.2,cy-h*.12);g.stroke();g.beginPath();g.arc(x,cy+h*.04,h*.2,.2,2.94);g.stroke();}else if(k===2){for(let j=0;j<7;j++)oval(g,x+Math.cos(j*.9)*h*.11,cy+Math.sin(j*.9)*h*.11,h*.075,h*.075,c);oval(g,x,cy,h*.06,h*.06,'#d8b04a');}else{path(g,c,[x-w*.35,cy-h*.12],[x,cy-h*.02],[x+w*.35,cy-h*.12],[x+w*.12,cy+h*.12],[x,cy+h*.25],[x-w*.12,cy+h*.12]);}}],
  ball:[.8,(g,x,y,h)=>{path(g,round(g,x,h*.5,BRASS),[x-h*.24,y],[x-h*.12,y-h*.24],[x+h*.12,y-h*.24],[x+h*.24,y]);const l=g.createRadialGradient(x-h*.1,y-h*.65,0,x,y-h*.55,h*.36);l.addColorStop(0,'#f2f0ff');l.addColorStop(.35,'#9a8fd0');l.addColorStop(1,'#241a48');oval(g,x,y-h*.54,h*.35,h*.35,l);glow(g,x,y-h*.54,h*.6,'#8a7be0',.3);}],
  cards:[1.1,(g,x,y,h)=>{for(let k=-2;k<3;k++){g.save();g.translate(x,y);g.rotate(k*.24);box(g,0,-h*.12,h*.3,h*.56,k%2?'#2a2250':'#d9c79a');oval(g,0,-h*.42,h*.07,h*.09,k%2?BRASS:'#7a1f1c');g.restore();}}],
  poster:[.72,(g,x,y,h)=>{const w=h*.68,c=pick(['#8a2a1c','#1e3a5a','#3a2456','#9a6a1c']);box(g,x,y,w,h*.98,c);oval(g,x,y-h*.62,w*.32,w*.32,shade(c,1.9));path(g,shade(c,.35),[x-w*.4,y-h*.22],[x-w*.1,y-h*.6],[x+w*.05,y-h*.4],[x+w*.2,y-h*.55],[x+w*.4,y-h*.22]);g.fillStyle='#eadfc0';g.fillRect(x-w*.38,y-h*.16,w*.76,h*.05);g.fillRect(x-w*.25,y-h*.08,w*.5,h*.025);}],
  parcel:[.95,(g,x,y,h)=>{const s=h*(.6+rnd()*.35),c=pick(['#a98354','#8b2a24','#e0d6bf','#3a4c5a']);box(g,x,y,h*.8,s,c);g.fillStyle=shade(c,.55);g.fillRect(x-h*.03,y-s,h*.06,s);}],
  tubes:[1.2,(g,x,y,h)=>{const c=pick(['#ff4fd0','#5ce0ff','#ffb84a','#8aff9a']);g.save();g.strokeStyle=c;g.shadowColor=c;g.shadowBlur=h*.25;g.lineWidth=h*.055;g.lineCap='round';g.beginPath();const k=(rnd()*3)|0;if(!k)g.ellipse(x,y-h*.5,h*.4,h*.4,0,.3,6);else if(k===1){for(let j=0;j<=5;j++){const a=-1.57+j*2.513;g.lineTo(x+Math.cos(a)*h*.42,y-h*.48+Math.sin(a)*h*.42);}}else{g.moveTo(x-h*.45,y-h*.3);g.bezierCurveTo(x-h*.1,y-h*1.2,x+h*.1,y+h*.2,x+h*.45,y-h*.7);}g.stroke();g.strokeStyle='#fff';g.shadowBlur=0;g.lineWidth=h*.018;g.stroke();g.restore();glow(g,x,y-h*.5,h*.8,c,.25);}],
  mirror:[1,(g,x,y,h)=>{const w=h*.72;box(g,x,y,w,h*.96,'#6a4a28');const l=g.createLinearGradient(x-w*.4,y-h,x+w*.4,y);l.addColorStop(0,'#c4d0cf');l.addColorStop(.5,'#6d7d80');l.addColorStop(1,'#33403f');g.fillStyle=l;g.fillRect(x-w*.41,y-h*.9,w*.82,h*.84);path(g,'rgba(255,255,255,.2)',[x-w*.3,y-h*.9],[x-w*.05,y-h*.9],[x-w*.4,y-h*.3],[x-w*.41,y-h*.6]);}],
  stool:[.6,(g,x,y,h)=>{g.fillStyle=round(g,x,h*.1,'#a8adb2');g.fillRect(x-h*.04,y-h*.85,h*.08,h*.85);oval(g,x,y-h*.02,h*.2,h*.04,'#7d8286');oval(g,x,y-h*.86,h*.25,h*.09,'#8a1f1c');oval(g,x,y-h*.9,h*.22,h*.06,'#b8322c');}],
  chair:[.95,(g,x,y,h)=>{oval(g,x,y-h*.03,h*.28,h*.05,'#9aa0a4');g.fillStyle=round(g,x,h*.14,'#a8adb2');g.fillRect(x-h*.06,y-h*.35,h*.12,h*.33);box(g,x,y-h*.34,h*.7,h*.16,'#7a1f1c');box(g,x,y-h*.48,h*.5,h*.42,'#8f2822');box(g,x,y-h*.9,h*.26,h*.12,'#8f2822');g.fillStyle='#c4c8ca';g.fillRect(x-h*.4,y-h*.6,h*.09,h*.28);g.fillRect(x+h*.31,y-h*.6,h*.09,h*.28);}],
  juke:[.7,(g,x,y,h)=>{const w=h*.6;path(g,round(g,x,w,'#6a2a14'),[x-w/2,y],[x-w/2,y-h*.6],[x-w/2,y-h,x,y-h],[x+w/2,y-h,x+w/2,y-h*.6],[x+w/2,y]);for(const [k,c] of [[.42,'#ff9f3d'],[.34,'#ff4f6b'],[.27,'#6be0ff']]){g.strokeStyle=c;g.lineWidth=w*.05;g.beginPath();g.moveTo(x-w*k,y-h*.08);g.lineTo(x-w*k,y-h*.6);g.quadraticCurveTo(x-w*k,y-h*(.6+k*.82),x,y-h*(.6+k*.82));g.quadraticCurveTo(x+w*k,y-h*(.6+k*.82),x+w*k,y-h*.6);g.lineTo(x+w*k,y-h*.08);g.stroke();}g.fillStyle='#ffdf9a';g.fillRect(x-w*.2,y-h*.62,w*.4,h*.16);g.fillStyle='#241008';g.fillRect(x-w*.2,y-h*.4,w*.4,h*.3);glow(g,x,y-h*.6,h*.6,'#ff9f3d',.32);}]
 };
 // window goods (left to right, big ones first) | what fills the wall, row by row from the top: 'goods:height'. Wall, lamp.
 const TRADES=[
  ['guitar:62 clock:40 horn:46 ring:22 radio:30','clock:34 guitar:62|jar:30 radio:34 camera:44','#5a4128','#ffca86'],// pawn
  ['bowl:34 bowl:28 bottle:30 bowl:34','jar:26 bottle:32|stool:58','#7a2f1e','#ffb068'],// noodles
  ['record:46 horn:50 record:40','record:44|record:44|record:44','#2f4652','#ffd6a0'],
  ['arcade:78 arcade:74 arcade:78','arcade:150','#2a1a3c','#c890ff'],
  ['pole:74 bottle:26 bottle:22 jar:24 mirror:52','mirror:74 bottle:30|chair:92','#4d5c58','#ffe2b4'],
  ['ball:52 cards:40 ball:34','frame:46 jar:28|poster:76','#3c1f3e','#ffb46a'],
  ['cake:36 cake:30 cup:22 cup:22','cup:24 bottle:28|stool:62','#2f5a4c','#ffe0a8'],
  ['form:86 form:80 parcel:18','form:104','#4a3a26','#ffd9a0'],
  ['tee:66 tee:60 tee:66','tee:62|tee:62|parcel:34','#35353a','#fff0dc'],
  ['poster:74 poster:74 poster:74','poster:96|poster:60','#5a1f1c','#ffcf80'],
  ['book:38 book:36 book:38 book:34 book:37 book:36 clock:34 flowers:30 book:38 book:34 book:36 book:38 book:35 book:37','book:40|book:40|book:40|book:40','#4a3118','#ffc684'],
  ['bottle:44 bottle:40 bottle:46 stool:44 bottle:42','bottle:44|bottle:46|stool:66','#23323c','#ffb878'],
  ['flowers:64 flowers:54 plant:60 flowers:60','plant:50 flowers:50|flowers:70','#40543c','#ffe6c0'],
  ['jar:40 jar:32 bottle:42 jar:36 bottle:36','jar:34 bottle:36|bottle:36 jar:30|jar:36','#4a6256','#f4f0dc'],
  ['machine:50 cup:22 cake:34','jar:28 cup:22|cup:24 jar:28|stool:58','#56402a','#ffcf94'],
  ['flash:54 flash:54 flash:54','flash:52|flash:52|flash:52','#4a2622','#ffe0b8'],
  ['tubes:56 tubes:48 tubes:56','tubes:62|tubes:62','#241a34','#d6a0ff'],
  ['cup:24 cake:36 machine:44','cup:24 jar:28|stool:62','#5a4426','#ffd49a'],
  ['radio:44 radio:38 speaker:52','radio:40 jar:24|radio:40|speaker:60','#2f4c44','#ffd8a0'],
  ['juke:80 record:34 stool:44','record:38 bottle:32|juke:120 stool:60','#4e2a16','#ffa85a'],
  ['car:42','poster:58|car:74','#38424e','#f4f0e4'],
  ['form:88 form:84','form:112','#3c3c42','#fff0d8'],
  ['screen:50 screen:42','screen:58|screen:58|screen:58','#28324a','#bcd0ff'],
  ['camera:66 frame:46 frame:40','frame:54|frame:54|camera:80','#54502e','#fff0c0'],
  ['machine:54 cup:22 cup:22','jar:30|machine:50 cup:24|stool:58','#4a3220','#ffc890'],
  ['washer:62 washer:62','washer:72|washer:72','#4c6068','#e4f4fa'],
  ['radio:36 radio:32 radio:36','radio:34|radio:36|parcel:34','#3a4a28','#ffe2b0'],
  ['speaker:72 record:34 speaker:72','speaker:64 record:44|speaker:96','#4a2a42','#ffcaa0'],
  ['computer:52 computer:46','computer:56|computer:56','#2c4a3c','#dcffe8'],
  ['arcade:72 parcel:26 screen:44','parcel:30|arcade:120 screen:60','#3a1c26','#ffb0b8'],
  ['synth:54 speaker:64','speaker:58 tubes:44|synth:80','#2c1e40','#cfa0ff'],
  ['phone:32 phone:32 phone:32 phone:32','phone:36|phone:36|phone:36','#2c4256','#e8f0ff'],
  ['computer:46 cup:20 computer:46','poster:52|computer:62','#4a4426','#ffeec0']];
 const canvas=s=>{const c=document.createElement('canvas');c.width=c.height=cols*s;return c;};
 const lay=(g,list,x0,x1,y,fit)=>{// set the goods out along a shelf, evenly
  let it=list.map(s=>{const [k,h]=s.split(':');return {k,h:+h,w:G[k][0]*h};});if(fit){const one=it;let w=one.reduce((a,o)=>a+o.w+(o.k==='book'?.4:4),0);const n=Math.max(1,Math.floor((x1-x0)/w));it=[];for(let i=0;i<n;i++)it.push(...one.map(o=>({...o})));}
  const sum=it.reduce((a,o)=>a+o.w,0),k=Math.min(1,(x1-x0)/sum),gap=((x1-x0)-sum*k)/it.length;let x=x0+gap/2;
  for(const o of it){const h=o.h*k*(fit?.95+rnd()*.08:1),cx=x+o.w*k/2;oval(g,cx,y,o.w*k*.45,1.6,'rgba(0,0,0,.45)');G[o.k][1](g,cx,y,h);x+=o.w*k+gap;}};
 function roomAtlas(){
  const s=256,c=canvas(s),g=c.getContext('2d');
  SHOPS.forEach((_,i)=>{const t=TRADES[i];seed=i*7919+3;for(let k=0;k<9;k++)rnd();g.save();g.beginPath();g.rect((i%cols)*s,((i/cols)|0)*s,s,s);g.clip();g.translate((i%cols)*s,((i/cols)|0)*s);g.scale(s/320,s/230);// the wall is 3.2 x 2.3 m: one unit is a centimetre
   if(!t){g.fillStyle='#050506';g.fillRect(0,0,320,230);g.restore();return;}
   const [,wall,col]=t,l=g.createLinearGradient(0,0,0,230);l.addColorStop(0,shade(col,1.15));l.addColorStop(1,shade(col,.7));g.fillStyle=l;g.fillRect(0,0,320,230);
   // paper or boards, and a dado
   for(let x=0;x<320;x+=16){g.fillStyle=x%32?'rgba(255,240,210,.045)':'rgba(0,0,0,.09)';g.fillRect(x,0,i%3?1.5:8,230);}
   g.fillStyle=shade(col,.5);g.fillRect(0,0,320,6);g.fillRect(0,216,320,14);
   const rows=wall.split('|');let y=228;const hs=rows.map(r=>Math.max(...r.split(' ').map(q=>+q.split(':')[1])));const free=Math.max(0,(196-hs.reduce((a,b)=>a+b,0))/rows.length);
   for(let k=rows.length-1;k>=0;k--){if(k<rows.length-1){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(12,y+4,296,5);box(g,160,y+4,300,4,'#6a4a2a');}lay(g,rows[k].split(' '),16,304,y,true);y-=hs[k]+6+free;}
   g.restore();});
  return finish(c);
 }
 function frontAtlas(){
  const c=canvas(cell),g=c.getContext('2d');
  SHOPS.forEach(([name,neon,bg],i)=>{const t=TRADES[i];seed=i*104729+11;for(let k=0;k<9+i;k++)rnd();g.save();g.beginPath();g.rect((i%cols)*cell,((i/cols)|0)*cell,cell,cell);g.clip();g.translate((i%cols)*cell,((i/cols)|0)*cell);g.scale(cell/256,cell/256);
   const paint=shade(bg,1),dark=shade(bg,.45);// night outside: only the glass and the letters shine
   g.fillStyle=dark;g.fillRect(0,0,256,256);
   // cornice, sign band, letters lit from inside
   box(g,128,8,256,8,paint);g.fillStyle=shade(bg,.8);g.fillRect(6,10,244,48);g.strokeStyle='rgba(255,220,160,.25)';g.lineWidth=1;g.strokeRect(9.5,13.5,237,41);
   g.save();g.font='bold 34px "Arial Narrow", Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor=neon;g.shadowBlur=9*cell/256;g.globalAlpha=.7;g.fillStyle=neon;g.fillText(name,128,36,224);g.shadowBlur=0;g.globalAlpha=1;g.fillText(name,128,36,224);g.globalAlpha=.35;g.fillStyle='#fff';g.fillText(name,128,36,224);g.restore();
   // clear glass: the window with its transom, and the door's pane
   const panes=t?[[14,90,80,122],[98,90,80,122],[198,98,38,84]]:[];
   for(const p of panes)g.clearRect(...p);
   if(t){g.save();g.beginPath();g.rect(14,88,164,125);g.clip();
    box(g,96,213,164,5,'#7a5630');lay(g,t[0].split(' '),18,174,208,false);
    // light falling down the goods from the window's own strip, and a card in the corner
    g.restore();g.fillStyle='#e8dcc0';g.fillRect(202,150,18,12);g.fillStyle='#8f2b22';g.fillRect(204,153,14,3);g.fillRect(206,157,10,1.5);}
   else{g.fillStyle='#08090b';g.fillRect(14,90,164,122);g.fillRect(198,98,38,84);for(let k=0;k<4;k++){g.save();g.translate(k<3?96:217,108+k*36);if(k===3)g.translate(0,-76);g.rotate((k%2?-1:1)*.07);const w=k<3?176:52;box(g,0,8,w,15,pick(['#5a4632','#4c3a28','#66503a']));g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-w/2,2,w,1);oval(g,-w/2+6,0,1.3,1.3,'#15110c');oval(g,w/2-6,0,1.3,1.3,'#15110c');g.restore();}}
   // joinery: mullions with a lit edge, bulkhead panels, the door
   const bar=(x,y,w,h)=>{g.fillStyle=paint;g.fillRect(x,y,w,h);g.fillStyle='rgba(255,214,150,.3)';g.fillRect(x,y,Math.min(1,w),h);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x+w-1.2,y,1.2,h);};
   if(t){bar(94,88,4,125);bar(14,104,164,2.4);}bar(8,74,6,182);bar(178,74,8,182);bar(244,74,6,182);
   box(g,96,220,170,7,paint);for(const x of [18,100]){g.fillStyle=shade(bg,.7);g.fillRect(x,226,74,24);g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1.4;g.strokeRect(x+4,229,66,17);g.strokeStyle='rgba(255,214,150,.18)';g.beginPath();g.moveTo(x+4,246.5);g.lineTo(x+70,246.5);g.stroke();}
   g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=1.6;g.strokeRect(188,88,56,166);g.strokeStyle='rgba(255,214,150,.22)';g.lineWidth=1;g.strokeRect(197.5,97.5,39,85);g.strokeRect(198,192,38,50);g.fillStyle=BRASS;g.fillRect(238,176,2.6,20);g.fillStyle=shade(BRASS,.7);g.fillRect(196,246,42,5);g.fillStyle='#3a3630';g.fillRect(0,252,256,4);
   // awning: cloth stripes that sag, darker under the band, a scalloped edge and its shadow on the glass
   for(let k=0;k<11;k++){const x=4+k*22.55,w=22.55,l=g.createLinearGradient(0,58,0,86),a=k%2?shade(neon,.4):'#7d7364';l.addColorStop(0,shade(k%2?neon:'#efe6d6',.2));l.addColorStop(.75,a);l.addColorStop(1,shade(k%2?neon:'#efe6d6',.3));path(g,l,[x,58],[x+w,58],[x+w,80],[x+w*.5,92,x,80]);}
   g.restore();});
  return finish(c);
 }
 function finish(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
 // One material for every front. aCell is the shop's cell (counted from the bottom left), as on the blades.
 function material(){
  const lamps=new T.DataTexture(new Uint8Array(cols*cols*4),cols,cols);SHOPS.forEach((_,i)=>{const p=((cols-1-((i/cols)|0))*cols+i%cols)*4,c=new T.Color(TRADES[i]?.[3]||'#000000');lamps.image.data.set([c.r*255,c.g*255,c.b*255,255],p);});lamps.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map:frontAtlas()}),u={uRoom:{value:roomAtlas()},uLamps:{value:lamps},uGain:{value:1}};mat.userData.shop=u;
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);const N=cols.toFixed(1);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aCell;varying vec2 vCell;varying vec3 vAt,vRay;')
    .replace('#include <uv_vertex>',`#include <uv_vertex>\n vMapUv=(vMapUv+aCell)/${N};vCell=aCell;`)
    .replace('#include <project_vertex>',`#include <project_vertex>
 vAt=position;
#ifdef USE_INSTANCING
 mat3 toShop=mat3(modelViewMatrix*instanceMatrix);
#else
 mat3 toShop=mat3(modelViewMatrix);
#endif
 vRay=mvPosition.xyz*toShop;vRay.z/=max(1e-4,length(toShop[2]));`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vCell;varying vec3 vAt,vRay;uniform sampler2D uRoom,uLamps;uniform float uGain;')
    .replace('#include <map_fragment>',`
    vec4 face=texture2D(map,vMapUv);float glass=1.-face.a;
    vec3 seen=face.rgb;vec3 lampC=texture2D(uLamps,(floor(vCell+.5)+.5)/${N}).rgb;
    // goods in the window are lit by its strip light: brightest near the top, falling off to the floor
    float inWin=step(-1.52,vAt.x)*step(vAt.x,.67)*step(.57,vAt.y)*step(vAt.y,2.2);
    seen*=mix(vec3(1.),lampC*mix(.75,1.35,smoothstep(.6,1.9,vAt.y)),inWin);
    if(glass>.01){
     vec3 r=normalize(vRay);r.z=min(r.z,-.02);
     // the room: 3.2 m wide, 2.3 m high, 2.4 m deep, its floor 0.1 m up
     vec3 p=vec3(vAt.xy,0.),lo=vec3(-1.6,.1,-2.4),hi=vec3(1.6,2.4,0.);
     vec3 far=mix(lo,hi,step(0.,r)),tt=(far-p)/(r+vec3(lessThan(abs(r),vec3(1e-4)))*1e-4);float t=min(min(max(tt.x,0.),max(tt.y,0.)),tt.z);
     vec3 q=p+r*t;vec2 cellAt=floor(vCell+.5),w=vec2((q.x+1.6)/3.2,(q.y-.1)/2.3);
     float grow=1.+t/max(.8,length(vRay));vec2 gx=dFdx(vAt.xy)*grow/vec2(3.2,2.3)/${N},gy=dFdy(vAt.xy)*grow/vec2(3.2,2.3)/${N};
     vec3 room,n;vec3 mean=textureLod(uRoom,(cellAt+vec2(.5,.9))/${N},4.).rgb;
     if(t==tt.z){room=textureGrad(uRoom,(cellAt+clamp(w,.008,.992))/${N},gx,gy).rgb;n=vec3(0.,0.,1.);}
     else if(t==max(tt.x,0.)){float pl=smoothstep(.0,.06,abs(fract(q.z*2.5)-.5));room=mean*mix(.6,1.,pl)*(q.y<.9?.62:1.);n=vec3(-sign(r.x),0.,0.);}
     else if(r.y<0.){vec2 b=floor(q.xz*2.5);room=mix(vec3(.16,.13,.1),vec3(.055,.045,.04),mod(b.x+b.y,2.));n=vec3(0.,1.,0.);}
     else{room=mean*.8+.03;n=vec3(0.,-1.,0.);}
     vec3 toL=vec3(0.,2.15,-1.1)-q;float d2=dot(toL,toL);
     float lit=.32+1.5*max(0.,dot(n,toL)*inversesqrt(d2)*.75+.25)/(.55+d2);
     room*=lampC*lit*1.5;
     // three shaded lamps hang in a row; seen as bright spots with a little halo
     for(int k=-1;k<2;k++){vec3 L=vec3(float(k)*.95,2.02,-1.1)-p;float a=dot(L,r);vec3 off=L-r*a;float d=length(off);if(a>0.)room+=lampC*(smoothstep(.085,.05,d)*2.2+.02/(.03+d*d)*.35);}
     // the pane itself: a faint slanted sheen that slides as you pass, stronger at a glancing look
     float graze=pow(1.-min(1.,-r.z),3.),sheen=smoothstep(.35,.5,fract(vAt.x*.35+vAt.y*.22+r.x*.6))*smoothstep(.75,.55,fract(vAt.x*.35+vAt.y*.22+r.x*.6));
     room=room*(1.-graze*.7)+vec3(.05,.065,.09)*(graze*1.4+sheen*.22);
     seen=mix(room,face.rgb*(inWin>.5?lampC:vec3(1.)),face.a);
    }
    if(vAt.z<-.002)seen*=.22*(1.+vAt.z*.5);// the sides only catch a little of the street
    diffuseColor.rgb*=seen*uGain;`);};
  mat.customProgramCacheKey=()=>'nu-apple-shop-rooms-3';return mat;
 }
 // The front itself, 3.4 m square, with sides and a roof one metre deep (the instance's z scale is how far it is built out).
 function geometry(){
  const P=[],U=[],I=[],quad=(a,b,c,d,u0,v0,u1,v1)=>{const n=P.length/3;P.push(...a,...b,...c,...d);U.push(u0,v0,u1,v0,u1,v1,u0,v1);I.push(n,n+1,n+2,n,n+2,n+3);};const w=1.7,h=3.4;
  quad([-w,0,0],[w,0,0],[w,h,0],[-w,h,0],0,0,1,1);
  quad([w,0,0],[w,0,-1],[w,h,-1],[w,h,0],.958,.03,.97,.7);quad([-w,0,-1],[-w,0,0],[-w,h,0],[-w,h,-1],.035,.03,.047,.7);quad([-w,h,0],[w,h,0],[w,h,-1],[-w,h,-1],.1,.975,.9,.985);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;
 }
 return {material,geometry,frontAtlas,roomAtlas};
};
// How far a landmark's modelled wall stands out from the plain box the bays are set out on, in metres (measured on the
// models: buttresses, bay windows, porches). [side or 0 for both, from, to] along the wall from its middle. A front is
// built out past whatever is behind it; null where a porch or transept leaves no room for one.
window.nuAppleWallOut=(()=>{
 const W={immanuel:[[0,-11,11,1.16]],christian:[[-1,6.4,10,3.1],[0,-10,8,1.16]],firstcong:[[0,-11,11,1.16]],stjames:[[0,-7.6,4.2,.96],[-1,6.4,9,.71]],hotel:[[0,-10,-9.2,1.11],[0,9.2,10,1.11],[0,-8.1,-6.9,.51],[0,-3.1,-1.9,.51],[0,1.9,3.1,.51],[0,6.9,8.1,.51],[0,-10,10,.07]],
  observatory:[[0,6.4,8,.81],[0,-8,8,.5]],playhouse:[[0,-8,8,.18]],baptist:[[0,5.4,8.6,3.1]],vibiana:[[1,7.4,10.6,3.4]],methodist:[[-1,6.9,10.6,3.6]]};
 return (id,side,dz)=>{let out=0;for(const [s,a,b,v] of W[id]||[])if((!s||s===side)&&dz+1.7>a&&dz-1.7<b)out=Math.max(out,v);return out>1.3?null:out;};
})();
