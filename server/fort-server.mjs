// Stand-alone fort server: serves this checkout and the fort API on one port, so fort-lab.html?room=new works
// against it without touching the main game server.
//
//   node server/fort-server.mjs [--port 8797] [--host 127.0.0.1] [--data <dir>]
//
// API (same shape as the expedition one): POST /api/fort with a JSON command, POST /api/fort/events with {token}
// for a newline-delimited JSON stream. Tokens travel in request bodies, never in URLs.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createFortService} from './fort.mjs';
import {createStaticFiles,sendFile,requestUrl} from './static-files.mjs';
import {createAddressReader} from './client-address.mjs';

const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.wasm':'application/wasm','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.woff2':'font/woff2'};
export function createFortServer({root=fileURLToPath(new URL('../',import.meta.url)),service,privateDirs=[]}){
  const find=createStaticFiles({root,privateDirs}),clientIp=createAddressReader({trust:!/^(0|false|no)$/i.test(process.env.EDEN_TRUST_PROXY||''),proxies:process.env.EDEN_TRUSTED_PROXIES||''});
  const readBody=(req,max=65536)=>new Promise((resolve,reject)=>{const chunks=[];let size=0;
    req.on('data',c=>{size+=c.length;if(size>max){reject(Object.assign(Error('Request too large.'),{status:413}));req.destroy();}else chunks.push(c);});
    req.on('end',()=>resolve(Buffer.concat(chunks).toString('utf8')));req.on('error',reject);});
  const sameOrigin=req=>{const origin=req.headers.origin;if(!origin)return true;try{return new URL(origin).host===req.headers.host;}catch{return false;}};
  const json=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
  return http.createServer(async(req,res)=>{
    try{
      const url=requestUrl(req);if(!url)return json(res,400,{error:'Bad request.'});
      if(url.pathname==='/api/fort'||url.pathname==='/api/fort/events'){
        if(!sameOrigin(req))return json(res,403,{error:'Cross-site request refused.'});
        if(req.method==='GET'&&url.pathname==='/api/fort')return json(res,200,service.available());
        if(req.method!=='POST')return json(res,405,{error:'Method not allowed.'});
        let body;try{body=JSON.parse(await readBody(req));}catch(error){return json(res,error.status||400,{error:error.status?error.message:'Bad request.'});}
        if(url.pathname.endsWith('/events')){
          let opened=false;
          const unsubscribe=service.subscribe(body?.token,value=>{
            if(!opened){res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store','X-Accel-Buffering':'no'});opened=true;}
            if(res.destroyed)return;if(res.writableLength>4*1024*1024){res.destroy();return;}
            res.write(JSON.stringify(value)+'\n');},()=>res.end());
          res.on('close',unsubscribe);return;
        }
        return json(res,200,service.command(body,{ip:clientIp(req)}));
      }
      if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'Method not allowed.'});
      const found=find(url.pathname==='/'?'/fort-lab.html':url.pathname),file=found?.file;
      if(!found){res.writeHead(404);return res.end('Not found');}
      res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
      if(req.method==='HEAD')return res.end();sendFile(file,res);
    }catch(error){if(!res.headersSent)json(res,error.status||500,{error:error.status?error.message:'Server error.'});else res.destroy();if(!error.status)console.error(error);}
  });
}
if(import.meta.url===`file://${process.argv[1]}`){
  const args=Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s=>{const [k,...v]=s.trim().split(' ');return [k,v.join(' ')||'true'];}));
  const port=Number(args.port||process.env.FORT_PORT||8797),hostName=args.host||process.env.FORT_HOST||'127.0.0.1',data=args.data||process.env.FORT_DATA||path.join(os.homedir(),'.breakthyrule','fort-worlds');
  if(port===8796||port===8763){console.error('Ports 8796 and 8763 belong to the main game. Pick another.');process.exit(1);}
  const service=createFortService({storageDir:data}),server=createFortServer({service,privateDirs:[data]});
  const timer=setInterval(()=>{try{service.tick();}catch(error){console.error('Fort tick failed:',error.message);}},100);
  server.listen(port,hostName,()=>console.log(`Fort server: http://${hostName}:${port}/fort-lab.html?room=new  (worlds saved in ${data})`));
  const stop=()=>{clearInterval(timer);try{service.close();}catch(error){console.error(error.message);}server.close();server.closeAllConnections?.();process.exit(0);};
  process.on('SIGINT',stop);process.on('SIGTERM',stop);
}
