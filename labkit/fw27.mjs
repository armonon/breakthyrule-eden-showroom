// The FW27 garments (tee, hoodie, crewneck, polo, thermal, long sleeve): the graphics they carry on the front, shared by the cards, the product pages, the Lab and
// checkout. Every back is the eye sun. To add a graphic, put its archive id (images/breakthyrule/graphics/) in this list.
// Taken out at the owner's request: House of Horus, the crosses (nu-cross, cross-2, cross-of-avalon) and Defy Gravity (gravity).
// And on 26 December 2026, 23 more: the-hand-of-god, walk-on-water, what-in-the-world, the-haze-of-love, the-walker, lets-make, logic, everything-pada, god-is-a-tree, jester-of-avalon, jesus-and-birds, i-am-light, eye-see-you, faith, feel-the-flame, crazy-face, cult-leader, devoted, dove, buzzin-like-a-bee, cool-stuff, angel-crying, casting-spells, and then dreams-r-nitemares-2. Do not bring them back.
export const FW27_GRAPHICS = [
  'illuminti diamond-body divide war god-loves-u american-flagger angel-copy angel-patch app avant-garde',
  'bad-angels baphomet black-nuns centaur chrism destroy explore-1 flowers-1',
  'flowers-of-avalon-1 fruit gatekeeper-green glory gods-chariot grace head i-speak-desire',
  'i-stand-with-the-people jesus-pass-it-on keep-going-png layer-3 lion love-doves love-doves-1 love-gives-wings',
  'mind-control mirrors momentous music-is-my-savior no-satan nomad owl-of-avalon pari peace-p2 prem-chaos',
  'primal-mystical project-project quartine red-heart red-squaler repent-copy sara-la-kali satan-has-no-rights',
  'save-it-for-a-sunny-day see-through-stay-quiet shhh shoota-clean silver-angel spiritual-athlete',
  'spiritual-scientist-1 spiritual-warfare star-of-judah star-power stay-weird the-work-force they-all-p-2',
  'this-is-love to-avalon underground-market war-lord white-dove world-wide-connection world-wide-spirtual'
].join(' ').split(' ');
// What each page opens on; its still in core-collection/posters/ wears the same graphic.
export const FW27_TURN = { divide: -90, 'red-squaler': -90 }; // art kept on its side in the archive: degrees to stand it up
export const FW27_FIRST = { tee: 'illuminti', hoodie: 'angel-patch', crewneck: 'divide', polo: 'lion', thermal: 'baphomet', longsleeve: 'war-lord' };
// The FW27 pieces by their page: what kind each is (the thermal is a long sleeve to the price list).
export const FW27_KINDS = { 'core-tee': 'tee', 'core-hoodie': 'hoodie', 'core-crewneck': 'crewneck', 'core-polo': 'polo', 'core-thermal': 'thermal', 'core-longsleeve': 'longsleeve' };
// The front graphic printed in one ink instead of its own colours (owner's request, 26 December 2026): key -> [name, colour]. No key is the graphic as drawn.
export const FW27_INKS = { black: ['Black', '#16171a'], white: ['White', '#f3f0e6'], red: ['Red', '#c8202a'], blue: ['Blue', '#2747c7'], green: ['Green', '#2f7d45'], gold: ['Gold', '#d0a233'], violet: ['Violet', '#7a3fb8'], pink: ['Pink', '#e77fae'] };
// Designs whose original had nothing on the back: made with the eye sun there, in a hue taken from the piece (tools/site/build-eye-backs.py; a test keeps this list in step).
export const EYE_BACKS = new Set('dance-to-your-vibration-tee veil-crewneck gods-chariot-crop family-tank divide-conquer-crewneck illuminati-crewneck green-eye-crewneck wanted-jesus-tee every-kiss-tank over-the-hill-tee divine-mother-tee 007-tee eternal-thermal eternal-crewneck jesus-health-insurance-hoodie jesus-companion-tee spiritual-warfare-tank warlord-longsleeve'.split(' '));
