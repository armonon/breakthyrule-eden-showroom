// Netlify entry point for the hy commerce API (hy/server/api.mjs). Data lives in this site's own Netlify Blobs store.
import catalog from '../../catalog/products.json' with { type: 'json' };
import { createApi } from '../../server/api.mjs';
import { blobStore } from '../../server/store.mjs';

let handler;
export default async request => {
  handler ||= createApi({ catalog, store: await blobStore(process.env.HY_STORE_NAME || (process.env.CONTEXT === 'production' ? 'hy-store' : 'hy-store-preview')), env: process.env });
  return handler(request);
};
export const config = { path: '/api/*' };
