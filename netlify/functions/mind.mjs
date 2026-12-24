// /api/mind: votes and wishes for the archive's own reading (server/mind/mind.mjs).
import { BlobsStore } from '../../server/lab/store.mjs';
import { createMind } from '../../server/mind/mind.mjs';
// The studio's own sign-in decides who is staff: its token is shown to the studio's API, which says who it belongs to.
async function staff(request) {
  const token = request.headers.get('authorization') || ''; if (!/^Bearer [\w.~+/=-]{16,}$/.test(token)) return null;
  const answer = await fetch(new URL('/api/lab/admin/me', process.env.URL || request.url), { headers: { Authorization: token }, signal: AbortSignal.timeout(8000) });
  return answer.ok ? answer.json() : null;
}
export default async function mind(request, context) {
  try {
    const live = (process.env.CONTEXT || context?.deploy?.context) === 'production';
    return await createMind({ store: await BlobsStore.open(live ? 'btr-mind' : 'btr-mind-preview'), staff })(request, context?.ip || '');
  } catch { return new Response(JSON.stringify({ error: 'The archive could not be reached. Try again in a moment.' }), { status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }); }
}
