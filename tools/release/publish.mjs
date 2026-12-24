#!/usr/bin/env node
// Put what visitors may load, and nothing else, into dist/: the folder Netlify publishes (netlify.toml). The server's
// code, the tools, the notes and the agents' instructions stay out of it, so no spelling of an address can open them
// (blocking them by name did not work: Netlify matched /SERVER/… to the file but not to the rule).
// Runs last in the Netlify build. Files are hard links, so the copy costs no disk. `--dry-run` only counts.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const PRIVATE_FOLDERS=new Set(['server','tools','docs','netlify','node_modules','reports','research_notes','sound-library','dist','data']);
const PRIVATE_FILES=new Set(['netlify.toml','package.json','package-lock.json','dockerfile','fly.toml','docker-compose.yml','deno.lock']);
const PRIVATE_KINDS=/(?:\.test\.m?js|\.(?:py|pyc|sh|command|blend1?|log|bak|orig|patch|tmp|pem|key|env))$/;
// name: the path from the root of the repository, with forward slashes.
export function isPublic(name){
  const parts=name.toLowerCase().split('/');
  if(parts.some(p=>p.startsWith('.')&&p!=='.well-known'))return false;
  if(PRIVATE_FOLDERS.has(parts[0])&&parts.length>1)return false;
  if(parts.length===1&&(PRIVATE_FILES.has(parts[0])||parts[0].endsWith('.md')))return false;
  if(parts.includes('node_modules')||parts.includes('__pycache__'))return false;
  return !PRIVATE_KINDS.test(parts.at(-1));
}
export function publish(root,{out=path.join(root,'dist'),dry=false}={}){
  let files=0;const left=[];
  if(!dry){fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);}
  (function walk(dir){
    for(const entry of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){
      const name=dir?dir+'/'+entry.name:entry.name;
      if(entry.isDirectory()){if(isPublic(name+'/x'))walk(name);else if(!dir)left.push(name+'/');continue;}
      if(!entry.isFile())continue; // no symbolic links: one could point outside the site
      if(!isPublic(name)){if(!dir)left.push(name);continue;}
      files++;if(dry)continue;
      const to=path.join(out,name);fs.mkdirSync(path.dirname(to),{recursive:true});
      try{fs.linkSync(path.join(root,name),to);}catch{fs.copyFileSync(path.join(root,name),to);}
    }
  })('');
  return {files,left};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=path.resolve(fileURLToPath(new URL('../../',import.meta.url))),dry=process.argv.includes('--dry-run');
  const {files,left}=publish(root,{dry}),out=path.join(root,'dist');
  // Everything the release check found the pages loading has to be there, and nothing private may be.
  if(!dry){
    const listed=JSON.parse(fs.readFileSync(path.join(root,'game-release.json'),'utf8')),names=new Set();
    (function find(v){if(Array.isArray(v))v.forEach(find);else if(v&&typeof v==='object'){if(typeof v.path==='string')names.add(v.path);Object.values(v).forEach(find);}})(listed);
    const needs=['index.html','showroom.html','lab.html','archive.html','product.html','404.html','_redirects','_headers',...[...names].filter(n=>isPublic(n))];
    const missing=needs.filter(n=>!fs.existsSync(path.join(out,n)));
    if(missing.length){console.error('Not published, files are missing: '+missing.slice(0,10).join(', '));process.exit(1);}
    const odd=[...names].filter(n=>!isPublic(n));if(odd.length)console.log('Listed by the release check but private: '+odd.join(', '));
  }
  console.log(`${dry?'Would publish':'Published'} ${files} files. Left out: ${left.join(', ')}`);
}
