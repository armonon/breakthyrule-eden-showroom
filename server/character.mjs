import fs from 'node:fs';
import crypto from 'node:crypto';
import {normalizeItem} from '../labkit/pricing.mjs';
// Version 1: the Rocketbox-era appearance (character-schema.json), still accepted and rendered unchanged.
const schema=JSON.parse(fs.readFileSync(new URL('../character-schema.json',import.meta.url),'utf8'));
const keys=new Set(['version',...Object.keys(schema.numbers),...Object.keys(schema.colors),...Object.keys(schema.choices)]);
// Version 2: an editable ara3d recipe plus a store outfit (character-schema-v2.json, character-recipe.js).
const schemaV2=JSON.parse(fs.readFileSync(new URL('../character-schema-v2.json',import.meta.url),'utf8'));
await import('../character-recipe.js');
const Recipe=globalThis.BTRCharacterRecipe;
const V2_KEYS=new Set(['version','family','id','name','generator','rig','appearance','outfit','metrics','visibility','savedAt','likeness','legacy']);
const SLOTS=new Set(Object.keys(schemaV2.wardrobeSlots));
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)&&[null,Object.prototype].includes(Object.getPrototypeOf(v));
function fail(message='Save a valid character in Eden before entering a private expedition.'){const error=new Error(message);error.status=400;throw error;}
function normalizeV1(value){
 if(value.version!==schema.version||Object.keys(value).some(k=>!keys.has(k)))fail();
 const result={version:schema.version},get=(key,s)=>Object.hasOwn(value,key)?value[key]:s.default;
 for(const [key,s] of Object.entries(schema.numbers)){const n=get(key,s);if(typeof n!=='number'||!Number.isFinite(n)||n<s.min||n>s.max)fail();result[key]=n;}
 for(const [key,s] of Object.entries(schema.colors)){const color=get(key,s);if(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))fail();result[key]=color.toLowerCase();}
 for(const [key,s] of Object.entries(schema.choices)){const choice=get(key,s);if(typeof choice!=='string'||!Object.hasOwn(s.options,choice))fail();result[key]=choice;}
 return result;
}
// Outfit items are validated by the store's own normaliser (labkit/pricing.mjs), the rules checkout uses. Private
// uploads are never part of a public character, and only the product's own artwork or the studio's choice is kept.
function normalizeOutfit(outfit){
 if(outfit==null)return {items:[]};
 if(!plain(outfit)||Object.keys(outfit).some(k=>k!=='items')||!Array.isArray(outfit.items)||outfit.items.length>6)fail('That outfit is not valid.');
 const seen=new Set(),items=[];
 for(const it of outfit.items){
  if(!plain(it)||Object.keys(it).some(k=>!['slot','config'].includes(k))||!SLOTS.has(it.slot)||seen.has(it.slot))fail('That outfit is not valid.');
  seen.add(it.slot);
  const raw=plain(it.config)?{...it.config,uploads:[]}:null;
  if(raw?.product==='garment'&&!['product-design','artists-choice'].includes(raw.artwork))fail('Saved outfits keep a design’s own artwork or the studio’s choice.');
  const n=normalizeItem(raw,{artworkPool:[]});if(!n.ok)fail('That outfit item is no longer available: '+n.errors.join(' '));
  items.push({slot:it.slot,config:n.item});
 }
 return {items};
}
function normalizeV2(value){
 if(Object.keys(value).some(k=>!V2_KEYS.has(k))||value.family!==schemaV2.family)fail();
 const g=value.generator;
 if(!plain(g)||g.name!==schemaV2.generator.name||g.commit!==schemaV2.generator.commit||g.data!==schemaV2.generator.data||value.rig!==schemaV2.rig)fail('This character was made with an unsupported generator version.');
 let appearance;try{appearance=Recipe.validate(schemaV2,value.appearance);}catch(e){fail(e.message);}
 const id=typeof value.id==='string'&&/^chr_[a-z0-9]{8,32}$/.test(value.id)?value.id:fail();
 const name=value.name==null?'':typeof value.name==='string'?value.name.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,40):fail();
 const h=value.metrics?.heightCm;
 if(!plain(value.metrics)||Object.keys(value.metrics).some(k=>k!=='heightCm')||typeof h!=='number'||!Number.isFinite(h)||h<140||h>215)fail();
 const visibility=value.visibility==='private'?'private':'public';
 const savedAt=value.savedAt==null?null:typeof value.savedAt==='string'&&!Number.isNaN(Date.parse(value.savedAt))&&value.savedAt.length<40?value.savedAt:fail();
 // A likeness reference names a local job result; photos and meshes are never stored in the character.
 const likeness=value.likeness==null?null:plain(value.likeness)&&/^lk_[a-z0-9]{8,32}$/.test(value.likeness.id||'')&&['applied','refined'].includes(value.likeness.state)?{id:value.likeness.id,state:value.likeness.state}:fail();
 // The previous version-1 appearance, kept when a legacy character is converted, so it can be restored.
 const legacy=value.legacy==null?null:plain(value.legacy)?normalizeV1(value.legacy):fail();
 const result={version:2,family:schemaV2.family,id,name,generator:{...schemaV2.generator},rig:schemaV2.rig,appearance,outfit:normalizeOutfit(value.outfit),metrics:{heightCm:Math.round(h*10)/10},visibility,savedAt,likeness,legacy};
 if(JSON.stringify(result).length>schemaV2.maxBytes)fail('This character is too large to save.');
 return result;
}
export function normalizeCharacter(value){
 if(!plain(value))fail();
 if(value.version===2)return normalizeV2(value);
 return normalizeV1(value);
}
// The body the shared simulation and server physics use. Version 2 bodies map onto the existing rig envelope (height,
// mass, proportions) instead of changing collision or reach: movement stays exactly as tuned.
export function physicalAppearance(value){
 const c=normalizeCharacter(value);return c.version===1?c:normalizeV1(Recipe.envelope(c));
}
export function characterRevision(character){return crypto.createHash('sha256').update(JSON.stringify(normalizeCharacter(character))).digest('hex');}
