import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {illustrations} from '../../netlify/edge-lib/illustrations.mjs';
import {rewrite} from '../../netlify/edge-functions/illustration-meta.js';
import {sitemap,pages} from './build.mjs';
test('every archive picture has a unique canonical, book, poster and sitemap record',()=>{
 const template=fs.readFileSync(new URL('../../archive.html',import.meta.url),'utf8');
 const titles=new Set(), descriptions=new Set(), xml=sitemap(), index=pages.get('/library/illustrations/').html;
 assert.equal(rewrite(template,'unknown'),template);
 for(const p of illustrations.values()){
  const html=rewrite(template,p.id);
  assert.equal(html.match(/rel="canonical"/g).length,1);
  assert.equal(html.match(/name="description"/g).length,1);
  assert.equal(html.match(/property="og:image"/g).length,1);
  const data=JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
  assert.equal(data.isPartOf.url,p.original);
  assert.ok(data.thumbnailUrl.endsWith(p.poster));
  assert.ok(index.includes(p.url+'&amp;nosplash=1'));
  assert.ok(xml.includes('<loc>'+data.url+'</loc>'));
  titles.add(html.match(/<title>(.*?)<\/title>/)[1]);descriptions.add(data.description);
 }
 assert.ok(illustrations.size>=331);
 assert.equal(titles.size,illustrations.size);
 assert.equal(descriptions.size,illustrations.size);
});
