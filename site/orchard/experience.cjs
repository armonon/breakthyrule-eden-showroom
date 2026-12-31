// Run against the standalone preview with Playwright installed locally.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
 try{for(const width of [390,1366,320]){
  const mobile=width<600
  const p=await browser.newPage({viewport:{width,height:844},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
  p.setDefaultTimeout(16000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('https://**',r=>r.abort())
  const click=async s=>{const l=p.locator(s).first();await (mobile?l.tap():l.click())}
  const snap=async name=>{
   await p.waitForTimeout(320)
   assert.equal(await p.evaluate(()=>document.body.scrollWidth),width)
   if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+width+name+'.png'})
  }
  const start=Date.now()
  await p.goto(pathToFileURL(process.argv[2]).href)
  await click('[data-i="7"]');await click('[data-topic="3"]')
  await click('.atlas button')
  await p.waitForSelector('.net-term')
  const base=await p.locator('.net-book').count()
  await click('.net-bar button:last-of-type')
  await click('.net-tags button:text-is("Homer")')
  const t=Date.now()
  await click('.ll-branch')
  await p.waitForFunction(n=>document.querySelectorAll('.net-book').length>n,base)
  const count=await p.locator('.net-book').count()
  console.log(width,'ms to map',t-start,'ms to branch',Date.now()-t,'nodes',count)
  await click('.net-tools button:nth-child(2)')
  await snap('branch')
  assert.equal(await p.locator('.net-book:not([aria-label])').count(),0)
  const selected=p.locator('.net-book[aria-pressed=true]')
  await selected.focus()
  if(!mobile)await p.keyboard.press('Enter')
  assert.ok(await selected.isVisible())
  await click('.net-bar button:text-is("Map only")')
  assert.ok(await p.locator('.net-detail').isHidden())
  await click('.net-bar button:text-is("Source")')
  await click('.net-tags button:text-is("Homer")')
  await click('.ll-branch')
  await p.waitForFunction(n=>document.querySelectorAll('.net-book').length>n,count)
  await click('.net-bar button:text-is("Undo branch")')
  await p.waitForFunction(n=>document.querySelectorAll('.net-book').length===n,count)
  await click('.net-bar button:first-of-type')
  await click('.net-bar button:text-is("Exit map")')
  await click((mobile?'.ko-dock ':'.kt-bar .nav ')+'[data-page="3"]')
  await p.reload()
  await click('.desk-tile button')
  await p.waitForSelector('.net-term')
  assert.equal(await p.locator('.net-book').count(),count)
  await click('.net-bar button:text-is("Undo branch")')
  await p.waitForFunction(n=>document.querySelectorAll('.net-book').length===n,base)
  await click('.net-read')
  await p.waitForFunction(()=>window.btrReader?.state()?.page)
  await click('.rdr-links')
  await click('.rdr-drawer .at-actions button')
  for(const q of ['temple sleep','incubation','Homer']){
   await p.fill('.rdr-drawer input',q);await click('.rdr-drawer form button')
   await p.waitForSelector('.rdr-drawer form+div>small')
   if(q==='temple sleep'){
    await click('.ll-also summary')
    assert.match(await p.locator('.ll-also').innerText(),/Age of Fable/)
    await snap('related')
   }
   if(q==='incubation')assert.match(await p.locator('.at-branches').innerText(),/Other context/)
   if(q==='Homer'){
    await click('.word-graph')
    await p.waitForSelector('.rdr-drawer .net-book')
    assert.ok(await p.locator('.rdr-drawer .net-book').count()>=15)
   }
  }
  assert.deepEqual(errors,[])
  await p.close()
 }}finally{await browser.close()}
})()
