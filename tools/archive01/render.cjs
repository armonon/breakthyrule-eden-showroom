const {chromium}=require(process.env.PW || 'playwright-core'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 await page.goto('http://127.0.0.1:8871/archive-01/pieces.json')
 await page.setContent('<body><div style="width:480px;height:480px"></div></body>')
 for(const url of ['/assets/three.min.js','/asset-loader.js','/site/garment-stage.js'])await page.addScriptTag({url})
 await page.evaluate(async()=>{
   const m=await import('/site/recreations.mjs')
   window.v=createGarmentViewer(document.querySelector('div'),{...m.LOOK,floorShadow:false})
   v.setAuto(false);v.setVisible(false)
   window.w=m.createWearer(v)
 })
 const cuts=['hoodie','thermal','crewneck','tee','long']
 let pieces=Object.values(require('../../archive-01/pieces.json')).sort((a,b)=>cuts.indexOf(a.cut)-cuts.indexOf(b.cut))
 if(process.env.ZIP_ONLY){
   const {zipFrom}=await import('../../archive-01/zip.mjs')
   const {listed}=await import('../../labkit/archive-01.mjs')
   pieces=pieces.filter(p=>p.cut==='hoodie'&&listed(p.id)).map(zipFrom)
 }else pieces=pieces.filter(p=>p.cut!=='zip')
 for(const p of pieces){
   if(process.env.ONLY&&!new RegExp(process.env.ONLY).test(p.id))continue
   const images=await page.evaluate(async ({p,stills})=>{
     if(!await w.show(p))throw Error(p.id)
     if(p.cut==='zip')(await import('/archive-01/zip.mjs')).zipper(v.model())
     const draw=v.shoot(620,620,w.zoom(620,620)*1.055)
     const output=(stills?[p.cut==='hoodie'?Math.PI:0]:[0,Math.PI,p.cut==='hoodie'?2.48:.64]).map(y=>draw(y).toDataURL('image/webp',.91))
     v.endShoot()
     return output
   },{p,stills:!!process.env.STILLS_ONLY})
   if(process.env.STILLS_ONLY){
     if(errors.length)throw Error(errors.join(' '))
     fs.writeFileSync('archive-01/stills/'+p.id+'.webp',Buffer.from(images[0].split(',')[1],'base64'))
     if(p.cut==='zip')await require('sharp')('archive-01/stills/'+p.id+'.webp').flatten({background:'#eeeae2'}).jpeg({quality:94}).toFile('archive-01/social/'+p.id+'.jpg')
     console.log(p.id)
     continue
   }
   for(const [i,tag] of ['front','back','turn'].entries()){
     const data=Buffer.from(images[i].split(',')[1],'base64')
     fs.writeFileSync('../full/'+p.id+'-'+tag+'.webp',data)
     if(i===Number(p.cut==='hoodie'))fs.writeFileSync('archive-01/stills/'+p.id+'.webp',data)
   }
   if(errors.length)throw Error(errors.join(' '))
   console.log(p.id)
 }
 }finally{await browser.close()}
})()
