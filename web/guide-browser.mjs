import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { strict as assert } from 'node:assert'
import { application } from './server.mjs'

const live = process.argv.includes('--live')
const app = live ? null : application()
const server = live ? null : createServer(app.request).listen(0, '127.0.0.1')
if (server) await once(server, 'listening')
const host = live ? 'https://evosim.ai' : 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,120)) })
  page.setDefaultTimeout(22000)
  const shot = async name => {
    if (process.env.GUIDE_SHOTS)
      await page.screenshot({path: process.env.GUIDE_SHOTS + '/' + name + '.jpg', fullPage:true, quality:90})
  }
  await page.goto(host + '/#guide')
  await page.locator('.quiz').first().waitFor()
  assert.equal(await page.locator('.quiz').count(), 6)
  await shot('guide')
  const viewer = page.frameLocator('iframe')
  const scenes = [
    ['traveler', 1, '[data-a="predict:0"]'],
    ['wolves', 0, '[data-a=reopen]', /Alpine ibex escaped/],
    ['voice', 1, '#ideaCard[data-stage=signal]', /“to” · prey.*Tar tries.*2 speakers in Flint/s],
    ['bark', 0, '#ideaCard[data-stage=use]', /Oya puts it to work.*Capacity 5 → 6 branches.*Collected 1\./s],
    ['roots', 1, '#familyTree[open]', /Shamar/],
    ['dusk', 1, '#race[open][data-phase=team]'],
  ]
  for (const [key, choice, selector, text] of scenes) {
    const card = page.locator('[data-trip=' + key + ']')
    await card.locator('[data-guess]').nth(choice).click()
    await card.locator('.btn').click()
    const detail = viewer.locator(selector).first()
    await detail.waitFor()
    assert.equal(new URL(await page.locator('iframe').getAttribute('src'), host).searchParams.get('intro'), 'off')
    assert.ok(await viewer.locator('#welcome[open]').isHidden())
    if (text) await viewer.locator(selector).filter({hasText:text}).first().waitFor()
    if (key === 'wolves') {
      await viewer.locator('[data-a=pause]').filter({hasText:/Resume/}).first().waitFor()
      assert.equal(await viewer.locator('#seek').inputValue(), '13')
      assert.match(await detail.innerText(), /Alpine ibex escaped/)
      await viewer.locator('#wildActions [data-a="watchWild:wolf"]').filter({hasText:/Next chase/}).click()
      await detail.filter({hasText:/Pack chasing Alpine ibex/}).waitFor()
    }
    if (key === 'voice') {
      await detail.locator('[data-a=nextIdea]').click()
      await viewer.locator('#ideaCard[data-stage=shared]').filter({hasText:/Veya picks it up from Dala.*3 speakers/s}).locator('[data-a=nextIdea]').click()
      await viewer.locator('#ideaCard[data-stage=recognition]').filter({hasText:/Tar recognizes the sound from Erma.*4 speakers/s}).waitFor()
    }
    if (key === 'roots') for (const name of ['Veya','Losa','Tar']) assert.match(await detail.innerText(),new RegExp(name))
    await page.locator('.play .link').click()
    await card.locator('[aria-pressed=true]').waitFor()
    assert.equal(await card.locator('.answer').textContent(), '')
    await card.locator('[data-check]').click()
    assert.match(await card.locator('.answer').innerText(),/Correct!/)
    console.log('Verified', key)
  }
  await page.reload()
  await page.locator('progress[value="6"]').waitFor()
  const first = page.locator('.quiz').first()
  await first.locator('[data-check]').click()
  await first.locator('[data-guess]').first().click()
  await first.locator('[data-check]').click()
  assert.match(await first.locator('.answer').innerText(),/A surprise!/)
  for (const width of [390,320,820,1280]) {
    await page.setViewportSize({width,height:844})
    for (const language of ['ru','zh','ko','en']) {
      await page.selectOption('#language', language)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
      if (language !== 'en') assert.doesNotMatch(await page.locator('.guide').innerText(),/Check answer|Open in 3D|A surprise|Whose camp|First trip|Alpine ibex/)
      if (language === 'ru' && width === 390) await shot('mobile')
    }
  }
  await page.setViewportSize({width:390,height:844})
  await page.selectOption('#language', 'ru')
  await page.locator('[data-trip=roots] .btn').click()
  await viewer.locator('#familyTree[open]').waitFor()
  assert.match(await viewer.locator('#kinTitle').innerText(), /дерево/i)
  await page.locator('.play .link').click()
  await page.locator('[data-trip=roots] .answer strong').waitFor()
  assert.equal(await page.evaluate(() => document.activeElement.closest('[data-trip]')?.dataset.trip), 'roots')
  assert.deepEqual(errors, [])
  console.log('Predictions, retries, four languages and responsive layout passed')
} finally {
  await Promise.all(browser.contexts().map(c=>c.close()))
  await browser.close()
  server?.close()
  await app?.close()
}
