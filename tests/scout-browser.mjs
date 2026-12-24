import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking'],
})
try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  await page.addInitScript(()=>{
    let time=0,frame
    performance.now=()=>time
    requestAnimationFrame=cb=>{frame=cb;return 1}
    window.runFrames=n=>{for(let i=0;i<n;i++)frame(time+=150)}
  })
  const run=n=>page.evaluate(n=>window.runFrames(n),n)
  for(const [seed,id,at] of [[3701,24,20],[5869,62,13]])for(const hold of [0,1]){
    await page.goto(new URL('../Genesis.html?launch=scout&seed='+seed+'&withhold='+hold,import.meta.url).href)
    for(let i=0;i<6;i++)await run(3)
    const row=page.locator('#panel [data-a="deliberation:'+id+':'+at+'"]').first()
    assert.equal(await page.inputValue('#seek'),String(at))
    await row.waitFor()
    for(const [width,height] of [[1280,790],[390,740]]){
      await page.setViewportSize({width,height})
      for(const lang of ['en','ru','zh','ko']){
        await page.locator('nav [data-language]').selectOption(lang)
        await run(2)
        const text=await row.innerText()
        if(lang==='en')assert.match(text,seed===3701?(hold?/Follow at a distance/i:/Break contact/i):/Close for a hunt/i)
        if(hold)assert.doesNotMatch(text,/Gemini/)
        else assert.match(text,/Gemini Decision 2/i)
        assert.doesNotMatch(text,/undefined/)
        assert.ok(await row.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
      }
    }
    const contrast=page.locator('#panel a.decisionRow')
    assert.equal(await contrast.getAttribute('href'),'?launch=scout&seed='+seed+'&withhold='+(1-hold))
    await row.click()
    await run(5)
    assert.equal(await page.inputValue('#seek'),String(at))
    console.log(seed,hold,'passed')
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
