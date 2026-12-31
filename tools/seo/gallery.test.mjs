import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {catalog} from '../../site/fw27-prints.mjs';
import {esc,galleryHTML,galleryPhotos,sitemap,SITE,pages} from './build.mjs';

test('gallery includes the visible photos without restoring removed images',()=>{
 const html=galleryHTML(fs.readFileSync(new URL('../../gallery.html',import.meta.url),'utf8'));
 assert.equal(galleryHTML(html),html);
 const block=sitemap(['/gallery']);
 assert.ok(galleryPhotos.length>=162);
 for(const p of galleryPhotos){
   assert.ok(p.alt && html.includes(p.src) && fs.existsSync('.'+p.src),p.src);
   assert.ok(block.includes(SITE+p.src));
   assert.ok(!/archive-img-8369|104-img_6806|094-img_6621/.test(p.src));
 }
});
test('full clothing collection and archive image maps are not truncated',()=>{
 const path='/clothing/fall-winter-27/', block=sitemap([path]);
 for(const p of catalog()){
   assert.ok(block.includes(SITE+p.image.split('?')[0]),p.path);
   assert.ok(pages.get(path).html.includes(esc(p.path)));
 }
 const archive='/library/illustrations/';
 assert.equal(sitemap([archive]).split('<image:loc>').length-1,pages.get(archive).images.length);
});
