// The build's speed step (speed.mjs): every public page gets its joined stylesheet, and joining changes nothing but the addresses of files.
//   node --test tools/release/speed.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const tool = fileURLToPath(new URL('./speed.mjs', import.meta.url));

test('no public page is left out', () => {
  assert.doesNotMatch(execFileSync('node', [tool, '--dry-run'], { encoding: 'utf8' }), /left as it is/);
});

test('an embedded picture keeps its own references, a relative file gets its full address', () => {
  const css = fs.readFileSync(tool, 'utf8').match(/text = text\.replace\((\/url[\s\S]*?\/gi), (\(whole, a, b, c\) => \{[\s\S]*?\})\);/);
  const run = new Function('name', 'text', `return text.replace(${css[1]}, ${css[2]})`);
  const grain = `url("data:image/svg+xml,%3Csvg%3E%3Crect filter='url(%23n)'/%3E%3C/svg%3E")`;
  assert.equal(run('site/codex.css', grain), grain);
  assert.equal(run('site/a.css', `url(../images/x.webp?v=1) url('b.png') url(#clip) url(/y.png) url("https://e.com/z.png")`), `url(/images/x.webp?v=1) url('/site/b.png') url(#clip) url(/y.png) url("https://e.com/z.png")`);
});
