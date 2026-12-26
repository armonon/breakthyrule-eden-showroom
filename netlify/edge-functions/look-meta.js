// A shared Garment Lab design (/lab?remix=ID): its own picture in link previews, and kept out of search. The id is
// checked, so nothing a visitor typed reaches the page. Any error leaves the page as it was.
export const rewrite = (html, id) => {
  if (!/^K-[A-Z2-9]{12}$/.test(id || '')) return html;
  const image = 'https://breakthyrule.com/api/lab/looks/' + id + '/picture', at = 'https://breakthyrule.com/lab?remix=' + id;
  const tags = [['property', 'og:title', 'Remix this design | Break Thy Rule'], ['property', 'og:description', 'Opens a copy of this design in the Garment Lab.'], ['property', 'og:image', image], ['property', 'og:url', at], ['property', 'og:image:width', '1200'], ['property', 'og:image:height', '630'], ['name', 'twitter:card', 'summary_large_image'], ['name', 'twitter:title', 'Remix this design | Break Thy Rule'], ['name', 'twitter:description', 'Opens a copy of this design in the Garment Lab.'], ['name', 'twitter:image', image], ['name', 'robots', 'noindex']];
  return html.replace(/<meta (?:property|name)="(?:og:(?:title|description|image|image:\w+|url)|twitter:[\w:]+|robots)"[^>]*>/g, '').replace('</head>', () => tags.map(([k, n, v]) => `<meta ${k}="${n}" content="${v}">`).join('') + '</head>');
};
export default async (request, context) => {
  const id = new URL(request.url).searchParams.get('remix'), response = await context.next();
  if (!id || response.status !== 200 || !(response.headers.get('content-type') || '').includes('text/html')) return response;
  const headers = new Headers(response.headers); headers.delete('content-length'); headers.delete('etag');
  return new Response(rewrite(await response.text(), id), { status: 200, headers });
};
export const config = { path: ['/lab', '/lab.html'], onError: 'bypass' };
