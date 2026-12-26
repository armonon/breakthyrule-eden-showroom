// packs each new pendant like the shop's other fast models and points asset-loader.js at it
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import {createHash} from 'node:crypto';import {weld,reorder} from '@gltf-transform/functions';import fs from 'node:fs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
let js=fs.readFileSync('asset-loader.js','utf8');
for(const {slug} of JSON.parse(fs.readFileSync('pendant-collection/catalog.json'))){const key=`/pendant-collection/models/${slug}-discovery.glb`,d=await io.read('.'+key);
 d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
 for(const a of d.getRoot().listAccessors())if(a.getComponentType()===5126){const v=a.getArray();let m=0;for(const x of v)m=Math.max(m,Math.abs(x));const st=2**(Math.ceil(Math.log2(m))-(m>.99&&m<1.01?8:15));for(let i=0;i<v.length;i++)v[i]=Math.round(v[i]/st)*st;a.setArray(v);}
 await d.transform(weld(),reorder({encoder:MeshoptEncoder,target:'size'}));d.getRoot().getAsset().extras={btrPacked:1};const b=await io.writeBinary(d),n=createHash('sha1').update(b).digest('hex')+'.glb',re=new RegExp(`("${key}":")/fast-models/([0-9a-f]+\\.glb)`),old=js.match(re)[2];
 fs.writeFileSync('fast-models/'+n,b);js=js.replace(re,`$1/fast-models/${n}`);if(old!==n&&!js.includes(old))fs.unlinkSync('fast-models/'+old);console.log(slug,b.length>>10,'KB');}
fs.writeFileSync('asset-loader.js',js);
