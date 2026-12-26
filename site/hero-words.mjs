// The words behind the piece in the products page's opening preview: the house's own name, never a garment's (owner's choice,
// 26 December 2026). Each time the piece changes the letters break apart and fall back into line, and one, a different one
// each time, stays crooked. The real heading is the hidden h1; these letters are only drawn (aria-hidden).
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let letters = [], bent = -1;
export function heroWords(place) {
  if (!place) return;
  letters = [...place.querySelectorAll('i')];
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); bend(); } }); near.observe(place);
}
// Which letter is out of line, and how.
function bend() {
  if (!letters.length) return;
  let n; do n = Math.floor(Math.random() * letters.length); while (n === bent && letters.length > 1);
  letters.forEach((l, i) => { l.style.transform = i === n ? `translateY(${(.05 + Math.random() * .05).toFixed(3)}em) rotate(${Math.random() < .5 ? '-' : ''}${(9 + Math.random() * 8).toFixed(1)}deg)` : ''; });
  bent = n;
}
export function breakWords() {
  if (!letters.length) return;
  if (calm.matches || document.hidden) return bend();
  const rest = letters.map(l => l.style.transform || 'none'); bend();
  letters.forEach((l, i) => {
    const side = (i - (letters.length - 1) / 2) / letters.length, x = side * .9 + (Math.random() - .5) * .5, y = (Math.random() - .35) * .8, turn = (Math.random() - .5) * 110;
    l.animate([
      { transform: rest[i], opacity: 1, easing: 'cubic-bezier(.3,0,.7,.4)' },
      { transform: `translate(${x}em,${y}em) rotate(${turn}deg)`, opacity: .25, offset: .42, easing: 'cubic-bezier(.2,.8,.25,1.18)' },
      { transform: l.style.transform || 'none', opacity: 1 }
    ], { duration: 1250, delay: Math.random() * 130, fill: 'backwards' });
  });
}
