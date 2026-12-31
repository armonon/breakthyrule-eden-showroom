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
const art=Object.values(require('./artwork.json'))
const list=[1,2].flatMap(pass=>choices.map(row=>{
 const slug=row[0],data=require('../data/reading/'+slug+'.json')
 const pic=row[pass]===null?data.pics.find(p=>p.src===art.find(a=>a.slug===slug).src):data.pics[row[pass]]
 const {src,cap,c,b}=pic
 if(!cap||!data.chapters[c]||!fs.existsSync('../..'+src))throw Error(slug)
 return {slug,src,cap,c,b}
}))
fs.writeFileSync('folio.json',JSON.stringify(list,null,2)+'\n')
