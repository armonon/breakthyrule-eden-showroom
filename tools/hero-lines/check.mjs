// The fact check for the hero crowd's spoken lines (site/hero-crowd-lines.json).
// A line may only use (1) everyday words from COMMON below, which carry no facts, and (2) words found in its own
// spark: the spark's title, passage and book title. Every name, number and other noun-like word must therefore come
// from the spark. Numbers are matched as numbers ("two" = "2", "a thousand" needs "thousand" or "1000").
//   node tools/hero-lines/check.mjs <file.json>   checks a written batch ({key: entry}) against knowledge/sparks.json
import { readFileSync } from 'node:fs';

const COMMON = new Set(`a an the and or but nor so yet if then than that this these those there here where when while
what which who whom whose why how whether because since though although even just only also too very really quite
rather almost about again ever never always often sometimes once still already soon now not no yes oh wow whoa hey
huh hmm ah ha well okay ok right sure maybe perhaps indeed actually apparently imagine picture guess suppose think
thought know knew known knows wonder wondered wonders wondering believe believed say says said saying tell tells told
ask asks asked hear heard listen look looks looked see saw seen seeing seem seems seemed sound sounds sounded feel feels
mean means meant like likes liked love loved want wanted need needed get gets got gotten give gave given go goes went
gone going come comes came coming make makes made making take takes took taken keep kept let lets put puts try tried
trying use used using turn turns turned work works worked find found call called show showed shown happen happened
is are was were be been being am do does did done doing have has had having can could will would shall should may
might must i me my mine we us our ours you your yours he him his she her hers it its they them their theirs one ones
someone somebody something somewhere anyone anybody anything everyone everybody everything nothing nobody none each
every all both either neither some any many much more most less least few lots lot kind sort way ways thing things
stuff people person folks friend friends of in on at to from by with without into onto out over under up down off
through across around after before during until till against between among behind beside near far inside outside
above below along toward towards per as for back away together apart new old big small little tiny huge great good bad
best better worse worst real true truly strange weird odd funny wild amazing incredible clever smart brilliant cool
nice lovely beautiful scary spooky silly crazy simple whole entire same different other another own first last next
long short high low early late fast slow hard easy right wrong whole half sorts kinds bit bits part parts yeah nope
cannot can't don't doesn't didn't isn't aren't wasn't weren't won't wouldn't couldn't shouldn't i'm i've i'd you're
you've they're they'd they've we're we've he's she's it's that's there's here's what's who's let's how's where's
did you know imagine wait listen guess what ever heard book books story stories idea ideas trick tricks secret secrets writer page question answer`.split(/\s+/));
const NUM = { zero:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12,
  thirteen:13, fourteen:14, fifteen:15, sixteen:16, seventeen:17, eighteen:18, nineteen:19, twenty:20, thirty:30, forty:40,
  fifty:50, sixty:60, seventy:70, eighty:80, ninety:90, hundred:100, thousand:1000, million:1e6, dozen:12, twice:2, once:1,
  half:0.5, third:3, fourth:4, fifth:5, first:1, second:2 };
const words = s => (s.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9][a-z0-9'-]*/g) || []).flatMap(w => w.split('-')).filter(Boolean);
const stem = w => w.replace(/'s$/, '').replace(/(ies)$/, 'y').replace(/(sses)$/, 'ss').replace(/([^s])s$/, '$1')
  .replace(/(ing|ed|er|est|ly)$/, '').replace(/e$/, '');
// a line word matches a spark word when their stems agree, or one stem starts the other and they share 5+ letters
const near = (a, b) => a === b || (Math.min(a.length, b.length) >= 5 && (a.startsWith(b) || b.startsWith(a)))
  || (a.length >= 4 && b.length >= 4 && a.slice(0, 4) === b.slice(0, 4) && Math.abs(a.length - b.length) <= 2 && a.length >= 6);

export function checkLine(text, spark) {
  const src = `${spark.t} ${spark.h} ${spark.b}`, sw = words(src), stems = new Set(sw.map(stem));
  const digits = new Set((src.match(/\d+(?:[.,]\d+)?/g) || []).map(n => +n.replace(',', '')));
  const missing = [];
  if (/\.\.(?!\.)|[;]\s*$/.test(text)) missing.push('punctuation');
  for (const w of words(text)) {
    if (/^\d/.test(w)) { if (!digits.has(+w.replace(/,/g, ''))) missing.push(w); continue; }
    if (w in NUM && !['once', 'first', 'second', 'half'].includes(w)) {
      if (!sw.includes(w) && !digits.has(NUM[w])) missing.push(w); continue;
    }
    if (COMMON.has(w)) continue;
    const s = stem(w);
    if (stems.has(s) || [...stems].some(t => near(s, t))) continue;
    missing.push(w);
  }
  return { ok: !missing.length, missing };
}

export const sparkKey = s => (s.u.split('/')[1] + '|' + s.t).toLowerCase().replace(/[^a-z0-9|]+/g, '-');
export const entryLines = e => [...(e.lines || []), ...(e.talk || []), ...(e.shout ? [e.shout] : [])];

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = new URL('../../', import.meta.url).pathname;
  const sparks = JSON.parse(readFileSync(root + 'knowledge/sparks.json', 'utf8'));
  const byKey = new Map(sparks.map(s => [sparkKey(s), s]));
  const batch = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  let bad = 0, n = 0;
  for (const [k, e] of Object.entries(batch)) {
    const s = byKey.get(k); if (!s) { console.log(`unknown spark key: ${k}`); bad++; continue; }
    if (e.skip) continue;
    for (const t of entryLines(e)) { n++; const r = checkLine(t, s); if (!r.ok) { bad++; console.log(`FAIL ${k}\n  "${t}"\n  not in spark: ${r.missing.join(', ')}`); } }
  }
  console.log(`${n} lines checked, ${bad} failed`);
  process.exitCode = bad ? 1 : 0;
}
