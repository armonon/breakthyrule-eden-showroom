// The FW27 garments (tee, hoodie, crewneck, polo): the graphics they carry on the front, shared by the cards, the product pages, the Lab and
// checkout. Every back is the eye sun. To add a graphic, put its archive id (images/breakthyrule/graphics/) in this list.
// Taken out at the owner's request: House of Horus, the crosses (nu-cross, cross-2, cross-of-avalon) and Defy Gravity (gravity).
export const FW27_GRAPHICS = [
  'illuminti diamond-body divide war god-loves-u american-flagger angel-copy angel-crying angel-patch app avant-garde bad-angels',
  'baphomet black-nuns buzzin-like-a-bee cool-stuff casting-spells centaur chrism crazy-face cult-leader destroy devoted dove',
  'dreams-r-nitemares-2 everything-pada explore-1 eye-see-you faith feel-the-flame flowers-1 flowers-of-avalon-1 fruit',
  'gatekeeper-green glory god-is-a-tree gods-chariot grace head i-am-light i-speak-desire i-stand-with-the-people',
  'jester-of-avalon jesus-and-birds jesus-pass-it-on keep-going-png layer-3 lets-make lion logic love-doves love-doves-1',
  'love-gives-wings mind-control mirrors momentous music-is-my-savior no-satan nomad owl-of-avalon pari peace-p2 prem-chaos',
  'primal-mystical project-project quartine red-heart red-squaler repent-copy sara-la-kali satan-has-no-rights',
  'save-it-for-a-sunny-day see-through-stay-quiet shhh shoota-clean silver-angel spiritual-athlete spiritual-scientist-1',
  'spiritual-warfare star-of-judah star-power stay-weird the-hand-of-god the-haze-of-love the-walker the-work-force they-all-p-2',
  'this-is-love to-avalon underground-market walk-on-water war-lord what-in-the-world white-dove world-wide-connection',
  'world-wide-spirtual'
].join(' ').split(' ');
// What each page opens on; its still in core-collection/posters/ wears the same graphic.
export const FW27_TURN = { divide: -90 }; // art kept on its side in the archive: degrees to stand it up
export const FW27_FIRST = { tee: 'illuminti', hoodie: 'angel-patch', crewneck: 'divide', polo: 'lion' };
// Designs whose original had nothing on the back: made with the eye sun there, in a hue taken from the piece (tools/site/build-eye-backs.py; a test keeps this list in step).
export const EYE_BACKS = new Set('dance-to-your-vibration-tee veil-crewneck gods-chariot-crop family-tank divide-conquer-crewneck illuminati-crewneck green-eye-crewneck wanted-jesus-tee every-kiss-tank over-the-hill-tee divine-mother-tee 007-tee eternal-thermal eternal-crewneck jesus-health-insurance-hoodie jesus-companion-tee spiritual-warfare-tank warlord-longsleeve'.split(' '));
