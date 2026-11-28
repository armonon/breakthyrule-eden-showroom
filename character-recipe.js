'use strict';
// BreakThyRule character recipe v2 (ara3d family): stable keys from character-schema-v2.json, defaults, presets,
// validation and the mapping onto ara3d's parameters. Shared by the creator, the game bridge and node tests.
(function(root){
 const ancestry=['african','asian','caucasian'];
 const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
 function yearsToAge(y){y=clamp(y,11,90);return y<25?.1875+(y-11)/14*.3125:.5+(y-25)/65*.5;}
 function defaults(schema){const a={};for(const [k,s] of Object.entries(schema.numbers))a[k]=s.default;for(const [k,s] of Object.entries(schema.choices))a[k]=s.default;for(const [k,s] of Object.entries(schema.colors))a[k]=s.default;return a;}
 // Strong starting characters spanning the supported range of stature, shoulders, waist and hips.
 const PRESETS={
  Ezra:{sex:1,ageYears:29,height:.52,weight:.48,muscle:.62,shoulders:.25,waist:-.1,hips:-.1,african:.85,asian:.05,caucasian:.1,jawWidth:.25,cheekbones:.2,noseWidth:.2,upperLip:.15,lowerLip:.2,hair:'short01',hairColor:'#0f0d0c',facialHair:'short_beard',beardColor:'#0f0d0c',eyes:'darkbrown',eyebrows:'eyebrow005'},
  Mara:{sex:0,ageYears:26,height:.5,weight:.42,muscle:.45,bust:.45,shoulders:-.15,waist:-.3,hips:.35,african:.1,asian:.1,caucasian:.8,eyeSize:.2,cheekbones:.25,noseWidth:-.25,upperLip:.25,lowerLip:.3,jawWidth:-.3,hair:'long01',hairColor:'#4a3020',eyes:'green',eyebrows:'eyebrow002',eyelashes:'eyelashes03',earrings:'small_hoops'},
  Kenji:{sex:1,ageYears:34,height:.45,weight:.4,muscle:.5,shoulders:0,waist:-.15,hips:-.15,african:.05,asian:.9,caucasian:.05,eyeFold:.3,noseBridge:-.2,cheekbones:.15,hair:'short03',hairColor:'#0f0d0c',eyes:'blackbrown',eyebrows:'eyebrow003'},
  Amara:{sex:0,ageYears:31,height:.55,weight:.55,muscle:.55,bust:.55,shoulders:0,waist:-.2,hips:.45,glutes:.35,african:.9,asian:0,caucasian:.1,noseWidth:.3,upperLip:.4,lowerLip:.45,cheekbones:.3,hair:'box_braids',hairColor:'#0f0d0c',eyes:'darkbrown',eyebrows:'eyebrow006',earrings:'big_hoops'},
  Rafael:{sex:1,ageYears:46,height:.4,weight:.72,muscle:.5,shoulders:.1,waist:.35,belly:.35,hips:.1,african:.15,asian:.1,caucasian:.75,jawWidth:.3,chinHeight:-.1,noseLength:.25,noseBridge:.35,hair:'short04',hairColor:'#4a3020',facialHair:'mustache_stubble',beardColor:'#4a3020',eyes:'brown',eyebrows:'eyebrow010'},
  Noor:{sex:.05,ageYears:22,height:.35,weight:.38,muscle:.4,bust:.4,shoulders:-.25,waist:-.25,hips:.2,african:.2,asian:.35,caucasian:.45,eyeSize:.25,eyeTilt:.15,noseWidth:-.1,noseTip:-.2,upperLip:.15,lowerLip:.2,jawWidth:-.35,chinHeight:-.1,hair:'ponytail01',hairColor:'#2a1e16',eyes:'brownlight',eyebrows:'eyebrow009'}
 };
 // Body configurations for checks across the supported range (tall/short, broad/narrow, full/lean, mixed).
 const BODY_RANGE={tall_broad:{sex:1,height:.58,weight:.7,muscle:.9,shoulders:1,waist:.2,hips:0},short_lean:{sex:0,height:.15,weight:.15,muscle:.3,shoulders:-1,waist:-.8,hips:-.4},full_soft:{sex:.5,height:.5,weight:1,muscle:.2,waist:1,belly:1,hips:1},athletic_v:{sex:1,height:.7,weight:.45,muscle:1,shoulders:1,waist:-1,hips:-.5},curvy:{sex:0,height:.55,weight:.6,muscle:.4,bust:1,waist:-.6,hips:1,glutes:1},mixed_extreme:{sex:.3,height:.56,weight:.85,muscle:.1,shoulders:-.6,waist:.7,hips:-.8,legLength:1,arms:1}};
 function validate(schema,a,{strict=true}={}){
  if(!a||typeof a!=='object'||Array.isArray(a))throw Error('Appearance must be an object.');
  const known=new Set([...Object.keys(schema.numbers),...Object.keys(schema.choices),...Object.keys(schema.colors)]);
  if(strict)for(const k of Object.keys(a))if(!known.has(k))throw Error('Unknown appearance setting: '+k);
  const out={};
  for(const [k,s] of Object.entries(schema.numbers)){const v=Object.hasOwn(a,k)?a[k]:s.default;if(typeof v!=='number'||!Number.isFinite(v)||v<s.min||v>s.max)throw Error(s.label+' is out of range.');out[k]=Math.round(v/s.step)*s.step===v?v:Number(v.toFixed(4));}
  for(const [k,s] of Object.entries(schema.choices)){const v=Object.hasOwn(a,k)?a[k]:s.default;if(typeof v!=='string'||!Object.hasOwn(s.options,v))throw Error(s.label+' has an unsupported value.');out[k]=v;}
  for(const [k,s] of Object.entries(schema.colors)){const v=Object.hasOwn(a,k)?a[k]:s.default;if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))throw Error(s.label+' must be a colour.');out[k]=v.toLowerCase();}
  return out;
 }
 // ara3d parameters for an appearance and the wearables it has on. `wear` = {top, jacket, hat, accessories:[]} ara ids.
 function toAra(schema,a,wear={}){
  const p={modifiers:{},garmentStyles:{},accessories:[...(wear.accessories||[])],outfit:'none',top:wear.top||'none',jacket:wear.jacket||'none',hat:wear.hat||'none',underwear:true,detail:wear.detail||'medium',tattoos:[]};
  const sum=ancestry.reduce((s,k)=>s+a[k],0)||1;
  for(const [k,s] of Object.entries(schema.numbers))for(const [kind,target,scale=1] of s.to){
   const v=a[k];
   if(kind==='param')p[target]=v;else if(kind==='age')p.age=yearsToAge(v);else if(kind==='ancestry')p[target]=a[target]/sum;
   else if(kind==='mod')p.modifiers[target]=clamp((p.modifiers[target]||0)+v*scale,-1,1);
  }
  // Chest: the generator's default is conical and wide-set; a firmer, rounder, slightly closer shape reads as natural.
  p.breastFirmness=.8;p.modifiers['breast/breast-point']=-.6;p.modifiers['breast/breast-dist']=-.3;
  for(const [id,v] of Object.entries(p.modifiers))if(!v)delete p.modifiers[id];
  for(const [k,s] of Object.entries(schema.choices)){if(['baseBottom','baseShoes'].includes(k))continue;p[s.to]=a[k];}
  p.bottom=a.baseBottom==='baggy_jeans'?'btr_sweatpants':a.baseBottom;p.shoes=a.baseShoes==='sheepskin_boots'?'btr_sheepskin_boots':a.baseShoes;
  // Wild hairstyles are worn pieces over a buzzed scalp (see tools/character/ara-ext/hair.ts).
  // (The stock afro is a broken shape; the built one takes its place.)
  const hairStyle=a.hair==='afro01'?'wild_afro':a.hair;
  if(/^wild_/.test(hairStyle)){const id='btr_hair_'+hairStyle.slice(5);p.hair='buzz';p.accessories.push(id);p.garmentStyles[id]={pattern:'solid',color:a.hairColor};}
  p.garmentStyles[p.bottom]={pattern:'solid',color:a.baseBottomColor};
  p.skinTint=a.skinTint;p.hairColor=a.hairColor;p.hairTint=a.hairColor;p.beardColor=a.beardColor;
  return p;
 }
 // A stable key for everything that changes the generated mesh (wearables included), for caches and revisions.
 function buildKey(params,wearables=[]){return JSON.stringify([params,wearables.map(w=>w.id+'@'+w.version).sort()]);}
 // The version-1 body a v2 character maps onto for physics, legacy fallbacks and the shared simulation (same rig
 // envelope, so collision and reach do not change). server/character.mjs uses this exact mapping.
 function envelope(c){const a=c.appearance||{},n=(k,d)=>Number.isFinite(a[k])?a[k]:d,round=(v,s)=>Math.round(v/s)*s;
  return {version:1,height:clamp(Math.round(Number.isFinite(c.metrics?.heightCm)?c.metrics.heightCm:175),145,210),weight:clamp(Math.round(48+n('weight',.5)*70+n('muscle',.55)*12),45,140),build:round(clamp(n('muscle',.55),0,1),.01),
   shoulders:round(clamp(1+n('shoulders',0)*.2,.8,1.3),.01),waist:round(clamp(1+n('waist',0)*.2+n('belly',0)*.1,.75,1.3),.01),hips:round(clamp(1+n('hips',0)*.2,.8,1.35),.01),legLength:round(clamp(1+n('legLength',0)*.06,.9,1.1),.01)};}
 const api={envelope,PRESETS,BODY_RANGE,defaults,validate,toAra,buildKey,yearsToAge};
 root.BTRCharacterRecipe=api;
})(typeof window==='object'?window:globalThis);
