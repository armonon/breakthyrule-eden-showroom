// node --test tools/release/publish.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {isPublic,publish} from './publish.mjs';

test('server code, tools, notes and settings are never published, whatever their capitals', () => {
  for (const n of ['server/eden-server.mjs','SERVER/eden-server.mjs','tools/ship.sh','docs/lab/README.md','netlify/functions/lab.mjs','AGENTS.md','agents.md','CLAUDE.md','package.json','Dockerfile','netlify.toml','.env','.git/config','site/.env.local','site/x.test.mjs','node_modules/a/b.js','assets/a.blend'])
    assert.equal(isPublic(n), false, n);
  for (const n of ['index.html','_redirects','_headers','site/data/topics.json','models/combat/CREDITS.md','site/form/engine.js','.well-known/security.txt','labkit/made.mjs','robots.txt'])
    assert.equal(isPublic(n), true, n);
});
test('the folder holds the public files and no symbolic links', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'btr-publish-')); t.after(() => fs.rmSync(root, {recursive: true}));
  for (const n of ['index.html','site/a.js','server/s.mjs','.env']) { fs.mkdirSync(path.dirname(path.join(root, n)), {recursive: true}); fs.writeFileSync(path.join(root, n), n); }
  fs.symlinkSync(path.join(root, '.env'), path.join(root, 'site/env.txt'));
  assert.equal(publish(root).files, 2); assert.equal(publish(root).files, 2, 'a second run starts afresh');
  assert.deepEqual(fs.readdirSync(path.join(root, 'dist')).sort(), ['index.html', 'site']); assert.deepEqual(fs.readdirSync(path.join(root, 'dist/site')), ['a.js']);
});
