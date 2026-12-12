// Who the hero crowd are and what they say (site/hero-crowd.mjs). Everyone is from the game's world: Eden (the garden,
// the Moon Temple and its Attendant, the seven crescents, the Stone behind the skull, the Black Box, the Orchard Court)
// and Nu Apple (the neon city past Eden: the White Order in plain white, police cars whose eyes glow on some nights,
// the Watcher, the last tram), plus Thy Valley, whose villagers read real books.
// Only who they are lives here (the hover card). Nothing they say does: every spoken line comes from the Knowledge Tree
// board (site/hero-crowd-knowledge.mjs).

export const NAMES = ['Sol', 'Jude', 'Noor', 'Kai', 'Rumi', 'Cass', 'Lior', 'Ama', 'Zion', 'Ari', 'Rio', 'Sage', 'Remy',
  'Nico', 'Bo', 'Indy', 'Wren', 'Shai', 'Teo', 'Quinn', 'Ezra', 'Marlo', 'Juno', 'Kofi', 'Ines', 'Yael', 'Omar', 'Vida'];

// Passers-by: a role and a line about them for the hover card.
export const ROLES = [
  { role: 'Gardener of Eden', bio: 'Keeps the fruit trees. Has never once eaten from the wrong one. Allegedly.' },
  { role: 'Night courier, Nu Apple', bio: 'Delivers anything across the neon blocks before the police cars wake up.' },
  { role: 'Choir alto, St. Neon’s', bio: 'Sings the Sunday service in a church with half a roof and full faith.' },
  { role: 'Relic dealer', bio: 'Sells crescents, keys and stories. Only the stories are fake.' },
  { role: 'Pilgrim, third visit', bio: 'Came for the Moon Temple, stayed for the clothes.' },
  { role: 'Moon Temple usher', bio: 'Works with the Attendant. Has never seen him blink.' },
  { role: 'Point guard, Orchard Court', bio: 'Crossover so mean the defender apologised.' },
  { role: 'Valley scribe', bio: 'Copies real books for the villagers of Thy Valley, one candle at a time.' },
  { role: 'Left the White Order', bio: 'Used to wear only white. Now wears whatever it wants.' },
  { role: 'Black Box apprentice', bio: 'Prints posters in the Black Box. Will not say how they got the key.' },
  { role: 'Pigeon keeper', bio: 'Knows every secret in Nu Apple. The pigeons told them.' },
  { role: 'Street preacher', bio: 'Shouts the end is near. Has been right twice already.' },
  { role: 'Tram conductor, last line', bio: 'Drives the last tram. Does not stop for the Watcher.' },
  { role: 'Watcher survivor', bio: 'Found all eight pages. Doesn’t talk about the ninth.' },
  { role: 'Crescent hunter', bio: 'Has six of the seven crescents and a theory about the seventh.' },
  { role: 'Sound system, Eden plaza', bio: 'Runs the DJ booth. Every set ends with the same bell.' },
];

// Villagers of Thy Valley (the game's build-and-raid village, whose villagers read real books): they carry, build and read.
export const VALLEY = {
  reader: [{ role: 'Thy Valley reader', bio: 'Carries a crate everywhere so there is always somewhere to sit and read.' },
    { role: 'Valley librarian', bio: 'Reads one book a night and tells the village in the morning.' }],
  builder: [{ role: 'Thy Valley builder', bio: 'Builds crates, walls and the odd tower. Mostly crates.' },
    { role: 'Valley carpenter', bio: 'Three nails per board. Never two, never four.' }],
  carrier: [{ role: 'Thy Valley carrier', bio: 'Moves the village one crate at a time.' },
    { role: 'Valley quartermaster', bio: 'Knows what is in every crate. Will not say.' }],
};
// The Beyond Eden arena: fighters with pistols, and the zombies they hold back.
export const ARENA = [{ role: 'Arena fighter, Beyond Eden', bio: 'Twelve rounds in the WITNESS and a hoodie that has seen things.' },
  { role: 'Arena regular', bio: 'Clears the zombie yard every night, then goes shopping.' },
  { role: 'Horde breaker', bio: 'Has never lost a round to the risen. Has lost two hoodies.' }];
export const ZOMBIE = [{ role: 'Risen, Beyond Eden arena', bio: 'Rose from the arena floor. Still wearing the merch.' },
  { role: 'Zombie, horde of the yard', bio: 'Slow, hungry and somehow on trend.' }];
