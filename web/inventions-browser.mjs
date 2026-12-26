import { chromium } from 'playwright-core'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { application } from './server.mjs'
import entries from '../src/inventions.json' with {type:'json'}

const dir = mkdtempSync(join(tmpdir(), 'evosim-classroom-'))
const app = application({dir})
const server = app.server().listen(0, '127.0.0.1')
let browser
try {
  await once(server, 'listening')
  browser = await chromium.launch({
    executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  })
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(30000)
  await page.goto('http://127.0.0.1:'+server.address().port+'/#guide')
  await page.locator('a[href="#inventions"]').first().tap()
  const card = page.locator('.artifact')
  for(const lang of ['en','zh','ko','ru']){
    await page.selectOption('#language',lang)
    const wheel = entries.find(r=>r.id==='wheel')
    await card.getByText(wheel[lang]?.question??wheel.question,{exact:true}).waitFor()
    assert.equal(await card.locator('option').count(),entries.length)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await card.locator('[data-guess]').first().tap()
  assert.equal(await card.locator('[role=status] span').count(),2)
  await card.locator('select').selectOption('travois')
  await card.getByText(entries.find(r=>r.id==='travois').ru.question).waitFor()
  await card.locator('summary').tap()
  await card.locator('details a').first().waitFor()
  await card.locator('select').selectOption('wheel')
  await card.locator('a[href="#try/wheel"]').tap()
  const player=page.frameLocator('iframe')
  await player.locator('#fork[open]').waitFor()
  assert.equal(await player.locator('#intervention').inputValue(),'wheel-supplied')
  await player.locator('#inventionPolicy').selectOption('earlier')
  assert.match(await player.locator('#effects').innerText(),/Слишком рано/)
  await player.locator('#inventionPolicy').selectOption('supplied')
  await player.locator('[data-fork=start]').tap()
  await player.locator('[data-fork=b]').waitFor()
  assert.match(await player.locator('#trend').innerText(),/Применений устройства [1-9]/)
  await player.locator('[data-fork=b]').tap()
  await player.locator('#fork[open]').waitFor({state:'hidden'})
  await page.setViewportSize({width:1280,height:840})
  await player.locator('#evidence').tap()
  await player.locator('#stories').tap()
  await card.locator('select').selectOption('granary')
  await card.locator('a[href="#try/granary"]').tap()
  await player.locator('#fork[open]').waitFor()
  assert.equal(await player.locator('#intervention').inputValue(),'granary-supplied')
  assert.deepEqual(errors,[])
  console.log('Story quiz, four languages, touch comparison, continuation and contextual trial passed')
} finally {
  await browser?.close()
  server.close()
  await app.close()
  rmSync(dir,{recursive:true,force:true})
}
