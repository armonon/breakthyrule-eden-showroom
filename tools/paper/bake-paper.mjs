// Bakes the vintage paper used for the ten rules and for every page found in Nu Apple:
//   node tools/paper/bake-paper.mjs <folder with p000.png, p001.png ... rendered from the World's Fairs book>
// Everything is computed (fibres, folds, crumples, foxing, damp stains, worn and torn edges); no outside picture is used.
// Out: assets/old-paper/{rules,blank}.webp, assets/old-paper/pages/NN.webp (to read) and NN-s.webp (in the world, shelves).
import sharp from 'sharp';
import {mkdirSync,existsSync} from 'node:fs';
const src=process.argv[2],out=new URL('../../assets/old-paper/',import.meta.url).pathname;mkdirSync(out+'pages',{recursive:true});
const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
function noise(seed){const r=rnd(seed),N=256,g=new Float32Array(N*N).map(()=>r());return (x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),u=x-xi,v=y-yi,a=u*u*(3-2*u),b=v*v*(3-2*v),G=(i,j)=>g[(j&255)*N+(i&255)];return mix(mix(G(xi,yi),G(xi+1,yi),a),mix(G(xi,yi+1),G(xi+1,yi+1),a),b)*2-1;};}
const fbm=(n,x,y,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*n(x,y);const q=x*1.62-y*1.22+17;y=x*1.22+y*1.62+9;x=q;a*=.5;}return s;};
function sheet(W,H,seed,{torn=1,stain=1}={}){
 const r=rnd(seed),n=noise(seed*7+1),m=noise(seed*13+5),u=1/W,asp=H/W,h=new Float32Array(W*H),wear=new Float32Array(W*H);
 // Crumples: long soft facets. Folds: the sheet once lived folded in four.
 const cr=Array.from({length:26},()=>{const a=r()*6.283;return {x:r(),y:r()*asp,cx:Math.cos(a),sy:Math.sin(a),len:.08+r()*.3,amp:(.3+r()*.7)*(r()<.5?-1:1)};});
 const fy=asp*(.5+(r()-.5)*.03),fx=.5+(r()-.5)*.04;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=i*u,y=j*u;let v=fbm(n,x*2.2,y*2.2,3)*.011+fbm(m,x*17,y*17,3)*.0009+fbm(m,x*150,y*150,2)*.00022+n(x*420,y*90)*.00007,w=0;
  const wx=x+n(x*9,y*9)*.006,wy=y+m(x*9,y*9)*.006;
  for(const c of cr){const dx=wx-c.x,dy=wy-c.y,al=dx*c.cx+dy*c.sy,ac=Math.abs(-dx*c.sy+dy*c.cx),f=1-sm(c.len*.3,c.len,Math.abs(al));if(f<=0||ac>.05)continue;v+=c.amp*f*.0026*Math.exp(-ac/.011);w=Math.max(w,f*Math.exp(-ac/.0016)*.5);}
  const d1=Math.abs(y-fy+n(x*30,3)*.0012),d2=Math.abs(x-fx+n(y*30,8)*.0012);v-=.0042*Math.exp(-d1/.007)+.0034*Math.exp(-d2/.007);
  w=Math.max(w,Math.exp(-d1/.0013)*(.55+.45*n(x*40,1)),Math.exp(-d2/.0013)*(.5+.5*n(y*40,2)));h[j*W+i]=v;wear[j*W+i]=clamp(w);}
 // Foxing, one damp ring, fibres.
 const fox=Array.from({length:stain?70:30},()=>({x:r(),y:r()*asp,s:.0012+Math.pow(r(),4)*.012,a:.12+r()*.4})),ring={x:r()<.5?.16+r()*.1:.76+r()*.1,y:asp*(.12+r()*.76),s:.1+r()*.07};
 const px=new Float32Array(W*H*4),tint=new Float32Array(W*H);
 for(const f of fox){const R=f.s*3,x0=Math.max(0,(f.x-R)*W|0),x1=Math.min(W,(f.x+R)*W|0),y0=Math.max(0,(f.y-R)*W|0),y1=Math.min(H,(f.y+R)*W|0);for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){const d=Math.hypot(i*u-f.x,j*u-f.y)*(1+.5*n(i*u*90,j*u*90));tint[j*W+i]+=f.a*Math.exp(-d*d/(f.s*f.s));}}
 const cut=Array.from({length:7},()=>({side:r()*4|0,at:r(),d:.008+r()*.022*torn,w:.004+r()*.012})),corner=r()*4|0,cs=.03+r()*.05*torn;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i,x=i*u,y=j*u;
  const hx=h[k+(i<W-1?1:0)]-h[k-(i?1:0)],hy=h[j<H-1?k+W:k]-h[j?k-W:k];let nx=-hx*W*.5,ny=-hy*W*.5,l=1/Math.hypot(nx,ny,1);
  // Light from the upper left, raking, as a scan or a table lamp would give.
  let light=clamp((nx*-.42+ny*-.5+.76)*l,0,2)/.76;light=mix(1,light,1.15);
  const edge=[x,1-x,y,asp-y],rough=.0055+n(x*14,y*14)*.004+m(x*70,y*70)*.0018+n(x*240,y*240)*.0007;let e=Math.min(...edge)-rough;
  for(const c of cut){const along=c.side<2?y/asp:x,dist=edge[c.side],dd=Math.abs(along-c.at+m(dist*60,c.at*50)*.004);e=Math.min(e,Math.max(dist-c.d,(dd-c.w*(1-dist/c.d))*1.2));}
  const cxd=corner%2?1-x:x,cyd=corner>1?asp-y:y;e=Math.min(e,(cxd+cyd-cs)*.7+m(x*50,y*50)*.004);
  const alpha=clamp(e*W/1.6+.5),age=Math.exp(-Math.max(0,e)/.05)*.62+Math.exp(-Math.max(0,e)/.012)*.5,mot=fbm(m,x*3.1+5,y*3.1,5),blot=fbm(n,x*9,y*9+3,4);
  const rd=Math.hypot(x-ring.x,(y-ring.y)*1.12)*(1+n(x*7,y*7)*.13),rg=stain?Math.exp(-Math.pow((rd-ring.s)/.0045,2))*.3+(rd<ring.s?.1:0):0;
  const dark=clamp(.2+mot*.42+blot*.2+age+rg+tint[k]*.8,0,1.4),fib=m(x*300,y*60)*.018+n(x*50,y*330)*.018+m(x*560,y*560)*.02;
  let R=mix(238,150,dark*.62),G=mix(222,108,dark*.72),B=mix(184,58,dark*.8);const f=light*(1+fib);
  const pale=wear[k]*.36+(e<.0035&&e>0?.3:0);R=mix(R*f,246,pale);G=mix(G*f,234,pale);B=mix(B*f,206,pale);
  px[k*4]=R;px[k*4+1]=G;px[k*4+2]=B;px[k*4+3]=alpha*255;}
 return {W,H,px,wear,n,m,save(ink){const o=new Uint8ClampedArray(W*H*4);for(let k=0;k<W*H;k++){for(let c=0;c<3;c++)o[k*4+c]=px[k*4+c]*(ink?ink[k*3+c]:1);o[k*4+3]=px[k*4+3];}return sharp(o,{raw:{width:W,height:H,channels:4}});}};
}
// Ink: how much darker than its own background each spot of the printed page is. Colour photographs go sepia, print fades in the folds.
async function inkOf(file,S){const {W,H,wear,n}=S,{data,info}=await sharp(file).flatten({background:'#fff'}).resize(Math.round(W*.93),Math.round(H*.93),{fit:'fill'}).raw().toBuffer({resolveWithObject:true});
 const bg=[data[info.channels*(4*info.width+4)],data[info.channels*(4*info.width+4)+1],data[info.channels*(4*info.width+4)+2]],ink=new Float32Array(W*H*3).fill(1),ox=(W-info.width)>>1,oy=(H-info.height)>>1;
 for(let j=0;j<info.height;j++)for(let i=0;i<info.width;i++){const s=(j*info.width+i)*info.channels,k=(j+oy)*W+i+ox,r=clamp(data[s]/bg[0]),g=clamp(data[s+1]/bg[1]),b=clamp(data[s+2]/bg[2]),l=.3*r+.59*g+.11*b,fade=clamp(.12+n(i/W*5,j/W*5)*.1+wear[k]*.6+n(i/W*300,j/W*300)*.05,0,.8);
  const sep=[mix(.2,1,l),mix(.135,1,l),mix(.09,1,l)],c=[r,g,b];for(let q=0;q<3;q++)ink[k*3+q]=mix(mix(sep[q],c[q],.22),1,fade);}
 return ink;}
const only=process.argv[3]?.split(',').map(Number);
if(!only){const a=sheet(1200,1640,11);await a.save().webp({quality:82,alphaQuality:90}).toFile(out+'rules.webp');}
const sheets=[21,22,23,24,25,26].map(s=>sheet(900,1260,s,{stain:s%3!==0}));
for(let i=0;i<=46;i++){if(only&&!only.includes(i))continue;const f=`${src}/p${String(i).padStart(3,'0')}.png`;if(!existsSync(f))continue;const S=sheets[i*5%sheets.length],big=await S.save(await inkOf(f,S)).png({compressionLevel:1}).toBuffer(),no=String(i).padStart(2,'0');
 await sharp(big).webp({quality:74,alphaQuality:80}).toFile(out+`pages/${no}.webp`);await sharp(big).resize(260).webp({quality:70,alphaQuality:80}).toFile(out+`pages/${no}-s.webp`);}
