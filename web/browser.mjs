import { chromium } from 'playwright-core'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { strict as assert } from 'node:assert'
import { application } from './server.mjs'

process.env.TMPDIR = process.cwd()
const live = process.argv.includes('--live')
const app = live ? null : application()
const server = live ? null : createServer(app.request).listen(0, '127.0.0.1')
if (server) await once(server, 'listening')
const host = live ? 'https://evosim.ai' : 'http://127.0.0.1:' + server.address().port
const dev = live ? 'https://evosim.dev' : host + '/dev'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
const tests = []
try {
  const errors = []
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 930 } })
  let page
  async function open(path) {
    page = await ctx.newPage()
    page.setDefaultTimeout(18000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error') console.log('Page report', e.text().slice(0, 120))
    })
    await page.goto(path)
    await page.locator('h1').waitFor()
  }
  async function shot(n) {
    await page.waitForTimeout(300)
    assert.equal(await page.locator('header').count(), 1)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
      'Overflow on ' + n,
    )
    await page.screenshot({ path: join(tmpdir(), n + '.jpg'), quality: 88 })
  }
  const click = (s) => page.locator(s).first().click()
  const post = async (path, data, c = ctx) =>
    c.request.post(host + '/api/' + path, { headers: { Origin: host }, data })
  await open(host)
  await shot('welcome')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('phone')
  const lang = (code) => page.selectOption('#language', code)
  await lang('ru')
  await page.reload()
  await page.getByText('Один остров.', { exact: false }).first().waitFor()
  await shot('phoneRu')
  await click('a[href="#watch"]')
  const viewer = page.frameLocator('iframe')
  await viewer.locator('#calendar').waitFor()
  const source = async () =>
    new URL(await page.locator('iframe').getAttribute('src'), host).searchParams
  assert.equal((await source()).get('launch'), 'watch')
  assert.equal((await source()).get('lang'), 'ru')
  assert.ok(!(await viewer.locator('#wizard').isVisible()))
  async function checkViewport() {
    await page.waitForTimeout(300)
    const bounds = await page.locator('iframe').boundingBox()
    const { width, height } = page.viewportSize()
    assert.ok(bounds.y <= 60 && Math.abs(bounds.height + bounds.y - height) < 1)
    assert.equal(bounds.width, width)
  }
  await checkViewport()
  await shot('watchMobile')
  await viewer.locator('#guessYes').click()
  await viewer.locator('#evidence').click()
  await viewer.locator('#fact[open]').waitFor()
  assert.match(await viewer.locator('#fact cite').innerText(), /Schöningen/)
  const reading = await viewer.locator('#calendar b').innerText()
  await page.waitForTimeout(500)
  assert.equal(await viewer.locator('#calendar b').innerText(), reading)
  await viewer.locator('#fact button').click()
  await viewer.locator('#story strong').filter({ hasText: 'Точно!' }).waitFor()
  await viewer.locator('#follow [data-a=reopen]').click()
  await viewer.locator('#panel [data-a=close]').click()
  await viewer.locator('#follow').waitFor()
  await page.setViewportSize({ width: 844, height: 390 })
  await checkViewport()
  await page.setViewportSize({ width: 390, height: 844 })
  page.once('dialog', (d) => d.accept())
  await lang('ko')
  assert.equal((await source()).get('lang'), 'ko')
  assert.equal((await source()).get('launch'), 'watch')
  await click('.play a')
  await page.locator('h1').waitFor()
  assert.equal(await page.inputValue('#language'), 'ko')
  await click('a[href="#race"]')
  await viewer.locator('#race[open][data-phase=team]').waitFor()
  assert.equal((await source()).get('launch'), 'race')
  assert.equal((await source()).get('lang'), 'ko')
  assert.equal(await page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-downloads')
  assert.match(await viewer.locator('#race').innerText(), /일몰 경주/)
  await checkViewport()
  // A full Chrome window includes browser controls outside the emulated page.
  // Leave native space for them so the sandbox can receive bottom-row clicks.
  const cdp = await ctx.newCDPSession(page)
  const { windowId } = await cdp.send('Browser.getWindowForTarget')
  const { width, height } = page.viewportSize()
  await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width, height: height + 128 } })
  await checkViewport()
  await shot('raceMobile')
  await viewer.locator('[data-race=camp0]').click()
  await viewer.locator('[data-race=pick0]').waitFor()
  await click('.play a')
  await page.locator('h1').waitFor()
  await click('a[href="#play"]')
  await viewer.locator('#wizard[open]').waitFor()
  assert.equal((await source()).get('launch'), null)
  assert.ok(await viewer.locator('[data-step=fateQuick]').isHidden())
  await click('.play a')
  await page.locator('h1').waitFor()
  await lang('ru')
  const trial = page.locator('a[href="#fate"]')
  assert.match(await trial.innerText(), /перезагрузке/)
  await trial.click()
  await viewer.locator('#nameHero').waitFor()
  assert.equal((await source()).get('launch'), 'fate')
  assert.equal(await viewer.locator('#forkButton').innerText(), '◆ 10')
  await viewer.locator('#nameHero').click()
  await viewer.locator('#heroBox input').fill('Nara')
  await viewer.locator('#heroBox [type=submit]').click()
  await viewer.locator('#forkButton').filter({ hasText: '◆ 11' }).waitFor()
  await shot('guestFate')
  await page.reload()
  await viewer.locator('#nameHero').waitFor()
  assert.equal(await viewer.locator('#forkButton').innerText(), '◆ 10')
  await click('.play a')
  await page.locator('h1').waitFor()
  assert.equal(
    await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('genesis-'))),
    false,
  )
  await lang('zh')
  assert.match(await page.locator('h1').innerText(), /一座岛屿/)
  await shot('phoneZh')
  await lang('ko')
  assert.match(await page.locator('h1').innerText(), /하나의 섬/)
  await shot('phoneKo')
  await page.evaluate(() => localStorage.setItem('evosim-language', 'invalid'))
  await page.reload()
  await page.locator('h1').waitFor()
  assert.equal(await page.inputValue('#language'), 'en')
  await page.goto(dev)
  await page.locator('.bar').first().waitFor()
  await shot('scienceMobile')
  assert.equal(await page.locator('a[href="#race"],a[href="#fate"]').count(), 0)
  await lang('ru')
  await shot('scienceRu')
  await lang('en')
  await page.setViewportSize({ width: 1440, height: 930 })
  await shot('science')
  await click('a[href="#data"]')
  await page.locator('table').waitFor()
  await page.goto(host + '/#register')
  await page.locator('#auth').waitFor()
  const password = randomBytes(22).toString('hex')
  const handle = 'test' + randomBytes(8).toString('hex')
  await page.fill('[name=handle]', handle)
  await page.fill('[name=password]', password)
  await lang('ru')
  assert.equal(await page.inputValue('[name=handle]'), handle)
  assert.equal(await page.inputValue('[name=password]'), password)
  await lang('en')
  await click('#auth button')
  tests.push({ ctx, password, handle })
  await page.locator('[href="#match"]').waitFor()
  await click('[href="#match"]')
  await page.locator('#new').waitFor()
  await page.selectOption('[name=mode]', 'frontier')
  await page.selectOption('[name=years]', '1')
  await page.fill('[name=seed]', '731')
  await page.fill('[name=title]', 'People')
  await lang('ru')
  assert.equal(await page.inputValue('[name=title]'), 'People')
  assert.equal(await page.inputValue('[name=mode]'), 'frontier')
  assert.equal(await page.inputValue('[name=years]'), '1')
  assert.match(await page.locator('#rules').innerText(), /72/)
  assert.doesNotMatch(await page.locator('#rules').innerText(), /[A-Za-z]/)
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('editorRu')
  await page.setViewportSize({ width: 1440, height: 930 })
  await lang('en')
  await shot('editor')
  await click('#new button')
  await page.locator('.state').waitFor()
  const url = page.url()
  const id = url.split('/').at(-1)
  await page.close()
  const other = await browser.newContext()
  const rival = await post(
    'register',
    { handle: 'other' + randomBytes(6).toString('hex'), password },
    other,
  )
  assert.equal(rival.status(), 200)
  tests.push({ ctx: other, password })
  assert.equal((await other.request.get(host + '/api/worlds/' + id)).status(), 404)
  assert.equal((await post('worlds/' + id + '/delete', {}, other)).status(), 404)
  assert.equal((await other.request.get(host + '/view/' + id + '/snapshot')).status(), 404)
  await open(url)
  await page.locator('.state.finished').waitFor({ timeout: 90000 })
  await shot('results')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('resultsMobile')
  await lang('ru')
  assert.equal(await page.locator('h1').innerText(), 'People')
  await shot('resultsRu')
  await lang('ko')
  await shot('resultsKo')
  await lang('zh')
  await shot('resultsZh')
  await lang('en')
  await page.setViewportSize({ width: 1440, height: 930 })
  await click('[href$="/snapshot"]')
  const frame = page.frameLocator('iframe')
  await frame.locator('#calendar').waitFor()
  assert.equal((await source()).get('launch'), 'watch')
  const summary = await frame.locator('#calendar').innerText()
  console.log('Clock', summary)
  assert.match(summary, /Year 2/)
  await page.waitForTimeout(1000)
  await shot('observer')
  await click('a[href="#account"]')
  await click('[data-action=logout]')
  await page.locator('a[href="#login"]').waitFor()
  assert.equal((await ctx.request.get(host + '/api/worlds/' + id)).status(), 401)
  await page.goto(dev + '#login')
  await page.fill('[name=handle]', handle)
  await page.fill('[name=password]', password)
  await click('#auth button')
  await page.locator('.list .sheet').waitFor()
  assert.ok((await page.locator('.list').innerText()).includes('People'))
  assert.deepEqual(errors, [])
  console.log(
    'Passed both sites, desktop/mobile, registration, independent users, bot, background, 3D copy, login, logout',
  )
} finally {
  for (const { ctx, password, handle } of tests) {
    if (handle)
      await ctx.request.post(host + '/api/login', {
        headers: { Origin: host },
        data: { handle, password },
      })
    const erased = await ctx.request.post(host + '/api/delete-account', {
      headers: { Origin: host },
      data: { password },
    })
    console.log('Synthetic account removed', erased.status())
    if (!erased.ok()) process.exitCode = 1
  }
  await browser.close()
  server?.close()
  await app?.close()
}
