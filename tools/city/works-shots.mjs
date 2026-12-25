// Pictures of what Nu Apple's residents build, each alone under the city's night light, in seconds instead of a full load:
//   node tools/city/works-shots.mjs <http://localhost:8080> <out> [--phone] [--only=house0,garden] [--day] [--close]
import fs from 'node:fs';import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');
const [,,url,out,...opt]=process.argv,phone=opt.includes('--phone'),only=(opt.find(o=>o.startsWith('--only='))||'').slice(7).split(',').filter(Boolean);fs.mkdirSync(out,{recursive:true});
const T=n=>({day:1000,t1:1,...n}),VIEWS={// [work, camera offset from the lot's middle in its own frame (door side +z), look offset]
 house0:[T({site:'eastgate',kind:'townhouse',style:0,level:2,name:'Hobb House'}),[5.5,2,11.5],[0,3.6,0]],
 house1:[T({site:'southwest',kind:'townhouse',style:1,level:3,name:'Vance House'}),[-6,2,13],[0,5,0]],
 house3:[T({site:'southyard',kind:'townhouse',style:3,level:1,name:'Quill House'}),[4,1.8,8.5],[0,2.2,0]],
 door:[T({site:'eastgate',kind:'townhouse',style:0,level:2,name:'Hobb House'}),[-.6,1.7,7.4],[-.4,1.9,3]],
 stairs:[T({site:'eastgate',kind:'townhouse',style:2,level:3,name:'Hobb House'}),[10,2,6],[2,5,0]],
 roof:[T({site:'eastgate',kind:'townhouse',style:0,level:2,name:'Hobb House'}),[5,11,8],[0,7,0]],
 rising:[T({site:'eastgate',kind:'townhouse',style:4,level:2,name:'Marsh House',t0:0,t1:2}),[6,2,12],[0,3.2,0],1.0],
 club0:[T({site:'southyard',kind:'clubhouse',style:0,level:1,name:"the Lanterns' clubhouse",who:'lanterns'}),[3.5,1.8,8.5],[0,2.8,0]],
 club1:[T({site:'southwest',kind:'clubhouse',style:1,level:2,name:"the Half Moons' clubhouse",who:'halfmoons'}),[-4,2,11],[0,3.8,0]],
 shrine:[T({site:'southcourt',kind:'shrine',style:0,name:'Shrine of the quiet order'}),[3.6,1.8,6.4],[0,2.1,0]],
 shrine2:[T({site:'southcourt',kind:'shrine',style:1,name:'Shrine'}),[.6,1.7,3.6],[0,1.6,-.6]],
 band:[T({site:'southcourt',kind:'bandstand',style:0,name:"Ada's bandstand"}),[4,1.8,7],[0,2.4,0]],
 fruit:[T({site:'schoolfront',kind:'stall',style:0,name:"Quill's fruit stall"}),[1.6,1.7,4],[0,1.4,0]],
 flowers:[T({site:'schoolfront',kind:'stall',style:1,name:"Moss's flower stall"}),[-1.4,1.7,3.6],[0,1.3,0]],
 books:[T({site:'schoolfront',kind:'stall',style:2,name:"Grey's book stall"}),[1,1.7,3],[0,1.4,0]],
 lamps:[T({site:'schoolfront',kind:'stall',style:3,name:"Odd's lamp stall"}),[-1.2,1.7,3.4],[0,1.4,0]],
 tram:[T({site:'schoolfront',kind:'tramstop',style:0,name:'Tram stop'}),[3,1.7,5],[0,1.6,0]],
 fund:[T({site:'eastgate',kind:'townhouse',style:2,level:2,name:'Hobb House',gift:'Finch',t0:0,t1:2}),[5.1,1.7,7.1],[3.2,1.1,3.6],1.1],
 fund2:[T({site:'eastgate',kind:'townhouse',style:0,level:2,name:'Hobb House'}),[5.6,1.7,8.6],[1.6,1.9,2]],
 fund3:[T({site:'schoolfront',kind:'stall',style:0,name:"Quill's fruit stall",gift:'a stranger'}),[3.4,1.6,4.2],[.8,1.1,.6]],
 fund4:[T({site:'southcourt',kind:'bandstand',style:0,name:"Ada's bandstand",gift:'Finch',t0:0,t1:2}),[5,1.8,7.4],[.8,1.3,1],1.2],
 fund5:[T({site:'hotelroof',kind:'garden',style:0,level:1,name:"Iris's roof garden",gift:'Finch'}),[4.6,1.8,6.2],[2.6,1,2]],
 fund6:[T({site:'templeside',kind:'shrine',style:0,name:'Shrine',gift:'Finch'}),[4,1.7,6.6],[1.4,1.2,1]],
 garden:[T({site:'hotelroof',kind:'garden',style:0,level:1,name:"Iris's roof garden"}),[4.6,2.2,6],[0,1.1,0]],
 garden2:[T({site:'palaceroof',kind:'garden',style:1,level:2,name:"Ned's roof garden"}),[-3,1.9,5.4],[.6,1.2,0]],
 gardenback:[T({site:'palaceroof',kind:'garden',style:1,level:1,name:"Ned's roof garden"}),[-1,2,-6.4],[0,1.2,0]],
 garden3:[T({site:'gateroof',kind:'garden',style:4,level:2,name:"Ola's roof garden"}),[2,1.8,3.6],[0,1.2,0]]};
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:phone?{width:750,height:420}:{width:1000,height:640}});p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|404/.test(m.text())&&console.log(m.text().slice(0,900)));
await p.route('**/works-view',r=>r.fulfill({contentType:'text/html',body:`<body style="margin:0;background:#000"><link rel=stylesheet href=/game-type.css><span style="font-family:'Jersey 15'">.</span>`}));await p.goto(url+'/works-view');
for(const s of ['assets/three.min.js','matrix-world.js','nu-apple-works.js','nu-apple-models.js','nu-apple-build.js'])await p.addScriptTag({url:'/'+s});
await p.evaluate(async phone=>{await document.fonts.load('40px "Jersey 15"').catch(()=>{});const T=THREE,r=window.R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(innerWidth,innerHeight);r.toneMapping=T.AgXToneMapping;r.toneMappingExposure=1.9;r.shadowMap.enabled=true;document.body.append(r.domElement);
 const s=window.SC=new T.Scene();s.background=new T.Color(0x10151d);s.add(new T.HemisphereLight(0x8fa4c4,0x4a3d30,1.3));const m=window.MOON=new T.DirectionalLight(0xbdd0ff,2);m.castShadow=true;m.shadow.mapSize.set(2048,2048);Object.assign(m.shadow.camera,{left:-16,right:16,top:16,bottom:-16,far:80});m.shadow.normalBias=.04;s.add(m,m.target);
 const root=new T.Group();s.add(root);const g=new T.Mesh(new T.PlaneGeometry(300,300).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x4d4a45,roughness:.95}));g.receiveShadow=true;root.add(g);
 window.B=createNuAppleBuild({T,district:{root,walls:[],surfaces:[]},mobile:phone});B.group.parent.updateMatrixWorld(true);window.C=new T.PerspectiveCamera(56,innerWidth/innerHeight,.05,300);await new Promise(f=>setTimeout(f,900));},phone);
for(const [k,[w,cam,look,day]] of Object.entries(VIEWS)){if(only.length&&!only.includes(k))continue;
 const info=await p.evaluate(async([w,cam,look,day,phone,bright])=>{const t=performance.now(),s=NuAppleWorks.site(w.site);if(!s)return 'no site '+w.site;const n=await B.show([w],day);if(!n)return 'refused';const ms=performance.now()-t,at=o=>{const c=Math.cos(s.face),q=Math.sin(s.face);return new THREE.Vector3(s.x+o[0]*c+o[2]*q,(s.y||0)+o[1],s.z-o[0]*q+o[2]*c);};
  C.position.copy(at(cam));const l=at(look);C.lookAt(l);MOON.target.position.copy(l);const c=at([6,14,12]);MOON.position.copy(c);if(bright){MOON.intensity=4;SC.children[0].intensity=2.4;}edenMatrix.update(20,1);for(let i=0;i<3;i++){R.render(SC,C);await new Promise(f=>setTimeout(f,i?60:400));}R.render(SC,C);const q=B.inspect();return `${Math.round(ms)} ms, ${q.triangles} triangles, ${q.draws} draws, ${q.walls} walls, ${q.surfaces} surfaces`;},[w,cam,look,day??1000,phone,opt.includes('--day')]);
 console.log(k,info);await p.screenshot({path:`${out}/${k}.png`});}
await b.close();
