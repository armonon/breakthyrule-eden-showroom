// A trial of the One World beside the live one: its own port and its own copy of the save, nobody else can reach it.
//   node tools/one-world/trial-server.mjs <folder with world.json> [port]   (EDEN_ONE_WORLD_PAGES=1 for the pages)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createOneWorld} from '../../server/one-world.mjs';
const ROOT=path.resolve(fileURLToPath(import.meta.url),'../../..'),dir=process.argv[2],port=+process.argv[3]||8871;if(!dir||/eden-host/.test(path.resolve(dir)))throw Error('give a folder of its own, never the live one');
process.env.EDEN_ONE_WORLD_MIND='0';const {createOneWorldMind}=await import('../../server/one-world-mind.mjs'),world=createOneWorld({dir,mind:createOneWorldMind({on:false})});
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary'},send=(res,s,b,h={})=>{res.writeHead(s,h);res.end(b);};
http.createServer(async(req,res)=>{const url=new URL(req.url,'http://x');if(await world.handle(req,res,url,{send,ip:'local'}))return;
 if(url.pathname==='/deployment.js')return send(res,200,'',{'Content-Type':TYPE['.js']});// or the page would ask the live world
 const f=path.join(ROOT,url.pathname==='/'?'one-world.html':decodeURIComponent(url.pathname));if(!f.startsWith(ROOT+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return send(res,404,'');send(res,200,fs.readFileSync(f),{'Content-Type':TYPE[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
}).listen(port,'127.0.0.1',()=>console.log('trial world on http://127.0.0.1:'+port));
