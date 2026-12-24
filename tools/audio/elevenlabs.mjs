#!/usr/bin/env node
// Generates the game's voice lines and sound effects with ElevenLabs.
//
//   node tools/audio/elevenlabs.mjs voices               list the voices in your account
//   node tools/audio/elevenlabs.mjs announcer            assets/audio/announcer/lines.json -> mp3 takes + manifest.json
//   node tools/audio/elevenlabs.mjs sfx                  assets/audio/sfx/shots.json       -> mp3 takes + manifest.json
//   node tools/audio/elevenlabs.mjs all
//
//   --dry-run        say what would be generated and how many characters / seconds, spend nothing
//   --only <prefix>  only ids / groups starting with this (e.g. --only hype.  or  --only zombie)
//   --dir <folder>   announcer: another script's folder (COWNinja's narrator: assets/cowninja/narrator)
//   --bitrate <k>    of the finished mp3s (default 96k)
//   --jobs <n>       announcer: takes recorded at the same time (default 1; the plan allows 3)
//   --limit <n>      stop after n new files (try a few before the whole set)
//   --force          regenerate even where the text has not changed
//
// The key comes from ELEVENLABS_API_KEY, or from a line ELEVENLABS_API_KEY=... in .env.local (git-ignored).
// Only what changed is generated: each take's text, voice and settings are hashed into the manifest.
// With ffmpeg on the PATH each file is trimmed of silence, made mono and levelled.
import {readFile,writeFile,mkdir,rename,unlink} from 'node:fs/promises';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const API='https://api.elevenlabs.io';
const TTS_MODELS=['eleven_v4','eleven_v3','eleven_multilingual_v2'],SFX_MODELS=['eleven_text_to_sound_v3','eleven_text_to_sound_v2'];
const args=process.argv.slice(2),cmd=args.find(a=>!a.startsWith('--'))||'help';
const flag=n=>args.includes('--'+n),opt=n=>{const i=args.indexOf('--'+n);return i<0?null:args[i+1];};
const dry=flag('dry-run'),force=flag('force'),only=opt('only'),limit=+(opt('limit')||Infinity);
const hasFfmpeg=spawnSync('ffmpeg',['-version'],{stdio:'ignore'}).status===0;
let made=0;

function key(){
 if(process.env.ELEVENLABS_API_KEY)return process.env.ELEVENLABS_API_KEY.trim();
 for(const f of ['.env.local','.env']){const p=path.join(ROOT,f);if(!existsSync(p))continue;const m=readFileSync(p,'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\s]+)/m);if(m)return m[1];}
 console.error('No key. Put ELEVENLABS_API_KEY=... in .env.local (git-ignored) or export it, then run again.');process.exit(1);
}
async function call(url,{method='GET',body}={}){
 for(let attempt=0;;attempt++){
  const r=await fetch(API+url,{method,headers:{'xi-api-key':key(),...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  if(r.ok)return r;
  const text=await r.text();
  if((r.status===429||r.status>=500)&&attempt<4){await new Promise(s=>setTimeout(s,1500*(attempt+1)));continue;}
  const e=new Error(`ElevenLabs ${r.status}: ${text.slice(0,300)}`);e.status=r.status;e.body=text;throw e;
 }
}
// Try each model in turn: an account or API version that lacks the newest one falls back to the next.
async function audio(url,body,models,state){
 for(let i=state.model||0;i<models.length;i++){
  try{const r=await call(url,{method:'POST',body:{...body,model_id:models[i]}});state.model=i;return Buffer.from(await r.arrayBuffer());}
  catch(e){if(i<models.length-1&&[400,404,422].includes(e.status)&&/model/i.test(e.body||'')){console.warn(`  model ${models[i]} refused, trying ${models[i+1]}`);continue;}throw e;}
 }
}
async function voices(){
 const out=[];let token=null;
 do{const r=await (await call('/v2/voices?page_size=100'+(token?'&next_page_token='+encodeURIComponent(token):''))).json();out.push(...(r.voices||[]));token=r.has_more?r.next_page_token:null;}while(token);
 return out;
}
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0,16);
const readJson=async(p,fallback)=>{try{return JSON.parse(await readFile(p,'utf8'));}catch{return fallback;}};
// Trim silence at both ends, mono, level. Voice a little louder than effects.
function polish(file,{lufs=-16,voice=true}={}){
 if(!hasFfmpeg)return;
 const tmp=file+'.tmp.mp3',trim='silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02';
 const af=`${trim},areverse,${trim},areverse,${voice?'highpass=f=70,':''}loudnorm=I=${lufs}:TP=-1.5:LRA=11,afade=t=in:d=0.005`;
 const r=spawnSync('ffmpeg',['-y','-v','error','-i',file,'-af',af,'-ac','1','-ar','44100','-b:a',opt('bitrate')||'96k',tmp]);
 if(r.status===0)return rename(tmp,file);
 console.warn('  ffmpeg failed, keeping the raw file:',String(r.stderr).slice(0,200));return unlink(tmp).catch(()=>{});
}

async function announcer(){
 const dir=path.join(ROOT,opt('dir')||'assets/audio/announcer'),script=await readJson(path.join(dir,'lines.json')),manifest=await readJson(path.join(dir,'manifest.json'),{version:1,files:{},hashes:{}});
 manifest.files??={};manifest.hashes??={};
 let ids={};
 // A key without the voices_read permission cannot list voices: voice ids are then used as written, and the
 // ElevenLabs default voices are known by name.
 const KNOWN={brian:'nPczCjzI2devNBz1zQrb',alice:'Xb7hH8MSUJpSbSDYk0k2',adam:'pNInz6obpgDQGcFmaJgB',bill:'pqHfZKP75CvOlQylNhV4',charlotte:'XB0fDUnXU5powFPYEZXQ',sarah:'EXAVITQu4vr4xnSDxMaL',matilda:'XrExE9yKIg1WjnnlVkGx'};
 if(!dry){let all=null;try{all=await voices();}catch(e){if(!/voices_read/.test(e.body||''))throw e;console.warn('This key cannot list voices (no voices_read permission); using voice ids as written.');}
  if(!all)for(const [slot,v] of Object.entries(script.voices)){ids[slot]=KNOWN[v.voice.toLowerCase()]||(/^[A-Za-z0-9]{18,}$/.test(v.voice)?v.voice:null);if(!ids[slot]){console.error(`Voice "${v.voice}" (${slot}): give its voice id in lines.json, or use a key with the voices_read permission.`);process.exit(1);}}
  else for(const [slot,v] of Object.entries(script.voices)){const hit=all.find(x=>x.voice_id===v.voice)||all.find(x=>x.name.toLowerCase()===v.voice.toLowerCase())||all.find(x=>x.name.toLowerCase().startsWith(v.voice.toLowerCase()));
   if(!hit){console.error(`Voice "${v.voice}" (${slot}) is not in your account. Add it to My Voices on elevenlabs.io, or set another one in lines.json. You have:\n  `+all.map(x=>x.name).join('\n  '));process.exit(1);}
   ids[slot]=hit.voice_id;console.log(`${slot}: ${hit.name}`);}}
 const state={},jobs=[],save=()=>writeFile(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,1)+'\n');let chars=0,todo=0;
 for(const [id,line] of Object.entries(script.lines)){
  if(only&&!id.startsWith(only))continue;
  const v=script.voices[line.v];if(!v)throw Error(`${id}: unknown voice ${line.v}`);
  const files=[];
  for(let i=0;i<line.t.length;i++){
   const text=line.t[i],name=`${line.v}/${id}-${i}.mp3`,h=hash({text,voice:v.voice,settings:v.settings}),file=path.join(dir,name);
   if(!force&&manifest.hashes[name]===h&&existsSync(file)){files.push(name);continue;}
   if(todo>=limit){if(existsSync(file)&&manifest.hashes[name])files.push(name);continue;}
   chars+=text.length;todo++;
   if(dry){console.log(`  ${name}  "${text}"`);continue;}
   jobs.push({id,i,name,h,file,text,voice:ids[line.v],settings:v.settings});
  }
  if(!dry){if(files.length)manifest.files[id]=files;else delete manifest.files[id];}
 }
 // Recorded a few at a time; the manifest is saved after every take, so a stop part way loses nothing paid for.
 const record=async()=>{for(let j;(j=jobs.shift());){
  const buf=await audio(`/v1/text-to-speech/${j.voice}?output_format=mp3_44100_128`,{text:j.text,voice_settings:j.settings},TTS_MODELS,state);
  await mkdir(path.dirname(j.file),{recursive:true});await writeFile(j.file,buf);await polish(j.file,{lufs:-16,voice:true});
  manifest.hashes[j.name]=j.h;const list=manifest.files[j.id]||=[];list.push(j.name);list.sort((a,b)=>parseInt(a.split('-').pop())-parseInt(b.split('-').pop()));made++;console.log(`  ${j.name}`);
  await (saving=saving.then(save));}};
 let saving=Promise.resolve();
 if(!dry){await save();await Promise.all(Array.from({length:Math.max(1,Number(opt('jobs'))||1)},record));}
 console.log(dry?`announcer: ${todo} takes to generate, ${chars} characters`:`announcer: ${made} new takes (${TTS_MODELS[state.model||0]})`);
}

async function sfx(){
 const dir=path.join(ROOT,'assets/audio/sfx'),shots=await readJson(path.join(dir,'shots.json')),manifest=await readJson(path.join(dir,'manifest.json'),{version:1,groups:{},hashes:{}});
 manifest.groups??={};manifest.hashes??={};
 const state={},before=made;let seconds=0,todo=0;
 for(const [group,g] of Object.entries(shots.groups)){
  if(only&&!group.startsWith(only))continue;
  const files=[];
  for(let i=0;i<g.n;i++){
   const name=`${group}-${i}.mp3`,h=hash({text:g.text,s:g.s,p:g.p,i}),file=path.join(dir,name);
   if(!force&&manifest.hashes[name]===h&&existsSync(file)){files.push(name);continue;}
   if(made>=limit){if(existsSync(file)&&manifest.hashes[name])files.push(name);continue;}
   seconds+=g.s;todo++;
   if(dry){if(!i)console.log(`  ${group} x${g.n} (${g.s}s)  "${g.text}"`);continue;}
   const buf=await audio('/v1/sound-generation?output_format=mp3_44100_128',{text:g.text,duration_seconds:g.s,prompt_influence:g.p??.5},SFX_MODELS,state);
   await writeFile(file,buf);await polish(file,{lufs:-18,voice:false});
   manifest.hashes[name]=h;files.push(name);made++;console.log(`  ${name}`);
  }
  if(!dry){if(files.length)manifest.groups[group]=files;else delete manifest.groups[group];await writeFile(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,1)+'\n');}
 }
 console.log(dry?`sfx: ${todo} files to generate, ${seconds.toFixed(0)} seconds of audio`:`sfx: ${made-before} new files (${SFX_MODELS[state.model||0]})`);
}

if(cmd==='voices'){for(const v of await voices())console.log(`${v.name.padEnd(34)} ${v.voice_id}  ${v.category||''}  ${Object.values(v.labels||{}).join(', ')}`);}
else if(cmd==='announcer')await announcer();
else if(cmd==='sfx')await sfx();
else if(cmd==='all'){await announcer();await sfx();}
else console.log('usage: node tools/audio/elevenlabs.mjs voices | announcer | sfx | all  [--dry-run] [--only <prefix>] [--limit <n>] [--force]');
if(!hasFfmpeg&&!dry&&made)console.log('ffmpeg not found: files were kept as ElevenLabs returned them (not trimmed or levelled).');
