// COWNinja prototype: get the herd out of a working slaughterhouse. Ride in and smash the pen gate, or leave the cow,
// go in on foot (the main game's movement and parkour), take farmers down from behind, unlatch the pen and ride out.
// Its own page on the new renderer (three.js WebGPURenderer, WebGL2 fallback), sharing only the Jolt runtime with
// the rest of the game. Debug handle: window.cowNinja.
import * as THREE from 'three/webgpu';
import { createPhysics } from '/cowninja/physics.js';
import { loadAssets } from '/cowninja/assets.js';
import { createSqueeze } from '/cowninja/squeeze.js';
import { createWorld } from '/cowninja/world.js';
import { READ } from '/cowninja/wear.js';
import { createCow, setSash } from '/cowninja/cow.js';
import { createFarmers } from '/cowninja/farmers.js';
import { createTruck } from '/cowninja/truck.js';
import { createHerd } from '/cowninja/herd.js';
import { TUNE } from '/cowninja/config.js';
import { createBlasts } from '/cowninja/blasts.js';
import { createPolice } from '/cowninja/police.js';
import { createAwareness } from '/cowninja/awareness.js';
import { createMinimap } from '/cowninja/minimap.js';
import { createFx } from '/cowninja/fx.js';
import { createBlobs } from '/cowninja/blobs.js';
import { createSearchlights } from '/cowninja/searchlights.js';
import { createGrass } from '/cowninja/grass.js';
import { createBushes } from '/cowninja/bushes.js';
import { createBlood } from '/cowninja/blood.js';
import { createGrimPost } from '/cowninja/post.js';
import { createFoot } from '/cowninja/foot.js';
import { createAudio } from '/cowninja/audio.js';
import { createTouch } from '/cowninja/touch.js?v=2';
import { createFight } from '/cowninja/fight.js';
import { createTumble } from '/cowninja/tumble.js';
import { createLesson } from '/cowninja/lesson.js';
import { createRescue, rescued } from '/cowninja/rescue.js';
import { createMoves } from '/cowninja/moves.js';
import { gameNow, advanceClock } from '/cowninja/clock.js';
import { createSlaughter } from '/cowninja/slaughter.js';
import { createMusic } from '/cowninja/music.js';
import { createNarrator } from '/cowninja/narrator.js';
import { temperOf, RIDDEN } from '/cowninja/names.js';
import { createTags } from '/cowninja/tags.js';
import { createKillFloor } from '/cowninja/killfloor.js';
import { createPad } from '/cowninja/pad.js';
import { pairedAnchor } from '/cowninja/animation-path.js';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
// The look: photoreal at night (default); anime dusk or anime rain (?style=dusk | rain; P cycles them in game);
// or the painted late-afternoon style (?style=painted).
// Player settings, kept in this browser. The look and the graphics level are read at start (a URL parameter wins).
const SETTINGS_KEY = 'cowninja-settings', SETTINGS_DEFAULT = { sensitivity: 1, invertY: false, volume: .8, music: .7, narrator: 1, captions: true, quality: 'auto', style: 'photo', gloom: true, shake: true, haptics: true, fov: 62, hints: true, difficulty: 'night', sash: 'red' };
const settings = (() => { try { return { ...SETTINGS_DEFAULT, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; } catch { return { ...SETTINGS_DEFAULT }; } })();
const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* private mode */ } };
const QUALITY = { high: 0, medium: 1, low: 2, lowest: 3 };
const STYLE = { painted: 'painted', ghibli: 'painted', dusk: 'dusk', anime: 'dusk', rain: 'rain' }[query.get('style') || settings.style || ''] || 'photo';
const STEP = 1 / 60;

async function boot() {
  const TOP_RATIO = Math.min(devicePixelRatio || 1, matchMedia?.('(pointer: coarse)').matches ? 1.25 : 1.5);   // phones start lower: each change of size is a hitch
  const container = $('scene'), status = $('cn-status');
  const back = rescued();   // what the last visit learnt when its picture stopped (rescue.js)
  const renderer = new THREE.WebGPURenderer({ antialias: false, forceWebGL: query.has('webgl') ? query.get('webgl') === '1' : back.webgl, powerPreference: 'high-performance', trackTimestamp: query.has('gputime') });   // ?gputime: GPU time per frame for profiling (renderer.resolveTimestampsAsync)
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = { painted: 1.0, dusk: 1.05, rain: 1.15 }[STYLE] ?? 1.35;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(TOP_RATIO); renderer.setSize(container.clientWidth, container.clientHeight, false);
  container.append(renderer.domElement); await renderer.init();
  $('cn-backend').textContent = renderer.backend?.isWebGPUBackend ? 'WEBGPU' : 'WEBGL2';
  $('cn-rescue-again').onclick = () => location.reload();
  const rescue = createRescue({ renderer, notice: give => { document.exitPointerLock?.(); $('cn-rescue').hidden = false; $('cn-rescue-again').hidden = !give; $('cn-rescue-text').textContent = give ? 'The graphics on this device keep stopping. Close other tabs and load the page again; your run is kept.' : 'The picture stopped. Bringing it back…'; } });

  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x10151a); scene.fog = new THREE.FogExp2(0x12171c, .011);
  const camera = new THREE.PerspectiveCamera(62, container.clientWidth / container.clientHeight, .1, matchMedia?.('(pointer: coarse)').matches && STYLE === 'photo' ? 190 : 320);
  // Phones: a thing about four pixels across or less (a shackle, a tag, a box far off) costs a whole draw and is not seen. It is
  // left out inside the frustum test, as Eden does (eden-quality.js createSmallCull); bodies are always drawn.
  if (matchMedia?.('(pointer: coarse)').matches) {
    const proto = THREE.Frustum.prototype, base = proto.intersectsObject, at = new THREE.Vector3(), K2 = .006 * .006;
    proto.intersectsObject = function (o) {
      if (!base.call(this, o)) return false; if (o.isSkinnedMesh || !o.geometry) return true;
      const g = o.isInstancedMesh ? o : o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
      return r * r >= K2 * at.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceToSquared(camera.position);
    };
  }
  // The main game's character scripts take three as an argument; some of its helpers also look for the global.
  window.THREE ||= THREE;
  status.textContent = 'Loading the yard…';
  const squeeze = createSqueeze({ renderer, off: query.get('squeeze') === '0' });   // pictures in the graphics card's own compressed formats
  const [physics, assets] = await Promise.all([
    createPhysics(),
    loadAssets({ renderer, squeeze, limit: (q => back.lite || q >= 3 || matchMedia?.('(pointer: coarse)').matches ? { props: 512, lite: true } : q >= 2 ? { props: 1024 } : {})(Number(query.get('q') ?? QUALITY[settings.quality] ?? 0)), onProgress: (done, total, waiting = [], bytes = new Map()) => {
      // Name what is still coming, with megabytes for the big files, so a slow connection never looks like a hang.
      const mb = n => (n / 1048576).toFixed(1), big = waiting.filter(n => bytes.has(n)).map(n => `${n} ${mb(bytes.get(n)[0])}/${mb(bytes.get(n)[1])} MB`);
      const rest = waiting.length - big.length;
      status.style.setProperty('--p', Math.floor(done / total * 100) + '%');
      status.textContent = `Loading the yard… ${Math.floor(done / total * 100)}%` + (waiting.length && waiting.length <= 6 ? ` · ${[...big, ...(rest ? [rest + ' more'] : [])].join(' · ')}` : big.length ? ` · ${big.join(' · ')}` : '');
    } }),
    // People: the Rocketbox meshes the farmers and the rider use, and the shared animation clips.
    // (never allowed to hold the page: after 30 s the game starts and they appear when they arrive)
    Promise.race([Promise.all([...['harbor', 'boulevard', 'coast', 'midnight'].map(id => window.GardenCharacterRocketbox?.load(id).catch(() => {})), Promise.resolve(window.GardenAnim?.load?.()).catch(() => {})]), new Promise(r => setTimeout(r, 30000))]).catch(() => {}),
  ]);
  const world = createWorld({ scene, physics, assets, style: STYLE, quality: Number(query.get('q') ?? (settings.quality !== 'auto' && QUALITY[settings.quality] != null ? QUALITY[settings.quality] : (matchMedia?.('(pointer: coarse)').matches ? 3 : 0))), shadows: query.has('sh') ? Number(query.get('sh')) : matchMedia?.('(pointer: coarse)').matches ? 2 : 7 });
  world.setCamera(camera);
  const blood = createBlood({ scene });
  const music = createMusic(), audio = createAudio({ camera, music }); music.volume(settings.music * .55);
  const stats = { knockouts: 0, herdKnockouts: 0, flips: 0, hits: 0, start: 0, time: 0, thrown: 0 };
  let hitStopUntil = 0, hurtAt = 0, pulling = null;   // pulling: a lever on its way down { gate, at }
  let health = 100, hurtFlash = 0, shake = 0, phase = 'intro', message = '', messageUntil = 0, alarm = false, alarmAt = 0, mode = 'foot', calling = 0, whistleAt = 0, takedowns = 0;
  const say = (text, seconds = 2.6) => { message = text; messageUntil = gameNow() + seconds * 1000; $('cn-toast').textContent = text; $('cn-toast').classList.toggle('long', text.length > 20); $('cn-toast').classList.add('show'); };

  const cow = createCow({ scene, physics, spawn: world.cowSpawn, assets }); cow.setRider(false);
  const moves = createMoves(); moves.load();   // a few hundred body movements (moves.js); the game starts without waiting for them
  const tumble = createTumble({ physics, moves });   // bodies that fall, reel and get up
  const foot = createFoot({ scene, world, moves, tumble, onEffect: e => { if (e.kind === 'footstep:step') audio.hoof(...e.args); else if (e.kind === 'footstep:land') { audio.land(...e.args); if (foot.state.velocity.y < -6) fx.puff(foot.state.x, .1, foot.state.z, 6); } else if (e.kind === 'leap-of-faith') { say('LEAP OF FAITH', 1.4); audio.land('grass', 1); } } });
  // Whoever the yard is reacting to: the cow while you ride it, the ninja while you are on foot.
  const OWN_HERD = by => by === 'herd' || by === 'hooves';
  const actor = () => mode === 'foot' ? foot.state : cow.state;
  // A tap of the phone's own motor (Android; an iPhone has none to give), if SETTINGS allows it.
  const buzz = pattern => { if (settings.haptics && touch?.active) try { navigator.vibrate?.(pattern); } catch { /* not here */ } };
  function damage(amount, dx, dz, push, { fall = false } = {}) {
    if (phase !== 'play' || window.cowNinja?.god || gameNow() < graceUntil) return; amount *= hardness().damage; amount = lesson.soften(amount, health); buzz(amount > 15 ? [40, 30, 60] : 35); if (!world.gates.some(g => g.open)) amount *= TUNE.opening.damage; health = Math.max(0, health - amount); graceUntil = Math.max(graceUntil, gameNow() + TUNE.health.grace * 1000); kick(dx || 0, dz || 0, Math.min(.6, amount * .02)); if (mode === 'foot' && !foot.state.busy && !foot.state.climbing) { const face = foot.facing(), behind = Math.sin(face) * (dx || 0) + Math.cos(face) * (dz || 0) > .4; moves.play(foot.ninja?.person.motion, behind && moves.has('hurtBack') ? 'hurtBack' : amount > 15 ? 'hurtHeavy' : moves.has('hurtGut') && Math.random() < .4 ? 'hurtGut' : 'hurtLight', { fade: .05, speed: 1.5, mask: 'upper' }); } stats.hits++; hurtAt = gameNow(); hurtFlash = 1; shake = Math.max(shake, .5);
    if (pulling?.crank) pulling.at += TUNE.locks.hitCosts * 1000;
    if (mode === 'foot') foot.cancelAction();
    const a = actor(); if (mode === 'ride') cow.hit(dx, dz, push); blood.burst(a.x, 1.2, a.z, dx * 4, dz * 4, 6); audio.hit('body', a.x, a.z, 1);
    if (mode === 'ride' && health > 0 && amount >= TUNE.rider.throwDamage) throwOff(dx, dz, 'THROWN OFF · E ON ANY COW TO RIDE AGAIN');
    if (health <= 0) { const a2 = actor(); if (mode === 'ride' && foot.enter(a2.x, a2.z, Math.PI - (a2.yaw || 0))) { mode = 'foot'; cow.setRider(false); } foot.fall({ x: (dx || 0) * 3.2, y: 1.2, z: (dz || 0) * 3.2, tip: 2.6, stay: true }); end(false); }
    // A blow that takes him off his feet: he is up again in a moment, and nobody can touch him until he is.
    else if (fall && mode === 'foot' && foot.fall({ x: dx * (push || 5), y: 2.2, z: dz * (push || 5), tip: 1.8 })) { fight.cancel(); dragging = null; graceUntil = gameNow() + 2300; }
  }
  // Thrown from the cow: you land beside it and carry on on foot. A moment's grace to find your feet; the cow bolts
  // a short way (whistle brings it back), and everything you could do before you can still do.
  let graceUntil = 0, bolt = null;
  function throwOff(dx, dz, text) {
    if (mode !== 'ride' || !foot.available) return false;
    const c = cow.state, spot = [[dx * 1.8, dz * 1.8], [-1.5, 0], [1.5, 0], [0, 1.9], [0, -1.9]].map(([ox, oz]) => [c.x + ox, c.z + oz]).find(([x, z]) => !world.blocked(x, z, .4));
    if (!spot) return false;
    const yaw = Math.PI - c.yaw; if (!foot.enter(spot[0], spot[1], yaw)) return false;
    mode = 'foot'; cow.setRider(false); cow.buck(); calling = 0; keys.delete('shift'); camEase = 1.2; rig.wideUntil = gameNow() + 2500; if (!foot.fall({ x: dx * 4.5, y: 3.4, z: dz * 4.5, tip: 1.5, wild: 2 })) foot.play('cnRoll', { fade: .04, speed: 1.2, mask: 'full' });
    // Face where help is: the herd if there is one nearby, else the cow that threw you.
    { const list = herd.cows.filter(o => o.state === 'free'); let tx = c.x, tz = c.z; if (list.length) { tx = 0; tz = 0; for (const o of list) { tx += o.p.x; tz += o.p.z; } tx /= list.length; tz /= list.length; }
      camYaw = Math.hypot(tx - spot[0], tz - spot[1]) > 2 ? Math.atan2(tx - spot[0], tz - spot[1]) : yaw; camPitch = -.22; } graceUntil = gameNow() + TUNE.rider.recoverGrace * 1000;
    // The cow runs from what threw you, as far as there is open ground.
    { let far = 3; const bx = -dx || c.forward.x, bz = -dz || c.forward.z, l = Math.hypot(bx, bz) || 1; while (far < TUNE.rider.boltDistance && !world.blocked(c.x + bx / l * (far + 1), c.z + bz / l * (far + 1), 1)) far += 1;
      bolt = { x: c.x + bx / l * far, z: c.z + bz / l * far, until: gameNow() + TUNE.rider.boltSeconds * 1000 }; }
    stats.thrown++; say(text, 3.2); return true;
  }
  // ---- how they answer. Awareness is the alarm and what each of them has seen; aggression is a running total of the
  // harm you and your herd have done. Police come after an alarm; the harsher stages come only from aggression.
  const response = { aggression: 0, stage: 0, calledAt: 0, reasons: [] }, STAGES = ['QUIET', 'SUSPICION', 'ALARM', 'POLICE', 'PURSUIT', 'HEAVY RESPONSE'];
  function provoke(kind, why) { const w = TUNE.response.weights[kind] || 0; if (!w || phase !== 'play') return; response.aggression += w; response.reasons.push(why || kind); }
  function updateResponse(now, level) {
    const R = TUNE.response; let stage = alarm ? 2 : level > .3 ? 1 : 0;
    if (alarm && now > response.calledAt + R.policeDelay * 1000) stage = response.aggression >= R.heavy ? 5 : response.aggression >= R.aggressive ? 4 : 3;
    if (response.stage >= 3) stage = Math.max(stage, response.stage);   // once the police are in it they stay in it
    while (response.stage < stage && stage >= 3) {
      const next = Math.max(3, response.stage + 1); response.stage = next;
      if (next === 3) { police.arrive('police', R.waves.police); say('POLICE ON THE ROAD · THEY WILL BLOCK THE WAY OUT', 4); }
      else if (next === 4) { police.arrive('police', R.waves.aggressive); say('YOU HURT PEOPLE · MORE POLICE, AND THEY SHOOT FIRST', 4); }
      else if (next === 5) { police.arrive('heavy', R.waves.heavy); say('HEAVY UNITS · EXPLOSIVES · KEEP MOVING, USE COVER', 5); }
    }
    if (stage < 3) response.stage = stage;
  }
  // ---- the hunt. With the alarm up they do not go back to their rounds: a few at a time are sent to where you were
  // last known to be, and officers walk in by the staff gate at every new stage and join in.
  const hardness = () => TUNE.difficulty[settings.difficulty] || TUNE.difficulty.night;
  const hunt = { x: 0, z: 0, next: 0, stage: 1, teams: [], walkIn: [], road: [] };
  function updateHunt(now) {
    const H = TUNE.hunt, a = actor(); let seen = false;
    for (const f of farmers.farmers) if (f.state === 'chase' && !f.ragdoll && now / 1000 - f.seenAt < .4) { seen = true; break; }
    if (seen) { hunt.x = a.x; hunt.z = a.z; hunt.next = Math.max(hunt.next, now + 4000); }
    if (!alarm) return;
    if (!seen && now > hunt.next) {
      hunt.next = now + H.every * 1000; const nearest = farmers.farmers.filter(f => farmers.free(f) && Math.hypot(f.p.x - hunt.x, f.p.z - hunt.z) < H.reach).sort((p, q) => Math.hypot(p.p.x - hunt.x, p.p.z - hunt.z) - Math.hypot(q.p.x - hunt.x, q.p.z - hunt.z)).slice(0, H.men);
      nearest.forEach((f, i) => { let x = hunt.x, z = hunt.z; for (let k = 0; k < 6; k++) { const r = i ? H.spread * (.35 + Math.random() * .65) : 2, t = Math.random() * 6.283; x = hunt.x + Math.cos(t) * r; z = hunt.z + Math.sin(t) * r; if (!world.blocked(x, z, .5)) break; } farmers.sendTo(f, x, z, i ? '' : ['SPREAD OUT!', 'CHECK OVER THERE!', 'FIND THEM!'][Math.floor(Math.random() * 3)]); });
    }
    while (hunt.stage < response.stage) { hunt.stage++; const n = H.team[hunt.stage]; if (n) hunt.teams.push({ at: now + H.delay * 1000, n }); }
    if (hunt.walkIn.length && now >= hunt.walkIn[0].at) { const { i } = hunt.walkIn.shift(), f = farmers.spawn('police', H.gate[0] + i * 1.8, H.gate[1], H.inside); f.route = [H.inside, ...H.posts.slice(i % 2 * 2), ...H.posts.slice(0, i % 2 * 2)]; }
    if (hunt.teams.length && now > hunt.teams[0].at && Math.hypot(a.x - H.gate[0], a.z - H.gate[1]) > 24) {
      const { n } = hunt.teams.shift(); for (let i = 0; i < n; i++) hunt.walkIn.push({ i, at: now + i * 400 });
      say(n > 1 ? `${n} OFFICERS HAVE COME IN BY THE STAFF GATE` : 'AN OFFICER HAS COME IN BY THE STAFF GATE', 3.2); }
    if (hunt.road.length && now > hunt.road[0].at) { const { stop } = hunt.road.shift(); police.arrive(response.stage >= 5 ? 'heavy' : 'police', 2, stop); }
  }
  // A dodge: a roll the way you are going (back, standing still) that nothing can hit you in the middle of.
  let dodgeAt = -1e9;
  // Cows walk free or the night is won: he shows it, if he is standing still with nobody on him. Any step lets go of it.
  function rejoice() { if (mode === 'foot' && foot.state.speed < .6 && !foot.state.busy && !foot.state.airborne && !foot.state.climbing && !fight.near()) moves.idle(foot.ninja?.person.motion, 'cheer', { fade: .2, speed: 1.1 }); }
  // He is at rest: standing still a moment with nothing after him. (A cow close by comes and puts her nose to him.)
  let restFrom = 0, petted = 0;
  function resting(now) {
    const p = foot.state, calm = mode === 'foot' && phase === 'play' && !paused && !alarm && !boxed && !dragging && !p.busy && !p.airborne && !p.climbing && !foot.fallen && !crouchOn && Math.hypot(p.speed || 0) < .3 && !['w', 'a', 's', 'd'].some(k => keys.has(k)) && farmers.alertLevel() < .3;
    if (!calm) restFrom = now; return p.resting = calm && now - restFrom > 1200;
  }
  function dodge() {
    if (mode === 'ride' && phase === 'play' && !paused) { if (cow.kick()) { buzz(20); audio.whoosh?.(); } return true; }   // in the saddle: she kicks out behind
    const now = gameNow(), p = foot.state, D = TUNE.dodge; if (phase !== 'play' || paused || mode !== 'foot' || boxed || dragging || p.busy || p.climbing || p.airborne || fight.holding() || now - dodgeAt < D.wait * 1000) return false;
    const go = runKeys(), f = (go.has('w') ? 1 : 0) - (go.has('s') ? 1 : 0), r = (go.has('d') ? 1 : 0) - (go.has('a') ? 1 : 0), fwd = f || r ? f : -1, l = Math.hypot(fwd, r) || 1, dx = (Math.sin(camYaw) * fwd - Math.cos(camYaw) * r) / l, dz = (Math.cos(camYaw) * fwd + Math.sin(camYaw) * r) / l;
    dodgeAt = now; crouchOn = false; lesson.did('dodge'); buzz(12); graceUntil = Math.max(graceUntil, now + D.safe * 1000); fight.cancel(); foot.face?.(Math.atan2(dx, dz), .45); foot.shove?.(dx * D.push, dz * D.push); moves.play(foot.ninja?.person.motion, 'dodge', { fade: .05, speed: moves.ready ? 2.1 : 1.6 }); audio.land?.('grass', .4); fx.puff(p.x, .1, p.z, 3); return true;
  }
  let bodyAlarm = null;
  function raiseAlarm(why, theirs = true) { if (alarm) return; if (theirs) stats.heard = true; alarm = true; alarmAt = 0; { const a = actor(); hunt.x = a.x; hunt.z = a.z; hunt.next = gameNow() + 1500; } response.calledAt = gameNow(); truck.start(); audio.siren(6); narrator.say('alarm'); if (why) say(why, 3); }
  const OWN = { fists: 1, tackle: 1, thrown: 1, bowled: 1, slam: 1, kick: 1, above: 1, fall: 1 };
  function onEvent(e) {
    // Off his feet, but not finished.
    if (e.type === 'floored') { if (e.by === 'blast') return; const f = e.farmer; audio.hit('body', f.p.x, f.p.z, 1.1); audio.hit(Math.random() < .5 ? 'voice-a-pain' : 'voice-b-pain', f.p.x, f.p.z, .8, .9); fx.puff(f.p.x, .15, f.p.z, 4); farmers.noise(f.p.x, f.p.z, 9, .35); if (!alarm && !alarmAt) alarmAt = gameNow() + 4500; return; }
    if (e.type === 'slam') { const hay = world.inHay(e.x, e.z); if (hay) { audio.land('grass', 1); if (!e.farmer.floored) e.farmer.found = true; say(e.farmer.floored ? 'INTO THE HAY' : 'INTO THE HAY · NOBODY WILL FIND HIM', 1.6); return; }
      audio.hit(world.indoors(e.x, e.z) ? 'metal' : 'wood', e.x, e.z, Math.min(1.3, e.speed / 7)); fx.puff(e.x, e.y, e.z, 7); shake = Math.max(shake, .35); buzz(30); return; }
    if (e.type === 'landed') { audio.hit('body', e.x, e.z, Math.min(1.1, .3 + e.speed * .1)); fx.puff(e.x, .1, e.z, 5); return; }
    if (e.type === 'bowled') { audio.hit('body', e.farmer.p.x, e.farmer.p.z, 1); shake = Math.max(shake, .4); buzz(45); say(e.count > 1 ? `${e.count + 1} IN ONE THROW` : 'BOWLED OVER', 1.3); return; }
    if (e.type === 'missed') { window.EdenMelee?.sound('whoosh', .6); if (e.hard) { audio.hit('wood', e.farmer.p.x, e.farmer.p.z, 1.1); say('HE RAN INTO THE WALL', 1.4); } return; }
    if (e.type === 'knockout') {
      if (e.by === 'blast') { stats.blasted = (stats.blasted || 0) + 1; return; }   // their own bomb: not yours to answer for
      if (OWN[e.by]) { health = Math.min(100, health + TUNE.heart.fists); provoke('assault', 'assault'); stats.knockouts++; audio.hit('kill', e.farmer.p.x, e.farmer.p.z, 1.1); audio.hit(Math.random() < .5 ? 'voice-a-death' : 'voice-b-death', e.farmer.p.x, e.farmer.p.z, .9); farmers.noise(e.farmer.p.x, e.farmer.p.z, 12, .6); narrator.down('fists', e.farmer.role === 'drover'); return; }
      if (e.by === 'takedown') { takedowns++; narrator.down('takedown', e.farmer.role === 'drover'); say('TAKEN DOWN', 1.1); audio.hit('body', e.farmer.p.x, e.farmer.p.z, .7); return; }
      narrator.down('trample', e.farmer.role === 'drover'); provoke(OWN_HERD(e.by) ? 'herdTrample' : 'trample', 'trampled'); OWN_HERD(e.by) ? stats.herdKnockouts++ : stats.knockouts++; shake = Math.max(shake, Math.min(.9, e.speed / 16)); if (e.by !== 'herd') say(e.speed > 13 ? 'FLATTENED' : 'KNOCKED OUT', 1.2);
      audio.hit(e.speed > 11 ? 'kill' : 'body', e.farmer.p.x, e.farmer.p.z, 1.2); audio.hit(Math.random() < .5 ? 'voice-a-death' : 'voice-b-death', e.farmer.p.x, e.farmer.p.z, .9); raiseAlarm();
    }
    // Seen: he shouts, and unless he is silenced in the next few seconds the alarm goes up.
    else if (e.type === 'spotted' && (e.farmer.role === 'worker' || e.farmer.role === 'drover')) { say(e.farmer.role === 'drover' ? 'A DROVER SAW YOU · HE IS RUNNING TO REPORT IT' : 'A WORKER SAW YOU · HE IS RUNNING TO REPORT IT', 3); audio.hit(Math.random() < .5 ? 'voice-a-pain' : 'voice-b-pain', e.farmer.p.x, e.farmer.p.z, .8, 1.1); }
    else if (e.type === 'reported') raiseAlarm('REPORTED · THE ALARM IS UP');
    else if (e.type === 'body-found') { say('A BODY HAS BEEN FOUND', 2.4); if (!alarm && !bodyAlarm) bodyAlarm = { farmer: e.farmer, at: gameNow() + 6000 }; }
    else if (e.type === 'aiming') window.EdenMelee?.sound('glint', .7);
    else if (e.type === 'shot') { const f = e.farmer, a = actor(); fx.muzzle(f.p.x + Math.sin(f.yaw) * .5, 1.35, f.p.z - Math.cos(f.yaw) * .5, e.dx, e.dz); audio.hit('metal', f.p.x, f.p.z, 1.3, 1.9); tracer.fire(f.p.x, f.p.z, a.x + (e.hit ? 0 : -e.dz * 1.2), a.z + (e.hit ? 0 : e.dx * 1.2), a.y || 0);
      if (e.hit) { const through = mode === 'foot' ? Math.max(fight.raised?.() ? .6 : 1, 0) : 1; damage((mode === 'foot' ? TUNE.staff.pistol.damageFoot : TUNE.staff.pistol.damageRide) * through, e.dx, e.dz, 2); } }
    else if (e.type === 'lob') blasts.spawn(e.x, e.z);
    else if (e.type === 'police-coming') { /* the siren says it */ }
    else if (e.type === 'police-arrived') rig.wideUntil = gameNow() + 3500, narrator.say('police'), say(e.role === 'heavy' ? 'HEAVY UNITS ARE OUT OF THE TRUCK' : e.z < -120 ? 'THEY HAVE CLOSED THE ROAD FURTHER DOWN · GO ROUND THEM' : `${e.count} POLICE BEYOND THE GATE`, 2.6);
    else if (e.type === 'police-car-hit') { provoke('policeVehicle', 'police car'); shake = Math.max(shake, .7); audio.hit('metal', e.x, e.z, 1.4, .6); say('A POLICE CAR IS HIT · THEY WILL ANSWER FOR IT', 2.6); }
    else if (e.type === 'spotted') { say('SPOTTED', 1.4); audio.hit(Math.random() < .5 ? 'voice-a-pain' : 'voice-b-pain', e.farmer.p.x, e.farmer.p.z, .8, .8); if (!alarm && !alarmAt) alarmAt = gameNow() + 4500; }
    else if (e.type === 'windup') { window.EdenMelee?.sound('glint', .8); if (mode === 'foot') lesson.threat(e.seconds); }
    // A farmer's blow: on foot it meets your guard first (parried: nothing; blocked: a chip; else all of it).
    else if (e.type === 'stabbed') { const through = mode === 'foot' ? fight.incoming(e) : 1; if (!through) { lesson.did('dodge'); buzz(18); } else damage((mode === 'foot' ? TUNE.staff.stabFoot : TUNE.staff.stabRide) * (e.damage ?? 1) * through, e.dx, e.dz, e.push || 3.2, { fall: through >= 1 && e.kind === 'charge' }); if (through === 1 && mode === 'foot' && !foot.fallen) foot.shove(e.dx * (e.push || 3), e.dz * (e.push || 3), .2); }
    else if (e.type === 'run-over') { damage(Math.min(mode === 'foot' ? 70 : 40, (mode === 'foot' ? 30 : 14) + e.speed * 1.6), e.dx, e.dz, 8, { fall: true }); audio.hit('metal', actor().x, actor().z, 1.2); }
    else if (e.type === 'rammed-truck') { shake = 1; fx.sparks(cow.state.x + cow.state.forward.x * 1.5, 1, cow.state.z + cow.state.forward.z * 1.5, cow.state.forward.x, cow.state.forward.z, 30); say(e.square > .88 ? 'PERFECT ANGLE' : 'SIDE HIT', 1.4); audio.hit('metal', cow.state.x, cow.state.z, 1.4, .7); }
    else if (e.type === 'glanced') { shake = Math.max(shake, .35); audio.hit('metal', cow.state.x, cow.state.z, .7); }
    else if (e.type === 'flipped') { { const t = truck.body.read().p; fx.sparks(t[0], .5, t[2], 0, 0, 40); fx.puff(t[0], .3, t[2], 14); } provoke('vehicle', 'truck'); stats.flips++; narrator.say('truck'); say('TRUCK FLIPPED', 2); audio.hit('metal', cow.state.x, cow.state.z, 1.5, .55); }
    else if (e.type === 'truck-coming') say('THEY CALLED THE TRUCK', 2.4);
  }
  // The narrator (narrator.js decides what is worth saying; the music makes room for him).
  const script = await fetch('/assets/cowninja/narrator/lines.json?v=2').then(r => r.json()).catch(() => ({ lines: {} }));
  const takes = await fetch('/assets/cowninja/narrator/manifest.json?v=2').then(r => r.json()).catch(() => ({}));
  const narrator = createNarrator({ lines: script.lines, files: takes.files, now: () => gameNow() / 1000,
    play: file => audio.voice(`/assets/cowninja/narrator/${file}?v=${takes.hashes[file]}`),
    caption: c => { const el = hud.caption; music.volume(settings.music * .55 * (c ? .45 : 1)); el.hidden = !c || !settings.captions; if (c) { el.firstChild.textContent = c.text; el.lastChild.textContent = c.source; el.lastChild.hidden = !c.source; } },
    memory: { load() { try { return JSON.parse(localStorage.getItem('cowninja-narrator') || '{}'); } catch { return {}; } }, save(h) { try { localStorage.setItem('cowninja-narrator', JSON.stringify(h)); } catch { /* private mode */ } } } });
  const hearNarrator = () => { audio.voiceVolume(settings.narrator); narrator.enable(settings.narrator > 0); }; hearNarrator();
  const nearFloor = a => { return TUNE.line.stations.some(([x, z]) => Math.hypot(a.x - x, a.z - z) < 14); };
  const fx = createFx({ scene, camera, quality: Number(query.get('q') ?? (settings.quality !== 'auto' && QUALITY[settings.quality] != null ? QUALITY[settings.quality] : (matchMedia?.('(pointer: coarse)').matches ? 3 : 0))), rain: query.get('rain') === '1' || STYLE === 'rain' });
  const farmers = createFarmers({ scene, physics, world, cow, blood, moves, tumble, onEvent, target: actor });
  const truck = createTruck({ scene, physics, world, cow, blood, onEvent, assets, target: actor });
  // The herd reports what happens to it: cows freed, blows on a gate, a gate that gives or holds, cows made safe.
  let cine = null, lastSaveAt = 0, commandAt = -1e9;
  function onHerd(e) {
    if (e.type === 'released') { narrator.say('free'); rejoice(); audio.moo(.3, actor().x, actor().z); say(`${roll(e.names)} ${e.count === 1 ? 'IS' : 'ARE'} FREE · ${herd.freeCount} IN THE HERD`, 4); }
    else if (e.type === 'cow-down') { shake = Math.max(shake, .25 * Math.max(0, 1 - Math.hypot(e.x - actor().x, e.z - actor().z) / 14)); audio.land?.('dirt', 1.2); fx.puff(e.x, .1, e.z, 6); }
    else if (e.type === 'kick') { if (e.hit) { audio.hit('hand-body', e.x, e.z, 1.4, .8); hitStopUntil = performance.now() + 60; shake = Math.max(shake, .35); buzz([20, 20, 50]); say(e.hit > 1 ? 'BOTH HOOVES' : 'KICKED', 1.1); } }
    else if (e.type === 'nuzzle') { audio.moo(.16, e.cow.p.x, e.cow.p.z); if (moves.has('pet')) moves.play(foot.ninja?.person.motion, 'pet', { fade: .3, speed: 1, mask: 'upper' }); buzz(15); if (gameNow() - petted > 45000) { petted = gameNow(); say(`${e.cow.name} KNOWS YOU`, 2); } health = Math.min(100, health + 6); }
    else if (e.type === 'charge') { audio.moo(.3); say(e.led ? `CHARGE · ${e.cows} ${e.cows === 1 ? 'COW' : 'COWS'} WITH YOU` : 'CHARGE', 1.6); }
    else if (e.type === 'thud') { fx.puff(e.gate.x, .6, e.gate.z, 4); if (e.power > 6) fx.sparks(e.gate.x, 1, e.gate.z, 0, 0, 6); audio.hit(e.gate.kind === 'main' ? 'metal' : 'wood', e.gate.x, e.gate.z, Math.min(1.4, .5 + e.power / 14)); shake = Math.max(shake, Math.min(.5, e.sum / e.need * .45)); }
    else if (e.type === 'break') {
      rig.wideUntil = gameNow() + 3000; fx.sparks(e.gate.x, 1.1, e.gate.z, e.gate.n[0], e.gate.n[1], 50); fx.puff(e.gate.x, .5, e.gate.z, 18);
      audio.hit('metal', e.gate.x, e.gate.z, 1.6, .6); audio.moo(.35); shake = 1; hitStopUntil = performance.now() + 90; if (e.gate.kind !== 'main') narrator.say('gate'); raiseAlarm(); provoke('gate', 'gate');
      say(e.gate.kind === 'main' ? 'THE MAIN GATE IS DOWN · RUN' : e.alone ? 'THEY BROKE IT THEMSELVES · GET BACK TO THEM' : 'THE GATE GIVES', 2.6);
      // A short look at the breakthrough from beyond the gate. Any input takes the camera back.
      if (cinematic) { const d = e.gate.n, tx = -d[1], tz = d[0]; cine = { until: gameNow() + 1700, pos: [e.gate.x + d[0] * 9 + tx * 5, 2.6, e.gate.z + d[1] * 9 + tz * 5], aim: [e.gate.x, 1.2, e.gate.z] }; }
    }
    else if (e.type === 'bounce') { const left = Math.round(e.left * 100);
      say(e.alone ? `ONE COW WON'T BREAK IT · GATE ${left}% · RIDE AT IT WITH THE HERD BEHIND YOU, OR AIM F AT IT`
        : `THE GATE HELD · ${Math.round(e.power)} OF ${Math.round(e.need)} FORCE · GATE ${left}% · CHARGE AGAIN, IT'S WEAKER NOW`, 4); }
    else if (e.type === 'saved') { lastSaveAt = gameNow(); narrator.call('saved', e.name); saveRun(); }
    else if (e.type === 'waiting') say('TOO FAR AHEAD OF YOU · THE HERD HAS STOPPED TO WAIT', 3);
    else if (e.type === 'lost') narrator.say('alone'), say('THE HERD HAS LOST YOU · ALONE, GUARDS WILL ROPE THEM · Q CALLS THEM', 3.5);
    else if (e.type === 'found') say('THE HERD HAS FOUND YOU', 1.6);
    else if (e.type === 'auto-charge') { audio.moo(.3); say(`THE HERD IS GOING FOR THE ${e.gate.kind === 'hall' ? 'HOLDING PEN' : 'PEN'} · ${e.cows} COWS`, 3); }
    else if (e.type === 'auto-quit') say('THE HERD GAVE UP ON THAT GATE · IT NEEDS MORE OF THEM', 3);
    else if (e.type === 'cow-lost') { narrator.call('lost', e.name); if (e.cause === 'line') { say(`${e.name} IS DEAD`, 3.5); audio.hit('kill', e.x, e.z, .9, .7); saveRun(); } blood.burst(e.x, 1, e.z, 0, 0, 22); blood.splat?.(e.x, e.z, 1.6); }
  }
  const herd = createHerd({ scene, world, cow, farmers, assets, leader: actor, onEvent: onHerd });
  farmers.setNav(herd.nav); cow.who = { ...RIDDEN };
  // Names in a line: "MABEL, JUNIPER AND 4 MORE".
  function roll(names = [], most = 2) { return names.length <= most + 1 ? names.length < 2 ? names[0] || 'A COW' : names.slice(0, -1).join(', ') + ' AND ' + names[names.length - 1] : names.slice(0, most).join(', ') + ` AND ${names.length - most} MORE`; }
  // The slaughter line: what the clock is for.
  const slaughter = createSlaughter({ scene, world, herd, farmers, leader: actor, onEvent: e => {
    if (e.type === 'line-call') { audio.bell?.(); narrator.say('call'); say(`THE LINE IS READY · THEY ARE COMING FOR ${e.cow.name}`, 3.5); }
    else if (e.type === 'line-led') { narrator.call('roped', e.cow.name); audio.moo(.5, e.cow.p.x, e.cow.p.z, 'distress'); say(e.kind === 'catch' ? `THEY HAVE ROPED ${e.cow.name}` : `${e.cow.name} IS ON THE ROPE · STOP HIM OR CUT HER LOOSE`, 3.5); }
    else if (e.type === 'line-hold') { narrator.say('hold'); audio.moo(.6, e.cow.p.x, e.cow.p.z, 'distress'); say(`${e.cow.name} IS ON THE KILL FLOOR · ${Math.round(e.seconds)} SECONDS`, 3.5); }
    else if (e.type === 'line-cut') { stats.rescued = (stats.rescued || 0) + 1; narrator.call('rescued', e.cow.name); audio.moo(.35, e.cow.p.x, e.cow.p.z); say(e.why === 'seen' ? `HE LET GO OF ${e.cow.name}` : `${e.cow.name} IS LOOSE`, 2.4); }
    else if (e.type === 'line-stopped') narrator.say('line'), say(e.relief ? 'THE LINE HAS STOPPED · THEY ARE SENDING FOR ANOTHER MAN' : 'THE LINE HAS STOPPED FOR GOOD', 4);
    else if (e.type === 'line-relief') { audio.bell?.(); say('ANOTHER DROVER IS ON SHIFT · THE LINE IS MOVING', 3.5); }
  } });
  const killFloor = createKillFloor({ scene, assets, herd, fx });
  // Is anything that moves within r of (x, z)? The indoor tubes redraw their shadow maps only while it is (world.js).
  // Anything alive within reach, moving or not: a cow shifting its weight in a pen still changes its shadow now and then.
  world.idlersNear = (x, z, r) => { const r2 = r * r; for (const c of herd.cows) if (c.state !== 'lost' && (c.p.x - x) * (c.p.x - x) + (c.p.z - z) * (c.p.z - z) < r2) return true; return false; };
  world.moversNear = (x, z, r) => {
    const r2 = r * r, near = (px, pz) => (px - x) * (px - x) + (pz - z) * (pz - z) < r2;
    if (foot.state.active && near(foot.state.x, foot.state.z)) return true;
    if (near(cow.state.x, cow.state.z)) return true;
    for (const f of farmers.farmers) { if (f.hidden) continue; if (!f.ragdoll) { if (near(f.p.x, f.p.z)) return true; } else if (f.down < 8 && f.ragdoll.pelvis) { const t = f.ragdoll.pelvis(); if (near(t.x, t.z)) return true; } }
    for (const c of herd.cows) if (c.state !== 'lost' && c.speed > .3 && near(c.p.x, c.p.z)) return true;   // grazing in place: its shadow can wait
    if (truck.active) { const t = truck.body.read().p; if (near(t[0], t[2])) return true; }
    return false;
  };
  const grass = query.get('grass') === '0' ? { update() {}, count: 0 } : createGrass({ scene, world, mask: world.groundMask, quality: Number(query.get('q') ?? (settings.quality !== 'auto' && QUALITY[settings.quality] != null ? QUALITY[settings.quality] : (matchMedia?.('(pointer: coarse)').matches ? 3 : 0))) });
  const minimap = createMinimap({ canvas: $('cn-map'), world, herd, farmers });
  const awareness = createAwareness({ root: container, scene, camera, farmers });
  let caughtAt = 0, mooAt = 0;
  const searchlights = createSearchlights({ scene, world, farmers, onCaught: () => { const now = gameNow(); if (now - caughtAt > 6000) { caughtAt = now; say('IN THE SEARCHLIGHT · GET OUT OF IT', 1.8); audio.hit('metal', actor().x, actor().z, .4, 2); } } });
  // A thrown stone: it arcs to where you aim and clatters, and anyone near enough goes to look. On foot only.
  let throwAt = 0, dragging = null;
  const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), new THREE.MeshStandardMaterial({ color: 0x77706a, roughness: .9 })); stone.visible = false; scene.add(stone);
  let flight = null;
  function throwStone(atX = null, atZ = null) {
    const now = gameNow(); if (phase !== 'play' || mode !== 'foot' || dragging || boxed || foot.state.busy || foot.state.climbing || now - throwAt < 2200) return;
    ray.setFromCamera({ x: 0, y: 0 }, camera); const p = foot.state; let tx, tz;
    if (atX != null) { tx = atX; tz = atZ; } else if (ray.ray.intersectPlane(ground, hitPoint)) { tx = hitPoint.x; tz = hitPoint.z; } else { tx = p.x + Math.sin(camYaw) * 18; tz = p.z + Math.cos(camYaw) * 18; }
    const d = Math.hypot(tx - p.x, tz - p.z), far = Math.min(24, Math.max(4, d)); tx = p.x + (tx - p.x) / (d || 1) * far; tz = p.z + (tz - p.z) / (d || 1) * far;
    throwAt = now; foot.face?.(Math.atan2(tx - p.x, tz - p.z), .4); if (!(moves.ready && moves.play(foot.ninja?.person.motion, 'throw', { at: .16, fade: .05, mask: 'upper' }))) foot.play('throw', { fade: .06, speed: 1.6, mask: 'upper' });
    flight = { x0: p.x, z0: p.z, y0: p.y + 1.6, x1: tx, z1: tz, t: 0, T: .35 + far * .03 };
  }
  // Cardboard boxes (config.js lists where they lie). In one you creep at a crouch and cannot run, jump, climb or
  // fight; keep still and nobody sees you.
  const boxes = TUNE.boxes.spots.map(([x, y, z, yaw]) => {
    const g = new THREE.Group(), m = assets.clone('cardboard_box_01');
    if (m) { m.scale.set(2.7, 3.0, 2.5); m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.add(m); }
    else { const b = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.0, 1.3), new THREE.MeshStandardMaterial({ color: 0x9a7448, roughness: .9 })); b.position.y = .5; b.castShadow = true; g.add(b); }
    g.position.set(x, y, z); g.rotation.y = yaw; scene.add(g); return g; });
  let boxed = null;
  // Bushes to hide in (config.js, bushes.js).
  const blobs = createBlobs({ scene }), underfoot = () => { const l = farmers.farmers.map(f => f.person); l.push(foot.ninja?.person, cow.rider?.person); return l; };
  const bushes = createBushes({ scene, spots: TUNE.bushes.spots, radius: TUNE.bushes.radius }); world.bushes = bushes.list;
  const boxNear = (p) => boxes.find(b => b !== boxed && Math.hypot(b.position.x - p.x, b.position.z - p.z) < 1.4 && Math.abs(b.position.y - p.y) < .7);
  function boxKeys() { held.clear(); for (const k of keys) if (k !== 'shift' && k !== 'space') held.add(k); held.add('crouch'); return held; }
  const held = new Set();
  // Crouch is a toggle (C, or LOW on a touch screen); breaking into a sprint stands you up. Climbing, C still lets go.
  let crouchOn = false, letGo = 0;
  function toggleCrouch() {
    if (phase !== 'play' || mode !== 'foot' || boxed) return;
    if (foot.state.climbing) { letGo = 3; return; }
    // In the air, C flips instead.
    if (foot.state.airborne) { if (foot.flipJump?.()) { stats.flips2 = (stats.flips2 || 0) + 1; audio.land?.('grass', .3); } return; }
    crouchOn = !crouchOn; if (crouchOn) stopRun();
  }
  function footKeys() {
    const keys = runKeys();
    if (crouchOn && keys.has('shift') && (keys.has('w') || keys.has('a') || keys.has('s') || keys.has('d'))) crouchOn = false;
    if (!crouchOn && letGo <= 0) return keys;
    held.clear(); for (const k of keys) held.add(k); held.add('crouch'); if (letGo > 0) letGo--; return held;
  }
  function dragKeys() { held.clear(); for (const k of keys) if (k !== 'shift' && k !== 'space') held.add(k); held.add('crouch'); return held; }
  function updateStone(dt) {
    if (!flight) { stone.visible = false; return; } flight.t += dt; const k = Math.min(1, flight.t / flight.T);
    stone.visible = true; stone.position.set(flight.x0 + (flight.x1 - flight.x0) * k, flight.y0 * (1 - k) + Math.sin(k * Math.PI) * (1.5 + flight.T * 3), flight.z0 + (flight.z1 - flight.z0) * k);
    if (k >= 1) { audio.hit(world.indoors(flight.x1, flight.z1) ? 'metal' : 'wood', flight.x1, flight.z1, .8, 1.5); farmers.noise(flight.x1, flight.z1, TUNE.staff.stoneRadius, .5); flight = null; }
  }
  const police = createPolice({ scene, physics, assets, farmers, herd, cow, audio, onEvent, heightAt: world.heightAt });
  // A pistol shot: a streak from the muzzle to where the round went.
  const tracer = (() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: .9 })); m.visible = false; scene.add(m); let until = 0;
    return { mesh: m, fire(x0, z0, x1, z1, y) { const d = Math.hypot(x1 - x0, z1 - z0) || 1; m.position.set((x0 + x1) / 2, 1.35 + y * .5, (z0 + z1) / 2); m.scale.set(.025, .025, d); m.rotation.y = Math.atan2(x1 - x0, z1 - z0); m.visible = true; until = gameNow() + 70; }, update(now) { if (m.visible && now > until) m.visible = false; } }; })();
  // Explosives. Whoever the blast reaches with nothing solid in between is hit. Riding: the first such blast shakes
  // you, and a second while you are still shaken throws you, whatever your health. A blast you dodged counts for nothing.
  let shaken = false, shakenAt = 0, threatAt = 0;
  const blasts = createBlasts({ scene, audio, onBlast(b) {
    fx.explosion(b.x, b.z);
    const a = actor(), dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 1, now = gameNow(), covered = (x, z) => !!world.sightBlocked(b.x, b.z, x, z);
    if (d < TUNE.blast.threatRange) threatAt = now;
    shake = Math.max(shake, Math.min(1, 9 / d));
    for (const f of farmers.standing()) { const fd = Math.hypot(f.p.x - b.x, f.p.z - b.z) || 1; if (fd < b.radius * .7 && !covered(f.p.x, f.p.z)) farmers.knock(f, (f.p.x - b.x) / fd * 7, (f.p.z - b.z) / fd * 7, 'blast', { floor: fd > b.radius * .35 && f.ups < 2 && f.role !== 'worker' && f.role !== 'drover' }); }
    const r = herd.blast(b.x, b.z, { covered, time: now / 1000 });
    if (r.killed) saveRun(), say(`${r.killed} COW${r.killed > 1 ? 'S' : ''} LOST TO THE BLAST · ${herd.lost} LOST IN ALL`, 3);
    if (phase !== 'play' || d >= b.radius || covered(a.x, a.z)) return;   // missed you, or you were behind something
    const k = 1 - d / b.radius * .6;
    if (mode === 'ride') {
      if (shaken && now - shakenAt > 350) { shaken = false; cow.setShaken(false); stats.blasted = (stats.blasted || 0) + 1; throwOff(dx / d, dz / d, 'THE BLAST THREW YOU · ON FOOT NOW · Q CALLS THE HERD'); herd.blast(a.x, a.z, { lethal: 0, time: now / 1000 }); damage(TUNE.blast.damageRide * k, dx / d, dz / d, 0); }
      else if (!shaken) { shaken = true; shakenAt = now; cow.setShaken(true); cow.buck(); cow.hit(dx / d, dz / d, 5); damage(TUNE.blast.damageRide * k, dx / d, dz / d, 2); say('SHAKEN · ONE MORE BLAST THROWS YOU · GET CLEAR', 3.5); audio.moo(.4); }
    } else damage(TUNE.blast.damageFoot * k, dx / d, dz / d, 4 + 4 * k, { fall: k > .55 });
  } });
  // Where the herd has been sent: a ring on the ground (green: go and hold; red: charge this gate).
  const orderMark = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 40), new THREE.MeshBasicMaterial({ color: 0x5dff8a, transparent: true, opacity: .9, depthTest: false, side: THREE.DoubleSide }));
  orderMark.rotation.x = -Math.PI / 2; orderMark.renderOrder = 5; orderMark.visible = false; scene.add(orderMark);
  const aimMark = new THREE.Group(); aimMark.visible = false; scene.add(aimMark);
  { const glow = new THREE.MeshBasicMaterial({ color: 0x5dff8a, transparent: true, opacity: .85, depthTest: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .7, 36), glow); ring.rotation.x = -Math.PI / 2; ring.position.y = .14; ring.renderOrder = 6;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0x5dff8a, transparent: true, opacity: .45, depthWrite: false }));
    beam.position.y = 1.5; aimMark.add(ring, beam); aimMark.userData = { ring, beam }; }
  let cinematic = query.get('cine') !== '0', view = 'auto', wide = 0, camEase = 0;
  // Camera state beyond position: the rider's orbit (right-drag or touch-drag while riding; eases back behind the cow
  // once you let go), zoom (mouse wheel), a spring for the chase view, a dip on landings, a kick from blows, a roll
  // into turns, and framing requests (close for a takedown or a lever, wide when the police arrive or a gate goes).
  const rig = { lookIdle: 9, orbitYaw: 0, orbitPitch: 0, orbitIdle: 9, zoom: 1, vel: new THREE.Vector3(), dip: 0, dipV: 0, kick: new THREE.Vector3(), roll: 0, lastYaw: 0, closeUntil: 0, wideUntil: 0, airFoot: false, airCow: false };
  const kick = (dx, dz, amount) => { rig.kick.x += dx * amount; rig.kick.z += dz * amount; rig.kick.y -= amount * .3; };
  // Aiming a herd order: hold F, a cursor shows where it will land and what it will do; let go to give it.
  const aim = { on: false, at: 0, x: 0, z: 0, check: null, checkedAt: 0 };
  // The way the stick (or the keys) points, on the ground; null when it points nowhere.
  const wish = () => { const go = runKeys(), f = (go.has('w') ? 1 : 0) - (go.has('s') ? 1 : 0), r = (go.has('d') ? 1 : 0) - (go.has('a') ? 1 : 0); return f || r ? Math.atan2(Math.sin(camYaw) * f - Math.cos(camYaw) * r, Math.cos(camYaw) * f + Math.sin(camYaw) * r) : null; };
  // Fists (Break Thy Rule's melee core): hit-stop freezes the game for a few frames, slow motion stretches a finisher.
  const fight = createFight({ foot, farmers, moves, hooks: { yaw: () => camYaw, wish, blocked: (x0, z0, x1, z1) => !!world.sightBlocked(x0, z0, x1, z1),
    onDive: ({ seconds }) => { graceUntil = Math.max(graceUntil, gameNow() + seconds * 1000); }, shake: a => { shake = Math.max(shake, a * 1.6); }, hitStop: ms => { hitStopUntil = performance.now() + Math.min(85, ms); },
    onHit: ({ farmer, ko, id }) => { lesson.did(id === 'tackle' ? 'tackle' : id === 'throw' ? 'throw' : 'hit'); buzz(ko ? [30, 20, 45] : 22); audio.hit('body', farmer.p.x, farmer.p.z, 1); farmers.noise(farmer.p.x, farmer.p.z, 9, .35); } } });
  // Phones and tablets start without reflections, occlusion and temporal smoothing; desktops get everything and step down if slow.
  // Gloom: the night exposed high and its shadows let go (post.js), under a darker, closer haze. On unless switched off in
  // Settings, live; ?gloom=0 | 1 for one visit. Only numbers change, never a light or a pass, so it costs nothing to draw.
  const gloomOn = () => STYLE !== 'photo' ? 0 : query.has('gloom') ? Number(query.get('gloom')) : settings.gloom === false ? 0 : 1, haze = { color: scene.fog.color.clone(), density: scene.fog.density };
  function applyGloom() { const g = gloomOn(); post.set({ gloomy: g }); if (STYLE === 'photo') { scene.fog.color.copy(haze.color).lerp(new THREE.Color(0x090c11), g); scene.fog.density = haze.density + .0025 * g; } }
  const handheld = matchMedia?.('(pointer: coarse)').matches;
  // Every step down in play costs a short freeze, so a device starts its next visits (three days) at what it settled on.
  const SCALE_KEY = 'btr-sharpness-cowninja';
  const settled = (() => { if (query.has('q') || settings.quality !== 'auto') return null; try { const k = JSON.parse(localStorage.getItem(SCALE_KEY) || 'null'); return k && Date.now() - k.at < 3 * 864e5 && [0, 1, 2, 3].includes(k.quality ?? 0) ? k : null; } catch { return null; } })();
  let quality = Number(query.get('q') ?? (settings.quality !== 'auto' && QUALITY[settings.quality] != null ? QUALITY[settings.quality] : (handheld ? 3 : Math.max(settled?.quality || 0, back.lite ? 2 : 0)))), post = createGrimPost({ renderer, scene, camera, level: quality, occlusion: query.get('ao') !== '0', style: STYLE, gloom: gloomOn() });
  applyGloom();

  // Input. `keys` holds what is held; E (use) and Q (whistle) are single presses.
  const keys = new Set(), map = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', ShiftLeft: 'shift', ShiftRight: 'shift', Space: 'space',  ControlLeft: 'crouch' };
  let camYaw = world.spawn.yaw, camPitch = -.12;
  // Shift is enough to run (owner's request): held, he runs where you look; tapped, he keeps running until Shift, S, a
  // use or a crouch stops him. A and D still bend the run. `runs` is what drives him, `auto` the tapped one.
  const run = { held: false, auto: false, was: false, at: 0 }, driven = new Set();
  const stopRun = () => { run.auto = run.held = false; };
  function shiftDown() { if (run.held) return; run.held = true; run.was = run.auto; run.at = performance.now(); run.plain = !(keys.has('w') || keys.has('a') || keys.has('s') || keys.has('d')); }
  function shiftUp() { if (!run.held) return; run.held = false; run.auto = performance.now() - run.at < 260 && !run.was && run.plain; }
  function runKeys() {
    if (keys.has('s')) run.auto = false;
    if (!run.auto && !run.held || keys.has('s')) return keys;
    driven.clear(); for (const k of keys) driven.add(k); driven.add('shift'); driven.add('w'); return driven;
  }
  addEventListener('keydown', e => {
    const k = map[e.code];
    if (!k) { if (e.repeat) return; if (e.code === 'Escape' && (phase === 'play')) { paused ? resumeGame() : pauseGame(); } else if (paused) { if (e.code === 'KeyR') askRestart(); return; } else if (e.code === 'KeyR' && phase === 'play') pauseGame('restart'); else if (e.code === 'KeyR' && phase !== 'intro') restart(); else if (e.code === 'KeyE') use(); else if (e.code === 'KeyH') { const full = hud.keys.classList.toggle('compact') === false; try { localStorage.setItem('cowninja-keys', full ? 'full' : 'compact'); } catch {} } else if (e.code === 'KeyQ') whistle(); else if (e.code === 'KeyF') { if (phase === 'play') { aim.on = true; aim.at = gameNow(); aim.checkedAt = 0; } } else if (e.code === 'KeyC') toggleCrouch(); else if (e.code === 'KeyV') cycleView(); else if (e.code === 'KeyG') throwStone(); else if (e.code === 'KeyX') dodge(); else if (e.code === 'KeyP' && phase === 'play') pauseGame('settings'); return; }
    if (paused || phase !== 'play' && document.activeElement?.closest?.('.cn-menu-layer')) return;
    e.preventDefault(); if (e.repeat && (k === 'space' || k === 'shift')) return; keys.add(k); if (k === 'shift') shiftDown();
  });
  addEventListener('keyup', e => { const k = map[e.code]; if (k) keys.delete(k); if (k === 'shift') shiftUp(); else if (k === 'w') run.auto = false; if (e.code === 'KeyF' && aim.on) { aim.on = false; commandAt2D(pointer.x, pointer.y); } });
  // Riding, the mouse is free (click gives orders): drag with the right button to look round; the wheel zooms.
  let orbitDrag = false;
  renderer.domElement.addEventListener('mousedown', e => { if (e.button === 2 && mode === 'ride') orbitDrag = true; });
  addEventListener('mouseup', e => { if (e.button === 2) orbitDrag = false; });
  addEventListener('mousemove', e => { if (orbitDrag && mode === 'ride') look(e.movementX, e.movementY); });
  renderer.domElement.addEventListener('wheel', e => { rig.zoom = Math.max(.6, Math.min(1.9, rig.zoom * (e.deltaY > 0 ? 1.08 : 1 / 1.08))); e.preventDefault(); }, { passive: false });
  addEventListener('keydown', e => { if (!e.repeat) cine = null; }); addEventListener('pointerdown', () => { cine = null; });
  // Herd orders. F (or a click while riding, or a tap on a touch screen) sends the herd to the spot under the cursor
  // (the middle of the screen while the mouse is steering the camera); on a closed gate it means "charge it".
  const pointer = { x: 0, y: 0 }, ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitPoint = new THREE.Vector3();
  addEventListener('mousemove', e => { if (document.pointerLockElement === renderer.domElement) { pointer.x = 0; pointer.y = 0; } else { const b = renderer.domElement.getBoundingClientRect(); pointer.x = (e.clientX - b.left) / b.width * 2 - 1; pointer.y = -((e.clientY - b.top) / b.height * 2 - 1); } });
  function commandAt2D(sx, sy) {
    if (phase !== 'play') return null;
    ray.setFromCamera({ x: sx, y: sy }, camera);
    if (!ray.ray.intersectPlane(ground, hitPoint) || hitPoint.distanceTo(camera.position) > 140) { hitPoint.copy(ray.ray.direction).setY(0).normalize().multiplyScalar(60).add(camera.position).setY(0); }
    return command(hitPoint.x, hitPoint.z);
  }
  function command(x, z) {
    const r = herd.command(x, z);
    if (!r.ok) { say(`${r.reason} · THE HERD KEEPS ITS ORDER`, 2.2); audio.hit('wood', actor().x, actor().z, .35, 1.6); orderFlash = gameNow(); return r; }
    commandAt = gameNow(); audio.whistle(); farmers.noise(actor().x, actor().z, 10, .35);
    say(r.type === 'charge' ? `HERD · CHARGE THE ${r.gate.kind === 'main' ? 'MAIN ' : ''}GATE · ${r.outlook.verdict}` : 'HERD · GO THERE AND HOLD', 2);
    return r;
  }
  let orderFlash = 0;
  function cycleView() { view = view === 'auto' ? 'herd' : view === 'herd' ? 'close' : 'auto'; say(view === 'herd' ? 'CAMERA · HERD VIEW' : view === 'close' ? 'CAMERA · CLOSE' : 'CAMERA · AUTO', 1.2); }
  renderer.domElement.addEventListener('click', e => { if (phase === 'play' && mode === 'ride') { const b = renderer.domElement.getBoundingClientRect(); commandAt2D((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1)); } });
  { let tap = null; const el = document.getElementById('scene') || renderer.domElement;
    el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; });
    el.addEventListener('pointerup', e => { if (!tap || e.pointerId !== tap.id) return; const quick = performance.now() - tap.t < 300 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12; tap = null;
      if (quick && fighting() && fight.near()) { fight.attack(true); fight.attack(false); return; }   // somebody on you: a tap anywhere hits him
      if (quick) { const b = renderer.domElement.getBoundingClientRect(); commandAt2D((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1)); } }); }
  addEventListener('blur', () => { keys.clear(); stopRun(); });
  const look = (dx, dy) => {
    if (paused) return;
    dx *= settings.sensitivity; dy *= settings.sensitivity * (settings.invertY ? -1 : 1);
    if (mode === 'ride') { rig.orbitYaw = Math.max(-2.6, Math.min(2.6, rig.orbitYaw - dx * .004)); rig.orbitPitch = Math.max(-.35, Math.min(.6, rig.orbitPitch - dy * .003)); rig.orbitIdle = 0; return; }
    camYaw -= dx * .0024; camPitch = Math.max(-1.1, Math.min(.75, camPitch - dy * .002)); rig.lookIdle = 0; };
  renderer.domElement.addEventListener('click', () => { if (phase === 'play' && mode === 'foot' && document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); });
  addEventListener('mousemove', e => { if (document.pointerLockElement === renderer.domElement) look(e.movementX, e.movementY); });
  // Fists: left mouse (or J) punches, tap for jab/cross and hold for the haymaker; right mouse (or K) guards.
  const fighting = () => phase === 'play' && mode === 'foot' && !boxed;
  renderer.domElement.addEventListener('mousedown', e => { if (!fighting() || document.pointerLockElement !== renderer.domElement) return; if (e.button === 0) fight.attack(true); else if (e.button === 2) fight.guard(true); });
  addEventListener('mouseup', e => { if (e.button === 0) fight.attack(false); else if (e.button === 2) fight.guard(false); });
  renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.repeat || !fighting()) return; if (e.code === 'KeyJ') fight.attack(true); else if (e.code === 'KeyK') fight.guard(true); });
  addEventListener('keyup', e => { if (e.code === 'KeyJ') fight.attack(false); else if (e.code === 'KeyK') fight.guard(false); });
  const touch = createTouch({ root: $('cn-touch'), keys, onAct: () => use(), onWhistle: () => whistle(), onLook: look, onThrow: () => throwStone(), onCrouch: () => toggleCrouch(), onDodge: () => dodge(), onHold: () => { if (mode === 'foot') foot.plant(.1); }, onAttack: down => { if (fighting() || !down) fight.attack(down); }, onGuard: down => { if (fighting() || !down) fight.guard(down); } });

  // What E would do right now, or null. Riding: get off. On foot: a takedown, the pen latch, or back on the cow.
  function option() {
    if (phase !== 'play') return null;
    if (herd.saved > 0 && Math.hypot(actor().x - world.exit.x, actor().z - world.exit.z) < world.exit.radius + 3) { const left = herd.penned + herd.freeCount + herd.led; return { kind: 'leave', left, label: !left ? `LEAVE WITH ${herd.saved} SAFE` : gameNow() < leaveSure ? `ABANDON ${left}: PRESS AGAIN` : `LEAVE · ${left} ARE STILL IN THERE` }; }
    if (mode === 'ride') return foot.available && Math.abs(cow.state.speed) < 5 && !cow.state.airborne ? { kind: 'dismount', label: 'GET OFF' } : null;
    const p = foot.state;
    if (p.busy || p.airborne || fight.holding()) return null;
    // Above somebody, on a wall or a ledge: drop on him.
    if (!boxed && !dragging && p.y > 1.7) { let best = null, bd = TUNE.drop.reach; for (const f of farmers.standing()) { if (f.takedown || f.rising || f.role === 'heavy') continue; const d = Math.hypot(f.p.x - p.x, f.p.z - p.z); if (d < bd && d < 2 + p.y * .8 && !world.lineBlocked?.(p.x + (f.p.x - p.x) / (d || 1) * .5, p.y + 1.2, p.z + (f.p.z - p.z) / (d || 1) * .5, f.p.x, 1.5, f.p.z)) { bd = d; best = f; } } if (best) return { kind: 'drop-on', label: 'DROP ON HIM', farmer: best }; }
    if (p.climbing) return null;
    if (boxed) return { kind: 'unbox', label: 'GET OUT OF THE BOX' };
    if (dragging) return { kind: 'drop', label: world.inHay(p.x, p.z) ? 'HIDE THE BODY IN THE HAY' : 'LET GO OF THE BODY' };
    const near = Math.abs(p.y) < .2 ? farmers.nearest(p.x, p.z, TUNE.grab.reach) : null;
    if (near && near.unaware && Math.hypot(near.farmer.p.x - p.x, near.farmer.p.z - p.z) < 1.8) return { kind: 'takedown', label: 'TAKE DOWN', farmer: near.farmer };
    // Right at a lever E is the lever, whoever is beside him: men at his back must not keep the gate shut.
    const lever = world.leverNear(p.x, p.z, 1.5, p.y);
    if (near && !lever && fight.canGrab(near.farmer)) return { kind: 'grab', label: 'GRAB AND THROW', farmer: near.farmer };
    if (Math.abs(p.y) < 1) { const l = slaughter.lines.find(o => o.phase !== 'fetch' && Math.hypot(o.cow.p.x - p.x, o.cow.p.z - p.z) < 2.7); if (l) return { kind: 'cut', label: `CUT ${l.cow.name} LOOSE`, cow: l.cow }; }
    { const g = world.leverNear(p.x, p.z, 2.4, p.y); if (g) return { kind: 'latch', label: g.kind === 'main' ? 'OPEN THE MAIN GATE' : alarm ? 'CRANK THE LEVER' : 'PULL THE LEVER', gate: g }; }
    if (p.y > 2) { const g = world.leverNear(p.x, p.z, 2.8); if (g) return { kind: 'none', label: 'THE LEVER IS INSIDE, UNDER YOU' }; }
    if (Math.hypot(p.x - cow.state.x, p.z - cow.state.z) < 2.9) return { kind: 'mount', label: `RIDE ${cow.who.name}` };
    { const b = Math.abs(p.y) < .3 ? farmers.downNear(p.x, p.z, 1.9) : null; if (b) return { kind: 'drag', label: 'DRAG THE BODY', body: b }; }
    { const b = boxNear(p); if (b && !near) return { kind: 'box', label: 'GET IN THE BOX', box: b }; }
    if (herd.free) { const other = herd.nearest(p.x, p.z, 2.6); if (other) return { kind: 'mount', label: `RIDE ${other.name}`, swap: other }; }
    return near ? { kind: 'none', label: 'TOO BIG TO THROW · STAGGER HIM FIRST' } : null;
  }
  // A lever on its way down. Quiet, it is one pull; once the alarm is up the gates are locked and it has to be cranked:
  // walk away and it springs back, and every hit you take costs you time on it.
  function stepPull() {
    if (!pulling) return; const now = gameNow(), p = foot.state;
    if (pulling.crank) { if (mode !== 'foot' || Math.hypot(p.x - pulling.lever.x, p.z - pulling.lever.z) > 2.6) { pulling = null; say('THE LEVER SPRANG BACK', 1.6); return; }
      if (now > pulling.clank && now < pulling.at) { pulling.clank = now + 600; foot.play('push', { fade: .1, speed: 1.35, mask: 'full' }); audio.hit('metal', pulling.lever.x, pulling.lever.z, .6); } }
    if (now >= pulling.at) { const id = pulling.gate; pulling = null; world.openGate(id); }
  }
  let leaveSure = 0;
  function use() {
    const o = option(); if (!o) return;
    if (o.kind !== 'grab' && o.kind !== 'drop-on' && o.kind !== 'leave') run.auto = false;
    if (o.kind === 'leave') { if (o.left && gameNow() > leaveSure) { leaveSure = gameNow() + 4000; const names = herd.cows.filter(c => c.state === 'penned' || c.state === 'free' || c.state === 'led').map(c => c.name); say(`${roll(names)} WILL DIE HERE · GO BACK, OR PRESS AGAIN TO LEAVE THEM`, 4); return; } end(true); return; }
    if (o.kind === 'grab') { fight.grab(o.farmer); return; }
    if (o.kind === 'drop-on') { foot.pounceOn(o.farmer.p, 2.6); return; }
    if (o.kind === 'cut') { const p = foot.state; foot.face?.(Math.atan2(o.cow.p.x - p.x, o.cow.p.z - p.z), .4); foot.play('cross', { fade: .05, speed: 1.6, mask: 'upper' }); slaughter.cut(o.cow); return; }
    if (o.kind === 'box') { boxed = o.box; crouchOn = false; foot.state.boxed = true; say('IN A BOX · KEEP STILL AND NOBODY SEES YOU · E GETS OUT', 3); audio.hit('wood', boxed.position.x, boxed.position.z, .4, 1.4); return; }
    if (o.kind === 'unbox') { const b = boxed; boxed = null; foot.state.boxed = false; foot.holder.visible = true; b.rotation.x = b.rotation.z = 0; b.position.y = foot.state.y; foot.play('jumpLand', { fade: .05, speed: 1.4, mask: 'full' }); return; }
    if (o.kind === 'drag') { dragging = o.body; foot.play('pickup', { fade: .1, speed: 1.4, mask: 'upper' }); say('DRAGGING · FIND HAY TO HIDE HIM · E LETS GO', 2.4); return; }
    if (o.kind === 'drop') { const p = foot.state, t = dragging.ragdoll.pelvis(); if (world.inHay(p.x, p.z) && Math.hypot(t.x - p.x, t.z - p.z) < 2.6) { farmers.hide(dragging); stats.hidden = (stats.hidden || 0) + 1; say('HIDDEN', 1.2); audio.hit('body', p.x, p.z, .5); } dragging = null; return; }
    if (o.kind === 'dismount') {
      const c = cow.state, side = [[-1.35, 0], [1.35, 0], [0, 1.9]].map(([r, b]) => [c.x + Math.cos(c.yaw) * r - c.forward.x * b, c.z + Math.sin(c.yaw) * r - c.forward.z * b]).find(([x, z]) => !world.blocked(x, z, .4));
      if (!side) { say('NO ROOM TO GET OFF', 1.2); return; }
      camYaw = Math.PI - c.yaw; camPitch = -.15;
      if (!foot.enter(side[0], side[1], camYaw)) return;
      mode = 'foot'; cow.setRider(false); calling = 0; keys.delete('shift'); if (!moves.has('dismount') || !moves.play(foot.ninja?.person.motion, 'dismount', { speed: 1.7, fade: .06 })) foot.play('jumpLand', { fade: .05, speed: 1.3, mask: 'full' }); say('ON FOOT', 1);
      if (!touch.active) renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
    } else if (o.kind === 'mount') { const fx = foot.state.x, fz = foot.state.z; if (o.swap) herd.swap(o.swap, cow); mode = 'ride'; crouchOn = false; foot.leave(); cow.mountFrom(fx, fz, m => moves.has('mount') && moves.play(m, 'mount', { speed: 1.9, fade: .06 })); calling = 0; document.exitPointerLock?.(); audio.moo(.14); }
    else if (o.kind === 'takedown') {
      const f = o.farmer, A = window.GardenAnim;
      // The source pair faces the same way, with the ninja behind the farmer. Both sample the same clock, so slow
      // frames cannot separate the grab from the victim's response. Keep the existing quick hit if clips are absent.
      // With no room for the long one (a wall, a lever's post) it is the quick one: E never does nothing.
      const quick = () => {
        const p = foot.state, d = Math.hypot(f.p.x - p.x, f.p.z - p.z) || 1;
        if (A?.has?.('cnStab') && foot.play('cnStab', { fade: .08, speed: 1.7, start: 2.4, mask: 'upper' })) setTimeout(() => foot.ninja?.person.motion.stop?.('cnStab', .25), 1300);
        else foot.play('cross', { fade: .05, speed: 1.6, mask: 'upper' });
        farmers.knock(f, (f.p.x - p.x) / d * 2.4, (f.p.z - p.z) / d * 2.4, 'takedown');
      };
      if (A?.has('stealthAssassin') && A.has('stealthVictim') && foot.ninja?.person && f.person) {
        // Skip the source's walking approach: the player has already approached. Keep both roles' authored drag
        // and retreat after the grab, with their full paths checked against the yard before either one commits.
        const yaw = Math.PI - f.yaw, sourceEnd = Math.min(A.duration('stealthAssassin'), A.duration('stealthVictim')), sourceStart = Math.min(2, sourceEnd * .3);
        const { x, z } = pairedAnchor(A, foot.ninja.person, f.person, { x: f.p.x, z: f.p.z, yaw, start: sourceStart });
        if (!farmers.beginTakedown(f, { sourceStart, sourceEnd })) { quick(); return; }
        const started = foot.beginAction({ x, z, yaw, sourceStart, sourceEnd, duration: (sourceEnd - sourceStart) / 1.45,
          valid: () => !f.ragdoll && !!f.takedown,
          onProgress: p => farmers.poseTakedown(f, p), onFinish: () => farmers.finishTakedown(f), onCancel: () => farmers.cancelTakedown(f) });
        if (!started) { farmers.cancelTakedown(f); quick(); }
      } else quick();
    }
    else if (o.kind === 'latch') { rig.closeUntil = gameNow() + 1400; const g = o.gate, p = foot.state; foot.face?.(Math.atan2(g.lever.x - p.x, g.lever.z - p.z), .55); if (alarm || !(moves.ready && moves.play(foot.ninja?.person.motion, 'pull', { fade: .08, speed: 2.2, start: .35 }))) foot.play('push', { fade: .08, speed: 1.35, mask: 'full' }); { const t = gameNow(), crank = alarm ? TUNE.locks.crank * 1000 : 0; if (!pulling) { pulling = { gate: g.id, at: t + (crank || 330), from: t, crank, clank: t + 600, lever: g.lever }; if (crank) say('LOCKED DOWN · STAY ON THE LEVER', 1.8); } } audio.hit(o.gate.kind === 'main' ? 'metal' : 'wood', o.gate.x, o.gate.z, .8); }
  }
  // The whistle: on foot it brings the cow to you. Anyone close enough hears it too.
  function whistle() {
    const now = gameNow(); if (phase !== 'play' || now - whistleAt < 1500) return; whistleAt = now; audio.whistle(); if (mode === 'foot') moves.idle(foot.ninja?.person.motion, foot.state.crouched && moves.has('reachUp') ? 'reachUp' : 'call', { mask: foot.state.speed > .5 ? 'upper' : 'full', speed: 1.2, fade: .12 });
    const a = actor(); farmers.noise(a.x, a.z, 15, .55);
    const n = herd.recall(); if (mode === 'foot') calling = 14; else audio.moo(.2);
    say(n ? `HERD · TO ME (${n})` : mode === 'foot' ? 'CALLING YOUR COW' : 'NO FREE COWS YET', 1.4);
  }

  let endAt = 0;
  function end(won) {
    foot.cancelAction();
    phase = won ? 'won' : 'lost'; if (won && !(mode === 'foot' && moves.has('victory') && moves.idle(foot.ninja?.person.motion, 'victory', { fade: .2 }))) rejoice(); if (!won) farmers.gloat(actor()); narrator.say(!won ? 'lose' : herd.saved === herd.count ? 'full' : 'win'); stats.time = (gameNow() - stats.start) / 1000; document.exitPointerLock?.();
    const down = stats.knockouts + stats.herdKnockouts + takedowns, ghost = won && !stats.heard, who = s => herd.cows.filter(c => c.state === s).map(c => c.name), names = who('saved');
    if (won && mode === 'ride') names.push(cow.who.name);
    // Ratings: earned this run, and whether each beats your best (kept in this browser).
    const noHarm = stats.knockouts === 0 && stats.herdKnockouts === 0, quick = won && stats.time < TUNE.finish.par;
    const ratings = [['GHOST', ghost], ['NO ONE HURT', won && noHarm], ['FULL RESCUE', won && herd.saved === herd.count], ['UNDER ' + Math.round(TUNE.finish.par / 60) + ' MIN', quick], ['NO CHECKPOINT', won && !stats.retries]];
    let best = {}; try { best = JSON.parse(localStorage.getItem('cowninja-best') || '{}'); } catch { /* private mode */ }
    const record = won && herd.saved > (best.saved || 0), faster = won && herd.saved === herd.count && (!best.fullTime || stats.time < best.fullTime);
    if (won) { if (record) best.saved = herd.saved; if (faster) best.fullTime = stats.time; best.ratings = [...new Set([...(best.ratings || []), ...ratings.filter(r => r[1]).map(r => r[0])])]; try { localStorage.setItem('cowninja-best', JSON.stringify(best)); } catch { /* private mode */ } }
    $('cn-ratings').innerHTML = ratings.map(([name, got]) => `<li data-got="${got ? 1 : 0}">${name}</li>`).join('') + (record ? `<li data-got="1" data-best="1">${herd.saved} SAVED</li>` : '') + (faster ? `<li data-got="1" data-best="1">${Math.floor(stats.time / 60)}:${String(Math.floor(stats.time % 60)).padStart(2, '0')}</li>` : '');
    $('cn-continue').hidden = won || !checkpoint || herd.lost === herd.count;
    const full = won && herd.saved === herd.count, tally = `${herd.saved} of ${herd.count} cows safe · ${herd.lost} lost · ${herd.penned + herd.freeCount + herd.led} left behind`;
    // A letter for the night, the pasture (everyone you have ever got out, by name) and what it earns you.
    { const left = herd.count - herd.saved, rank = !won ? '' : full ? 'S' : left <= 4 ? 'A' : left <= 12 ? 'B' : left <= 24 ? 'C' : 'D', el = $('cn-rank'); el.textContent = rank; el.hidden = !rank; el.dataset.rank = rank;
      const before = earned(); let fresh = 0; if (won) { const kept = pasture(); for (const n of who('saved')) if (!kept.has(n)) { kept.add(n); fresh++; } try { localStorage.setItem('cowninja-pasture', JSON.stringify([...kept])); } catch { /* private mode */ } }
      const news = Object.keys(SASH_FOR).filter(k => earned()[k] && !before[k]); $('cn-end-pasture').textContent = won ? `THE PASTURE · ${pasture().size} OF ${herd.count}${fresh ? ` · ${fresh} NEW TONIGHT` : ''}${news.length ? ` · ${news.map(k => k.toUpperCase()).join(' AND ')} SASH EARNED (SETTINGS)` : ''}` : ''; showPasture(); }
    $('cn-end-title').textContent = won ? (full ? (ghost ? 'GHOST · FULL RESCUE' : 'FULL RESCUE') : herd.count - herd.saved <= 4 ? `ALMOST ALL OF THEM · ${herd.saved} OF ${herd.count}` : `${herd.saved} OUT · ${herd.count - herd.saved} NOT`) : herd.lost === herd.count ? 'NO ONE LEFT TO SAVE' : 'THEY GOT YOU';
    $('cn-end-body').textContent = `${tally} · ${down} ${down === 1 ? 'person' : 'people'} down (${takedowns} quietly, ${stats.herdKnockouts} by the herd) · ${stats.flips} truck${stats.flips === 1 ? '' : 's'} flipped · response reached ${STAGES[Math.max(response.stage, alarm ? 2 : 0)]} · ${stats.rescued ? `${stats.rescued} cut loose from the rope · ` : ''}${stats.thrown} time${stats.thrown === 1 ? '' : 's'} thrown · ${stats.time.toFixed(0)} s`;
    // Everybody by name.
    { const box = $('cn-end-names'); box.textContent = ''; for (const [label, list, kind] of [['SAFE', names, 'saved'], ['LOST', who('lost'), 'lost'], ['LEFT BEHIND', [...who('penned'), ...who('free'), ...who('led')], 'left']]) { if (!list.length) continue;
      const row = document.createElement('p'), b = document.createElement('b'); row.dataset.kind = kind; b.textContent = label; row.append(b, ' ' + list.join(' · ')); box.append(row); } }
    endAt = gameNow() + (won ? 900 : 1700); if (won) clearRun();   // the fall, or the cheer, is seen first
  }
  // A new run without reloading the page: the yard, the herd, the staff, the police, the truck, the bombs, the blood
  // and the mission go back to how they began. Models, textures, physics and compiled shaders are all kept, so it
  // takes a frame instead of a minute. `menu` goes back to the title screen instead of straight into play.
  function resetRun({ menu = false } = {}) {
    foot.cancelAction(); fight.cancel?.(); fight.attack?.(false); fight.guard?.(false);
    if (paused) { paused = false; layer.hidden = true; panel.hidden = true; $('cn-confirm').hidden = true; audio.pause?.(false); }
    $('cn-end').hidden = true; endAt = 0; lesson.reset();
    slaughter.reset(); world.reset(); herd.reset(); farmers.reset(); cow.who = { ...RIDDEN }; police.reset(); truck.reset(); blasts.reset(); blood.reset(); fx.reset(); searchlights.reset();
    cow.reset(); cow.setRider(false); cow.setShaken(false); foot.leave(); foot.state.boxed = false; foot.holder.visible = false;
    boxes.forEach((b, i) => { const [x, y, z, yaw] = TUNE.boxes.spots[i]; b.position.set(x, y, z); b.rotation.set(0, yaw, 0); });
    boxed = null; dragging = null; crouchOn = false; letGo = 0; flight = null; stone.visible = false; tracer.update(Infinity);
    health = 100; hurtAt = 0; pulling = null; tipDone.clear(); hurtFlash = 0; shake = 0; alarm = false; alarmAt = 0; mode = 'foot'; calling = 0; whistleAt = 0; takedowns = 0; bodyAlarm = null; graceUntil = 0; bolt = null; dodgeAt = -1e9; leaveSure = 0; Object.assign(hunt, { x: 0, z: 0, next: 0, stage: 1 }); hunt.teams.length = hunt.walkIn.length = hunt.road.length = 0; killFloor.reset(); harden();
    Object.assign(response, { aggression: 0, stage: 0, calledAt: 0 }); response.reasons.length = 0;
    shaken = false; shakenAt = 0; threatAt = 0; cine = null; checkpoint = null; missionBeat = -1; savedPens = 0; lastSaveAt = 0; commandAt = -1e9; orderFlash = 0; caughtAt = 0; throwAt = 0; hitStopUntil = 0;
    for (const k of Object.keys(stats)) delete stats[k]; Object.assign(stats, { knockouts: 0, herdKnockouts: 0, flips: 0, hits: 0, start: 0, time: 0, thrown: 0 });
    aim.on = false; aimMark.visible = false; orderMark.visible = false; keys.clear(); stopRun(); message = ''; $('cn-toast').classList.remove('show'); setPrompt('');
    rig.kick.set(0, 0, 0); rig.vel.set(0, 0, 0); Object.assign(rig, { dip: 0, dipV: 0, roll: 0, wideUntil: 0, closeUntil: 0, orbitYaw: 0, orbitPitch: 0, lookIdle: 9, orbitIdle: 9, airFoot: false, airCow: false });
    camYaw = world.spawn.yaw; camPitch = -.12; wide = 0; camEase = 0; camPos.set(world.spawn.x, 6, world.spawn.z - 9);
    beatsEl.forEach(el => { el.dataset.state = ''; }); post.set({ hurt: 0 }); runs++;
    narrator.reset(); if (menu) { phase = 'intro'; document.exitPointerLock?.(); $('cn-gate').hidden = false; showResume(); $('cn-enter').focus(); }
    else begin();
  }
  // What good play earns: a colour for the headband and sash.
  const SASH_FOR = { green: '19 cows in the pasture', white: 'a rescue with no one hurt', violet: 'a rescue as a ghost', gold: 'a full rescue' };
  function pasture() { try { return new Set(JSON.parse(localStorage.getItem('cowninja-pasture') || '[]')); } catch { return new Set(); } }
  function earned() { let best = {}; try { best = JSON.parse(localStorage.getItem('cowninja-best') || '{}'); } catch { /* private mode */ } const got = new Set(best.ratings || []); return { red: true, green: pasture().size >= 19, white: got.has('NO ONE HURT'), violet: got.has('GHOST'), gold: got.has('FULL RESCUE') }; }
  function showPasture() {
    const kept = pasture().size, have = earned(); $('cn-pasture').textContent = kept ? `THE PASTURE · ${kept} OF ${herd.count} HAVE MADE IT OUT` : ''; $('cn-pasture').hidden = !kept;
    for (const o of $('cn-settings').elements.sash.options) { o.disabled = !have[o.value]; o.textContent = o.value[0].toUpperCase() + o.value.slice(1) + (have[o.value] ? '' : ` · earned by ${SASH_FOR[o.value]}`); }
    if (!have[settings.sash]) settings.sash = 'red'; $('cn-settings').elements.sash.value = settings.sash; setSash(settings.sash);
  }
  // How hard the night is, from the title screen or SETTINGS.
  const NIGHTS = { gentle: 'GENTLE', night: 'STANDARD', butcher: 'MERCILESS' };
  function harden() { const D = hardness(); Object.assign(farmers.hard, { sight: D.sight, mind: D.mind }); slaughter.setPace(D.clock); $('cn-night').textContent = `NIGHT: ${NIGHTS[settings.difficulty] || NIGHTS.night}`; }
  $('cn-night').onclick = () => { const all = Object.keys(NIGHTS); settings.difficulty = all[(all.indexOf(settings.difficulty) + 1) % all.length]; saveSettings(); $('cn-settings').elements.difficulty.value = settings.difficulty; harden(); if (phase === 'intro') slaughter.reset(); };
  let runs = 0, warm = null;
  function restart() { resetRun(); }

  // ---- Pause, settings, controls, credits. Esc (or losing the mouse, or leaving the tab) pauses; the picture holds,
  // the sound stops and game time stands still. The same panels open from the title screen.
  let paused = false;
  const layer = $('cn-pause'), panel = $('cn-panel');
  $('cn-teach').onclick = () => { lesson.forget(); $('cn-teach').textContent = 'THE FIRST FIGHT WILL TEACH YOU AGAIN'; };
  function pauseGame(open = null) {
    if (phase !== 'play') return;
    if (!paused) { paused = true; keys.clear(); stopRun(); aim.on = false; fight.attack?.(false); fight.guard?.(false); audio.pause?.(true); document.exitPointerLock?.(); layer.hidden = false; $('cn-pause-checkpoint').hidden = !checkpoint; $('cn-confirm').hidden = true; }
    if (open === 'restart') askRestart(); else if (open) openPanel(open); else $('cn-resume').focus();
  }
  function resumeGame() {
    if (!paused) return; paused = false; layer.hidden = true; panel.hidden = true; $('cn-pause-title').textContent = 'PAUSED'; $('cn-pause-note').hidden = true; $('cn-confirm').hidden = true; audio.pause?.(false); last = performance.now();
    if (!touch.active && mode === 'foot') renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); renderer.domElement.focus();
  }
  function askRestart() { $('cn-confirm').hidden = false; $('cn-confirm-yes').focus(); }
  $('cn-resume').onclick = resumeGame;
  $('cn-pause-restart').onclick = askRestart; $('cn-confirm-no').onclick = () => { $('cn-confirm').hidden = true; $('cn-resume').focus(); }; $('cn-confirm-yes').onclick = restart;
  $('cn-pause-checkpoint').onclick = () => { if (!checkpoint) return; paused = false; layer.hidden = true; audio.pause?.(false); last = performance.now(); phase = 'lost'; resume(); };
  // Leaving the game: pointer lock lost on foot (Esc), or the tab hidden.
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && phase === 'play' && mode === 'foot' && !touch.active && !paused && !lockReleaseOk) pauseGame(); lockReleaseOk = false; });
  let lockReleaseOk = false;
  document.addEventListener('visibilitychange', () => { if (document.hidden && phase === 'play') pauseGame(); });
  addEventListener('blur', () => { if (phase === 'play' && !paused && !touch.active) pauseGame(); });
  if (touch.active) { const b = document.createElement('button'); b.type = 'button'; b.className = 'cn-pause-btn'; b.dataset.xb = 'start'; b.textContent = 'II'; b.setAttribute('aria-label', 'Pause'); b.onclick = () => pauseGame(); $('cn-app').append(b); }
  for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('click', () => openPanel(b.dataset.open));
  function openPanel(name) {
    panel.hidden = false; panel.dataset.show = name; for (const sec of panel.querySelectorAll('[data-panel]')) sec.hidden = sec.dataset.panel !== name;
    if (name === 'credits') loadCredits();
    panel.querySelector('.cn-panel-close').focus();
  }
  function closePanel() { panel.hidden = true; (paused ? $('cn-resume') : $('cn-enter')).focus(); }
  panel.querySelector('.cn-panel-close').onclick = closePanel;
  addEventListener('keydown', e => { if (e.code === 'Escape' && !panel.hidden && phase !== 'play') { closePanel(); } });
  let credited = false;
  function loadCredits() {
    if (credited) return; credited = true;
    fetch('/assets/cowninja/CREDITS.txt').then(r => r.ok ? r.text() : '').then(t => { $('cn-credits-assets').textContent = t || 'See assets/cowninja/CREDITS.txt.'; }).catch(() => {});
  }
  // Settings: every control writes straight through, applies at once where it can, and is kept for next time.
  { const form = $('cn-settings');
    const set = (name, v) => { const el = form.elements[name]; if (!el) return; if (el.type === 'checkbox') el.checked = !!v; else el.value = v; };
    for (const [k, v] of Object.entries(settings)) set(k, v);
    const show = () => { for (const out of form.querySelectorAll('output[for]')) { const el = form.elements[out.htmlFor]; out.textContent = el.name === 'volume' || el.name === 'music' || el.name === 'narrator' ? Math.round(el.value * 100) + '%' : el.name === 'fov' ? el.value + '°' : (+el.value).toFixed(2) + '×'; } };
    show();
    form.addEventListener('input', e => {
      const el = e.target; if (!el.name) return; const v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value; settings[el.name] = v; saveSettings(); show();
      if (el.name === 'volume') audio.volume?.(v);
      if (el.name === 'music') music.volume(v * .55);
      if (el.name === 'narrator') hearNarrator();
      if (el.name === 'captions') hud.caption.hidden = true;
      if (el.name === 'hints') hud.keys.hidden = !v;
      if (el.name === 'quality') applyQuality();
      if (el.name === 'gloom') applyGloom();
      if (el.name === 'difficulty') harden();
      if (el.name === 'sash') setSash(v);
      if (el.name === 'style' || el.name === 'quality') $('cn-settings-note').hidden = false;
    });
    form.addEventListener('submit', e => e.preventDefault());
    $('cn-settings-reset').onclick = () => { Object.assign(settings, SETTINGS_DEFAULT); saveSettings(); for (const [k, v] of Object.entries(settings)) set(k, v); show(); audio.volume?.(settings.volume); music.volume(settings.music * .55); hearNarrator(); hud.keys.hidden = !settings.hints; applyQuality(); applyGloom(); harden(); setSash(settings.sash); };
  }
  function applyQuality() {
    if (settings.quality === 'auto' || query.has('q')) return;
    const next = QUALITY[settings.quality]; if (next == null || next === quality) return; quality = next;
    post.dispose(); post = createGrimPost({ renderer, scene, camera, level: quality, style: STYLE, gloom: gloomOn() });
    renderer.setPixelRatio(quality >= 3 ? .75 : quality >= 2 ? 1 : TOP_RATIO); renderer.setSize(container.clientWidth, container.clientHeight, false);
  }
  // The checkpoint: once a pen is open, dying puts you back at the staff gate with the world as you left it
  // (gates, herd, losses, police); the guards who had you lose track of you.
  let checkpoint = null;   // { x, z, yaw, name }
  function resume() {
    if (!checkpoint || phase !== 'lost') return;
    $('cn-end').hidden = true; endAt = 0; narrator.reset(); blasts.reset(); phase = 'play'; health = 100; slaughter.clock = Math.max(slaughter.clock, 25); hurtFlash = 0; stats.retries = (stats.retries || 0) + 1; graceUntil = gameNow() + 3000;
    if (mode === 'ride') { cow.setRider(false); mode = 'foot'; }
    foot.enter(checkpoint.x, checkpoint.z, checkpoint.yaw); camYaw = checkpoint.yaw; camPitch = -.12; camEase = 1;
    for (const f of farmers.farmers) if (!f.ragdoll && (f.state === 'chase' || f.alert > .3)) { f.state = 'patrol'; f.alert = .2; f.heard = null; f.windup = 0; f.aim = 0; }
    if (!touch.active) renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); say(`BACK AT ${checkpoint.name} · THE HERD IS WHERE YOU LEFT IT`, 3.5);
  }
  $('cn-continue').onclick = resume;
  // The same checkpoint survives closing the page: which gates are open and how the herd stands, in this browser.
  const RUN_KEY = 'cowninja-run';
  const savedRun = () => { try { const r = JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); return r && Array.isArray(r.gates) && r.gates.length ? r : null; } catch { return null; } };
  function runNow() { return { gates: world.gates.filter(g => g.open).map(g => g.id), saved: herd.saved, lost: herd.lost, cows: herd.snapshot(), at: checkpoint, heard: !!stats.heard, time: Math.round((gameNow() - stats.start) / 1000) }; }
  function saveRun() { if (phase !== 'play') return; try { localStorage.setItem(RUN_KEY, JSON.stringify(runNow())); } catch { /* private mode */ } }
  function clearRun() { try { localStorage.removeItem(RUN_KEY); } catch { /* private mode */ } showResume(); }
  function showResume() { const r = savedRun(), b = $('cn-resume-run'); b.hidden = !r; if (r) b.textContent = `CONTINUE · ${r.gates.length} ${r.gates.length === 1 ? 'GATE' : 'GATES'} OPEN${r.saved ? ' · ' + r.saved + ' SAFE' : ''}`; }
  function continueRun() {
    const r = savedRun(); if (!r) return begin(); pickUp(r);
  }
  function pickUp(r) {
    begin(); for (const id of r.gates) world.openGate(id); if (!herd.restore(r.cows)) herd.restoreTally(r.saved || 0, r.lost || 0);
    stats.heard = !!r.heard; tipDone.add('start').add('lever'); savedPens = -1; if (r.at && Number.isFinite(r.at.x) && Number.isFinite(r.at.z) && !world.blocked(r.at.x, r.at.z, .35)) { checkpoint = r.at; foot.enter(r.at.x, r.at.z, r.at.yaw || 0); camYaw = r.at.yaw || 0; }
    stats.start = gameNow() - (r.time || 0) * 1000; stats.retries = 1; graceUntil = gameNow() + 3000;
    say(`BACK AT ${checkpoint?.name || 'THE STAFF GATE'} · THE PENS YOU OPENED ARE STILL OPEN`, 4); narrator.reset(); narrator.say('start');   // not a word about every gate it just reopened
  }
  $('cn-resume-run').onclick = continueRun;
  // The picture stopped for good (rescue.js): the run is kept, with you where you stood, and the page loads again.
  rescue.run = () => { if (phase !== 'play') return null; const p = foot.state, r = runNow(), here = mode === 'foot' && !p.airborne && Math.abs(p.y) < .3 && Number.isFinite(p.x); return { ...r, at: here ? { x: p.x, z: p.z, yaw: camYaw, name: 'WHERE YOU WERE' } : r.at }; };
  $('cn-report').onclick = async () => { const text = rescue.report(`${$('cn-backend').textContent} · level ${quality} · scale ${scale} · ${renderer.domElement.width}x${renderer.domElement.height} · loaded ${JSON.stringify(warm)}`); try { await navigator.clipboard.writeText(text); $('cn-report').textContent = 'COPIED · PASTE IT TO US'; } catch { prompt('Copy this report', text); } };
  // Mission beats: get in and free a pen; build the herd (every pen open, or the main gate open); break out.
  const beatsEl = document.querySelectorAll('#cn-beats li'); let missionBeat = -1, savedPens = 0;
  function updateBeats() {
    const pens = world.gates.filter(g => g.kind !== 'main'), main = world.gates.find(g => g.kind === 'main');
    const now = !pens.some(g => g.open) ? 0 : !(main?.open || pens.every(g => g.open)) ? 1 : 2;
    if (now !== missionBeat) {
      if (missionBeat >= 0 && now > missionBeat) { audio.moo(.3); say(now === 1 ? '✓ IN · NOW BUILD THE HERD: FREE MORE PENS' : '✓ HERD BUILT · BREAK OUT THROUGH THE MAIN GATE', 3.2); }
      saveRun();
      missionBeat = now; beatsEl.forEach((el, i) => { el.dataset.state = i < now ? 'done' : i === now ? 'now' : ''; });
    }
    const pens2 = pens.filter(g => g.open).length; if (pens2 !== savedPens) { savedPens = pens2; if (pens2) saveRun(); } if (beatsEl[1]) beatsEl[1].textContent = `BUILD THE HERD · ${pens2}/${pens.length} PENS OPEN`;
    if (beatsEl[2]) beatsEl[2].textContent = `BREAK OUT · ${herd.saved}/${herd.count} SAFE`;
  }
  // Every gate that opens moves the checkpoint up to it, whoever opened it: beside its lever, on foot.
  const gateName = g => g.kind === 'main' ? 'THE GATEHOUSE' : g.kind === 'hall' ? 'THE HOLDING PEN' : 'PEN ' + g.id.replace(/\D/g, '');
  world.onGate(g => {
    if (phase !== 'play') return; const p = foot.state, here = mode === 'foot' && Math.abs(p.y) < .3 && Math.hypot(p.x - g.lever.x, p.z - g.lever.z) < 6 ? [p.x, p.z] : null;
    const spot = here || [[0, 1.4], [0, -1.4], [1.4, 0], [-1.4, 0], [0, 2.6], [0, -2.6], [2.6, 0], [-2.6, 0]].map(([x, z]) => [g.lever.x + x, g.lever.z + z]).find(([x, z]) => !world.blocked(x, z, .4) && !world.solidAt(x, 1, z, .3));
    if (spot) checkpoint = { x: spot[0], z: spot[1], yaw: camYaw, name: gateName(g) };
    // The main gate cannot be opened quietly: its klaxon is the start of the last act, and the roadblock is on its way.
    if (g.kind === 'main') { narrator.say('main'); raiseAlarm('THE MAIN GATE IS OPEN · EVERYONE HEARD IT · RUN THEM OUT', false); if (response.stage < 3) response.calledAt = Math.min(response.calledAt, gameNow() - (TUNE.response.policeDelay - TUNE.response.gateDelay) * 1000); hunt.road = TUNE.response.road.map((stop, i) => ({ stop, at: gameNow() + TUNE.response.roadAfter[i] * 1000 })); }
  });
  $('cn-again').onclick = restart;
  function begin() { $('cn-gate').hidden = true; phase = 'play'; stats.start = gameNow(); renderer.domElement.focus(); audio.start(); foot.enter(world.spawn.x, world.spawn.z, world.spawn.yaw); if (!touch.active) renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); say('THIRTY-EIGHT COWS · THE LINE STARTS SOON', 4); narrator.reset(); narrator.say('start'); }
  $('cn-enter').onclick = begin; showResume();
  $('cn-menu-return').onclick = () => resetRun({ menu: true });

  // Camera. Riding: behind and above, swinging wider and lower with speed. On foot: an orbit you steer with the mouse,
  // pulled in when a wall is in the way. Both are shaken by impacts.
  const camPos = new THREE.Vector3(world.spawn.x, 6, world.spawn.z - 9), camAim = new THREE.Vector3(), want = new THREE.Vector3();
  const cam = { reach: 3.5, tilt: 0, side: .42, lead: { x: 0, z: 0 } };
  const springTo = (pos, vel, target, omega, dt) => {   // a critically damped spring: no overshoot, no lag at rest
    const x = omega * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x);
    for (const k of ['x', 'y', 'z']) { const change = pos[k] - target[k], temp = (vel[k] + omega * change) * dt; vel[k] = (vel[k] - omega * temp) * e; pos[k] = target[k] + (change + temp) * e; }
  };
  const probe = new THREE.Vector3();
  // Pull a camera position in towards `from` until nothing solid is between them (a short sphere march).
  function clear(from, to, pad = .3) {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, len = Math.hypot(dx, dy, dz) || 1;
    for (let d = .4; d <= len; d += .3) { probe.set(from.x + dx / len * d, from.y + dy / len * d, from.z + dz / len * d); if (world.solidAt(probe.x, probe.y, probe.z, .22)) { const k = Math.max(.6, d - pad) / len; to.set(from.x + dx * k, from.y + dy * k, from.z + dz * k); return true; } }
    return false;
  }
  function updateCamera(dt) {
    const free = window.cowNinja?.freeCam; // debug: [x, y, z, lookX, lookY, lookZ] pins the camera for screenshots
    if (free) { camera.position.set(free[0], free[1], free[2]); camera.lookAt(free[3], free[4], free[5]); return; }
    const now = gameNow();
    let fov = settings.fov, roll = 0;
    // How wide: the view setting, the herd's size while riding, an order just given or being aimed, and framing requests.
    { const close = view === 'close', framed = now < rig.wideUntil && !close ? .85 : 0, aiming = aim.on ? (mode === 'ride' ? .9 : .7) : 0;
      const target = Math.max(view === 'herd' ? 1 : close ? 0 : mode === 'ride' ? Math.min(1, herd.freeCount / TUNE.camera.herdFull) : now - commandAt < 4500 ? .8 : 0, framed, aiming);
      wide += (target - wide) * (1 - Math.exp(-2.2 * dt)); camEase = Math.max(0, camEase - dt); }
    // Landings dip the camera, then it springs back.
    { const fa = foot.state.airborne, ca = cow.state.airborne;
      if (mode === 'foot' && rig.airFoot && !fa) rig.dipV -= Math.min(2.2, Math.abs(foot.state.velocity.y) * .22 + .5);
      if (mode === 'ride' && rig.airCow && !ca) rig.dipV -= 1.6;
      rig.airFoot = fa; rig.airCow = ca; rig.dipV += (-rig.dip * 90 - rig.dipV * 14) * dt; rig.dip += rig.dipV * dt; }
    rig.kick.multiplyScalar(Math.exp(-7 * dt));
    if (cine && now < cine.until) {
      want.set(cine.pos[0], cine.pos[1], cine.pos[2]); camPos.lerp(want, 1 - Math.exp(-7 * dt)); camAim.lerp(want.set(cine.aim[0], cine.aim[1], cine.aim[2]), 1 - Math.exp(-9 * dt)); fov = 50; camEase = .9; rig.vel.set(0, 0, 0);
    } else if (mode === 'foot') {
      // A freerunning camera: over the shoulder on the ground; it pulls back and rises on climbs so the wall above is in
      // frame, pulls back and tips down on a fall so the landing is, leads the way you are moving, and widens with speed.
      // A takedown or a lever pull brings it in close over the shoulder.
      const p = foot.state, climbing = p.climbing, falling = p.airborne && p.velocity.y < -3, fast = Math.min(1, p.speed / 7.5), close = p.busy && !p.fallen || fight.holding() || now < rig.closeUntil;
      // The camera keeps to his back: a moment after you stop steering it with the mouse, it swings round behind the
      // way he faces (faster the faster he moves, and on a climb, behind him on the wall). Walking straight back at
      // the camera it holds still rather than spin; standing still, it settles behind him after a little while.
      rig.lookIdle += dt;
      if (TUNE.camera.follow && p.facing != null && rig.lookIdle > TUNE.camera.followDelay) {
        let d = p.facing - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        const moving = p.speed > .6 || climbing, toward = Math.abs(d) > 2.5 && !climbing;
        if ((moving && !toward) || rig.lookIdle > 2.5) { const rate = climbing ? 4 : moving ? 1.6 + p.speed * .45 : 1.2; camYaw += d * (1 - Math.exp(-rate * dt)); }
        if (moving && !climbing) camPitch += (-.14 - camPitch) * (1 - Math.exp(-1.2 * dt));
      }
      const k = 1 - Math.exp(-4.5 * dt);
      cam.reach += (((close ? 2.2 : climbing ? 5.0 : p.airborne ? 5.2 : 3.3 + fast * 1.1) + wide * 5.5) * rig.zoom - cam.reach) * k;
      cam.tilt += ((close ? -.06 : climbing ? .3 : falling ? -.38 : 0) - wide * .32 - cam.tilt) * k;
      cam.side += ((close ? .7 : climbing || p.airborne ? 0 : .42) - cam.side) * k;
      cam.lead.x += (p.velocity.x * .22 - cam.lead.x) * k; cam.lead.z += (p.velocity.z * .22 - cam.lead.z) * k;
      const pitchNow = Math.max(-1.2, Math.min(1.0, camPitch + cam.tilt)), eye = p.y + (p.fallen ? .9 : p.crouched ? 1.05 : 1.5), cp = Math.cos(pitchNow), dx = Math.sin(camYaw) * cp, dy = Math.sin(pitchNow), dz = Math.cos(camYaw) * cp;
      const sx = -Math.cos(camYaw) * cam.side, sz = Math.sin(camYaw) * cam.side;   // to the camera's right
      let reach = cam.reach; for (let d = .5; d <= cam.reach; d += .25) if (world.solidAt(p.x + sx - dx * d, eye - dy * d + .25, p.z + sz - dz * d, .2)) { reach = Math.max(.5, d - .3); break; }
      want.set(p.x + sx - dx * reach, Math.max(.35, eye - dy * reach + .3), p.z + sz - dz * reach); { const ceiling = Math.min(world.ceilingAt(want.x, want.z), world.ceilingAt(p.x, p.z)); if (p.y < ceiling - .5 && want.y > ceiling - .35) want.y = ceiling - .35; }
      camPos.lerp(want, 1 - Math.exp(-(camEase > 0 ? 3.5 : 14) * dt)); camAim.set(p.x + sx * .6 + cam.lead.x + dx * 4, eye + dy * 4 + .1, p.z + sz * .6 + cam.lead.z + dz * 4); fov = settings.fov + fast * 9 + (p.airborne ? 5 : 0) - (close ? 6 : 0);
      rig.vel.set(0, 0, 0); rig.orbitYaw = 0; rig.orbitPitch = 0;
    } else {
      // Riding: a chase camera on a spring. It sits lower and closer as the cow gathers into a charge (and the lens
      // widens), rolls a little into turns, and can be swung round by hand; let go and it drifts back behind.
      const c = cow.state, fast = Math.min(1, Math.abs(c.speed) / cow.TUNE.charge), charging = c.charging ? 1 : 0;
      rig.orbitIdle += dt; if (rig.orbitIdle > 1.6) { const back = 1 - Math.exp(-1.8 * dt); rig.orbitYaw -= rig.orbitYaw * back; rig.orbitPitch -= rig.orbitPitch * back; }
      const back = (TUNE.camera.rideBack + fast * 1.6 - charging * 1.1 + wide * (TUNE.camera.herdBack - TUNE.camera.rideBack)) * rig.zoom;
      const up = (TUNE.camera.rideUp - fast * .7 - charging * .5 + wide * (TUNE.camera.herdUp - TUNE.camera.rideUp)) * rig.zoom * (1 + rig.orbitPitch);
      const yaw = Math.atan2(c.forward.x, c.forward.z) + rig.orbitYaw, fx = Math.sin(yaw), fz = Math.cos(yaw);
      want.set(c.x - fx * back, c.y + Math.max(.8, up), c.z - fz * back);
      probe.set(c.x, c.y + 1.6, c.z); clear(probe, want);
      { const ceiling = Math.min(world.ceilingAt(want.x, want.z), world.ceilingAt(c.x, c.z)); if (ceiling < Infinity) want.y = Math.min(want.y, ceiling - .45); }
      springTo(camPos, rig.vel, want, camEase > 0 ? 3 : 4.5 + fast * 3, dt); if (camPos.y < .6) camPos.y = .6;
      const lead = (2.5 + fast * 4) * (1 - Math.min(1, Math.abs(rig.orbitYaw)));
      camAim.set(c.x + c.forward.x * lead, c.y + 1.35 - wide * .6, c.z + c.forward.z * lead);
      // Roll into the turn, from how fast the cow's heading is changing.
      let turn = Math.atan2(c.forward.x, c.forward.z) - rig.lastYaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); rig.lastYaw = Math.atan2(c.forward.x, c.forward.z);
      rig.roll += (Math.max(-.07, Math.min(.07, -turn / Math.max(dt, .001) * .025 * fast)) - rig.roll) * (1 - Math.exp(-5 * dt)); roll = rig.roll;
      fov = settings.fov + fast * 13 + charging * 8;
    }
    shake = Math.max(0, shake - dt * 2.4);
    camera.position.copy(camPos).add(rig.kick); camera.position.y += rig.dip;
    if (shake > 0 && settings.shake) camera.position.add(want.set((Math.random() - .5), (Math.random() - .5), (Math.random() - .5)).multiplyScalar(shake * .35));
    camera.lookAt(camAim); if (roll) camera.rotateZ(roll);
    if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); }
  }

  // One 60 Hz tick of everything that must not depend on the frame rate.
  const none = new Set();
  function tick(live) {
    if (cow.state.kicked) { cow.state.kicked = false; if (mode === 'ride') herd.kickOut(cow.state.x, cow.state.z, cow.state.yaw, 3.3); }
    resting(gameNow());
    if (mode === 'ride') cow.control(STEP, runKeys(), !live);
    else { cow.control(STEP, !live ? none : bolt && gameNow() < bolt.until ? cow.steerTo(bolt.x, bolt.z, 1.5) : calling > 0 ? cow.steerTo(foot.state.x, foot.state.z) : none, !live); if (live) { touch.update?.(); foot.step(boxed ? boxKeys() : dragging ? dragKeys() : footKeys(), camYaw, camPitch); } else foot.settle(); }
    if (boxed) { const p = foot.state; p.boxed = true; p.hidden = p.speed < TUNE.boxes.still && !p.airborne; p.noise *= .4;
      const t = gameNow() / 1000; boxed.position.set(p.x, p.y, p.z); boxed.rotation.set(p.speed > .3 ? Math.sin(t * 9) * .03 : 0, p.facing ?? boxed.rotation.y, p.speed > .3 ? Math.sin(t * 9 + 1) * .025 : 0); foot.holder.visible = false; }
    updateStone(STEP);
    // Dragging: you go bent over at a crouch, and the body comes along behind; climbing or jumping lets go.
    if (dragging) { const p = foot.state; if (mode !== 'foot' || p.climbing || p.airborne || !dragging.ragdoll) dragging = null; else farmers.drag(dragging, p.x - p.forward.x * .95, p.z - p.forward.z * .95, STEP); }
    physics.step(STEP);
  }
  // Slow machines: step the picture down (resolution, then the ambient occlusion pass, then shadows) until it holds.
  let slow = 0, measured = 0, measureFrom = 0, scale = 1, busy = 0, lastWork = 0, owed = null, wasLong = false;
  function keepScale(next = quality) { try { localStorage.setItem(SCALE_KEY, JSON.stringify({ scale, quality: Math.min(3, next), at: Date.now() })); } catch {} }
  if (settled) { if (settled.scale >= .5 && settled.scale < 1) { scale = settled.scale; renderer.setPixelRatio(TOP_RATIO * scale); } if (quality >= 2) lowerTo(true); }
  function tune(dt, now) {
    if (phase !== 'play' || paused || (quality >= 3 && (!handheld || scale <= .76)) || query.has('q') || settings.quality !== 'auto') return;
    if (!measureFrom) measureFrom = now + 2500; if (now < measureFrom) return;
    { const alone = dt > .06 && !wasLong; wasLong = dt > .06; if (alone) return; }   // one long frame (another tab, a notification) says nothing about how fast this machine draws
    slow += dt; busy += lastWork; measured++;
    if (measured < 90) return;
    const average = slow / measured, cpu = busy / measured / 1000; slow = 0; busy = 0; measured = 0;
    if (average < .0178) return;   // 60 a second is the aim: a steady 16.7 ms is as good as it gets on a 60 Hz screen
    // Only the resolution changes in play, and in one go to where it should hold: every change is a hitch. Fewer pixels
    // only help when the graphics card is what holds the frame back, not when the page's own work fills the frame.
    // A lighter picture (stepDown) means building every shader again, seconds on some machines, so it never happens in
    // play: it waits for a menu or the end screen, and the next visit starts with it (gauge() saw to most of it already).
    const gpuBound = cpu < average * .7;
    if (scale > .51 && gpuBound) { scale = Math.max(.5, Math.round(scale * Math.min(.9, Math.sqrt(.0158 / average)) * 16) / 16); rescue.mark('resolution'); renderer.setPixelRatio(TOP_RATIO * scale); keepScale(); measureFrom = now + 2500; return; }
    if (average < .022 || quality >= 3 || owed) return;
    owed = { gpuBound }; keepScale(quality + 1);
  }
  // Behind the loading bar: how fast does this graphics card draw the yard? The picture is made lighter there, where a
  // stop is only a longer bar, and not in the player's first minute. `drawn` waits for the card to finish a frame.
  async function drawn() {
    const t = performance.now(); post.render(); const sent = performance.now(), device = renderer.backend.device, gl = renderer.backend.gl;
    if (device) await device.queue.onSubmittedWorkDone(); else if (gl) { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (performance.now() - t < 1500 && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED) await new Promise(r => setTimeout(r, 1)); gl.deleteSync(f); }
    return Math.max(performance.now() - sent, 1);
  }
  async function gauge() {
    if (settled || back.lite || query.has('q') || settings.quality !== 'auto') return null;
    const until = performance.now() + 7000, seen = [];
    for (;;) {
      let ms = await drawn(); for (let i = 0; i < 3 && ms < 250; i++) await drawn();   // a card half asleep wakes up first
      if (ms < 250) { const all = []; for (let i = 0; i < 7; i++) all.push(await drawn()); ms = all.sort((a, b) => a - b)[3]; } seen.push(Math.round(ms));
      if (ms < 15 || performance.now() > until || (quality >= 3 && scale <= .5)) break;
      if (ms > 24 && quality < 2) { quality = ms > 45 ? 2 : quality + 1; post.dispose(); post = createGrimPost({ renderer, scene, camera, level: quality, style: STYLE, gloom: gloomOn() }); lowerTo(true); await post.compile?.(); }
      else if (scale > .51) { scale = Math.max(.5, Math.round(scale * Math.max(.6, Math.min(.9, Math.sqrt(13 / ms))) * 16) / 16); renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), TOP_RATIO * scale)); }
      else break;
    }
    keepScale(); return { ms: seen, quality, scale };
  }
  // Built and swapped between two frames, in one go. Never build a picture in the background while another is being
  // drawn: on WebGPU the two mix up what they draw into, the shaders come out broken and every frame after is refused
  // (the picture stands still while the game runs on; December 2026). Check with tools/cowninja/webgpu-check.cjs.
  function stepDown() {
    const { gpuBound } = owed; owed = null; if (settings.quality !== 'auto' || quality >= 3) return;
    quality++; keepScale(); measureFrom = performance.now() + 2000; slow = busy = measured = 0;
    post.dispose(); post = createGrimPost({ renderer, scene, camera, level: quality, style: STYLE, gloom: gloomOn() }); lowerTo(gpuBound);
  }
  function lowerTo(gpuBound) {
    if (quality === 2 && gpuBound) renderer.setPixelRatio(Math.min(1, renderer.getPixelRatio()));
    if (quality === 3) { if (gpuBound) renderer.setPixelRatio(Math.min(.75, renderer.getPixelRatio())); scene.traverse(o => { if (o.isLight && o.castShadow && o.shadow.mapSize.x > 512 && !o.isDirectionalLight) { o.shadow.mapSize.set(512, 512); o.shadow.map?.dispose(); o.shadow.map = null; o.shadow.needsUpdate = true; } }); }
    renderer.setSize(container.clientWidth, container.clientHeight, false);
  }

  const lesson = createLesson({ el: $('cn-lesson'), settings, words: () => touch.active ? 'touch' : pad.active ? 'pad' : 'desk', flash: name => touch.flash?.(name), safe: () => !world.gates.some(g => g.open) });
  const mark = new THREE.Vector3(), tags = createTags({ root: container, camera, herd, world });
  // One tip at a time, when it is of use, gone for good once you have done it (or read it for a while).
  const tipDone = new Set(); let tip = null, tipFor = 0;
  const K = (desk, phone) => touch.active || pad.active ? phone : desk;
  const TIPS = [
    ['rope', () => slaughter.status().roped.length > 0, () => (stats.rescued || 0) > 0, () => K('Get to her: take the man down from behind, or press E beside her to cut the rope. He lets go if he sees you, but then he runs to report it.', 'Take him down, or tap USE beside her to cut the rope.')],
    ['start', () => mode === 'foot', () => foot.state.crouched, () => `${touch.active ? 'Push the stick all the way to run. LOW crouches' : 'C crouches'}. In long grass, bushes and hay, nobody sees you while you keep low.`],
    ['behind', () => mode === 'foot' && farmers.nearest(foot.state.x, foot.state.z, 11)?.unaware, () => takedowns > 0, () => `He has not seen you. Come up behind him, low and slow, and ${K('press E', 'tap USE')}.`],
    ['fight', () => lesson.done && mode === 'foot' && farmers.standing().some(f => f.state === 'chase' && Math.hypot(f.p.x - foot.state.x, f.p.z - foot.state.z) < 5), () => dodgeAt > 0, () => pad.active ? 'Y dodges: nothing hits you in the roll. RT punches, LT blocks.' : K('X dodges: nothing hits you in the roll. Left mouse punches, right mouse blocks, E throws him.', 'DODGE rolls clear: nothing hits you in it. GRAB throws him at the others.')],
    ['crank', () => alarm && mode === 'foot' && !!world.leverNear(foot.state.x, foot.state.z, 12, foot.state.y), () => herd.events.some(e => e.type === 'broken'), () => 'Locked down: a lever takes seconds to crank now. The herd can break the gate instead.'],
    ['high', () => mode === 'foot' && farmers.alertLevel() > .4 && !alarm, () => foot.state.y > 2.2, () => 'They are looking for you. Break their line of sight, or climb: few people look up, and nobody can reach you there.'],
    ['order', () => herd.freeCount > 0, () => commandAt > 0, () => K('They follow you. Hold F to aim, let go to send them there. Q calls them back.', 'They follow you. Tap the ground to send them there. CALL brings them back.')],
    ['ride', () => herd.freeCount > 2 && mode === 'foot', () => mode === 'ride', () => `${K('E beside a cow', 'USE beside a cow')} gets you on her back.`],
    ['charge', () => mode === 'ride', () => cow.state.charge > .9, () => `${touch.active ? 'Push the stick all the way' : K('Hold SHIFT', 'Hold LB')} to build a charge. Ride it square at a shut gate and the herd charges with you.`],
    ['alone', () => herd.atRisk && herd.freeCount > 0, () => false, () => 'Cows you leave behind get roped and led back to the line. Stay with them.'],
  ];
  function updateTip(dt) {
    for (const t of TIPS) if (!tipDone.has(t[0]) && t[2]()) tipDone.add(t[0]);
    if (tip && (tipDone.has(tip[0]) || !tip[1]() || (tip[0] !== 'rope' && !tipDone.has('rope') && TIPS[0][1]()))) tip = null;   // a cow on a rope comes first
    if (!tip) { tip = TIPS.find(t => !tipDone.has(t[0]) && t[1]()) || null; tipFor = 0; }
    if (tip && (tipFor += dt) > 16) { tipDone.add(tip[0]); tip = null; }
    put($('cn-tip'), tip && settings.hints ? tip[3]() : '');
  }
  // What to do next, and where: a lever while no cow is free, then the main gate, then the safe ground.
  function objective(a) {
    const main = world.gates.find(g => g.kind === 'main'), free = herd.freeCount, tally = `${herd.penned} PENNED · ${free} FREE · ${herd.saved}/${herd.count} SAFE${herd.lost ? ` · ${herd.lost} LOST` : ''}`;
    const pens = world.gates.filter(g => g.kind !== 'main'), started = pens.some(g => g.open), line = slaughter.status(), worst = line.roped[0];
    // Somebody is on a rope and you could still get there: nothing matters more.
    if (worst && started) return { at: [worst.cow.p.x, 2.6, worst.cow.p.z], text: `${worst.cow.name} IS BEING TAKEN TO THE KILL FLOOR · ${Math.ceil(worst.eta)} S`, tally };
    // On the safe ground: who is still behind you.
    if (herd.saved && Math.hypot(a.x - world.exit.x, a.z - world.exit.z) < world.exit.radius + 3) { const left = herd.penned + free + herd.led; return { at: [world.exit.x, 3, world.exit.z], text: left ? `${herd.saved} SAFE · ${left} STILL BACK THERE` : 'EVERYONE IS HERE', tally }; }
    if (pens.some(g => !g.open) && !(main?.open)) { let best = null, d = 1e9; for (const g of world.gates) if (!g.open && g.kind !== 'main') { const r = Math.hypot(g.lever.x - a.x, g.lever.z - a.z) * (g.kind === 'hall' && started ? .55 : 1); if (r < d) { d = r; best = g; } }
      if (best) return { at: [best.lever.x, 2.6 + (best.lever.y || 0), best.lever.z], text: !started ? 'PULL A RED LEVER TO FREE THE FIRST PEN' : best.kind === 'hall' ? 'FREE THE HOLDING PEN: THE LINE TAKES THEM FIRST' : free ? `FREE MORE PENS, OR MAKE THE RUN WITH THE ${free} YOU HAVE` : 'FREE ANOTHER PEN', tally }; }
    if (main && !main.open) return { at: [main.x, 3, main.z], text: `OPEN THE MAIN GATE: THE GATEHOUSE LEVER, OR A HERD CHARGE (${touch.active ? 'TAP' : 'F'} ON THE GATE)`, tally };
    return { at: [world.exit.x, 3, world.exit.z], text: free ? 'RUN THEM DOWN THE ROAD, ROUND THE POLICE, TO THE GREEN LAMPS' : 'GET TO THE GREEN LAMPS DOWN THE ROAD', tally };
  }
  const hud = { chargeLabel: $('cn-charge-label'), marker: $('cn-marker'), speed: $('cn-speed'), charge: $('cn-charge-fill'), health: $('cn-health-fill'), goal: $('cn-goal'), count: $('cn-count'), prompt: $('cn-prompt'), seen: $('cn-seen-fill'), stealth: $('cn-stealth'), keys: $('cn-keys-text'), caption: $('cn-caption'), herdFree: $('cn-herd-free'), herdStatus: $('cn-herd-status'), herdPenned: $('cn-herd-penned'), herdSafe: $('cn-herd-safe'), herdLost: $('cn-herd-lost'), herdDown: $('cn-herd-down'), herdHeat: $('cn-herd-heat'), line: $('cn-line'), lineText: $('cn-line-text'), lineLeft: $('cn-line-left'), heat: $('cn-heat') };
  // Short labels written only when they change (no layout work on frames where nothing moved).
  const put = (el, v) => { if (el && el.textContent !== String(v)) el.textContent = v; };
  // A prompt such as 'E · OPEN THE GATE' shows its key as a key cap.
  try { if (localStorage.getItem('cowninja-keys') === 'full') hud.keys.classList.remove('compact'); } catch {}
  hud.keys.hidden = !settings.hints; audio.volume?.(settings.volume);
  function setPrompt(text) {
    if (hud.prompt.dataset.text === text) return; hud.prompt.dataset.text = text; hud.prompt.textContent = '';
    const m = /^([A-Z]{1,5}) · (.*)$/.exec(text || ''); if (m) { const k = document.createElement('kbd'); k.textContent = m[1]; hud.prompt.append(k, m[2]); } else hud.prompt.textContent = text || '';
  }
  const pad = createPad({ keys, look: (dx, dy) => look(dx, dy), playing: () => phase === 'play' && !paused, act: { riding: () => mode === 'ride', crouch: () => toggleCrouch(), use: () => use(), dodge: () => dodge(), whistle: () => whistle(), stone: () => throwStone(), camera: () => cycleView(),
    pause: () => phase === 'play' && (paused ? resumeGame() : pauseGame()), attack: down => { if (fighting() || !down) fight.attack(down); }, guard: down => { if (fighting() || !down) fight.guard(down); },
    aim: down => { if (phase !== 'play') return; if (down) { aim.on = true; aim.at = gameNow(); aim.checkedAt = 0; pointer.x = pointer.y = 0; } else if (aim.on) { aim.on = false; commandAt2D(0, 0); } } } });
  harden(); slaughter.reset(); showPasture();
  let last = performance.now(), acc = 0, hudAt = 0, beat = 0;
  let introSkip = false, stillFrames = 0, stillSize = '';
  const counted = [];   // the pools whose count goes up and down: smoke, sparks, blood, grass
  function frame(real) {
    const began = performance.now(); rescue.beat(real, phase === 'play' && !paused, lastWork);
    pad.update(real);
    if (owed && phase !== 'play') stepDown();
    // Behind the title screen the yard is a dark, blurred backdrop: it is simulated and drawn on every other frame
    // (30 a second on a 60 Hz screen), which halves the page's work there. Play is never skipped.
    if (phase === 'intro' && !paused && (introSkip = !introSkip) && real - last < 25) return;
    const raw = Math.min(.1, (real - last) / 1000); last = real;
    // Paused, the picture holds and nothing moves: it is drawn until the temporal anti-aliasing has settled, then only
    // a few times a second (enough to follow a resize or a setting changed in the pause menu) or when the canvas changes size.
    if (paused) { const size = renderer.domElement.width + 'x' + renderer.domElement.height; if (size !== stillSize) { stillSize = size; stillFrames = 0; }
      if (stillFrames++ < 24 || stillFrames % 15 === 0) { world.renderSky(renderer); post.render(); } return; }
    stillFrames = 0;
    // A blow lands: time all but stands for a few frames, but the picture never does (a frozen one reads as a fault).
    const dt = raw * Math.min(real < hitStopUntil ? .22 : 1, window.EdenMelee?.timeScale() ?? 1, lesson.pace()); acc += dt; advanceClock(dt * 1000);
    const now = gameNow();   // game time: pauses, hit-stops and hidden tabs do not count
    const live = phase === 'play';
    let steps = 0;
    while (acc >= STEP && steps < 4) { tick(live); acc -= STEP; steps++; }
    if (steps === 4) acc = 0;
    if (endAt && now > endAt) { endAt = 0; $('cn-end').hidden = false; }
    const time = now / 1000, a = actor();
    cow.update(dt); world.update(time, a); farmers.update(dt, time, live); truck.update(dt, live); slaughter.update(dt, time, { live, alarm }); killFloor.update(dt, time, { status: slaughter.status(), actor: a, eye: camera.position, lines: slaughter.lines }); herd.update(dt, time, a, camera.position); blood.update(dt); blasts.update(dt, time); police.update(dt, time, live); tracer.update(now);
    // Dragging: the body comes along behind you at a walk; climbing, jumping or getting on a cow lets go.
    // The herd at a run kicks up dust; standing cows near you breathe out into the cold.
    for (const c of herd.cows) { if (c.state === 'lost' || c.state === 'saved') continue; const near = Math.hypot(c.p.x - a.x, c.p.z - a.z); if (near > 45) continue;
      if (c.speed > 5 && Math.random() < dt * (2 + c.speed * .3)) fx.hoofDust(c.p.x + Math.sin(c.yaw) * (Math.random() - .6) * 2, c.p.z - Math.cos(c.yaw) * (Math.random() - .6) * 2, c.speed);
      if (near < 18 && Math.random() < dt * .45) fx.breath(c.p.x + Math.sin(c.yaw) * 1.25, 1.05, c.p.z - Math.cos(c.yaw) * 1.25, Math.sin(c.yaw), -Math.cos(c.yaw)); }
    if (mode === 'ride' && Math.random() < dt * .4) fx.breath(cow.state.x + cow.state.forward.x * 1.3, 1.05, cow.state.z + cow.state.forward.z * 1.3, cow.state.forward.x, cow.state.forward.z);
    fx.update(dt, time, a, world.indoors(camera.position.x, camera.position.z)); grass.update(camera.position); searchlights.update(dt, time, { active: alarm && live, actor: a, onFoot: mode === 'foot' });
    // Pushing through a bush shakes it.
    if (mode === 'foot') { const b = foot.state.inBush ? world.inBush(foot.state.x, foot.state.z) : null; if (b && foot.state.speed > .3) b.shake = 1; }
    bushes.update(dt, time);
    awareness.update({ actor: a, crouched: mode === 'foot' && foot.state.crouched, width: container.clientWidth, height: container.clientHeight, time, live });
    // Air takedown: come down on a farmer from above and he is out, silently.
    if (live && mode === 'foot' && foot.state.airborne && foot.state.velocity.y < -2.5 && foot.state.y < 2.8) {
      const below = farmers.nearest(foot.state.x, foot.state.z, 1.35);
      if (below) { const f = below.farmer, vx = foot.state.velocity.x * .4, vz = foot.state.velocity.z * .4; if (f.role === 'heavy') farmers.stun(f, 1.4); else if (below.unaware) farmers.knock(f, vx, vz, 'takedown'); else farmers.fell(f, 60, vx, vz, 'above'); say('AIR TAKEDOWN', 1.3); buzz([40, 20, 40]); shake = Math.max(shake, .3); }
    }
    if (mode === 'foot' && live && !boxed && !dragging) fight.update(dt); else fight.cancel();
    if (calling > 0) { calling -= dt; if (Math.hypot(cow.state.x - foot.state.x, cow.state.z - foot.state.z) < 3) calling = 0; }
    // Hooves: four beats a stride, louder and harder the faster it goes.
    { const b = Math.floor(cow.state.gait * 4); if (b !== beat) { beat = b; const v = Math.abs(cow.state.speed); if (v > 4.5 && !cow.state.airborne && !world.indoors(cow.state.x, cow.state.z)) fx.hoofDust(cow.state.x - cow.state.forward.x * (b % 2 ? 1.1 : -.6), cow.state.z - cow.state.forward.z * (b % 2 ? 1.1 : -.6), v); if (v > .6 && !cow.state.airborne) { const d = Math.hypot(cow.state.x - a.x, cow.state.z - a.z); if (d < 30) audio.hoof(world.indoors(cow.state.x, cow.state.z) ? 'stone' : 'grass', Math.min(6, 2 + v * .3)); } } }
    { const t = truck.body.read().p; audio.truck(truck.speed, Math.hypot(t[0] - a.x, t[2] - a.z), truck.active && !truck.flipped); }
    if (live) {
      stepPull();
      if (health < 100 && now - hurtAt > TUNE.health.after * 1000) health = Math.min(100, health + TUNE.health.rate * dt);
      if (alarmAt && now > alarmAt) { if (farmers.alerted()) raiseAlarm(); else alarmAt = 0; }
      if (bodyAlarm && now > bodyAlarm.at) { if (!bodyAlarm.farmer.ragdoll) raiseAlarm('THE BODY WAS REPORTED · THE ALARM IS UP'); bodyAlarm = null; }
      updateResponse(now, farmers.alertLevel()); updateHunt(now);
      // Shaken lasts as long as the bombardment does: it passes once nothing has gone off near you for a while.
      if (shaken) { if (mode === 'ride') shake = Math.max(shake, .14); if (!blasts.pending && now - threatAt > TUNE.blast.recover * 1000) { shaken = false; cow.setShaken(false); say('STEADY AGAIN', 1.6); } }
      // Done: you stand on the safe ground and every cow still alive is there too. (With cows left behind, E leaves.)
      if (herd.lost === herd.count) end(false);
      else if (herd.saved > 0 && herd.freeCount + herd.led === 0 && herd.penned === 0 && Math.hypot(a.x - world.exit.x, a.z - world.exit.z) < world.exit.radius + 3 && now - lastSaveAt > 1500) end(true);
    }
    // The first fight (lesson.js) watches for its moments.
    lesson.update(raw, { live, foes: mode === 'foot' ? farmers.standing().filter(f => f.state === 'chase' && !f.rising && Math.hypot(f.p.x - a.x, f.p.z - a.z) < 8) : [] });
    // The aiming cursor (F held): where the order would land and what it would do, checked a few times a second.
    if (aim.on && live) {
      ray.setFromCamera(pointer, camera);
      if (!ray.ray.intersectPlane(ground, hitPoint) || hitPoint.distanceTo(camera.position) > 140) hitPoint.copy(ray.ray.direction).setY(0).normalize().multiplyScalar(60).add(camera.position).setY(0);
      aim.x = hitPoint.x; aim.z = hitPoint.z;
      if (now - aim.checkedAt > 180) { aim.checkedAt = now; aim.check = herd.check(aim.x, aim.z); }
      const r = aim.check, color = !r || !r.ok ? 0xff3030 : r.type === 'charge' ? (r.outlook.ok ? 0xffb020 : 0xff6a30) : 0x5dff8a;
      aimMark.visible = true; aimMark.position.set(r?.type === 'charge' ? r.x : aim.x, 0, r?.type === 'charge' ? r.z : aim.z); aimMark.scale.setScalar(r?.type === 'charge' ? r.gate.half / .7 : 1 + Math.sin(time * 6) * .06);
      aimMark.userData.ring.material.color.set(color); aimMark.userData.beam.material.color.set(color);
    } else aimMark.visible = false;
    // The order ring.
    { const o = herd.order, show = live && o.type !== 'follow' && herd.freeCount > 0; orderMark.visible = show;
      if (show) { const charge = o.type === 'charge', pulse = 1 + Math.sin(time * 5) * .08, size = charge ? o.gate.half + .6 : 2.2; orderMark.position.set(o.x, .12, o.z); orderMark.scale.setScalar(size * pulse); orderMark.material.color.set(charge ? 0xff4a2a : 0x5dff8a); }
      else if (live && now - orderFlash < 500) { orderMark.visible = true; orderMark.position.set(hitPoint.x, .12, hitPoint.z); orderMark.scale.setScalar(1.2); orderMark.material.color.set(0xff2020); } }
    hurtFlash = Math.max(0, hurtFlash - dt * 1.6); post.set({ hurt: hurtFlash * .9 + (health < 30 && live ? .18 : 0) });
    blobs.update(underfoot()); updateCamera(dt); tune(raw, real);
    { const roped = slaughter.status().roped.length > 0, p = foot.state;
      narrator.update({ live, calm: !alarm && !roped && farmers.alertLevel() < .3, floor: nearFloor(a), high: mode === 'foot' && !p.airborne && p.y > 3, hidden: mode === 'foot' && !!p.hidden }); }
    // The score follows how much trouble you are in; the cows call to each other, more so when one of them is taken.
    { const roped = slaughter.status().roped, main = world.gates.find(g => g.kind === 'main'), level = farmers.alertLevel();
      music.set(!live ? .12 : main?.open ? .95 : response.stage >= 3 ? .82 : alarm ? .72 : roped[0]?.eta < 20 ? .55 : Math.max(level > .3 ? .32 + level * .22 : .12, roped.length ? .34 : 0));
      tags.update({ actor: a, roped, width: container.clientWidth, height: container.clientHeight, time, live });
      if (live && now > mooAt) { mooAt = now + 5000 + Math.random() * 9000; const near = herd.cows.filter(c => c.state !== 'lost' && Math.hypot(c.p.x - a.x, c.p.z - a.z) < 45); const c = near[Math.floor(Math.random() * near.length)]; if (c) audio.moo(.3, c.p.x, c.p.z, c.state === 'led' ? 'distress' : Math.random() < .6 ? 'low' : 'call', temperOf(c).scale); } }
    if (live) minimap.update({ roped: slaughter.status().roped, x: a.x, z: a.z, heading: mode === 'ride' ? Math.atan2(cow.state.forward.x, cow.state.forward.z) + rig.orbitYaw : camYaw, order: herd.order, riding: mode === 'ride' });
    // The objective marker: a diamond over the lever, then your cow, then the way out; pinned to the screen edge when off it.
    { const m = hud.marker, target = !live ? null : objective(a).at;
      if (!target || window.cowNinja?.freeCam) m.hidden = true; else {
        mark.set(target[0], target[1], target[2]); const far = Math.hypot(target[0] - a.x, target[2] - a.z); mark.project(camera);
        const behind = mark.z > 1; let sx = mark.x, sy = mark.y; if (behind) { sx = -sx; sy = -1; }
        const k = Math.max(Math.abs(sx) / .9, sy > 0 ? sy / .74 : -sy / .6, 1)   /* pinned inside the panels: clear of the top bar and the vitals */; sx /= k; sy /= k;
        m.hidden = false; m.style.transform = `translate(${((sx * .5 + .5) * container.clientWidth).toFixed(1)}px, ${((-sy * .5 + .5) * container.clientHeight).toFixed(1)}px)`; m.dataset.edge = k > 1 || behind ? '1' : '0'; m.lastChild.textContent = Math.round(far) + ' m'; } }
    if (now - hudAt > 90) { hudAt = now; const o = option(); if (phase !== 'intro') updateBeats(); if (live) updateTip(.09); touch.context?.({ mode, fight: farmers.standing().some(f => f.state === 'chase' && Math.hypot(f.p.x - a.x, f.p.z - a.z) < 7), use: !!o && o.kind !== 'none', air: mode === 'foot' && foot.state.airborne && !!farmers.nearest(foot.state.x, foot.state.z, 5), label: { grab: 'GRAB', takedown: 'TAKE', mount: 'RIDE', dismount: 'GET OFF', latch: 'PULL', cut: 'CUT', 'drop-on': 'DROP', drag: 'DRAG', drop: 'LET GO', box: 'BOX', unbox: 'OUT', leave: 'LEAVE', pet: 'PET' }[o?.kind] || 'USE' }); const c = cow.state, level = farmers.alertLevel();
      { const s = slaughter.status(), r = s.roped[0], clockOf = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
        hud.line.hidden = s.idle && !r && !s.coming; hud.line.dataset.state = r ? 'hot' : s.coming ? 'warm' : s.stopped ? 'off' : s.seconds < 15 ? 'warm' : '';
        put(hud.lineText, r ? r.cow.name : s.coming ? `COMING FOR ${s.coming.name}` : s.stopped ? (s.relief > 0 ? 'LINE STOPPED · NEXT SHIFT' : 'THE LINE HAS STOPPED') : 'THE LINE'); put(hud.lineLeft, r ? clockOf(r.eta) : s.stopped && s.relief > 0 ? clockOf(s.relief) : s.coming || s.stopped ? '' : clockOf(s.seconds)); }
      hud.speed.textContent = Math.round((mode === 'foot' ? foot.state.speed : Math.abs(c.speed)) * 3.6) + ' km/h'; hud.charge.style.transform = `scaleX(${(mode === 'foot' ? fight.stamina() / 100 : c.charge).toFixed(2)})`; if (hud.chargeLabel && hud.chargeLabel.dataset.mode !== mode) { hud.chargeLabel.dataset.mode = mode; hud.chargeLabel.textContent = mode === 'foot' ? 'GUARD' : 'CHARGE'; } hud.charge.parentElement.classList.toggle('full', mode === 'ride' && c.charge > .97);
      hud.health.style.transform = `scaleX(${(health / 100).toFixed(2)})`;
      put(hud.goal, phase === 'intro' ? '' : (shaken ? 'SHAKEN · ' : '') + objective(a).text);
      hud.count.textContent = `HERD ${herd.freeCount} · ${herd.status.toUpperCase()} · ${farmers.out()} DOWN · HEAT ${response.aggression}`;
      put(hud.herdFree, herd.freeCount); put(hud.herdStatus, herd.freeCount ? herd.status.toUpperCase() : ''); hud.herdStatus.hidden = !herd.freeCount; $('cn-heat').hidden = !response.stage; $('cn-app').classList.toggle('cn-playing', phase === 'play'); put(hud.herdPenned, herd.penned); put(hud.herdSafe, `${herd.saved}/${herd.count}`);
      put(hud.herdLost, herd.lost); hud.herdLost.parentElement.hidden = !herd.lost; put(hud.herdDown, farmers.out()); put(hud.herdHeat, response.aggression);
      { const lv = String(Math.min(5, response.stage)); if (hud.heat.dataset.level !== lv) hud.heat.dataset.level = lv; }
      hud.seen.style.transform = `scaleX(${level.toFixed(2)})`; hud.stealth.textContent = mode === 'foot' && !foot.state.hidden && foot.state.y > 2 && level < .3 && !alarm ? 'ABOVE THEM' : mode === 'foot' && foot.state.hidden ? (boxed ? 'IN A BOX' : foot.state.inBush ? 'IN A BUSH' : world.inCover?.(foot.state.x, foot.state.z) ? 'IN THE GRASS' : 'IN THE HAY') : response.stage >= 3 ? STAGES[response.stage] : alarm ? 'ALARM' : level >= 1 ? 'SPOTTED' : level > .3 ? 'SUSPICIOUS' : 'UNSEEN'; hud.stealth.parentElement.dataset.state = alarm || level >= 1 ? 'hot' : level > .3 ? 'warm' : 'cold';
      // With nothing to use, the prompt forecasts a charge at the gate you are aiming at, before you order it.
      let forecast = '';
      if (!o && live && herd.freeCount) { ray.setFromCamera(pointer, camera); if (ray.ray.intersectPlane(ground, mark)) { const g = world.gateNear(mark.x, mark.z, TUNE.herd.commandGateRadius); if (g) { const f = herd.assess(g); forecast = `${touch.active ? 'TAP' : 'F'} · CHARGE · ${f.verdict}`; } } }
      if (pulling?.crank) forecast = `CRANKING · ${Math.max(.1, (pulling.at - now) / 1000).toFixed(1)} S`;
      else if (aim.on && aim.check) { const r = aim.check; forecast = !r.ok ? `${r.reason}` : r.type === 'charge' ? `LET GO · CHARGE · ${r.outlook.verdict}` : `LET GO · GO HERE AND HOLD`; }
      setPrompt((aim.on || pulling?.crank) && forecast ? forecast : o ? (o.kind === 'none' ? o.label : `${touch.active ? 'USE' : pad.active ? 'X' : 'E'} · ${o.label}`) : forecast); hud.prompt.classList.toggle('show', !!o || !!forecast);
      if (hud.keys.dataset.mode !== mode) hud.keys.dataset.mode = mode;
      if (message && now > messageUntil) { message = ''; $('cn-toast').classList.remove('show'); } }
    for (const m of counted) m.visible = m.count > 0;   // an empty pool of particles is still a draw
    world.renderSky(renderer); post.render(); lastWork = performance.now() - began;
  }
  addEventListener('resize', () => { renderer.setSize(container.clientWidth, container.clientHeight, false); camera.aspect = container.clientWidth / container.clientHeight; camera.updateProjectionMatrix(); });
  // Shaders behind the loading bar. Everything that only shows up later (police cars, the searchlights, bombs,
  // particles, blood, the ninja on foot, the order markers, far props the culling hides) is shown for a moment and
  // every mesh drawn regardless of the view, the pipelines are built asynchronously, then two real frames draw the
  // shadow maps and the effect passes. Nothing hitches the first time it appears in play.
  status.textContent = 'Preparing the picture…'; status.style.setProperty('--p', '100%');
  // The people's own pictures come by the main game's loader: packed here, once their clothes are on (at most a few seconds' wait).
  if (squeeze.on) { const worn = new Set(); scene.traverse(o => { if (o.isSkinnedMesh) for (const m of [].concat(o.material)) worn.add(m); }); const ready = Promise.all([...worn].flatMap(m => [m.map, m.normalMap]).map(t => t?.image?.decode?.().catch(() => {})));
    await Promise.race([ready.then(() => Promise.all([squeeze.materials(worn), ...world.sheets.map(t => squeeze.pack(t, { cutout: true }))])), new Promise(r => setTimeout(r, 8000))]).catch(() => {}); squeeze.finish(); }
  { const t0 = performance.now(), undo = [farmers.warm(), police.warm(), blasts.warm(), blood.warm(), fx.warm(), searchlights.warm(), (blobs.update(underfoot()), blobs.warm())], shown = [], culled = [];
    for (const o of [foot.holder, orderMark, aimMark, stone, tracer.mesh, ...awareness.cones, ...slaughter.ropes]) if (!o.visible) { o.visible = true; shown.push(o); }
    if (foot.ninja?.person?.skeleton) tumble.rigOf(foot.ninja.person);
    cow.setRider(true);
    world.root.traverse(o => { if (!o.visible) { o.visible = true; shown.push(o); } });
    scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    camera.position.set(world.spawn.x, 4, world.spawn.z - 6); camera.lookAt(world.spawn.x, 1, world.spawn.z + 10); camera.updateMatrixWorld();
    try { await post.compile?.(); } catch (error) { console.warn('[cowninja] precompile:', error?.message || error); }
    const t1 = performance.now(); for (const o of culled) o.frustumCulled = true;
    for (let i = 0; i < 2; i++) { world.update(0, world.spawn); world.renderSky(renderer); post.render(); await new Promise(r => requestAnimationFrame(r)); }
    const pace = await gauge(); for (const o of shown) o.visible = false; for (const u of undo) u(); cow.setRider(false); world.update(0, world.spawn);
    warm = { pace, compileMs: Math.round(t1 - t0), drawMs: Math.round(performance.now() - t1), meshes: culled.length }; }
  for (const o of scene.children) if (o.isInstancedMesh && !o.frustumCulled && o.name !== 'blobs') counted.push(o);
  status.hidden = true; $('cn-gate').hidden = false;
  renderer.setAnimationLoop(real => { if (rescue.gone) return; try { frame(real); rescue.ok(); } catch (error) { rescue.threw(error); try { post.render(); } catch { /* the next frame tries again */ } } });
  if (back.run) { pickUp(back.run); pauseGame(); $('cn-pause-title').textContent = 'YOU ARE BACK'; $('cn-pause-note').hidden = false; }
  window.cowNinja = { READ, squeeze, tumble, rescue, moves, narrator, killFloor, hunt, dodge, pad, settings, harden, slaughter, music, gameNow, damage, fight, assets, renderer, scene, camera, cow, foot, farmers, truck, herd, blood, world, physics, audio, keys, stats, use, whistle, look, option, command, TUNE, cycleView, toggleCrouch, grass, boxes, get boxed() { return boxed; }, get crouchOn() { return crouchOn; }, blasts, police, response, throwStone, fx, searchlights, get dragging() { return dragging; }, provoke, raiseAlarm,
    stepDown(gpuBound = true) { owed = { gpuBound }; stepDown(); return quality; }, get running() { return run.auto || run.held; }, get post() { return post; }, get mode() { return mode; }, set yaw(v) { camYaw = v; }, get yaw() { return camYaw; },
    state: () => ({ phase, mode, health, alarm, quality, takedowns, level: farmers.alertLevel(), option: option()?.kind || null, cow: { ...cow.state, forward: cow.state.forward.toArray(), velocity: cow.state.velocity.toArray() }, foot: { ...foot.state, forward: foot.state.forward.toArray(), velocity: foot.state.velocity.toArray() }, out: farmers.out(), flips: stats.flips, herdFree: herd.free, saved: herd.saved, response: { stage: response.stage, name: STAGES[response.stage], aggression: response.aggression }, shaken, thrown: stats.thrown, lost: herd.lost, herd: { status: herd.status, order: herd.order.type, free: herd.freeCount, penned: herd.penned, count: herd.count }, gates: world.gates.filter(g => g.open).map(g => g.id), blood: blood.inspect(), truckFlipped: truck.flipped }),
    begin: () => $('cn-enter').click(), resetRun, get runs() { return runs; }, get warm() { return warm; },
    // Advance n ticks with these keys held (headless testing): the same order as a real frame.
    step(n = 1, held = []) { for (const k of held) keys.add(k); for (let i = 0; i < n; i++) { const live = phase === 'play', t = gameNow() / 1000; advanceClock(STEP * 1000); tick(live); cow.update(STEP); farmers.update(STEP, t, live); truck.update(STEP, live); stepPull(); slaughter.update(STEP, t, { live, alarm }); herd.update(STEP, t, actor()); blood.update(STEP); blasts.update(STEP, t); police.update(STEP, t, live); world.update(0, actor()); if (live) { updateResponse(gameNow(), farmers.alertLevel()); updateHunt(gameNow()); } } for (const k of held) keys.delete(k); return this.state(); } };
}

boot().catch(error => { console.error(error); const s = $('cn-status'); s.hidden = false; s.textContent = 'COWNinja could not start: ' + (error?.message || error); });
