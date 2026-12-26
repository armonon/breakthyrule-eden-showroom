// BREAKLINE looks: whose face and body each fighter has. View only (nothing here is in the simulation).
//   you         your own Eden character, as the creator saved it in this browser (localStorage, newest first), or a random
//               Eden character kept for next time when you have none yet;
//   residents   the bots: Nu Apple residents (residents.js, made from the seeded society), each built from their `look` seed,
//               sex and age the way the Lab's randomCharacter builds a person;
//   others      people online: the appearance record the server passed on (cleanLook in server/breakline.mjs).
// A look is only an appearance (the creator's numbers, words and colours): never a name, an account, an email or an outfit.
// Different looks change how someone is drawn, never where they can be hit (bodies.js scales every look to one height).
import { RESIDENTS } from './residents.js?v=30a67ffba0cf';
import { MORE_NAMES } from './sim.js?v=30a67ffba0cf';
import { bake, decode, toEntry } from './bake.js?v=30a67ffba0cf';

// Four more looks for visitors who have no saved Eden character (made by the same seeded builder as the residents').
export const PRESETS = [{ id: 'v1', seed: 1013, sex: 'f', age: 24 }, { id: 'v2', seed: 2027, sex: 'm', age: 31 }, { id: 'v3', seed: 3041, sex: 'f', age: 38 }, { id: 'v4', seed: 4057, sex: 'm', age: 27 }];

const SCRIPTS = ['/assets/character-human-base.js', '/assets/character-human-full.js', '/assets/character-human-assets.js', '/character-human-proxies.js',
  '/character-recipe.js', '/character-wardrobe.js', '/character-look.js', '/character-ara.js'];
const KEEP = 'btr-breakline-look-v1';

function script(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[data-bl-look="${src}"]`)) return resolve();
    const s = document.createElement('script'); s.src = src; s.async = false; s.dataset.blLook = src;
    s.onload = resolve; s.onerror = () => reject(new Error('character files: ' + src)); document.head.append(s);
  });
}
function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

export function createLooks(ctx) {
  const L = { ready: null, ok: false, schema: null, R: null, mine: null, defs: new Map(), waiting: new Set() };

  // The newest version-2 character saved here (the same search as site/lab-character.mjs savedCharacter).
  function saved() {
    let best = null;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i); if (!/^eden-character-(draft|worn)-v2-/.test(key)) continue;
        const e = JSON.parse(localStorage.getItem(key) || 'null');
        if (e?.appearance?.version === 2 && e.appearance.appearance && (!best || (e.at || 0) > best.at)) best = { a: e.appearance.appearance, at: e.at || 0 };
      }
    } catch {}
    return best?.a || null;
  }
  const clean = a => { try { return L.R.validate(L.schema, a); } catch { return null; } };
  // Random but seeded: numbers, hair, eyes and skin chosen like the creator's Randomize, from the person's own seed.
  function seeded(seed, sex, age) {
    const r = rng(seed), a = L.R.defaults(L.schema), rnd = (lo, hi) => lo + r() * (hi - lo);
    for (const [k, s] of Object.entries(L.schema.numbers)) if (s.tab === 'body' && s.simple) a[k] = +(k === 'height' ? rnd(.38, Math.min(s.max ?? .58, .58)) : rnd(Math.max(s.min ?? 0, -.7), Math.min(s.max ?? 1, .9))).toFixed(2);
    a.sex = sex === 'f' ? 0 : 1;
    if (age && L.schema.numbers.ageYears) a.ageYears = Math.max(L.schema.numbers.ageYears.min, Math.min(L.schema.numbers.ageYears.max, age));
    for (const [k, s] of Object.entries(L.schema.choices)) if (s.tab === 'details') { const o = Object.keys(s.options); a[k] = o[Math.floor(r() * o.length)]; }
    for (const [k, s] of Object.entries(L.schema.colors || {})) if (s.tab === 'details' && Array.isArray(s.options) && s.options.length) a[k] = s.options[Math.floor(r() * s.options.length)];
    if (sex === 'f') a.facialHair = 'none';
    return clean(a) || L.R.defaults(L.schema);
  }
  // 'low' is the generator's low-poly body and eyes: eight of these are on screen at once, in a match that is already CPU-bound.
  const defOf = appearance => ({ version: 2, appearance, outfit: {}, detail: 'low' });

  // ---------------------------------------------------------------- baked people
  // The residents and four visitor looks come ready-made (assets/breakline/residents/<id>.bin, made by tools/breakline/
  // bake-residents.mjs): one small skinned mesh each, so nothing is generated in the browser for them. A look that has no
  // file (yours, when you have a saved Eden character; another player's own) is generated in the character worker, baked
  // here the same way, and swapped in (hook 'look') when it is done; until then a visitor look stands in.
  const baked = new Map();                     // id -> true once adopted
  const adoptBuffer = (id, def, buf) => {
    const b = decode(buf); window.BTRAra.adopt(def, toEntry(window.THREE, b)); baked.set(id, true);
  };
  const loadBaked = async (id, def) => {
    const r = await fetch(`/assets/breakline/residents/${id}.bin`); if (!r.ok) throw Error('no baked look ' + id);
    adoptBuffer(id, def, await r.arrayBuffer());
  };
  const bakeFrom = async (key, def) => {          // generate (character worker), bake, adopt
    const { entry } = await window.BTRAra.prepare(window.THREE, def);
    if (!entry.baked) window.BTRAra.adopt(def, toEntry(window.THREE, bake(window.THREE, entry, { names: window.BTRAra.GE.map(g => g[0]), name: key })));
    ctx.hooks.emit('look');
  };
  const kick = (key, def) => { if (L.waiting.has(key)) return; L.waiting.add(key); bakeFrom(key, def).catch(e => console.warn('[breakline] a look could not be built', e.message)); };

  // ---------------------------------------------------------------- you
  const presetId = a => PRESETS[Math.abs(parseInt(hash(JSON.stringify(a)), 36)) % PRESETS.length].id;
  function mineAppearance() {
    if (L.mine) return L.mine;
    let a = saved(); if (a) a = clean(a);
    if (a) { L.mine = a; L.minePreset = null; return a; }
    // No saved Eden character: one of the visitor looks, kept for next time.
    let id = null; try { const k = JSON.parse(localStorage.getItem(KEEP) || 'null'); if (k && PRESETS.some(p => p.id === k.preset)) id = k.preset; } catch {}
    if (!id) { id = PRESETS[Math.floor(Math.random() * PRESETS.length)].id; try { localStorage.setItem(KEEP, JSON.stringify({ preset: id })); } catch {} }
    L.minePreset = id; return L.mine = presetAppearance(id);
  }
  // What goes online: a visitor look is only its name; a saved character is the settings that differ from the defaults
  // (a short object; the server bounds it again).
  L.record = () => {
    try {
      if (L.ok) mineAppearance(); if (L.minePreset) return { preset: L.minePreset };
      const a = L.mine || saved(); if (!a) return null;
      const d = L.ok ? L.R.defaults(L.schema) : {}, out = {};
      for (const [k, v] of Object.entries(a)) if (v !== d[k] && (typeof v === 'string' || Number.isFinite(v))) out[k] = typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
      return Object.keys(out).length ? out : null;
    } catch { return null; }
  };
  const presetAppearance = id => { const p = PRESETS.find(x => x.id === id); return seeded(p.seed, p.sex, p.age); };

  // ---------------------------------------------------------------- who looks like what
  // { key, def } for a fighter, or null when the old figures should be used.
  const ofPreset = id => { const key = 'pre:' + id; if (!L.defs.has(key)) L.defs.set(key, defOf(presetAppearance(id))); return { key, def: L.defs.get(key), id }; };
  const ofAppearance = (prefix, a) => {
    const key = prefix + ':' + hash(JSON.stringify(a)); if (!L.defs.has(key)) L.defs.set(key, defOf(a));
    const def = L.defs.get(key);
    // Not built yet: a visitor look stands in and the real one is swapped in when the worker has it.
    if (!window.BTRAra.cached(def)) { kick(key, def); return ofPreset(presetId(a)); }
    return { key, def };
  };
  const ofMine = () => { mineAppearance(); return L.minePreset ? ofPreset(L.minePreset) : ofAppearance('me', L.mine); };
  const ofResident = res => { const key = 'res:' + res.id; if (!L.defs.has(key)) L.defs.set(key, defOf(seeded(res.look, res.sex, res.age))); return { key, def: L.defs.get(key), id: 'r' + res.id }; };
  L.of = f => {
    if (!L.ok) return null;
    if (!f.bot) {
      const rec = f.look && f !== ctx.game.me ? f.look : null;
      if (rec) {
        if (typeof rec.preset === 'string' && PRESETS.some(p => p.id === rec.preset)) return ofPreset(rec.preset);
        const a = clean({ ...L.R.defaults(L.schema), ...rec }); if (a) return ofAppearance('h', a);
      }
      return ofMine();
    }
    const res = RESIDENTS.find(r => r.name === f.name); if (res) return ofResident(res);
    // The extra names of a free for all: the four visitor looks first, then the residents' again.
    const n = MORE_NAMES.indexOf(f.name); return n < 0 ? null : n < PRESETS.length ? ofPreset(PRESETS[n].id) : ofResident(RESIDENTS[(n * 3) % RESIDENTS.length]);
  };
  // Every look a match can start with: yours and the eight residents'.
  L.all = () => [ofMine(), ...RESIDENTS.map(ofResident)];
  L.resident = name => RESIDENTS.find(r => r.name === name) || null;
  L.baked = baked;
  // Everything that is shipped ready-made (the baking tool asks for this).
  L.bakeList = () => [...RESIDENTS.map(r => ({ file: 'r' + r.id, name: r.name, def: ofResident(r).def })), ...PRESETS.map(p => ({ file: p.id, name: p.id, def: ofPreset(p.id).def }))];

  // Anything that is not baked yet (a missing file) is generated before the match, as before.
  L.prepare = async extra => {
    const wanted = [...L.all(), ...(extra || [])];
    for (const w of wanted) if (!window.BTRAra.cached(w.def)) await bakeFrom(w.key, w.def);
    return wanted;
  };

  L.ready = (async () => {
    if (!window.THREE || !window.GardenCharacter) throw Error('character system missing');
    if (/[?&]ara=0(&|$)/.test(location.search)) throw Error('?ara=0');
    if (!window.BTRAra) for (const s of SCRIPTS) await script(s);
    if (!window.BTRAra || !window.BTRCharacterRecipe || !window.BTRAra.enabled()) throw Error('character builder missing');
    L.schema = await window.BTRAra.loadSchema(); L.R = window.BTRCharacterRecipe; L.ok = true;
    // The ready-made people: all at once, each failing on its own (`?baked=0`: not at all, for the baking tool).
    if (!/[?&]baked=0(&|$)/.test(location.search)) await Promise.all([...RESIDENTS.map(r => [r.id, ofResident(r).def, 'r' + r.id]), ...PRESETS.map(p => [p.id, ofPreset(p.id).def, p.id])].map(([, def, id]) => loadBaked(id, def).catch(e => console.warn('[breakline]', e.message))));
    return L;
  })().catch(e => { L.ok = false; console.warn('[breakline] real looks unavailable, using the stock fighters:', e.message); return L; });
  return L;
}
