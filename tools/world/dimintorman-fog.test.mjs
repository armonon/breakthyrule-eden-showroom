// DimintorMan's fog: nothing is seen past twelve feet, and he keeps to the same rule.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8');
const hunt=read('open-world-hunt.js'),post=read('eden-post.js'),him=read('open-world-stalker.js'),dark=read('open-world-dark.js'),world=read('open-world.js');
const SIGHT=+hunt.match(/SIGHT:([\d.]+)/)[1];
test('sight ends at twelve feet',()=>assert.ok(Math.abs(SIGHT-12*.3048)<.01));
test('the fog is off everywhere but the hunt, and complete at the limit',()=>{
 assert.match(post,/\n  murk:0,/);assert.match(world,/murk:HUNT\?\.SIGHT\|\|0/);assert.match(post,/smoothstep\(\.72,1\.,k\)/);
});
test('no performance step takes the fog away',()=>assert.doesNotMatch(read('eden-quality.js'),/murk/));
test('he stops where you can see him and the torch cannot find him further off',()=>{
 const look=+him.match(/LOOK=FOG\?FOG\*([\d.]+):4\.9/)[1];assert.ok(look*SIGHT<3.2);
 assert.match(dark,/d>Math\.min\(REACH\*\.92,FOG\)/);
});
