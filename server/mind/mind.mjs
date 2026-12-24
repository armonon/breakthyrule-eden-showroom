// What visitors tell the archive's reading (the Library's “The mind” tab): a vote for what it reads next, or something
// to look for. Nothing is taken without a press of a button, and nothing about who pressed it is kept. The nightly job
// (tools/mind/night.mjs) reads it all here; so can anyone. The owner's yes or no to a new shelf comes from the studio.
//   GET  /api/mind                              { votes: { id: n }, asks: [{ q, n }], decisions: { id: 'yes'|'no' } }
//   POST /api/mind  { kind: 'vote', id }  { kind: 'ask', q }  { kind: 'decide', id, yes }  (the last: signed-in studio staff)
import { createHash } from 'node:crypto';
const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (status, value, extra) => new Response(JSON.stringify(value), { status, headers: { ...headers, ...extra } });
const ID = /^[\p{L}\p{N}][\p{L}\p{N}-]{1,59}$/u;
const RUDE = /\b(?:fuck\w*|shit\w*|cunt\w*|bitch\w*|nigg\w*|fag\w*|porn\w*|sex\w*|rape\w*|dick\w*|cock\w*|pussy|penis|vagina|anal|whore\w*|slut\w*|kike\w*|spic|chink\w*|tranny|hitler|nazi\w*|kill\w*|bomb\w*|suicide)\b/i;
// A subject, name or title of a few plain words: no addresses, numbers to call, links or markup.
export function cleanAsk(value) {
  const q = String(value || '').normalize('NFKC').replace(/[“”"<>]/g, '').replace(/\s+/g, ' ').trim();
  if (q.length < 3 || q.length > 60 || q.split(' ').length > 9 || !/^[\p{L}\p{N} ,.'’&:-]+$/u.test(q) || /\d{5,}|www\.|\.(?:com|net|org|io|ru)\b/i.test(q) || !/\p{L}{3}/u.test(q) || RUDE.test(q)) return '';
  return q;
}
const keyOf = q => q.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function createMind({ store, staff = async () => null, now = Date.now, limits = { vote: 40, ask: 12, decide: 60 } }) {
  const hashed = (...parts) => createHash('sha256').update(['btr-mind', ...parts].join('|')).digest('hex').slice(0, 24);
  async function allowed(kind, ip) {
    if (!ip) return true; const hour = Math.floor(now() / 36e5); let fine = true;
    await store.update('rate/' + kind + '/' + hashed(hour, ip), held => { const n = held?.hour === hour ? held.n : 0; if (n >= limits[kind]) { fine = false; return undefined; } return { hour, n: n + 1 }; });
    return fine;
  }
  return async function handle(request, ip = '') {
    if (request.method === 'GET') {
      const held = (await store.get('said'))?.value || {}, asks = Object.values(held.asks || {}).sort((a, b) => b.n - a.n || b.at - a.at).slice(0, 80).map(({ q, n }) => ({ q, n }));
      return json(200, { votes: held.votes || {}, asks, decisions: held.decisions || {} }, { 'Cache-Control': 'public, max-age=20' });
    }
    if (request.method !== 'POST') return json(405, { error: 'Method not allowed' });
    const origin = request.headers.get('origin'); let from = ''; try { from = origin && new URL(origin).host; } catch {}
    if ((origin && from !== new URL(request.url).host) || request.headers.get('sec-fetch-site') === 'cross-site') return json(403, { error: 'Not from this site' });
    const raw = await request.text(); let body; try { body = raw.length < 2000 && JSON.parse(raw); } catch {}
    if (!body || typeof body !== 'object' || !Object.hasOwn(limits, body.kind)) return json(400, { error: 'Not understood' });
    if (!await allowed(body.kind, ip)) return json(429, { error: 'That is a lot at once. Try again in an hour.' });
    if (body.kind === 'decide') {
      if (!await staff(request)) return json(401, { error: 'Sign in to the studio.' });
      if (!ID.test(body.id || '') || typeof body.yes !== 'boolean') return json(400, { error: 'Not understood' });
      await store.update('said', held => ({ ...held, decisions: { ...held?.decisions, [body.id]: body.yes ? 'yes' : 'no' } })); return json(200, { ok: true });
    }
    if (body.kind === 'vote') {
      if (!ID.test(body.id || '')) return json(400, { error: 'Not understood' });
      let votes = 0, again = false;
      if (ip) await store.update('voted/' + hashed(body.id, ip), held => { if (held) { again = true; return undefined; } return { at: now() }; });
      const held = again ? (await store.get('said'))?.value : await store.update('said', held => { const all = { ...held?.votes }; if (!(body.id in all) && Object.keys(all).length >= 600) for (const key of Object.keys(all).slice(0, 100)) delete all[key]; all[body.id] = (all[body.id] || 0) + 1; return { ...held, votes: all }; });
      votes = held?.votes?.[body.id] || 0; return json(200, { ok: true, votes, again });
    }
    const q = cleanAsk(body.q); if (!q) return json(400, { error: 'Give a subject, a name or a title, in a few plain words.' });
    await store.update('said', held => { const asks = { ...held?.asks }, key = keyOf(q); asks[key] = { q: asks[key]?.q || q, n: (asks[key]?.n || 0) + 1, at: now() }; const keys = Object.keys(asks); if (keys.length > 300) for (const old of keys.sort((a, b) => asks[a].at - asks[b].at).slice(0, keys.length - 300)) delete asks[old]; return { ...held, asks }; });
    return json(200, { ok: true, q });
  };
}
