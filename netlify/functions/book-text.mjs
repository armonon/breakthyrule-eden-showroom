// The plain text of a public book, for the reader on the Library page (site/reading-data.mjs): Project Gutenberg does
// not let a browser on another site fetch its texts, so this fetches one for it. It only ever asks two places for one
// fixed kind of file, named by a number (?pg=) or an Internet Archive identifier (?ia=); nothing of the visitor's
// request is passed on.
const LIMIT = 5 * 1024 * 1024;
const plain = (status, body, extra = {}) => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff', ...extra } });

export function sources(query) {
  const pg = query.get('pg'), ia = query.get('ia');
  if (pg && /^\d{1,7}$/.test(pg)) return [`https://www.gutenberg.org/cache/epub/${pg}/pg${pg}.txt`, `https://www.gutenberg.org/ebooks/${pg}.txt.utf-8`];
  if (ia && /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(ia)) return [`https://archive.org/download/${ia}/${ia}_djvu.txt`];
  return null;
}
export function createBookText(fetcher = fetch) {
  return async function bookText(request) {
    if (request.method !== 'GET') return plain(405, 'Method not allowed', { Allow: 'GET' });
    const urls = sources(new URL(request.url).searchParams);
    if (!urls) return plain(400, 'Unknown book');
    for (const url of urls) {
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 22000);
      try {
        const response = await fetcher(url, { signal: controller.signal, redirect: 'follow', headers: { Accept: 'text/plain' } });
        if (!response.ok || !/^text\/plain/i.test(response.headers.get('content-type') || '')) continue;
        if (Number(response.headers.get('content-length') || 0) > LIMIT) return plain(413, 'This book is too long to read here');
        const text = await response.text();
        if (text.length > LIMIT) return plain(413, 'This book is too long to read here');
        return plain(200, text, { 'Cache-Control': 'public, max-age=86400' });
      } catch {} finally { clearTimeout(timer); }
    }
    return plain(404, 'The text could not be fetched');
  };
}
export default createBookText();
