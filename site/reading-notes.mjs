// Notes readers leave on a passage, shared through the Forum's Reading room. A shared note is an ordinary Forum post
// whose text carries the passage's link, so it shows both in the Forum and beside the page it is about. Nothing new on
// the server: reads use /api/community/feed, writes the guest posting of site/community-feed.mjs.
const LINK = /https:\/\/breakthyrule\.com\/archive#read\/([a-z0-9-]+)\/(\d+)\/b(\d+)/;
const PAGES = 3, FRESH = 180000;
let cache = null, loadedAt = 0, request = null, client = null;

export const passageLink = (slug, c, b) => `https://breakthyrule.com/archive#read/${slug}/${c + 1}/b${b}`;
export function parseNote(post) {
  const match = LINK.exec(post?.body || '');
  if (!match) return null;
  const [before, after = ''] = post.body.split(match[0]);
  const quote = /[“"]([^”"]{3,})[”"]/.exec(before)?.[1] || '';
  return { slug: match[1], c: Number(match[2]) - 1, b: Number(match[3]), quote, text: after.trim(), name: post.name || 'A reader', at: Date.parse(post.createdAt) || 0, id: post.id, replies: post.comments || 0 };
}
export function composeNote({ slug, c, b, quote, note, title, chapter, page }) {
  const cut = quote.length > 280 ? quote.slice(0, 277).replace(/\s+\S*$/, '') + '…' : quote;
  return `“${cut.replace(/[“”"]/g, '’')}”\n${title}, ${chapter}${page ? ', p. ' + page : ''}\n${passageLink(slug, c, b)}\n\n${note}`.trim();
}
// Every shared note in the most recent Forum pages, by book.
export function sharedNotes(force = false) {
  if (cache && !force && Date.now() - loadedAt < FRESH) return Promise.resolve(cache);
  if (request) return request;
  request = (async () => {
    const found = [];
    let cursor = '';
    for (let page = 0; page < PAGES; page++) {
      const response = await fetch('/api/community/feed' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''), { cache: 'no-store', credentials: 'omit', headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('unavailable');
      const data = await response.json();
      for (const post of data.posts || []) { const note = parseNote(post); if (note) found.push(note); }
      if (!data.hasMore || !data.nextCursor) break;
      cursor = data.nextCursor;
    }
    cache = found; loadedAt = Date.now();
    return found;
  })().catch(() => cache || []).finally(() => { request = null; });
  return request;
}
export async function notesFor(slug, c) { return (await sharedNotes()).filter(note => note.slug === slug && (c == null || note.c === c)); }
async function community() {
  if (!client) client = (await import('/site/community-feed.mjs?v=conversations-1')).createCommunityClient();
  return client;
}
// Your Circle identity, if this browser has one: the guest the Forum posts as. `create` makes one.
export async function circleSession(create = false) {
  const api = await community();
  if (create) return api.ensureSession();
  const value = await api.request('/session');
  return value?.guest ? value : null;
}
export async function shareNote(input, name) {
  const api = await community(), session = await api.ensureSession();
  const body = composeNote(input);
  if (body.length + (name ? name.length + 3 : 0) > 2000) throw new Error('That note is too long to share. Shorten it a little.');
  const data = await api.request('/posts', { method: 'POST', csrfToken: session.csrfToken, body: { body, category: 'reading', requestId: crypto.randomUUID(), ...(name ? { name } : {}) } });
  const note = parseNote(data.post) || { ...input, text: input.note, name: name || session.guest.name, at: Date.now(), id: data.post?.id, replies: 0 };
  if (cache) cache.unshift(note);
  return note;
}
