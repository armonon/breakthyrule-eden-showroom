// /api/reading: a reader's own collection on more than one device (server/reading/sync.mjs).
import { BlobsStore } from '../../server/lab/store.mjs';
import { createReadingSync } from '../../server/reading/sync.mjs';
export default async function reading(request, context) {
  try {
    const live = (process.env.CONTEXT || context?.deploy?.context) === 'production';
    return await createReadingSync({ store: await BlobsStore.open(live ? 'btr-reading' : 'btr-reading-preview') })(request, context?.ip || '');
  } catch { return new Response(JSON.stringify({ error: 'Your collection could not be reached. Try again in a moment.' }), { status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }); }
}
