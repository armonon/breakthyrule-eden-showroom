import {archiveFeed} from '../edge-lib/archive-store.mjs';
export default async function(request) {
  const response = await fetch(new URL('/api/lab/status', request.url), {signal:AbortSignal.timeout(8000)});
  if (!response.ok) return new Response('Inventory temporarily unavailable',{status:503});
  return new Response(archiveFeed(await response.json()),{headers:{'content-type':'application/xml; charset=utf-8','cache-control':'public, max-age=300'}});
}
export const config = {path:'/archive-01-shopping.xml'};
