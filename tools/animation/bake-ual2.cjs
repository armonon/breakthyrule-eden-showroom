// Adds clips from Quaternius' Universal Animation Library 2, Standard (CC0, quaternius.com) to the shared library
// (assets/anim/clips.json) without rebaking the rest. The GLB stays in the git-ignored .anim-work/packs/ual2; only the
// baked clips are committed. They get their own source space ('ual2', the same bone map as 'ual'), so the rest
// directions of the clips bake-clips.cjs made are left as they are.
//
// node tools/animation/bake-ual2.cjs
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const ROOT=path.join(__dirname,'../..'),OUT=path.join(ROOT,'assets/anim/clips.json');
const GLB=path.join(ROOT,'.anim-work/packs/ual2/Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb');
const THREE=path.join(ROOT,'.anim-work/node_modules/three'),importFile=f=>import(pathToFileURL(f).href);
// [id, clip in the GLB, loop]
const CLIPS=[['zScratch','Zombie_Scratch',false]];
(async()=>{
 if(!fs.existsSync(GLB))throw Error('Missing source: '+GLB);
 const T=await importFile(path.join(THREE,'build/three.module.js'));
 const {GLTFLoader}=await importFile(path.join(THREE,'examples/jsm/loaders/GLTFLoader.js'));
 const {createBaker}=await importFile(path.join(__dirname,'bake-core.mjs'));
 const {mergeLibrary}=await importFile(path.join(__dirname,'mixamo-postprocess.mjs'));
 let cached=null;
 const load=async()=>cached??=await new Promise((resolve,reject)=>{const b=fs.readFileSync(GLB);new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'',g=>{g.scene.animations=g.animations;resolve(g.scene);},reject);});
 const bake=createBaker(T,load);
 const baked=await bake(CLIPS.map(([id,clip,loop])=>({id,src:'ual2',url:GLB,clip,loop})),{},30);
 for(const [id,clip] of CLIPS)baked.clips[id]={...baked.clips[id],take:'UAL2 '+clip};
 const lib=JSON.parse(fs.readFileSync(OUT,'utf8')),merged=mergeLibrary(lib,baked);fs.writeFileSync(OUT,JSON.stringify(merged));
 const sha=require('node:crypto').createHash('sha256').update(fs.readFileSync(OUT)).digest('hex');
 const mf=path.join(ROOT,'assets/anim/mixamo-manifest.json'),m=JSON.parse(fs.readFileSync(mf,'utf8'));m.runtimeSha256=sha;fs.writeFileSync(mf,JSON.stringify(m,null,2)+'\n');
 const cf=path.join(ROOT,'assets/anim/CREDITS.txt');fs.writeFileSync(cf,fs.readFileSync(cf,'utf8').replace(/animation library — \d+ clips/,'animation library — '+Object.keys(merged.clips).length+' clips').replace(/Runtime clips\.json SHA-256: [a-f0-9]+/,'Runtime clips.json SHA-256: '+sha));
 for(const [id] of CLIPS){const c=merged.clips[id];console.log(id,c.duration+'s',c.n+' frames');}
 console.log('library',Object.keys(merged.clips).length,'clips,',(fs.statSync(OUT).size/1e6).toFixed(2),'MB');
})().catch(e=>{console.error('UAL2 bake failed:',e.stack||e.message);process.exitCode=1;});
