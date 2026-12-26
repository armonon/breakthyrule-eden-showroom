// A still of every garment remade in 3D (site/recreations.mjs), for the wall of shirts (site/garment-wall-shape.mjs): images/remade/<id>.webp,
// cut out, 600x680. Needs Playwright and python3 with Pillow, about two minutes in software GL, so tools/ship.sh does not run it. Run it after a
// piece, a body or the cloth changes, then node tools/site/build-garment-wall.mjs.   node tools/site/build-remade-stills.cjs [id...]
// --versions [slug...]: the shop's tee, hoodie and crewneck versions of every design (the boxes on a product page, site/product-studio.mjs):
// images/remade/<id>--<kind>.webp (and --own for a long-sleeve design), in the cloth colour the page opens in. Run it when a shop garment gains a `remade` piece or a print changes.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),versions=process.argv.includes('--versions'),only=process.argv.slice(2).filter(a=>a!=='--versions'),out=path.join(root,'images/remade'),tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'remade-'));
const kinds={'.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.wasm':'application/wasm'};
const page0='<body style="margin:0;background:transparent"><div id=v style="width:600px;height:680px"></div><style>canvas{width:100%;height:100%}</style><script src="/assets/three.min.js"></script><script src="/asset-loader.js"></script><script src="/site/gpu.js"></script><script src="/site/garment-stage.js"></script>';
const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'){r.setHeader('content-type','text/html');return r.end(page0);}const f=path.join(root,u);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){r.statusCode=404;return r.end();}r.setHeader('content-type',kinds[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f));});
server.listen(0,'127.0.0.1',async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
 const items=JSON.parse(fs.readFileSync(path.join(root,'site/data/recreations.json'))).items;let queue=items.map(i=>i.id).filter(i=>!only.length||only.includes(i));
 if(versions){const designs=(await import(path.join(root,'labkit/product-options.mjs'))).PRODUCT_DESIGNS;global.window={};require(path.join(root,'garment-catalog.js'));const FAMILY={tee:'tee','tee-boxy':'tee',hood:'hoodie','hood-up':'hoodie',crew:'crewneck'};queue=[];
  for(const g of window.showroomCollection){const piece=items.find(i=>i.id===g.remade);if(!piece||(only.length&&!only.includes(g.slug)))continue;const d=designs[g.slug];if(!d)continue;for(const kind of [...(d.garment==='longsleeve'?['own']:[]),'tee','hoodie','crewneck'])queue.push(piece.id+'--'+kind+'--'+d.defaultColor);}}
 await Promise.all([0,1,2,3].map(async()=>{const p=await b.newPage({viewport:{width:600,height:680},deviceScaleFactor:2});p.on('pageerror',e=>console.error(e.message));await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.evaluate(async()=>{const M=window.M=await import('/site/recreations.mjs');window.view=createGarmentViewer(document.getElementById('v'),M.LOOK);window.wear=M.createWearer(view);view.setAuto(false);window.list=await M.recreations();});
  while(queue.length){const id=queue.shift(),colour=id.split('--')[2];await p.evaluate(async id=>{const [own,kind,colour]=id.split('--'),i=await M.version(list.find(x=>x.id===own),kind);await wear.show(i);if(colour)wear.tint(colour);view.setZoom(wear.zoom(600,680));view.view(i.front?'front':'back');},id);await p.waitForTimeout(colour?1500:900);await p.screenshot({path:path.join(tmp,id.split('--').slice(0,2).join('--')+'.png'),omitBackground:true});}}));
 fs.mkdirSync(out,{recursive:true});
 console.log(execFileSync('python3',['-c',`import sys,glob,os
from PIL import Image
for f in glob.glob(sys.argv[1]+'/*.png'):
  im=Image.open(f).convert('RGBA');a=im.getchannel('A').point(lambda v:0 if v<215 else v);im.putalpha(a);b=im.getbbox();c=im.crop(b);k=min(1160/c.width,1320/c.height);c=c.resize((round(c.width*k/2),round(c.height*k/2)),Image.LANCZOS)
  W=Image.new('RGBA',(600,680));W.alpha_composite(c,((600-c.width)//2,(680-c.height)//2));W.save(sys.argv[2]+'/'+os.path.basename(f)[:-4]+'.webp',quality=86,method=6)
print(len(glob.glob(sys.argv[1]+'/*.png')),'stills')`,tmp,out]).toString().trim());
}finally{await b.close();server.close();fs.rmSync(tmp,{recursive:true});}});
