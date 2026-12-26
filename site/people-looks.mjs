// The ways the film and the people can lie behind the turning piece in the products page's header (rules at the end of hero-crowd.css).
// Visitors see DEFAULT. /?people shows a row of buttons to compare them, /?people=<key> opens on one; nothing is kept.
const DEFAULT = 'film';
export const LOOKS = [['film', 'In the film'], ['ghost', 'Ghost'], ['bronze', 'Bronze'], ['blood', 'Blood'], ['overlay', 'Overlay'], ['negative', 'Negative'], ['light', 'Light'], ['burn', 'Burn']];
const hero = document.getElementById('wearer-hero'), asked = new URLSearchParams(location.search).get('people');
if (hero) {
  const wear = key => { hero.dataset.people = key; for (const b of document.querySelectorAll('.people-looks button')) b.setAttribute('aria-pressed', String(b.value === key)); };
  if (asked !== null) {
    const row = document.createElement('div'); row.className = 'people-looks'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'How the header looks');
    for (const [key, name] of LOOKS) { const b = document.createElement('button'); b.type = 'button'; b.value = key; b.textContent = name; b.onclick = e => { e.stopPropagation(); wear(key); }; row.append(b); }
    (document.getElementById('photo-story') || hero).append(row);
  }
  wear(LOOKS.some(([key]) => key === asked) ? asked : DEFAULT);
}
