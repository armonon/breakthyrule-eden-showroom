'use strict';
// Shows a garment's first photograph as soon as the catalog has run, instead of after three.js (0.9 MB)
// and the 3D code that come before site/product.js. Same picture product.js sets later, so it is fetched
// once. Only garments from garment-catalog.js; other pieces are left to product.js.
(()=>{
 const photo=document.getElementById('photo');if(!photo||photo.getAttribute('src'))return;
 const slug=new URLSearchParams(location.search).get('item');
 const g=(window.showroomCollection||[]).find(item=>item.slug===slug);const src=g?.images?.[0];if(!src)return;
 // The same rule as showroomAssets.web(): product photographs have WebP copies in /products/web/.
 const m=/^\/(?:products\/)?([^/?]+)\.(?:png|jpe?g|webp)(\?.*)?$/i.exec(src);
 photo.fetchPriority='high';
 photo.src=m&&(src.startsWith('/products/')||src.startsWith('/logo.png'))?'/products/web/'+m[1].toLowerCase()+'.webp':src;
 photo.alt=g.imageAlt||g.name||'';
})();
