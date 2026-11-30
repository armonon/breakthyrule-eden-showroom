// Copies the ara3d-data files the creator can use into assets/ara3d-data/<version>/ (self-hosted, versioned path):
// builds a character for every supported choice (and the body range) and keeps exactly the files the generator read.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ARA_DATA, REPO, ara, library, recipe } from './ara-node.ts';
const { lib, files } = await library();
const { schema, R } = await recipe();
const { DEFAULT_PARAMS } = await ara('src/core/params.ts');
const { buildHuman } = await ara('src/core/human.ts');
const { neededTargets } = await ara('src/core/morph.ts');
const { planExport, runExport } = await ara('src/export/index.ts');
const settings = { mode: 'rigged', format: 'glb', clips: [], packaging: 'embedded', clipMesh: false, rootMotion: false, loopSuffix: false, weaponFile: 'held', stageProps: false };
const fixed = { rig: 'game', restPose: 'A', faceBones: true, animations: false, faceShapes: true, speechShapes: false, weapon: 'none', carry: 'none', vehicle: 'none' };
const base = R.defaults(schema), looks: any[] = [];
for (const [k, s] of Object.entries<any>(schema.choices)) for (const v of Object.keys(s.options)) looks.push({ ...base, [k]: v });
for (const sex of [0, 1]) for (const age of [18, 45, 80]) for (const h of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) looks.push({ ...base, sex, ageYears: age, african: h[0], asian: h[1], caucasian: h[2] });
for (const b of Object.values(R.BODY_RANGE)) looks.push({ ...base, ...(b as any) });
for (const p of Object.values(R.PRESETS)) looks.push({ ...base, ...(p as any) });
let n = 0; const t0 = Date.now();
for (const a of looks) {
  for (const detail of ['medium', 'low']) {
    const p = { ...DEFAULT_PARAMS, ...R.toAra(schema, R.validate(schema, a), { detail }), ...fixed };
    await lib.loadTargets(neededTargets(lib, p));
    const ch = await buildHuman(lib, p);
    await runExport(lib, ch, planExport(ch, settings), { smallTextures: true });
    n++;
  }
}
const version = JSON.parse(readFileSync(join(REPO, 'tools/character/ara-pin.json'), 'utf8')).dataVersion, out = join(REPO, 'assets/ara3d-data', version);
// Body-shape targets combine by sex, age, muscle and weight in ways a sample can miss: keep all of them (11 MB).
for (const f of readdirSync(join(ARA_DATA, 'web/targets'))) files.add('web/targets/' + f);
let bytes = 0; const list = [...files].sort();
for (const f of list) { mkdirSync(dirname(join(out, f)), { recursive: true }); copyFileSync(join(ARA_DATA, f), join(out, f)); bytes += statSync(join(ARA_DATA, f)).size; }
copyFileSync(join(ARA_DATA, 'LICENSE.txt'), join(out, 'LICENSE.txt'));
writeFileSync(join(out, 'FILES.json'), JSON.stringify({ package: 'ara3d-data', version, source: 'https://registry.npmjs.org/ara3d-data/-/ara3d-data-' + version + '.tgz', note: 'Subset read while building every supported creator choice (tools/character/record-ara-data.ts).', files: list }, null, 1) + '\n');
console.log(n, 'builds in', Math.round((Date.now() - t0) / 1000), 's;', list.length, 'files,', (bytes / 1e6).toFixed(1), 'MB ->', out);
