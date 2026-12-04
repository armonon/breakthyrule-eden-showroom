'use strict';
// The one description of the open world that the page, its worker and the server all build the generator from.
// Change it here and nowhere else: if the two sides disagree, players walk through things the server thinks are solid.
(function(root){
// The hand-made middle: the night district, its road and the pyramid at the end of it. Flat at height 0.
const CORE={minX:-104,maxX:128,minZ:-176,maxZ:-12,level:0,blend:140,keep:26};
// Fruit Life Studios: the film lot just south of the district's doorway, flat and kept clear like the district.
const STUDIO={minX:-78,maxX:118,minZ:44,maxZ:236,level:0,blend:90,keep:20};
root.openWorldOptions=(layout,seed=7)=>({seed:seed|0,core:{...CORE},flats:[{...STUDIO}],landmarks:layout.landmarks.map(({w,d,h})=>({w,d,h}))});
root.openWorldCore=CORE;
root.openWorldStudio=STUDIO;
})(typeof window==='object'?window:globalThis);
