// Extract only published picture references. Keep each illustration attached
// to the edition and chapter in which the reader actually renders it.
const fs=require('node:fs')
const choices=[
 ['matthews-mazes-and-labyrinths',null,29],
 ['olcott-sun-lore-of-all-ages',null,28],
 ['stein-sand-buried-ruins-of-khotan',null,4],
 ['bulfinch-age-of-fable',null,5],
 ['layard-discoveries-at-nineveh',6,9],
 ['vitruvius-ten-books-on-architecture',null,15],
 ['wilson-agriculture-of-the-hidatsa',null,1],
 ['lockyer-dawn-of-astronomy',2,5],
 ['ditchfield-vanishing-england',null,9],
 ['earle-home-life-in-colonial-days',1,3],
 ['mackay-extraordinary-popular-delusions',null,6],
 ['waite-real-history-of-the-rosicrucians',null,18]
]
// Short verbatim passages, keyed to the same two passes as the plates.
// Verify against the local transcription, retaining the exact text location.
const excerpts=[
  [
    "Was there actually such a thing as the Labyrinth, and, if so, where was it and what was its nature?",
    "The rim of the huge stone is adorned with conical glyptics, half stars and balls symbolic of the worlds and stars",
    "It was the typical spring scenery of Kashmir to which I here bade farewell.",
    "It is supposed to represent the god in the moment when he has shot the arrow to destroy the monster Python.",
    "several colossal winged figures in low relief.",
    "Chief among such was Andronicus of Cyrrhus who in proof built the marble octagonal tower in Athens.",
    "The blade is made of the shoulder bone of an ox.",
    "hieroglyphic, demotic and Greek characters",
    "Many of these old inns lingered on till the 'eighties.",
    "With his axe, and his own strong and willing arms, he could take a long step in advance in architecture; he could build a log cabin.",
    "On the 29th of May, the stock had risen as high as five hundred",
    "The Jewels for the Magi, Officers, and Brethren, are to be worn at all ceremonial meetings."
  ],
  [
    "It formerly enclosed at the centre a representation of Theseus and the Minotaur",
    "The sculptures indicate clearly that the scarabaeus represents the orb of the sun.",
    "My march on June 21st looked short on the map, but the accounts I had collected of it prepared me for its difficulties.",
    "He took up a stone; it changed to gold.",
    "The flowers were formed by seven petals springing from two tendrils, or a double scroll",
    "The central part is open to the sky, without a roof.",
    "They saw on the other side a village of earth lodges like their own.",
    "Sometimes these temples, instead of being entirely constructed of stone on a level surface, were either entirely or partly rock-hewn.",
    "Berwick-upon-Tweed, York, Chester, and Conway have maintained their walls in good condition.",
    "Often there was a spinning-house where servants could spin flax and wool.",
    "They contained some fine statues and several fountains, and were altogether laid out with much taste.",
    "If I find him able to give satisfactory answers, I will acknowledge him as a member and brother of our Society."
  ]
]
const art=Object.values(require('./artwork.json'))
const list=[1,2].flatMap(pass=>choices.map((row,index)=>{
 const slug=row[0],data=require('../data/reading/'+slug+'.json')
 const pic=row[pass]===null?data.pics.find(p=>p.src===art.find(a=>a.slug===slug).src):data.pics[row[pass]]
 const {src,cap,c,b}=pic
 if(!cap||!data.chapters[c]||!fs.existsSync('../..'+src))throw Error(slug)
 const excerpt=excerpts[pass-1][index]
 for(const [chapter,part] of data.chapters.entries()){
  const block=part.b.findIndex(line=>line[0]==='p'&&line[1].includes(excerpt))
  if(block!==-1)return {slug,src,cap,c,b,excerpt,chapter,block}
 }
 throw Error('Missing excerpt: '+slug)
}))
fs.writeFileSync('folio.json',JSON.stringify(list,null,2)+'\n')
