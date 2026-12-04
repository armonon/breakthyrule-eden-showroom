#!/usr/bin/env node
// Builds sound-library/ (git-ignored): every generated and recorded sound, copied into folders by kind so they can
// be browsed and auditioned in Finder. The game does not read this folder; it is rebuilt from assets/audio each run.
//   node tools/audio/build-library.mjs
import {readFile,mkdir,copyFile,rm,readdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),OUT=path.join(ROOT,'sound-library');
const KINDS=[
 ['09 Vintage 80s',/^vice-/],
 ['01 Weapons',/^(pistol|smg|rifle|pump|sniper|rocket|explosion|reload|silenced|minigun|grenade|c4|bullet|ricochet|shell|weapon|casing|near-miss)/],
 ['02 Footsteps and movement',/^(step|land|slide|cloth|jump|climb|wall-run|roll|ladder|rope|swim)/],
 ['03 Voices - grunts, pain, screams',/^(grunt|pain|death|scream|breath|laugh|cheer|gasp|cough|choke|heartbeat|voice-)/],
 ['04 Enemies and creatures',/^(zombie|order|agent|watcher|demon|ghost|cult|crow|wolf|dog)/],
 ['05 Melee and impacts',/^(whoosh|punch|axe|block|body|tackle|blood|knife|sword|bone|neck|kick|head|kill|stone|wood|metal|dirt|glass|door-smash)/],
 ['06 World and ambience',/^(amb-|thunder|wind|water|fire|electric|rock|building|door|gate|lock|elevator|car|helicopter|siren|alarm|church|supply|holy|jump-scare)/],
 ['07 Building',/^build-/],
 ['08 Interface, rewards and crowd',/./]
];
const kindOf=name=>KINDS.find(([,re])=>re.test(name))[0];
await rm(OUT,{recursive:true,force:true});
let count=0;const index=[];
async function put(from,folder,name){await mkdir(path.join(OUT,folder),{recursive:true});await copyFile(from,path.join(OUT,folder,name));count++;}
// Generated effects, then the recorded CC0 set.
for(const [dir,label] of [['assets/audio/sfx',''],['assets/audio/combat',' (recorded)']]){
 for(const f of (await readdir(path.join(ROOT,dir))).filter(f=>/\.(mp3|m4a)$/.test(f)).sort())await put(path.join(ROOT,dir,f),kindOf(f)+label,f);
}
// Announcer takes, named by what is said.
const script=JSON.parse(await readFile(path.join(ROOT,'assets/audio/announcer/lines.json'),'utf8')),manifest=JSON.parse(await readFile(path.join(ROOT,'assets/audio/announcer/manifest.json'),'utf8'));
const FOLDER={eden:'10 Announcer - Eden narrator',hype:'11 Announcer - kill calls',broadcast:'12 Announcer - broadcast'};
for(const [id,files] of Object.entries(manifest.files||{})){const line=script.lines[id];if(!line)continue;
 for(let i=0;i<files.length;i++){const text=(line.t[i]||'').replace(/[^\w' !,.-]/g,'').replace(/[.!,]+$/,'').slice(0,60).trim();await put(path.join(ROOT,'assets/audio/announcer',files[i]),FOLDER[line.v]||'13 Announcer',`${id} ${i+1} - ${text}.mp3`);index.push(`${line.v}\t${id}\t${line.t[i]}`);}}
await writeFile(path.join(OUT,'ANNOUNCER LINES.txt'),index.join('\n')+'\n');
console.log(`sound-library: ${count} files`);
