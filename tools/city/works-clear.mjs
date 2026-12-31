// What a work of the residents may not stand on or in: every climbing deck, practice step, plank, pipe, zip line and leaf cart
// of the district, as [name, minX, maxX, minZ, maxZ, bottom, top]. blocked(site, height) names what one would bury.
import fs from 'node:fs';import vm from 'node:vm';
const at=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8');
export function obstacles(){const c=vm.createContext({console,structuredClone,performance});c.window=c;for(const f of ['assets/night-pathfinding.js','assets/roof-heights.js','parkour-grips.js','expedition-world.js'])vm.runInContext(at(f),c,{filename:f});
 const layout=JSON.parse(at('night-layout.json')),W=c.createExpeditionWorld({layout,pathfinding:c.NightPathfinding,roofs:c.edenRoofs}),out=[],P=c.parkourGrips;
 for(const b of W.routeSurfaces)out.push([b.id,b.minX,b.maxX,b.minZ,b.maxZ,b.bottom,b.top+1.9]);
 for(const b of P.boxes)out.push(['plank',b.minX,b.maxX,b.minZ,b.maxZ,b.bottom??0,b.top+1.9]);
 for(const h of P.hay)out.push(['leaf cart',h.x-1.8,h.x+1.8,h.z-1.8,h.z+1.8,0,3]);
 for(const g of P.grips){const a=g.a||g.from||g,b=g.b||g.to||g;const n=24;for(let i=0;i<=n;i++){const t=i/n,q=k=>(a[k]??0)+((b[k]??a[k]??0)-(a[k]??0))*t,x=q('x'),z=q('z'),y=q('y');out.push([g.type||'grip',x-.6,x+.6,z-.6,z+.6,g.type==='zip'?y-2.1:0,g.type==='zip'?y+.3:Math.max(y,g.top||0,3)]);}}
 return out;}
export function blocked(s,height,list){const y=s.y||0,m=s.y?0.1:.7,x0=s.x-s.w/2-m,x1=s.x+s.w/2+m,z0=s.z-s.d/2-m,z1=s.z+s.d/2+m;return [...new Set(list.filter(o=>o[1]<x1&&o[2]>x0&&o[3]<z1&&o[4]>z0&&o[5]<y+height&&o[6]>y).map(o=>o[0]))];}
