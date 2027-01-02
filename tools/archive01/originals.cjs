const sharp=require('sharp')
const records=require('../../archive-01/pieces.json')
const items=['haeckel-0046-hoodie-back','flamsteed-0096-crewneck-front','olcott-sun-lore-of-all-ages-0404-thermal-front','jones-0136-thermal-front']
;(async()=>{
const layers=[]
for(const [i,id] of items.entries()){
 const p=records[id.slice(0,id.lastIndexOf('-'))]
 const y=i*620
 const text=p.name+' · '+id.split('-').pop()
 layers.push({left:0,top:y,input:Buffer.from('<svg width="1120" height="60" xmlns="http://www.w3.org/2000/svg"><text x="20" y="37" font-family="Georgia" font-size="26">'+text+'</text><text x="590" y="37" font-family="Courier" font-size="17">APPROVED MOCKUP  /  3D REBUILD</text></svg>')})
 for(const [j,path] of [process.env.COL+'/mockups/'+id+'.jpg','../full/'+id+'.webp'].entries())
 layers.push({left:20+j*550,top:y+60,input:await sharp(path).resize(540).flatten({background:'#eae5dc'}).png().toBuffer()})
}
await sharp({create:{width:1130,height:2480,channels:3,background:'#f8f6f0'}}).composite(layers).jpeg({quality:94}).toFile(process.env.TOP+'/outputs/Archive-01-Rebuilt.jpg')
})()
