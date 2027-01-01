// Local presentation only. Reference JPGs are never read by the texture generator.
const fs=require('node:fs'), sharp=require('sharp')
const sizes=Number(process.argv[2]||280), root=process.env.PROOF||'../proof'
const pieces=Object.values(require('../../archive-01/pieces.json'))
const svg=(w,h,body)=>Buffer.from('<svg width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>')
async function proof(){
 const d=sizes,margin=20,side=Math.floor(d*.84),row=side+52,W=d*5+2*margin,H=124+row*6+24
 const layers=[]
 function text(x,y,t,s=16,c='#423d35',font='Courier'){
  layers.push({input:svg(W,54,'<text x="'+x+'" y="38" font-family="'+font+'" font-size="'+s+'" fill="'+c+'">'+t+'</text>'),left:0,top:y-38})
 }
 text(margin,48,'Archive Collection 01',36,'#242117','Georgia')
 text(margin,77,'BREAK THY RULE   /   3D FIT REVIEW   +   SIX LOCAL SAMPLES',14,'#973921')
 ;['FRONT TARGET','3D FRONT','3D TURN','3D BACK','BACK TARGET'].forEach((t,i)=>text(margin+d*i,109,t,14))
 for(const [i,p] of pieces.entries()){
  const y=121+row*i
  text(margin,y+21,('0'+(i+1))+'   '+p.name+'   /   '+p.color,16)
  for(const [j,key] of ['front','front','angle','back','back'].entries()){
   const ref=j===0||j===4
   const file=(ref?process.env.COL+'/mockups':root)+'/'+p.id+'-'+key+(ref?'.jpg':'.webp')
   if(!fs.existsSync(file))continue
   let img=sharp(file)
   if(!ref)img=img.extract({left:115,top:166,width:690,height:588})
   layers.push({input:await img.resize(d-6,side,{fit:'contain',background:'#e9e5dd'}).flatten({background:'#e9e5dd'}).png().toBuffer(),top:y+32,left:margin+j*d})
  }
 }
 await sharp({create:{width:W,height:H,channels:3,background:'#faf8f2'}}).composite(layers).jpeg({quality:94}).toFile(root+'/comparison-'+d+'.jpg')
}
proof()
