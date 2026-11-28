/**
 * BreakThyRule worker over the pinned ara3d generator (olatunde85/3d-gen @ 0258945, MIT; data ara3d-data 1.2.0, CC0).
 * It builds one character from a resolved Ara parameter set plus BTR store wearables and returns a rigged GLB.
 * Only the generator, its rig and its GLB exporter are used: no clips (the game animates procedurally), no props.
 */
import { clock, setDraft } from './sim';
import { AssetLibrary } from '@ara/src/core/assets';
import { buildHuman } from '@ara/src/core/human';
import { neededTargets } from '@ara/src/core/morph';
import { DEFAULT_PARAMS, type HumanParams } from '@ara/src/core/params';
import { planExport, runExport, type ExportSettings } from '@ara/src/export';
import { registerWearable, wearableLoaded, type WearablePack } from './wearables';
import { BOOTS_ID, registerBoots, setBootsWorn } from './boots';
import { registerWildHair, setHairBase } from './hair';
import { registerCuts, registerPrints, type PrintSpec } from './cut';

registerCuts();
registerBoots();
registerWildHair();

export type BuildRequest = { id: number; type: 'build'; assetsUrl: string; params: Partial<HumanParams>; wearables: { id: string; url?: string; on?: string; prints?: PrintSpec[] }[] };
export type BuildReply =
  | { id: number; type: 'progress'; label: string; fraction: number }
  | { id: number; type: 'done'; glb: Uint8Array; height: number; ms: number; shapeMs: number; steps: Record<string, number>; params: HumanParams }
  | { id: number; type: 'error'; message: string };

const post = (r: BuildReply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(r, transfer);

async function read(url: string): Promise<Uint8Array> {
  for (let attempt = 0; ; attempt++) {
    let status = 0;
    try { const r = await fetch(url); status = r.status; if (r.ok) return new Uint8Array(await r.arrayBuffer()); } catch { status = 0; }
    if (attempt >= 3 || (status && status < 500 && status !== 429)) throw Error(`Character data could not load (${status || 'offline'}): ${url.split('/').slice(-2).join('/')}`);
    await new Promise((r) => setTimeout(r, 400 * 2 ** attempt));
  }
}
const libraries = new Map<string, Promise<AssetLibrary>>();
function library(base: string) {
  let lib = libraries.get(base);
  if (!lib) { lib = new AssetLibrary({ read: (p) => read(base + p) }).initWeb(); lib.catch(() => libraries.delete(base)); libraries.set(base, lib); }
  return lib;
}
const wearablePacks = new Map<string, Promise<void>>();
const marks = new Map<string, Promise<{ xy: Float32Array; index: Uint32Array }>>();
function loadWearable(w: { id: string; url?: string; on?: string; prints?: PrintSpec[] }) {
  // Artwork is projected onto the garment it belongs to; cut garments need no data at all.
  if (w.prints) {
    const b64 = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer;
    return Promise.all(w.prints.map(async (p) => {
      if (!p.flat) return p;
      let m = marks.get(p.flat);
      if (!m) { m = fetch(p.flat).then(async (r) => { if (!r.ok) throw Error(`Artwork could not load (${r.status}).`); const j = await r.json(); return { xy: new Float32Array(b64(j.xy)), index: new Uint32Array(b64(j.index)) }; }); m.catch(() => marks.delete(p.flat!)); marks.set(p.flat, m); }
      return { ...p, mesh: await m };
    })).then((list) => registerPrints(w.id, w.on!, list));
  }
  if (!w.url || wearableLoaded(w.id)) return Promise.resolve();
  let p = wearablePacks.get(w.url);
  if (!p) {
    p = fetch(w.url!).then(async (r) => { if (!r.ok) throw Error(`Wearable ${w.id} could not load (${r.status}).`); registerWearable(await r.json() as WearablePack); });
    p.catch(() => wearablePacks.delete(w.url!)); wearablePacks.set(w.url!, p);
  }
  return p;
}

self.onmessage = async ({ data }: MessageEvent<BuildRequest>) => {
  const { id } = data, t0 = performance.now();
  for (const k of Object.keys(clock)) delete clock[k];
  setDraft(!!(data.params as { draft?: boolean }).draft);
  try {
    const [lib] = await Promise.all([library(data.assetsUrl), ...data.wearables.map(loadWearable)]);
    const params: HumanParams = { ...DEFAULT_PARAMS, ...data.params, modifiers: { ...(data.params.modifiers ?? {}) }, accessories: [...(data.params.accessories ?? [])], garmentStyles: { ...(data.params.garmentStyles ?? {}) },
      // Fixed for the game: the 65-bone game rig, A-pose, jaw and eye bones, face shapes for blinking, no clips or props.
      rig: 'game', restPose: 'A', faceBones: true, animations: false, faceShapes: true, speechShapes: false, weapon: 'none', carry: 'none', vehicle: 'none' };
    post({ id, type: 'progress', label: 'Shaping the body', fraction: 0.1 });
    setHairBase(lib.base.arrays.positions as Float32Array);
    setBootsWorn(params.shoes === BOOTS_ID);
    await lib.loadTargets(neededTargets(lib, params));
    const character = await buildHuman(lib, params);
    const tBuilt = performance.now();
    post({ id, type: 'progress', label: 'Dressing', fraction: 0.6 });
    const settings: ExportSettings = { mode: 'rigged', format: 'glb', clips: [], packaging: 'embedded', clipMesh: false, rootMotion: false, loopSuffix: false, weaponFile: 'held', stageProps: false };
    const file = await runExport(lib, character, planExport(character, settings), { smallTextures: params.detail !== 'high' });
    post({ id, type: 'done', glb: file.data, height: character.height, ms: Math.round(performance.now() - t0), shapeMs: Math.round(tBuilt - t0), steps: Object.fromEntries(Object.entries(clock).map(([k, v]) => [k, Math.round(v)])), params }, [file.data.buffer as ArrayBuffer]);
  } catch (error) {
    post({ id, type: 'error', message: (error as Error)?.message ?? String(error) });
  }
};
