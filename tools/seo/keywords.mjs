// docs/seo/keywords.csv: every search phrase we want to answer and the one page that answers it. Thousands of phrases, a few
// hundred pages: phrases that mean the same thing share a page, since near-copies of a page are what Google removes sites for.
// No search volumes: nobody here has measured them. Google Search Console shows the real ones once the pages are indexed.
//   node tools/seo/build.mjs --keywords
import fs from 'node:fs';
import { pages, SITE, items } from './build.mjs';
import { CLOTHING, MAKE_GARMENTS, PATTERNS, GUIDES, GAMES, GENRES } from './content.mjs';
import products from '../../netlify/edge-lib/product-pages.mjs';

const root = new URL('../../', import.meta.url), json = f => JSON.parse(fs.readFileSync(new URL(f, root), 'utf8'));
export function keywords() {
  const rows = new Map(), add = (phrase, theme, intent, page, priority) => { const k = phrase.toLowerCase().replace(/\s+/g, ' ').trim(); if (!rows.has(k)) rows.set(k, { k, theme, intent, page, priority }); };
  // 1. The phrases each page is written for.
  const theme = url => ({ clothing: 'Clothing', library: 'Library', knowledge: 'Library', make: 'Garment Lab', games: 'Games' })[url.split('/')[1]];
  for (const [url, p] of pages) for (const k of p.kw) add(k, theme(url), url.startsWith('/clothing') ? 'buy' : url.startsWith('/games') ? 'play' : url.startsWith('/make') ? 'make' : 'read', url, 1);
  // 2. Clothing: a look + a garment. The garment's page answers, unless the look has a page of its own.
  const LOOK = { esoteric: 'esoteric', occult: 'esoteric', mystical: 'esoteric', hermetic: 'esoteric', alchemy: 'esoteric', illuminati: 'esoteric', 'secret society': 'esoteric', conspiracy: 'esoteric', 'all seeing eye': 'esoteric', 'hidden knowledge': 'esoteric', spiritual: 'spiritual', 'sacred art': 'spiritual', metaphysical: 'spiritual', psychedelic: 'spiritual', christian: 'christian-streetwear', jesus: 'christian-streetwear', faith: 'christian-streetwear', religious: 'christian-streetwear', 'avant-garde': 'avant-garde', 'avant garde': 'avant-garde', experimental: 'avant-garde', artsy: 'avant-garde', 'wearable art': 'avant-garde', creative: 'avant-garde', surreal: 'avant-garde', cool: '', fun: '', trendy: '', unique: '', weird: '', funky: '', unusual: '', edgy: '', aesthetic: '', graphic: '', streetwear: '', underground: '', alternative: '', 'y2k style': '', vintage: '', oversized: '', heavyweight: '', 'los angeles': '', independent: '' };
  const THING = { 't-shirts': 't-shirts', tees: 't-shirts', shirts: 't-shirts', hoodies: 'hoodies', sweatshirts: 'crewnecks', crewnecks: 'crewnecks', 'long sleeve shirts': 'long-sleeves-thermals', thermals: 'long-sleeves-thermals', clothes: '', clothing: '', fashion: '', streetwear: '', outfits: '', 'clothing brands': '', belts: 'belts', necklaces: 'necklaces', chains: 'necklaces', jewelry: 'necklaces', hats: 'hats', beanies: 'hats', gloves: 'gloves-headbands' };
  const HAT = new Set(['vintage', 'oversized', 'heavyweight', 'y2k style']);
  for (const [look, page] of Object.entries(LOOK)) for (const [thing, own] of Object.entries(THING)) {
    if (look === thing || look === 'wearable art' && /cloth|fashion/.test(thing) || HAT.has(look) && !/shirt|tee|hood|sweat|crew|cloth/.test(thing)) continue;
    const to = page ? (/belts|necklaces|hats|gloves/.test(own) ? own : page) : own || (/streetwear|los angeles|underground|independent/.test(look + thing) ? 'streetwear' : /weird|unusual|funky|edgy|alternative/.test(look) ? 'avant-garde' : 'streetwear');
    const url = `/clothing/${to}/`;
    add(`${look} ${thing}`, 'Clothing', 'buy', url, 2);
    if (!/brands/.test(thing)) for (const s of ['for men', 'for women', 'online', 'store']) if (!(s === 'store' && !/cloth|streetwear|fashion|jewelry/.test(thing))) add(`${look} ${thing} ${s}`, 'Clothing', 'buy', url, 3);
    if (/t-shirts|hoodies|clothes|clothing$/.test(thing)) add(`where to buy ${look} ${thing}`, 'Clothing', 'buy', url, 3);
  }
  for (const id of items) { const n = products[id].name; for (const k of [n, `${n} break thy rule`]) add(k, 'Clothing', 'buy', '/product?item=' + id, 1); }
  // 3. Making.
  const verbs = ['design your own', 'make your own', 'create your own', 'build your own', 'customize your own', 'print your own'];
  for (const g of MAKE_GARMENTS) for (const n of { tee: ['t-shirt', 'tee shirt', 'shirt', 'graphic tee'], hoodie: ['hoodie', 'sweatshirt with hood', 'pullover hoodie'], crewneck: ['crewneck', 'sweatshirt'], longsleeve: ['long sleeve shirt', 'long sleeve tee'], sweatpants: ['sweatpants', 'joggers'], shorts: ['shorts', 'sweat shorts'] }[g.id]) {
    for (const v of verbs) for (const s of ['', ' online', ' online free', ' in 3d', ' no minimum', ' with your own art']) add(`${v} ${n}${s}`, 'Garment Lab', 'make', `/make/${g.slug}/`, s ? 3 : 2);
    for (const s of ['custom # design', 'custom # maker', 'custom # one piece', 'custom # print front and back', '# designer online', '# mockup 3d', 'custom # los angeles', 'all over print custom #']) add(s.replace('#', n), 'Garment Lab', 'make', `/make/${g.slug}/`, 3);
  }
  for (const v of [...verbs, 'sew your own', 'how to design your own', 'how to make your own']) for (const n of ['clothes', 'clothing', 'clothing line', 'outfit', 'streetwear', 'clothing brand', 'garment', 'merch']) for (const s of ['', ' online', ' free', ' app', ' at home']) add(`${v} ${n}${s}`, 'Garment Lab', 'make', '/make/', s ? 3 : 2);
  for (const p of PATTERNS) for (const n of { tshirt: ['t-shirt', 'tee', 'shirt', 'oversized t-shirt', 'boxy t-shirt', 'crop top'], hoodie: ['hoodie', 'oversized hoodie', 'pullover hoodie'], crewneck: ['crewneck', 'sweatshirt', 'oversized sweatshirt'], cargo: ['cargo pants', 'baggy cargo pants', 'cargo trousers'], trousers: ['trousers', 'pants', 'wide leg pants', 'baggy pants', 'sweatpants'], shorts: ['shorts', 'sweat shorts', 'elastic waist shorts'], skirt: ['skirt', 'a-line skirt', 'mini skirt', 'pleated skirt'], dress: ['dress', 't-shirt dress', 'shift dress', 'easy dress'] }[p.kind]) for (const s of ['# pattern', '# sewing pattern', 'free # pattern', 'free # sewing pattern pdf', '# pattern maker', '# pattern for beginners', 'how to make a # pattern', 'how to sew a #', 'how to draft a # pattern', '# pattern pieces', 'men # pattern', 'women # pattern', 'custom # pattern', '# pattern a4', '# pattern dxf', 'how much fabric for a #']) add(s.replace('#', n), 'Garment Lab', 'make', `/make/${p.slug}/`, s.length < 20 ? 2 : 3);
  for (const n of ['sewing pattern', 'clothing pattern', 'garment pattern', 'fashion pattern', 'clothes pattern']) for (const s of ['# maker', '# maker online', '# maker free', '# making software', '# making software free', '# design software', '# generator', '# drafting tool', '# creator', 'draw a # online', 'create a # online', 'design a # online', 'make a # from measurements', '# maker with 3d preview', '# maker app', '# to pdf']) add(s.replace('#', n), 'Garment Lab', 'make', '/make/sewing-pattern-maker/', 2);
  // 4. The library: each subject and what people type beside it.
  const T = json('site/data/topics.json').topics;
  for (const t of T) for (const [i, k] of [t.title, ...t.keywords].entries()) for (const s of ['# books', 'free # books', '# books pdf', 'old # books', 'read about #', 'best books on #', '# history', 'books about # online free'].slice(0, i ? 6 : 8)) { const n = k.toLowerCase(); if (/(books?|history)$/.test(n) && /books|history$/.test(s) && s.endsWith(n.split(' ').pop())) continue; add(s.replace('#', n), 'Library', 'read', `/library/${t.id}/`, i || s.length > 12 ? 3 : 2); }
  for (const a of ['esoteric', 'occult', 'hidden knowledge', 'secret knowledge', 'forbidden knowledge', 'ancient knowledge', 'deep knowledge', 'mystic', 'hermetic', 'lost knowledge', 'rare', 'antique', 'public domain', 'philosophy and mystery']) for (const s of ['library', 'library online', 'library free', 'books', 'books free', 'books pdf', 'book archive', 'book collection', 'texts', 'reading list', 'digital library']) add(`${a} ${s}`, 'Library', 'read', '/library/', 2);
  for (const b of json('site/data/reading/index.json').books) for (const s of ['#', 'read # online', '# free', `# ${b.author.split(' ').pop()}`, '# summary']) add(s.replace('#', b.title), 'Library', 'read', `/knowledge/books/${b.slug}/`, 2);
  // 5. Games.
  const KIND = { shooting: ['shooter', 'shooting', 'fps', 'first person shooter', 'gun', 'action', 'team shooter', 'free for all shooter'], horror: ['horror', 'scary', 'survival horror', 'creepy', 'jump scare'], parkour: ['parkour', 'climbing', 'free running', 'rooftop'], 'orchard-court': ['basketball', 'streetball', '2v2 basketball', '3v3 basketball', 'dunk'], cowninja: ['stealth', 'ninja', 'cow', 'animal rescue', 'sneaking'], 'one-world': ['god', 'simulation', 'civilization', 'village building', 'world building', 'idle'], eden: ['exploration', 'walking simulator', 'relaxing', 'open world', 'character creator'], '': ['fun', 'free', 'cool', 'weird', 'indie', '3d', 'single player', 'funny', 'addictive', 'new', 'offline style', 'best'] };
  for (const [page, kinds] of Object.entries(KIND)) for (const k of kinds) for (const s of ['# games', 'free # games', '# games online', 'free # games online', '# browser games', '# games no download', 'free # games no download', '# games for pc free', '# games on phone', '# games in browser no sign up', 'best free # games', '# games to play when bored', '# games with bots', 'play # games now']) { if (k === 'free' && s.includes('free')) continue; if (k === 'best' && s.startsWith('best')) continue; if (s.includes('bots') && !['shooting', 'orchard-court', ''].includes(page)) continue; add(s.replace('#', k), 'Games', 'play', page ? `/games/${page}/` : '/games/', s === '# games' || s === 'free # games' ? 2 : 3); }
  for (const g of GAMES) for (const s of ['#', '# game', 'play #', '# online', '# free']) add(s.replace('#', g.name), 'Games', 'play', `/games/${g.slug}/`, 1);
  return [...rows.values()].sort((a, b) => a.priority - b.priority || a.theme.localeCompare(b.theme) || a.page.localeCompare(b.page) || a.k.localeCompare(b.k));
}
export function write() {
  const q = s => /[",]/.test(s) ? '"' + String(s).replace(/"/g, '""') + '"' : s, list = keywords(), dir = new URL('docs/seo/', root); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(new URL('keywords.csv', dir), 'keyword,theme,intent,page,priority\n' + list.map(r => [r.k, r.theme, r.intent, SITE + r.page, r.priority].map(q).join(',')).join('\n') + '\n');
  const count = new Map(); for (const r of list) count.set(r.page, (count.get(r.page) || 0) + 1);
  fs.writeFileSync(new URL('pages.csv', dir), 'page,title,description,phrases\n' + [...pages].map(([u, p]) => [SITE + u, p.title, p.description, count.get(u) || 0].map(q).join(',')).join('\n') + '\n');
  console.log(`keywords: ${list.length} phrases for ${count.size} pages`);
}
