// Builds a fitting body's collision field off the page's thread (see lab-sdf.mjs). One job per message:
// { id, meshes, grid } in, { id, values } (transferred) or { id, error } out.
import { sdfField } from './lab-sdf.mjs?v=1';
self.onmessage = async ({ data: { id, meshes, grid } }) => {
  try { const values = await sdfField(meshes, grid); self.postMessage({ id, values }, values ? [values.buffer] : []); }
  catch (error) { self.postMessage({ id, error: String(error?.message || error) }); }
};
