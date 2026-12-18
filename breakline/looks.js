// BREAKLINE looks: whose face and body each fighter has. View only (nothing here is in the simulation).
//   you         your own Eden character, as the creator saved it in this browser (localStorage, newest first), or a random
//               Eden character kept for next time when you have none yet;
//   residents   the bots: Nu Apple residents (residents.js, made from the seeded society), each built from their `look` seed,
//               sex and age the way the Lab's randomCharacter builds a person;
//   others      people online: the appearance record the server passed on (cleanLook in server/breakline.mjs).
// A look is only an appearance (the creator's numbers, words and colours): never a name, an account, an email or an outfit.
// Different looks change how someone is drawn, never where they can be hit (bodies.js scales every look to one height).
import { RESIDENTS } from './residents.js?v=65ed5e18eebe';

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

  // ---------------------------------------------------------------- you
  function mineAppearance() {
    if (L.mine) return L.mine;
    let a = saved(); if (a) a = clean(a);
    if (!a) {
      try { const k = JSON.parse(localStorage.getItem(KEEP) || 'null'); if (k && typeof k === 'object') a = clean(k); } catch {}
      if (!a) { a = seeded((Math.random() * 4294967296) >>> 0, Math.random() < .5 ? 'f' : 'm', 20 + Math.floor(Math.random() * 25)); try { localStorage.setItem(KEEP, JSON.stringify(a)); } catch {} }
    }
    return L.mine = a;
  }
  // What goes online: only the settings that differ from the defaults (a short object; the server bounds it again).
  L.record = () => {
    try {
      const a = L.mine || (L.ok ? mineAppearance() : saved()); if (!a) return null;
      const d = L.ok ? L.R.defaults(L.schema) : {}, out = {};
      for (const [k, v] of Object.entries(a)) if (v !== d[k] && (typeof v === 'string' || Number.isFinite(v))) out[k] = typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
      return Object.keys(out).length ? out : null;
    } catch { return null; }
  };

  // ---------------------------------------------------------------- who looks like what
  // { key, def } for a fighter, or null when the old figures should be used.
  const ofMine = () => { const a = mineAppearance(), key = 'me:' + hash(JSON.stringify(a)); if (!L.defs.has(key)) L.defs.set(key, defOf(a)); return { key, def: L.defs.get(key) }; };
  const ofResident = res => { const key = 'res:' + res.id; if (!L.defs.has(key)) L.defs.set(key, defOf(seeded(res.look, res.sex, res.age))); return { key, def: L.defs.get(key) }; };
  L.of = f => {
    if (!L.ok) return null;
    if (!f.bot) {
      const rec = f.look && f !== ctx.game.me ? f.look : null;
      if (rec) {
        const a = clean({ ...L.R.defaults(L.schema), ...rec });
        if (a) {
          const key = 'h:' + hash(JSON.stringify(a)); if (!L.defs.has(key)) L.defs.set(key, defOf(a));
          const def = L.defs.get(key);
          // Not built yet: yours stands in, and they are swapped in (hook 'look') the moment the worker has them.
          if (!window.BTRAra.cached(def)) { if (!L.waiting.has(key)) { L.waiting.add(key); window.BTRAra.prepare(window.THREE, def).then(() => ctx.hooks.emit('look'), () => {}); } return ofMine(); }
          return { key, def };
        }
      }
      return ofMine();
    }
    const res = RESIDENTS.find(r => r.name === f.name); return res ? ofResident(res) : null;
  };
  // Every look a match can start with: yours and the eight residents'.
  L.all = () => [ofMine(), ...RESIDENTS.map(ofResident)];
  L.resident = name => RESIDENTS.find(r => r.name === name) || null;

  // Everything a match can ask for, built (in the character worker, kept on the device after the first time) before it starts.
  L.prepare = async extra => {
    const wanted = [...L.all(), ...(extra || [])];
    for (const w of wanted) await window.BTRAra.prepare(window.THREE, w.def);
    return wanted;
  };

  L.ready = (async () => {
    if (!window.THREE || !window.GardenCharacter) throw Error('character system missing');
    if (/[?&]ara=0(&|$)/.test(location.search)) throw Error('?ara=0');
    if (!window.BTRAra) for (const s of SCRIPTS) await script(s);
    if (!window.BTRAra || !window.BTRCharacterRecipe || !window.BTRAra.enabled()) throw Error('character builder missing');
    L.schema = await window.BTRAra.loadSchema(); L.R = window.BTRCharacterRecipe; L.ok = true;
    return L;
  })().catch(e => { L.ok = false; console.warn('[breakline] real looks unavailable, using the stock fighters:', e.message); return L; });
  return L;
}
