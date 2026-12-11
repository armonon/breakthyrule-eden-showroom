// Who the hero crowd are and what they say (site/hero-crowd.mjs). Everyone is from the game's world: Eden (the garden,
// the Moon Temple and its Attendant, the seven crescents, the Stone behind the skull, the Black Box, the Orchard Court)
// and Nu Apple (the neon city past Eden: the White Order in plain white, police cars whose eyes glow on some nights,
// the Watcher, the last tram), plus Thy Valley, whose villagers read real books.
// In lines: {a} and {b} are the two speakers' names, {aw} and {bw} what they wear ("Core Hoodie"); A speaks first.

export const NAMES = ['Sol', 'Jude', 'Noor', 'Kai', 'Rumi', 'Cass', 'Lior', 'Ama', 'Zion', 'Ari', 'Rio', 'Sage', 'Remy',
  'Nico', 'Bo', 'Indy', 'Wren', 'Shai', 'Teo', 'Quinn', 'Ezra', 'Marlo', 'Juno', 'Kofi', 'Ines', 'Yael', 'Omar', 'Vida'];

// A role and the line they answer with when someone asks who they are.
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

// Two people meet: they alternate lines, A first.
export const TALKS = [
  ['Is that the {bw}?', 'Fresh out of the Black Box. Smell the ink.', 'I need one before Nu Apple sells out.', 'Nu Apple never sells out. It just gets darker.'],
  ['You hear the Attendant counted nine today?', 'There were only eight of us.', '…', 'Walk faster.'],
  ['Where you headed?', 'Nu Apple. Last tram.', 'In the {bw}? Bold.', 'The White Order only wears white. They’ll never spot me.'],
  ['Found another crescent behind the fountain.', 'That makes seven!', 'That makes six. You keep counting the moon.', 'The moon counts.'],
  ['{b}! Saw you on the Orchard Court.', 'Crossed him so hard he left Eden.', 'He’s in Thy Valley now. Reading.', 'Good. He needed a book.'],
  ['Police cars had their eyes on last night.', 'Glowing?', 'Glowing.', 'Then we’re dancing in Eden tonight.'],
  ['Is the Stone really behind the skull?', 'Every skull says it isn’t.', 'That’s what a skull would say.', 'Exactly.'],
  ['Nice {bw}.', 'Nice {aw}.', 'We match the end of the world.', 'Best dressed apocalypse.'],
  ['Did you finish the Watcher run?', 'Eight pages. Then the lights went.', 'And then?', 'Then I bought this {bw}.'],
  ['Who are you again?', '{b}. {brole}.', 'I’m {a}. {arole}.', 'Then we’re practically family.'],
  ['The villagers in the Valley are reading again.', 'What this time?', 'A book on building walls.', 'Uh oh. Raid season.'],
  ['Heard the preacher’s right again.', 'About what?', 'The end being near.', 'Near what though?'],
  ['Where’d you get the key to the Black Box?', 'Found it in Eden. Under a pear.', 'Pears don’t grow in Eden.', 'Then whose key is it?'],
  ['Pray for me, I’m going to Nu Apple.', 'In the {aw}? You’ll be fine.', 'It’s not me I’m worried about.', 'Then pray for Nu Apple.'],
  ['You look like you’ve seen the Watcher.', 'I’ve seen worse. I’ve seen the size chart.', 'It runs true to size.', 'That’s what scared me.'],
  ['Choir practice tonight?', 'St. Neon’s, half a roof.', 'Half a roof?', 'Full faith.'],
  ['Saw someone in all white by the tram.', 'White Order?', 'Or just someone who likes white.', 'In Nu Apple? Nobody just likes white.'],
  ['Can I tell you a secret?', 'Is it about the pigeons?', 'How did you know?', 'The pigeons told me.'],
];

// Said to the camera when someone stops and turns to the viewer.
export const ASIDES = [
  'Wear it like you mean it.', 'You lost? Eden’s that way.', 'The Attendant says hi. He counted you.',
  'Nu Apple tonight. Don’t wait up.', 'Seven crescents. Go.', 'Break thy rule. Gently.', 'This {aw}? Black Box fresh.',
  'Blessed and dressed.', 'Don’t look at the Watcher. Look at the fit.', 'Last tram leaves at midnight.',
  'Found a key. Not telling where.', 'Sunday service. Bring a friend.', 'You can click me, you know.',
];

// Shouted while running past.
export const SHOUTS = ['Last tram!', 'Watcher’s behind me!', 'Police eyes are on!', 'Black Box is open!', 'Choir’s starting!',
  'They dropped new crewnecks!', 'Raid in the Valley!', 'Pickup game, Orchard Court!'];

export function fill(line, a, b) {
  const w = x => x ? x.entry.name.replace(/\s*\(.*?\)\s*/g, '') : '';
  return line.replace(/\{a\}/g, a?.name || '').replace(/\{b\}/g, b?.name || '').replace(/\{aw\}/g, w(a)).replace(/\{bw\}/g, w(b))
    .replace(/\{arole\}/g, a?.role || '').replace(/\{brole\}/g, b?.role || '');
}
