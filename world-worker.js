'use strict';
// Background thread for the endless world: generates a chunk and builds its vertex arrays off the page's thread,
// so walking into new land never holds up a frame. The page sends {init} once, then {id,cx,cz,edits} per chunk.
importScripts('/world-chunks.js','/world-mesh.js');
let gen=null;
onmessage=e=>{
 const m=e.data;
 if(m.init){gen=createWorldGenerator(m.init);return;}
 const t=performance.now(),mesh=buildWorldChunkMesh(gen,gen.chunk(m.cx,m.cz,m.edits||null));mesh.id=m.id;mesh.ms=performance.now()-t;
 postMessage(mesh,worldChunkTransfer(mesh));
};
