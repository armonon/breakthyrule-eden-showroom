// Playwright smoke test. Pass a built knowledge URL, then optional viewport widths.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{for(const width of (process.argv.slice(3).length?process.argv.slice(3).map(Number):[390,1366,320,768])){
const mobile=width<=768,p=await browser.newPage({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
p.setDefaultTimeout(90000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message.slice(0,160)))
let shot=async n=>{await p.waitForTimeout(420);if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+width+n+'.jpg',quality:84});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)}
await p.goto(process.argv[2],{waitUntil:'domcontentloaded'});await p.waitForSelector('.ll-logo')
const click=async s=>{let b=p.locator(s).first();await(mobile?b.tap():b.click())}
const page=async i=>click((await p.locator('.ko-dock').isVisible()?'.ko-dock ':'.kt-bar .nav ')+'[data-page="'+i+'"]')
try{
assert.equal(await p.locator('.site-foot .foot-links a').count(),12)
assert.equal(await p.locator('#ko-haven [data-mode],#ko-haven [data-explore],#tree:visible').count(),0)
assert.equal(await p.locator('.eden-picks [data-i]:visible').count(),6)
await click('.eden-picks [data-i]')
await click('#ko-side .eden-read')
await p.waitForFunction(()=>window.btrReader?.state()?.page)
assert.equal(await p.evaluate(()=>btrReader.state().look),'night')
await shot('read')
await click('.rdr-back')
await click('#ko-side [data-back]')
assert.equal(await p.locator('.eden-print').count(),1)
if(await p.locator('#ko-stage canvas').isVisible()){
 assert(Math.abs((await p.locator('#ko-stage canvas').boundingBox()).width-width)<2)
 await click('.grove-compass')
}
const quote=await p.locator('.eden-print .folio-excerpt').innerText()
assert(quote.includes('Labyrinth'))
await click('[data-passage]')
await p.waitForFunction(text=>[...CSS.highlights.get('rdr-find')||[]].some(range=>range.toString()===text),quote)
await click('.rdr-back')
await p.waitForSelector('.eden-print:visible')
assert.equal(await p.locator('.eden-open:visible').count(),0)
await click('.eden-print')
await p.waitForFunction(()=>window.btrReader?.state()?.slug==='matthews-mazes-and-labyrinths'&&btrReader.state().page)
await p.waitForFunction(()=>Array.from(document.querySelectorAll('#btr-reader .rdr-fig img')).some(img=>{
 const r=img.getBoundingClientRect()
 return img.alt.includes('Cretan Labyrinth')&&img.naturalWidth&&r.left>=0&&r.right<=innerWidth&&r.top>0&&r.bottom<=innerHeight
}))
await click('.rdr-back')
await click('[data-more]')
await p.waitForSelector('.eden-print[aria-label*="Aztec Calendar Stone"]')
await click('[data-prev]')
await p.waitForSelector('.eden-print[aria-label*="Cretan Labyrinth"]')
await click('[data-board]');await shot('board')
assert.equal(await p.locator('.eden-tile').count(),13)
await click('#eden-board [data-all]');assert.equal(await p.locator('#eden-board [data-topic]:visible').count(),65)
await click('#eden-board [data-close]')
assert.equal(await p.locator('.eden-open:visible').count(),0)
await click('.eden-directory')
await click('#eden-board [data-all]')
await click('.eden-open');await shot('expand')
await click('.eden-tile [data-shelf]');await p.waitForSelector('.ll-row [data-volume]')
assert(await p.locator('.ll-row [data-volume]').count()>=8)
await page(1);await shot('library')
assert(await p.locator('.ll-row [data-volume]').count()>=59)
assert.equal(await p.locator('.ll-lane').count(),14)
await p.locator('#ko-catalog input').fill('Odyssey');await click('#ko-catalog .ko-result')
await p.waitForFunction(()=>window.btrReader?.state()?.slug==='ll-pg-1727'&&btrReader.state().page)
await click('.rdr-back');await p.waitForSelector('#ko-catalog:visible')
await page(2);await p.locator('#research input[type=search]').first().fill('dream psy');await p.waitForSelector('.dd-suggest button');await shot('suggest')
await p.locator('.dd-finder input').fill('birds');await p.locator('.dd-finder input').press('Enter');await p.waitForSelector('.dd-summary');await shot('results')
console.log(width,await p.locator('.dd-summary [role=status]').innerText())
await click('#research button:text-is("Save")');await page(3);await shot('desk');assert(await p.locator('#research .rs-card').count())
await page(0);await click('[data-random]');await p.waitForSelector('#research[data-view=Topic]');await page(0);if(width>820){await click('.eden-picks button');await shot('branch')}
assert.deepEqual(errors,[]);console.log('PASS',width)
}catch(e){console.log('FAIL',width,e.message.slice(0,270),errors);process.exitCode=1}
await p.close()
}}finally{await browser.close()}
})()
