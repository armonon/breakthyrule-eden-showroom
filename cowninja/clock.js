// Game time, in one place. It moves only while the game does: a pause, a hidden tab or a hit-stop holds it, and slow
// motion slows it. Everything the game times (the alarm, the police, the slaughter line, sightings, grace after a
// fall) reads this and never performance.now(): a pause used to bring the police.
let ms = 0;
export const gameNow = () => ms;                    // milliseconds
export const gameSeconds = () => ms / 1000;
export const advanceClock = delta => { if (delta > 0) ms += delta; };
