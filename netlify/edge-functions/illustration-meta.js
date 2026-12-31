import {illustrations} from '../edge-lib/illustrations.mjs';
const site='https://breakthyrule.com';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function rewrite(html,id) {
  const pic=illustrations.get(id);
  if(!pic) return html;
  const {caption,author,year,title,subject,poster,src,original}=pic;
  const url=site+pic.url;
  const heading=caption+' ('+year+') | Break Thy Rule';
  const description=caption+' — '+title+' ('+year+'), '+author+'. View the illustration and read the source book in the Break Thy Rule archive.';
  const schema={'@context':'https://schema.org','@type':'ImageObject',name:caption,description,url,
    contentUrl:site+src,thumbnailUrl:site+poster,genre:subject,isPartOf:{'@type':'Book',name:title,author,datePublished:String(year),url:original}};
  const meta={'og:type':'website','og:site_name':'Break Thy Rule','og:title':heading,'og:url':url,'og:description':description,
    'og:image':site+poster,'og:image:alt':caption,'twitter:card':'summary_large_image','twitter:title':heading,'twitter:description':description,'twitter:image':site+poster,'twitter:image:alt':caption};
  const tags=Object.entries(meta).map(([k,v])=>'<meta '+(k.startsWith('og:')?'property':'name')+'="'+k+'" content="'+esc(v)+'">').join('\n');
  const head='<title>'+esc(heading)+'</title><link rel="canonical" href="'+esc(url)+'"><meta name="description" content="'+esc(description)+'">'+tags+
    '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>';
  const fallback='<noscript><figure><a href="'+esc(original)+'"><img style="max-width:100%" src="'+esc(src)+'" alt="'+esc(caption)+'"></a><figcaption>'+esc(description)+' <a href="'+esc(original)+'">Read the book</a></figcaption></figure></noscript>';
  return html.replace(/<link rel="canonical"[^>]+>|<meta (?:property="og:|name="(?:twitter:|description"))[^>]*>/g,'')
    .replace(/<title>[^<]*<\/title>/,()=>head).replace(/<body[^>]*>/,tag=>tag+fallback);
}
export default async function(request,context) {
  const id=new URL(request.url).searchParams.get('picture');
  const res=await context.next();
  if(!illustrations.has(id)||res.status!==200||!res.headers.get('content-type')?.includes('text/html'))return res;
  const headers=new Headers(res.headers);
  for(const key of ['content-length','etag','content-encoding'])headers.delete(key);
  headers.set('cache-control','public, max-age=0, must-revalidate');
  return new Response(rewrite(await res.text(),id),{headers});
}
export const config={path:['/archive','/archive.html'],onError:'bypass'};
