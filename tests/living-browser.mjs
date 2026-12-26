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
  const click=s=>page.locator(s).first().click()
  const open=async query=>{
    await page.goto(new URL('../Genesis.html?launch=watch'+query,import.meta.url).href)
    const line=await page.locator('#welcome[open] .welcomeCopy >small').innerText()
    assert.match(line,/Living world · AJ · Seed/i)
    return Number(line.match(/\d+$/)[0])
  }
  assert.notEqual(await open(''),await open(''))
  assert.equal(await open('&seed=6648'),6648)
  await click('[data-welcome=skip]')
  await run(2)
  await click('[data-a="stock:stores"]')
  await click('#panel [data-a="camp:0"]')
  const guide=page.locator('#panel .person[data-a^="person:"]').first()
  for(const [width,height] of [[1280,790],[390,740]]){
    await page.setViewportSize({width,height})
    const expand=page.locator('#panel [data-a="toggleDetails"][aria-expanded="false"]')
    if(await expand.isVisible())await expand.click()
    for(const [locale,heading] of Object.entries({en:'Camp leader',ru:'Лидер стоянки',zh:'营地领袖',ko:'야영지 지도자'})){
      await page.locator('nav [data-language]').selectOption(locale)
      await run(2)
      const text=await page.locator('#panel').innerText()
      assert.ok(text.toLowerCase().includes(heading.toLowerCase()),locale+' / '+text.slice(0,160))
      assert.ok(await guide.evaluate(el=>el.clientWidth+1>=el.scrollWidth))
    }
  }
  await page.locator('nav [data-language]').selectOption('en')
  await click('#panel .person[data-a^="person:"]')
  await run(3)
  const openLeader=page.locator('#panel [data-a="toggleDetails"][aria-expanded="false"]')
  if(await openLeader.isVisible())await openLeader.click()
  assert.match(await page.locator('#panel').innerText(),/Camp leader/i)
  await page.keyboard.press('Escape')
  await page.setViewportSize({width:1280,height:790})
  await page.keyboard.press('e')
  await run(2)
  assert.match(await page.locator('#panel').innerText(),/Founding variants still present/i)
  await page.keyboard.press('Escape')
  for(let i=0;i<8;i++){
    await page.keyboard.press('ArrowRight')
    await run(2)
  }
  await click('#progressButton')
  const rows=page.locator('.worldChanges [data-a^="deliberation:"]')
  await rows.first().waitFor()
  const row=rows.last(), action=await row.getAttribute('data-a')
  const at=Number(action.split(':')[2])
  assert.match(await page.locator('.worldChanges').innerText(),/AJ · Seed 6648/i)
  await row.click()
  await run(5)
  assert.equal(await page.inputValue('#seek'),String(at))
  await page.locator('#panel [data-a="'+action+'"]').waitFor()
  for(const [width,height] of [[1280,790],[390,740]]){
    await page.setViewportSize({width,height})
    for(const lang of ['en','ru','zh','ko']){
      await page.locator('nav [data-language]').selectOption(lang)
      await run(2)
      const entry=page.locator('#panel [data-a="'+action+'"]')
      assert.ok(await entry.isVisible())
      assert.ok(await entry.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    }
  }
  await click('#panel [data-a="'+action+'"]')
  await run(3)
  assert.equal(await page.inputValue('#seek'),String(at))
  await page.goto(new URL('../Genesis.html',import.meta.url).href)
  await click('#wizard [data-step="2"]')
  const toggle=page.locator('#wizard #living')
  assert.equal(await toggle.isChecked(),false)
  await toggle.check()
  await page.locator('#wizard #worldSeed').fill('731')
  await page.locator('#wizard [data-language]').selectOption('ru')
  assert.equal(await toggle.isChecked(),true)
  await click('#wizard [data-step=next]')
  await page.locator('#wizard[open]').waitFor({state:'hidden'})
  await click('#progressButton')
  assert.match(await page.locator('.worldChanges').innerText(),/Живой мир.*731/i)
  assert.deepEqual(errors,[])
  console.log('Random and seeded Watch, Changes, memory, rewind, mobile and desktop in four languages passed.')
} finally { await browser.close() }
