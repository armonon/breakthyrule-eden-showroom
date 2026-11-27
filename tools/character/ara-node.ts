// Node access to the pinned ara3d source and a local ara3d-data copy, for BTR tools and checks.
//   ARA_SRC=~/Projects/vendor/3d-gen ARA_DATA=~/Projects/vendor/ara3d-data/package/assets $ARA_SRC/node_modules/.bin/tsx <script>
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
export const ARA_SRC = resolve(process.env.ARA_SRC || `${process.env.HOME}/Projects/vendor/3d-gen`);
export const ARA_DATA = resolve(process.env.ARA_DATA || `${process.env.HOME}/Projects/vendor/ara3d-data/package/assets`);
export const ara = async (path: string) => import(pathToFileURL(join(ARA_SRC, path)).href);
export const REPO = resolve(import.meta.dirname, '../..');
/** The asset library (web layout, as the browser loads it), recording every file it reads. */
export async function library(read = (p: string) => readFile(join(ARA_DATA, p)).then((b) => new Uint8Array(b))) {
  const { AssetLibrary } = await ara('src/core/assets.ts');
  const files = new Set<string>();
  const lib = await new AssetLibrary({ read: (p: string) => { files.add(p); return read(p); } }).initWeb();
  return { lib, files };
}
export async function recipe() {
  await import(pathToFileURL(join(REPO, 'character-recipe.js')).href);
  const schema = JSON.parse(await readFile(join(REPO, 'character-schema-v2.json'), 'utf8'));
  return { schema, R: (globalThis as any).BTRCharacterRecipe };
}
