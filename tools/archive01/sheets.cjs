const sharp=require('sharp'),fs=require('fs'),pieces=Object.values(require('../../archive-01/pieces.json'))
const dir='../full/', input=(p,s)=>dir+p.id+'-'+s+'.webp'
async function sheet(cut,sides,d,cols){
 const rows=pieces.filter(p=>p.cut===cut),layers=[],width=d*cols*sides.length,height=Math.ceil(rows.length/cols)*(d+24)
 for(const [i,p] of rows.entries()){
  const top=Math.floor(i/cols)*(d+24),left=i%cols*d*sides.length
  for(const [j,s] of sides.entries()){
   const file=input(p,s)
   if(!fs.existsSync(file))return
   layers.push({input:await sharp(file).resize(d).png().toBuffer(),left:left+j*d,top})
  }
  layers.push({input:Buffer.from('<svg width="'+(d*sides.length)+'" height="24" xmlns="http://www.w3.org/2000/svg"><text x="8" y="15" font-size="12" font-family="Courier">'+(i+1)+' '+p.name.split(' '+({hoodie:'Pullover',thermal:'Waffle',crewneck:'Crewneck',tee:'T-Shirt',long:'Long'})[cut])[0]+'</text></svg>'),left,top:top+d})
 }
 await sharp({create:{width,height,channels:3,background:'#ece7dd'}}).composite(layers).jpeg({quality:93}).toFile(dir+cut+'-'+d+'.jpg')
}
;(async()=>{for(const cut of process.argv.slice(2)){
 await sheet(cut,['front','back'],116,5)
 await sheet(cut,['front','back','turn'],232,3)
 if(cut==='hoodie')await sheet(cut,['back'],310,5)
}})()
