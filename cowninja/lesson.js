// The first fight. The first time somebody comes at you, the game teaches it with him: the blow slows down while it is
// on its way and says how to get out of it, then how to hit back, then how to run him down and how to throw him. Until
// the first two are learnt nothing can put you down (`soften`). One thing at a time, in plain words, each gone the
// moment you have done it; remembered in this browser, and shown again only after CONTROLS > "teach me again".
const KEY = 'cowninja-lesson', STEPS = ['dodge', 'hit', 'tackle', 'throw'];
const WORDS = {
  dodge: { touch: ['DODGE', 'He is about to strike'], pad: ['Y · DODGE', 'He is about to strike'], desk: ['X · DODGE', 'He is about to strike'] },
  hit: { touch: ['HIT', 'He missed. Tap HIT, or tap anywhere, a few times'], pad: ['RT · HIT', 'He missed. Press it a few times'], desk: ['CLICK · HIT', 'He missed. Click a few times'] },
  tackle: { touch: ['RUN INTO HIM', 'Push the stick all the way out'], pad: ['RUN INTO HIM', 'Hold LB and go'], desk: ['RUN INTO HIM', 'Hold SHIFT and go'] },
  throw: { touch: ['GRAB', 'Get close, push where he should fly, tap GRAB'], pad: ['X · THROW', 'Get close and push where he should fly'], desk: ['E · THROW', 'Get close and push where he should fly'] },
};

export function createLesson({ el, settings, words, flash, safe }) {
  let learnt; const read = () => { try { learnt = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { learnt = new Set(); } }; read();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...learnt])); } catch { /* private mode */ } };
  let slow = 0, asked = 0, show = null, shownFor = 0, text = '';
  const next = () => STEPS.find(s => !learnt.has(s)), basic = () => learnt.has('dodge') && learnt.has('hit');
  function put(step) { const w = step && WORDS[step][words()], key = w ? w.join('|') : ''; if (key === text) return; text = key; if (!el) return; el.hidden = !w; if (w) { el.firstElementChild.textContent = w[0]; el.lastElementChild.textContent = w[1]; } flash(step === 'hit' ? 'attack' : step === 'throw' ? 'act' : step === 'dodge' ? 'dodge' : null); }
  return {
    get done() { return !settings.hints || learnt.size >= STEPS.length; }, get step() { return show; },
    // A blow is on its way: time runs slowly while you read, the first few times.
    threat(seconds = .5) { if (settings.hints && !learnt.has('dodge') && asked < 4) { asked++; slow = seconds; show = 'dodge'; } },
    pace: () => slow > 0 ? .3 : 1,
    // While he is still learning a blow hurts less, and never the last of him.
    soften: (amount, health) => !settings.hints || basic() || !safe() ? amount : Math.max(0, Math.min(amount * .6, health - 35)),
    did(step) { if (step === 'dodge') slow = 0; if (!learnt.has(step)) { learnt.add(step); save(); if (show === step) { show = null; put(null); } } },
    update(raw, { live, foes }) {
      if (slow > 0) slow -= raw * .3;
      if (!live || !settings.hints) { show = null; put(null); return; }
      if (show === 'dodge') { if (slow <= 0) show = null; put(show); return; }
      const step = next(); let want = null; if (foes.length && step && step !== 'dodge') { if (step === 'hit' || foes.length) want = step; }
      if (want !== show) { show = want; shownFor = 0; } if (show && (shownFor += raw) > 14) { learnt.add(show); show = null; }   // read long enough: not again tonight
      put(show);
    },
    reset() { slow = 0; asked = 0; show = null; put(null); }, forget() { learnt = new Set(); asked = 0; try { localStorage.removeItem(KEY); } catch { /* private mode */ } },
  };
}
